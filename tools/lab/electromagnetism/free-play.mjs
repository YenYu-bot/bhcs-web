import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const sides=['A','B'],cfg={A:{turns:100,current:1},B:{turns:200,current:1}},ind={A:100,B:200};
let mode='magnet',pos=0,velocity=0,speed='slow',guide=true,raf=0,timer=0,lastDrag=0,animating=false;
const text={
 magnet:['雙線圈：電磁鐵強弱與磁極','比較匝數、電流大小和方向對電磁鐵的影響。','迴紋針數、磁力線方向與指北針的紅色 N 端。','先比較相同電流、不同匝數；再把 B 電流反向。觀察吸力和指北針有什麼差別。','長空心線圈固定 20 cm，磁場依原模型；迴紋針數和磁力線是比例示意，不是實測。'],
 induce:['雙線圈：磁鐵移動與感應電流','觀察磁通量改變才產生感應電流，並比較匝數。','磁鐵移入／移出時檢流計的方向與偏轉大小；停止時歸零。','拖動磁鐵位置或點插入、拉出，再按暫停。磁鐵留在線圈裡不動，指針會怎麼樣？','檢流計格數沿用原教學模型的速度×匝數比例，方向依本圖磁鐵極性與接線；非真實電流測量。']
};
const val=(v,n=3)=>Number(v.toFixed(n)).toString();
const field=s=>calculate('electromagnetism',{mode:'magnet',turns:s.turns,current:s.current,field:0,angle:0,rpm:0}).field*1000;
const clips=s=>Math.round(Math.abs(field(s))*8);
function defs(id){return '<defs>'+[['coil','#9a461f','#f6be82','#9a461f'],['core','#c2d5df','#eff8fc','#91b0c0'],['meter','#c38f36','#ffe3a3','#b18d3e'],['red','#a52f31','#ef8272','#bb3733'],['blue','#1d5599','#80b9ed','#2a5f99']].map(([k,a,b,c])=>'<linearGradient id="'+k+'-'+id+'"><stop stop-color="'+a+'"/><stop offset=".5" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>').join('')+'<marker id="arrow-'+id+'" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#2680a3"/></marker></defs>'}
const pole=(x,y,N,id)=>'<circle cx="'+x+'" cy="'+y+'" r="15" fill="url(#'+(N?'red':'blue')+'-'+id+')"/><text class="pole" x="'+x+'" y="'+(y+5)+'" text-anchor="middle">'+(N?'N':'S')+'</text>';
function coil(id,x,y,w,n,front=false){
 const loops=n/10;
 return Array.from({length:loops},(_,i)=>{const a=x+(i+.5)*w/loops;return '<path class="'+(front?'coil-front':'coil-back')+'" d="M'+a+' '+(y-24)+'Q'+(a+(front?10:-10))+' '+y+' '+a+' '+(y+24)+'" stroke="url(#coil-'+id+')" stroke-width="'+(n===200?3.6:5)+'" fill="none" stroke-linecap="round"/>'}).join('')
}
function compass(id,x,y,angle){
 return '<g><circle cx="'+x+'" cy="'+y+'" r="39" fill="url(#meter-'+id+')" stroke="#9d7a35" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="33" fill="#fffdf6" stroke="#a78b4b"/>'+Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return '<path d="M'+(x+28*Math.sin(a))+' '+(y+28*Math.cos(a))+'L'+(x+32*Math.sin(a))+' '+(y+32*Math.cos(a))+'" stroke="#9c8b6a"/>'}).join('')+'<text x="'+x+'" y="'+(y-19)+'" text-anchor="middle" style="font-size:9px">北</text><g class="needle compass" data-angle="'+angle+'" transform="rotate('+angle+' '+x+' '+y+')"><path d="M'+x+' '+(y-4)+'L'+(x+25)+' '+y+'L'+x+' '+(y+4)+'Z" fill="#cc4340"/><path d="M'+x+' '+(y-4)+'L'+(x-25)+' '+y+'L'+x+' '+(y+4)+'Z" fill="#d8e0e5" stroke="#7890a0"/></g><circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#9b7534"/></g>'
}
function magnet(id){
 const s=cfg[id],n=clips(s),on=s.current!==0,right=s.current>0,lines=Math.abs(s.current)*s.turns/50;
 const end=right?230:82,start=right?82:230;
 let paths='';if(on)for(let i=0;i<Math.min(8,Math.ceil(lines));i++){const h=36+Math.floor(i/2)*12,sy=i%2===0?-1:1;paths+='<path class="field-line" d="M'+end+' 95 C'+(right?275:38)+' '+(95+sy*h)+' '+(right?38:275)+' '+(95+sy*h)+' '+start+' 95" fill="none" stroke="#2680a3" opacity=".63" stroke-width="1.6" marker-end="url(#arrow-'+id+')"/><path class="direction-arrow" d="M'+(right?165:145)+' '+(95+sy*h*.75)+'H'+(right?145:165)+'" stroke="#2680a3" stroke-width="1.7" marker-end="url(#arrow-'+id+')"/>'}
 const hanger=on?'<path d="M242 107H'+(245+(Math.ceil(n/5)-1)*10+6)+'" stroke="#748692" stroke-width="3" stroke-linecap="round"/>':'';
 const chain=Array.from({length:n},(_,i)=>{const x=245+Math.floor(i/5)*10,y=107+i%5*13;return '<path class="clip" d="M'+x+' '+y+'v10a3 3 0 0 0 6 0v-8a2 2 0 0 0 -4 0v6" stroke="#566d7b" stroke-width="1.8" fill="none"/>'}).join('');
 const loose=Array.from({length:20-n},(_,i)=>'<path class="loose-clip" d="M'+(196+i%7*12)+' '+(216+Math.floor(i/7)*11)+'h8a3 3 0 0 1 0 6h-8a2 2 0 0 1 0 -4h6" stroke="#879aa5" stroke-width="1.5" fill="none"/>').join('');
 return '<svg viewBox="0 0 300 253" role="img" aria-label="線圈與指北針，吸起 '+n+' 根迴紋針">'+defs(id)+paths+'<rect x="86" y="73" width="140" height="44" rx="12" fill="url(#core-'+id+')" stroke="#7697a9"/>'+coil(id,95,95,124,s.turns)+coil(id,95,95,124,s.turns,true)+(on?pole(70,95,!right,id)+pole(242,95,right,id):'')+'<g transform="translate(28 95) scale(.66) translate(-43 -165)">'+compass(id,43,165,on?(right?0:180):-90)+'</g><text x="35" y="139" text-anchor="middle">指北針</text><path d="M97 117V165H122M180 165H218V117" fill="none" stroke="#39505d" stroke-width="3"/><rect x="121" y="151" width="60" height="28" rx="6" fill="#374955"/><rect x="'+(right?163:121)+'" y="151" width="18" height="28" rx="3" fill="#e7af48"/><text x="130" y="170" style="fill:white">'+(right?'−':'+')+'</text><text x="169" y="170" style="fill:white">'+(right?'+':'−')+'</text>'+hanger+chain+loose+'<text x="151" y="20" text-anchor="middle">'+s.turns+' 匝・'+s.current+' A</text><text x="151" y="239" text-anchor="middle">吸起 '+n+' 根</text></svg>'
}
function gauge(id,deflect){
 const angle=deflect*7;
 return '<g><circle cx="150" cy="185" r="50" fill="url(#meter-'+id+')" stroke="#a68136" stroke-width="2"/><circle cx="150" cy="185" r="43" fill="#fffdf7" stroke="#9c8a64"/>'+[-8,-6,-4,-2,0,2,4,6,8].map(n=>{const a=n*7*Math.PI/180;return '<path d="M'+(150+35*Math.sin(a))+' '+(185-35*Math.cos(a))+'L'+(150+41*Math.sin(a))+' '+(185-41*Math.cos(a))+'" stroke="#61707a" stroke-width="1.4"/>'}).join('')+'<text x="150" y="165" text-anchor="middle" style="font-size:10px">0</text><text x="119" y="183" style="font-size:10px">−</text><text x="175" y="183" style="font-size:10px">+</text><g class="needle galvanometer" data-deflection="'+deflect+'" transform="rotate('+angle+' 150 185)"><path d="M150 190V147" stroke="#c34b35" stroke-width="3" stroke-linecap="round"/></g><circle cx="150" cy="185" r="4" fill="#ae8a42"/><text x="150" y="210" text-anchor="middle">G</text></g>'
}
const def=id=>velocity*ind[id]/50;
function induction(id){
 const d=def(id),x=12+pos*.99,n=ind[id];
 return '<svg viewBox="0 0 300 253" role="img" aria-label="磁鐵位置 '+Math.round(pos)+'，檢流計 '+val(d)+' 格">'+defs(id)+'<rect x="137" y="60" width="140" height="58" rx="12" fill="url(#core-'+id+')" opacity=".8" stroke="#7697a9"/>'+coil(id,143,89,128,n)+'<g class="bar-magnet" data-position="'+pos+'"><rect x="'+x+'" y="74" width="49" height="30" rx="4" fill="url(#blue-'+id+')"/><rect x="'+(x+49)+'" y="74" width="49" height="30" rx="4" fill="url(#red-'+id+')"/><text class="pole" x="'+(x+24)+'" y="94" text-anchor="middle">S</text><text class="pole" x="'+(x+74)+'" y="94" text-anchor="middle">N</text></g>'+coil(id,143,89,128,n,true)+'<path d="M143 117V185H100M271 117V185H200" stroke="#415c6d" stroke-width="3" fill="none"/>'+gauge(id,d)+'<text x="150" y="20" text-anchor="middle">'+n+' 匝（無電池）</text><text x="150" y="245" text-anchor="middle">'+(d===0?'靜止・0 格':(d>0?'右偏 ':'左偏 ')+val(Math.abs(d),1)+' 格')+'</text></svg>'
}
function opt(items,selected){return items.map(v=>'<option value="'+v+'"'+(v===selected?' selected':'')+'>'+v+'</option>').join('')}
function setup(){
 $('#scenes').classList.toggle('induction',mode==='induce');$('#scenes').innerHTML=sides.map(id=>'<article class="mag-card" data-side="'+id+'"><h3>線圈 '+id+'</h3><div class="drawing"></div><div class="controls '+(mode==='induce'?'single':'')+'"><label>匝數（匝）<select data-turns="'+id+'">'+opt(mode==='magnet'?[50,100,200]:[100,200],mode==='magnet'?cfg[id].turns:ind[id])+'</select></label>'+(mode==='magnet'?'<label>電流（A）<select data-current="'+id+'">'+opt([-2,-1,0,1,2],cfg[id].current)+'</select></label>':'')+'</div></article>').join('');
 $('#presets').innerHTML=mode==='magnet'?'<button data-preset="turns">匝數比較</button><button data-preset="current">電流比較</button><button data-preset="polarity">磁極反轉</button>':'';
 $('#presets').hidden=mode!=='magnet';$('#motion').hidden=mode!=='induce';
 $$('#scenes [data-turns]').forEach(el=>el.onchange=()=>{const id=el.dataset.turns;if(mode==='magnet')cfg[id].turns=+el.value;else ind[id]=+el.value;render()});
 $$('#scenes [data-current]').forEach(el=>el.onchange=()=>{cfg[el.dataset.current].current=+el.value;render()});
 $$('#presets button').forEach(el=>el.onclick=()=>{cfg.A={turns:100,current:1};cfg.B=el.dataset.preset==='turns'?{turns:200,current:1}:el.dataset.preset==='current'?{turns:100,current:2}:{turns:100,current:-1};setup();render()});
 if(mode==='induce')$$('.drawing').forEach(el=>{let drag=null;el.onpointerdown=e=>{if(!e.target.closest('.bar-magnet'))return;const w=el.getBoundingClientRect().width;drag={id:e.pointerId,x:e.clientX,p:pos,scale:w/300*.99};stop();el.setPointerCapture(e.pointerId);e.preventDefault()};el.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;setPosition(Math.round(Math.min(100,Math.max(0,drag.p+(e.clientX-drag.x)/drag.scale))))};const end=e=>{if(drag?.id!==e.pointerId)return;drag=null;stop();render()};el.onpointerup=end;el.onpointercancel=end;el.onlostpointercapture=end});
 const t=text[mode];['stage-title','purpose','observe','coach-message','model-note'].forEach((id,i)=>$('#'+id).textContent=t[i]);
 $('#caption').textContent=mode==='magnet'?'兩組迴紋針以相同大小呈現；電流切換 0 A 可觀察不通電。':'兩個磁鐵同步移動；檢流計在停止時回到 0。可拖磁鐵或用滑桿直接操作。';
 render()
}
function row(label,a,b){return '<div class="result-row"><span>'+label+'</span><b>'+a+'</b><b>'+b+'</b></div>'}
function render(){
 sides.forEach(id=>$('.mag-card[data-side='+id+'] .drawing').innerHTML=mode==='magnet'?magnet(id):induction(id));
 let s=row('比較','線圈 A','線圈 B'),m;
 if(mode==='magnet'){s+=row('磁場 mT',...sides.map(id=>val(Math.abs(field(cfg[id])))))+row('迴紋針',...sides.map(id=>clips(cfg[id])+' 根'))+row('N 極位置',...sides.map(id=>cfg[id].current===0?'無':cfg[id].current>0?'右':'左'));m='線圈長度相同時，匝數 × 電流大小越大，線圈內的磁場越強。電流反向，磁極對調；迴紋針數是示意。'}
 else{$('#position').value=velocity>0?Math.floor(pos):velocity<0?Math.ceil(pos):Math.round(pos);$('#position-out').value=pos===0?'外側':pos===100?'內側':Math.round(pos)+'%';s+=row('匝數',ind.A,ind.B)+row('偏轉（格）',val(def('A'),1),val(def('B'),1));m=velocity===0?'磁鐵目前不動，磁通量沒有改變，兩個指針回到 0。':'磁鐵'+(velocity>0?'移入':'移出')+'時產生感應電流；在相同速度下，匝數越多，偏轉越大。'}
 $('#compare').innerHTML=s;$('#meaning').textContent=m;
}
function stop(){cancelAnimationFrame(raf);clearTimeout(timer);animating=false;velocity=0;lastDrag=0}
function move(target){
 stop();if(pos===target){render();return}const initial=pos,dir=Math.sign(target-initial),v=speed==='fast'?2:1,duration=Math.abs(target-initial)*20/v,t0=performance.now();
 animating=true;velocity=dir*v;render();
 const tick=now=>{if(!animating)return;const f=Math.min(1,(now-t0)/duration);pos=initial+(target-initial)*f;if(f===1)stop();render();if(animating)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)
}
function setPosition(p){cancelAnimationFrame(raf);clearTimeout(timer);animating=false;const now=performance.now(),delta=p-pos;velocity=delta===0?0:Math.sign(delta)*(lastDrag?Math.min(2,Math.max(.3,Math.abs(delta)/Math.max(1,now-lastDrag)*20)):1);lastDrag=now;pos=p;render();timer=setTimeout(()=>{stop();render()},140)}
$('#position').oninput=e=>setPosition(+e.target.value);
$('#position').addEventListener('change',()=>{stop();render()});$('#position').addEventListener('pointercancel',()=>{stop();render()});
$('#insert').onclick=()=>move(100);$('#withdraw').onclick=()=>move(0);$('#pause').onclick=()=>{stop();render()};
$$('[data-speed]').forEach(el=>el.onclick=()=>{speed=el.dataset.speed;$$('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))});
$$('[data-mode]').forEach(el=>el.onclick=()=>{stop();mode=el.dataset.mode;$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));setup()});
$('#guide-toggle').onclick=()=>{guide=!guide;$('#guide-toggle').setAttribute('aria-pressed',String(guide));$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#coach').hidden=!guide};
$('#reset').onclick=()=>{stop();pos=0;cfg.A={turns:100,current:1};cfg.B={turns:200,current:1};ind.A=100;ind.B=200;speed='slow';$$('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.speed===speed)));setup()};
setup();
