// 學習資源頁島嶼地圖：設定與頁面分區一致、插畫齊全，互動在 jsdom 中能進島、開清單、關閉。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {JSDOM,VirtualConsole} from 'jsdom';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const script=read('assets/islands/islands.js');
const page=read('ziyuan.html');
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name)};

// 只取設定：在沒有 #islands 的假環境執行，腳本設好 window.BHCS_ISLANDS 就結束。
const sandbox={window:{},document:{getElementById:()=>null,querySelector:()=>null,currentScript:null}};
vm.runInNewContext(script,sandbox);
const {islands,dock}=sandbox.window.BHCS_ISLANDS;
const sections=[...page.matchAll(/<section class="res-sec" id="([^"]+)">/g)].map(m=>m[1]);

test('every resource section belongs to an island, and every island points at real sections',()=>{
  const full=new Set();const any=new Set();
  for(const I of islands){
    for(const d of I.direct?[{secs:I.direct}]:I.ds){for(const s of d.secs){any.add(s);if(!d.stage)full.add(s);assert.ok(sections.includes(s),`${I.name} → ${s} exists`)}}
  }
  for(const s of sections)assert.ok(full.has(s),`${s} is shown in full on some island (add its id to assets/islands/islands.js)`);
  assert.equal(any.size,sections.length);
});
test('pins, hot areas and district labels stay inside their pictures',()=>{
  const inside=v=>v>=0&&v<=100;
  for(const o of [...islands,dock]){for(const k of ['d','p']){assert.ok(o.pin[k].every(inside),o.name+' pin '+k);assert.ok(o.hot[k].slice(0,2).every(inside),o.name+' hot '+k)}
    for(const d of o.ds||[])assert.ok(d.at.every(inside),o.name+' '+d.name);}
});
test('every illustration exists as WebP, day and night',()=>{
  const files=['map-desktop','map-phone',...islands.filter(I=>I.img).map(I=>I.img)].flatMap(n=>[n+'-day.webp',n+'-night.webp']);
  for(const f of files){const p=path.join(root,'assets/islands/art',f);assert.ok(fs.existsSync(p),f);const b=fs.readFileSync(p);assert.equal(b.subarray(8,12).toString(),'WEBP',f+' is WebP');assert.ok(b.length<400_000,f+' stays under 400 KB')}
});
test('the first-screen map pictures stay within 220 KB',()=>{
  for(const f of ['map-desktop-day.webp','map-phone-day.webp'])assert.ok(fs.statSync(path.join(root,'assets/islands/art',f)).size<=220*1024,f+' is at most 220 KB');
});
test('the page keeps crawlable text entrances and loads the map as separate files',()=>{
  assert.match(page,/<section class="isl" id="islands" aria-labelledby="isl-title">/);
  const noJs=page.match(/<ul class="isl-links"[\s\S]*?<\/ul>/)[0];
  for(const id of sections)assert.ok(noJs.includes(`<a href="#${id}">`),'subject text entrance to '+id+' without JavaScript');
  for(const name of ['01 國小島','02 國中島','03 高中島','04 升學燈塔'])assert.ok(noJs.includes(`<b>${name}</b>`),name);
  assert.ok(page.includes('<script src="assets/islands/islands.js?v=')&&page.includes('<link rel="stylesheet" href="assets/islands/islands.css?v='));
  const map=page.slice(page.indexOf('<section class="isl"'),page.indexOf('<section class="resource-finder"'));
  assert.ok(!/href="(?!#)/.test(map),'the map section adds no counted tool links');
});

// 互動：跑頁面原本的篩選程式，再跑島嶼程式。
const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(page,{url:'https://www.bhcs.com.tw/ziyuan.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
  beforeParse(w){w.matchMedia=q=>({matches:false,media:q,addEventListener(){},addListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};}});
const {window}=dom,{document}=window;
const tracked=[];window.bhcsTrack=(name,params)=>tracked.push([name,JSON.parse(JSON.stringify(params))]);
window.eval(script);
const flush=()=>new Promise(r=>setTimeout(r,120));
const pins=()=>[...document.querySelectorAll('#islands .isl-pin')];
const panelLinks=()=>document.querySelectorAll('.isl-panel .isl-pb li a').length;
await flush();
test('the map shows four islands and the dock without errors',()=>{
  assert.deepEqual(errors,[]);
  assert.equal(pins().length,5);
  assert.match(pins()[1].textContent,/國中島171 項/);
});
pins()[1].click();await flush();
test('entering 國中島 shows its five subject areas',()=>{
  assert.equal(window.location.hash,'#isl-jh');
  assert.deepEqual(pins().map(p=>p.querySelector('b').textContent),['數學村','遊戲廣場','英文港','自然森林','國文書院']);
});
pins()[0].click();await flush();
test('數學村 lists the 59 junior-high math generators by grade',()=>{
  assert.equal(window.location.hash,'#isl-jh-math');
  assert.deepEqual([...document.querySelectorAll('.isl-tabs button')].map(b=>b.textContent),['國一 17','國二 18','國三 24']);
  assert.equal(document.querySelectorAll('.isl-pb [data-g]:not([hidden]) li a').length,17);
  assert.equal(panelLinks(),59);
});
test('the open list is a modal dialog that keeps Tab inside and locks the page behind it',()=>{
  const panel=document.querySelector('.isl-panel');assert.equal(panel.getAttribute('aria-modal'),'true');
  assert.ok(document.documentElement.classList.contains('isl-lock'),'background scroll is locked');
  const f=[...panel.querySelectorAll('a[href],button')].filter(n=>!n.closest('[hidden]'));const first=f[0],last=f[f.length-1];
  last.focus();last.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));assert.equal(document.activeElement,first,'Tab on the last item wraps to the first');
  first.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));assert.equal(document.activeElement,last,'Shift+Tab on the first item wraps to the last');
});
document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));await flush();
test('Escape closes the list',()=>assert.equal(document.querySelector('.isl-panel'),null));
test('closing the list unlocks the page and returns to the island it came from',()=>{
  assert.ok(!document.documentElement.classList.contains('isl-lock'));assert.equal(window.location.hash,'#isl-jh');
  assert.equal(document.activeElement&&document.activeElement.getAttribute('data-d'),'math','focus returns to the 數學村 label');
});
pins()[0].click();await flush();
window.history.back();await flush();
test('the browser back button closes the list first and stays on the island',()=>{
  assert.equal(document.querySelector('.isl-panel'),null);assert.equal(window.location.hash,'#isl-jh');assert.equal(pins().length,5);
});
pins()[4].click();await flush();
test('國文書院 lists all eight resources including the new nine-reading page once',()=>{
  assert.equal(window.location.hash,'#isl-jh-chi');
  assert.equal(panelLinks(),8);
  assert.equal(document.querySelectorAll('.isl-pb li a[href="tools/chinese-reading.html"]').length,1);
});
document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));await flush();

document.querySelector('.isl-back').click();await flush();
pins()[3].click();await flush();
test('the lighthouse opens 會考 and 學測 with their sign-in notes',()=>{
  assert.equal(panelLinks(),2);
  assert.equal(document.querySelectorAll('.isl-panel .isl-note').length,2);
});
document.querySelector('.isl-panel .isl-x').click();
const field=document.getElementById('resource-search');field.value='透鏡';field.dispatchEvent(new window.Event('input',{bubbles:true}));await flush();await flush();
test('search results show on the map: only 國中島 keeps matches',()=>{
  const dims=pins().slice(0,4).map(p=>p.classList.contains('dim'));
  assert.deepEqual(dims,[true,false,true,true]);
  assert.match(pins()[1].textContent,/ \/ 171 項/);
});
test('while searching, the 第一次來？ dock and the featured picks are both hidden',()=>{
  assert.equal(pins().length,4,'dock pin hidden');
  assert.equal(document.querySelector('.res-picks').hidden,true,'featured picks hidden');
});
field.value='';field.dispatchEvent(new window.Event('input',{bubbles:true}));await flush();await flush();
test('clearing the search brings the dock and the featured picks back',()=>{
  assert.equal(pins().length,5);assert.equal(pins()[4].getAttribute('data-i'),'picks');
  assert.equal(document.querySelector('.res-picks').hidden,false);
});
// Every link in the list below must be reachable from some island (as a listed item or under 其他入口).
const reached=new Map();const grab=where=>{const p=document.querySelector('.isl-panel');if(p)for(const a of p.querySelectorAll('.isl-pb li a,.isl-more a')){const h=a.getAttribute('href');reached.set(h,[...(reached.get(h)||[]),where])}};
for(const id of pins().map(p=>p.getAttribute('data-i'))){
  pins().find(p=>p.getAttribute('data-i')===id).click();await flush();grab(id);
  for(const d of pins().map(p=>p.getAttribute('data-d')).filter(Boolean)){pins().find(p=>p.getAttribute('data-d')===d).click();await flush();grab(id+'-'+d);document.querySelector('.isl-panel .isl-x')?.click();await flush()}
  document.querySelector('.isl-panel .isl-x')?.click();const back=document.querySelector('.isl-back');if(!back.hidden){back.click();await flush()}
}
test('every link in the resource list can be reached from the islands',()=>{
  const missing=[...document.querySelectorAll('.res-sec a[href]')].map(a=>a.getAttribute('href')).filter(h=>!reached.has(h));
  assert.deepEqual(missing,[]);
});
// 2026-12-29: 舊的 VocabMaster 和自然拼讀入口從公開頁面拿掉，只留百宏英文。
test('百宏英文 is on 國小島, 國中島 and 高中島; the old entries are gone',()=>{
  assert.deepEqual(reached.get('https://www.bhcs.com.tw/english/'),['elem-eng','jh-eng','hs-eng']);
  for(const f of ['index.html','guoxiao.html','ziyuan.html'])assert.doesNotMatch(read(f),/github\.io\/(?:vocabmaster|bhcs-phonics)|VocabMaster/,f);
  assert.doesNotMatch(read('jiaoshi.html'),/bhcs-phonics/);assert.match(read('jiaoshi.html'),/github\.io\/vocabmaster\/"/,'teachers still add students in the old VocabMaster');
  assert.equal((read('index.html').match(/<a href="english\/"><span class="stage">/g)||[]).length,1,'one 百宏英文 entry on the home page');
  // 2027-01-02: 百宏靈獸老師入口和百宏英文一起放在首頁最上方（在主標題之前）。
  const home=read('index.html'),beasts='<a href="https://yenyu-bot.github.io/bhcs-system/beasts.html"><span class="stage">百宏靈獸</span>';
  assert.equal(home.split(beasts).length-1,1,'one 百宏靈獸 entry on the home page');
  assert.ok(home.indexOf('<a href="english/"><span class="stage">')<home.indexOf(beasts)&&home.indexOf(beasts)<home.indexOf('<h1'),'login entries sit above the headline');
});
test('百宏英文 is the first menu item on every page with the shared header',()=>{
  const pages=[...fs.readdirSync(root).filter(f=>f.endsWith('.html')),...fs.readdirSync(path.join(root,'wenzhang')).filter(f=>f.endsWith('.html')).map(f=>'wenzhang/'+f)].filter(f=>read(f).includes('<header class="masthead">'));
  assert.ok(pages.length>=20,String(pages.length));
  for(const f of pages){const first=read(f).match(/<nav class="nav"[^>]*>\s*<a href="([^"]+)"[^>]*>([^<]+)</);
    assert.equal(first[2],'百宏英文',f);assert.equal(path.join(path.dirname(f),first[1],'index.html'),'english/index.html',f);}
});
test('the map explains that cross-level items make the island totals add up to more than the total',()=>{
  const total=document.querySelectorAll('.res-sec .tpills > a, .res-sec .science-category li > a').length;
  assert.equal(document.getElementById('isl-count').textContent,`共 ${total} 項；跨學段教材會出現在多座島，各島項數加總會多於總數。`);
  const sum=pins().slice(0,4).reduce((n,p)=>n+Number(p.querySelector('em').textContent.match(/(\d+) 項/)[1]),0);
  assert.ok(sum>total,'island totals add up to more than the total because of shared items');
});
test('GA4: opening an island sends island_open with the island code only',()=>{
  assert.deepEqual(tracked.find(e=>e[0]==='island_open'),['island_open',{island:'jh'}]);
});
{window.addEventListener('click',e=>e.preventDefault(),true);
 const back=document.querySelector('.isl-back');if(!back.hidden){back.click();await flush()}
 pins().find(p=>p.getAttribute('data-i')==='jh').click();await flush();pins()[0].click();await flush();
 tracked.length=0;document.querySelector('.isl-panel .isl-pb li a').click();
 test('GA4: picking an item sends island_pick with the island and area codes only',()=>assert.deepEqual(tracked,[['island_pick',{island:'jh',area:'math'}]]));
 document.querySelector('.isl-panel .isl-x').click();}
tracked.length=0;
for(const [term,want] of [['透鏡','yes'],['不存在的教材測試','no'],['不存在的教材測試','skip']]){
  field.value=term;field.dispatchEvent(new window.Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,1700));
}
test('GA4: a search sends resource_search with has_result only, never the words, and not twice for the same words',()=>{
  assert.deepEqual(tracked,[['resource_search',{has_result:'yes'}],['resource_search',{has_result:'no'}]]);
  assert.ok(!JSON.stringify(tracked).includes('透鏡'));
});
field.value='';field.dispatchEvent(new window.Event('input',{bubbles:true}));await flush();
{const back=document.querySelector('.isl-back');if(!back.hidden){back.click();await flush()}}
test('night pictures are only added after switching to night',()=>{
  const st=document.querySelector('#islands .isl-stage');
  assert.equal(st.querySelectorAll('.isl-n').length,0,'no night picture on the day map');
  document.querySelector('#islands .isl-dn').click();
  assert.equal(st.querySelectorAll('picture.isl-n').length,1,'night map added');
  assert.match(st.querySelector('picture.isl-n img').getAttribute('src'),/map-desktop-night\.webp$/);
});
pins().find(p=>p.getAttribute('data-i')==='hs').click();await flush();
test('an island opened at night comes with its night picture',()=>{
  assert.match(document.querySelector('#islands .isl-stage img.isl-n').getAttribute('src'),/island-hs-night\.webp$/);
});
document.querySelector('#islands .isl-dn').click();document.querySelector('.isl-back').click();await flush();
test('no runtime errors',()=>assert.deepEqual(errors,[]));
console.log(`islands: ${checks} checks passed`);
