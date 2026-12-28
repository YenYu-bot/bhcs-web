/* Resource-entry disclosures: DOM behavior, not external-app/backend verification. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const source=fs.readFileSync(process.env.RESOURCE_DISCLOSURE_PAGE||path.join(__dirname,'../ziyuan.html'),'utf8');
const selector='.res-sec .tpills>a,.res-sec .science-category li>a';
const original=new JSDOM(source).window.document;
const links=[...original.querySelectorAll(selector)];
const contracts=[
 ['gept-entry-note','AKfycbzFOHfIic9mrBdJEw69B5IINKacgAlr7Ivxk9p1qIHfAR-RDeQUXN8508vn85RxmoD9zw',['姓名必填','班級選填','麥克風','交卷時會上傳錄音供老師評閱']],
 ['vocab-entry-note','https://yenyu-bot.github.io/vocabmaster/',['帳號登入','練習進度與積分','請洽老師']],
 ['baihong-english-entry-note','https://yenyu-bot.github.io/vocabmaster/english.html',['百宏學生','帳號登入','學號','請洽老師']],
 ['phonics-entry-note','https://yenyu-bot.github.io/bhcs-phonics/',['不用登入','不會上傳','錄的聲音只存在那台電腦']],
 ['cap-entry-note','AKfycby3GGiT4EzfyhmUBirNQSTrM3Cgnj24pSm21iqfDgD4AbuJ4J0ZhE2M0miKjVPl7ugBwg',['姓名','班級','系統公告','老師覆核','閱讀與聽力']],
 ['gsat-entry-note','AKfycbxi11grwSKRsF7KwjoCRkE6b6t05K1n1gWcU2Pvyt3-AquVmLezYRqY31MEI_3V3wzx',['姓名','班級','系統公告','非選擇題','老師評閱']]
];
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name)};
test('metadata and visible prose avoid blanket anonymous/no-data claims',()=>{
 for(const text of [original.querySelector('meta[name="description"]').content,original.querySelector('meta[property="og:description"]').content,original.querySelector('.hero .lede').textContent,original.querySelector('.resource-finder .lead').textContent]){
  assert.doesNotMatch(text,/不需(?:要)?註冊|不用留資料|不收集資料/);
  assert.match(text,/登入/);
 }
 for(const meta of original.querySelectorAll('script[type="application/ld+json"]'))assert.doesNotMatch(meta.textContent,/不需(?:要)?註冊|不用留資料/);
});
test('every external entry has visible, adjacent and accessible disclosure without JS',()=>{
 const external=links.filter(a=>/^https?:/.test(a.getAttribute('href')));assert.equal(external.length,contracts.length);
 for(const [id,key,words] of contracts){
  const a=external.find(a=>key.startsWith('https:')?a.getAttribute('href')===key:a.href.includes(key));assert.ok(a,key);assert.equal(a.getAttribute('aria-describedby'),id);
  const note=original.getElementById(id);assert.ok(note);assert.equal(a.nextElementSibling,note);assert.ok(note.classList.contains('resource-entry-note'));assert.equal(note.hidden,false);assert.equal(note.getAttribute('aria-hidden'),null);
  for(const word of words)assert.ok(note.textContent.includes(word),`${id}: ${word}`);
  assert.match(note.textContent,/保存期限、查閱與刪除方式請洽櫃檯 04-2232-0448/,`${id}: policy contact`);
  assert.equal(note.querySelectorAll('a').length,0,'disclosures must not add counted entries');
  assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener');
 }
});
test('readiness and grading limitations are not replaced by unsupported availability claims',()=>{
 const cap=links.find(a=>a.getAttribute('aria-describedby')==='cap-entry-note');assert.match(cap.textContent,/可用年份見系統公告/);assert.doesNotMatch(cap.title,/近六年|答完即時|全部.*可用/);
 assert.doesNotMatch(original.getElementById('cap-entry-note').textContent,/110.*(?:不能|不可|尚未)/);
 assert.match(original.querySelector('#res-exam .lead').textContent,/自動評分限系統支援的題型/);
 assert.match(original.querySelector('#res-exam .lead').textContent,/部分結果需老師評閱/);
});
test('counts remain derived from resource links',()=>{
 assert.equal(new Set(links.map(a=>a.getAttribute('href'))).size,links.length);
 assert.equal(Number(original.querySelector('.resource-finder .lead').textContent.match(/目前共 (\d+) 項/)[1]),links.length);
 for(const section of original.querySelectorAll('.res-sec'))assert.equal(Number(section.querySelector('.count').textContent.match(/\d+/)[0]),section.querySelectorAll('.tpills>a,.science-category li>a').length);
});
const errors=[];const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(source,{url:'https://www.bhcs.com.tw/ziyuan.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole,beforeParse(w){w.HTMLElement.prototype.scrollIntoView=()=>{};}});
const document=dom.window.document;
const search=term=>{const field=document.getElementById('resource-search');field.value=term;field.dispatchEvent(new dom.window.Event('input',{bubbles:true}));};
test('finder initializes without runtime error and preserves all entry destinations',()=>{
 assert.deepEqual(errors,[]);assert.ok(document.documentElement.classList.contains('res-js'));
 assert.deepEqual([...document.querySelectorAll(selector)].map(a=>a.getAttribute('href')),links.map(a=>a.getAttribute('href')));
 assert.match(document.querySelector('.resource-filter-status').textContent,new RegExp('共 '+links.length+' 項'));
});
test('featured CAP entry retains visible disclosure text',()=>{
 const cap=document.querySelector('.res-pick[href*="AKfycby3GGiT4"]');assert.ok(cap);assert.match(cap.querySelector('b').textContent,/可用年份見系統公告/);
 assert.equal(cap.querySelector('.res-pick-note').textContent,document.getElementById('cap-entry-note').textContent);
 assert.match(cap.textContent,/姓名.*班級/);assert.match(cap.textContent,/老師覆核/);
});
test('search hides an entry and its own disclosure together, including shared English row',()=>{
 search('VocabMaster');const vocab=document.getElementById('vocab-entry-note'),gept=document.getElementById('gept-entry-note');
 assert.equal(vocab.classList.contains('resource-hidden'),false);assert.equal(gept.classList.contains('resource-hidden'),true);
 assert.match(document.querySelector('.resource-filter-status').textContent,/符合 1 項/);
 search('姓名必填');assert.equal(gept.classList.contains('resource-hidden'),false);assert.equal(vocab.classList.contains('resource-hidden'),true);
 search('不存在的教材zz');assert.match(document.querySelector('.resource-filter-status').textContent,/找不到/);
 search('');for(const [id]of contracts)assert.equal(document.getElementById(id).classList.contains('resource-hidden'),false);
 assert.match(document.querySelector('.resource-filter-status').textContent,new RegExp('共 '+links.length+' 項'));
});
test('stage/type filters preserve disclosure visibility and recover after clearing',()=>{
 const click=(group,val)=>document.querySelector(`${group} button[data-val="${val}"]`).click();
 click('.res-stages','國中');click('.res-types','quiz');
 assert.equal(document.getElementById('gept-entry-note').closest('.res-sec').classList.contains('resource-hidden'),false);
 assert.equal(document.getElementById('cap-entry-note').closest('.res-sec').classList.contains('resource-hidden'),true);
 click('.res-stages','升學');assert.equal(document.getElementById('cap-entry-note').closest('.res-sec').classList.contains('resource-hidden'),false);
 click('.res-stages','全部');click('.res-types','all');assert.equal(document.querySelector('.res-picks').hidden,false);
});
test('disclosure CSS wraps within pills and featured cards',()=>{
 assert.match(source,/\.resource-entry-note\{[^}]*flex:1 0 100%[^}]*min-width:0[^}]*overflow-wrap:anywhere/);
 assert.match(source,/\.res-pick \.res-pick-note\{[^}]*display:block[^}]*overflow-wrap:anywhere/);
});
test('both games are discoverable without duplicating links or classifying PK as Chinese',()=>{
 const click=(group,val)=>document.querySelector(`${group} button[data-val="${val}"]`).click();
 const select=(name,value)=>{const field=document.querySelector(`select[aria-label="${name}"]`);field.value=value;field.dispatchEvent(new dom.window.Event('change',{bubbles:true}));};
 const chinese=document.querySelector('a[href="tools/chinese-game.html"]');
 const pk=document.querySelector('a[href="game/"]');
 const visible=a=>!a.closest('.resource-hidden,[hidden]');
 const verify=(cn,p)=>assert.deepEqual([visible(chinese),visible(pk)],[cn,p]);
 click('.res-stages','國小');click('.res-types','lab');verify(true,true);
 select('年級','g7');click('.res-stages','國中');verify(true,true);
 select('科目','英文');verify(false,true);
 select('科目','國文');verify(true,false);
 select('科目','自然');verify(false,true);
 select('科目','數學');verify(false,true);
 select('科目','all');click('.res-types','print');verify(false,false);
 click('.res-types','all');click('.res-stages','全部');select('年級','all');
 search('搶答');verify(false,true);
 search('');assert.match(document.querySelector('.resource-filter-status').textContent,new RegExp('共 '+links.length+' 項'));
 assert.equal(document.querySelectorAll('a[href="tools/chinese-game.html"],a[href="game/"]').length,2);
});
test('Chinese search aliases distinguish worksheets, reading and solo game',()=>{
 const rows=[...document.querySelectorAll('#res-chinese .tpills>a')];
 const worksheets=rows.filter(a=>a.getAttribute('href').startsWith('tools/chinese.html?'));
 const solo=rows.filter(a=>a.getAttribute('href')==='tools/chinese-game.html');
 const reading=rows.filter(a=>a.getAttribute('href')==='tools/chinese-reading.html');
 const find=q=>{search(q);return rows.filter(a=>!a.closest('.resource-hidden,[hidden]'));};
 assert.equal(worksheets.length,6);assert.equal(solo.length,1);assert.equal(reading.length,1);
 for(const q of ['國小國文','小學國文','國文闖關','闖關']) assert.deepEqual(find(q),solo,q);
 assert.deepEqual(find('國文練習卷'),worksheets);
 assert.deepEqual(find('國文閱讀測驗'),reading);
 assert.deepEqual(find('國中國文'),rows);
 search('');
});
test('cross-grade entries, printable English and searchable natural science catalog',()=>{
 const select=(name,value)=>{const f=document.querySelector(`select[aria-label="${name}"]`);f.value=value;f.dispatchEvent(new dom.window.Event('change',{bubbles:true}));};
 const visible=a=>a&&!a.closest('.resource-hidden,[hidden]');
 document.querySelector('.res-filter-toggle').click();select('年級','g3');select('科目','自然');
 assert.ok(visible(document.querySelector('#res-elem-science a[href="tools/mini-lab/"]')));
 select('年級','g7');select('科目','國文');
 assert.ok(visible(document.querySelector('#res-chinese a[href^="tools/chinese.html"]')));
 select('科目','英文');document.querySelector('.res-types [data-val="print"]').click();search('現在簡單式');
 assert.ok(visible(document.querySelector('#res-english a[href="tools/english-grammar.html?topic=simple"]')));
 document.querySelector('.res-clear').click();assert.equal(document.querySelector('#resource-search').value,'');
 assert.equal(document.querySelector('.res-filter-toggle').getAttribute('aria-expanded'),'false');
 search('自然實驗');assert.ok(visible(document.getElementById('resource-science-shortcuts')));
 assert.doesNotMatch(document.getElementById('resource-filter-status').textContent,/找不到/);
 assert.equal(dom.window.history.state.bhcsResources.query,'自然實驗');
 assert.equal(dom.window.history.length,1,'typing does not add history entries');
});
test('nine-reading resource is a single printable junior high entry and preserves game links',()=>{
 const section=document.querySelector('#res-chinese');
 const rows=[...section.querySelectorAll('.tpills>a')];
 const reading=rows.find(a=>a.getAttribute('href')==='tools/chinese-reading.html');
 assert.equal(rows.length,8);
 assert.equal(reading?.dataset.type,'print');
 assert.equal(reading?.dataset.grades,'g7 g8 g9 jh');
 search('閱讀理解');
 assert.deepEqual(rows.filter(a=>!a.closest('.resource-hidden,[hidden]')),[reading]);
 search('');
 const page=fs.readFileSync(path.join(__dirname,'../tools/chinese-reading.html'),'utf8');
 const trial=new JSDOM(page,{runScripts:'dangerously'});
 const d=trial.window.document;
 assert.match(d.querySelector('meta[name="robots"]').content,/noindex/);
 assert.equal(d.querySelectorAll('.sheet').length,9);
 const key=[];
 for(const sheet of d.querySelectorAll('.sheet')){
  assert.equal(sheet.querySelectorAll('.questions>li').length,4);
  assert.equal(sheet.querySelectorAll('.questions .options').length,3);
  for(const options of sheet.querySelectorAll('.options'))assert.equal(options.children.length,3);
  assert.equal(sheet.querySelectorAll('.questions .lines').length,1);
  assert.ok(sheet.querySelector('.lesson[data-nosnippet]'));
  assert.equal(trial.window.getComputedStyle(sheet.querySelector('.lesson')).display,'none');
  key.push([...sheet.querySelectorAll('.lesson ol>li')].slice(0,3).map(li=>li.textContent[0]).join(''));
 }
 assert.deepEqual(key,['ACB','BAB','CCA','BAC','ABC','CBA','ACC','ABA','BCB']);
 assert.deepEqual([...d.querySelectorAll('.contents a')].map(a=>a.hash),[...d.querySelectorAll('.sheet')].map(a=>'#'+a.id));
 const teacher=d.querySelector('input[value="teacher"]');teacher.click();
 assert.equal(d.querySelector('#teacher').checked,true);
 assert.equal(d.querySelectorAll('#teacher:checked~main .lesson').length,9);
 d.querySelector('input[value="student"]').click();
 assert.equal(d.querySelector('#teacher').checked,false);
 assert.equal(d.querySelectorAll('#teacher:checked~main .lesson').length,0);
 trial.window.close();
});
dom.window.close();console.log(`Resource disclosure checks: ${checks} passed (DOM/static, not browser layout or external backend).`);
