'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,390,320])){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[],fails=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/spring-friction/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-side=B]');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};
  const mode=async m=>{const loc=p.locator('[data-mode='+m+']');await click(loc);await p.waitForTimeout(120);assert.equal(await loc.getAttribute('aria-pressed'),'true','mode switch '+m)};
  const a=p.locator('[data-side=A]'), q=p.locator('[data-side=B]');
  const mass=m=>p.locator('button[data-mass="'+m+'"]');
  const lay=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const shot=async name=>{if(process.env.SPRING_SHOTS)await p.screenshot({path:'/tmp/spring-'+name+'-'+width+'.png',fullPage:true})};
  for(const m of [0,.5,1,1.5,2]){await click(mass(m));assert.equal(Number(await q.getAttribute('data-mass')),m);assert.equal(Number(await q.locator('[data-scale-y]').getAttribute('data-scale-y')),156+4*Math.min(m*20,30));assert.equal(await q.getAttribute('data-over'),String(m>1.5));await lay()}
  await shot('over');await click(mass(.5));
  // A real pointer drag from the mass tray into the right-hand spring, then a miss and a cancel.
  for(const [m,success,cancel] of [[1.5,true,false],[0,false,false],[2,false,true],[1,true,false]]){
    const source=mass(m);await source.scrollIntoViewIfNeeded();const sb=await source.boundingBox(),tb=await q.boundingBox(),x=sb.x+sb.width/2,y=sb.y+sb.height/2,tx=success?tb.x+tb.width/2:sb.x-2,ty=success?Math.min(tb.y+60,860):sb.y-14;const before=await q.getAttribute('data-mass');
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let k=1;k<=8;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*k/8,y:y+(ty-y)*k/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:8});if(cancel)await source.dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
    await p.waitForTimeout(120);assert.equal(await q.getAttribute('data-mass'),success?String(m):before);assert.equal(await p.locator('#mass-ghost').count(),0)
  }
  await shot('spring');
  const range=async(id,v)=>p.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  for(const m of ['friction','mass','area']){
    await mode(m);
    for(const f of [0,5,6,7,9,12,13,16]){await range('pull',f);await range('time',50);
      for(const [loc,kg] of [[a,2],...(m==='friction'?[]:[[q,m==='mass'?4:2]])]){
        const fs=.3*kg*10,fk=.2*kg*10;assert.equal(Number(await loc.getAttribute('data-fs')),fs);assert.equal(Number(await loc.getAttribute('data-fk')),fk);assert.equal(await loc.getAttribute('data-friction'),f<fs?'rest':f===fs?'edge':'moving');const d=f>fs?.5*(f-fk)/kg*.25:0;assert.ok(Math.abs(Number(await loc.getAttribute('data-distance'))-d)<1e-8);assert.ok(Math.abs(Number(await loc.locator('[data-block]').getAttribute('x'))-(80+145*d))<1e-8)
      }await lay();
      if(f===9)await shot(m);
    }
    await range('pull',16);await click(p.locator('#play'));await p.waitForTimeout(500);await click(p.locator('#play'));assert.ok(Number(await a.getAttribute('data-distance'))>0);const frozen=await p.locator('#time').inputValue();await p.waitForTimeout(350);assert.equal(await p.locator('#time').inputValue(),frozen);
  }
  await mode('mass');
  for(const id of ['pull','time']){
    const slider=p.locator('#'+id);await slider.scrollIntoViewIfNeeded();const box=await slider.boundingBox(),x=box.x+10,y=box.y+box.height/2,end=box.x+box.width*.81;
    await slider.focus();await p.keyboard.press('Home');assert.equal(await slider.inputValue(),'0');
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let k=1;k<=6;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*k/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
    assert.ok(Number(await slider.inputValue())>(id==='pull'?9:25),'true slider drag');
  }
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await mode('spring');await click(mass(1));await lay();assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head');const dh=await head.screenshot(),ds=await q.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'spring header');await assertSamePalette(p,ds,await q.screenshot(),'spring view',{allowTwoLevelDither:true})}
  const key='bhcs.lab.spring-friction.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  await click(p.locator('#ctl-btns button').first());await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/spring-friction/');await mode('mass');await range('pull',13);await range('time',50);assert.deepEqual(await notebook(),old);
  // Verify all original tasks still work from the original record after navigating away, then reload.
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  assert.equal(await p.locator('#note-count').textContent(),'1');
  const legacyButton=i=>p.locator('#ctl-btns button').nth(i);
  const save=()=>click(p.locator('#save'));
  const next=()=>click(p.locator('#task-go'));
  await click(legacyButton(0));await save();await next();
  await click(legacyButton(0));await click(legacyButton(0));await save();await next();
  await click(legacyButton(1));await save();await click(legacyButton(1));await save();await next();
  await click(legacyButton(1));await save();await click(legacyButton(1));await save();await next();
  for(let step=0;step<2;step++){await click(legacyButton(2));await save();await click(legacyButton(1));await click(legacyButton(2));await save();await next()}
  const answers=[0,1,2,1,0];for(let i=0;i<answers.length;i++){await click(p.locator('#quiz button').nth(answers[i]));if(i<4)await click(p.locator('#bubble button').filter({hasText:'下一題'}))}
  await click(p.locator('#task-go'));assert.ok(await p.locator('#finish-dialog').isVisible());assert.match(await p.locator('#stars').getAttribute('aria-label'),/7 個任務中的 7 個/);
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');const complete=await notebook();assert.equal(complete?.value?.records?.length,11);assert.equal(complete?.value?.done?.length,7);await p.goto(origin+'/tools/lab/spring-friction/');await mode('area');assert.deepEqual(await notebook(),complete);

  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'spring 5 masses, drag/drop/miss/cancel and 24 friction comparisons');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
