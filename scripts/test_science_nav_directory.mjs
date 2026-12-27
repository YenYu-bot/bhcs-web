// 回歸測試：驗證自然總覽 52 張卡片皆對應有效圖示與任務說明、data-lab 無尾端連字號，
// 以及 49 座實驗桌與三座獨立實驗站皆保留小螢幕可見的返回自然實驗總覽連結。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1) All 52 cards in tools/science/index.html resolve in STATION to an existing icon and non-empty mission
const html = read('tools/science/index.html');
const dirJs = read('assets/researcher-marble-directory.js');
const icons = new Set(fs.readdirSync(path.join(ROOT, 'assets/science/icons')));
const m = dirJs.match(/const STATION=(\{[\s\S]*?\});/);
assert.ok(m, 'STATION map must exist in assets/researcher-marble-directory.js');
const STATION = vm.runInNewContext(`(${m[1]})`);

const links = [...html.matchAll(/<a class="open" href="([^"]+)"[^>]*data-lab="([^"]+)"/g)];
assert.equal(links.length, 52, 'tools/science/index.html must contain all 52 resource cards');

for (const [, href, lab] of links) {
  assert.ok(!lab.endsWith('-'), `data-lab must not end with trailing hyphen: ${lab}`);
  const key = href.replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');
  const st = STATION[key];
  assert.ok(st, `STATION must contain key "${key}" (href=${href})`);
  assert.ok(typeof st[1] === 'string' && st[1].trim().length >= 8, `STATION["${key}"] must have non-empty mission text`);
  if (st[0]) {
    assert.ok(icons.has(`icon-${st[0]}.webp`), `STATION["${key}"] icon icon-${st[0]}.webp must exist on disk`);
  } else {
    assert.equal(key, 'mini-lab', 'only mini-lab may intentionally use subject fallback icon');
  }
}

// 2) Mobile/tablet <=1180px must NOT hide .lab-brand back-to-directory link
for (const cssRel of ['tools/lab/shared/station.css', 'tools/lab/lever/lever.css']) {
  const css = read(cssRel);
  assert.doesNotMatch(css, /\.lab-brand\s*\{\s*display\s*:\s*none/, `${cssRel} must not hide .lab-brand on mobile/tablet`);
}

// 3) Standalone labs retain direct link back to ../science/
for (const rel of ['tools/mini-lab/index.html', 'tools/mini-lab/lab-safety.html', 'tools/frog-dissection/index.html']) {
  const doc = read(rel);
  assert.match(doc, /href="\.\.\/science\/"/, `${rel} must include a back link to ../science/`);
}

console.log(`PASS 52 science directory cards (icons, missions, clean data-lab) and mobile/standalone back navigation`);
