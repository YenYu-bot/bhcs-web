import { water, gas, mercury, ATM, WATER } from "./model.mjs";
"use strict";
const $=id=>document.getElementById(id),scene=$("scene"),plot=$("plot");
const profiles={water:{min:0,max:2,step:.1,initial:.8,title:"水槽壓力計",hint:"上下拖動探頭",label:"探頭深度",unit:"m"},gas:{min:.5,max:1,step:.05,initial:1,title:"密閉針筒",hint:"左右拖動活塞",label:"氣體體積",unit:"L"},air:{min:60,max:105,step:.1,initial:101.3,title:"水銀氣壓計",hint:"拖動外界氣壓滑桿",label:"外界氣壓",unit:"kPa"}};
const fluids={water:{density:1000,fill:"#1daee8",light:"#a7e8ff"},salt:{density:1030,fill:"#15a7ad",light:"#a5f3e9"},oil:{density:800,fill:"#efa32f",light:"#ffdc8b"}};
const state={mode:"water",water:.8,gas:1,air:101.3,liquid:"water"};
let guideOn=true,guidePhase={water:0,gas:0,air:0},guideKey="";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),fixed=(v,n=1)=>Number(v).toFixed(n),P=()=>profiles[state.mode],v=()=>state[state.mode];
const waterAt=(depth,density)=>water(depth).relative*density/WATER,gasAt=vol=>gas(vol).absolute,airAt=p=>mercury(p).height;
const badge=(x,y,value,unit,color="#0879d4")=>`<rect x="${x}" y="${y}" width="137" height="49" rx="13" fill="#fff" stroke="${color}" stroke-width="1.6"/><text x="${x+68.5}" y="${y+25}" text-anchor="middle" font-size="23" font-weight="900" fill="${color}">${value}</text><text x="${x+68.5}" y="${y+41}" text-anchor="middle" font-size="11" font-weight="700" fill="#587087">${unit}</text>`;
const defs=`<defs><linearGradient id="tank" x2="0" y2="1"><stop stop-color="#e8f8ff"/><stop offset="1" stop-color="#acdff6"/></linearGradient><linearGradient id="glass" x1="0" x2="1"><stop stop-color="#ebfbff"/><stop offset=".4" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#c7e7f6"/></linearGradient><linearGradient id="metal" x1="0" x2="1"><stop stop-color="#73a2ba"/><stop offset=".4" stop-color="#f4fbff"/><stop offset="1" stop-color="#709db7"/></linearGradient><filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#1b507a" flood-opacity=".16"/></filter><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#d9e9f5" stroke-width=".7"/></pattern></defs>`;
const base=()=>defs+`<rect x="12" y="12" width="576" height="326" rx="24" fill="#f1f9fe"/><rect x="12" y="12" width="576" height="326" rx="24" fill="url(#grid)"/><ellipse cx="300" cy="320" rx="230" ry="12" fill="#adcfe0" opacity=".22"/>`;
const t=(x,y,txt,color="#31506b",size=14,weight=700,anchor="middle")=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${txt}</text>`;
function waterScene(){
  const d=state.water,f=fluids[state.liquid],y=91+101*d,p=waterAt(d,f.density),pressureAngle=-130+260*(p/22);
  let scale="";for(let i=0;i<=4;i++){let yy=91+i*50.5;scale+=`<path d="M104 ${yy}h18" stroke="#547c98" stroke-width="1.5"/>`+t(98,yy+5,(i*.5).toFixed(1)+" m","#547c98",13,700,"end")}
  const rad=(pressureAngle-90)*Math.PI/180,px=482+Math.cos(rad)*38,py=147+Math.sin(rad)*38;
  return base()+`<rect x="120" y="59" width="250" height="254" rx="12" fill="url(#glass)" stroke="#4585ae" stroke-width="3" filter="url(#shadow)"/><rect x="124" y="91" width="242" height="216" rx="7" fill="${f.light}"/><path d="M124 91 Q152 84 180 91T236 91T292 91T348 91L366 91V307H124Z" fill="${f.fill}" opacity=".7"/><path d="M125 91H365" stroke="#fff" stroke-width="3"/>${scale}`+
    `<path d="M247 ${y}V44H482V86" fill="none" stroke="#31506b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M124 ${y}H239" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/><g data-handle="water" role="slider" aria-label="拖動探頭" aria-valuemin="0" aria-valuemax="2" aria-valuenow="${d}"><circle cx="247" cy="${y}" r="30" fill="#ffffff" opacity=".26"/><circle cx="247" cy="${y}" r="23" fill="#fff" stroke="#ff9a35" stroke-width="4"/><rect x="235" y="${y-8}" width="24" height="16" rx="6" fill="#f5a13b" stroke="#944c17" stroke-width="1.3"/><circle cx="247" cy="${y}" r="40" fill="transparent"/></g>`+
    `<circle cx="482" cy="147" r="62" fill="url(#metal)" stroke="#456b8b" stroke-width="2.4" filter="url(#shadow)"/><circle cx="482" cy="147" r="53" fill="#fff" stroke="#bed5e5" stroke-width="2"/>`+Array.from({length:11},(_,i)=>{const a=(-220+i*26)*Math.PI/180;return `<line x1="${482+Math.cos(a)*45}" y1="${147+Math.sin(a)*45}" x2="${482+Math.cos(a)*37}" y2="${147+Math.sin(a)*37}" stroke="#7895ab" stroke-width="2"/>`}).join("")+`<line x1="482" y1="147" x2="${px}" y2="${py}" stroke="#e86635" stroke-width="4" stroke-linecap="round"/><circle cx="482" cy="147" r="6" fill="#153253"/>`+t(482,183,"kPa","#587087",13)+badge(413,222,fixed(p),"相對水壓 kPa")+t(247,331,"深度 "+fixed(d)+" m","#0879d4",15);
}
function gasScene(){
 const vol=state.gas,p=gasAt(vol),end=416,x=end-vol*250,cy=180;let seed=19;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};let particles="";for(let i=0;i<25;i++){const cx=x+19+rnd()*(end-x-33),yy=cy-35+rnd()*70;particles+=`<circle cx="${cx}" cy="${yy}" r="5.5" fill="${i%3===0?"#13b8ce":"#297cdb"}" opacity=".82"/>`}
 return base()+`<rect x="157" y="126" width="260" height="108" rx="18" fill="url(#glass)" stroke="#658eaa" stroke-width="3" filter="url(#shadow)"/><rect x="${x+7}" y="132" width="${end-x-9}" height="96" fill="#d7f2ff" rx="7"/>${particles}<g data-handle="gas" role="slider" aria-label="拖動活塞" aria-valuemin=".5" aria-valuemax="1" aria-valuenow="${vol}"><rect x="${x-112}" y="163" width="112" height="34" rx="10" fill="url(#metal)" stroke="#497c9c" stroke-width="2"/><rect x="${x-122}" y="142" width="22" height="76" rx="9" fill="#ffa63d" stroke="#bc701f" stroke-width="2"/><rect x="${x-3}" y="130" width="13" height="100" rx="6" fill="#31506b"/><rect x="${x-127}" y="125" width="50" height="110" rx="15" fill="#f7ad4d" opacity=".12"/></g><rect x="417" y="166" width="21" height="28" rx="5" fill="#31506b"/><path d="M438 180H501V123" stroke="#31506b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="501" cy="90" r="43" fill="#fff" stroke="#73a0c1" stroke-width="4" filter="url(#shadow)"/>`+t(501,84,fixed(p),"#0879d4",19,900)+t(501,103,"kPa","#6a8399",11)+badge(432,233,fixed(p),"氣體壓力 kPa")+[1,.75,.5].map(w=>{const k=end-w*250;return `<path d="M${k} 236v12" stroke="#577d98" stroke-width="2"/>`+t(k,262,w.toFixed(2)+" L","#577d98",13)}).join("")+t(292,307,"密閉 · 氣量與溫度不變","#547c98",15);
}
function airScene(){
 const p=state.air,h=airAt(p),y=281-h*2.51;let ticks="";for(let i=0;i<=80;i+=10){const yy=281-i*2.51;ticks+=`<path d="M220 ${yy}h17" stroke="#617e94" stroke-width="1.5"/>`+t(211,yy+5,i,"#587087",13,700,"end")}
 let arrows="";for(const x of [155,185,365,395]){const a=24+(p-60)*.45;arrows+=`<path d="M${x} ${274-a}v${a-10}" stroke="#0b87d6" stroke-width="5" stroke-linecap="round"/><path d="M${x-7} 263l7 11 7-11" fill="none" stroke="#0b87d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`}
 return base()+`<rect x="132" y="273" width="287" height="42" rx="12" fill="url(#metal)" stroke="#6d99b3" stroke-width="2.5" filter="url(#shadow)"/><rect x="140" y="281" width="271" height="25" rx="6" fill="#92aec3"/><rect x="254" y="52" width="50" height="250" rx="23" fill="url(#glass)" stroke="#5b91b3" stroke-width="3"/><rect x="261" y="${y}" width="36" height="${301-y}" rx="8" fill="url(#metal)"/><ellipse cx="279" cy="${y}" rx="18" ry="4" fill="#f4f9fd" stroke="#83aabe" stroke-width="1.4"/>${ticks}<path d="M237 ${y}H260" stroke="#df793e" stroke-width="2.5" stroke-dasharray="4 4"/>${arrows}`+t(280,43,"近乎真空","#587087",13)+t(211,62,"cm","#587087",12)+badge(346,104,fixed(h),"水銀柱高度 cm")+t(278,335,"外界氣壓 "+fixed(p)+" kPa","#0879d4",15);
}
function graphData(){if(state.mode==="water")return {min:0,max:2,ymin:0,ymax:22,fn:x=>waterAt(x,fluids[state.liquid].density),title:"深度與水壓",caption:"深度（m） · 相對水壓（kPa）",ticks:[0,1,2],yt:[0,10,20]};
 if(state.mode==="gas")return {min:.5,max:1,ymin:90,ymax:210,fn:gasAt,title:"體積與氣壓",caption:"體積（L） · 絕對壓力（kPa）",ticks:[.5,.75,1],yt:[100,150,200]};
 return {min:60,max:105,ymin:40,ymax:80,fn:airAt,title:"氣壓與水銀柱",caption:"外界氣壓（kPa） · 柱高（cm）",ticks:[60,80,100],yt:[40,60,80]};}
function drawGraph(){
 const g=graphData(),X=x=>42+(x-g.min)/(g.max-g.min)*260,Y=y=>151-(y-g.ymin)/(g.ymax-g.ymin)*137;const line=Array.from({length:61},(_,i)=>{const x=g.min+(g.max-g.min)*i/60;return X(x)+","+Y(g.fn(x))}).join(" ");
 const x=X(v()),y=Y(g.fn(v()));
 plot.innerHTML=`<defs><linearGradient id="fillCurve" x2="0" y2="1"><stop stop-color="#39b8df" stop-opacity=".32"/><stop offset="1" stop-color="#39b8df" stop-opacity=".02"/></linearGradient></defs>`+g.yt.map(a=>`<path d="M42 ${Y(a)}H302" stroke="#ddeaf5" stroke-dasharray="4 4"/>`+t(34,Y(a)+4,a,"#638098",11,700,"end")).join("")+`<path d="M42 14V151H302" stroke="#a9bed2" stroke-width="1.4" fill="none"/><polygon points="42,151 ${line} 302,151" fill="url(#fillCurve)"/><polyline points="${line}" fill="none" stroke="#0879d4" stroke-width="3" stroke-linejoin="round"/><path d="M${x} 151V${y}H42" fill="none" stroke="#f19b3e" stroke-dasharray="4 4" stroke-width="1.7"/><circle cx="${x}" cy="${y}" r="9" fill="#f9c27b" opacity=".5"/><circle cx="${x}" cy="${y}" r="5" fill="#f49b35" stroke="white" stroke-width="2"/>`+g.ticks.map(a=>t(X(a),169,a,"#638098",11)).join("");
 $("graph-title").textContent=g.title;$("graph-caption").textContent=g.caption;plot.setAttribute("aria-label",g.title+"，目前 "+fixed(v(),state.mode==="gas"?2:1)+" 對應 "+fixed(g.fn(v())));
}
const setMetric=(id,l,a,u)=>{$(id+"-label").textContent=l;$(id).textContent=a;$(id+"-unit").textContent=u};
function showGuide(advance=false){
 const m=state.mode;
 if(advance && guideOn) guidePhase[m]=PressureGuide.advance(m,guidePhase[m],state);
 const info=PressureGuide.prompt(m,guidePhase[m],state);
 $("purpose-text").textContent=info.purpose;$("observe-text").textContent=info.observe;
 $("coach").hidden=!guideOn;$("guide-toggle").setAttribute("aria-pressed",String(guideOn));$("guide-toggle").textContent=guideOn?"余老師引導 ✓":"自由操作";
 const key=m+":"+info.phase+":"+info.text+":"+guideOn;
 if(key!==guideKey){
  guideKey=key;$("coach-message").textContent=info.text;$("coach-avatar").src="../../mini-lab/img/doc-"+info.pose+".png";
  const steps=$("coach-steps");steps.setAttribute("aria-label","引導 "+info.phase+" / "+info.total);
  steps.replaceChildren(...Array.from({length:info.total},(_,i)=>{const el=document.createElement("i");el.className=i<info.phase?"done":i===info.phase?"active":"";el.setAttribute("aria-hidden","true");return el;}));
 }
 $("fluids").querySelectorAll("button").forEach(b=>b.classList.toggle("guide-target",guideOn&&((info.target==="oil"&&b.dataset.liquid==="oil")||(info.target==="water-liquid"&&b.dataset.liquid==="water"))));
 $("slider").classList.toggle("guide-target",guideOn&&["water-depth","gas-volume","air-pressure"].includes(info.target));
}
function render(advance=false,deferGuide=false){
 const m=state.mode,p=P(),a=v();scene.dataset.mode=m;$("stage-title").textContent=p.title;$("hint").textContent=p.hint;$("slider-label").textContent=p.label;$("slider").min=p.min;$("slider").max=p.max;$("slider").step=p.step;$("slider").value=a;$("value").textContent=fixed(a,m==="gas"?2:1)+" "+p.unit;$("minimum").textContent=p.min+" "+p.unit;$("maximum").textContent=p.max+" "+p.unit;
 $("fluid-label").hidden=$("fluids").hidden=m!=="water";$("air-presets").hidden=m!=="air";document.querySelectorAll("[data-air]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.air)===a)));$("minus").disabled=a<=p.min;$("plus").disabled=a>=p.max;
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===m)));document.querySelectorAll("[data-liquid]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.liquid===state.liquid)));
 if(m==="water"){const density=fluids[state.liquid].density,pressure=waterAt(a,density);scene.innerHTML=waterScene();setMetric("primary","水壓（相對）",fixed(pressure),"kPa");setMetric("second","總壓力",fixed(ATM+pressure),"kPa");setMetric("third","液體密度",density,"kg/m³");}
 if(m==="gas"){scene.innerHTML=gasScene();setMetric("primary","氣體壓力",fixed(gasAt(a)),"kPa");setMetric("second","氣體體積",fixed(a,2),"L");setMetric("third","壓力 × 體積",fixed(ATM),"kPa·L");}
 if(m==="air"){scene.innerHTML=airScene();setMetric("primary","水銀柱高度",fixed(airAt(a)),"cm");setMetric("second","外界氣壓",fixed(a),"kPa");setMetric("third","相對大氣壓",fixed(a/ATM,2),"atm");}
 drawGraph();if(!deferGuide)showGuide(advance);
}
function setValue(n,deferGuide=false){const p=P(),next=clamp(Math.round(n/p.step)*p.step,p.min,p.max);const before=v();state[state.mode]=Number(next.toFixed(2));render(before!==v(),deferGuide);}
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{drag=null;scene.classList.remove("dragging");state.mode=b.dataset.mode;render()});document.querySelectorAll("[data-liquid]").forEach(b=>b.onclick=()=>{const prev=state.liquid;state.liquid=b.dataset.liquid;render(prev!==state.liquid)});document.querySelectorAll("[data-air]").forEach(b=>b.onclick=()=>setValue(Number(b.dataset.air)));$("slider").oninput=e=>setValue(Number(e.target.value));$("minus").onclick=()=>setValue(v()-(state.mode==="air"?1:P().step));$("plus").onclick=()=>setValue(v()+(state.mode==="air"?1:P().step));$("reset").onclick=()=>{state[state.mode]=P().initial;if(state.mode==="water")state.liquid="water";guidePhase[state.mode]=0;render()};$("guide-toggle").onclick=()=>{guideOn=!guideOn;showGuide(guideOn)};
// Some mobile browsers defer a synthetic click after a drag. Treat a short,
 // uncancelled touch on a native button as a tap; keyboard/mouse clicks still work.
document.querySelectorAll('button').forEach(button=>{
  if(typeof button.onclick!=="function")return;
  const action=button.onclick;let touch=null,lastTouch=-Infinity;
  button.onclick=e=>{
    if(e.detail!==0 && (e.pointerType==="touch" || (!e.pointerType && performance.now()-lastTouch<800)) && performance.now()-lastTouch<800)return;
    action.call(button,e);
  };
  button.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&!button.disabled)touch={id:e.pointerId,x:e.clientX,y:e.clientY};});
  button.addEventListener("pointercancel",e=>{if(touch?.id===e.pointerId)touch=null;});
  button.addEventListener("pointerup",e=>{
    if(touch?.id!==e.pointerId)return;
    const start=touch;touch=null;
    const r=button.getBoundingClientRect();
    if(button.disabled||Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
    lastTouch=performance.now();action.call(button,e);
  });
});
let drag=null;
function point(e){const p=scene.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(scene.getScreenCTM().inverse());}
scene.addEventListener("pointerdown",e=>{const handle=e.target.closest("[data-handle]");if(!handle||drag)return;e.preventDefault();const p=point(e);drag={id:e.pointerId,x:p.x,y:p.y,start:v(),mode:state.mode};scene.setPointerCapture(e.pointerId);scene.classList.add("dragging");});
scene.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId||drag.mode!==state.mode)return;const p=point(e);setValue(drag.mode==="water"?drag.start+(p.y-drag.y)/101:drag.start-(p.x-drag.x)/250,true);});
function endDrag(e){if(drag?.id===e.pointerId){const moved=v()!==drag.start;drag=null;scene.classList.remove("dragging");if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);showGuide(moved);}}
scene.addEventListener("pointerup",endDrag);scene.addEventListener("pointercancel",endDrag);scene.addEventListener("lostpointercapture",endDrag);
render();
