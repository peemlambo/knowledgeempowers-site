/* KnowledgeEmpowers · online workbooks back office on Cloudflare
   =============================================================
   Two addresses on the website:

   /api/wb    The workbooks page talks to this (same messages as the old Apps Script link):
              signIn, openTopic   answered here, from the private store, in a fraction of a second
              saveProgress, loadProgress   checked here, then passed on to Apps Script, which keeps
                                           progress in Google Drive (learners never wait for it)

   /api/sync  Only the Digital Workbooks Apps Script uses this. It sends the code list (worked
              out from the Subscribers sheet) and each topic's questions. The first time it
              connects it introduces its own secret key; after that only that key is accepted.

   The private store (Workers KV, bound as KE) holds:
     codes          every code: name, active, end date, max devices, the topics it opens; plus topic list
     topic:<key>    a topic's questions, exactly as in its T_ file
     dev:<CODE>     the devices a code is used on, and its use count
     fail:<device>  wrong-code count, kept for 10 minutes
     sync:key       the Apps Script's key
*/

const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbx5ehslilcnulpvrMXSjk9ec-Uy74RjMN4BPMdbtfjGalDXtpTQcSYrqzGl417OGcAO/exec';
const CONTACT = 'Please contact KnowledgeEmpowers on www.knowledgeempowers.online.';
const MAX_DEVICES = 2, WRONG_TRIES = 5, WAIT_MINUTES = 10, SWAP_AFTER_DAYS = 21;

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = [].concat(params.path || []).join('/');
  if (request.method !== 'POST') return json({ ok: false, msg: 'Not found.' }, 404);
  let body;
  try { body = JSON.parse(await request.text() || '{}'); } catch (e) { return json(fail('Bad request.')); }
  try {
    if (path === 'wb') return json(await workbooks(body, env, context));
    if (path === 'sync') return await sync(body, env);
  } catch (e) {
    return json(fail('Something went wrong. Please try again.'));
  }
  return json({ ok: false, msg: 'Not found.' }, 404);
}

/* ---------------- the workbooks page ---------------- */
async function workbooks(b, env, context) {
  const a = Array.isArray(b.args) ? b.args : [];
  switch (b.fn) {
    case 'signIn': return signIn(a[0], a[1], env, context);
    case 'openTopic': return openTopic(a[0], a[1], a[2], env);
    case 'saveProgress': return progress('save', a[0], a[1], a[2], a[3], env);
    case 'loadProgress': return progress('load', a[0], a[1], a[2], '', env);
    default: return fail('Unknown request.');
  }
}

async function signIn(code, deviceId, env, context) {
  const all = await getCodes(env);
  const r = await check(code, deviceId, null, false, all, env, context);
  if (!r.ok) return r;
  return {
    ok: true, name: r.name, ends: r.ends, code: r.code, terms: all.terms || {},
    topics: (all.topics || []).filter(t => t.ready).map(t => ({ no: t.no, key: t.key, title: t.title, grades: t.grades, term: t.term, ready: t.ready, allowed: r.row.t.indexOf(t.key) >= 0 }))
  };
}

async function openTopic(code, deviceId, key, env) {
  const all = await getCodes(env);
  const t = (all.topics || []).filter(x => x.key === key)[0];
  if (!t) return fail('That topic was not found. ' + CONTACT);
  if (!t.ready) return fail(t.title + ' is coming soon.');
  const r = await check(code, deviceId, t, true, all, env);
  if (!r.ok) return r;
  const data = await env.KE.get('topic:' + key);
  if (!data) return fail('Setup problem: ' + t.title + ' is not on the website yet. ' + CONTACT);
  return { ok: true, name: r.name, ends: r.ends, code: r.code, data: data };
}

// Progress: check the code and device here, then pass it on to Apps Script (Google Drive).
async function progress(mode, code, deviceId, key, state, env) {
  const all = await getCodes(env);
  const t = (all.topics || []).filter(x => x.key === key)[0];
  if (!t) return { ok: false };
  const r = await check(code, deviceId, t, true, all, env);
  if (!r.ok || !r.knownDevice) return { ok: false };
  if (mode === 'save' && (typeof state !== 'string' || state.length < 2 || state.length > 4000000)) return { ok: false };
  const syncKey = await env.KE.get('sync:key');
  if (!syncKey) return { ok: false };
  try {
    const res = await fetch(APPS_SCRIPT, { method: 'POST', body: JSON.stringify({ fn: 'progressFor', key: syncKey, args: [mode, r.code, key, state] }) });
    return await res.json();
  } catch (e) { return { ok: false }; }
}

/* The same rules as checkAccess_ in Code.gs. checkOnly: look, but do not record the visit. */
async function check(code, deviceId, topic, checkOnly, all, env, context) {
  code = normaliseCode(code);
  deviceId = String(deviceId || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
  if (!deviceId) return fail('This browser is blocking the workbook. Please try another browser.');

  // 1. Too many wrong tries from this device?
  const failKey = 'fail:' + deviceId;
  const fails = Number(await env.KE.get(failKey) || 0);
  if (fails >= WRONG_TRIES) return fail('Too many wrong codes. Please wait ' + WAIT_MINUTES + ' minutes and try again.');
  const wrong = async msg => { await env.KE.put(failKey, String(fails + 1), { expirationTtl: WAIT_MINUTES * 60 }); return fail(msg); };
  if (!code) return wrong('Please type your code.');

  const row = (all.codes || {})[code];
  if (!row) return wrong('That code is not right. Please check it and try again.');
  if (fails) await env.KE.delete(failKey);                           // a real code: reset the wrong-try count

  // 2. Switched on?  3. Allowed this topic?  4. Still inside the paid term?
  if (row.a !== true) return fail('This code is switched off. ' + CONTACT);
  if (topic && row.t.indexOf(topic.key) < 0) return fail('Your code does not include ' + topic.title + '. To add it, please contact KnowledgeEmpowers on www.knowledgeempowers.online.');
  if (!row.e) return fail('This code is not finished being set up (no term end date). ' + CONTACT);
  const today = todaySA();
  if (today > row.e) return fail('Your access ended on ' + row.en + '. ' + CONTACT.replace('Please contact', 'To renew, please contact'));

  // 5. Devices: this one, or room for one more, or swap out one not used for a long time.
  const max = Number(row.m) || MAX_DEVICES;
  const rec = await getDevices(env, code, row);
  const devices = rec.d;
  const mine = devices.filter(d => d.id === deviceId)[0];
  let changed = false;
  if (mine) { if (mine.last !== today) { mine.last = today; changed = true; } }
  else if (devices.length < max) { devices.push({ id: deviceId, last: today }); changed = true; }
  else {
    devices.sort((x, y) => (x.last < y.last ? -1 : 1));
    if (daysBetween(devices[0].last, today) >= SWAP_AFTER_DAYS) { devices[0] = { id: deviceId, last: today }; changed = true; }
    else return fail('This code is already used on ' + max + ' devices. ' + CONTACT.replace('Please contact', 'To move it to this device, please contact'));
  }

  // 6. Record the visit (when signing in, and only when something changed: a new device or a new day).
  if (!checkOnly && changed) {
    rec.used = (Number(rec.used) || 0) + 1; rec.lastUsed = new Date().toISOString();
    await env.KE.put('dev:' + code, JSON.stringify(rec));
    if (context) context.waitUntil(tellSheet(env, code, rec));        // keeps the Subscribers sheet up to date
  }
  return { ok: true, name: row.n || '', ends: row.en, code: code, row: row, knownDevice: !!mine };
}

// Sends the visit to Apps Script, which writes Devices, Last used and Times used in the sheet.
async function tellSheet(env, code, rec) {
  try {
    const syncKey = await env.KE.get('sync:key');
    if (!syncKey) return;
    await fetch(APPS_SCRIPT, { method: 'POST', body: JSON.stringify({ fn: 'visit', key: syncKey,
      args: [code, rec.d.map(d => d.id + '@' + d.last).join(', '), rec.lastUsed, rec.used] }) });
  } catch (e) {}
}

/* ---------------- from Apps Script ---------------- */
async function sync(b, env) {
  const key = String(b.key || '');
  if (key.length < 32) return json({ ok: false, msg: 'No key.' }, 403);
  const known = await env.KE.get('sync:key');
  if (b.action === 'hello') {                                        // the first contact sets the key
    if (!known) { await env.KE.put('sync:key', key); return json({ ok: true, registered: 'new' }); }
    return known === key ? json({ ok: true, registered: 'same' }) : json({ ok: false, msg: 'A different key is already set.' }, 403);
  }
  if (!known || known !== key) return json({ ok: false, msg: 'Wrong key.' }, 403);

  if (b.action === 'codes') {                                        // the whole code list and topic list
    await env.KE.put('codes', JSON.stringify({ codes: b.codes || {}, topics: b.topics || [], terms: b.terms || {}, at: new Date().toISOString() }));
    let seeded = 0;
    if (b.devices) {                                                 // first time: copy devices from the sheet
      for (const code of Object.keys(b.devices)) {
        if (await env.KE.get('dev:' + code) === null && b.devices[code].d.length) { await env.KE.put('dev:' + code, JSON.stringify(b.devices[code])); seeded++; }
      }
    }
    return json({ ok: true, codes: Object.keys(b.codes || {}).length, seeded: seeded });
  }
  if (b.action === 'topic') {                                        // one topic's questions
    if (!b.k || typeof b.data !== 'string' || !b.data) return json({ ok: false, msg: 'No topic.' });
    await env.KE.put('topic:' + b.k, b.data);
    return json({ ok: true, k: b.k, size: b.data.length });
  }
  if (b.action === 'clearDevices') {                                 // the sheet's "Clear devices" menu
    await env.KE.delete('dev:' + normaliseCode(b.code));
    return json({ ok: true });
  }
  return json({ ok: false, msg: 'Unknown action.' });
}

/* ---------------- helpers ---------------- */
async function getCodes(env) {
  try { return JSON.parse(await env.KE.get('codes') || '{}'); } catch (e) { return {}; }
}
async function getDevices(env, code, row) {
  let rec = null;
  try { rec = JSON.parse(await env.KE.get('dev:' + code) || 'null'); } catch (e) {}
  return rec && Array.isArray(rec.d) ? rec : { d: [], used: 0, lastUsed: '' };
}
function normaliseCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function todaySA() { return new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10); }   // Africa/Johannesburg (UTC+2)
function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
function fail(msg) { return { ok: false, msg: msg }; }
function json(o, status) {
  return new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
