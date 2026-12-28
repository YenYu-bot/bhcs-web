import {calculate} from '../../../scripts/science/models.mjs';
import {defs,enzymeShape,substrate} from './free-art.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),NS='http://www.w3.org/2000/svg',wrap=$('#scene-wrap'),overlay=$('#tube-touch');
const fresh=(enzyme='amylase',temp=37,ph=7)=>({enzyme,temp,ph,heated:temp>=60});
const S={sample:'a',a:fresh(),b:fresh(),guide:true},current=()=>S[S.sample],temps=[0,37,60],centres=[74,190,306],names={amylase:'唾液澱粉酶',pepsin:'胃蛋白酶'};
const model=s=>calculate('enzyme',{enzyme:s.enzyme,temp:s.temp,ph:s.ph,conc:1,heatDenatured:s.heated});
const percent=r=>r.act>0&&r.act<.001?'＜0.1%':(Math.round(r.act*1000)/10)+'%';
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(g,x,y,t,a={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':20,'font-weight':800,fill:'#294a60',...a},g);n.textContent=t;return n};
const set=(key,v)=>$(key).textContent=v;
const mix=(a,b,k)=>'#'+[0,2,4].map(i=>Math.round(parseInt(a.slice(1+i,3+i),16)*(1-k)+parseInt(b.slice(1+i,3+i),16)*k).toString(16).padStart(2,'0')).join('');
let drag=null,tube=null;
function placeOverlay(){
 if(!tube)return;const b=tube.getBoundingClientRect(),w=wrap.getBoundingClientRect();
 Object.assign(overlay.style,{left:(b.left-w.left)+'px',top:(b.top-w.top)+'px',width:b.width+'px',height:b.height+'px'});overlay.hidden=false;
}
new ResizeObserver(placeOverlay).observe(svg);
function bath(cx,T,on){
 const x=cx-48,color=T===0?'#bde5fa':T===60?'#f8c1ab':'#b9e3e2';
 el('rect',{x,y:150,width:96,height:117,rx:9,fill:'url(#ez-glass)',stroke:on?'#337cb1':'#86b0cc','stroke-width':on?4:2});
 el('path',{d:'M'+(x+4)+' 181Q'+cx+' 175 '+(x+92)+' 181V257Q'+(x+92)+' 262 '+(x+86)+' 262H'+(x+11)+'Q'+(x+4)+' 262 '+(x+4)+' 255Z',fill:color,opacity:.85});
 if(T===0)for(let i=0;i<3;i++)el('rect',{x:x+11+i*27,y:174+(i%2)*5,width:18,height:16,rx:3,fill:'#f7fdff',stroke:'#9bc4db',transform:'rotate('+(i-1)*12+' '+(x+20+i*27)+' 184)'});
 if(T===60)for(const dx of [-28,28])el('path',{d:'M'+(cx+dx)+' 143q-9 -9 0 -20t0 -18',fill:'none',stroke:'#d69c86','stroke-width':3,'stroke-linecap':'round',opacity:.75});
 el('rect',{x:cx-44,y:278,width:88,height:33,rx:11,fill:on?'#e0efff':'#fff',stroke:on?'#4489bc':'#c7ddeb'});
 txt(svg,cx,301,T+'°C',{'font-size':23,fill:T===60?'#ae4939':'#276492'});
}
function scene(s,r){
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 670 340');svg.dataset.mode='enzyme';defs(el,svg);
 el('rect',{x:7,y:7,width:360,height:326,rx:16,fill:'#f4f9ff',stroke:'#cce0f1'});el('rect',{x:376,y:7,width:287,height:326,rx:16,fill:'#f4fbfa',stroke:'#cce6e0'});
 txt(svg,185,34,'拖動試管換水浴',{'font-size':23});txt(svg,519,34,'放大觀察',{'font-size':23});
 for(let i=0;i<temps.length;i++)bath(centres[i],temps[i],temps[i]===s.temp);
 const x=centres[temps.indexOf(s.temp)],col=s.enzyme==='amylase'?mix('#26387c','#dfba6a',Math.min(1,r.act)):'#f1e7d9';
 tube=el('g',{'data-handle':'tube',tabindex:0,role:'slider','aria-label':'試管水浴','aria-valuemin':0,'aria-valuemax':60,'aria-valuenow':s.temp});
 el('path',{d:'M'+(x-20)+' 61V211a20 20 0 0 0 40 0V61',fill:'url(#ez-glass)',stroke:'#557fa5','stroke-width':3},tube);
 el('path',{d:'M'+(x-16)+' 147Q'+x+' 151 '+(x+16)+' 147V211a16 16 0 0 1 -32 0Z',fill:col,'data-reagent':s.enzyme==='amylase'?'iodine':'protein'},tube);
 if(s.enzyme==='pepsin')for(let i=0;i<4;i++){let z=8*(1-Math.min(1,r.act));if(z>1)el('rect',{x:x-12+(i%2)*13,y:177+Math.floor(i/2)*17,width:z,height:z,rx:2,fill:'#fff7e3',stroke:'#bcae97'},tube)}
 el('ellipse',{cx:x,cy:61,rx:21,ry:5,fill:'#fff7',stroke:'#557fa5','stroke-width':2},tube);el('path',{d:'M'+(x-11)+' 72V202',stroke:'#fff','stroke-width':4,'stroke-linecap':'round',opacity:.8},tube);
 el('rect',{x:x-18,y:83,width:36,height:36,rx:8,fill:r.den?'#f5d7ce':'#d8eaff',stroke:r.den?'#b75d4b':'#6393be'},tube);
 txt(tube,x,109,S.sample.toUpperCase(),{'font-size':23,fill:r.den?'#a63e30':'#235e92'});
 el('rect',{x:x-27,y:53,width:54,height:181,fill:'transparent'},tube);
 // Molecular appearance: heat history is irreversible in the model; low temperature alone does not denature.
 const g=el('g',{transform:'translate(0 0)'});
 if(r.den){
  el('path',{d:'M405 146q15 -55 35 -10t39 -12t40 18t47 -5t45 14',fill:'none',stroke:'#a1998e','stroke-width':13,'stroke-linecap':'round'},g);
  substrate(el,g,s.enzyme,447,199,5);
  txt(svg,519,258,'高溫變性',{'font-size':23,fill:'#a34534'});
  txt(svg,519,285,'冷卻也不恢復',{'font-size':20,fill:'#a34534'});
 }else{
  const incompatible=r.pf<.5;
  enzymeShape(el,g,464,157,54,incompatible,incompatible?'url(#ez-enz-bad)':'url(#ez-enz)');
  if(r.kind==='active'){substrate(el,g,s.enzyme,498,157,1);substrate(el,g,s.enzyme,554,133,2,-14);substrate(el,g,s.enzyme,553,183,2,13);}
  else substrate(el,g,s.enzyme,521,117,4);
  txt(svg,519,246,r.kind==='active'?'受質結合、分解':incompatible?'pH 不適合':'低溫作用較慢',{'font-size':22,fill:r.kind==='active'?'#227964':'#986923'});
  txt(svg,519,272,s.enzyme==='amylase'?'澱粉受質':'蛋白質受質',{'font-size':19});
 }
 txt(svg,519,310,'相對活性 '+percent(r),{'font-size':21,fill:r.den?'#a34534':'#237794'});
 placeOverlay();
}
function updateTemp(T){const s=current();s.temp=T;s.heated||=T>=60;render()}
function render(){
 const s=current(),r=model(s);scene(s,r);
 $('#coach').hidden=!S.guide;$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 for(const key of ['sample','temp','ph'])$$('button[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(key==='sample'?S.sample:s[key]))));
 for(const id of ['a','b'])set('button[data-sample='+id+']','樣本 '+id.toUpperCase()+' · '+percent(model(S[id])));
 $('#ph').value=s.ph;set('#ph-label','pH '+s.ph);set('#temp-label',s.temp+'°C');set('#enzyme-label',names[s.enzyme]);
 set('#stage-title','樣本 '+S.sample.toUpperCase()+' · '+names[s.enzyme]);set('#hint','拖動試管');
 set('#purpose','觀察溫度、酸鹼度和高溫變性。');set('#focus','分子形狀、受質殘留及相對活性。');
 set('#coach-message',r.den?(s.temp>=60?'把這支試管拖回 37°C，看變性會不會恢復。':'切到另一份樣本，調到相同溫度及 pH 比較。'):s.temp===0?'試著拖回 37°C，觀察低溫能否恢復。':s.ph!==r.opt?'把 pH 調至 '+r.opt+'，看看活性如何改變。':'把試管拖到 0°C 或 60°C，與另一份樣本比較。');
 set('#legend',s.enzyme==='amylase'?'碘液顏色示意：藍黑色代表仍有澱粉；不是活性的定量測量。':'蛋白質殘留示意：分解程度用小塊表示，不使用碘液。');
 $('#readouts').innerHTML='<div><span>水浴</span><b>'+s.temp+'°C</b></div><div><span>pH</span><b>'+s.ph+'</b></div><div><span>相對活性</span><b id="activity" data-activity="'+r.act+'">'+percent(r)+'</b></div>';
 $('#observation').innerHTML='<div class="status"><span>樣本 '+S.sample.toUpperCase()+'</span><strong>'+ (r.den?'已變性 · 不可逆':r.kind==='active'?'相對活性較高':'相對活性較低')+'</strong><p>最適 pH '+r.opt+'；本模型最適溫度約 37°C。</p></div>'+['a','b'].map(id=>{let a=S[id],v=model(a);return '<div class="sample-card '+(id===S.sample?'active ':'')+(v.den?'den':'')+'" data-card="'+id+'" data-activity="'+v.act+'" data-heated="'+a.heated+'"><h3><span>樣本 '+id.toUpperCase()+' · '+names[a.enzyme]+'</span><strong>'+percent(v)+'</strong></h3><div class="bar"><i style="width:'+v.act*100+'%"></i></div><p>'+a.temp+'°C · pH '+a.ph+' · '+(v.den?'已高溫變性':'未高溫變性')+'</p></div>'}).join('');
 set('#model-note','相同酵素、溫度與 pH 可比較熱歷史。低溫只降低活性；本模型達 60°C 即不可逆變性。實際變性受酵素種類、時間及條件影響。');
}
$$('button[data-sample]').forEach(b=>{
 const select=()=>{if(S.sample===b.dataset.sample)return;S.sample=b.dataset.sample;drag=null;render()};
 let tap=null;b.onclick=select;
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)tap={id:e.pointerId,x:e.clientX,y:e.clientY}});
 b.addEventListener('pointercancel',()=>{tap=null});
 b.addEventListener('pointerup',e=>{if(tap&&e.pointerId===tap.id&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<10)select();tap=null});
});
$$('button[data-temp]').forEach(b=>b.onclick=()=>updateTemp(Number(b.dataset.temp)));
$$('button[data-ph]').forEach(b=>b.onclick=()=>{current().ph=Number(b.dataset.ph);render()});
$('#ph').addEventListener('input',e=>{current().ph=Number(e.target.value);render()});
$$('button[data-enzyme]').forEach(b=>b.onclick=()=>{const s=current();S[S.sample]=fresh(b.dataset.enzyme,s.temp,s.ph);render()});
$('#reset').onclick=()=>{const s=current();S[S.sample]=fresh(s.enzyme,s.temp,s.ph);render()};
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;render()};
wrap.addEventListener('pointerdown',e=>{if(!(e.target===overlay||e.target.closest('[data-handle]'))||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,temp:current().temp};wrap.setPointerCapture(e.pointerId);e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const scale=svg.getScreenCTM().a,dx=(e.clientX-drag.x)/scale,dy=(e.clientY-drag.y)/scale;tube.setAttribute('transform','translate('+dx+' '+Math.min(0,dy)+')')});
wrap.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const x=centres[temps.indexOf(drag.temp)]+(e.clientX-drag.x)/svg.getScreenCTM().a,n=centres.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(centres[best]-x)?i:best,0);drag=null;updateTemp(temps[n])});
wrap.addEventListener('pointercancel',()=>{if(drag){drag=null;render()}});
svg.addEventListener('keydown',e=>{if(!e.target.closest('[data-handle]'))return;let i=temps.indexOf(current().temp);if(e.key==='Home')i=0;else if(e.key==='End')i=2;else if(['ArrowRight','ArrowUp'].includes(e.key))i++;else if(['ArrowLeft','ArrowDown'].includes(e.key))i--;else return;e.preventDefault();updateTemp(temps[Math.max(0,Math.min(2,i))]);tube.focus()});
render();
