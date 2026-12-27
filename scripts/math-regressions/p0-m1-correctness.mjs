// Independent regression tests for P0-M1 math correctness fixes:
// 1. g6x xsolid/surf (twoGlued): width × height (b × c) must strictly be the smallest face.
// 2. g10 line/parallel (par): parallel line through (x0, y0) must never coincide with input line.
// 3. g10 line/intersect (concur): all 3 concurrent lines must be pairwise distinct.
// 4. g10 line instruction: documents horizontal line (a = 0, b > 0) canonical form.
// 5. g8 quadapps/count (judges): contestants must exceed judges so difference is strictly positive.
// 6. g9b-2-2-tree-diagram bags_numbered: SVG shows a 3x3 (9-outcome) red×blue bag tree.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { load } from './helper.mjs';

const norm = s => s.replaceAll('−', '-').replaceAll('＋', '+').replaceAll('＝', '=').replaceAll('（', '(').replaceAll('）', ')').replaceAll('，', ',');
const igcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
function parseLine(str) {
  const s = norm(str).replace(/\s+/g, '');
  assert.ok(s.endsWith('=0'), `line does not end with =0: ${str}`);
  const lhs = s.slice(0, -2);
  let a = 0, b = 0, c = 0;
  for (const m of lhs.matchAll(/([+-]?)(\d*)([xy]?)/g)) {
    if (!m[0]) continue;
    const sign = m[1] === '-' ? -1 : 1;
    const coeff = m[2] === '' ? 1 : Number(m[2]);
    if (m[3] === 'x') a += sign * coeff;
    else if (m[3] === 'y') b += sign * coeff;
    else c += sign * Number(m[2]);
  }
  assert.ok(a !== 0 || b !== 0, `degenerate line: ${str}`);
  return [a, b, c];
}
function canonical([a, b, c]) {
  const g = igcd(igcd(a, b), c) || 1;
  let r = [a / g, b / g, c / g];
  if (r[0] < 0 || (r[0] === 0 && r[1] < 0)) r = r.map(v => -v);
  return r.map(v => (v === 0 ? 0 : v));
}

// 1. g6x xsolid/surf (twoGlued)
{
  const api = load('g6x', 'xsolid', 20261227);
  const unit = api.CFG.units.find(u => u.id === 'surf');
  let checked = 0;
  for (let i = 0; i < 600; i++) {
    const q = unit.gen({ level: 'advanced', modes: ['integer'] });
    if (!q || !q.sig.startsWith('surf:twoGlued:')) continue;
    const m = q.expr.match(/長 (\d+) 公分、寬 (\d+) 公分、高 (\d+) 公分/);
    assert.ok(m, `unexpected twoGlued expr: ${q.expr}`);
    const [, a, b, c] = m.map(Number);
    assert.ok(b * c < a * b && b * c < a * c, `b×c (${b}*${c}) is not strictly smallest face for ${a}×${b}×${c}`);
    const expected = 2 * (2 * a * b + b * c + 2 * a * c);
    assert.equal(q.answer, `${expected} 平方公分`, `wrong twoGlued answer for ${a}×${b}×${c}`);
    assert.equal(q.verify(), true);
    checked++;
  }
  assert.ok(checked >= 100, `expected >=100 twoGlued samples, got ${checked}`);
}

// 2, 3, 4. g10 line: parallel(par), intersect(concur), and instruction
{
  const api = load('g10', 'line', 20261227);
  assert.match(api.CFG.instruction, /a＝0/, 'g10 line instruction should state horizontal line a＝0 rule');

  const parUnit = api.CFG.units.find(u => u.id === 'parallel');
  let parChecked = 0;
  for (const level of ['basic', 'advanced']) {
    for (let i = 0; i < 800; i++) {
      const q = parUnit.gen({ level, modes: ['integer'] });
      if (!q || !q.sig.startsWith('pa:')) continue;
      const m = norm(q.expr).match(/通過點 \((-?\d+),(-?\d+)\) 且與直線 (.+?=0) 平行的直線方程式/);
      assert.ok(m, `unexpected parallel expr: ${q.expr}`);
      const x0 = Number(m[1]), y0 = Number(m[2]);
      const l1 = canonical(parseLine(m[3]));
      const l2 = canonical(parseLine(q.answer));
      assert.equal(l2[0] * x0 + l2[1] * y0 + l2[2], 0, `point not on answer line: ${q.expr} -> ${q.answer}`);
      assert.equal(l1[0] * l2[1], l2[0] * l1[1], `lines not parallel: ${q.expr} -> ${q.answer}`);
      assert.notDeepEqual(l1, l2, `coincident line returned as parallel: ${q.expr} -> ${q.answer}`);
      assert.notEqual(l1[0] * x0 + l1[1] * y0 + l1[2], 0, `point lies on original line: ${q.expr}`);
      assert.equal(q.verify(), true);
      parChecked++;
    }
  }
  assert.ok(parChecked >= 200, `expected >=200 parallel(par) samples, got ${parChecked}`);

  const intUnit = api.CFG.units.find(u => u.id === 'intersect');
  let concurChecked = 0;
  for (const level of ['advanced', 'challenge']) {
    for (let i = 0; i < 800; i++) {
      const q = intUnit.gen({ level, modes: ['integer'] });
      if (!q || !q.sig.startsWith('c:')) continue;
      const m = norm(q.expr).match(/三直線 (.+?=0)、(.+?=0)、(.+?)\+ k=0 交於一點/);
      assert.ok(m, `unexpected concur expr: ${q.expr}`);
      const km = norm(q.answer).match(/^k=(-?\d+)$/);
      assert.ok(km, `unexpected concur answer: ${q.answer}`);
      const k = Number(km[1]);
      const l1 = canonical(parseLine(m[1]));
      const l2 = canonical(parseLine(m[2]));
      const [a3, b3] = parseLine(m[3] + '=0');
      const l3 = canonical([a3, b3, k]);
      const det = l1[0] * l2[1] - l2[0] * l1[1];
      assert.notEqual(det, 0, `l1 and l2 parallel in concur: ${q.expr}`);
      const x = (l1[1] * l2[2] - l2[1] * l1[2]) / det;
      const y = (l2[0] * l1[2] - l1[0] * l2[2]) / det;
      assert.ok(Math.abs(a3 * x + b3 * y + k) < 1e-9, `l3 does not pass through l1∩l2: ${q.expr} -> ${q.answer}`);
      assert.notDeepEqual(l3, l1, `l3 coincides with l1: ${q.expr} -> ${q.answer}`);
      assert.notDeepEqual(l3, l2, `l3 coincides with l2: ${q.expr} -> ${q.answer}`);
      assert.equal(q.verify(), true);
      concurChecked++;
    }
  }
  assert.ok(concurChecked >= 200, `expected >=200 intersect(concur) samples, got ${concurChecked}`);
}

// 5. g8 quadapps/count (judges)
{
  const api = load('g8', 'quadapps', 20261227);
  const countUnit = api.CFG.units.find(u => u.id === 'count');
  let checked = 0;
  for (let i = 0; i < 600; i++) {
    const q = countUnit.gen({ level: 'challenge', modes: ['integer'] });
    if (!q || !q.sig.startsWith('jd:')) continue;
    const m = q.expr.match(/評審人數的 (\d+) 倍少 (\d+) 人.*共用了 (\d+) 個小盤子/);
    assert.ok(m, `unexpected judges expr: ${q.expr}`);
    const [, k, minus, T] = m.map(Number);
    assert.ok(!q.answer.includes('−') || !/答：\s*−\d+\s*人/.test(q.answer), `negative difference in judges answer: ${q.answer}`);
    const am = q.answer.match(/(\d+) 人（評審 (\d+) 人、參賽 (\d+) 人）/);
    assert.ok(am, `unexpected judges answer: ${q.answer}`);
    const [, diff, judges, contestants] = am.map(Number);
    assert.ok(judges > 0 && contestants > judges && diff > 0, `invalid counts: ${q.answer}`);
    assert.equal(contestants, k * judges - minus);
    assert.equal(judges * contestants, T);
    assert.equal(contestants - judges, diff);
    assert.equal(q.verify(), true);
    checked++;
  }
  assert.ok(checked >= 100, `expected >=100 judges samples, got ${checked}`);
}

// 6. g9b-2-2-tree-diagram bags_numbered SVG
{
  const html = fs.readFileSync(new URL('../../tools/math/g9b-2-2-tree-diagram.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const pickFn = name => {
    const start = script.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} missing`);
    let depth = 0, i = script.indexOf('{', start);
    for (; i < script.length; i++) {
      if (script[i] === '{') depth++;
      else if (script[i] === '}' && --depth === 0) break;
    }
    return script.slice(start, i + 1);
  };
  let idx = 0;
  const ctx = vm.createContext({ Math: Object.assign(Object.create(Math), { random: () => (idx++ % 4) / 4 }) });
  new vm.Script(['randPick', 'renderSvgTree2x2', 'renderSvgTreeDigits', 'genTopic1Question'].map(pickFn).join('\n')).runInContext(ctx, { timeout: 5000 });
  let foundBags = false;
  for (let i = 0; i < 8; i++) {
    const q = ctx.genTopic1Question('basic', 'fraction');
    if (q.qText.includes('三顆紅球')) {
      foundBags = true;
      assert.ok(!q.svg.includes('十位') && !q.svg.includes('二位數'), 'bags_numbered SVG must not use 2-digit headers');
      for (const label of ['甲袋', '乙袋', '紅1', '紅2', '紅3', '藍1', '藍2', '藍3', '(1,1)', '(1,2)', '(1,3)', '(2,1)', '(2,2)', '(2,3)', '(3,1)', '(3,2)', '(3,3)']) {
        assert.ok(q.svg.includes(label), `bags_numbered SVG missing ${label}`);
      }
      assert.equal((q.svg.match(/<line /g) || []).length, 9, 'bags_numbered SVG must have 9 branches');
    }
  }
  assert.ok(foundBags, 'bags_numbered template was not exercised');
}

console.log(JSON.stringify({ test: 'p0-m1-correctness', passed: true }));
