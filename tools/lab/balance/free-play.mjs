import { RX, balance } from './model.mjs';
const $=q=>document.querySelector(q), keys=['a','b','c','d'];
const palette={H:['#fff','#b6c1d1',10,'#35465a'],O:['#ff927a','#b9352a',15,'#fff'],N:['#a6c9ff','#315fb1',15,'#fff'],C:['#8a94a1','#343f4c',16,'#fff']};
const shapes={'H₂':[['H',-8,0],['H',8,0]],'O₂':[['O',-12,0],['O',12,0]],'N₂':[['N',-12,0],['N',12,0]],'H₂O':[['H',-15,10],['H',15,10],['O',0,-3]],'NH₃':[['H',-16,-4],['H',16,-4],['N',0,0],['H',0,15]],'CH₄':[['H',0,-16],['H',-17,6],['H',17,6],['C',0,0],['H',6,15]],'CO₂':[['O',-24,0],['O',24,0],['C',0,0]]};
const names={H:'氫',O:'氧',N:'氮',C:'碳'};
let rx='water',coefs=[1,1,1,1],guide=true,svgId=0,drag=null;
function molecule(f){
 const id='m'+(++svgId),defs=Object.entries(palette).map(([k,[hi,lo]])=>'<radialGradient id="'+id+k+'" cx=".3" cy=".25" r=".8"><stop stop-color="white"/><stop offset=".25" stop-color="'+hi+'"/><stop offset="1" stop-color="'+lo+'"/></radialGradient>').join('');
 const atoms=shapes[f].map(([k,x,y])=>{const [, ,r,ink]=palette[k];return '<g data-atom="'+k+'"><circle cx="'+(x+42)+'" cy="'+(y+28)+'" r="'+r+'" fill="url(#'+id+k+')" stroke="#63758a" stroke-width=".75"/><text x="'+(x+42)+'" y="'+(y+31)+'" fill="'+ink+'" font-size="10" font-weight="800" text-anchor="middle">'+k+'</text></g>'}).join('');
 return '<svg viewBox="0 0 84 58" aria-hidden="true"><defs>'+defs+'</defs>'+atoms+'</svg>';
}
function current(){return balance({rx,...Object.fromEntries(keys.map((k,i)=>[k,coefs[i]]))})}
function clearDrag(){if(!drag)return;drag.ghost?.remove();drag.group.removeAttribute('data-drag');drag=null}
function change(i,delta){clearDrag();const n=Math.max(1,Math.min(6,coefs[i]+delta));if(n===coefs[i])return;coefs[i]=n;render();}
// Keep keyboard focus on the same semantic control after DOM refresh.
function focusKey(){const e=document.activeElement;return e?.dataset.control||null}
function render(){
 const focus=focusKey(),r=current(),nL=r.R.left.length,all=[...r.R.left,...r.R.right];
 $('#equation').innerHTML=all.map(([f],i)=>(i===nL?' → ':i?' ＋ ':'')+'<span class="coef">'+(coefs[i]===1?'':coefs[i])+'</span>'+f).join('');
 $('#molecule-trays').innerHTML=['left','right'].map(side=>{
  const sl=side==='left',offset=sl?0:nL,terms=sl?r.R.left:r.R.right;
  return '<section class="side" data-side="'+side+'"><h3>'+(sl?'反應物・左':'生成物・右')+'</h3>'+terms.map(([f],j)=>{
   const i=offset+j,n=coefs[i],atoms=Object.entries(terms[j][1]).map(([k,v])=>k+'×'+v).join(' ');
   const mols=Array.from({length:n},(_,k)=>'<button type="button" class="mol-token" data-index="'+i+'" data-delta="-1" data-control="mol-'+i+'-'+k+'" aria-label="移除一個 '+f+'" '+(n===1?'disabled':'')+'>'+molecule(f)+'</button>').join('');
   return '<div class="molecule-group" data-group="'+i+'"><div class="mol-title"><span>'+n+' '+f+'</span><small>每分子 '+atoms+'</small></div><div class="molecule-bin" data-bin="'+i+'">'+mols+'</div><div class="mol-control"><button data-index="'+i+'" data-delta="-1" data-control="minus-'+i+'" '+(n===1?'disabled':'')+' aria-label="減少 '+f+'">−</button><button class="add-mol" data-index="'+i+'" data-delta="1" data-control="plus-'+i+'" '+(n===6?'disabled':'')+' aria-label="增加 '+f+'">'+molecule(f)+'＋分子</button></div></div>';
  }).join('')+'</section>';
 }).join('');
 const state=r.simplest?'simplest':r.balanced?'scaled':'not-balanced';
 $('#quick-check').innerHTML=r.elements.map(k=>'<span data-match="'+(r.left[k]===r.right[k])+'">'+k+' '+r.left[k]+' '+(r.left[k]===r.right[k]?'＝':'≠')+' '+r.right[k]+'</span>').join('');

 $('#balance-status').innerHTML='<div class="status" data-state="'+state+'">'+(r.simplest?'✓ 原子全數配對・最簡整數比':r.balanced?'✓ 原子全數配對・還可以約分':'還有原子沒有配對')+'</div>';
 $('#atom-counts').innerHTML=r.elements.map(k=>{
  const l=r.left[k],rt=r.right[k],m=Math.min(l,rt),ok=l===rt;
  const row=(label,count,side)=>'<div class="atom-row" data-side="'+side+'" data-count="'+count+'"><span>'+label+'</span><div class="dots">'+Array.from({length:count},(_,i)=>'<i class="dot '+k+(i>=m?' extra':'')+'" aria-hidden="true"></i>').join('')+'</div><b>'+count+'</b></div>';
  return '<section class="atom-panel" data-element="'+k+'" data-match="'+ok+'"><h3>'+names[k]+' '+k+' 原子 <span>'+(ok?'✓ 相等':l>rt?'左多 '+(l-rt):'右多 '+(rt-l))+'</span></h3>'+row('左',l,'left')+row('右',rt,'right')+'</section>';
 }).join('')+'<p class="hint-label">橘框是找不到對應原子的部分。</p>';
 $('#coach-message').textContent=r.simplest?'兩邊每種原子都一一對上！換個反應試試。':r.balanced?'每種原子都相等了。試試把所有係數同比縮小。':rx==='water'?'先數氧原子，再調整水分子的個數，看看氫原子會怎麼變。':rx==='ammonia'?'先讓氮原子一樣多，再調整氫氣。':'先配對碳，再配對氫，最後調整氧氣。';
 if(focus){const next=document.querySelector('[data-control="'+focus+'"]');if(next&&!next.disabled)next.focus({preventScroll:true})}
}
$('#molecule-trays').addEventListener('click',e=>{const b=e.target.closest('button[data-index]');if(!b||b.disabled)return;if(e.detail===0||!b.matches('.add-mol,.mol-token'))change(+b.dataset.index,+b.dataset.delta)});
$('#molecule-trays').addEventListener('pointerdown',e=>{
 const b=e.target.closest('.add-mol,.mol-token');if(!b||b.disabled||e.button!==0||drag)return;
 const group=b.closest('[data-group]');drag={b,group,i:+b.dataset.index,delta:+b.dataset.delta,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
 b.setPointerCapture(e.pointerId);
});
$('#molecule-trays').addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){drag.moved=true;drag.ghost=document.createElement('div');drag.ghost.className='ghost';drag.ghost.innerHTML=drag.b.querySelector('svg').outerHTML;document.body.append(drag.ghost);drag.group.dataset.drag='true'}
 if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px'}
});
$('#molecule-trays').addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,hit=document.elementFromPoint(e.clientX,e.clientY),inside=hit?.closest('[data-bin="'+d.i+'"]');
 const apply=!d.moved||(d.delta===1?!!inside:!d.group.contains(hit));
 clearDrag();if(apply)change(d.i,d.delta);
});
$('#molecule-trays').addEventListener('pointercancel',clearDrag);
$('#molecule-trays').addEventListener('lostpointercapture',clearDrag);
document.querySelectorAll('[data-rx]').forEach(b=>b.addEventListener('click',()=>{clearDrag();rx=b.dataset.rx;coefs=[1,1,1,1];document.querySelectorAll('[data-rx]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));
$('#reset').addEventListener('click',()=>{clearDrag();coefs=[1,1,1,1];render()});
$('#guide-toggle').addEventListener('click',()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導'});
render();
