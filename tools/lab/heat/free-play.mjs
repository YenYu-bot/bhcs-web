import {sample,CONFIGS,POWER,INITIAL_TEMPERATURE,DURATION,displayTemperature} from '../../specific-heat-desk/model.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],fmt=n=>String(Math.round(n*10)/10),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const CAL_S=POWER/CONFIGS.water100.c;
let mode='material',time=0,playing=false,guide=true,last=0,raf=0;
const configs=()=>mode==='material'?['water100','iron100']:['iron100','iron200'];
const graphX=t=>35+t/60*266,graphY=t=>174-(t-20)/30*145;
const thermometer=t=>100*(t-20)/30;
function chamber(id,i){
 const c=CONFIGS[id],water=c.material==='water',heavy=id==='iron200',color=water?'#348dbd':'#b45f27';
 return `<article class="beaker" data-config="${id}" data-side="${i}"><h3>${c.label}</h3><svg viewBox="0 0 180 180" role="group" aria-label="${c.label}樣本、同刻度溫度計及共同電熱板">
 <defs><linearGradient id="water-${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b9eaff"/><stop offset="1" stop-color="#78bddb"/></linearGradient><linearGradient id="iron-${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c5c9ca"/><stop offset="1" stop-color="#6d7882"/></linearGradient></defs>
 <rect x="11" y="8" width="158" height="160" rx="13" fill="#fff8ef" stroke="#ead8bd"/>
 ${water?`<rect x="23" y="39" width="94" height="96" rx="9" fill="#fff" stroke="#7eb4ca" stroke-width="1.5"/><rect x="25" y="81" width="90" height="53" rx="5" fill="url(#water-${i})"/><path d="M26 81Q47 85 68 81T114 81" stroke="#e9faff" stroke-width="2" fill="none"/><path d="M31 46v72" stroke="white" stroke-width="4" opacity=".7"/>`:`<g data-iron-height="${heavy?58:29}"><rect x="28" y="${134-(heavy?58:29)}" width="85" height="${heavy?58:29}" rx="6" fill="url(#iron-${i})" stroke="#697780" stroke-width="1.5"/><path d="M34 ${140-(heavy?58:29)}H107" stroke="#eef0f0" stroke-width="2"/></g>`}
 <g><rect x="135" y="26" width="12" height="101" rx="6" fill="white" stroke="#bba48d" stroke-width="1.4"/><rect class="thermo-col" data-thermo x="138" y="126" width="6" height="0" rx="2.5" fill="#d85043"/><circle cx="141" cy="131" r="8.5" fill="#d85043" stroke="#b58279" stroke-width="1.2"/>
 ${[20,30,40,50].map(t=>`<path d="M147 ${126-thermometer(t)}h5" stroke="#987c61" stroke-width="1.1"/><text x="154" y="${130-thermometer(t)}" fill="#85664e" font-size="9.5">${t}°</text>`).join('')}</g>
 <text x="73" y="26" text-anchor="middle" font-size="12" fill="${color}" font-weight="800" data-temp-svg>20.0°C</text>
 <rect x="20" y="137" width="135" height="28" rx="7" fill="#5b5050"/><ellipse class="heat-glow" cx="72" cy="137" rx="49" ry="6" fill="#f4a246" opacity="0"/><circle cx="145" cy="151" r="7" fill="#e8d7c7"/>
 <g class="heat-knob" data-heat-knob="${i}" tabindex="0" role="button" aria-pressed="false" aria-label="兩電熱板同步開關"><circle cx="145" cy="151" r="15" fill="transparent"/><path d="M145 146v5" stroke="#7e563e" stroke-width="2.3" stroke-linecap="round"/></g>
 <text x="76" y="155" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">相同電熱板</text></svg>
 <div class="heat-total"><span>吸收熱量</span><b data-q>0 卡</b></div><div class="heat-tiles" aria-hidden="true">${'<i><em style="width:0"></em></i>'.repeat(15)}</div>
 <div class="cup-masses"><span>溫度<b data-temp>20.0°C</b></span><span>升高<b data-rise>0.0°C</b></span></div></article>`;
}
function build(){
 $('#samples').innerHTML=configs().map(chamber).join('');
 for(const knob of $$('[data-heat-knob]')){knob.addEventListener('click',toggle);knob.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}})}
 const [a,b]=configs();
 $('#graph').innerHTML=`<rect x="5" y="5" width="310" height="198" rx="11" fill="#fff9ef" stroke="#ead9bd"/>
 ${[20,30,40,50].map(t=>`<path d="M35 ${graphY(t)}H301" stroke="#f0e1c5"/><text x="30" y="${graphY(t)+4}" text-anchor="end" fill="#927154" font-size="11">${t}</text>`).join('')}
 ${[0,20,40,60].map(t=>`<text x="${graphX(t)}" y="188" text-anchor="middle" fill="#927154" font-size="11">${t}</text>`).join('')}
 <text x="35" y="19" fill="#927154" font-size="11">°C</text><text x="301" y="202" text-anchor="end" fill="#927154" font-size="11">秒</text>
 <path d="M35 ${graphY(20)}L301 ${graphY(sample(a,60).temperature)}" fill="none" stroke="#348dbd" stroke-width="3"/><path d="M35 ${graphY(20)}L301 ${graphY(sample(b,60).temperature)}" fill="none" stroke="#c77829" stroke-width="3"/>
 <circle data-marker="0" cx="35" cy="${graphY(20)}" r="6" fill="#348dbd" stroke="#fff" stroke-width="1.5"/><circle data-marker="1" cx="35" cy="${graphY(20)}" r="4" fill="#c77829" stroke="#fff" stroke-width="1.5"/>`;
 $('#graph-legend').innerHTML='<span><i></i>'+CONFIGS[a].label+'</span><span><i></i>'+CONFIGS[b].label+'</span>';
 setModeCopy();render();
}
function setModeCopy(){
 const material=mode==='material';
 $('#purpose').textContent=material?'理解比熱：質量與吸熱量相同，材料不同時溫升有何差別。':'理解質量：同樣材料、吸熱量相同，質量不同時溫升有何差別。';
 $('#focus').textContent=material?'比較水與鐵的溫度計液柱、以及兩邊相同的熱量格。':'比較 100 g 與 200 g 鐵的溫度計液柱；兩邊熱量相同。';
 $('#coach-message').textContent=material?'按同步加熱，看看哪一個升溫比較快。熱量一樣，為什麼溫度不同？':'把相同的熱分給兩倍多的鐵；同步觀察哪一塊升溫比較少。';
 $('#formula').textContent='Q＝質量 × 比熱 × 溫升。水比熱 1 卡／(g·°C)，鐵約 0.107 卡／(g·°C)；皆為理想教學模型，電熱板功率相同。';
}
function render(){
 const t=time,q=t*CAL_S,ids=configs(),values=ids.map(id=>sample(id,t).temperature);
 $('#time-label').textContent=Math.floor(t)+' 秒';$('#time').value=Math.floor(t);$('#play').textContent=playing?'Ⅱ 暫停加熱':t>=60?'▶ 再加熱':'▶ 同步開始加熱';$('#play').setAttribute('aria-pressed',String(playing));
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$$('[data-time]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.time===t)));
 for(const [i,panel] of $$('#samples [data-config]').entries()){
  const v=values[i],rise=v-INITIAL_TEMPERATURE,h=thermometer(v);
  panel.dataset.temp=String(v);panel.dataset.rise=String(rise);panel.dataset.q=String(q);panel.dataset.time=String(t);
  const col=panel.querySelector('[data-thermo]');col.setAttribute('height',String(h));col.setAttribute('y',String(126-h));
  panel.querySelector('[data-temp-svg]').textContent=displayTemperature(v)+'°C';panel.querySelector('[data-temp]').textContent=displayTemperature(v)+'°C';panel.querySelector('[data-rise]').textContent=displayTemperature(rise)+'°C';panel.querySelector('[data-q]').textContent=fmt(q)+' 卡';
  panel.querySelector('.heat-glow').setAttribute('opacity',playing?'.92':'0');panel.querySelector('[data-heat-knob]').setAttribute('aria-pressed',String(playing));
  [...panel.querySelectorAll('.heat-tiles em')].forEach((n,j)=>{const f=clamp(q/20-j,0,1);n.style.width=f*100+'%';n.dataset.fraction=f;});
  const marker=$('[data-marker="'+i+'"]');marker.setAttribute('cx',graphX(t));marker.setAttribute('cy',graphY(v));
 }
 const left=values[0]-INITIAL_TEMPERATURE,right=values[1]-INITIAL_TEMPERATURE;
 $('#state-summary').innerHTML='<strong>'+fmt(q)+' 卡／份</strong>相同加熱時間及熱量，'+(t?'升溫不同。':'兩份初溫相同。');
 const rows=[['時間',Math.floor(t)+' 秒',Math.floor(t)+' 秒'],['吸收熱量',fmt(q)+' 卡',fmt(q)+' 卡'],['溫度',displayTemperature(values[0])+'°C',displayTemperature(values[1])+'°C'],['溫升',displayTemperature(left)+'°C',displayTemperature(right)+'°C']];
 $('#comparison').innerHTML='<div class="compare-row"><span>比較項目</span><b>'+CONFIGS[ids[0]].label+'</b><b>'+CONFIGS[ids[1]].label+'</b></div>'+rows.map(([name,l,r])=>'<div class="compare-row"><span>'+name+'</span><span>'+l+'</span><b>'+r+'</b></div>').join('');
 $('#meaning-text').textContent=t===0?'兩份從同一溫度開始。先按同步加熱，比較溫度計升高多少，再看兩邊橘色熱量格是否一樣。':mode==='material'?'水和鐵各吸收 '+fmt(q)+' 卡，鐵升溫較多，並不代表吸收較多熱。水的比熱較大，相同質量升高每 1°C 所需的熱量更多。':'兩塊鐵各吸收 '+fmt(q)+' 卡，200 g 鐵的溫升只有 100 g 鐵的一半；同樣熱量分給兩倍的質量，升溫就少一半。';
}
function flow(on){cancelAnimationFrame(raf);playing=on;last=0;render();if(on)raf=requestAnimationFrame(tick);}
function tick(now){if(!playing)return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;time=Math.min(DURATION,time+dt*6);if(time>=DURATION){flow(false);return;}render();raf=requestAnimationFrame(tick);}
function toggle(){if(playing){flow(false);return;}if(time>=DURATION)time=0;flow(true);}
function reset(){time=0;flow(false);}
$('#play').onclick=toggle;$('#reset').onclick=reset;$('#time').oninput=e=>{time=+e.target.value;flow(false);};
$$('[data-time]').forEach(b=>b.onclick=()=>{time=+b.dataset.time;flow(false)});
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(mode===b.dataset.mode)return;cancelAnimationFrame(raf);playing=false;last=0;mode=b.dataset.mode;time=0;build()});
$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)flow(false)});
build();
