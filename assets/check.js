/* KnowledgeEmpowers · free topic checks (diagnostic engine)
   The learner writes their working line by line on an on-screen keypad. Each line is worked out exactly
   by code (fractions as fractions, letters by trying several values of x): no AI, nothing sent away while
   they work, no marks shown. The first line that stops being equal to the question is compared with known
   wrong steps and the matching misunderstanding is named for the parent. Multiple-choice options each
   point to one misunderstanding. Each topic page calls KECheck({...}) with its own tasks. */
(function () {
  var WA = '27615818059';
  var BOOK = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3YCo4xJK479yPtkyK_BtLDKMecV4cOfd_gk-DPgYD-8Uv1btmAdCrs-5E2KpJEd0wrQs0_j1pI';   // the lesson booking page (Google Calendar); empty = book on WhatsApp only
  var LIVE = /knowledgeempowers\.online$/.test(location.hostname);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function F(n, d) { return '<span class="fr"><span class="n">' + n + '</span><span class="d">' + d + '</span></span>'; }
  function M(w, n, d) { return '<span class="mx">' + w + F(n, d) + '</span>'; }
  function X(s) { return '<i>' + (s || 'x') + '</i>'; }
  function P(b, e) { return b + '<sup>' + e + '</sup>'; }
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', 'x': 'ˣ', 'n': 'ⁿ' };
  function plain(s) {   // text for WhatsApp: no tags, powers as small raised characters
    return String(s).replace(/<sup>(.*?)<\/sup>/g, function (m, e) { return e.replace(/<[^>]+>/g, '').split('').map(function (c) { return SUP[c] || c; }).join(''); }).replace(/<[^>]+>/g, '');
  }

  /* ---------- exact fractions ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function R(n, d) { if (d === 0) throw 'zero'; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function add(a, b) { return R(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return R(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return R(a.n * b.n, a.d * b.d); }
  function div(a, b) { if (b.n === 0) throw 'zero'; return R(a.n * b.d, a.d * b.n); }
  function pw(a, e) { if (e < 0 && a.n === 0) throw 'zero'; var r = R(1, 1), b = e < 0 ? R(a.d, a.n) : a; for (var i = 0; i < Math.abs(e); i++) r = mul(r, b); return r; }
  function same(a, b) { return a.n === b.n && a.d === b.d; }
  function sqrtR(a) { if (a.n < 0) throw 'neg'; var sn = Math.round(Math.sqrt(a.n)), sd = Math.round(Math.sqrt(a.d)); if (sn * sn !== a.n || sd * sd !== a.d) throw 'surd'; return R(sn, sd); }
  function numR(v) {
    var p = v.replace('.', ',').split(','), f = p[1] || '';
    if (p[0] === '' && f === '') throw 'empty';
    return R(+(p[0] + f || 0), Math.pow(10, f.length));
  }

  /* ---------- plain text to tokens (for answers and known wrong steps): "2x + 6", "(x+2)(x+3)", "x^7", "3 1/2", "-3" ---------- */
  function tok(s) {
    var T = [], i = 0; s = s.replace(/-/g, '−').replace(/\*/g, '×').replace(/\//g, '/');
    while (i < s.length) {
      var c = s.charAt(i), m;
      if (c === ' ') { i++; continue; }
      if ((m = /^(\d+)\/(\d+)/.exec(s.slice(i)))) { T.push({ t: 'fr', n: m[1], d: m[2] }); i += m[0].length; continue; }
      if ((m = /^\d+(,\d+)?/.exec(s.slice(i)))) { T.push({ t: 'num', v: m[0] }); i += m[0].length; continue; }
      if (c === '^') { m = /^\^(−?\d+)/.exec(s.slice(i)); T.push({ t: 'pow', v: m[1] }); i += m[0].length; continue; }
      if (c === 'x') { T.push({ t: 'x' }); i++; continue; }
      if ('+−×÷'.indexOf(c) >= 0) { T.push({ t: 'op', v: c }); i++; continue; }
      if ('()=%√'.indexOf(c) >= 0) { T.push({ t: c }); i++; continue; }
      if (s.slice(i, i + 2) === 'or') { T.push({ t: 'or' }); i += 2; continue; }
      throw 'bad text ' + s;
    }
    return T;
  }

  /* ---------- reading one line ---------- */
  var MSG = { empty: 'Fill in the empty box first.', zero: 'You can’t divide by 0.', br: 'Check the brackets.',
              miss: 'Something is missing after the sign.', sign: 'Put a sign (+ − × ÷) between the numbers.', none: 'Write something on this line first.',
              x: 'Put the number in place of x on this line.', surd: 'Work this square root out first; it must come out exactly.', neg: 'There is no square root of a negative number.', or: 'Write = on each side of “or”, like x = 2 or x = 3.', eq: 'Write one = sign on each line.', noeq: 'No = needed: each new line already starts with =.' };
  function parse(toks, xv) {
    var i = 0;
    if (!toks.length) throw 'none';
    function peek() { return toks[i]; }
    function starts(t) { return t && (t.t === 'x' || t.t === '(' || t.t === '√'); }
    function expr() {
      var v = term();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '−')) { var o = toks[i++].v, r = term(); v = o === '+' ? add(v, r) : sub(v, r); }
      return v;
    }
    function term() {
      var v = factor();
      for (;;) {
        var p = peek();
        if (p && p.t === 'op' && (p.v === '×' || p.v === '÷')) { i++; var r = factor(); v = p.v === '×' ? mul(v, r) : div(v, r); }
        else if (p && p.t === 'sf') { i++; if (!/^−?\d+$/.test(p.v)) throw 'empty'; v = mul(v, pw(R(10, 1), +p.v.replace('−', '-'))); }
        else if (starts(p)) v = mul(v, factor());   // 3x, 2(x + 3), (x + 2)(x + 3)
        else return v;
      }
    }
    function factor() {
      var p = peek();
      if (!p) throw 'miss';
      if (p.t === 'op' && p.v === '−') { i++; var f = factor(); return R(-f.n, f.d); }
      if (p.t === '√') { i++; return sqrtR(factor()); }
      var v = atom();
      for (;;) {
        var q = peek();
        if (q && q.t === 'pow') { i++; if (!/^−?\d+$/.test(q.v)) throw 'empty'; v = pw(v, +q.v.replace('−', '-')); }
        else if (q && q.t === '%') { i++; v = div(v, R(100, 1)); }
        else return v;
      }
    }
    function frac(t) { if (t.n === '' || t.d === '') throw 'empty'; return R(+t.n, +t.d); }
    function atom() {
      var p = toks[i++];
      if (!p) throw 'miss';
      if (p.t === 'num') {
        var v = numR(p.v), q = peek();
        if (q && q.t === 'fr' && /^\d+$/.test(p.v)) { i++; return add(v, frac(q)); }   // mixed number
        return v;
      }
      if (p.t === 'fr') return frac(p);
      if (p.t === 'x') { if (!xv) throw 'x'; return xv; }
      if (p.t === '(') { var e = expr(); if (!peek() || peek().t !== ')') throw 'br'; i++; return e; }
      if (p.t === 'op') throw 'miss';
      if (p.t === '=') throw 'miss';
      throw 'br';
    }
    var v = expr();
    if (i < toks.length) throw (toks[i].t === ')' ? 'br' : toks[i].t === '=' ? 'eq' : 'sign');
    return v;
  }
  var XS = [R(2, 1), R(3, 1), R(5, 1), R(-13, 7), R(1, 2), R(7, 3)];   // chosen to avoid the roots of the denominators in the questions
  function hasX(toks) { return toks.some(function (t) { return t.t === 'x'; }); }
  function vec(toks) { return XS.map(function (x) { return parse(toks, x); }); }   // the value at several x
  function sameV(a, b) { for (var i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false; return true; }
  function split(toks) { var k = -1; toks.forEach(function (t, i) { if (t.t === '=') k = i; }); return k < 0 ? null : [toks.slice(0, k), toks.slice(k + 1)]; }
  function parts(toks) { var out = [[]]; toks.forEach(function (t) { if (t.t === 'or') out.push([]); else out[out.length - 1].push(t); }); return out; }
  function eqVec1(toks) { var s = split(toks); var L = vec(s[0]), Rr = vec(s[1]); return L.map(function (v, i) { return sub(v, Rr[i]); }); }
  function eqVec(toks) { var P = parts(toks).map(eqVec1); return P[0].map(function (v, i) { var r = v; for (var k = 1; k < P.length; k++) r = mul(r, P[k][i]); return r; }); }
  function rootsVec(s) { var rs = s.split('|').map(function (r) { return parse(tok(r), null); }); return XS.map(function (xv) { var r = R(1, 1); rs.forEach(function (q) { r = mul(r, sub(xv, q)); }); return r; }); }
  function equiv(f, g) {   // f = k·g with k not 0
    var k = null;
    for (var i = 0; i < g.length; i++) if (g[i].n !== 0) { k = div(f[i], g[i]); break; }
    if (!k || k.n === 0) return false;
    for (i = 0; i < g.length; i++) if (!same(f[i], mul(k, g[i]))) return false;
    return true;
  }
  function root(f) {   // the solution of a linear equation from its values at x = 2 and x = 3
    var a = sub(f[1], f[0]); if (a.n === 0) return null;
    var b = sub(f[0], mul(a, XS[0])); var r = div(R(-b.n, b.d), a);
    for (var i = 0; i < XS.length; i++) if (!same(f[i], add(mul(a, XS[i]), b))) return null;   // not linear
    return r;
  }
  function single(toks) {
    var t = toks[0] && toks[0].t === 'op' && toks[0].v === '−' ? toks.slice(1) : toks;
    if (t.length === 1) return t[0].t === 'num' || t[0].t === 'fr';
    if (t.length === 2 && t[0].t === 'num' && t[1].t === '%') return true;
    return t.length === 2 && t[0].t === 'num' && /^\d+$/.test(t[0].v) && t[1].t === 'fr';
  }
  function simplest(toks) {
    var t = toks.filter(function (x) { return x.t !== 'op'; }), f = t[t.length - 1];
    if (!f || f.t !== 'fr') return true;
    if (gcd(+f.n, +f.d) !== 1 || +f.d === 1) return false;
    if (t.length === 2 && +f.n >= +f.d) return false;
    return true;
  }
  function solved(toks) { return parts(toks).every(solved1); }
  function solved1(toks) {   // x = 5
    var s = split(toks); if (!s) return false;
    return (s[0].length === 1 && s[0][0].t === 'x' && !hasX(s[1]) && single(s[1])) || (s[1].length === 1 && s[1][0].t === 'x' && !hasX(s[0]) && single(s[0]));
  }
  function terms(toks) {   // top-level terms: [{deg, br}]
    var out = [], cur = [], d = 0;
    toks.forEach(function (t, i) {
      if (t.t === '(') d++; if (t.t === ')') d--;
      if (d === 0 && t.t === 'op' && (t.v === '+' || t.v === '−') && i > 0 && toks[i - 1].t !== 'op' && toks[i - 1].t !== '(') { out.push(cur); cur = []; }
      else cur.push(t);
    });
    out.push(cur);
    return out.map(function (c) {
      var deg = 0, br = false;
      c.forEach(function (t, i) { if (t.t === '(') br = true; if (t.t === 'x') deg += (c[i + 1] && c[i + 1].t === 'pow') ? +c[i + 1].v : 1; });
      return { deg: deg, br: br, n: c.filter(function (t) { return t.t === 'x'; }).length };
    });
  }
  function formOk(form, toks) {
    var T = terms(toks);
    if (form === 'collect' || form === 'expand') {
      var seen = {};
      for (var i = 0; i < T.length; i++) { if (T[i].br || seen[T[i].deg]) return false; seen[T[i].deg] = 1; }
      return true;
    }
    if (form === 'factor') return T.length === 1 && T[0].br;
    if (form === 'power') return T.length === 1 && T[0].n === 1 && !T[0].br;
    if (form === 'single') return T.length === 1;
    if (form === 'full' || form === 'lowfrac') {   // fully factorised: every bracket is linear (or allowed) with no common number left inside
      if (T.length !== 1) return false;
      var groups = [], d = 0, cur = null;
      toks.forEach(function (t) {
        if (t.t === '(') { d++; if (d === 1) { cur = []; return; } }
        if (t.t === ')') { d--; if (d === 0) { groups.push(cur); cur = null; return; } }
        if (cur) cur.push(t);
      });
      if (!groups.length) return form === 'lowfrac';
      return groups.every(function (g) {
        var GT = terms(g), deg = 0; GT.forEach(function (q) { if (q.deg > deg) deg = q.deg; });
        if (deg > 1 && form === 'full') return false;
        if (deg > 1 && form === 'lowfrac' && GT.length > 1) return false;
        var nums = [], cur2 = [], dd = 0; g.forEach(function (t, i) { if (dd === 0 && t.t === 'op' && (t.v === '+' || t.v === '−') && i > 0) { nums.push(cur2); cur2 = []; } else cur2.push(t); if (t.t === '(') dd++; if (t.t === ')') dd--; });
        nums.push(cur2);
        if (nums.length < 2) return true;
        var gg = 0; nums.forEach(function (q) { var f = q.filter(function (t) { return t.t !== 'op'; })[0]; gg = gcd(gg, f && f.t === 'num' && /^\d+$/.test(f.v) ? +f.v : 1); });
        return gg === 1;
      });
    }
    if (form === 'csq') return T.length <= 2 && toks.some(function (t, i) { return t.t === ')' && toks[i + 1] && toks[i + 1].t === 'pow' && toks[i + 1].v === '2'; });
    return true;
  }
  function show(toks, act, slot) {
    var h = '';
    toks.forEach(function (t, k) {
      var on = act && k === toks.length - 1;
      function sl(v, nm) { var a = on && slot === nm; return '<span class="slot' + (a ? ' on' : '') + (v === '' ? ' empty' : '') + '"' + (on ? ' data-s="' + nm + '"' : '') + '>' + esc(v) + (a ? '<i class="caret"></i>' : '') + '</span>'; }
      var prev = toks[k - 1];
      if (t.t === 'num') h += esc(t.v);
      else if (t.t === 'fr') h += '<span class="fr"><span class="n">' + sl(t.n, 'n') + '</span><span class="d">' + sl(t.d, 'd') + '</span></span>';
      else if (t.t === 'op') h += (k === 0 || prev.t === 'op' || prev.t === '(' || prev.t === '=') && t.v === '−' ? '−' : ' ' + t.v + ' ';
      else if (t.t === 'pow') h += '<sup>' + sl(t.v, 'e') + '</sup>';
      else if (t.t === 'sf') h += ' × 10<sup>' + sl(t.v, 'e') + '</sup>';
      else if (t.t === 'x') h += '<i>' + VAR + '</i>';
      else if (t.t === '=') h += ' = ';
      else if (t.t === 'or') h += ' <span class="orw">or</span> ';
      else h += t.t;
    });
    if (act && !slot) h += '<i class="caret"></i>';
    return h;
  }

  /* ---------- pictures ---------- */
  var SV = {
    numberLine: function (lo, hi, at, labels) {   // ticks from lo to hi, an arrow at "at", numbers only at "labels"
      var W = 520, pad = 26, step = (W - 2 * pad) / (hi - lo), h = '<svg class="vis" viewBox="0 0 ' + W + ' 86" role="img" aria-label="Number line"><line x1="8" y1="50" x2="' + (W - 8) + '" y2="50" stroke="#222" stroke-width="2"/>' +
        '<path d="M8 50l10-6v12zM' + (W - 8) + ' 50l-10-6v12z" fill="#222"/>';
      for (var v = lo; v <= hi; v++) { var x = pad + (v - lo) * step; h += '<line x1="' + x + '" y1="43" x2="' + x + '" y2="57" stroke="#222" stroke-width="' + (v === 0 ? 2.5 : 1.5) + '"/>'; if (labels.indexOf(v) >= 0) h += '<text x="' + x + '" y="78" text-anchor="middle" font-size="16" fill="#222">' + (v < 0 ? '−' + (-v) : v) + '</text>'; }
      var ax = pad + (at - lo) * step;
      return h + '<path d="M' + ax + ' 38l-7-14h14z" fill="#7A0000"/><line x1="' + ax + '" y1="6" x2="' + ax + '" y2="26" stroke="#7A0000" stroke-width="3"/></svg>';
    },
    bar: function (parts, shaded) {
      var W = 420, w = W / parts, h = '<svg class="vis" viewBox="0 0 ' + (W + 4) + ' 64" role="img" aria-label="Bar in equal parts">';
      for (var i = 0; i < parts; i++) h += '<rect x="' + (2 + i * w) + '" y="2" width="' + w + '" height="56" fill="' + (i < shaded ? '#C98A8A' : '#fff') + '" stroke="#222" stroke-width="1.5"/>';
      return h + '</svg>';
    },
    graph: function (fn, marks, small, R, asy) {   // axes from −R to R (5 by default); fn(x) gives y; marks: [[x, y, label, dx, dy]]
      R = R || 5;
      var S = small ? 150 : 240, u = S / (2 * R + 2), o = S / 2, fs = small ? 11 : 13, h = '<svg class="vis' + (small ? ' sm' : '') + '" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="Graph">';
      for (var k = -R; k <= R; k++) { var p = o + k * u; h += '<line x1="' + p + '" y1="' + u + '" x2="' + p + '" y2="' + (S - u) + '" stroke="#EEE6E6"/><line x1="' + u + '" y1="' + p + '" x2="' + (S - u) + '" y2="' + p + '" stroke="#EEE6E6"/>'; }
      h += '<line x1="' + (u * .4) + '" y1="' + o + '" x2="' + (S - u * .4) + '" y2="' + o + '" stroke="#222" stroke-width="1.5"/><line x1="' + o + '" y1="' + (S - u * .4) + '" x2="' + o + '" y2="' + (u * .4) + '" stroke="#222" stroke-width="1.5"/>' +
        '<text x="' + (S - 2) + '" y="' + (o + fs + 2) + '" font-size="' + fs + '" text-anchor="end" font-style="italic">x</text><text x="' + (o - 5) + '" y="' + (fs) + '" font-size="' + fs + '" font-style="italic" text-anchor="end">y</text>';
      if (asy) { if (asy.h != null) h += '<line x1="' + u + '" y1="' + (o - asy.h * u) + '" x2="' + (S - u) + '" y2="' + (o - asy.h * u) + '" stroke="#8A8080" stroke-dasharray="4 3"/>'; if (asy.v != null) h += '<line x1="' + (o + asy.v * u) + '" y1="' + u + '" x2="' + (o + asy.v * u) + '" y2="' + (S - u) + '" stroke="#8A8080" stroke-dasharray="4 3"/>'; }
      var d = '', first = true, prev = null;
      for (var x = -R; x <= R + 0.001; x += R / 200) { var yv = fn(x); if (!isFinite(yv) || yv < -R || yv > R || (prev !== null && Math.abs(yv - prev) > R)) { first = true; prev = isFinite(yv) ? yv : null; continue; } prev = yv; d += (first ? 'M' : 'L') + (o + x * u).toFixed(1) + ' ' + (o - yv * u).toFixed(1); first = false; }
      h += '<path d="' + d + '" fill="none" stroke="#7A0000" stroke-width="' + (small ? 2 : 2.5) + '"/>';
      (marks || []).forEach(function (m) {
        var mx = o + m[0] * u, my = o - m[1] * u;
        h += '<circle cx="' + mx + '" cy="' + my + '" r="' + (small ? 3 : 3.5) + '" fill="#7A0000"/><text x="' + (mx + (m[3] || 6)) + '" y="' + (my + (m[4] || -6)) + '" font-size="' + (small ? 12 : 15) + '" font-weight="600" fill="#222" paint-order="stroke" stroke="#fff" stroke-width="4">' + m[2] + '</text>';
      });
      return h + '</svg>';
    }
  };

  /* ---------- keypads ---------- */
  var KB = '<span class="ki"><span class="fr"><span class="n"><i class="bx"></i></span><span class="d"><i class="bx"></i></span></span></span>';
  var KEYS = {
    fr: ['fr', 'op', KB, 'Fraction'], del: ['del', 'op', '⌫', 'Delete'], pow: ['pow', 'op fn', 'a<sup>n</sup>', 'Power'],
    sf: ['sf', 'op fn', '×10<sup>n</sup>', 'Times ten to a power'], next: ['next', 'op', '→', 'Next box'], nl: ['nl', 'nl w2', 'New line', 'New line'],
    x: ['x', 'op', '<i>x</i>', 'Letter x'], '√': ['√', 'op', '√', 'Square root'], or: ['or', 'op fn', 'or', 'or (two answers)'], '=': ['=', 'op', '=', 'Equals'], '%': ['%', 'op', '%', 'Percent'], ',': [','], '(': ['('], ')': [')'],
    '÷': ['÷', 'op'], '×': ['×', 'op'], '−': ['−', 'op'], '+': ['+', 'op']
  };
  var PADS = {
    fractions: ['7', '8', '9', '÷', '(', ')', '4', '5', '6', '×', 'fr', 'del', '1', '2', '3', '−', 'pow', 'sf', '0', ',', 'next', '+', 'nl'],
    numbers: ['7', '8', '9', '÷', '(', ')', '4', '5', '6', '×', 'fr', 'del', '1', '2', '3', '−', 'pow', '%', '0', ',', 'next', '+', 'nl'],
    algebra: ['7', '8', '9', '÷', '(', ')', '4', '5', '6', '×', 'fr', 'del', '1', '2', '3', '−', 'pow', 'x', '0', '=', 'next', '+', 'nl'],
    algebra2: ['7', '8', '9', '÷', '(', ')', '4', '5', '6', '×', 'fr', 'del', '1', '2', '3', '−', 'pow', 'x', '0', '=', '√', '+', 'or', 'next', ',', 'nl'],
    cols: ['7', '8', '9', 'left', 'next', '4', '5', '6', 'up', 'down', '1', '2', '3', '0', 'del']   // column method: digits and moving between boxes
  };
  KEYS.left = ['left', 'op', '←', 'Box to the left']; KEYS.up = ['up', 'op', '↑', 'Box above']; KEYS.down = ['down', 'op', '↓', 'Box below'];
  var VAR = 'x';   // the letter a check shows: x, n for patterns, π for measurement
  function padHtml(name) {
    return PADS[name].map(function (k) { var d = KEYS[k] || [k]; if (k === 'x') d = ['x', 'op', '<i>' + VAR + '</i>', 'Letter ' + VAR]; return '<button type="button" data-k="' + d[0] + '" class="' + (d[1] || '') + '"' + (d[3] ? ' aria-label="' + d[3] + '"' : '') + '><span>' + (d[2] || d[0]) + '</span></button>'; }).join('');
  }

  /* ---------- the check ---------- */
  window.KECheck = function (C) {
    var app = document.getElementById('app');
    VAR = C.var || 'x';
    var MIS = C.mis, STAGES = C.stages, T = C.tasks;
    var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
    var dev = store.get('ke-device-id');
    if (!dev) { try { var a = new Uint8Array(12); crypto.getRandomValues(a); dev = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); store.set('ke-device-id', dev); } catch (e) { dev = 'x'; } }
    function stage(id) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i]; }
    function mis(code) { return MIS[code] || COMMON[code]; }

    /* ---- finding the step that goes wrong ---- */
    function lineVal(task, toks) {   // "20%" counts as 20 when the answer is a percentage
      var v = parse(toks, null);
      if (task.pct && toks.length && toks[toks.length - 1].t === '%') v = mul(v, R(100, 1));
      return v;
    }
    function matchTerms(task, toks) {
      var hit = null;
      if (!task.fr) return null;
      toks.forEach(function (t) {
        if (hit || t.t !== 'fr' || t.n === '' || t.d === '') return;
        var n = +t.n, d = +t.d;
        task.fr.forEach(function (o) {
          var n0 = o[0], d0 = o[1];
          if (hit || (n === n0 && d === d0)) return;
          if ((n === n0 && d !== d0 && (d % d0 === 0 || d0 % d === 0)) || (d === d0 && n !== n0 && n && (n % n0 === 0 || n0 % n === 0))) hit = 'EQUIV_ONE';
          else if (n - n0 > 0 && n - n0 === d - d0) hit = 'ADDSAME';
        });
      });
      return hit;
    }
    function diagnose(task, lines) {
      var last = lines.length - 1, mode = task.mode || 'value', i, dep = -1, code = null;
      if (mode === 'value') {
        var ans = lineVal(task, tok(task.ans)), vals = lines.map(function (l) { return lineVal(task, l); });
        if (same(vals[last], ans)) {
          if (!single(lines[last])) return { r: 'p', code: task.notdone || 'NOTDONE', bad: last };
          if (!simplest(lines[last])) return { r: 'p', code: 'SIMPLIFY', bad: last };
          return { r: 's' };
        }
        for (i = 0; i < vals.length; i++) if (!same(vals[i], ans)) { dep = i; break; }
        var m = function (k) {
          for (var j = 0; j < task.wrong.length; j++) if (same(vals[k], lineVal(task, tok(task.wrong[j][0])))) return task.wrong[j][1];
          return matchTerms(task, lines[k]);
        };
        code = m(dep) || (last !== dep ? m(last) : null);
        return { r: 'g', code: code || 'SLIP', bad: dep };
      }
      if (mode === 'expr') {
        var av = vec(tok(task.ans)), vs = lines.map(vec);
        if (sameV(vs[last], av)) return formOk(task.form, lines[last]) ? { r: 's' } : { r: 'p', code: task.notdone || 'NOTDONE', bad: last };
        for (i = 0; i < vs.length; i++) if (!sameV(vs[i], av)) { dep = i; break; }
        var me = function (k) { for (var j = 0; j < task.wrong.length; j++) if (sameV(vs[k], vec(tok(task.wrong[j][0])))) return task.wrong[j][1]; return null; };
        code = me(dep) || (last !== dep ? me(last) : null);
        return { r: 'g', code: code || 'SLIP', bad: dep };
      }
      // equations: every line should have the same solution as the question
      var g = eqVec(tok(task.eq)), fs = lines.map(eqVec);
      var ok = function (k) { return equiv(fs[k], g); };
      if (ok(last)) return solved(lines[last]) ? { r: 's' } : { r: 'p', code: task.notdone || 'NOTSOLVED', bad: last };
      for (i = 0; i < fs.length; i++) if (!ok(i)) { dep = i; break; }
      var mq = function (k) { for (var j = 0; j < task.wrong.length; j++) if (equiv(fs[k], rootsVec(task.wrong[j][0]))) return task.wrong[j][1]; return null; };
      code = mq(dep) || (last !== dep ? mq(last) : null);
      return { r: 'g', code: code || 'SLIP', bad: dep };
    }
    function check(task, toks) {
      try {
        var mode = task.mode || 'value';
        if (mode === 'eq') { var ps = parts(toks); ps.forEach(function (q) { var s = split(q); if (!s || q.filter(function (t) { return t.t === '='; }).length !== 1) throw ps.length > 1 ? 'or' : 'eq'; if (!s[0].length || !s[1].length) throw 'miss'; }); eqVec(toks); }
        else if (toks.some(function (t) { return t.t === 'or'; })) throw 'noeq';
        else if (toks.some(function (t) { return t.t === '='; })) throw 'noeq';
        else if (mode === 'expr') vec(toks);
        else parse(toks, null);
        return '';
      } catch (e) {
        if (e === 'empty') for (var i = toks.length - 1; i >= 0; i--) {
          if (toks[i].t === 'fr' && toks[i].n === '') return 'Fill in the top number of the fraction.';
          if (toks[i].t === 'fr' && toks[i].d === '') return 'Fill in the bottom number. Tap ↓ or tap the bottom box.';
        }
        return MSG[e] || MSG.sign;
      }
    }

    /* ---- column method: + − × ÷ set out in columns, like on paper ---- */
    function lay(t) {   // the rows of the sum; e = boxes to fill, sm = small carry/borrow boxes, d = the question's digits
      var c = t.col, a = c.a, b = c.b, op = c.op, rows, N;
      if (op === '÷') { N = a.length; rows = [{ k: 'r', e: 1 }, { rule: 1, roof: 1 }, { k: 'c', e: 1, sm: 1, bx: 1 }, { k: 'a', d: a, sign: b, bx: 1 }]; }
      else if (op === '×' && b.length > 1) { N = a.length + b.length + 1; rows = [{ k: 'c', e: 1, sm: 1 }, { k: 'a', d: a }, { k: 'b', d: b, sign: '×' }, { rule: 1 }, { k: 'p1', e: 1 }, { k: 'p2', e: 1, sign: '+' }, { rule: 1 }, { k: 'r', e: 1 }]; }
      else { N = Math.max(a.length, b.length) + (op === '−' ? 0 : 2); rows = [{ k: 'c', e: 1, sm: 1 }, { k: 'a', d: a }, { k: 'b', d: b, sign: op }, { rule: 1 }, { k: 'r', e: 1 }]; }
      return { N: N, rows: rows, ltr: op === '÷', ed: rows.filter(function (r) { return r.e; }) };
    }
    var ROWNAME = { c: 'carry', r: 'answer', p1: 'first row', p2: 'second row' };
    function colHtml(t, cells, o) {
      var L = lay(t), N = L.N, h = '<div class="cg" style="--n:' + N + '">';
      L.rows.forEach(function (r) {
        if (r.rule) { h += '<div class="cr rule' + (r.roof ? ' roof' : '') + '"><span class="cs"></span><span class="cl" style="grid-column:2/span ' + N + '"></span></div>'; return; }
        if (!o.edit && r.e && r.k !== 'r' && !colDigs(L, cells, r.k).trim()) return;   // the report leaves out rows the learner didn't use
        var badRow = o.bad && o.bad.k === r.k;
        h += '<div class="cr' + (r.sm ? ' sm' : '') + (r.bx ? ' bx' : '') + (badRow && o.bad.i == null ? ' badrow' : '') + '"><span class="cs">' + (r.sign ? esc(r.sign) : '') + '</span>';
        for (var i = 0; i < N; i++) {
          if (r.d) {
            var off = L.ltr ? 0 : N - r.d.length, ch = i >= off && i - off < r.d.length ? r.d.charAt(i - off) : '';
            h += '<span class="cc fx' + (r.k === 'a' && t.col.op === '−' && cells['c-' + i] ? ' st' : '') + '">' + ch + '</span>';
            continue;
          }
          var key = r.k + '-' + i, v = cells[key] || '';
          var cls = 'cc in' + (o.sel === key ? ' on' : '') + (badRow && o.bad.i === i ? ' bad' : '');
          h += o.edit ? '<button type="button" class="' + cls + '" data-c="' + key + '" aria-label="' + ROWNAME[r.k] + ' box ' + (i + 1) + '">' + v + '</button>'
                      : '<span class="' + cls + '">' + v + '</span>';
        }
        if (badRow) h += '<span class="tag">goes wrong here</span>';
        h += '</div>';
      });
      return h + '</div>';
    }
    function colDigs(L, c, k) { var s = ''; for (var i = 0; i < L.N; i++) s += c[k + '-' + i] || ' '; return s; }
    function colVal(L, c, k) {   // read a row by place value; blanks on the left are fine, a gap between digits is not
      var s = colDigs(L, c, k), u = s.replace(/ +$/, '');
      if (!s.trim()) return null;
      if (/\d +\d/.test(u)) return NaN;
      return +s.replace(/ /g, '0');
    }
    function noCarry(a, b, f) {   // the answer when nothing is carried: each column on its own, the last column written in full
      var A = String(a), B = String(b), n = Math.max(A.length, B.length), out = '';
      for (var i = 0; i < n; i++) {
        var x = +(A.charAt(A.length - 1 - i) || 0), y = +(B.charAt(B.length - 1 - i) || 0), v = f(x, y);
        out = (i === n - 1 ? String(v) : String(v % 10)) + out;
      }
      return +out;
    }
    function noCarryMul(a, d) { return noCarry(a, 0, function (x) { return x * d; }); }   // each digit times d, nothing carried
    function colDiag(t, c) {
      var L = lay(t), N = L.N, op = t.col.op, A = +t.ans, a = +t.col.a, b = +t.col.b, r = colVal(L, c, 'r');
      var wl = function (v) { for (var j = 0; j < (t.wrong || []).length; j++) if (+t.wrong[j][0] === v) return t.wrong[j][1]; return null; };
      var firstBad = function (k, want) {   // the first column that differs, in the order the working goes
        var s = colDigs(L, c, k).replace(/ /g, '0'), w = String(want);
        while (w.length < N) w = '0' + w;
        for (var q = 0; q < N; q++) { var i = L.ltr ? q : N - 1 - q; if (s.charAt(i) !== w.charAt(i)) return i; }
        return L.ltr ? 0 : N - 1;
      };
      if (r === A) return { r: 's' };
      if (op === '×' && t.col.b.length > 1) {
        var bu = b % 10, bt = Math.floor(b / 10), good = [a * bu, a * bt * 10], p = [['p1', colVal(L, c, 'p1')], ['p2', colVal(L, c, 'p2')]];
        for (var q = 0; q < 2; q++) {
          var k = p[q][0], v = p[q][1];
          if (v == null || good.indexOf(v) >= 0) continue;
          if (v === a * bt) return { r: 'g', code: 'PVMUL', cbad: { k: k } };
          if (v === noCarryMul(a, bu) || v === noCarryMul(a, bt) * 10) return { r: 'g', code: 'NOCARRYMUL', cbad: { k: k } };
          return { r: 'g', code: 'SLIP', cbad: { k: k } };
        }
        var p1 = p[0][1], p2 = p[1][1];
        if (p1 != null && p2 != null && p1 !== p2 && r !== p1 + p2)
          return { r: 'g', code: r === noCarry(p1, p2, function (x, y) { return x + y; }) ? 'NOCARRY' : 'SLIP', cbad: { k: 'r', i: firstBad('r', p1 + p2) } };
        return { r: 'g', code: wl(r) || 'SLIP', cbad: { k: 'r', i: firstBad('r', A) } };
      }
      var i0 = firstBad('r', A), code = wl(r);
      if (!code) {
        var aD = +(t.col.a.charAt(t.col.a.length - (N - i0)) || 0), bD = +(t.col.b.charAt(t.col.b.length - (N - i0)) || 0), got = +(c['r-' + i0] || 0);
        if (op === '+' && r === noCarry(a, b, function (x, y) { return x + y; })) code = 'NOCARRY';
        else if (op === '+' && got === (aD + bD) % 10) code = 'NOCARRY';
        else if (op === '−' && aD < bD && got === bD - aD) code = 'SMALLBIG';
        else if (op === '×' && r === noCarryMul(a, b)) code = 'NOCARRYMUL';
        else if (op === '×' && got === (aD * b) % 10) code = 'NOCARRYMUL';
      }
      return { r: 'g', code: code || 'SLIP', cbad: { k: 'r', i: i0 } };
    }

    /* ---- state and screens ---- */
    var S;
    function reset() { S = { name: '', grade: 0, list: [], i: 0, res: {}, lines: [], cur: [], slot: null, brk: false, pick: null, startedAt: 0, stopped: false }; }
    reset();
    var qp = {}; try { var u = new URLSearchParams(location.search); qp.grade = +u.get('grade') || 0; qp.name = (u.get('name') || '').slice(0, 40); } catch (e) {}
    if (qp.name) S.name = qp.name;
    function clampG(g) { if (!g) return 0; if (g < C.grades[0]) return C.grades[0]; if (g > C.grades[C.grades.length - 1]) return C.grades[C.grades.length - 1]; return g; }

    function start() {
      document.body.classList.remove('rep', 'task');
      var g0 = S.grade || clampG(qp.grade);
      app.innerHTML =
        '<div class="kick">Free maths check · ' + esc(C.title) + '</div>' +
        '<h1>' + C.h1 + '</h1>' +
        '<p class="sub">Your child shows their working, line by line. You see the exact step to fix.</p>' +
        '<ul class="facts"><li>Free report to your WhatsApp</li><li>' + C.tasksText + '</li><li>' + C.gradesText + '</li></ul>' +
        '<div class="card"><label class="l" for="nm" style="margin-top:0">Learner’s first name</label><input class="inp" id="nm" autocomplete="given-name" maxlength="40" value="' + esc(S.name) + '">' +
        '<label class="l">Grade</label><div class="grades">' + C.grades.map(function (g) { return '<button class="choice' + (g === g0 ? ' sel' : '') + '" data-g="' + g + '">Grade ' + g + '</button>'; }).join('') + '</div>' +
        '<div class="row"><button class="btn" id="go">Start the check</button></div></div>' +
        '<p class="small" style="margin-top:1.4rem"><a href="/baseline-assessment/">All free maths checks</a></p>' +
        '<p class="brand">One topic, in depth. Works alongside any curriculum.</p>';
      S.grade = g0;
      var nm = document.getElementById('nm'), go = document.getElementById('go');
      function ready() { go.disabled = !(nm.value.trim() && S.grade); }
      nm.oninput = ready; ready();
      Array.prototype.forEach.call(app.querySelectorAll('[data-g]'), function (b) {
        b.onclick = function () { S.grade = +b.getAttribute('data-g'); Array.prototype.forEach.call(app.querySelectorAll('[data-g]'), function (x) { x.classList.toggle('sel', x === b); }); ready(); };
      });
      nm.onkeydown = function (e) { if (e.key === 'Enter' && !go.disabled) go.onclick(); };
      go.onclick = function () { S.name = nm.value.trim(); S.list = C.plan(S.grade); hello(); };
      window.scrollTo(0, 0);
    }
    function hello() {
      var work = S.list.some(function (id) { return T[id].kind !== 'mc'; });
      app.innerHTML =
        '<div class="kick">' + esc(C.title) + ' · ' + S.list.length + ' short tasks</div>' +
        '<h1>Hi ' + esc(S.name) + '</h1>' +
        '<p class="sub">' + (work ? 'Show your working, one line at a time.' : 'Tap the answer you think is right.') + '</p>' +
        '<ul class="rules">' + C.rules.map(function (r, k) { return '<li><span class="k">' + (k + 1) + '</span><span>' + r + '</span></li>'; }).join('') + '</ul>' +
        '<div class="row"><button class="btn" id="ok">I’m ready</button><button class="btn ghost" id="back">Back</button></div>';
      document.getElementById('ok').onclick = function () { S.i = 0; S.res = {}; S.startedAt = Date.now(); S.gated = false; S.endedAt = 0; try { gtag('event', 'maths_check_start', { grade: String(S.grade), topic: C.id }); } catch (e) {} ask(); };
      document.getElementById('back').onclick = start;
      window.scrollTo(0, 0);
    }
    function head() {
      var n = S.list.length, k = S.i + 1;
      return '<div class="qhead"><span>' + esc(C.title) + '</span><span class="nw">' + k + ' of ' + n + '</span></div><div class="prog"><i style="width:' + Math.round(100 * S.i / n) + '%"></i></div>';
    }
    function task() { return T[S.list[S.i]]; }
    function ask() {
      var t = task();
      document.body.classList.add('task');
      S.lines = []; S.cur = []; S.slot = null; S.brk = false; S.pick = null; S.cells = {}; S.sel = null; S.cm = false;
      if (t.kind === 'mc') return askMc(t);
      app.innerHTML = head() + '<div class="tw wk"><div class="qt">' + t.q + '</div>' + (t.vis || '') +
        (t.col ? '<div class="seg" role="group" aria-label="How to show the working"><button type="button" data-m="col">In columns</button><button type="button" data-m="lines">In lines</button></div>' : '') +
        (t.mode === 'eq' ? '<p class="hint eqh">Write each line as an equation, with one = sign.</p>' : '') +
        '<div class="work" id="work"></div><div class="colw" id="colw" hidden></div><p class="tip" id="tip" aria-live="polite"></p>' +
        '<div class="side"><p class="hint kbd" id="kbd"></p>' +
        '<div class="pad" id="pad"></div></div>' +
        '<div class="acts"><button class="btn" id="done">Done</button></div>' +
        '<button class="idk" id="idk">I haven’t learnt this yet</button></div>';
      Array.prototype.forEach.call(app.querySelectorAll('.seg [data-m]'), function (b) { b.onclick = function () { S.pref = b.getAttribute('data-m'); setMode(S.pref === 'col'); }; });
      setMode(!!t.col && S.pref !== 'lines');
      document.getElementById('done').onclick = done;
      document.getElementById('idk').onclick = function () { record({ r: 'n' }); };
      window.scrollTo(0, 0);
    }
    function setMode(cm) {   // lines or columns: each keeps its own working while the learner switches
      var t = task(); S.cm = cm;
      Array.prototype.forEach.call(app.querySelectorAll('.seg [data-m]'), function (b) { var on = (b.getAttribute('data-m') === 'col') === cm; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      document.getElementById('work').hidden = cm; document.getElementById('colw').hidden = !cm;
      var pad = document.getElementById('pad');
      pad.className = 'pad' + (cm ? ' cp' : ''); pad.innerHTML = padHtml(cm ? 'cols' : C.pad);
      Array.prototype.forEach.call(pad.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { key(b.getAttribute('data-k')); }; });
      document.getElementById('kbd').innerHTML = cm ? 'On a computer, just type the digits. The arrow keys move between boxes.' : C.kbd;
      if (cm) { if (!S.sel) { var L = lay(t), first = L.ed.filter(function (r) { return !r.sm; })[0]; S.sel = first.k + '-' + (L.ltr ? 0 : L.N - 1); } paintCol(); }
      else paint();
    }
    function paintCol(msg) {
      var w = document.getElementById('colw'); if (!w) return;
      w.innerHTML = colHtml(task(), S.cells, { edit: true, sel: S.sel });
      Array.prototype.forEach.call(w.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { S.sel = b.getAttribute('data-c'); paintCol(); }; });
      document.getElementById('tip').textContent = msg || '';
    }
    function colKey(k) {
      var L = lay(task()), p = S.sel.split('-'), rk = p[0], i = +p[1], keys = L.ed.map(function (r) { return r.k; }), ri = keys.indexOf(rk), row = L.ed[ri];
      var step = L.ltr ? 1 : -1, msg = '', j;   // the working goes right to left (left to right when dividing)
      if (/^\d$/.test(k)) {
        if (row.sm) S.cells[S.sel] = ((S.cells[S.sel] || '') + k).slice(-2);   // a borrow can be two digits, like 13
        else { S.cells[S.sel] = k; j = i + step; if (j >= 0 && j < L.N) S.sel = rk + '-' + j; }
      } else if (k === 'del') {
        if (S.cells[S.sel]) S.cells[S.sel] = row.sm ? S.cells[S.sel].slice(0, -1) : '';
        else if (!row.sm) { j = i - step; if (j >= 0 && j < L.N) { S.sel = rk + '-' + j; S.cells[S.sel] = ''; } }
      } else if (k === 'left' || k === 'next') { j = i + (k === 'left' ? -1 : 1); if (j >= 0 && j < L.N) S.sel = rk + '-' + j; }
      else if (k === 'up' || k === 'down' || k === 'nl') { j = ri + (k === 'up' ? -1 : 1); if (j >= 0 && j < keys.length) S.sel = keys[j] + '-' + i; }
      else msg = 'In columns, type one digit in each box.';
      paintCol(msg);
    }
    function colDone() {
      var t = task(), L = lay(t), c = S.cells, msg = '';
      var bad = L.ed.filter(function (r) { return !r.sm && isNaN(colVal(L, c, r.k)) && colVal(L, c, r.k) !== null; })[0];
      if (colVal(L, c, 'r') === null) msg = t.col.op === '÷' ? 'Write your answer above the line.' : 'Write your answer in the bottom row.';
      else if (bad) msg = 'Leave no gaps between the digits in a row.';
      else if (!c['r-' + (L.N - 1)]) msg = 'Fill the last box of the answer too.';
      if (msg) return paintCol(msg);
      var d = colDiag(t, c), copy = {};
      for (var q in c) if (c[q]) copy[q] = c[q];
      d.col = copy;
      record(d);
    }
    function eqMode() { var t = task(); return t && t.mode === 'eq'; }
    function paint(msg) {
      var w = document.getElementById('work'); if (!w) return;
      var pre = function (k) { return eqMode() ? '' : (k ? '=' : ''); };
      var h = S.lines.map(function (l, k) { return '<div class="wl"><span class="eq">' + pre(k) + '</span><span>' + show(l) + '</span></div>'; }).join('');
      h += '<div class="wl cur"><span class="eq">' + pre(S.lines.length) + '</span><span>' +
        (S.cur.length ? show(S.cur, true, S.slot) : '<i class="caret"></i> <span class="ph">' + (S.lines.length ? 'Next step' : 'Start your working here') + '</span>') + '</span></div>';
      w.innerHTML = h;
      var c = w.querySelector('.cur'); if (c) c.scrollLeft = c.scrollWidth;
      Array.prototype.forEach.call(w.querySelectorAll('.cur [data-s]'), function (s) { s.onclick = function () { S.slot = s.getAttribute('data-s'); S.brk = false; paint(); }; });
      var nx = document.querySelector('#pad [data-k="next"]');
      if (nx) { var dn = S.slot === 'n'; nx.innerHTML = '<span>' + (dn ? '↓' : '→') + '</span>'; nx.setAttribute('aria-label', dn ? 'Go to the bottom number' : 'Out of the box'); }
      document.getElementById('tip').textContent = msg || '';
    }
    function lastTok() { return S.cur[S.cur.length - 1]; }
    function closes(L) { return L && (L.t === 'fr' || L.t === ')' || L.t === 'pow' || L.t === 'sf' || L.t === 'x' || L.t === '%'); }
    function key(k) {
      if (S.cm) return colKey(k);
      var L = lastTok(), msg = '';
      if (S.slot === 'd' && L && L.t === 'fr' && L.d === '' && (k === '(' || k === 'x' || k === '√')) {   // 7/(2x): a bracket or letter at the bottom means ÷
        S.cur.pop(); S.cur.push({ t: 'num', v: L.n }); S.cur.push({ t: 'op', v: '÷' }); S.slot = null; L = lastTok();
      }
      if (/^\d$/.test(k)) {
        if (S.slot === 'n') L.n = (L.n + k).slice(0, 6);
        else if (S.slot === 'd') L.d = (L.d + k).slice(0, 6);
        else if (S.slot === 'e') L.v = (L.v + k).slice(0, 3);
        else if (L && L.t === 'num' && !S.brk) L.v = (L.v + k).slice(0, 9);
        else if (closes(L)) msg = MSG.sign;
        else S.cur.push({ t: 'num', v: k });
        S.brk = false;
      } else if (k === ',') {
        if (!S.slot && L && L.t === 'num' && L.v.indexOf(',') < 0 && !S.brk) L.v += ',';
        else if (!S.slot && (!L || L.t === 'op' || L.t === '(' || L.t === '=')) S.cur.push({ t: 'num', v: '0,' });
      } else if (k === '+' || k === '−' || k === '×' || k === '÷') {
        if (S.slot === 'e' && k === '−' && L.v === '') L.v = '−';
        else {
          S.slot = null; S.brk = false;
          if ((!L || L.t === '=' || L.t === '(') && k !== '−') msg = 'Start with a number.';
          else if (L && L.t === 'op' && k !== '−') L.v = k;
          else if (L && L.t === 'op' && L.v === '−' && k === '−') msg = 'Put a negative number in brackets: (−6).';
          else S.cur.push({ t: 'op', v: k });
        }
      } else if (k === 'fr') {
        S.slot = null; S.brk = false;
        if (closes(L)) msg = MSG.sign;
        else if (L && L.t === 'num' && !/^\d+$/.test(L.v)) msg = MSG.sign;
        else { S.cur.push({ t: 'fr', n: '', d: '' }); S.slot = 'n'; }
      } else if (k === '/' && !S.slot && L && (L.t === ')' || L.t === 'x' || L.t === 'pow' || L.t === '%')) {
        S.cur.push({ t: 'op', v: '÷' }); S.brk = false;
      } else if (k === '/') {
        if (!S.slot && L && L.t === 'num' && /^\d+$/.test(L.v)) { S.cur.pop(); S.cur.push({ t: 'fr', n: L.v, d: '' }); S.slot = 'd'; }
        else if (!S.slot) return key('fr');
        else if (S.slot === 'n') S.slot = 'd';
      } else if (k === ' ') {
        if (L && L.t === 'num' && !S.slot) S.brk = true;
      } else if (k === 'next') {
        if (S.slot === 'n') S.slot = 'd'; else S.slot = null;
      } else if (k === 'pow' || k === 'sf') {
        S.slot = null; S.brk = false;
        if (!L || L.t === 'op' || L.t === '(' || L.t === '=' || L.t === 'pow' || L.t === 'sf') msg = 'Write the number first.';
        else { S.cur.push({ t: k, v: '' }); S.slot = 'e'; }
      } else if (k === 'x') {
        S.slot = null; S.brk = false;
        if (L && (L.t === 'fr' || L.t === '%' || L.t === 'sf')) msg = MSG.sign;
        else S.cur.push({ t: 'x' });
      } else if (k === '√') {
        S.slot = null; S.brk = false;
        if (closes(L) && L.t !== 'x') msg = MSG.sign; else S.cur.push({ t: '√' });
      } else if (k === 'or') {
        S.slot = null; S.brk = false;
        if (!L || L.t === 'op' || L.t === '=' || L.t === 'or') msg = 'Finish the first answer first.'; else S.cur.push({ t: 'or' });
      } else if (k === '=') {
        S.slot = null; S.brk = false;
        var lastPart = parts(S.cur).pop();
        if (lastPart.some(function (t) { return t.t === '='; })) msg = 'One = sign on each side of “or”.';
        else if (!L || L.t === 'op' || L.t === 'or') msg = 'Write the left side first.';
        else S.cur.push({ t: '=' });
      } else if (k === '%') {
        S.slot = null; S.brk = false;
        if (!L || !(L.t === 'num' || L.t === ')')) msg = 'Write the number first.';
        else S.cur.push({ t: '%' });
      } else if (k === '(' || k === ')') {
        S.slot = null; S.brk = false;
        if (k === '(' && L && (L.t === 'fr' || L.t === '%' || L.t === 'sf')) msg = MSG.sign;
        else S.cur.push({ t: k });
      } else if (k === 'del') {
        return del();
      } else if (k === 'nl') {
        return newLine();
      }
      paint(msg);
    }
    function del() {
      var L = lastTok();
      if (!L) { if (S.lines.length) { S.cur = S.lines.pop(); S.slot = null; } return paint(); }
      if (S.slot === 'd') { if (L.d) L.d = L.d.slice(0, -1); else S.slot = 'n'; }
      else if (S.slot === 'n') { if (L.n) L.n = L.n.slice(0, -1); else { S.cur.pop(); S.slot = null; } }
      else if (S.slot === 'e') { if (L.v) L.v = L.v.slice(0, -1); else { S.cur.pop(); S.slot = null; } }
      else if (L.t === 'num') { L.v = L.v.slice(0, -1); if (!L.v) S.cur.pop(); }
      else if (L.t === 'fr') { S.slot = 'd'; return del(); }
      else if (L.t === 'pow' || L.t === 'sf') { S.slot = 'e'; return del(); }
      else S.cur.pop();
      S.brk = false;
      paint();
    }
    function newLine() {
      var m = check(task(), S.cur);
      if (m) return paint(m);
      S.lines.push(S.cur); S.cur = []; S.slot = null; S.brk = false;
      paint();
    }
    function done() {
      if (S.cm) return colDone();
      if (S.cur.length) { var m = check(task(), S.cur); if (m) return paint(m); S.lines.push(S.cur); S.cur = []; S.slot = null; }
      if (!S.lines.length) return paint('Show your working first, or tap “I haven’t learnt this yet”.');
      var d = diagnose(task(), S.lines);
      d.lines = S.lines;
      record(d);
    }
    document.addEventListener('keydown', function (e) {
      if (!document.getElementById('pad') || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      var k = e.key, map = { '*': '×', 'X': '×', '-': '−', ':': '÷', '.': ',', 'Backspace': 'del', 'Enter': 'nl', 'ArrowRight': 'next', 'ArrowDown': 'next', 'Tab': 'next', '^': 'pow' };
      if (S.cm) { var cmap = { Backspace: 'del', Delete: 'del', ArrowLeft: 'left', ArrowRight: 'next', ArrowUp: 'up', ArrowDown: 'down', Enter: 'down' };
        if (cmap[k] || /^\d$/.test(k)) { e.preventDefault(); colKey(cmap[k] || k); } return; }
      var alg = C.pad === 'algebra' || C.pad === 'algebra2';
      if (k === 'x') k = alg && VAR === 'x' ? 'x' : '×';
      if (VAR !== 'x' && (k === VAR || (VAR === 'π' && k === 'p'))) k = 'x';
      if (k === '|' && C.pad === 'algebra2') k = 'or';
      if (map[k]) k = map[k];
      if (/^[\d,+−×÷()\/ =%√]$/.test(k) || k === 'del' || k === 'nl' || k === 'next' || k === 'pow' || k === 'x' || k === 'or') {
        if ((k === '=' || k === 'x') && !alg) return;
        if (k === '%' && C.pad !== 'numbers') return;
        e.preventDefault(); key(k);
      }
    });
    function askMc(t) {
      app.innerHTML = head() + '<div class="tw mc' + (t.vis ? ' hv' : '') + '"><div class="qt">' + t.q + '</div>' + (t.vis || '') +
        '<div class="opts' + (t.grid ? ' grid' : '') + '">' + t.opts.map(function (o, k) { return '<button class="opt" data-o="' + k + '"><span class="let">' + 'ABCD'.charAt(k) + '</span><span>' + o[0] + '</span></button>'; }).join('') + '</div>' +
        '<div class="acts"><button class="btn" id="nx" disabled>Next</button></div>' +
        '<button class="idk" id="idk">I haven’t learnt this yet</button></div>';
      Array.prototype.forEach.call(app.querySelectorAll('[data-o]'), function (b) {
        b.onclick = function () { S.pick = +b.getAttribute('data-o'); Array.prototype.forEach.call(app.querySelectorAll('[data-o]'), function (x) { x.classList.toggle('sel', x === b); }); document.getElementById('nx').disabled = false; };
      });
      document.getElementById('nx').onclick = function () { var o = t.opts[S.pick]; record(o[1] ? { r: 'g', code: o[1], chose: o[0] } : { r: 's' }); };
      document.getElementById('idk').onclick = function () { record({ r: 'n' }); };
      window.scrollTo(0, 0);
    }
    var RANK = { s: 0, p: 1, n: 2, g: 3 };
    function stageResults() {
      var out = [];
      S.list.forEach(function (id) {
        var r = S.res[id]; if (!r) return;
        var st = T[id].st, last = out[out.length - 1];
        if (last && last.id === st) { if (RANK[r.r] > RANK[last.r]) last.r = r.r; }
        else out.push({ id: st, r: r.r });
      });
      return out;
    }
    function record(r) {
      S.res[S.list[S.i]] = r;
      S.i++;
      var next = S.list[S.i];
      if (next && T[next].st !== T[S.list[S.i - 1]].st) {
        var sr = stageResults(), a = sr[sr.length - 1], b = sr[sr.length - 2];
        var need = C.stopAfter || 2, cnt = 0;
        for (var q = sr.length - 1; q >= 0 && RANK[sr[q].r] >= 2; q--) cnt++;
        if (cnt >= need) { S.stopped = true; return finish(); }
      }
      if (S.i >= S.list.length) return finish();
      ask();
    }

    /* ---- the parent's view ---- */
    function finish() {
      document.body.classList.remove('task'); document.body.classList.add('rep');
      if (window.KEGate && !S.gated) {
        S.gated = true; S.endedAt = Date.now();
        var g0 = stageResults();
        return KEGate(app, { name: S.name, topic: C.id, title: (C.low || C.title.toLowerCase()), need: g0.filter(function (x) { return x.r !== 's'; }).length, total: g0.length }, finish);
      }
      var sr = stageResults(), mins = Math.max(1, Math.round(((S.endedAt || Date.now()) - S.startedAt) / 60000)), nm = esc(S.name);
      var can = sr.filter(function (x) { return x.r === 's'; }), almost = sr.filter(function (x) { return x.r === 'p'; }), notyet = sr.filter(function (x) { return x.r === 'n'; });
      var issues = [];
      S.list.forEach(function (id) { var r = S.res[id]; if (r && (r.r === 'g' || r.r === 'p') && r.code) issues.push({ id: id, r: r }); });
      var gaps = issues.filter(function (x) { return x.r.r === 'g'; });
      var strong = !S.stopped && S.i >= S.list.length && !gaps.length && !notyet.length && almost.length <= 1;
      var fixes = [], seen = {};
      issues.concat().sort(function (a, b) { return RANK[b.r.r] - RANK[a.r.r] || S.list.indexOf(a.id) - S.list.indexOf(b.id); })
        .forEach(function (x) { var f = mis(x.r.code)[1]; if (!seen[f]) { seen[f] = 1; fixes.push(f); } });
      var firstGap = gaps[0] || issues[0], low = C.low || C.title.toLowerCase();
      var date = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });

      // the parts of the topic in the order the check goes, and how each one went
      var parts = [], seenSt = {};
      S.list.forEach(function (id) {
        var st = T[id].st; if (seenSt[st]) return; seenSt[st] = 1;
        var r = sr.filter(function (x) { return x.id === st; })[0]; parts.push({ id: st, r: r ? r.r : 'x' });
      });
      var ICON = { s: '✓', p: '~', g: '✗', n: '○', x: '–' }, WORD = { s: 'can do', p: 'almost', g: 'goes wrong', n: 'not learnt yet', x: 'not checked' };
      var firstPart = firstGap ? T[firstGap.id].st : notyet.length ? notyet[0].id : null;
      var lc = function (v) { return v.charAt(0).toLowerCase() + v.slice(1); };
      var lead = strong ? nm + ' is secure in ' + esc(low) + ' for Grade ' + S.grade + '.'
        : firstGap ? 'Start with <em>' + lc(stage(T[firstGap.id].st).short) + '</em>.'
        : notyet.length ? 'Start with <em>' + lc(stage(notyet[0].id).short) + '</em>.'
        : nm + ' is nearly there.';
      var why = strong ? 'Every part of this check went well.'
        : firstGap ? nm + ' ' + lc(mis(firstGap.r.code)[0]) + '.'
        : notyet.length ? nm + ' hasn’t learnt this part yet.' : '';

      var h = '<header class="rtop"><div class="kick">Free ' + esc(low) + ' check · Grade ' + S.grade + '</div><h1>' + nm + '’s ' + esc(low) + ' check</h1>' +
        '<div class="small">' + date + ' · ' + mins + ' min</div></header>';
      h += '<section class="rsum"><p class="lead">' + lead + '</p>' + (why ? '<p class="why">' + why + '</p>' : '') +
        '<ol class="map" aria-label="The parts of this check">' + parts.map(function (x) {
          return '<li class="m-' + x.r + (x.id === firstPart && !strong ? ' first' : '') + '"><i aria-hidden="true">' + ICON[x.r] + '</i>' + stage(x.id).short + '<span class="vh">: ' + WORD[x.r] + '</span></li>'; }).join('') + '</ol>' +
        (function () { var ks = ['s', 'p', 'g', 'n', 'x'].filter(function (k) { return parts.some(function (x) { return x.r === k; }); });   // the key, when there is more than one kind
          return ks.length < 2 ? '' : '<p class="key" aria-hidden="true">' + ks.map(function (k) { return '<span class="m-' + k + '"><i>' + ICON[k] + '</i>' + WORD[k] + '</span>'; }).join('') + '</p>'; })() +
        (S.stopped ? '<p class="small stop">We stopped early: that’s enough to see where to start.</p>' : '') + '</section>%%PLAN%%';

      h += '<div class="rmain"><div class="rl">';
      if (issues.length) {
        h += '<h2>Where it goes wrong</h2>';
        issues.forEach(function (x) {
          var t = T[x.id], r = x.r, pre = function (k) { return t.mode === 'eq' ? '' : (k ? '=' : ''); };
          var f = mis(r.code)[1], cut = f.indexOf(': '), fx = cut > 0 ? f.slice(cut + 2) : f;
          h += '<article class="iss"><p class="nm">' + mis(r.code)[0] + '</p><p class="q">' + stage(t.st).short + ' · ' + t.q + '</p>';
          if (r.lines) h += '<div class="lines">' + r.lines.map(function (l, k) {
            return '<div class="wl' + (k === r.bad ? ' bad' : '') + '"><span class="eq">' + pre(k) + '</span><span>' + show(l) + '</span>' + (k === r.bad ? '<span class="tag">' + (r.r === 'p' ? 'stops here' : 'goes wrong here') + '</span>' : '') + '</div>'; }).join('') + '</div>';
          else if (r.col) h += '<div class="lines colr">' + colHtml(t, r.col, { bad: r.cbad }) + '</div>';
          else if (r.chose) h += '<div class="lines"><div class="wl bad chose"><span>Chose</span><span>' + r.chose + '</span></div></div>';
          var so = C.sols && C.sols[x.id];   // the right way: the rule, then every step, the answer marked
          var keep = function (t) {   // keep maths together: no break inside a + b or after f′; a long line may break before =
            var w = /^[A-Za-z]{3,}[.,:;]?$/;
            return String(t).replace(/(\S+) ([=+−×÷→≈±]|&lt;|&gt;|&le;|&ge;) (?=(\S+))/g, function (m, l, op, r) {
              if (w.test(l.replace(/<[^>]+>/g, '')) || w.test(r.replace(/<[^>]+>/g, ''))) return m;   // word formulas wrap normally
              var short = l.replace(/<[^>]+>/g, '').length <= 3;   // keep c = −1 together; a long left side may break before =
              return l + ((op === '=' || op === '≈') && !short ? ' ' : '\u00A0') + op + '\u00A0';
            }).replace(/\(([^()<>]{1,12}); ([^()<>]{1,12})\)/g, '($1;\u00A0$2)').replace(/([′″])\(/g, '$1\u2060(').replace(/\)\(/g, ')\u2060(');
          };
          if (!so) h += '<p class="fix"><span>Practise</span>' + fx.charAt(0).toUpperCase() + fx.slice(1) + '</p>';
          else h += '<div class="rw"><p class="rwt">The right way</p><div class="ex-rule"><span class="ex-tag">Rule · ' + so[0].charAt(0).toLowerCase() + so[0].slice(1) + '</span>' + keep(so[1]) + '</div>' +
            '<ol class="ex-steps">' + so[2].map(function (l, k) { return '<li class="ex-row' + (k === so[2].length - 1 ? ' ex-ans' : '') + '"><span class="ex-n">' + (k + 1) + '</span><span class="ex-t">' + keep(l) + '</span></li>'; }).join('') + '</ol></div>';
          h += '</article>';
        });
      } else if (notyet.length) {
        h += '<h2>Not learnt yet</h2><p class="small">' + nm + ' tapped “I haven’t learnt this yet” for these parts. Learn them from the start.</p>' +
          '<ul class="can">' + notyet.map(function (x) { return '<li class="n">' + stage(x.id).short + '</li>'; }).join('') + '</ul>';
      }
      if (strong) {
        var ok = sr.filter(function (x) { return x.r === 's' || x.r === 'p'; });
        h += '<div class="cert" id="cert"><div class="t">Certificate</div><div class="small" style="margin-top:.8rem">This certifies that</div><div class="who">' + nm + '</div>' +
          '<div>is secure in ' + esc(low) + ' for Grade ' + S.grade + '</div><ul>' + ok.map(function (x) { return '<li>' + stage(x.id).short + '</li>'; }).join('') + '</ul>' +
          '<div class="small" style="margin-top:1.2rem">KnowledgeEmpowers · ' + date + '</div></div>';
      }
      h += '</div>';

      // next steps: what to practise, the workbook, and help on WhatsApp, in one place
      var todo = fixes.slice(0, 2).map(function (f) { var c = f.indexOf(': '); return c > 0 ? f.slice(0, c) : f; });
      if (!todo.length && notyet.length) todo = notyet.slice(0, 2).map(function (x) { return stage(x.id).short; });
      var bookOf = function (id) { var st = stage(id); return S.grade <= 9 && st.jbook ? st.jbook : st.book; };
      var books = [];   // the workbooks that teach the parts that went wrong, in order
      sr.forEach(function (x) { var b = bookOf(x.id); if (b && x.r !== 's' && books.indexOf(b) < 0) books.push(b); });
      var allBooks = [];   // when nothing went wrong: the book this check mostly comes from, to go further
      sr.forEach(function (x) { var b = bookOf(x.id); if (b) allBooks.push(b); });
      if (!books.length && allBooks.length) books = [allBooks.sort(function (a, b) { return allBooks.filter(function (v) { return v === b; }).length - allBooks.filter(function (v) { return v === a; }).length; })[0]];
      books = books.slice(0, 3);
      var txt = 'Hi KnowledgeEmpowers. ' + S.name + ' (Grade ' + S.grade + ') did the free ' + low + ' check.' +
        (can.length ? '\nCan do: ' + can.map(function (x) { return stage(x.id).short.toLowerCase(); }).join(', ') + '.' : '') +
        (issues.length ? '\nGoes wrong: ' + issues.map(function (x) { return plain(mis(x.r.code)[0]).toLowerCase(); }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join('; ') + '.' : '') +
        (notyet.length ? '\nNot learnt yet: ' + notyet.map(function (x) { return stage(x.id).short.toLowerCase(); }).join(', ') + '.' : '') +
        (fixes.length ? '\nPractise first: ' + plain(fixes[0]) : '') + (books.length ? '\nWorkbook: ' + books.join(', ') + '.' : '') + (strong ? '\nWhat should we do next?' : '\nPlease help with a plan.');
      h += '<aside class="next"><h2>Next steps</h2>';
      if (books.length) {
        var who = ' For ' + S.name + ', Grade ' + S.grade + ', after the free ' + low + ' check.';
        var series = function (b) { var j = JUNIOR.indexOf(b) >= 0, sn = SENIOR.indexOf(b) >= 0; return j && (!sn || S.grade <= 9) ? 'Grades 4 to 9' : 'Grades 10 to 12'; };
        var ord = function (t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hi KnowledgeEmpowers, I would like to buy: ' + t + who); };
        var on = S.grade <= 9 ? ['Grades 4 to 9', PRICE.online49] : ['Grades 10 to 12', PRICE.online1012];
        h += '<div class="noprint"><p class="lab">' + (strong ? 'Go further' : (books.length > 1 ? 'The workbooks for this' : 'The workbook for this')) + '</p>' +
          books.map(function (b) {
            return '<div class="bk"><b>' + esc(b) + '</b><div class="bkl"><span>Printed · R' + PRICE.book + ' plus delivery</span>' +
              '<a class="btn sm" data-ord="book" target="_blank" rel="noopener" href="' + ord('Printed topic workbook, full topic book (R' + PRICE.book + ', members R' + PRICE.bookM + '). Topic: ' + b + ' (' + series(b) + ').') + '">Order</a></div></div>';
          }).join('') +
          '<div class="bk"><b>Every topic online</b><div class="bkl"><span>' + on[0] + ' · R' + on[1] + ' a year</span>' +
          '<a class="btn sm" data-ord="online" target="_blank" rel="noopener" href="' + ord('Online workbooks, all topics, ' + on[0] + ', 1 year (R' + on[1] + ').') + '">Order</a></div></div>' +
          '<a class="more" href="/shop/">All prices and options</a></div>';
      }
      h += '<div class="help noprint"><p>' + (strong ? 'Want to know what comes next?' : 'Want a plan for this?') + ' Send this result and we’ll reply on WhatsApp.</p>' +
        '<a class="btn wa" id="wa" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(txt) + '">Send on WhatsApp</a></div>' +
        (S.grade <= 10 ? '<div class="help tutor noprint"><p>Want a tutor to teach it? Live one-to-one online lessons: 4 for R900, or R250 for one.</p>' +   // tutoring covers Grades 4 to 10
          (BOOK ? '<a class="btn" style="margin-bottom:.5rem" target="_blank" rel="noopener" href="' + BOOK + '">Pick a lesson time</a>' : '') +
          '<a class="btn ' + (BOOK ? 'ghost' : 'wa') + '" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('Hi KnowledgeEmpowers, I’d like to book a maths lesson for ' + S.name + ' (Grade ' + S.grade + '). The free ' + low + ' check shows ' + (strong ? 'they are ready to go further.' : 'where it goes wrong.')) + '">Book a lesson</a></div>' : '') +
        '</aside></div>';
      h += '<p class="note">This check finds the gap. A tutor or teacher does the teaching.</p>' +
        '<div class="links noprint"><a href="#" id="print">Print this report</a><a href="#" id="again">Check another learner</a><a href="/baseline-assessment/">All free maths checks</a></div>' +
        '<p class="brand">One topic, in depth. Works alongside any curriculum.</p>';
      // the same WhatsApp message, offered near the top as a free practice plan
      // what to do: the parts to work on, one next step, and two ways forward
      var workOn = parts.filter(function (x) { return x.r === 'g' || x.r === 'n' || x.r === 'p'; })
        .sort(function (a, b) { return RANK[b.r] - RANK[a.r]; }).slice(0, 3).map(function (x) { return stage(x.id).short; });
      var step1 = fixes.length ? plain(fixes[0]) : notyet.length ? 'Learn ' + lc(stage(notyet[0].id).short) + ' from the start.' : '';
      var callTxt = 'Hi KnowledgeEmpowers, I’d like the free 30-minute feedback call about ' + S.name + '’s ' + low + ' check (Grade ' + S.grade + ').' +
        (workOn.length ? ' It shows ' + workOn.map(plain).join(', ').toLowerCase() + ' need work.' : ' It went well.');
      S.work = workOn.map(plain); S.step1 = step1;
      h = h.replace('%%PLAN%%', '<section class="act noprint"><h2>' + (workOn.length ? 'Work on ' + (workOn.length > 1 ? 'these' : 'this') + ' first' : 'What comes next') + '</h2>' +
        (workOn.length ? '<ol class="wo">' + workOn.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ol>' : '<p class="why">' + nm + ' is ready to go further in ' + esc(low) + '.</p>') +
        (step1 ? '<p class="ns"><b>Next step:</b> ' + esc(step1) + '</p>' : '') +
        '<div class="ab"><a class="btn wa" target="_blank" rel="noopener" data-act="call" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(callTxt) + '">Free 30-minute feedback call</a>' +
        '<a class="btn ghost" data-act="diary" href="/shop/#h-print">Get My Maths Diary</a></div></section><div id="ke-lead"></div>');
      app.innerHTML = h;
      var ld = app.querySelector('.rsum .lead'), em = ld && ld.querySelector('em');   // keep the topic name on one line: shrink it a little if it's too long
      if (em) for (var fs = parseFloat(getComputedStyle(ld).fontSize); em.offsetWidth > ld.clientWidth && fs > 15; fs -= 1) ld.style.fontSize = fs + 'px';
      document.getElementById('print').onclick = function (e) { e.preventDefault(); window.print(); };
      Array.prototype.forEach.call(app.querySelectorAll('[data-act]'), function (b) { b.onclick = function () { if (LIVE) try { gtag('event', 'report_' + b.getAttribute('data-act') + '_click', { topic: C.id, grade: String(S.grade) }); } catch (e) {} }; });
      Array.prototype.forEach.call(app.querySelectorAll('[data-ord]'), function (b) { b.onclick = function () { if (LIVE) try { gtag('event', 'workbook_order_click', { topic: C.id, kind: b.getAttribute('data-ord'), grade: String(S.grade) }); } catch (e) {} }; });
      document.getElementById('again').onclick = function (e) { e.preventDefault(); S.name = ''; S.grade = 0; S.stopped = false; start(); };
      S.id = ''; S.saving = LIVE;
      if (window.KELead) KELead(document.getElementById('ke-lead'), { top: true, live: LIVE, dev: dev, topic: C.id,
        id: function () { return S.id; }, busy: function () { return S.saving; },
        info: { name: S.name, grade: S.grade, recommended: strong ? [] : [C.topicNo], check: C.title, work: S.work, next: S.step1 } });
      window.scrollTo(0, 0);
      if (!LIVE) return;   // test copies: no tracking, nothing saved
      try { gtag('event', 'maths_check_complete', { grade: String(S.grade), minutes: mins, topic: C.id }); } catch (e) {}
      try {
        if (window.google && google.script && google.script.run) google.script.run.withSuccessHandler(function (r) { S.saving = false; if (r && r.id) S.id = r.id; }).withFailureHandler(function () { S.saving = false; }).saveBaseline({
          name: S.name, grade: S.grade, minutes: mins, check: C.id,
          results: [[C.topicNo, strong ? 's' : gaps.length || notyet.length ? 'g' : 'p']], recommended: strong ? [] : [C.topicNo],
          stages: sr.map(function (x) { return [x.id, x.r]; }), steps: issues.map(function (x) { return plain(mis(x.r.code)[0]); })
        }, dev);
      } catch (e) {}
    }
    window.__fc = { colDiag: colDiag, lay: lay, parse: parse, diagnose: diagnose, T: T, tok: tok, check: check, S: function () { return S; }, key: function (k) { key(k); } };
    start();
  };

  // the workbooks and prices, as in the shop (/shop/): keep these the same when the shop changes
  var PRICE = { book: 199, bookM: 169, online49: 149, online1012: 199 };
  var JUNIOR = ['Whole numbers and place value', 'Calculating with whole numbers', 'Multiples, factors and prime numbers', 'Integers', 'Exponents, squares and roots',
    'Number patterns and sequences', 'Functions and relationships', 'Algebraic expressions', 'Equations and inequalities', 'Lines and angles', 'Constructions', '2D shapes',
    'Congruence and similarity', 'Fractions', 'Decimals', 'Percentages', 'Ratio, rate and proportion', 'Financial maths', 'Graphs', 'Theorem of Pythagoras', 'Measurement and time',
    'Perimeter and area', 'Surface area and volume', 'Transformations, symmetry and position', '3D objects', 'Data handling', 'Probability', 'Number systems'];
  var SENIOR = ['Algebraic expressions and factorisation', 'Exponents and surds', 'Equations and inequalities', 'Number patterns, sequences and series', 'Functions and graphs',
    'Inverse functions and logarithms', 'Trigonometry: ratios and identities', 'Trigonometric graphs', 'Sine, cosine and area rules', 'Analytical geometry', 'Finance, growth and decay',
    'Euclidean geometry', 'Circle geometry', 'Similarity and proportion', 'Measurement', 'Statistics', 'Probability', 'Polynomials', 'Differential calculus'];
  var COMMON = {
    SLIP: ['A step changes the value', 'Checking each step: every line should still equal the question.'],
    NOTDONE: ['Stops before working out a final answer', 'Finishing: work the answer out to one number.'],
    SIMPLIFY: ['Stops before the fraction is in simplest form', 'Simplifying: divide the top and bottom by the biggest common factor.'],
    NOTSOLVED: ['Stops before getting x on its own', 'Solving: keep going until the last line reads x = a number.']
  };
  KECheck.h = { F: F, M: M, X: X, P: P, svg: SV };
})();
