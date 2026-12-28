import { calculate } from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rad=Math.PI/180, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const O={x:150,y:138},R=100,fmt=x=>x===null?'沒有折射光':(Math.round(x*100)/100)+'°';
const mediaNames={'air-glass':['空氣','玻璃'],'air-water':['空氣','水'],'glass-air':['玻璃','空氣'],'water-air':['水','空氣']};
const color={空氣:'#f7fcff',玻璃:'#d4f1f6',水:'#cae5ff'};
let mode='mirror',angle=30,on=true,guide=true,medium='glass-air',drag=null;
const calc=(m,a=angle)=>calculate('reflection-refraction',{mode:m==='mirror'?'mirror':'refract',media:m==='mirror'?'air-glass':m,incident:a,dist:10});
const cases=()=>mode==='mirror'?['mirror']:mode==='compare'?['air-water','air-glass']:[medium];
const point=(a,r,q)=>({x:O.x+(q==='in'?-1:1)*r*Math.sin(a*rad),y:O.y+(q==='out'?1:-1)*r*Math.cos(a*rad)});
const line=(a,b,attrs)=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" '+attrs+'/>';
const arc=(a,r,q)=>{if(a<.1)return '';const p=point(0,r,q),end=point(a,r,q);return '<path d="M'+p.x+' '+p.y+' A'+r+' '+r+' 0 0 '+(q==='reflect'?1:0)+' '+end.x+' '+end.y+'" stroke="#247ca0" stroke-width="1.8" fill="none"/>';};
const title=m=>m==='mirror'?'平面鏡':mediaNames[m].join(' → ');
function scene(m,i){
 const mirror=m==='mirror',names=mirror?['空氣','平面鏡']:mediaNames[m];
 const ticks=[-80,-70,-60,-50,-40,-30,-20,-10,0,10,20,30,40,50,60,70,80].map(d=>{const top={x:O.x+Math.sin(d*rad)*90,y:O.y-Math.cos(d*rad)*90},inside={x:O.x+Math.sin(d*rad)*(d%30===0?79:84),y:O.y-Math.cos(d*rad)*(d%30===0?79:84)};return line(top,inside,'stroke="#90aeba" stroke-width="'+(d%30===0?1.5:1)+'"');}).join('');
 return '<article class="scene" data-media="'+m+'"><h3>'+title(m)+'</h3><svg data-scene="'+i+'" viewBox="0 0 300 280" role="group" aria-label="'+title(m)+'光路，拖動雷射筆調整入射角">'+
 '<defs><linearGradient id="glass-'+i+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e8fbff"/><stop offset="1" stop-color="#a9dce7"/></linearGradient><linearGradient id="mirror-'+i+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e4f6ff"/><stop offset=".5" stop-color="#8eabbc"/><stop offset="1" stop-color="#365669"/></linearGradient><linearGradient id="laser-'+i+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#667d91"/><stop offset=".45" stop-color="#35495e"/><stop offset="1" stop-color="#122a42"/></linearGradient><marker id="arrow-'+i+'" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto" markerUnits="strokeWidth"><path d="M0 0L5 2.5L0 5Z" fill="#dc3e37"/></marker></defs>'+
 '<rect x="4" y="4" width="292" height="272" rx="14" fill="#f4f9fd" stroke="#d3e8f2"/>'+
 '<path d="M12 138V18Q12 12 18 12H282Q288 12 288 18V138Z" fill="'+(names[0]==='玻璃'?'url(#glass-'+i+')':color[names[0]])+'"/>'+
 (mirror?'<rect x="12" y="138" width="276" height="16" rx="4" fill="url(#mirror-'+i+')" stroke="#7895a9"/><path d="M16 141H284" stroke="white" stroke-width="2"/><rect x="20" y="155" width="260" height="112" rx="12" fill="#e9eef2"/><path d="M24 160H276" stroke="#9fb4c0" stroke-width="3"/>':'<path d="M12 138H288V262Q288 268 282 268H18Q12 268 12 262Z" fill="'+(names[1]==='玻璃'?'url(#glass-'+i+')':color[names[1]])+'"/><path d="M12 138H288" stroke="#4388a9" stroke-width="2"/>')+
 '<path d="M60 138A90 90 0 0 1 240 138" stroke="#b0c7d4" stroke-width="1.1" fill="none"/>'+ticks+
 '<path d="M150 16V'+(mirror?138:263)+'" stroke="#608093" stroke-dasharray="5 4" stroke-width="1.8"/><text x="156" y="24" font-size="10" fill="#496d83">法線</text>'+
 '<g font-size="13" font-weight="800" fill="#466c84"><text x="22" y="32">'+names[0]+'</text><text x="22" y="164">'+names[1]+'</text></g>'+
 '<g class="ray-layer"></g><g class="laser-handle" tabindex="0" role="slider" aria-label="拖動雷射筆調整入射角，點按或 Enter 開關，方向鍵微調" aria-valuemin="0" aria-valuemax="80"><rect x="-33" y="-14" width="53" height="28" rx="9" fill="transparent"/><rect x="-32" y="-10" width="43" height="20" rx="6" fill="url(#laser-'+i+')" stroke="#27425b"/><rect x="-25" y="-8" width="10" height="16" rx="3" fill="#859fb0"/><rect x="3" y="-9" width="9" height="18" rx="3" fill="#bacbd1"/><circle cx="11" cy="0" r="3.1" fill="#f7a281"/><circle cx="-11" cy="-2" r="2.8" fill="#18b5ac"/></g><circle cx="150" cy="138" r="3" fill="#203d51"/></svg>'+
 '<div class="readout"><span>反射角 <b data-reflect></b></span>'+(mirror?'':'<span>折射角 <b data-refract></b></span>')+'</div></article>';
}
function beam(a,b,i,weak=false,arrow=true){return line(a,b,'stroke="#f78a67" stroke-width="'+(weak?5:9)+'" stroke-linecap="round" opacity="'+(weak?.14:.22)+'"')+line(a,b,'stroke="#dc3e37" stroke-width="'+(weak?2.2:4)+'" stroke-linecap="round" opacity="'+(weak?.52:1)+'" '+(arrow?'marker-end="url(#arrow-'+i+')"':''));}
function draw(panel,i){
 const m=panel.dataset.media,r=calc(m),src=point(angle,R,'in'),reflect=point(r.reflection,R,'reflect'),refract=r.refraction===null?null:point(r.refraction,R,'out');
 panel.dataset.kind=r.kind;panel.dataset.incident=angle;panel.dataset.reflection=r.reflection;panel.dataset.refraction=r.refraction??'none';
 const laser=panel.querySelector('.laser-handle'),rot=Math.atan2(O.y-src.y,O.x-src.x)/rad;
 laser.setAttribute('transform','translate('+src.x+' '+src.y+') rotate('+rot+')');laser.setAttribute('aria-valuenow',angle);laser.setAttribute('aria-valuetext',fmt(angle));laser.querySelector('circle:last-child').setAttribute('fill',on?'#18b5ac':'#8c9eaa');
 const start={x:src.x+Math.cos(rot*rad)*12,y:src.y+Math.sin(rot*rad)*12};
 let rays='';
 if(on){
   rays+='<g data-ray="incoming">'+beam(start,O,i,false,false)+arc(angle,28,'in')+'</g>';
   rays+='<g data-ray="reflected">'+beam(O,reflect,i,m!=='mirror'&&r.kind!=='tir')+arc(r.reflection,37,'reflect')+'</g>';
   if(refract)rays+='<g data-ray="refracted">'+beam(O,refract,i)+arc(r.refraction,44,'out')+'</g>';
   if(r.kind==='tir')rays+='<rect x="82" y="207" width="136" height="36" rx="9" fill="#fff8e4" stroke="#e1c085"/><text x="150" y="230" fill="#a35524" font-size="13" font-weight="850" text-anchor="middle">全反射 · 無折射光</text>';
   else if(refract&&Math.abs(r.refraction-90)<1e-6)rays+='<text x="210" y="158" fill="#236f90" font-size="10" text-anchor="middle">沿介面前進</text>';
 }
 panel.querySelector('.ray-layer').innerHTML=rays;
 panel.querySelector('[data-reflect]').textContent=on?fmt(r.reflection):'—';const b=panel.querySelector('[data-refract]');if(b)b.textContent=on?fmt(r.refraction):'—';
}
function setCopy(){
 const t={mirror:['從法線量角，理解入射角與反射角的關係。','比較紅色入射光、反射光與虛線法線的位置。','拖動雷射筆，兩束紅光的角度會不會一樣？'],compare:['入射角相同，比較不同介質的折射。','看哪一道折射光更靠近法線。','把兩支雷射同步轉到 30°，比較水和玻璃的光路。'],critical:['觀察光射向空氣時何時發生全反射。','注意折射光逐漸貼近介面，最後消失。','慢慢轉大入射角，試試臨界角前後的變化。']}[mode];
 $('#purpose').textContent=t[0];$('#focus').textContent=t[1];$('#coach-message').textContent=t[2];
}
function render(){
 const p=cases(),rs=p.map(calcM=>calc(calcM));
 const overlay=$('#overlay');overlay.hidden=mode!=='compare';
 if(mode==='compare'){
  const end=a=>({x:70+Math.sin(a*rad)*128,y:16+Math.cos(a*rad)*128}),q=rs.map(v=>end(v.refraction));
  const start={x:70,y:16};
  $('#overlay-svg').innerHTML='<rect x="4" y="4" width="312" height="147" rx="11" fill="#f6fbff" stroke="#d8eaf2"/><path d="M22 16H298" stroke="#94b6c7" stroke-width="1.5"/><path d="M70 16V146" stroke="#68869a" stroke-width="1.8" stroke-dasharray="5 4"/><text x="26" y="140" fill="#476d82" font-size="11">法線</text>'+(on?'<path d="M70 16 L'+q[0].x+' '+q[0].y+' A128 128 0 0 1 '+q[1].x+' '+q[1].y+'Z" fill="#bdebf1" opacity=".9"/>'+line(start,q[0],'stroke="#1689c6" stroke-width="3.5" stroke-linecap="round"')+line(start,q[1],'stroke="#e18b34" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round"')+'<g font-size="12" font-weight="800"><path d="M'+q[0].x+' '+q[0].y+'L217 87H250" stroke="#1689c6" fill="none"/><text x="254" y="91" fill="#126a99">水</text><path d="M'+q[1].x+' '+q[1].y+'L217 121H250" stroke="#e18b34" fill="none"/><text x="254" y="125" fill="#a76125">玻璃</text></g>':'')+'<circle cx="70" cy="16" r="3.5" fill="#264a60"/>';
 }
 $$('.scene').forEach(draw);$('#angle').value=angle;$('#angle-value').textContent=fmt(angle);$('#laser-toggle').textContent=on?'● 雷射開啟':'○ 雷射關閉';$('#laser-toggle').setAttribute('aria-pressed',String(on));$$('[data-angle]').forEach(b=>b.setAttribute('aria-pressed',String(Math.abs(+b.dataset.angle-angle)<1e-9)));$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const r=rs[0],crit=mode==='critical'?r.critical:null;
 $('#critical-controls').hidden=mode!=='critical';if(crit!==null)$('#critical').textContent='臨界角 '+fmt(crit);
 $('#summary').innerHTML='<strong>'+(!on?'雷射已關閉':mode==='mirror'?'入射角＝反射角':mode==='compare'?(angle===0?'垂直入射：不偏折':'玻璃偏折較多'):r.kind==='tir'?'全反射':Math.abs(r.refraction-90)<1e-6?'到達臨界角':r.kind==='normal'?'垂直入射':'偏離法線')+'</strong>'+(on?'入射角 '+fmt(angle):'按雷射開關或拖動雷射筆開始觀察。');
 $('#observations').innerHTML=rs.map((v,i)=>'<div class="obs-row"><span>'+title(p[i])+'・反射角</span><b>'+(on?fmt(v.reflection):'—')+'</b></div>'+(mode==='mirror'?'':'<div class="obs-row"><span>'+title(p[i])+'・折射角</span><b>'+(on?fmt(v.refraction):'—')+'</b></div>')).join('')+(crit!==null?'<div class="obs-row"><span>臨界角</span><b>'+fmt(crit)+'</b></div>':'');
 $('#meaning-text').textContent=!on?'先開啟雷射，就能比較光線和法線的夾角。':mode==='mirror'?'不論怎麼轉，入射光與反射光相對法線保持對稱，兩個角度永遠相等。':mode==='compare'?(angle===0?'光沿法線垂直進入兩種介質，都不偏折。轉大入射角再比較。':'相同入射角下，玻璃的折射率較大，折射光更貼近法線。不是折射角越大就偏折越大。'):r.kind==='tir'?'入射角已超過臨界角。折射光消失，光全部反射回原介質。':Math.abs(r.refraction-90)<1e-6?'此刻折射光貼著介面前進，尚未超過臨界角。稍微轉大角度就會全反射。':r.kind==='normal'?'垂直入射時光沿法線，不偏折。轉大角度觀察。':'折射光偏離法線；入射角越大，折射光越接近介面。試試轉到臨界角。';
 $('#model-note').textContent=mode==='mirror'?'反射定律：入射角＝反射角。反射與入射光、法線同平面。':'模型折射率：空氣 1、水 1.33、玻璃 1.5。n₁ sin θ₁＝n₂ sin θ₂。此為理想二維光路示意。';
}
function setAngle(a){angle=clamp(a,0,80);render();}
function build(){
 $('#scenes').dataset.mode=mode;$('#scenes').innerHTML=cases().map(scene).join('');setCopy();render();
 for(const svg of $$('[data-scene]')){
  const laser=svg.querySelector('.laser-handle');
  // Keep capture on the stable SVG; drawing replaces only ray geometry.
  // Measure angular movement relative to where the student grabbed the
  // laser, not its ideal beam origin. Grabbing the edge must never snap
  // the beam to the absolute pointer angle. Accumulate short angular
  // deltas to avoid discontinuities at the polar-angle wrap.
  const polar=e=>{const mat=svg.getScreenCTM();if(!mat)return null;const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse()),dx=O.x-pt.x,dy=O.y-pt.y;if(Math.hypot(dx,dy)<8)return null;return Math.atan2(dx,dy)/rad;};
  laser.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;const start=polar(e);if(start===null)return;e.preventDefault();svg.setPointerCapture(e.pointerId);drag={svg,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,startAngle:angle,previous:start,delta:0};});
  const move=e=>{if(drag?.svg!==svg||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3)return;drag.moved=true;const current=polar(e);if(current===null)return;drag.delta+=(current-drag.previous+540)%360-180;drag.previous=current;on=true;setAngle(Math.round((drag.startAngle+drag.delta)*10)/10);};svg.addEventListener('pointermove',move);
  const end=e=>{if(drag?.svg!==svg||drag.id!==e.pointerId)return;if(e.type==='pointerup'){move(e);if(!drag.moved){on=!on;render();}}drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,end);
  laser.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();on=true;setAngle(e.key==='Home'?0:e.key==='End'?80:angle+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1));}else if(e.key==='Enter'||e.key===' '){e.preventDefault();on=!on;render();}});
 }
}
function reset(){angle=30;on=true;render();}
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.mode!==mode){drag=null;mode=b.dataset.mode;angle=30;on=true;build();}}));
$('#angle').addEventListener('input',e=>{on=true;setAngle(+e.target.value);});$$('[data-angle]').forEach(b=>b.addEventListener('click',()=>{on=true;setAngle(+b.dataset.angle);}));
$('#out-media').addEventListener('change',e=>{medium=e.target.value;build();});$('#critical').onclick=()=>{on=true;setAngle(calc(medium).critical);};
$('#laser-toggle').onclick=()=>{on=!on;render();};$('#reset').onclick=reset;$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));};
build();
