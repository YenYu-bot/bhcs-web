import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],ids=['A','B'];
const fresh=(rod='neg')=>({rod,pos:0,ground:false,net:0,flow:'目前電子與正電荷數相等。',arrow:null});
const state={A:fresh(),B:fresh('pos')};
let guide=true;const model=(s,step)=>calculate('electrostatics',{rod:s.rod,step});
const sign=n=>n>0?'正電':n<0?'負電':'電中性',pol=s=>s.rod==='neg'?-1:1;
function defs(id){return '<defs><radialGradient id="ball-'+id+'" cx=".32" cy=".25" r=".84"><stop stop-color="#fff"/><stop offset=".45" stop-color="#d3e3ec"/><stop offset="1" stop-color="#7895ab"/></radialGradient><linearGradient id="rod-'+id+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#bcc8d3"/><stop offset=".4" stop-color="#f3f7fa"/><stop offset="1" stop-color="#8194a6"/></linearGradient><linearGradient id="stand-'+id+'"><stop stop-color="#a5c9dd"/><stop offset=".45" stop-color="#f0fbff"/><stop offset="1" stop-color="#91b9d1"/></linearGradient><marker id="arr-'+id+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1c79b0"/></marker></defs>'}
function mark(x,y,n,cls){return '<g class="'+cls+'" data-sign="'+n+'"><circle cx="'+x+'" cy="'+y+'" r="10" fill="'+(n>0?'#c94d43':'#2c79b4')+'" stroke="white" stroke-width="1.4"/><text class="charge-mark" x="'+x+'" y="'+(y+5)+'" text-anchor="middle">'+(n>0?'+':'−')+'</text></g>'}
function distribution(s){
 if(s.pos===0)return s.net===0?[0,0]:[Math.sign(s.net),Math.sign(s.net)];
 if(s.net===0){const r=model(s,'near');return [r.near,r.far]}
 if(s.net===-pol(s)*3)return [-pol(s),0];
 if(s.net===pol(s)*3)return [0,pol(s)];
 return [Math.sign(s.net),Math.sign(s.net)]
}
function draw(id){
 const s=state[id],tip=[72,107,116][s.pos],d=distribution(s),sg=pol(s),uniform=s.pos===0&&s.net!==0;
 const charges=uniform?Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return mark(181+52*Math.cos(a),101+52*Math.sin(a),Math.sign(s.net),'ball-charge')}).join(''):
 d.map((n,side)=>n?Array.from({length:3},(_,i)=>{const ang=(side?0:Math.PI)+(i-1)*.50;return mark(181+52*Math.cos(ang),101+52*Math.sin(ang),n,'ball-charge '+(side?'far':'near'))}).join(''):'').join('');
 const rod='<g class="rod" data-position="'+s.pos+'"><rect x="'+(tip-66)+'" y="85" width="66" height="32" rx="11" fill="url(#rod-'+id+')" stroke="#5b7485" stroke-width="1.8"/>'+[tip-14,tip-36,tip-55].map(x=>mark(x,101,sg,'rod-charge')).join('')+'<rect x="'+(tip-70)+'" y="75" width="74" height="52" fill="transparent"/></g>';
 const wire=s.ground?'<path class="ground-wire" d="M240 128Q272 146 272 194" stroke="#3c8558" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="240" cy="128" r="6" fill="#7bb68a" stroke="#38784e" stroke-width="2"/>':'<path d="M268 161V194" stroke="#a8bbc4" stroke-width="4" stroke-dasharray="5 5"/>';
 const arrow=s.arrow&&s.ground?'<path class="flow-arrow" d="'+(s.arrow==='out'?'M246 132Q265 148 270 185':'M270 185Q265 148 246 132')+'" stroke="#1c79b0" fill="none" stroke-width="3" stroke-dasharray="5 4" marker-end="url(#arr-'+id+')"/>':'';
 const transfer=s.pos===2&&s.arrow?'<path class="contact-arrow" d="'+(s.arrow==='in'?'M92 78H146':'M146 78H92')+'" stroke="#1c79b0" stroke-width="3" marker-end="url(#arr-'+id+')"/><text x="119" y="61" text-anchor="middle" style="font-size:11px">電子轉移</text>':'';
 const internal=s.pos===1&&s.net===0?'<path class="internal-arrow" d="'+(sg<0?'M155 101H207':'M207 101H155')+'" stroke="#1c79b0" stroke-width="3" marker-end="url(#arr-'+id+')"/><text x="181" y="119" text-anchor="middle" style="font-size:11px">電子</text>':'';
 return '<svg viewBox="0 0 300 245" role="img" aria-label="'+(sg<0?'負電棒':'正電棒')+'、金屬球'+sign(s.net)+'">'+defs(id)+'<text x="150" y="21" text-anchor="middle">金屬球・'+sign(s.net)+'</text><ellipse cx="181" cy="204" rx="57" ry="8" fill="#b4c7d0" opacity=".4"/><rect x="173" y="160" width="16" height="39" rx="3" fill="url(#stand-'+id+')" stroke="#809cac"/><rect x="130" y="197" width="102" height="14" rx="6" fill="#ad8353" stroke="#906b42"/><circle cx="181" cy="101" r="65" fill="url(#ball-'+id+')" stroke="#65859c" stroke-width="2"/>'+charges+internal+wire+'<path d="M272 193V198M254 198H290M260 205H284M266 212H278" stroke="#366e55" stroke-width="2.5" stroke-linecap="round"/>'+arrow+rod+transfer+'<text x="'+Math.max(38,tip-33)+'" y="70" text-anchor="middle">'+(sg<0?'負電棒':'正電棒')+'</text><text x="181" y="234" text-anchor="middle">絕緣支架</text><text x="272" y="228" text-anchor="middle" style="font-size:11px">大地</text></svg>'
}
function explain(s,netBefore,arrowType){
 if(netBefore===s.net){s.arrow=null;return}
 s.arrow=arrowType;
 s.flow=s.net>netBefore?'電子離開金屬球。':'電子進入金屬球。'
}
function move(id,p){
 const s=state[id],prev=s.pos,old=s.net;
 if(p===prev)return;
 if(p===2&&s.ground){if(s.pos!==1)move(id,1);s.flow='先拔掉接地線，才能單獨比較接觸起電。';s.arrow=null;render();return}
 s.pos=p;
 if(s.ground){
  s.net=p===0?model(s,'g2').net:model(s,'ground').net;
  explain(s,old,s.net>old?'out':'in');
  if(old===s.net)s.flow=p===0?'接地且棒已移開，球為電中性。':model(s,'ground').flow;
 }else if(p===2){
  s.net=model(s,'contact').net;explain(s,old,s.net>old?'out':'in');s.flow=old===s.net?'球與棒的電性相同。':model(s,'contact').flow;
 }else if(p===0){
  s.arrow=null;s.flow=s.net===0?'電子重新分布，球仍為電中性。':'球與大地及帶電棒都已分離，電子總數與球的電性保留。';
 }else{
  s.arrow=null;s.flow=s.net===0?model(s,'near').flow+'，電子總數不變。':'已帶電球再受棒影響；淨電荷不變。'
 }
 render()
}
function ground(id){
 const s=state[id],old=s.net;if(s.pos===2){s.flow='先移開接觸中的棒，再操作接地。';render();return}
 s.ground=!s.ground;
 if(s.ground){s.net=s.pos===0?model(s,'g2').net:model(s,'ground').net;explain(s,old,s.net>old?'out':'in');s.flow=old===s.net?'接地線已接上；電子總數不變。':s.pos===0?'接地放電，電子與大地交換後回到中性。':model(s,'ground').flow+'；達平衡後停止流動。'}
 else{s.arrow=null;s.flow='接地線已斷開，金屬球的電子總數保留。'}
 render()
}
function setup(){
 $('#scenes').innerHTML=ids.map(id=>'<article class="charge-card" data-side="'+id+'"><h3>金屬球 '+id+'</h3><div class="drawing"></div><div class="state"></div><div class="ledger"></div><div class="flow-note"></div><div class="controls"><label>換棒會換中性球</label><div class="row"><button data-rod="neg" aria-pressed="false">負電棒</button><button data-rod="pos" aria-pressed="false">正電棒</button></div><div class="row"><button data-pos="0">移開</button><button data-pos="1">靠近</button><button data-pos="2">接觸</button></div><div class="row"><button data-ground>接地</button><button data-restart>換中性球</button></div></div></article>').join('');
 ids.forEach(id=>{const c=$('.charge-card[data-side='+id+']'),el=c.querySelector('.drawing');c.querySelectorAll('[data-rod]').forEach(b=>b.onclick=()=>{if(state[id].rod!==b.dataset.rod)state[id]=fresh(b.dataset.rod);render()});c.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>move(id,+b.dataset.pos));c.querySelector('[data-ground]').onclick=()=>ground(id);c.querySelector('[data-restart]').onclick=()=>{state[id]=fresh(state[id].rod);render()};
   let drag=null;el.onpointerdown=e=>{if(!e.target.closest('.rod'))return;drag={id:e.pointerId,x:e.clientX,initial:state[id].pos,scale:el.getBoundingClientRect().width/300};el.setPointerCapture(e.pointerId);e.preventDefault()};
   el.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const tip=[72,107,116][drag.initial]+(e.clientX-drag.x)/drag.scale;move(id,tip<89?0:tip<112?1:2)};
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 });render()
}
const row=(l,a,b)=>'<div class="result-row"><span>'+l+'</span><b>'+a+'</b><b>'+b+'</b></div>';
function render(){
 ids.forEach(id=>{const c=$('.charge-card[data-side='+id+']'),s=state[id];c.querySelector('.drawing').innerHTML=draw(id);c.querySelector('.state').textContent='淨電荷：'+sign(s.net);c.querySelector('.flow-note').textContent=s.flow;
 const marks=(n,cls)=>Array.from({length:n},()=>'<i class="'+cls+'"></i>').join('');c.querySelector('.ledger').innerHTML='<div><span>固定正電荷 8</span>'+marks(8,'positive')+'</div><div><span>電子 '+(8-s.net)+'</span>'+marks(8-s.net,'electron')+marks(Math.max(0,s.net),'electron empty')+'</div>';
 c.querySelectorAll('[data-rod]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rod===s.rod)));c.querySelectorAll('[data-pos]').forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.pos===s.pos));b.disabled=+b.dataset.pos===2&&s.ground});c.querySelector('[data-ground]').textContent=s.ground?'拔掉接地線':'接地';c.querySelector('[data-ground]').setAttribute('aria-pressed',String(s.ground));c.querySelector('[data-ground]').disabled=s.pos===2;
 });
 $('#compare').innerHTML=row('比較','球 A','球 B')+row('球淨電荷',...ids.map(id=>sign(state[id].net)))+row('近端',...ids.map(id=>sign(distribution(state[id])[0])))+row('遠端',...ids.map(id=>sign(distribution(state[id])[1])))+row('電子數（示意）',...ids.map(id=>8-state[id].net));
 $('#meaning').textContent=state.A.net===state.B.net?'兩球的淨電荷相同。再比較兩端分布與電子數。':'兩球淨電荷不同。看電子是否經接地線或接觸帶電棒發生轉移。';
}
$$('[data-preset]').forEach(b=>b.onclick=()=>{const p=b.dataset.preset;state.A=fresh();state.B=fresh(p==='polar'?'pos':'neg');if(p==='polar'){move('A',1);move('B',1);$('#coach-message').textContent='兩支棒都靠近但不接觸，看看近端和遠端的電性。球的電子總數有變嗎？'}else if(p==='order'){move('A',1);move('B',1);ground('A');ground('B');$('#coach-message').textContent='兩球都先靠近負電棒並接地。A 先拔接地線、B 先移開棒，再各完成另一個動作。'}else{move('A',1);ground('A');move('B',2);$('#coach-message').textContent='A 是感應起電：拔線再移棒。B 是接觸起電：直接移開棒。比較最後電性。'}render()});
$('#reset').onclick=()=>{state.A=fresh();state.B=fresh('pos');$('#coach-message').textContent='試試把帶電棒拖到球旁，接地，再決定先拔線還是先移棒。';render()};
$('#guide-toggle').onclick=()=>{guide=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#coach').hidden=!guide};
setup();
