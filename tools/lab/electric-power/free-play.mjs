import { heat, kWh, METERS, START } from './model.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=(v,n=2)=>Number(v.toFixed(n)).toString(), sides=['A','B'];
let mode='heat', guide=true, preset='V', cfg=[{mode:'V',ohm:6},{mode:'V',ohm:12}], time=0, minutes=0, playing=false, last=0, raf=0;
const stop=()=>{playing=false;cancelAnimationFrame(raf);last=0;};
const row=(label,a,b)=>`<div class="result-row"><span>${label}</span><b>${a}</b><b>${b}</b></div>`;
const header=()=>'<div class="result-row head-row"><span></span><span>A 杯</span><span>B 杯</span></div>';
const button=(key,i,value,label,selected)=>`<button data-${key}="${value}" data-i="${i}" aria-pressed="${selected}">${label}</button>`;
function scene(s,i,r){
 const y=210-(r.temp-START)/4*116, glow=time>0?r.P/12:0;
 const heatColor=`rgb(${Math.round(163+80*(r.temp-25)/4)},${Math.round(219-40*(r.temp-25)/4)},${Math.round(240-93*(r.temp-25)/4)})`;
 const wave=Array.from({length:Math.ceil(glow*6)},(_,k)=>`<path class="heat-wave" d="M${60+k*13} 184 q-5 -8 0 -16 t0 -15" fill="none" stroke="#ef9a42" stroke-width="2.6" stroke-linecap="round" opacity="${.35+.55*glow}"/>`).join('');
 const coil=Array.from({length:s.ohm===6?5:9},(_,k)=>`q${(65/(s.ohm===6?5:9)/2).toFixed(3)} -9 ${(65/(s.ohm===6?5:9)).toFixed(3)} 0`).join('');
 return `<svg viewBox="0 0 200 255" role="img" aria-label="${sides[i]} 杯，${fmt(r.temp)} 度"><defs><radialGradient id="warm${i}"><stop stop-color="#ffba53" stop-opacity=".95"/><stop offset="1" stop-color="#ffbd54" stop-opacity="0"/></radialGradient></defs>
 <rect x="24" y="9" width="132" height="42" rx="9" fill="#263b4c"/><text x="90" y="28" text-anchor="middle" style="fill:#c1f7d2;font-size:14px">${s.mode==='V'?'固定 6 V':'固定 1 A'}</text><text x="90" y="42" text-anchor="middle" style="fill:#fff;font-size:10px">${fmt(r.V)} V · ${fmt(r.I)} A</text>
 <path d="M25 104V222q0 9 9 9H155q9 0 9-9V104Z" fill="${heatColor}" class="water"/>
 <path d="M40 50V70H43V184H55 M141 50V63H138V184H120" fill="none" stroke="#495a68" stroke-width="3" stroke-linecap="round"/><path d="M141 50V63H138V184H120" fill="none" stroke="#c95645" stroke-width="2"/>
 <path d="M25 96V222q0 9 9 9H155q9 0 9-9V96" fill="none" stroke="#547b90" stroke-width="2.5"/>
 <path d="M27 103Q95 109 162 103" fill="none" stroke="#fff" stroke-width="2"/>
 <path d="M31 111V217" stroke="#fff" stroke-width="3" opacity=".4"/><text x="33" y="121">水 100 g</text><ellipse class="glow" cx="88" cy="187" rx="54" ry="39" fill="url(#warm${i})" opacity="${glow}"/>
 ${wave}<path d="M55 184 ${coil}" fill="none" stroke="${glow?'#df7134':'#72624c'}" stroke-width="4" stroke-linecap="round"/>
 <path d="M53 207H121" stroke="#fff" stroke-width="1.5" opacity=".6"/><text x="87" y="221" text-anchor="middle">${s.ohm} Ω · ${fmt(r.P)} W</text>
 <rect x="146" y="87" width="14" height="128" rx="7" fill="#fff" stroke="#4a6170" stroke-width="1.5"/>
 <rect class="thermo" x="151" y="${y}" width="4" height="${210-y}" fill="#bd4634"/><circle cx="153" cy="213" r="7" fill="#bd4634" stroke="#4a6170" stroke-width="1.5"/>
 ${[25,26,27,28,29].map(v=>`<path d="M161 ${210-(v-25)*29}h5" stroke="#486272"/><text x="169" y="${214-(v-25)*29}">${v}°</text>`).join('')}
 <text class="temp-value" x="102" y="86" text-anchor="middle">${r.temp.toFixed(2)}°C</text><text x="94" y="246" text-anchor="middle">升溫 +${r.dT.toFixed(2)}°C</text></svg>`;
}
function heatRender(){
 const rs=cfg.map(s=>heat({...s,time}));
 // Keep button DOM stable during simulation; only replace SVG and labels.
 sides.forEach((side,i)=>{
  const c=$('.heat-card[data-side="'+side+'"]');c.querySelector('.figure').innerHTML=scene(cfg[i],i,rs[i]);c.querySelector('h3 b').textContent=rs[i].temp.toFixed(2)+'°C';
  c.querySelectorAll('[data-supply]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.supply===cfg[i].mode)));
  c.querySelectorAll('[data-ohm]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.ohm===cfg[i].ohm)));
 });
 $('#time').value=time;$('#time-out').textContent=time+' s';$('#play').textContent=playing?'Ⅱ 暫停':time===140?'↻ 重播':'▶ 通電';
 $('#compare').innerHTML=header()+row('電流',...rs.map(r=>fmt(r.I)+' A'))+row('電壓',...rs.map(r=>fmt(r.V)+' V'))+row('功率',...rs.map(r=>fmt(r.P)+' W'))+row('電能',...rs.map(r=>fmt(r.E)+' J'))+row('升溫',...rs.map(r=>r.dT.toFixed(2)+'°C'));
 const X=t=>37+t/140*223,Y=v=>151-(v-25)/4*121;
 $('#graph').innerHTML=`<h3>水溫隨時間上升（同刻度）</h3><svg viewBox="0 0 280 180" role="img" aria-label="兩杯水溫隨時間變化"><path d="M37 30V151H260" stroke="#7b98a5" fill="none"/>${[25,26,27,28,29].map(v=>`<path d="M37 ${Y(v)}H260" stroke="#dbe8ec"/><text x="12" y="${Y(v)+4}" fill="#4d6573" font-size="11">${v}°</text>`).join('')}${[0,70,140].map(v=>`<text x="${X(v)}" y="166" text-anchor="middle" fill="#4d6573" font-size="11">${v}s</text>`).join('')}${rs.map((r,i)=>`<path data-line="${sides[i]}" d="M37 151L${X(time)} ${Y(r.temp)}" stroke="${i?'#d58a28':'#1c8ab6'}" stroke-width="3" fill="none"/><circle cx="${X(time)}" cy="${Y(r.temp)}" r="4" fill="${i?'#d58a28':'#1c8ab6'}"/>`).join('')}</svg>`;
 let meaning=cfg.every(s=>s.mode==='V')?'固定電壓時，電阻越大，電流及功率越小。':cfg.every(s=>s.mode==='I')?'固定電流時，電阻越大，需要的電壓及功率越大。':'先確認兩組電源條件；功率較大的那杯，每秒吸收較多熱能。';
 $('#meaning').innerHTML='<strong>為什麼有差異？</strong><p>'+meaning+' 同樣水量、時間，功率越大，升溫越多。</p>';
 $('#coach-message').textContent=cfg.every(s=>s.mode==='V')?'按通電，看 6 Ω 與 12 Ω 哪杯升溫快；換成固定電流再比。':cfg.every(s=>s.mode==='I')?'觀察電阻變大後，溫度計的紅柱跟固定電壓時有什麼不同。':'改變電源或電阻，看看哪杯在相同時間升溫更多。';
}
function meterRender(){
 const vals=METERS.map(([w,h])=>kWh(w,Math.min(minutes/60,h)));
 sides.forEach((a,i)=>{
  const [w,h]=METERS[i],v=vals[i],on=minutes>0&&minutes<h*60,c=$('.meter-card[data-side="'+a+'"]');
  c.querySelector('.figure').innerHTML=`<svg viewBox="0 0 200 205" role="img" aria-label="${a} 電器累積 ${fmt(v)} 度"><rect x="35" y="8" width="130" height="116" rx="13" fill="#e3eaf0" stroke="#57788a" stroke-width="2"/><rect x="46" y="19" width="108" height="37" rx="5" fill="#243f49"/><text x="100" y="43" text-anchor="middle" style="fill:#cbf4cf;font-size:19px">${v.toFixed(2)} 度</text><circle cx="100" cy="91" r="24" fill="#fff" stroke="#667b85" stroke-width="2"/><g transform="rotate(${v*360} 100 91)"><path d="M100 71V111M80 91H120" stroke="#627e8e" stroke-width="3"/><circle cx="100" cy="91" r="4" fill="#d88930"/></g><path d="M63 124V148H47V165M137 124V148H153V165" fill="none" stroke="#546f7f" stroke-width="3"/><rect x="41" y="159" width="118" height="37" rx="7" fill="${on?'#ffdc9a':'#dfe7eb'}" stroke="#607b89"/><text x="100" y="175" text-anchor="middle" style="font-size:14px">${w} W</text><text x="100" y="188" text-anchor="middle">${minutes>=h*60?'已停止':on?'運轉中':'待開始'}</text></svg>`;
  c.querySelector('.meter-steps').innerHTML=Array.from({length:10},(_,j)=>`<i class="${(j+1)/10<=v+1e-8?'on':''}"></i>`).join('');
  c.querySelector('h3 b').textContent=fmt(v)+' 度';
 });
 $('#hours').value=minutes;$('#hours-out').textContent=minutes+' 分';$('#meter-play').textContent=playing?'Ⅱ 暫停':minutes===120?'↻ 重播':'▶ 開始用電';
 $('#compare').innerHTML='<div class="result-row head-row"><span></span><span>A 電器</span><span>B 電器</span></div>'+row('功率','1000 W','500 W')+row('使用時間',Math.min(minutes,60)+' 分',minutes+' 分')+row('累積用電',...vals.map(v=>v.toFixed(2)+' 度'));$('#graph').innerHTML='';
 $('#meaning').innerHTML='<strong>電度表記的是累積電能</strong><p>功率 × 時間：1000 W × 1 小時與 500 W × 2 小時，最後都用 1 度電。</p>';
 $('#coach-message').textContent='把時間拖到 60 分，再拖到 120 分。看看 A 電器停止後，B 的累積電量會不會追上。';
}
function render(){mode==='heat'?heatRender():meterRender()}
function resetTime(){stop();time=0;minutes=0;render()}
function selectPreset(p){preset=p;cfg=p==='I'?[{mode:'I',ohm:6},{mode:'I',ohm:12}]:p==='mix'?[{mode:'V',ohm:12},{mode:'I',ohm:12}]:[{mode:'V',ohm:6},{mode:'V',ohm:12}];$$('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===p)));resetTime()}
function selectMode(m){stop();mode=m;$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(m===b.dataset.mode)));$('#heat-panel').hidden=m!=='heat';$('#meter-panel').hidden=m!=='meter';$('#stage-title').textContent=m==='heat'?'雙燒杯同步加熱':'雙電度表比較';$('#purpose').textContent=m==='heat'?'比較固定電壓及固定電流下，電阻與時間如何影響升溫。':'分辨瞬間功率與累積用電量。';$('#observe').textContent=m==='heat'?'同樣時間兩條溫度計紅柱、熱效應及水溫曲線。':'觀察兩組電器停止時間與電表累積格數。';$('#model-note').textContent=m==='heat'?'理想模型：每杯水 100 g，起始25°C，比熱4.2 J/(g·°C)，全部電能轉為水吸收的熱，不計散熱。':'1 度電 = 1 kWh。電器在固定功率下運轉。';render()}
function animate(ts){if(!playing)return;if(!last)last=ts;let elapsed=ts-last;if(elapsed>=70){let step=Math.floor(elapsed/70);last+=step*70;if(mode==='heat')time=Math.min(140,time+step);else minutes=Math.min(120,minutes+step);if(time===140&&mode==='heat'||minutes===120&&mode==='meter')stop();render()}if(playing)raf=requestAnimationFrame(animate)}
function toggle(){if(playing){stop();render();return}if(mode==='heat'&&time===140)time=0;if(mode==='meter'&&minutes===120)minutes=0;playing=true;last=0;render();raf=requestAnimationFrame(animate)}
$('#scenes').innerHTML=sides.map((s,i)=>`<article class="heat-card" data-side="${s}"><h3>${s} 杯 <b></b></h3><div class="figure"></div><div class="controls"><div>${button('supply',i,'V','固定 6 V',true)}${button('supply',i,'I','固定 1 A',false)}</div><div>${button('ohm',i,6,'6 Ω',i===0)}${button('ohm',i,12,'12 Ω',i===1)}</div></div></article>`).join('');
$('#meters').innerHTML=sides.map((s,i)=>`<article class="heat-card meter-card" data-side="${s}"><h3>${s} 電器 <b></b></h3><div class="figure"></div><div class="meter-steps"></div></article>`).join('');
// Heat cards must be selected from #scenes (meter cards share styling).
$$('[data-preset]').forEach(b=>b.addEventListener('click',()=>selectPreset(b.dataset.preset)));
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>selectMode(b.dataset.mode)));
$$('[data-supply],[data-ohm]').forEach(b=>b.addEventListener('click',()=>{const s=cfg[+b.dataset.i];if(b.dataset.supply)s.mode=b.dataset.supply;else s.ohm=+b.dataset.ohm;preset='';$$('[data-preset]').forEach(x=>x.setAttribute('aria-pressed','false'));resetTime()}));
$('#time').addEventListener('input',e=>{stop();time=+e.target.value;render()});$('#hours').addEventListener('input',e=>{stop();minutes=+e.target.value;render()});
$('#play').addEventListener('click',toggle);$('#meter-play').addEventListener('click',toggle);$('#rewind').addEventListener('click',resetTime);$('#meter-rewind').addEventListener('click',resetTime);$('#reset').addEventListener('click',()=>{if(mode==='heat')selectPreset('V');else resetTime()});
$('#guide-toggle').addEventListener('click',()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導'});
selectMode('heat');selectPreset('V');
