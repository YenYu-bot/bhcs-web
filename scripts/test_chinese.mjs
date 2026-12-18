// 國中國文練習卷：題庫與出題邏輯的不變條件（無瀏覽器）。
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOPICS, WORKSHEET_TOPICS, LEVELS, COUNT_MIN, COUNT_MAX, buildSheet, encodeCode, decodeCode, SECTION_TITLE } from '../assets/chinese/core.js';
import { ZIXING, ZIYIN, CHENGYU, WENYAN, XIUCI, GUOXUE } from '../assets/chinese/bank.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let checks = 0;
const test = (name, fn) => { fn(); checks++; console.log('PASS ' + name); };

test('six topics with unique ids and codes', () => {
  assert.deepEqual(TOPICS.map((t) => t.id), ['zixing', 'ziyin', 'chengyu', 'wenyan', 'xiuci', 'guoxue']);
  assert.equal(new Set(TOPICS.map((t) => t.code)).size, 6);
  assert.equal(LEVELS.length, 3);
});

test('new originals have distinct questions and keep the original worksheet codes byte-for-byte', () => {
  const old = TOPICS.flatMap((topic) => [1, 2, 3].flatMap((level) => [42, 48213].map((seed) => buildSheet(topic, { level, count: 20, seed }))));
  assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'), '733c816bea6ff495feb05f1320b652211556ed726ee2233d54b17cad283ed77f');
  assert.deepEqual(WORKSHEET_TOPICS.slice(6).map(t => t.id), ['reading', 'expression']);
  assert.equal(new Set(WORKSHEET_TOPICS.map(t => t.code)).size, 8);
  for (const topic of WORKSHEET_TOPICS.slice(6)) {
    for (const level of [1, 2, 3]) {
      const seen = new Set();
      for (let seed = 1; seed <= 45; seed++) {
        for (const count of [10, 17, 20]) {
          const o = { seed, level, count };
          const sheet = buildSheet(topic, o);
          assert.equal(sheet.total, count);
          assert.deepEqual(decodeCode(sheet.code), { topic: topic.id, opts: o });
          assert.deepEqual(buildSheet(topic, o), sheet);
          assert.equal(sheet.sections.length, 2);
          assert.equal(sheet.sections[0].items.length, Math.ceil(count * (7 - level) / 10));
          for (const q of sheet.sections.flatMap(sec => sec.items)) {
            assert.equal(new Set(q.opts).size, 4);
            assert.ok(q.opts[q.ans]?.length && q.ex.length && q.stem.length);
            assert.equal(Boolean(q.context), topic.id === 'reading');
            seen.add(q.key);
          }
        }
      }
      assert.equal(seen.size, 24, topic.id + ' questions are all reachable');
    }
    assert.equal(decodeCode(topic.code + '-2-21-42'), null);
  }
});

test('national culture: new GY sheets always include letters and metonymy, old GX codes still restore', () => {
  const topic = WORKSHEET_TOPICS.find(t => t.id === 'guoxue');
  const original = TOPICS.find(t => t.id === 'guoxue');
  const seen = new Set();
  assert.equal(topic.code, 'GY');
  for (const level of [1, 2, 3]) for (let seed = 1; seed <= 36; seed++) {
    for (let count = 10; count <= 40; count++) {
      const opts = { level, seed, count };
      const sheet = buildSheet(topic, opts);
      assert.equal(sheet.total, count);
      assert.deepEqual(decodeCode(sheet.code), { topic: 'guoxue', opts });
      const freq = Object.fromEntries(sheet.sections.map(({ type, items }) => [type, items.length]));
      assert.equal(Object.keys(freq).length, 6);
      assert.ok(freq.letterctx >= 3 && freq.metonym >= 2);
      assert.ok(freq.liushu >= 1 && freq.liushu <= Math.ceil(count / 10));
      assert.ok(freq.liushu < freq.letterctx && freq.liushu < freq.metonym);
      const questions = sheet.sections.flatMap(s => s.items);
      assert.equal(new Set(questions.map(q => q.key)).size, count);
      for (const q of questions) {
        assert.equal(new Set(q.opts).size, 4);
        assert.ok(q.opts[q.ans]?.length && q.ex && q.printExplanation);
        seen.add(q.key);
      }
    }
  }
  assert.equal([...seen].filter(k => /^(d[0-9]+|a[0-9]+|opening|subject|message|attachment|identity|invitation|reply|closing|envelope|title|respect|signature)$/.test(k)).length, 32);
  const old = decodeCode('GX-2-20-48213');
  assert.deepEqual(old, { topic: 'guoxue', opts: { level: 2, count: 20, seed: 48213 }, legacy: true });
  assert.equal(buildSheet(original, old.opts).code, 'GX-2-20-48213');
});

test('every topic, level and many seeds builds a valid sheet', () => {
  for (const topic of TOPICS) for (const level of [1, 2, 3]) for (let seed = 1; seed <= 120; seed++) {
    const count = [COUNT_MIN, 20, COUNT_MAX][seed % 3];
    const sheet = buildSheet(topic, { level, count, seed });
    assert.ok(sheet.total >= 7, `${topic.id} L${level} seed ${seed}: only ${sheet.total}`);
    assert.ok(sheet.total <= count);
    const keys = new Set();
    for (const sec of sheet.sections) {
      assert.ok(SECTION_TITLE[sec.type], `section title for ${sec.type}`);
      for (const q of sec.items) {
        assert.ok(!keys.has(q.key), 'duplicate item'); keys.add(q.key);
        if (q.kind === 'mc') {
          assert.equal(q.opts.length, 4);
          assert.equal(new Set(q.opts).size, 4);
          assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < 4);
          assert.ok(q.stem && q.stem.length > 0);
          assert.ok(q.ex && !q.ex.includes('undefined'), `${topic.id} ${sec.type}: explanation`);
        } else {
          assert.equal(q.kind, 'fix');
          assert.ok(q.stem && q.a && q.ex);
        }
      }
    }
  }
});

test('same code gives the same sheet; codes round-trip', () => {
  for (const topic of TOPICS) {
    const o = { level: 2, count: 20, seed: 48213 };
    assert.deepEqual(buildSheet(topic, o), buildSheet(topic, o));
    const back = decodeCode(encodeCode(topic, o));
    assert.deepEqual(back, { topic: topic.id, opts: o, ...(topic.code === 'GX' ? { legacy: true } : {}) });
  }
  assert.equal(decodeCode('ZX-4-20-1'), null);
  assert.equal(decodeCode('ZX-1-99-1'), null);
  assert.equal(decodeCode('QQ-1-20-1'), null);
});

test('字形 bank: correct and wrong differ, no correct word is also listed as a wrong one', () => {
  const right = new Set(ZIXING.map((x) => x[1]));
  for (const [lv, c, w] of ZIXING) {
    assert.ok([1, 2, 3].includes(lv));
    assert.notEqual(c, w); assert.equal(c.length, w.length);
    assert.ok(!right.has(w), `${w} is also a correct word`);
  }
});

test('字音 bank: each word has one reading; distractors never equal the answer', () => {
  for (const m of ZIYIN.multi) {
    const seen = new Set();
    for (const words of Object.values(m.g)) for (const w of words) {
      assert.ok(w.includes(m.c), `${w} lacks ${m.c}`); assert.ok(!seen.has(w), `${w} listed twice`); seen.add(w);
    }
    assert.ok(Object.keys(m.g).length >= 2);
  }
  for (const y of ZIYIN.yi) {
    assert.ok(y.w.includes(y.c)); assert.equal(y.d.length, 3); assert.ok(!y.d.includes(y.r));
  }
});

test('成語 bank: one blank per sentence and the idiom is not given away', () => {
  for (const it of CHENGYU.items) {
    assert.equal(it.s.split('＿＿＿＿').length, 2, it.w);
    assert.ok(!it.s.includes(it.w), it.w);
    assert.ok('ABCDEFGH'.includes(it.g));
  }
  const syn = new Set(CHENGYU.syn.map((p) => p.join('|')));
  for (const [a, b] of CHENGYU.ant) assert.ok(!syn.has(a + '|' + b) && !syn.has(b + '|' + a));
});

test('文言、修辭、國學 banks are well formed', () => {
  for (const w of WENYAN) { assert.ok(w.s.includes(w.c), w.s); assert.ok(w.src && w.a); }
  for (const x of XIUCI) { assert.ok(x.d && x.s); assert.ok(!(x.also || []).includes(x.d)); }
  assert.ok(GUOXUE.tici.length >= 10 && GUOXUE.cheng.length >= 10 && GUOXUE.liushu);
});

test('page imports the engine, resources page links every topic, sitemap lists the page', () => {
  const page = read('tools/chinese.html');
  assert.match(page, /from '\.\.\/assets\/chinese\/core\.js'/);
  assert.match(page, /重編國語辭典修訂本/);
  const res = read('ziyuan.html');
  for (const t of TOPICS) assert.ok(res.includes(`tools/chinese.html?topic=${t.id}"`), t.id);
  assert.match(read('sitemap.xml'), /tools\/chinese\.html/);
});

// ---------- 線上作答（以最小的假 DOM 執行，不需瀏覽器） ----------
class FakeNode {
  constructor(tag) { this.tagName = tag; this.children = []; this.listeners = {}; this.attrs = {}; this.dataset = {}; this.hidden = false; this.disabled = false; this.value = ''; this.own = ''; this.cls = new Set();
    const cls = this.cls; this.classList = { add: (...c) => c.forEach((x) => cls.add(x)), remove: (...c) => c.forEach((x) => cls.delete(x)), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) }; }
  set className(v) { this.cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => this.cls.add(c)); }
  set textContent(v) { this.children = []; this.own = String(v); }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
  append(...ns) { for (const n of ns) { if (n.tagName === '#frag') this.children.push(...n.children); else this.children.push(typeof n === 'string' ? { textContent: n } : n); } }
  replaceChildren(...ns) { this.children = []; this.own = ''; this.append(...ns); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  click() { if (!this.disabled) for (const f of this.listeners.click || []) f({ preventDefault() {} }); }
  setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; }
  focus() {} scrollIntoView() {}
  find(pred, out = []) { for (const c of this.children) { if (c.tagName && pred(c)) out.push(c); if (c.find) c.find(pred, out); } return out; }
}
globalThis.document = { createElement: (t) => new FakeNode(t), createDocumentFragment: () => new FakeNode('#frag'), createTextNode: (t) => ({ textContent: t }) };
const { installPractice, normalize, scoreOf } = await import('../assets/chinese/practice.js');

test('online practice: instant marking, explanation, score, redo wrong items', () => {
  const root = new FakeNode('section'), toggle = new FakeNode('button'), paper = new FakeNode('div');
  let fresh = 0;
  const p = installPractice({ root, toggle, paper, onNew: () => fresh++, shareUrl: () => '' });
  toggle.click();
  assert.equal(root.hidden, false); assert.ok(paper.classList.contains('pr-hide'));
  const byClass = (c) => root.find((n) => n.classList.contains(c));
  for (const topic of WORKSHEET_TOPICS) for (const level of [1, 2, 3]) {
    const sheet = buildSheet(topic, { level, count: 20, seed: 31 * level });
    p.setSheet(sheet, topic, '進階');
    const qs = sheet.sections.flatMap((s) => s.items), items = byClass('pr-item');
    assert.equal(items.length, qs.length);
    assert.equal(byClass('q-context').length, topic.id === 'reading' ? qs.length : 0);
    qs.forEach((q, i) => {
      const li = items[i], wrong = i % 2 === 1;
      if (q.kind === 'mc') {
        const opts = li.find((n) => n.classList.contains('pr-opt'));
        assert.equal(opts.length, 4);
        opts[wrong ? (q.ans + 1) % 4 : q.ans].click();
        opts[(q.ans + 2) % 4].click(); // a second tap changes nothing
        assert.ok(opts.every((b) => b.disabled)); assert.ok(opts[q.ans].classList.contains('is-right'));
      } else {
        li.find((n) => n.tagName === 'input')[0].value = wrong ? '錯字' : ` 「${q.a}」 `;
        li.find((n) => n.tagName === 'button')[0].click();
      }
      const fb = li.find((n) => n.classList.contains('pr-feedback'))[0];
      assert.equal(fb.hidden, false); assert.equal(fb.dataset.result, wrong ? 'wrong' : 'right');
      assert.ok(fb.textContent.includes(q.ex));
    });
    const right = Math.ceil(qs.length / 2);
    assert.equal(byClass('pr-progress')[0].textContent, `已作答 ${qs.length}／${qs.length} 題，答對 ${right} 題`);
    const result = byClass('pr-result')[0];
    assert.equal(result.hidden, false);
    assert.ok(result.textContent.includes(`得分：${scoreOf(right, qs.length)} 分`));
    result.find((n) => n.tagName === 'button' && n.textContent === '錯題再做一次')[0].click();
    assert.equal(result.hidden, true);
    assert.ok(byClass('pr-progress')[0].textContent.startsWith(`已作答 ${right}／`));
  }
  assert.equal(normalize('「集思 廣益」'), '集思廣益'); assert.equal(scoreOf(17, 20), 85);
  toggle.click(); assert.equal(root.hidden, true); assert.equal(paper.classList.contains('pr-hide'), false);
});

test('page wires online practice, prints only the paper and opens it from a shared link', () => {
  const page = read('tools/chinese.html');
  assert.match(page, /from '\.\.\/assets\/chinese\/practice\.js'/);
  assert.match(page, /id="online"/); assert.match(page, /id="practice"/);
  assert.match(page, /@media print\{\s*\.practice\{display:none!important\}/);
  assert.match(page, /params\.get\('mode'\) === 'online'/);
});

console.log(`chinese worksheets: ${checks} tests passed`);
