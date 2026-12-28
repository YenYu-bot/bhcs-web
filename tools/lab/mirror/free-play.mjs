import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const X=320,Y=148,P=7.2,H=54,F=10;
const x=d=>X-d*P,fmt=n=>String(Math.round(n*10)/10),measured=(n,places=2)=>{const r=+n.toFixed(places);return (Math.abs(n-r)>1e-8?'約 ':'')+r;},clamp=n=>Math.max(5,Math.min(40,Math.round(n*2)/2));
let mirror='plane',u=30,scr=22,guide=true,drag=null;
const svg=$('#scene'),object=$('#object'),screen=$('#screen');
const path=(id,d)=>$(id).setAttribute('d',d);
const trans=(id,v)=>$(id).setAttribute('transform',v);
const setText=(id,t)=>$(id).textContent=t;
const show=(id,on)=>$(id).style.display=on?'':'none';
const at=(d,y)=>x(d)+' '+y;
function drawTicks(){
 const marks=[];
 for(let d=-40;d<=40;d+=5){
  const p=x(d),major=d%10===0;
  marks.push('<path d="M'+p+' 270v'+(major?9:5)+'" stroke="#71859e" stroke-width="1.3"/>');
  if(major)marks.push('<text x="'+p+'" y="291" text-anchor="middle" font-size="13" font-weight="750" fill="#42658c">'+(d===0?'0':Math.abs(d))+'</text>');
  if(d===-10||d===10||d===-20||d===20)marks.push('<circle data-focal="'+d+'" cx="'+p+'" cy="'+Y+'" r="3.5" fill="#365b87"/><text data-focal="'+d+'" x="'+p+'" y="'+(Y+19)+'" text-anchor="middle" font-size="13" font-weight="900" fill="#365b87">'+(Math.abs(d)===10?'F':'C')+'</text>');
 }
 $('#ticks').innerHTML=marks.join('');
}
function render(){
 const o=mirror==='plane'?{kind:'virtual',v:-u,m:1,f:Infinity}:calculate('optics',{kind:mirror==='concave'?'convex':'concave',u,f:F}),real=o.kind==='real',virtual=o.kind==='virtual',finite=o.kind!=='focus';
 const sx=x(u),tx=x(scr),hY=Y-H,start=at(u,hY),end=42;
 // Positive distance is in front of the mirror. Solid rays reflect only on the
 // object side; dashed backward extensions alone cross into the rear half.
 const bend=mirror==='concave'?-22:mirror==='convex'?22:0;
 // Draw the intersection with the depicted quadratic surface (parallel ray).
 // Use the paraxial model's image for the idealized reflected direction.
 const t=(hY-55)/186,contactX=X+bend*(1-2*t)**2,d0=(X-contactX)/P;
 const slopeA=finite?(Y-H*o.m-hY)/(o.v-d0):H/u;
 const ya=d=>hY+slopeA*(d-d0),yb=d=>Y+H*d/u;
 path('#incident-a','M'+start+'L'+contactX+' '+hY);path('#incident-b','M'+start+'L'+X+' '+Y);
 path('#ray-a','M'+contactX+' '+hY+'L'+at(end,ya(end)));
 path('#ray-b','M'+X+' '+Y+'L'+at(end,yb(end)));
 path('#virtual-a',virtual?'M'+contactX+' '+hY+'L'+at(Math.max(o.v,-42),ya(Math.max(o.v,-42))):'');
 path('#virtual-b',virtual?'M'+X+' '+Y+'L'+at(Math.max(o.v,-42),yb(Math.max(o.v,-42))):'');
 // Each outgoing ray gets an arrow within the rail even when far endpoints clip.
 const arrow=(id,d,y,slope)=>{
   const px=x(d),py=y(d),dx=-P,dy=slope,scale=6/Math.hypot(dx,dy),ux=dx*scale,uy=dy*scale;
   path(id,'M'+(px-ux-uy*.7)+' '+(py-uy+ux*.7)+'L'+px+' '+py+'L'+(px-ux+uy*.7)+' '+(py-uy-ux*.7));
 };
 arrow('#arrow-a',d0+4,ya,slopeA);arrow('#arrow-b',4,yb,H/u);

 const surface='M'+(X+bend)+' 55Q'+(X-bend)+' 148 '+(X+bend)+' 241';
 path('#mirror-surface',surface);path('#mirror-back','M'+(X+bend+5)+' 55Q'+(X-bend+5)+' 148 '+(X+bend+5)+' 241');
 $$('[data-focal]').forEach(e=>{e.style.display=mirror==='plane'||(mirror==='concave'?+e.dataset.focal<0:+e.dataset.focal>0)?'none':''});
 trans('#object','translate('+sx+' '+Y+')');trans('#screen','translate('+tx+' '+Y+')');
 object.setAttribute('aria-valuenow',u);screen.setAttribute('aria-valuenow',scr);
 object.setAttribute('aria-valuetext',fmt(u)+' 公分');screen.setAttribute('aria-valuetext',fmt(scr)+' 公分');
 const inView=finite&&Math.abs(o.v)<=40&&Y-H*o.m>=10&&Y-H*o.m<=263;
 show('#image',inView);
 if(inView){trans('#image','translate('+x(o.v)+' '+Y+') scale('+Math.abs(o.m)+' '+o.m+')');$('#image').setAttribute('opacity',virtual?'.5':'.86');$('#image path').style.display=virtual?'':'none';}
 setText('#offscreen',finite&&!inView?(Math.abs(o.v)>40?'像的位置超出光具座':'像太大，超出光具座畫面'):!finite?'反射光平行':'');
 const sharp=real&&Math.abs(scr-o.v)<=.5;
 const manageable=real&&Math.abs(o.m)<=3.1&&Math.abs(o.v)<=40;
 show('#screen-picture',manageable);show('#screen-light',!sharp||!manageable);
 if(manageable){trans('#screen-picture','translate(90 75) scale(2.3 -2.3)');$('#blur-amount').setAttribute('stdDeviation',sharp?0:Math.min(8,1.5+Math.abs(scr-o.v)*.5));}
 const screenStatus=sharp?'接到清楚的倒立實像':virtual?'虛像不能投在光屏':!finite?'光線平行，接不到有限像':!manageable?'像在畫面外或超出光屏範圍':'尚未對焦，移動光屏';
 setText('#screen-status',screenStatus);$('#screen-status').dataset.sharp=String(sharp);
 const eyeFits=finite&&Math.abs(o.m)<=2.7;const commonScale=eyeFits?Math.min(1.3,2.6/Math.max(1,Math.abs(o.m))):1.3;
 show('#eye-picture',eyeFits);
 trans('#reference-picture','translate(47 95) scale('+commonScale+')');if(eyeFits)trans('#eye-picture','translate(131 95) scale('+Math.abs(o.m)*commonScale+' '+o.m*commonScale+')');
 setText('#eye-label',eyeFits?(virtual?'虛像':'實像'):'');setText('#ratio-note',eyeFits&&commonScale<1.3?'像較大，兩圖同比縮小以放得下':'兩圖固定同尺度，可比較大小');
 setText('#eye-status',!finite?'無有限像':!eyeFits?'像太大，超出比較框':virtual?'從鏡前看見正立虛像':'倒立實像（反射光會聚）');
 // A real-image preview shows optical geometry, not a guaranteed naked-eye view.
 const size=finite?(Math.abs(Math.abs(o.m)-1)<1e-6?'等大':Math.abs(o.m)>1?'放大':'縮小'):'';
 const kind=finite?(virtual?'正立':'倒立')+'・'+size+'・'+(virtual?'虛像':'實像'):'焦點上・光線平行';
 setText('#kind',kind);setText('#image-distance',finite?measured(Math.abs(o.v),1)+' cm '+(o.v>0?'鏡前':'鏡後'):'無有限像距');setText('#magnification',finite?measured(Math.abs(o.m))+' 倍':'不定義');
 setText('#coach-message',mirror==='plane'?'把蠟燭往鏡子靠近，看看鏡後的虛像離鏡面多遠。':mirror==='convex'?'同樣的物距，切換平面鏡與凸面鏡，看看像有多大。':u===F?'把光屏移近、移遠，觀察互相平行的反射光線。':u<F?'焦點內：從鏡前看虛像，光屏能不能接到？':'在鏡前拖光屏找出清楚的像，再移動蠟燭。');
 setText('#meaning-text',virtual?'反射光線的反向延長線在鏡後交會。這是正立'+size+'虛像，光屏上沒有清楚的像。':!finite?'兩條反射光線平行，光屏移到任何有限距離都不會形成清楚像。':sharp?'光屏在反射光線會聚的位置，得到倒立'+size+'實像。':'光屏不在光線會聚位置，像會模糊。移動光屏直到清楚。');
 $('#object-distance').value=u;$('#screen-distance').value=scr;setText('#object-value',fmt(u)+' cm');setText('#screen-value',fmt(scr)+' cm');
 $$('[data-u]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.u===u)));$$('[data-mirror]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mirror===mirror)));
 svg.dataset.mirror=mirror;svg.dataset.kind=o.kind;svg.dataset.v=finite?o.v:'';svg.dataset.m=finite?o.m:'';svg.dataset.u=u;svg.dataset.screen=scr;
}
function update(k,n){if(k==='object')u=clamp(n);else scr=clamp(n);render();}
function localX(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return p.x;}
for(const el of [object,screen]){
 const k=el.dataset.handle;
 el.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;e.preventDefault();el.setPointerCapture(e.pointerId);drag={id:e.pointerId,k,x:localX(e),initial:k==='object'?u:scr};});
 el.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;update(k,drag.initial+(localX(e)-drag.x)/P*-1);});
 el.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;update(k,drag.initial+(localX(e)-drag.x)/P*-1);drag=null;});
 for(const ev of ['pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
 el.addEventListener('keydown',e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta)return;e.preventDefault();update(k,(k==='object'?u:scr)+delta*.5*-1);});
}
$('#object-distance').oninput=e=>update('object',+e.target.value);$('#screen-distance').oninput=e=>update('screen',+e.target.value);
// Activate direct touch taps after a captured SVG drag without waiting for a
// browser-generated click. Preserve keyboard/mouse and reject scrolling/cancels.
function activate(b,action){
 let tap=null,handled=-Infinity;
 b.addEventListener('pointerdown',e=>{if((e.pointerType==='touch'||e.pointerType==='pen')&&e.isPrimary&&e.button===0)tap={id:e.pointerId,x:e.clientX,y:e.clientY};});
 b.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap=null;});
 b.addEventListener('pointercancel',e=>{if(tap?.id===e.pointerId)tap=null;});
 b.addEventListener('pointerup',e=>{if(tap?.id!==e.pointerId)return;const start=tap;tap=null;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||!b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;handled=performance.now();action();});
 b.addEventListener('click',e=>{if(e.detail!==0&&(e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents||(!e.pointerType&&performance.now()-handled<700)))return;action();});
}
$$('[data-u]').forEach(b=>activate(b,()=>update('object',+b.dataset.u)));$$('[data-mirror]').forEach(b=>activate(b,()=>{mirror=b.dataset.mirror;render();}));
activate($('#screen-minus'),()=>update('screen',scr+.5));activate($('#screen-plus'),()=>update('screen',scr-.5));
activate($('#reset'),()=>{mirror='plane';u=30;scr=22;render();});
activate($('#guide-toggle'),()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));});
drawTicks();render();
