'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{const {calculate,quantity,remainingMass,radiusFraction,instantRate,VMAX_ML}=await import('../tools/lab/reaction-rate/model.mjs');const {MODES,factorData}=await import('../tools/lab/reaction-rate/factor-model.mjs');for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click()},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/reaction-rate/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-handle=time]');await overflow();
  const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-9,label+': '+a+' != '+b);
  const verify=async(k,n)=>near(Number(await p.locator('[data-metric='+k+']').getAttribute('data-raw')),n,k);
  async function check(t,z='powder'){
   assert.equal(await txt('#time-label'),t+' 秒');await overflow();
   for(const [k,side] of [['lump','lump'],[z,'right']]){const model={size:k},v=quantity(model,t),m=remainingMass(model,t),r=radiusFraction(model,t),rate=instantRate(model,t),f=p.locator('[data-flask='+k+']');
    assert.equal(await f.count(),1);await verify(side,v);await verify('mass-'+k,m);await verify('rate-'+k,rate);
    for(const [attr,n] of [['mass',m],['radius',r],['rate',rate],['gas',v]])near(Number(await f.getAttribute('data-'+attr)),n,attr+' '+k);
    near(Number(await f.locator('[data-gas-fill]').getAttribute('width')),170*v/100,'gas width');
    near(Number(await f.locator('[data-piston]').getAttribute('x')),38+170*v/100,'piston position');
    assert.equal(await f.locator('[data-bubble]').count(),t===0?0:Math.max(0,Math.ceil(36*rate/calculate({size:'powder'}).initialRate-1e-12)));
    assert.equal(await f.locator('[data-stone]').count(),r===0?0:k==='lump'?1:k==='granule'?8:91);
    if(k==='powder'&&r>0)near(Number(await f.locator('[data-stone]').first().getAttribute('r')),2.9*r,'visible powder radius');
   }
   const a=quantity({size:'lump'},t),b=quantity({size:z},t);if(t>=180){near(a,VMAX_ML,'same end');near(b,a,'same end')}else if(t>0)assert.ok(b>a);
   assert.equal(await p.locator('[data-curve]').count(),3);
  }
  async function drag(dx,cancel=false){await p.evaluate(()=>scrollTo(0,0));const l=p.locator('[data-handle=time]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),s=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width*.5,y=a.y+a.height*.5;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*s*i/8,y}]});await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach()}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*s,y,{steps:8});await p.mouse.up()}await p.waitForTimeout(150);}
  async function snapshot(name){if(process.env.RATE_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.RATE_SCREENSHOT+'-'+name+'-'+w+'.png',fullPage:true,animations:'disabled'})}}
  await check(0);await snapshot('start');
  if(mobile){await p.evaluate(()=>scrollTo(0,0));const v=await p.locator('#scene').boundingBox(),cx=v.x+v.width*.35,cy=v.y+v.height*.44,c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-100*i/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();await p.waitForFunction(()=>scrollY>30);await p.waitForTimeout(400);await check(0)}
  await drag(420);await check(180);await drag(-420);await check(0);if(mobile){await drag(420,true);await check(0)}
  await p.locator('[data-handle=time]').focus();await p.keyboard.press('End');await check(180);await p.keyboard.press('ArrowLeft');await check(179);await p.keyboard.press('Home');await check(0);
  await click('#play');await p.waitForFunction(()=>Number(document.querySelector('#time').value)>=3);await click('#play');const paused=Number(await p.locator('#time').inputValue());assert.ok(paused>=3&&paused<180);await p.waitForTimeout(350);await check(paused);
  await p.locator('#time').focus();await p.keyboard.press('Home');await check(0);
  for(const z of ['granule','powder']){await click('button[data-size='+z+']');for(const t of [0,10,18,90,180]){await click('button[data-time="'+t+'"]');await check(t,z)}}
  await click('button[data-time="10"]');await check(10);await snapshot('ten');
  // Actual drawing shows a different gas plunger and reduced particle sizes in the same time, not just a number.
  const f=p.locator('[data-flask=powder]'),l=p.locator('[data-flask=lump]');assert.ok(Number(await f.locator('[data-piston]').getAttribute('x'))-Number(await l.locator('[data-piston]').getAttribute('x'))>50);assert.ok(await f.locator('[data-bubble]').count()>await l.locator('[data-bubble]').count());
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await p.waitForTimeout(650);const clip=await p.locator('.head').boundingBox(),sc=await p.locator('#scene').boundingBox();assert.ok(sc.y>=0&&sc.y+sc.height<=844);const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:sc,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'rate header');await assertSamePalette(p,s,await p.screenshot({clip:sc,animations:'disabled'}),'rate flasks');await c.detach();await p.emulateMedia({colorScheme:'light'})}
  await click('button[data-time="180"]');await check(180);await snapshot('end');await click('#reset');await check(0);
  // Three new controlled-variable modes: actual physical drawings, gas labels, particle changes, and old behavior retained.
  async function factorCheck(m,k,t){
   const cfg=MODES[m],left=cfg.left,a=factorData(m,left,t),b=factorData(m,k,t);assert.equal(await txt('#time-label'),t+' 秒');await overflow();
   for(const [id,side,r] of [[left,'left',a],[k,'right',b]]){const f=p.locator('[data-flask='+id+']');await verify(side,r.V);await verify('mass-'+id,r.m);await verify('rate-'+id,r.rate);near(Number(await f.locator('[data-gas-fill]').getAttribute('width')),170*r.V/100,'gas fill');near(Number(await f.locator('[data-piston]').getAttribute('x')),38+170*r.V/100,'piston');assert.match(await f.textContent(),new RegExp(r.gas));
    const max=Math.max(...cfg.keys.map(x=>factorData(m,x,0).initialRate));assert.equal(await f.locator('[data-bubble]').count(),t===0||m==='catalyst'&&r.rate/max<.005?0:Math.max(0,Math.ceil(36*r.rate/max-1e-12)));
    if(m==='concentration'){const c={dilute:12,standard:24,strong:36}[id];assert.equal(await f.locator('[data-acid-density]').count(),c);assert.equal(await f.locator('[data-stone]').count(),r.complete?0:8)}
    if(m==='temperature'){assert.equal(await f.locator('[data-thermometer]').getAttribute('data-thermometer'),String({cold:15,room:25,warm:35}[id]));assert.equal(await f.locator('[data-bath]').count(),1);assert.equal(await f.locator('[data-stone]').count(),r.complete?0:8)}
    if(m==='catalyst'){assert.equal(await f.locator('[data-catalyst]').count(),id==='catalyzed'?8:0);assert.equal(await f.locator('[data-stone]').count(),0);assert.equal(await f.locator('[data-peroxide]').count(),Math.max(0,Math.ceil(32*r.remaining-1e-12)))}
   }
   assert.equal(await p.locator('[data-curve]').count(),cfg.keys.length);
   if(t===10){assert.ok(b.V>a.V);assert.ok(Number(await p.locator('[data-flask='+k+'] [data-piston]').getAttribute('x'))>Number(await p.locator('[data-flask='+left+'] [data-piston]').getAttribute('x'))+10)}
   if(t===180&&m!=='catalyst')near(a.V,b.V,'same final');if(t===180&&m==='catalyst'){assert.ok(a.V<a.max);assert.match(await txt('.status'),/趨近/)}
  }
  for(const m of ['concentration','temperature','catalyst']){
   await click('button[data-mode='+m+']');const cfg=MODES[m];await factorCheck(m,cfg.right,0);await snapshot(m+'-start');if(m==='catalyst'){await click('button[data-time="3"]');await factorCheck(m,cfg.right,3);const a=p.locator('[data-flask=plain]'),b=p.locator('[data-flask=catalyzed]');assert.ok(await b.locator('[data-bubble]').count()>await a.locator('[data-bubble]').count()*2);await snapshot('catalyst-3');await click('#reset')}
   for(const k of cfg.keys.filter(x=>x!==cfg.left)){if(m!=='catalyst')await click('button[data-condition='+k+']');await factorCheck(m,k,0);for(const t of [10,90,180]){await click('button[data-time="'+t+'"]');await factorCheck(m,k,t);if(k===cfg.right&&(t===10||t===180))await snapshot(m+'-'+t)}}
   await click('button[data-time="0"]');await factorCheck(m,cfg.right,0);await drag(420);await factorCheck(m,cfg.right,180);if(mobile){await drag(-420,true);await factorCheck(m,cfg.right,180)}
   await click('#reset');await click('#play');await p.waitForFunction(()=>Number(document.querySelector('#time').value)>=3);await click('#play');const t=Number(await p.locator('#time').inputValue());await p.waitForTimeout(250);await factorCheck(m,cfg.right,t);
  }
  await click('button[data-mode=size]');await check(0);
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await overflow();
  const key='bhcs.lab.reaction-rate.v2';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#rig [data-drag=flask]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');
  const readNotebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await readNotebook();assert.ok(old?.value?.records?.length===1);await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle]');await click('[data-time="10"]');assert.deepEqual(await readNotebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS reaction-rate '+w+'px four modes, independent controls, observable bubble/particle/piston changes, play/pause, true drag/cancel, keyboard, palette and legacy');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
