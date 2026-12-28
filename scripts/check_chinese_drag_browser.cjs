// Exercise the actual public game without external services or test-only app code.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://chinese-drag.test';
const plain=(s)=>s.replace(/[【】]/g,'');
const url=(unit)=>origin+'/tools/chinese-game.html?grade=j7&unit='+unit+'&level=1&mode=dojo';

async function exercise(browser,{mobile,round,pair,build}) {
  const context=await browser.newContext({viewport:{width:mobile?390:1280,height:900},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try {
    await context.addInitScript(()=>{ Math.random=()=>0;document.addEventListener('pointerdown',e=>{window.__dragTestPointer=e.pointerId;},true); localStorage.setItem('bhcs-chinese-game-mute','1'); });
    await context.route('**/*',async(route)=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      const p=path.join(root,u.pathname);
      if(!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});
      await route.fulfill({path:p,contentType:p.endsWith('.js')?'text/javascript; charset=utf-8':p.endsWith('.html')?'text/html; charset=utf-8':undefined});
    });
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url('ziyin'));
    const card=(i)=>page.locator('.cg-pool .cg-card').nth(i);
    const bin=(i)=>page.locator('.cg-bin').nth(i);
    const placed=(i)=>bin(i).locator('.cg-bin-items .in');
    const tip=page.locator('.cg-sort .cg-tip');
    const center=async loc=>{ const b=await loc.boundingBox(); assert.ok(b);return {x:b.x+b.width/2,y:b.y+b.height/2}; };
    const cdp=mobile?await context.newCDPSession(page):null;
    const down=async(p)=> mobile?cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]}):(await page.mouse.move(p.x,p.y),await page.mouse.down());
    const move=async(p)=> mobile?cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p]}):page.mouse.move(p.x,p.y);
    const up=async(cancel=false)=>mobile?cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]}):page.mouse.up();
    const drag=async(from,to)=>{await down(from);await move(to);await up();};
    const tap=async loc=>mobile?loc.tap():loc.click();
    await card(0).waitFor();
    const order=await page.locator('.cg-pool .cg-card span:first-child').allTextContents();
    assert.deepEqual(order,round.cards.map(c=>plain(c.text)));
    const settled=async()=>assert.equal(await page.locator('.cg-ghost,.cg-lifted,.cg-over').count(),0,'drag state cleared');

    const left=await bin(0).boundingBox(),rightBox=await bin(1).boundingBox();
    assert.ok(rightBox.x>left.x+left.width,'Test expects two adjacent bins');
    const gap={x:(left.x+left.width+rightBox.x)/2,y:left.y+left.height/2};
    await drag(await center(card(0)),gap);
    assert.match(await tip.textContent(),/沒有扣分/);
    assert.equal(await page.locator('.cg-bin-items .in').count(),0,'Ambiguous gap must not pick a bin');
    await settled();

    await tap(card(0));
    assert.equal(await card(0).getAttribute('aria-pressed'),'true');
    const j=1, b=round.cards[j].bin, source=await center(card(j));
    const box=await bin(b).boundingBox();
    // Release just below the only bin under the card (not over the target itself).
    const edge={x:box.x+box.width/2,y:box.y+box.height+1};
    assert.equal(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('[data-drop]'),edge),false);
    await drag(source,edge);
    assert.equal(await placed(b).textContent(),plain(round.cards[j].text));
    assert.equal(await card(0).getAttribute('aria-pressed'),'false');
    await settled();

    // Missing the board or canceling is not an answer.
    const start=await center(card(0));
    await drag(start,{x:5,y:5});
    assert.match(await tip.textContent(),/沒有扣分/);
    assert.equal(await page.locator('.cg-bin-items .in').count(),1);
    await settled();
    await down(start);await move(await center(bin(round.cards[0].bin)));
    assert.equal(await page.locator('.cg-ghost').count(),1);
    if(mobile)await up(true);
    else {
      // releasePointerCapture updates the pending capture target. The browser
      // processes it before the next pointer event, not necessarily during the
      // release call (Pointer Events, Process pending pointer capture).
      const releaseAt=await center(bin(round.cards[0].bin));
      assert.equal(await card(0).evaluate(e=>e.hasPointerCapture(window.__dragTestPointer)),true);
      await card(0).evaluate(e=>{
        window.__dragTestLostCapture=false;
        e.addEventListener('lostpointercapture',()=>{window.__dragTestLostCapture=true;},{once:true});
        e.releasePointerCapture(window.__dragTestPointer);
      });
      // Move by one pixel while still holding the card over the same valid bin.
      // The real lostpointercapture event must cancel it BEFORE mouse-up.
      await move({x:releaseAt.x+1,y:releaseAt.y});
      await page.waitForFunction(()=>window.__dragTestLostCapture===true&&!document.querySelector('.cg-ghost'));
      assert.equal(await page.locator('.cg-bin-items .in').count(),1);
      await up();
    }
    await settled();
    assert.equal(await page.locator('.cg-bin-items .in').count(),1);

    // Tap/keyboard flow still works, even after an interrupted gesture.
    if(mobile)await tap(card(0));else await card(0).press('Space');
    await tap(bin(round.cards[0].bin).locator('button'));
    assert.equal(await page.locator('.cg-bin-items .in').count(),2);
    for(let i=2;i<round.cards.length;i++){
      await tap(card(i));
      await tap(bin(round.cards[i].bin).locator('button'));
    }
    assert.equal(await page.getByText('一次就對！',{exact:true}).count(),1);

    // 文言配對同樣用拖曳：放入錯格仍是答錯，放對才算。
    await page.goto(url('wenyan'));
    await card(0).waitFor();
    const right=pair.cards[0].bin, wrong=(right+1)%pair.bins.length;
    await drag(await center(card(0)),await center(bin(wrong)));
    assert.match(await tip.textContent(),/不是放在/);
    assert.equal(await page.locator('.cg-bin-items .in').count(),0);
    await drag(await center(card(0)),await center(bin(right)));
    assert.equal(await placed(right).textContent(),plain(pair.cards[0].text));

    // 成語拼圖共用拖曳工具，確認並未破壞既有拼字玩法。
    await page.goto(url('chengyu'));
    const gem=page.locator('.cg-gem').filter({hasText:build.answer[0]}).first();
    const slots=page.locator('.cg-slots');
    await drag(await center(gem),await center(slots));
    assert.equal(await slots.locator('.cg-slot.full').textContent(),build.answer[0]);
    await settled();
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
}
(async()=>{
  const {handsOnRound}=await import(pathToFileURL(path.join(root,'assets/chinese/game.js')));
  const {makeRng}=await import(pathToFileURL(path.join(root,'assets/chinese/core.js')));
  const round=handsOnRound(makeRng(0),'ziyin',1,new Set(),'j7');
  assert.equal(round.kind,'sort');
  const pair=handsOnRound(makeRng(0),'wenyan',1,new Set(),'j7');
  const build=handsOnRound(makeRng(0),'chengyu',1,new Set(),'j7');
  assert.equal(pair.kind,'sort');assert.equal(build.kind,'build');
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    await Promise.all([exercise(browser,{mobile:false,round,pair,build}),exercise(browser,{mobile:true,round,pair,build})]);
    console.log('Chinese game: desktop mouse and mobile touch sorting, matching, edge/gap drops, cancellation, fallback and building passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
