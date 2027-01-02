/* KnowledgeEmpowers · line-by-line working for free practice
   The same editor, keypad and exact checking as the free maths checks (assets/check.js), used on practice questions.
   Each line is worked out exactly (fractions as fractions, letters by trying several values); no AI, nothing sent away. */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function F(n, d) { return '<span class="fr"><span class="n">' + n + '</span><span class="d">' + d + '</span></span>'; }
  function M(w, n, d) { return '<span class="mx">' + w + F(n, d) + '</span>'; }
  function X(s) { return '<i>' + (s || 'x') + '</i>'; }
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
      if (s.slice(i, i + 2) === 'or') { T.push({ t: 'or' }); i += 2; continue; }
      if (/[a-z]/.test(c)) { T.push(c === 'x' ? { t: 'x' } : { t: 'x', v: c }); i++; continue; }   // x, or another letter such as y
      if ('+−×÷'.indexOf(c) >= 0) { T.push({ t: 'op', v: c }); i++; continue; }
      if ('()=%√'.indexOf(c) >= 0) { T.push({ t: c }); i++; continue; }
      throw 'bad text ' + s;
    }
    return T;
  }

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
      if (p.t === 'x') { if (!xv) throw 'x'; if (xv.n !== undefined) return xv; var lv = xv[p.v || 'x']; if (!lv) throw 'x'; return lv; }   // one letter, or several (x and y)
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
  var YS = [R(7, 1), R(-3, 2), R(4, 1), R(11, 5), R(-2, 1), R(5, 3)];   // y values, different from the x values
  var ENVS = XS.map(function (x, i) { return { x: x, y: YS[i] }; });
  function vec(toks) { return ENVS.map(function (e) { return parse(toks, e); }); }   // the value at several x (and y)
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
      var deg = 0, br = false, pw = {};
      c.forEach(function (t, i) { if (t.t === '(') br = true; if (t.t === 'x') { var e = (c[i + 1] && c[i + 1].t === 'pow') ? +c[i + 1].v : 1; deg += e; pw[t.v || 'x'] = (pw[t.v || 'x'] || 0) + e; } });
      var like = Object.keys(pw).sort().map(function (l) { return l + pw[l]; }).join('');   // like terms: same letters, same powers
      return { deg: deg, br: br, like: like, n: c.filter(function (t) { return t.t === 'x'; }).length };
    });
  }
  function formOk(form, toks) {
    var T = terms(toks);
    if (form === 'collect' || form === 'expand') {
      var seen = {};
      for (var i = 0; i < T.length; i++) { if (T[i].br || seen[T[i].like]) return false; seen[T[i].like] = 1; }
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
  function show(toks, act, slot, at) {
    var h = '';
    if (at == null) at = toks.length;
    toks.forEach(function (t, k) {
      if (act && !slot && k === at && k > 0) h += '<i class="caret"></i>';
      if (act && !slot && k === 0 && at === 0) h += '<i class="caret"></i>';
      var on = act && k === at - 1;
      function sl(v, nm) { var a = on && slot === nm; return '<span class="slot' + (a ? ' on' : '') + (v === '' ? ' empty' : '') + '"' + (on ? ' data-s="' + nm + '"' : '') + '>' + esc(v) + (a ? '<i class="caret"></i>' : '') + '</span>'; }
      var prev = toks[k - 1];
      if (t.t === 'num') h += esc(t.v);
      else if (t.t === 'fr') h += '<span class="fr"><span class="n">' + sl(t.n, 'n') + '</span><span class="d">' + sl(t.d, 'd') + '</span></span>';
      else if (t.t === 'op') h += (k === 0 || prev.t === 'op' || prev.t === '(' || prev.t === '=') && t.v === '−' ? '−' : ' ' + t.v + ' ';
      else if (t.t === 'pow') h += '<sup>' + sl(t.v, 'e') + '</sup>';
      else if (t.t === 'sf') h += ' × 10<sup>' + sl(t.v, 'e') + '</sup>';
      else if (t.t === 'x') h += '<i>' + (t.v || VAR) + '</i>';
      else if (t.t === 'txt') h += /^[<>≤≥]$/.test(t.v) ? ' ' + t.v + ' ' : t.v === ';' ? '; ' : /^(sin|cos|tan)$/.test(t.v) ? t.v + ' ' : t.v === 'y' || t.v === 'θ' ? '<i>' + t.v + '</i>' : esc(t.v);
      else if (t.t === '=') h += ' = ';
      else if (t.t === 'or') h += ' <span class="orw">or</span> ';
      else h += t.t;
    });
    if (act && !slot && at === toks.length) h += '<i class="caret"></i>';
    return h;
  }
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
  PADS.alg1 = PADS.algebra.map(function (k) { return k === '=' ? ',' : k; });
  var TXT = ['sin', 'cos', 'tan', 'θ', '°', 'y', ';', '≤', '≥', '<', '>'];
  TXT.forEach(function (k) { KEYS[k] = [k, /^[a-zθ]{2,}$|^[θy]$/.test(k) ? 'op fn' : 'op', k === 'θ' || k === 'y' ? '<i>' + k + '</i>' : k, '']; });
  PADS.trig = PADS.alg1.concat(['sin', 'cos', 'tan', 'θ', '°', '√']);
  PADS.fn = PADS.alg1.concat(['y', '=', ';', 'or', '<', '>', '≤', '≥']);
  KEYS.cl = ['cl', 'op', '◀', 'Move back']; KEYS.cr = ['cr', 'op', '▶', 'Move forward']; KEYS.yv = ['yv', 'op', '<i>y</i>', 'Letter y'];
  Object.keys(PADS).forEach(function (p) { if (p !== 'cols') PADS[p] = PADS[p].concat(['cl', 'cr']); });
  PADS.alg2 = PADS.alg1.slice(0, -2).concat(['yv', 'cl', 'cr']);   // two letters: x and y
  KEYS.left = ['left', 'op', '←', 'Box to the left']; KEYS.up = ['up', 'op', '↑', 'Box above']; KEYS.down = ['down', 'op', '↓', 'Box below'];
  var VAR = 'x';   // the letter a check shows: x, n for patterns, π for measurement
  function padHtml(name) {
    var two = PADS[name].indexOf('yv') >= 0;
    return PADS[name].map(function (k) { var d = KEYS[k] || [k]; if (k === 'x') d = ['x', 'op', '<i>' + VAR + '</i>', 'Letter ' + VAR]; var cls = (d[1] || '') + (k === 'cl' || k === 'cr' || k === 'yv' ? (two ? ' w2' : ' w3') : ''); return '<button type="button" data-k="' + d[0] + '" class="' + cls + '"' + (d[3] ? ' aria-label="' + d[3] + '"' : '') + '><span>' + (d[2] || d[0]) + '</span></button>'; }).join('');
  }

  /* ---------- turning a practice question (\f{a}{b}, ^{n}) into the check's text, or null ---------- */
  function grab(s, i) {   // s[i] is "{": returns [inside, index after the matching "}"]
    var d = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}') { d--; if (!d) break; } }
    return [s.slice(i + 1, j), j + 1];
  }
  function conv(t) {
    var o = '', i = 0;
    while (i < t.length) {
      if (t.substr(i, 3) === '\\f{') {
        var a = grab(t, i + 2), b = grab(t, a[1]), A = conv(a[0]), B = conv(b[0]);
        if (A === null || B === null) return null;
        if (/^\d+$/.test(A) && /^\d+$/.test(B)) o += (/\d$/.test(o) ? ' ' : '') + A + '/' + B;
        else o += '(' + A + ')÷(' + B + ')';
        i = b[1]; continue;
      }
      if (t.substr(i, 2) === '^{') { var e = grab(t, i + 1); if (!/^−?\d+$/.test(e[0])) return null; o += '^' + e[0]; i = e[1]; continue; }
      if (t[i] === '\\') return null;
      o += t[i]; i++;
    }
    return o;
  }
  function toText(s) {
    var t = conv(String(s));
    if (t === null) return null;
    t = t.replace(/·/g, '×');
    if (/[^0-9a-z+−×÷()^,\/ ]/.test(t)) return null;
    var L = t.match(/[a-z]/g) || [], u = {};
    L.forEach(function (c) { u[c] = 1; });
    var ks = Object.keys(u).sort();
    if (ks.length > 2) return null;
    if (ks.length === 2) return ks.join('') === 'xy' ? { text: t, letter: null, letters: ks } : null;   // x and y together
    return { text: ks.length ? t.replace(new RegExp(ks[0], 'g'), 'x') : t, letter: ks[0] || null };
  }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  /* the working for one question: what the lines are compared with, the final form, the keypad. null = not a plain calculation */
  function prepare(q) {
    var s = String(q[1]), m, form = null, kind = null, expr, xn = null;
    if ((m = s.match(/^Calculate (.+)\.$/))) { expr = m[1]; kind = 'calc'; }
    else if ((m = s.match(/^Simplify (.+?)(?: fully)?\.$/))) { expr = m[1]; kind = 'calc'; form = 'collect'; }
    else if ((m = s.match(/^Expand (.+)\.$/))) { expr = m[1]; kind = 'calc'; form = 'collect'; }
    else if ((m = s.match(/^Factorise (.+?)(?: fully)?\.$/))) { expr = m[1]; kind = 'calc'; form = 'full'; }
    else if ((m = s.match(/^Find the value of (.+) when ([a-z]) = (−?\d+)\.$/))) { expr = m[1].replace(new RegExp(m[2], 'g'), m[2]); kind = 'sub'; xn = +m[3].replace('−', '-'); }
    else return null;
    var qx = toText(expr), ax = toText(q[2]);
    if (!qx || !ax) return null;
    var W = safe(function () {
      var qt = tok(qx.text), at = tok(ax.text), letter = qx.letter;
      if (qx.letters) {   // x and y: compare at several pairs of values
        if (kind !== 'calc' || !sameV(vec(qt), vec(at)) || !formOk(form, at)) return null;
        return { kind: 'expr', qv: vec(qt), form: form, letter: 'x', letters: qx.letters, pad: 'alg2' };
      }
      if (kind === 'sub') {
        if (!letter) return null;
        var xv = R(xn, 1), qv = parse(qt, xv), av = parse(at, null);
        return same(qv, av) ? { kind: 'sub', xv: xv, qv: qv, letter: letter, pad: 'alg1' } : null;
      }
      if (!letter) {
        if (ax.letter) return null;
        var v = parse(qt, null), a = parse(at, null);
        return same(v, a) ? { kind: 'num', qv: v, pad: 'numbers' } : null;
      }
      if (ax.letter && ax.letter !== letter) return null;
      if (!sameV(vec(qt), vec(at))) return null;
      if (!formOk(form, at)) return null;
      return { kind: 'expr', qv: vec(qt), form: form, letter: letter, pad: 'alg1' };
    });
    return W;
  }

  /* judge the lines: {bad, why, msg} for the first line that is no longer equal, or {ok:true, done} */
  function readErr(e, toks) {
    if (e === 'empty') for (var i = toks.length - 1; i >= 0; i--) {
      if (toks[i].t === 'fr' && toks[i].n === '') return 'Fill in the top number of the fraction.';
      if (toks[i].t === 'fr' && toks[i].d === '') return 'Fill in the bottom number. Tap ↓ or tap the bottom box.';
    }
    return MSG[e] || MSG.sign;
  }
  function lineOk(W, toks) {   // throws when the line cannot be read
    if (W.kind === 'free') { toks.forEach(function (t) { if (t.t === 'fr' && (t.n === '' || t.d === '')) throw 'empty'; if (t.t === 'pow' && t.v === '') throw 'empty'; }); return true; }
    if (toks.some(function (t) { return t.t === 'or' || t.t === '='; })) throw 'noeq';
    if (W.kind === 'expr') return sameV(vec(toks), W.qv);
    if (W.kind === 'sub') return same(parse(toks, W.xv), W.qv);
    return same(parse(toks, null), W.qv);
  }
  MSG.noeq = 'Write only the expression on each line, without “=”. The = sign is already there.';
  function judge(W, lines) {
    for (var k = 0; k < lines.length; k++) {
      var ok;
      try { ok = lineOk(W, lines[k]); } catch (e) { return { bad: k, why: 'read', msg: readErr(e, lines[k]) }; }
      if (!ok) return { bad: k, why: 'neq' };
    }
    var last = lines[lines.length - 1], done;
    if (W.kind === 'expr') done = formOk(W.form, last) && !last.some(function (t) { return t.t === 'op' && (t.v === '×' || t.v === '÷'); });
    else done = single(last) && simplest(last);
    return { ok: true, done: done };
  }

  function textOf(toks) {
    var o = '';
    toks.forEach(function (t, i) {
      if (t.t === 'num') o += t.v;
      else if (t.t === 'fr') o += (toks[i - 1] && toks[i - 1].t === 'num' && /^\d+$/.test(toks[i - 1].v) ? ' ' : '') + t.n + '/' + t.d;
      else if (t.t === 'op') o += t.v === '−' ? '-' : t.v === '×' ? '*' : t.v === '÷' ? '/' : '+';
      else if (t.t === 'pow') o += '^' + t.v;
      else if (t.t === 'x') o += t.v || VAR;
      else if (t.t === 'or') o += ' or ';
      else if (t.t === 'txt') o += t.v;
      else o += t.t;
    });
    return o;
  }
  function free(q, slug) { return { kind: 'free', letter: 'x', pad: slug === 'trigonometry' ? 'trig' : slug === 'functions-graphs' ? 'fn' : 'alg1' }; }

  /* ---------- the editor: tokens, slots, keypad (the same as the free maths check) ---------- */
  function mount(host, W, saved, hooks) {
    VAR = W.letter || 'x';
    var S = { lines: [], cur: [], right: [], slot: null, brk: false, marks: null };   // cur: before the cursor, right: after it
    if (saved) { try { var o = JSON.parse(saved); S.lines = o.lines || []; S.cur = o.cur || []; } catch (e) {} }
    host.innerHTML = '<div class="kw"><div class="work" data-w></div><p class="kw-tip" data-t aria-live="polite"></p><div class="kpad" data-p></div></div>';
    var box = host.querySelector('[data-w]'), tip = host.querySelector('[data-t]'), pad = host.querySelector('[data-p]');
    pad.innerHTML = padHtml(W.pad);
    function changed() { S.marks = null; if (hooks && hooks.change) hooks.change(); }
    function paint(msg) {
      var mk = S.marks, pre = function (k) { return k ? '=' : ''; };
      var h = S.lines.map(function (l, k) {
        var cl = mk ? (k === mk.bad ? ' bad' : (k < mk.bad || mk.bad == null ? ' good' : '')) : '';
        return '<div class="wl' + cl + '"><span class="eq">' + pre(k) + '</span><span>' + show(l) + '</span>' + (mk && k === mk.bad && mk.tag ? '<span class="tag">' + esc(mk.tag) + '</span>' : '') + '</div>';
      }).join('');
      h += '<div class="wl cur"><span class="eq">' + pre(S.lines.length) + '</span><span>' +
        (S.cur.length || S.right.length ? show(S.cur.concat(S.right), true, S.slot, S.cur.length) : '<i class="caret"></i> <span class="ph">' + (S.lines.length ? 'Next step' : 'Start your working here') + '</span>') + '</span></div>';
      box.innerHTML = h;
      var c = box.querySelector('.cur'); if (c) c.scrollLeft = S.right.length ? c.scrollLeft : c.scrollWidth;
      Array.prototype.forEach.call(box.querySelectorAll('.cur [data-s]'), function (s) { s.onclick = function () { S.slot = s.getAttribute('data-s'); S.brk = false; paint(); }; });
      var nx = pad.querySelector('[data-k="next"]');
      if (nx) { var dn = S.slot === 'n'; nx.innerHTML = '<span>' + (dn ? '↓' : '→') + '</span>'; nx.setAttribute('aria-label', dn ? 'Go to the bottom number' : 'Out of the box'); }
      tip.textContent = msg || (mk && mk.msg) || '';
    }

    function lastTok() { return S.cur[S.cur.length - 1]; }
    function closes(L) { return L && (L.t === 'fr' || L.t === ')' || L.t === 'pow' || L.t === 'sf' || L.t === 'x' || L.t === '%'); }
    function full() {   // the whole current line, with numbers either side of the cursor joined up
      var o = [];
      S.cur.concat(S.right).forEach(function (t) { var p = o[o.length - 1]; if (p && p.t === 'num' && t.t === 'num') o[o.length - 1] = { t: 'num', v: p.v + t.v }; else o.push(t); });
      return o;
    }
    function join() { S.cur = full(); S.right = []; }
    function move(d) {   // ◀ ▶: move the cursor one step along the line, to fix a mistake in the middle
      S.slot = null; S.brk = true;
      if (d < 0 && S.cur.length) S.right.unshift(S.cur.pop());
      else if (d > 0 && S.right.length) S.cur.push(S.right.shift());
      if (!S.right.length) { S.brk = false; join(); }
      paint();
    }
    function key(k) {
      if (k === 'cl' || k === 'cr') return move(k === 'cl' ? -1 : 1);
      if (k === 'yv') { S.slot = null; S.brk = false; var Ly = lastTok(); if (Ly && (Ly.t === 'fr' || Ly.t === '%' || Ly.t === 'sf')) return paint(MSG.sign); S.cur.push({ t: 'x', v: 'y' }); return paint(); }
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
      } else if (TXT.indexOf(k) >= 0 || (W.kind === 'free' && /^[a-zA-Z]$/.test(k) && k !== 'x')) {
        S.slot = null; S.brk = false; S.cur.push({ t: 'txt', v: k });
      } else if (k === 'del') {
        return del();
      } else if (k === 'nl') {
        return newLine();
      }
      paint(msg);
    }
    function del() {
      var L = lastTok();
      if (!L) { if (!S.right.length && S.lines.length) { S.cur = S.lines.pop(); S.slot = null; } return paint(); }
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
      join();
      if (!S.cur.length) return paint();
      try { lineOk(W, S.cur); } catch (e) { return paint(readErr(e, S.cur)); }
      S.lines.push(S.cur); S.cur = []; S.slot = null; S.brk = false; changed();
      paint();
    }
    var keyPaint = paint;
    var _key = key;
    Array.prototype.forEach.call(pad.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { key(b.getAttribute('data-k')); }; });
    function onKey(e) {
      if (!document.body.contains(host) || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      var k = e.key, map = { '*': '×', 'X': '×', '-': '−', ':': '÷', '.': ',', 'Backspace': 'del', 'Enter': 'nl', 'ArrowRight': S.slot ? 'next' : 'cr', 'ArrowLeft': 'cl', 'ArrowDown': 'next', 'Tab': 'next', '^': 'pow' };
      if (k === 'y' && W.letters && W.letters.indexOf('y') >= 0) { e.preventDefault(); key('yv'); return; }
      var alg = W.pad !== 'numbers';
      if (W.kind === 'free' && (/^[=;<>]$/.test(k) || (/^[a-zA-Z]$/.test(k) && k !== 'x'))) { e.preventDefault(); key(k); return; }
      if (k === 'x') k = alg && VAR === 'x' ? 'x' : (W.kind === 'free' ? 'x' : '×');
      if (VAR !== 'x' && k === VAR) k = 'x';
      if (map[k]) k = map[k];
      if (/^[\d,+−×÷()\/ %]$/.test(k) || k === 'del' || k === 'nl' || k === 'next' || k === 'pow' || k === 'x' || k === 'cl' || k === 'cr') {
        if (k === 'x' && !alg) return;
        if (k === 'next' && e.key === 'Tab' && !S.slot) return;
        e.preventDefault(); key(k);
      }
    }
    if (window.__kwOff) window.__kwOff();
    document.addEventListener('keydown', onKey);
    window.__kwOff = function () { document.removeEventListener('keydown', onKey); window.__kwOff = null; };
    paint();
    return {
      text: function () { var f = full(), l = f.length ? f : S.lines[S.lines.length - 1]; return l ? textOf(l) : ''; },
      all: function () { var f = full(); return S.lines.concat(f.length ? [f] : []); },
      save: function () { return JSON.stringify({ lines: S.lines, cur: full() }); },
      mark: function (m) { S.marks = m; paint(); },
      say: function (m) { tip.textContent = m || ''; },
      commit: function () { join(); if (S.cur.length) { S.lines.push(S.cur); S.cur = []; S.slot = null; } paint(); },
      off: function () { if (window.__kwOff) window.__kwOff(); }
    };
  }

  window.KEWork = { prepare: prepare, mount: mount, judge: judge, free: free, tok: tok, toText: toText, _R: { R: R } };
})();
