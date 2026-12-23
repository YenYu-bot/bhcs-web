// 國文闖關：畫面與操作。規則在 game.js。
// 卡片可以拖曳，也可以「先點卡片、再點格子」，手機和電腦都能玩。
import {
  UNITS, STAGE_LEVELS, HEARTS, GRADES, DEFAULT_GRADE, isGrade, unitName, buildStage, pickQuestion, handsOnRound,
  isPickRight, isSortRight, isFixRight, isBuildRight, pointsFor, starsFor, timeBonus, SORT_CLEAR_BONUS,
  SAVE_KEY, emptySave, stageId, isUnlocked, recordResult, totalStars,
  RECENT_KEY, pushRecent, recentCosts, roundIds,
} from './game.js';
import { makeRng } from './core.js';

// ---------- 小工具 ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.setAttribute('style', v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
/** 「【行】列」→ 行 加底線；＿＿＿＿ → 空格線。 */
function rich(text) {
  const frag = document.createDocumentFragment();
  for (const part of String(text).split(/(【[^】]*】|＿＿＿＿)/)) {
    if (!part) continue;
    if (part === '＿＿＿＿') frag.append(h('span', { class: 'cg-blank', 'aria-label': '空格' }));
    else if (part.startsWith('【')) frag.append(h('u', { class: 'cg-mk' }, part.slice(1, -1)));
    else frag.append(document.createTextNode(part));
  }
  return frag;
}
const newSeed = () => Math.floor(Math.random() * 1e9);
const reduceMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---------- 音效（瀏覽器自己合成，不用下載檔案） ----------
const MUTE_KEY = 'bhcs-chinese-game-mute';
const TUNES = {
  tap: [[880, 0, .04, 'sine', .05]],
  ok: [[659, 0, .09, 'triangle'], [880, .07, .1, 'triangle'], [1319, .14, .16, 'triangle']],
  combo: [[784, 0, .07, 'triangle'], [988, .06, .07, 'triangle'], [1175, .12, .07, 'triangle'], [1568, .18, .2, 'triangle']],
  no: [[247, 0, .13, 'sawtooth', .035], [196, .12, .2, 'sawtooth', .035]],
  flip: [[523, 0, .06, 'triangle'], [1047, .05, .14, 'triangle']],
  hit: [[180, 0, .08, 'square', .06], [120, .06, .14, 'square', .05]],
  zap: [[1200, 0, .05, 'triangle', .05], [1600, .04, .08, 'triangle', .05]],
  roar: [[110, 0, .22, 'sawtooth', .05], [82, .16, .25, 'sawtooth', .045]],
  win: [[523, 0, .15, 'triangle'], [659, .14, .15, 'triangle'], [784, .28, .15, 'triangle'], [1047, .42, .2, 'triangle'], [784, .62, .1, 'triangle'], [1047, .72, .5, 'triangle']],
  lose: [[392, 0, .2, 'triangle'], [330, .18, .2, 'triangle'], [262, .36, .45, 'triangle']],
};
let audio;
const sfx = {
  get muted() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } },
  set muted(m) { try { m ? localStorage.setItem(MUTE_KEY, '1') : localStorage.removeItem(MUTE_KEY); } catch {} },
  play(name) {
    if (this.muted) return;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      audio ||= new AC();
      if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime + .01;
      for (const [f, at, len, wave = 'sine', vol = .08] of TUNES[name] || []) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = wave; o.frequency.setValueAtTime(f, t0 + at);
        g.gain.setValueAtTime(0, t0 + at);
        g.gain.linearRampToValueAtTime(vol, t0 + at + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
        o.connect(g).connect(audio.destination);
        o.start(t0 + at); o.stop(t0 + at + len + .02);
      }
    } catch {}
  },
  buzz(ms = 40) { if (!this.muted) try { navigator.vibrate?.(ms); } catch {} },
};

// ---------- 進度 ----------
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars && s.best) return s; } catch {}
  return emptySave();
}
function storeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} }
// 最近出過的題目：每個年級、每座島各一份，下一次先出沒做過的
function loadRecent(grade, unitId) {
  try { const all = JSON.parse(localStorage.getItem(RECENT_KEY)) || {}; return Array.isArray(all[grade + '-' + unitId]) ? all[grade + '-' + unitId] : []; } catch { return []; }
}
function noteShown(grade, unitId, ids) {
  if (!ids || !ids.length) return;
  try {
    const all = JSON.parse(localStorage.getItem(RECENT_KEY)) || {};
    const k = grade + '-' + unitId;
    all[k] = pushRecent(Array.isArray(all[k]) ? all[k] : [], ids);
    localStorage.setItem(RECENT_KEY, JSON.stringify(all));
  } catch {}
}

// ---------- 拖曳／點選 ----------
/** A tap selects; a drag only submits to a target in this round. */
function draggable(el, { targets, onTap, onDrop, onMiss, onLift }) {
  let start = null, ghost = null, over = null;
  const target = (x, y) => {
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return null;
    const direct = document.elementFromPoint(x, y)?.closest('[data-drop]');
    if (targets.includes(direct)) return direct;
    // A finger can be just outside a bin while the card itself is over it.
    // Accept only an unambiguous overlap; a gap between two bins is not an answer.
    const left = x - start.dx, top = y - start.dy;
    const overlaps = targets.filter((bin) => bin.isConnected).map((bin) => {
      const r = bin.getBoundingClientRect();
      const w = Math.max(0, Math.min(left + start.width, r.right, window.innerWidth) - Math.max(left, r.left, 0));
      const h = Math.max(0, Math.min(top + start.height, r.bottom, window.innerHeight) - Math.max(top, r.top, 0));
      return { bin, share: (w * h) / Math.min(start.width * start.height, r.width * r.height) };
    }).filter(({ share }) => share >= .2);
    return overlaps.length === 1 && overlaps[0].share >= .35 ? overlaps[0].bin : null;
  };
  function lift() {
    ghost = el.cloneNode(true);
    ghost.classList.remove('sel');
    ghost.classList.add('cg-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.tabIndex = -1;
    ghost.style.width = start.width + 'px';
    ghost.style.height = start.height + 'px';
    document.body.append(ghost);
    el.classList.add('cg-lifted');
    onLift?.();
  }
  function clean() {
    start = null;
    document.removeEventListener('lostpointercapture', cancel, true);
    ghost?.remove(); ghost = null;
    over?.classList.remove('cg-over'); over = null;
    el.classList.remove('cg-lifted');
  }
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled || start || !e.isPrimary || e.button !== 0) return;
    const r = el.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, width: r.width, height: r.height };
    // Capture immediately: a fast move can leave the card before the first move event.
    try {
      el.setPointerCapture(e.pointerId);
      document.addEventListener('lostpointercapture', cancel, true);
    } catch {}
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
    if (!ghost) lift();
    ghost.style.transform = `translate(${e.clientX - start.dx}px,${e.clientY - start.dy}px)`;
    const t = target(e.clientX, e.clientY);
    if (t !== over) { over?.classList.remove('cg-over'); over = t; over?.classList.add('cg-over'); }
  });
  el.addEventListener('pointerup', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dragged = !!ghost || Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 8;
    if (dragged && !ghost) onLift?.();
    const t = dragged ? target(e.clientX, e.clientY) : null;
    clean();
    if (el.disabled || !el.isConnected) return;
    if (!dragged) onTap();
    else if (t) onDrop(t);
    else onMiss?.();
  });
  const cancel = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dragged = !!ghost;
    clean();
    if (dragged && el.isConnected && !el.disabled) onMiss?.();
  };
  el.addEventListener('pointercancel', cancel);
  // 鍵盤：Enter／空白鍵等於點一下（button 本身就會送出 click）
  el.addEventListener('click', (e) => { if (e.detail === 0 && !el.disabled) onTap(); });
}

function confetti(root) {
  if (reduceMotion()) return;
  const box = h('div', { class: 'cg-confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < 60; i++) {
    box.append(h('i', { style: `left:${Math.random() * 100}%;--h:${Math.floor(Math.random() * 360)};--d:${(1.4 + Math.random() * 1.6).toFixed(2)}s;--x:${Math.round(Math.random() * 160 - 80)}px;animation-delay:${(Math.random() * .4).toFixed(2)}s` }));
  }
  root.append(box);
  setTimeout(() => box.remove(), 3400);
}
function floatText(anchor, text, cls = '') {
  if (!anchor?.getBoundingClientRect || reduceMotion()) return;
  const r = anchor.getBoundingClientRect();
  const b = h('b', { class: 'cg-float ' + cls, style: `left:${r.left + r.width / 2}px;top:${r.top}px`, 'aria-hidden': 'true' }, text);
  document.body.append(b);
  setTimeout(() => b.remove(), 900);
}

// ---------- 文字怪 ----------
const MONSTERS = {
  zixing: { name: '錯字妖', ch: '錯', hello: '嘿嘿，字的筆畫被我偷偷改掉了，你看得出來嗎？', ouch: ['哎喲！被你看穿了！', '可惡，這個字你也認得？'], low: '我只剩最後一口墨水了……', laugh: '哈哈，這個字你寫錯囉！', lose: '哇啊——我的錯字全被改正了！' },
  ziyin: { name: '亂音怪', ch: '音', hello: '我最愛把讀音弄亂，你念得對嗎？', ouch: ['好痛！這個音你也會？', '不可能，你念得這麼準！'], low: '我的聲音……快沒了……', laugh: '嘻嘻，念錯了吧！', lose: '咕嚕嚕——讀音都回到原位了！' },
  chengyu: { name: '成語獸', ch: '成', hello: '成語的意思被我攪亂了，敢來挑戰嗎？', ouch: ['哎呀！這個成語你也懂？', '嗚，被你說中了！'], low: '只差一點點，我就要被收服了……', laugh: '哈哈，這個成語用錯地方了！', lose: '我被收進成語字典裡了——' },
  wenyan: { name: '古文精', ch: '文', hello: '老夫說的是古文，你聽得懂嗎？', ouch: ['唉呀！後生可畏！', '這個字義你竟然也知道！'], low: '老夫……撐不住了……', laugh: '呵呵，古人不是這個意思喔！', lose: '老夫認輸，回書裡睡覺去了——' },
  xiuci: { name: '修辭魔', ch: '修', hello: '我會變出各種修辭，你分得清嗎？', ouch: ['好痛！這招你也認得？', '被你識破了！'], low: '我的招式快用完了……', laugh: '嘿嘿，這招不是那一種修辭喔！', lose: '我的修辭魔法被破解了——' },
  guoxue: { name: '常識怪', ch: '國', hello: '書信、稱謂、六書，考考你！', ouch: ['哎喲！你懂得真多！', '這題也難不倒你？'], low: '我快想不出題目了……', laugh: '哈哈，這個常識要再記熟喔！', lose: '我甘拜下風，你真是博學！' },
};
/** 墨水怪的圖：關卡越難，顏色越深，還會長出角。 */
function monsterSvg(unitId, level) {
  const ch = MONSTERS[unitId]?.ch || '字';
  const horns = level >= 3
    ? '<path class="mon-horn" d="M34 30 L24 4 L46 22Z"/><path class="mon-horn" d="M86 30 L96 4 L74 22Z"/>'
    : level === 2 ? '<path class="mon-horn" d="M38 24 L34 10 L48 20Z"/><path class="mon-horn" d="M82 24 L86 10 L72 20Z"/>' : '';
  const brows = level >= 2 ? '<path class="mon-brow" d="M33 38 L52 45"/><path class="mon-brow" d="M87 38 L68 45"/>' : '';
  const teeth = level >= 2 ? '<path class="mon-tooth" d="M50 74 L54 82 L58 75Z"/><path class="mon-tooth" d="M62 75 L66 82 L70 74Z"/>' : '';
  return `<svg viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg" focusable="false">
<ellipse class="mon-shadow" cx="60" cy="118" rx="36" ry="5"/>
<g class="mon-all">${horns}
<path class="mon-body" d="M60 16C90 16 106 40 106 70C106 88 104 104 96 110C90 114 86 106 80 110C74 114 70 106 64 111C58 115 54 107 48 111C42 115 38 107 32 110C24 112 14 98 14 70C14 40 30 16 60 16Z"/>
<path class="mon-shine" d="M34 38C38 28 46 24 54 23"/>
<g class="mon-eyes"><ellipse cx="44" cy="54" rx="10" ry="11" fill="#fff"/><ellipse cx="76" cy="54" rx="10" ry="11" fill="#fff"/>
<circle class="mon-pupil" cx="46" cy="56" r="5"/><circle class="mon-pupil" cx="74" cy="56" r="5"/>
<circle cx="48" cy="53" r="1.6" fill="#fff"/><circle cx="76" cy="53" r="1.6" fill="#fff"/></g>${brows}
<path class="mon-mouth" d="M46 72Q60 84 74 72"/>${teeth}
<circle class="mon-belly" cx="60" cy="96" r="12"/><text class="mon-ch" x="60" y="101.5" text-anchor="middle">${ch}</text></g>
</svg>`;
}

// ---------- 主程式 ----------
export function startGame(root) {
  let save = loadSave();
  const urlGrade = new URLSearchParams(globalThis.location?.search || '').get('grade');
  let grade = isGrade(urlGrade) ? urlGrade : isGrade(save.grade) ? save.grade : DEFAULT_GRADE;
  const gradeLabel = () => GRADES.find((g) => g.id === grade).name;
  let play = null;     // 進行中的關卡
  let timer = null;

  const live = h('div', { class: 'cg-sr', 'aria-live': 'polite' });
  const screen = h('div', { class: 'cg-screen' });
  root.replaceChildren(screen, live);
  const say = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };

  const muteBtn = () => {
    const b = h('button', { type: 'button', class: 'cg-mute', 'aria-pressed': String(sfx.muted), 'aria-label': sfx.muted ? '打開音效' : '關掉音效' }, sfx.muted ? '🔇' : '🔊');
    b.addEventListener('click', () => { sfx.muted = !sfx.muted; b.textContent = sfx.muted ? '🔇' : '🔊'; b.setAttribute('aria-pressed', String(sfx.muted)); b.setAttribute('aria-label', sfx.muted ? '打開音效' : '關掉音效'); sfx.play('tap'); });
    return b;
  };
  const stopTimer = () => { clearInterval(timer); timer = null; };
  const show = (...kids) => { screen.replaceChildren(...kids); screen.scrollIntoView?.({ block: 'start' }); globalThis.scrollTo?.(0, 0); };

  // ===== 地圖 =====
  function home() {
    stopTimer(); play = null;
    const total = totalStars(save, grade), max = UNITS.length * STAGE_LEVELS.length * 3;
    const gradeSeg = h('div', { class: 'cg-grades', role: 'radiogroup', 'aria-label': '選年級' },
      h('span', { class: 'cg-grades-label', 'aria-hidden': 'true' }, '年級'),
      GRADES.map((g) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(g.id === grade), class: g.id === grade ? 'on' : '',
        onclick: () => { if (g.id === grade) return; grade = g.id; save = { ...save, grade }; storeSave(save); sfx.play('tap'); home(); },
      }, g.name)));
    const cards = UNITS.map((u) => {
      const lv = STAGE_LEVELS.map(({ level, name }) => {
        const open = isUnlocked(save, grade, u.id, level);
        const st = save.stars[stageId(grade, u.id, level)] || 0;
        return h('button', {
          type: 'button', class: 'cg-lv' + (open ? '' : ' locked'), disabled: !open,
          'aria-label': `${unitName(u, grade)} ${name}關${open ? `，已得 ${st} 顆星` : '，先過前一關才能玩'}`,
          onclick: () => startStage(u.id, level),
        }, h('span', { class: 'cg-lv-name' }, open ? name : '🔒 ' + name), h('span', { class: 'cg-lv-stars', 'aria-hidden': 'true' }, '★'.repeat(st) + '☆'.repeat(3 - st)));
      });
      return h('section', { class: 'cg-land', style: `--hue:${u.hue}` },
        h('div', { class: 'cg-land-head' }, h('span', { class: 'cg-land-icon', 'aria-hidden': 'true' }, u.icon), h('div', {}, h('h2', {}, u.land), h('p', {}, unitName(u, grade)))),
        h('div', { class: 'cg-lvs' }, lv),
        h('button', { type: 'button', class: 'cg-dojo-btn', onclick: () => dojo(u.id, 1) }, '🧩 練功房：慢慢玩、不計時'));
    });
    show(
      h('div', { class: 'cg-home-top' },
        h('div', {}, h('h1', {}, '國文闖關'), h('p', {}, '先選年級，再選一座島。每關 6 回合，最後打倒文字怪；答對越多、越快，星星越多。')),
        h('div', { class: 'cg-home-side' }, h('span', { class: 'cg-total', 'aria-label': `${gradeLabel()}已得 ${total} 顆星，共 ${max} 顆` }, `⭐ ${total}／${max}`), muteBtn())),
      gradeSeg,
      h('p', { class: 'cg-note' }, '星星、最高分和已解鎖的關卡只保存在這個瀏覽器，不會上傳或跨裝置同步。清除網站資料後，進度會重來。'),
      h('div', { class: 'cg-map' }, cards),
    );
  }

  // ===== 闖關 =====
  function startStage(unitId, level, seed = newSeed()) {
    if (save.grade !== grade) { save = { ...save, grade }; storeSave(save); }
    const stage = buildStage(unitId, level, seed, grade, loadRecent(grade, unitId));
    play = {
      unit: UNITS.find((u) => u.id === unitId), stage, grade, i: 0, hearts: HEARTS, score: 0, combo: 0, mistakes: 0,
      left: stage.seconds, paused: false, bossHp: stage.bossHp, bossI: 0, bossMissed: [], wrongs: [], done: false,
    };
    sfx.play('tap');
    stopTimer();
    let last = Date.now();
    timer = setInterval(() => {
      const now = Date.now(), dt = (now - last) / 1000; last = now;
      if (!play || play.done || play.paused) return;
      play.left = Math.max(0, play.left - dt);
      paintHud();
      if (play.left <= 0) finish(false, '時間到了');
    }, 200);
    nextRound();
  }

  let hud = null;
  function paintHud() {
    if (!hud || !play) return;
    const p = play;
    hud.hearts.textContent = '❤️'.repeat(p.hearts) + '🤍'.repeat(HEARTS - p.hearts);
    hud.hearts.setAttribute('aria-label', `剩 ${p.hearts} 顆心`);
    hud.score.textContent = String(p.score);
    hud.combo.textContent = p.combo >= 2 ? `🔥×${p.combo}` : '';
    hud.combo.setAttribute('aria-label', p.combo >= 2 ? `連對 ${p.combo} 題` : '');
    const frac = p.left / p.stage.seconds;
    hud.bar.style.width = (frac * 100).toFixed(1) + '%';
    hud.bar.classList.toggle('low', frac < 0.25);
    hud.time.textContent = `${Math.ceil(p.left)} 秒`;
    hud.dots.forEach((d, k) => d.className = 'cg-dot' + (k < p.i ? ' done' : k === p.i ? ' now' : '') + (k === p.stage.rounds.length ? ' boss' : ''));
  }
  function frame(body, { title, sub } = {}) {
    const p = play;
    const total = p.stage.rounds.length + 1;
    const dots = Array.from({ length: total }, () => h('i', { class: 'cg-dot' }));
    hud = {
      hearts: h('span', { class: 'cg-hearts', role: 'img' }),
      score: h('b', {}),
      combo: h('span', { class: 'cg-combo' }),
      bar: h('i', {}),
      time: h('span', { class: 'cg-time' }),
      dots,
    };
    const lvName = STAGE_LEVELS[p.stage.level - 1].name;
    show(h('div', { class: 'cg-play', style: `--hue:${p.unit.hue}` },
      h('div', { class: 'cg-hud' },
        h('button', { type: 'button', class: 'cg-quit', 'aria-label': '離開這一關，回地圖', onclick: () => { if (confirmQuit()) home(); } }, '✕'),
        h('span', { class: 'cg-chip', title: `${unitName(p.unit, p.grade)}・${lvName}` }, `${p.unit.icon} ${GRADES.find((g) => g.id === p.grade).name}・${lvName}`),
        hud.hearts, h('span', { class: 'cg-score' }, '分數 ', hud.score), hud.combo, muteBtn()),
      h('div', { class: 'cg-timebar' }, h('div', { class: 'cg-timefill' }, hud.bar), hud.time),
      h('div', { class: 'cg-dots', 'aria-hidden': 'true' }, dots),
      title ? h('div', { class: 'cg-round-head' }, h('h2', {}, title), sub ? h('p', {}, rich(sub)) : null) : null,
      body));
    paintHud();
  }
  const confirmQuit = () => !play || play.done || globalThis.confirm?.('要離開這一關嗎？這一關的進度不會保留。') !== false;

  function nextRound() {
    const p = play;
    if (p.i < p.stage.rounds.length) {
      const r = p.stage.rounds[p.i];
      noteShown(p.grade, p.unit.id, r.ids || roundIds(p.unit.id, r));
      ({ pick: pickRound, sort: sortRound, fix: fixRound, build: buildRound })[r.kind](r, roundDone);
    } else bossRound();
  }
  function roundDone() { play.i++; nextRound(); }

  /** 答對、答錯的共同處理。 */
  function hit(ok, anchor, kind, wrongText) {
    const p = play;
    if (ok) {
      p.combo++;
      const pts = pointsFor(kind, p.combo - 1);
      p.score += pts;
      sfx.play(p.combo >= 3 ? 'combo' : 'ok');
      floatText(anchor, '+' + pts, 'ok');
    } else {
      p.combo = 0; p.mistakes++; p.hearts--;
      if (wrongText) p.wrongs.push(wrongText);
      sfx.play('no'); sfx.buzz(60);
      floatText(anchor, '−❤️', 'no');
      anchor?.classList?.add('cg-shake');
      setTimeout(() => anchor?.classList?.remove('cg-shake'), 420);
    }
    paintHud();
    if (p.hearts <= 0) { setTimeout(() => finish(false, '心用完了'), 500); return false; }
    return true;
  }

  /** Explanation box after a round; the timer waits while the student reads. */
  function explain(container, ok, text, next, label = '繼續') {
    if (play) play.paused = true;
    const btn = h('button', { type: 'button', class: 'cg-go', onclick: () => { if (play) play.paused = false; next(); } }, label + ' →');
    const box = h('div', { class: 'cg-explain ' + (ok ? 'ok' : 'no'), role: 'status' },
      h('strong', {}, ok ? '答對了！' : '再看一次'), h('p', {}, rich(text)), btn);
    container.append(box);
    say((ok ? '答對了。' : '答錯了。') + String(text).replace(/[【】]/g, ''));
    setTimeout(() => btn.focus?.({ preventScroll: true }), 50);
    return box;
  }

  // ----- 選擇題：氣球、寶箱或魔王對決 -----
  // 選項做成卡片：左邊 A–D 字母，字大、深色；選項比較長就一列一個。數字鍵 1–4 也能選。
  let activeOpts = null;
  function pickRound(q, done, { boss = false, host = null } = {}) {
    const style = boss ? 'cg-boss-opts' : play.i % 4 === 1 ? 'cg-balloons' : 'cg-chests';
    const long = q.opts.some((o) => String(o).replace(/[【】]/g, '').length > 7);
    let answered = false;
    const area = h('div', { class: 'cg-pick' });
    const opts = q.opts.map((o, k) => h('button', {
      type: 'button', class: 'cg-opt', style: `--i:${k}`, 'aria-keyshortcuts': String(k + 1),
      onclick: (e) => {
        if (answered || play.done) return;
        answered = true; activeOpts = null;
        const ok = isPickRight(q, k);
        opts.forEach((b, j) => { b.disabled = true; if (j === q.ans) b.classList.add('ok'); else if (j !== k) b.classList.add('dim'); });
        if (!ok) opts[k].classList.add('no');
        else if (style === 'cg-balloons') opts[k].classList.add('pop');
        const alive = hit(ok, e.currentTarget, 'pick', ok ? null : { stem: q.stem, right: q.opts[q.ans], ex: q.ex });
        if (boss) ok ? bossHit() : bossStrike(q);
        if (!alive) return;
        const box = explain(area, ok, `答案：${q.opts[q.ans]}。${q.ex}`, done);
        setTimeout(() => box?.scrollIntoView?.({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }), 80);
      },
    },
    h('span', { class: 'cg-opt-k', 'aria-hidden': 'true' }, 'ABCD'[k]),
    h('span', { class: 'cg-opt-t' }, rich(o))));
    activeOpts = opts;
    area.append(h('p', { class: 'cg-stem' }, rich(q.stem)), h('div', { class: `cg-opts ${style}${long ? ' cg-opts-list' : ''}` }, opts));
    if (host) { host.replaceChildren(area); return; }
    frame(area, { title: style === 'cg-balloons' ? '🎈 氣球泡泡' : '🎁 寶箱挑一個', sub: '點選正確的答案，也可以按數字鍵 1–4。' });
  }
  globalThis.document?.addEventListener?.('keydown', (e) => {
    if (!activeOpts || e.altKey || e.ctrlKey || e.metaKey || !root.isConnected) return;
    const k = Number(e.key) - 1;
    const b = activeOpts[k];
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });

  // ----- 分類／配對 -----
  function sortRound(r, done, { dojoMode = false } = {}) {
    let selected = null, placed = 0, missed = false;
    const area = h('div', { class: 'cg-sort' });
    const bins = r.bins.map((label, b) => {
      const box = h('div', { class: 'cg-bin', 'data-drop': String(b), onclick: () => { if (selected) drop(selected, b); } },
        h('button', { type: 'button', class: 'cg-bin-label', 'aria-label': `放進「${label}」` }, label),
        h('span', { class: 'cg-bin-items' }));
      return box;
    });
    const pool = h('div', { class: 'cg-pool' });
    const cards = r.cards.map((c) => {
      const el = h('button', { type: 'button', class: 'cg-card', 'aria-pressed': 'false' }, h('span', {}, rich(c.text)), c.sub ? h('small', {}, c.sub) : null);
      draggable(el, {
        targets: bins,
        onLift: clearSelection,
        onMiss: () => {
          tip.textContent = '卡片沒有放進格子，沒有扣分。再拖一次，或先點卡片、再點格子。';
          say(tip.textContent);
        },
        onTap: () => {
          if (el.disabled) return;
          sfx.play('tap');
          const togglingOff = selected === c;
          clearSelection();
          if (togglingOff) return;
          selected = c; el.classList.add('sel'); el.setAttribute('aria-pressed', 'true');
          say(`選了「${c.text.replace(/[【】]/g, '')}」，再點要放進去的格子。`);
        },
        onDrop: (t) => drop(c, Number(t.dataset.drop)),
      });
      pool.append(el);
      return { c, el };
    });
    const tip = h('p', { class: 'cg-tip' }, '把卡片拖進格子，或先點卡片、再點格子。');
    function clearSelection() {
      selected = null;
      cards.forEach(({ el }) => { el.classList.remove('sel'); el.setAttribute('aria-pressed', 'false'); });
    }
    function drop(c, b) {
      if (play && play.done) return;
      const card = cards.find((x) => x.c === c);
      if (!card || card.el.disabled) return;
      if (isSortRight(r, c.id, b)) {
        clearSelection();
        card.el.disabled = true; card.el.hidden = true;
        bins[b].querySelector('.cg-bin-items').append(h('span', { class: 'cg-card in' }, rich(c.text)));
        bins[b].classList.add('cg-pulse'); setTimeout(() => bins[b].classList.remove('cg-pulse'), 400);
        placed++;
        if (dojoMode) sfx.play('ok'); else if (!hit(true, bins[b], 'card')) return;
        tip.textContent = c.note;
        if (placed === r.cards.length) {
          bins.forEach((x) => x.querySelector('button').disabled = true);
          if (!dojoMode && !missed) { play.score += SORT_CLEAR_BONUS; paintHud(); }
          finishRound(!missed);
        }
      } else {
        missed = true;
        tip.textContent = `「${c.text.replace(/[【】]/g, '')}」不是放在「${r.bins[b]}」，再想想看。`;
        if (dojoMode) { sfx.play('no'); card.el.classList.add('cg-shake'); setTimeout(() => card.el.classList.remove('cg-shake'), 420); }
        else if (!hit(false, card.el, 'sort', { stem: r.title + '：' + c.text, right: r.bins[c.bin], ex: c.note })) return;
        bins[b].classList.add('cg-nope'); setTimeout(() => bins[b].classList.remove('cg-nope'), 420);
      }
    }
    function finishRound(clean) {
      if (dojoMode) return done(clean, area, r.ex);
      explain(area, clean, r.ex, done);
    }
    area.append(h('div', { class: 'cg-bins', style: `--n:${r.bins.length}` }, bins), pool, tip);
    if (dojoMode) return area;
    frame(area, { title: '🧩 ' + r.title, sub: r.prompt });
  }

  // ----- 抓錯字 -----
  function fixRound(r, done, { dojoMode = false } = {}) {
    let over = false, missed = false;
    const area = h('div', { class: 'cg-fix' });
    const PUNC = /[，。、！？；：「」『』（）《》〈〉…—．·\s]/;
    // 朗讀用的「第幾個字」不算標點
    const nth = r.tiles.map((ch, k) => r.tiles.slice(0, k + 1).filter((c) => !(r.sentence && PUNC.test(c))).length);
    const tiles = r.tiles.map((ch, k) => (r.sentence && PUNC.test(ch) ? h('span', { class: 'cg-punc', 'aria-hidden': 'true' }, ch) : h('button', {
      type: 'button', class: 'cg-tile', 'aria-label': `第 ${nth[k]} 個字「${ch}」`,
      onclick: (e) => {
        if (over || (play && play.done)) return;
        const el = e.currentTarget;
        if (isFixRight(r, k)) {
          over = true;
          sfx.play('flip');
          el.classList.add('flip');
          setTimeout(() => { el.querySelector('span').textContent = r.right; el.setAttribute('aria-label', `第 ${nth[k]} 個字，改成「${r.right}」`); el.classList.add('fixed'); }, reduceMotion() ? 0 : 220);
          tiles.forEach((t) => { if (t.tagName === 'BUTTON') t.disabled = true; });
          if (!dojoMode && !hit(true, el, 'fix')) return;
          setTimeout(() => (dojoMode ? done(!missed, area, r.ex) : explain(area, !missed, r.ex, done)), reduceMotion() ? 0 : 520);
        } else {
          missed = true;
          el.disabled = true;
          if (dojoMode) { sfx.play('no'); el.classList.add('cg-shake'); }
          else if (!hit(false, el, 'fix', { stem: '抓錯字：' + r.tiles.join(''), right: r.word, ex: r.ex })) return;
          el.classList.add('fine');
          hint.textContent = `「${ch}」沒有寫錯，再找找看。`;
        }
      },
    }, h('span', {}, ch))));
    const hint = h('p', { class: 'cg-tip' }, '點一下寫錯的字，它會翻成正確的寫法。');
    area.append(h('div', { class: r.sentence ? 'cg-tiles cg-sent' : 'cg-tiles' }, tiles), hint);
    if (dojoMode) return area;
    frame(area, { title: '🔍 ' + r.title, sub: r.prompt });
  }

  // ----- 成語拼圖 -----
  function buildRound(r, done, { dojoMode = false } = {}) {
    const placed = [];
    let missed = false;
    const area = h('div', { class: 'cg-build' });
    const slots = r.answer.map(() => h('span', { class: 'cg-slot' }));
    const slotRow = h('div', { class: 'cg-slots', 'data-drop': 'slots', 'aria-label': '成語的四個空格' }, slots);
    const tip = h('p', { class: 'cg-tip' }, '依序點字（或拖進格子），排出正確的成語。');
    const gems = r.pool.map((ch, k) => {
      const el = h('button', { type: 'button', class: `cg-gem c${k % 6}` }, ch);
      const use = () => {
        if (el.disabled || (play && play.done)) return;
        if (isBuildRight(r, placed, ch)) {
          slots[placed.length].textContent = ch;
          slots[placed.length].classList.add('full');
          placed.push(ch);
          el.disabled = true; el.classList.add('used');
          sfx.play('tap');
          if (placed.length === r.answer.length) {
            gems.forEach((g) => { g.disabled = true; });
            slotRow.classList.add('ok');
            if (dojoMode) { sfx.play('ok'); return done(!missed, area, r.ex); }
            if (!hit(true, slotRow, 'build')) return;
            explain(area, !missed, r.ex, done);
          }
        } else {
          missed = true;
          slotRow.classList.add('no'); setTimeout(() => slotRow.classList.remove('no'), 420);
          tip.textContent = placed.length ? `「${placed.join('')}」後面接的不是「${ch}」。` : `第一個字不是「${ch}」。`;
          if (dojoMode) { sfx.play('no'); el.classList.add('cg-shake'); setTimeout(() => el.classList.remove('cg-shake'), 420); }
          else hit(false, el, 'build', { stem: '成語拼圖：' + r.sentence, right: r.answer.join(''), ex: r.ex });
        }
      };
      draggable(el, { targets: [slotRow], onTap: use, onDrop: use, onMiss: () => {
        tip.textContent = '字卡沒有放進格子，沒有扣分。再拖一次，或直接點要放入的字。';
        say(tip.textContent);
      } });
      return el;
    });
    area.append(h('p', { class: 'cg-stem' }, rich(r.sentence)), slotRow, h('div', { class: 'cg-gems' }, gems), tip);
    if (dojoMode) return area;
    frame(area, { title: '🧱 ' + r.title, sub: r.prompt });
  }

  // ----- 魔王：每座島一隻墨水文字怪 -----
  let bossUi = null;
  function bossRound() {
    const p = play;
    const lvName = STAGE_LEVELS[p.stage.level - 1].name;
    const mon = h('div', { class: `cg-monster lv${p.stage.level}`, 'aria-hidden': 'true' });
    mon.innerHTML = monsterSvg(p.unit.id, p.stage.level);
    const bar = h('i', {});
    const hpText = h('span', { class: 'cg-hp-n' });
    const hp = h('div', { class: 'cg-boss-hp', role: 'img' }, h('span', { class: 'cg-hpbar' }, bar), hpText);
    const bubble = h('p', { class: 'cg-bubble' });
    const host = h('div', { class: 'cg-boss-q' });
    const info = MONSTERS[p.unit.id];
    bossUi = { hp, bar, hpText, mon, host, bubble, max: p.stage.bossHp };
    const area = h('div', { class: 'cg-boss' },
      h('div', { class: 'cg-boss-top' },
        h('div', { class: 'cg-mon-wrap' }, mon),
        h('div', { class: 'cg-boss-info' }, h('strong', { class: 'cg-boss-name' }, `${info.name}・${lvName}`), hp, bubble)),
      host);
    frame(area, { title: '⚔️ 打倒文字怪', sub: `答對 ${p.stage.bossHp} 題就能打倒牠，答錯會扣一顆心。` });
    talk(info.hello);
    sfx.play('roar');
    paintBoss();
    bossNext();
  }
  function talk(t) { if (bossUi) { bossUi.bubble.textContent = t; bossUi.bubble.classList.remove('say'); void bossUi.bubble.offsetWidth; bossUi.bubble.classList.add('say'); } }
  function paintBoss() {
    const { hp, bar, hpText, max } = bossUi; const n = Math.max(0, play.bossHp);
    bar.setAttribute('style', `width:${(n / max) * 100}%`);
    bar.className = n / max <= .34 ? 'low' : '';
    hpText.textContent = `HP ${n}／${max}`;
    hp.setAttribute('aria-label', `文字怪剩 ${n} 點血，共 ${max} 點`);
  }
  function bossHit() {
    play.bossHp--; sfx.play('zap'); setTimeout(() => sfx.play('hit'), 120);
    const { mon } = bossUi;
    if (!reduceMotion()) {
      const bolt = h('i', { class: 'cg-bolt', 'aria-hidden': 'true' }, '✦');
      mon.parentNode?.append(bolt); setTimeout(() => bolt.remove(), 500);
    }
    setTimeout(() => {
      mon.classList.add('hurt'); setTimeout(() => mon.classList.remove('hurt'), 500);
      floatText(mon, '−1', 'boss');
      paintBoss();
    }, reduceMotion() ? 0 : 260);
    const info = MONSTERS[play.unit.id];
    talk(play.bossHp <= 0 ? info.lose : play.bossHp === 1 ? info.low : info.ouch[play.bossHp % info.ouch.length]);
  }
  function bossStrike(q) {
    play.bossMissed.push(q);
    const { mon } = bossUi;
    mon.classList.add('attack'); setTimeout(() => mon.classList.remove('attack'), 520);
    talk(MONSTERS[play.unit.id].laugh);
  }
  function bossNext() {
    const p = play;
    if (p.bossHp <= 0) { bossUi.mon.classList.add('gone'); return setTimeout(() => finish(true), reduceMotion() ? 0 : 900); }
    let q = p.stage.boss[p.bossI++];
    if (!q) {
      // 題目用完還沒打倒：先出這一關沒出過的新題，真的沒有了才把答錯的再考一次
      q = pickQuestion(makeRng(p.stage.seed + p.bossI), p.unit.id, Math.min(3, p.stage.level + 1), p.stage.seen, p.grade, p.stage.recent)
        || p.bossMissed.shift()
        || pickQuestion(makeRng(p.stage.seed + p.bossI), p.unit.id, Math.min(3, p.stage.level + 1), undefined, p.grade);
    }
    noteShown(p.grade, p.unit.id, q.ids || roundIds(p.unit.id, q));
    play.i = p.stage.rounds.length; paintHud();
    pickRound(q, bossNext, { boss: true, host: bossUi.host });
  }

  // ----- 結算 -----
  function finish(cleared, why = '') {
    const p = play;
    if (!p || p.done) return;
    p.done = true; stopTimer();
    const { stage } = p;
    const stars = starsFor({ cleared, mistakes: p.mistakes, secondsLeft: p.left, seconds: stage.seconds });
    const bonus = cleared ? timeBonus(p.left) : 0;
    const score = p.score + bonus;
    if (cleared) save = recordResult(save, p.grade, stage.unitId, stage.level, stars, score);
    storeSave(save);
    sfx.play(cleared ? 'win' : 'lose');
    const nextLevel = stage.level < 3 && cleared ? stage.level + 1 : null;
    const review = p.wrongs.length ? h('details', { class: 'cg-review', open: true },
      h('summary', {}, `看看答錯的 ${p.wrongs.length} 題`),
      h('ol', {}, p.wrongs.map((w) => h('li', {}, h('p', {}, rich(w.stem)), h('p', { class: 'ans' }, '答案：', rich(w.right)), w.ex ? h('p', { class: 'ex' }, rich(w.ex)) : null)))) : null;
    const box = h('div', { class: 'cg-result ' + (cleared ? 'win' : 'lose'), style: `--hue:${p.unit.hue}` },
      h('div', { class: 'cg-result-icon', 'aria-hidden': 'true' }, cleared ? '🏆' : '💪'),
      h('h2', {}, cleared ? '過關！' : `${why}，再挑戰一次！`),
      h('p', { class: 'cg-stars', role: 'img', 'aria-label': `得到 ${stars} 顆星` }, ...[0, 1, 2].map((k) => h('span', { class: k < stars ? 'on' : '', style: `--k:${k}` }, '★'))),
      h('dl', { class: 'cg-stats' },
        h('div', {}, h('dt', {}, '分數'), h('dd', {}, String(score))),
        cleared ? h('div', {}, h('dt', {}, '時間加分'), h('dd', {}, '+' + bonus)) : null,
        h('div', {}, h('dt', {}, '答錯'), h('dd', {}, `${p.mistakes} 次`)),
        cleared ? h('div', {}, h('dt', {}, '最高分'), h('dd', {}, String(save.best[stageId(p.grade, stage.unitId, stage.level)] || score))) : null),
      h('p', { class: 'cg-star-rule' }, '過關 1 星；答錯不超過 1 次再 1 星；剩下三分之一以上的時間再 1 星。'),
      review,
      h('div', { class: 'cg-result-btns' },
        h('button', { type: 'button', class: 'cg-go ghost', onclick: () => startStage(stage.unitId, stage.level) }, '再玩一次'),
        nextLevel ? h('button', { type: 'button', class: 'cg-go', onclick: () => startStage(stage.unitId, nextLevel) }, `下一關：${STAGE_LEVELS[nextLevel - 1].name}`) : null,
        h('button', { type: 'button', class: 'cg-go ghost', onclick: home }, '回地圖')));
    show(box);
    say(cleared ? `過關，得到 ${stars} 顆星，分數 ${score}。` : `${why}，沒有過關。`);
    if (cleared) confetti(root);
  }

  // ===== 練功房 =====
  function dojo(unitId, level) {
    stopTimer(); play = null;
    const u = UNITS.find((x) => x.id === unitId);
    let count = 0, clean = 0;
    const seen = new Set();
    const rng = makeRng(newSeed());
    const recent = recentCosts(loadRecent(grade, unitId));
    const stage = h('div', { class: 'cg-dojo-stage' });
    const counter = h('span', { class: 'cg-chip' });
    const levelSeg = h('div', { class: 'cg-seg', role: 'radiogroup', 'aria-label': '等級' }, STAGE_LEVELS.map(({ level: l, name }) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(l === level), class: l === level ? 'on' : '', onclick: () => dojo(unitId, l),
    }, name)));
    const paint = () => { counter.textContent = `完成 ${count}・一次對 ${clean}`;
      counter.setAttribute('aria-label', `完成 ${count} 回合，一次就對 ${clean} 回合`); };
    function next() {
      const r = handsOnRound(rng, unitId, level, seen, grade, recent) || handsOnRound(makeRng(newSeed()), unitId, level, undefined, grade);
      noteShown(grade, unitId, r.ids || roundIds(unitId, r));
      const after = (ok, area, ex) => {
        count++; if (ok) clean++; paint();
        const btn = h('button', { type: 'button', class: 'cg-go', onclick: next }, '下一題 →');
        area.append(h('div', { class: 'cg-explain ' + (ok ? 'ok' : 'no'), role: 'status' }, h('strong', {}, ok ? '一次就對！' : '完成了'), h('p', {}, rich(ex)), btn));
        if (ok) confettiSmall(area);
        setTimeout(() => btn.focus?.(), 50);
      };
      const ui = ({ sort: sortRound, fix: fixRound, build: buildRound })[r.kind](r, after, { dojoMode: true });
      stage.replaceChildren(h('div', { class: 'cg-round-head' }, h('h2', {}, r.title), h('p', {}, rich(r.prompt))), ui);
    }
    paint();
    show(h('div', { class: 'cg-play cg-dojo', style: `--hue:${u.hue}` },
      h('div', { class: 'cg-hud' },
        h('button', { type: 'button', class: 'cg-quit', 'aria-label': '回地圖', onclick: home }, '✕'),
        h('span', { class: 'cg-chip', title: unitName(u, grade) }, `${u.icon} ${GRADES.find((g) => g.id === grade).name}・練功房`), counter, muteBtn()),
      h('p', { class: 'cg-note' }, '練功房不計時、不扣心，每一回合都會說明為什麼。'),
      levelSeg, stage));
    next();
  }
  function confettiSmall(area) {
    if (reduceMotion()) return;
    const box = h('div', { class: 'cg-sparks', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, k) => h('i', { style: `--a:${k * 26}deg;--h:${k * 25}` })));
    area.append(box); setTimeout(() => box.remove(), 900);
  }

  // 網址帶 ?grade=j7&unit=zixing&level=1 可直接進那一關；&mode=dojo 進練功房
  const q = new URLSearchParams(globalThis.location?.search || '');
  const u = UNITS.find((x) => x.id === q.get('unit'));
  const lv = Math.min(3, Math.max(1, Number(q.get('level')) || 1));
  if (u && q.get('mode') === 'dojo') dojo(u.id, lv);
  else if (u && isUnlocked(save, grade, u.id, lv)) startStage(u.id, lv);
  else home();
  return { home, startStage, dojo, get state() { return play; } };
}
