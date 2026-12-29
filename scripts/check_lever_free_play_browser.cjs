'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[],fails=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/lever/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-weight-btn=w3]');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};
  const sel=id=>click(p.locator('[data-weight-btn='+id+']'));
  const pos=async v=>p.locator('#position').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  const where=id=>p.locator('[data-weight='+id+']').getAttribute('data-position');
  const direction=async d=>{assert.equal(await p.locator('#scene-result').getAttribute('data-direction'),d);assert.match(await p.locator('#rig g[transform]').first().getAttribute('transform'),new RegExp('rotate\\('+(d==='balanced'?'0':d==='left'?'-7':'7')+' '))};
  const lay=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const shot=async name=>{if(process.env.LEVER_SHOTS)await p.screenshot({path:'/tmp/lever-'+name+'-'+width+'.png',fullPage:true})};
  const torque=async(l,r)=>{const nums=await p.locator('#comparison strong').allTextContents();assert.deepEqual(nums,[l+' N·cm',r+' N·cm'])};
  await torque(200,200);await direction('balanced');await lay();await shot('balance');await sel('w3');await click(p.locator('[data-hook="30"] rect'));assert.equal(await where('w3'),'30');await torque(200,150);await click(p.locator('#reset'));
  await pos(20);await torque(200,100);await direction('left');await shot('left');await pos(50);await torque(200,250);await direction('right');await pos(40);await direction('balanced');
  // Test selected placement with keyboard, then add at 0 cm and return to tray.
  await sel('w4');await click(p.locator('#center'));assert.equal(await where('w4'),'0');await torque(200,200);await click(p.locator('#return-tray'));assert.equal(await p.locator('[data-weight=w4]').count(),0);
  await sel('w3');await p.locator('#position').focus();await p.keyboard.press('ArrowLeft');assert.equal(await where('w3'),'35');await click(p.locator('#right'));assert.equal(await where('w3'),'40');
  await click(p.locator('#clear'));await torque(0,0);await direction('balanced');
  for(const id of ['w1','w2','w3','w4']){await sel(id);await pos(-20);assert.equal(await where(id),'-20')}
  await sel('w5');await pos(-20);assert.equal(await p.locator('[data-weight=w5]').count(),0);assert.match(await p.locator('#scene-result').innerText(),/最多 4/);await pos(50);await torque(400,250);await lay();
  // Exact model across many combinations, preserving six distinct ids, 4 per hook cap.
  await click(p.locator('#clear'));for(const id of ['w1','w2','w3','w4','w5','w6']){await sel(id);await pos(id==='w1'?-50:id==='w2'?-40:id==='w3'?-20:id==='w4'?0:id==='w5'?25:50)}
  await torque(550,375);await direction('left');await lay();
  // Drag from scene and from tray: scroll source and destination into same viewport then drag.
  await click(p.locator('#reset'));await p.locator('#scene').scrollIntoViewIfNeeded();const scene=p.locator('#scene');const box=await scene.boundingBox();
  const drag=async(source,x,y,cancel=false)=>{const sb=await source.boundingBox();const sx=sb.x+sb.width/2,sy=sb.y+sb.height/2;
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let k=1;k<=8;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+(x-sx)*k/8,y:sy+(y-sy)*k/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(x,y,{steps:8});if(cancel)await source.dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
    await p.waitForTimeout(100);assert.equal(await p.locator('#drag-ghost').count(),0)
  };
  const coord=async x=>scene.evaluate((svg,x)=>{const pt=svg.createSVGPoint();pt.x=380+x*6.3;pt.y=113;const p=pt.matrixTransform(svg.getScreenCTM());return {x:p.x,y:p.y}},x);
  let dst=await coord(20);await drag(p.locator('[data-weight=w3] rect').last(),dst.x,dst.y);assert.equal(await where('w3'),'20');await direction('left');
  dst=await coord(20);await drag(p.locator('[data-weight-btn=w4]'),dst.x,dst.y);assert.equal(await where('w4'),'20');await direction('balanced');
  dst=await coord(50);await drag(p.locator('[data-weight=w3] rect').last(),dst.x,dst.y,true);assert.equal(await where('w3'),'20');await direction('balanced');
  await sel('w3');await p.locator('#position').scrollIntoViewIfNeeded();const bb=await p.locator('#position').boundingBox();const x=bb.x+10,y=bb.y+bb.height/2,end=bb.x+bb.width*.8;
  await p.locator('#position').focus();await p.keyboard.press('Home');
  if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let k=1;k<=6;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*k/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
  assert.ok(Number(await where('w3'))>15);
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);await lay();assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=p.locator('#scene');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'lever header');await assertSamePalette(p,ds,await scene.screenshot(),'lever scene',{allowTwoLevelDither:true})}
  const key='bhcs.lab.lever.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/lever/');await sel('w2');await pos(-50);assert.deepEqual(await notebook(),old);
  // Resume original research handout and complete all five navigation steps.
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await p.locator('#note-count').textContent(),'1');
  const next=()=>click(p.locator('#task-go')),save=()=>click(p.locator('#save'));
  await next();await click(p.locator('.w-hit[data-id=w3]'));for(let i=0;i<4;i++)await click(p.locator('#move-left'));await save();await next();
  await click(p.locator('#tray .tray-weight').first());for(let i=0;i<3;i++)await click(p.locator('#move-right'));await save();await next();
  await next();await click(p.locator('#tray .tray-weight').first());for(let i=0;i<5;i++)await click(p.locator('#move-right'));await save();await next();assert.ok(await p.locator('#finish-dialog').isVisible());assert.match(await p.locator('#stars').getAttribute('aria-label'),/4 個任務中的 4 個/);
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');const finished=await notebook();assert.equal(finished?.value?.records?.length,4);assert.equal(finished?.value?.done?.length,5);
  await p.goto(origin+'/tools/lab/lever/');await sel('w1');await pos(50);assert.deepEqual(await notebook(),finished);

  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'lever torque, direction, zero arm, cap, drag and keyboard');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
