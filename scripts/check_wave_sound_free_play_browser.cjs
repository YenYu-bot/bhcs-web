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
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/wave-sound/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-scene="1"]');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click();};
  const button=(k,v)=>p.locator(`[data-key="${k}"][data-value="${v}"]`);
  const row=i=>p.locator(`[data-scene="${i}"]`);
  const checkLayout=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
  const coords=async i=>row(i).locator('[data-particle="tracked"]').getAttribute('cx');
  for(const fa of [170,340,680])for(const fb of [170,340,680]){
   await click(button('fa',fa));await click(button('fb',fb));
   for(const [i,f] of [[0,fa],[1,fb]])assert.ok(Math.abs(Number(await row(i).locator('[data-wavelength]').getAttribute('data-wavelength'))-158*340/f)<1e-7);
   await checkLayout();
  }
  await click(button('fa',340));await click(button('fb',680));
  const before=await coords(0);await click(p.locator('#play'));await p.waitForTimeout(450);await click(p.locator('#play'));assert.notEqual(await coords(0),before,'physical particle moves');
  const bandsBefore=await row(0).locator('[data-density] rect').evaluateAll(es=>es.map(e=>Number(e.getAttribute('opacity'))));
  await p.locator('#phase').focus();await p.keyboard.press('Home');assert.equal(await p.locator('#phase').inputValue(),'0');assert.notDeepEqual(await row(0).locator('[data-density] rect').evaluateAll(es=>es.map(e=>Number(e.getAttribute('opacity')))),bandsBefore,'pressure band travels');
  if(process.env.WAVE_SHOTS)await p.screenshot({path:`/tmp/wave-travel-${width}.png`,fullPage:true});
  const slider=p.locator('#phase');await slider.scrollIntoViewIfNeeded();const box=await slider.boundingBox(),x=box.x+10,y=box.y+box.height/2,end=box.x+box.width*.78;
  for(let i=0;i<3;i++){
   await slider.focus();await p.keyboard.press('Home');
   if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let k=1;k<=6;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*k/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
   assert.ok(Number(await slider.inputValue())>55,'actual drag changes phase');assert.equal(await p.locator('#play').getAttribute('aria-pressed'),'false');
   await click(button('fb',340));await click(button('fb',680));
  }
  await slider.focus();await p.keyboard.press('Home');
  if(width===390){
   await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);
   const head=p.locator('.head'),scene=p.locator('[data-scene="0"]');
   const darkHead=await head.screenshot({animations:'disabled'}),darkScene=await scene.screenshot({animations:'disabled'});
   await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});
   await assertSamePalette(p,darkHead,await head.screenshot({animations:'disabled'}),'wave header');
   await assertSamePalette(p,darkScene,await scene.screenshot({animations:'disabled'}),'wave scene',{allowTwoLevelDither:true});
  }
  const freqs=[85,170,250,255,340,510,680];
  await click(p.locator('[data-mode=ends]'));
  for(const L of [.5,1]){await click(button('length',L));for(const f of freqs){
   await click(button('f',f));
   for(const [i,m] of [[0,'open'],[1,'closed']]){
    const base=340/(L*(m==='open'?2:4)),n=m==='open'?Math.max(1,Math.round(f/base)):Math.max(1,2*Math.round((f/base-1)/2)+1),res=Math.abs(f-base*n)/(base*n)<=.03+1e-10;
    const nodes=await row(i).locator('[data-node]').evaluateAll(es=>es.map(e=>Number(e.dataset.node)));
    assert.equal(nodes.length,res?(m==='open'?n:(n+1)/2):0);
    if(res&&m==='closed')assert.equal(nodes.at(-1),L);
    assert.match(await p.locator(`[data-row="${i}"] .wave-head span`).innerText(),res?/・ 共振/:/・ 未共振/);
   }
   await checkLayout();
  }}
  await click(button('length',1));await click(button('f',170));if(process.env.WAVE_SHOTS)await p.screenshot({path:`/tmp/wave-open-${width}.png`,fullPage:true});
  await click(button('f',85));if(process.env.WAVE_SHOTS)await p.screenshot({path:`/tmp/wave-closed-${width}.png`,fullPage:true});
  await click(p.locator('[data-mode=length]'));for(const m of ['open','closed']){await click(button('end',m));for(const f of freqs){await click(button('f',f));const w=await row(0).locator('rect[fill^="url(#tube"]').getAttribute('width'),short=await row(1).locator('rect[fill^="url(#tube"]').getAttribute('width');assert.equal(Number(w),2*Number(short));await checkLayout();}}
  await click(button('end','open'));await click(button('f',170));
  if(process.env.WAVE_SHOTS)await p.screenshot({path:`/tmp/wave-length-${width}.png`,fullPage:true});
  await click(p.locator('#tone-a'));await p.waitForFunction(()=>document.getElementById('tone-a').textContent.includes('停止'));await click(p.locator('#tone-b'));await p.waitForFunction(()=>document.getElementById('tone-b').textContent.includes('停止'));await p.waitForTimeout(850);assert.match(await p.locator('#tone-b').innerText(),/聽 B/);
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await click(p.locator('#reset'));assert.equal(await p.locator('#phase').inputValue(),'0');assert.equal(await p.locator('#play').getAttribute('aria-pressed'),'false');
  assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  const key='bhcs.lab.wave-sound.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  await click(p.locator('[data-key="f"] button[data-v="680"]'));await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);
  await p.goto(origin+'/tools/lab/wave-sound/');await click(p.locator('[data-mode=ends]'));await click(button('f',85));assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);
  await ctx.close();console.log('PASS',width,'9 travel, 14 ends, 14 length; actual particle movement, controls, layout, light');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
