import {calculate,quantity,remainingMass,radiusFraction,instantRate,VMAX_ML,PARTICLE_COUNTS,CONSTANTS} from './model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),wrap=$('#scene-wrap'),NS='http://www.w3.org/2000/svg';
const S={size:'powder',t:0,guide:true,playing:false};
const NAME={lump:'塊狀',granule:'顆粒',powder:'粉末'},COLOR={lump:'#287db6',granule:'#cd8730',powder:'#8860ba'};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v)),fmt=(v,n=1)=>Number(v).toFixed(n),spec=z=>({size:z}),calc=z=>calculate(spec(z)),rnd=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
const data=(z,t=S.t)=>({V:quantity(spec(z),t),m:remainingMass(spec(z),t),r:radiusFraction(spec(z),t),rate:instantRate(spec(z),t),end:calc(z).time});
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(x,y,t,a={},g=svg)=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':21,'font-weight':750,fill:'#315976',...a},g);n.textContent=t;return n};
const set=(q,v)=>$(q).textContent=v;
let drag=null,interval=null;
function placeHandle(){const box=wrap.getBoundingClientRect(),b=svg.querySelector('[data-handle=time]').getBoundingClientRect(),h=$('#time-touch');Object.assign(h.style,{left:b.left-box.left+'px',top:b.top-box.top+'px',width:b.width+'px',height:b.height+'px'})}
new ResizeObserver(placeHandle).observe(svg);
function rock(g,x,y,r,seed){if(r<=0)return;const pts=Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2,k=r*(.87+.22*rnd(seed,i));return (x+Math.cos(a)*k)+','+(y+Math.sin(a)*k*.77)}).join(' ');el('polygon',{points:pts,fill:'#eaddc3',stroke:'#a08e70','stroke-width':Math.min(1.4,r*.25),'data-stone':seed},g)}
const xTime=t=>110+t/180*420;
function flask(z,x){
 const r=data(z),g=el('g',{transform:'translate('+x+' 0)','data-flask':z,'data-mass':r.m,'data-radius':r.r,'data-gas':r.V,'data-rate':r.rate});
 el('rect',{x:7,y:8,width:302,height:345,rx:18,fill:'#f5fbff',stroke:'#d2e5f2'},g);
 el('rect',{x:18,y:18,width:280,height:39,rx:12,fill:COLOR[z]},g);
 txt(158,45,NAME[z]+' · 0.20 g',{fill:'#fff','font-size':22},g);
 // Syringe and its moving plunger. Actual original model capacity 100 mL.
 const sx=26,sy=88,w=170,px=sx+12+w*r.V/100;
 el('path',{d:'M158 153V126H20V88H26',fill:'none',stroke:'#496b82','stroke-width':7,'stroke-linejoin':'round'},g);
 el('path',{d:'M158 153V126H20V88H26',fill:'none',stroke:'#bce4f4','stroke-width':3.5,'stroke-linejoin':'round'},g);
 el('rect',{x:sx,y:sy-17,width:190,height:34,rx:6,fill:'#edf6ff',stroke:'#496b82','stroke-width':2.6},g);
 el('rect',{x:sx+12,y:sy-14,width:w*r.V/100,height:28,fill:'#83cdee','data-gas-fill':z},g);
 for(const v of [0,25,50,75,100]){const xx=sx+12+w*v/100;el('line',{x1:xx,y1:sy-17,x2:xx,y2:sy-9,stroke:'#4a728d'},g);txt(xx,sy-21,String(v),{'font-size':13},g)}
 el('rect',{x:px,y:sy-15,width:8,height:30,rx:2,fill:'#365e7d','data-piston':z},g);
 el('rect',{x:px+8,y:sy-3,width:162,height:6,fill:'#7c9cad'},g);el('rect',{x:px+170,y:sy-15,width:7,height:30,rx:2,fill:'#496b82'},g);
 txt(158,122,'CO₂ '+fmt(r.V)+' mL',{'font-size':18,fill:'#147cac'},g);
 const fd='M135 153h46v48l92 113q9 19-12 19H55q-22 0-12-19l92-113Z';
 el('path',{d:fd,fill:'#f9fdff',stroke:'#668ca6','stroke-width':3},g);
 el('path',{d:'M77 265H239L273 314q9 19-12 19H55q-22 0-12-19Z',fill:'#c3e9d2'},g);
 el('path',{d:'M77 265q81 6 162 0',fill:'none',stroke:'#fff','stroke-width':3},g);
 // Particle sizes shrink proportionally according to the original sphere model; powder uses representative particles.
 if(r.r>0){
   if(z==='lump')rock(g,158,326-28*r.r,36*r.r,1);
   else if(z==='granule'){for(let i=0;i<8;i++)rock(g,83+(i%4)*49,321-10*r.r-Math.floor(i/4)*27*r.r,18*r.r,i+3)}
   else for(let i=0;i<91;i++){const y=288+rnd(i,2)*37;el('circle',{cx:73+rnd(i,3)*170,cy:y,r:2.9*r.r,fill:'#c8af88','data-stone':i},g)}
 }
 const count=S.t===0?0:Math.ceil(36*r.rate/calc('powder').initialRate-1e-12);
 for(let i=0;i<count;i++){
   const phase=(rnd(i,4)+S.t*.071*(1+rnd(i,8)))%1,cy=315-phase*48,cx=88+rnd(i,7)*140;
   el('circle',{cx,cy,r:3.1+rnd(i,9)*2.6,fill:'#fff',stroke:'#2586a3','stroke-width':1.8,'data-bubble':i},g);
 }
 el('rect',{x:129,y:145,width:58,height:19,rx:5,fill:'#93836a',stroke:'#6c675b','stroke-width':2},g);
 txt(158,193,r.r===0?'反應結束':S.t===0?'尚未開始':'鹽酸足量',{'font-size':19,fill:r.r===0?'#16845b':'#456c80'},g);
 if(r.r===0){el('circle',{cx:158,cy:239,r:20,fill:'#e2f7e9',stroke:'#7ab78b'},g);txt(158,247,'✓',{'font-size':24,fill:'#278859'},g)}
}
function scene(){
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 640 420');flask('lump',4);flask(S.size,324);
 el('rect',{x:12,y:359,width:616,height:55,rx:13,fill:'#e8f4fb',stroke:'#d1e5f2'});
 txt(59,391,'時間',{'font-size':18});el('line',{x1:110,y1:386,x2:530,y2:386,stroke:'#b1d2e6','stroke-width':10,'stroke-linecap':'round'});
 const xx=xTime(S.t),h=el('g',{'data-handle':'time',role:'slider',tabindex:0,'aria-label':'兩瓶共同時間','aria-valuemin':0,'aria-valuemax':180,'aria-valuenow':S.t});
 el('rect',{x:xx-31,y:358,width:62,height:56,fill:'transparent'},h);el('circle',{cx:xx,cy:386,r:17,fill:'#fff',stroke:'#1688ba','stroke-width':4},h);txt(xx,392,'↔',{'font-size':20},h);txt(586,392,S.t+' s',{'font-size':20});
 placeHandle();
}
function chart(){
 const g=$('#graph');g.replaceChildren();const x=t=>45+t/180*343,y=v=>195-v/60*158;
 txt(210,20,'累積氣體比較（mL）',{'font-size':15},g);
 for(const v of [0,20,40,60]){el('line',{x1:45,y1:y(v),x2:388,y2:y(v),stroke:'#dce8ef'},g);txt(38,y(v)+4,v,{'text-anchor':'end','font-size':12},g)}
 for(const t of [0,60,120,180])txt(x(t),212,t,{'font-size':12},g);
 for(const z of Object.keys(NAME)){const pts=Array.from({length:181},(_,t)=>x(t)+','+y(quantity(spec(z),t))).join(' ');el('polyline',{points:pts,stroke:COLOR[z],fill:'none','stroke-width':z==='lump'||z===S.size?3:1.7,'stroke-dasharray':z!=='lump'&&z!==S.size?'5 4':null,'data-curve':z},g);if(z==='lump'||z===S.size)el('circle',{cx:x(S.t),cy:y(data(z).V),r:5,fill:COLOR[z],stroke:'#fff','stroke-width':1.3,'data-point':z},g)}
 el('line',{x1:x(S.t),y1:37,x2:x(S.t),y2:195,stroke:'#60839c','stroke-dasharray':'4 4'},g);
 Object.keys(NAME).forEach((z,i)=>{el('rect',{x:54+i*110,y:225,width:12,height:10,rx:3,fill:COLOR[z]},g);txt(73+i*110,234,NAME[z],{'text-anchor':'start','font-size':12,fill:COLOR[z]},g)});
}
function render(){
 const a=data('lump'),b=data(S.size);scene();chart();
 $('#coach').hidden=!S.guide;$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 set('#stage-title','雙瓶同步對照');set('#hint','同步播放／拖時間');set('#purpose','比較同質量大理石的反應快慢。');set('#focus','氣泡密度、固體縮小、活塞移動與終點。');
 set('#coach-message',S.t===0?'兩瓶質量相同。按「同時開始反應」，觀察哪一瓶先冒出更多氣泡。':S.t>=180?'兩瓶氣體一樣多了！把時間拖回 10 秒，看看途中有何差別。':b.r===0?'右瓶已停止冒泡，左瓶還在反應。把時間拖到 180 秒看終點。':'比較兩瓶的氣泡、剩下的固體與藍色氣體量。也可以換右瓶大小。');
 set('#legend','藍色長度是已收集的 CO₂；氣泡密度示意當下速率，粉末粒數為示意。兩瓶同時開始。');
 $('#time').value=S.t;set('#time-label',S.t+' 秒');set('#play-time',S.t+' s · 10×');
 $$('button[data-time]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.time===S.t)));$$('[data-size]').filter(x=>x.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===S.size)));
 set('#play',S.playing?'Ⅱ 暫停':S.t>=180?'▶ 再看一次':S.t===0?'▶ 同時開始反應':'▶ 繼續反應');$('#play').setAttribute('aria-pressed',String(S.playing));
 const metric=(k,l,v,u)=>'<div><span>'+l+'</span><b data-metric="'+k+'" data-raw="'+v+'">'+fmt(v)+' <small>'+u+'</small></b></div>';
 $('#readouts').innerHTML=metric('lump','左瓶氣體',a.V,'mL')+metric('right','右瓶氣體',b.V,'mL');
 const row=(z,r)=>'<div class="obs-block"><b style="color:'+COLOR[z]+'">'+NAME[z]+'<span>'+fmt(r.V)+' mL</span></b><p>剩餘大理石：<span data-metric="mass-'+z+'" data-raw="'+r.m+'">'+fmt(r.m,3)+'</span> g<br>'+(S.t===0?'起始速率':'當下速率')+'：<span data-metric="rate-'+z+'" data-raw="'+r.rate+'">'+fmt(r.rate,2)+'</span> mL/s</p><small>模型終點 '+fmt(r.end,0)+' 秒；初始總表面積約 '+Math.cbrt(PARTICLE_COUNTS[z])+' 倍（相對塊狀）</small></div>';
 $('#observation').innerHTML='<div class="status"><span>現在：'+S.t+' 秒</span><strong>'+(S.t===0?'準備比較':S.t>=180?'氣體終點相同':NAME[S.size]+'較早累積氣體')+'</strong><p>兩瓶皆為 0.20 g，鹽酸足量。</p></div>'+row('lump',a)+row(S.size,b);
 set('#model-note','CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O。鹽酸足量；兩組最終約 '+fmt(VMAX_ML)+' mL（模型 25°C、101.3 kPa 理想氣體）。這是未校準的縮球模型，氣泡數、外形與模擬秒非實測。');
}
function stop(){if(interval!==null){clearInterval(interval);interval=null}S.playing=false}
function time(n){stop();S.t=clamp(Math.round(n),0,180);render()}
function select(z){stop();S.size=z;render()}
$('#time').oninput=e=>time(+e.target.value);$$('button[data-time]').forEach(b=>b.onclick=()=>time(+b.dataset.time));$$('button[data-size]').forEach(b=>b.onclick=()=>select(b.dataset.size));
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;render()};
$('#reset').onclick=()=>time(0);
$('#play').onclick=()=>{if(S.playing){stop();render();return}if(S.t>=180)S.t=0;S.playing=true;render();interval=setInterval(()=>{S.t=Math.min(180,S.t+1);if(S.t>=180)stop();render()},100)};
wrap.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-handle=time]')&&e.target.id!=='time-touch'||!e.isPrimary||e.button!==0)return;stop();drag={id:e.pointerId,x:e.clientX,start:S.t};wrap.setPointerCapture(e.pointerId);render();e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;time(drag.start+(e.clientX-drag.x)/svg.getScreenCTM().a/420*180)});
wrap.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null});wrap.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){const n=drag.start;drag=null;time(n)}});
svg.addEventListener('keydown',e=>{if(!e.target.closest('[data-handle=time]'))return;let n=S.t;if(e.key==='Home')n=0;else if(e.key==='End')n=180;else if(['ArrowRight','ArrowUp'].includes(e.key))n+=1;else if(['ArrowLeft','ArrowDown'].includes(e.key))n-=1;else return;e.preventDefault();time(n);svg.querySelector('[data-handle=time]').focus()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.playing){stop();render()}});
render();
