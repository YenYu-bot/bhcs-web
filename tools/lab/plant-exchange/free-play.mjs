import {calculate} from '../../../scripts/science/models.mjs';
import {plantDefs,broadLeaf,stoma} from '../shared/plants.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),wrap=$('#scene-wrap'),NS='http://www.w3.org/2000/svg',S={light:90,stomata:100,humidity:50,guide:true},clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const model=()=>calculate('plant-exchange',{light:S.light,stomata:S.stomata,humidity:S.humidity,temperature:25});
const fmt=x=>Math.abs(x)<1e-8?'0':Math.abs(x)<.01?(x<0?'−＜0.01':'＜0.01'):String(Math.round(x*100)/100);
const netNames={release:'淨釋出氧氣',consume:'淨吸收氧氣',balanced:'氧氣收支平衡'};
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(g,x,y,t,a={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':20,'font-weight':800,fill:'#315b43',...a},g);n.textContent=t;return n};
const set=(q,v)=>$(q).textContent=v;
const specs={light:{min:0,max:90,step:1,span:242},stomata:{min:20,max:100,step:10,span:92}};
let drag=null;
function placeHandles(){const box=wrap.getBoundingClientRect();for(const [id,sel] of [['light','#light-touch'],['stomata','#stoma-touch']]){const b=svg.querySelector('[data-handle='+id+']')?.getBoundingClientRect();if(b)Object.assign($(sel).style,{left:(b.left-box.left)+'px',top:(b.top-box.top)+'px',width:b.width+'px',height:b.height+'px'})}}
new ResizeObserver(placeHandles).observe(svg);
function arrow(x1,y,x2,color,kind,n){
 const path=el('path',{d:'M'+x1+' '+y+'H'+x2,stroke:color,'stroke-width':kind==='carbon'?3:Math.min(8,3+Math.abs(n)*.52),'stroke-linecap':'round',fill:'none','marker-end':'url(#arrow-'+kind+')','data-gas':kind,'data-direction':x2>x1?'out':'in'});
 return path;
}
function renderScene(r){
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 670 340');plantDefs(el,svg);
 const d=el('defs',{});for(const [k,c] of [['oxygen','#237ab1'],['carbon','#6f7383']]){const m=el('marker',{id:'arrow-'+k,viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:3,markerHeight:3,orient:'auto'},d);el('path',{d:'M0 0L10 5L0 10Z',fill:c},m)}
 const sky=el('linearGradient',{id:'plant-sky',x1:0,y1:0,x2:0,y2:1},d);const t=S.light/90;el('stop',{offset:0,'stop-color':S.light===0?'#263f68':`rgb(${Math.round(96+110*t)},${Math.round(155+65*t)},${Math.round(212+30*t)})`},sky);el('stop',{offset:1,'stop-color':S.light===0?'#577099':'#e4f4ff'},sky);
 el('rect',{x:7,y:7,width:362,height:326,rx:17,fill:'#f2f9e9',stroke:'#cde5c8'});
 el('rect',{x:17,y:17,width:342,height:105,rx:12,fill:'url(#plant-sky)'});
 txt(svg,188,37,'拖動光照',{'font-size':20,fill:S.light===0?'#f5f8ff':'#285781'});
 el('path',{d:'M67 74H309',stroke:S.light===0?'#9bb9d9':'#f7fcff','stroke-width':8,'stroke-linecap':'round'});
 const lx=67+242*S.light/90;
 const knob=el('g',{'data-handle':'light',role:'slider',tabindex:0,'aria-label':'光照強度','aria-valuemin':0,'aria-valuemax':90,'aria-valuenow':S.light});
 if(S.light){el('circle',{cx:lx,cy:74,r:25,fill:'#fff0aa',opacity:.75},knob);el('circle',{cx:lx,cy:74,r:17,fill:'#ffc644',stroke:'#e2a136','stroke-width':2},knob)}
 else{el('circle',{cx:lx,cy:74,r:18,fill:'#f7f3d9'},knob);el('circle',{cx:lx+8,cy:67,r:17,fill:'#293f69'},knob)}
 el('rect',{x:lx-30,y:43,width:60,height:62,fill:'transparent'},knob);
 txt(svg,188,112,S.light+'%',{'font-size':22,fill:S.light===0?'#fff':'#244e74'});
 if(S.light)el('path',{d:'M'+lx+' 95L90 217L265 217Z',fill:'#f8e58c',opacity:.1+.2*t});
 const leaf=broadLeaf(el,svg,{x:57,y:226,ang:23,L:217,W:44,petiole:26,seed:3,dim:S.light===0?.48:0,id:'pe-free-leaf'});
 const [sx,sy]=leaf.at(.56,.22);
 el('circle',{cx:sx,cy:sy,r:10,fill:'none',stroke:'#fff','stroke-width':3});el('circle',{cx:sx,cy:sy,r:11,fill:'none',stroke:'#42744f','stroke-width':1});
 el('path',{d:'M'+(sx+12)+' '+sy+'Q345 212 379 172',fill:'none',stroke:'#829d83','stroke-width':2,'stroke-dasharray':'6 4'});
 // Separate net flux from process bars. The arrows are directional only for CO2; the model quantifies oxygen.
 txt(svg,188,263,netNames[r.kind],{'font-size':21,fill:'#287451'});
 if(r.kind==='balanced'){txt(svg,188,308,'O₂ 淨交換 0',{'font-size':22,fill:'#2575a9'});}
 else{
  const out=r.kind==='release';
  txt(svg,33,303,'葉',{'font-size':18});txt(svg,337,303,'空氣',{'font-size':18});
  arrow(out?132:291,284,out?291:132,'#237ab1','oxygen',r.net);
  arrow(out?291:132,312,out?132:291,'#6f7383','carbon',r.net);
  txt(svg,88,290,'O₂ '+(out?'出':'進'),{'font-size':18,fill:'#237ab1'});
  txt(svg,88,318,'CO₂ '+(out?'進':'出'),{'font-size':18,fill:'#6f7383'});
 }
 el('rect',{x:378,y:7,width:285,height:326,rx:17,fill:'#f2fbf5',stroke:'#cde5d3'});
 txt(svg,520,37,'氣孔放大',{'font-size':22});
 const g=el('g',{},svg);stoma(el,g,{x:520,y:139,r:76,open:S.stomata/100,id:'pe-free-stoma'});
 const handle=el('g',{'data-handle':'stomata',role:'slider',tabindex:0,'aria-label':'氣孔開度','aria-valuemin':20,'aria-valuemax':100,'aria-valuenow':S.stomata});
 // Drag the right guard-cell region left/right; the transparent HTML handle permits vertical scrolling elsewhere.
 el('rect',{x:519,y:87,width:90,height:125,rx:12,fill:'transparent'},handle);
 el('path',{d:'M569 139h27m-7-7 7 7-7 7M569 139l7-7m-7 7 7 7',fill:'none',stroke:'#fff','stroke-width':3.2,'stroke-linecap':'round','stroke-linejoin':'round'},handle);
 txt(svg,520,244,'開度 '+S.stomata+'%',{'font-size':21});
 txt(svg,520,268,'左右拖動保衛細胞',{'font-size':17});
 const n=Math.ceil(r.transpiration*10-1e-10);
 for(let i=0;i<n;i++){const x=438+i*23;el('path',{d:'M'+x+' 307q-6 -5 0 -10t0 -10',fill:'none',stroke:'#408bb9','stroke-width':3,'stroke-linecap':'round','data-vapor':'true'});}
 txt(svg,520,326,'蒸散指標 '+fmt(r.transpiration),{'font-size':20,fill:'#287ba6'});
 placeHandles();
}
function render(){
 const r=model();renderScene(r);
 $('#coach').hidden=!S.guide;$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 for(const id of ['light','stomata','humidity']){$('#'+id).value=S[id];set('#'+id+'-label',S[id]+'%');$$('button[data-'+id+']').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset[id])===S[id])))}
 set('#stage-title','葉片與氣孔');set('#hint','拖動光照／氣孔');set('#purpose','比較光合作用、呼吸作用與蒸散。');set('#focus','氧氣淨交換方向、氣孔及水分散失。');
 set('#coach-message',S.light===0?'沒有光仍在呼吸。先把光照調到 90%，比較氧氣方向。':r.kind==='balanced'?'光合與呼吸相等。試試稍微加亮或減光。':S.stomata===20?'氣孔關小時，試著開大，比較蒸散和光合作用。':S.humidity===90?'把濕度調到 20%，比較蒸散，光照及氣孔保持不變。':'試試全開氣孔、光照 6% 的平衡；也能調低濕度觀察蒸散。');
 set('#legend','箭頭為淨氣體交換方向；藍色波紋為水蒸氣相對示意。白天呼吸作用仍在進行。');
 const metric=(k,label,val)=>'<div><span>'+label+'</span><b data-metric="'+k+'" data-raw="'+val+'">'+fmt(val)+'</b></div>';
 $('#readouts').innerHTML=metric('photo','光合作用',r.photo)+metric('respiration','呼吸作用',r.respiration)+metric('net','淨氧氣',r.net)+metric('transpiration','蒸散',r.transpiration);
 const bar=(label,v,max,cls,note)=>'<div class="compare '+cls+'"><b><span>'+label+'</span><span>'+fmt(v)+'</span></b><div class="track"><i style="width:'+v/max*100+'%"></i></div><small>'+note+'</small></div>';
 $('#observation').innerHTML='<div class="status"><span>淨氧氣交換（相對值）</span><strong data-kind="'+r.kind+'">'+netNames[r.kind]+'</strong><p>固定 25°C，依光合與呼吸的差值判斷。</p></div>'+bar('光合作用 · 產氧',r.photo,9,'photo','有光才進行；同尺度 0–9')+bar('呼吸作用 · 耗氧',r.respiration,9,'resp','黑暗和有光都進行；同尺度 0–9')+'<div class="net-equation">淨氧氣＝光合作用－呼吸作用<br>'+fmt(r.photo)+' − '+fmt(r.respiration)+' ≈ '+fmt(r.net)+'</div>'+bar('蒸散指標',r.transpiration,.8,'trans','另用 0–0.8 的相對尺度，不是氧氣量');
 set('#model-note','教學模型：溫度固定 25°C，氣孔與光照影響光合；濕度影響蒸散，未模擬濕度導致氣孔自行調節。CO₂ 僅顯示方向，不推算量。');
}
function setValue(id,value){S[id]=value;render()}
for(const id of ['light','stomata','humidity']){$('#'+id).addEventListener('input',e=>setValue(id,Number(e.target.value)));$$('button[data-'+id+']').forEach(b=>b.onclick=()=>setValue(id,Number(b.dataset[id])))}
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;render()};$('#reset').onclick=()=>{Object.assign(S,{light:90,stomata:100,humidity:50});render()};
wrap.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-handle]'),id=h?.dataset.handle??(e.target.id==='light-touch'?'light':e.target.id==='stoma-touch'?'stomata':null);if(!id||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,key:id,x:e.clientX,start:S[id]};wrap.setPointerCapture(e.pointerId);e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const {min,max,span,step}=specs[drag.key],dx=(e.clientX-drag.x)/svg.getScreenCTM().a;S[drag.key]=clamp(Math.round((drag.start+dx/span*(max-min))/step)*step,min,max);render()});
wrap.addEventListener('pointerup',()=>{drag=null});
wrap.addEventListener('pointercancel',()=>{if(drag){S[drag.key]=drag.start;drag=null;render()}});
svg.addEventListener('keydown',e=>{const id=e.target.closest('[data-handle]')?.dataset.handle;if(!id)return;const {min,max,step}=specs[id];let n=S[id];if(e.key==='Home')n=min;else if(e.key==='End')n=max;else if(['ArrowRight','ArrowUp'].includes(e.key))n+=step;else if(['ArrowLeft','ArrowDown'].includes(e.key))n-=step;else return;e.preventDefault();setValue(id,clamp(n,min,max));svg.querySelector('[data-handle='+id+']').focus()});
render();
