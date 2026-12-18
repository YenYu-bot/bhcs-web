// 國中國文練習卷產生器：各單元共用的出題引擎。
// 題庫在 bank.js；這裡負責亂數、出題、選項排列與卷號。
import { ZIXING, ZIYIN, CHENGYU, WENYAN, XIUCI, GUOXUE } from './bank.js';
import { READING, WRITING } from './contexts.js';
import { CULTURE } from './culture.js';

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
    /**
     * Pick among the items used least so far on this sheet, so a sheet spreads over the whole bank.
     * costOf (遊戲用): 同一關出過、或最近幾次玩過的題目成本較高，先出沒做過的。練習卷不傳，結果不變。
     */
    fresh(arr, key = (x) => x, costOf) {
      if (!arr.length) return undefined;
      const score = costOf ? (x) => costOf(x) * 1e4 + (used.get(key(x)) || 0) : (x) => used.get(key(x)) || 0;
      let min = Infinity;
      for (const x of arr) min = Math.min(min, score(x));
      const pool = arr.filter((x) => score(x) === min);
      const x = pool[Math.floor(next() * pool.length)];
      used.set(key(x), (used.get(key(x)) || 0) + 1);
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

/** n items with the lowest cost, ties broken at random. */
export function leastUsed(rng, arr, n, cost) {
  return rng.shuffle(arr).map((x, i) => [x, cost(x), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n).map((x) => x[0]);
}

/** Multiple choice: options shuffled, `ans` = index of the right one. */
function mc(rng, stem, right, wrongs, extra = {}) {
  const opts = rng.shuffle([right, ...wrongs]);
  return { kind: 'mc', stem, opts, ans: opts.indexOf(right), key: extra.key ?? stem, ...extra };
}
const uniq = (arr) => [...new Set(arr)];
/** 遊戲用的題目識別：一個字、詞、成語或句子；同一個識別在同一關只出一次。 */
export const itemId = (s) => String(s).replace(/[【】]/g, '');
/** cost(id) → 0 沒做過；越大越不想再出。沒傳 cost 時一律 0。 */
const costFn = (cost) => (cost ? (id) => cost(itemId(id)) : null);
const minBy = (arr, f) => { let m = Infinity; for (const x of arr) m = Math.min(m, f(x)); return m; };

export const BASIC_DEVICES = new Set(['譬喻', '轉化', '誇飾', '類疊', '摹寫', '引用', '設問']);
/** 百宏自編的修辭簡要說明，各版本教科書的分類與名稱可能略有不同。 */
export const DEVICE_NOTE = {
  譬喻: '用相似的事物來比方說明。', 轉化: '把物當人寫、把人當物寫，或把抽象的事寫得具體。',
  誇飾: '故意說得比事實誇大或縮小，加深印象。', 映襯: '把相反或對比的兩種情形放在一起，凸顯差別。',
  類疊: '同一個字、詞或句子重複或接連出現。', 排比: '三個以上結構相似、語氣一致的句子或詞組連用。',
  對偶: '上下兩句字數相等、句法相似、詞性相對。', 設問: '故意用問句引起注意，再說出答案或讓答案藏在問句裡。',
  層遞: '三個以上的事物依大小、輕重或先後，一層一層推進。', 頂真: '用前一句的結尾作為下一句的開頭。',
  引用: '引用名言、俗語或古人的話來說明。', 借代: '不直接說出事物名稱，用相關的事物來代替。',
  摹寫: '把看到、聽到、聞到、嘗到、摸到的感受具體寫出來。',
};
export const LIUSHU_NOTE = {
  象形: '照著物體的樣子畫出來。', 指事: '用符號標出抽象的意思。',
  會意: '把兩個以上的字合起來，表示新的意思。', 形聲: '一部分表示意思，一部分表示讀音。',
};
const USAGE_NOTE_DEFAULT = {
  '改天請您來寒舍喝茶。': '「寒舍」謙稱自己的家；「府上」是尊稱別人的家。',
  '請問令尊最近身體好嗎？': '「令尊」尊稱對方的父親；「家父」是對人稱自己的父親。',
  '這是我的拙作，請您多多指教。': '「拙作」謙稱自己的作品；「大作」是稱讚別人的作品。',
  '家母要我向您問好。': '「家母」是對人稱自己的母親；「令堂」是稱對方的母親。',
  '聽說令郎考上大學了，恭喜！': '「令郎」稱對方的兒子；稱自己的兒子要用謙稱，例如「犬子」。',
  '這本書送給您，請惠存。': '「惠存」是送東西給人時，請對方保存；自己收下時不能用。',
  '這篇文章寫得不好，請老師斧正。': '「斧正」是請別人修改自己的文章，不能用在幫別人改。',
  '關於這件事，不知您有何高見？': '「高見」尊稱別人的見解，說自己的看法不能用。',
};

/** 用一份題庫做出六個單元的出題器。練習卷用 bank.js；闖關遊戲各年級用 grade-bank.js。 */
export function makeTopics({ ZIXING, ZIYIN, CHENGYU, WENYAN, XIUCI, GUOXUE }, { pairChars = ['之', '而', '其', '為'] } = {}) {
  // ---------- 字形辨正 ----------
  const ZX = ZIXING.map(([lv, c, w, s]) => ({ lv, c, w, s }));
  function zxPool(level) { return ZX.filter((x) => x.lv <= level); }
  const zixing = {
    id: 'zixing', code: 'ZX', title: '字形辨正',
    desc: '常見錯別字：找出寫對的詞語、找出有錯字的詞語，或把錯字改正。',
    levelHint: { 1: '常用詞語的錯別字。', 2: '加入較常考的成語與易混字。', 3: '加入較難的成語與詞語。' },
    types(level) { return [['right', 3], ['wrong', 3], ['fix', 4]]; },
    make(rng, type, level, cost) {
      const C = costFn(cost);
      const pool = zxPool(level);
      const prefer = level === 1 ? pool : pool.filter((x) => x.lv >= level - 1);
      // 遊戲：先用這一級偏好的詞，用完了再往全部的詞找沒做過的
      const it = C ? rng.fresh(pool, (x) => x.c, (x) => C(x.c) * 2 + (prefer.includes(x) ? 0 : 1)) : rng.fresh(prefer, (x) => x.c);
      const others = rng.take(pool.filter((x) => x.c !== it.c), 3);
      const ex = `正確寫法是「${it.c}」，常見錯寫成「${it.w}」。`;
      // 遊戲：有例句的詞放進整句出，學生比較看得懂題意（練習卷維持原樣）
      if (C && (it.s || others.some((x) => x.s))) {
        const sent = (x, bad) => (x.s && x.s.includes(x.c) ? x.s.replace(x.c, bad ? x.w : x.c) : bad ? x.w : x.c);
        if (type === 'right') return mc(rng, '下列哪一個選項的用字完全正確？', sent(it, false), others.map((x) => sent(x, true)), { key: 'r' + it.c, ids: [it.c], ex: ex + `其他三個的正確寫法：${others.map((x) => `${x.w}→${x.c}`).join('、')}。` });
        if (type === 'wrong') return mc(rng, '下列哪一個選項有錯別字？', sent(it, true), others.map((x) => sent(x, false)), { key: 'w' + it.c, ids: [it.c], ex: `「${it.w}」應寫作「${it.c}」。` });
      }
      if (type === 'right') return mc(rng, '下列哪一個詞語的用字完全正確？', it.c, others.map((x) => x.w), { key: 'r' + it.c, ex: ex + `其他三個的正確寫法：${others.map((x) => `${x.w}→${x.c}`).join('、')}。` });
      if (type === 'wrong') return mc(rng, '下列哪一個詞語有錯別字？', it.w, others.map((x) => x.c), { key: 'w' + it.c, ex: `「${it.w}」應寫作「${it.c}」。` });
      return { kind: 'fix', stem: `「${it.w}」有錯別字，請寫出正確的詞語。`, a: it.c, key: 'f' + it.c, ex };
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
    make(rng, type, level, cost) {
      const C = costFn(cost);
      if (type === 'easy') {
        const it = rng.fresh(ZIYIN.yi, (x) => x.w, C && ((x) => C(x.w)));
        return mc(rng, `「${mark(it.w, it.c)}」中【${it.c}】的正確讀音是？`, it.r, it.d, { key: 'e' + it.w, ex: `「${it.w}」的「${it.c}」唸 ${it.r}。` });
      }
      if (type === 'read') {
        let m, r, w;
        if (C) {
          // 選還沒做過的詞；同一個字不要在同一關一直出
          const all = MULTI.flatMap((x) => x.g.flatMap(([rr, ws]) => ws.map((ww) => ({ m: x, r: rr, w: ww }))));
          ({ m, r, w } = rng.fresh(all, (x) => 'r' + x.w, (x) => C(x.w) + C('字' + x.m.c)));
        } else {
          m = rng.fresh(MULTI, (x) => 'r' + x.c);
          let words; [r, words] = rng.pick(m.g);
          w = rng.pick(words);
        }
        const readings = m.g.map(([x]) => x).filter((x) => x !== r);
        const fill = uniq([...readings, ...toneVariants(r)]).filter((x) => x !== r);
        const other = m.g.filter(([x]) => x !== r).map(([x, ws]) => `${x}（如「${ws[0]}」）`).join('、');
        return mc(rng, `「${mark(w, m.c)}」中【${m.c}】的讀音是？`, r, fill.slice(0, 3), { key: 'r' + w, ex: `「${w}」的「${m.c}」唸 ${r}。「${m.c}」另有讀音 ${other}。` });
      }
      // odd one out: three words share one reading, one word has another
      const cand = MULTI.filter((m) => m.g.some(([, ws]) => ws.length >= 3));
      const m = rng.fresh(cand, (x) => 'o' + x.c, C && ((x) => C('字' + x.c)));
      const [r, ws] = rng.pick(m.g.filter(([, x]) => x.length >= 3));
      const [r2, ws2] = rng.pick(m.g.filter(([x]) => x !== r));
      const odd = C ? rng.fresh(ws2, (x) => 'w' + x, C) : rng.pick(ws2);
      const same = C ? leastUsed(rng, ws, 3, C) : rng.take(ws, 3);
      const q = mc(rng, `下列「${m.c}」字的讀音，哪一個和其他三個不同？`, mark(odd, m.c), same.map((w) => mark(w, m.c)), { key: 'o' + m.c });
      q.note = `${odd}：${r2}；其餘：${r}`;
      q.ex = `「${odd}」的「${m.c}」唸 ${r2}，其他三個都唸 ${r}。`;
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
    make(rng, type, level, cost) {
      const C = costFn(cost);
      if (type === 'fill') {
        const it = rng.fresh(CY_ITEMS, (x) => x.w, C && ((x) => C(x.w)));
        return mc(rng, it.s, it.w, farIdioms(rng, it.w, it.w, 3), { key: 'f' + it.w, fill: true, stemLead: '依句意，空格中最適合填入哪一個成語？', ex: `完整句子：${it.s.replace('＿＿＿＿', `「${it.w}」`)}` });
      }
      const pairs = type === 'syn' ? CHENGYU.syn : CHENGYU.ant;
      const p = rng.fresh(pairs, (x) => x.join(), C && ((x) => C(x[0]) + C(x[1])));
      const both = p.every((w) => groupOf.has(w));
      const [q, a] = both ? rng.shuffle(p) : groupOf.has(p[0]) ? p : [p[1], p[0]];
      let wrongs, trap = '';
      if (type === 'syn' && level === 3) {
        const ants = CHENGYU.ant.filter((x) => x.includes(q)).map((x) => (x[0] === q ? x[1] : x[0]));
        const t = rng.take(ants, 1);
        if (t.length) trap = `「${t[0]}」和「${q}」意思相反，是陷阱選項。`;
        wrongs = [...t, ...farIdioms(rng, q, a, 3)].slice(0, 3);
      } else if (type === 'ant') {
        const syns = CHENGYU.syn.filter((x) => x.includes(q)).map((x) => (x[0] === q ? x[1] : x[0]));
        const t = rng.take(syns, 1);
        if (t.length) trap = `「${t[0]}」和「${q}」意思相近，是陷阱選項。`;
        wrongs = [...t, ...farIdioms(rng, q, a, 3)].slice(0, 3);
      } else wrongs = farIdioms(rng, q, a, 3);
      const stem = type === 'syn' ? `下列哪一個成語和「${q}」的意思最接近？` : `下列哪一個成語和「${q}」的意思相反？`;
      return mc(rng, stem, a, wrongs, { key: type + q, ex: `「${q}」和「${a}」意思${type === 'syn' ? '相近' : '相反'}。${trap}` });
    },
  };

  // ---------- 文言常用字詞 ----------
  const XU = new Set(['之', '其', '而', '於', '為', '乃']);
  const hl = (s, c) => s.split(c).join(`【${c}】`);
  /** 可出「哪一組意思相同」的字：至少兩種意思，而且其中一種有兩句以上。 */
  const PAIR_CHARS = pairChars.filter((c) => {
    const by = new Map();
    for (const x of WENYAN) if (x.c === c) by.set(x.k, (by.get(x.k) || 0) + 1);
    return by.size >= 2 && [...by.values()].some((n) => n >= 2);
  });
  const wenyan = {
    id: 'wenyan', code: 'WY', title: '文言常用字詞',
    desc: '國中常見文言文裡的字詞意思、一字多義、古今異義。',
    levelHint: { 1: '實詞與古今異義：選出字詞在句中的意思。', 2: '加入之、其、而、於、為等虛詞。', 3: '加入「哪一組意思相同」的一字多義題。' },
    types(level) { return level === 3 && PAIR_CHARS.length ? [['mean', 7], ['pair', 3]] : [['mean', 1]]; },
    make(rng, type, level, cost) {
      const C = costFn(cost);
      if (type === 'mean') {
        const pool = level === 1 ? WENYAN.filter((x) => !XU.has(x.c)) : WENYAN;
        const it = rng.fresh(pool, (x) => x.c + x.s, C && ((x) => C(x.s)));
        return mc(rng, `「${hl(it.s, it.c)}」（${it.src}）句中【${it.c}】的意思是？`, it.a, it.d, { key: 'm' + it.c + it.s, ex: `「${it.s}」的「${it.c}」：${it.a}。`, ...(C ? { ids: [it.s] } : {}) });
      }
      // which pair has the same meaning
      const c = rng.fresh(PAIR_CHARS, (x) => x, C && ((x) => C('一字多義' + x)));
      const list = WENYAN.filter((x) => x.c === c);
      const keys = uniq(list.map((x) => x.k));
      const sameKeys = keys.filter((k) => list.filter((x) => x.k === k).length >= 2);
      const k = rng.pick(sameKeys);
      const [s1, s2] = C ? leastUsed(rng, list.filter((x) => x.k === k), 2, (x) => C(x.s)) : rng.take(list.filter((x) => x.k === k), 2);
      const wrongs = [];
      for (let t = 0; t < 50 && wrongs.length < 3; t++) {
        const [x, y] = rng.take(list, 2);
        if (x.k === y.k) continue;
        const tag = [x.s, y.s].sort().join('|');
        if (wrongs.some((w) => w.tag === tag)) continue;
        wrongs.push({ tag, text: `${hl(x.s, c)}／${hl(y.s, c)}` });
      }
      const q = mc(rng, `下列各組文句中的「${c}」，哪一組意思相同？`, `${hl(s1.s, c)}／${hl(s2.s, c)}`, wrongs.map((w) => w.text), { key: 'p' + c + k, ...(C ? { ids: ['一字多義' + c, s1.s, s2.s] } : {}) });
      const use = k === '代詞' ? '代詞' : s1.a;
      q.note = `相同的一組都是「${use}」`;
      q.ex = `「${s1.s}」和「${s2.s}」的「${c}」都是「${use}」。`;
      return q;
    },
  };

  // ---------- 修辭判斷 ----------
  const DEVICES = uniq(XIUCI.map((x) => x.d));
  const devEx = (it) => `這句主要用了「${it.d}」：${DEVICE_NOTE[it.d]}${it.also.length ? `（句中也帶有${it.also.join('、')}的成分。）` : ''}`;
  const xiuci = {
    id: 'xiuci', code: 'XC', title: '修辭判斷',
    desc: '判斷句子用了哪一種修辭，或找出用了指定修辭的句子。',
    levelHint: { 1: '譬喻、轉化、誇飾、類疊、摹寫、引用、設問。', 2: '加入映襯、排比、對偶、層遞、頂真、借代。', 3: '加入「哪一句用了某種修辭」。' },
    types(level) { return level === 3 ? [['which', 5], ['find', 5]] : [['which', 1]]; },
    make(rng, type, level, cost) {
      const C = costFn(cost);
      const pool = level === 1 ? XIUCI.filter((x) => BASIC_DEVICES.has(x.d)) : XIUCI;
      const devs = level === 1 ? DEVICES.filter((d) => BASIC_DEVICES.has(d)) : DEVICES;
      const it = rng.fresh(pool, (x) => x.s, C && ((x) => C(x.s)));
      if (type === 'which') {
        const wrongs = rng.take(devs.filter((d) => d !== it.d && !it.also.includes(d)), 3);
        const inner = it.s.replace(/「/g, '『').replace(/」/g, '』');
        return mc(rng, `「${inner}」這句話主要使用了哪一種修辭？`, it.d, wrongs, { key: 'w' + it.s, ex: devEx(it) });
      }
      const others = rng.take(pool.filter((x) => x.d !== it.d && !x.also.includes(it.d)), 3);
      return mc(rng, `下列哪一句使用了「${it.d}」修辭？`, it.s, others.map((x) => x.s), { key: 'f' + it.s, ex: `「${it.d}」：${DEVICE_NOTE[it.d]}其他三句用的是${uniq(others.map((x) => x.d)).join('、')}。` });
    },
  };

  // ---------- 國學常識與應用文 ----------
  const guoxue = {
    id: 'guoxue', code: 'GX', title: '國學常識與應用文',
    desc: '題辭、敬謙稱謂、書信用語、六書。',
    levelHint: { 1: '敬謙稱謂與六書。', 2: '加入題辭與書信用語。', 3: '加入「敬謙用語使用正確」的句子判斷。' },
    types(level) {
      // mc（各年級課本的語文常識：詩體、標點、字體、詞類、對聯）與 bushou（部首）只在分級題庫裡有；
      // 練習卷的題庫沒有這兩類，會被略過，出題結果不變。
      const all = level === 1 ? [['cheng', 6], ['liushu', 4], ['mc', 6], ['bushou', 4]] : level === 2 ? [['tici', 3], ['cheng', 3], ['letter', 2], ['liushu', 2], ['mc', 5], ['bushou', 2]] : [['tici', 3], ['cheng', 2], ['usage', 2], ['letter', 2], ['liushu', 1], ['mc', 5], ['bushou', 2]];
      const n = (t) => { const v = GUOXUE[t]; return !v ? 0 : Array.isArray(v) ? v.length : Object.keys(v).length; };
      const has = (t) => (t === 'liushu' ? n('liushu') >= 4 : t === 'bushou' ? n('bushou') >= 4 : t === 'usage' ? n('usage') >= 4 : n(t) > 0);
      const out = all.filter(([t]) => has(t));
      if (level === 1 && !has('cheng')) out.push(['usage', 1]);
      if (level === 2 && !has('tici') && has('usage')) out.push(['usage', 2]);
      return out;
    },
    make(rng, type, level, cost) {
      const C = costFn(cost);
      const f = (k) => C && ((x) => C(k(x)));
      if (type === 'tici') {
        const it = rng.fresh(GUOXUE.tici, (x) => x[0], f((x) => x[0]));
        const [occ, grp, ans] = it;
        const others = GUOXUE.tici.filter((x) => x[1] !== grp).flatMap((x) => x[2]);
        const a = rng.pick(ans);
        return mc(rng, `${occ}，下列哪一個題辭最合適？`, a, rng.take(others, 3), { key: 't' + occ, ex: `「${a}」用於${occ}。` });
      }
      if (type === 'cheng') {
        // 遊戲：低年級同一個稱謂會用不同的問法出現，以「問法」當識別
        const [mean, ans, wrongs] = rng.fresh(GUOXUE.cheng, (x) => x[1], f((x) => x[0]));
        return mc(rng, `下列哪一個詞語的意思是「${mean}」？`, ans, wrongs, { key: 'c' + ans, ex: `「${ans}」：${mean}。`, ...(C ? { ids: [mean] } : {}) });
      }
      if (type === 'usage') {
        const p = rng.fresh(GUOXUE.usage, (x) => x[0], f((x) => x[0]));
        const wrongs = rng.take(GUOXUE.usage.filter((x) => x !== p), 3).map((x) => x[1]);
        return mc(rng, '下列哪一句的敬謙用語使用正確？', p[0], wrongs, { key: 'u' + p[0], ex: (GUOXUE.usageNote || USAGE_NOTE_DEFAULT)[p[0]] });
      }
      if (type === 'letter') {
        const [sit, ans, wrongs] = rng.fresh(GUOXUE.letter, (x) => x[0], f((x) => x[0]));
        return mc(rng, `${sit}哪一個？`, ans, wrongs, { key: 'l' + sit, ex: `${sit}「${ans}」。` });
      }
      if (type === 'mc') {
        const [, q, a, wrongs, ex] = rng.fresh(GUOXUE.mc, (x) => x[1], f((x) => x[1]));
        return mc(rng, q, a, wrongs, { key: 'q' + q, ex });
      }
      if (type === 'bushou') {
        const rads = Object.keys(GUOXUE.bushou);
        const r = rng.fresh(rads, (x) => x, C && ((x) => minBy(GUOXUE.bushou[x], C)));
        const ch = C ? rng.fresh(GUOXUE.bushou[r], (x) => 'b' + x, C) : rng.pick(GUOXUE.bushou[r]);
        const ex = `「${ch}」的部首是「${r}」。`;
        if (rng.next() < 0.5) return mc(rng, `「${ch}」字的部首是什麼？`, r, rng.take(rads.filter((x) => x !== r), 3), { key: 'b' + ch, ex });
        const others = rng.take(rads.filter((x) => x !== r), 3).map((x) => rng.pick(GUOXUE.bushou[x]));
        return mc(rng, `下列哪一個字的部首是「${r}」？`, ch, others, { key: 'b' + r + ch, ex: ex + `其他三個字：${others.map((c) => `「${c}」屬「${rads.find((x) => GUOXUE.bushou[x].includes(c))}」部`).join('，')}。` });
      }
      const kinds = Object.keys(GUOXUE.liushu);
      const k = rng.fresh(kinds, (x) => x, C && ((x) => minBy(GUOXUE.liushu[x], C)));
      const ch = C ? rng.fresh(GUOXUE.liushu[k], (x) => 's' + x, C) : rng.pick(GUOXUE.liushu[k]);
      const kc = rng.take(kinds.filter((x) => x !== k), 3).map((x) => rng.pick(GUOXUE.liushu[x]));
      const ex = `「${ch}」是${k}字。${k}：${LIUSHU_NOTE[k]}`;
      if (rng.next() < 0.5) return mc(rng, `「${ch}」字屬於六書中的哪一種造字方法？`, k, kinds.filter((x) => x !== k), { key: 's' + ch, ex });
      return mc(rng, `下列哪一個字是「${k}」字？`, ch, kc, { key: 's' + k + ch, ex });
    },
  };

  return [zixing, ziyin, chengyu, wenyan, xiuci, guoxue];
}

// 練習卷新增單元與闖關遊戲的六個單元分開，不改既有卷號的出題順序。
function contextTopic(id, code, title, desc, bank, types, levelHint) {
  return {
    id, code, title, desc, levelHint, maxCount: 20,
    types(level) { return [[types[0], 7 - level], [types[1], 3 + level]]; },
    make(rng, type) {
      const q = rng.fresh(bank.filter((item) => item.type === type), (item) => item.key);
      return mc(rng, q.stem, q.right, q.wrongs, {
        key: q.key, ex: q.ex, printExplanation: true, ...(q.context ? { context: q.context } : {}),
      });
    },
  };
}
export const TOPICS = makeTopics({ ZIXING, ZIYIN, CHENGYU, WENYAN, XIUCI, GUOXUE }, { pairChars: ['之', '而'] });
// GX 卷號是既發紙本／分享連結的舊題型配置，保留精確還原。新卷改用 GY。
export const LEGACY_CULTURE = TOPICS.find((t) => t.id === 'guoxue');
const CULTURE_WORKSHEET = {
  ...LEGACY_CULTURE, code: 'GY',
  desc: '從書信和生活情境練敬謙用語、借代、題辭和應用文，也保留少量六書。',
  levelHint: {
    1: '以實用書信為主，搭配借代、敬謙稱謂及其他國學常識。',
    2: '加入較多生活應用文，練習從情境判斷正確用語。',
    3: '增加借代的辨識與比較，不只背名詞。',
  },
  types(level) {
    return [['letterctx', 3], ['metonym', level === 3 ? 3 : 2],
      ['cheng', level === 1 ? 2 : 1], ['applied', level === 2 ? 2 : 1], ['tici', 1], ['liushu', 1]];
  },
  make(rng, type, level) {
    if (!CULTURE[type]) {
      const q = LEGACY_CULTURE.make(rng, type, level);
      return { ...q, printExplanation: true };
    }
    const q = rng.fresh(CULTURE[type], (item) => item.key);
    return mc(rng, q.stem, q.right, q.wrongs, { key: q.key, ex: q.ex, printExplanation: true });
  },
};
export const WORKSHEET_TOPICS = [
  ...TOPICS.map((t) => t.id === CULTURE_WORKSHEET.id ? CULTURE_WORKSHEET : t),
  contextTopic('reading', 'RD', '閱讀理解', '讀公告、觀察紀錄和生活短文，找線索、作推論。每題可獨立作答。', READING, ['detail', 'infer'], {
    1: '以找出明寫的資訊為主。', 2: '找線索與作推論各占一半。', 3: '增加需要整合線索的推論題。',
  }),
  contextTopic('expression', 'EX', '語句與段落', '練習改寫句子、銜接段落與寫清楚生活通知。', WRITING, ['sentence', 'paragraph'], {
    1: '以句子銜接、改寫與保留原意為主。', 2: '語句和段落練習各占一半。', 3: '增加段落組織、主旨和情境表達。',
  }),
];

/** Split `count` over weighted question types. */
function plan(types, count) {
  const total = types.reduce((s, [, w]) => s + w, 0);
  const out = types.map(([t, w]) => ({ t, n: Math.floor((count * w) / total) }));
  let left = count - out.reduce((s, x) => s + x.n, 0);
  for (let i = 0; left > 0; i = (i + 1) % out.length, left--) out[i].n++;
  return out.filter((x) => x.n > 0);
}

export const SECTION_TITLE = {
  detail: '從文中找線索', infer: '整合線索與推論', sentence: '語句銜接與改寫', paragraph: '段落組織與情境表達',
  right: '選出用字正確的詞語', wrong: '選出有錯別字的詞語', fix: '改正錯別字',
  read: '選出正確的讀音', easy: '易唸錯的字', odd: '找出讀音不同的一個',
  fill: '依句意選成語', syn: '意思相近的成語', ant: '意思相反的成語',
  mean: '字詞在句中的意思', pair: '一字多義',
  which: '判斷修辭', find: '找出使用指定修辭的句子',
  letterctx: '書信格式與情境', metonym: '借代：讀懂詞語所指', applied: '生活應用文',
  tici: '題辭', cheng: '敬謙稱謂', usage: '敬謙用語的使用', letter: '書信用語', liushu: '六書', mc: '語文常識', bushou: '部首',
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
  const legacy = m[1] === LEGACY_CULTURE.code;
  const topic = legacy ? LEGACY_CULTURE : WORKSHEET_TOPICS.find((t) => t.code === m[1]);
  const count = Number(m[3]);
  if (!topic || count < COUNT_MIN || count > (topic.maxCount ?? COUNT_MAX)) return null;
  return { topic: topic.id, opts: { level: Number(m[2]), count, seed: Number(m[4]) }, ...(legacy ? { legacy: true } : {}) };
}
