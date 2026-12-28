import {motion} from './model.mjs';
const $=s=>document.querySelector(s), sides=['A','B'], fmt=x=>(Math.round(x*100)/100).toFixed(2), copy=x=>({...x});
const presets={
 force:[{mass:1,force:2,friction:0,v0:0},{mass:1,force:6,friction:0,v0:0}],
 mass:[{mass:1,force:4,friction:0,v0:0},{mass:4,force:4,friction:0,v0:0}],
 friction:[{mass:2,force:2,friction:0,v0:0},{mass:2,force:2,friction:2,v0:0}],
 coast:[{mass:1,force:0,friction:0,v0:2},{mass:1,force:0,friction:2,v0:2}]
};
const tips={force:'兩台車同樣重，拉力加大時，觀察每半秒的位置間距。',mass:'兩台車受同樣的力，哪一台的速度增加得更快？',friction:'兩台車的拉力相同，摩擦抵消拉力後會發生什麼事？',coast:'初速相同、沒有拉力。觀察哪台車繼續前進，哪台先停下來。',custom:'只改其中一項，再讓兩台車同步出發，看看距離與速度的差異。'};
const col={A:'#1684b6',B:'#e58b2a'};let mode='force',cfg=presets.force.map(copy),t=0,raf=0,last=0;
const fields=[['mass','質量',1,4,'kg'],['force','拉力',0,6,'N'],['friction','摩擦',0,4,'N'],['v0','初速',0,2,'m/s']];
const X=35, PX=29, loc=x=>X+x*PX;
function effective(s,r){const v=r.at(t).v;if(v<=1e-8&&s.force<=s.friction)return s.force;return s.friction}
function cart(s,x,side){let weights='';for(let i=0;i<s.mass-1;i++)weights+=`<rect x="${-16+(i%2)*16}" y="${-40-Math.floor(i/2)*14}" width="15" height="12" rx="2" fill="#8396a6" stroke="#415464"/>`;
 return `<g class="cart" data-x="${x.toFixed(5)}" transform="translate(${loc(x)} 104)">${weights}<rect x="-30" y="-28" width="60" height="27" rx="5" fill="url(#body-${side})" stroke="#3c5767"/><path d="M-24 -23H24" stroke="white" opacity=".6" stroke-width="2"/><circle cx="-18" cy="2" r="9" fill="#364958"/><circle cx="18" cy="2" r="9" fill="#364958"/><circle cx="-18" cy="2" r="2.4" fill="#c5d6da"/><circle cx="18" cy="2" r="2.4" fill="#c5d6da"/></g>`}
function scene(s,r,side){
 const {x,v}=r.at(t),fr=effective(s,r),net=s.force-fr,acc=v===0&&net<=0?0:r.a;const color=col[side];
 const pointTimes=Array.from({length:5},(_,i)=>i*.5).filter(q=>q<=t+.0001);
 const points=pointTimes.map(q=>`<circle data-time="${q}" data-position="${r.at(q).x}" cx="${loc(r.at(q).x)}" cy="125" r="3.6" fill="${color}" stroke="#fff" stroke-width=".8"/>`).join('');
 const arrow=(x,y,n,dir,c)=>n?`<path d="M${x} ${y}h${dir*n*9}" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M${x+dir*n*9} ${y}l${-dir*7} -5v10z" fill="${c}"/>`:'';
 const ticks=Array.from({length:9},(_,i)=>`<path d="M${loc(i*2)} 132v6" stroke="#79949f"/><text x="${loc(i*2)}" y="150" text-anchor="middle" fill="#526f7e" font-size="13">${i*2}</text>`).join('');
 return `<section class="track" data-side="${side}"><h3><span>${side} ・ ${s.mass} kg</span><b data-role="distance">${fmt(x)} m ・ ${fmt(v)} m/s</b></h3><svg viewBox="0 0 535 155" role="img" aria-label="${side} 小車與位置刻度">
 <defs><linearGradient id="body-${side}" x2="0" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="${side==='A'?'#176b91':'#b9631c'}"/></linearGradient></defs>
 <rect x="12" y="111" width="508" height="20" rx="4" fill="#d8e4e8"/><path d="M12 115H520" stroke="#92b0bc" stroke-width="2"/>${s.friction?'<path d="M12 114H520" stroke="#91bca7" stroke-width="5" stroke-dasharray="4 3"/>':''}
 <path d="M${X} 132H${loc(16)}" stroke="#7e9aa6"/>${ticks}<text x="520" y="150" font-size="10" fill="#526f7e">m</text>${points}
 <path d="M${X} 114V43" stroke="#809eab" stroke-dasharray="3 3" opacity=".7"/>
 ${cart(s,x,side)}
 <g data-role="force-arrows"><text x="14" y="17" font-size="15" fill="#b34234">拉力 ${s.force}N</text>${arrow(110,13,s.force,1,'#d85542')}<text x="287" y="17" font-size="15" fill="#287da9">摩擦 ${fr}N</text>${arrow(418,13,fr,-1,'#2584b4')}<text x="520" y="38" text-anchor="end" font-size="14" fill="#3e6478">合力 ${net}N ・ a=${fmt(acc)}</text></g>
 </svg></section>`;
}
function graph(rs){const x=q=>32+q*125,y=v=>130-v*7.5;return `<svg viewBox="0 0 310 155" aria-label="兩台小車速度時間圖" role="img">${[0,4,8,12,16].map(v=>`<path d="M32 ${y(v)}H282" stroke="#d6e7ed"/><text x="26" y="${y(v)+4}" text-anchor="end" font-size="10" fill="#5a7583">${v}</text>`).join('')}<path d="M32 8V130H282" stroke="#638394" fill="none"/>${[0,.5,1,1.5,2].map(q=>`<text x="${x(q)}" y="145" text-anchor="middle" font-size="10" fill="#5a7583">${q}</text>`).join('')}${rs.map((r,i)=>{const c=col[sides[i]],times=Array.from({length:41},(_,j)=>j/20);return `<polyline fill="none" stroke="${c}" stroke-width="2.5" ${i?'stroke-dasharray="5 3"':''} points="${times.map(q=>x(q)+','+y(r.at(q).v)).join(' ')}"/><circle cx="${x(t)}" cy="${y(r.at(t).v)}" r="4" fill="${c}" stroke="white"/>`}).join('')}<text x="3" y="10" fill="#526f7e" font-size="9">m/s</text><text x="295" y="145" font-size="10" fill="#526f7e">s</text><text x="180" y="15" font-size="10" fill="${col.A}">A ━</text><text x="234" y="15" font-size="10" fill="${col.B}">B ┄</text></svg>`}
function render(){const rs=cfg.map(motion);$('#time').value=t;$('#time-label').value=`${t.toFixed(2)} s`;$('#scenes').innerHTML=rs.map((r,i)=>scene(cfg[i],r,sides[i])).join('');const row=(label,v)=>`<div class="result-row"><span>${label}</span>${v.map(n=>`<b>${n}</b>`).join('')}</div>`;$('#compare').innerHTML='<div class="result-row head-row"><span>小車</span><b>A</b><b>B</b></div>'+row('位移 (m)',rs.map(r=>fmt(r.at(t).x)))+row('速度 (m/s)',rs.map(r=>fmt(r.at(t).v)))+row('加速度 (m/s²)',rs.map((r,i)=>fmt(r.at(t).v===0&&cfg[i].force<=cfg[i].friction?0:r.a)));$('#graph').innerHTML=graph(rs);const dx=rs[0].at(t).x-rs[1].at(t).x;$('#meaning').innerHTML=`<strong>${Math.abs(dx)<.001?'目前位置相同':`車 ${dx>0?'A':'B'} 領先 ${fmt(Math.abs(dx))} m`}</strong><p>${tips[mode]}</p>`;$('#coach-message').textContent=t>0?'看軌道上留下的點，間距變大代表速度增加；間距變小代表減速。':tips[mode];document.querySelectorAll('[data-preset]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.preset===mode));}
function settings(){$('#settings').innerHTML=cfg.map((s,i)=>`<section class="config" data-side="${sides[i]}"><h3>車 ${sides[i]} ・ 自訂</h3>${fields.map(([k,label,min,max,unit])=>`<label>${label}<input type="range" min="${min}" max="${max}" step="1" value="${s[k]}" aria-label="車 ${sides[i]} ${label}" data-setting="${i}-${k}"><output>${s[k]} ${unit}</output></label>`).join('')}</section>`).join('')}
function pause(){cancelAnimationFrame(raf);raf=0;$('#play').textContent=t>0&&t<2?'▶ 繼續':'▶ 同步出發'}
function reset(m='force'){pause();mode=m;cfg=presets[m].map(copy);t=0;settings();render();pause()}
function tick(now){t=Math.min(2,t+(now-last)/1000);last=now;render();if(t<2)raf=requestAnimationFrame(tick);else pause()}
$('#play').addEventListener('click',()=>{if(raf){pause();return}if(t>=2)t=0;last=performance.now();$('#play').textContent='Ⅱ 暫停';raf=requestAnimationFrame(tick)});
$('#time').addEventListener('input',e=>{pause();t=Number(e.target.value);render();pause()});
$('#rewind').addEventListener('click',()=>{pause();t=0;render();pause()});
$('#reset').addEventListener('click',()=>reset());
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>reset(b.dataset.preset)));
$('#settings').addEventListener('input',e=>{if(!e.target.matches('[data-setting]'))return;const [i,k]=e.target.dataset.setting.split('-');cfg[i][k]=Number(e.target.value);e.target.nextElementSibling.value=cfg[i][k]+' '+fields.find(f=>f[0]===k)[4];pause();mode='custom';t=0;render();pause()});
$('#guide-toggle').addEventListener('click',e=>{const show=$('#coach').hidden;$('#coach').hidden=!show;e.currentTarget.setAttribute('aria-pressed',String(show));e.currentTarget.textContent=show?'余老師引導 ✓':'余老師引導'});
reset();
