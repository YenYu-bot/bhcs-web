// Regression tests for P0-M2:
// 1. All 10 g*-drills.html engines block silent stale-paper printing when settings change
//    until confirmed or regenerated, and clear stale state after generate() / generateMix().
// 2. Per-unit shortfall is reported on-page in split-by-unit mode (tested on g3 limited pool).
// 3. g11-drills.html feature parity: 學用版＋解答頁 (key + .anskey + data-nosnippet),
//    4-semester grouped topic nav linked to g10-drills.html, smart 答：/原式＝ label, syncLimits.
// 4. All 10 engines inject mobile/short-viewport unstick rule, aria-live on #status/#total,
//    and ← 出題器總覽 header link; g7/g8 meta descriptions no longer copy g6; signed-numbers.html
//    redirects straight to math/g7-drills.html?topic=signed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const engines = [
  ['g2', 'numbers'],
  ['g3', 'timestables'],
  ['g4', 'bignum'],
  ['g6', 'arithmetic'],
  ['g6x', 'xsolid'],
  ['g7', 'signed'],
  ['g8', 'mulformula'],
  ['g9', 'ratio3'],
  ['g10', 'line'],
  ['g11', 'probability']
];

function mount(grade, topic) {
  const html = fs.readFileSync(new URL(`../../tools/math/${grade}-drills.html`, import.meta.url), 'utf8');
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message));
  let prints = 0, confirms = 0, confirmReturn = false;
  const dom = new JSDOM(html, {
    url: `https://www.bhcs.com.tw/tools/math/${grade}-drills.html?topic=${topic}`,
    runScripts: 'dangerously',
    virtualConsole: vc,
    beforeParse(w) {
      w.print = () => { prints++; };
      w.confirm = () => { confirms++; return confirmReturn; };
      w.matchMedia = media => ({ media, matches: false, addEventListener() {}, removeEventListener() {} });
    }
  });
  assert.deepEqual(errors, [], `${grade}: runtime errors on mount`);
  return {
    dom,
    doc: dom.window.document,
    get prints() { return prints; },
    get confirms() { return confirms; },
    setConfirm(v) { confirmReturn = v; }
  };
}

for (const [grade, topic] of engines) {
  const ctx = mount(grade, topic);
  const { doc } = ctx;
  try {
    // 1. Fresh paper prints directly without confirm
    assert.equal(doc.querySelector('#status').dataset.stale, '0', `${grade}: fresh status not stale`);
    assert.equal(doc.querySelector('#print').dataset.stale, '0', `${grade}: fresh print not stale`);
    doc.querySelector('#print').click();
    assert.equal(ctx.prints, 1, `${grade}: fresh paper prints immediately`);
    assert.equal(ctx.confirms, 0, `${grade}: fresh paper does not ask confirm`);

    // 2. Changing difficulty marks stale; print asks confirm and cancels when declined
    const targetLevel = doc.querySelector('button.level[data-level="basic"]');
    targetLevel.click();
    assert.equal(doc.querySelector('#status').dataset.stale, '1', `${grade}: stale after level change`);
    assert.equal(doc.querySelector('#print').dataset.stale, '1', `${grade}: print marked stale`);
    ctx.setConfirm(false);
    doc.querySelector('#print').click();
    assert.equal(ctx.confirms, 1, `${grade}: stale print prompts confirm`);
    assert.equal(ctx.prints, 1, `${grade}: cancelling stale confirm blocks print`);

    // 3. Confirming stale print explicitly allows reprinting the visible sheet
    ctx.setConfirm(true);
    doc.querySelector('#print').click();
    assert.equal(ctx.confirms, 2, `${grade}: second stale click confirms`);
    assert.equal(ctx.prints, 2, `${grade}: explicit confirm prints visible sheet`);

    // 4. Regenerating clears stale state and restores direct printing
    doc.querySelector('#generate').click();
    assert.equal(doc.querySelector('#status').dataset.stale, '0', `${grade}: generate clears stale`);
    doc.querySelector('#print').click();
    assert.equal(ctx.confirms, 2, `${grade}: regenerated sheet prints without confirm`);
    assert.equal(ctx.prints, 3, `${grade}: regenerated sheet prints`);

    // 5. Accessibility, overview link, and mobile/short-viewport unstick rule
    assert.equal(doc.querySelector('#status').getAttribute('role'), 'status', `${grade}: #status role`);
    assert.equal(doc.querySelector('#status').getAttribute('aria-live'), 'polite', `${grade}: #status aria-live`);
    assert.equal(doc.querySelector('#total').getAttribute('aria-live'), 'polite', `${grade}: #total aria-live`);
    const overview = doc.querySelector('a.back[href="./"]');
    assert.ok(overview && overview.textContent.includes('出題器總覽'), `${grade}: overview back link`);
    const css = [...doc.querySelectorAll('style')].map(s => s.textContent).join('\n');
    assert.match(css, /@media screen and \(max-width:720px\),screen and \(max-height:700px\)\{\.panel\{position:static\}\}/, `${grade}: mobile panel unstick rule`);

    // 6. All 10 engines (including g11) support 學用版＋解答頁
    const ver = doc.querySelector('#version');
    assert.ok(ver.querySelector('option[value="key"]'), `${grade}: key option present`);
    ver.value = 'key';
    ver.dispatchEvent(new ctx.dom.window.Event('change', { bubbles: true }));
    const anskey = doc.querySelector('.anskey');
    assert.ok(anskey, `${grade}: .anskey rendered`);
    assert.ok(anskey.querySelector('span[data-nosnippet]'), `${grade}: .anskey answers have data-nosnippet`);
  } finally {
    ctx.dom.window.close();
  }
}

// Per-unit shortfall on g3 finite pool (tables=[9], basic, twodigit asking 10 -> 4/10)
{
  const ctx = mount('g3', 'timestables');
  const { doc } = ctx;
  try {
    doc.querySelector('button.level[data-level="basic"]').click();
    for (const cb of doc.querySelectorAll('[data-table]')) {
      cb.checked = cb.dataset.table === '9';
      cb.dispatchEvent(new ctx.dom.window.Event('change', { bubbles: true }));
    }
    for (const cb of doc.querySelectorAll('.unit-check')) {
      cb.checked = cb.dataset.unit === 'twodigit';
      cb.dispatchEvent(new ctx.dom.window.Event('change', { bubbles: true }));
    }
    const cnt = doc.querySelector('[data-count="twodigit"]');
    cnt.max = '40';
    cnt.value = '10';
    doc.querySelector('#generate').click();
    assert.match(doc.querySelector('#status').textContent, /題目不足（已出／要求）：二位數 × 一位數心算 4／10/, 'g3 finite bank reports per-unit shortfall');
  } finally {
    ctx.dom.window.close();
  }
}

// g11-specific parity checks: 4-semester grouped nav, smart 答： label, syncLimits bank note
{
  const ctx = mount('g11', 'probability');
  const { doc } = ctx;
  try {
    const groups = [...doc.querySelectorAll('#topicSel optgroup')].map(g => g.label);
    assert.deepEqual(groups, ['高一上・第一冊', '高一下・第二冊', '高二上・第三冊 A', '高二下・第四冊 A'], 'g11 grouped 4-semester nav');
    assert.ok(doc.querySelector('#topicSel option[value="g10-drills.html?topic=line"]'), 'g11 nav links to g10');
    const works = [...doc.querySelectorAll('.prob .work')].map(el => el.childNodes[0].textContent);
    assert.ok(works.length > 0 && works.every(t => t === '答：'), `g11 probability should use 答： instead of 原式＝, got: ${works.slice(0, 3)}`);
    assert.ok(doc.querySelector('[data-bank]'), 'g11 renders bank-note containers for syncLimits');
  } finally {
    ctx.dom.window.close();
  }
}

// g7 & g8 meta descriptions + tools/signed-numbers.html direct redirect
{
  const g7 = fs.readFileSync(new URL('../../tools/math/g7-drills.html', import.meta.url), 'utf8');
  const g8 = fs.readFileSync(new URL('../../tools/math/g8-drills.html', import.meta.url), 'utf8');
  assert.doesNotMatch(g7, /六個主題一頁切換/, 'g7 meta description updated');
  assert.doesNotMatch(g8, /六個主題一頁切換/, 'g8 meta description updated');
  const signed = fs.readFileSync(new URL('../../tools/signed-numbers.html', import.meta.url), 'utf8');
  assert.match(signed, /url=math\/g7-drills\.html\?topic=signed/, 'signed-numbers redirects straight to g7-drills?topic=signed');
}

console.log(JSON.stringify({ test: 'p0-m2-ui-and-print', engines: engines.length, passed: true }));
