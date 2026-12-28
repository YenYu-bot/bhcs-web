import {IDS,initialLayout,clone,validateLayout,calculate,racks,place} from '../../lever-desk/model.mjs';
const $=id=>document.getElementById(id),PX=380,PY=102,U=6.3,W='../../../assets/science/props/prop-hanging-weight.webp';
let layout=initialLayout(),selected='w3',guide=true,angle=0,raf=0,targetHook=null,drag=null,dragMoved=false,ignoreClick=false;
const rad=deg=>deg*Math.PI/180, pos=(x,a)=>({x:PX+U*x*Math.cos(rad(a)),y:PY+U*x*Math.sin(rad(a))});
const t=(x,y,s,c='#345a71',size=14)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${size}">${s}</text>`;
const direction=r=>r.net===0?'balanced':r.net>0?'left':'right';
function expectedAngle(){const r=calculate(layout);return r.net===0?0:r.net>0?-7:7}
function drawScene(){
 const r=calculate(layout),a=angle,first=pos(-50,a),last=pos(50,a);
 let h=`<rect x="283" y="270" width="194" height="20" rx="6" fill="#b28b59" stroke="#775638" stroke-width="2"/><path d="M${PX} ${PY}L304 270H456Z" fill="url(#iron)" stroke="#65808f" stroke-width="3"/><rect x="296" y="266" width="168" height="13" rx="4" fill="#a2bac6"/><g transform="rotate(${a} ${PX} ${PY})"><rect x="49" y="${PY-10}" width="662" height="20" rx="7" fill="url(#wood)" stroke="#84592e" stroke-width="2"/><path d="M61 ${PY-5}H698" stroke="#fad89f" stroke-width="2"/></g>`;
 for(let x=-50;x<=50;x+=5){const p=pos(x,a),special=x%10===0||x===0;h+=`<g data-hook="${x}"><path d="M${p.x} ${p.y-9}v-8" stroke="#70563b" stroke-width="${special?2:1}"/><circle cx="${p.x}" cy="${p.y+11}" r="${x===targetHook?8:4.5}" fill="${x===targetHook?'#e5ad40':'#edf1df'}" stroke="${x===targetHook?'#9b6515':'#94713f'}" stroke-width="1.7"/><rect x="${p.x-15}" y="${p.y-22}" width="30" height="57" fill="transparent"/>${special?t(p.x,p.y-23,Math.abs(x),'#45677a',13):''}</g>`}
 h+=`<circle cx="${PX}" cy="${PY}" r="8" fill="#1f7da4" stroke="#edf9fb" stroke-width="3"/>${t(PX,49,'支點 0 cm','#1b7199',14)}<path d="M${first.x} ${first.y-43} H${PX-20}" stroke="#95afbd" stroke-dasharray="5 4"/><path d="M${PX+20} ${last.y-43} H${last.x}" stroke="#95afbd" stroke-dasharray="5 4"/>`;
 for(const rack of racks(layout)){const p=pos(rack.x,a);rack.ids.forEach((id,i)=>{const y=p.y+17+i*32;h+=`<g data-weight="${id}" data-position="${rack.x}"><path d="M${p.x} ${y-8}v8" stroke="#536d7d" stroke-width="2.5"/><rect x="${p.x-14}" y="${y}" width="28" height="30" rx="4" fill="${id===selected?'#f1c76d':'#a9c0cb'}" stroke="${id===selected?'#b5812f':'#55758a'}" stroke-width="2"/>${t(p.x,y+18,id.slice(1),'#294d61',12)}<rect x="${p.x-14}" y="${y}" width="30" height="32" fill="transparent"/></g>`})}
 if(r.net!==0){const side=r.net>0?-1:1,p=pos(side*48,a);h+=`<path d="M${p.x} ${p.y-68}v28m-7 -8 7 8 7-8" stroke="#d18534" stroke-width="3" fill="none"/>${t(p.x,p.y-72,'向下轉','#a56227',14)}`}
 $('rig').innerHTML=h;
}
function animate(){cancelAnimationFrame(raf);let from=angle,to=expectedAngle(),start=0;if(matchMedia('(prefers-reduced-motion: reduce)').matches){angle=to;drawScene();return}function tick(ts){if(!start)start=ts;let k=Math.min(1,(ts-start)/360);angle=from+(to-from)*(1-(1-k)**3);drawScene();if(k<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)}
function card(title,v,formula,i){return `<div class="comparison-card"><small>${title}</small><strong>${v} N·cm</strong><div class="torque-bar"><i style="width:${100*v/1500}%"></i></div><div class="torque-formula">${formula||'未掛砝碼（0 N·cm）'}</div></div>`}
function renderUI({animateAngle=true}={}){
 const r=calculate(layout),d=direction(r),p=layout[selected];$('scene-result').dataset.direction=d;$('quick-left').textContent=r.left+' N·cm';$('quick-right').textContent=r.right+' N·cm';$('scene-result').textContent=d==='balanced'?'⚖ 兩邊力矩相等，水平靜止不轉動':d==='left'?'⬇ 左側初始向下轉動':'⬇ 右側初始向下轉動';
 const weights=IDS.map(id=>`<button data-weight-btn="${id}" aria-pressed="${id===selected}"><img src="${W}" alt=""><span>砝碼 ${id.slice(1)}</span><small>${layout[id]===null?'盤內':layout[id]===0?'支點':(layout[id]<0?'左':'右')+Math.abs(layout[id])+' cm'}</small></button>`).join('');
 if(renderUI.lastWeights!==weights){const active=document.activeElement?.dataset.weightBtn;$('weights').innerHTML=weights;renderUI.lastWeights=weights;if(active)$('weights').querySelector('[data-weight-btn='+active+']')?.focus({preventScroll:true})}
 $('selected-name').textContent='砝碼 '+selected.slice(1)+'（5 N）';$('selected-position').textContent=place(p);$('position').value=p===null?0:p;
 $('comparison').innerHTML=card('左邊力矩',r.left,racks(layout).filter(q=>q.x<0).map(q=>q.force+' × '+Math.abs(q.x)).join(' ＋ '),0)+card('右邊力矩',r.right,racks(layout).filter(q=>q.x>0).map(q=>q.force+' × '+q.x).join(' ＋ '),1);
 $('meaning-title').textContent='兩個力矩同尺度（0–1500 N·cm）';$('meaning').textContent=r.net===0?'左右合力矩為零。掛在支點的砝碼有重量，但力臂為零，不產生力矩。':(r.net>0?'左':'右')+'邊力矩大 '+Math.abs(r.net)+' N·cm，從水平靜止釋放會先朝此側轉動。';
 $('coach-message').textContent=p===0?'砝碼掛在支點上，觀察左右力矩有沒有改變。':d==='balanced'?'現在平衡。試試把一個砝碼移近支點或加上一個砝碼。':'哪邊力矩較大？試著移動砝碼，讓木板重新平衡。';
 drawScene();if(animateAngle)animate();
}
function put(x){const candidate=clone(layout);candidate[selected]=x;try{validateLayout(candidate)}catch{renderUI();$('scene-result').textContent='這個掛點最多 4 個砝碼，原位置不變。';return false}layout=candidate;renderUI();return true;}
function select(id){if(!IDS.includes(id))return;selected=id;renderUI({animateAngle:false})}
function slotAt(e){const svg=$('scene'),rect=svg.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return null;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());if(p.y<40||p.y>250)return null;return Math.max(-50,Math.min(50,Math.round((p.x-PX)/U/5)*5))}
function dragStart(e){const b=e.target.closest('[data-weight-btn],[data-weight]');if(!b||e.button!==0)return;const id=b.dataset.weightBtn||b.dataset.weight;drag={id:e.pointerId,weight:id,x:e.clientX,y:e.clientY,source:b};dragMoved=false;ignoreClick=false;const root=$('stage-scene').contains(b)?$('stage-scene'):$('weights');root.setPointerCapture(e.pointerId)}
function dragMove(e){if(!drag||e.pointerId!==drag.id)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8&&!dragMoved){dragMoved=true;selected=drag.weight;cancelAnimationFrame(raf);angle=0;const ghost=document.createElement('div');ghost.className='drag-ghost';ghost.id='drag-ghost';ghost.innerHTML='<img src="'+W+'" alt="">5 N';document.body.append(ghost);document.querySelector('.visual').classList.add('drag-active')}
 if(dragMoved){const g=$('drag-ghost');g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';targetHook=slotAt(e);drawScene()}}
function dragEnd(e,commit){if(!drag||e.pointerId!==drag.id)return;const id=drag.weight,changed=dragMoved;drag=null;targetHook=null;$('drag-ghost')?.remove();document.querySelector('.visual').classList.remove('drag-active');selected=id;ignoreClick=true;
 if(commit&&changed){const x=slotAt(e),tray=$('weights').getBoundingClientRect();if(x!==null){put(x);return}if(e.clientX>=tray.left&&e.clientX<=tray.right&&e.clientY>=tray.top&&e.clientY<=tray.bottom){put(null);return}}
 renderUI();
}
for(const id of ['weights','stage-scene']){const node=$(id);node.addEventListener('pointerdown',dragStart);node.addEventListener('pointermove',dragMove);node.addEventListener('pointerup',e=>dragEnd(e,true));node.addEventListener('pointercancel',e=>dragEnd(e,false))}
$('weights').addEventListener('click',e=>{const b=e.target.closest('[data-weight-btn]');if(!b)return;if(ignoreClick&&e.detail!==0){ignoreClick=false;return}select(b.dataset.weightBtn)});
let hookTap=null;
$('stage-scene').addEventListener('pointerdown',e=>{if(!e.target.closest('[data-weight]')){ignoreClick=false;const h=e.target.closest('[data-hook]');if(e.pointerType==='touch'&&h)hookTap={id:e.pointerId,x:e.clientX,y:e.clientY,hook:Number(h.dataset.hook)}}});
$('stage-scene').addEventListener('pointerup',e=>{if(hookTap?.id===e.pointerId&&Math.hypot(e.clientX-hookTap.x,e.clientY-hookTap.y)<9){ignoreClick=true;put(hookTap.hook)}hookTap=null});
$('stage-scene').addEventListener('pointercancel',()=>{hookTap=null});
$('stage-scene').addEventListener('click',e=>{if(ignoreClick){ignoreClick=false;return}const h=e.target.closest('[data-hook]');if(h)put(Number(h.dataset.hook))});
$('position').addEventListener('input',()=>put(Number($('position').value)));
$('left').addEventListener('click',()=>put(Math.max(-50,(layout[selected]??0)-5)));$('right').addEventListener('click',()=>put(Math.min(50,(layout[selected]??0)+5)));
$('center').addEventListener('click',()=>put(0));$('return-tray').addEventListener('click',()=>put(null));
$('reset').addEventListener('click',()=>{layout=initialLayout();selected='w3';renderUI()});$('clear').addEventListener('click',()=>{layout=Object.fromEntries(IDS.map(id=>[id,null]));selected='w1';renderUI()});
$('guide-toggle').addEventListener('click',()=>{guide=!guide;$('coach').hidden=!guide;$('guide-toggle').setAttribute('aria-pressed',String(guide));$('guide-toggle').textContent='余老師引導 '+(guide?'✓':'關')});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);angle=expectedAngle();drawScene()}});
renderUI();
