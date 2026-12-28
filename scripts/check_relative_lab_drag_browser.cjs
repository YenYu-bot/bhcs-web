'use strict';
// 同一個移動量不應因為從把手中央或邊緣抓取而改變實驗讀值。
const {runDesk,assert}=require('./lab_desk_browser_harness.cjs');

async function checkDrag(t,readout,axisFor,distance=12){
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
  assert.equal(await drag(0,distance),3,'centre: one small movement');
  assert.equal(await drag(32,distance,cdp?'touchCancel':'touchEnd'),6,'leading edge: same 3 cm increment');
  assert.equal(await drag(-32,distance),9,'retry from trailing edge: same 3 cm increment');
  assert.equal(await drag(0,-distance),9,'dragging backwards never reduces a committed value');
}

(async()=>{
  await runDesk('/tools/lab/friction-efficiency/legacy.html',t=>checkDrag(t,'#r-rope',()=>[.8,-.6]));
  await runDesk('/tools/lab/pulley/legacy.html',async t=>{
    const pulley=(dy,distance)=>checkDrag(t,'#r-height',label=>{
      assert.ok(label.includes(dy<0?'往上':'往下'));
      return [0,dy];
    },distance);
    const nextPulley=async()=>{
      for(let i=0;i<3;i++) await t.p.click('#pull-5');
      assert.equal(Number(await t.p.locator('#r-height').textContent()),20);
      await t.save(); await t.next();
    };
    await pulley(1,12); // 定滑輪：向下，4 SVG 單位／cm
    await nextPulley();
    await pulley(-1,24); // 動滑輪：向上，8 SVG 單位／cm
    await nextPulley();
    await pulley(1,18); // 一定一動：向下，2 × 3 SVG 單位／cm
    await t.p.click('#pick-combo4');
    await pulley(1,36); // 二定二動：向下，4 × 3 SVG 單位／cm
  });
})().catch(e=>{console.error(e);process.exit(1);});
