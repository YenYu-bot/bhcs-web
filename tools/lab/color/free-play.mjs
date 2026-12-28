import {color,OBJECT,LIGHT} from './model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const fresh=()=>({r:true,g:false,b:false,c:false,m:false,y:false,object:'apple',light:'white'});
let state=fresh(),mode='light',guide=true,drag=null;
const names={r:'紅光',g:'綠光',b:'藍光',c:'青',m:'洋紅',y:'黃'};
const colors={r:'#E8352B',g:'#2EB24A',b:'#2B55E8',c:'#2ED3E0',m:'#E033C8',y:'#F5E02E'};
const centers=[[132,113],[248,113],[190,203]];
const notes={
 light:['色光相加','開關三盞彩色燈','比較紅、綠、藍色光重疊後的顏色。','兩束與三束光的交集，越加越亮。','開啟紅光和綠光，看看圓形交疊處；再打開藍光。'],
 pigment:['顏料相減','拖顏料管／點按','比較青、洋紅、黃顏料的疊色。','兩種顏料與三種疊合時，紙上反射的顏色。','拖青色顏料到白紙，再疊黃色；點顏料管可擦掉。'],
 object:['物體顏色','選擇照射光','理解光源與物體反射色的關係。','同樣的色光照紅蘋果、綠葉、白紙會有何不同。','先用白光照三種物體，再換紅光與藍光，觀察哪些變暗。']
};
function keys(){return mode==='light'?['r','g','b']:['c','m','y'];}
function mixResult(mask){const k=keys();const overrides=Object.fromEntries(k.map((v,i)=>[v,!!(mask&(1<<i))]));return color({...state,...overrides})[mode==='light'?'light':'pigment'];}
const activeMask=()=>keys().reduce((n,k,i)=>n+(state[k]?(1<<i):0),0);
function torch(k){return '<svg viewBox="0 0 80 58" aria-hidden="true"><path d="M15 19H47L65 8V48L47 36H15Q8 36 8 29V26Q8 19 15 19" fill="#435574" stroke="#263a5d" stroke-width="2"/><path d="M20 22H44V33H20Z" fill="#647997"/><ellipse cx="66" cy="28" rx="8" ry="20" fill="'+colors[k]+'" stroke="#fff" stroke-width="2"/><rect x="24" y="15" width="14" height="7" rx="3" fill="'+colors[k]+'"/></svg>';}
function tube(k){return '<svg viewBox="0 0 80 58" aria-hidden="true"><path d="M13 11H53L64 18V40L53 47H13Z" fill="#eef0f8" stroke="#687996" stroke-width="2"/><path d="M19 13H51V45H19Z" fill="'+colors[k]+'"/><path d="M12 10V48" stroke="#334b68" stroke-width="3" stroke-linecap="round"/><rect x="64" y="19" width="11" height="20" rx="3" fill="#3f5571"/><path d="M22 19H45" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/></svg>';}
function buildControls(){
 $('#palette-controls').innerHTML=keys().map(k=>'<button type="button" data-color-key="'+k+'" aria-pressed="false">'+(mode==='light'?torch(k):tube(k))+'<span>'+names[k]+(mode==='pigment'?'顏料':'')+'</span><small data-action></small></button>').join('');
 for(const b of $$('[data-color-key]'))bindPalette(b);
 $('#light-controls').innerHTML=Object.entries(LIGHT).map(([k,[label]])=>'<button data-light="'+k+'" aria-pressed="false"><i style="background:'+({white:'#fff',red:colors.r,green:colors.g,blue:colors.b})[k]+'"></i>'+label+'</button>').join('');
 for(const b of $$('[data-light]'))activate(b,()=>{state.light=b.dataset.light;render();});
}
function svgRegion(mask,active){
 const selected=[0,1,2].filter(i=>mask&(1<<i)),excluded=[0,1,2].filter(i=>(active&(1<<i))&&!(mask&(1<<i)));
 const id='exclude-'+mask,m=excluded.length?'<mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="380" height="300"><rect width="380" height="300" fill="white"/>'+excluded.map(i=>'<circle cx="'+centers[i][0]+'" cy="'+centers[i][1]+'" r="90" fill="black"/>').join('')+'</mask>':'';
 const r=mixResult(mask),box='<rect data-region="'+mask+'" width="380" height="300" fill="'+r.hex+'" '+(excluded.length?'mask="url(#'+id+')"':'')+'/>';
 return (m?'<defs>'+m+'</defs>':'')+selected.reduceRight((acc,i)=>'<g clip-path="url(#disc-'+i+')">'+acc+'</g>',box);
}
function renderMix(){
 const active=activeMask(),r=mixResult(active),background=mode==='light'?'#16181D':'#FFFFFF';
 $('#screen-bg').setAttribute('fill',background);$('#mix-scene').dataset.active=active;
 $('#scene-name').textContent=mode==='light'?'暗室・色光重疊':'白紙・顏料重疊';
 $('#scene-cue').textContent=mode==='light'?'打開燈看光斑':'拖或點顏料';
 $('#mix-content').innerHTML=[1,2,3,4,5,6,7].filter(mask=>(mask&active)===mask).map(mask=>svgRegion(mask,active)).join('');
 $('#mix-guides').innerHTML=centers.map(([x,y],i)=>active&(1<<i)?'':'<circle cx="'+x+'" cy="'+y+'" r="90" stroke="'+(mode==='light'?'#767a91':'#a8adbf')+'" stroke-dasharray="4 7" stroke-width="1" opacity=".6" fill="none"/>').join('');
 for(const b of $$('[data-color-key]')){const k=b.dataset.colorKey;b.setAttribute('aria-pressed',String(state[k]));b.querySelector('[data-action]').textContent=mode==='light'?(state[k]?'已亮・點關閉':'點亮'):(state[k]?'已塗・點擦掉':'拖入／點塗上');}
 $('#select-all').textContent=mode==='light'?'全部開燈':'全部塗上';$('#clear-all').textContent=mode==='light'?'全部關燈':'擦掉全部';
 $('#summary').innerHTML='<i style="background:'+r.hex+'" data-summary-color></i><div><small>'+(active?'所選色彩共同重疊處':'尚未加入色彩')+'</small><strong>'+r.name+'</strong></div>';
 $('#results-title').textContent='重疊區顏色';
 const combinations=[1,2,4,3,5,6,7].filter(mask=>(mask&active)===mask);
 $('#results').innerHTML=combinations.length?combinations.map(mask=>{const r=mixResult(mask),label=keys().filter((_,i)=>mask&(1<<i)).map(k=>names[k]).join('＋');return '<div class="result" data-combination="'+mask+'"><i style="background:'+r.hex+'"></i><span>'+label+'</span><b>'+r.name+'</b></div>';}).join(''):'<p class="micro-note">先開啟一盞燈或塗上顏料。</p>';
 $('#meaning-text').textContent=mode==='light'?(active===7?'三種色光在同一處相加，重疊中央變白；兩種光交集仍各自有顏色。':'把更多色光照到同一處，可看到相加後的顏色變化。'):active===7?'理想青、洋紅、黃三種顏料吸收紅、綠、藍光，疊合區接近黑色。':'每種顏料吸收部分色光；疊得越多，能反射的色光越少。';
}
function renderObjects(){
 const light=state.light,source=({white:'#FFFFFF',red:colors.r,green:colors.g,blue:colors.b})[light];$$('[data-lamp-color],[data-beam]').forEach(e=>e.setAttribute('fill',source));
 for(const o of $$('[data-object]')){const r=color({...state,object:o.dataset.object}).seen;o.setAttribute('fill',r.hex);}
 for(const b of $$('[data-light]'))b.setAttribute('aria-pressed',String(b.dataset.light===light));
 $('#summary').innerHTML='<i style="background:'+source+'" data-summary-color></i><div><small>照射光源</small><strong>'+LIGHT[light][0]+'</strong></div>';
 $('#results-title').textContent='物體實際看起來的顏色';
 $('#results').innerHTML=Object.entries(OBJECT).map(([k,[label]])=>{const r=color({...state,object:k}).seen;return '<div class="result" data-result-object="'+k+'"><i style="background:'+r.hex+'"></i><span>'+label+'</span><b>'+r.name+'</b></div>';}).join('');
 $('#meaning-text').textContent=light==='white'?'白光含紅、綠、藍；紅蘋果反射紅色，綠葉反射綠色，白紙反射全部。':'同樣的'+LIGHT[light][0]+'照到不同物體，只有能反射這個光色的物體顯出顏色；其他看起來近黑。';
}
function render(){const n=notes[mode];['#stage-title','#stage-hint','#purpose','#focus','#coach-message'].forEach((s,i)=>$(s).textContent=n[i]);$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$('#mix-panel').hidden=mode==='object';$('#object-panel').hidden=mode!=='object';if(mode==='object')renderObjects();else renderMix();}
function activate(b,action){
 let tap=null,handled=-Infinity;
 b.addEventListener('pointerdown',e=>{if((e.pointerType==='touch'||e.pointerType==='pen')&&e.isPrimary&&e.button===0)tap={id:e.pointerId,x:e.clientX,y:e.clientY};});
 b.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap=null;});
 b.addEventListener('pointercancel',e=>{if(tap?.id===e.pointerId)tap=null;});
 b.addEventListener('pointerup',e=>{if(tap?.id!==e.pointerId)return;const start=tap;tap=null;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||!b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;handled=performance.now();action();});
 b.addEventListener('click',e=>{if(e.detail!==0&&(e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents||(!e.pointerType&&performance.now()-handled<700)))return;action();});
}
function clearDrag(){if(!drag)return;drag.ghost?.remove();$('#mix-scene').classList.remove('over');drag=null;}
function bindPalette(b){
 const k=b.dataset.colorKey,toggle=()=>{state[k]=!state[k];render();};
 let handled=-Infinity;
 b.addEventListener('pointerdown',e=>{if(e.button!==0||drag||!e.isPrimary)return; // touch and mouse both support a true drag of pigment tools.
  e.preventDefault();b.setPointerCapture(e.pointerId);drag={id:e.pointerId,k,x:e.clientX,y:e.clientY,moved:false,ghost:null};});
 const inside=e=>$('#mix-scene').contains(document.elementFromPoint(e.clientX,e.clientY));
 b.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const delta=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(delta>8)drag.moved=true;if(!drag.moved||mode!=='pigment')return;
  if(!drag.ghost){const ghost=document.createElement('div');ghost.className='drag-ghost';ghost.setAttribute('aria-hidden','true');ghost.innerHTML=tube(k);document.body.append(ghost);drag.ghost=ghost;}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';$('#mix-scene').classList.toggle('over',inside(e));});
 b.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8,hit=inside(e);clearDrag();handled=performance.now();if(moved){if(mode==='pigment'&&hit){state[k]=true;render();}}else toggle();});
 for(const ev of ['pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(drag?.id===e.pointerId){clearDrag();handled=performance.now();}});
 b.addEventListener('click',e=>{if(e.detail!==0&&(performance.now()-handled<700||e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents))return;toggle();});
}
$$('[data-mode]').forEach(b=>activate(b,()=>{if(mode===b.dataset.mode)return;clearDrag();mode=b.dataset.mode;if(mode!=='object')buildControls();render();}));
activate($('#select-all'),()=>{keys().forEach(k=>state[k]=true);render();});activate($('#clear-all'),()=>{keys().forEach(k=>state[k]=false);render();});
activate($('#guide-toggle'),()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));});
buildControls();render();
