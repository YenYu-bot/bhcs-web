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
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/enzyme/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-handle=tube]');await overflow();
  async function check({sample='a',enzyme='amylase',temp=37,ph=7,heated=false}={}){
   const r=calculate('enzyme',{enzyme,temp,ph,heatDenatured:heated,conc:1});
   assert.equal(await txt('#temp-label'),temp+'°C');assert.equal(await txt('#ph-label'),'pH '+ph);assert.equal(await p.locator('[data-handle]').getAttribute('aria-valuenow'),String(temp));const actual=Number(await p.locator('#activity').getAttribute('data-activity'));if(r.act===0)assert.equal(actual,0);else assert.ok(Math.abs(actual/r.act-1)<1e-14,`activity ${actual} != ${r.act}`);
   assert.equal(await p.locator('[data-card='+sample+']').getAttribute('data-heated'),String(heated));assert.equal(await p.locator('[data-reagent]').getAttribute('data-reagent'),enzyme==='amylase'?'iodine':'protein');
   if(r.den)assert.match(await txt('#observation'),/已變性 · 不可逆/);
  }
  await check();
  if(mobile){
   await p.evaluate(()=>scrollTo(0,0));const v=await p.locator('#scene').boundingBox(),cx=v.x+v.width*.83,cy=v.y+v.height*.7,c=await ctx.newCDPSession(p);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});
   for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-120*i/8}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
   await p.waitForFunction(()=>scrollY>30);await check();await p.evaluate(()=>scrollTo(0,0));
  }
  async function drag(dx,cancel=false){await p.evaluate(()=>scrollTo(0,0));const l=p.locator('[data-handle=tube]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),s=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width*.5,y=a.y+a.height*.35;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*s*i/8,y:y-10*s*Math.sin(i/8*Math.PI)}]});await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach()}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*s,y,{steps:8});await p.mouse.up()}await p.waitForTimeout(150);}
  await drag(-116);await check({temp:0});await drag(116);await check();if(mobile){await drag(116,true);await check()}
  await drag(116);await check({temp:60,heated:true});await drag(-116);await check({heated:true});
  assert.match(await txt('#coach-message'),/另一份樣本/);assert.equal(await p.locator('[data-card=b]').getAttribute('data-heated'),'false');
  if(process.env.ENZYME_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.ENZYME_SCREENSHOT+'-heated-'+w+'.png',fullPage:true,animations:'disabled'})}
  await click('[data-sample=b]');await check({sample:'b'});await click('[data-sample=a]');await check({heated:true});await click('#reset');await check();
  for(const enz of ['amylase','pepsin']){
   await click('[data-enzyme='+enz+']');let ph=1;await p.locator('#ph').focus();await p.keyboard.press('Home');
   for(;ph<=12;ph++){await check({enzyme:enz,ph});if(ph<12)await p.keyboard.press('ArrowRight')}
   if(mobile){await p.locator('#ph').tap({position:{x:5,y:18}});await check({enzyme:enz,ph:1})}await click('[data-ph="'+ (enz==='amylase'?7:2)+'"]');await check({enzyme:enz,ph:enz==='amylase'?7:2});
  }
  assert.match(await txt('#legend'),/不使用碘液/);await p.locator('[data-handle]').focus();await p.keyboard.press('Home');await check({enzyme:'pepsin',ph:2,temp:0});await p.keyboard.press('End');await check({enzyme:'pepsin',ph:2,temp:60,heated:true});await click('#reset');await check({enzyme:'pepsin',ph:2,temp:60,heated:true});await click('[data-temp="37"]');await check({enzyme:'pepsin',ph:2,heated:true});await click('#reset');await check({enzyme:'pepsin',ph:2});
  if(process.env.ENZYME_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.ENZYME_SCREENSHOT+'-pepsin-'+w+'.png',fullPage:true,animations:'disabled'})}
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await p.waitForTimeout(650);const clip=await p.locator('.head').boundingBox(),sc=await p.locator('#scene').boundingBox();assert.ok(sc.y>=0&&sc.y+sc.height<=844);const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:sc,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'enzyme header');await assertSamePalette(p,s,await p.screenshot({clip:sc,animations:'disabled'}),'enzyme illustration',{allowTwoLevelDither:true});await c.detach();await p.emulateMedia({colorScheme:'light'})}
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await overflow();
  const key='bhcs.lab.enzyme.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');
  const readNotebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await readNotebook();assert.ok(old?.value?.records?.length===1);await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle]');await click('[data-temp="60"]');assert.deepEqual(await readNotebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS enzyme '+w+'px two samples, drag/cancel, pH 1–12, irreversible heat, new sample, palette, legacy');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
