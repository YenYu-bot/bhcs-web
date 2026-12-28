import { photo } from './model.mjs';
import { plantDefs, elodea } from '../shared/plants.mjs';

const $ = id => document.getElementById(id);
const initial = { light:1, co2:'high', temp:25 };
const values = { light:[1,2,3], co2:['low','high'], temp:[10,25,40] };
const label = (key,value) => key === 'light' ? ['','弱','中','強'][value] : key === 'co2' ? (value === 'high' ? '高' : '低') : value+'°C';
const xFor = n => 70+(n-1)*83;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const scene=$('scene'),lamp=$('lamp'),bubbles=$('bubbles');
let state={...initial},compare='light',guide=true,gesture=null,rate=photo(state).rate;
const svg = (tag,attrs,parent) => {
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs)) e.setAttribute(key,String(value));
  parent.append(e); return e;
};
plantDefs(svg,scene);
[[353,145,15,.75],[395,164,-7,.4],[452,153,14,.6],[492,180,-16,.2],[525,132,11,0]].forEach(([x,h,lean,depth],i)=>{
  elodea(svg,$('plants'),{x,y:271,h,lean,depth,seed:5+i*9,branchDir:i%2?1:-1,scale:1.15});
});
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const liveBubbles=[];
let last=0,accumulated=0,serial=0,frame=0;
function emitBubble(){
  const i=serial++, x=363+(i*73)%175, y=198+(i*37)%46, r=4.5+(i%3)*1.1;
  const e=svg('circle',{cx:x,cy:y,r,fill:'#fff',stroke:'#3c9cbd','stroke-width':1.3,'fill-opacity':.78},bubbles);
  liveBubbles.push({e,x,y,r,phase:i,age:0});
}
function clearBubbles(){liveBubbles.splice(0);bubbles.replaceChildren();accumulated=0;last=0;}
function staticBubbles(){
  clearBubbles();
  for(let i=0;i<Math.ceil(rate/5);i++){
    const x=363+(i*73)%175,y=110+(i*37)%115;
    svg('circle',{cx:x,cy:y,r:5+i%3,fill:'#fff',stroke:'#3c9cbd','stroke-width':1.3,'fill-opacity':.8},bubbles);
  }
}
// 6× simulation time: a modeled rate of 30/min emits 3 visible bubbles per real second.
// In-flight bubbles persist through a setting change; only the new emission interval changes.
function tick(now){
  const dt=last?Math.min((now-last)/1000,.1):0;last=now;
  accumulated+=dt*rate/10;
  while(accumulated>=1){accumulated-=1;emitBubble();}
  for(let i=liveBubbles.length-1;i>=0;i--){
    const b=liveBubbles[i];b.age+=dt;const y=b.y-63*b.age;
    if(y<94){b.e.remove();liveBubbles.splice(i,1);continue;}
    b.e.setAttribute('cy',y.toFixed(2));b.e.setAttribute('cx',(b.x+Math.sin(b.age*4+b.phase)*2).toFixed(2));
  }
  frame=requestAnimationFrame(tick);
}
function setMotion(){
  cancelAnimationFrame(frame);clearBubbles();
  if(motion.matches)staticBubbles();else {emitBubble();frame=requestAnimationFrame(tick);}
}
motion.addEventListener('change',setMotion);
function positionLamp(x){
  lamp.setAttribute('transform','translate('+x+' 0)');
  $('beam-shape').setAttribute('d','M'+(x+60)+' 77L319 65L319 257L'+(x+65)+' 126Z');
}
function render(){
  const r=photo(state);rate=r.rate;
  if(!gesture)positionLamp(xFor(state.light));
  $('beam-shape').setAttribute('opacity',String(.24+state.light*.18));
  $('svg-light').textContent=label('light',state.light)+'光';
  lamp.setAttribute('aria-valuenow',String(state.light));lamp.setAttribute('aria-valuetext',label('light',state.light)+'光');
  const tempY={10:143,25:102,40:78}[state.temp];
  for(const id of ['temp-bulb','temp-column'])$(id).setAttribute('fill',state.temp===10?'#318ac9':state.temp===40?'#e15f45':'#28a47e');
  $('temp-column').setAttribute('y',tempY);$('temp-column').setAttribute('height',167-tempY);$('svg-temp').textContent=state.temp+'°C';
  if(motion.matches)staticBubbles();
  $('rate').textContent=String(rate);
  $('condition').textContent=label('light',state.light)+'光 · CO₂ '+label('co2',state.co2)+' · '+label('temp',state.temp);
  for(const k of Object.keys(values))$(k+'-value').textContent=label(k,state[k]);
  for(const b of document.querySelectorAll('[data-setting]'))b.setAttribute('aria-pressed',String(String(state[b.dataset.setting])===b.dataset.value));
  for(const b of document.querySelectorAll('[data-compare]'))b.setAttribute('aria-pressed',String(compare===b.dataset.compare));
  const limiting={light:'光照較不足',co2:'二氧化碳較不足',both:'光照與二氧化碳皆限制速率'}[r.limit];
  $('limit').textContent=r.tempFactor<1?'溫度不適合':limiting;
  $('limit-note').textContent=r.tempFactor<1?'此模型中溫度使速率減半；光照／CO₂ 條件：'+limiting+'。':'以目前模型設定判斷，可調整另一項條件觀察速率是否改變。';
  const fixedKeys=Object.keys(values).filter(k=>k!==compare);
  const names={light:'光照',co2:'二氧化碳',temp:'水溫'};
  $('fixed').textContent='固定：'+fixedKeys.map(k=>names[k]+' '+label(k,state[k])).join('、');
  $('bars').replaceChildren(...values[compare].map(v=>{
    const result=photo({...state,[compare]:v}).rate;
    const row=document.createElement('div');row.className='bar-row'+(state[compare]===v?' current':'');row.dataset.value=String(v);row.dataset.rate=String(result);
    const name=document.createElement('span');name.textContent=label(compare,v);
    const track=document.createElement('div');track.className='bar-track';
    const bar=document.createElement('div');bar.className='bar-fill';bar.style.width=(result/30*100)+'%';track.append(bar);
    const n=document.createElement('strong');n.textContent=String(result);
    row.append(name,track,n);row.setAttribute('aria-label',name.textContent+' '+result+' 個／分鐘'+(state[compare]===v?'，目前設定':''));return row;
  }));
  $('coach-message').textContent=compare==='temp'?'固定光照和 CO₂，換成 10°C 或 40°C，比比氣泡速度。':compare==='co2'?'試試強光下切換 CO₂ 高、低，觀察速率是否改變。':'把檯燈往右拖近水蘊草，觀察每分鐘氣泡數。再試 CO₂ 低時的強光。';
}
function set(key,value){state={...state,[key]:value};compare=key;render();}
for(const b of document.querySelectorAll('[data-setting]'))b.addEventListener('click',()=>{const k=b.dataset.setting;set(k,k==='co2'?b.dataset.value:Number(b.dataset.value));});
for(const b of document.querySelectorAll('[data-compare]'))b.addEventListener('click',()=>{compare=b.dataset.compare;render();});
$('guide-toggle').addEventListener('click',()=>{guide=!guide;$('coach').hidden=!guide;$('guide-toggle').setAttribute('aria-pressed',String(guide));$('guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';});
$('reset').addEventListener('click',()=>{state={...initial};compare='light';gesture=null;render();setMotion();});
function point(e){
  const pt=scene.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(scene.getScreenCTM().inverse());
}
lamp.addEventListener('pointerdown',e=>{
  if(gesture||e.button!==0)return;
  e.preventDefault();gesture={id:e.pointerId,start:point(e).x,x:xFor(state.light),prior:state.light,priorCompare:compare};
  lamp.setPointerCapture(e.pointerId);
});
lamp.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return;
  const x=clamp(gesture.x+point(e).x-gesture.start,xFor(1),xFor(3));
  positionLamp(x);
  const n=1+Math.round((x-xFor(1))/83);
  if(n!==state.light){state={...state,light:n};compare='light';render();}
});
function finish(e,cancel=false){
  if(gesture?.id!==e.pointerId)return;
  if(cancel){state={...state,light:gesture.prior};compare=gesture.priorCompare;}
  gesture=null;render();
}
lamp.addEventListener('pointerup',e=>finish(e));
lamp.addEventListener('pointercancel',e=>finish(e,true));
lamp.addEventListener('lostpointercapture',e=>finish(e,true));
lamp.addEventListener('keydown',e=>{
  let v=state.light;
  if(['ArrowRight','ArrowUp'].includes(e.key))v++;
  else if(['ArrowLeft','ArrowDown'].includes(e.key))v--;
  else if(e.key==='Home')v=1;
  else if(e.key==='End')v=3;
  else return;
  e.preventDefault();set('light',clamp(v,1,3));
});
render();setMotion();
