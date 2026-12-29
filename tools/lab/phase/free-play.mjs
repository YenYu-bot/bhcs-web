import {heat,RATE} from './model.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], ids=['A','B'];
const colors={A:'#167eac',B:'#d67d25'}, mass={A:100,B:200}, windows={melt:20,boil:42,all:146};
const name={ice:'冰（固態）',melting:'冰水共存',water:'水（液態）',boiling:'沸騰中',steam:'全部汽化'};
let mode='melt', time=0, playing=false, raf=0,last=0,clockTime=0;
const fmt=n=>Number(n.toFixed(1)).toLocaleString('en-US'), end=m=>m*730/RATE;
const calc=(m,t)=>heat({mass:m,time:Math.min(t,end(m))});
function fractions(r){return r.phase==='ice'?[1,0,0]:r.phase==='melting'?[1-r.frac,r.frac,0]:r.phase==='water'?[0,1,0]:r.phase==='boiling'?[0,1-r.frac,r.frac]:[0,0,1]}
function scene(id,r){
 const m=mass[id], [ice,water,gas]=fractions(r), done=time>=end(m), level=water*m/200*126,y=176-level, iceAmount=ice*m/200*6;
 const shownIce=Math.round(ice*1000)/10,shownGas=Math.round(gas*1000)/10,shownWater=100-shownIce-shownGas;
 const cubes=Array.from({length:Math.ceil(iceAmount)},(_,i)=>{const fraction=Math.min(1,iceAmount-i), sz=29*Math.sqrt(fraction),x=25+(i%3)*34+(29-sz)/2, yy=ice===1?174-Math.floor(i/3)*32-sz:Math.max(48,y-sz*.55-Math.floor(i/3)*sz*.8);return `<g class="ice-cube" transform="rotate(${i%2?-10:8} ${x+sz/2} ${yy+sz/2})"><rect x="${x}" y="${yy}" width="${sz}" height="${sz}" rx="4" fill="url(#ice-${id})" stroke="#6fafd2" stroke-width="1.2"/><path d="M${x+sz*.15} ${yy+sz*.25}l${sz*.36} -${sz*.1}" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></g>`}).join('');
 const bubbles=r.phase==='boiling'&&level>1?Array.from({length:12},(_,i)=>`<circle class="bubble" cx="${19+(i*31)%110}" cy="${175-((i*19+time*18)%Math.max(1,level))}" r="${2+i%3}" fill="#e8faff" stroke="#fff" stroke-width="1"/>`).join(''):'';
 const wisps=r.phase==='boiling'?`<g opacity=".75" stroke="#a9c8d7" fill="none" stroke-width="7" stroke-linecap="round"><path d="M42 44q-7 -10 2 -19t0 -18"/><path d="M72 43q-7 -10 3 -19t0 -18"/><path d="M102 45q-7 -10 2 -19t0 -18"/></g>`:'';
 const ty=t=>162-(t+20)/120*113;
 return `<article class="sample" data-side="${id}"><h3><span>${id} 杯　${m} g</span><span>${fmt(r.temp)}°C</span></h3><svg viewBox="0 0 180 230" aria-label="${id} 杯的冰水狀態與溫度計" role="img" data-temp="${r.temp}" data-phase="${r.phase}" data-ice="${ice}" data-water="${water}" data-gas="${gas}"><defs><linearGradient id="glass-${id}"><stop stop-color="#c5e2ee" stop-opacity=".65"/><stop offset=".16" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".88" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#bdd8e9" stop-opacity=".7"/></linearGradient><linearGradient id="water-${id}" x2="0" y2="1"><stop stop-color="#80d0ef"/><stop offset="1" stop-color="#3d93c7"/></linearGradient><linearGradient id="ice-${id}" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".52" stop-color="#e1f7ff"/><stop offset="1" stop-color="#9bcce6"/></linearGradient><linearGradient id="plate-${id}" x2="0" y2="1"><stop stop-color="#596d78"/><stop offset="1" stop-color="#26343f"/></linearGradient><clipPath id="waterclip-${id}"><rect x="14" y="${y}" width="124" height="${level}" rx="1"/></clipPath></defs>
 <ellipse cx="83" cy="220" rx="71" ry="5" fill="#aec7d1" opacity=".4"/>${wisps}
 <rect x="13" y="179" width="143" height="10" rx="4" fill="url(#plate-${id})"/><rect x="7" y="189" width="156" height="30" rx="6" fill="#e5e9eb" stroke="#8095a0"/><rect x="15" y="194" width="48" height="19" rx="4" fill="#345463"/><text x="39" y="207" text-anchor="middle" fill="#e6f7ff" font-size="9">1000 卡/分</text><circle cx="147" cy="204" r="4" fill="${time>0&&!done?'#ff7a3d':'#9babb0'}"/><text x="107" y="207" font-size="10" text-anchor="middle" fill="#496b79">${done?'已停止':playing?'加熱中':time>0?'加熱進度':'待加熱'}</text>
 ${level>0?`<rect class="liquid" x="14" y="${y}" width="124" height="${level}" rx="1" fill="url(#water-${id})"/><path d="M14 ${y}Q75 ${y+4} 138 ${y}" fill="none" stroke="#d5f6ff" stroke-width="1.5"/>`:''}
 ${cubes}<g clip-path="url(#waterclip-${id})">${bubbles}</g>
 <path d="M9 50H143l6 -5M14 50V169q0 8 8 8H130q8 0 8 -8V50" fill="url(#glass-${id})" stroke="#779bb6" stroke-width="1.8" stroke-linejoin="round"/>
 ${[50,100,150,200].map(n=>`<path d="M15 ${176-n/200*126}h${n%100?9:14}" stroke="#648ca6" stroke-width="1.1"/><text x="31" y="${179-n/200*126}" font-size="8" fill="#547f94">${n}</text>`).join('')}
 <text x="18" y="44" font-size="8" fill="#547f94">液水 mL（示意）</text><path d="M19 57V165" stroke="#fff" opacity=".7" stroke-width="3" stroke-linecap="round"/>
 ${time>0&&!done&&playing?`<path d="M48 181h70" stroke="#ff7139" stroke-width="4" stroke-linecap="round" opacity=".85"/>`:''}
 <rect x="151" y="40" width="12" height="133" rx="6" fill="#f8fdff" stroke="#7195a8"/><rect x="155" y="${ty(r.temp)}" width="4" height="${168-ty(r.temp)}" fill="#db4231"/><circle cx="157" cy="170" r="8" fill="#db4231" stroke="#7195a8"/>
 ${[-20,0,100].map(t=>`<path d="M163 ${ty(t)}h4" stroke="#7897aa"/><text x="168" y="${ty(t)+3}" font-size="7" fill="#435c70">${t}</text>`).join('')}</svg>
 <div class="state">${name[r.phase]}</div><div class="phase-bar" aria-label="質量比例">${[ice,water,gas].map((n,i)=>n>0?`<i class="${['ice','water','gas'][i]}" style="width:${100*n}%"></i>`: '').join('')}</div><div class="bar-label">冰 ${fmt(shownIce)}%｜水 ${fmt(shownWater)}%｜氣 ${fmt(shownGas)}%</div></article>`;
}
const max=()=>windows[mode], tx=t=>38+286*t/max(), ty=t=>184-(t+20)/120*148;
function curve(m,t){const points=[0,m*10/RATE,m*90/RATE,m*190/RATE,end(m)].filter(x=>x<t);points.push(t);return points.map((x,i)=>`${i?'L':'M'}${tx(x)} ${ty(calc(m,x).temp)}`).join(' ')}
function graph(){
 const ticks=mode==='melt'?[0,5,10,15,20]:mode==='boil'?[0,10,20,30,42]:[0,30,60,90,120,146];
 $('#chart').innerHTML=`<rect x="38" y="36" width="286" height="148" rx="5" fill="#fff" stroke="#d7e6ee"/>${[-20,0,50,100].map(t=>`<path d="M38 ${ty(t)}H324" stroke="${t===0||t===100?'#9bbaca':'#e0e9ef'}" stroke-dasharray="4 3"/><text x="33" y="${ty(t)+4}" text-anchor="end" font-size="10" fill="#41667c">${t}</text>`).join('')}<text x="5" y="24" font-size="11" fill="#41667c">°C</text>${ticks.map(t=>`<text x="${tx(t)}" y="199" text-anchor="middle" font-size="10" fill="#41667c">${t}</text>`).join('')}<text x="180" y="213" text-anchor="middle" font-size="10" fill="#41667c">加熱時間（分）</text>
 ${ids.map((id,i)=>{const m=mass[id],stop=Math.min(max(),end(m)),current=Math.min(time,stop),r=calc(m,current),col=colors[id];return `<path d="${curve(m,stop)}" fill="none" stroke="${col}" stroke-opacity=".42" stroke-width="2" stroke-dasharray="${i?'6 3':'2 2'}"/><path class="done-curve" data-side="${id}" d="${curve(m,current)}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" ${i?'stroke-dasharray="6 2"':''}/><circle class="dot" data-side="${id}" data-temp="${r.temp}" cx="${tx(current)}" cy="${ty(r.temp)}" r="${i?4:5}" fill="${i?'white':col}" stroke="${col}" stroke-width="2"/>`}).join('')}<path class="cursor" d="M${tx(time)} 31V184" stroke="#294e62" stroke-width="1.4" stroke-dasharray="3 3"/><g transform="translate(${Math.min(298,Math.max(54,tx(time)))},18)"><rect x="-25" y="-11" width="50" height="19" rx="7" fill="#2b647e"/><text y="2" text-anchor="middle" font-size="11" fill="#fff">${fmt(time)} 分</text></g>`;
}
function render(){
 const readings=ids.map(id=>calc(mass[id],time));
 $('#time').value=time;$('#time-out').textContent=fmt(time)+' 分';
 $('#scenes').innerHTML=ids.map((id,i)=>scene(id,readings[i])).join('');
 graph();
 $('#compare').innerHTML=ids.map((id,i)=>{const r=readings[i],m=mass[id];return `<div class="comparison-card" data-side="${id}"><small>${id} 杯・${m} g</small><strong>${fmt(r.temp)}°C｜${name[r.phase]}</strong><p>已吸收：${fmt(r.Q)} 卡</p><p>融盡：${fmt(m*90/RATE)} 分｜開始沸騰：${fmt(m*190/RATE)} 分</p><p>全部汽化：${fmt(end(m))} 分</p></div>`}).join('');
 const plateau=readings.some(r=>r.phase==='melting'||r.phase==='boiling'),same=mass.A===mass.B;
 $('#meaning').innerHTML=`<b>${plateau?'溫度不變，不代表沒有吸熱':same?'條件相同，曲線重合':'同樣加熱功率，質量越多越慢'}</b><p>${plateau?'水平段的熱量用於物態改變；請看冰塊、水面與汽化比例。':same?'兩杯從相同溫度開始，吸收相同熱量。':'質量較大的杯子完成熔化和汽化需要更多熱量，熔點與沸點仍相同。'}</p>`;
 $('#coach-message').textContent=mode==='melt'?'拖到第 3、7、9 分：A 杯溫度相同時，冰是否還在變少？再比較 B 杯。':mode==='boil'?'拖到第 19、30、38 分：哪一杯先冒泡？在水平段，液面如何改變？':'拖到第 73、146 分，看看兩杯何時全部汽化，曲線何時結束。';
 $('#play').textContent=playing?'⏸ 暫停':'▶ 播放加熱';
}
function pause(){playing=false;cancelAnimationFrame(raf);render()}
function seek(n){playing=false;cancelAnimationFrame(raf);time=Math.max(0,Math.min(max(),Math.round(n*10)/10));render()}
function tick(now){if(!playing)return;clockTime+=(now-last)/1000*(mode==='all'?10:mode==='boil'?4:2);last=now;time=Math.min(max(),Math.round(clockTime*10)/10);if(time>=max()){pause();return}render();raf=requestAnimationFrame(tick)}
function switchMode(m){mode=m;$('#time').max=max();$$('[data-window]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.window===m));$('#shortcuts').innerHTML=(m==='melt'?[1,3,7,9,18]:m==='boil'?[9,19,30,38,42]:[19,38,73,110,146]).map(t=>`<button data-time="${t}">${t} 分</button>`).join('');seek(m==='melt'?0:m==='boil'?19:0)}
$('#play').onclick=()=>{if(playing){pause();return}if(time>=max())time=0;clockTime=time;last=performance.now();playing=true;render();raf=requestAnimationFrame(tick)};
$('#time').oninput=e=>seek(Number(e.target.value));$('#start').onclick=()=>seek(0);$('#reset').onclick=()=>{mass.A=100;mass.B=200;ids.forEach(id=>$('#mass-'+id).value=mass[id]);switchMode('melt')};
ids.forEach(id=>$('#mass-'+id).onchange=e=>{mass[id]=Number(e.target.value);pause()});
$$('[data-window]').forEach(b=>b.onclick=()=>switchMode(b.dataset.window));$('#shortcuts').onclick=e=>{const b=e.target.closest('button[data-time]');if(b)seek(Number(b.dataset.time))};
$('#guide-toggle').onclick=()=>{const b=$('#guide-toggle'),open=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',open);b.textContent='余老師引導'+(open?' ✓':'');$('#coach').hidden=!open};
const chart=$('#chart');let drag=null;
function chartTime(e){const pt=chart.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const local=pt.matrixTransform(chart.getScreenCTM().inverse());return (local.x-38)/286*max()}
chart.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,old:time};chart.setPointerCapture(e.pointerId);seek(chartTime(e))});chart.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)seek(chartTime(e))});chart.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){seek(chartTime(e));drag=null}});chart.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){const old=drag.old;drag=null;seek(old)}});
switchMode('melt');
