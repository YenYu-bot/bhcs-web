import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],ids=['A','B'],MAX=12;
const fresh=(temp='mid',a=10,b=0)=>({temp,a0:a,b0:b,added:false});
const state={A:fresh(),B:fresh('mid',0,10)};
let time=0,playing=false,paused=true,raf=0,last=0,guide=true,phase=0;
const f=v=>Number(v.toFixed(2)).toString(),TEMP={low:'低溫',mid:'室溫',high:'高溫'};
const model=s=>calculate('equilibrium',{temp:s.temp,a0:s.a0,b0:s.b0,add:0});
function now(s,t=time){
 const r=model(s),remain=t>=MAX?0:(Math.exp(-t/2)-Math.exp(-MAX/2))/(1-Math.exp(-MAX/2)),B=r.B+(s.b0-r.B)*remain,A=r.T-B;
 return {A,B,total:r.T,K:r.K,atEq:Math.abs(B-r.B)<1e-7,forward:r.K*A,reverse:B,targetB:r.B};
}
function stop(){cancelAnimationFrame(raf);playing=false;last=0}
function capture(){const current=ids.map(id=>now(state[id]));ids.forEach((id,i)=>{state[id].a0=current[i].A;state[id].b0=current[i].B});stop();time=0;paused=true}
function setTemperature(id,temp){if(state[id].temp===temp)return;capture();state[id].temp=temp;render()}
function setInitial(id,m){capture();state[id]=fresh(state[id].temp,m==='a'?10:m==='mix'?5:0,m==='b'?10:m==='mix'?5:0);render()}
function add(id){if(state[id].added)return;capture();state[id].a0+=6;state[id].added=true;render()}
function preset(p){
 stop();time=0;paused=true;
 if(p==='start'){state.A=fresh();state.B=fresh('mid',0,10);$('#coach-message').textContent='一瓶從 A 開始、一瓶從 B 開始。按播放，觀察最後是否相同。'}
 else if(p==='temp'){state.A=fresh('low');state.B=fresh('high');$('#coach-message').textContent='兩瓶一開始都只有 A。用同樣的時間觀察，低溫、高溫最後的顏色是否一樣？'}
 else{const r=model(fresh());state.A=fresh('mid',r.A,r.B);state.B=fresh('mid',r.A,r.B);$('#coach-message').textContent='兩瓶都在平衡。只對 B 瓶加 6 份 A，再播放，比較新平衡。'}
 render()
}
function flask(id,r){
 const s=state[id],n=Math.round(r.total*3),nb=Math.round(r.B*3),ratio=Math.min(1,r.B/16),col='rgb('+Math.round(252-77*ratio)+','+Math.round(246-155*ratio)+','+Math.round(233-166*ratio)+')',bath={low:'#b9dff4',mid:'#d4e8f5',high:'#f7c7a6'}[s.temp],shape='M125 20H175V83L245 183Q256 204 231 209H69Q43 204 55 183L125 83Z';
 // Spread a fixed pool throughout the whole sealed flask, then sample without overlap.
 const pool=[2,2,2,3,4,5,6,7,8,9].flatMap((count,row)=>Array.from({length:count},(_,i)=>[150+(i-(count-1)/2)*18+((row*7+i*3)%5-2),45+row*16+((row*3+i*7)%5-2)]));
 const pts=pool.map((pt,i)=>({pt,i})).sort((a,b)=>((a.i*37+13)%53)-((b.i*37+13)%53)).slice(0,n).map(o=>o.pt);
 // Rotate one identity per direction at equilibrium: exact populations stay constant.
 const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>((a*23+11)%53)-((b*23+11)%53)),selected=new Set(Array.from({length:nb},(_,i)=>order[(i+phase)%n]));
 const particles=pts.map(([x,y],i)=>'<circle class="particle '+(selected.has(i)?'species-b':'species-a')+'" cx="'+x+'" cy="'+y+'" r="5.3" fill="'+(selected.has(i)?'#963b2c':'#f1c650')+'" stroke="'+(selected.has(i)?'#6e2d21':'#aa8122')+'" stroke-width=".8"/>').join('');
 return '<svg viewBox="0 0 300 253" role="img" aria-label="燒瓶 '+id+'，A '+f(r.A)+'，B '+f(r.B)+'"><defs><linearGradient id="glass-'+id+'"><stop stop-color="white" stop-opacity=".8"/><stop offset=".18" stop-color="white" stop-opacity=".12"/><stop offset=".8" stop-color="white" stop-opacity=".03"/><stop offset="1" stop-color="white" stop-opacity=".65"/></linearGradient><clipPath id="flask-'+id+'"><path d="'+shape+'"/></clipPath></defs><rect x="29" y="158" width="242" height="64" rx="10" fill="'+bath+'" stroke="#88aabd" stroke-width="2"/><path class="mixture" data-b="'+r.B+'" d="'+shape+'" fill="'+col+'" stroke="#527d97" stroke-width="2.5"/><g clip-path="url(#flask-'+id+')">'+particles+'</g><path d="'+shape+'" fill="url(#glass-'+id+')" stroke="#527d97" stroke-width="2.5"/><rect x="118" y="14" width="64" height="17" rx="4" fill="#9a7450" stroke="#755537" stroke-width="1.5"/><path d="M32 179Q150 188 268 179V213Q268 222 259 222H41Q32 222 32 213Z" fill="'+bath+'" opacity=".37" stroke="none"/><path d="M32 179Q150 188 268 179" fill="none" stroke="#fff" stroke-width="2"/>'+(s.temp==='low'?'<g fill="#f6ffff" stroke="#8ec0dd"><rect x="38" y="181" width="18" height="16" rx="3"/><rect x="237" y="195" width="18" height="15" rx="3"/></g>':s.temp==='high'?'<g stroke="#d9773b" stroke-width="2" fill="none"><path d="M38 177q-6 -8 0 -16t0 -16M262 177q-6 -8 0 -16t0 -16"/></g>':'')+'<text x="150" y="242" text-anchor="middle">'+TEMP[s.temp]+'・密閉等容模型</text></svg>'
}
function rateLine(label,dir){return '<div class="rate" data-rate="'+dir+'"><span>'+label+'</span><div class="track"><div class="arrow '+dir+'"><i class="turnover"></i></div></div><b></b></div>'}
function renderRates(rf,v,scale){
 if(!rf.firstChild)rf.innerHTML=rateLine('正 →','forward')+rateLine('← 逆','reverse');
 for(const dir of ['forward','reverse']){const el=rf.querySelector('[data-rate='+dir+']'),rate=v[dir],ratio=rate/scale;el.dataset.value=rate;el.querySelector('b').textContent=f(rate);el.querySelector('.arrow').style.width=(ratio*100)+'%';const dot=el.querySelector('.turnover');dot.hidden=rate<1e-7;dot.style.animationDuration=Math.max(.4,2.4-1.8*ratio)+'s'}
}
function setup(){
 $('#scenes').innerHTML=ids.map(id=>'<article class="flask-card" data-side="'+id+'"><h3>燒瓶 '+id+'</h3><div class="drawing"></div><div class="amounts"></div><div class="state"></div><div class="reaction-flow"></div><div class="controls"><label>初始組成（換新瓶）</label><div class="row"><button data-start="a">只放 A</button><button data-start="mix">各半</button><button data-start="b">只放 B</button></div><label>水浴溫度</label><div class="row"><button data-temp="low">低溫</button><button data-temp="mid">室溫</button><button data-temp="high">高溫</button></div><button data-jar="add">＋ 加 A 6 份（一次）</button></div></article>').join('');
 ids.forEach(id=>{const c=$('.flask-card[data-side='+id+']');c.querySelectorAll('[data-temp]').forEach(b=>b.onclick=()=>setTemperature(id,b.dataset.temp));c.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>setInitial(id,b.dataset.start));
 const jar=c.querySelector('[data-jar]');let drag=null,suppress=false;
 jar.onpointerdown=e=>{if(jar.disabled)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,move:false};jar.setPointerCapture(e.pointerId)};
 jar.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>7)drag.move=true;if(drag.move){jar.style.transform='translate('+dx+'px,'+dy+'px)';jar.style.zIndex='5';jar.style.position='relative'}};
 function end(e,valid){if(drag?.id!==e.pointerId)return;const moved=drag.move,b=c.querySelector('.drawing').getBoundingClientRect();jar.style.transform='';jar.style.zIndex='';jar.style.position='';drag=null;if(moved){suppress=true;setTimeout(()=>suppress=false,500);if(valid&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)add(id)}}
 jar.onpointerup=e=>end(e,true);jar.onpointercancel=e=>end(e,false);jar.onlostpointercapture=e=>end(e,false);jar.onclick=e=>{if(suppress&&e.detail!==0)return;add(id)};
 });render()
}
function row(l,a,b){return '<div class="result-row"><span>'+l+'</span><b>'+a+'</b><b>'+b+'</b></div>'}
function render(){
 const r=ids.map(id=>now(state[id])),scale=Math.max(...r.map(v=>Math.max(v.K*v.total,v.total)));
 ids.forEach((id,i)=>{const c=$('.flask-card[data-side='+id+']'),s=state[id],v=r[i];c.querySelector('.drawing').innerHTML=flask(id,v);c.querySelector('.amounts').innerHTML='<b>A '+f(v.A)+'</b><b>B '+f(v.B)+'</b>';
 c.querySelector('.state').textContent=v.atEq?'動態平衡・量不再改變':v.forward>v.reverse?'正反應較快・B 增加':'逆反應較快・A 增加';
 const rf=c.querySelector('.reaction-flow');rf.classList.toggle('moving',playing||(!paused&&v.atEq));renderRates(rf,v,scale);
 c.querySelectorAll('[data-temp]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.temp===s.temp)));c.querySelector('[data-jar]').disabled=s.added;c.querySelector('[data-jar]').textContent=s.added?'已加入 6 份 A':'＋ 加 A 6 份（可拖）'
 });
 $('#time').value=time>=MAX?MAX:Math.floor((time+1e-10)*10)/10;$('#time-out').value=f(time)+' s';$('#play').textContent=playing?'Ⅱ 暫停':time>=MAX?'↻ 重播':'▶ 播放';
 $('#compare').innerHTML=row('比較','燒瓶 A','燒瓶 B')+row('K',...r.map(v=>v.K))+row('A 的量',...r.map(v=>f(v.A)))+row('B 的量',...r.map(v=>f(v.B)))+row('總量',...r.map(v=>f(v.total)))+row('正速率',...r.map(v=>f(v.forward)))+row('逆速率',...r.map(v=>f(v.reverse)));
 $('#meaning').textContent=r.every(v=>v.atEq)?'兩瓶都到動態平衡：正逆速率各自相等，反應仍繼續；A、B 的量不一定相同。':'比較正逆箭頭長短：速率較大的一方使組成改變。直到兩方向速率一樣，量才保持穩定。';
}
function play(){if(playing){stop();paused=true;render();return}if(time>=MAX)time=0;playing=true;paused=false;last=0;render();
 const tick=t=>{if(!playing)return;if(last&&t-last<45)return void(raf=requestAnimationFrame(tick));if(last)time=Math.min(MAX,time+(t-last)/1000*3);last=t;if(time>=MAX)stop();render();if(playing)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
$('#play').onclick=play;$('#rewind').onclick=()=>{stop();time=0;paused=true;render()};$('#time').oninput=e=>{stop();time=+e.target.value;paused=true;render()};
$('#reset').onclick=()=>preset('start');$$('[data-preset]').forEach(b=>b.onclick=()=>preset(b.dataset.preset));
$('#guide-toggle').onclick=()=>{guide=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#coach').hidden=!guide};
setup();
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
setInterval(()=>{if(!paused&&!playing&&time>=MAX&&!document.hidden&&!motionPreference.matches){phase++;render()}},700);
