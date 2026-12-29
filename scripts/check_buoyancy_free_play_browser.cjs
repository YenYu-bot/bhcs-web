'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
 for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fail=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fail.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click();};
  const text=async s=>(await p.locator(s).textContent()).trim();
  const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  async function drag(dy,offset=0){
   const l=p.locator('[data-handle=block]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().d),x=a.x+a.width/2+offset*scale,y=a.y+a.height/2;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+dy*scale*j/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy*scale,{steps:8});await p.mouse.up();}
   await p.waitForTimeout(120);
  }
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/buoyancy/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();
  await p.waitForSelector('[data-handle=block]');assert.match(await text('#purpose-text'),/浮力/);assert.equal(await p.locator('#task-go,#save,#quiz').count(),0);assert.equal(await text('#scale'),'1.35 N');
  // Actual relative drag from center and off-center. Fully immersed depth independence.
  await drag(30);assert.equal(await text('#depth-value'),'50% 浸沒');assert.equal(await text('#buoyancy'),'0.25');assert.equal(await text('#displaced'),'0.25 N');assert.equal(await text('#volume'),'25 cm³');
  await drag(30,24);assert.equal(await text('#depth-value'),'100% 浸沒');assert.equal(await text('#scale'),'0.85 N');assert.equal(await text('#displaced'),'0.50 N');
  await click('[data-depth="14"]');assert.equal(await text('#scale'),'0.85 N');assert.match(await text('#depth-value'),/較深/);
  await click('[data-fluid="brine"]');assert.equal(await text('#scale'),'0.75 N');assert.equal(await text('#buoyancy'),'0.60');assert.equal(await text('#displaced'),'0.60 N');assert.equal(await text('#liquid-mass'),'60 g');
  await click('[data-depth="5"]');assert.equal(await text('#buoyancy'),'0.30');assert.equal(await text('#liquid-mass'),'30 g');
  if(mobile){const f=await p.locator('#scene').boundingBox();assert.ok(f.y>=0&&f.y+f.height<=844,'scene remains visible after manipulating lower controls');}
  await noOverflow();await click('button[data-mode="float"]');assert.equal(await text('#mass-value'),'40 g');
  await click('[data-slot="3"]');assert.equal(await text('#mass-value'),'100 g');assert.match(await text('#float-comparison'),/清水 懸浮/);assert.match(await text('#float-comparison'),/濃鹽水 浮在液面/);assert.match(await text('#float-comparison'),/83%/);
  await click('#plus');assert.match(await text('#float-comparison'),/清水 沉到底/);assert.match(await text('#float-comparison'),/濃鹽水 懸浮/);
  await click('[data-slot="6"]');assert.equal(await text('#mass-value'),'160 g');assert.match(await text('#float-comparison'),/濃鹽水 沉到底/);
  await click('#reset');assert.equal(await text('#mass-value'),'40 g');
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);await click('button[data-mode="measure"]');assert.equal(await text('#buoyancy'),'0.30');await noOverflow();
  await click('#reset');assert.equal(await text('#scale'),'1.35 N');
  if(w===390){await p.evaluate(()=>window.scrollTo(0,0));await p.evaluate(()=>document.fonts.ready);const a=await p.locator('.head').screenshot({animations:'disabled'}),s=await p.locator('#scene').screenshot({animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);await assertSamePalette(p,a,await p.locator('.head').screenshot({animations:'disabled'}),'buoyancy header palette');await assertSamePalette(p,s,await p.locator('#scene').screenshot({animations:'disabled'}),'buoyancy scene palette');await c.detach();}
  assert.equal(await p.locator('html[data-notebook-ready]').count(),0);
  // Legacy notebook remains reachable and does not change source/key.
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await text('#note-count'),'1');await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle=block]');assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await text('#note-count'),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(fail,[]);await ctx.close();console.log('PASS buoyancy '+w+'px relative drag, depth, density, float/sink, legacy and light mode');
 }
 // Normal motion, separately from reduced-motion determinism above. Freeze
 // each in-flight animation at 60 ms, then change the controls before it
 // settles. Both objects must continue from their actual on-screen position.
 for(const w of [390,1280]){
  const ctx=await b.newContext({viewport:{width:w,height:844},isMobile:w<600,hasTouch:w<600,reducedMotion:'no-preference'}),p=await ctx.newPage();
  await p.goto(origin+'/tools/lab/buoyancy/');
  await p.locator('button[data-mode="float"]').click();
  const result=await p.evaluate(async()=>{
   const boxes=()=>[...document.querySelectorAll('[data-float-box]')];
   const drawn=()=>{const inv=document.querySelector('#scene').getCTM().inverse();return boxes().map(g=>inv.multiply(g.getCTM()).f);};
   const deltas=[];
   const first=drawn();
   document.querySelector('[data-slot="3"]').click();
   for(const selector of ['#plus','#minus','[data-slot="1"]']){
    for(const g of boxes())for(const a of g.getAnimations()){a.pause();a.currentTime=60;}
    const before=drawn();
    document.querySelector(selector).click();
    const after=drawn();
    deltas.push(before.map((y,i)=>Math.abs(y-after[i])));
   }
   await Promise.all(boxes().flatMap(g=>g.getAnimations().map(a=>a.finished)));
   return {first,deltas,final:drawn(),targets:boxes().map(g=>+g.dataset.y)};
  });
  assert.ok(result.deltas.flat().every(d=>d<.1),JSON.stringify(result));
  assert.ok(result.final.every((y,i)=>Math.abs(y-result.targets[i])<.1));
  assert.deepEqual(result.targets,[91.8,86]);
  await ctx.close();console.log('PASS buoyancy '+w+'px uninterrupted normal-motion weight changes');
 }
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
