import {SOL,IND,indicate} from './model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const keys=Object.keys(SOL),groups=Object.keys(IND),tests=Object.fromEntries(groups.map(k=>[k,new Set()])),last=Object.fromEntries(groups.map(k=>[k,null]));
let ind='litmus',guide=true,drag=null;
const sampleName=k=>SOL[k][0],colorless='#eaf4fb',testColor=k=>indicate({sol:k,ind}).hex;
const toolColor={litmus:'#8E5BB5',phenol:'#EAF4FB',universal:'#4FAE5A'};
const classify={acid:'酸性',neutral:'中性',base:'鹼性'};
const notes={litmus:['利用石蕊的顏色分辨酸、中、鹼。','比較哪幾支試管同色、哪支保留紫色。','把石蕊滴到鹽酸、純水和小蘇打水，看看有幾種顏色。'],phenol:['理解酚酞的變色範圍與辨識限制。','比較酸性與中性是否都無色，鹼性是否變粉紅。','滴到鹽酸和純水，再滴到小蘇打水。無色能知道是哪一種嗎？'],universal:['利用廣用指示劑比較溶液酸鹼性及強弱。','從紅、橙、綠到藍、紫，比較不同顏色與約略 pH。','依序試五種溶液，觀察顏色從酸性到鹼性怎麼變。']};
function tube(k,i){
 const name=sampleName(k);
 return '<button class="tube" data-tube="'+k+'" data-tested="false" aria-label="在'+name+'滴入目前指示劑"><svg viewBox="0 0 80 150" aria-hidden="true"><defs><linearGradient id="glass-'+i+'" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ceebe8" stop-opacity=".72"/><stop offset=".2" stop-color="#fff" stop-opacity=".1"/><stop offset=".65" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#90b9b8" stop-opacity=".4"/></linearGradient><clipPath id="tube-clip-'+i+'"><path d="M21 21H59V117A19 19 0 0 1 21 117Z"/></clipPath></defs>'+
 '<path d="M21 21V117a19 19 0 0 0 38 0V21" fill="#fff" stroke="#7eaaa7" stroke-width="2"/><g clip-path="url(#tube-clip-'+i+')"><rect class="liquid" data-liquid x="21" y="66" width="38" height="70" fill="'+colorless+'"/><ellipse cx="40" cy="66" rx="19" ry="3.3" fill="#fff" opacity=".45"/></g><path d="M21 21V117a19 19 0 0 0 38 0V21" fill="url(#glass-'+i+')" stroke="#8db7b5" stroke-width="1.8"/><ellipse cx="40" cy="21" rx="21" ry="4.5" stroke="#7ca9a6" stroke-width="1.8" fill="#faffff"/><path d="M26 29V116Q26 125 31 130" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".82"/><path d="M18 143H62" stroke="#9ebeb3" stroke-width="5" opacity=".4" stroke-linecap="round"/><path data-drop class="fall" d="M40 5q-6 8 0 12q6-4 0-12z" fill="#8e5bb5"/></svg>'+
 '<span class="tube-label">'+name+'</span><span class="tube-color" data-color>未滴入</span></button>';
}
function build(){
 $('#rack').innerHTML=keys.map(tube).join('');
 for(const b of $$('[data-tube]')){
   let tap=null,handledTouch=-Infinity;
   b.addEventListener('pointerdown',e=>{
     if(e.pointerType!=='touch'&&e.pointerType!=='pen'||!e.isPrimary||e.button!==0)return;
     tap={id:e.pointerId,x:e.clientX,y:e.clientY};
   });
   b.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap=null;});
   b.addEventListener('pointercancel',e=>{if(tap?.id===e.pointerId)tap=null;});
   b.addEventListener('pointerup',e=>{
     if(tap?.id!==e.pointerId)return;
     const start=tap;tap=null;
     if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||hit(e)!==b)return;
     // A real touch tap must work even right after releasing a captured drag.
     handledTouch=performance.now();apply(b.dataset.tube);
   });
   b.addEventListener('click',e=>{
     // Keep mouse and keyboard activation, but don't repeat a touch tap's drop.
     if(e.detail!==0&&(e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents||
       (!e.pointerType&&performance.now()-handledTouch<700)))return;
     apply(b.dataset.tube);
   });
 }
 render();
}
function copy(){const n=notes[ind];$('#purpose').textContent=n[0];$('#focus').textContent=n[1];$('#coach-message').textContent=n[2];$('#tool-label').textContent=IND[ind]+'滴管';$$('[data-dropper-liquid]').forEach(e=>e.setAttribute('fill',toolColor[ind]));}
function render(){
 const yielded=tests[ind];copy();$$('[data-ind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ind===ind)));$('#tested-count').textContent='已觀察 '+yielded.size+'／5';$('#fresh-note').textContent=IND[ind]+' 專用試管組・每種指示劑都用新溶液，不混合。';
 for(const b of $$('[data-tube]')){const k=b.dataset.tube,yes=yielded.has(k),r=indicate({sol:k,ind});b.dataset.tested=String(yes);b.dataset.hex=yes?r.hex:colorless;b.setAttribute('aria-label',sampleName(k)+(yes?'，已觀察：'+r.color:'，點按滴入'+IND[ind]));b.querySelector('[data-liquid]').setAttribute('fill',yes?r.hex:colorless);b.querySelector('[data-drop]').setAttribute('fill',toolColor[ind]);b.querySelector('[data-color]').textContent=yes?r.color:'未滴入';}
 const current=last[ind],res=current?indicate({sol:current,ind}):null;
 $('#summary').innerHTML='<strong>'+IND[ind]+'・'+(res?res.color:'尚未滴入')+'</strong>'+(res?res.name+' '+(ind==='universal'?'約 pH '+res.ph:'已顯示實驗顏色'):'先拖滴管或點任一試管開始。');
 $('#results').innerHTML=keys.map(k=>{const r=indicate({sol:k,ind}),yes=yielded.has(k),desc=yes?(ind==='universal'?r.color+'・約 pH '+r.ph:ind==='phenol'&&r.kind!=='base'?r.color+'（酸／中性待區分）':r.color):'尚未觀察';return '<div class="result" data-tested="'+yes+'"><span>'+r.name+'</span><i class="swatch" style="background:'+(yes?r.hex:'#fff')+'" aria-hidden="true"></i><b>'+desc+'</b></div>';}).join('');
 const ref=ind==='litmus'? [['稀鹽酸','酸','hcl'],['純水','中','water'],['氫氧化鈉','鹼','naoh']]:ind==='phenol'?[['酸／中性','無色','water'],['弱鹼','淡粉紅','soda'],['較強鹼','紅粉色','naoh']]:keys.map(k=>[sampleName(k),'約 pH '+SOL[k][1],k]);
 $('#reference').dataset.ind=ind;$('#reference').innerHTML=ref.map(([name,label,k])=>'<span><i style="background:'+testColor(k)+'"></i>'+label+'<small>'+name+'</small></span>').join('');
 $('#reference-note').textContent=ind==='litmus'?'模型中酸性呈紅色、中性紫色、鹼性藍色；實際變色有範圍。':ind==='phenol'?'無色可能酸性或中性，粉紅表示已達酚酞變色的鹼性範圍。顏色不是精密 pH 計。':'廣用指示劑可估計 pH，而非精確量測；此為常見溶液近似值。';
 $('#meaning-text').textContent=!res?'選一支試管滴入'+IND[ind]+'，再比較另一支。':ind==='phenol'&&res.kind!=='base'?'這支呈無色，但無色不能分辨酸性和中性。'+(yielded.has('hcl')&&yielded.has('water')?'稀鹽酸和純水的顏色相同，就是這項限制。':'試試稀鹽酸與純水對照。'):ind==='phenol'?'這支變成'+res.color+'，顯示已進入酚酞變色的鹼性範圍。':ind==='litmus'?'石蕊在'+res.name+'呈'+res.color+'。把酸性、中性與鹼性試管並排看，找出顏色規律。':'這支溶液呈'+res.color+'，模型約 pH '+res.ph+'。由紅橙到藍紫能比較酸鹼性及強弱，不能當精密讀值。';
}
const pending=new Map();
function stopDrop(k){
 const p=pending.get(k);if(!p)return;clearTimeout(p.timer);if(p.contact)p.drop.removeEventListener('animationend',p.contact);
 p.drop.classList.remove('falling','static','arrived');pending.delete(k);
}
function clearDrops(){for(const k of [...pending.keys()])stopDrop(k);}
function record(k,group){if(ind!==group)return;tests[group].add(k);last[group]=k;render();}
function apply(k){
 if(!SOL[k]||pending.has(k))return;
 const d=$('[data-tube="'+k+'"] [data-drop]'),group=ind,p={drop:d,contact:null,timer:0};pending.set(k,p);
 d.classList.remove('falling','static','arrived');void d.getBoundingClientRect();
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){
   // Respect reduced motion: give immediate feedback without waiting for animation.
   record(k,group);d.classList.add('falling','static');p.timer=setTimeout(()=>stopDrop(k),220);return;
 }
 // Keep the initial liquid until the visible droplet reaches its meniscus.
 // The foreground drop starts at y=5–17; a 49-unit fall ends exactly at y=66.
 p.contact=()=>{
   if(pending.get(k)!==p||ind!==group)return;
   d.classList.remove('falling');d.classList.add('arrived');
   record(k,group);p.timer=setTimeout(()=>stopDrop(k),220);
 };
 d.addEventListener('animationend',p.contact,{once:true});d.classList.add('falling');
}
const tool=$('#dropper');
function hit(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#rack [data-tube]');}
function clearDrag(){if(!drag)return;drag.ghost?.remove();$$('.tube.over').forEach(b=>b.classList.remove('over'));drag=null;}
tool.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;e.preventDefault();tool.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,ghost:null,moved:false};});
tool.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;drag.moved=true;if(!drag.ghost){const g=document.createElement('div');g.className='drag-ghost';g.setAttribute('aria-hidden','true');g.append(tool.querySelector('svg').cloneNode(true));document.body.append(g);drag.ghost=g;}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';const target=hit(e);$$('[data-tube]').forEach(b=>b.classList.toggle('over',b===target));});
tool.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const target=drag.moved?hit(e):null;clearDrag();if(tool.hasPointerCapture(e.pointerId))tool.releasePointerCapture(e.pointerId);if(target)apply(target.dataset.tube);});
for(const ev of ['pointercancel','lostpointercapture'])tool.addEventListener(ev,e=>{if(drag?.id===e.pointerId)clearDrag();});
tool.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('[data-tube]').focus();}});
$$('[data-ind]').forEach(b=>b.onclick=()=>{if(ind===b.dataset.ind)return;clearDrag();clearDrops();ind=b.dataset.ind;render();});$('#reset').onclick=()=>{clearDrag();clearDrops();tests[ind].clear();last[ind]=null;render();};$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));};
build();
