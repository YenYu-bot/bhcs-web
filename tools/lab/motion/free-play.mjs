import {derive,positionAt,distanceAt} from '../../motion-graphs-desk/model.mjs';
import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],C={A:'#2879bc',B:'#df8030'},fmt=n=>Number(n.toFixed(2)).toString(),signed=n=>n>0?'+'+fmt(n):fmt(n);
let selectedPreset='speed',mode='round',t=0,state={A:{v0:2,a:0},B:{v0:0,a:1}},area='A',guide=true,running=false,raf=0,last=0,acc=0;
const maxT=()=>mode==='round'?8:6,ids=()=>mode==='round'?['A']:['A','B'];
function value(id,tm=t){
 if(mode==='round'){const d=derive(tm),v=tm<2?2:tm<4?0:-1;return{x:d.positionM,v,delta:d.displacementM,path:d.distanceM,pos:Math.min(4,2*tm),neg:Math.max(0,tm-4),turn:4}}
 const s=state[id],r=calculate('motion-graphs',{...s,t:tm});return {x:r.x,v:r.v,delta:r.x,path:r.path,pos:r.pos,neg:r.neg,turn:Math.abs(s.a)>0&&s.v0*s.a<0?-s.v0/s.a:null};
}
function bounds(){
 if(mode==='round')return{x:[0,6,1],v:[-2,3,1]};
 const xs=[0],vs=[0];for(const id of ids()){const s=state[id],r0=value(id,0),r1=value(id,maxT());xs.push(r0.x,r1.x);vs.push(r0.v,r1.v);if(r1.turn!==null&&r1.turn>0&&r1.turn<maxT())xs.push(value(id,r1.turn).x)}
 function nice(arr){const lo=Math.min(...arr),hi=Math.max(...arr),span=Math.max(2,hi-lo),step=[1,2,3,5,10,15,20,30].find(a=>a>=span/5)||30;let l=Math.floor(lo/step)*step,h=Math.ceil(hi/step)*step;if(h-l<step*2){l-=step;h+=step}return[l,h,step]}
 return{x:nice(xs),v:nice(vs)};
}
const ns='http://www.w3.org/2000/svg';function el(tag,a={},p){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(p)p.append(n);return n}function text(p,x,y,v,a={}){const n=el('text',{x,y,fill:'#41627b','font-size':12,'font-weight':750,'text-anchor':'middle',...a},p);n.textContent=v;return n}
const line=(p,x1,y1,x2,y2,a={})=>el('line',{x1,y1,x2,y2,...a},p);
function road(b){
 const svg=$('#road');svg.replaceChildren();const W=matchMedia('(max-width:760px)').matches?440:640;svg.setAttribute('viewBox','0 0 '+W+' 154');const [lo,hi,step]=b.x,X=x=>63+(x-lo)/(hi-lo)*(W-126);
 el('rect',{x:13,y:14,width:W-26,height:125,rx:10,fill:'#e2f0f4'},svg);
 for(let x=lo;x<=hi+1e-7;x+=step){line(svg,X(x),20,X(x),133,{stroke:'#b1c8d6','stroke-width':1,'stroke-dasharray':'3 4'});text(svg,X(x),150,fmt(x),{'font-size':14})}
 const start=mode==='round'?1:0;line(svg,X(start),20,X(start),133,{stroke:'#594b9a','stroke-width':2,'stroke-dasharray':'5 4'});text(svg,X(start),12,'起點',{'font-size':13,fill:'#594b9a'});
 for(const [i,id] of ids().entries()){
  const y=mode==='round'?74:44+i*58,r=value(id),x=X(r.x);
  el('rect',{x:20,y:y-20,width:W-40,height:43,rx:6,fill:'#d2dce4'},svg);line(svg,28,y+17,W-30,y+17,{stroke:'#fff','stroke-width':2,'stroke-dasharray':'12 8'});
  const turn=mode==='round'?Math.min(2,t):r.turn!==null&&r.turn<t?r.turn:t,turnX=value(id,turn).x;
  function trace(a,z,yy){if(Math.abs(a-z)<1e-8)return;line(svg,X(a),yy,X(z),yy,{stroke:z>a?'#2579b6':'#e58b36','stroke-width':5,'stroke-linecap':'round',...(z<a?{'stroke-dasharray':'6 4'}:{})})}
  trace(start,turnX,y+20);trace(turnX,r.x,y+29);
  const car=el('g',{class:'car','data-id':id,'data-x':r.x,transform:'translate('+x+' '+y+')'},svg);
  el('ellipse',{cx:0,cy:15,rx:25,ry:4,fill:'#8394a0',opacity:.5},car);el('path',{d:'M-24 2h6l7-10h19l8 10h8q4 0 4 5v5h-54v-6q0-4 2-4Z',fill:C[id],stroke:'#315a70','stroke-width':1.5},car);el('path',{d:'M-13 1l5-7H0v7ZM3-6h5l6 7H3Z',fill:'#e2f6ff'},car);for(const a of [-16,17]){el('circle',{cx:a,cy:12,r:6.5,fill:'#253744',stroke:'#657b87'},car);el('circle',{cx:a,cy:12,r:2.5,fill:'#c9d6df'},car)}
  text(car,0,-13,id,{'font-size':14,fill:C[id]});if(Math.abs(r.v)>1e-8){const d=Math.sign(r.v);el('path',{d:'M'+(d*31)+' -4h'+(d*20)+'m'+(-d*6)+' -5 '+(d*6)+' 5 '+(-d*6)+' 5',fill:'none',stroke:C[id],'stroke-width':3,'stroke-linecap':'round'},car)}else text(car,0,-26,'停',{'font-size':12,fill:'#647c91'});
 }
 text(svg,W-11,150,'m',{'text-anchor':'end','font-size':13})
}
function graph(sel,kind,b){
 const svg=$(sel);svg.replaceChildren();const [lo,hi,step]=b[kind],L=40,R=318,T=21,B=190,X=tt=>L+tt/maxT()*(R-L),Y=n=>B-(n-lo)/(hi-lo)*(B-T),zero=Y(0);
 for(let n=lo;n<=hi+1e-8;n+=step){line(svg,L,Y(n),R,Y(n),{stroke:n===0?'#8295a4':'#dbe8f0','stroke-width':n===0?1.6:1});text(svg,L-6,Y(n)+4,fmt(n),{'text-anchor':'end','font-size':13})}
 for(let tt=0;tt<=maxT();tt+=mode==='round'?2:1){line(svg,X(tt),T,X(tt),B,{stroke:'#dbe8f0'});text(svg,X(tt),205,tt,{'font-size':13})}
 line(svg,L,T,L,B,{stroke:'#8295a4','stroke-width':1.6});text(svg,8,13,kind==='x'?'x (m)':'v (m/s)',{'text-anchor':'start','font-size':12});text(svg,R,215,'t (s)',{'text-anchor':'end','font-size':12});
 const path=(id,until)=>{if(mode==='round'&&kind==='v'){const pts=[[0,2],[Math.min(2,until),2]];if(until>=2)pts.push([2,0],[Math.min(4,until),0]);if(until>=4)pts.push([4,-1],[until,-1]);return pts}const pts=[];const n=Math.max(1,Math.ceil(until*30));for(let j=0;j<=n;j++){const u=until*j/n;pts.push([u,value(id,u)[kind]])}return pts};
 const d=pts=>pts.map(([tt,n],i)=>(i?'L':'M')+X(tt)+' '+Y(n)).join(' ');
 if(kind==='v'&&t>0){
 const a=mode==='round'?'A':area;const r=value(a);let bounds=mode==='round'?[0,Math.min(2,t),Math.min(4,t),t]:[0,...(r.turn!==null&&r.turn>0&&r.turn<t?[r.turn]:[]),t];
 for(let i=0;i<bounds.length-1;i++){let u=bounds[i],z=bounds[i+1];if(z-u<1e-8)continue;const mid=value(a,(u+z)/2).v;if(Math.abs(mid)<1e-8)continue;const v1=mode==='round'?mid:value(a,u).v,v2=mode==='round'?mid:value(a,z).v;el('path',{class:'signed-area','data-sign':mid>0?'plus':'minus',d:'M'+X(u)+' '+zero+'L'+X(u)+' '+Y(v1)+'L'+X(z)+' '+Y(v2)+'L'+X(z)+' '+zero+'Z',fill:mid>0?'#86c7ed':'#f7b16b',opacity:.57},svg)}
 }
 for(const id of ids()){
 const r=value(id);el('path',{d:d(path(id,maxT())),fill:'none',stroke:C[id],'stroke-width':2.1,'stroke-dasharray':'4 4',opacity:.45},svg);el('path',{class:'trace','data-id':id,d:d(path(id,t)),fill:'none',stroke:C[id],'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
 el('circle',{class:'current','data-id':id,'data-value':r[kind],cx:X(t),cy:Y(r[kind]),r:5.1,fill:C[id],stroke:'#fff','stroke-width':1.5},svg)
 }
 line(svg,X(t),T,X(t),B,{class:'cursor',stroke:'#7558a8','stroke-width':2,'stroke-dasharray':'5 4','pointer-events':'none'});
}
function compare(){
 const html=ids().map(id=>{const r=value(id);return '<div class="compare-card" data-id="'+id+'"><h3>'+id+' 車・'+(r.v>0?'向右':r.v<0?'向左':'停止')+'</h3><div class="numbers">'+[['位置','x',r.x,'m'],['速度','v',r.v,'m/s'],['位移','delta',r.delta,'m'],['路徑長','path',r.path,'m']].map(([label,k,v,u])=>'<div>'+label+'<b data-metric="'+k+'">'+(k==='v'||k==='delta'?signed(v):fmt(v))+' '+u+'</b></div>').join('')+'</div><p>正向面積 '+fmt(r.pos)+' m；負向面積大小 '+fmt(r.neg)+' m。</p></div>'}).join('');if($('#compare').innerHTML!==html)$('#compare').innerHTML=html;
 const r=value(mode==='round'?'A':area);$('#meaning').textContent=r.neg>0&&r.pos>0?'方向曾改變：位移＝正向 − 負向；路徑長＝正向 ＋ 負向。'+(Math.abs(r.delta)<1e-8?'已回到起點，位移是 0，路徑長不是 0。':''):r.v===0?'此刻速度是 0；位置圖切線水平（分段轉折點除外）。':'速度圖在零軸'+(r.v>0?'上':'下')+'方，所以小車往'+(r.v>0?'右':'左')+'。陰影面積代表對應方向的位移。';
}
function render(){const b=bounds();road(b);graph('#x-chart','x',b);graph('#v-chart','v',b);compare();$('#time').value=Math.round(t*10)/10;$('#time-out').textContent=fmt(t)+' s';$('#play').textContent=running?'❚❚ 暫停':'▶ 播放';$$('[data-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===area)))}
function stop(){cancelAnimationFrame(raf);running=false;last=0;acc=0}
function seek(v){stop();t=Math.max(0,Math.min(maxT(),Math.round(v*10)/10));render()}
function tick(now){if(!running)return;if(!last)last=now;acc+=(now-last)/1000;last=now;if(acc>=.1){const n=Math.floor(acc*10);acc-=n/10;t=Math.min(maxT(),Math.round((t+n/10)*10)/10);if(t===maxT())stop();render()}if(running)raf=requestAnimationFrame(tick)}
function setupConfig(){const config=$('#car-config'),opts=(arr,v)=>arr.map(n=>'<option value="'+n+'"'+(n===v?' selected':'')+'>'+signed(n)+'</option>').join('');config.innerHTML=['A','B'].map(id=>'<article data-config="'+id+'"><h3>'+id+' 車</h3><label for="v0-'+id+'">初速度 (m/s)</label><select id="v0-'+id+'" data-field="v0">'+opts([-3,-2,-1,0,1,2,3],state[id].v0)+'</select><label for="a-'+id+'">加速度 (m/s²)</label><select id="a-'+id+'" data-field="a">'+opts([-1,-.5,0,.5,1],state[id].a)+'</select></article>').join('');config.querySelectorAll('select').forEach(e=>e.onchange=()=>{state[e.closest('article').dataset.config][e.dataset.field]=+e.value;selectedPreset='';updateConfigSummary();seek(0)})}
function updateConfigSummary(){ $('#config-summary').textContent=['A','B'].map(id=>id+' 車：v₀ '+signed(state[id].v0)+' m/s、a '+signed(state[id].a)+' m/s²').join(' ｜ ');$$('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===selectedPreset)))}
function preset(p){selectedPreset=p;state=p==='turn'?{A:{v0:3,a:-1},B:{v0:1,a:0}}:p==='opposite'?{A:{v0:2,a:0},B:{v0:-2,a:0}}:{A:{v0:2,a:0},B:{v0:0,a:1}};area='A';setupConfig();updateConfigSummary();seek(0)}
function setMode(m){mode=m;stop();t=0;area='A';$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$('#time').max=maxT();$('#dual-controls').hidden=m==='round';$('#b-key').hidden=m==='round';$('#area-chooser').hidden=m==='round';$('#stage-title').textContent=m==='round'?'原案例：去程、停住、回程':'同一刻度，同時比較 A 與 B 車';$('#purpose').textContent=m==='round'?'區分位置、位移與路徑長。':'比較初速度與加速度如何改變運動圖。';$('#observe').textContent=m==='round'?'小車移動方向、位置圖水平段、速度圖正負面積。':'兩車位置方向、曲線斜率、速度零點與折返。';$('#coach-message').textContent=m==='round'?'按播放或拖圖上的游標到 8 秒。車回到起點時，速度圖正、負面積是不是互相抵消？':'先試減速後折返：同步播放兩車，看 A 車何時停止並開始往左。';$('#caption').textContent=m==='round'?'沿用原案例：1 m 出發，0–2 s 向右，2–4 s 停住，4–8 s 向左。轉折點以後一段速度顯示；8 秒取終點前速度。':'等加速度模型。兩車共用位置、速度和時間尺度；修改初速度/加速度會重新設定刻度並從起點開始。虛線是預測全程，實線是目前走過的時間。';setupConfig();updateConfigSummary();render()}
$('#time').oninput=e=>seek(+e.target.value);$('#back').onclick=()=>seek(t-1);$('#next').onclick=()=>seek(t+1);$('#rewind').onclick=()=>seek(0);$('#play').onclick=()=>{if(running){stop();render()}else{if(t===maxT())t=0;running=true;render();raf=requestAnimationFrame(tick)}};$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$$('[data-preset]').forEach(b=>b.onclick=()=>preset(b.dataset.preset));$$('[data-area]').forEach(b=>b.onclick=()=>{area=b.dataset.area;render()});$('#reset').onclick=()=>{if(mode==='dual')preset('speed');else seek(0)};$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent='余老師引導'+(guide?' ✓':'')};
for(const s of ['#x-chart','#v-chart']){const svg=$(s);let drag=null;const timeAt=e=>{const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return (pt.x-40)/278*maxT()};svg.addEventListener('pointerdown',e=>{if(e.button>0)return;drag={id:e.pointerId,old:t};svg.setPointerCapture(e.pointerId);seek(timeAt(e))});svg.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)seek(timeAt(e))});svg.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){seek(timeAt(e));drag=null}});svg.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){seek(drag.old);drag=null}})}
window.addEventListener('resize',()=>render());setMode('round');
