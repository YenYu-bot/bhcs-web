import {scope,VEC,KIND,SPECIMEN} from './model.mjs';
import {addDefs,compound,stereo,stageTop,fieldView,printedLetter,tissue,filmCard} from './art.mjs';
const $=id=>document.getElementById(id), scene=$('scene'), NS='http://www.w3.org/2000/svg';
const fresh=()=>({obj:4,slide:'center',target:'center',coarse:2,fine:1,aperture:3,spec:'onion',kind:'compound'});
const modes={direction:{...fresh()},optics:{...fresh(),coarse:0,fine:0},kind:{...fresh()}};
const profiles={
 direction:{title:'玻片與目鏡視野',hint:'拖動玻片',purpose:'找出玻片和成像移動方向的關係。',observe:'透明片上的 F、像的位置與方向。',left:'載物台（俯視）'},
 optics:{title:'複式顯微鏡',hint:'拖調節輪或換物鏡',purpose:'觀察對焦、倍率、光圈與細胞的關係。',observe:'清晰度、視野大小、明暗及細胞構造。',left:'顯微鏡'},
 kind:{title:'同一標本，不同顯微鏡',hint:'切換兩種顯微鏡',purpose:'比較複式與解剖顯微鏡的成像及用途。',observe:'F 的方向、立體感、適合的標本。',left:'使用中的顯微鏡'}
};
let mode='direction',guided=true,drag=null,targetIndex=0,seenDirections=new Set(),last={direction:'',optics:'',kind:''};
const options=['left','up','right','down'],names={center:'中央',left:'左',right:'右',up:'上',down:'下'},offset={center:[0,0],left:[-34,0],right:[34,0],up:[0,-34],down:[0,34]},unit=150;
const s=()=>modes[mode], r=()=>scope(s()), posName=q=>{
 if(!q.inView)return '視野外';
 if(q.centered)return '正中央';
 const [x,y]=q.pos;return '偏'+(y<0?'上':y>0?'下':'')+(x<0?'左':x>0?'右':'');
};
const el=(tag,attrs,parent)=>{const a=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))a.setAttribute(key,String(value));parent.append(a);return a;};
const txt=(parent,x,y,str,props={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-family':'inherit','font-weight':700,fill:'#34526d',...props},parent);n.textContent=str;return n;};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), approx=n=>String(Math.round(n*100)/100);
function draw(){
 const st=s(),read=r();scene.replaceChildren();scene.dataset.mode=mode;
 const defs=addDefs(el,scene);
 el('rect',{x:9,y:9,width:662,height:382,rx:23,fill:'#f1f9fe',stroke:'#e0edf6'},scene);
 el('line',{x1:310,y1:23,x2:310,y2:377,stroke:'#c7deee','stroke-dasharray':'5 6'},scene);
 const CX=484,CY=199,R=145;
 const view=fieldView(el,scene,defs,{CX,CY,R,bg:mode==='optics'?(st.spec==='elodea'?'#F1F8DC':'#FBF6DC'):'#FFFDF2',clarity:mode==='optics'?read.clarity:100,light:mode==='optics'?read.light:60});
 if(mode==='direction'){
  const g=el('g',{transform:'translate(-64 -80) scale(.92)'},scene),o=drag?.key==='slide'&&drag.visual?drag.visual:offset[st.slide],sl=stageTop(el,txt,g,{dx:o[0],dy:o[1],mark:'',label:'F'});
  const a=VEC[st.target];txt(sl,240-a[0]*13,345-a[1]*13,'F',{'font-size':32,fill:'#23304A'});
  el('rect',{x:150,y:290,width:180,height:84,rx:3,fill:'transparent'},sl);
  sl.dataset.handle='slide';
  const vis=[a[0]-o[0]/34,a[1]-o[1]/34];
  if(read.inView||drag?.key==='slide')printedLetter(el,txt,view.content,{x:CX+vis[0]*94,y:CY+vis[1]*94,size:78});
  el('path',{d:`M${CX-9} ${CY}H${CX+9}M${CX} ${CY-9}V${CY+9}`,stroke:'#e17b31','stroke-width':1.8,'pointer-events':'none'},scene);
  txt(scene,158,355,'玻片：'+names[st.slide],{'font-size':15,fill:'#0879d4'});
  txt(scene,CX,375,posName(read),{'font-size':15,fill:'#0879d4'});
 }else{
  const g=el('g',{transform:'translate(-24 -25) scale(.76)'},scene);
  if(mode==='kind'&&st.kind==='stereo')stereo(el,g);
  else {
   const art=compound(el,g,st);
   if(mode==='optics'){
    for(const [key,o] of Object.entries(art.objs)) if(!o.active){o.g.dataset.tool=key;o.g.style.cursor='pointer';}
    art.coarse.hit.dataset.handle='coarse';art.fine.hit.dataset.handle='fine';art.leverHit.dataset.handle='aperture';
    if(st.obj!==4){art.coarse.hit.removeAttribute('data-handle');art.coarse.hit.style.cursor='not-allowed';}
    txt(g,361,389,'粗',{'font-size':15});txt(g,353,457,'細',{'font-size':15});
   }
  }
  if(mode==='optics'){
   tissue(el,view.content,{CX,CY,R,px:2*R/read.field,kind:st.spec});
   txt(scene,CX,375,`${read.total}×　${approx(read.field)} mm`,{'font-size':17,fill:'#0879d4'});
  }else{
   if(st.kind==='stereo')filmCard(el,txt,view.content,{CX,CY,scale:.7});else printedLetter(el,txt,view.content,{x:CX,y:CY,size:120});
   txt(scene,CX,375,read.K.upright?'正立・立體感':'倒立・平面',{'font-size':15,fill:'#0879d4'});
  }
 }
}
const metric=(id,label,value,unit='')=>{$(id+'-label').textContent=label;$(id).textContent=value;$(id+'-unit').textContent=unit;};
function compare(title,rows){$('compare-title').textContent=title;$('compare').replaceChildren(...rows.map(([label,value,active])=>{const line=document.createElement('div');line.className='compare-line'+(active?' is-active':'');const b=document.createElement('b'),span=document.createElement('span');b.textContent=label;span.textContent=value;line.append(b,span);return line;}));}
function coach(){
 const st=s(),read=r(),p=profiles[mode];$('purpose-text').textContent=p.purpose;$('observe-text').textContent=p.observe;
 $('coach').hidden=!guided;$('guide-toggle').textContent=guided?'余老師引導 ✓':'自由操作';$('guide-toggle').setAttribute('aria-pressed',String(guided));
 let text,pose='point';
 if(mode==='direction'){
  if(st.target!=='center'){text=read.centered?'回到正中央了！也試試另一個偏移目標。':`目前像${posName(read)}，試著拖玻片把它移到十字線中央。`;pose=read.centered?'thumb':'point';}
  else if(st.slide==='center')text='把玻片往右或往上拖，看看 F 往哪邊跑。';
  else {text=`玻片往${names[st.slide]}移，像${posName(read)}。試試相反方向！`;pose='wow';}
 }else if(mode==='optics'){
  if(read.clarity<80){text=st.obj===4?'先用低倍物鏡，慢慢調粗輪，直到細胞輪廓出現。':'高倍只用細調節輪，若仍模糊，可切回低倍重新對焦。';}
  else if(read.clarity<100){text='快清楚了，再調細輪，注意細胞輪廓的變化。';pose='wow';}
  else if(last.optics==='light'){text=`現在光線${read.lightState}。試著比較不同光圈下的細胞輪廓。`;pose='wow';}
  else if(last.optics==='specimen'){text='同倍率同光圈比較兩種標本，找找綠色葉綠體出現在哪一種。';pose='wow';}
  else if(st.obj===4)text='細胞輪廓清楚了！換到高倍，注意一排看到的細胞數。';
  else{text=`現在是 ${read.total} 倍，視野直徑 ${approx(read.field)} mm。試著調光圈，觀察明暗。`;pose='wow';}
 }else {text=last.kind?`${read.K.name}看到${read.K.upright?'正立':'倒立'}的 F。再切換另一台比較。`:'用兩種顯微鏡看同一片透明 F，比較方向和立體感。';pose=last.kind?'wow':'point';}
 if($('coach-message').textContent!==text)$('coach-message').textContent=text;
 const url='../../mini-lab/img/doc-'+pose+'.png';if($('coach-avatar').getAttribute('src')!==url)$('coach-avatar').src=url;
}
function render(deferCoach=false){
 const st=s(),read=r(),p=profiles[mode];
 $('stage-title').textContent=p.title;$('hint').textContent=p.hint;$('left-label').textContent=p.left;
 for(const m of Object.keys(modes))$(m+'-controls').hidden=m!==mode;
 const press=(attr,v)=>document.querySelectorAll('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(v))));
 press('mode',mode);press('slide',st.slide);press('obj',st.obj);press('aperture',st.aperture);press('spec',st.spec);press('kind',st.kind);
 $('slide-label').textContent=names[st.slide];$('obj-value').textContent=st.obj+'×';$('coarse').value=st.coarse;$('fine').value=st.fine;$('coarse-value').textContent=st.coarse;$('fine-value').textContent=st.fine;
 $('coarse').disabled=st.obj!==4;$('focus-safety').textContent=st.obj===4?'先粗調，再細調；換高倍後只使用細調節輪。':'高倍時只能使用細調節輪，以免物鏡碰到玻片。';
 if(mode==='direction'){
  $('scene-status').textContent='玻片：'+names[st.slide]+'　｜　像：'+posName(read);
  metric('primary','像的位置',posName(read));metric('second','玻片位置',names[st.slide]);metric('third','成像方向','倒立');
  if(st.target==='center'&&st.slide!=='center')seenDirections.add(st.slide);
  const opposite={left:'右',right:'左',up:'下',down:'上'};
  compare('已觀察的移動方向',seenDirections.size?[...seenDirections].map(k=>['玻片往'+names[k]+'移','像往'+opposite[k]+'移',st.target==='center'&&st.slide===k]):[['移動玻片','這裡會顯示你的即時觀察',false]]);
 }else if(mode==='optics'){
  $('scene-status').textContent=`清晰度 ${read.clarity}%　｜　光線${read.lightState}　｜　約 ${approx(read.cells)} 個／排`;
  metric('primary','總倍率',read.total,'×');metric('second','視野直徑',approx(read.field),'mm');metric('third','清晰度',read.clarity,'%');
  compare('同一標本，不同倍率',[4,10,40].map(obj=>{const q=scope({...st,obj});return [q.total+'×',approx(q.field)+' mm・約 '+approx(q.cells)+' 個／排',st.obj===obj];}));
 }else{
  $('scene-status').textContent=read.K.upright?'正立、有立體感':'上下左右相反、平面影像';
  metric('primary','成像方向',read.K.upright?'正立':'倒立');metric('second','立體感',read.K.solid?'立體':'平面');metric('third','常用倍率',read.K.range);
  compare('兩種顯微鏡',Object.entries(KIND).map(([k,q])=>[q.name,q.use,st.kind===k]));
 }
 draw();if(!deferCoach)coach();
}
function change(patch,action,defer=false){Object.assign(s(),patch);last[mode]=action;render(defer);}
const activate=(selector,fn)=>document.querySelectorAll(selector).forEach(b=>b.onclick=()=>fn(b));
activate('[data-mode]',b=>{mode=b.dataset.mode;drag=null;render();});
activate('[data-slide]',b=>change({slide:b.dataset.slide},'slide'));
activate('[data-obj]',b=>change({obj:Number(b.dataset.obj)},'magnification'));
activate('[data-aperture]',b=>change({aperture:Number(b.dataset.aperture)},'light'));
activate('[data-spec]',b=>change({spec:b.dataset.spec},'specimen'));
activate('[data-kind]',b=>change({kind:b.dataset.kind},'kind'));
$('target').onclick=()=>{const target=options[targetIndex++%options.length];change({target,slide:'center'},'challenge');};
$('direction-reset').onclick=()=>{modes.direction=fresh();seenDirections.clear();last.direction='';render();};
$('optics-reset').onclick=()=>{modes.optics={...fresh(),coarse:0,fine:0};last.optics='';render();};
$('guide-toggle').onclick=()=>{guided=!guided;coach();};
for(const key of ['coarse','fine'])$(key).oninput=e=>change({[key]:Number(e.target.value)},'focus');
// Responsive native-button taps, including the gesture immediately after dragging.
for(const button of document.querySelectorAll('button')){
 if(!button.onclick)continue;const action=button.onclick;let touch=null,lastTouch=-Infinity;
 button.onclick=e=>{if(e.detail!==0&&(e.pointerType==='touch'||!e.pointerType)&&performance.now()-lastTouch<800)return;action(e);};
 button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!button.disabled)touch={id:e.pointerId,x:e.clientX,y:e.clientY};});
 button.addEventListener('pointercancel',e=>{if(touch?.id===e.pointerId)touch=null;});
 button.addEventListener('pointerup',e=>{if(touch?.id!==e.pointerId)return;const a=touch;touch=null;const b=button.getBoundingClientRect();if(button.disabled||Math.hypot(e.clientX-a.x,e.clientY-a.y)>10||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return;lastTouch=performance.now();action(e);});
}
function point(e){const p=scene.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(scene.getScreenCTM().inverse());}
scene.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('[data-handle],[data-tool]');if(!handle||drag||e.button>0)return;e.preventDefault();
 const p=point(e),key=handle.dataset.handle||'lens';drag={id:e.pointerId,key,mode,x:p.x,y:p.y,start:key==='slide'?[...offset[s().slide]]:s()[key],lens:handle.dataset.tool};
 scene.setPointerCapture(e.pointerId);scene.classList.add('dragging');
});
scene.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||drag.mode!==mode)return;const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y,key=drag.key;
 if(key==='slide'){const x=clamp(drag.start[0]+dx/.92,-34,34),y=clamp(drag.start[1]+dy/.92,-34,34);drag.visual=[x,y];const next=Math.hypot(x,y)<16?'center':Math.abs(x)>=Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');if(s().slide!==next)change({slide:next},'slide',true);else draw();}
 else if(key==='coarse'||key==='fine'){const v=clamp(Math.round(drag.start+dy/22),0,key==='coarse'?4:2);if(s()[key]!==v)change({[key]:v},'focus',true);}
 else if(key==='aperture'){const v=clamp(Math.round((drag.start-1)/2+dx/20),0,2)*2+1;if(s().aperture!==v)change({aperture:v},'light',true);}
});
function end(e){
 if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;scene.classList.remove('dragging');
 if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);
 if(e.type==='pointerup'&&d.key==='lens'&&d.lens){const p=point(e);if(Math.hypot(p.x-d.x,p.y-d.y)<15)change({obj:Number(d.lens)},'magnification');}
 else render();
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,end);
render();
