'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const keys=['hcl','vinegar','water','soda','naoh'];
 const fixtures={litmus:['#E4573F','#E4573F','#8E5BB5','#3F6FD6','#3F6FD6'],phenol:['#EAF4FB','#EAF4FB','#EAF4FB','#F5B5CF','#D9347A'],universal:['#E4573F','#F0913A','#4FAE5A','#3F7FD6','#7A4BB5']};
 try{for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click()},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/indicator/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-tube]');await overflow();
  const states=()=>p.locator('[data-tube]').evaluateAll(es=>es.map(e=>({key:e.dataset.tube,tested:e.dataset.tested==='true',fill:e.querySelector('[data-liquid]').getAttribute('fill'),label:e.querySelector('[data-color]').textContent})));
  const check=async(ind,selected)=>{const a=await states();assert.deepEqual(a.map(v=>v.key),keys);for(const [i,s] of a.entries()){assert.equal(s.tested,selected.includes(s.key));assert.equal(s.fill,s.tested?fixtures[ind][i]:'#eaf4fb');assert.equal(s.label==='未滴入',!s.tested);}assert.match(await txt('#tested-count'),new RegExp('已觀察 '+selected.length+'／5'));return a;};
  const drag=async (k,cancel=false,miss=false)=>{const tool=p.locator('#dropper'),target=p.locator('[data-tube="'+k+'"]');await p.locator('.visual').scrollIntoViewIfNeeded();const t=await tool.boundingBox(),d=await target.boundingBox(),start={x:t.x+t.width/2,y:t.y+t.height/2},end=miss?{x:t.x+4,y:t.y+t.height/2}:{x:d.x+d.width/2,y:d.y+d.height/2};
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6}]});await p.waitForTimeout(60);assert.equal(await p.locator('.drag-ghost').count(),1);await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:6});assert.equal(await p.locator('.drag-ghost').count(),1);if(cancel){await tool.evaluate(e=>{window.lost=false;e.addEventListener('lostpointercapture',()=>{window.lost=true},{once:true});if(e.hasPointerCapture(1))e.releasePointerCapture(1)});await p.mouse.move(end.x+1,end.y);await p.waitForFunction(()=>window.lost===true);}await p.mouse.up();}
   assert.equal(await p.locator('.drag-ghost,.tube.over').count(),0);
  };
  await check('litmus',[]);await drag('hcl');await check('litmus',['hcl']);await drag('vinegar',true);await check('litmus',['hcl']);await drag('water',false,true);await check('litmus',['hcl']);
  for(const k of keys.slice(1))await click('[data-tube="'+k+'"]');await check('litmus',keys);
  async function snap(name){if(process.env.INDICATOR_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(300);await p.screenshot({path:process.env.INDICATOR_SCREENSHOT+'-'+name+'-'+w+'.png',fullPage:true,animations:'disabled'});const mask=await p.addStyleTag({content:'#rack .tube-label,#rack .tube-color{visibility:hidden!important}'});await p.locator('#rack').screenshot({path:process.env.INDICATOR_SCREENSHOT+'-'+name+'-no-numbers-'+w+'.png',animations:'disabled'});await mask.evaluate(e=>e.remove());}}
  await snap('litmus');await click('[data-ind="phenol"]');await check('phenol',[]);await drag('water');await check('phenol',['water']);await click('[data-tube="hcl"]');await p.waitForFunction(()=>document.querySelector('[data-tube="hcl"]').dataset.tested==='true');assert.match(await txt('#meaning-text'),/顏色相同/);for(const k of ['vinegar','soda','naoh'])await click('[data-tube="'+k+'"]');const ph=await check('phenol',keys);assert.equal(ph[0].fill,ph[2].fill);assert.notEqual(ph[2].fill,ph[3].fill);assert.notEqual(ph[3].fill,ph[4].fill);await snap('phenol');
  if(mobile){
   // Real touch cancellation and scroll-like movement over a sample must not drop liquid.
   await click('#reset');await check('phenol',[]);
   const target=p.locator('[data-tube="hcl"]');await target.scrollIntoViewIfNeeded();
   const box=await target.boundingBox(),point={x:box.x+box.width/2,y:box.y+box.height/2},c=await ctx.newCDPSession(p);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   await check('phenol',[]);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x,y:point.y-45}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
   await p.waitForTimeout(250);await check('phenol',[]);
   // Repeated real drag-then-tap on both phone widths (independent samples).
   for(let i=0;i<3;i++){
     await click('#reset');await check('phenol',[]);
     await drag('water');await check('phenol',['water']);
     await click('[data-tube="hcl"]');await check('phenol',['hcl','water']);
   }
   for(const k of ['vinegar','soda','naoh'])await click('[data-tube="'+k+'"]');await check('phenol',keys);
  }
  await click('[data-ind="universal"]');await check('universal',[]);await p.locator('#dropper').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.dataset.tube),'hcl');await p.keyboard.press('Enter');await check('universal',['hcl']);for(const k of keys.slice(1))await click('[data-tube="'+k+'"]');await check('universal',keys);assert.match(await txt('#results'),/約 pH 13/);await snap('universal');await overflow();
  await click('[data-ind="litmus"]');await check('litmus',keys);await click('#reset');await check('litmus',[]);await click('[data-ind="phenol"]');await check('phenol',keys);await click('[data-ind="universal"]');await check('universal',keys);await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(500);const scene=p.locator('#rack'),head=p.locator('.head'),a=await head.screenshot({animations:'disabled'}),s=await scene.screenshot({animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await head.screenshot({animations:'disabled'}),'indicator header');await assertSamePalette(p,s,await scene.screenshot({animations:'disabled'}),'indicator five tubes',{allowTwoLevelDither:true});await c.send('Emulation.setAutoDarkModeOverride',{enabled:false});await c.detach();await p.emulateMedia({colorScheme:'light'});}
  const key='bhcs.lab.indicator.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(750);assert.equal(await txt('#note-count'),'1');
  const readNotebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await readNotebook();assert.ok(old?.value?.records?.length===1);await p.goto(origin+'/tools/lab/indicator/');await click('[data-ind="universal"]');await click('[data-tube="naoh"]');assert.deepEqual(await readNotebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS indicator '+w+'px all 15 colors and independent racks, true drag/tap/cancel/miss, keyboard, palette, legacy');
 }
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),p=await ctx.newPage();
 await p.goto(origin+'/tools/lab/indicator/');await p.locator('[data-ind="universal"]').tap();
 const tube=p.locator('[data-tube="vinegar"]'),d=tube.locator('[data-drop]'),liquid=tube.locator('[data-liquid]');
 await tube.tap();
 const initial=await liquid.getAttribute('fill');assert.equal(initial,'#eaf4fb','the liquid must stay original until drop contact');assert.equal(await tube.getAttribute('data-tested'),'false');
 await p.waitForFunction(()=>+getComputedStyle(document.querySelector('[data-tube="vinegar"] [data-drop]')).opacity>.5);
 const first=await d.evaluate(e=>getComputedStyle(e).transform);
 assert.equal(await liquid.getAttribute('fill'),'#eaf4fb','no color change during falling drop');
 await p.waitForTimeout(70);const second=await d.evaluate(e=>getComputedStyle(e).transform);assert.notEqual(first,second);
 await p.waitForFunction(()=>document.querySelector('[data-tube="vinegar"]').dataset.tested==='true');
 assert.equal(await liquid.getAttribute('fill'),'#F0913A');
 const contact=await d.evaluate(e=>{const t=e.closest('[data-tube]'),f=t.querySelector('[data-liquid]'),a=e.getBoundingClientRect(),b=f.getBoundingClientRect(),hit=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return{distance:Math.abs(a.bottom-b.top),visible:+getComputedStyle(e).opacity,foreground:hit===e};});
 assert.ok(contact.distance<=2&&contact.visible>.5&&contact.foreground,'drop must visibly reach liquid before changing '+JSON.stringify(contact));
 await p.waitForTimeout(300);assert.equal(await d.evaluate(e=>getComputedStyle(e).opacity),'0');
 // Switching the indicator or replacing the rack must cancel any pending drop.
 await p.locator('[data-tube="hcl"]').tap();assert.equal(await p.locator('[data-tube="hcl"]').getAttribute('data-tested'),'false');await p.locator('[data-ind="phenol"]').tap();await p.waitForTimeout(600);assert.equal(await p.locator('[data-tube="hcl"]').getAttribute('data-tested'),'false');await p.locator('[data-ind="universal"]').tap();assert.equal(await p.locator('[data-tube="hcl"]').getAttribute('data-tested'),'false');
 await p.locator('[data-tube="water"]').tap();assert.equal(await p.locator('[data-tube="water"]').getAttribute('data-tested'),'false');await p.locator('#reset').tap();await p.waitForTimeout(600);assert.equal(await p.locator('[data-tube][data-tested=true]').count(),0);assert.equal(await p.locator('.falling,.arrived').count(),0);await ctx.close();
 console.log('PASS ordinary-motion drop reaches visible liquid before color change; switch/reset cancel pending contact');
 }finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
