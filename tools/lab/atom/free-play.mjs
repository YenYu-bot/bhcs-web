import {calculate,ATOM_ELEMENTS} from '../../../scripts/science/models.mjs';
const $=q=>document.querySelector(q), names={p:'質子',n:'中子',e:'電子'},limits={p:[1,20],n:[0,24],e:[0,20]},sign={p:'+',n:'0',e:'−'};
const presets={C:{p:6,n:6,e:6},O:{p:8,n:8,e:8},Na:{p:11,n:12,e:11},Cl:{p:17,n:18,e:17}};
let A={...presets.C},B={p:6,n:8,e:6},guide=true,drag=null;
const result=s=>calculate('atom-builder',s);
const charge=r=>r.charge===0?'0':(r.charge>0?'+':'−')+Math.abs(r.charge);
const type=r=>r.kind==='neutral'?'電中性原子':r.kind==='cation'?'陽離子':'陰離子';
const nuclei=[];for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){const x=13*(a+b/2),y=13*Math.sqrt(3)/2*b;nuclei.push({x,y,d:x*x+y*y})}nuclei.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);
const radii=[72,97,122,143];
function particle(k,x,y,id,side,can){
 const rad=k==='e'?7:6.1,stroke=k==='p'?'#9d3c33':k==='n'?'#587180':'#176b9f';
 return '<g data-particle="'+k+'" data-index="'+id+'" '+(can?'data-removable="true"':'')+'><circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="url(#'+side+'-'+k+')" stroke="'+stroke+'" stroke-width=".7"/><text x="'+x+'" y="'+(y+2.6)+'" font-size="8" text-anchor="middle" fill="'+(k==='n'?'#293f50':'white')+'" font-weight="900" pointer-events="none">'+sign[k]+'</text>'+(can?'<circle cx="'+x+'" cy="'+y+'" r="'+(rad+3)+'" fill="transparent"/>':'')+'</g>';
}
function diagram(s,r,side){
 const parts=[];for(let i=0;i<Math.max(s.p,s.n);i++){if(i<s.p)parts.push('p');if(i<s.n)parts.push('n')}
 const defs=[['p','#ffb2a0','#c85144'],['n','#e1e8ec','#7c909e'],['e','#a2e4fb','#2783b5']].map(([k,hi,lo])=>'<radialGradient id="'+side+'-'+k+'" cx=".3" cy=".25" r=".8"><stop stop-color="'+hi+'"/><stop offset="1" stop-color="'+lo+'"/></radialGradient>').join('');
 let rings=(r.shells.length?r.shells:[0]).map((n,i)=>'<circle cx="160" cy="160" r="'+radii[i]+'" fill="none" stroke="#9ebecb" stroke-dasharray="3 4" data-shell="'+(i+1)+'" data-count="'+n+'"/>').join('');
 let e=0;r.shells.forEach((n,i)=>{for(let j=0;j<n;j++){const th=-Math.PI/2+2*Math.PI*j/n+i*.22;rings+=particle('e',160+radii[i]*Math.cos(th),160+radii[i]*Math.sin(th),e++,side,side==='B')}});
 return '<svg viewBox="0 0 320 320" data-side="'+side+'" role="img" aria-label="'+r.name+'的原子模型，質子 '+s.p+' 中子 '+s.n+' 電子 '+s.e+'"><defs>'+defs+'<radialGradient id="'+side+'-glow"><stop stop-color="#fff3de"/><stop offset="1" stop-color="#f8deaf" stop-opacity=".15"/></radialGradient></defs>'+rings+'<circle cx="160" cy="160" r="55" fill="url(#'+side+'-glow)" stroke="#dda96d" stroke-dasharray="3 4" data-nucleus=""/>'+parts.map((k,i)=>particle(k,160+nuclei[i].x,160+nuclei[i].y,i,side,side==='B')).join('')+'</svg>';
}
function identity(s,r){return '<div class="atom-identity"><div class="notation"><span class="num"><span>'+r.A+'</span><span>'+s.p+'</span></span><span class="symbol">'+r.symbol+'</span><span class="charge">'+(r.charge===0?'':charge(r))+'</span></div><div><strong>'+r.name+'・'+type(r)+'</strong><small>'+r.symbol+'-'+r.A+' · '+(r.isotope==='unusual'?'非常見中子數':r.isotope==='most'?'最常見中子數':'同位素')+'</small></div></div>'}
function focusKey(){return document.activeElement?.dataset.control||null}
function render(){
 const focus=focusKey(),a=result(A),b=result(B);
 for(const [side,s,r] of [['A',A,a],['B',B,b]]){const card=$('.atom-card[data-side='+side+']');card.querySelector('.atom-content').innerHTML=identity(s,r)+diagram(s,r,side)+'<div class="shell-label">電子層：'+(r.shells.join(' / ')||'無電子')+'</div>'}
 $('#particle-controls').innerHTML=Object.entries(names).map(([k,name])=>'<div class="particle-control"><strong><i class="part '+k+'">'+sign[k]+'</i>'+name+'<b data-value="'+k+'">'+B[k]+'</b></strong><div class="actions"><button data-control="minus-'+k+'" data-key="'+k+'" data-delta="-1" aria-label="減少'+name+'" '+(B[k]===limits[k][0]?'disabled':'')+'>−</button><button class="add" data-control="plus-'+k+'" data-key="'+k+'" data-delta="1" aria-label="增加'+name+'" '+(B[k]===limits[k][1]?'disabled':'')+'>＋<span class="add-label">'+name+'</span></button></div></div>').join('');
 const rows=[['質子數',A.p,B.p],['中子數',A.n,B.n],['電子數',A.e,B.e],['元素',a.symbol,b.symbol],['質量數',a.A,b.A],['電荷',charge(a),charge(b)]];
 $('#compare').innerHTML='<div class="compare-row head-row"><span></span><span>A・參考</span><span>B・操作</span></div>'+rows.map(([label,v1,v2],i)=>'<div class="compare-row" data-row="'+i+'" data-changed="'+(v1!==v2)+'"><span>'+label+'</span><b>'+v1+'</b><b>'+v2+'</b></div>').join('');
 const sameP=A.p===B.p,sameN=A.n===B.n,sameE=A.e===B.e;
 const text=!sameP?'質子數改變：元素不同。':!sameN&&sameE?'質子數相同，只有中子數不同：同一元素的不同同位素。':sameN&&!sameE?'質子、中子都相同，只有電子數不同：同一元素的電荷改變。':sameN&&sameE?'三種粒子一樣多：A 與 B 相同。':'元素相同；中子與電子數都改變了，可分開觀察質量數和電荷。';
 $('#meaning').innerHTML='<strong>'+text+'</strong><p>質量數＝質子＋中子；電荷＝質子−電子。</p>'+((Math.abs(b.charge)>3||b.isotope==='unusual')?'<p class="warning">B 是數量模型的特殊組合，不表示它在自然界穩定存在。</p>':'');
 $('#coach-message').textContent=sameP&&sameN&&sameE?'先只加一個中子，看看元素會不會變。':text+' 可把 B 設為 A，再只調整一種粒子。';
 if(focus){const el=$('[data-control="'+focus+'"]');if(el&&!el.disabled)el.focus({preventScroll:true})}
}
function clear(){if(!drag)return;drag.ghost?.remove();drag.svg?.removeAttribute('data-drag');drag=null}
function adjust(k,d){clear();const v=Math.max(limits[k][0],Math.min(limits[k][1],B[k]+d));if(v!==B[k]){B[k]=v;render()}}
$('#particle-controls').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(!b||b.disabled)return;if(e.detail===0||b.dataset.delta==='-1')adjust(b.dataset.key,+b.dataset.delta)});
function start(e,el,k,delta){if(drag||e.button!==0)return;const svg=$('svg[data-side=B]');drag={el,k,delta,svg,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};el.setPointerCapture(e.pointerId)}
$('#particle-controls').addEventListener('pointerdown',e=>{const b=e.target.closest('.add');if(b&&!b.disabled)start(e,b,b.dataset.key,1)});
$('#atom-scenes').addEventListener('pointerdown',e=>{const node=e.target.closest('[data-removable]');if(node)start(e,node,node.dataset.particle,-1)});
document.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>8){d.moved=true;d.ghost=document.createElement('i');d.ghost.className='part ghost '+d.k;d.ghost.textContent=sign[d.k];document.body.append(d.ghost);d.svg.dataset.drag='true'}if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px'}});
document.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag,pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(d.svg.getScreenCTM().inverse()),r=Math.hypot(pt.x-160,pt.y-160),inScene=pt.x>=0&&pt.x<=320&&pt.y>=0&&pt.y<=320;
 const apply=d.delta===1?(!d.moved||(d.k==='e'?r>=55&&r<=155:r<=55)):d.moved&&!inScene;
 clear();if(apply)adjust(d.k,d.delta)});
document.addEventListener('pointercancel',clear);document.addEventListener('lostpointercapture',clear);
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{clear();B={...presets[b.dataset.preset]};render()}));
$('#pin').addEventListener('click',()=>{clear();A={...B};render()});$('#copy').addEventListener('click',()=>{clear();B={...A};render()});$('#reset').addEventListener('click',()=>{clear();A={...presets.C};B={p:6,n:8,e:6};render()});
$('#guide-toggle').addEventListener('click',()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導'});
render();
