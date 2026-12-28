import { wave, AMP, LENGTH, SPEED } from './model.mjs';
const $=id=>document.getElementById(id);
const TAU=2*Math.PI, X0=36,X1=564,W=X1-X0,Y=120,U=21;
const state={mode:'travel',phase:0,end:'fixed',a2:2,n:1,playing:false,guide:true};
const descriptions={
 travel:['波峰前進，質點不跟著走','區分波的傳遞方向和繩子質點的運動。','追蹤橘色質點的上下位置，以及藍色波峰右移。','拖動時間，看橘色質點和波峰是否一起向右走。'],
 reflect:['固定端與自由端','比較相同脈波遇到兩種繩端的反射方向。','兩段繩子的入射脈波相同；比較反射後的上下方向。','播放或拖時間，觀察右端綁死與可滑動套環的差別。'],
 super:['兩個波相遇','觀察同向和反向脈波的線性疊加。','兩波相遇時合成繩形；通過後各自繼續。','切換乙波方向，拖時間讓兩波相遇，再讓它們分開。'],
 standing:['兩端固定的駐波','比較同一弦長的三種駐波，找出節點及波腹。','紅色節點始終不動；波腹在固定位置上下振動。','選 1、2、3 個波腹，拖時間觀察紅點與橘點的差異。']
};
const fmt=v=>Math.abs(v)<0.005?'0':String(Math.round(v*100)/100);
const g=(x,c)=>Math.exp(-(((x-c)/.080)**2));
const px=x=>X0+x*W, py=y=>Y-U*y;
const path=fn=>Array.from({length:177},(_,i)=>{const x=i/176;return (i?'L':'M')+px(x).toFixed(2)+' '+py(fn(x)).toFixed(2)}).join(' ');
const line=(x1,y1,x2,y2,stroke,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const circle=(x,y,r,fill,stroke='#fff')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
const label=(x,y,s,color='#46647a')=>`<text x="${x}" y="${y}" fill="${color}" font-size="12" font-weight="700" text-anchor="middle">${s}</text>`;
const curve=(fn,color='#167db5',dash='',width=4)=>`<path class="rope" d="${path(fn)}" fill="none" stroke="${color}" stroke-width="${width}" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const frame=(title,summary,inner,id)=>`<section class="wave-card"><div class="wave-head"><b>${title}</b><span>${summary}</span></div><svg id="${id}" viewBox="0 0 600 225" role="img" aria-label="${title}：${summary}">${[-4,-2,0,2,4].map(v=>line(X0,py(v),X1,py(v),v===0?'#9eb7ca':'#d8e6ed',v===0?'5 4':'')+(v===0?'':label(17,py(v)+4,v))).join('')}${inner}</svg></section>`;
const particles=(fn)=>Array.from({length:17},(_,i)=>circle(px(i/16),py(fn(i/16)),3.1,'#56a6c3')).join('');
const arrow=(x,y,dir,color)=>`<path d="M${x-dir*21} ${y}h${dir*42}m${-dir*9} -6l${dir*9} 6l${-dir*9} 6" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>`;
const fixed=()=>`<rect x="${X1}" y="35" width="16" height="196" rx="4" fill="#8ca2af"/>${circle(X1,Y,5,'#d95165')}`;
const free=fn=>`<rect x="${X1}" y="34" width="7" height="198" rx="3" fill="#8ca2af"/><ellipse cx="${X1+3}" cy="${py(fn(1))}" rx="10" ry="7" fill="#fee8af" stroke="#9b7137" stroke-width="3"/>`;
function choice(title,key,opts){return `<div class="setting"><label>${title}</label><div class="choices" style="--n:${opts.length}">${opts.map(([v,t])=>`<button data-key="${key}" data-value="${v}" aria-pressed="${String(state[key])===String(v)}">${t}</button>`).join('')}</div></div>`}
function model(){return wave({phase:Math.min(3,Math.floor(state.phase*4)%4),end:state.end,a2:state.a2,meet:state.phase<.48?'before':state.phase>.52?'after':'overlap',mode:state.n})}
function render(){
 const t=state.phase,mode=state.mode,r=model(),d=descriptions[mode];
 $('stage-title').textContent=d[0];$('purpose').textContent=d[1];$('focus').textContent=d[2];$('coach-message').textContent=d[3];
 let html='',cards=[],meaning='',title='',settings='';
 const card=(a,b,c)=>`<div class="comparison-card"><small>${a}</small><strong>${b}</strong><small>${c}</small></div>`;
 if(mode==='travel'){
   const fn=x=>AMP*Math.sin(TAU*(2*x-t)),q=.375;
   const crest=((.25+t)%1)/2+.5;
   html=frame('行進的繩波','波形向右傳遞',curve(fn)+particles(fn)+line(px(q),35,px(q),225,'#d19b53','4 4')+circle(px(q),py(fn(q)),7,'#f3a43c','#a66618')+circle(px(crest),py(AMP),6,'#1684b6')+arrow(px(crest),38,1,'#1684b6')+label(px(q),217,'同一質點','#a66618')+label(px(crest),26,'波峰 →','#1684b6'),'travel-wave');
   cards=[card('質點的水平位置','固定不變','橘點只能沿虛線上下移動'),card('橘色質點位移',fmt(fn(q))+' 格','向上為正；波峰沿繩子向右傳遞')];title='波傳的是擾動';meaning='波峰持續右移，但繩上的橘點不會被帶到右邊。';
 }else if(mode==='reflect'){
   const c=.15+1.70*t;
   const refl=sign=>x=>AMP*(g(x,c)+sign*g(x,2-c));
   for(const [end,s] of [['fixed',-1],['free',1]]){
     const fn=refl(s), current=t<.5?c:2-c;
     html+=frame(end==='fixed'?'A：固定端':'B：自由端',t<.42?'入射 →':t>.58?'← 反射':'到達端點',curve(fn)+particles(fn)+(end==='fixed'?fixed():free(fn))+arrow(px(Math.max(.08,Math.min(.92,current))),35,t<=.5?1:-1,'#137eaa'),end+'-wave');
   }
   cards=[card('固定端反射','上下顛倒','端點位移為 0'),card('自由端反射','不顛倒','套環可沿直桿上下滑動')];
   title='同一脈波，兩種反射';meaning='兩端的入射波相同。固定端必須保持不動；自由端允許位移。';
 }else if(mode==='super'){
   const ca=.15+.7*t, cb=.85-.7*t,fa=x=>AMP*g(x,ca),fb=x=>state.a2*g(x,cb),fn=x=>fa(x)+fb(x);
   const max=Math.max(...Array.from({length:177},(_,i)=>fn(i/176))),min=Math.min(...Array.from({length:177},(_,i)=>fn(i/176)));
   html=frame('甲波與乙波','甲向右、乙向左',curve(fa,'#dc8a27','5 4',3)+curve(fb,'#8c61bc','5 4',3)+arrow(px(ca),35,1,'#dc8a27')+arrow(px(cb),48,-1,'#8c61bc'),'components-wave')
   +frame('合成繩形','實際位移 = 甲 + 乙',curve(fn)+particles(fn)+circle(px(.5),py(fn(.5)),7,'#f3a43c','#a66618'),'sum-wave');
   settings=choice('乙波方向','a2',[[2,'向上 +2 格'],[-2,'向下 −2 格']]);
   cards=[card('重疊中央位移',fmt(fn(.5))+' 格','甲波位移 + 乙波位移'),card('目前最大／最小位移',fmt(max)+'／'+fmt(min)+' 格','固定尺度，能直接比較疊加高度')];title='相消不是消失';meaning='相遇時位移相加；反向脈波可以暫時抵消，但離開重疊位置後仍繼續傳遞。';
 }else{
   const n=state.n,envelope=x=>AMP*Math.sin(n*Math.PI*x),fn=x=>envelope(x)*Math.cos(TAU*t*n);
   const nodes=Array.from({length:n+1},(_,i)=>circle(px(i/n),Y,6,'#dc5670')).join('');
   const bellies=Array.from({length:n},(_,i)=>{const x=(i+.5)/n;return circle(px(x),py(fn(x)),6,'#f3a43c','#a66618')+label(px(x),217,'腹點','#a66618')}).join('');
   html=frame('兩端固定的繩子','弦長 '+LENGTH+' cm',curve(envelope,'#8fa7bb','5 4',2)+curve(x=>-envelope(x),'#8fa7bb','5 4',2)+curve(fn)+particles(fn)+nodes+bellies+fixed()+circle(X0,Y,5,'#d95165'),'standing-wave');
   settings=choice('波腹數','n',[[1,'1 個'],[2,'2 個'],[3,'3 個']]);
   cards=[card('波節／波腹',r.nodes+'／'+r.antinodes,'紅點固定；橘點振幅最大'),card('波長／頻率',fmt(r.lambda)+' cm／'+fmt(r.freq)+' Hz','同弦長，頻率越高，波長越短')];title='駐波形狀不向前移';meaning='波腹振動、波節不動；相鄰波節相距半個波長。繩波速固定 '+SPEED+' m/s。';
 }
 $('waves').dataset.view=mode;$('waves').innerHTML=html;$('comparison').innerHTML=cards.join('');$('meaning-title').textContent=title;$('meaning').textContent=meaning;
 if(render.lastSettings!==settings){$('settings').innerHTML=settings;render.lastSettings=settings;}
 $('phase').value=String(Math.round(t*100));$('phase-label').textContent=Math.round(t*100)+'%';
}
let raf=0,last=0;
function tick(time){if(!state.playing)return; if(last){state.phase=(state.phase+(time-last)/6000)%1;}last=time;render();raf=requestAnimationFrame(tick);}
function play(v){state.playing=v;$('play').setAttribute('aria-pressed',String(v));$('play').textContent=v?'⏸ 暫停':'▶ 播放';cancelAnimationFrame(raf);last=0;if(v)raf=requestAnimationFrame(tick);}
function reset(){play(false);state.phase=0;state.a2=2;state.n=1;render();}
document.querySelector('.modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;state.mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));reset()});
$('settings').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(!b)return;state[b.dataset.key]=Number(b.dataset.value);render()});
$('phase').addEventListener('input',()=>{play(false);state.phase=Number($('phase').value)/100;render()});
$('play').addEventListener('click',()=>{if(state.phase===1)state.phase=0;play(!state.playing)});
$('guide-toggle').addEventListener('click',()=>{state.guide=!state.guide;$('coach').hidden=!state.guide;$('guide-toggle').setAttribute('aria-pressed',String(state.guide));$('guide-toggle').textContent='余老師引導 '+(state.guide?'✓':'關')});
$('reset').addEventListener('click',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
render();
