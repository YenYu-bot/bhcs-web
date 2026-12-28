import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg';
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const S={mode:'route',site:'pa',intensity:0,guide:true,flow:!reduced.matches};
const model=()=>calculate('circulation',{intensity:S.intensity,site:S.site});
const names={pa:'肺動脈',pv:'肺靜脈',aorta:'主動脈',vc:'大靜脈'},sites=Object.keys(names),fmt=x=>Math.round(x*100)/100;
const vesselNotes={pa:'動脈離開心臟：肺動脈帶含氧較少的血到肺。',pv:'靜脈流回心臟：肺靜脈帶含氧較多的血回左心房。',aorta:'主動脈離開左心室，把含氧較多的血送到全身組織。',vc:'大靜脈把組織用過氧的血送回右心房。'};
const cues={pa:'點選肺靜脈，看看肺裡的血液為什麼由含氧較少變成較多。',pv:'再點肺動脈，比較兩條血管的流向與含氧量。',aorta:'點選大靜脈，觀察全身組織用掉氧氣後的血液。',vc:'再點主動脈，比較送往身體與流回心臟的血液。'};
const routeFor={lung:['右心室','肺動脈','肺臟','肺靜脈','左心房'],body:['左心室','主動脈','全身組織','大靜脈','右心房']};
const el=(tag,a,parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(a))n.setAttribute(k,v);parent.append(n);return n;};
const segs=['pa','lung','pv','LA','aorta','body','vc','RA'].map(k=>{const p=$('#flow-'+k);return {k,p,len:p.getTotalLength()};});
let total=0;for(const s of segs){s.start=total;total+=s.len;}
const rgb=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')',BLUE=[59,135,197],RED=[227,96,103],colorAt=(k,t)=>k==='lung'?rgb(BLUE,RED,t):k==='body'?rgb(RED,BLUE,t):['pa','vc','RA'].includes(k)?rgb(BLUE,BLUE,0):rgb(RED,RED,0);
const flowArrows=$('#flow-arrows'),particles=$('#particles');
for(const s of segs){
 if(!sites.includes(s.k))continue;
 const a=s.p.getPointAtLength(s.len*.52),b=s.p.getPointAtLength(Math.min(s.len,s.len*.52+1)),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 el('path',{d:'M-5 -5L5 0L-5 5Z',fill:'#fff',stroke:colorAt(s.k,0),'stroke-width':.8,transform:`translate(${a.x} ${a.y}) rotate(${ang})`,'pointer-events':'none'},flowArrows);
}
const blood=Array.from({length:10},(_,i)=>el('ellipse',{rx:5.8,ry:4.5,fill:'#e36569',stroke:'#fff','stroke-width':1.8,'data-particle':i,'pointer-events':'none'},particles));
let phase=0,beatPhase=0,last=0,raf=0;
function place(){
 for(let i=0;i<blood.length;i++){
  const distance=((phase+i/blood.length)%1)*total,q=segs.find(x=>distance<x.start+x.len)??segs.at(-1),t=(distance-q.start)/q.len,pt=q.p.getPointAtLength(Math.max(0,distance-q.start)),next=q.p.getPointAtLength(Math.min(q.len,distance-q.start+1)),angle=Math.atan2(next.y-pt.y,next.x-pt.x)*180/Math.PI;
  blood[i].setAttribute('transform',`translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) rotate(${angle.toFixed(1)})`);blood[i].setAttribute('fill',colorAt(q.k,t));blood[i].dataset.segment=q.k;blood[i].dataset.progress=(distance/total).toFixed(6);
 }
 const scale=1+.032*Math.pow(Math.max(0,Math.sin(beatPhase*Math.PI*2)),3);
 $('#heart-muscle').setAttribute('transform',`translate(320 213) scale(${scale.toFixed(4)}) translate(-320 -213)`);
}
function tick(t){
 if(!S.flow)return;
 const dt=last?Math.min(.1,(t-last)/1000):0,r=model();last=t;phase=(phase+dt*(.062+r.co*.012))%1;beatPhase=(beatPhase+dt*r.hr/60)%1;place();raf=requestAnimationFrame(tick);
}
function flow(on){S.flow=on;cancelAnimationFrame(raf);last=0;$('#flow-toggle').textContent=on?'Ⅱ 暫停血流':'▶ 播放血流';$('#flow-toggle').setAttribute('aria-pressed',String(on));if(on)raf=requestAnimationFrame(tick);}
function routeObservation(r){const circuit=r.circuit==='lung'?'肺循環':'體循環';return `<div class="status ${r.kind==='deoxygenated'?'blue-status':''}"><span>${circuit}・${r.vessel}</span><strong>${r.kind==='oxygenated'?'含氧較多':'含氧較少'}</strong><p>${r.from} → ${r.to}</p></div><div class="route-cards"><div class="route-card ${r.circuit==='lung'?'root':''}">${routeFor[r.circuit].map((n,i)=>((i?'<span class="arrow">→</span>':'')+'<span class="node'+(n===r.vessel?' route-selected':'')+'">'+n+'</span>')).join('')}</div></div><p class="formula">${vesselNotes[S.site]}</p><h3>四條血管比較</h3><div class="obs-list">${sites.map(k=>{const a=calculate('circulation',{intensity:S.intensity,site:k});return `<div class="obs-row ${k===S.site?'current':''}"><i style="background:${a.kind==='oxygenated'?'#dd6368':'#438acb'}"></i><div><b>${a.vessel}</b><span>${a.from} → ${a.to}</span></div><span class="data">${a.kind==='oxygenated'?'含氧多':'含氧少'}</span></div>`;}).join('')}</div>`;}
function exerciseObservation(r){const ref=calculate('circulation',{site:S.site,intensity:0}),hi=calculate('circulation',{site:S.site,intensity:100});return `<div class="status"><span>目前心輸出量</span><strong>${fmt(r.co)} L／分</strong><p>約為靜止時的 ${fmt(r.coRatio)} 倍</p></div><div class="formula">${fmt(r.hr)} 次／分 × ${fmt(r.sv)} mL ÷ 1000 = ${fmt(r.co)} L／分</div><h3>同一模型比較（固定刻度 0–20 L／分）</h3>${[0,50,100].map(i=>{const x=calculate('circulation',{site:S.site,intensity:i});return `<div class="obs-block ${S.intensity===i?'current':''}"><b><span>${i===0?'靜止':i===50?'慢跑 50%':'激烈 100%'}</span><span>${fmt(x.co)} L／分</span></b><div class="bar-track" aria-label="${fmt(x.co)} L／分"><div class="bar-fill" style="width:${x.co/20*100}%"></div></div></div>`;}).join('')}<p class="ratio-text">靜止 ${fmt(ref.co)} → 激烈 ${fmt(hi.co)} L／分。更多血液經循環送到身體組織。</p>`;}
function render(){
 const r=model(),exercise=S.mode==='exercise';$('#stage-title').textContent=exercise?'心臟的輸出變化':'心臟與循環路線';$('#hint').textContent=exercise?'拖運動強度滑桿':'點選血管';
 $('#purpose').textContent=exercise?'比較運動強度對心跳、每搏輸出量及心輸出量的影響。':'分辨肺循環、體循環與動脈、靜脈的流向。';
 $('#focus').textContent=exercise?'心跳快慢及每分鐘輸出量；同一模型的比例。':'血液由心臟流出、回到心臟與含氧量的變化。';
 $('#coach-message').textContent=exercise?(S.intensity===100?'已到最高強度。把滑桿拉回靜止，看看心輸出量如何降低。':'把運動強度往右拉，觀察心跳與每搏輸出量是否一起變大。'):cues[S.site];
 $('#hr').innerHTML=fmt(r.hr)+' <small>次</small>';$('#sv').innerHTML=fmt(r.sv)+' <small>mL</small>';$('#co').innerHTML=fmt(r.co)+' <small>L／分</small>';
 $('#vessel-label').textContent=r.vessel;$('#intensity-label').textContent=S.intensity+'%';$('#intensity').value=S.intensity;
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));$$('[data-int]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.int===S.intensity)));$$('[data-site]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.site===S.site)));
 $$('[data-vessel]').forEach(g=>{g.classList.toggle('selected',g.dataset.vessel===S.site);g.setAttribute('aria-pressed',String(g.dataset.vessel===S.site));});$$('[data-label]').forEach(g=>g.classList.toggle('selected',g.dataset.label===S.site));
 $('#observation').innerHTML=exercise?exerciseObservation(r):routeObservation(r);
}
function selectSite(k){if(!sites.includes(k))return;S.site=k;render();}
function selectIntensity(v){S.intensity=Math.min(100,Math.max(0,Math.round(v)));render();}
function touchClick(node,act){let tap=null,lastTouch=-Infinity;node.addEventListener('pointerdown',e=>{tap=e.pointerType==='touch'?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});node.addEventListener('pointercancel',()=>{tap=null;});node.addEventListener('pointerup',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8){lastTouch=performance.now();act();}tap=null;});node.addEventListener('click',e=>{if(performance.now()-lastTouch<250&&e.detail!==0)return;act();});}
$$('[data-mode]').forEach(b=>touchClick(b,()=>{S.mode=b.dataset.mode;render();}));
$$('[data-site]').forEach(b=>touchClick(b,()=>selectSite(b.dataset.site)));
$$('[data-int]').forEach(b=>touchClick(b,()=>selectIntensity(+b.dataset.int)));
$$('[data-vessel]').forEach(b=>{touchClick(b,()=>selectSite(b.dataset.vessel));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectSite(b.dataset.vessel);}});});
$$('[data-label]').forEach(b=>touchClick(b,()=>selectSite(b.dataset.label)));
$('#intensity').oninput=e=>selectIntensity(+e.target.value);
$('#flow-toggle').onclick=()=>flow(!S.flow);
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;$('#coach').hidden=!S.guide;$('#guide-toggle').textContent=S.guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));};
$('#reset').onclick=()=>{S.site='pa';S.intensity=0;phase=0;beatPhase=0;place();render();};
reduced.addEventListener('change',e=>{if(e.matches)flow(false);});
place();render();flow(S.flow);
