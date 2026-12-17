// Only the teacher-provided English list uses this parser.
const english = /^[a-z]+(?:['’ -][a-z]+)*$/i;
const chunks = /^[a-z]+(?:-[a-z]+)+$/i;
const chinese = /\p{Script=Han}/u;
const format = '請填英文與中文；片語請用「英文 | 中文」。';

export function parseCustomWords(text) {
  const rows = [], warnings = [], seenEn = new Set(), seenZh = new Set();
  String(text).split(/\r?\n|[;；]/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const number = index + 1;
    const warn = (message) => warnings.push({ number, message });
    const sep = line.match(/[|｜]/)?.[0] ?? line.match(/[,，]/)?.[0];
    let fields;
    if (sep) {
      fields = line.split(/[|｜]/.test(sep) ? /[|｜]/ : /[,，]/).map(part => part.trim());
    } else {
      fields = line.split(/\s+/);
      if (fields.length > 1 && !chinese.test(fields[1])) {
        return warn(format);
      }
    }
    const [word, meaning, cut] = fields;
    if (fields.length < 2 || fields.length > 3 || !word || !meaning ||
        !english.test(word) || !chinese.test(meaning) || word.length > 60 || meaning.length > 100) {
      return warn(format);
    }
    const enKey = word.toLowerCase().replaceAll('’', "'");
    const zhKey = meaning.replace(/\s+/g, '');
    if (seenEn.has(enKey)) return warn('英文重複，未加入；同一拼法請把詞義寫在同一筆。');
    if (seenZh.has(zhKey)) return warn('中文意思重複，未加入，以免選擇題有兩個正解。');
    if (rows.length >= 100) {
      if (!warnings.some(w => w.message === '最多採用前 100 筆。')) warn('最多採用前 100 筆。');
      return;
    }
    seenEn.add(enKey);
    seenZh.add(zhKey);
    const entry = {en: word, zh: meaning};
    if (cut) {
      if (/^[a-z]+$/i.test(word) && chunks.test(cut) &&
          cut.replaceAll('-', '').toLowerCase() === enKey && cut.length <= 100) {
        let offset = 0;
        entry.split = cut.split('-').map(part => {
          const value = word.slice(offset, offset + part.length);
          offset += part.length;
          return value;
        }).join('-');
      } else warn('切法拼不回原字或格式不符，保留單字但不出這筆切法題。');
    }
    rows.push({number, ...entry});
  });
  return {rows, warnings};
}

export function customSpellingIndex(word, pick) {
  const letterIndexes = [...word].flatMap((letter, index) => /[a-z]/i.test(letter) ? [index] : []);
  const interior = letterIndexes.filter(index => index > 0 && index < word.length - 1);
  const candidates = interior.length ? interior : letterIndexes;
  return candidates.length ? candidates[pick(0, candidates.length - 1)] : 0;
}
