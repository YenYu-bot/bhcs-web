import {cross,GENOTYPES} from './model.mjs';
import {plantDefs,pea} from '../shared/plants.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg';
const S={mode:'cross',pair:{p1:'TT',p2:'tt'},test:'TT',target:'p1',cell:null,n:20,samples:new Map(),guide:true};
const sizes=[20,100,400],look=g=>g==='tt'?'矮莖':'高莖',pct=v=>Math.round(v*1000)/10,fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
const state=()=>S.mode==='test'?{p1:S.test,p2:'tt',n:S.n}:{...S.pair,n:S.n};
const result=()=>cross(state());
const el=(tag,attrs,parent)=>{const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs??{}))if(v!=null)node.setAttribute(k,v);parent.append(node);return node;};
function pot(svg,g,i){
 svg.replaceChildren();if(i===0)plantDefs(el,svg);
 el('ellipse',{cx:84,cy:104,rx:39,ry:5,fill:'#c6d6c8',opacity:.5},svg);
 // Same physical scale for both genotypes; stem length, not the plant color,
 // is the teaching distinction. Parent TT and Tt have same phenotype.
 const soil=83;
 el('path',{d:'M58 81h52l-6 22H64Z',fill:'#ca8459',stroke:'#94654b','stroke-width':1.5},svg);
 el('rect',{x:54,y:76,width:60,height:9,rx:3,fill:'#e6a177',stroke:'#94654b','stroke-width':1.5},svg);
 el('ellipse',{cx:84,cy:77,rx:25,ry:3.8,fill:'#78604b'},svg);
 pea(el,svg,{x:84,y:76,tall:g!=='tt',sc:.62,seed:i+8});
}
const icon=g=>`<svg viewBox="0 0 32 44" aria-hidden="true"><path d="M6 33H26L23 43H9Z" fill="#c58b63"/><ellipse cx="16" cy="33" rx="11" ry="3" fill="#8b6745"/><path d="M16 33V${g==='tt'?18:3}" stroke="#448555" stroke-width="2.5" stroke-linecap="round"/><path d="M16 27Q6 26 6 19Q16 18 16 27M16 23Q25 15 27 18Q28 25 16 23${g==='tt'?'':'M16 14Q6 14 6 8Q16 6 16 14M16 11Q24 3 26 5Q28 11 16 11'}" fill="#65af72"/></svg>`;
const info={
 cross:['親代豌豆與棋盤方格','拖曳豌豆架','比較不同親代的基因型如何影響子代高矮。','兩個親代各給一個配子；點方格觀察其來源。'],
 test:['高莖豌豆的試交','固定矮莖親代','探究外表都是高莖的 TT、Tt 如何藉試交區分。','固定親代二為 tt，觀察子代是否可能是矮莖。'],
 sample:['豌豆抽樣種植','再種一批','比較理論機率與有限次抽樣的實際比例。','用相同親代比較株數，重複抽樣也可能不同。']
};
function cue(){
 const s=state(),r=result();
 if(S.mode==='test')return S.test==='TT'?'把親代一換成 Tt，看看同樣是高莖，試交後的子代有什麼不同。':'換回 TT 比較：理論上矮莖會不會出現？';
 if(S.mode==='sample')return r.pTall===0||r.pTall===1?'這種配對只有一種表現型。把兩個親代換成 Tt，再比較不同株數。':S.n===400?'已種 400 株。切回 20 株或再種一批，看看比例是不是每次都一樣。':'把株數換成 400 株，或再種一批，看看實際比例與理論的差距。';
 if(s.p1==='Tt'&&s.p2==='Tt')return '點選四格中的 tt，看看造成矮莖的兩個 t 分別來自哪株親代。';
 if(s.p1==='tt'&&s.p2==='tt')return '試著把其中一株換成 TT，觀察子代高莖機率怎麼變。';
 return s.p1!=='Tt'?'把親代一換成 Tt，再試試親代二也換成 Tt。':'把親代二換成 Tt，看看兩株高莖是否可能生出矮莖。';
}
function showGrid(){
 const s=state(),r=result(),index=S.cell;
 $('#punnett').innerHTML=`<span class="grid-corner">配子</span>${[...s.p2].map((g,j)=>`<span class="gamete ${index!==null&&index%2===j?'active':''}" data-col="${j}">${g}</span>`).join('')}${r.grid.map((row,i)=>`<span class="gamete ${index!==null&&Math.floor(index/2)===i?'active':''}" data-row="${i}">${s.p1[i]}</span>${row.map((g,j)=>`<button class="cell" data-cell="${i*2+j}" data-genotype="${g}" data-look="${g==='tt'?'short':'tall'}" aria-pressed="${index===i*2+j}">${icon(g)}<strong>${g}</strong><span>${look(g)}</span></button>`).join('')}`).join('')}`;
 if(index===null)$('#combination').textContent='點任一格，看這個子代的兩個等位基因從哪裡來。';
 else{const a=s.p1[Math.floor(index/2)],b=s.p2[index%2],g=r.grid[Math.floor(index/2)][index%2];$('#combination').textContent=`親代一 ${a} ＋ 親代二 ${b} ＝ ${g}（${look(g)}）`;}
}
const seed=(n,trial,p1,p2)=>20261199+n*7+GENOTYPES.indexOf(p1)*31+GENOTYPES.indexOf(p2)*131+(trial-1)*199933;
function rng(value){let x=value>>>0;return()=> (x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296;}
function doSample(n,trial){
 // Trial 1 uses exactly the original desk's fixed seed. Every subsequent
 // trial has a different seed; each plant uses a separate draw. The
 // probability is always the original cross model's pTall.
 const s={...S.pair,n},r=cross(s),rand=rng(seed(n,trial,s.p1,s.p2));
 const plants=Array.from({length:n},()=>rand()<r.pTall),tall=plants.filter(Boolean).length;
 if(trial===1&&tall!==r.tall)throw new Error('sample model mismatch');
 const data={trial,plants,tall,short:n-tall};S.samples.set(n,data);return data;
}
const ensure=()=>S.samples.get(S.n)??doSample(S.n,1);
function showSample(){
 const data=ensure(),n=S.n,field=$('#field'),cols=n===20?10:n===100?20:25;
 $('#sample-size').textContent=n+' 株';$('#trial').textContent=data.trial;$('#sample-count').textContent='高莖 '+data.tall+' 株（'+fmt(pct(data.tall/n))+'%）・矮莖 '+data.short+' 株';
 $$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.size===n)));
 field.dataset.n=n;field.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;
 field.innerHTML=data.plants.map(t=>`<span class="sprout${t?' tall':' short'}" data-phenotype="${t?'tall':'short'}" aria-hidden="true"></span>`).join('');
 field.setAttribute('aria-label',`第 ${data.trial} 批，共 ${n} 株，高莖 ${data.tall} 株，矮莖 ${data.short} 株`);
}
const status=(tag,title,desc)=>`<div class="status"><span>${tag}</span><strong>${title}</strong><p>${desc}</p></div>`;
const bar=(fraction,caption)=>`<div class="bar-dual" aria-label="${caption}"><i style="width:${fraction*100}%"></i></div><div class="bar-dual-label"><span>高莖 ${fmt(pct(fraction))}%</span><span>矮莖 ${fmt(pct(1-fraction))}%</span></div>`;
function observe(){
 const r=result(),s=state();
 $('#tall-rate').textContent=fmt(pct(r.pTall))+'%';$('#short-rate').textContent=fmt(pct(1-r.pTall))+'%';$('#ratio').textContent=r.ratio;
 $('#coach-message').textContent=cue();
 if(S.mode==='sample'){
  const d=ensure();
  $('#observation').innerHTML=status('本批實際結果',`${d.tall} 高莖・${d.short} 矮莖`,`第 ${d.trial} 批・共 ${S.n} 株`)+`<div class="obs-block"><b><span>理論比例</span><span>${s.p1} × ${s.p2}</span></b>${bar(r.pTall,'理論比例')}</div><div class="obs-block current"><b><span>實際比例</span><span>差 ${fmt(Math.abs(pct(d.tall/S.n)-pct(r.pTall)))} 個百分點</span></b>${bar(d.tall/S.n,'實際比例')}</div><div class="sample-history"><h3>不同株數的最近一批</h3>${sizes.map(n=>{const x=S.samples.get(n);return `<div class="obs-row ${n===S.n?'current':''}"><div><b>${n} 株</b><span>${x?'第 '+x.trial+' 批':'尚未種植'}</span></div><span class="data">${x?fmt(pct(x.tall/n))+'% 高莖':'—'}</span></div>`;}).join('')}</div>`;
  $('#model-note').textContent='每株使用獨立的模擬亂數抽樣。固定種子讓同一試驗可重現，「再種一批」換種子；樣本數越大通常越接近理論，但不保證每一批都更接近。';
 }else{
  $('#observation').innerHTML=status('理論・子代',`高莖 ${fmt(pct(r.pTall))}%`,`矮莖 ${fmt(pct(1-r.pTall))}%・${s.p1} × ${s.p2}`)+bar(r.pTall,'表現型機率')+`<div class="obs-list" style="margin-top:12px">${GENOTYPES.map(g=>`<div class="obs-row"><i style="background:${g==='tt'?'#dca54d':'#48ab75'}"></i><div><b>${g}・${look(g)}</b><span>${r.count[g]} / 4 格</span></div><span class="data">${r.count[g]*25}%</span></div>`).join('')}</div>`;
  if(S.mode==='test')$('#observation').innerHTML+=`<div class="sample-history"><h3>同樣高莖，試交結果</h3>${['TT','Tt'].map(g=>{const x=cross({p1:g,p2:'tt',n:20});return `<div class="obs-block ${S.test===g?'current':''}"><b><span>${g} × tt</span><span>矮莖 ${pct(1-x.pTall)}%</span></b>${bar(x.pTall,g+'試交')}</div>`;}).join('')}</div>`;
  $('#model-note').textContent=S.mode==='test'?'若子代出現矮莖，可判斷高莖親代是 Tt。少數子代全是高莖，不能證明它一定是 TT。':'T 是高莖顯性等位基因，t 是矮莖隱性等位基因。每個配子帶一個等位基因；四格各代表 25% 機率，並非每四株必有這四種結果。';
 }
}
function render(){
 const [title,hint,purpose,focus]=info[S.mode],s=state();
 $('#stage-title').textContent=title;$('#hint').textContent=hint;$('#purpose').textContent=purpose;$('#focus').textContent=focus;
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));
 $('#parent-label-1').textContent=S.mode==='test'?'待測高莖':'親代一';$('#parent-label-2').textContent=S.mode==='test'?'固定矮莖':'親代二';
 $('#gt1').textContent=s.p1;$('#gt2').textContent=s.p2;$('#look1').textContent=look(s.p1);$('#look2').textContent=look(s.p2);
 $$('[data-target]').forEach((b,i)=>{b.disabled=S.mode==='test'&&i===1;b.setAttribute('aria-pressed',String(b.dataset.target===S.target));$('#parent-indicator-'+(i+1)).textContent=b.disabled?'固定 tt':b.dataset.target===S.target?'正在選擇':'點選親代';pot(b.querySelector('svg'),i?s.p2:s.p1,i);});
 $('#target-label').textContent=S.target==='p1'?'換親代一':'換親代二';
 $$('[data-gene]').forEach(b=>{b.disabled=S.mode==='test'&&b.dataset.gene==='tt';b.setAttribute('aria-pressed',String(b.dataset.gene===s[S.target]));});
 $('#cross-grid').hidden=S.mode==='sample';$('#sample').hidden=S.mode!=='sample';
 if(S.mode==='sample')showSample();else showGrid();observe();
}
function target(k){if(k==='p2'&&S.mode==='test')return;S.target=k;render();}
function choose(k,g){
 if(!GENOTYPES.includes(g)||!['p1','p2'].includes(k)||(S.mode==='test'&&(k==='p2'||g==='tt')))return;
 S.target=k;S.cell=null;
 if(S.mode==='test')S.test=g;else if(S.pair[k]!==g){S.pair[k]=g;S.samples.clear();}
 render();
}
$$('[data-target]').forEach(b=>b.onclick=()=>target(b.dataset.target));
// Mobile Chromium can suppress the compatibility click immediately after
// a captured drag even though it delivered a normal touch pointerup.
// Modes are idempotent; accept a short, uncancelled touch tap directly too.
function selectMode(b){if(S.mode===b.dataset.mode)return;S.mode=b.dataset.mode;S.target='p1';S.cell=null;render();}
$$('[data-mode]').forEach(b=>{
 b.onclick=()=>selectMode(b);let tap=null;
 b.addEventListener('pointerdown',e=>{tap=e.pointerType==='touch'?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
 b.addEventListener('pointercancel',()=>{tap=null;});
 b.addEventListener('pointerup',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8)selectMode(b);tap=null;});
});
$('#punnett').addEventListener('click',e=>{const b=e.target.closest('[data-cell]');if(!b)return;S.cell=+b.dataset.cell;showGrid();$('#punnett [data-cell="'+S.cell+'"]').focus({preventScroll:true});});
$$('[data-size]').forEach(b=>b.onclick=()=>{S.n=+b.dataset.size;render();});
$('#resample').onclick=()=>{doSample(S.n,ensure().trial+1);render();};
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;$('#coach').hidden=!S.guide;$('#guide-toggle').textContent=S.guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));};
$('#reset').onclick=()=>{S.cell=null;S.target='p1';if(S.mode==='test')S.test='TT';else if(S.mode==='sample'){S.n=20;S.samples.clear();}else{S.pair={p1:'TT',p2:'tt'};S.samples.clear();}render();};
let drag=null,ghost=null,ignoreClickUntil=0;
const dropTarget=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-parent]');
for(const b of $$('[data-gene]')){
 b.onclick=()=>{if(performance.now()<ignoreClickUntil)return;choose(S.target,b.dataset.gene);};
 b.addEventListener('pointerdown',e=>{if(b.disabled||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,b,g:b.dataset.gene,x:e.clientX,y:e.clientY,moved:false};b.setPointerCapture(e.pointerId);});
 b.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
  drag.moved=true;
  if(!ghost){ghost=document.createElement('div');ghost.className='drag-ghost';ghost.textContent=drag.g+'・'+look(drag.g);document.body.append(ghost);}
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  const d=dropTarget(e.clientX,e.clientY);$$('[data-parent]').forEach(x=>x.classList.toggle('drop-ready',x===d&&!(S.mode==='test'&&x.dataset.parent==='p2')));
 });
 const finish=(e,cancel)=>{
  if(!drag||drag.id!==e.pointerId)return;
  const old=drag;drag=null;ghost?.remove();ghost=null;$$('[data-parent]').forEach(x=>x.classList.remove('drop-ready'));
  if(old.b.hasPointerCapture(e.pointerId))old.b.releasePointerCapture(e.pointerId);
  if(old.moved||cancel){ignoreClickUntil=performance.now()+200;if(!cancel&&old.moved){const d=dropTarget(e.clientX,e.clientY);if(d)choose(d.dataset.parent,old.g);}}
 };
 b.addEventListener('pointerup',e=>finish(e,false));b.addEventListener('pointercancel',e=>finish(e,true));b.addEventListener('lostpointercapture',e=>finish(e,true));
}
render();
