import {reading,FLUIDS} from '../../buoyancy-lab/model.mjs';
import {blockOutcome,BLOCK,LIQUIDS} from './float-model.mjs';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const scene=$('#scene'), clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), n2=v=>v.toFixed(2);
const liquidColor={water:'#65c7ef',brine:'#5fcdb6'}, liquidName={water:'清水',brine:'濃鹽水'};
let mode='measure',depth=0,fluid='water',slots=0,guide=true,drag=null,priorFloat=null;
const weightAir=reading({hung:true,density:FLUIDS.water.density,f:0,cupLocation:'scale',tareId:'t',cupId:'t',cupVolume:0}).forceN;
function measure(id,d){
 const f=Math.min(d,10)/10;
 const r=reading({hung:true,density:FLUIDS[id].density,f,cupLocation:'scale',tareId:'t',cupId:'t',cupVolume:50*f});
 return {...r,buoy:weightAir-r.forceN,disp:r.massG*.01};
}
const label=(x,y,t,size=15,fill='#23435d',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="750" font-size="${size}" fill="${fill}">${t}</text>`;
const defs=`<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#f8fdff"/><stop offset="1" stop-color="#e5f4ff"/></linearGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#f4f8fa"/><stop offset=".5" stop-color="#9aaec0"/><stop offset="1" stop-color="#607d92"/></linearGradient><linearGradient id="box" x2="1" y2="1"><stop stop-color="#fff1bb"/><stop offset="1" stop-color="#e8b851"/></linearGradient><marker id="up" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M0 6L6 3 0 0" fill="#089c94"/></marker><marker id="down" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M0 6L6 3 0 0" fill="#e88a28"/></marker></defs>`;
function measurementScene(r){
 const top=88+depth*6, bottom=top+60, c=liquidColor[fluid], immersed=Math.min(depth,10), cupH=r.volumeCm3*1.45;
 const spring=Array.from({length:11},(_,i)=>`${153+(i===0||i===10?0:i%2?8:-8)},${41+i*(top-56)/10}`).join(' ');
 return `${defs}<rect x="0" y="0" width="640" height="330" rx="17" fill="url(#bg)"/>
 <path d="M31 303H609" stroke="#c1d8e8" stroke-width="3" stroke-linecap="round"/>
 <rect x="65" y="18" width="178" height="11" rx="5" fill="#a8bfce"/><rect x="65" y="18" width="11" height="285" rx="6" fill="#b4c9d6"/><rect x="40" y="289" width="85" height="12" rx="5" fill="#90aabc"/>
 <rect x="135" y="24" width="36" height="51" rx="7" fill="#f5f9fc" stroke="#809bab" stroke-width="2"/><polyline points="${spring}" stroke="#284e6b" stroke-width="2" fill="none"/>
 <path d="M153 ${top-15}V${top}" stroke="#274860" stroke-width="3"/>
 <rect x="222" y="86" width="102" height="34" rx="8" fill="#174664"/>${label(273,108,n2(r.forceN)+' N',20,'white')}
 ${label(253,41,'彈簧秤',17)}${label(253,62,'空氣中 1.35 N',13,'#55758b')}
 <rect x="91" y="147" width="230" height="145" rx="8" fill="${c}" opacity=".42"/><path d="M91 133V284Q91 293 100 293H310Q321 293 321 282V133" fill="none" stroke="#669bb6" stroke-width="4"/><path d="M92 148H320" stroke="${c}" stroke-width="3"/>
 <g data-handle="block" tabindex="0" role="slider" aria-label="拖動鋁塊高度" aria-valuemin="0" aria-valuemax="14" aria-valuenow="${depth}" style="cursor:grab"><rect x="113" y="${top}" width="80" height="60" rx="6" fill="url(#metal)" stroke="#55778e" stroke-width="2"/><rect x="114" y="${Math.max(148,top)}" width="78" height="${Math.max(0,bottom-Math.max(148,top))}" fill="${c}" opacity=".27"/><rect x="112" y="${top}" width="82" height="60" rx="6" fill="none" stroke="#f5a32c" stroke-width="3" stroke-dasharray="5 4"/>${label(153,top+35,'鋁塊',17,'#143650')}<rect x="105" y="${top-10}" width="96" height="80" rx="10" fill="transparent"/></g>
 ${immersed>0?`<line x1="214" y1="${bottom-6}" x2="214" y2="${bottom-6-r.buoy/.6*50}" stroke="#089c94" stroke-width="5" marker-end="url(#up)"/>${label(225,bottom-13-r.buoy/.6*50,'浮力',13,'#087d79','start')}`:''}
 ${label(209,280,liquidName[fluid],17)}${label(209,316,'體積 50 cm³',14,'#587087')}
 <path d="M321 148H368V183" stroke="#609bb6" stroke-width="6" fill="none"/> 
 <rect x="388" y="158" width="125" height="114" rx="8" fill="#ffffff" fill-opacity=".75" stroke="#7aabc3" stroke-width="3"/><rect x="395" y="${265-cupH}" width="111" height="${cupH}" rx="3" fill="${c}" opacity=".62"/>
 <path d="M368 182H414" stroke="#609bb6" stroke-width="4" fill="none" stroke-dasharray="4 5"/><rect x="365" y="272" width="171" height="29" rx="9" fill="#29566f"/>${label(451,292,r.massG.toFixed(0)+' g',20,'white')}
 ${label(452,132,'排開的液體',18)}${label(452,151,r.volumeCm3.toFixed(0)+' cm³',15,'#587087')}
 ${label(555,205,'重',15,'#d17a1d')}${label(555,227,n2(r.disp)+' N',17,'#d17a1d')}
 ${label(451,318,'每個位置重新量測',13,'#587087')}`;
}
function floatScene(){
 const outcomes=['water','brine'].map(id=>blockOutcome({slots,liquidId:id}));
 function tank(id,x,r){
  const surface=115, height=58, y=r.outcome==='float'?surface-height*(1-r.immersionFraction):r.outcome==='stay'?174:260-height;
  return `<g><rect x="${x}" y="115" width="244" height="145" rx="7" fill="${liquidColor[id]}" opacity=".38"/><path d="M${x} 95V252Q${x} 261 ${x+9} 261H${x+235}Q${x+244} 261 ${x+244} 252V95" stroke="#679ab2" stroke-width="4" fill="none"/><path d="M${x} 115H${x+244}" stroke="${liquidColor[id]}" stroke-width="3"/>
  <g data-float-box="${id}" data-y="${y}" transform="translate(${x+79} ${y})"><rect width="86" height="58" rx="7" fill="url(#box)" stroke="#ba8c3d" stroke-width="2"/>${Array.from({length:slots},(_,i)=>`<rect x="${9+(i%3)*24}" y="${31-(Math.floor(i/3))*19}" width="20" height="16" rx="3" fill="#546f89" stroke="#304f69"/>`).join('')} </g>
  ${label(x+122,57,liquidName[id],22)}${label(x+122,82,LIQUIDS[id].density.toFixed(1)+' g/cm³',17,'#587087')}
  ${label(x+122,293,({float:'浮在液面',stay:'懸浮',sink:'沉到底'})[r.outcome],20,'#176c9b')}
  ${label(x+122,315,r.outcome==='float'?'浸沒 '+Math.round(r.immersionFraction*100)+'%':r.outcome==='stay'?'全部浸沒，兩力平衡':'全部浸沒，槽底支撐',14,'#587087')}</g>`;
 }
 return `${defs}<rect width="640" height="330" rx="17" fill="url(#bg)"/>${tank('water',38,outcomes[0])}${tank('brine',358,outcomes[1])}`;
}
function tip(){
 if(!guide||drag)return;
 let t;
 if(mode==='measure'){
  t=depth===0?'先把鋁塊往下拖，看看彈簧秤的數字如何變化。':depth<10?'再往下放一點，觀察排開的液體與浮力。':depth===10?'已完全浸沒。你可以再往下拖，或換另一種液體比較。':'保持物體完全浸沒，試著換清水或濃鹽水，看看浮力。';
 }else{const r=blockOutcome({slots,liquidId:'water'});t=slots===0?'加一個砝碼，看看兩個盒子會往下沉多少。':r.outcome==='stay'?'同一盒在清水中懸浮。看看右邊濃鹽水的液面。':r.outcome==='sink'?'試著少放一個砝碼，比較清水與濃鹽水。':'繼續加砝碼，看哪一槽最先變成懸浮或下沉。';}
 $('#coach-message').textContent=t;
}
const metric=(label,v)=>`<div><span>${label}</span><b>${v}</b></div>`;
function render(){
 const isMeasure=mode==='measure';scene.dataset.mode=mode;
 $('#measure-control').hidden=!isMeasure;$('#float-control').hidden=isMeasure;$('#measurement').hidden=!isMeasure;$('#measure-compare').hidden=!isMeasure;$('#float-results').hidden=isMeasure;
 all('[data-mode]:is(button)').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));
 $('#stage-title').textContent=isMeasure?'鋁塊與彈簧秤':'同一密封盒・兩種液體';
 $('#stage-hint').textContent=isMeasure?'拖動鋁塊':'加減砝碼';
 $('#purpose-text').textContent=isMeasure?'找出浮力與排液重量、浸沒程度的關係。':'找出物體與液體密度如何影響浮沉。';
 $('#observe-text').textContent=isMeasure?'彈簧秤、排液量、浮力；完全浸沒後改深度。':'相同盒子在兩種液體的浸沒程度及位置。';
 if(isMeasure){
  const r=measure(fluid,depth);scene.innerHTML=measurementScene(r);
  $('#depth').value=depth;$('#depth-value').textContent=depth<=10?depth*10+'% 浸沒':'完全浸沒・較深';
  $('#instant-values').innerHTML=metric('彈簧秤',n2(r.forceN)+' N')+metric('浮力',n2(r.buoy)+' N')+metric('排液重',n2(r.disp)+' N');
  $('#buoyancy').textContent=n2(r.buoy);$('#scale').textContent=n2(r.forceN)+' N';$('#displaced').textContent=n2(r.disp)+' N';$('#volume').textContent=r.volumeCm3.toFixed(0)+' cm³';$('#liquid-mass').textContent=r.massG.toFixed(0)+' g';$('#equation').textContent='1.35 − '+n2(r.forceN)+' = '+n2(r.buoy)+' N';
  all('[data-fluid]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.fluid===fluid)));
  all('[data-depth]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.depth===depth)));
  $('#comparison').innerHTML=['water','brine'].map(id=>{const m=measure(id,depth);return `<div class="liquid-row"><span>${liquidName[id]}</span><div class="bar-track"><div class="bar-fill ${id}" style="width:${m.buoy/.6*100}%"></div></div><strong>${n2(m.buoy)} N</strong></div>`}).join('');
 }else{
  // Read the current rendered position before replacing the SVG. Rapid
  // changes must continue from the moving box, not jump to its old target.
  const from={};
  if(priorFloat){
   const inverse=scene.getCTM()?.inverse();
   if(inverse)all('[data-float-box]').forEach(g=>{
    const matrix=g.getCTM();
    if(matrix)from[g.dataset.floatBox]=inverse.multiply(matrix).f;
   });
  }
  scene.innerHTML=floatScene();
  const positions={};
  all('[data-float-box]').forEach(g=>{const id=g.dataset.floatBox,y=+g.dataset.y;positions[id]=y;const old=from[id];if(old!==undefined&&Math.abs(old-y)>.001&&!matchMedia('(prefers-reduced-motion: reduce)').matches)g.animate([{translate:'0 '+(old-y)+'px'},{translate:'0 0px'}],{duration:450,easing:'ease-out'});});
  priorFloat=positions;
  const mass=BLOCK.shellMassG+BLOCK.ballastStepG*slots;
  $('#ballast').value=slots;$('#mass-value').textContent=mass+' g';$('#density').textContent=n2(mass/BLOCK.volumeCm3);
  const outcome=id=>blockOutcome({slots,liquidId:id});
  const desc=r=>({float:'浮在液面',stay:'懸浮',sink:'沉到底'})[r.outcome];
  $('#instant-values').innerHTML=metric('質量',mass+' g')+metric('清水',desc(outcome('water')))+metric('濃鹽水',desc(outcome('brine')));
  $('#float-comparison').innerHTML=['water','brine'].map(id=>{const r=outcome(id);return `<div class="float-card ${id}"><h3>${liquidName[id]} <b>${desc(r)}</b></h3><p>液體密度 ${LIQUIDS[id].density.toFixed(1)} g/cm³；${r.outcome==='float'?'浸沒 '+Math.round(r.immersionFraction*100)+'%':r.outcome==='stay'?'完全浸沒，兩力平衡':'完全浸沒，槽底支撐'}</p></div>`}).join('');
  all('[data-slot]').forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.slot<=slots));b.textContent=+b.dataset.slot<=slots?'20 g':'＋';});
 }
 tip();
}
function setDepth(v){depth=clamp(Math.round(v),0,14);render();}
function setSlots(v){slots=clamp(Math.round(v),0,6);render();}
$('#weights').innerHTML=Array.from({length:6},(_,i)=>`<button type="button" class="weight" data-slot="${i+1}" aria-label="設定 ${i+1} 個砝碼">＋</button>`).join('');
all('button[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;drag=null;priorFloat=null;render();}));
all('[data-depth]').forEach(b=>b.addEventListener('click',()=>setDepth(+b.dataset.depth)));
all('[data-fluid]').forEach(b=>b.addEventListener('click',()=>{fluid=b.dataset.fluid;render();}));
all('[data-slot]').forEach(b=>b.addEventListener('click',()=>{const s=+b.dataset.slot;setSlots(s===slots?s-1:s);}));
$('#depth').addEventListener('input',e=>setDepth(+e.target.value));$('#ballast').addEventListener('input',e=>setSlots(+e.target.value));
$('#raise').onclick=()=>setDepth(depth-1);$('#lower').onclick=()=>setDepth(depth+1);$('#minus').onclick=()=>setSlots(slots-1);$('#plus').onclick=()=>setSlots(slots+1);
$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';tip();};
$('#reset').onclick=()=>{if(mode==='measure'){depth=0;fluid='water';}else{slots=0;priorFloat=null;}render();};
scene.addEventListener('pointerdown',e=>{if(mode!=='measure'||!e.target.closest('[data-handle=block]'))return;drag={id:e.pointerId,y:e.clientY,d:depth,scale:scene.getScreenCTM().d};scene.setPointerCapture(e.pointerId);e.preventDefault();});
scene.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;setDepth(drag.d+(e.clientY-drag.y)/drag.scale/6);});
function end(e){if(drag?.id!==e.pointerId)return;drag=null;tip();}
scene.addEventListener('pointerup',end);scene.addEventListener('pointercancel',end);scene.addEventListener('lostpointercapture',end);
scene.addEventListener('keydown',e=>{if(e.target.closest('[data-handle]')&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();setDepth(depth+(e.key==='ArrowUp'?-1:1));scene.querySelector('[data-handle]').focus();}});
render();
