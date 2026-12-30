import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {load} from './helper.mjs';

const unit=(g,t,u)=>load(g,t).CFG.units.find(x=>x.id===u);
const context=l=>({level:l,modes:['integer'],mixed:false});
const date=unit('g2','time','calendar');
let cross=0,noncross=0;
for(const level of ['advanced','challenge'])for(let i=0;i<5000;i++){
 const q=date.gen(context(level));if(!q?.sig.startsWith('dt:'))continue;
 const [,m,d,k]=q.sig.split(':').map(Number);
 const normal=new Date(Date.UTC(2027,m-1,d+k)),leap=new Date(Date.UTC(2028,m-1,d+k));
 const expected=v=>`${v.getUTCMonth()+1} 月 ${v.getUTCDate()} 日`;
 assert.equal(q.answer,expected(normal),q.expr);
 if(m===2&&normal.getUTCMonth()!==1){
  assert.match(q.expr,/平年（2 月有 28 天）/);assert.notEqual(q.answer,expected(leap));cross++;
 }else{
  assert.doesNotMatch(q.expr,/平年/);assert.equal(q.answer,expected(leap));noncross++;
 }
}
assert.ok(cross>50&&noncross>500,{cross,noncross});

const sq=unit('g8','congruence','overlap');let squares=0;
const deg=r=>r*180/Math.PI;
for(const level of ['basic','advanced','challenge'])for(let i=0;i<4000;i++){
 const q=sq.gen(context(level));if(!q?.sig.startsWith('sq:'))continue;
 const angle=Number(q.sig.split(':')[1]),t=Math.tan(angle*Math.PI/180);
 // A=(0,0), B=(1,0), E=(1,t), F=(1-t,1), so BE=CF=t; compute BF and line angle independently.
 assert.ok(0<t&&t<1,q.expr);
 const abf=deg(Math.atan2(1,t));
 const apb=deg(Math.acos(Math.max(-1,Math.min(1,(1*(-t)+t)/Math.hypot(1,t)**2))));
 assert.ok(Math.abs(abf-(90-angle))<1e-9&&Math.abs(apb-90)<1e-9);
 assert.equal(q.answer,`∠ABF＝${Math.round(abf)}°；∠APB＝${Math.round(apb)}°`);squares++;
}
assert.ok(squares>500);

// Recover each SVG's actual centre from its endpoint/radius/flags (not from production helper).
const TAU=2*Math.PI, mod=a=>(a%TAU+TAU)%TAU;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b,tol=2e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const same=(a,b)=>{close(a[0],b[0]);close(a[1],b[1]);};
function recover(path){
 const [x,y,rx,ry,rotation,large,sweep,u,v]=path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
 assert.equal(rx,ry);assert.equal(rotation,0);const dx=u-x,dy=v-y,chord=Math.hypot(dx,dy);
 assert.ok(chord<=rx*2+1e-6);
 const h=Math.sqrt(Math.max(0,rx*rx-chord*chord/4)),sgn=large===sweep?-1:1;
 const c=[(x+u)/2-sgn*dy*h/chord,(y+v)/2+sgn*dx*h/chord],angle=p=>Math.atan2(p[1]-c[1],p[0]-c[0]);
 const a=angle([x,y]),b=angle([u,v]),span=sweep?mod(b-a):mod(a-b);
 return{c,r:rx,contains(p){close(dist(p,c),rx);const q=angle(p),offset=sweep?mod(q-a):mod(a-q);assert.ok(offset<=span+1e-5||TAU-offset<1e-5,JSON.stringify({p,c,offset,span}));}};
}
const configurations={
 perp:{centres:[[30,80],[130,80]],matches:[[[80,20],[80,140]],[[80,20],[80,140]]],constructed:[80,20,80,140],equal:[[0,1]],name:'作線段 AB 的中垂線'},
 bis:{centres:[[20,130],[56,82],[80,130]],matches:[[[56,82],[80,130]],[[100,90]],[[100,90]]],constructed:[20,130,100,90],equal:[[1,2]],name:'作 ∠AOB 的角平分線'},
 onL:{centres:[[80,110],[45,110],[115,110]],matches:[[[45,110],[115,110]],[[80,55]],[[80,55]]],constructed:[80,110,80,55],equal:[[1,2]],name:'過直線 L 上一點 P 作 L 的垂線'},
 offL:{centres:[[80,25],[40,80],[120,80]],matches:[[[40,80],[120,80]],[[80,135]],[[80,135]]],constructed:[80,25,80,135],equal:[[1,2]],name:'過直線 L 外一點 P 作 L 的垂線'}
};
const identify=unit('g8','construction','identify'),found=new Set();
for(let i=0;i<1000;i++){
 const q=identify.gen(context('advanced'));if(!q?.sig.startsWith('f:'))continue;
 const [,key,options]=q.sig.split(':'),c=configurations[key];
 if(found.has(key))continue;found.add(key);
 const frag=JSDOM.fragment(q.expr),arcs=[...frag.querySelectorAll('svg path')].map(recover);
 assert.equal(arcs.length,c.centres.length);
 arcs.forEach((arc,n)=>{same(arc.c,c.centres[n]);c.matches[n].forEach(p=>arc.contains(p));});
 for(const [a,b] of c.equal)close(arcs[a].r,arcs[b].r);
 const dashed=frag.querySelector('line[stroke-dasharray]');
 assert.deepEqual(['x1','y1','x2','y2'].map(a=>+dashed.getAttribute(a)),c.constructed);
 const answerIndex='ABCD'.indexOf(q.answer[1]);assert.equal(options.split('|')[answerIndex],c.name);
 if(key==='bis'){
  const from=[20,130],to=[100,90],angle=p=>Math.atan2(p[1]-from[1],p[0]-from[0]);
  close(angle(to)-angle([56,82]),angle([80,130])-angle(to));
 }else assert.equal(c.constructed[0],c.constructed[2],'perpendicular to the horizontal line');
}
assert.equal(found.size,4,'all compass diagrams tested');
console.log('Calendar dates:',cross,'explicit common-year crossings,',noncross,'unambiguous other dates; square:',squares,'feasible independently solved angles; compass:',[...found].join(', '),'actual centres, radii, intersections and option keys.');
