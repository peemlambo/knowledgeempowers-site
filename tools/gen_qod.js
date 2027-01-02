// Makes assets/qod.json from the questions on the free practice page, in the same order,
// so the home page shows the same "question of the day" as the practice page.
// Run after changing questions: node tools/gen_qod.js
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../free-classroom-practice/index.html', 'utf8');
const start = html.indexOf('var TOPICS = [') + 'var TOPICS = '.length;
let depth = 0, i = start, inStr = null;
for (; i < html.length; i++) {
  const c = html[i];
  if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
  if (c === "'" || c === '"' || c === '`') { inStr = c; continue; }
  if (c === '[' || c === '{') depth++;
  if (c === ']' || c === '}') { depth--; if (depth === 0) { i++; break; } }
}
const TOPICS = eval('(' + html.slice(start, i) + ')');
const all = [];
TOPICS.forEach(t => t.qs.forEach((q, n) => { if (q[0] !== 'hard') all.push([t.slug, t.title, t.grade, n, q[1]]); }));
fs.writeFileSync(__dirname + '/../assets/qod.json', JSON.stringify(all));
console.log(all.length + ' questions from ' + TOPICS.length + ' topics');
