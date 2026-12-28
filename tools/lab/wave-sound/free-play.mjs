import { calculate } from '../../../scripts/science/models.mjs';
const $=id=>document.getElementById(id), TAU=2*Math.PI, V=340;
const presets={travel:{fa:340,fb:680},ends:{f:170,length:1},length:{f:170,end:'open'}};
const copy={
 travel:['頻率與波長','比較頻率改變後，疏密波的間距如何改變。','看兩排密集區的距離，以及橘色質點是否一直往前走。','把 B 調成 680 Hz，按播放。密集區更靠近，但橘色質點只左右振動。'],
 ends:['管口如何影響共振','同頻率、同管長，比較兩端開口與一端封閉。','看哪一管形成明顯的振動區，紅點是否保持不動。','先選 170 Hz，再換 85 Hz。哪一管的空氣會有明顯的振動？'],
 length:['管長如何影響共振','相同管口與驅動頻率，比較 1 m 與 0.5 m 的管。','看短管的共振是否與長管相同，及固定的位移波節。','用兩端開口管，試 170 與 340 Hz，短管何時才會明顯振動？']
};
let mode='travel',state={...presets.travel},phase=0,running=false,guide=true,last=0,raf=null,rows=[],audio=null,osc=null,toneSeq=0,toneIndex=null;
const nf=n=>Number(n.toFixed(3)).toString(), modeName=m=>({travel:'空氣聲波',open:'兩端開口',closed:'右端封閉'})[m];
const freqs=[85,170,250,255,340,510,680];
const configs=()=> mode==='travel'?[{mode:'travel',f:state.fa,length:2},{mode:'travel',f:state.fb,length:2}]:mode==='ends'?[{mode:'open',f:state.f,length:state.length},{mode:'closed',f:state.f,length:state.length}]:[{mode:state.end,f:state.f,length:1},{mode:state.end,f:state.f,length:.5}];
function model(c){return calculate('wave-sound',{mode:c.mode,f:c.f,v:V,length:c.length})}
function calcNodes(c,r){
 if(r.kind!=='resonant')return [];
 return c.mode==='open'?Array.from({length:r.n},(_,i)=>(2*i+1)*c.length/(2*r.n)):Array.from({length:(r.n+1)/2},(_,i)=>(2*i+1)*c.length/r.n);
}
function cards(){
 rows=configs().map((c,i)=>({c,r:model(c),i}));
 $('waves').innerHTML=rows.map(({c,r,i})=>`<article class="wave-card" data-row="${i}"><div class="wave-head"><b>${i?'B':'A'}・${modeName(c.mode)}${c.mode==='travel'?'':' '+nf(c.length)+' m'}</b><span>${c.f} Hz ・ ${r.kind==='travel'?'觀察疏密':r.kind==='resonant'?'共振':'未共振'}</span></div><svg viewBox="0 0 380 146" role="img" aria-label="${modeName(c.mode)}，${c.f} Hz，動畫示意" data-scene="${i}">
 <defs><linearGradient id="tube${i}" x2="0" y2="1"><stop stop-color="#d8eef6"/><stop offset=".45" stop-color="#f8fcff"/><stop offset="1" stop-color="#cbe4ee"/></linearGradient><clipPath id="clip${i}"><rect x="43" y="25" width="${c.length*(mode==='travel'?158:316)}" height="78" rx="5"/></clipPath></defs>
 <g aria-hidden="true"><rect x="5" y="51" width="17" height="27" rx="4" fill="#53647b"/><path d="M22 54L38 39V90L22 75Z" fill="#8196ae" stroke="#445d77" stroke-width="1.5"/><path d="M34 45V84" stroke="#deeaf4" stroke-width="1.9"/></g>
 <rect x="43" y="25" width="${c.length*(mode==='travel'?158:316)}" height="78" rx="6" fill="url(#tube${i})" stroke="#6f9caf" stroke-width="1.5" ${c.mode==='travel'?'stroke-dasharray="5 4"':''}/>
 <g data-density clip-path="url(#clip${i})"></g><g data-particles clip-path="url(#clip${i})"></g>
 <g data-markers></g><g data-ruler></g></svg></article>`).join('');
 for(const row of rows){row.scene=document.querySelector(`[data-scene="${row.i}"]`);row.group=row.scene.querySelector('[data-particles]');row.density=row.scene.querySelector('[data-density]');row.markers=row.scene.querySelector('[data-markers]');row.ruler=row.scene.querySelector('[data-ruler]');initRow(row);}
 renderFrame();
 $('comparison').innerHTML=rows.map(({c,r,i})=>`<div class="comparison-card"><small>${i?'B':'A'} ・ ${modeName(c.mode)}</small><strong>${r.kind==='travel'?'λ = '+nf(r.wavelength)+' m':r.kind==='resonant'?'明顯振動・共振':'弱振動・未共振'}</strong>${r.kind==='travel'?'<small>聲速 340 m/s</small>':`<div class="strength" aria-label="示意振動強弱">${Array.from({length:8},(_,j)=>`<i class="${j<(r.kind==='resonant'?8:2)?'on':''}"></i>`).join('')}</div><small>理想基頻 ${nf(r.base)} Hz ・ 最近模態 ${nf(r.nearest)} Hz</small>`}</div>`).join('');
 $('meaning-title').textContent=mode==='travel'?'為什麼間距不同？':mode==='ends'?'為什麼換管口就不同？':'為什麼短管音調較高？';
 $('meaning').textContent=mode==='travel'?'聲速不變，波長＝聲速÷頻率。橘色質點不會跟著密集區一路向前。':mode==='ends'?'開口是位移波腹，封閉端是位移波節。兩端開口可形成基頻的整數倍；一端封閉只有奇數倍。':'同一種管口，管長減半時理想基頻加倍。只有接近相應模態的驅動，才會出現明顯共振。';
}
const svg=(tag,attrs,par)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);par.append(e);return e};
function initRow(row){
 const {c,r,group,markers,ruler}=row, scale=mode==='travel'?158:316, L=c.length;
 row.scale=scale;row.dotList=[];row.bands=[];const blocks=Math.round(L*(mode==='travel'?50:100));for(let j=0;j<blocks;j++){const x=L*(j+.5)/blocks;const el=svg('rect',{x:43+L*j/blocks*scale,y:25,width:L/blocks*scale+.15,height:78,fill:'#287fa9',opacity:0},row.density);row.bands.push({el,x});}
 const count=Math.round(L*38);
 for(let i=0;i<=count;i++)for(let j=0;j<5;j++){
  const x=L*i/count, y=36+j*14+(i%2?3:0),point=i===Math.round(count*.37)&&j===2;
  const dot=svg('circle',{cx:43+x*scale,cy:y,r:point?4.7:2.1,fill:point?'#f5aa35':'#397fa4',stroke:point?'#9c5f0b':'none','stroke-width':1.3,'data-particle':point?'tracked':'air'},group);
  row.dotList.push({dot,x,point});
 }
 const tracked=row.dotList.find(d=>d.point),px=43+tracked.x*scale;svg('line',{x1:px,x2:px,y1:28,y2:99,stroke:'#d19936','stroke-width':1,'stroke-dasharray':'3 4',opacity:.65},markers);
 if(c.mode!=='travel'){
  const end=43+L*scale;
  for(const x of [43,end]){if(x===end&&c.mode==='closed')svg('rect',{x:end-4,y:18,width:9,height:93,rx:2,fill:'#b38c5b',stroke:'#765531','stroke-width':1.2},markers);else svg('path',{d:`M${x-1} 25v-9m0 87v9`,stroke:'#3c7893','stroke-width':3},markers);}
  for(const x of calcNodes(c,r)){const cx=43+x*scale;svg('line',{x1:cx,x2:cx,y1:25,y2:103,stroke:'#dc5670','stroke-width':1.5,'stroke-dasharray':'3 4'},markers);svg('circle',{cx,cy:22,r:4.6,fill:'#dc5670','data-node':x},markers);}
  const t=svg('text',{x:43+(L*scale)/2,y:123,'text-anchor':'middle','font-size':11,fill:'#416a82'},ruler);t.textContent=`${nf(L)} m${c.mode==='closed'?'・右端封閉':'・兩端開口'}`;
 }else{
  const wl=r.wavelength*scale;svg('path',{d:`M43 117H${43+wl}M43 112v10M${43+wl} 112v10`,stroke:'#247caa','stroke-width':2,fill:'none','data-wavelength':wl},ruler);
  const t=svg('text',{x:43+wl/2,y:137,'text-anchor':'middle','font-size':11,fill:'#247caa','font-weight':700},ruler);t.textContent=`一個波長 ${nf(r.wavelength)} m`;
 }
}
function renderFrame(){
 // 慢速時間：170Hz 為基準，一次循環對應四個週期；不同頻率仍依比例振動。
 const t=phase/100*4/170;
 for(const {c,r,scale,dotList,bands} of rows){
  const k=TAU/r.wavelength;const angle=TAU*c.f*t;
  const amp=r.kind==='travel'?Math.min(9,scale/k*.68):r.kind==='resonant'?Math.min(13,scale/(r.n*Math.PI/c.length)*.72):1.4;
  for(const {el,x} of bands){const compression=r.kind==='travel'?-Math.cos(k*x-angle):r.kind==='resonant'?Math.sin((c.mode==='open'?r.n*Math.PI:r.n*Math.PI/2)*x/c.length)*Math.cos(angle):-.15*Math.cos(k*x-angle);el.setAttribute('opacity',nf(Math.max(0,compression)*.42));}
  for(const {dot,x} of dotList){
   let dx;
   if(r.kind==='travel')dx=amp*Math.sin(k*x-angle);
   else if(r.kind==='resonant')dx=amp*Math.cos((c.mode==='open'?r.n*Math.PI:r.n*Math.PI/2)*x/c.length)*Math.cos(angle);
   else dx=amp*Math.sin(angle-k*x)*(c.mode==='closed'?Math.min(1,(c.length-x)/.08):1);
   dot.setAttribute('cx',nf(43+x*scale+dx));
  }
 }
 $('phase').value=String(Math.round(phase));
}
function controls(){
 const groups=mode==='travel'?[['fa','A 喇叭頻率',[170,340,680]],['fb','B 喇叭頻率',[170,340,680]]]:mode==='ends'?[['f','共同驅動頻率',freqs],['length','共同管長',[.5,1]]]:[['f','共同驅動頻率',freqs],['end','共同管口',['open','closed']]];
 $('settings').innerHTML=groups.map(([key,name,vals])=>`<div class="setting"><label>${name}</label><div class="choices" role="group" aria-label="${name}" style="--n:${vals.length}">${vals.map(v=>`<button data-key="${key}" data-value="${v}" aria-pressed="${state[key]===v}">${key==='end'?modeName(v):key==='length'?v+' m':v+' Hz'}</button>`).join('')}</div></div>`).join('');
 $('settings').querySelectorAll('button').forEach(b=>b.onclick=()=>{const {key,value}=b.dataset;state[key]=key==='end'?value:Number(value);stopTone();controls();cards();});
}
function setMode(m){mode=m;state={...presets[m]};phase=0;stopTone();pause();document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));const [title,purpose,focus,msg]=copy[m];$('stage-title').textContent=title;$('purpose').textContent=purpose;$('focus').textContent=focus;$('coach-message').textContent=msg;controls();cards();}
function tick(now){if(!running)return;if(last){phase+=Math.min(50,now-last)*.009;if(phase>=100){phase=100;renderFrame();pause();return;}}last=now;renderFrame();raf=requestAnimationFrame(tick);}
function pause(){running=false;cancelAnimationFrame(raf);last=0;$('play').textContent='▶ 播放';$('play').setAttribute('aria-pressed','false')}
function play(){if(running){pause();return;}if(phase>=100)phase=0;running=true;last=0;$('play').textContent='Ⅱ 暫停';$('play').setAttribute('aria-pressed','true');raf=requestAnimationFrame(tick);}
function stopTone(){toneSeq++;if(osc){try{osc.stop()}catch{}osc=null;}toneIndex=null;$('tone-a').textContent='♪ 聽 A 音調';$('tone-b').textContent='♪ 聽 B 音調';}
async function tone(index){
 const same=osc&&toneIndex===index;stopTone();if(same)return;const seq=toneSeq;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();if(seq!==toneSeq)return;const node=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;node.type='sine';node.frequency.value=configs()[index].f;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.025,now+.05);gain.gain.setValueAtTime(.025,now+.6);gain.gain.linearRampToValueAtTime(0,now+.7);node.connect(gain);gain.connect(audio.destination);osc=node;toneIndex=index;node.start();node.stop(now+.72);$(index?'tone-b':'tone-a').textContent='■ 停止音調';node.onended=()=>{node.disconnect();gain.disconnect();if(osc===node){osc=null;stopTone();}};}catch{$('tone-note').textContent='此裝置無法播放示範音調；仍可觀察動畫。';}
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('play').onclick=play;$('phase').oninput=()=>{pause();phase=Number($('phase').value);renderFrame();};$('reset').onclick=()=>setMode(mode);$('guide-toggle').onclick=()=>{guide=!guide;$('coach').hidden=!guide;$('guide-toggle').setAttribute('aria-pressed',String(guide));$('guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';};$('tone-a').onclick=()=>tone(0);$('tone-b').onclick=()=>tone(1);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stopTone();}});window.addEventListener('pagehide',()=>{pause();stopTone();});setMode('travel');
