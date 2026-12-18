// 國文練習卷的線上作答：點選答案立刻核對、顯示解析，做完顯示分數。作答只留在這個頁面，不上傳。
import { letterOf } from './core.js';

const el = (name, cls, text) => {
  const n = document.createElement(name);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
/** Text with 【字】 shown underlined and ＿＿＿＿ shown as a blank line, built without innerHTML. */
function rich(text) {
  const frag = document.createDocumentFragment();
  for (const part of String(text).split(/(【[^】]+】|＿＿＿＿)/)) {
    if (!part) continue;
    if (part === '＿＿＿＿') frag.append(el('span', 'wline'));
    else if (part.startsWith('【')) frag.append(el('u', null, part.slice(1, -1)));
    else frag.append(document.createTextNode(part));
  }
  return frag;
}
const plain = (s) => String(s).replace(/[【】]/g, '');
export const normalize = (s) => String(s).normalize('NFKC').replace(/[\s「」『』"'，。、]/g, '');
export const isRight = (q, value) => (q.kind === 'fix' ? normalize(value) === normalize(q.a) : value === q.ans);
export const scoreOf = (right, total) => (total ? Math.round((right / total) * 100) : 0);

export function installPractice({ root, toggle, paper, onNew, shareUrl }) {
  let active = false, sheet = null, records = [];
  const title = el('h2', null, '線上作答');
  const sub = el('p', 'pr-sub');
  const hint = el('p', 'pr-hint', '點選答案會立刻核對並顯示解析。作答只留在這個頁面，不會上傳。');
  const share = el('div', 'pr-share');
  const shareBtn = el('button', 'ghost', '複製這份題目的作答連結');
  shareBtn.type = 'button';
  const shareMsg = el('span', 'pr-hint');
  shareMsg.setAttribute('role', 'status');
  share.append(shareBtn, shareMsg);
  const progress = el('p', 'pr-progress');
  progress.setAttribute('aria-live', 'polite');
  const list = el('div');
  const result = el('div', 'pr-result');
  result.hidden = true;
  result.tabIndex = -1;
  root.append(title, sub, hint, share, progress, list, result);

  shareBtn.addEventListener('click', async () => {
    const url = shareUrl();
    try { await navigator.clipboard.writeText(url); shareMsg.textContent = '已複製，學生打開就是同一份題目。'; }
    catch { shareMsg.textContent = url; }
  });

  function show() {
    root.hidden = !active;
    paper.classList.toggle('pr-hide', active);
    toggle.textContent = active ? '回到紙本預覽' : '線上作答';
    toggle.setAttribute('aria-expanded', String(active));
  }
  toggle.addEventListener('click', () => {
    active = !active;
    show();
    if (active) title.focus?.();
  });
  title.tabIndex = -1;

  function updateProgress() {
    const done = records.filter((r) => r.done).length;
    const right = records.filter((r) => r.right).length;
    progress.textContent = `已作答 ${done}／${records.length} 題，答對 ${right} 題`;
    if (done < records.length || !records.length) { result.hidden = true; return; }
    const wrong = records.filter((r) => !r.right);
    result.replaceChildren();
    result.append(el('p', 'pr-score', `得分：${scoreOf(right, records.length)} 分（答對 ${right}／${records.length} 題）`));
    result.append(el('p', 'pr-hint', wrong.length ? `答錯：第 ${wrong.map((r) => r.no).join('、')} 題` : '全部答對，太棒了！'));
    const btns = el('div', 'pr-btns');
    if (wrong.length) {
      const redo = el('button', 'ghost', '錯題再做一次');
      redo.type = 'button';
      redo.addEventListener('click', () => { for (const r of wrong) r.reset(); updateProgress(); wrong[0].li.scrollIntoView({ block: 'center' }); wrong[0].focus(); });
      btns.append(redo);
    }
    const again = el('button', 'primary', '換一份新題目');
    again.type = 'button';
    again.addEventListener('click', () => onNew());
    btns.append(again);
    result.append(btns);
    result.hidden = false;
    result.focus({ preventScroll: true });
  }

  function feedback(box, q, ok) {
    box.replaceChildren();
    const answer = q.kind === 'fix' ? q.a : `(${letterOf(q.ans)}) ${plain(q.opts[q.ans])}`;
    box.append(el('strong', null, ok ? '答對了！' : `答錯了，正確答案是 ${answer}。`));
    if (q.ex) box.append(document.createTextNode(' ' + q.ex));
    box.dataset.result = ok ? 'right' : 'wrong';
    box.hidden = false;
  }

  function mcItem(q, rec, li) {
    const opts = el('div', 'pr-opts');
    const buttons = q.opts.map((o, i) => {
      const b = el('button', 'pr-opt');
      b.type = 'button';
      b.append(`(${letterOf(i)}) `, rich(o));
      b.addEventListener('click', () => {
        if (rec.done) return;
        rec.done = true; rec.right = isRight(q, i);
        buttons.forEach((x, j) => { x.disabled = true; if (j === q.ans) x.classList.add('is-right'); });
        if (!rec.right) b.classList.add('is-wrong');
        b.setAttribute('aria-pressed', 'true');
        feedback(rec.box, q, rec.right);
        updateProgress();
      });
      return b;
    });
    opts.append(...buttons);
    li.append(opts);
    rec.reset = () => {
      rec.done = rec.right = false; rec.box.hidden = true;
      buttons.forEach((x) => { x.disabled = false; x.classList.remove('is-right', 'is-wrong'); x.removeAttribute('aria-pressed'); });
    };
    rec.focus = () => buttons[0].focus();
  }

  function fixItem(q, rec, li) {
    const row = el('div', 'pr-fix');
    const input = el('input', 'pr-input');
    input.type = 'text';
    input.lang = 'zh-Hant';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', `第 ${rec.no} 題答案`);
    const ok = el('button', 'ghost', '確定');
    ok.type = 'button';
    const submit = () => {
      if (rec.done || !input.value.trim()) { input.focus(); return; }
      rec.done = true; rec.right = isRight(q, input.value);
      input.disabled = ok.disabled = true;
      input.classList.add(rec.right ? 'is-right' : 'is-wrong');
      feedback(rec.box, q, rec.right);
      updateProgress();
    };
    ok.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    row.append(input, ok);
    li.append(row);
    rec.reset = () => {
      rec.done = rec.right = false; rec.box.hidden = true;
      input.disabled = ok.disabled = false; input.value = ''; input.classList.remove('is-right', 'is-wrong');
    };
    rec.focus = () => input.focus();
  }

  function setSheet(next, topic, levelName) {
    if (sheet && next && sheet.code === next.code) return;
    sheet = next;
    records = [];
    list.replaceChildren();
    sub.textContent = sheet ? `${topic.title}・${levelName}　卷號 ${sheet.code}` : '';
    if (!sheet) { updateProgress(); return; }
    let no = 1, s = 0;
    const NUM = ['一', '二', '三', '四', '五', '六', '七', '八'];
    for (const sec of sheet.sections) {
      if (!sec.items.length) continue;
      const box = el('section', 'pr-sec');
      box.append(el('h3', null, `${NUM[s++]}、${sec.title}`));
      const ol = el('ol');
      ol.start = no;
      for (const q of sec.items) {
        const li = el('li', 'pr-item');
        li.tabIndex = -1;
        if (q.stemLead) li.append(el('p', 'pr-lead', q.stemLead));
        if (q.context) li.append(el('p', 'q-context', q.context));
        const stem = el('p', 'pr-stem');
        stem.append(rich(q.stem));
        li.append(stem);
        const rec = { no: no++, li, done: false, right: false, box: el('p', 'pr-feedback') };
        rec.box.hidden = true;
        (q.kind === 'fix' ? fixItem : mcItem)(q, rec, li);
        li.append(rec.box);
        records.push(rec);
        ol.append(li);
      }
      box.append(ol);
      list.append(box);
    }
    updateProgress();
  }

  return {
    setSheet,
    open() { active = true; show(); },
    get active() { return active; },
  };
}
