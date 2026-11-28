/* Keep short expressions on one line: numbers like R1 000, "Grade 8", "15 minutes",
   maths like 3 × 4 = 12, and words joined by a hyphen (4-week). Runs on load and on new content. */
(function () {
  var NB = ' ', WJ = '⁠';
  var UNITS = 'min|minutes|minute|hours|hour|h|days|day|weeks|week|months|month|years|year|cm|mm|m|km|kg|g|l|ml|kl|t|s|°C|°|%|topics|topic|questions|question|workbooks|workbook|pages|page|sessions|terms|grades|learners|marks|litres|rand';
  var RULES = [
    [/(\d) (?=\d{3}(?!\d))/g, '$1' + NB],                                   // 2 450, R10 160
    [/\b(Grades?|Concept|Topic|Week|Step|Term|Part|Day|Question|Page|Paper|Book|No\.|R) (?=[\dA-Z])/g, '$1' + NB],
    [new RegExp('(\\d) (?=(' + UNITS + ')\\b)', 'g'), '$1' + NB],           // 15 minutes, 300 g
    [/(\S) (?=[×÷=+−<>≤≥→:] )/g, '$1' + NB],                                 // keep maths together
    [/([×÷=+−<>≤≥→:]) (?=\S)/g, '$1' + NB],
    [/([A-Za-z0-9])([-–])(?=[A-Za-z0-9])/g, '$1$2' + WJ]                     // 4-week, Grades 4–9
  ];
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
