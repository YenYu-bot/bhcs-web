'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click();},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/circulation/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-particle]');await overflow();
  assert.equal(await txt('#hr'),'70 次');assert.equal(await txt('#co'),'4.9 L／分');assert.equal(await txt('#flow-toggle'),'▶ 播放血流');assert.equal(await p.locator('[data-particle]').count(),10);
  // The actual visible blood-flow SVG paths form a continuous closed loop:
  // all of the end points match the starts, including both heart-side paths.
  const gaps=await p.evaluate(()=>{const order=['pa','lung','pv','LA','aorta','body','vc','RA'];return order.map((k,i)=>{const a=document.querySelector('#flow-'+k),b=document.querySelector('#flow-'+order[(i+1)%8]),x=a.getPointAtLength(a.getTotalLength()),y=b.getPointAtLength(0);return Math.hypot(x.x-y.x,x.y-y.y);});});assert.ok(gaps.every(x=>x<.01),JSON.stringify(gaps));
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await p.waitForTimeout(650);const clip=await p.locator('.head').boundingBox(),sc=await p.locator('#scene').boundingBox();assert.ok(sc.y>=0&&sc.y+sc.height<=844);const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:sc,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'circulation header');await assertSamePalette(p,s,await p.screenshot({clip:sc,animations:'disabled'}),'circulation scene',{allowTwoLevelDither:true});await c.detach();await p.emulateMedia({colorScheme:'light'});}
  const cases=[['pa','肺動脈','右心室','肺臟','含氧較少'],['pv','肺靜脈','肺臟','左心房','含氧較多'],['aorta','主動脈','左心室','全身組織','含氧較多'],['vc','大靜脈','全身組織','右心房','含氧較少']];
  for(const [k,name,from,to,oxygen]of cases){await click('[data-label="'+k+'"]');assert.equal(await txt('#vessel-label'),name);assert.equal(await p.locator('[data-vessel="'+k+'"]').getAttribute('aria-pressed'),'true');assert.match(await txt('.status'),new RegExp(oxygen+'.*'+from+' → '+to,'s'));assert.equal(await p.locator('[data-vessel].selected').count(),1);}
  // Tap a point on the visible vessel itself, not just its caption.
  const point=await p.locator('#flow-aorta').evaluate(e=>{const q=e.getPointAtLength(e.getTotalLength()*.65);return new DOMPoint(q.x,q.y).matrixTransform(e.getScreenCTM()).toJSON();});
  if(mobile)await p.touchscreen.tap(point.x,point.y);else await p.mouse.click(point.x,point.y);assert.equal(await txt('#vessel-label'),'主動脈');
  await p.locator('[data-vessel=pa]').focus();await p.keyboard.press('Enter');assert.equal(await txt('#vessel-label'),'肺動脈');
  if(process.env.CIRC_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.CIRC_SCREENSHOT+'-route-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-mode=exercise]');const model=i=>[70+1.1*i,70+.4*i,(70+1.1*i)*(70+.4*i)/1000];
  for(const i of [0,50,100]){await click('[data-int="'+i+'"]');const [hr,sv,co]=model(i),f=x=>String(Math.round(x*100)/100);assert.equal(await txt('#hr'),f(hr)+' 次');assert.equal(await txt('#sv'),f(sv)+' mL');assert.equal(await txt('#co'),f(co)+' L／分');assert.equal(await p.locator('#intensity').inputValue(),String(i));}
  assert.match(await txt('#coach-message'),/最高強度/);
  // Actual paired heart visuals: one dot per complete beat, same 4L vessel scale.
  assert.equal(await p.locator('#scene').isVisible(),false);assert.equal(await p.locator('#exercise-visual').isVisible(),true);
  const compare=async()=>p.locator('[data-heart]').evaluateAll(ps=>ps.map(x=>({beats:+x.dataset.beats,volume:+x.dataset.volume,time:+x.dataset.time,dots:x.querySelectorAll('.beat-grid i').length,done:x.querySelectorAll('.beat-grid i.done').length,fill:+x.querySelector('.volume-fill').getAttribute('height'),pulse:x.querySelector('.heart-pulse').style.transform})));
  const same=async t=>{const v=await compare();assert.equal(v[0].beats,Math.floor(t*70/60));assert.equal(v[1].beats,Math.floor(t*180/60));assert.equal(v[0].volume,v[0].beats*70);assert.equal(v[1].volume,v[1].beats*110);assert.equal(v[0].done,v[0].beats);assert.equal(v[1].done,v[1].beats);assert.equal(v[0].dots,11);assert.equal(v[1].dots,30);for(const x of v)assert.ok(Math.abs(x.fill-x.volume*70/4000)<1e-8);return v;};
  await same(0);
  const time=p.locator('#compare-scrub');await time.focus();await p.keyboard.press('End');const end=await same(10);assert.deepEqual(end.map(x=>x.volume),[770,3300]);
  if(process.env.CIRC_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(500);await p.screenshot({path:process.env.CIRC_SCREENSHOT+'-compare-end-'+w+'.png',fullPage:true,animations:'disabled'});}
  assert.equal(await p.locator('[data-heart=rest] .volume-fill').getAttribute('fill'),await p.locator('[data-heart=active] .volume-fill').getAttribute('fill'),'rest and exercise both illustrate blood from the same side of the heart');
  if(w===390){
   // Same palette even if Android/Chromium attempts to force dark mode.
   const clip=await p.locator('#heart-comparison').boundingBox();const bright=await p.screenshot({clip,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const dark=await ctx.newCDPSession(p);await dark.send('Emulation.setAutoDarkModeOverride',{enabled:true});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await assertSamePalette(p,bright,await p.screenshot({clip,animations:'disabled'}),'paired hearts',{allowTwoLevelDither:true});await dark.detach();await p.emulateMedia({colorScheme:'light'});
  }
  if(process.env.CIRC_SCREENSHOT){const mask=await p.addStyleTag({content:'#heart-comparison h3,#heart-comparison text,#heart-comparison .heart-volume,#heart-comparison .beat-count{visibility:hidden!important}'});await p.locator('#heart-comparison').screenshot({path:process.env.CIRC_SCREENSHOT+'-no-numbers-'+w+'.png',animations:'disabled'});await mask.evaluate(e=>e.remove());}

  await click('#compare-reset');await same(0);await click('#compare-play');await p.waitForFunction(()=>+document.querySelector('[data-heart=active]').dataset.time>1.2);await p.waitForFunction(()=>document.querySelector('[data-heart=active] .heart-pulse').style.transform!=='scale(1)');
  await click('#compare-play');const paused=await compare();assert.ok(paused[1].beats>paused[0].beats);await p.waitForTimeout(160);assert.deepEqual(await compare(),paused);
  await click('[data-int="50"]');assert.equal((await compare())[0].time,0);assert.equal((await compare())[1].time,0);assert.equal((await compare())[1].dots,20);
  await click('[data-int="100"]');await overflow();

  // Keyboard and a real slider drag both change the continuous (not just preset) value.
  await p.locator('#intensity').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowRight');assert.equal(await p.locator('#intensity').inputValue(),'1');
  const slider=p.locator('#intensity');await slider.scrollIntoViewIfNeeded();const v=await slider.boundingBox(),x=v.x+v.width*.18,y=v.y+v.height/2,X=v.x+v.width*.73;
  if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(X-x)*i/8,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(X,y,{steps:8});await p.mouse.up();}
  await p.waitForTimeout(120);const actual=+(await slider.inputValue());assert.ok(actual>55&&actual<90,actual);assert.equal(await txt('#co'),String(Math.round(model(actual)[2]*100)/100)+' L／分');
  if(process.env.CIRC_SCREENSHOT){await click('[data-int="100"]');await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.CIRC_SCREENSHOT+'-exercise-'+w+'.png',fullPage:true,animations:'disabled'});}
  // Reduced motion is paused but manual playback works, and intensity changes
  // do not replace/reset the blood particles. Compare identical elapsed times.
  await click('[data-mode=route]');await click('#reset');const progress=()=>p.locator('[data-particle="0"]').getAttribute('data-progress');
  const before=await progress();await click('#flow-toggle');await p.waitForTimeout(500);await click('#flow-toggle');const slow=+(await progress());assert.ok(slow>+before+.015,slow);await p.waitForTimeout(150);assert.equal(+(await progress()),slow);
  await click('[data-int="100"]');assert.equal(+(await progress()),slow);await click('#flow-toggle');await p.waitForTimeout(500);await click('#flow-toggle');const fast=+(await progress())-slow;assert.ok(fast>slow*1.35,JSON.stringify({slow,fast}));
  await click('[data-mode=exercise]');await click('[data-mode=route]');assert.equal(await txt('#intensity-label'),'100%');await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await overflow();
  const key='bhcs.lab.circulation.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');const old=await p.evaluate(k=>localStorage.getItem(k),key);await p.locator('a.lab-brand').click();await p.waitForSelector('[data-particle]');await click('[data-site=vc]');assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS circulation '+w+'px full closed loop, four vessels, paired heart beat visuals, real slider, output, animation and legacy');
 }
 // Normal-motion preference starts automatically; reduced motion starts
 // paused above, but never blocks explicit playback.
 const normal=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),p=await normal.newPage();
 await p.goto(origin+'/tools/lab/circulation/');await p.waitForFunction(()=>+document.querySelector('[data-particle="0"]')?.dataset.progress>.025);
 assert.match(await p.locator('#flow-toggle').textContent(),/暫停/);await p.locator('#flow-toggle').tap();const phase=await p.locator('[data-particle="0"]').getAttribute('data-progress');await p.waitForTimeout(160);assert.equal(await p.locator('[data-particle="0"]').getAttribute('data-progress'),phase);await normal.close();console.log('PASS automatic normal-motion and manual pause');
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
