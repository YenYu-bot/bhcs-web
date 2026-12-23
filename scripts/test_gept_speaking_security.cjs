'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const htmlPath = path.join(__dirname, '../tools/gept-speaking.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];

const ALLOWED_URL = 'https://script.google.com/macros/s/AKfycbzFOHfIic9mrBdJEw69B5IINKacgAlr7Ivxk9p1qIHfAR-RDeQUXN8508vn85RxmoD9zw/exec';

assert.ok(script.includes('更新 Apps Script 請用編輯既有部署，新增部署會改變網址'), 'required deployment comment present');

const listeners = {};
const iframes = [];
const fakeDoc = {
  querySelector(sel) {
    if (sel === '#bridge') {
      return { appendChild(el) { iframes.push(el); } };
    }
    return { innerHTML: '', textContent: '', value: '' };
  },
  createElement(tag) {
    const cw = { tag };
    cw.parent = null;
    return {
      tagName: tag.toUpperCase(),
      style: {},
      contentWindow: cw,
      removed: false,
      remove() { this.removed = true; }
    };
  },
  body: { appendChild() {} }
};

const ctx = {
  URL,
  URLSearchParams,
  location: { search: '' },
  document: fakeDoc,
  window: null,
  addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  alert() {},
  confirm: () => true,
  console
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(script, ctx);

// 1. Allowlist constants
assert.deepEqual([...vm.runInContext('ALLOWED_API_URLS', ctx)], [ALLOWED_URL]);
assert.deepEqual([...vm.runInContext('ALLOWED_RETURN_HOSTS', ctx)], ['www.bhcs.com.tw']);

// 2. validApiUrl
assert.equal(ctx.validApiUrl(ALLOWED_URL), true);
assert.equal(ctx.validApiUrl('https://script.google.com/macros/s/OTHER_DEPLOYMENT_ID/exec'), false);
assert.equal(ctx.validApiUrl(ALLOWED_URL + '?extra=1'), false);
assert.equal(ctx.validApiUrl(ALLOWED_URL + '#frag'), false);
assert.equal(ctx.validApiUrl('http://script.google.com/macros/s/AKfycbzFOHfIic9mrBdJEw69B5IINKacgAlr7Ivxk9p1qIHfAR-RDeQUXN8508vn85RxmoD9zw/exec'), false);
assert.equal(ctx.validApiUrl('https://user:pass@script.google.com/macros/s/AKfycbzFOHfIic9mrBdJEw69B5IINKacgAlr7Ivxk9p1qIHfAR-RDeQUXN8508vn85RxmoD9zw/exec'), false);
assert.equal(ctx.validApiUrl('javascript:alert(1)'), false);

// 3. validReturnUrl
assert.equal(ctx.validReturnUrl(ALLOWED_URL), true);
assert.equal(ctx.validReturnUrl(ALLOWED_URL + '?tab=home'), true);
assert.equal(ctx.validReturnUrl('https://www.bhcs.com.tw/ziyuan.html'), true);
assert.equal(ctx.validReturnUrl('https://www.bhcs.com.tw/'), true);
assert.equal(ctx.validReturnUrl('https://script.google.com/macros/s/OTHER_DEPLOYMENT_ID/exec'), false);
assert.equal(ctx.validReturnUrl('https://bhcs.com.tw/ziyuan.html'), false);
assert.equal(ctx.validReturnUrl('http://www.bhcs.com.tw/ziyuan.html'), false);
assert.equal(ctx.validReturnUrl('https://evil.example/phish'), false);
assert.equal(ctx.validReturnUrl('javascript:alert(1)'), false);

// 4. trustedBridgeOrigin
assert.equal(ctx.trustedBridgeOrigin('https://script.google.com'), true);
assert.equal(ctx.trustedBridgeOrigin('https://script.googleusercontent.com'), true);
assert.equal(ctx.trustedBridgeOrigin('https://n-abc-script.googleusercontent.com'), true);
assert.equal(ctx.trustedBridgeOrigin('http://script.google.com'), false);
assert.equal(ctx.trustedBridgeOrigin('https://script.google.com.evil.example'), false);
assert.equal(ctx.trustedBridgeOrigin('null'), false);

// 5. message event verifies e.source belongs to the iframe created by bridgeRequest
(async () => {
  const dispatch = ev => (listeners.message || []).forEach(fn => fn(ev));

  // Direct iframe source: spoofed source must be ignored; real iframe source resolves
  const p1 = ctx.bridgeRequest(ALLOWED_URL + '?api=speaking-data&set=1', 'speaking-data', 5000);
  const f1 = iframes[iframes.length - 1];
  const ch1 = new URL(f1.src).searchParams.get('channel');
  f1.contentWindow.parent = ctx.window;

  const spoofWin = { parent: ctx.window };
  let resolved1 = false;
  p1.then(() => { resolved1 = true; });
  dispatch({ origin: 'https://script.googleusercontent.com', source: spoofWin, data: { channel: ch1, ok: true, apiToken: 'spoof' } });
  await new Promise(r => setTimeout(r, 20));
  assert.equal(resolved1, false, 'spoofed e.source must not resolve pending request');
  assert.equal(f1.removed, false, 'spoofed e.source must not remove bridge iframe');

  dispatch({ origin: 'https://script.googleusercontent.com', source: f1.contentWindow, data: { channel: ch1, ok: true, apiToken: 'real-direct' } });
  const r1 = await p1;
  assert.equal(r1.apiToken, 'real-direct');

  // Nested Apps Script HtmlService child frame inside our bridge iframe must also be accepted
  const p2 = ctx.bridgeRequest(ALLOWED_URL + '?api=speaking-data&set=2', 'speaking-data', 5000);
  const f2 = iframes[iframes.length - 1];
  const ch2 = new URL(f2.src).searchParams.get('channel');
  f2.contentWindow.parent = ctx.window;
  const nestedUserFrame = { parent: { parent: f2.contentWindow } };
  dispatch({ origin: 'https://n-abc-script.googleusercontent.com', source: nestedUserFrame, data: { channel: ch2, ok: true, apiToken: 'real-nested' } });
  const r2 = await p2;
  assert.equal(r2.apiToken, 'real-nested');

  console.log('PASS gept-speaking security checks (API/return allowlist, bridge origin, iframe e.source)');
})().catch(err => { console.error(err); process.exit(1); });
