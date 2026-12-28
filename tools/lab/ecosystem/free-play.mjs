import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),wrap=$('#scene-wrap'),NS='http://www.w3.org/2000/svg';
const S={mode:'energy',efficiency:10,time:0,capacity:200,guide:true};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),model=(time=S.time,capacity=S.capacity)=>calculate('ecosystem',{energy:10000,efficiency:S.efficiency,initial:50,capacity,rate:.2,time}),fmt=n=>Math.round(n).toLocaleString('en-US');
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(x,y,t,a={},g=svg)=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':21,'font-weight':750,fill:'#305d48',...a},g);n.textContent=t;return n};
const set=(q,v)=>$(q).textContent=v;
const specs={efficiency:{min:10,max:20,step:1,span:290,axis:'x'},time:{min:0,max:30,step:1,span:435,axis:'x'},capacity:{min:200,max:400,step:10,span:104,axis:'y'}};
const colors=['#3da969','#e2a326','#d57641'];
let drag=null;
function placeHandles(){
 const b=wrap.getBoundingClientRect();
 for(const id in specs){const h=svg.querySelector('[data-handle='+id+']'),overlay=$('#'+id+'-touch');overlay.hidden=!h;if(h){const q=h.getBoundingClientRect();Object.assign(overlay.style,{left:q.left-b.left+'px',top:q.top-b.top+'px',width:q.width+'px',height:q.height+'px'})}}
}
new ResizeObserver(placeHandles).observe(svg);
function handle(id,label){let {min,max}=specs[id];return el('g',{'data-handle':id,role:'slider',tabindex:0,'aria-label':label,'aria-valuemin':min,'aria-valuemax':max,'aria-valuenow':S[id]})}
function animal(x,y,i){
 const g=el('g',{transform:'translate('+x+' '+y+')'});
 if(i===0){for(let k=-2;k<=2;k++)el('path',{d:'M'+k*8+' 17q'+(k*2)+' -17 '+k*7+' -39',stroke:'#33824d','stroke-width':5,'stroke-linecap':'round',fill:'none'},g);return}
 if(i===1){el('ellipse',{cx:-7,cy:4,rx:23,ry:15,fill:'#fff6dc',stroke:'#917c60','stroke-width':2},g);el('circle',{cx:15,cy:-9,r:13,fill:'#fff6dc',stroke:'#917c60','stroke-width':2},g);for(const [a,rot] of [[9,-15],[21,16]])el('ellipse',{cx:a,cy:-29,rx:5,ry:15,fill:'#fff6dc',stroke:'#917c60','stroke-width':2,transform:'rotate('+rot+' '+a+' -29)'},g);el('circle',{cx:20,cy:-12,r:2,fill:'#343b3d'},g);el('circle',{cx:-31,cy:4,r:7,fill:'#fff'},g);return}
 el('path',{d:'M-20 9Q-48 10 -39 -15Q-32 -5 -16 -3',fill:'#d97c40',stroke:'#8b4a2e','stroke-width':2},g);el('ellipse',{cx:0,cy:4,rx:25,ry:14,fill:'#d97c40',stroke:'#8b4a2e','stroke-width':2},g);el('path',{d:'M12 -4L16 -25L26 -10L34 -23L39 -1L48 9L24 15Z',fill:'#e78a48',stroke:'#8b4a2e','stroke-width':2},g);el('path',{d:'M26 5L48 9L25 15Z',fill:'#ffedd4'},g);el('circle',{cx:33,cy:0,r:2.5,fill:'#44352f'},g);
}
function energyScene(r){
 el('rect',{x:8,y:8,width:624,height:304,rx:18,fill:'#f4faed',stroke:'#d6e9cc'});
 const names=['草・生產者','兔子・初級消費者','狐狸・次級消費者'];
 r.energy.forEach((e,i)=>{const y=23+i*75;
   el('rect',{x:18,y,width:604,height:64,rx:12,fill:'#fff',stroke:'#dbe9d5'});
   animal(68,y+37,i);txt(120,y+22,names[i],{'text-anchor':'start','font-size':21});
   txt(607,y+22,fmt(e)+' kJ',{'text-anchor':'end',fill:'#335744','font-size':23});
   el('rect',{x:119,y:y+36,width:480,height:18,rx:8,fill:'#edf2e9'});
   el('rect',{x:119,y:y+36,width:480*e/10000,height:18,rx:3,fill:colors[i],'data-energy-bar':i});
 });
 txt(105,287,'每層傳遞',{'font-size':19});el('line',{x1:235,y1:279,x2:525,y2:279,stroke:'#b8d8bd','stroke-width':12,'stroke-linecap':'round'});const x=235+(S.efficiency-10)*29;
 const h=handle('efficiency','每層傳遞比例');el('rect',{x:x-32,y:248,width:64,height:62,fill:'transparent'},h);el('circle',{cx:x,cy:279,r:20,fill:'#fff',stroke:'#238854','stroke-width':5},h);txt(x,286,'↔',{'font-size':23},h);txt(606,287,S.efficiency+'%',{'font-size':23});
}
const gx=80,gy=266,W=435,H=234,x=t=>gx+t/30*W,y=n=>gy-n/450*H;
function populationScene(r){
 el('rect',{x:8,y:8,width:624,height:304,rx:18,fill:'#f3faf0',stroke:'#d6e9cc'});
 el('rect',{x:gx,y:gy-H,width:W,height:H,fill:'#fff'});
 for(const n of [0,100,200,300,400]){el('line',{x1:gx,y1:y(n),x2:gx+W,y2:y(n),stroke:'#e0e9df'});txt(gx-10,y(n)+6,n,{'text-anchor':'end','font-size':18})}
 for(const t of [0,10,20,30]){el('line',{x1:x(t),y1:gy-H,x2:x(t),y2:gy,stroke:'#edf2e9'});txt(x(t),gy+23,t,{'font-size':18})}
 txt(12,27,'隻',{'text-anchor':'start','font-size':18});txt(590,gy+23,'時間',{'font-size':18});
 // Fixed axes, both candidate curves use the same N0 and rate; only K differs.
 const alt=S.capacity>=300?200:400;
 for(const [k,c,dash] of [[alt,'#aebfbc','7 5'],[S.capacity,'#2d9c64',null]]){
  const pts=Array.from({length:61},(_,i)=>{const t=i/2;return x(t)+','+y(model(t,k).population)}).join(' ');
  el('polyline',{points:pts,stroke:c,'stroke-width':dash?3:5,'stroke-dasharray':dash,fill:'none','stroke-linejoin':'round','data-curve':k});
 }
 el('line',{x1:gx,y1:y(S.capacity),x2:gx+W,y2:y(S.capacity),stroke:'#258752','stroke-width':2,'stroke-dasharray':'8 5','data-capacity-line':S.capacity});
 const cap=handle('capacity','環境承載量');el('rect',{x:526,y:y(S.capacity)-28,width:89,height:56,rx:10,fill:'#dbf2d9',stroke:'#86bd8c'},cap);txt(570,y(S.capacity)-1,'K '+S.capacity,{'font-size':19},cap);txt(570,y(S.capacity)+19,'↕',{'font-size':20},cap);
 const px=x(S.time),py=y(r.population);el('line',{x1:px,y1:py,x2:px,y2:gy,stroke:'#cf8d46','stroke-dasharray':'5 5','stroke-width':2});
 const h=handle('time','經過時間');el('circle',{cx:px,cy:py,r:28,fill:'transparent'},h);el('circle',{cx:px,cy:py,r:12,fill:'#e79b37',stroke:'#fff','stroke-width':3,'data-pop-point':r.population},h);
 el('line',{x1:gx,y1:gy,x2:gx+W,y2:gy,stroke:'#63846b','stroke-width':2});el('line',{x1:gx,y1:gy-H,x2:gx,y2:gy,stroke:'#63846b','stroke-width':2});
}
function render(){
 const r=model(),energy=S.mode==='energy';svg.replaceChildren();svg.dataset.mode=S.mode;svg.setAttribute('viewBox','0 0 640 320');if(energy)energyScene(r);else populationScene(r);placeHandles();
 $('#coach').hidden=!S.guide;$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 $$('#energy-controls,#population-controls').forEach(n=>n.hidden=n.id!==S.mode+'-controls');$$('[data-mode]').filter(n=>n.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));
 for(const id in specs){$('#'+id).value=S[id];set('#'+id+'-label',S[id]+(id==='efficiency'?'%':id==='capacity'?' 隻':''));$$('button[data-'+id+']').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset[id])===S[id])))}
 set('#stage-title',energy?'三層食物鏈':'兔子族群曲線');set('#hint',energy?'拖動傳遞比例':'拖橘點／承載量');
 set('#purpose',energy?'比較能量沿營養階層的遞減。':'觀察族群受資源限制的成長。');set('#focus',energy?'草、兔子、狐狸三層能量及傳遞比例。':'同時間的族群數、成長速度及承載量。');
 set('#coach-message',energy?(S.efficiency===20?'現在每層傳 20%。拖回 10%，比較狐狸剩下多少能量。':'把比例拖到 20%，看看兔子與狐狸的能量是否增加同樣倍數。'):(S.time===30?(S.capacity===400?'把 K 拖回 200，看看相同時間的兔子數。':'把 K 往上拖到 400，看看相同時間的兔子數。'):S.time===0?'從 50 隻開始，把橘點往右拖，觀察曲線的變化。':'把橘點拖至時間 30；越接近 K，曲線會怎麼變？'));
 set('#legend',energy?'三條色帶皆使用 0–10,000 kJ 同尺度，長度直接代表能量。':'綠線＝目前 K '+S.capacity+'；灰虛線＝比較 K '+(S.capacity>=300?200:400)+'。固定座標 0–450 隻，拖橘點改時間、右側綠標改 K。');
 const metric=(k,l,n,u='')=>'<div><span>'+l+'</span><b data-metric="'+k+'" data-raw="'+n+'">'+(k==='population'?'≈ ':'')+fmt(n)+' <small>'+u+'</small></b></div>';
 $('#readouts').innerHTML=energy?metric('grass','草',r.energy[0],'kJ')+metric('rabbit','兔子',r.energy[1],'kJ')+metric('fox','狐狸',r.energy[2],'kJ'):metric('population','模型族群',r.population,'隻')+metric('capacity','承載量',S.capacity,'隻')+metric('time','時間',S.time);
 if(energy){
  const [a,b,c]=r.energy;$('#observation').innerHTML='<div class="status"><span>狐狸得到的能量</span><strong>'+fmt(c)+' kJ</strong><p>生產者能量的 '+(S.efficiency**2/100)+'%</p></div><div class="obs-block"><b>草 → 兔 <span>'+fmt(a)+' × '+S.efficiency+'%</span></b><p>= '+fmt(b)+' kJ</p></div><div class="obs-block"><b>兔 → 狐狸 <span>'+fmt(b)+' × '+S.efficiency+'%</span></b><p>= '+fmt(c)+' kJ</p></div><div class="obs-block"><b>未傳到下一層</b><p>草 → 兔：'+fmt(a-b)+' kJ<br>兔 → 狐狸：'+fmt(b-c)+' kJ</p><small>包含生物自身代謝、未被取食、排遺等，不都等於熱。</small></div>';
  set('#model-note','每層傳遞效率為本次假設，並非自然界固定值；此能量模型不推算動物數量。');
 }else{
  const alt=S.capacity>=300?200:400,other=model(S.time,alt).population;$('#observation').innerHTML='<div class="status"><span>時間 '+S.time+' · K '+S.capacity+'</span><strong>約 '+fmt(r.population)+' 隻</strong><p>模型期望值，四捨五入顯示</p></div><div class="obs-block"><b>相同時間、其他承載量<span>K '+alt+'</span></b><p data-metric="comparison" data-raw="'+other+'">約 '+fmt(other)+' 隻</p></div><div class="obs-block"><b>接近承載量的程度<span>'+Math.round(r.population/S.capacity*100)+'%</span></b><div class="bar-track"><div class="bar-fill" style="width:'+r.population/S.capacity*100+'%"></div></div><small>越接近 K，模型的增長速度越慢。</small></div>';
  set('#model-note','單一物種邏輯斯模型：起始 50 隻、成長率 0.2／模型時間單位，K 固定；與前一頁食物鏈能量無連動，不模擬狐狸捕食。');
 }
}
function value(id,n){const {min,max,step}=specs[id];S[id]=clamp(Math.round(n/step)*step,min,max);render()}
for(const id in specs){$('#'+id).oninput=e=>value(id,Number(e.target.value));$$('button[data-'+id+']').forEach(b=>b.onclick=()=>value(id,Number(b.dataset[id])))}
$$('button[data-mode]').forEach(b=>{const switchMode=()=>{if(S.mode!==b.dataset.mode){S.mode=b.dataset.mode;render()}};b.onclick=switchMode;b.addEventListener('pointerup',e=>{if(e.pointerType==='touch')switchMode()})});
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;render()};$('#reset').onclick=()=>{if(S.mode==='energy')S.efficiency=10;else Object.assign(S,{capacity:200,time:0});render()};
wrap.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-handle]'),k=h?.dataset.handle??e.target.id.replace(/-touch$/,'');if(!(k in specs)||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,key:k,x:e.clientX,y:e.clientY,start:S[k]};wrap.setPointerCapture(e.pointerId);e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const {axis,min,max,span}=specs[drag.key],d=(axis==='x'?e.clientX-drag.x:drag.y-e.clientY)/svg.getScreenCTM().a;value(drag.key,drag.start+d/span*(max-min))});
wrap.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null});wrap.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){const {key,start}=drag;drag=null;value(key,start)}});
svg.addEventListener('keydown',e=>{const id=e.target.closest('[data-handle]')?.dataset.handle;if(!id)return;const {min,max,step}=specs[id];let n=S[id];if(e.key==='Home')n=min;else if(e.key==='End')n=max;else if(['ArrowRight','ArrowUp'].includes(e.key))n+=step;else if(['ArrowLeft','ArrowDown'].includes(e.key))n-=step;else return;e.preventDefault();value(id,n);svg.querySelector('[data-handle='+id+']').focus()});
render();
