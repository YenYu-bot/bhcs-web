'use strict';
// 同一個移動量不應因為從把手中央或邊緣抓取而改變實驗讀值。
const {runDesk,assert}=require('./lab_desk_browser_harness.cjs');

async function checkDrag(t,readout,axisFor){
  const {p}=t;
  const cdp=t.mobile?await p.context().newCDPSession(p):null;
  const read=async()=>Number(await p.locator(readout).textContent());
  const dragging=()=>p.locator('body').evaluate(b=>b.classList.contains('dragging'));
  const drag=async (offset, travel, end='touchEnd')=>{
    const handle=p.locator('#rig .handle').first();
    await handle.scrollIntoViewIfNeeded();
    const axis=axisFor(await handle.getAttribute('aria-label'));
    const {start,finish,hit}=await handle.evaluate((g,{offset,travel,axis})=>{
      const ring=g.querySelector('circle');
      const m=ring.ownerSVGElement.getScreenCTM();
      const cx=Number(ring.getAttribute('cx')),cy=Number(ring.getAttribute('cy'));
      const point=n=>{
        const q=new DOMPoint(cx+axis[0]*n,cy+axis[1]*n).matrixTransform(m);
        return {x:q.x,y:q.y};
      };
      const start=point(offset);
      return {start,finish:point(offset+travel),hit:document.elementFromPoint(start.x,start.y)?.closest('.handle')===g};
    },{offset,travel,axis});
    assert.ok(hit,`hit area at offset ${offset}`);
    if(cdp) await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
    else {await p.mouse.move(start.x,start.y);await p.mouse.down();}
    assert.equal(await dragging(),true,'gesture starts');
    if(cdp) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[finish]});
    else await p.mouse.move(finish.x,finish.y);
    const preview=await read();
    if(cdp) await cdp.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});
    else await p.mouse.up();
    assert.equal(await dragging(),false,'gesture clears on end or cancel');
    assert.equal(await read(),preview,'end or cancel keeps the last displayed measurement');
    return preview;
  };
  assert.equal(await read(),0);
  assert.equal(await drag(0,12),3,'centre: one small movement');
  assert.equal(await drag(32,12,cdp?'touchCancel':'touchEnd'),6,'leading edge: same 3 cm increment');
  assert.equal(await drag(-32,12),9,'retry from trailing edge: same 3 cm increment');
  assert.equal(await drag(0,-12),9,'dragging backwards never reduces a committed value');
}

(async()=>{
  await runDesk('/tools/lab/friction-efficiency/',t=>checkDrag(t,'#r-rope',()=>[.8,-.6]));
  await runDesk('/tools/lab/pulley/',t=>checkDrag(t,'#r-height',label=>[0,label.includes('往上')?-1:1]));
})().catch(e=>{console.error(e);process.exit(1);});
