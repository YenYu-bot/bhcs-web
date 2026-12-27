import {energy,G} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),NS='http://www.w3.org/2000/svg';
const initial=()=>({mass:1,height:2,progress:0,loss:0});
const state=initial();
const MAX_ENERGY=90, RUN=4, SLOW=.55;
let previous=null,guideOn=true,lastAction='',drag=null,running=false,frame=0,elapsed=0,startedAt=0,track=null,lossGesture=null;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),f1=n=>n.toFixed(1),f2=n=>n.toFixed(2),fmt=n=>String(Number(n.toFixed(1)));
const current=()=>energy(state);
function el(tag,attrs,parent){const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));parent.append(node);return node;}
function txt(parent,x,y,s,props={}){const n=el('text',{x,y,'text-anchor':'middle','font-family':'inherit','font-weight':750,fill:'#34526d',...props},parent);n.textContent=s;return n;}
function buildTrack(){
 scene.replaceChildren();scene.dataset.mode='energy';
 const A={x:142,y:281-state.height*65},B={x:566,y:281},dx=B.x-A.x,dy=B.y-A.y,angle=Math.atan2(dy,dx)*180/Math.PI;
 const defs=el('defs',{},scene);
 const grad=el('linearGradient',{id:'slopeWood',x2:0,y2:1},defs);
 [['0%','#e9c58f'],['100%','#c69856']].forEach(([offset,color])=>el('stop',{offset,'stop-color':color},grad));
 const wood=el('pattern',{id:'slopeGrain',width:22,height:18,patternUnits:'userSpaceOnUse'},defs);
 el('path',{d:'M0 8Q11 2 22 8',fill:'none',stroke:'#9d7546','stroke-width':.8,opacity:.22},wood);
 const outline=`M98 ${A.y}H${A.x}L${B.x} ${B.y}H98Z`;
 el('rect',{x:8,y:9,width:664,height:316,rx:22,fill:'#f1f9fe',stroke:'#e0edf6'},scene);
 el('path',{d:outline,fill:'url(#slopeWood)',stroke:'#61778a','stroke-width':2,'stroke-linejoin':'round'},scene);
 el('path',{d:outline,fill:'url(#slopeGrain)'},scene);
 el('path',{d:`M98 ${A.y}H${A.x}L${B.x} ${B.y}`,stroke:state.loss?'#926a4e':'#e9f8fa',fill:'none','stroke-width':state.loss?9:7,'stroke-linecap':'round'},scene);
 if(state.loss)el('path',{d:`M${A.x} ${A.y}L${B.x} ${B.y}`,stroke:'#573a2c',fill:'none','stroke-width':2.5,'stroke-dasharray':'3 7','stroke-linecap':'round'},scene);
 el('path',{d:`M38 ${B.y}H639`,stroke:'#61778a','stroke-width':3,'stroke-linecap':'round'},scene);
 el('path',{d:`M67 ${A.y}V${B.y}M59 ${A.y}H75M59 ${B.y}H75`,fill:'none',stroke:'#2876a9','stroke-width':2},scene);
 txt(scene,54,A.y-10,`${state.height} m`,{'font-size':14,fill:'#0879d4'});
 txt(scene,61,B.y+19,'0 m',{'font-size':13});
 for(const k of [0,.5,1]){
  const x=A.x+dx*k,y=A.y+dy*k;
  el('circle',{cx:x,cy:y,r:5,fill:'#fff',stroke:'#477da4','stroke-width':2},scene);
 }
 txt(scene,A.x,312,'坡頂',{'font-size':14});txt(scene,A.x+dx*.5,312,'半途',{'font-size':14});txt(scene,B.x,312,'坡底',{'font-size':14});
 const label=el('g',{},scene);el('rect',{x:476,y:20,width:178,height:30,rx:15,fill:state.loss?'#f9ead7':'#dcf3f6',stroke:state.loss?'#ecd4b5':'#b9e4e8'},label);
 txt(label,565,40,state.loss?`生熱比例 ${state.loss}%`:'光滑坡面',{'font-size':13,fill:state.loss?'#87522b':'#087b7d'});
 const cart=el('g',{'data-handle':'cart',role:'img','aria-label':'可拖動小車'},scene);
 const heat=el('g',{'aria-hidden':'true',opacity:0,'pointer-events':'none'},cart);
 for(let i=0;i<3;i++)el('path',{d:`M${-44-i*14} -8 q -5 -9 0 -17 q 5 -8 0 -15`,stroke:'#e86f42','stroke-width':3,fill:'none','stroke-linecap':'round'},heat);
 // Use the existing illustrated cart and add a separate mass badge.
 el('image',{href:'../../../assets/science/props/prop-toy-cart.webp',x:-51,y:-34,width:102,height:34,'pointer-events':'none'},cart);
 if(state.mass>1){for(let i=0;i<state.mass-1;i++){const x=-23+i*24;el('rect',{x,y:-57,width:23,height:25,rx:4,fill:'#6b7990',stroke:'#354b64','stroke-width':1.8},cart);txt(cart,x+11.5,-41,'1',{'font-size':11,fill:'#fff'});}}
 // Upright readout independent of ramp rotation is positioned separately.
 const badge=el('g',{'pointer-events':'none'},scene);
 el('rect',{x:-33,y:-15,width:66,height:27,rx:13,fill:'#fff',stroke:'#8cc9ee','stroke-width':1.8},badge);
 txt(badge,0,4,`${state.mass} kg`,{'font-size':15,fill:'#0879d4'});
 el('rect',{x:-65,y:-65,width:130,height:87,rx:10,fill:'transparent'},cart);
 track={A,B,dx,dy,angle,cart,badge,heat};
}
function setText(id,value){const n=$(id),s=String(value);if(n.textContent!==s)n.textContent=s;}
function guide(){
 $('coach').hidden=!guideOn;$('guide-toggle').textContent=guideOn?'余老師引導 ✓':'自由操作';$('guide-toggle').setAttribute('aria-pressed',String(guideOn));
 let t,pose='point';
 if(running)t='小車正在下滑！留意高度下降時，三條能量怎麼變。';
 else if(previous&&lastAction==='mass'){t='質量換了，看看同位置比較的總能量與速率，有哪些變化？';pose='wow';}
 else if(previous&&lastAction==='loss'){t='同質量、同高度、同位置，比較粗糙和光滑坡面的動能與熱。';pose='wow';}
 else if(previous&&lastAction==='height'){t='起始高度不同，看看相同下滑比例時的總能量與速率。';pose='wow';}
 else if(state.progress===100){t=state.loss?'小車到底了。看看熱能有多少，三種能量加起來呢？':'小車到底了！換成 2 kg，看看速率和動能是否一起改變。';pose='thumb';}
 else if(state.progress>0){t='高度減少了。比較位能減少的部分，動能和熱能各增加多少。';pose='wow';}
 else t='按播放下滑，或直接把小車拖到半途，看看能量帳。';
 setText('coach-message',t);const img='../../mini-lab/img/doc-'+pose+'.png';if($('coach-avatar').getAttribute('src')!==img)$('coach-avatar').src=img;
}
const names={mass:'質量',height:'起始高度',loss:'生熱比例'};
function compare(read){
 const host=$('compare'),pos=Math.round(state.progress)+'%';
 if(!previous){
  host.innerHTML='<div class="cmp-row"><div class="cmp-title">先拖動或播放小車</div><div class="cmp-ledger">改變質量、高度或生熱比例，即可看同位置兩種設定的結果。</div></div>';
  setText('compare-caption','不必記錄或回答問題，對照會自動出現。');return;
 }
 const old=energy({...previous.state,progress:state.progress});
 const condition=q=>`${q.mass} kg・${q.height} m・生熱 ${q.loss}%`;
 const row=(label,q,v,active)=>`<div class="cmp-row${active?' current':''}"><div class="cmp-title"><span>${label}</span><span>${condition(q)}</span></div><div class="cmp-values"><span>總能量<strong>${f1(v.total)} J</strong></span><span>速率<strong>${f2(v.speed)} m/s</strong></span></div><div class="cmp-ledger"><span>位能 <b>${f1(v.potential)} J</b></span><span>動能 <b>${f1(v.kinetic)} J</b></span><span>熱能 <b>${f1(v.thermal)} J</b></span></div><div class="cmp-dots" aria-label="共通 90 J 能量比例">${[['pe',v.potential],['ke',v.kinetic],['heat',v.thermal]].map(([c,n])=>`<i class="${c}" style="width:${100*n/MAX_ENERGY}%"></i>`).join('')}</div></div>`;
 host.innerHTML=row('前一設定',previous.state,old,false)+row('目前設定',state,read,true);
 setText('compare-caption',`固定下滑比例 ${pos}，比較「${names[previous.key]}」不同的兩種設定；使用相同能量刻度。`);
}
function updatePosition(q){
 const t=state.progress/100,x=track.A.x+track.dx*t,y=track.A.y+track.dy*t;
 const angle=track.angle*(1-clamp((t-.9)/.1,0,1));
 track.cart.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
 track.badge.setAttribute('transform',`translate(${x.toFixed(2)} ${Math.max(24,y-(state.mass>1?77:53)).toFixed(2)})`);
 track.heat.setAttribute('opacity',q.thermal>0?Math.min(.9,.25+q.thermal/20):0);
}
function live(updateCoach=false){
 const q=current();
 updatePosition(q);
 $('position').value=String(Math.round(state.progress));setText('position-value',Math.round(state.progress)+'%');
 setText('instant-height',f2(q.h)+' m');setText('instant-speed',f2(q.speed)+' m/s');
 setText('instant-pe',fmt(q.potential)+' J');setText('instant-ke',fmt(q.kinetic)+' J');setText('instant-heat',fmt(q.thermal)+' J');
 setText('total',f1(q.total));setText('stack-total','總能量 '+fmt(q.total)+' J');
 const a=[q.potential,q.kinetic,q.thermal].map(v=>f1(v));const eq=Math.abs(a.reduce((sum,v)=>sum+Number(v),0)-Number(f1(q.total)))<.001?'=':'≈';
 setText('equation',a.join(' + ')+' '+eq+' '+f1(q.total)+' J');
 for(const [k,n] of [['pe',q.potential],['ke',q.kinetic],['heat',q.thermal]]){$('bar-'+k).style.width=(100*n/MAX_ENERGY)+'%';$('stack-'+k).style.width=(100*n/MAX_ENERGY)+'%';setText('value-'+k,f1(n)+' J');}
 compare(q);
 $('play').setAttribute('aria-pressed',String(running));setText('play',running?'Ⅱ 暫停':state.progress>=100?'▶ 再播放':'▶ 播放下滑');
 $('back').disabled=state.progress<=0;$('forward').disabled=state.progress>=100;
 if(updateCoach)guide();
}
function render(){
 for(const key of ['mass','height','loss'])document.querySelectorAll('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset[key])===state[key])));
 $('loss').value=state.loss;setText('loss-value',state.loss+'%');buildTrack();live(true);
}
function stop(updateGuide=true){if(frame)cancelAnimationFrame(frame);frame=0;running=false;if(updateGuide)live(true);}
function setPosition(p,action='position',defer=false){stop(false);state.progress=clamp(Math.round(p),0,100);lastAction=action;live(!defer);}
function finishDrag(){
 if(!drag)return;const id=drag.id;drag=null;scene.classList.remove('dragging');if(scene.hasPointerCapture(id))scene.releasePointerCapture(id);
}
function setParameter(key,value,baseline=null){
 if(state[key]===value)return;stop(false);finishDrag();previous={state:{...(baseline||state)},key};state[key]=value;lastAction=key;render();
}
function play(){
 if(running){stop();return}
 finishDrag();if(state.progress>=100)state.progress=0;
 // The same energy model sets endpoint speed. Animation is a slowed, uniform-acceleration illustration.
 // Run length is fixed at 4 m horizontally; p=(t/T)^2 for a uniform incline and loss fraction.
 const vEnd=energy({...state,progress:100}).speed,duration=2*Math.hypot(RUN,state.height)/vEnd/SLOW*1000;
 elapsed=Math.sqrt(state.progress/100)*duration;startedAt=performance.now();running=true;lastAction='play';live(true);
 const tick=now=>{if(!running)return;const t=clamp((elapsed+now-startedAt)/duration,0,1);state.progress=100*t*t;if(t>=1){running=false;frame=0;state.progress=100;live(true);}else{live(false);frame=requestAnimationFrame(tick);}};
 frame=requestAnimationFrame(tick);
}
$('play').onclick=play;$('top').onclick=()=>setPosition(0);$('bottom').onclick=()=>setPosition(100);$('back').onclick=()=>setPosition(state.progress-5);$('forward').onclick=()=>setPosition(state.progress+5);
$('position').oninput=e=>setPosition(Number(e.target.value));
$('loss').addEventListener('pointerdown',()=>{lossGesture={...state};});
$('loss').oninput=e=>setParameter('loss',Number(e.target.value),lossGesture);
for(const type of ['change','pointercancel','blur'])$('loss').addEventListener(type,()=>{lossGesture=null;});
for(const k of ['mass','height','loss'])document.querySelectorAll('[data-'+k+']').forEach(b=>b.onclick=()=>setParameter(k,Number(b.dataset[k])));
$('guide-toggle').onclick=()=>{guideOn=!guideOn;guide();};$('reset').onclick=()=>{stop(false);finishDrag();Object.assign(state,initial());previous=null;lastAction='';render();};
for(const button of document.querySelectorAll('button')){
 if(!button.onclick)continue;const action=button.onclick;let touch=null,lastTouch=-Infinity;
 button.onclick=e=>{if(e.detail!==0&&(e.pointerType==='touch'||!e.pointerType)&&performance.now()-lastTouch<800)return;action(e);};
 button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!button.disabled)touch={id:e.pointerId,x:e.clientX,y:e.clientY};});
 button.addEventListener('pointercancel',e=>{if(touch?.id===e.pointerId)touch=null;});
 button.addEventListener('pointerup',e=>{if(touch?.id!==e.pointerId)return;const a=touch;touch=null;const b=button.getBoundingClientRect();if(button.disabled||Math.hypot(e.clientX-a.x,e.clientY-a.y)>10||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return;lastTouch=performance.now();action(e);});
}
function point(e){const q=scene.createSVGPoint();q.x=e.clientX;q.y=e.clientY;return q.matrixTransform(scene.getScreenCTM().inverse());}
scene.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-handle=cart]')||drag||e.button>0)return;e.preventDefault();stop(false);const p=point(e);drag={id:e.pointerId,x:p.x,y:p.y,start:state.progress,dx:track.dx,dy:track.dy};scene.setPointerCapture(e.pointerId);scene.classList.add('dragging');live(false);});
scene.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const p=point(e),d=drag,k=((p.x-d.x)*d.dx+(p.y-d.y)*d.dy)/(d.dx*d.dx+d.dy*d.dy);setPosition(d.start+k*100,'drag',true);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;finishDrag();live(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop();});
render();
