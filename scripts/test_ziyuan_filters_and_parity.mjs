// 回歸測試：驗證 ziyuan.html 年級篩選（含 g9b 與高一下 g10）、數學／自然核心關鍵字搜尋、
// 島嶼自然森林舊版摺疊警示，以及 tools/math/index.html 154+5=159 完整入口與無檔名外露。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const page = read('ziyuan.html');
const islandsScript = read('assets/islands/islands.js');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message));

const dom = new JSDOM(page, {
  url: 'https://www.bhcs.com.tw/ziyuan.html',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, addListener() {} });
    w.HTMLElement.prototype.scrollIntoView = () => {};
  },
});
const { window } = dom;
const { document } = window;
window.eval(islandsScript);

const visibleLinks = (sel = '.res-sec .tpills>a,.res-sec .science-category li>a') =>
  [...document.querySelectorAll(sel)].filter(a => !a.closest('.resource-hidden,[hidden]') && !a.classList.contains('resource-hidden'));
const select = (label, value) => {
  const f = document.querySelector(`select[aria-label="${label}"]`);
  assert.ok(f, `select ${label} exists`);
  f.value = value;
  f.dispatchEvent(new window.Event('change', { bubbles: true }));
};
const search = term => {
  const f = document.getElementById('resource-search');
  f.value = term;
  f.dispatchEvent(new window.Event('input', { bubbles: true }));
};
const clearAll = () => document.querySelector('.res-clear').click();

// 1) g9 math must include g9b-2-1-boxplot.html and g9b-2-2-tree-diagram.html (24/24)
select('年級', 'g9');
select('科目', '數學');
const g9Math = visibleLinks('#res-jh-math .tpills>a').map(a => a.getAttribute('href'));
assert.equal(g9Math.length, 24, `expected 24 G9 math entries, got ${g9Math.length}`);
assert.ok(g9Math.includes('tools/math/g9b-2-1-boxplot.html'));
assert.ok(g9Math.includes('tools/math/g9b-2-2-tree-diagram.html'));

// 2) g10 math = 16 (高一上) + 11 (高一下) = 27; g11 math = 13 + 10 = 23
select('年級', 'g10');
const g10Math = visibleLinks('#res-hs-math .tpills>a');
assert.equal(g10Math.length, 27, `expected 27 G10 math entries, got ${g10Math.length}`);
assert.ok(g10Math.some(a => a.getAttribute('href') === 'tools/math/g11-drills.html?topic=sequences'));

select('年級', 'g11');
const g11Math = visibleLinks('#res-hs-math .tpills>a');
assert.equal(g11Math.length, 23, `expected 23 G11 math entries, got ${g11Math.length}`);
assert.ok(!g11Math.some(a => a.getAttribute('href') === 'tools/math/g11-drills.html?topic=sequences'));
clearAll();

// 3) Core curriculum searches must return accurate results
search('數學出題器');
assert.equal(visibleLinks('#res-math .tpills>a,#res-jh-math .tpills>a,#res-hs-math .tpills>a').length, 159);

search('自然互動');
assert.equal(visibleLinks('#res-elem-science .tpills>a,#res-science .science-category li>a').length, 53);

for (const [kw, expectHref] of [
  ['串聯', 'tools/lab/circuit/'],
  ['凸透鏡', 'tools/lab/lens/'],
  ['有絲分裂', 'tools/lab/cell-division/'],
  ['滴定', 'tools/lab/neutralization/'],
  ['震央', 'tools/lab/earthquake/'],
]) {
  search(kw);
  const hits = visibleLinks().map(a => a.getAttribute('href'));
  assert.ok(hits.includes(expectHref), `search "${kw}" must include ${expectHref}, got ${hits.join(', ')}`);
}
clearAll();

// 4) Island panel for 自然森林 must isolate legacy motion links inside <details class="isl-legacy">
const flush = () => new Promise(r => setTimeout(r, 80));
document.querySelector('#islands .isl-pin[data-i="jh"]').click();
await flush();
document.querySelector('#islands .isl-pin[data-d="sci"]').click();
await flush();
const legacyDetails = document.querySelector('.isl-panel .isl-more details.isl-legacy');
assert.ok(legacyDetails, 'legacy links in 自然森林 must be wrapped in details.isl-legacy');
assert.equal(legacyDetails.open, false, 'legacy details must start collapsed');
assert.match(legacyDetails.textContent, /僅供查舊紀錄/);
const bareMoreHrefs = [...document.querySelectorAll('.isl-panel .isl-more > a')].map(a => a.getAttribute('href'));
assert.ok(!bareMoreHrefs.some(h => h.includes('motion-graphs-desk')), 'legacy motion links must not appear bare in 其他入口');
assert.deepEqual(errors, []);
dom.window.close();

// 5) tools/math/index.html: 154 .card + 5 .standalone-card = 159, 0 filename <small> leaks
const mathIndex = read('tools/math/index.html');
assert.doesNotMatch(mathIndex, /<small>g9[^<]*\.html<\/small>/, 'math/index.html must not contain exposed G9 filename <small> tags');
const mathDom = new JSDOM(mathIndex, { runScripts: 'dangerously' });
const md = mathDom.window.document;
assert.equal(md.querySelectorAll('a.card').length, 154);
assert.equal(md.querySelectorAll('a.standalone-card').length, 5);
assert.equal(md.getElementById('n').textContent, '共 159 個');
const q = md.getElementById('q');
q.value = '分數小數互換';
q.dispatchEvent(new mathDom.window.Event('input', { bubbles: true }));
assert.equal(md.getElementById('n').textContent, '符合 1 個');
mathDom.window.close();

console.log('PASS ziyuan filters (g9b/g10/g11), math/science search aliases, island legacy isolation, and math index 159 parity');
