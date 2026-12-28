import {calculate} from '../../../scripts/science/models.mjs';
import {defs,leg,hammer,arm,pot,eye,ball,cord} from './free-art.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),NS='http://www.w3.org/2000/svg',clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),fmt=x=>Math.round(x*1000)/1000;
const S={mode:'path',action:'knee',drop:20,phase:0,playing:false,guide:true,game:'idle',measured:null};
const names={knee:'膝跳反射',withdraw:'碰燙縮手',catch:'看到球接住'};
const model=()=>calculate('nerve-reflex',{action:S.action,drop:S.drop});
const time=d=>Math.sqrt(2*(d/100)/10),duration=()=>model().steps*.68;
const statusText={knee:'輕敲髕骨下方肌腱，使大腿肌肉受到伸展；肌梭是受器，脊髓直接形成反射。',withdraw:'皮膚接受熱刺激，經脊髓反射縮手，不必等待大腦判斷；感覺訊息也可上傳大腦。',catch:'眼睛接收視覺刺激，經大腦判斷並沿脊髓與運動神經傳遞，手臂肌肉執行動作。'};
const el=(tag,a,parent=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a??{}))if(v!=null)n.setAttribute(k,v);parent.append(n);return n;};
const txt=(g,x,y,t,a={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':17,'font-weight':800,fill:'#294966',...a},g);n.textContent=t;return n;};
const stroke=(d,c,w=3,parent=svg,extra={})=>el('path',{d,fill:'none',stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',...extra},parent);
const arrow=(d,c,g=svg)=>stroke(d,c,4,g,{'marker-end':`url(#nr-${c==='#2F86D6'?'s':'m'})`});
const currentStep=()=>S.phase<=0?-1:Math.min(model().steps-1,Math.floor(S.phase/100*model().steps));
let anatomy=null,signalPaths=[],pulse=null,legPart=null,armPart=null,stimulusPart=null,ballPart=null,brainHalo=null,spineHalo=null;
function renderPath(){
 svg.replaceChildren();svg.dataset.mode='path';svg.setAttribute('viewBox','0 0 640 380');defs(el,svg);
 el('rect',{x:12,y:12,width:616,height:356,rx:20,fill:'#f7fbff',stroke:'#d5e6f6'},svg);
 const g=el('g',{transform:S.action==='knee'?'translate(-12 -54) scale(.87)':'translate(-12 -10) scale(.87)'},svg);
 anatomy=g;legPart=armPart=stimulusPart=ballPart=null;
 if(S.action==='knee'){
  legPart=leg(el,g,false);stimulusPart=hammer(el,g,354,277,-43);txt(svg,151,40,'輕敲膝蓋下方肌腱',{'font-size':18});
  // Sensor is in the quadriceps muscle, not at the tendon tap site.
  el('ellipse',{cx:208,cy:236,rx:29,ry:12,fill:'#f4b79b',stroke:'#b27658','stroke-width':1.5},g);
  el('path',{d:'M186 236h44m-33-6v12m11-12v12m11-12v12',stroke:'#b06e68','stroke-width':2.5},g);
  txt(g,205,215,'大腿肌梭',{'font-size':16,fill:'#216b9c'});el('path',{d:'M205 218v9',stroke:'#438cc4','stroke-width':2,'stroke-dasharray':'4 3'},g);
 }else if(S.action==='withdraw'){
  pot(el,g,316,282);armPart=el('g',{},g);arm(el,armPart,286,260,true);txt(svg,155,40,'模擬手碰到熱鍋',{'font-size':18});
  el('circle',{cx:284,cy:260,r:9,fill:'#ffeaaa',stroke:'#d9483a','stroke-width':2},g);
 }else{
  eye(el,g,140,159);armPart=el('g',{},g);arm(el,armPart,290,322,true);ballPart=el('g',{},g);ball(el,ballPart,335,198);stroke('M335 230Q335 257 315 296','#a6afb9',2,g,{'stroke-dasharray':'6 6'});txt(svg,151,40,'看到球飛來再接住',{'font-size':18});
 }
 const hit=el('rect',{x:22,y:48,width:310,height:300,rx:16,fill:'transparent','data-trigger':'true',tabindex:0,role:'button','aria-label':'觸發'+names[S.action]},svg);
 void hit;
 // Path connectors are deliberately schematic, with the receptor and
 // effector at different physical sites. Purple ascending signal is not a
 // required part of the reflex motor loop.
 const C=465,brainY=82,cordY=240;
 el('image',{href:'../../../assets/science/props/prop-brain.webp',x:406,y:22,width:118,height:81},svg);
 brainHalo=el('ellipse',{cx:C,cy:65,rx:64,ry:48,fill:'none',stroke:'#f4bd4a','stroke-width':5,opacity:0},svg);
 txt(svg,C,115,'大腦',{'font-size':18,fill:'#7055a8'});
 stroke('M452 119V195M478 119V195','#b8a8c7',3);el('rect',{x:453,y:119,width:24,height:77,fill:'#e4dced',opacity:.8},svg);
 const cg=el('g',{},svg);cord(el,txt,cg,C,cordY,false);spineHalo=el('ellipse',{cx:C,cy:cordY,rx:71,ry:59,fill:'none',stroke:'#f4bd4a','stroke-width':5,opacity:0},svg);
 let sens,mot,asc=null,desc=null;
 if(S.action==='knee'){sens='M169 151Q298 108 420 210';mot='M435 267Q300 294 169 167';}
 else if(S.action==='withdraw'){sens='M236 216Q336 146 420 210';mot='M435 267Q307 325 160 239';asc='M465 186V120';}
 else{sens='M140 128Q286 7 415 64';desc='M465 120V185';mot='M435 267Q320 305 241 271';}
 signalPaths=[];
 function path(d,c,key){const p=arrow(d,c,svg);p.dataset.signal=key;signalPaths.push({key,p,len:p.getTotalLength(),c});}
 path(sens,'#2F86D6','sens');if(desc){const p=stroke(desc,'#946bd0',4,svg,{'stroke-dasharray':'7 5'});p.dataset.signal='desc';signalPaths.push({key:'desc',p,len:p.getTotalLength(),c:'#946bd0'});}
 if(asc){const p=stroke(asc,'#946bd0',4,svg,{'stroke-dasharray':'7 5'});p.dataset.signal='asc';signalPaths.push({key:'asc',p,len:p.getTotalLength(),c:'#946bd0'});txt(svg,550,162,'可上傳大腦',{'font-size':15,fill:'#795eb3'});}
 path(mot,'#D9483A','mot');
 // Keep contact tools and source labels legible; pulse moves on actual drawn path.
 pulse=el('g',{'pointer-events':'none'},svg);for(const k of ['sens','mot','desc','asc'])el('circle',{'data-pulse':k,r:7,fill:'#fff5b6',stroke:k==='sens'?'#2f86d6':k==='mot'?'#d9483a':'#946bd0','stroke-width':2.5,opacity:0},pulse);
 txt(svg,152,351,S.action==='knee'?'點槌子／膝蓋觸發':S.action==='withdraw'?'點手／熱鍋觸發':'點球觸發',{'font-size':17,fill:'#2b74ae'});
 updatePath();
}
function updatePath(){
 if(!anatomy||S.mode!=='path')return;
 const r=model(),n=r.steps,at=S.phase/100*n,step=currentStep(),q=S.phase>0;
 const motorStep=S.action==='catch'?4:3,done=S.phase>=100||at>=n-1;
 for(const s of signalPaths){let v=-1;if(s.key==='sens')v=at-1;if(s.key==='mot')v=at-motorStep;if(s.key==='desc')v=at-3;if(s.key==='asc')v=at-2.7;
  const dot=pulse.querySelector('[data-pulse="'+s.key+'"]');
  if(v>=0&&v<=1){const p=s.p.getPointAtLength(v*s.len);dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.setAttribute('opacity',1);}
  else dot.setAttribute('opacity',0);
  s.p.setAttribute('opacity',q&&v>=0?1:.45);
 }
 if(legPart)legPart.setAttribute('transform',done?'rotate(-38 298 266)':'');
 if(stimulusPart)stimulusPart.setAttribute('transform',q&&at<1?'rotate(-63 354 277)':'rotate(-43 354 277)');
 if(armPart)armPart.setAttribute('transform',S.action==='withdraw'&&done?'translate(-53 -30)':'');
 if(ballPart)ballPart.setAttribute('transform',done?'translate(-31 97)':q?`translate(${-Math.min(1,S.phase/100)*31} ${Math.min(1,S.phase/100)*97})`:'');
 spineHalo.setAttribute('opacity',q&&(step===2&&!r.viaBrain||r.viaBrain&&step===3)?1:0);brainHalo.setAttribute('opacity',q&&(r.viaBrain&&step===2||r.painLater&&at>=3)?1:0);
 $('#phase').value=Math.round(S.phase);$('#phase-label').textContent=step<0?'尚未觸發':r.path[Math.min(step,n-1)][0];$('#trigger').textContent=S.phase>0?'⚡ 再觸發一次':'⚡ 觸發刺激';$('#pause').disabled=!S.playing&&S.phase===0;$('#pause').textContent=S.playing?'Ⅱ 暫停':S.phase>=100?'▶ 重播':'▶ 繼續';
 $('#path-steps')?.querySelectorAll('[data-path-step]').forEach((x,i)=>{x.classList.toggle('active',step===i);x.classList.toggle('past',i<step);});
 const a=$('#path-phase');if(a)a.textContent=step<0?'等待刺激':r.path[step][0];
}
const ZERO=187,SCALE=3.18,X=277;
let ruler=null,dropText=null,dropLine=null;
function renderRuler(){
 svg.replaceChildren();svg.dataset.mode='ruler';svg.setAttribute('viewBox','35 10 570 360');defs(el,svg);
 el('rect',{x:35,y:12,width:570,height:356,rx:20,fill:'#f5faff',stroke:'#d5e6f6'},svg);
 el('path',{d:'M48 188H246M394 188H592',stroke:'#b6d0e7','stroke-width':2,'stroke-dasharray':'6 5'},svg);
 txt(svg,143,165,'固定手指位置',{'font-size':19});txt(svg,505,165,'讀取尺上刻度',{'font-size':19});
 ruler=el('g',{'data-handle':'ruler',tabindex:0,role:'slider','aria-label':'尺落下距離','aria-valuemin':0,'aria-valuemax':50},svg);
 el('rect',{x:X+4,y:ZERO-160+4,width:86,height:169,rx:6,fill:'#55677d',opacity:.13},ruler);el('rect',{x:X,y:ZERO-160,width:86,height:169,rx:6,fill:'url(#nr-ruler)',stroke:'#ad8534','stroke-width':2.5},ruler);
 for(let n=0;n<=50;n++){const y=ZERO-n*SCALE;el('line',{x1:X,y1:y,x2:X+(n%10===0?27:n%5===0?19:11),y2:y,stroke:'#5e4b2d','stroke-width':n%10===0?1.8:1},ruler);if(n%10===0)txt(ruler,X+59,y+5,String(n),{'font-size':15,fill:'#5e4b2d'});}
 txt(ruler,X+61,ZERO-11,'cm',{'font-size':13,fill:'#5e4b2d'});
 for(const [x,sgn] of [[X-8,-1],[X+92,1]]){const n=el('g',{'pointer-events':'none'});el('path',{d:`M${x+sgn*115} 170H${x+sgn*16}Q${x} 170 ${x} 187Q${x} 204 ${x+sgn*16} 204H${x+sgn*115}Z`,fill:'url(#nr-skin)',stroke:'#936c59','stroke-width':2.5},n);el('ellipse',{cx:x+sgn*10,cy:187,rx:9,ry:13,fill:'#fbd9c7',stroke:'#ba9780'},n);}
 dropLine=el('path',{d:'',fill:'none',stroke:'#d9483a','stroke-width':3,'marker-end':'url(#nr-m)'},svg);
 dropText=txt(svg,499,229,'',{'font-size':22,fill:'#c44840'});
 txt(svg,153,321,'0 刻度落下距離',{'font-size':18});txt(svg,153,344,'手指固定、尺向下移',{'font-size':14});
 updateRuler();
}
function updateRuler(){
 if(S.mode!=='ruler'||!ruler)return;
 ruler.setAttribute('transform',`translate(0 ${S.drop*SCALE})`);ruler.setAttribute('aria-valuenow',fmt(S.drop));dropLine.setAttribute('d',S.drop>1?`M420 ${ZERO}V${ZERO+S.drop*SCALE}`:'');dropText.textContent='落下 '+fmt(S.drop)+' cm';dropText.setAttribute('y',Math.max(250,Math.min(342,ZERO+S.drop*SCALE/2)));
 $('#drop').value=Math.round(S.drop);$('#drop-label').textContent=fmt(S.drop)+' cm';$$('[data-drop]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.drop===S.drop)));
 $('#distance-view').textContent=fmt(S.drop)+' cm';$('#time-view').textContent='約 '+fmt(time(S.drop))+' 秒';
 const f=$('#ruler-formula');if(f)f.textContent=`t = √(2 × ${fmt(S.drop/100)} ÷ 10) ≈ ${fmt(time(S.drop))} 秒`;
 const g=$('#game-result');if(g)g.textContent=S.measured===null?'尚未完成一次螢幕測試':`本次螢幕反應時間約 ${fmt(S.measured)} 秒`;
}
const stat=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
function renderControls(){
 const r=model(),path=S.mode==='path';
 $('#stage-title').textContent=path?'刺激與訊號傳遞':'接尺反應時間';$('#hint').textContent=path?'點圖觸發刺激':'上下拖動尺';
 $('#purpose').textContent=path?'比較脊髓反射與經大腦判斷的意識動作。':'理解落下距離與自由落體時間的關係。';
 $('#focus').textContent=path?'受器、感覺神經、中樞、運動神經到動器。':'手指固定，尺落下越多，反應時間越長。';
 $('#coach-message').textContent=path?(S.phase>=100?'已完成一次訊號傳遞。切換另一個情境比較，或拉滑桿回看任一段。':S.action==='knee'?'點圖中的槌子或膝蓋。注意受器是大腿肌肉內的肌梭，不是肌腱。':S.action==='withdraw'?'點虛擬熱鍋，觀察縮手不需等待大腦感覺痛。不要拿真熱物測試。':'點球，觀察這次訊號先經過大腦判斷，再傳到手臂。'):(S.drop>=49?'已到尺的最大刻度，往上拖回 20 cm，看看時間如何改變。':'把尺拖遠一點，看看時間是否增加。也可以試試螢幕接尺。');
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));$$('[data-action]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action===S.action)));
 $('#path-controls').hidden=!path;$('#ruler-controls').hidden=path;
 $('#action-label').textContent=names[S.action];
 if(path){$('#legend').innerHTML='<span><i></i> 感覺神經</span><span><i class="motor"></i> 運動神經</span><span><i class="asc"></i> 中樞傳遞</span><span class="model-caption">放慢示意・非實際神經速度</span>';
  $('#readouts').innerHTML=stat('中樞',r.center)+stat('類型',r.viaBrain?'意識動作':'反射')+stat('訊號進程','<span id="path-phase">等待刺激</span>');
  $('#observation').innerHTML=`<div class="status"><span>${names[S.action]}</span><strong>${r.center}・${r.viaBrain?'意識動作':'反射'}</strong><p>${statusText[S.action]}</p></div><h3>訊號傳遞路徑</h3><div id="path-steps" class="path-list">${r.path.map(([name,note],i)=>`<div class="path-step" data-path-step="${i}"><span class="num">${i+1}</span><b>${name}</b><span class="detail">${note}</span></div>`).join('')}</div><div class="formula">${r.viaBrain?'先由大腦判斷 → 運動指令':'反射路徑不需要等待大腦判斷'}</div>`;
  $('#model-note').textContent='動畫為放慢的教學示意，不代表實際傳導時間或反射速度。反射可經脊髓或腦幹，此處兩種範例經脊髓；感覺訊息也可傳往大腦。';
 }else{
  $('#legend').innerHTML='<span>自由落體模型 g = 10 m/s²</span><span class="model-caption">拖尺或模擬釋放尺</span>';
  $('#readouts').innerHTML=stat('落下距離','<span id="distance-view"></span>')+stat('估算反應時間','<span id="time-view"></span>');
  $('#observation').innerHTML=`<div class="status"><span>落下距離換算</span><strong>反應時間</strong><p>距離 = ½ × g × 時間²</p></div><div class="formula" id="ruler-formula"></div><h3>三種距離比較</h3><div class="obs-list">${[5,20,45].map(d=>`<div class="obs-row"><b>${d} cm</b><span class="data">${fmt(time(d))} 秒</span></div>`).join('')}</div><p class="formula" id="game-result"></p>`;
  $('#model-note').textContent='落下距離用公尺換算，g 取 10 m/s²。螢幕測試包含裝置及輸入延遲，不等同實際接尺量測，也不能作健康判斷。';
 }
}
function render(){renderControls();if(S.mode==='path')renderPath();else renderRuler();}
let raf=0,last=0,waiting=0,start=0;
function pausePath(){S.playing=false;cancelAnimationFrame(raf);last=0;updatePath();}
function pathTick(t){if(!S.playing||S.mode!=='path')return;const dt=last?Math.min(.1,(t-last)/1000):0;last=t;S.phase=Math.min(100,S.phase+100*dt/duration());updatePath();if(S.phase<100)raf=requestAnimationFrame(pathTick);else{pausePath();renderControls();updatePath();}}
function playPath(restart){if(restart||S.phase>=100)S.phase=0;cancelAnimationFrame(raf);last=0;S.playing=true;updatePath();raf=requestAnimationFrame(pathTick);}
function cancelGame(){clearTimeout(waiting);cancelAnimationFrame(raf);S.game='idle';$('#readouts').setAttribute('aria-live','polite');$('#game').dataset.state='idle';$('#game').textContent='🎯 試試接尺';$('#game-status').textContent='請看到尺落下再按抓住';$('#drop').disabled=false;$$('[data-drop]').forEach(b=>b.disabled=false);}
function gameEnd(result,ms){
 cancelAnimationFrame(raf);clearTimeout(waiting);S.game='idle';$('#readouts').setAttribute('aria-live','polite');$('#game').dataset.state='idle';$('#game').textContent='🎯 再試一次';$('#drop').disabled=false;$$('[data-drop]').forEach(b=>b.disabled=false);
 if(result==='caught'){S.measured=ms/1000;S.drop=clamp(500*S.measured*S.measured,0,50);$('#game-status').textContent='抓住了！螢幕反應約 '+fmt(S.measured)+' 秒';}
 else{S.measured=null;S.drop=result==='missed'?50:0;$('#game-status').textContent=result==='missed'?'尺已落完 50 cm，可再試一次':'太早按了，看到尺落下才抓。';}
 updateRuler();
}
function gameTick(t){if(S.game!=='falling')return;const elapsed=(t-start)/1000;S.drop=Math.min(50,500*elapsed*elapsed);updateRuler();if(S.drop>=50)gameEnd('missed');else raf=requestAnimationFrame(gameTick);}
function gameStart(){
 cancelGame();S.measured=null;S.game='waiting';S.drop=0;updateRuler();$('#drop').disabled=true;$$('[data-drop]').forEach(b=>b.disabled=true);$('#game').textContent='✋ 抓住！';$('#game').dataset.state='waiting';$('#game-status').textContent='準備好！等待尺開始落下…';
 waiting=setTimeout(()=>{raf=requestAnimationFrame(t=>{if(S.game!=='waiting')return;S.game='falling';start=t;$('#readouts').setAttribute('aria-live','off');$('#game').dataset.state='falling';$('#game-status').textContent='尺落下了！';raf=requestAnimationFrame(gameTick);});},900+Math.random()*1300);
}
function gameAction(){if(S.game==='waiting')gameEnd('early');else if(S.game==='falling'){const ms=performance.now()-start;if(ms>=Math.sqrt(.1)*1000)gameEnd('missed');else gameEnd('caught',ms);}else gameStart();}
let lastCatch=-Infinity;
$('#game').addEventListener('pointerdown',e=>{if(S.game!=='idle'&&e.isPrimary){lastCatch=performance.now();e.preventDefault();gameAction();}});
$('#game').addEventListener('click',e=>{if(performance.now()-lastCatch<400&&e.detail!==0)return;gameAction();});
$('#game').addEventListener('keydown',e=>{if(S.game!=='idle'&&(e.key===' '||e.key==='Enter')){e.preventDefault();gameAction();}});
function activate(mode){if(S.mode===mode)return;pausePath();cancelGame();S.mode=mode;render();}
$$('[data-mode]').forEach(b=>b.onclick=()=>activate(b.dataset.mode));
$$('[data-action]').forEach(b=>b.onclick=()=>{pausePath();S.action=b.dataset.action;S.phase=0;render();});
$('#trigger').onclick=()=>playPath(true);$('#pause').onclick=()=>{if(S.playing)pausePath();else playPath(false);};
$('#phase').oninput=e=>{const value=+e.target.value;pausePath();S.phase=value;renderControls();updatePath();};
function setDrop(n){if(S.game!=='idle')return;S.drop=clamp(Math.round(n),0,50);S.measured=null;$('#game-status').textContent='距離模擬，可隨時試接尺';$('#coach-message').textContent=S.drop===50?'已到尺的最大刻度，往上拖回 20 cm，看看時間如何改變。':'把尺拖遠一點，看看時間是否增加。也可以試試螢幕接尺。';updateRuler();}
$('#drop').oninput=e=>setDrop(+e.target.value);$$('[data-drop]').forEach(b=>b.onclick=()=>setDrop(+b.dataset.drop));
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;$('#coach').hidden=!S.guide;$('#guide-toggle').textContent=S.guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));};
$('#reset').onclick=()=>{pausePath();cancelGame();if(S.mode==='path'){S.phase=0;}else{S.drop=20;S.measured=null;}render();};
let drag=null;const pos=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
svg.addEventListener('click',e=>{if(S.mode==='path'&&e.target.closest('[data-trigger]'))playPath(true);});
svg.addEventListener('pointerdown',e=>{if(S.mode!=='ruler'||S.game!=='idle'||!e.target.closest('[data-handle]')||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,y:pos(e).y,drop:S.drop};e.preventDefault();svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)setDrop(drag.drop+(pos(e).y-drag.y)/SCALE);});
function end(e,cancel=false){if(drag?.id!==e.pointerId)return;if(cancel)setDrop(drag.drop);drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);}
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',e=>end(e,true));svg.addEventListener('lostpointercapture',e=>end(e,true));
svg.addEventListener('keydown',e=>{if(e.target.closest('[data-trigger]')&&['Enter',' '].includes(e.key)){e.preventDefault();playPath(true);}else if(e.target.closest('[data-handle]')&&['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();setDrop(e.key==='Home'?0:e.key==='End'?50:S.drop+(e.key==='ArrowDown'?1:-1));}});
render();
