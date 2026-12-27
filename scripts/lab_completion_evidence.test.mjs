// 回歸測試：驗證自然實驗桌完成狀態（不可跳過前置任務冒充通關）、
// 測驗中切換步驟與重載續答、顯微鏡 16 筆完整證據無截斷、能量站速率證據與 XSS 轉義。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { energy } from '../tools/lab/energy/model.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

function setupDom() {
  const html = `<!doctype html><html lang="zh-Hant"><body>
    <p class="lab-brand"></p>
    <ol id="steps"></ol>
    <button id="open-notes"><span id="note-count">0</span></button>
    <div id="teacher-pic"></div>
    <div id="bubble"></div>
    <p id="live"></p>
    <div id="bench"><svg id="scene"><g id="rig"></g></svg></div>
    <div id="readouts"></div>
    <p id="task-kicker"></p><h2 id="task-title"></h2><p id="task-goal"></p>
    <button id="task-reset"></button><button id="task-go"></button>
    <div id="dock-observe"><div id="controls"></div><div id="targets"></div><button id="save"></button></div>
    <div id="dock-calc"><div id="calc-head"></div><div id="calc-rows"></div><button id="calc-check"></button></div>
    <div id="dock-quiz"><p id="quiz-q"></p><div id="quiz"></div></div>
    <div id="evidence"><span id="ev-count">0</span><p id="ev-empty"></p><ul id="chips"></ul></div>
    <button id="why"></button>
    <dialog id="why-dialog"><h2 id="why-title"></h2><div id="why-body"></div><button data-close></button></dialog>
    <dialog id="notes-dialog"><tbody id="notes-body"></tbody><button id="reset-all"></button><button data-close></button></dialog>
    <dialog id="finish-dialog">
      <p class="finish-kicker"></p><h2 id="finish-title"></h2>
      <div id="stars"></div><div id="finish-rule"></div><ul id="finish-list"></ul>
      <button data-close></button>
    </dialog>
  </body></html>`;
  const dom = new JSDOM(html, { url: 'https://www.bhcs.com.tw/tools/lab/test/' });
  const win = dom.window;
  win.matchMedia = () => ({ matches: true, addEventListener() {} });
  win.scrollTo = () => {};
  win.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  win.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const idb = new IDBFactory();
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: win.document, configurable: true });
  Object.defineProperty(globalThis, 'matchMedia', { value: win.matchMedia, configurable: true });
  Object.defineProperty(globalThis, 'scrollTo', { value: win.scrollTo, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: win.localStorage, configurable: true });
  Object.defineProperty(globalThis, 'indexedDB', { value: idb, configurable: true });
  Object.defineProperty(globalThis, 'addEventListener', { value: win.addEventListener.bind(win), configurable: true });
  Object.defineProperty(globalThis, 'removeEventListener', { value: win.removeEventListener.bind(win), configurable: true });
  Object.defineProperty(globalThis, 'innerHeight', { value: 900, configurable: true });
  return { dom, win, idb };
}

function makeConfig(key) {
  const s1Targets = Array.from({ length: 10 }, (_, idx) => ({
    sig: `a${idx}`,
    label: `觀測A${idx}`,
    set: { v: idx },
    aim: `調到 ${idx}`,
    title: s => idx === 0 ? `<img src=x onerror=alert(1)>A${s.v}` : `A${s.v}`,
    body: s => `數值=${s.v}`,
  }));
  const s2Targets = Array.from({ length: 6 }, (_, idx) => ({
    sig: `b${idx}`,
    label: `觀測B${idx}`,
    set: { v: 10 + idx },
    aim: `調到 ${10 + idx}`,
    title: s => `B${s.v}`,
    body: s => `數值=${s.v}`,
  }));
  return {
    key,
    title: '測試實驗桌',
    initial: { v: 0 },
    model: s => ({ v: s.v }),
    scene: () => {},
    viewBox: { desk: '0 0 1000 620', phone: '0 0 1000 620' },
    readouts: (s) => [['數值', String(s.v), '', '']],
    why: { title: '原理', html: '<p>測試</p>' },
    steps: [
      {
        id: 's1', label: '步驟一', title: '一', goal: '收10筆', intro: '開始一',
        enter: { v: 0 },
        controls: [{ key: 'v', label: '值', type: 'seg', options: Array.from({ length: 10 }, (_, i) => [i, String(i)]) }],
        react: s => String(s.v),
        targets: s1Targets,
        found: ['步驟一完成', 'A'],
      },
      {
        id: 's2', label: '步驟二', title: '二', goal: '收6筆', intro: '開始二',
        enter: { v: 10 },
        controls: [{ key: 'v', label: '值', type: 'seg', options: Array.from({ length: 6 }, (_, i) => [10 + i, String(10 + i)]) }],
        react: s => String(s.v),
        targets: s2Targets,
        found: ['步驟二完成', 'B'],
      },
      {
        id: 'quiz', label: '說說看', kind: 'quiz', title: '測驗', goal: '兩題都答對', intro: '請作答',
        found: ['全部完成！', 'Q'],
      },
    ],
    quiz: [
      { q: '第一題', options: [{ text: '正確1', ok: true }, { text: '錯誤1', why: '不對' }] },
      { q: '第二題', options: [{ text: '正確2', ok: true }, { text: '錯誤2', why: '不對' }] },
    ],
    finish: { title: '你完成了全部實驗！', rule: '規律' },
  };
}

async function testDeskRuntime() {
  const { runDesk } = await import('../tools/lab/shared/desk.mjs');

  // 1) Skip directly to quiz: must NOT claim full completion, must route to first undone step
  setupDom();
  await runDesk(makeConfig('bhcs.test.skip.v1'));
  document.querySelectorAll('#steps button')[2].click(); // jump to quiz
  document.querySelectorAll('#quiz button')[0].click(); // Q1 correct
  // Leave quiz mid-way to s1 and return: progress MUST be preserved and "下一題 →" restored
  document.querySelectorAll('#steps button')[0].click();
  document.querySelectorAll('#steps button')[2].click();
  const nextBtn = document.querySelector('#bubble button.next');
  assert.ok(nextBtn, 'returning mid-quiz must restore 下一題 action button');
  assert.match(nextBtn.textContent, /下一題/);
  nextBtn.click(); // advance to Q2
  assert.match(document.querySelector('#quiz-q').textContent, /第 2 \/ 2 題/);
  document.querySelectorAll('#quiz button')[0].click(); // Q2 correct

  assert.doesNotMatch(document.querySelector('#bubble').textContent, /全部完成了！/);
  assert.match(document.querySelector('#bubble').textContent, /還沒收齊證據/);
  assert.match(document.querySelector('#bubble button.next').textContent, /前往「步驟一」/);
  assert.match(document.querySelector('#task-go').textContent, /補齊「步驟一」/);

  // Re-entering quiz after finishing quiz while s1/s2 are undone must still guide to s1
  document.querySelectorAll('#steps button')[0].click();
  document.querySelectorAll('#steps button')[2].click();
  assert.doesNotMatch(document.querySelector('#bubble').textContent, /全部完成了！/);
  assert.match(document.querySelector('#bubble').textContent, /還沒完成/);
  assert.match(document.querySelector('#task-go').textContent, /補齊「步驟一」/);

  // 2) Complete all 16 observations across s1 (10) + s2 (6), then check finish dialog
  document.querySelectorAll('#steps button')[0].click();
  for (let i = 0; i < 10; i++) {
    document.querySelectorAll('#controls button')[i].click();
    document.querySelector('#save').click();
    await new Promise(r => setTimeout(r, 0));
  }
  document.querySelectorAll('#steps button')[1].click();
  for (let i = 0; i < 6; i++) {
    document.querySelectorAll('#controls button')[i].click();
    document.querySelector('#save').click();
    await new Promise(r => setTimeout(r, 0));
  }
  document.querySelectorAll('#steps button')[2].click(); // quiz (already done, now allDone!)
  assert.match(document.querySelector('#bubble').textContent, /全部完成了！/);
  assert.equal(document.querySelector('#task-go').textContent, '看成果 →');
  document.querySelector('#task-go').click();

  assert.equal(document.querySelector('#finish-dialog').open, true);
  assert.match(document.querySelector('#finish-dialog .finish-kicker').textContent, /全部完成/);
  const items = [...document.querySelectorAll('#finish-list li')];
  assert.equal(items.length, 16, 'finish-list must render all 16 observations without slicing to 8');
  assert.equal(document.querySelector('#finish-list img'), null, 'finish-list must escape HTML (no XSS)');
  assert.ok(items[0].textContent.includes('[步驟一] <img src=x onerror=alert(1)>A0：數值=0'));
  assert.ok(items[15].textContent.includes('[步驟二] B15：數值=15'));
}

function testEnergyEvidenceAndContracts() {
  const energySrc = fs.readFileSync(path.join(ROOT, 'tools/lab/energy/desk.js'), 'utf8');
  assert.match(energySrc, /速率 \$\{r2\(r\.speed\)\} m\/s/, 'energy/desk.js body must include m/s speed readout');
  const e1 = energy({ mass: 1, height: 2, progress: 100, loss: 0 });
  const e2 = energy({ mass: 2, height: 2, progress: 100, loss: 0 });
  const r2 = x => String(Math.round(x * 100) / 100);
  assert.equal(r2(e1.speed), '6.32');
  assert.equal(r2(e2.speed), '6.32');
  assert.equal(e1.kinetic, 20);
  assert.equal(e2.kinetic, 40);

  const deskSrc = fs.readFileSync(path.join(ROOT, 'tools/lab/shared/desk.mjs'), 'utf8');
  assert.doesNotMatch(deskSrc, /S\.records\.slice\(0,\s*8\)/, 'desk.mjs must not truncate finish records to 8');
  assert.doesNotMatch(deskSrc, /if\s*\(\(st\.kind\)\s*===\s*'quiz'\s*&&\s*!S\.done\.includes\(id\)\)\s*S\.quiz\s*=/, 'desk.mjs goStep must not wipe quiz state');

  const selfQuizStations = [
    'tools/lab/buoyancy/buoyancy.js',
    'tools/lab/friction-efficiency/friction.js',
    'tools/lab/heat/heat.js',
    'tools/lab/incline/incline.js',
    'tools/lab/lens/lens.js',
    'tools/lab/metal/metal.js',
    'tools/lab/mirror/mirror.js',
    'tools/lab/neutralization/neutral.js',
    'tools/lab/pressure/pressure.js',
    'tools/lab/pulley/pulley.js',
    'tools/lab/reflection-refraction/light.js',
    'tools/lab/solubility/solubility.js',
    'tools/lab/spring-friction/spring.js',
  ];
  for (const rel of selfQuizStations) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotMatch(src, /if\s*\(id\s*===\s*'quiz'\s*&&\s*!S\.done\.includes\('quiz'\)\)\s*S\.quiz\s*=/, `${rel}: goStep must not wipe quiz state`);
    assert.match(src, /if\s*\(foundShown\s*===\s*'quiz'\s*&&\s*!allDone\)/, `${rel}: must guard foundShown quiz completion`);
    assert.match(src, /補齊「\$\{firstUndone\.label\}」→/, `${rel}: renderTask must route incomplete quiz to firstUndone`);
    assert.match(src, /下一題 →/, `${rel}: talk() must restore mid-quiz next question button`);
  }

  const leverSrc = fs.readFileSync(path.join(ROOT, 'tools/lab/lever/lever.js'), 'utf8');
  assert.match(leverSrc, /if\s*\(foundShown\s*===\s*'challenge'\s*&&\s*!allGoalsDone\(\)\)/, 'lever.js must guard challenge completion');
  assert.match(leverSrc, /尚有未完成任務/, 'lever.js openFinish must reflect partial completion');
}

await testDeskRuntime();
testEnergyEvidenceAndContracts();
console.log('PASS lab completion gate, mid-quiz resume, 16-item evidence rendering, energy m/s readout, and XSS escaping');
