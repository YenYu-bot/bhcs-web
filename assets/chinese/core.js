// 國中國文練習卷產生器：六個單元共用的出題引擎。
// 題庫在 bank.js；這裡負責亂數、出題、選項排列與卷號。
import { ZIXING, ZIYIN, CHENGYU, WENYAN, XIUCI, GUOXUE } from './bank.js';

/** Seeded PRNG (mulberry32): the same seed always gives the same sheet. */
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const used = new Map();
  const rng = {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const b = arr.slice();
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      return b;
    },
    /** Pick among the items used least so far on this sheet, so a sheet spreads over the whole bank. */
    fresh(arr, key = (x) => x) {
      if (!arr.length) return undefined;
      let min = Infinity;
      for (const x of arr) min = Math.min(min, used.get(key(x)) || 0);
      const pool = arr.filter((x) => (used.get(key(x)) || 0) === min);
      const x = pool[Math.floor(next() * pool.length)];
      used.set(key(x), min + 1);
      return x;
    },
    /** n distinct items from arr (fewer if arr is short). */
    take(arr, n) { return rng.shuffle(arr).slice(0, n); },
  };
  return rng;
}

export const LEVELS = [
  { id: 1, name: '基礎' },
  { id: 2, name: '進階' },
  { id: 3, name: '挑戰' },
];
export const COUNT_MIN = 10, COUNT_MAX = 40, COUNT_DEFAULT = 20;
const LETTERS = ['A', 'B', 'C', 'D'];

/** Multiple choice: options shuffled, `ans` = index of the right one. */
function mc(rng, stem, right, wrongs, extra = {}) {
  const opts = rng.shuffle([right, ...wrongs]);
  return { kind: 'mc', stem, opts, ans: opts.indexOf(right), key: extra.key ?? stem, ...extra };
}
const uniq = (arr) => [...new Set(arr)];

// ---------- 字形辨正 ----------
const ZX = ZIXING.map(([lv, c, w]) => ({ lv, c, w }));
function zxPool(level) { return ZX.filter((x) => x.lv <= level); }
const zixing = {
  id: 'zixing', code: 'ZX', title: '字形辨正',
  desc: '常見錯別字：找出寫對的詞語、找出有錯字的詞語，或把錯字改正。',
  levelHint: { 1: '常用詞語的錯別字。', 2: '加入較常考的成語與易混字。', 3: '加入較難的成語與詞語。' },
  types(level) { return [['right', 3], ['wrong', 3], ['fix', 4]]; },
  make(rng, type, level) {
    const pool = zxPool(level);
    const prefer = level === 1 ? pool : pool.filter((x) => x.lv >= level - 1);
    const it = rng.fresh(prefer, (x) => x.c);
    const others = rng.take(pool.filter((x) => x.c !== it.c), 3);
    if (type === 'right') return mc(rng, '下列哪一個詞語的用字完全正確？', it.c, others.map((x) => x.w), { key: 'r' + it.c });
    if (type === 'wrong') return mc(rng, '下列哪一個詞語有錯別字？', it.w, others.map((x) => x.c), { key: 'w' + it.c });
    return { kind: 'fix', stem: `「${it.w}」有錯別字，請寫出正確的詞語。`, a: it.c, key: 'f' + it.c };
  },
};

// ---------- 字音辨別 ----------
const TONES = ['', 'ˊ', 'ˇ', 'ˋ'];
const toneVariants = (s) => { const b = s.replace(/[ˊˇˋ˙]/g, ''); return TONES.map((t) => b + t).filter((x) => x !== s); };
const mark = (w, c) => w.replace(c, `【${c}】`);
const MULTI = ZIYIN.multi.map((m) => ({ c: m.c, g: Object.entries(m.g) }));
const ziyin = {
  id: 'ziyin', code: 'ZY', title: '字音辨別',
  desc: '多音字與易唸錯的字：選出正確讀音，或找出讀音不同的一個。',
  levelHint: { 1: '多音字在詞語裡的讀音、常見易唸錯字。', 2: '加入「哪一個讀音不同」。', 3: '以「哪一個讀音不同」與易唸錯字為主。' },
  types(level) {
    return level === 1 ? [['read', 6], ['easy', 4]] : level === 2 ? [['odd', 4], ['read', 3], ['easy', 3]] : [['odd', 5], ['easy', 5]];
  },
  make(rng, type) {
    if (type === 'easy') {
      const it = rng.fresh(ZIYIN.yi, (x) => x.w);
      return mc(rng, `「${mark(it.w, it.c)}」中【${it.c}】的正確讀音是？`, it.r, it.d, { key: 'e' + it.w });
    }
    if (type === 'read') {
      const m = rng.fresh(MULTI, (x) => 'r' + x.c);
      const [r, words] = rng.pick(m.g);
      const w = rng.pick(words);
      const readings = m.g.map(([x]) => x).filter((x) => x !== r);
      const fill = uniq([...readings, ...toneVariants(r)]).filter((x) => x !== r);
      return mc(rng, `「${mark(w, m.c)}」中【${m.c}】的讀音是？`, r, fill.slice(0, 3), { key: 'r' + w });
    }
    // odd one out: three words share one reading, one word has another
    const cand = MULTI.filter((m) => m.g.some(([, ws]) => ws.length >= 3));
    const m = rng.fresh(cand, (x) => 'o' + x.c);
    const [r, ws] = rng.pick(m.g.filter(([, x]) => x.length >= 3));
    const [r2, ws2] = rng.pick(m.g.filter(([x]) => x !== r));
    const odd = rng.pick(ws2);
    const same = rng.take(ws, 3);
    const q = mc(rng, `下列「${m.c}」字的讀音，哪一個和其他三個不同？`, mark(odd, m.c), same.map((w) => mark(w, m.c)), { key: 'o' + m.c });
    q.note = `${odd}：${r2}；其餘：${r}`;
    return q;
  },
};

// ---------- 成語運用 ----------
const CY_ITEMS = CHENGYU.items;
const groupOf = new Map(CY_ITEMS.map((x) => [x.w, x.g]));
const relOf = (w) => new Set(CHENGYU.syn.concat(CHENGYU.ant).filter((p) => p.includes(w)).flat());
/** Idioms whose meaning is far from both `a` and `b` (different theme, not listed as their synonym/antonym). */
function farIdioms(rng, a, b, n) {
  const ga = groupOf.get(a), gb = groupOf.get(b);
  const near = new Set([...relOf(a), ...relOf(b)]);
  const pool = CY_ITEMS.filter((x) => x.g !== 'H' && x.g !== ga && x.g !== gb && !near.has(x.w) && x.w !== a && x.w !== b);
  return rng.take(pool, n).map((x) => x.w);
}
const chengyu = {
  id: 'chengyu', code: 'CY', title: '成語運用',
  desc: '依句意選成語、找意思相近或相反的成語。',
  levelHint: { 1: '依句子的意思選出合適的成語。', 2: '加入「意思相近」的成語。', 3: '加入「意思相反」，選項會放反義成語當陷阱。' },
  types(level) {
    return level === 1 ? [['fill', 1]] : level === 2 ? [['fill', 6], ['syn', 4]] : [['fill', 4], ['syn', 3], ['ant', 3]];
  },
  make(rng, type, level) {
    if (type === 'fill') {
      const it = rng.fresh(CY_ITEMS, (x) => x.w);
      return mc(rng, it.s, it.w, farIdioms(rng, it.w, it.w, 3), { key: 'f' + it.w, fill: true, stemLead: '依句意，空格中最適合填入哪一個成語？' });
    }
    const pairs = type === 'syn' ? CHENGYU.syn : CHENGYU.ant;
    const p = rng.fresh(pairs, (x) => x.join());
    const both = p.every((w) => groupOf.has(w));
    const [q, a] = both ? rng.shuffle(p) : groupOf.has(p[0]) ? p : [p[1], p[0]];
    let wrongs;
    if (type === 'syn' && level === 3) {
      const ants = CHENGYU.ant.filter((x) => x.includes(q)).map((x) => (x[0] === q ? x[1] : x[0]));
      wrongs = [...rng.take(ants, 1), ...farIdioms(rng, q, a, 3)].slice(0, 3);
    } else if (type === 'ant') {
      const syns = CHENGYU.syn.filter((x) => x.includes(q)).map((x) => (x[0] === q ? x[1] : x[0]));
      wrongs = [...rng.take(syns, 1), ...farIdioms(rng, q, a, 3)].slice(0, 3);
    } else wrongs = farIdioms(rng, q, a, 3);
    const stem = type === 'syn' ? `下列哪一個成語和「${q}」的意思最接近？` : `下列哪一個成語和「${q}」的意思相反？`;
    return mc(rng, stem, a, wrongs, { key: type + q });
  },
};

// ---------- 文言常用字詞 ----------
const XU = new Set(['之', '其', '而', '於', '為', '乃']);
const hl = (s, c) => s.split(c).join(`【${c}】`);
const wenyan = {
  id: 'wenyan', code: 'WY', title: '文言常用字詞',
  desc: '國中常見文言文裡的字詞意思、一字多義、古今異義。',
  levelHint: { 1: '實詞與古今異義：選出字詞在句中的意思。', 2: '加入之、其、而、於、為等虛詞。', 3: '加入「哪一組意思相同」的一字多義題。' },
  types(level) { return level === 3 ? [['mean', 7], ['pair', 3]] : [['mean', 1]]; },
  make(rng, type, level) {
    if (type === 'mean') {
      const pool = level === 1 ? WENYAN.filter((x) => !XU.has(x.c)) : WENYAN;
      const it = rng.fresh(pool, (x) => x.c + x.s);
      return mc(rng, `「${hl(it.s, it.c)}」（${it.src}）句中【${it.c}】的意思是？`, it.a, it.d, { key: 'm' + it.c + it.s });
    }
    // which pair has the same meaning
    const chars = ['之', '而'];
    const c = rng.fresh(chars);
    const list = WENYAN.filter((x) => x.c === c);
    const keys = uniq(list.map((x) => x.k));
    const sameKeys = keys.filter((k) => list.filter((x) => x.k === k).length >= 2);
    const k = rng.pick(sameKeys);
    const [s1, s2] = rng.take(list.filter((x) => x.k === k), 2);
    const wrongs = [];
    for (let t = 0; t < 50 && wrongs.length < 3; t++) {
      const [x, y] = rng.take(list, 2);
      if (x.k === y.k) continue;
      const tag = [x.s, y.s].sort().join('|');
      if (wrongs.some((w) => w.tag === tag)) continue;
      wrongs.push({ tag, text: `${hl(x.s, c)}／${hl(y.s, c)}` });
    }
    const q = mc(rng, `下列各組文句中的「${c}」，哪一組意思相同？`, `${hl(s1.s, c)}／${hl(s2.s, c)}`, wrongs.map((w) => w.text), { key: 'p' + c + k });
    q.note = `相同的一組都是「${s1.a}」`;
    return q;
  },
};

// ---------- 修辭判斷 ----------
const BASIC = new Set(['譬喻', '轉化', '誇飾', '類疊', '摹寫', '引用', '設問']);
const DEVICES = uniq(XIUCI.map((x) => x.d));
const xiuci = {
  id: 'xiuci', code: 'XC', title: '修辭判斷',
  desc: '判斷句子用了哪一種修辭，或找出用了指定修辭的句子。',
  levelHint: { 1: '譬喻、轉化、誇飾、類疊、摹寫、引用、設問。', 2: '加入映襯、排比、對偶、層遞、頂真、借代。', 3: '加入「哪一句用了某種修辭」。' },
  types(level) { return level === 3 ? [['which', 5], ['find', 5]] : [['which', 1]]; },
  make(rng, type, level) {
    const pool = level === 1 ? XIUCI.filter((x) => BASIC.has(x.d)) : XIUCI;
    const devs = level === 1 ? DEVICES.filter((d) => BASIC.has(d)) : DEVICES;
    const it = rng.fresh(pool, (x) => x.s);
    if (type === 'which') {
      const wrongs = rng.take(devs.filter((d) => d !== it.d && !it.also.includes(d)), 3);
      return mc(rng, `「${it.s}」這句話主要使用了哪一種修辭？`, it.d, wrongs, { key: 'w' + it.s });
    }
    const others = rng.take(pool.filter((x) => x.d !== it.d && !x.also.includes(it.d)), 3);
    return mc(rng, `下列哪一句使用了「${it.d}」修辭？`, it.s, others.map((x) => x.s), { key: 'f' + it.s });
  },
};

// ---------- 國學常識與應用文 ----------
const guoxue = {
  id: 'guoxue', code: 'GX', title: '國學常識與應用文',
  desc: '題辭、敬謙稱謂、書信用語、六書。',
  levelHint: { 1: '敬謙稱謂與六書。', 2: '加入題辭與書信用語。', 3: '加入「敬謙用語使用正確」的句子判斷。' },
  types(level) {
    return level === 1 ? [['cheng', 6], ['liushu', 4]] : level === 2 ? [['tici', 3], ['cheng', 3], ['letter', 2], ['liushu', 2]] : [['tici', 3], ['cheng', 2], ['usage', 2], ['letter', 2], ['liushu', 1]];
  },
  make(rng, type) {
    if (type === 'tici') {
      const it = rng.fresh(GUOXUE.tici, (x) => x[0]);
      const [occ, grp, ans] = it;
      const others = GUOXUE.tici.filter((x) => x[1] !== grp).flatMap((x) => x[2]);
      return mc(rng, `${occ}，下列哪一個題辭最合適？`, rng.pick(ans), rng.take(others, 3), { key: 't' + occ });
    }
    if (type === 'cheng') {
      const [mean, ans, wrongs] = rng.fresh(GUOXUE.cheng, (x) => x[1]);
      return mc(rng, `下列哪一個詞語的意思是「${mean}」？`, ans, wrongs, { key: 'c' + ans });
    }
    if (type === 'usage') {
      const p = rng.fresh(GUOXUE.usage, (x) => x[0]);
      const wrongs = rng.take(GUOXUE.usage.filter((x) => x !== p), 3).map((x) => x[1]);
      return mc(rng, '下列哪一句的敬謙用語使用正確？', p[0], wrongs, { key: 'u' + p[0] });
    }
    if (type === 'letter') {
      const [sit, ans, wrongs] = rng.fresh(GUOXUE.letter, (x) => x[0]);
      return mc(rng, `${sit}哪一個？`, ans, wrongs, { key: 'l' + sit });
    }
    const kinds = Object.keys(GUOXUE.liushu);
    const k = rng.fresh(kinds);
    const ch = rng.pick(GUOXUE.liushu[k]);
    const kc = rng.take(kinds.filter((x) => x !== k), 3).map((x) => rng.pick(GUOXUE.liushu[x]));
    if (rng.next() < 0.5) return mc(rng, `「${ch}」字屬於六書中的哪一種造字方法？`, k, kinds.filter((x) => x !== k), { key: 's' + ch });
    return mc(rng, `下列哪一個字是「${k}」字？`, ch, kc, { key: 's' + k + ch });
  },
};

export const TOPICS = [zixing, ziyin, chengyu, wenyan, xiuci, guoxue];

/** Split `count` over weighted question types. */
function plan(types, count) {
  const total = types.reduce((s, [, w]) => s + w, 0);
  const out = types.map(([t, w]) => ({ t, n: Math.floor((count * w) / total) }));
  let left = count - out.reduce((s, x) => s + x.n, 0);
  for (let i = 0; left > 0; i = (i + 1) % out.length, left--) out[i].n++;
  return out.filter((x) => x.n > 0);
}

export const SECTION_TITLE = {
  right: '選出用字正確的詞語', wrong: '選出有錯別字的詞語', fix: '改正錯別字',
  read: '選出正確的讀音', easy: '易唸錯的字', odd: '找出讀音不同的一個',
  fill: '依句意選成語', syn: '意思相近的成語', ant: '意思相反的成語',
  mean: '字詞在句中的意思', pair: '一字多義',
  which: '判斷修辭', find: '找出使用指定修辭的句子',
  tici: '題辭', cheng: '敬謙稱謂', usage: '敬謙用語的使用', letter: '書信用語', liushu: '六書',
};

/** Build a sheet. Returns { code, sections:[{type,title,items}] }. */
export function buildSheet(topic, o) {
  const rng = makeRng(o.seed);
  const seen = new Set();
  const sections = [];
  for (const { t, n } of plan(topic.types(o.level), o.count)) {
    const items = [];
    for (let tries = 0; items.length < n && tries < n * 40; tries++) {
      const q = topic.make(rng, t, o.level);
      if (!q || seen.has(q.key)) continue;
      if (q.kind === 'mc' && (q.opts.length !== 4 || new Set(q.opts).size !== 4)) continue;
      seen.add(q.key);
      items.push(q);
    }
    sections.push({ type: t, title: SECTION_TITLE[t], items });
  }
  return { code: encodeCode(topic, o), sections, total: sections.reduce((s, x) => s + x.items.length, 0) };
}

export const letterOf = (i) => LETTERS[i];

/** Sheet code, e.g. "ZX-2-20-48213": topic · level · count · seed. */
export function encodeCode(topic, o) { return [topic.code, o.level, o.count, o.seed].join('-'); }
export function decodeCode(code) {
  const m = /^([A-Z]{2})-([123])-(\d+)-(\d+)$/.exec(String(code).trim().toUpperCase());
  if (!m) return null;
  const topic = TOPICS.find((t) => t.code === m[1]);
  const count = Number(m[3]);
  if (!topic || count < COUNT_MIN || count > COUNT_MAX) return null;
  return { topic: topic.id, opts: { level: Number(m[2]), count, seed: Number(m[4]) } };
}
