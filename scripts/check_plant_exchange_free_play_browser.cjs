'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{const {calculate}=await import('./science/models.mjs');for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click()},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/plant-exchange/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-handle=light]');await overflow();
  async function check(light=90,stomata=100,humidity=50){
   const r=calculate('plant-exchange',{light,stomata,humidity,temperature:25});
   for(const [id,v] of Object.entries({light,stomata,humidity}))assert.equal(await txt('#'+id+'-label'),v+'%');
   for(const k of ['photo','respiration','net','transpiration']){const a=Number(await p.locator('[data-metric='+k+']').getAttribute('data-raw'));assert.ok(Math.abs(a-r[k])<1e-12,`wrong ${k}: ${a} vs ${r[k]}`)}
   assert.equal(await p.locator('.status strong').getAttribute('data-kind'),r.kind);
   if(r.kind==='balanced')assert.equal(await p.locator('[data-gas]').count(),0);else{assert.equal(await p.locator('[data-gas=oxygen]').getAttribute('data-direction'),r.kind==='release'?'out':'in');assert.equal(await p.locator('[data-gas=carbon]').getAttribute('data-direction'),r.kind==='release'?'in':'out');assert.equal(await p.locator('[data-gas=carbon]').getAttribute('stroke-width'),'3')}
   assert.equal(await p.locator('[data-vapor]').count(),Math.ceil(r.transpiration*10-1e-10));
   assert.equal(await p.locator('[data-handle=stomata]').getAttribute('aria-valuenow'),String(stomata));
   assert.equal(await p.locator('[data-handle=light]').getAttribute('aria-valuenow'),String(light));
  }
  await check();
  if(mobile){await p.evaluate(()=>scrollTo(0,0));const v=await p.locator('#scene').boundingBox(),cx=v.x+v.width*.44,cy=v.y+v.height*.75,c=await ctx.newCDPSession(p);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-100*i/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();await p.waitForFunction(()=>scrollY>30);await p.waitForTimeout(400);await check();await p.evaluate(()=>scrollTo(0,0));
  }
  async function drag(id,dx,cancel=false){await p.evaluate(()=>scrollTo(0,0));const l=p.locator('[data-handle='+id+']');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),s=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width*.5,y=a.y+a.height*.5;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*s*i/8,y}]});await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach()}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*s,y,{steps:8});await p.mouse.up()}await p.waitForTimeout(150);}
  await drag('light',-242);await check(0);await drag('light',242);await check();if(mobile){await drag('light',-242,true);await check()}
  await drag('stomata',-92);await check(90,20);await drag('stomata',92);await check();if(mobile){await drag('stomata',-92,true);await check()}
  await p.locator('[data-handle=light]').focus();await p.keyboard.press('Home');await check(0);await p.keyboard.press('End');await check();
  await p.locator('[data-handle=stomata]').focus();await p.keyboard.press('Home');await check(90,20);await p.keyboard.press('End');await check();
  await click('button[data-light="6"]');await check(6);assert.match(await txt('#coach-message'),/相等/);await click('button[data-light="0"]');await check(0);assert.match(await txt('#coach-message'),/仍在呼吸/);
  if(process.env.PLANT_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.PLANT_SCREENSHOT+'-night-'+w+'.png',fullPage:true,animations:'disabled'})}
  // 24 combinations, plus intermediate slider values. Confirm humidity changes no other metric.
  for(const light of [0,6,30,90])for(const st of [20,100])for(const hum of [20,50,90]){
    await click('button[data-light="'+light+'"]');await click('button[data-stomata="'+st+'"]');await click('button[data-humidity="'+hum+'"]');await check(light,st,hum);await overflow();
  }
  await p.locator('#light').focus();await p.keyboard.press('ArrowLeft');await check(89,100,90);
  await p.locator('#stomata').focus();await p.keyboard.press('ArrowLeft');await check(89,90,90);
  await p.locator('#humidity').focus();await p.keyboard.press('ArrowLeft');await check(89,90,80);
  if(mobile){await p.locator('#humidity').tap({position:{x:8,y:18}});await check(89,90,20)}
  await click('#reset');await check();await click('button[data-humidity="20"]');await check(90,100,20);
  if(process.env.PLANT_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.PLANT_SCREENSHOT+'-day-'+w+'.png',fullPage:true,animations:'disabled'})}
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await p.waitForTimeout(650);const clip=await p.locator('.head').boundingBox(),sc=await p.locator('#scene').boundingBox();assert.ok(sc.y>=0&&sc.y+sc.height<=844);const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:sc,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'plant header');await assertSamePalette(p,s,await p.screenshot({clip:sc,animations:'disabled'}),'plant illustration',{allowTwoLevelDither:true});await c.detach();await p.emulateMedia({colorScheme:'light'})}
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await overflow();
  const key='bhcs.lab.plant-exchange.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');
  const readNotebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await readNotebook();assert.ok(old?.value?.records?.length===1);await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle]');await click('[data-light="0"]');assert.deepEqual(await readNotebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS plant exchange '+w+'px 24 conditions, true drag/cancel, keyboard, net arrows, palette and legacy');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
