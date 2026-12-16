// 國文闖關：畫面與操作。規則在 game.js。
// 卡片可以拖曳，也可以「先點卡片、再點格子」，手機和電腦都能玩。
import {
  UNITS, STAGE_LEVELS, HEARTS, BOSS_HP, buildStage, pickQuestion, handsOnRound,
  isPickRight, isSortRight, isFixRight, isBuildRight, pointsFor, starsFor, timeBonus, SORT_CLEAR_BONUS,
  SAVE_KEY, emptySave, stageId, isUnlocked, recordResult, totalStars,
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

// ---------- 拖曳／點選 ----------
/** Makes `el` draggable onto any element with data-drop; a tap without moving calls onTap. */
function draggable(el, { onTap, onDrop }) {
  let start = null, ghost = null, over = null;
  const target = (x, y) => {
    if (ghost) ghost.style.visibility = 'hidden';
    const t = document.elementFromPoint(x, y)?.closest('[data-drop]');
    if (ghost) ghost.style.visibility = '';
    return t;
  };
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled || e.button > 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
    if (!ghost) {
      try { el.setPointerCapture(e.pointerId); } catch {}
      const r = el.getBoundingClientRect();
      ghost = el.cloneNode(true);
      ghost.classList.add('cg-ghost');
      ghost.style.width = r.width + 'px';
      start.dx = start.x - r.left; start.dy = start.y - r.top;
      document.body.append(ghost);
      el.classList.add('cg-lifted');
    }
    ghost.style.transform = `translate(${e.clientX - start.dx}px,${e.clientY - start.dy}px)`;
    const t = target(e.clientX, e.clientY);
    if (t !== over) { over?.classList.remove('cg-over'); over = t; over?.classList.add('cg-over'); }
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dragged = !!ghost;
    const t = dragged ? target(e.clientX, e.clientY) : null;
    ghost?.remove(); ghost = null; over?.classList.remove('cg-over'); over = null;
    el.classList.remove('cg-lifted');
    start = null;
    if (!dragged) onTap();
    else if (t) onDrop(t);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', (e) => { if (start) { ghost?.remove(); ghost = null; over?.classList.remove('cg-over'); el.classList.remove('cg-lifted'); start = null; } });
  // 鍵盤：Enter／空白鍵等於點一下（button 本身就會送出 click）
  el.addEventListener('click', (e) => { if (e.detail === 0) onTap(); });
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

// ---------- 主程式 ----------
export function startGame(root) {
  let save = loadSave();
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
    const total = totalStars(save), max = UNITS.length * STAGE_LEVELS.length * 3;
    const cards = UNITS.map((u) => {
      const lv = STAGE_LEVELS.map(({ level, name }) => {
        const open = isUnlocked(save, u.id, level);
        const st = save.stars[stageId(u.id, level)] || 0;
        return h('button', {
          type: 'button', class: 'cg-lv' + (open ? '' : ' locked'), disabled: !open,
          'aria-label': `${u.name} ${name}關${open ? `，已得 ${st} 顆星` : '，先過前一關才能玩'}`,
          onclick: () => startStage(u.id, level),
        }, h('span', { class: 'cg-lv-name' }, open ? name : '🔒 ' + name), h('span', { class: 'cg-lv-stars', 'aria-hidden': 'true' }, '★'.repeat(st) + '☆'.repeat(3 - st)));
      });
      return h('section', { class: 'cg-land', style: `--hue:${u.hue}` },
        h('div', { class: 'cg-land-head' }, h('span', { class: 'cg-land-icon', 'aria-hidden': 'true' }, u.icon), h('div', {}, h('h2', {}, u.land), h('p', {}, u.name))),
        h('div', { class: 'cg-lvs' }, lv),
        h('button', { type: 'button', class: 'cg-dojo-btn', onclick: () => dojo(u.id, 1) }, '🧩 練功房：慢慢玩、不計時'));
    });
    show(
      h('div', { class: 'cg-home-top' },
        h('div', {}, h('h1', {}, '國文闖關'), h('p', {}, '選一座島開始。每關 6 回合，最後打倒文字怪；答對越多、越快，星星越多。')),
        h('div', { class: 'cg-home-side' }, h('span', { class: 'cg-total' }, `⭐ ${total}／${max}`), muteBtn())),
      h('div', { class: 'cg-map' }, cards),
      h('p', { class: 'cg-note' }, '星星和進度只存在這台裝置的瀏覽器裡，不會上傳。'),
    );
  }

  // ===== 闖關 =====
  function startStage(unitId, level, seed = newSeed()) {
    const stage = buildStage(unitId, level, seed);
    play = {
      unit: UNITS.find((u) => u.id === unitId), stage, i: 0, hearts: HEARTS, score: 0, combo: 0, mistakes: 0,
      left: stage.seconds, paused: false, bossHp: BOSS_HP, bossI: 0, bossMissed: [], wrongs: [], done: false,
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
        h('span', { class: 'cg-chip' }, `${p.unit.icon} ${p.unit.name}・${lvName}`),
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
    setTimeout(() => btn.focus?.(), 50);
  }

  // ----- 選擇題：氣球或寶箱 -----
  function pickRound(q, done, { boss = false, host = null } = {}) {
    const style = boss ? 'cg-boss-opts' : play.i % 4 === 1 ? 'cg-balloons' : 'cg-chests';
    let answered = false;
    const area = h('div', { class: 'cg-pick' });
    const opts = q.opts.map((o, k) => h('button', {
      type: 'button', class: 'cg-opt', style: `--i:${k}`,
      onclick: (e) => {
        if (answered || play.done) return;
        answered = true;
        const ok = isPickRight(q, k);
        opts.forEach((b, j) => { b.disabled = true; if (j === q.ans) b.classList.add('ok'); });
        if (!ok) opts[k].classList.add('no');
        const alive = hit(ok, e.currentTarget, 'pick', ok ? null : { stem: q.stem, right: q.opts[q.ans], ex: q.ex });
        if (!alive) return;
        if (boss && ok) bossHit();
        if (boss && !ok) play.bossMissed.push(q);
        explain(area, ok, `答案：${q.opts[q.ans]}。${q.ex}`, done);
      },
    }, boss || style === 'cg-balloons' ? null : h('span', { class: 'cg-lid', 'aria-hidden': 'true' }), h('span', { class: 'cg-opt-t' }, rich(o))));
    area.append(h('p', { class: 'cg-stem' }, rich(q.stem)), h('div', { class: 'cg-opts ' + style }, opts));
    if (host) { host.replaceChildren(area); return; }
    frame(area, { title: style === 'cg-balloons' ? '🎈 氣球泡泡' : '🎁 寶箱挑一個', sub: '點選正確的答案。' });
  }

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
        onTap: () => {
          if (el.disabled) return;
          sfx.play('tap');
          cards.forEach((x) => { x.el.classList.remove('sel'); x.el.setAttribute('aria-pressed', 'false'); });
          if (selected === c) { selected = null; return; }
          selected = c; el.classList.add('sel'); el.setAttribute('aria-pressed', 'true');
          say(`選了「${c.text.replace(/[【】]/g, '')}」，再點要放進去的格子。`);
        },
        onDrop: (t) => drop(c, Number(t.dataset.drop)),
      });
      pool.append(el);
      return { c, el };
    });
    const tip = h('p', { class: 'cg-tip' }, '把卡片拖進格子，或先點卡片、再點格子。');
    function drop(c, b) {
      if (play && play.done) return;
      const card = cards.find((x) => x.c === c);
      if (!card || card.el.disabled) return;
      if (isSortRight(r, c.id, b)) {
        card.el.disabled = true; card.el.classList.remove('sel'); card.el.hidden = true;
        bins[b].querySelector('.cg-bin-items').append(h('span', { class: 'cg-card in' }, rich(c.text)));
        bins[b].classList.add('cg-pulse'); setTimeout(() => bins[b].classList.remove('cg-pulse'), 400);
        selected = null; placed++;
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
    const tiles = r.tiles.map((ch, k) => h('button', {
      type: 'button', class: 'cg-tile', 'aria-label': `第 ${k + 1} 個字「${ch}」`,
      onclick: (e) => {
        if (over || (play && play.done)) return;
        const el = e.currentTarget;
        if (isFixRight(r, k)) {
          over = true;
          sfx.play('flip');
          el.classList.add('flip');
          setTimeout(() => { el.querySelector('span').textContent = r.right; el.setAttribute('aria-label', `第 ${k + 1} 個字，改成「${r.right}」`); el.classList.add('fixed'); }, reduceMotion() ? 0 : 220);
          tiles.forEach((t) => { t.disabled = true; });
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
    }, h('span', {}, ch)));
    const hint = h('p', { class: 'cg-tip' }, '點一下寫錯的字，它會翻成正確的寫法。');
    area.append(h('div', { class: 'cg-tiles' }, tiles), hint);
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
      draggable(el, { onTap: use, onDrop: use });
      return el;
    });
    area.append(h('p', { class: 'cg-stem' }, rich(r.sentence)), slotRow, h('div', { class: 'cg-gems' }, gems), tip);
    if (dojoMode) return area;
    frame(area, { title: '🧱 ' + r.title, sub: r.prompt });
  }

  // ----- 魔王 -----
  let bossUi = null;
  function bossRound() {
    const p = play;
    const hp = h('div', { class: 'cg-boss-hp', role: 'img' });
    const mon = h('div', { class: 'cg-monster', 'aria-hidden': 'true' }, h('span', {}, '👾'));
    const host = h('div', {});
    bossUi = { hp, mon, host };
    const area = h('div', { class: 'cg-boss' }, h('div', { class: 'cg-boss-top' }, mon, h('div', {}, h('strong', {}, '文字怪'), hp)), host);
    frame(area, { title: '⚔️ 打倒文字怪', sub: `答對 ${BOSS_HP} 題就能打倒牠，答錯會扣一顆心。` });
    paintBoss();
    bossNext();
  }
  function paintBoss() {
    const { hp } = bossUi; const n = play.bossHp;
    hp.textContent = '💜'.repeat(n) + '🖤'.repeat(BOSS_HP - n);
    hp.setAttribute('aria-label', `文字怪剩 ${n} 點血`);
  }
  function bossHit() {
    play.bossHp--; sfx.play('hit');
    bossUi.mon.classList.add('hurt'); setTimeout(() => bossUi.mon.classList.remove('hurt'), 450);
    paintBoss();
  }
  function bossNext() {
    const p = play;
    if (p.bossHp <= 0) { bossUi.mon.classList.add('gone'); return setTimeout(() => finish(true), reduceMotion() ? 0 : 600); }
    let q = p.stage.boss[p.bossI++];
    if (!q) {
      // 題目用完還沒打倒：答錯的題目再來一次，再不夠就出新題
      q = p.bossMissed.shift() || pickQuestion(makeRng(p.stage.seed + p.bossI), p.unit.id, Math.min(3, p.stage.level + 1));
    }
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
    if (cleared) save = recordResult(save, stage.unitId, stage.level, stars, score);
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
        cleared ? h('div', {}, h('dt', {}, '最高分'), h('dd', {}, String(save.best[stageId(stage.unitId, stage.level)] || score))) : null),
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
    const stage = h('div', { class: 'cg-dojo-stage' });
    const counter = h('span', { class: 'cg-chip' });
    const levelSeg = h('div', { class: 'cg-seg', role: 'radiogroup', 'aria-label': '等級' }, STAGE_LEVELS.map(({ level: l, name }) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(l === level), class: l === level ? 'on' : '', onclick: () => dojo(unitId, l),
    }, name)));
    const paint = () => { counter.textContent = `完成 ${count}・一次對 ${clean}`;
      counter.setAttribute('aria-label', `完成 ${count} 回合，一次就對 ${clean} 回合`); };
    function next() {
      const r = handsOnRound(rng, unitId, level, seen) || handsOnRound(makeRng(newSeed()), unitId, level);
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
        h('span', { class: 'cg-chip' }, `${u.icon} ${u.name}・練功房`), counter, muteBtn()),
      h('p', { class: 'cg-note' }, '練功房不計時、不扣心，每一回合都會說明為什麼。'),
      levelSeg, stage));
    next();
  }
  function confettiSmall(area) {
    if (reduceMotion()) return;
    const box = h('div', { class: 'cg-sparks', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, k) => h('i', { style: `--a:${k * 26}deg;--h:${k * 25}` })));
    area.append(box); setTimeout(() => box.remove(), 900);
  }

  // 網址帶 ?unit=zixing&level=1 可直接進那一關；&mode=dojo 進練功房
  const q = new URLSearchParams(globalThis.location?.search || '');
  const u = UNITS.find((x) => x.id === q.get('unit'));
  const lv = Math.min(3, Math.max(1, Number(q.get('level')) || 1));
  if (u && q.get('mode') === 'dojo') dojo(u.id, lv);
  else if (u && isUnlocked(save, u.id, lv)) startStage(u.id, lv);
  else home();
  return { home, startStage, dojo, get state() { return play; } };
}
