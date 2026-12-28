import {calculate} from '../../../scripts/science/models.mjs';
import {defs,skin,thermo} from './free-art.mjs?v=3';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),NS='http://www.w3.org/2000/svg';
const S={mode:'temp',env:25,carb:0,exercise:0,insulin:'normal',guide:true};
const model=()=>calculate('homeostasis',S),envs=[10,25,35],reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(tag,a,g=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))if(v!=null)n.setAttribute(k,v);g.append(n);return n};
const txt=(g,x,y,t,a={})=>{let n=el('text',{x,y,'text-anchor':'middle','font-size':19,'font-weight':750,fill:'#294a51',...a},g);n.textContent=t;return n};
const set=(sel,text)=>$(sel).textContent=text;
const fmt=n=>String(Math.round(n*10)/10);
const metric=(name,val)=>'<div><span>'+name+'</span><b>'+val+'</b></div>';
const row=(name,val)=>'<div class="obs-row"><i></i><b>'+name+'</b><span class="data">'+val+'</span></div>';
const modeNote='數值與時間均為簡化的虛構模型；不是人體量測、診斷標準或用藥建議。';
let drag=null;
const touch=$('#thermo-touch'),wrap=$('#scene-wrap');
function placeTouch(){
 touch.hidden=S.mode!=='temp';
 if(touch.hidden)return;
 const b=svg.querySelector('[data-handle]')?.getBoundingClientRect(),w=wrap.getBoundingClientRect();
 if(b)Object.assign(touch.style,{left:(b.left-w.left)+'px',top:(b.top-w.top)+'px',width:b.width+'px',height:b.height+'px'});
}
new ResizeObserver(placeTouch).observe(svg);

function skinScene(r){
 svg.setAttribute('viewBox','0 0 670 380');defs(el,svg);
 el('rect',{x:8,y:8,width:654,height:364,rx:18,fill:'#f1f9f7',stroke:'#d0e7df'});
 const g=el('g',{transform:'translate(-85 -94) scale(.85)'});
 skin(el,txt,g,r,reduce);
 txt(svg,237,30,'皮膚切面',{'font-size':19});
 const t=el('g',{'data-handle':'thermo',tabindex:0,role:'slider','aria-label':'環境溫度','aria-valuemin':10,'aria-valuemax':35,'aria-valuenow':S.env},svg);
 thermo(el,txt,t,596,64,280,S.env);
 el('rect',{x:563,y:44,width:66,height:266,fill:'transparent'},t);
 txt(svg,596,331,S.env+'°C',{'font-size':24,fill:'#147c82'});
 txt(svg,596,354,'上下拖動',{'font-size':16});
 txt(svg,248,347,r.kind==='cold'?'血管收縮・顫抖':r.kind==='hot'?'血管舒張・汗液蒸發':'調節較不明顯',{'font-size':19,fill:'#a83e39'});
}
function glucosePoints(state,r){
 const points=[[0,90]];
 if(state.carb)points.push([.5,r.peak],[r.recovery,90]);
 if(state.exercise){const start=Math.max(1,r.recovery);points.push([start,90],[start+.5,r.min],[start+1.5,90])}
 points.push([8,90]);return points;
}
function glucoseAt(state,r,t){
 const points=glucosePoints(state,r);
 for(let i=1;i<points.length;i++){const [a,u]=points[i-1],[b,v]=points[i];if(b>a&&t<=b)return u+(v-u)*(t-a)/(b-a)}
 return 90;
}
let glucoseTime=0,gPlaying=false,gLast=0,gRaf=0;
const scenario=key=>({...S,insulin:key==='normal'?'normal':S.insulin});
const getPhase=(state,r,t)=>{
 const start=Math.max(1,r.recovery);
 if(state.carb&&t>0&&t<=.5)return {kind:'meal',label:'葡萄糖由腸道進入血液',signal:false};
 if(state.carb&&t>.5&&t<r.recovery)return {kind:'uptake',label:state.insulin==='low'?'胰島素作用不足，血糖下降較慢':'胰島素促進組織攝取葡萄糖',signal:true};
 if(state.exercise&&t>start&&t<=start+.5)return {kind:'exercise',label:'運動時肌肉使用葡萄糖',signal:false};
 if(state.exercise&&t>start+.5&&t<start+1.5)return {kind:'liver',label:'升糖素訊號促使肝臟釋放葡萄糖',signal:true};
 return {kind:'steady',label:'模型血糖維持基準',signal:false};
};
function buildGlucose(){
 $('#glucose-pairs').innerHTML=['normal','selected'].map(key=>{
 const title=key==='normal'?'正常分泌參考組':S.insulin==='low'?'胰島素不足':'目前：正常分泌';
 return `<article class="glucose-panel" data-group="${key}"><h3>${title}</h3><svg class="glucose-drawing" viewBox="0 0 158 170" role="img" aria-label="${title}，腸道、血液、肝臟與組織細胞">
 <defs>
 <linearGradient id="gut-${key}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe1bc"/><stop offset="1" stop-color="#cd8b70"/></linearGradient>
 <linearGradient id="hepatic-${key}" x1="0" y1="0" x2="0.85" y2="1"><stop stop-color="#f3b9a0"/><stop offset=".5" stop-color="#cf7968"/><stop offset="1" stop-color="#a14d4a"/></linearGradient>
 <linearGradient id="vessel-wall-${key}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e1a093"/><stop offset=".45" stop-color="#f5c5b7"/><stop offset="1" stop-color="#d28a83"/></linearGradient>
 <linearGradient id="vessel-lumen-${key}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fbdad1"/><stop offset=".48" stop-color="#fff1e8"/><stop offset="1" stop-color="#f4b9af"/></linearGradient>
 <radialGradient id="glucose-bead-${key}" cx=".34" cy=".22" r=".8"><stop stop-color="#fff5b0"/><stop offset=".48" stop-color="#f3c34f"/><stop offset="1" stop-color="#cc8c14"/></radialGradient>
 <radialGradient id="cell-body-${key}" cx=".38" cy=".3" r=".85"><stop stop-color="#eff8df"/><stop offset=".65" stop-color="#c0e4cc"/><stop offset="1" stop-color="#87bda6"/></radialGradient>
 <radialGradient id="nucleus-${key}" cx=".3" cy=".3" r=".8"><stop stop-color="#a0d4ba"/><stop offset="1" stop-color="#468f82"/></radialGradient>
 <marker id="gold-arrow-${key}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#ba881c"/></marker><marker id="signal-arrow-${key}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#8d6bc3"/></marker></defs>
 <!-- Layered organ cutaways: the visual model keeps the same pathways and counts. -->
 <g data-art="intestine">
   <path d="M17 9Q13 3 22 3H56Q65 3 65 11V22Q65 30 55 29L50 27L45 31" fill="none" stroke="#a56f5f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M17 9Q13 3 22 3H56Q65 3 65 11V22Q65 30 55 29L50 27L45 31" fill="none" stroke="url(#gut-${key})" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M17 9Q10 15 15 24Q20 30 25 24" fill="none" stroke="#ae7666" stroke-width="7" stroke-linecap="round"/>
   <path d="M17 9Q10 15 15 24Q20 30 25 24" fill="none" stroke="#eec3a4" stroke-width="5.5" stroke-linecap="round"/>
   <path d="M27 10Q21 11 24 16T36 16Q42 16 41 11T51 11Q57 11 55 17Q52 22 43 21H31Q23 21 27 25T41 26" fill="none" stroke="#b17a65" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M27 10Q21 11 24 16T36 16Q42 16 41 11T51 11Q57 11 55 17Q52 22 43 21H31Q23 21 27 25T41 26" fill="none" stroke="#f2c6a2" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M21 2H53M63 12V20M29 9Q25 10 26 13" fill="none" stroke="#ffe8ce" stroke-width="1.15" stroke-linecap="round"/>
   <text x="39" y="38">腸道</text>
 </g>
 <g data-art="liver">
   <path d="M96 11Q101 4 115 4Q127 2 142 7Q150 11 147 19Q144 25 137 27L128 24Q119 32 108 30Q96 29 94 22Q92 16 96 11Z" fill="url(#hepatic-${key})" stroke="#925453" stroke-width="1.1"/>
   <path d="M129 6Q132 14 128 24M100 16Q110 8 124 8" stroke="#a65d54" stroke-width="1.15" fill="none" opacity=".8"/>
   <path d="M98 13Q106 6 120 7" stroke="#ffddbe" stroke-width="1.6" fill="none" opacity=".85" stroke-linecap="round"/>
   <path d="M117 26Q119 21 124 22" stroke="#f5bd9b" fill="none" stroke-width="1.4"/>
   <text x="123" y="38">肝臟</text>
 </g>
 <g data-art="vessel">
   <rect x="4" y="54" width="150" height="47" rx="19" fill="url(#vessel-wall-${key})" stroke="#b66e72" stroke-width="1.1"/>
   <rect x="8" y="58" width="142" height="39" rx="15" fill="url(#vessel-lumen-${key})" stroke="#d69089" stroke-width="1.1"/>
   <path d="M22 57H135M22 98H135" fill="none" stroke="#fbe4d7" stroke-width="1.5" stroke-linecap="round"/>
   ${[[22,77,-16],[58,78,16],[94,77,-10],[136,78,15]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})" opacity=".58"><ellipse rx="9" ry="3.7" fill="#d57677" stroke="#b75e65" stroke-width=".5"/><ellipse rx="4.6" ry="1.5" fill="#f5b6ac"/></g>`).join('')}
 </g>
 <text x="79" y="51">血液</text>
 ${Array.from({length:20},(_,i)=>`<circle class="blood-sugar" cx="${14+i%10*14.4}" cy="${68+Math.floor(i/10)*18}" r="4.5" fill="url(#glucose-bead-${key})" stroke="#aa7516" stroke-width=".85" visibility="hidden"/>`).join('')}
 <g data-art="cells">
 ${[31,79,127].map((x,i)=>`<g transform="translate(${x} 142)"><path d="M-22 -1Q-21 -12 -11 -15Q0 -17 13 -13Q23 -9 23 1Q21 12 10 15Q-3 17 -15 12Q-24 8 -22 -1Z" fill="url(#cell-body-${key})" stroke="#609c8b" stroke-width="1"/><path d="M-17 -6Q-14 -12 -7 -12M-19 4Q-17 10 -11 11M11 -11Q18 -8 18 -2" fill="none" stroke="#f6ffe9" stroke-width="1.2" stroke-linecap="round"/>
 <ellipse rx="7" ry="6" fill="url(#nucleus-${key})" stroke="#477f78" stroke-width=".8"/><circle cx="-1.5" cy="-1.5" r="2" fill="#c8ead5"/><path d="M-15 3q4 -4 6 0M10 5q4 -5 7 0M11 -5q3 -3 6 0" fill="none" stroke="#70aa92" stroke-width="1.2" stroke-linecap="round"/></g>`).join('')}
 </g>
 <text x="79" y="168">肌肉等組織細胞</text>
 <g class="move-meal" visibility="hidden"><path d="M39 39V57" stroke="#ba881c" stroke-width="2.4" fill="none" marker-end="url(#gold-arrow-${key})"/><circle class="travel-dot" r="4.5" fill="#e9b540" stroke="#b28416"/></g>
 <g class="move-uptake" visibility="hidden"><path d="M79 101V127" stroke="#ba881c" stroke-width="2.4" fill="none" marker-end="url(#gold-arrow-${key})"/><circle class="travel-dot" r="4.5" fill="#e9b540" stroke="#b28416"/></g>
 <g class="move-liver" visibility="hidden"><path d="M123 37V58" stroke="#ba881c" stroke-width="2.4" fill="none" marker-end="url(#gold-arrow-${key})"/><circle class="travel-dot" r="4.5" fill="#e9b540" stroke="#b28416"/></g>
 <g class="signal-insulin" visibility="hidden"><rect x="3" y="105" width="58" height="18" rx="6" fill="#eee4fa"/><text x="32" y="117" style="fill:#624295;font-size:10px">胰島素訊號</text><path d="M62 114H75" stroke="#8d6bc3" stroke-width="2.5" stroke-dasharray="3 2" marker-end="url(#signal-arrow-${key})"/></g>
 <g class="signal-glucagon" visibility="hidden"><rect x="71" y="38" width="63" height="14" rx="5" fill="#eee4fa"/><text x="102" y="48" style="fill:#624295;font-size:9px">升糖素訊號</text></g>
 </svg><div class="glucose-result"><b data-blood></b><span class="glucose-phase"></span></div></article>`;
 }).join('');
 updateGlucose();
}
function updateGlucose(){
 set('#glucose-time',glucoseTime.toFixed(1)+' h');$('#glucose-scrub').value=glucoseTime;
 for(const key of ['normal','selected']){
  const panel=$('[data-group="'+key+'"]');if(!panel)continue;
  const state=scenario(key),r=calculate('homeostasis',state),v=glucoseAt(state,r,glucoseTime),p=getPhase(state,r,glucoseTime),count=Math.round(v/10),rel=glucoseTime%0.5/.5;
  panel.dataset.blood=String(v);panel.dataset.count=count;panel.dataset.phase=p.kind;panel.dataset.time=glucoseTime.toFixed(3);
  panel.querySelector('[data-blood]').textContent=fmt(v)+' mg/dL';panel.querySelector('.glucose-phase').textContent=p.label;
  [...panel.querySelectorAll('.blood-sugar')].forEach((o,i)=>o.setAttribute('visibility',i<count?'visible':'hidden'));
  for(const [kind,x,y,h,show] of [['meal',39,39,17,p.kind==='meal'],['uptake',79,101,25,['uptake','exercise'].includes(p.kind)],['liver',123,37,20,p.kind==='liver']]){
   const g=panel.querySelector('.move-'+kind);g.setAttribute('visibility',show?'visible':'hidden');
   const dot=g.querySelector('.travel-dot');dot.setAttribute('cx',x);dot.setAttribute('cy',y+h*(kind==='uptake'&&p.kind==='uptake'&&state.insulin==='low'?glucoseTime%1/1:rel));
  }
  const ins=panel.querySelector('.signal-insulin');ins.setAttribute('visibility',p.kind==='uptake'?'visible':'hidden');const signalArrow=ins.querySelector('path');signalArrow.setAttribute('stroke-dasharray',state.insulin==='low'?'2 5':'3 2');signalArrow.setAttribute('stroke-width',state.insulin==='low'?'1.5':'2.5');
  panel.querySelector('.signal-glucagon').setAttribute('visibility',p.kind==='liver'?'visible':'hidden');
 }
 const now=$('#curve-now');
 if(now&&S.mode==='glucose'){const val=glucoseAt(S,model(),glucoseTime);now.setAttribute('cx',66+glucoseTime/8*(638-66));now.setAttribute('cy',304-(val-40)/160*(304-44));}
}
function playGlucose(on){
 cancelAnimationFrame(gRaf);gPlaying=on;gLast=0;$('#glucose-play').textContent=on?'Ⅱ 暫停':glucoseTime>=8?'▶ 再比較':'▶ 同步播放';$('#glucose-play').setAttribute('aria-pressed',String(on));if(on)gRaf=requestAnimationFrame(glucoseTick);
}
function glucoseTick(t){if(!gPlaying)return;const dt=gLast?Math.min(.1,(t-gLast)/1000):0;gLast=t;glucoseTime=Math.min(8,glucoseTime+dt);updateGlucose();if(glucoseTime>=8)playGlucose(false);else gRaf=requestAnimationFrame(glucoseTick);}
function resetGlucose(){glucoseTime=0;playGlucose(false);updateGlucose();}
function glucoseScene(r){
 svg.setAttribute('viewBox','0 0 670 380');
 el('rect',{x:8,y:8,width:654,height:364,rx:18,fill:'#f5fcfa',stroke:'#d0e7df'});
 const L=66,R=638,T=44,B=304,x=h=>L+h/8*(R-L),y=v=>B-(v-40)/160*(B-T);
 el('rect',{x:L,y:y(110),width:R-L,height:y(80)-y(110),fill:'#d8f1e6'});
 for(const v of [40,80,120,160,200]){el('path',{d:'M'+L+' '+y(v)+'H'+R,stroke:'#cfdfdc','stroke-width':1});txt(svg,L-9,y(v)+5,v,{'text-anchor':'end','font-size':22})}
 for(let h=0;h<=8;h+=2){txt(svg,x(h),B+26,h+'h',{'font-size':22})}
 txt(svg,L,25,'血糖（mg/dL，示意）',{'text-anchor':'start','font-size':22});
 txt(svg,R-5,y(110)+16,'模型參考帶',{'text-anchor':'end','font-size':21,fill:'#247a61'});
 const points=glucosePoints(S,r);
 const d=points.map(([h,v],i)=>(i?'L':'M')+x(h)+' '+y(v)).join(' ');
 el('path',{d:d+'L'+R+' '+B+'H'+L+'Z',fill:'#e38a76',opacity:.13});
 el('path',{d,fill:'none',stroke:'#c6503c','stroke-width':4,'stroke-linejoin':'round','stroke-linecap':'round','data-curve':'true'});
 function point(h,v,caption,color,offset){el('circle',{cx:x(h),cy:y(v),r:7,fill:color,stroke:'white','stroke-width':2,'data-value':v});txt(svg,Math.max(85,x(h)+8),y(v)+offset,caption,{'text-anchor':'start','font-size':24,fill:color})}
 if(S.carb)point(.5,r.peak,fmt(r.peak),'#b54232',-13);
 if(S.exercise)point(Math.max(1,r.recovery)+.5,r.min,fmt(r.min),'#237fbc',27);
 el('circle',{id:'curve-now',cx:x(glucoseTime),cy:y(glucoseAt(S,r,glucoseTime)),r:6,fill:'#087f86',stroke:'white','stroke-width':2});
 txt(svg,350,356,S.carb&&S.exercise?'示意：餐後回穩，再運動':S.carb?'示意：餐後血糖變化':S.exercise?'示意：未進食的運動情境':'示意：沒有進食或運動',{'font-size':21});
}
function render(){
 const r=model(),temp=S.mode==='temp';svg.replaceChildren();svg.dataset.mode=S.mode;
 $('#temp-controls').hidden=!temp;$('#glucose-controls').hidden=temp;$('#glucose-visual').hidden=temp;
 const slot=temp?$('#glucose-control-home'):$('#glucose-control-slot');if($('#glucose-controls').parentElement!==slot)slot.append($('#glucose-controls'));$('#coach').hidden=!S.guide;
 $('#guide-toggle').setAttribute('aria-pressed',String(S.guide));set('#guide-toggle',S.guide?'余老師引導 ✓':'余老師引導');
 for(const key of ['mode','env','carb','exercise','insulin'])$$('[data-'+key+']').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset[key]===String(S[key])))});
 if(temp){
  skinScene(r);set('#stage-title','環境與體溫');set('#hint','拖動溫度計');set('#purpose','比較冷熱環境下的調節反應。');set('#focus','血管粗細、汗液與肌肉顫抖。');
  set('#coach-message',r.kind==='cold'?'看看血管變細、毛髮豎起，再換到 35°C 比較。':r.kind==='hot'?'觀察汗液與血管粗細，再換成 10°C 比較。':'把溫度計往上或往下拖，觀察皮膚怎麼變。');
  set('#legend','示意圖｜環境改變，核心體溫在模型中維持約 37°C');
  $('#readouts').innerHTML=metric('環境溫度',S.env+'°C')+metric('皮膚血管',r.vessel)+metric('核心體溫','約 37°C');
  set('#temp-label',S.env+'°C');
  $('#observation').innerHTML='<div class="status"><span>體溫恆定</span><strong>'+r.method+'</strong><p>核心體溫在此模型中維持約 37°C。</p></div>'+row('皮膚血管',r.vessel)+row('汗液',r.kind==='hot'?'增加':'較少')+row('肌肉顫抖',r.kind==='cold'?'增加':'不明顯')+'<p class="micro-note">實際人體的核心體溫會隨環境與生理狀態變動。</p>';
 }else{
  glucoseScene(r);buildGlucose();set('#stage-title','血糖與激素');set('#hint','自由切換情境');set('#purpose','比較進食、運動和激素調節的影響。');set('#focus','血液中葡萄糖增加、進入組織與回穩情形。');
  set('#coach-message',!S.carb&&!S.exercise?'先點 60g 醣類，再選胰島素不足，同步播放比較兩組。':S.carb&&S.insulin==='low'?'同步播放，看看哪組血液留下較多葡萄糖、回穩較慢。':S.exercise?'同步播放，看看運動時葡萄糖進入肌肉、血糖下降。':'切換胰島素不足，同步播放比較血液中的黃點與回穩。');
  set('#legend','同一座標尺度｜折線為概念示意，非人體實測曲線');
  $('#readouts').innerHTML=metric('峰值',fmt(r.peak)+' mg/dL')+metric('低點',fmt(r.min)+' mg/dL')+metric('餐後回穩',r.recovery?'約 '+r.recovery+'h':'不適用');
  set('#meal-label',S.carb?'60g':'不進食');set('#insulin-label',S.insulin==='low'?'不足':'正常');set('#exercise-label',S.exercise?'30 分':'0 分');
  let desc=S.carb&&S.insulin==='low'?'胰島素不足情境：峰值更高、餐後回穩較慢。':S.carb?'進食後升高，胰島素作用使血糖下降。':S.exercise?'運動消耗葡萄糖；低於模型參考帶時升糖素參與調節。':'目前模型血糖維持在基準值。';
  if(S.carb&&S.exercise)desc+=' 圖中運動安排於餐後回穩之後。';
  $('#combined-cue').hidden=!(S.carb&&S.exercise);
  $('#observation').innerHTML='<div class="status"><span>血糖恆定（模型）</span><strong>'+ (r.hormones.length?r.hormones.join('、')+' 參與調節':'未達模型調節門檻')+'</strong><p>'+desc+'</p></div>'+row('胰島素',r.peak>110?(S.insulin==='low'?'作用不足情境':'促進血糖下降'):'未達模型門檻')+row('升糖素',r.min<80?'促進血糖上升':'未達模型門檻')+row('模型起始值','90 mg/dL');
 }
 set('#model-note',modeNote);placeTouch();
}
for(const key of ['mode','env','carb','exercise','insulin'])$$('button[data-'+key+']').forEach(b=>b.addEventListener('click',()=>{const v=['env','carb','exercise'].includes(key)?Number(b.dataset[key]):b.dataset[key];if(S[key]!==v&&key!=='env')resetGlucose();S[key]=v;drag=null;render()}));
$('#guide-toggle').addEventListener('click',()=>{S.guide=!S.guide;render()});
$('#reset').addEventListener('click',()=>{if(S.mode==='temp')S.env=25;else {Object.assign(S,{carb:0,exercise:0,insulin:'normal'});resetGlucose();}render()});
$('#glucose-play').onclick=()=>{if(gPlaying){playGlucose(false);return;}if(glucoseTime>=8)resetGlucose();playGlucose(true)};
$('#glucose-scrub').oninput=e=>{glucoseTime=+e.target.value;playGlucose(false);updateGlucose()};
$('#glucose-restart').onclick=resetGlucose;
wrap.addEventListener('pointerdown',e=>{if(!(e.target===touch||e.target.closest('[data-handle]'))||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,start:e.clientY,env:S.env};wrap.setPointerCapture(e.pointerId);e.preventDefault()});
wrap.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const scale=svg.getScreenCTM().a,delta=(drag.start-e.clientY)/scale;let n=envs.indexOf(drag.env)+Math.round(delta/60);S.env=envs[Math.max(0,Math.min(2,n))];render()});
wrap.addEventListener('pointerup',()=>{drag=null});
wrap.addEventListener('pointercancel',()=>{if(drag){S.env=drag.env;drag=null;render()}});
svg.addEventListener('keydown',e=>{if(!e.target.closest('[data-handle]'))return;let n=envs.indexOf(S.env);if(e.key==='Home')n=0;else if(e.key==='End')n=2;else if(['ArrowUp','ArrowRight'].includes(e.key))n++;else if(['ArrowDown','ArrowLeft'].includes(e.key))n--;else return;e.preventDefault();S.env=envs[Math.max(0,Math.min(2,n))];render();svg.querySelector('[data-handle]').focus()});
render();
