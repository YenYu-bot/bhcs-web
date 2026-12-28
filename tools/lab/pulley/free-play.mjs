import {calculate,geometry,TARGET_CM,WEIGHT_N} from '../../pulley-desk/model.mjs';
import {COMBOS,calculateCombo} from './combo-model.mjs';
const $=id=>document.getElementById(id),S=3,R=16,TOP=55,BOTTOM=238,CRATE=268,BASE_END={fixed:120,movable:160,combo2:95,combo4:75};
const NAMES={fixed:'定滑輪',movable:'動滑輪',combo2:'一定一動',combo4:'二定二動'};
const state={mode:'height',a:'fixed',b:'combo4',amount:0,guide:true};
const calc=(dev,h)=>COMBOS[dev]?calculateCombo(dev,h):calculate(dev,h),n=dev=>calc(dev,0).supportSegments;
const fmt=v=>String(Math.round(v*100)/100);
const t=(x,y,s,c='#476a7d',size=11)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${size}">${s}</text>`;
const line=(x1,y1,x2,y2,color='#b78b52',w=4,dash='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const arc=(cx,cy,over,color)=>`<path d="M${cx-R} ${cy} A${R} ${R} 0 0 ${over?1:0} ${cx+R} ${cy}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
function wheel(x,y,angle,kind){return `<g data-wheel="${kind}" data-wheel-y="${y}"><circle cx="${x}" cy="${y}" r="${R-1}" fill="#bdcfda" stroke="#355b75" stroke-width="2"/><g transform="rotate(${angle} ${x} ${y})">${[0,90,180,270].map(d=>`<path d="M${x} ${y-5}v-8" transform="rotate(${d} ${x} ${y})" stroke="#6b8fa5" stroke-width="3" stroke-linecap="round"/>`).join('')}<circle cx="${x}" cy="${y-10}" r="2.4" fill="#d35e49"/></g><circle cx="${x}" cy="${y}" r="4" fill="#f5f7f9" stroke="#557f96"/></g>`}
const deg=d=>d/R*180/Math.PI;
function crate(x,y){return `<g data-crate-y="${y}"><rect x="${x-28}" y="${y}" width="56" height="40" rx="5" fill="#d6a665" stroke="#9a6b38" stroke-width="2"/><path d="M${x-23} ${y+4}L${x+23} ${y+36}M${x+23} ${y+4}L${x-23} ${y+36}" stroke="#b78543" stroke-width="4"/><rect x="${x-18}" y="${y+12}" width="36" height="17" rx="4" fill="#fff1d7"/>${t(x,y+24,'10 N','#82522c',11)}</g>`}
function handle(x,y,up,base){
 const dir=up?-1:1,arrowY=Math.max(18,Math.min(354,y+dir*24));return `<g data-handle data-handle-x="${x}" data-handle-y="${y}" data-origin-y="${base}" data-up="${up}"><path d="M${x} ${y}v${dir*5}" stroke="#97723c" stroke-width="3"/><rect x="${x-13}" y="${y-7}" width="26" height="14" rx="6" fill="#f5c84f" stroke="#a5791d" stroke-width="2"/><rect x="${x-30}" y="${y-25}" width="60" height="50" fill="transparent" style="touch-action:none;pointer-events:all"/><path d="M${x+23} ${arrowY-dir*12}v${dir*24}m-6 ${-dir*6}l6 ${dir*6} 6 ${-dir*6}" stroke="#c48728" fill="none" stroke-width="2.2" stroke-linejoin="round"/></g>`
}
function geometrySVG(dev,h,side){
 const r=calc(dev,h),yCrate=CRATE-S*h,yBot=BOTTOM-S*h,rope=r.ropeCm,up=dev==='movable',yEnd=BASE_END[dev]+(up?-1:1)*rope*S;
 let rig='',crateX,handX,base=BASE_END[dev];const bearing='#25a59f',free='#b78b52';
 if(dev==='fixed'){
  const cx=115,x0=cx-R,x1=cx+R;crateX=x0;handX=x1;
  rig+=line(cx,22,cx,TOP,'#57839b',6)+wheel(cx,TOP,deg(h*S),'fixed')+line(x0,TOP,x0,yCrate,bearing,4)+arc(cx,TOP,true,free)+line(x1,TOP,x1,yEnd,free,4);
 }else if(dev==='movable'){
  const cx=115,x0=cx-R,x1=cx+R;crateX=cx;handX=x1;
  rig+=line(x0,22,x0,yBot,bearing,4)+wheel(cx,yBot,-deg(h*S),'movable')+arc(cx,yBot,false,bearing)+line(x1,yBot,x1,yEnd,bearing,4)+line(cx,yBot+R,cx,yCrate,'#577e91',4)+`<circle cx="${x0}" cy="22" r="4" fill="#3b6980"/>`;
 }else{
  const c=COMBOS[dev],x0=dev==='combo4'?45:83,xs=Array.from({length:c.segments+1},(_,i)=>x0+2*i*R),bots=[],tops=[];crateX=0;handX=xs.at(-1);
  for(let i=0;i<c.segments/2;i++){const bx=xs[i*2]+R,tx=xs[i*2+1]+R;bots.push(bx);tops.push(tx);
   rig+=line(tx,22,tx,TOP,'#57839b',5)+wheel(bx,yBot,-deg((2*i+1)*h*S),'movable')+wheel(tx,TOP,deg((2*i+2)*h*S),'fixed');
   rig+=line(xs[i*2],i===0?22:TOP,xs[i*2],yBot,bearing,4)+arc(bx,yBot,false,bearing)+line(xs[i*2+1],yBot,xs[i*2+1],TOP,bearing,4)+arc(tx,TOP,true,free);
  }
  crateX=(bots[0]+bots.at(-1))/2;rig+=line(handX,TOP,handX,yEnd,free,4)+`<circle cx="${x0}" cy="22" r="4" fill="#3b6980"/>`;
  for(const bx of bots)rig+=line(bx,yBot+R,bx,yCrate-7,'#577e91',4);
  rig+=line(bots[0],yCrate-7,bots.at(-1),yCrate-7,'#577e91',5)+line(crateX,yCrate-7,crateX,yCrate,'#577e91',4);
 }
 const ticks=Array.from({length:5},(_,i)=>line(245,CRATE-i*15,256,CRATE-i*15,'#7193a2',1)+t(276,CRATE-i*15+4,i*5,'#527283',10)).join('');
 const ropeGuide=up?{x:handX+34,y0:base,y1:yEnd}:{x:handX+34,y0:base,y1:yEnd};
 return `<svg viewBox="0 0 310 370" role="img" aria-label="${NAMES[dev]}，箱高 ${h} cm，${r.supportSegments}段承重繩" data-device="${dev}" data-height="${h}" data-rope="${rope}" data-segments="${r.supportSegments}"><rect x="28" y="13" width="201" height="10" rx="4" fill="#93a9b6"/><rect x="235" y="201" width="52" height="76" rx="5" fill="#f9f8e9" stroke="#cbd8d1"/>${ticks}${t(259,195,'箱高 cm','#4f7788',10)}${line(24,CRATE,245,CRATE,'#96adb5',1,'4 4')}${line(crateX,yCrate,245,yCrate,'#54a9ab',1,'4 4')}${rig}${crate(crateX,yCrate)}${handle(handX,yEnd,up,base)}${line(ropeGuide.x,ropeGuide.y0,ropeGuide.x,ropeGuide.y1,'#e5b459',2,'3 2')}${t(ropeGuide.x-13,Math.max(12,Math.min(345,(base+yEnd)/2)),fmt(rope)+' cm','#a87525',10)}${t(155,362,'承重繩 '+r.supportSegments+' 段','#218e89',12)}</svg>`
}
function row(side,dev){
 const h=state.mode==='height'?state.amount:state.amount/n(dev),r=calc(dev,h);
 return `<section class="sim-card" data-side="${side}"><header>${side}：${NAMES[dev]}</header><div class="pulley-frame">${geometrySVG(dev,h,side)}<button class="pull-target" type="button" data-pull-target aria-label="拉動${side}滑輪把手，使用距離滑桿亦可操作" tabindex="-1"></button></div><div class="sim-read"><span>箱高 ${h} cm</span><span>拉繩 ${r.ropeCm} cm</span><span>拉力 ${fmt(r.forceN)} N</span></div></section>`
}
function card(side,dev){
 const h=state.mode==='height'?state.amount:state.amount/n(dev),r=calc(dev,h);
 const mb=(name,v,max,unit)=>`<div class="metric-row"><span>${name}</span><div class="metric-track"><i style="width:${v/max*100}%"></i></div><b>${fmt(v)} ${unit}</b></div>`;
 return `<div class="comparison-card"><small>${side}：${NAMES[dev]}・${r.supportSegments} 段</small><strong>${fmt(r.inputWorkNcm/100)} J</strong>${mb('拉力',r.forceN,10,'N')}${mb('拉繩長',r.ropeCm,80,'cm')}${mb('木箱上升',h,20,'cm')}<small>輸入功＝${fmt(r.forceN)} × ${fmt(r.ropeCm/100)} m</small></div>`
}
function render(){
 const height=state.mode==='height';$('stage-title').textContent=height?'同樣高度比較':'同樣拉繩距離比較';$('purpose').textContent=height?'比較同一木箱升高相同高度所需的拉力與繩長。':'比較拉相同長度的繩子，各裝置能讓木箱升高多少。';$('focus').textContent=height?'木箱同步升高，黃色把手移動距離不同；承重繩段越多，拉力越小。':'兩組把手移動同樣距離，但承重繩段越多，木箱升得越少。';$('coach-message').textContent=height?'把兩個箱子升到 20 cm。看看 A、B 的拉繩長度與力。':'把兩組的繩子都拉 20 cm。哪邊的箱子升得比較高？';
 $('scenes').innerHTML=row('A',state.a)+row('B',state.b);positionHandles();$('comparison').innerHTML=card('A',state.a)+card('B',state.b);
 $('range-label').textContent=height?'箱高':'拉繩';$('amount').step=height?'1':'4';$('amount').value=state.amount;$('amount').setAttribute('aria-label',height?'同步木箱高度':'同步拉繩距離');$('amount-label').textContent=state.amount+' cm';
 $('scene-note').textContent='綠色表示承受木箱的繩段；棕色為轉向後的自由繩端（動滑輪手拉的那段同時承重）。每個箱重10 N，繩子長度與箱高共用尺度。';
 $('meaning-title').textContent=height?'省力不省功':'拉同樣長的繩，不一定升一樣高';$('meaning').textContent=height?'承重段數越多，所需力量越小，但要拉更多繩。沒有摩擦時，同一箱升高同樣高度，輸入功相同。':'承重繩段數越多，繩長相同時木箱上升距離越小。這就是省力要付出的距離代價。';
 if(drag)document.querySelector('[data-side='+drag.side+']')?.setAttribute('data-drag','true')
}
function set(v){const step=state.mode==='height'?1:4;state.amount=Math.max(0,Math.min(20,Math.round(v/step)*step));render()}
function mode(b){if(!b||state.mode===b.dataset.mode)return;state.mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));set(0)}
const modes=document.querySelector('.modes');let tap=null;modes.addEventListener('click',e=>mode(e.target.closest('[data-mode]')));modes.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-mode]');if(b&&e.pointerType==='touch')tap={id:e.pointerId,b,x:e.clientX,y:e.clientY}});modes.addEventListener('pointerup',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<10)mode(tap.b);tap=null});modes.addEventListener('pointercancel',()=>{tap=null});
$('a-device').addEventListener('change',e=>{state.a=e.target.value;set(0)});$('b-device').addEventListener('change',e=>{state.b=e.target.value;set(0)});
$('amount').addEventListener('input',e=>set(Number(e.target.value)));$('minus').addEventListener('click',()=>set(state.amount-(state.mode==='height'?1:4)));$('plus').addEventListener('click',()=>set(state.amount+(state.mode==='height'?1:4)));$('reset').addEventListener('click',()=>set(0));
function positionHandles(){document.querySelectorAll('.pulley-frame').forEach(frame=>{const svg=frame.querySelector('svg'),g=svg.querySelector('[data-handle]'),button=frame.querySelector('[data-pull-target]');if(!g||!button)return;const pt=svg.createSVGPoint();pt.x=Number(g.dataset.handleX);pt.y=Number(g.dataset.handleY);const q=pt.matrixTransform(svg.getScreenCTM()),r=frame.getBoundingClientRect();button.style.left=(q.x-r.left)+'px';button.style.top=(q.y-r.top)+'px'})}
window.addEventListener('resize',positionHandles);
let drag=null;const scenes=$('scenes');
scenes.addEventListener('pointerdown',e=>{const handle=e.target.closest('[data-pull-target],[data-handle]');if(!handle||e.button!==0)return;const card=handle.closest('[data-side]'),svg=card.querySelector('svg');const dev=svg.dataset.device;drag={id:e.pointerId,side:card.dataset.side,from:state.amount,y:e.clientY,scale:svg.getScreenCTM().d,up:dev==='movable',dev};scenes.setPointerCapture(e.pointerId);card.dataset.drag='true'});
scenes.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const d=(e.clientY-drag.y)/(drag.scale*S)*(drag.up?-1:1);set(drag.from+d/(state.mode==='height'?n(drag.dev):1))});
function end(e,commit){if(!drag||drag.id!==e.pointerId)return;const prev=drag.from;drag=null;if(!commit)set(prev);else render()}
scenes.addEventListener('pointerup',e=>end(e,true));scenes.addEventListener('pointercancel',e=>end(e,false));
$('guide-toggle').addEventListener('click',()=>{state.guide=!state.guide;$('coach').hidden=!state.guide;$('guide-toggle').setAttribute('aria-pressed',String(state.guide));$('guide-toggle').textContent='余老師引導 '+(state.guide?'✓':'關')});render();
