import {calculate} from '../../../scripts/science/models.mjs';
import {skyDefs,sun,earth,moon,moonPhase} from '../shared/sky.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg',D=Math.PI/180,E={x:250,y:157},R=112;
const el=(tag,a={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(parent)parent.append(n);return n};
const text=(g,x,y,value,a={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':13,'font-weight':750,fill:'#dceafd',...a},g);n.textContent=value;return n};
const PHASES=[[0,'新月'],[45,'眉月'],[90,'上弦月'],[135,'盈凸月'],[180,'滿月'],[225,'虧凸月'],[270,'下弦月'],[315,'殘月']];
let mode='phase',phase=90,node=90,guide=true,playing=false,raf=0,previous=0,acc=0;
const normal=p=>(p%360+360)%360,pos=p=>[E.x-R*Math.cos(p*D),E.y+R*Math.sin(p*D)],name=p=>p===0?'新月（朔）':p===90?'上弦月':p===180?'滿月（望）':p===270?'下弦月':p<90?'眉月（漸盈）':p<180?'盈凸月':p<270?'虧凸月':'殘月（漸虧）';
const result=()=>calculate('moon-eclipse',{phase,node,inclination:5}),num=n=>Number(n.toFixed(1)).toString();
skyDefs(el,$('#orbit')); // one shared gradient definition set
function orbit(){
 const g=$('#orbit-content');g.replaceChildren();for(let i=0;i<46;i++)el('circle',{cx:8+(i*73)%404,cy:8+(i*43)%300,r:i%3===0?1.4:.7,fill:'#e2f3ff',opacity:.26+i%3*.12},g);
 sun(el,g,29,E.y,29,{rays:true});text(g,29,209,'太陽',{fill:'#ffdf83'});
 // Parallel incident sunlight behind the orbit. Their direction never changes.
 for(const y of [92,124,157,190,222])el('path',{d:'M75 '+y+'h35m-5 -4 5 4 -5 4',fill:'none',stroke:'#f4cf70','stroke-width':2,opacity:.8},g);
 el('circle',{cx:E.x,cy:E.y,r:R,fill:'none',stroke:'#8eb5d5','stroke-width':2,'stroke-dasharray':'6 5'},g);
 // Increasing phase from left through bottom to right is counterclockwise viewed from the north.
 el('path',{d:'M'+(E.x-78)+' '+(E.y+81)+'q33 32 63 28m-7 -5 8 5 -8 4',fill:'none',stroke:'#82d5df','stroke-width':3,'stroke-linecap':'round'},g);
 if(mode==='eclipse'){
 const a=node*D,L=R+19,dx=L*Math.cos(a),dy=-L*Math.sin(a);el('line',{x1:E.x-dx,y1:E.y-dy,x2:E.x+dx,y2:E.y+dy,stroke:'#ffad58','stroke-width':3,'stroke-dasharray':'7 5'},g);
 for(const k of [-1,1]){const x=E.x+k*R*Math.cos(a),y=E.y-k*R*Math.sin(a);el('circle',{cx:x,cy:y,r:7,fill:'#ffad58',stroke:'#fff','stroke-width':1.5,'pointer-events':'none'},g);el('circle',{cx:x,cy:y,r:19,fill:'transparent','data-drag':'node',class:'node-handle'},g)}
 text(g,E.x,22,'橘線＝黃道面與月球軌道的交點線',{fill:'#ffcd8c','font-size':12});
 }
 for(const [p,label] of PHASES){const [x,y]=pos(p);if(mode==='eclipse'&&p!==0&&p!==180)continue;el('circle',{cx:x,cy:y,r:7,fill:'#2e4c67',stroke:'#a1c8e1','stroke-width':1.5},g);const t=el('circle',{cx:x,cy:y,r:19,fill:'transparent','data-slot':p,class:'phase-slot'},g);t.setAttribute('aria-label',label)}
 const [x,y]=pos(phase);el('line',{x1:E.x,y1:E.y,x2:x,y2:y,stroke:'#b4d8ff','stroke-width':1.7,'stroke-dasharray':'4 4'},g);
 earth(el,g,E.x,E.y,34,{sunAng:180,seed:3});text(g,E.x,E.y+46,'地球',{fill:'#d1eaff'});
 moon(el,g,x,y,19,{sunAng:180,seed:7});el('circle',{cx:x,cy:y,r:23,fill:'none',stroke:'#ffdc7c','stroke-width':2.2},g);el('circle',{cx:x,cy:y,r:32,fill:'transparent','data-drag':'moon',class:'moon-handle'},g);
 text(g,E.x,306,'月球朝向太陽的一側受光',{fill:'#eadba9','font-size':12});
}
function view(r){const g=$('#view-content');g.replaceChildren();for(let i=0;i<22;i++)el('circle',{cx:5+i*53%194,cy:5+i*71%202,r:.8,fill:'#d4eaff',opacity:.35},g);
 // At exact quadrature use a plain half circle to avoid a degenerate elliptical arc.
 const p=normal(phase);moonPhase(el,g,105,102,85,p,7);text(g,105,207,mode==='eclipse'?'不含日月食陰影':'北半球常見方向',{fill:'#c3dfef','font-size':12});$('#moon-view').dataset.lit=r.lit;$('#moon-view').dataset.phase=p;$('#phase-name').textContent=name(p);$('#lit-value').textContent='可見亮面 '+Math.round(r.lit*100)+'%';
}
function side(r){const g=$('#side-content');g.replaceChildren();const y=94,x=phase===0?150:322,my=y-r.latitude*10;
 el('rect',{x:70,y:y-10,width:338,height:20,fill:'#eaa552',opacity:.24},g);el('line',{x1:67,x2:409,y1:y,y2:y,stroke:'#ffcc7a','stroke-width':2,'stroke-dasharray':'6 4'},g);text(g,380,y-15,'黃道面',{fill:'#ffcd82'});
 sun(el,g,31,y,22,{rays:false});text(g,31,135,'太陽',{fill:'#ffdf83'});earth(el,g,235,y,24,{sunAng:180,seed:3});text(g,235,137,'地球');
 el('line',{x1:x,x2:x,y1:y,y2:my,stroke:'#82d6f2','stroke-width':2.5},g);moon(el,g,x,my,15,{sunAng:180,seed:7});el('circle',{class:'moon-center',cx:x,cy:my,r:3.5,fill:'#ffb765',stroke:'#fff','stroke-width':1.3},g);text(g,x,my>y+30?my-21:my<y?my-22:my+29,'月球',{fill:'#dceafd'});
 text(g,210,183,r.kind==='none'?'月球中心偏離對齊門檻':r.kind==='solar'?'符合日食候選門檻':'符合月食候選門檻',{fill:r.kind==='none'?'#9cd6ed':'#ffcf87','font-size':15});$('#side-view').dataset.latitude=r.latitude;$('#side-view').dataset.kind=r.kind;
}
function sync(){
 const r=result(),p=normal(phase);orbit();view(r);if(mode==='eclipse')side(r);
 $('#phase').value=phase;$('#phase-out').textContent=phase+'°';$('#node').value=node;$('#node-out').textContent=node+'°';
 $('#play').textContent=playing?'❚❚ 暫停':'▶ 播放';
 $$('#phases button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.value===p)));$$('button[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.phase===p)));$$('[data-node]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.node===node)));
 const message=mode==='phase'?(p===0?'月球位於地球與太陽之間，朝向地球的是未受光的一面。':p===180?'地球位於太陽和月球之間的方向，朝向地球的是月球的受光半球（不計月食）。':'受光半球一直朝向太陽；我們的觀看方向隨月球位置改變。'):(r.kind==='none'?'即使是新月或滿月，只要月球中心偏離黃道面，通常不符合食的候選條件。':'新月／滿月且月球接近交點，才符合此模型的食候選門檻。');
 const html=mode==='phase'?'<div class="compare-card"><h3>當前月相</h3><strong>'+name(p)+'</strong><p>可見亮面：'+Math.round(r.lit*100)+'%</p><p>相位角 '+p+'°・'+(p>0&&p<180?'亮面逐漸增加':p>180?'亮面逐漸減少':'月相極值')+'</p></div>':'<div class="compare-card"><h3>'+name(p)+'・軌道傾角 5°</h3><strong>'+({solar:'日食候選',lunar:'月食候選',none:'不符合食門檻'}[r.kind])+'</strong><p>月球中心黃緯 '+num(r.latitude)+'°（'+(Math.abs(r.latitude)<1e-7?'在黃道面上':r.latitude>0?'在黃道面上方':'在黃道面下方')+'）</p><p>交點線角度 '+node+'°</p></div>';
 if($('#compare').innerHTML!==html)$('#compare').innerHTML=html;$('#meaning').textContent=message;
}
function stop(){cancelAnimationFrame(raf);raf=0;playing=false;previous=0;acc=0}
function setPhase(v){phase=mode==='eclipse'?(Math.min(normal(v),360-normal(v))<90?0:180):Math.max(0,Math.min(360,Math.round(v)));sync()}
function setNode(v){node=Math.max(0,Math.min(180,Math.round(v)));sync()}
function play(t){if(!playing)return;if(!previous)previous=t;acc+=(t-previous)*.045;previous=t;if(acc>=1){phase=Math.min(360,phase+Math.floor(acc));acc%=1;if(phase===360)stop();sync()}if(playing)raf=requestAnimationFrame(play)}
function setMode(m){stop();mode=m;if(m==='eclipse'){phase=0;node=90}$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));$('#phase-controls').hidden=m!=='phase';$('#eclipse-controls').hidden=m!=='eclipse';$('.view h3').textContent=m==='phase'?'從地球看月亮':'月相幾何（不計食）';$('#stage-title').textContent=m==='phase'?'日、地、月的位置':'新月、滿月與軌道交點';$('#purpose').textContent=m==='phase'?'找出月球位置與月相的關係。':'找出日食、月食還需要什麼條件。';$('#observe').textContent=m==='phase'?'月球的受光方向、地球看到的亮面形狀。':'月球中心是否接近黃道面、交點與太陽的方向。';$('#coach-message').textContent=m==='phase'?'拖著月球繞一圈；哪邊一直朝太陽亮？地球看到的亮面又有何變化？':'保持新月，把橘色交點線轉到對準與偏開。看側視圖月球中心的位置。';sync()}
$('#phases').innerHTML=PHASES.map(([p,n])=>'<button data-value="'+p+'">'+n+'</button>').join('');
$('#phases').onclick=e=>{if(e.target.dataset.value!==undefined){stop();setPhase(+e.target.dataset.value)}};
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$$('button[data-phase],button[data-node]').forEach(b=>{let start=null;const act=()=>b.dataset.phase!==undefined?setPhase(+b.dataset.phase):setNode(+b.dataset.node);b.onclick=act;b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={x:e.clientX,y:e.clientY,id:e.pointerId}});b.addEventListener('pointercancel',()=>{start=null});b.addEventListener('pointerup',e=>{if(start&&start.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=10)act();start=null})});$('#phase').oninput=e=>{stop();setPhase(+e.target.value)};$('#node').oninput=e=>setNode(+e.target.value);
$('#play').onclick=()=>{if(playing){stop();sync()}else{if(phase>=360)phase=0;playing=true;sync();raf=requestAnimationFrame(play)}};
$('#reset').onclick=()=>{phase=90;node=90;setMode(mode)};$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent='余老師引導'+(guide?' ✓':'')};
const svg=$('#orbit');let drag=null;
function point(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return p}
svg.addEventListener('pointerdown',e=>{if(e.button>0)return;const type=e.target.dataset.drag,slot=e.target.dataset.slot;if(!type&&slot===undefined)return;stop();if(!type){setPhase(+slot);return}drag={id:e.pointerId,type,p0:phase,n0:node,x:e.clientX,y:e.clientY,moved:false};svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;if(!drag.moved)return;const p=point(e);if(drag.type==='moon')setPhase(normal(Math.atan2(p.y-E.y,E.x-p.x)/D));else setNode((Math.atan2(E.y-p.y,p.x-E.x)/D%180+180)%180)});
svg.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){if(drag.type==='moon')setPhase(mode==='phase'?normal(phase+45):phase===0?180:0);else setNode(node===0?90:0)}drag=null});
svg.addEventListener('pointercancel',e=>{if(drag&&drag.id===e.pointerId){phase=drag.p0;node=drag.n0;drag=null;sync()}});
setMode('phase');
