import { calculate } from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], MAX=1930;
let mode='cell',time=0,playing=false,raf=0,last=0,guide=true;
const model=m=>calculate('cell-electrolysis',{mode:m,amp:1,time});
const f=(v,n=3)=>Number(v.toFixed(n)).toString(), mass=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(3)+' g';
const texts={
 cell:['鋅銅電池','觀察化學能轉為電能時，兩片金屬的變化。','燈泡是否亮、電子流向及鋅片與銅片的表面。','從 0 秒開始放電，看鋅片哪裡變薄、銅片哪裡增加。','模型：鋅、銅與硫酸銅溶液的理想化反應；以固定反應速率呈現，非實際電池電流測量。','金屬外觀變化為放大示意，藍色深淺代表溶液中 Cu²⁺ 的相對變化。'],
 water:['電解水：兩極的氣體','比較負極與正極產生氣體的體積。','同刻度試管的水位、氣體柱及氣泡。','拖時間，觀察哪支試管的水位下降較多。比較約 16 分和 32 分。','理想模型：相同溫度與壓力下，氣體體積和莫耳數成正比。水中含少量電解質輔助導電。','兩支集氣管同一刻度，留白表示氣體，不是白色液體。'],
 cu:['碳棒與銅棒：同步電解','比較改變電極材料對溶液顏色和兩極變化的影響。','負極析銅、正極氣泡或變薄，及藍色溶液的深淺。','同步通電，兩杯開始時一樣藍。看看哪杯愈來愈淡、哪杯保持原色。','理想模型：以相同電流與時間比較；銅棒正極溶出的 Cu²⁺ 補回負極析銅消耗量。','電極的溶解與鍍層厚度放大示意。兩杯溶液顏色用同一尺度。']
};
function stop(){playing=false;last=0;cancelAnimationFrame(raf)}
function bubbles(x,top,bottom,n,kind){
 const count=Math.max(0,n);return Array.from({length:count},(_,i)=>{const px=x+((i*17)%21-10),py=bottom-((i*31+time/5)%Math.max(1,bottom-top));return `<circle class="bubble ${kind}" cx="${px}" cy="${py}" r="${2+(i%3)*.7}" fill="#f7ffff" stroke="#4b95b6" stroke-width="1"/>`}).join('')
}
function electrode(x,kind,delta,id){
 const base=kind==='c'?16:22,ratio=Math.min(1,Math.abs(delta)/.654),thick=delta>0?base+12*ratio:base-11*ratio;
 return `<g data-electrode="${id}" data-mass="${delta}"><rect x="${x-base/2}" y="87" width="${base}" height="55" rx="3" fill="url(#${kind})" stroke="#415c6b" stroke-width="1.4"/><path class="electrode-body" d="M${x-base/2} 142 L${x-thick/2} 151 V252 H${x+thick/2} V151 L${x+base/2} 142Z" fill="url(#${kind})" stroke="#415c6b" stroke-width="1.4" data-width="${thick}"/>${delta>0?`<path class="deposit" d="M${x-thick/2} 151 V252 M${x+thick/2} 151V252" stroke="#d8783e" stroke-width="${2+5*ratio}" stroke-linecap="round"/>`:''}</g>`;
}
function defs(id){return `<defs>${[['zn','#8598a8','#e0e6ed','#7e939f'],['cu','#a6542c','#f6b176','#ae5d32'],['c','#29323b','#687683','#27343e']].map(([k,a,b,c])=>`<linearGradient id="${k}-${id}"><stop stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}<radialGradient id="lamp-${id}"><stop stop-color="#ffd77a" stop-opacity=".95"/><stop offset="1" stop-color="#f9d360" stop-opacity="0"/></radialGradient><marker id="arrow-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#196f9b"/></marker></defs>`}
function power(id,isCell,on){
 if(isCell)return `<ellipse cx="150" cy="39" rx="52" ry="37" fill="url(#lamp-${id})" opacity="${on?1:0}"/><circle class="bulb" cx="150" cy="36" r="24" fill="${on?'#ffed9c':'#f2f5f7'}" stroke="#657986" stroke-width="2"/><path d="M139 49L145 32L155 32L161 49" fill="none" stroke="#977947" stroke-width="2"/><rect x="137" y="53" width="26" height="16" rx="3" fill="#8b9ba7"/><path d="M83 88V61H137M163 61H217V88" fill="none" stroke="#465e6c" stroke-width="3"/>${on?`<path class="flow" d="M83 79V61H127" stroke="#196f9b" stroke-width="2.5" fill="none" marker-end="url(#arrow-${id})"/><path class="flow" d="M173 61H217V79" stroke="#196f9b" stroke-width="2.5" fill="none" marker-end="url(#arrow-${id})"/><text x="101" y="51" class="small">e⁻</text><text x="195" y="51" class="small">e⁻</text>`:''}`;
 return `<rect x="95" y="8" width="110" height="52" rx="9" fill="#2a4757"/><text x="150" y="29" text-anchor="middle" style="fill:#d3f6e3;font-size:14px">直流電源</text><text x="150" y="48" text-anchor="middle" style="fill:#fff"> ${on?'通電中':'待開始'}</text><circle cx="110" cy="60" r="5" fill="#536472"/><circle cx="190" cy="60" r="5" fill="#c94f40"/><path d="M110 60V71H83V88M190 60V71H217V88" fill="none" stroke="#485e6f" stroke-width="3"/><path d="M190 60V71H217V88" fill="none" stroke="#c94f40" stroke-width="2"/>${on?`<path class="flow" d="M110 66V71H83V84" stroke="#196f9b" stroke-width="2" fill="none" marker-end="url(#arrow-${id})"/><path class="flow" d="M217 84V71H190V65" stroke="#196f9b" stroke-width="2" fill="none" marker-end="url(#arrow-${id})"/>`:''}`;
}
function beaker(m,id){
 const r=model(m),frac=time/MAX,on=time>0,cell=m==='cell',carbon=m==='cuC',left=cell?'zn':carbon?'c':'cu',right=carbon?'c':'cu';
 const blue=(cell||carbon) ? .8-.5*frac : .8;
 const color=`rgba(57,148,218,${blue})`;
 const ions=Array.from({length:Math.round(14*blue/.8)},(_,i)=>{const x=42+(i*37)%216,y=158+(i*23)%82;if(Math.abs(x-83)<18||Math.abs(x-217)<18)return '';return `<circle class="ion" cx="${x}" cy="${y}" r="5" fill="#2774b7" opacity=".7"/>`}).join('');
 const leftMass=r.negMass,rightMass=r.posMass;
 const leftLabel=cell?'鋅片（−）':carbon?'碳棒（−）':'銅棒（−）',rightLabel=cell?'銅片（＋）':carbon?'碳棒（＋）':'銅棒（＋）';
 return `<svg viewBox="0 0 300 304" role="img" aria-label="${leftLabel} ${mass(leftMass)}，${rightLabel} ${mass(rightMass)}">${defs(id)}
 <path class="solution" data-blue="${blue}" d="M34 142V254Q34 267 47 267H253Q266 267 266 254V142Z" fill="${color}"/>
 <path d="M34 132V254Q34 267 47 267H253Q266 267 266 254V132" fill="none" stroke="#598ba3" stroke-width="2.5"/><path d="M35 142Q150 149 265 142" fill="none" stroke="#fff" stroke-width="2"/><path d="M42 150V252" stroke="#fff" stroke-width="4" opacity=".45"/>${ions}
 ${electrode(83,left,leftMass,'neg').replaceAll('url(#'+left+')','url(#'+left+'-'+id+')')}${electrode(217,right,rightMass,'pos').replaceAll('url(#'+right+')','url(#'+right+'-'+id+')')}
 ${carbon&&on?bubbles(217,154,236,9,'oxygen'):''}${power(id,cell,on)}
 <rect x="34" y="94" width="98" height="37" rx="7" fill="#f8fdff" fill-opacity=".96" stroke="#bad4df"/><rect x="168" y="94" width="98" height="37" rx="7" fill="#f8fdff" fill-opacity=".96" stroke="#bad4df"/>
 <text x="83" y="108" text-anchor="middle" class="label">${leftLabel}</text><text x="217" y="108" text-anchor="middle" class="label">${rightLabel}</text>
 <text x="83" y="126" text-anchor="middle">${mass(leftMass)}</text><text x="217" y="126" text-anchor="middle">${carbon&&on?'產生氧氣':mass(rightMass)}</text>
 <rect x="99" y="274" width="102" height="22" rx="11" fill="#e6f6ff" stroke="#87bad4"/><text x="150" y="289" text-anchor="middle" class="small">${cell||carbon?(on?'藍色逐漸變淡':'原始藍色'):'藍色不變'}</text></svg>`;
}
function water(){
 const r=model('water'),on=time>0,hs=r.h2*1000,os=r.o2*1000,gas=(x,mmol,kind,label)=>{
 const h=mmol*12,y=77+h,clip='tube-'+kind;
 return `<defs><clipPath id="${clip}"><rect x="${x-27}" y="77" width="54" height="176" rx="4"/></clipPath></defs>
 <rect x="${x-27}" y="77" width="54" height="176" rx="4" fill="#bce4f7"/>
 <rect class="gas" data-gas="${kind}" x="${x-27}" y="77" width="54" height="${h}" clip-path="url(#${clip})" fill="#fff"/>
 <path d="M${x-27} 253V81Q${x-27} 77 ${x-23} 77H${x+23}Q${x+27} 77 ${x+27} 81V253" fill="none" stroke="#597e92" stroke-width="2"/><path d="M${x-23} ${y}H${x+23}" stroke="#518aa4" stroke-width="1.6"/>
 <path d="M${x-20} 97V232" stroke="#fff" stroke-width="3" opacity=".65"/>
 ${[0,2,4,6,8,10].map(n=>`<path d="M${x+28} ${77+n*12}h5" stroke="#567c91"/><text x="${x+35}" y="${81+n*12}" class="small">${n}</text>`).join('')}
 <rect x="${x-4}" y="223" width="8" height="31" rx="3" fill="#425260"/>${on?bubbles(x,Math.max(y+5,100),250,kind==='h2'?12:6,kind):''}
 <text x="${x}" y="66" text-anchor="middle" class="label">${label}</text><text x="${x}" y="280" text-anchor="middle">${f(mmol,2)} mmol</text>`
 };
 return `<svg viewBox="0 0 300 312" role="img" aria-label="氫氣 ${f(hs)} mmol，氧氣 ${f(os)} mmol"><path d="M31 164V260Q31 270 42 270H258Q269 270 269 260V164Z" fill="#d7f0f9" stroke="#6d9eb4" stroke-width="2"/><path d="M83 253V261H17V28H102M217 253V261H283V28H198" stroke="#526b7b" fill="none" stroke-width="2.5"/><path d="M217 253V261H283V28H198" stroke="#c94e47" fill="none" stroke-width="1.7"/><rect x="102" y="8" width="96" height="37" rx="8" fill="#2a4757"/><text x="150" y="23" text-anchor="middle" style="fill:#e0f7e8;font-size:12px">直流電源</text><text x="150" y="37" text-anchor="middle" style="fill:#fff;font-size:11px">${on?'通電中':'待開始'}</text>${gas(83,hs,'h2','H₂（−）')}${gas(217,os,'o2','O₂（＋）')}<text x="150" y="300" text-anchor="middle" class="small">氣體刻度（mmol，等比示意）</text></svg>`;
}
function render(){
 const d=texts[mode],r=model(mode==='cu'?'cuC':mode),r2=mode==='cu'?model('cuCu'):null;
 $('#stage-title').textContent=d[0];$('#purpose').textContent=d[1];$('#observe').textContent=d[2];$('#coach-message').textContent=d[3];$('#model-note').textContent=d[4];$('#caption').textContent=d[5];
 $('#time').value=time;$('#time-out').textContent=time+' s';$('#play').textContent=playing?'Ⅱ 暫停':time===MAX?'↻ 重播':mode==='cell'?'▶ 放電':'▶ 通電';
 $$('.quick-times button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.time===time)));
 $('#scenes').className='scene-grid'+(mode==='cu'?' dual':'')+(playing?' running':'');
 const card=(name,svg,tag)=>`<article class="chem-card" data-kind="${tag}"><h3>${name}</h3>${svg}</article>`;
 if(mode==='water'){
  $('#scenes').innerHTML=card('負極／正極集氣管',water(),'water');
  $('#compare').innerHTML=`<div class="result-note">負極氫氣 H₂<b>${f(r.h2*1000)} mmol</b><div class="ratio-bar hydrogen" style="width:${r.h2*10000}%"></div></div><div class="result-note">正極氧氣 O₂<b>${f(r.o2*1000)} mmol</b><div class="ratio-bar oxygen" style="width:${r.o2*10000}%"></div></div><div class="result-note">氣體體積比<b>${time?'2：1':'尚未產生'}</b></div>`;
  $('#meaning').innerHTML='<strong>為什麼水位不一樣？</strong><p>相同時間，氫氣的莫耳數是氧氣兩倍，因此同溫同壓下，氫氣體積也是氧氣兩倍。</p>';
 }else if(mode==='cell'){
  $('#scenes').innerHTML=card('放電：鋅片 → 燈泡 → 銅片',beaker('cell','cell'),'cell');$('#compare').innerHTML=`<div class="result-note">負極鋅片<b>${mass(r.negMass)}</b></div><div class="result-note">正極銅片<b>${mass(r.posMass)}</b></div><div class="result-note">燈泡<b>${time?'亮起':'未亮'}</b>${r.flow}</div>`;
  $('#meaning').innerHTML='<strong>為什麼鋅變輕，銅變重？</strong><p>鋅失去電子成為鋅離子，電子經導線到銅極，銅離子得到電子而析出銅。</p>';
 }else{
  $('#scenes').innerHTML=card('A・碳棒',beaker('cuC','carbon'),'cuC')+card('B・銅棒',beaker('cuCu','copper'),'cuCu');
  const row=(a,b,c)=>`<div class="row-mass"><span>${a}</span><b>${b}</b><b>${c}</b></div>`;$('#compare').innerHTML=row('電極','A 碳棒','B 銅棒')+row('負極質量',mass(r.negMass),mass(r2.negMass))+row('正極質量',mass(r.posMass),mass(r2.posMass))+row('正極氧氣',f(r.o2*1000)+' mmol','0 mmol')+row('溶液',time?'藍色變淡':'原始藍色','藍色不變');
  $('#meaning').innerHTML='<strong>為什麼只有 A 杯變淡？</strong><p>兩杯負極都析銅。碳棒正極不補充銅離子，銅棒正極卻會溶出銅離子，補回消耗量。</p>';
 }
}
function setTime(t){stop();time=t;render()}
function tick(ts){if(!playing)return;if(!last)last=ts;const n=Math.floor((ts-last)/55);if(n){time=Math.min(MAX,time+n*10);last+=n*55;if(time===MAX)stop();render()}if(playing)raf=requestAnimationFrame(tick)}
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;$$('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));setTime(0)}));
$('#time').addEventListener('input',e=>setTime(+e.target.value));$$('[data-time]').forEach(b=>b.addEventListener('click',()=>setTime(+b.dataset.time)));
$('#reset').addEventListener('click',()=>setTime(0));$('#rewind').addEventListener('click',()=>setTime(0));$('#play').addEventListener('click',()=>{if(playing){stop();render();return}if(time===MAX)time=0;playing=true;last=0;render();raf=requestAnimationFrame(tick)});
$('#guide-toggle').addEventListener('click',()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導'});
render();
