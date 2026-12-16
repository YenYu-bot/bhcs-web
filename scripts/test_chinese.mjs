// 國中國文練習卷：題庫與出題邏輯的不變條件（無瀏覽器）。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOPICS, LEVELS, COUNT_MIN, COUNT_MAX, buildSheet, encodeCode, decodeCode, SECTION_TITLE } from '../assets/chinese/core.js';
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
        } else {
          assert.equal(q.kind, 'fix');
          assert.ok(q.stem && q.a);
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
    assert.deepEqual(back, { topic: topic.id, opts: o });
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

console.log(`chinese worksheets: ${checks} tests passed`);
