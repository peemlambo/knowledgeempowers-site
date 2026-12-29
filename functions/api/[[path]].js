/* KnowledgeEmpowers · online workbooks back office on Cloudflare
   =============================================================
   Two addresses on the website:

   /api/wb    The workbooks page talks to this (same messages as the old Apps Script link):
              signIn, openTopic   answered here, from the private store, in a fraction of a second
              saveProgress, loadProgress   checked here, then passed on to Apps Script, which keeps
                                           progress in Google Drive (learners never wait for it)

   /api/paystack  Paystack tells the website about each payment here. The message is checked with the
              Paystack secret key (kept in the Cloudflare setting PAYSTACK_SECRET_KEY, never in this code),
              then checked again with Paystack itself. For products that include online access, Apps Script
              adds the learner to the Subscribers sheet, makes the code and emails it to the parent.
   /api/paid  The thank-you page asks here for the code of the payment that just went through.

   /api/sync  Only the Digital Workbooks Apps Script uses this. It sends the code list (worked
              out from the Subscribers sheet) and each topic's questions. The first time it
              connects it introduces its own secret key; after that only that key is accepted.

   The private store (Workers KV, bound as KE) holds:
     codes          every code: name, active, end date, max devices, the topics it opens; plus topic list
     topic:<key>    a topic's questions, exactly as in its T_ file
     dev:<CODE>     the devices a code is used on, and its use count
     fail:<device>  wrong-code count, kept for 10 minutes
     sync:key       the Apps Script's key
     pay:<ref>      one Paystack payment: what was bought and, once made, the learner's code (kept 60 days)
*/

const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbx5ehslilcnulpvrMXSjk9ec-Uy74RjMN4BPMdbtfjGalDXtpTQcSYrqzGl417OGcAO/exec';
const CONTACT = 'Please contact KnowledgeEmpowers on www.knowledgeempowers.online.';
const MAX_DEVICES = 2, WRONG_TRIES = 5, WAIT_MINUTES = 10, SWAP_AFTER_DAYS = 21;

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = [].concat(params.path || []).join('/');
  if (request.method !== 'POST') return json({ ok: false, msg: 'Not found.' }, 404);
  if (path === 'paystack') return paystackHook(request, env, context);
  let body;
  try { body = JSON.parse(await request.text() || '{}'); } catch (e) { return json(fail('Bad request.')); }
  try {
    if (path === 'wb') return json(await workbooks(body, env, context));
    if (path === 'sync') return await sync(body, env);
    if (path === 'paid') return json(await paidLookup(body, env));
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


/* ---------------- Paystack payments ---------------- */
// Products that include a year of online workbooks. Slug = the end of the paystack.shop/pay/ link.
const CODE_PRODUCTS = {
  'ke-online-4-9':      { price: 149,  series: '4-9',   what: 'Online maths workbooks, Grades 4 to 9' },
  'ke-online-10-12':    { price: 199,  series: '10-12', what: 'Online maths workbooks, Grades 10 to 12' },
  'ke-kit-4-7':         { price: 478,  series: '4-9',   what: 'Maths Starter Kit, Grades 4 to 7' },
  'ke-kit-8-9':         { price: 578,  series: '4-9',   what: 'Maths Starter Kit, Grades 8 to 9' },
  'ke-kit-10-12':       { price: 628,  series: '10-12', what: 'Maths Starter Kit, Grades 10 to 12' },
  'ke-kit-4-7-calc':    { price: 897,  series: '4-9',   what: 'Maths Starter Kit with calculator, Grades 4 to 7' },
  'ke-kit-8-9-calc':    { price: 997,  series: '4-9',   what: 'Maths Starter Kit with calculator, Grades 8 to 9' },
  'ke-kit-10-12-calc':  { price: 1047, series: '10-12', what: 'Maths Starter Kit with calculator, Grades 10 to 12' },
  'ke-offer-4-9':       { price: 378,  series: '4-9',   what: 'Back-to-school offer, Grades 4 to 9' },
  'ke-offer-10-12':     { price: 428,  series: '10-12', what: 'Back-to-school offer, Grades 10 to 12' },
  'ke-test-online':     { price: 10,   series: '4-9',   what: 'TEST: online maths workbooks', test: true }
};

async function paystackHook(request, env, context) {
  const raw = await request.text();
  const secret = env.PAYSTACK_SECRET_KEY;
  if (!secret) return new Response('not set up', { status: 503 });
  const sig = request.headers.get('x-paystack-signature') || '';
  const good = await hmacOk(secret, raw, sig);
  let ev; try { ev = JSON.parse(raw); } catch (e) { ev = {}; }
  // a short note of the last message from Paystack (no keys, no personal details), for checking the setup
  const kind = /^sk_test_/.test(secret) ? 'test key' : /^sk_live_/.test(secret) ? 'live key' : 'not a secret key';
  try { await env.KE.put('hook:last', JSON.stringify({ at: new Date().toISOString(), signed: !!sig, signatureOk: good, key: kind, event: ev.event || '', domain: (ev.data && ev.data.domain) || '' }), { expirationTtl: 30 * 86400 }); } catch (e) {}
  if (!good) return new Response('bad signature', { status: 401 });
  if (ev.event !== 'charge.success' || !ev.data || !ev.data.reference) return new Response('ok');
  context.waitUntil(handlePayment(String(ev.data.reference), env).catch(e => save(env, 'pay:' + String(ev.data.reference), { state: 'error', msg: String(e && e.message || e).slice(0, 200) })));
  return new Response('ok');                                          // answer Paystack at once; the work carries on
}

async function handlePayment(ref, env) {
  const key = 'pay:' + ref;
  if (await env.KE.get(key)) return;                                  // already handled (Paystack can send twice)
  await env.KE.put(key, JSON.stringify({ state: 'checking', at: new Date().toISOString() }), { expirationTtl: 60 * 86400 });
  // check the payment with Paystack itself
  const r = await fetch('https://api.paystack.co/transaction/verify/' + encodeURIComponent(ref), { headers: { Authorization: 'Bearer ' + env.PAYSTACK_SECRET_KEY } });
  const v = await r.json().catch(() => ({}));
  const d = v && v.data;
  if (!v.status || !d || d.status !== 'success' || d.currency !== 'ZAR') return save(env, key, { state: 'not-paid' });
  const md = typeof d.metadata === 'string' ? safeJson(d.metadata) : (d.metadata || {});
  const slug = slugFrom(md.referrer) || slugFrom(md.page_url) || slugFrom(d.metadata && d.metadata.referrer);
  const prod = CODE_PRODUCTS[slug];
  if (!prod) return save(env, key, { state: 'no-code-needed', slug: slug || '' });
  if (Math.round(d.amount) !== prod.price * 100) return save(env, key, { state: 'amount-mismatch', slug: slug });
  if (prod.test && d.domain === 'live') return save(env, key, { state: 'test-page-live', slug: slug });
  const f = {}; (md.custom_fields || []).forEach(x => { f[String(x.display_name || x.variable_name || '').toLowerCase()] = String(x.value || '').trim(); });
  const cust = d.customer || {};
  const order = {
    reference: ref, slug: slug, product: prod.what, series: prod.series, amount: prod.price,
    learner: f["learner's name"] || [cust.first_name, cust.last_name].filter(Boolean).join(' '),
    grade: f["learner's grade"] || '',
    parent: [cust.first_name, cust.last_name].filter(Boolean).join(' '),
    email: cust.email || '', phone: cust.phone || md.phone || '', paidAt: d.paid_at || '', test: d.domain !== 'live'
  };
  await save(env, key, { state: 'making-code', slug: slug, learner: order.learner });
  // Apps Script adds the learner to the Subscribers sheet, makes the code, emails it and sends the new code list here
  const syncKey = await env.KE.get('sync:key');
  let res = {};
  try {
    const a = await fetch(APPS_SCRIPT, { method: 'POST', body: JSON.stringify({ fn: 'newOrder', key: syncKey, args: [order] }) });
    res = await a.json();
  } catch (e) {}
  if (!res || !res.ok || !res.code) return save(env, key, { state: 'sheet-failed', slug: slug, learner: order.learner, msg: (res && res.msg) || '' });
  await save(env, key, { state: 'done', slug: slug, learner: order.learner, code: res.code, ends: res.ends || '' });
}

// The thank-you page: ?reference=... from Paystack. Gives the code once it is made.
async function paidLookup(b, env) {
  const ref = String(b.reference || '').slice(0, 100);
  if (!ref) return fail('No reference.');
  if (ref === 'setup-check') { const k = env.PAYSTACK_SECRET_KEY || ''; return { ok: true, key: !k ? 'none' : /^sk_test_/.test(k) ? 'test key' : /^sk_live_/.test(k) ? 'live key' : 'not a secret key', last: safeJson(await env.KE.get('hook:last') || 'null'), pay: b.check ? (({ state, slug, msg, at }) => ({ state, slug, msg, at }))(safeJson(await env.KE.get('pay:' + String(b.check).slice(0, 100)) || '{}')) : null }; }
  let rec = null; try { rec = JSON.parse(await env.KE.get('pay:' + ref) || 'null'); } catch (e) {}
  if (!rec) return { ok: true, state: 'waiting' };
  if (rec.state === 'done') return { ok: true, state: 'done', code: rec.code, learner: firstName(rec.learner), ends: rec.ends };
  if (rec.state === 'checking' || rec.state === 'making-code') return { ok: true, state: 'waiting' };
  if (rec.state === 'no-code-needed') return { ok: true, state: 'no-code' };
  return { ok: true, state: 'by-hand' };                              // anything else: KnowledgeEmpowers sends it on WhatsApp
}

async function save(env, key, o) { o.at = new Date().toISOString(); await env.KE.put(key, JSON.stringify(o), { expirationTtl: 60 * 86400 }); }
function slugFrom(u) { const m = String(u || '').match(/paystack\.shop\/pay\/([a-z0-9-]+)/i); return m ? m[1].toLowerCase() : ''; }
function safeJson(t) { try { return JSON.parse(t); } catch (e) { return {}; } }
function firstName(n) { return String(n || '').split(/\s+/)[0]; }
async function hmacOk(secret, raw, sig) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)));
  const hex = [...mac].map(x => x.toString(16).padStart(2, '0')).join('');
  if (hex.length !== sig.length) return false;
  let diff = 0; for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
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
