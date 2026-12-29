'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
 for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fail=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fail.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click();},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  async function drag(s,dx,dy=0,off=0){const l=p.locator(s);await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width/2+off*scale,y=a.y+a.height/2;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*scale*i/8,y:y+dy*scale*i/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*scale,y+dy*scale,{steps:8});await p.mouse.up();}
   await p.waitForTimeout(150);
  }
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/earthquake/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();
  await p.waitForSelector('[data-handle=plate]');await overflow();
  if(w===390){
   await p.evaluate(async()=>{document.activeElement?.blur();window.scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await p.waitForTimeout(650);
   const clip=await p.locator('.head').boundingBox(),seen=await p.locator('#scene').boundingBox();assert.ok(seen.y>=0&&seen.y+seen.height<=844);
   const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:seen,animations:'disabled'});
   await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);
   await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'earthquake header');await assertSamePalette(p,s,await p.screenshot({clip:seen,animations:'disabled'}),'earthquake scene',{allowTwoLevelDither:true});await c.detach();await p.emulateMedia({colorScheme:'light'});
  }
  await drag('[data-handle=plate]',55,0,-20);assert.ok(+(await p.locator('#offset').inputValue())>70);await drag('[data-handle=plate]',-54);assert.ok(+(await p.locator('#offset').inputValue())<65);
  await click('[data-boundary=convergent]');assert.equal(await p.locator('[data-boundary=convergent]').getAttribute('aria-pressed'),'true');await drag('[data-handle=plate]',-55);assert.ok(+(await p.locator('#offset').inputValue())>70);assert.match(await txt('#readouts'),/淺源到深源/);
  await click('[data-boundary=transform]');await drag('[data-handle=plate]',0,60);assert.ok(+(await p.locator('#offset').inputValue())>70);assert.match(await txt('#readouts'),/淺源地震/);
  await p.locator('[data-handle=plate]').focus();await p.keyboard.press('End');assert.equal(await p.locator('#offset').inputValue(),'100');assert.match(await txt('#coach-message'),/最大程度/);await p.keyboard.press('Home');assert.equal(await p.locator('#offset').inputValue(),'0');
  if(process.env.QUAKE_SCREENSHOT){await click('[data-boundary=convergent]');await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(650);await p.screenshot({path:process.env.QUAKE_SCREENSHOT+'-boundary-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-mode=wave]');await overflow();assert.match(await txt('#readouts'),/10 秒.*20 秒.*10 秒/s);
  // Drag from an off-centre grab point (without snapping to the pointer).
  await drag('[data-handle=station]',168,0,-10);assert.match(await txt('#readouts'),/20 秒.*40 秒.*20 秒/s);
  await drag('[data-handle=station]',168,0,10);assert.match(await txt('#readouts'),/30 秒.*60 秒.*30 秒/s);assert.match(await txt('#coach-message'),/最遠處/);
  await click('[data-dist="60"]');await click('#play');await p.waitForFunction(()=>parseFloat(document.querySelector('#clock').textContent)>2);assert.ok(+(await p.locator('#p-pulse').getAttribute('cx'))>75);assert.ok(+(await p.locator('#p-pulse').getAttribute('cx'))>+(await p.locator('#s-pulse').getAttribute('cx')));await click('#play');const t=await txt('#clock');await p.waitForTimeout(180);assert.equal(await txt('#clock'),t);await click('#rewind');assert.equal(await txt('#clock'),'0 秒');
  await click('[data-dist="120"]');if(process.env.QUAKE_SCREENSHOT){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(650);await p.screenshot({path:process.env.QUAKE_SCREENSHOT+'-wave-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-mode=locate]');await overflow();assert.equal(await p.locator('[data-circle]').count(),1);assert.equal(await p.locator('[data-candidate]').count(),0);
  await click('[data-stations="2"]');if(mobile){const rect=await p.locator('#scene').boundingBox();assert.ok(rect.y>=0&&rect.y+rect.height<=844,'map visible when selecting two stations');}assert.equal(await p.locator('[data-circle]').count(),2);assert.equal(await p.locator('[data-candidate]').count(),2);
  // Both candidates must fit inside the rendered map and be distinct.
  const map=await p.locator('#scene').boundingBox();for(const el of await p.locator('[data-candidate] circle:first-child').all()){const b=await el.boundingBox();assert.ok(b.x>=map.x&&b.x+b.width<=map.x+map.width&&b.y>=map.y&&b.y+b.height<=map.y+map.height);}
  assert.equal(await p.locator('[data-station-marker][tabindex]').count(),0);await p.locator('[data-station-marker="0"]').click();assert.equal(await p.locator('[data-circle]').count(),2);
  if(process.env.QUAKE_SCREENSHOT){await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(650);await p.screenshot({path:process.env.QUAKE_SCREENSHOT+'-map-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-stations="3"]');assert.equal(await p.locator('[data-circle]').count(),3);assert.equal(await p.locator('[data-candidate]').count(),1);assert.match(await txt('#readouts'),/唯一的交點/);assert.match(await txt('#coach-message'),/切回兩站/);assert.match(await txt('#observation'),/170 km/);
  // Switching modes does not overwrite the independent measurements.
  await click('[data-mode=wave]');assert.match(await txt('#distance-label'),/120 km/);await click('[data-mode=locate]');assert.equal(await p.locator('[data-circle]').count(),3);
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await click('#reset');assert.equal(await p.locator('[data-circle]').count(),1);
  const key='bhcs.lab.earthquake.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');const old=await p.evaluate(k=>localStorage.getItem(k),key);
  await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle=plate]');await click('[data-boundary=convergent]');assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fail,[]);await ctx.close();console.log('PASS earthquake '+w+'px all three modes, drag, wave timing, candidates, palette and legacy');
 }
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
