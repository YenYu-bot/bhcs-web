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
// Matched comparison time, one variable changed. Counts are actual model
// bubble emissions, not measured gas volume. The original draggable tank stays live.
let pairTime=0,pairPlaying=false,pairLast=0,pairRAF=0,pairSignature='';
const refValues={light:2,co2:'low',temp:25},pairState=side=>side==='left'?{...state,[compare]:refValues[compare]}:{...state};
const pairName=(k,v)=>k==='light'?label(k,v)+'光':k==='co2'?'CO₂ '+label(k,v):label(k,v);
function buildPair(){
 const signature=JSON.stringify([compare,state.light,state.co2,state.temp]);
 if(signature===pairSignature)return;
 pairSignature=signature;pairTime=0;pairFlow(false);
 if($('pair-settings').dataset.axis!==compare){$('pair-settings').dataset.axis=compare;$('pair-settings').replaceChildren(...values[compare].map(v=>{const b=document.createElement('button');b.type='button';b.dataset.pairValue=String(v);b.textContent=pairName(compare,v);b.setAttribute('aria-pressed',String(state[compare]===v));b.onclick=()=>set(compare,v);return b;}));}
 for(const b of $('pair-settings').querySelectorAll('button'))b.setAttribute('aria-pressed',String(String(state[compare])===b.dataset.pairValue));
 const fixed=$('pair-fixed-controls'),names={light:'固定光照',co2:'固定 CO₂',temp:'固定水溫'};
 if(fixed.dataset.axis!==compare){fixed.dataset.axis=compare;fixed.replaceChildren(...Object.keys(values).filter(k=>k!==compare).map(k=>{
  const row=document.createElement('label'),title=document.createElement('span'),input=document.createElement('select');title.textContent=names[k];input.dataset.pairFixed=k;input.setAttribute('aria-label',names[k]);
  for(const v of values[k]){const option=document.createElement('option');option.value=String(v);option.textContent=pairName(k,v);input.append(option);}
  input.onchange=()=>{state={...state,[k]:k==='co2'?input.value:Number(input.value)};render();};row.append(title,input);return row;
 }));}
 for(const input of fixed.querySelectorAll('select'))input.value=String(state[input.dataset.pairFixed]);

 $('pair-tanks').replaceChildren();
 for(const side of ['left','right']){
  const st=pairState(side),r=photo(st),panel=document.createElement('article');panel.className='pair-tank';panel.dataset.tank=side;panel.dataset.rate=String(r.rate);panel.dataset.conditions=JSON.stringify(st);
  panel.innerHTML=`<h4>${side==='left'?'A 參考':'B 目前'}・${pairName(compare,st[compare])}</h4><svg viewBox="0 0 144 146" role="img" aria-label="${side==='left'?'A 參考':'B 目前'}水蘊草冒泡"></svg><div class="pair-count"><span>累計冒泡</span><b data-pair-count>0</b></div><div class="bubble-dots" aria-hidden="true">${'<i></i>'.repeat(30)}</div>`;
  $('pair-tanks').append(panel);const v=panel.querySelector('svg');
  svg('rect',{x:4,y:31,width:135,height:109,rx:12,fill:'#c9eff6',stroke:'#69adc6','stroke-width':1.5},v);
  svg('path',{d:'M5 33Q39 37 70 33T138 33',stroke:'#8ec3d4','stroke-width':1.6,fill:'none'},v);
  svg('path',{d:'M5 130Q70 120 139 130V138H5Z',fill:'#d8c79e'},v);
  const gl=svg('g',{'data-pair-lamp':st.light},v);
  svg('path',{d:'M54 4H90L96 18H48Z',fill:'#f1ce68',stroke:'#b68929','stroke-width':1.5},gl);
  for(let j=0;j<st.light;j++)svg('path',{d:`M${59-j*3} 20L${49-j*11} 52M${85+j*3} 20L${95+j*11} 52`,stroke:'#efbc39','stroke-width':2.5,opacity:.82,'stroke-linecap':'round'},gl);
  const plants=svg('g',{'data-pair-plants':'true'},v);
  for(const [x,h,lean,seed] of [[41,65,-7,5],[72,78,7,14],[101,59,-4,23]])elodea(svg,plants,{x,y:132,h,lean,seed,scale:.72});
  const tempColor=st.temp===10?'#318ac9':st.temp===40?'#e15f45':'#28a47e',top={10:86,25:69,40:50}[st.temp];
  svg('rect',{x:122,y:45,width:7,height:66,rx:3.5,fill:'#fff',stroke:'#759cac'},v);svg('rect',{x:124,y:top,width:3,height:108-top,rx:1.5,fill:tempColor},v);svg('circle',{cx:125.5,cy:112,r:5.2,fill:tempColor,stroke:'#6f9aaa'},v);
  svg('g',{'data-pair-bubbles':'true'},v);
 }
 updatePair();
}
function updatePair(){
 $('pair-time').textContent=Math.floor(pairTime)+' 秒';$('pair-scrub').value=Math.floor(pairTime);
 const amounts=[];
 for(const panel of $('pair-tanks').querySelectorAll('[data-tank]')){
  const st=pairState(panel.dataset.tank),rate=photo(st).rate,n=Math.min(30,Math.floor(pairTime*rate/60+1e-9));amounts.push(n);
  panel.dataset.count=n;panel.dataset.time=pairTime.toFixed(3);panel.querySelector('[data-pair-count]').textContent=n+' 個';
  [...panel.querySelectorAll('.bubble-dots i')].forEach((dot,i)=>dot.classList.toggle('emitted',i<n));
  const group=panel.querySelector('[data-pair-bubbles]');group.replaceChildren();
  for(let i=1;i<=n;i++){const age=pairTime-i*60/rate;if(age>=12||age<0)continue;
   const x=25+(i*31)%84+2*Math.sin(age+.5*i),y=91-56*age/12;
   svg('circle',{cx:x.toFixed(2),cy:y.toFixed(2),r:4.5+(i%3)*.6,fill:'#fff','fill-opacity':.88,stroke:'#2b96b8','stroke-width':1.35,'data-pair-emission':i},group);}
 }
 $('pair-interpretation').textContent=pairTime<1?'按同步播放，或拖時間比較氣泡。':pairTime>=60?(amounts[0]===amounts[1]?'同時間冒泡數相同，本模型的速率沒有增加。':(amounts[1]>amounts[0]?'B 水槽冒泡較多，模型速率較快。':'A 水槽冒泡較多，模型速率較快。')):'觀察兩水槽的氣泡產生快慢。';
}
function pairFlow(on){cancelAnimationFrame(pairRAF);pairPlaying=on;pairLast=0;$('pair-play').setAttribute('aria-pressed',String(on));$('pair-play').textContent=on?'Ⅱ 暫停':pairTime>=60?'▶ 再比較':'▶ 同步播放';if(on)pairRAF=requestAnimationFrame(pairTick);}
function pairTick(now){if(!pairPlaying)return;const dt=pairLast?Math.min(.1,(now-pairLast)/1000):0;pairLast=now;pairTime=Math.min(60,pairTime+dt*6);updatePair();if(pairTime>=60)pairFlow(false);else pairRAF=requestAnimationFrame(pairTick);}
function resetPair(){pairTime=0;pairFlow(false);updatePair();}
$('pair-play').onclick=()=>{if(pairPlaying){pairFlow(false);return;}if(pairTime>=60)resetPair();pairFlow(true);};
$('pair-scrub').oninput=e=>{pairTime=+e.target.value;pairFlow(false);updatePair();};
$('pair-reset').onclick=resetPair;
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
  buildPair();
  $('coach-message').textContent=compare==='temp'?'固定光照和 CO₂，換水溫，再同步播放雙水槽。':compare==='co2'?'試試強光下 CO₂ 高、低，看看同步冒泡差異。':'把檯燈往光強方向拖，試雙水槽同期冒泡；再降低 CO₂ 比較。';
}
function set(key,value){state={...state,[key]:value};compare=key;render();}
for(const b of document.querySelectorAll('[data-setting]'))b.addEventListener('click',()=>{const k=b.dataset.setting;set(k,k==='co2'?b.dataset.value:Number(b.dataset.value));});
for(const b of document.querySelectorAll('[data-compare]'))b.addEventListener('click',()=>{compare=b.dataset.compare;render();});
$('guide-toggle').addEventListener('click',()=>{guide=!guide;$('coach').hidden=!guide;$('guide-toggle').setAttribute('aria-pressed',String(guide));$('guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';});
$('reset').addEventListener('click',()=>{state={...initial};compare='light';gesture=null;pairSignature='';render();setMotion();});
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
