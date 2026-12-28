import {quake,BOUNDARY,STATIONS,EPIC,VP,VS} from './model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const scene=$('#scene'),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),f=x=>Math.round(x*10)/10;
const S={mode:'boundary',boundary:'divergent',offset:35,dist:60,stations:1,time:0,playing:false,guide:true};
const COLORS=['#e96b45','#1684bd','#8264bd'],NAMES=['張裂性','聚合性','錯動性'],KEYS=Object.keys(BOUNDARY);
const svgText=(x,y,t,extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${extra.includes('font-size=')?'':'font-size="18"'} ${extra.includes('fill=')?'':'fill="#21495d"'} font-weight="750" ${extra}>${t}</text>`;
const line=(d,color='#c34232',w=6)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const arrow=(d)=>`<path d="${d}" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d65c3c" stroke-width="6" fill="none" stroke-linecap="round" marker-end="url(#arr)"/>`;
const star=(x,y,r=7)=>`<circle cx="${x}" cy="${y}" r="${r+3}" fill="#fff1a1" opacity=".8"/><path d="M${x} ${y-r}l${r*.3} ${r*.7} ${r*.7} ${r*.3} -${r*.7} ${r*.3} -${r*.3} ${r*.7} -${r*.3} -${r*.7} -${r*.7} -${r*.3} ${r*.7} -${r*.3}Z" fill="#ffc23c" stroke="#b66a1d" stroke-width="1.5"/>`;
const defs=`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c3e9fa"/><stop offset="1" stop-color="#effaff"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#98d4ec"/><stop offset="1" stop-color="#4099c7"/></linearGradient><linearGradient id="mantle" x2="0" y2="1"><stop stop-color="#f3ba7c"/><stop offset="1" stop-color="#d77b4f"/></linearGradient><linearGradient id="land" x2="0" y2="1"><stop stop-color="#d3bd8d"/><stop offset="1" stop-color="#ad825e"/></linearGradient><pattern id="strata" width="48" height="18" patternUnits="userSpaceOnUse"><path d="M0 6Q12 3 24 6T48 6" fill="none" stroke="#564835" opacity=".2" stroke-width="1.5"/></pattern><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#cde2d8" stroke-width="1"/></pattern><marker id="arr" viewBox="0 0 10 10" markerWidth="3.7" markerHeight="3.7" refX="7.8" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#d65c3c"/></marker><clipPath id="cut"><rect x="14" y="12" width="612" height="300" rx="20"/></clipPath></defs>`;
const rock=(d,fill)=>`<path d="${d}" fill="${fill}" stroke="#6c685c" stroke-width="2.5" stroke-linejoin="round"/><path d="${d}" fill="url(#strata)"/>`;
const tree=(x,y)=>`<path d="M${x} ${y}v-13" stroke="#80674d" stroke-width="3"/><path d="M${x-11} ${y-9}L${x} ${y-33}L${x+11} ${y-9}Z" fill="#55976b" stroke="#3c805a"/>`;
const plateHandle=(x,y,w,h)=>`<rect data-handle="plate" x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="transparent" role="slider" tabindex="0" aria-label="板塊移動程度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${S.offset}"/>`;
function boundary(){
 const k=S.boundary,q=S.offset/100,off=12+64*q;
 let art='';
 if(k==='transform'){
  const dy=65*q,road= y=>`M15 ${y}H320`,right=y=>`M320 ${y}H630`;
  art=`<rect x="14" y="12" width="612" height="300" fill="#b8d59a"/><rect x="320" y="12" width="306" height="300" fill="#d6d29a"/><g>${[65,170,250].map((x,i)=>tree(x,75+i*65)).join('')}${line('M15 107Q105 80 185 106T320 108','#89c7eb',28)}${line(road(216),'#6d7a80',20)}${line(road(216),'#fff5ce',2)}</g><g transform="translate(0 ${dy})">${[360,465,565].map((x,i)=>tree(x,35+i*72)).join('')}${line('M320 108Q415 135 490 108T630 108','#89c7eb',28)}${line(right(216),'#6d7a80',20)}${line(right(216),'#fff5ce',2)}</g><path d="M320 12V312" stroke="#b4523c" stroke-width="5" stroke-dasharray="9 5"/>${arrow('M250 163V79')}${arrow('M390 79V163')}${[72,151,258].map(y=>star(320,y)).join('')}${svgText(150,35,'俯視・左板塊')}${svgText(492,35,'右板塊')}${svgText(320,296,'錯開的河道與道路')}${plateHandle(335,45,265,240)}`;
 }else if(k==='divergent'){
  const left=320-off,right=320+off;
  art=`<rect x="14" y="12" width="612" height="300" fill="url(#mantle)"/><rect x="14" y="12" width="612" height="132" fill="url(#sea)"/><rect x="14" y="12" width="612" height="45" fill="url(#sky)"/><path d="M14 57Q90 53 166 57T318 57T470 57T626 57" fill="none" stroke="#fff" stroke-width="3"/><path d="M${left} 145L320 119L${right} 145L${right} 202L320 176L${left} 202Z" fill="#e5a26d" stroke="#cf7545" stroke-width="2"/><path d="M285 312Q288 240 320 177Q352 240 355 312" fill="#ee7042" opacity=".9"/>${rock(`M14 151L${left-26} 151L${left} 125L${left} 188L14 213Z`,'#8e9da6')}${rock(`M626 151L${right+26} 151L${right} 125L${right} 188L626 213Z`,'#8e9da6')}${arrow('M220 106H113')}${arrow('M420 106H527')}${star(left,168)}${star(right,168)}${svgText(320,34,'剖面・兩側海洋板塊')}${svgText(320,95,'中洋脊')}${svgText(320,266,'岩漿上升')}${svgText(94,287,'地函')}${plateHandle(345,65,255,160)}`;
 }else{
  const edge=327-36*q,end=440+96*q,deep=230+60*q;
  art=`<rect x="14" y="12" width="612" height="300" fill="url(#mantle)"/><path d="M14 12H626V135L${edge} 138L14 138Z" fill="url(#sky)"/><path d="M14 66H${edge}V138H14Z" fill="url(#sea)"/>${rock(`M14 136L${edge} 138Q${edge+30} 142 ${edge+74} 188L${end} ${deep}L${end-38} ${deep+25}L${edge+38} 204Q${edge+8} 176 ${edge-20} 176L14 180Z`,'#8498a5')}${rock(`M${edge} 138Q${edge+28} 119 ${edge+65} 121L626 118V227L${edge+102} 227Q${edge+54} 178 ${edge} 138Z`,'url(#land)')}${line(`M${edge+72} 122L${edge+112} 77L${edge+139} 119`,'#7fa268',8)}<path d="M470 119L500 48H513L548 119Z" fill="#9c775d" stroke="#725546" stroke-width="2"/><path d="M499 49H514" stroke="#ef724b" stroke-width="5"/>${tree(582,117)}${arrow('M104 98H221')}${arrow('M600 179H520')}${star(edge+16,157)}${star(edge+55,192)}${star(end-13,deep+5)}${svgText(130,35,'海洋板塊')}${svgText(520,35,'大陸板塊')}${svgText(edge-25,113,'海溝','font-size="16"')}${svgText(555,79,'火山','font-size="16"')}${svgText(123,281,'地函')}${plateHandle(365,75,240,132)}`;
 }
 scene.setAttribute('viewBox','0 0 640 330');scene.innerHTML=defs+`<g clip-path="url(#cut)">${art}</g><rect x="14" y="12" width="612" height="300" rx="20" fill="none" stroke="#b7ccd6" stroke-width="2" pointer-events="none"/>`;
}
const X0=75,DX=2.8,Y0=106,T=65,xTime=t=>55+555*t/T;
function wave(){
 const r=quake(S),x=X0+S.dist*DX,tx=xTime(S.time);
 let grid='',signal='M55 240';for(let t=0;t<=65;t+=5)grid+=`M${xTime(t)} 178V290`;for(let y=180;y<=290;y+=22)grid+=`M55 ${y}H610`;
 for(let t=0;t<=65;t+=.16){const amp=t<r.tp?.5:t<r.ts?12*Math.exp(-(t-r.tp)/20)+4:35*Math.exp(-(t-r.ts)/24)+6;signal+=`L${f(xTime(t))} ${f(236+amp*Math.sin(t*5.7+Math.sin(t*1.7)*2))}`;}
 const arrival=(t,n,col)=>`<path d="M${xTime(t)} 177V288" stroke="${col}" stroke-width="2.5" stroke-dasharray="5 4"/>${svgText(xTime(t),170,n+' '+f(t)+'s',`font-size="15" fill="${col}"`)}`;
 scene.setAttribute('viewBox','0 0 640 330');scene.innerHTML=defs+`<rect x="14" y="12" width="612" height="131" rx="18" fill="url(#sky)" stroke="#c0dce8"/><path d="M14 106H626V143H14Z" fill="#beaa82"/><path d="M14 106H626" stroke="#72ad75" stroke-width="6"/>${[32,170,350,602].map(x=>tree(x,105)).join('')}${star(X0,103,10)}${svgText(X0,79,'震央','font-size="15"')}${[60,120,180].map(d=>svgText(X0+d*DX,134,d+' km','font-size="14"')).join('')}<g id="station" data-handle="station" role="slider" tabindex="0" aria-label="測站距離" aria-valuemin="60" aria-valuemax="180" aria-valuenow="${S.dist}"><rect x="${x-42}" y="26" width="84" height="85" fill="transparent"/><path d="M${x-23} 106V72L${x} 51L${x+23} 72V106Z" fill="#fff9ed" stroke="#3c6075" stroke-width="3"/><path d="M${x-27} 73L${x} 46L${x+27} 73" stroke="#dd754f" stroke-width="6" fill="none"/><rect x="${x-8}" y="82" width="16" height="24" fill="#559bc3"/><path d="M${x} 47V30m-9 6h18" stroke="#547386" stroke-width="3"/>${svgText(x,22,'測站','font-size="15"')}</g><rect x="14" y="149" width="612" height="169" rx="16" fill="#fffdf5" stroke="#dbe2df"/><path d="${grid}" stroke="#e7daca" stroke-width="1"/><path d="${signal}" fill="none" stroke="#24485c" stroke-width="1.8"/>${arrival(r.tp,'P','#167db9')}${arrival(r.ts,'S','#d35440')}<path d="M${xTime(r.tp)} 290H${xTime(r.ts)}" stroke="#258c79" stroke-width="4"/>${svgText((xTime(r.tp)+xTime(r.ts))/2,307,'差 '+f(r.lag)+' 秒','font-size="14" fill="#136f5d"')}${[0,20,40,60].map(t=>svgText(xTime(t),327,t+'s','font-size="12"')).join('')}<g id="animated-wave" aria-hidden="true"><circle id="p-pulse" cx="${X0}" cy="94" r="9" fill="#1684bd" opacity="0"/><circle id="s-pulse" cx="${X0}" cy="109" r="10" fill="#e96b45" opacity="0"/><path id="time-cursor" d="M${tx} 177V285" stroke="#1a9d80" stroke-width="2" opacity="0"/></g>`;
 updateClock();
}
function locate(){
 const r=quake(S),scale=.86,pt=([x,y])=>[65+x*scale,82+y*scale],E=pt(EPIC),M=pt(r.mirror),circle=(q,i)=>{const [x,y]=pt(q);return `<circle data-circle="${i}" cx="${x}" cy="${y}" r="${r.radii[i]*scale}" stroke="${COLORS[i]}" stroke-width="3.4" fill="${COLORS[i]}" fill-opacity=".065"/>`;},candidate=([x,y],name,known)=>`<g data-candidate="${name}"><circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="#cc702b" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="#e79335"/>${svgText(x+32,y-16,known?'震央':name,'font-size="18" fill="#a35d1c"')}</g>`;
 scene.setAttribute('viewBox','0 0 530 465');scene.innerHTML=`<defs><clipPath id="map-clip"><rect x="12" y="12" width="506" height="440" rx="18"/></clipPath><pattern id="map-grid" width="29" height="29" patternUnits="userSpaceOnUse"><path d="M29 0H0V29" fill="none" stroke="#c5dbce" stroke-width="1"/></pattern></defs><g clip-path="url(#map-clip)"><rect x="12" y="12" width="506" height="440" fill="#e6edc9"/><path d="M12 371Q110 345 150 389T250 401T350 421T518 398V452H12Z" fill="#abd9ee"/><path d="M350 12Q310 155 370 252T410 420" stroke="#8dc9e6" stroke-width="11" fill="none"/><path d="M12 166Q80 131 132 168T260 195" stroke="#b0c58b" stroke-width="25" fill="none" opacity=".45"/><rect x="12" y="12" width="506" height="440" fill="url(#map-grid)"/>${STATIONS.slice(0,S.stations).map(([,q],i)=>circle(q,i)).join('')}</g>${S.stations>=2?candidate(E,'候選 A',S.stations===3):''}${S.stations===2?candidate(M,'候選 B',false):''}${STATIONS.map(([name,q],i)=>{const [x,y]=pt(q),on=i<S.stations;return `<g data-station-marker="${i}" aria-label="${name}站${on?'已使用':'未使用'}"><path d="M${x-14} ${y+11}V${y-2}L${x} ${y-15}L${x+14} ${y-2}V${y+11}Z" fill="#fff" stroke="${on?COLORS[i]:'#9aabb0'}" stroke-width="3"/><rect x="${x-5}" y="${y}" width="10" height="11" fill="${on?COLORS[i]:'#b1bcc1'}"/><rect x="${x-25}" y="${y+17}" width="50" height="24" rx="12" fill="#fff"/>${svgText(x,y+34,name+'站',`font-size="15" fill="${on?COLORS[i]:'#81909a'}"`)}</g>`;}).join('')}<rect x="12" y="12" width="506" height="440" rx="18" fill="none" stroke="#b5cbd0" stroke-width="2"/><path d="M35 430h86" stroke="#3b5c66" stroke-width="3"/>${svgText(78,422,'100 km','font-size="14"')}`;
}
const info={
 boundary:['板塊如何移動','拖動右側板塊','比較三種板塊邊界的移動方式與地形。','箭頭方向、地形與黃色震源的位置。'],
 wave:['震波與測站','拖曳測站 ↔','觀察不同距離的 P 波、S 波到達時間。','兩波的時間差如何隨距離改變。'],
 locate:['三個測站找震央','切換測站數','用測站推得的距離範圍，找出可能震央。','一個圓、兩個交點、唯一交點。']
};
function cue(){
 if(S.mode==='boundary'){
  if(S.offset>=95)return '已移動到最大程度。把板塊移回一點，或切換另一種邊界比較震源。';
  if(S.boundary==='divergent')return '把右側板塊向右拉，觀察中間新地殼與淺源地震。';
  if(S.boundary==='convergent')return '把右側板塊向左推，看看海洋板塊下方的震源深淺。';
  return '把右側板塊往下拖，看看河流、道路如何錯開。';
 }
 if(S.mode==='wave')return S.dist===180?'測站已在最遠處。拉回 120 km，看看 P、S 波時間差是否縮小。':'把測站往右拖遠，看看 P、S 波到達時間與差距。';
 return S.stations===1?'加上乙站，觀察兩個距離圓在哪裡相交。':S.stations===2?'兩點都有可能。加上丙站，看看哪個點符合第三個圓。':'切回兩站，看看少了丙站後，哪個候選點又出現。';
}
function updateReadouts(){
 const r=quake(S),status=(tag,title,desc)=>`<div class="status"><span>${tag}</span><strong>${title}</strong><p>${desc}</p></div>`;
 const stat=(label,val)=>`<div><span>${label}</span><b>${val}</b></div>`;
 $('#coach-message').textContent=cue();
 if(S.mode==='boundary'){
  const b=r.B;
  $('#readouts').innerHTML=stat('移動方向',b.move)+stat('常見震源',b.depth);$('#boundary-name').textContent=b.name;$('#offset').value=S.offset;$('#offset-label').textContent=S.offset+'%';
  $('#observation').innerHTML=status('目前邊界',b.name,b.feature+'；'+b.depth)+`<div class="obs-list">${KEYS.map((k,i)=>`<div class="obs-row ${k===S.boundary?'current':''}"><i style="background:${COLORS[i]}"></i><div><b>${NAMES[i]}邊界</b><span>${BOUNDARY[k].feature}</span></div><span class="data">${BOUNDARY[k].depth}</span></div>`).join('')}</div>`;
  $('#model-note').textContent='示意剖面／俯視。黃色星號表示震源位置；聚合圖示為海洋板塊隱沒的情形。移動程度不是實際位移或地震規模。';
 }else if(S.mode==='wave'){
  $('#readouts').innerHTML=stat('P 波到達',f(r.tp)+' <small>秒</small>')+stat('S 波到達',f(r.ts)+' <small>秒</small>')+stat('時間差',f(r.lag)+' <small>秒</small>');$('#distance-label').textContent=S.dist+' km';
  $('#observation').innerHTML=status('目前距離',S.dist+' km','P、S 波相差 '+f(r.lag)+' 秒')+[60,120,180].map(d=>{const lag=quake({...S,dist:d}).lag;return `<div class="obs-block ${d===S.dist?'current':''}"><b><span>${d} km</span><span>${f(lag)} 秒</span></b><div class="bar-track"><div class="bar-fill" style="width:${lag/30*100}%"></div></div></div>`;}).join('');
  $('#model-note').textContent='簡化固定波速：P 波 '+VP+' km/s、S 波 '+VS+' km/s。動畫時間放快 6 倍；振幅為示意，不代表規模。此距離獨立於定位地圖。';
 }else{
  $('#readouts').innerHTML=stat('使用測站',S.stations+' 站')+stat('震央可能位置',r.possible);$('#station-label').textContent=S.stations+' 個';
  $('#observation').innerHTML=status('可能的震央',r.possible,S.stations===1?'只有距離，無法確定方向。':S.stations===2?'兩圓相交，還不能選出唯一位置。':'本模型第三圓排除另一個候選點。')+`<div class="obs-list">${STATIONS.map(([name],i)=>`<div class="obs-row ${i<S.stations?'current':''}"><i style="background:${i<S.stations?COLORS[i]:'#c0cbd0'}"></i><div><b>${name}測站</b><span>${i<S.stations?'時間差 '+f(r.radii[i]/6)+' 秒':'尚未使用'}</span></div><span class="data">${i<S.stations?f(r.radii[i])+' km':'—'}</span></div>`).join('')}</div>`;
  $('#model-note').textContent='地圖採固定波速與固定測站位置、單一平面示意；真實地震定位需考慮震源深度、地層與量測誤差。';
 }
}
function render(){
 scene.dataset.kind=S.mode;scene.dataset.plateKind=S.boundary;
 const [title,hint,purpose,focus]=info[S.mode];$('#stage-title').textContent=title;$('#hint').textContent=hint;$('#purpose').textContent=purpose;$('#focus').textContent=focus;
 $$('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==S.mode);
 for(const [attr,val] of [['mode',S.mode],['boundary',S.boundary],['dist',S.dist],['stations',S.stations]])$$('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(val))));
 (S.mode==='boundary'?boundary:S.mode==='wave'?wave:locate)();updateReadouts();
}
let frame=0,last=0;
function updateClock(){
 $('#clock').textContent=f(S.time)+' 秒';$('#play').textContent=S.playing?'Ⅱ 暫停':'▶ 播放震波';
 if(S.mode!=='wave')return;
 const r=quake(S),x=t=>X0+t*DX;
 for(const [k,v,arrival] of [['p',VP,r.tp],['s',VS,r.ts]]){const p=$('#'+k+'-pulse');if(p){p.setAttribute('cx',x(Math.min(S.dist,S.time*v)));p.setAttribute('opacity',S.time>0&&S.time<=arrival?1:0);}}
 const cursor=$('#time-cursor');if(cursor){cursor.setAttribute('d',`M${xTime(S.time)} 177V285`);cursor.setAttribute('opacity',S.time>0?1:0);}
}
function pause(){S.playing=false;cancelAnimationFrame(frame);last=0;updateClock();}
function rewind(){pause();S.time=0;updateClock();}
function tick(now){if(!S.playing)return;S.time=Math.min(65,S.time+(last?Math.min(100,now-last)*.006:0));last=now;updateClock();if(S.time<65)frame=requestAnimationFrame(tick);else pause();}
$('#play').onclick=()=>{if(S.playing){pause();return;}if(S.time>=65)S.time=0;S.playing=true;last=0;updateClock();frame=requestAnimationFrame(tick);};$('#rewind').onclick=rewind;
function distance(n){if(n===S.dist)return;rewind();S.dist=n;render();}
function offset(n){S.offset=clamp(Math.round(n),0,100);render();}
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(S.mode===b.dataset.mode)return;pause();S.mode=b.dataset.mode;render();});
$$('[data-boundary]').forEach(b=>b.onclick=()=>{S.boundary=b.dataset.boundary;S.offset=35;render();});
$$('[data-dist]').forEach(b=>b.onclick=()=>distance(+b.dataset.dist));
$$('[data-stations]').forEach(b=>b.onclick=()=>{S.stations=+b.dataset.stations;render();});
$('#offset').oninput=e=>offset(+e.target.value);
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;$('#coach').hidden=!S.guide;$('#guide-toggle').textContent=S.guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));};
$('#reset').onclick=()=>{if(S.mode==='boundary'){S.boundary='divergent';S.offset=35;}else if(S.mode==='wave'){rewind();S.dist=60;}else S.stations=1;render();};
let drag=null;
function point(e){const p=scene.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(scene.getScreenCTM().inverse());}
scene.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-handle]');if(!h||!e.isPrimary||e.button!==0)return;e.preventDefault();const p=point(e);drag={id:e.pointerId,kind:h.dataset.handle,x:p.x,y:p.y,offset:S.offset,dist:S.dist};scene.setPointerCapture(e.pointerId);});
scene.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=point(e);if(drag.kind==='plate'){const delta=S.boundary==='transform'?p.y-drag.y:S.boundary==='convergent'?drag.x-p.x:p.x-drag.x;offset(drag.offset+delta/1.1);}else{const raw=drag.dist+(p.x-drag.x)/DX;distance(clamp(Math.round(raw/60)*60,60,180));}});
function end(e){if(drag?.id===e.pointerId){drag=null;if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);}}scene.addEventListener('pointerup',end);scene.addEventListener('pointercancel',end);scene.addEventListener('lostpointercapture',()=>{drag=null;});
scene.addEventListener('keydown',e=>{const h=e.target.closest('[data-handle]');if(!h||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const more=e.key==='ArrowRight'||e.key==='ArrowDown';if(h.dataset.handle==='plate')offset(e.key==='Home'?0:e.key==='End'?100:S.offset+(more?5:-5));else distance(e.key==='Home'?60:e.key==='End'?180:clamp(S.dist+(more?60:-60),60,180));scene.querySelector('[data-handle]').focus({preventScroll:true});});
render();
