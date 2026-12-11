/* Keep short expressions on one line: numbers like R1 000, "Grade 8", "15 minutes",
   maths like 3 × 4 = 12, and words joined by a hyphen (4-week). Runs on load and on new content. */
(function () {
  var NB = ' ', WJ = '⁠';
  var UNITS = 'min|minutes|minute|hours|hour|h|days|day|weeks|week|months|month|years|year|cm|mm|m|km|kg|g|l|ml|kl|t|s|°C|°|%|topics|topic|questions|question|workbooks|workbook|pages|page|sessions|terms|grades|learners|marks|litres|rand';
  var RULES = [
    [/\b(Grades?)[ \u00a0](\d+)\s*[–-]\s*(\d+)\b/g, '$1 $2 to $3'],         // Grades 4–9 → Grades 4 to 9 (one way of writing grades)
    [/(\d) (?=\d{3}(?!\d))/g, '$1' + NB],                                   // 2 450, R10 160
    [/\b(Grades?|Concept|Topic|Week|Step|Term|Part|Day|Question|Page|Paper|Book|No\.|R) (?=[\dA-Z])/g, '$1' + NB],
    [new RegExp('(\\d) (?=(' + UNITS + ')\\b)', 'g'), '$1' + NB],           // 15 minutes, 300 g
    [/(\S) (?=[×÷=+−<>≤≥→:] )/g, '$1' + NB],                                 // keep maths together
    [/([×÷=+−<>≤≥→:]) (?=\S)/g, '$1' + NB],
    [/([A-Za-z0-9])([-–])(?=[A-Za-z0-9])/g, '$1$2' + WJ],                    // 4-week, Grades 4–9
    [/(\d) (?=to \d)/g, '$1' + NB], [/\bto (?=\d)/g, 'to' + NB],            // 4 to 12
    [/(\d) (?=[A-Za-z(])/g, '$1' + NB],                                      // 6 equal parts
    [/^ (?=[×÷=+−<>≤≥→])/, NB],                                              // " + 3" after <i>x</i>
    [/([×÷=+−<>≤≥→(]) $/, '$1' + NB]                                          // "2 × " before <i>x</i>
  ];
  function glue(el) {   // no break between a number and a fraction or power next to it
    var p = el.previousSibling, n = el.nextSibling;
    if (p && p.nodeType === 3 && /\S$/.test(p.nodeValue) && p.nodeValue.slice(-1) !== WJ) p.nodeValue += WJ;
    if (n && n.nodeType === 3 && /^[^\s]/.test(n.nodeValue) && n.nodeValue.charAt(0) !== WJ) n.nodeValue = WJ + n.nodeValue;
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function fix(node) {
    if (node.nodeType === 3) {
      var t = node.nodeValue, n = t;
      if (!/\S/.test(t)) return;
      for (var i = 0; i < RULES.length; i++) n = n.replace(RULES[i][0], RULES[i][1]);
      if (n !== t) node.nodeValue = n;
      return;
    }
    if (node.nodeType !== 1 || SKIP[node.nodeName] || node.isContentEditable || node.namespaceURI === 'http://www.w3.org/2000/svg') return;
    if (node.classList && (node.classList.contains('fr') || node.classList.contains('frac') || node.nodeName === 'SUP' || node.nodeName === 'SUB' || node.nodeName === 'I' || node.nodeName === 'VAR' || node.nodeName === 'MATH')) glue(node);
    for (var c = node.firstChild; c; c = c.nextSibling) fix(c);
  }
  try { var st = document.createElement('style'); st.textContent = 'p,li,h1,h2,h3,td{text-wrap:pretty}'; document.head.appendChild(st); } catch (e) {}
  function run() { if (document.body) fix(document.body); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  var busy = false;
  function later() { if (busy) return; busy = true; setTimeout(function () { busy = false; run(); }, 30); }
  try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].type === 'childList' && ms[i].addedNodes.length) { later(); return; } })
    .observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
