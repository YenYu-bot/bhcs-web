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
  const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  const select=async(k,v)=>click('[data-setting="'+k+'"][data-value="'+v+'"]');
  const rates=async()=>p.locator('.bar-row').evaluateAll(rows=>rows.map(x=>Number(x.dataset.rate)));
  async function drag(dx,offset=0){
   const l=p.locator('#lamp rect[fill=transparent]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width/2+offset*scale,y=a.y+a.height/2;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*scale*j/8,y}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*scale,y,{steps:8});await p.mouse.up();}
   await p.waitForTimeout(80);
  }
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/photosynthesis/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();
  await p.waitForSelector('#plants path');assert.equal(await text('#rate'),'10');assert.match(await text('.purpose'),/三種條件/);assert.equal(await p.locator('#task-go,#save,#quiz').count(),0);await noOverflow();
  // Start at off-center points and check slide direction/rate remains consistent.
  await drag(83,15);assert.equal(await text('#rate'),'20');await drag(83,-15);assert.equal(await text('#rate'),'30');await drag(-166,12);assert.equal(await text('#rate'),'10');
  await p.locator('#lamp').focus();await p.keyboard.press('End');assert.equal(await text('#rate'),'30');
  await select('co2','low');assert.equal(await text('#rate'),'20');assert.match(await text('#limit'),/二氧化碳較不足/);
  await select('light',2);assert.equal(await text('#rate'),'20');await select('light',3);assert.equal(await text('#rate'),'20');assert.deepEqual(await rates(),[10,20,20]);
  await select('co2','high');assert.equal(await text('#rate'),'30');assert.deepEqual(await rates(),[20,30]);
  await select('temp',10);assert.equal(await text('#rate'),'15');assert.match(await text('#limit'),/溫度不適合/);assert.deepEqual(await rates(),[15,30,15]);
  await select('temp',40);assert.equal(await text('#rate'),'15');await select('temp',25);assert.equal(await text('#rate'),'30');
  if(mobile){const f=await p.locator('#scene').boundingBox();assert.ok(f.y>=0&&f.y+f.height<=844,'scene remains visible after temperature control '+w);}
  // Cover all 18 states using independent expected values, plus comparison axes,
  // current state selection and no mutation of settings when switching chart.
  for(const l of [1,2,3])for(const c of ['low','high'])for(const t of [10,25,40]){
   await select('light',l);await select('co2',c);await select('temp',t);
   const expected=Math.min(l*10,c==='low'?20:40)*(t===25?1:.5);
   assert.equal(Number(await text('#rate')),expected,JSON.stringify({l,c,t}));
   for(const axis of ['light','co2','temp']){
    await click('[data-compare="'+axis+'"]');
    const options={light:[1,2,3],co2:['low','high'],temp:[10,25,40]}[axis];
    const exp=options.map(v=>Math.min((axis==='light'?v:l)*10,(axis==='co2'?v:c)==='low'?20:40)*((axis==='temp'?v:t)===25?1:.5));
    assert.deepEqual(await rates(),exp);assert.equal(Number(await text('#rate')),expected);assert.equal(await p.locator('.bar-row.current').count(),1);
    const pairs=await p.locator('[data-tank]').evaluateAll(es=>es.map(e=>[JSON.parse(e.dataset.conditions),+e.dataset.rate]));
    const ref={light:2,co2:'low',temp:25}[axis],rstate={light:l,co2:c,temp:t,[axis]:ref};
    assert.deepEqual(pairs,[[rstate,Math.min(rstate.light*10,rstate.co2==='low'?20:40)*(rstate.temp===25?1:.5)],[{light:l,co2:c,temp:t},expected]]);
   }
  }
  // Real paired visible bubble counts, same simulated time and other factors.
  const pair=()=>p.locator('[data-tank]').evaluateAll(es=>es.map(e=>({rate:+e.dataset.rate,count:+e.dataset.count,time:+e.dataset.time,dots:e.querySelectorAll('.bubble-dots i.emitted').length,bubbles:[...e.querySelectorAll('[data-pair-bubbles] circle')].map(n=>[n.getAttribute('data-pair-emission'),n.getAttribute('cy')])})));
  const check=async(counts)=>{const a=await pair();assert.deepEqual(a.map(x=>x.count),counts);assert.deepEqual(a.map(x=>x.dots),counts);return a;};
  const scrub=p.locator('#pair-scrub');
  await select('temp',25);await select('co2','high');await click('[data-compare=light]');await click('[data-pair-value="3"]');await check([0,0]);await scrub.focus();await p.keyboard.press('End');let high=await check([20,30]);assert.ok(high[1].bubbles.length>high[0].bubbles.length);assert.match(await text('#pair-interpretation'),/B 水槽冒泡較多/);
  if(process.env.PHOTO_SCREENSHOT){await p.locator('#photo-pair').screenshot({path:process.env.PHOTO_SCREENSHOT+'-paired-high-'+w+'.png',animations:'disabled'});const mask=await p.addStyleTag({content:'#pair-tanks h4,#pair-tanks .pair-count{visibility:hidden!important}'});await p.locator('#pair-tanks').screenshot({path:process.env.PHOTO_SCREENSHOT+'-no-numbers-high-'+w+'.png',animations:'disabled'});await mask.evaluate(e=>e.remove());}
  if(w===390){
   // At native 390 CSS pixels, check the complete DOM and computed palette
   // through forced dark mode. Exact image comparison also runs at a
   // realistic mobile device-pixel ratio below, separately from this layout.
   await p.evaluate(async()=>{document.activeElement?.blur();document.querySelector('#pair-tanks').scrollIntoView({block:'center',behavior:'instant'});await document.fonts.ready;});
   await p.waitForTimeout(650);
   const palette=()=>p.locator('#pair-tanks, #pair-tanks *').evaluateAll(es=>es.map(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.borderColor,c.fill,c.stroke,c.opacity,c.filter]}));
   const first=await palette(),sceneBefore=await p.locator('#pair-tanks').innerHTML();
   await p.emulateMedia({colorScheme:'dark'});const d=await ctx.newCDPSession(p);await d.send('Emulation.setAutoDarkModeOverride',{enabled:true});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);
   assert.deepEqual(await palette(),first);assert.equal(await p.locator('#pair-tanks').innerHTML(),sceneBefore);
   await d.send('Emulation.setAutoDarkModeOverride',{enabled:false});await d.detach();await p.emulateMedia({colorScheme:'light'});
  }
  await p.locator('[data-pair-fixed=co2]').selectOption('low');assert.equal(await p.locator('[data-compare=light]').getAttribute('aria-pressed'),'true');assert.equal(await text('#co2-value'),'低');await scrub.focus();await p.keyboard.press('End');const low=await check([20,20]);assert.deepEqual(low[0].bubbles,low[1].bubbles);assert.match(await text('#pair-interpretation'),/同時間冒泡數相同/);
  if(process.env.PHOTO_SCREENSHOT){await p.locator('#photo-pair').screenshot({path:process.env.PHOTO_SCREENSHOT+'-paired-low-'+w+'.png',animations:'disabled'});const mask=await p.addStyleTag({content:'#pair-tanks h4,#pair-tanks .pair-count{visibility:hidden!important}'});await p.locator('#pair-tanks').screenshot({path:process.env.PHOTO_SCREENSHOT+'-no-numbers-low-'+w+'.png',animations:'disabled'});await mask.evaluate(e=>e.remove());}
  await click('#pair-reset');await check([0,0]);await click('#pair-play');await p.waitForFunction(()=>+document.querySelector('[data-tank=right]').dataset.time>=10);await click('#pair-play');const paused=await pair();assert.ok(paused[0].count>0);assert.equal(paused[0].count,paused[1].count);await p.waitForTimeout(160);assert.deepEqual(await pair(),paused);
  await click('[data-pair-value="1"]');await check([0,0]);assert.equal(await text('#rate'),'10');
  await noOverflow();
  await click('#reset');assert.equal(await text('#rate'),'10');await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await noOverflow();
  if(w===390){
   // Capture both regions together at a fixed viewport position. Locator
   // screenshots scroll their target into view, and the sticky scene can
   // briefly cover the header while Chromium restores the scroll position.
   // Also allow the native touch-highlight from tapping the guide button to fade.
   // Keep the same visible viewport, focus and device settings for both shots.
   await p.evaluate(async()=>{document.activeElement?.blur();window.scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   await p.waitForTimeout(650);
   assert.equal(await p.evaluate(()=>window.scrollY),0);
   if(process.env.PHOTO_SCREENSHOT)await p.screenshot({path:process.env.PHOTO_SCREENSHOT+'-390.png',animations:'disabled'});
   // Both elements are above the fold at this viewport size. Clip the
   // viewport directly so neither screenshot scrolls or changes touch state.
   const clips=await Promise.all(['.head','#scene'].map(s=>p.locator(s).boundingBox()));
   for(const r of clips)assert.ok(r.y>=0&&r.y+r.height<=844,'palette sample must be visible');
   const shots=async()=>{const out=[];for(const clip of clips)out.push(await p.screenshot({clip,animations:'disabled'}));return out;};
   const [head,scene]=await shots();
   await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await p.evaluate(()=>window.scrollY),0);
   assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);
   const [darkHead,darkScene]=await shots();
   await assertSamePalette(p,head,darkHead,'photosynthesis header');await assertSamePalette(p,scene,darkScene,'photosynthesis scene',{allowTwoLevelDither:true});await c.detach();
  }
  if(w===1280&&process.env.PHOTO_SCREENSHOT)await p.screenshot({path:process.env.PHOTO_SCREENSHOT+'-1280.png',fullPage:true,animations:'disabled'});
  assert.equal(await p.locator('html[data-notebook-ready]').count(),0);
  // Old journal is still written by the same legacy engine and key, not by the new route.
  const key='bhcs.lab.photosynthesis.v1';
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(800);assert.equal(await text('#note-count'),'1');
  const before=await p.evaluate(k=>localStorage.getItem(k),key);
  await p.locator('a.lab-brand').click();await p.waitForSelector('#plants path');await select('co2','low');assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),before);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await text('#note-count'),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(fail,[]);await ctx.close();console.log('PASS photosynthesis '+w+'px drag, all 18 settings, paired bubble observations and plateau, comparison axes, legacy and palette');
 }
 // At DPR 1 Chromium changes nine antialiased boundary pixels in the
 // first tank after forced-dark repaint (max 20 channel levels, while computed
 // palette and all SVG attributes are identical). Capture the actual
 // phone-sized 390 CSS-pixel tanks at DPR 2, not a resized CSS layout. Keep
 // the same strict comparator, fixed clips, and the separate DPR 1 header and
 // experiment scene screenshot checks. This also exercises another realistic
 // device pixel density rather than accepting arbitrary pixel differences.
 const paletteCtx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'}),palettePage=await paletteCtx.newPage();
 try{
  await palettePage.goto(origin+'/tools/lab/photosynthesis/');await palettePage.waitForSelector('[data-tank=left] svg');
  await palettePage.locator('[data-compare=light]').tap();await palettePage.locator('[data-pair-fixed=co2]').selectOption('high');await palettePage.locator('[data-pair-value="3"]').tap();
  await palettePage.locator('#pair-scrub').focus();await palettePage.keyboard.press('End');
  assert.deepEqual(await palettePage.locator('[data-tank]').evaluateAll(es=>es.map(e=>+e.dataset.count)),[20,30]);
  await palettePage.evaluate(async()=>{document.activeElement?.blur();document.querySelector('#pair-tanks').scrollIntoView({block:'center',behavior:'instant'});await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await palettePage.waitForTimeout(650);
  assert.equal(await palettePage.evaluate(()=>devicePixelRatio),2);
  const palette=()=>palettePage.locator('#pair-tanks, #pair-tanks *').evaluateAll(es=>es.map(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.borderColor,c.fill,c.stroke,c.opacity,c.filter]}));
  const first=await palette(),sceneBefore=await palettePage.locator('#pair-tanks').innerHTML(),tanks=palettePage.locator('.pair-tank svg'),scroll=await palettePage.evaluate(()=>scrollY);
  const clips=await Promise.all([0,1].map(i=>tanks.nth(i).boundingBox()));for(const clip of clips)assert.ok(clip.x>=0&&clip.y>=0&&clip.x+clip.width<=390&&clip.y+clip.height<=844);
  const shots=async()=>{const out=[];for(const clip of clips)out.push(await palettePage.screenshot({clip,animations:'disabled'}));return out;};
  const bright=await shots();await palettePage.emulateMedia({colorScheme:'dark'});const d=await paletteCtx.newCDPSession(palettePage);await d.send('Emulation.setAutoDarkModeOverride',{enabled:true});await palettePage.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await palettePage.waitForTimeout(300);
  assert.equal(await palettePage.evaluate(()=>scrollY),scroll);assert.deepEqual(await Promise.all([0,1].map(i=>tanks.nth(i).boundingBox())),clips);
  assert.equal(await palettePage.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);assert.match(await palettePage.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);
  assert.deepEqual(await palette(),first);assert.equal(await palettePage.locator('#pair-tanks').innerHTML(),sceneBefore);const dark=await shots();
  for(let i=0;i<2;i++)await assertSamePalette(palettePage,bright[i],dark[i],'photosynthesis DPR 2 paired tank '+i,{allowTwoLevelDither:true});
  const negative=await palettePage.addStyleTag({content:'.pair-tank svg{filter:brightness(.75)!important}'});
  await assert.rejects(async()=>assertSamePalette(palettePage,bright[0],(await shots())[0],'photosynthesis intentionally darkened tank',{allowTwoLevelDither:true}),/photosynthesis intentionally darkened tank/);
  await negative.evaluate(e=>e.remove());await d.detach();console.log('PASS both paired tanks at mobile DPR 2; real palette mutation rejected');
 }finally{await paletteCtx.close();}
 // Animation remains live at normal motion; increased rate changes actual
 // bubble emission count, not just the static number or graphic.
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),p=await ctx.newPage();
 await p.goto(origin+'/tools/lab/photosynthesis/');await p.waitForSelector('#bubbles circle');
 const observed=await p.evaluate(async()=>{
  const target=document.querySelector('#bubbles');
  let count=0;const observer=new MutationObserver(rs=>{for(const r of rs)count+=r.addedNodes.length;});observer.observe(target,{childList:true});
  const delay=t=>new Promise(r=>setTimeout(r,t));
  await delay(2300);const weak=count;const existing=target.firstElementChild;
  document.querySelector('[data-setting="light"][data-value="3"]').click();const preserved=existing?.isConnected;
  count=0;await delay(2300);const strong=count;observer.disconnect();
  return {weak,strong,preserved};
 });
 assert.ok(observed.weak>=1&&observed.strong>observed.weak,JSON.stringify(observed));assert.equal(observed.preserved,true,'existing bubbles are not discarded on a control change');
 await ctx.close();console.log('PASS normal motion actual emission '+JSON.stringify(observed));
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
