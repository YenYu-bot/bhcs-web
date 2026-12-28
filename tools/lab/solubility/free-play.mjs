import {calculate,INITIAL} from '../../solubility-desk/model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],fmt=v=>v>1e-8&&Math.round(v*10)===0?'＜0.1':String(Math.round(v*10)/10);
let current={...INITIAL},reference={...INITIAL},guide=true,drag=null,skipClickUntil=0;
const limits={solute:[0,150],water:[50,300],temperature:[0,80]},clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const phase=r=>r.solid>1e-8?'飽和・有結晶':r.saturated?'剛好飽和・無結晶':'未飽和';
const mix=(a,b,k)=>Math.round(a+(b-a)*k);
function cup(key,s){
 const r=calculate(s),ratio=Math.min(1,r.concentration/38),color='rgb('+[[200,132],[224,112],[250,211]].map(([a,b])=>mix(a,b,ratio)).join(',')+')',waterH=s.water/300*118,top=141-waterH,count=Math.ceil(r.solid/5-1e-10),th=132-s.temperature/80*90;
 const crystals=Array.from({length:count},(_,i)=>{
  const mass=Math.min(5,Math.max(0,r.solid-i*5)),cols=Math.min(10,count-Math.floor(i/10)*10),x=91+(i%10-(cols-1)/2)*12.5,y=136-Math.floor(i/10)*10-(i%2)*1.5,sz=4.2+2.1*Math.sqrt(mass/5);
  return `<path data-crystal data-mass="${mass}" d="M${x} ${y-sz}L${x+sz} ${y}L${x} ${y+sz}L${x-sz} ${y}Z" fill="#f3eafe" stroke="#553b97" stroke-width="1.2"/>`;
 }).join('');
 return `<article class="beaker" data-cup="${key}" data-solid="${r.solid}" data-dissolved="${r.dissolved}" data-water="${s.water}" data-concentration="${r.concentration}" data-solute="${s.solute}" data-temp="${s.temperature}"><h3>${key==='ref'?'A 參考杯':'B 操作杯'}</h3>
 <svg viewBox="0 0 192 155" role="img" aria-label="${key==='ref'?'參考':'操作'}杯的液面、溫度計與杯底結晶">
 <defs><linearGradient id="glass-${key}"><stop stop-color="#fff" stop-opacity=".75"/><stop offset=".12" stop-color="#fff" stop-opacity=".12"/><stop offset=".84" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient></defs>
 <rect x="12" y="12" width="158" height="134" rx="10" fill="#f6f0ff" stroke="#c4b4df" stroke-width="1.7"/>
 <rect data-liquid x="15" y="${top}" width="152" height="${waterH}" rx="3" fill="${color}"/>
 <path d="M15 ${top}Q54 ${top+3} 90 ${top}T167 ${top}" stroke="#fff" stroke-width="2" fill="none"/>
 <g>${r.solid>0?`<path d="M${91-Math.min(72,14+r.solid*.8)} 140 Q91 ${140-Math.min(58,7+r.solid*.65)} ${91+Math.min(72,14+r.solid*.8)} 140Z" fill="#e6d6fa" stroke="#a68aca" stroke-width="1.2"/>`:''}${crystals}</g><rect x="13" y="13" width="156" height="131" rx="9" fill="url(#glass-${key})" pointer-events="none"/>
 <path d="M8 14H174M85 40H99M85 70H99M85 100H99" opacity=".7" stroke="#a99bc2" stroke-linecap="round" stroke-width="1.7"/>
 <rect x="148" y="28" width="9" height="105" rx="4.5" stroke="#987dba" fill="#fff"/><rect data-temp-column x="150" y="${th}" width="5" height="${132-th}" rx="2.5" fill="#d85e6c"/><circle cx="152.5" cy="134" r="6" stroke="#b36c91" fill="#d85e6c"/>
 <text x="93" y="8" text-anchor="middle" font-size="10" fill="#6b4fa0">水量示意</text></svg>
 <div class="cup-label">${fmt(s.temperature)}°C・水 ${fmt(s.water)} g・A ${fmt(s.solute)} g</div><div class="cup-state">${phase(r)}</div><div class="cup-masses"><span>已溶解<b>${fmt(r.dissolved)} g</b></span><span>杯底結晶<b>${fmt(r.solid)} g</b></span></div></article>`;
}
function graph(r){
 const x=t=>36+t/80*260,y=v=>166-v/60*140;
 $('#graph').innerHTML=`<rect x="7" y="5" width="306" height="190" rx="12" fill="#faf6ff" stroke="#e4d7f2"/>
 ${[0,20,40,60].map(v=>`<path d="M36 ${y(v)}H296" stroke="#eadff9"/><text x="29" y="${y(v)+4}" text-anchor="end" fill="#75658a" font-size="11">${v}</text>`).join('')}
 ${[0,20,40,60,80].map(t=>`<text x="${x(t)}" y="182" text-anchor="middle" fill="#75658a" font-size="11">${t}</text>`).join('')}
 <text x="41" y="18" fill="#6e519d" font-size="11">g／100 g 水</text><text x="293" y="192" text-anchor="end" font-size="10" fill="#75658a">°C</text><path d="M${x(0)} ${y(20)}L${x(80)} ${y(60)}" stroke="#9876ca" stroke-width="3" fill="none"/>
 <circle cx="${x(reference.temperature)}" cy="${y(calculate(reference).solubility)}" r="6" fill="#dfcaff" stroke="#8e72b8" stroke-width="2"/><circle cx="${x(current.temperature)}" cy="${y(r.solubility)}" r="4.5" fill="#6947ae" stroke="#fff" stroke-width="1.2"/>`;
}
function render(){
 const a=calculate(reference),b=calculate(current);
 $('#beakers').innerHTML=cup('ref',reference)+cup('active',current);
 for(const k of Object.keys(limits)){const unit=k==='temperature'?'°C':' g';$('#'+k).value=current[k];$('#'+k+'-value').textContent=fmt(current[k])+unit;}
 $$('[data-set]').forEach(v=>v.setAttribute('aria-pressed',String(+v.dataset.value===current[v.dataset.set])));
 $$('[data-tool]').forEach(v=>v.disabled=current[v.dataset.tool]>=limits[v.dataset.tool][1]);
 $('#coach-message').textContent=b.solid>0?'杯底還有結晶。試升溫或加水，看它會不會消失。':b.saturated?'看起來沒有結晶，卻正好飽和。試再加一匙。':'還能溶更多 A。試加一匙，再降溫看看。';
 $('#state-summary').innerHTML=`<strong>${phase(b)}</strong>操作杯最多可溶 ${fmt(b.capacity)} g A，實際溶解 ${fmt(b.dissolved)} g。`;
 const metrics=[['溶解度',a.solubility,b.solubility,' g/100g'],['最多可溶',a.capacity,b.capacity,' g'],['已溶解',a.dissolved,b.dissolved,' g'],['未溶固體',a.solid,b.solid,' g'],['重量濃度',a.concentration,b.concentration,'%'],['總質量',a.total,b.total,' g']];
 $('#comparison').innerHTML='<div class="compare-row"><span>比較項目</span><b>A 參考</b><b>B 操作</b></div>'+metrics.map(([name,l,r,unit])=>`<div class="compare-row"><span>${name}</span><span>${fmt(l)}${unit}</span><b>${fmt(r)}${unit}</b></div>`).join('');
 const changed=Object.keys(limits).filter(k=>current[k]!==reference[k]);let meaning='';
 if(changed.length===0)meaning='兩杯條件相同。先只升高操作杯的溫度，看結晶是否消失，溶質 A 的總量有沒有改變。';
 else if(changed.length>1)meaning='目前同時改了多個條件。想知道哪一項造成差異，可把操作杯設成參考，再只改一個條件比較。';
 else if(changed[0]==='temperature'){
  const hotter=current.temperature>reference.temperature;
  meaning=hotter?'升溫使本模型 A 的溶解度上升；杯底結晶由 '+fmt(a.solid)+' g 變為 '+fmt(b.solid)+' g，但 A 總量完全不變。沒有結晶，也可能剛好飽和。':'降溫使本模型 A 的溶解度降低；原本溶解的 A 若超過新上限，就會析出。觀察兩杯結晶與容量的變化。';
 }else if(changed[0]==='water'){
  meaning=current.water>reference.water?(a.saturated&&b.saturated?'加水後可以再溶一些結晶，但兩杯仍飽和；同溫時濃度相同，並非加水就一定變稀。':b.saturated?'這杯達到飽和，濃度受同溫的溶解度限制。':'加水增加能溶解的上限；結晶溶完後繼續加水，溶液會變稀。'):'減少水量使可溶上限降低。當 A 超過可溶上限時，部分溶質會成為杯底結晶。';
 }else meaning=current.solute>reference.solute&&b.solid>0?'超過可溶上限的 A 留在杯底，不算進溶液濃度。繼續加 A，飽和溶液的濃度不再增加。':'只改 A 的總量。未飽和時 A 可以溶解；達飽和後，再多的 A 則留在杯底。';
 $('#meaning-text').textContent=meaning;
 graph(b);
}
function set(k,value){if(!limits[k])return;current[k]=clamp(Math.round(value),...limits[k]);render();}
for(const k of Object.keys(limits))$('#'+k).oninput=e=>set(k,+e.target.value);
$$('[data-set]').forEach(b=>b.onclick=()=>set(b.dataset.set,+b.dataset.value));
$('#reference').onclick=()=>{reference={...current};render();};
$('#reset').onclick=()=>{current={...INITIAL};reference={...INITIAL};render();};
$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';};
const add=k=>set(k,current[k]+(k==='solute'?10:20));
function overCup(e){const b=$('[data-cup=active]').getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;}
function cleanup(){drag?.ghost?.remove();$('[data-cup=active]')?.classList.remove('drag-over');drag=null;}
for(const tool of $$('[data-tool]')){
 tool.addEventListener('pointerdown',e=>{if(drag||tool.disabled||e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,k:tool.dataset.tool,ghost:null};tool.setPointerCapture(e.pointerId);});
 tool.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){const g=document.createElement('div');g.className='drag-ghost';g.textContent=tool.textContent.trim();document.body.append(g);drag.ghost=g;}if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';$('[data-cup=active]').classList.toggle('drag-over',overCup(e));}});
 tool.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const moved=!!drag.ghost,hit=moved&&overCup(e),k=drag.k;cleanup();if(moved){skipClickUntil=performance.now()+350;if(hit)add(k);}});
 tool.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){skipClickUntil=performance.now()+350;cleanup();}});
 tool.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cleanup();});
 tool.onclick=e=>{if(performance.now()<skipClickUntil&&e.detail!==0)return;add(tool.dataset.tool);};
}
render();
