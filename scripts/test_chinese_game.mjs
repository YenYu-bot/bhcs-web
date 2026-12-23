// 國文闖關遊戲：關卡規則，以及用最小的假 DOM 從頭玩完一關（無瀏覽器）。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  UNITS, STAGE_LEVELS, HEARTS, BOSS_HP, GRADES, DEFAULT_GRADE, bossHpFor, bankCounts, buildStage, handsOnRound, pickQuestion,
  isSortRight, isFixRight, isBuildRight, starsFor, pointsFor, emptySave, recordResult, isUnlocked, totalStars, SAVE_KEY,
  roundIds, pushRecent, RECENT_MAX,
} from '../assets/chinese/game.js';
import { TOPICS, makeRng } from '../assets/chinese/core.js';
import { GRADE_BANK } from '../assets/chinese/grade-bank.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let checks = 0;
const test = async (name, fn) => { await fn(); checks++; console.log('PASS ' + name); };
const plain = (s) => String(s).replace(/[【】]|＿＿＿＿/g, '');

await test('six islands match the six worksheet units', () => {
  assert.deepEqual(UNITS.map((u) => u.id), TOPICS.map((t) => t.id));
  assert.equal(STAGE_LEVELS.length, 3);
});

await test('nine grades, 小一 to 國三, each with at least 50 questions per unit', () => {
  assert.deepEqual(GRADES.map((g) => g.name), ['小一', '小二', '小三', '小四', '小五', '小六', '國一', '國二', '國三']);
  assert.ok(GRADES.some((g) => g.id === DEFAULT_GRADE));
  for (const g of GRADES) {
    const n = bankCounts(g.id);
    assert.deepEqual(Object.keys(n), UNITS.map((u) => u.id));
    for (const [unit, c] of Object.entries(n)) assert.ok(c >= 50, `${g.name} ${unit}: ${c}`);
  }
});

await test('each grade follows the textbook schedule (康軒、南一、翰林)', () => {
  const G = (g) => GRADE_BANK[g].GUOXUE;
  const topics = (g) => new Set(G(g).mc.map((x) => x[0]));
  // 六書在國一下才教：國小考部首，不考六書
  for (const g of ['g5', 'g6']) {
    assert.equal(Object.keys(G(g).liushu).length, 0, `${g} 不考六書`);
    assert.ok(Object.values(G(g).bushou).flat().length >= 20, `${g} 部首`);
    assert.equal(G(g).tici.length, 0, `${g} 不考題辭`);
  }
  for (const g of ['j7', 'j8', 'j9']) assert.ok(Object.keys(G(g).liushu).length >= 4, `${g} 六書`);
  // 題辭、書信提稱語在國二下
  assert.equal(G('j7').tici.length + G('j7').letter.length, 0, '國一不考題辭與提稱語');
  assert.ok(G('j8').tici.length >= 20 && G('j8').letter.length >= 8);
  assert.deepEqual([...topics('g5')], ['絕句']);
  assert.deepEqual([...topics('g6')], ['律詩']);
  assert.deepEqual([...topics('j7')].sort(), ['字體演變', '標點符號'].sort());
  assert.deepEqual([...topics('j8')].sort(), ['句型', '詞類'].sort());
  assert.deepEqual([...topics('j9')], ['對聯']);
  for (const g of GRADES) for (const [t, q, a, w, ex] of G(g.id).mc) {
    assert.ok(t && q && a && ex, `${g.id} ${q}`);
    assert.equal(w.length, 3); assert.equal(new Set([a, ...w]).size, 4, q);
  }
  // 小一到小四：考部首、量詞、標點與稱謂，不考六書、題辭、書信
  for (const g of ['g1', 'g2', 'g3', 'g4']) {
    assert.equal(Object.keys(G(g).liushu).length + G(g).tici.length + G(g).letter.length, 0, `${g} 不考六書、題辭、書信`);
    assert.ok(Object.values(G(g).bushou).flat().length >= 40, `${g} 部首`);
    for (const t of topics(g)) assert.ok(['量詞', '標點符號'].includes(t), `${g} ${t}`);
    assert.ok(topics(g).has('量詞'), `${g} 量詞`);
  }
  // 部首：國小各年級不重複字，每個字只屬於一個部首
  const chars = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'].flatMap((g) => Object.values(G(g).bushou).flat());
  assert.equal(new Set(chars).size, chars.length);
  // 文言：國小只有課本裡的詩與淺近古文，國中名篇放在課本教的那一年
  const srcs = (g) => GRADE_BANK[g].WENYAN.map((x) => x.src).join('｜');
  for (const g of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']) for (const s of ['桃花源記', '出師表', '岳陽樓記', '韓非子', '五柳']) assert.ok(!srcs(g).includes(s), `${g} 不出 ${s}`);
  // 同一首詩（〈篇名〉）只放在一個年級；論語各章可以分散在不同年級
  const poemAt = new Map();
  for (const g of GRADES) for (const x of GRADE_BANK[g.id].WENYAN.filter((y) => y.src.includes('〈'))) {
    assert.ok(!poemAt.has(x.src) || poemAt.get(x.src) === g.id, `${x.src} 出現在 ${poemAt.get(x.src)} 和 ${g.id}`);
    poemAt.set(x.src, g.id);
  }
  assert.ok(srcs('j7').includes('賣油翁') && srcs('j8').includes('愛蓮說') && srcs('j9').includes('湖心亭看雪'));
});

await test('every stage of every grade and unit builds six rounds and enough boss questions', () => {
  for (const g of GRADES) for (const u of UNITS) for (const { level } of STAGE_LEVELS) for (let seed = 1; seed <= 40; seed++) {
    const st = buildStage(u.id, level, seed, g.id);
    assert.equal(st.grade, g.id);
    assert.equal(st.rounds.length, 6, `${g.id} ${u.id} L${level} seed ${seed}`);
    assert.equal(st.bossHp, bossHpFor(level));
    assert.ok(st.bossHp >= BOSS_HP && st.boss.length >= st.bossHp, `${g.id} ${u.id} L${level} seed ${seed}: boss`);
    assert.deepEqual(st.rounds.map((r) => r.kind === 'pick'), [false, true, false, true, false, true]);
    const keys = st.rounds.map((r) => r.key).concat(st.boss.map((q) => q.key));
    assert.equal(new Set(keys).size, keys.length, 'no question twice in a stage');
    assert.deepEqual(buildStage(u.id, level, seed, g.id), st, 'same seed, same stage');
    for (const b of st.rounds.filter((r) => r.kind === 'build')) {
      assert.ok(![...st.rounds, ...st.boss].some((q) => q.kind === 'pick' && q.key === 'f' + b.answer.join('')), `${b.answer.join('')} sentence asked again in the quiz`);
    }
    for (const f of st.rounds.filter((r) => r.kind === 'fix')) {
      assert.ok(![...st.rounds, ...st.boss].some((q) => q.kind === 'pick' && q.key.slice(1) === f.word), `${f.word} asked again in the quiz`);
    }
  }
});

await test('hands-on rounds are solvable and say why', () => {
  for (const u of UNITS) for (const { level } of STAGE_LEVELS) for (let seed = 1; seed <= 300; seed++) {
    const r = handsOnRound(makeRng(seed), u.id, level, new Set(), GRADES[seed % GRADES.length].id);
    assert.ok(r && r.ex && !r.ex.includes('undefined'), `${u.id} L${level} seed ${seed}`);
    if (r.kind === 'sort') {
      assert.equal(new Set(r.bins).size, r.bins.length, 'bin labels differ');
      assert.equal(new Set(r.cards.map((c) => c.bin)).size, r.bins.length, 'every bin gets a card');
      assert.equal(new Set(r.cards.map((c) => c.text)).size, r.cards.length, 'cards differ');
      for (const c of r.cards) {
        assert.ok(c.note && !c.note.includes('undefined'));
        assert.ok(isSortRight(r, c.id, c.bin));
        r.bins.forEach((_, b) => b !== c.bin && assert.ok(!isSortRight(r, c.id, b)));
      }
    } else if (r.kind === 'fix') {
      const fixed = r.tiles.map((ch, i) => (i === r.at ? r.right : ch)).join('');
      assert.ok(isFixRight(r, r.at)); assert.notEqual(r.tiles[r.at], r.right);
      r.tiles.forEach((_, i) => i !== r.at && assert.ok(!isFixRight(r, i)));
      // 有例句就整句出，沒有例句的只能是四字成語
      if (r.sentence) assert.ok(fixed.includes(r.word) && fixed.length > r.word.length && /[。！？][」』]?$/.test(fixed), fixed);
      else { assert.equal(fixed, r.word); assert.equal(r.word.length, 4, `${r.word} needs a sentence`); }
    } else {
      assert.equal(r.kind, 'build');
      assert.ok(r.sentence.includes('＿＿＿＿'));
      const pool = [...r.pool];
      const placed = [];
      for (const ch of r.answer) { assert.ok(isBuildRight(r, placed, ch)); pool.splice(pool.indexOf(ch), 1); placed.push(ch); }
      assert.ok(pool.length >= 1 && pool.every((ch) => !r.answer.includes(ch)), 'decoys are not in the idiom');
    }
  }
});

await test('修辭分類 never puts a sentence where it could also belong to another bin', async () => {
  for (const g of GRADES) for (let seed = 1; seed <= 200; seed++) {
    const { XIUCI } = GRADE_BANK[g.id];
    const r = handsOnRound(makeRng(seed), 'xiuci', 1 + (seed % 3), new Set(), g.id);
    for (const c of r.cards) {
      const it = XIUCI.find((x) => x.s === c.text);
      assert.equal(it.d, r.bins[c.bin]);
      assert.ok(!it.also.some((a) => r.bins.includes(a)), `${it.s} also ${it.also}`);
    }
  }
});

await test('quiz questions come with an explanation', () => {
  for (const g of GRADES) for (const u of UNITS) for (let seed = 1; seed <= 60; seed++) {
    const q = pickQuestion(makeRng(seed), u.id, 1 + (seed % 3), new Set(), g.id);
    assert.equal(q.opts.length, 4); assert.ok(q.ans >= 0 && q.ans < 4); assert.ok(q.ex);
  }
});

await test('stars, points and saved progress', () => {
  assert.equal(starsFor({ cleared: false, mistakes: 0, secondsLeft: 100, seconds: 120 }), 0);
  assert.equal(starsFor({ cleared: true, mistakes: 2, secondsLeft: 0, seconds: 120 }), 1);
  assert.equal(starsFor({ cleared: true, mistakes: 1, secondsLeft: 10, seconds: 120 }), 2);
  assert.equal(starsFor({ cleared: true, mistakes: 0, secondsLeft: 40, seconds: 120 }), 3);
  assert.ok(pointsFor('pick', 3) > pointsFor('pick', 0));
  let s = emptySave();
  assert.ok(isUnlocked(s, 'j7', 'ziyin', 1)); assert.ok(!isUnlocked(s, 'j7', 'ziyin', 2));
  s = recordResult(s, 'j7', 'ziyin', 1, 2, 900);
  assert.ok(isUnlocked(s, 'j7', 'ziyin', 2)); assert.ok(!isUnlocked(s, 'j7', 'ziyin', 3));
  assert.ok(!isUnlocked(s, 'g5', 'ziyin', 2), 'each grade unlocks on its own');
  s = recordResult(s, 'j7', 'ziyin', 1, 1, 400);
  assert.equal(s.stars['j7-ziyin-1'], 2, 'best stars kept'); assert.equal(s.best['j7-ziyin-1'], 900, 'best score kept');
  s = recordResult(s, 'g5', 'ziyin', 1, 3, 500);
  assert.equal(totalStars(s, 'j7'), 2); assert.equal(totalStars(s, 'g5'), 3);
});

// ---------- 假 DOM：只做這個遊戲用到的部分 ----------
class El {
  constructor(tag) {
    Object.assign(this, { nodeType: tag === '#frag' ? 11 : 1, tagName: tag, children: [], parent: null, listeners: {}, attrs: {}, style: {}, dataset: {}, hidden: false, disabled: false, own: '' });
    const cls = (this.cls = new Set());
    this.classList = { add: (...c) => c.forEach((x) => cls.add(x)), remove: (...c) => c.forEach((x) => cls.delete(x)), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) };
  }
  set className(v) { this.cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => this.cls.add(c)); }
  get className() { return [...this.cls].join(' '); }
  set textContent(v) { this.children = []; this.own = String(v); }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...ns) { for (const n of ns) { if (n.tagName === '#frag') { n.children.forEach((c) => { c.parent = this; }); this.children.push(...n.children); n.children = []; } else { n.parent?.children && (n.parent.children = n.parent.children.filter((x) => x !== n)); n.parent = this; this.children.push(n); } } }
  replaceChildren(...ns) { this.children = []; this.own = ''; this.append(...ns); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); this.parent = null; }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  click() { if (this.disabled) return; let n = this; const ev = { detail: 0, button: 0, currentTarget: null }; while (n) { ev.currentTarget = n; for (const f of n.listeners.click || []) f(ev); n = n.parent; } }
  focus() {} scrollIntoView() {} getBoundingClientRect() { return { left: 0, top: 0, width: 10, height: 10 }; }
  all(pred, out = []) { for (const c of this.children) { if (c instanceof El) { if (pred(c)) out.push(c); c.all(pred, out); } } return out; }
  querySelector(sel) { return this.all(sel.startsWith('.') ? (n) => n.cls.has(sel.slice(1)) : (n) => n.tagName === sel)[0] || null; }
}
const body = new El('body');
globalThis.document = { body, createElement: (t) => new El(t), createDocumentFragment: () => new El('#frag'), createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }), elementFromPoint: () => null };
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.matchMedia = () => ({ matches: true });  // 減少動態：特效與延遲都略過
globalThis.setTimeout = (f) => { f(); return 0; };   // 計時器不跑，時間不會流逝
globalThis.setInterval = () => 0; globalThis.clearInterval = () => {};
globalThis.confirm = () => true;
const { startGame } = await import('../assets/chinese/game-ui.js');

const counter = (n) => n.all((x) => x.cls.has('cg-chip'))[1].textContent;
const byClass = (n, c) => n.all((x) => x.cls.has(c));
const buttonText = (n, t) => n.all((x) => x.tagName === 'button' && x.textContent.includes(t))[0];

/** Plays the stage on screen with the right answers, plus `wrong` deliberate mistakes on quiz rounds. */
function playStage(game, rootEl, wrong = 0) {
  const st = game.state.stage;
  let mistakes = wrong;
  const cont = () => { const b = buttonText(rootEl, '繼續'); assert.ok(b, 'continue button after each round'); b.click(); };
  for (const r of st.rounds) {
    if (r.kind === 'pick') {
      const opts = byClass(rootEl, 'cg-opt');
      assert.equal(opts.length, 4);
      if (mistakes > 0) { opts[(r.ans + 1) % 4].click(); mistakes--; } else opts[r.ans].click();
      assert.ok(byClass(rootEl, 'cg-explain')[0].textContent.includes(r.ex));
    } else if (r.kind === 'sort') {
      const cards = byClass(rootEl, 'cg-card'), bins = byClass(rootEl, 'cg-bin');
      assert.equal(cards.length, r.cards.length); assert.equal(bins.length, r.bins.length);
      r.cards.forEach((c, k) => { cards[k].click(); bins[c.bin].querySelector('button').click(); });
      assert.equal(byClass(rootEl, 'cg-bin-items').reduce((n, b) => n + b.children.length, 0), r.cards.length, 'all cards placed');
    } else if (r.kind === 'fix') {
      // 句子裡的標點不是按鈕，所以照排列順序找第 at 個
      const tiles = byClass(rootEl, 'cg-tiles')[0].children;
      assert.equal(tiles.length, r.tiles.length);
      tiles[r.at].click();
      assert.equal(tiles[r.at].textContent, r.right, 'the wrong character turns into the right one');
    } else {
      const gems = byClass(rootEl, 'cg-gem');
      const used = new Set();
      for (const ch of r.answer) { const g = gems.find((x, i) => !used.has(i) && x.textContent === ch && !x.disabled); used.add(gems.indexOf(g)); g.click(); }
      assert.equal(byClass(rootEl, 'cg-slot').map((s) => s.textContent).join(''), r.answer.join(''));
    }
    cont();
  }
  // 魔王
  while (game.state && !game.state.done) {
    const shown = byClass(rootEl, 'cg-stem')[0].textContent + '|' + byClass(rootEl, 'cg-opt-t').map((b) => b.textContent).join('|');
    assert.deepEqual(byClass(rootEl, 'cg-opt-k').map((b) => b.textContent), ['A', 'B', 'C', 'D'], 'letter on each option');
    const q = [...st.boss, ...game.state.bossMissed].find((x) => plain([x.stem, ...x.opts].join('|')) === shown);
    assert.ok(q, 'boss question on screen');
    byClass(rootEl, 'cg-opt')[q.ans].click();
    const b = buttonText(rootEl, '繼續'); if (b) b.click();
  }
}

await test('a whole stage can be played on screen in every grade: rounds, boss, result, stars saved', () => {
  for (const g of GRADES) for (const u of UNITS) {
    store.clear();
    const rootEl = new El('main');
    const game = startGame(rootEl);
    assert.ok(buttonText(rootEl, '練功房'), 'map shows the dojo');
    assert.equal(byClass(rootEl, 'cg-land').length, 6);
    // 地圖上換年級
    const gb = byClass(rootEl, 'cg-grades')[0].all((x) => x.tagName === 'button');
    assert.deepEqual(gb.map((b) => b.textContent), GRADES.map((x) => x.name));
    gb.find((b) => b.textContent === g.name).click();
    assert.equal(byClass(rootEl, 'cg-grades')[0].all((x) => x.cls.has('on'))[0].textContent, g.name);
    game.startStage(u.id, 1, 12345);
    assert.equal(game.state.stage.grade, g.id);
    assert.equal(byClass(rootEl, 'cg-hearts')[0].textContent, '❤️'.repeat(HEARTS));
    playStage(game, rootEl);
    assert.ok(rootEl.textContent.includes('過關！'), `${g.id} ${u.id}: cleared`);
    assert.equal(byClass(rootEl, 'cg-stars')[0].attrs['aria-label'], '得到 3 顆星');
    const saved = JSON.parse(store.get(SAVE_KEY));
    assert.equal(saved.stars[`${g.id}-${u.id}-1`], 3);
    assert.equal(saved.grade, g.id, 'grade remembered');
    assert.ok(buttonText(rootEl, '下一關：進階'));
  }
});

await test('boss shows a named ink monster with an HP bar', () => {
  store.clear();
  const rootEl = new El('main');
  const game = startGame(rootEl);
  game.startStage('wenyan', 3, 99);
  const st = game.state.stage;
  // 直接跳到魔王：把一般回合玩完
  const rootText = () => rootEl.textContent;
  for (const r of st.rounds) {
    if (r.kind === 'pick') byClass(rootEl, 'cg-opt')[r.ans].click();
    else if (r.kind === 'sort') { const cards = byClass(rootEl, 'cg-card'), bins = byClass(rootEl, 'cg-bin'); r.cards.forEach((c, k) => { cards[k].click(); bins[c.bin].querySelector('button').click(); }); }
    else if (r.kind === 'fix') byClass(rootEl, 'cg-tiles')[0].children[r.at].click();
    else { const gems = byClass(rootEl, 'cg-gem'); const used = new Set(); for (const ch of r.answer) { const g = gems.find((x, i) => !used.has(i) && x.textContent === ch && !x.disabled); used.add(gems.indexOf(g)); g.click(); } }
    buttonText(rootEl, '繼續').click();
  }
  assert.ok(rootText().includes('古文精・挑戰'), 'monster name and level');
  assert.equal(byClass(rootEl, 'cg-monster')[0].className, 'cg-monster lv3');
  assert.match(byClass(rootEl, 'cg-monster')[0].innerHTML, /mon-horn/, 'horns at 挑戰');
  assert.equal(byClass(rootEl, 'cg-hp-n')[0].textContent, `HP ${st.bossHp}／${st.bossHp}`);
  assert.ok(byClass(rootEl, 'cg-bubble')[0].textContent.length > 0, 'monster talks');
  const shown = byClass(rootEl, 'cg-stem')[0].textContent + '|' + byClass(rootEl, 'cg-opt-t').map((b) => b.textContent).join('|');
  const q = st.boss.find((x) => plain([x.stem, ...x.opts].join('|')) === shown);
  byClass(rootEl, 'cg-opt')[q.ans].click();
  assert.equal(byClass(rootEl, 'cg-hp-n')[0].textContent, `HP ${st.bossHp - 1}／${st.bossHp}`, 'a right answer takes one HP');
});

await test('mistakes cost hearts and are listed with the answer at the end', () => {
  store.clear();
  const rootEl = new El('main');
  const game = startGame(rootEl);
  game.startStage('chengyu', 1, 777);
  playStage(game, rootEl, 1);
  assert.ok(rootEl.textContent.includes('過關！'));
  assert.equal(byClass(rootEl, 'cg-stars')[0].attrs['aria-label'], '得到 3 顆星', 'one mistake still keeps 3 stars when time is left');
  assert.ok(rootEl.textContent.includes('看看答錯的 1 題'));

  // 每回合都先錯一次：心用完就結束
  game.startStage('xiuci', 1, 9);
  const st = game.state.stage;
  let lost = 0;
  for (const r of st.rounds) {
    if (game.state.done) break;
    if (r.kind === 'sort') {
      const cards = byClass(rootEl, 'cg-card'), bins = byClass(rootEl, 'cg-bin');
      const c = r.cards[0];
      cards[0].click(); bins[(c.bin + 1) % r.bins.length].querySelector('button').click(); lost++;
      if (game.state.done) break;
      // 放錯後卡片仍是選取狀態，直接點正確的格子就好
      bins[c.bin].querySelector('button').click();
      r.cards.slice(1).forEach((x, k) => { cards[k + 1].click(); bins[x.bin].querySelector('button').click(); });
      buttonText(rootEl, '繼續').click();
    } else {
      byClass(rootEl, 'cg-opt')[(r.ans + 1) % 4].click(); lost++;
      if (game.state.done) break;
      buttonText(rootEl, '繼續').click();
    }
  }
  assert.equal(lost, HEARTS);
  assert.ok(rootEl.textContent.includes('心用完了'));
  assert.ok(buttonText(rootEl, '再玩一次'));
});

await test('dojo: untimed hands-on rounds with an explanation and a next button', () => {
  const rootEl = new El('main');
  const game = startGame(rootEl);
  for (const u of UNITS) {
    game.dojo(u.id, 2);
    assert.ok(rootEl.textContent.includes('練功房'));
    assert.equal(byClass(rootEl, 'cg-timebar').length, 0, 'no timer');
    assert.equal(byClass(rootEl, 'cg-hearts').length, 0, 'no hearts');
    // 解一題：分類就把卡片放對，抓錯字就點每個字，拼圖就依序點
    const cards = byClass(rootEl, 'cg-card'), tiles = byClass(rootEl, 'cg-tile'), gems = byClass(rootEl, 'cg-gem');
    if (cards.length) {
      const bins = byClass(rootEl, 'cg-bin');
      for (const c of cards) for (const b of bins) {
        if (c.hidden) break;
        c.click(); if (c.attrs['aria-pressed'] !== 'true') c.click();
        b.querySelector('button').click();
      }
    } else if (tiles.length) tiles.forEach((t) => t.click());
    else {
      for (let k = 0; k < 8 && !byClass(rootEl, 'cg-explain').length; k++) for (const g of gems) if (!g.disabled) g.click();
    }
    assert.equal(byClass(rootEl, 'cg-explain').length, 1, `${u.id}: explanation shown`);
    assert.ok(buttonText(rootEl, '下一題'));
    assert.ok(counter(rootEl).startsWith('完成 1・'));
  }
});

await test('page: loads the game module, credits the dictionary, resources page and sitemap list it', () => {
  const page = read('tools/chinese-game.html');
  assert.match(page, /from '\.\.\/assets\/chinese\/game-ui\.js\?v=[\w-]+'/);
  assert.match(page, /<link rel="canonical" href="https:\/\/www\.bhcs\.com\.tw\/tools\/chinese-game\.html">/);
  assert.match(page, /重編國語辭典修訂本》（臺灣學術網路第六版）/);
  assert.match(page, /#game \[hidden\]\{display:none!important\}/, 'placed cards leave the pool even though .cg-card sets display');
  assert.match(page, /href="chinese\.html"/, 'links back to the printable sheets');
  const res = read('ziyuan.html');
  assert.equal((res.match(/href="tools\/chinese-game\.html"/g) || []).length, 1);
  const chineseSection = res.match(/<section class="res-sec" id="res-chinese">([\s\S]*?)<\/section>/);
  assert.ok(chineseSection, 'junior high Chinese resources are listed');
  assert.match(chineseSection[1], /href="tools\/chinese-game\.html"/);
  const count = chineseSection[1].match(/國中國文 · 練習卷與闖關遊戲<span class="count">(\d+) 項<\/span>/);
  assert.ok(count, 'section shows its resource count');
  assert.equal(Number(count[1]), [...chineseSection[1].matchAll(/<a\b[^>]*\bhref=/g)].length, 'section count matches its links');
  assert.match(read('sitemap.xml'), /tools\/chinese-game\.html/);
});

await test('game explains local-only progress before selecting a stage', () => {
  const src = read('assets/chinese/game-ui.js');
  const note = src.indexOf('星星、最高分和已解鎖的關卡只保存在這個瀏覽器，不會上傳或跨裝置同步。清除網站資料後，進度會重來。');
  const map = src.indexOf("h('div', { class: 'cg-map' }, cards)");
  assert.ok(note > 0 && note < map);
});

const shownIn = (st) => [...st.rounds, ...st.boss.slice(0, st.bossHp)];
await test('no word, idiom or sentence comes back inside one stage', () => {
  for (const g of GRADES) for (const u of UNITS) for (const level of [1, 2, 3]) for (let seed = 1; seed <= 25; seed++) {
    const st = buildStage(u.id, level, seed * 101 + level, g.id);
    const seen = new Set();
    for (const r of shownIn(st)) {
      const ids = r.ids || roundIds(u.id, r);
      for (const id of new Set(ids)) { assert.ok(!seen.has(id), `${g.id} ${u.id} L${level} seed ${seed}: 「${id}」出現兩次`); }
      ids.forEach((id) => seen.add(id));
    }
  }
});
await test('playing again starts with questions not seen last time', () => {
  for (const g of GRADES) for (const u of UNITS) for (let seed = 1; seed <= 10; seed++) {
    let recent = [];
    const first = buildStage(u.id, 1, seed, g.id, recent);
    for (const r of shownIn(first)) recent = pushRecent(recent, r.ids || roundIds(u.id, r));
    // 「字」開頭的是讀音題的那個字：同一個字換不同詞語再考可以，詞語本身不重複
    const before = new Set(recent.filter((id) => !id.startsWith('字')));
    const again = buildStage(u.id, 1, seed + 5000, g.id, recent);
    const old = shownIn(again).filter((r) => (r.ids || roundIds(u.id, r)).some((id) => before.has(id)));
    assert.ok(old.length <= (u.id === 'guoxue' ? 1 : 0), `${g.id} ${u.id}: 第二次有 ${old.length} 回合是上次出過的`);
  }
});
await test('recent list keeps the newest items once, up to the limit', () => {
  let r = pushRecent([], ['甲', '乙', '丙']);
  r = pushRecent(r, ['甲']);
  assert.deepEqual(r, ['乙', '丙', '甲']);
  r = pushRecent([], Array.from({ length: RECENT_MAX + 50 }, (_, i) => 'x' + i));
  assert.equal(r.length, RECENT_MAX);
  assert.equal(r[r.length - 1], 'x' + (RECENT_MAX + 49));
});
await test('every grade has enough different items for several plays', () => {
  for (const g of GRADES) {
    const b = GRADE_BANK[g.id];
    // 小一到小四的課本內容比較少，門檻低一點，但一關用的量（約 20～30）仍要能撐好幾次
    const low = ['g1', 'g2', 'g3', 'g4'].includes(g.id);
    assert.ok(new Set(b.WENYAN.map((x) => x.s)).size >= (low ? 40 : 55), g.id + ' 文言不同句子');
    assert.ok(b.XIUCI.length >= (low ? 95 : 110), g.id + ' 修辭句子');
    assert.ok(b.CHENGYU.items.length >= (low ? 75 : 80) && b.CHENGYU.syn.length >= (low ? 26 : 30) && b.CHENGYU.ant.length >= (low ? 22 : 24), g.id + ' 成語');
    assert.ok(b.GUOXUE.cheng.length >= 20, g.id + ' 稱謂');
    // 改錯：每一筆都有完整例句（成語也有），例句裡正確詞語只出現一次
    for (const [lv, c, w, s] of b.ZIXING) {
      assert.ok([1, 2, 3].includes(lv) && c.length === w.length && c !== w, `${g.id} ${c}`);
      assert.ok(s && s.split(c).length === 2 && /[。！？][」』]?$/.test(s), `${g.id} ${c}：${s}`);
    }
  }
});

await test('文言闖關的代詞配對比較文法功能，不混淆各句指代', () => {
  const grade = 'j7';
  const stage = buildStage('wenyan', 3, 1, grade);
  const pair = [...stage.rounds, ...stage.boss].find(q => q.key === 'p之代詞');
  assert.ok(pair);
  assert.match(pair.stem, /文法功能相同/);
  assert.match(pair.ex, /都作代詞/);
  for (const sentence of pair.ids.slice(1)) {
    const evidence = GRADE_BANK[grade].WENYAN.find(row => row.c === '之' && row.s === sentence && row.k === '代詞');
    assert.ok(evidence);
    assert.ok(pair.ex.includes(`「${sentence}」的「之」：${evidence.a}`));
  }
  const [sheetTopic] = TOPICS.filter(t => t.id === 'wenyan');
  const sheetQuestion = sheetTopic.make(makeRng(1), 'pair', 3);
  assert.match(sheetQuestion.stem, /意思相同/, '原有卷號產生器不改題面');
});

console.log(`chinese game: ${checks} tests passed`);
