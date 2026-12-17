// 國文闖關：關卡、回合與計分的規則。不碰 DOM，方便測試。
// 題目從 grade-bank.js 各年級的題庫抽，選擇題沿用 core.js 的出題方式（含解析）。
import { GRADE_BANK } from './grade-bank.js';
import { makeTopics, makeRng, itemId, leastUsed, DEVICE_NOTE, LIUSHU_NOTE, BASIC_DEVICES } from './core.js';

export const GRADES = [
  { id: 'g1', name: '小一' },
  { id: 'g2', name: '小二' },
  { id: 'g3', name: '小三' },
  { id: 'g4', name: '小四' },
  { id: 'g5', name: '小五' },
  { id: 'g6', name: '小六' },
  { id: 'j7', name: '國一' },
  { id: 'j8', name: '國二' },
  { id: 'j9', name: '國三' },
];
export const DEFAULT_GRADE = 'j7';
export const isGrade = (g) => GRADES.some((x) => x.id === g);

export const UNITS = [
  { id: 'zixing', name: '字形辨正', land: '錯字森林', icon: '✏️', hue: 145 },
  { id: 'ziyin', name: '字音辨別', land: '注音山谷', icon: '🔔', hue: 205 },
  { id: 'chengyu', name: '成語運用', land: '成語城堡', icon: '🏯', hue: 28 },
  { id: 'wenyan', name: '文言常用字詞', land: '古文書院', icon: '📜', hue: 40 },
  { id: 'xiuci', name: '修辭判斷', land: '修辭花園', icon: '🌸', hue: 330 },
  { id: 'guoxue', name: '國學常識與應用文', land: '國學寶庫', icon: '🏮', hue: 0 },
];
export const STAGE_LEVELS = [
  { level: 1, name: '基礎', seconds: 180 },
  { level: 2, name: '進階', seconds: 150 },
  { level: 3, name: '挑戰', seconds: 120 },
];
/** 國小的古文、國學單元內容比較淺，名稱跟著調整。 */
export const LOWER = new Set(['g1', 'g2', 'g3', 'g4']);
export function unitName(unit, grade) {
  if (LOWER.has(grade)) {
    if (unit.id === 'chengyu') return '成語與四字語詞';
    if (unit.id === 'wenyan') return '古詩字詞';
    if (unit.id === 'guoxue') return '部首、量詞與稱謂';
  }
  if (grade === 'g5' || grade === 'g6') {
    if (unit.id === 'wenyan') return '古詩文字詞';
    if (unit.id === 'guoxue') return '部首、詩體與稱謂';
  }
  return unit.name;
}
export const HEARTS = 3;
export const BOSS_HP = 3;
/** 文字怪的血量：基礎 3、進階 4、挑戰 5。 */
export const bossHpFor = (level) => BOSS_HP + level - 1;

/** 一個年級的題庫與出題器（第一次用到才建立）。 */
const CTX = new Map();
export function gradeCtx(grade = DEFAULT_GRADE) {
  if (!isGrade(grade)) grade = DEFAULT_GRADE;
  if (CTX.has(grade)) return CTX.get(grade);
  const bank = GRADE_BANK[grade];
  const zx = bank.ZIXING.map(([lv, c, w, s]) => ({ lv, c, w, s }));
  const c = {
    grade, bank, topics: makeTopics(bank),
    ZX_ONE: zx.filter((x) => {
      if (x.c.length !== x.w.length) return false;
      let n = 0; for (let i = 0; i < x.c.length; i++) if (x.c[i] !== x.w[i]) n++;
      return n === 1;
    }),
    MULTI: bank.ZIYIN.multi.map((m) => ({ c: m.c, g: Object.entries(m.g) })),
  };
  CTX.set(grade, c);
  return c;
}
const uniq = (a) => [...new Set(a)];
const markIn = (s, c) => s.split(c).join(`【${c}】`);

// ---------- 不重複出題 ----------
// 每一題都有「識別」：一個詞語、成語、句子或字。同一關裡同一個識別只出一次；
// 這台裝置最近玩過的識別（recent，舊的在前）排在沒做過的後面，越久以前做過的越先回來。
const SEEN = 1000;
const idOf = (s) => '#' + itemId(s);
/** recent（舊→新）換成 id → 1..4：越新越大。 */
export function recentCosts(recent = []) {
  const m = new Map();
  const n = recent.length;
  recent.forEach((id, i) => m.set(itemId(id), 1 + Math.floor((4 * i) / Math.max(1, n))));
  return m;
}
function costOf(seen, recent) {
  return (id) => (seen.has(idOf(id)) ? SEEN : (recent && recent.get(itemId(id))) || 0);
}
/** 一個回合（或一題選擇題）用到的識別。 */
export function roundIds(unitId, r) {
  if (!r) return [];
  if (r.ids) return r.ids.map(itemId);
  if (r.kind === 'fix') return [r.word];
  if (r.kind === 'build') return [r.answer.join('')];
  if (r.kind === 'sort') {
    const out = r.cards.map((c) => itemId(c.text));
    if (unitId === 'chengyu') out.push(...r.bins);
    if (r.char) out.push('字' + r.char);
    return out;
  }
  const m = /^([a-z]+)(.*)$/s.exec(r.key);
  const [, p, v] = m || [null, '', r.key];
  if (unitId === 'ziyin' && p === 'o') return ['字' + v];
  if (unitId === 'ziyin' && p === 'r') { const c = /【(.)】/.exec(r.stem); return c ? [v, '字' + c[1]] : [v]; }
  if (unitId === 'guoxue' && (p === 'b' || p === 's')) return [v.slice(-1)];
  if (unitId === 'chengyu' && (p === 'syn' || p === 'ant')) return [v, itemId(r.opts[r.ans])];
  return [itemId(v)];
}
const markSeen = (seen, ids) => ids.forEach((id) => seen.add(idOf(id)));
const clash = (seen, ids) => ids.some((id) => seen.has(idOf(id)));

// ---------- 選擇題（氣球、寶箱） ----------
/** One multiple-choice question from the worksheet engine (skips the write-in kind). */
export function pickQuestion(rng, unitId, level, seen = new Set(), grade = DEFAULT_GRADE, recent) {
  const cost = costOf(seen, recent);
  const context = gradeCtx(grade);
  const topic = context.topics.find((t) => t.id === unitId);
  // 依題型權重抽：各年級課本當學期的主題（例如國三的對聯）出現得比較多
  const types = topic.types(level).filter(([t]) => t !== 'fix');
  const total = types.reduce((s, [, w]) => s + w, 0);
  const pickType = () => { let x = rng.next() * total; for (const [t, w] of types) { if ((x -= w) < 0) return t; } return types[types.length - 1][0]; };
  for (let tries = 0; tries < 60; tries++) {
    const q = topic.make(rng, pickType(), level, cost);
    if (!q || q.kind !== 'mc' || seen.has(q.key) || new Set(q.opts).size !== 4) continue;
    const ids = roundIds(unitId, q);
    if (tries < 40 && clash(seen, ids)) continue;
    seen.add(q.key); markSeen(seen, ids);
    const wording = unitId === 'wenyan' ? wenyanPairWording(q, context.bank.WENYAN) : null;
    return { kind: 'pick', key: q.key, stem: wording?.stem ?? q.stem, opts: q.opts, ans: q.ans, ex: wording?.ex ?? (q.ex || q.note || ''), ids };
  }
  return null;
}

// The worksheet has its own wording. In the game, distinguish use from what a pronoun refers to.
function wenyanPairWording(q, bank) {
  if (!q.ids?.[0]?.startsWith('一字多義') || q.ids.length !== 3) return null;
  const char = q.ids[0].slice('一字多義'.length);
  const examples = q.ids.slice(1).map(sentence =>
    bank.find(entry => entry.c === char && entry.s === sentence && q.key === 'p' + char + entry.k));
  if (!examples.every(Boolean)) return null;
  const pronoun = examples[0].k === '代詞';
  return {
    stem: `下列各組文句中的「${char}」，哪一組${pronoun ? '文法功能' : '用法'}相同？`,
    ex: (pronoun ? `這兩句的「${char}」都作代詞，但要各自看它在句中指什麼。` : '') +
      examples.map(entry => `「${entry.s}」的「${char}」：${entry.a}。`).join(''),
  };
}

// ---------- 操作式回合 ----------
// sort：把卡片拖（或點）進正確的格子。每個格子可放一張或多張。
// fix：點出詞語裡寫錯的那個字，字會翻成正確的寫法。
// build：把打散的字排回正確的成語。

function fixRound(rng, level, seen, B, cost) {
  const pool = B.ZX_ONE.filter((x) => x.lv <= level && !seen.has('fx' + x.c));
  const it = rng.fresh(pool, (x) => x.c, (x) => cost(x.c) * 2 + (x.lv >= level - 1 ? 0 : 1));
  if (!it) return null;
  // 同一關的選擇題不再考這個詞
  for (const k of ['fx', 'r', 'w', 'f']) seen.add(k + it.c);
  const k = [...it.w].findIndex((ch, i) => ch !== it.c[i]);
  // 有例句就整句出（學生比較看得懂題意）；成語本身意思完整，可以單獨出
  const s = it.s && it.s.includes(it.c) ? it.s : null;
  const i0 = s ? s.indexOf(it.c) : 0;
  const shown = s ? s.slice(0, i0) + it.w + s.slice(i0 + it.c.length) : it.w;
  const what = s ? '這句話' : it.c.length === 4 ? '這個成語' : '這個詞語';
  return {
    kind: 'fix', key: 'fx' + it.c, title: '抓錯字', prompt: `${what}有一個錯字，點出寫錯的字。`,
    tiles: [...shown], at: i0 + k, right: it.c[k], word: it.c, sentence: !!s,
    ex: `正確寫法是「${it.c}」，「${it.w[k]}」要改成「${it.c[k]}」。` + (s ? `正確的句子：${s}` : ''),
  };
}

function ziyinSort(rng, level, seen, B, cost) {
  const { MULTI } = B;
  const nBins = level === 1 ? 2 : 3;
  // 三個讀音的字不多：用完了就改出兩個讀音的字；同一關同一個字只出一次，先出最近沒玩過的字
  const two = MULTI.filter((x) => x.g.length >= 2 && !seen.has('zs' + x.c));
  const cand = two.length ? two : MULTI.filter((x) => x.g.length >= 2);
  const wordsCost = (x) => leastUsed(rng, x.g.flatMap(([, ws]) => ws), 4, cost).reduce((n, w) => n + cost(w), 0);
  const m = rng.fresh(cand, (x) => x.c, (x) => cost('字' + x.c) * 4 + (x.g.length >= nBins ? 0 : 2) + Math.min(1, wordsCost(x)));
  seen.add('zs' + m.c);
  seen.add('o' + m.c);
  const groups = rng.take(m.g, Math.min(nBins, m.g.length));
  const per = groups.length === 2 ? 3 : 2;
  const cards = [];
  groups.forEach(([r, ws], b) => leastUsed(rng, ws, per, cost).forEach((w) => { seen.add('r' + w); cards.push({ text: markIn(w, m.c), bin: b, note: `「${w}」的「${m.c}」唸 ${r}。` }); }));
  return finishSort(rng, {
    key: 'zs' + m.c, char: m.c, title: '讀音分類', prompt: `把詞語放進「${m.c}」字正確的讀音格子。`,
    bins: groups.map(([r]) => r), cards,
    ex: `「${m.c}」的讀音：${groups.map(([r, ws]) => `${r}（${ws.slice(0, 2).join('、')}）`).join('；')}。`,
  });
}

function chengyuBuild(rng, level, seen, B, cost) {
  const { CHENGYU } = B.bank;
  const it = rng.fresh(CHENGYU.items, (x) => x.w, (x) => cost(x.w));
  seen.add('cb' + it.w); seen.add('f' + it.w);  // 選擇題不再用同一個句子
  const others = uniq(CHENGYU.items.flatMap((x) => [...x.w])).filter((ch) => !it.w.includes(ch));
  const decoys = rng.take(others, level === 1 ? 1 : level === 2 ? 2 : 3);
  return {
    kind: 'build', key: 'cb' + it.w, title: '成語拼圖', prompt: '依照句子的意思，把字排成正確的成語。',
    sentence: it.s, answer: [...it.w], pool: rng.shuffle([...it.w, ...decoys]),
    ex: `答案是「${it.w}」：${it.s.replace('＿＿＿＿', `「${it.w}」`)}`,
  };
}
function chengyuMatch(rng, level, seen, B, cost) {
  const { CHENGYU } = B.bank;
  const ant = level === 3 && rng.next() < 0.5;
  const list = ant ? CHENGYU.ant : CHENGYU.syn;
  const chosen = [];
  for (const p of leastUsed(rng, list, list.length, (q) => cost(q[0]) + cost(q[1]))) {
    if (chosen.length === 3) break;
    if (chosen.some((q) => q.some((w) => p.includes(w)))) continue;
    chosen.push(p);
  }
  const kind = ant ? '相反' : '相近';
  for (const p of chosen) for (const w of p) { seen.add('syn' + w); seen.add('ant' + w); }
  return finishSort(rng, {
    key: 'cm' + chosen.map((p) => p[0]).join(''), title: ant ? '反義配對' : '近義配對',
    prompt: `把每個成語放到意思${kind}的成語旁邊。`,
    bins: chosen.map((p) => p[0]),
    cards: chosen.map((p, b) => ({ text: p[1], bin: b, note: `「${p[1]}」和「${p[0]}」意思${kind}。` })),
    ex: chosen.map((p) => `${p[0]}－${p[1]}`).join('；') + `，每組意思${kind}。`,
  });
}

const XU = new Set(['之', '其', '而', '於', '為', '乃']);
const wyLabel = (x) => (x.k === '代詞' ? '代詞' : x.a);
function wenyanMatch(rng, level, seen, B, cost) {
  const { WENYAN } = B.bank;
  const ok = (x) => !seen.has('wy' + x.c + x.s) && cost(x.s) < SEEN;
  let items;
  if (level >= 2 && rng.next() < 0.6) {
    // 一字多義：同一個字、不同意思
    const c = rng.pick(['之', '而', '其', '為']);
    const byK = new Map();
    for (const x of leastUsed(rng, WENYAN.filter((y) => y.c === c && ok(y)), 99, (y) => cost(y.s))) if (!byK.has(x.k)) byK.set(x.k, x);
    items = [...byK.values()].slice(0, 3);
  }
  if (!items || items.length < 3) {
    const pool = (level === 1 ? WENYAN.filter((x) => !XU.has(x.c)) : WENYAN).filter(ok);
    items = [];
    for (const x of leastUsed(rng, pool, pool.length, (y) => cost(y.s))) {
      if (items.length === (level === 1 ? 3 : 4)) break;
      if (items.some((y) => y.c === x.c || y.s === x.s || wyLabel(y) === wyLabel(x))) continue;
      items.push(x);
    }
    if (items.length < 3) return null;
  }
  items.forEach((x) => { seen.add('wy' + x.c + x.s); seen.add('m' + x.c + x.s); });
  return finishSort(rng, {
    key: 'wy' + items.map((x) => x.c + x.s).join('|'), title: '字義連連看',
    prompt: '把每個句子放到【】裡那個字正確的意思旁邊。',
    bins: items.map(wyLabel),
    cards: items.map((x, b) => ({ text: markIn(x.s, x.c), sub: x.src, bin: b, note: `「${x.s}」的「${x.c}」：${x.a}。` })),
    ex: items.map((x) => `「${x.c}」（${x.s}）：${x.a}`).join('；') + '。',
  });
}

function xiuciSort(rng, level, seen, B, cost) {
  const { XIUCI } = B.bank;
  const pool = level === 1 ? XIUCI.filter((x) => BASIC_DEVICES.has(x.d)) : XIUCI;
  const want = level === 1 ? 2 : 3;
  for (let tries = 0; tries < 30; tries++) {
    // 先挑還有兩句以上沒做過的修辭
    const freshN = (d) => pool.filter((x) => x.d === d && cost(x.s) === 0).length;
    const devs = leastUsed(rng, uniq(pool.map((x) => x.d)), want, (d) => (freshN(d) >= 2 ? 0 : 1));
    // 每個句子只能屬於一個格子：同時帶有另一格修辭的句子不用
    const groups = devs.map((d) => leastUsed(rng, pool.filter((x) => x.d === d && !x.also.some((a) => devs.includes(a)) && cost(x.s) < SEEN), 2, (x) => cost(x.s)));
    if (groups.some((g) => !g.length)) continue;
    const cards = [];
    groups.forEach((g, b) => g.forEach((x) => { seen.add('xc' + x.s); seen.add('w' + x.s); seen.add('f' + x.s); cards.push({ text: x.s, bin: b, note: `「${x.d}」：${DEVICE_NOTE[x.d]}` }); }));
    return finishSort(rng, {
      key: 'xc' + cards.map((c) => c.text).join('|'), title: '修辭分類', prompt: '把每個句子放進它主要使用的修辭格子。',
      bins: devs, cards, ex: devs.map((d) => `${d}：${DEVICE_NOTE[d]}`).join(' '),
    });
  }
  return null;
}

function liushuSort(rng, level, seen, B, cost) {
  const { GUOXUE } = B.bank;
  if (Object.keys(GUOXUE.liushu || {}).length < 2) return null;  // 國小不考六書
  const per = level === 1 ? 3 : 2;
  const freshOf = (k) => GUOXUE.liushu[k].filter((ch) => cost(ch) < SEEN);
  const all = Object.keys(GUOXUE.liushu).filter((k) => freshOf(k).length >= per);
  if (all.length < 2) return null;
  const kinds = level === 1 ? rng.take(all, 2) : all;
  const cards = [];
  kinds.forEach((k, b) => leastUsed(rng, freshOf(k), per, cost).forEach((ch) => cards.push({ text: ch, bin: b, note: `「${ch}」是${k}字。` })));
  seen.add('ls' + cards.map((c) => c.text).join(''));
  cards.forEach((c) => { seen.add('s' + c.text); for (const k of kinds) seen.add('s' + k + c.text); });
  return finishSort(rng, {
    key: 'ls' + cards.map((c) => c.text).join(''), title: '六書分類', prompt: '把每個字放進它的造字方法。',
    bins: kinds, cards, ex: kinds.map((k) => `${k}：${LIUSHU_NOTE[k]}`).join(' '),
  });
}
function bushouSort(rng, level, seen, B, cost) {
  const { GUOXUE } = B.bank;
  const per = level === 1 ? 3 : 2;
  const freshOf = (r) => GUOXUE.bushou[r].filter((ch) => !seen.has('b' + ch) && cost(ch) < SEEN);
  // 部首只在國小題庫；同一關已經考過的字不再用
  const rads = Object.keys(GUOXUE.bushou || {}).filter((r) => freshOf(r).length >= per);
  if (rads.length < (level === 1 ? 2 : 3)) return null;
  const bins = leastUsed(rng, rads, level === 1 ? 2 : 3, (r) => leastUsed(rng, freshOf(r), per, cost).reduce((n, ch) => n + cost(ch), 0));
  const cards = [];
  bins.forEach((r, b) => leastUsed(rng, freshOf(r), per, cost).forEach((ch) => cards.push({ text: ch, bin: b, note: `「${ch}」的部首是「${r}」。` })));
  cards.forEach((c) => { seen.add('b' + c.text); for (const r of bins) seen.add('b' + r + c.text); });
  return finishSort(rng, {
    key: 'bs' + cards.map((c) => c.text).join(''), title: '部首分類', prompt: '把每個字放進它的部首格子。',
    bins, cards, ex: bins.map((r) => `「${r}」部：${GUOXUE.bushou[r].slice(0, 3).join('、')}`).join('；') + '。',
  });
}
function chengMatch(rng, level, seen, B, cost) {
  const { GUOXUE } = B.bank;
  const chosen = [];
  for (const p of leastUsed(rng, GUOXUE.cheng.filter((x) => cost(x[0]) < SEEN && !seen.has('c' + x[1])), GUOXUE.cheng.length, (x) => cost(x[0]))) {
    if (chosen.length === (level === 1 ? 3 : 4)) break;
    if (chosen.some((q) => q[1] === p[1] || q[0] === p[0])) continue;
    chosen.push(p);
  }
  if (chosen.length < 3) return null;
  seen.add('ch' + chosen.map((p) => p[1]).join(''));
  chosen.forEach((p) => seen.add('c' + p[1]));
  return finishSort(rng, {
    ids: chosen.map((p) => p[0]),
    key: 'ch' + chosen.map((p) => p[1]).join(''), title: '稱謂配對', prompt: '把每個稱謂放到正確的意思旁邊。',
    bins: chosen.map((p) => p[0]),
    cards: chosen.map((p, b) => ({ text: p[1], bin: b, note: `「${p[1]}」：${p[0]}。` })),
    ex: chosen.map((p) => `${p[1]}：${p[0]}`).join('；') + '。',
  });
}

function finishSort(rng, r) {
  const cards = rng.shuffle(r.cards).map((c, i) => ({ id: i, ...c }));
  return { kind: 'sort', ...r, cards };
}

const HANDS = {
  zixing: [fixRound],
  ziyin: [ziyinSort],
  chengyu: [chengyuBuild, chengyuBuild, chengyuMatch],
  wenyan: [wenyanMatch],
  xiuci: [xiuciSort],
  guoxue: [liushuSort, bushouSort, chengMatch],
};
/** One hands-on round for the unit. */
export function handsOnRound(rng, unitId, level, seen = new Set(), grade = DEFAULT_GRADE, recent) {
  const B = gradeCtx(grade);
  const cost = costOf(seen, recent);
  for (let tries = 0; tries < 20; tries++) {
    const r = rng.pick(HANDS[unitId])(rng, level, seen, B, cost);
    if (!r) continue;
    const ids = roundIds(unitId, r);
    if (tries < 14 && clash(seen, ids)) continue;
    markSeen(seen, ids);
    return { ...r, ids };
  }
  return null;
}

// ---------- 關卡 ----------
/** A stage: hands-on and quiz rounds take turns, then a boss with BOSS_HP questions. */
/**
 * recent：這台裝置最近在這個年級、這座島出過的題目識別（舊的在前）。
 * 有給的話，先出沒做過的，再出最久以前做過的。
 */
export function buildStage(unitId, level, seed, grade = DEFAULT_GRADE, recent = []) {
  if (!isGrade(grade)) grade = DEFAULT_GRADE;
  const rng = makeRng(seed);
  const seen = new Set();
  const rc = recentCosts(recent);
  // 先出操作題，再出選擇題，選擇題才會避開操作題用過的詞
  const hands = [0, 1, 2].map(() => handsOnRound(rng, unitId, level, seen, grade, rc));
  const picks = [0, 1, 2].map(() => pickQuestion(rng, unitId, level, seen, grade, rc));
  const rounds = hands.flatMap((r, i) => [r, picks[i]]).filter(Boolean);
  const bossHp = bossHpFor(level);
  const boss = [];
  for (let i = 0; i < bossHp + 4; i++) {
    const q = pickQuestion(rng, unitId, Math.min(3, level + 1), seen, grade, rc);
    if (q) boss.push(q);
  }
  return { unitId, level, seed, grade, rounds, boss, bossHp, seen, recent: rc, seconds: STAGE_LEVELS[level - 1].seconds };
}

// ---------- 最近玩過的題目（只存在這台裝置的瀏覽器） ----------
export const RECENT_KEY = 'bhcs-chinese-game-recent-v1';
export const RECENT_MAX = 400;
/** 把這次出過的識別加到最近清單的尾端（重複的移到尾端），保留最新 RECENT_MAX 個。 */
export function pushRecent(list = [], ids = []) {
  const add = ids.map(itemId);
  const drop = new Set(add);
  return [...list.filter((x) => !drop.has(x)), ...uniq(add)].slice(-RECENT_MAX);
}

/** Checks for one answer. */
export function isPickRight(q, i) { return i === q.ans; }
export function isSortRight(round, cardId, bin) { return round.cards.find((c) => c.id === cardId)?.bin === bin; }
export function isFixRight(round, i) { return i === round.at; }
/** Build: the next character expected after `placed` characters. */
export function isBuildRight(round, placed, ch) { return round.answer[placed.length] === ch; }

// ---------- 計分 ----------
/** pick = 選擇題；card = 分類時放對一張卡；其他操作題一整題。 */
export function pointsFor(kind, combo) {
  const base = kind === 'pick' ? 100 : kind === 'card' ? 30 : 150;
  return base + Math.min(combo, 5) * 20;
}
/** Stars for a cleared stage: 1 for clearing, +1 for at most one mistake, +1 for a third of the time left. */
export function starsFor({ cleared, mistakes, secondsLeft, seconds }) {
  if (!cleared) return 0;
  return 1 + (mistakes <= 1 ? 1 : 0) + (secondsLeft * 3 >= seconds ? 1 : 0);
}
/** 分類題全部放完再加的分數。 */
export const SORT_CLEAR_BONUS = 120;
export const timeBonus = (secondsLeft) => Math.max(0, Math.round(secondsLeft)) * 10;

// ---------- 進度（只存在這台裝置的瀏覽器） ----------
// 每個年級的星星分開記。
export const SAVE_KEY = 'bhcs-chinese-game-v2';
export function emptySave() { return { grade: null, stars: {}, best: {} }; }
export function stageId(grade, unitId, level) { return `${grade}-${unitId}-${level}`; }
export function isUnlocked(save, grade, unitId, level) { return level === 1 || (save.stars[stageId(grade, unitId, level - 1)] || 0) >= 1; }
export function recordResult(save, grade, unitId, level, stars, score) {
  const id = stageId(grade, unitId, level);
  const next = { ...save, stars: { ...save.stars }, best: { ...save.best } };
  next.stars[id] = Math.max(next.stars[id] || 0, stars);
  if (stars > 0) next.best[id] = Math.max(next.best[id] || 0, score);
  return next;
}
export function totalStars(save, grade) {
  return Object.entries(save.stars).filter(([k]) => !grade || k.startsWith(grade + '-')).reduce((s, [, n]) => s + n, 0);
}

/** 每個年級、每個單元的題數（一筆題庫資料就是一題）。 */
export function bankCounts(grade) {
  const b = GRADE_BANK[grade];
  const G = b.GUOXUE;
  return {
    zixing: b.ZIXING.length,
    ziyin: b.ZIYIN.multi.reduce((n, m) => n + Object.values(m.g).reduce((k, ws) => k + ws.length, 0), 0) + b.ZIYIN.yi.length,
    chengyu: b.CHENGYU.items.length,
    wenyan: b.WENYAN.length,
    xiuci: b.XIUCI.length,
    guoxue: G.tici.length + G.cheng.length + G.usage.length + G.letter.length + (G.mc || []).length
      + [G.liushu, G.bushou || {}].reduce((n, o) => n + Object.values(o).reduce((k, a) => k + a.length, 0), 0),
  };
}
