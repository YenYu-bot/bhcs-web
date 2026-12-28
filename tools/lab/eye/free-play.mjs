import {eye} from './model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const fresh=()=>({type:'normal',dist:'far',lens:'none'});let state=fresh(),guide=true,drag=null;
const TYPES={normal:'正常眼',myopia:'近視眼',hyperopia:'遠視眼'},LENSES={none:'不戴眼鏡',concave:'凹透鏡',convex:'凸透鏡'},WHERE={front:'視網膜前方',on:'視網膜上',behind:'視網膜後方'};
const CX=110,CY=130,P=9,EX=143,GX=64,SX=18;
const x=mm=>CX+mm*P,pair=(a,b)=>a.toFixed(3)+' '+b.toFixed(3),path=(e,d)=>e.setAttribute('d',d);
const setText=(s,t)=>$(s).textContent=t;
const glassPath=k=>k==='none'?'':k==='convex'?'M64 78Q94 130 64 182Q34 130 64 78Z':'M49 78H79Q66 130 79 182H49Q62 130 49 78Z';
function render(){
 const r=eye(state),before=eye({...state,lens:'none'}),ret=x(r.length),f=x(r.focus),mid=(CX+ret)/2,rx=(ret-CX)/2;
 const retinaPath='M'+(ret-26)+' 58Q'+(ret+26)+' 130 '+(ret-26)+' 202';
 $('#eye-bulb').setAttribute('cx',mid);$('#eye-bulb').setAttribute('rx',rx);
 path($('#nerve'),'M'+(ret-10)+' 151Q'+(ret+24)+' 157 '+(ret+43)+' 183L'+(ret+29)+' 194Q'+(ret+10)+' 175 '+(ret-17)+' 173Z');
 path($('#retina'),retinaPath);path($('#retina-highlight'),retinaPath);
 $('#crystal').setAttribute('rx',state.dist==='near'?16:9);
 path($('#eyeglass'),glassPath(state.lens));$('#glass-slot').querySelector('rect').style.display=state.lens==='none'?'':'none';
 for(const [id,sign] of [['top',-1],['bottom',1]]){
   const dy=sign*36,far=state.dist==='far';
   // With the same post-eye-lens height, a diverging eyeglass increases separation
   // and a converging one reduces it before entry. This is an ideal schematic.
   const nominal=far?dy:dy*(GX-SX)/(EX-SX);
   const gy=nominal*(state.lens==='concave'?.76:state.lens==='convex'?1.26:1);
   const sy=far?gy:0,yAt=a=>CY+dy*(1-(a-EX)/(f-EX));
   // The retina curve is a quadratic. Stop the physical ray at its actual
   // intersection; extend it only as a dashed line for a behind-retina focus.
   let l=ret-26,h=ret;
   for(let i=0;i<26;i++){const m=(l+h)/2,curveX=ret-26*((yAt(m)-CY)/72)**2;if(m<curveX)l=m;else h=m;}
   const endX=r.clear?ret:(l+h)/2,endY=yAt(endX);
   const points=[[SX,CY+sy],[GX,CY+gy],[EX,CY+dy]];
   if(f<endX)points.push([f,CY]);points.push([endX,endY]);
   path($('[data-ray="'+id+'"]'),'M'+points.map(([x,y])=>pair(x,y)).join('L'));
   path($('[data-extension="'+id+'"]'),r.where==='behind'?'M'+pair(endX,endY)+'L'+pair(f,CY):'');
 }
 $('#focus-dot').setAttribute('cx',f);$('#focus-dot').setAttribute('fill',r.clear?'#1e8a6d':'#d88130');$('.legend .dot').style.background=r.clear?'#1e8a6d':'#d88130';
 $('#retina-label').setAttribute('x',ret-8);path($('#retina-label-line'),'M'+(ret-8)+' 39L'+(ret-14)+' 58');
 const bx=Math.max(264,Math.min(342,f));$('#focus-label').setAttribute('x',bx);$('#focus-label').setAttribute('fill',r.clear?'#187e66':'#b66b2c');setText('#focus-label','焦點：'+WHERE[r.where]);path($('#focus-guide'),'M'+f+' '+(CY+7)+'V212L'+bx+' 218');
 for(const [id,v] of [['old',before],['now',r]]){
   $('#'+id+'-picture').setAttribute('href',state.dist==='near'?'#near-art':'#far-art');
   $('#blur-'+id+'-amount').setAttribute('stdDeviation',v.clear?'0':String(Math.abs(v.off)*1.7));
   const el=$('#'+id+'-status');el.dataset.clear=String(v.clear);el.textContent=v.clear?'焦點在視網膜・清楚':'焦點在'+WHERE[v.where]+'・模糊';
 }
 setText('#current-title',state.lens==='none'?'目前（不戴眼鏡）':'目前（'+LENSES[state.lens]+'）');
 setText('#eye-title',TYPES[state.type]+'・'+LENSES[state.lens]);setText('#eye-length-note',state.type==='normal'?'正常眼球長度・示意':state.type==='myopia'?'眼球較長・示意':'眼球較短・示意');setText('#where',WHERE[r.where]);setText('#lens-shape',r.lensShape);setText('#clarity',r.clear?'清楚':'模糊');
 setText('#coach-message',state.type==='normal'?'在不戴眼鏡時切換遠／近，看看水晶體厚薄是否改變。':state.type==='myopia'?'先看不戴眼鏡的焦點。拖凹透鏡到眼睛前，再試試凸透鏡。':'先比較不戴眼鏡的焦點，再換凸透鏡；試試戴錯鏡片有何不同。');
 setText('#meaning-text',state.type==='normal'&&state.lens==='none'?'正常眼在這個模型中可調節水晶體厚薄，像都落在視網膜上。':r.clear?'鏡片改變入射光的聚散，使焦點移到視網膜上，因此示意畫面變清楚。':r.where==='front'?'焦點在視網膜之前，光線到達視網膜時已再分散，畫面因此模糊。':'光到視網膜時還沒會聚成像，虛線表示若繼續延伸才會在後方交會，畫面因此模糊。');
 $$('button[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===state.type)));$$('button[data-dist]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dist===state.dist)));$$('button[data-lens]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lens===state.lens)));
 Object.assign($('#scene').dataset,{type:state.type,dist:state.dist,lens:state.lens,length:r.length,focus:r.focus,where:r.where,clear:r.clear});
}
function activate(b,action){
 let tap=null,handled=-Infinity;
 b.addEventListener('pointerdown',e=>{if((e.pointerType==='touch'||e.pointerType==='pen')&&e.isPrimary&&e.button===0)tap={id:e.pointerId,x:e.clientX,y:e.clientY};});
 b.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap=null;});
 b.addEventListener('pointercancel',e=>{if(tap?.id===e.pointerId)tap=null;});
 b.addEventListener('pointerup',e=>{if(tap?.id!==e.pointerId)return;const start=tap;tap=null;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||!b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;handled=performance.now();action();});
 b.addEventListener('click',e=>{if(e.detail!==0&&(e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents||(!e.pointerType&&performance.now()-handled<700)))return;action();});
}
function set(k,v){state[k]=v;render();}
function clearDrag(){if(!drag)return;drag.ghost?.remove();$('#scene').classList.remove('over');drag=null;}
function bindLens(b){
 const k=b.dataset.lens;let handled=-Infinity;
 if(k==='none'){activate(b,()=>set('lens','none'));return;}
 b.addEventListener('pointerdown',e=>{if(e.button!==0||drag||!e.isPrimary)return;e.preventDefault();b.setPointerCapture(e.pointerId);drag={id:e.pointerId,k,x:e.clientX,y:e.clientY,moved:false,ghost:null};});
 function inSlot(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('#scene').getScreenCTM().inverse());return p.x>=31&&p.x<=99&&p.y>=62&&p.y<=198;}
 b.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;if(!drag.moved)return;if(!drag.ghost){const g=document.createElement('div');g.className='drag-ghost';g.setAttribute('aria-hidden','true');g.append(b.querySelector('svg').cloneNode(true));document.body.append(g);drag.ghost=g;}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';$('#scene').classList.toggle('over',inSlot(e));});
 b.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8,hit=inSlot(e);clearDrag();handled=performance.now();if(!moved||hit)set('lens',k);});
 for(const ev of ['pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(drag?.id===e.pointerId){clearDrag();handled=performance.now();}});
 b.addEventListener('click',e=>{if(e.detail!==0&&(performance.now()-handled<700||e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents))return;set('lens',k);});
}
$$('button[data-type]').forEach(b=>activate(b,()=>{clearDrag();state.type=b.dataset.type;state.lens='none';render();}));
$$('button[data-dist]').forEach(b=>activate(b,()=>set('dist',b.dataset.dist)));
$$('button[data-lens]').forEach(bindLens);
activate($('#reset'),()=>{clearDrag();state=fresh();render();});
activate($('#guide-toggle'),()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));});
render();
