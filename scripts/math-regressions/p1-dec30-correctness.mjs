import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM, VirtualConsole} from 'jsdom';
import {load} from './helper.mjs';

// The explicit finite banks have 6 / 9-5-10 valid distinct identities, not
// random retry budgets. Exercise the exact previously failing seed + dozens more.
for(const seed of [1,277,...Array.from({length:48},(_,i)=>i+301)]){
 const api=load('g10','multiplication',seed);
 for(const level of ['basic','advanced','challenge']){
  const ctx={level,modes:['integer'],mixed:false};
  for(const id of ['cubefactor','chain']){
   const u=api.CFG.units.find(u=>u.id===id),size=typeof u.bankSize==='function'?u.bankSize(ctx):u.bankSize,seen=new Set,ids=new Set;
   for(let i=0;i<size;i++){
    const q=api.safeQuestion(u,ctx,seen);assert.ok(q,`false shortfall seed=${seed} ${level}/${id} #${i}`);assert.equal(q.verify(),true);ids.add(q.sig);
   }
   assert.equal(ids.size,size);assert.equal(api.safeQuestion(u,ctx,seen),null);
  }
 }
}
const read=file=>fs.readFileSync(new URL('../../tools/math/'+file,import.meta.url),'utf8');
function makeDOM(file,query,seedStart=277){
 let seed=seedStart;const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(read(file),{url:'https://www.bhcs.com.tw/tools/math/'+file+query,runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
  w.print=()=>{};w.matchMedia=media=>({media,matches:false,addEventListener(){},removeEventListener(){}});w.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 }});
 assert.deepEqual(errors,[]);return dom;
}
function only(d,id){for(const c of d.querySelectorAll('input[data-unit]')){c.checked=c.dataset.unit===id;c.dispatchEvent(new d.defaultView.Event('change',{bubbles:true}));}}
function set(d,selector,value,event='input'){const e=d.querySelector(selector);assert.ok(e,selector);e.value=String(value);e.dispatchEvent(new d.defaultView.Event(event,{bubbles:true}));}
{
 const dom=makeDOM('g10-drills.html','?topic=multiplication'),d=dom.window.document;
 d.querySelector('button[data-level="challenge"]').click();only(d,'chain');set(d,'input[data-count="chain"]',10);d.querySelector('#generate').click();
 assert.equal(d.querySelectorAll('.prob').length,10);assert.doesNotMatch(d.querySelector('#status').textContent,/不足/);
 const qs=[...d.querySelectorAll('.expr')].map(x=>x.innerHTML);
 set(d,'#version','teacher','change');assert.deepEqual([...d.querySelectorAll('.expr')].map(x=>x.innerHTML),qs);
 assert.equal(d.querySelectorAll('.ans').length,10);
 d.querySelector('button[data-flow="mix"]').click();set(d,'#flowTotal',10);d.querySelector('#generate').click();assert.equal(d.querySelectorAll('.prob').length,10);
 set(d,'#flowTotal',11);d.querySelector('#generate').click();assert.equal(d.querySelectorAll('.prob').length,10);assert.match(d.querySelector('#status').textContent,/少出 1 題/);
 dom.window.close();
}
{
 const dom=makeDOM('g7-drills.html','?topic=function'),d=dom.window.document;
 const chosen=()=>[...d.querySelectorAll('[data-unit]:checked')].map(x=>x.dataset.unit);
 for(const level of ['basic','advanced','challenge']){
  d.querySelector('button[data-level="'+level+'"]').click();const initial=chosen();
  for(const n of [1,2,3]){d.querySelector('[data-each="'+n+'"]').click();assert.deepEqual(chosen(),initial);for(const id of initial)assert.equal(d.querySelector('[data-count="'+id+'"]').value,String(n));}
 }
 d.querySelector('[data-each="0"]').click();d.querySelector('[data-each="1"]').click();assert.deepEqual(chosen(),[]);assert.match(d.querySelector('#status').textContent,/先勾選/);
 const extra=d.querySelector('[data-unit="piecewise"]');extra.click();d.querySelector('[data-each="3"]').click();assert.deepEqual(chosen(),['piecewise']);assert.equal(d.querySelector('[data-count="piecewise"]').value,'3');
 dom.window.close();
}
{
 const api=load('g6','scale'),u=api.CFG.units.find(u=>u.id==='tomap');let near=new Set,checked=0;
 for(let i=0;i<18000&&near.size<3;i++){
  const q=u.gen({level:'challenge',modes:['integer']});if(!q?.sig.startsWith('fit:'))continue;
  const [,n,paper,t]=q.sig.split(':').map(Number);assert.match(q.expr,/長邊平行.*不留邊界/);assert.equal(q.verify(),true);assert.ok(q.answer.startsWith(t<=paper*10?'畫得下':'畫不下'));
  if(Math.abs(t-paper*10)<=1)near.add(t-paper*10);checked++;
 }
 assert.ok(checked>20);assert.equal(near.size,3,'at the paper edge, one tenth below and above');
 const charts=load('g6','charts').CFG.units.find(u=>u.id==='linechart');for(const level of ['basic','advanced','challenge']){
  let found=0;for(let i=0;i<200;i++){const q=charts.gen({level,modes:['integer']});if(!q?.expr.includes('°C'))continue;assert.match(q.expr,/aria-label="本週部分日期的氣溫折線圖"/);assert.equal((q.expr.match(/<circle /g)||[]).length,level==='basic'?5:6);found++;}
  assert.ok(found>0,level);
 }
}
{
 const ctx={level:'advanced',modes:['integer']};
 for(const topic of ['parallelratio','mock9']){
  const api=load('g9',topic),u=api.CFG.units.find(u=>u.id===(topic==='mock9'?'mkparallelratio':'divide'));let count=0;
  for(let i=0;i<2000;i++){
   const q=u.gen(ctx);if(!q?.sig.includes('dv:fr:'))continue;
   const [,m,n]=q.sig.match(/dv:fr:(\d+):(\d+)/).map(Number);
   assert.match(q.expr,/AB 不共線/);assert.ok(q.expr.includes(`連接 P<sub>${m+n}</sub> 與 B`));assert.ok(q.expr.includes(`P<sub>${m}</sub> 作 P<sub>${m+n}</sub>B 的平行線`));assert.equal(q.verify(),true);count++;
  }
  assert.ok(count>8,topic);
 }
}
{
 const dom=makeDOM('g9b-2-2-tree-diagram.html',''),w=dom.window,d=w.document;
 const original=w.Math.random;
 function question(fn,index){w.Math.random=()=>index/4+.01;const q=w[fn]('basic','fraction');w.Math.random=original;return q;}
 const q=question('genTopic2Question',3),svg=JSDOM.fragment(q.svg);
 assert.ok(q.qText.includes('互不影響'));assert.equal(q.ansRaw,'9, 5/9');assert.equal(svg.querySelectorAll('line').length,9);
 const leaves=[...svg.querySelectorAll('text[x="205"]')].slice(1).map(x=>x.textContent.trim());
 assert.deepEqual(leaves,['(2,3) 乙贏','(2,5) 乙贏','(2,9) 乙贏','(5,3) 甲贏','(5,5) 平手','(5,9) 乙贏','(7,3) 甲贏','(7,5) 甲贏','(7,9) 乙贏']);
 const bag=question('genTopic1Question',3),digits=question('genTopic2Question',0),rps=question('genTopic2Question',2);
 assert.equal((bag.svg.match(/<line /g)||[]).length,9);assert.equal((digits.svg.match(/<line /g)||[]).length,6);assert.match(rps.qText,/等機率且獨立/);
 w.currentQuestions;w.eval('currentQuestions=[]'); // assign exact generator fixtures through actual view functions below
 w.Math.random=()=>.76;
 d.querySelector('#topic-cnt-0').value='1';d.querySelector('#topic-cnt-1').value='1';d.querySelector('#topic-cnt-2').value='0';d.querySelector('#topic-cnt-3').value='0';w.generateExam();
 assert.equal(d.querySelectorAll('.print-card').length,2);
 assert.equal(d.querySelectorAll('.print-card svg').length,0,'student tree worksheets do not contain solution SVGs');
 assert.equal([...d.querySelectorAll('.print-card')].filter(e=>e.textContent.includes('請在此整理各種可能結果')).length,2);
 w.toggleAnswerMode();assert.equal(d.querySelectorAll('.print-card svg').length,2);w.toggleAnswerMode();assert.equal(d.querySelectorAll('.print-card svg').length,0);
 // supplied example (bags_color) remains present, not indiscriminately hidden.
 w.Math.random=()=>.51;d.querySelector('#topic-cnt-1').value='0';w.generateExam();assert.equal(d.querySelectorAll('.print-card svg').length,1);
 dom.window.close();
}
console.log(JSON.stringify({test:'p1-dec30-correctness',passed:true}));
