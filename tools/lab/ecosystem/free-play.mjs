import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),wrap=$('#scene-wrap'),NS='http://www.w3.org/2000/svg';
const S={mode:'energy',efficiency:10,time:0,capacity:200,guide:true};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),model=(time=S.time,capacity=S.capacity)=>calculate('ecosystem',{energy:10000,efficiency:S.efficiency,initial:50,capacity,rate:.2,time}),fmt=n=>Math.round(n).toLocaleString('en-US');
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(x,y,t,a={},g=svg)=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':21,'font-weight':750,fill:'#305d48',...a},g);n.textContent=t;return n};
const set=(q,v)=>$(q).textContent=v;
const specs={efficiency:{min:10,max:20,step:1,span:290,axis:'x'},time:{min:0,max:30,step:1,span:435,axis:'x'},capacity:{min:200,max:400,step:10,span:104,axis:'y'}};
const colors=['#3da969','#e2a326','#d57641'];
let drag=null,timer=null;
function stopPlay(){if(timer!==null){clearInterval(timer);timer=null}}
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
 el('rect',{x:8,y:8,width:624,height:382,rx:18,fill:'#f4faed',stroke:'#d6e9cc'});
 const names=['草・生產者','兔子吃草・初級消費者','狐狸吃兔・次級消費者'];
 r.energy.forEach((e,i)=>{const y=18+i*103;
   el('rect',{x:18,y,width:604,height:92,rx:12,fill:'#fff',stroke:'#dbe9d5'});
   animal(68,y+56,i);txt(120,y+23,names[i],{'text-anchor':'start','font-size':21});
   txt(607,y+23,fmt(e)+' kJ',{'text-anchor':'end',fill:'#335744','font-size':21});
   // 100 equally sized cells, each represents 100 kJ, partial final cell accurately conveys fractions.
   const units=e/100;
   for(let j=0;j<100;j++){const xx=121+(j%25)*19.2,yy=y+31+Math.floor(j/25)*12;
     el('rect',{x:xx,y:yy,width:15,height:9,rx:2,fill:'#eaf1e7','data-unit-slot':i});
     const part=clamp(units-j,0,1);if(part>1e-9)el('rect',{x:xx,y:yy,width:15*part,height:9,rx:1.5,fill:colors[i],'data-energy-unit':i,'data-fraction':part});
   }
   el('rect',{x:119,y:y+80,width:480,height:5,rx:2,fill:'#edf2e9'});
   el('rect',{x:119,y:y+80,width:480*e/10000,height:5,rx:2,fill:colors[i],'data-energy-bar':i});
   if(i<2){el('path',{d:'M68 '+(y+92)+'v9m-5-5l5 5 5-5',stroke:'#33774d','stroke-width':2.8,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});}
 });
 txt(105,361,'每層傳遞',{'font-size':19});el('line',{x1:235,y1:353,x2:525,y2:353,stroke:'#b8d8bd','stroke-width':12,'stroke-linecap':'round'});const x=235+(S.efficiency-10)*29;
 const h=handle('efficiency','每層傳遞比例');el('rect',{x:x-32,y:322,width:64,height:62,fill:'transparent'},h);el('circle',{cx:x,cy:353,r:20,fill:'#fff',stroke:'#238854','stroke-width':5},h);txt(x,360,'↔',{'font-size':23},h);txt(606,361,S.efficiency+'%',{'font-size':23});
}
function populationFields(r){
 // Two grasslands, fixed common visual scale. One icon represents roughly ten rabbits; no implied predator link.
 const alt=400;
 const field=(x,k,n,primary)=>{
  const g=el('g',{'data-field':k,'data-field-role':primary?'active':'reference','data-population':n,transform:'translate('+x+' 0)'});
  el('rect',{x:7,y:7,width:306,height:194,rx:15,fill:primary?'#dbf0d5':'#ecf2e4',stroke:primary?'#83bd8c':'#b9cbb1','stroke-width':2},g);
  txt(160,23,(primary?'操作草原':'固定參考')+' · 可維持 '+k+' 隻',{'font-size':18},g);
  txt(160,40,k<400?'資源較有限':'資源較充足',{'font-size':14,fill:'#547b51'},g);
  const count=Math.round(n/10);
  for(let j=0;j<40;j++){
    const xx=29+(j%8)*37,yy=59+Math.floor(j/8)*25;
    // The silhouette stays identical across comparisons; one filled symbol ~10 rabbits.
    const slot=el('g',{transform:'translate('+xx+' '+yy+')','data-rabbit-slot':k,'data-rabbit-icon':j<count?k:null},g);
    if(j>=count){el('circle',{cx:0,cy:0,r:2.5,fill:'#a8c9a1',opacity:.55},slot);continue}
    el('ellipse',{cx:-4,cy:3,rx:9,ry:6,fill:primary?'#b2834d':'#846b49'},slot);
    el('circle',{cx:6,cy:-1,r:5,fill:primary?'#b2834d':'#846b49'},slot);
    el('ellipse',{cx:4,cy:-8,rx:2,ry:6,fill:primary?'#b2834d':'#846b49',transform:'rotate(-13 4 -8)'},slot);
    el('ellipse',{cx:8,cy:-8,rx:2,ry:6,fill:primary?'#b2834d':'#846b49',transform:'rotate(13 8 -8)'},slot);
    el('circle',{cx:8,cy:-2,r:.9,fill:'#453a2e'},slot);
   }
   txt(160,184,'約 '+fmt(n)+' 隻',{'font-size':21,fill:'#2b6944'},g);
 };
 field(0,S.capacity,r.population,true);field(320,alt,model(S.time,alt).population,false);
}
const gx=80,gy=266,W=435,H=234,x=t=>gx+t/30*W,y=n=>gy-n/450*H;
function populationScene(r){
 el('rect',{x:8,y:8,width:624,height:304,rx:18,fill:'#f3faf0',stroke:'#d6e9cc'});
 el('rect',{x:gx,y:gy-H,width:W,height:H,fill:'#fff'});
 for(const n of [0,100,200,300,400]){el('line',{x1:gx,y1:y(n),x2:gx+W,y2:y(n),stroke:'#e0e9df'});txt(gx-10,y(n)+6,n,{'text-anchor':'end','font-size':18})}
 for(const t of [0,10,20,30]){el('line',{x1:x(t),y1:gy-H,x2:x(t),y2:gy,stroke:'#edf2e9'});txt(x(t),gy+23,t,{'font-size':18})}
 txt(12,27,'隻',{'text-anchor':'start','font-size':18});txt(590,gy+23,'時間',{'font-size':18});
 // Fixed axes, both candidate curves use the same N0 and rate; only K differs.
 const alt=400;
 for(const [k,c,dash,role] of [[alt,'#aebfbc','7 5','reference'],[S.capacity,'#2d9c64',null,'active']]){
  const pts=Array.from({length:61},(_,i)=>{const t=i/2;return x(t)+','+y(model(t,k).population)}).join(' ');
  el('polyline',{points:pts,stroke:c,'stroke-width':dash?3:5,'stroke-dasharray':dash,fill:'none','stroke-linejoin':'round','data-curve':k,'data-curve-role':role});
 }
 el('line',{x1:gx,y1:y(S.capacity),x2:gx+W,y2:y(S.capacity),stroke:'#258752','stroke-width':2,'stroke-dasharray':'8 5','data-capacity-line':S.capacity});
 const cap=handle('capacity','環境承載量');el('rect',{x:526,y:y(S.capacity)-28,width:89,height:56,rx:10,fill:'#dbf2d9',stroke:'#86bd8c'},cap);txt(570,y(S.capacity)-1,'K '+S.capacity,{'font-size':19},cap);txt(570,y(S.capacity)+19,'↕',{'font-size':20},cap);
 const px=x(S.time),py=y(r.population);el('line',{x1:px,y1:py,x2:px,y2:gy,stroke:'#cf8d46','stroke-dasharray':'5 5','stroke-width':2});
 const h=handle('time','經過時間');el('circle',{cx:px,cy:py,r:28,fill:'transparent'},h);el('circle',{cx:px,cy:py,r:12,fill:'#e79b37',stroke:'#fff','stroke-width':3,'data-pop-point':r.population},h);
 el('line',{x1:gx,y1:gy,x2:gx+W,y2:gy,stroke:'#63846b','stroke-width':2});el('line',{x1:gx,y1:gy-H,x2:gx,y2:gy,stroke:'#63846b','stroke-width':2});
}
function renderMeaning(r,energy){
 if(energy){
  set('#concept-question','為什麼食物鏈越往上，可用能量越少？');set('#concept-context','草製造養分，兔子吃草、狐狸吃兔。生物也需要呼吸和活動，所以只有一部分能量能傳給下一層。');
  const tiles=n=>Array.from({length:4},(_,i)=>'<i><em style="width:'+clamp(n/100-i,0,1)*100+'%"></em></i>').join('');
  const fox=r.energy[2],ratio=Math.round(fox)/100;
  $('#meaning-visual').innerHTML='<div class="meaning-visual"><div>每層 10%（參考）<div class="mini-energy" data-fox-reference>'+tiles(100)+'</div><b>狐狸 100 kJ</b></div><div>每層 '+S.efficiency+'%（目前）<div class="mini-energy" data-fox-current>'+tiles(fox)+'</div><b>狐狸 '+fmt(fox)+' kJ</b></div></div>';
  set('#meaning-text',S.efficiency===10?'先把每層能量傳遞比例改成 20%。想想狐狸要經過兩次傳遞，不只是一次。':('狐狸得到的能量是 10% 時的 '+ratio+' 倍，因為草到兔、兔到狐都要乘一次傳遞比例。這也解釋為何食物鏈上層通常較難支撐大量消費者，但能量格不等於動物隻數。'));
 }else{
  set('#concept-question','為什麼兔子不會無止境增加？');set('#concept-context','兩片草原起始都是 50 隻，參考草原固定，可調整操作草原的食物、水和空間條件。承載量 K 是環境長期能維持的兔群數，不是現在的兔子數。');
  const early=model(5,S.capacity).population-model(0,S.capacity).population,t=S.time,recent=t>=5?r.population-model(t-5,S.capacity).population:0;
  if(t>=5){const row=(name,n)=>'<div><span>'+name+'</span><div class="mini-track"><i style="width:'+Math.min(100,n)+'%"></i></div><b>約 '+fmt(n)+' 隻</b></div>';$('#meaning-visual').innerHTML='<div class="meaning-growth" aria-label="操作草原每五個模型時間單位增加的兔子數，共同0到100隻刻度">'+row('最初 0–5',early)+row('最近 '+(t-5)+'–'+t,recent)+'</div>';}else $('#meaning-visual').innerHTML='';
  const other=model(t,400).population;
  set('#meaning-text',S.capacity===400?'兩片草原的環境條件相同，模型成長結果也相同。這是公平比較中的對照；調低操作草原能維持的兔子數再比較。':t<5?'同步播放後，比較兩片草原在相同時間的兔子數；不要只看起點。再拖到最後，看看成長曲線何時變平。':r.population/S.capacity>.85?'操作草原兔群約 '+fmt(r.population)+' 隻，逐漸接近可長期維持的 '+S.capacity+' 隻；參考草原約 '+fmt(other)+' 隻。當食物與空間越來越有限，新增的兔子就變少，曲線逐漸變平。':'目前操作草原約 '+fmt(r.population)+' 隻、參考草原約 '+fmt(other)+' 隻。繼續播放到後期，觀察資源較少的草原何時開始放慢成長。');
 }
}
function render(){
 const r=model(),energy=S.mode==='energy';svg.replaceChildren();svg.dataset.mode=S.mode;svg.setAttribute('viewBox',energy?'0 0 640 400':'0 0 640 530');if(energy)energyScene(r);else{populationScene(r);const graph=el('g',{transform:'translate(0 206)'});for(const child of [...svg.children])if(child!==graph)graph.append(child);populationFields(r)}placeHandles();
 $('#population-play').hidden=energy;set('#population-clock','時間 '+S.time);set('#play-pop',timer!==null?'Ⅱ 暫停':S.time===30?'▶ 再播放':'▶ 同時播放族群成長');$('#play-pop').setAttribute('aria-pressed',String(timer!==null));
 $('#coach').hidden=!S.guide;$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 $$('#energy-controls,#population-controls').forEach(n=>n.hidden=n.id!==S.mode+'-controls');$$('[data-mode]').filter(n=>n.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));
 for(const id in specs){$('#'+id).value=S[id];set('#'+id+'-label',S[id]+(id==='efficiency'?'%':id==='capacity'?' 隻':''));$$('button[data-'+id+']').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset[id])===S[id])))}
 set('#stage-title',energy?'三層食物鏈':'兩個草原的兔子');set('#hint',energy?'拖動傳遞比例':'拖橘點／承載量');
 set('#purpose',energy?'理解能量沿食物鏈逐層傳遞、減少。':'了解食物、水和空間如何限制兔群成長。');set('#focus',energy?'草、兔、狐狸得到的能量，以及傳遞比例改變後的差異。':'同樣從 50 隻開始，資源不同的兩個草原最後有何差別？');
 set('#coach-message',energy?(S.efficiency===20?'看狐狸從 1 格變成 4 格，為什麼每層加倍，最後卻是 4 倍？':'把傳遞比例由 10% 拖到 20%，看狐狸的能量格如何變化。'):(S.capacity===400?'兩片草原的資源條件相同，先調低操作草原能維持的兔子數，再按同步播放比較。':S.time===30?'看看哪片草原兔子較多，再把操作草原調到 400，看看變化。':S.time===0?'兩片草原各有 50 隻兔子，但資源不同。按同步播放看看最後誰能維持較多兔子。':'比較兔群增加速度；接近可長期維持的數量時，還會一直快速增加嗎？'));
 set('#legend',energy?'每格是 100 kJ 能量，不是動物隻數；淡格表示相較草的初始能量，沒有傳到這一層的部分。':'每個兔圖約 10 隻；淡點僅供對齊。綠線：操作草原；灰虛線：固定參考草原（可維持 400 隻）。橘點改時間，右邊綠標調整環境承載量。');
 const metric=(k,l,n,u='')=>'<div><span>'+l+'</span><b data-metric="'+k+'" data-raw="'+n+'">'+(k==='population'?'≈ ':'')+fmt(n)+' <small>'+u+'</small></b></div>';
 $('#readouts').innerHTML=energy?metric('grass','草',r.energy[0],'kJ')+metric('rabbit','兔子',r.energy[1],'kJ')+metric('fox','狐狸',r.energy[2],'kJ'):metric('population','模型族群',r.population,'隻')+metric('capacity','可長期維持',S.capacity,'隻')+metric('time','時間',S.time);
 if(energy){
  const [a,b,c]=r.energy;$('#observation').innerHTML='<div class="status"><span>狐狸得到的能量</span><strong>'+fmt(c)+' kJ</strong><p>生產者能量的 '+(S.efficiency**2/100)+'%</p></div><div class="obs-block"><b>草 → 兔 <span>'+fmt(a)+' × '+S.efficiency+'%</span></b><p>= '+fmt(b)+' kJ</p></div><div class="obs-block"><b>兔 → 狐狸 <span>'+fmt(b)+' × '+S.efficiency+'%</span></b><p>= '+fmt(c)+' kJ</p></div><div class="obs-block"><b>未傳到下一層</b><p>草 → 兔：'+fmt(a-b)+' kJ<br>兔 → 狐狸：'+fmt(b-c)+' kJ</p><small>包含生物自身代謝、未被取食、排遺等，不都等於熱。</small></div>';
  set('#model-note','每層傳遞效率為本次假設，並非自然界固定值。高層可用能量較少，不表示可以直接用能量比例計算動物隻數。');
 }else{
  const alt=400,other=model(S.time,alt).population;$('#observation').innerHTML='<div class="status"><span>時間 '+S.time+' · K '+S.capacity+'</span><strong>約 '+fmt(r.population)+' 隻</strong><p>模型期望值，四捨五入顯示</p></div><div class="obs-block"><b>相同時間、固定參考草原<span>可維持 '+alt+' 隻</span></b><p data-metric="comparison" data-raw="'+other+'">約 '+fmt(other)+' 隻</p></div><div class="obs-block"><b>兔群已達環境可維持數量的<span>'+Math.round(r.population/S.capacity*100)+'%</span></b><div class="bar-track"><div class="bar-fill" style="width:'+r.population/S.capacity*100+'%"></div></div><small>接近承載量 K 時，曲線會逐漸變平。</small></div>';
  set('#model-note','承載量（K）是模型環境長期能維持的兔群數。兩組起始 50 隻、內在成長率相同，只比較承載量，不模擬狐狸捕食；真實族群可因環境變動而波動。');
 }
 renderMeaning(r,energy);
}
function value(id,n){stopPlay();const {min,max,step}=specs[id];S[id]=clamp(Math.round(n/step)*step,min,max);render()}
for(const id in specs){$('#'+id).oninput=e=>value(id,Number(e.target.value));$$('button[data-'+id+']').forEach(b=>b.onclick=()=>value(id,Number(b.dataset[id])))}
$$('button[data-mode]').forEach(b=>{const switchMode=()=>{if(S.mode!==b.dataset.mode){stopPlay();S.mode=b.dataset.mode;render()}};b.onclick=switchMode;b.addEventListener('pointerup',e=>{if(e.pointerType==='touch')switchMode()})});
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;render()};$('#reset').onclick=()=>{stopPlay();if(S.mode==='energy')S.efficiency=10;else Object.assign(S,{capacity:200,time:0});render()};
$('#play-pop').onclick=()=>{if(timer!==null){stopPlay();render();return}if(S.time===30)S.time=0;timer=setInterval(()=>{S.time=Math.min(30,S.time+1);if(S.time===30)stopPlay();render()},200);render()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer!==null){stopPlay();render()}});
wrap.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-handle]'),k=h?.dataset.handle??e.target.id.replace(/-touch$/,'');if(!(k in specs)||!e.isPrimary||e.button!==0)return;stopPlay();drag={id:e.pointerId,key:k,x:e.clientX,y:e.clientY,start:S[k]};wrap.setPointerCapture(e.pointerId);e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const {axis,min,max,span}=specs[drag.key],d=(axis==='x'?e.clientX-drag.x:drag.y-e.clientY)/svg.getScreenCTM().a;value(drag.key,drag.start+d/span*(max-min))});
wrap.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null});wrap.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){const {key,start}=drag;drag=null;value(key,start)}});
svg.addEventListener('keydown',e=>{const id=e.target.closest('[data-handle]')?.dataset.handle;if(!id)return;const {min,max,step}=specs[id];let n=S[id];if(e.key==='Home')n=min;else if(e.key==='End')n=max;else if(['ArrowRight','ArrowUp'].includes(e.key))n+=step;else if(['ArrowLeft','ArrowDown'].includes(e.key))n-=step;else return;e.preventDefault();value(id,n);svg.querySelector('[data-handle='+id+']').focus()});
render();
