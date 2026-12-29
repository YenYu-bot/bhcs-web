'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,390,320])){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[],fails=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/friction-efficiency/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-side=B] svg');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};const slider=p.locator('#progress');const set=async v=>slider.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  const choose=async(k,v)=>p.locator('[data-setting='+k+']').selectOption(String(v));const row=side=>p.locator('[data-side='+side+'] svg');
  const lay=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' expected '+b);
  const keys=['ideal','rough','sand'],fr={ideal:0,rough:2,sand:4};
  async function check(side,k,s){const svg=row(side),F=6+fr[k],rise=.6*s,input=F*s/100,useful=6*s/100,heat=fr[k]*s/100,eff=s===0?'':String(100*6/F);
   assert.equal(await svg.getAttribute('data-surface'),k);for(const [name,v] of Object.entries({travel:s,rise,force:F,friction:fr[k],input,useful,heat})){near(+await svg.getAttribute('data-'+name),v)}
   assert.equal(await svg.getAttribute('data-efficiency'),eff);const box=svg.locator('[data-box-x]');near(+await box.getAttribute('data-box-x'),49+.8*s*2.6);near(+await box.getAttribute('data-box-y'),218-.6*s*2.6);
   const card=p.locator('[data-side='+side+'] .sim-energy');near(parseFloat(await card.locator('.use').evaluate(e=>e.style.width)),useful*10);near(parseFloat(await card.locator('.heat').evaluate(e=>e.style.width)),heat*10);await lay()
  }
  for(const a of keys)for(const b of keys){await choose('A',a);await choose('B',b);for(const s of [0,1,33,60,99,100]){await set(s);await check('A',a,s);await check('B',b,s);
   for(const k of keys){const ledger=p.locator('[data-ledger='+k+']');near(parseFloat(await ledger.locator('.use').evaluate(e=>e.style.width)),6*s/10);near(parseFloat(await ledger.locator('.heat').evaluate(e=>e.style.width)),fr[k]*s/10);assert.equal(await ledger.locator('.ledger-title b').textContent(),s===0?'—':100*6/(6+fr[k])+'%')}
  }}
  await choose('A','ideal');await choose('B','sand');await set(100);if(process.env.FRICTION_SHOTS)await p.screenshot({path:'/tmp/friction-full-'+width+'.png',fullPage:true});
  await set(0);
  for(const [target,cancel] of [[50,false],[80,true],[0,false]]){const start=Number(await slider.inputValue()),handle=p.locator('[data-side=A] [data-pull-target]');await handle.scrollIntoViewIfNeeded();const box=await handle.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,scale=await row('A').evaluate(e=>e.getScreenCTM().d),delta=(target-start)*2.6*scale,dx=delta*.8,dy=-delta*.6;
   if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:8});if(cancel)await p.locator('#scenes').dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
   const want=cancel?start:target;await check('A','ideal',want);await check('B','sand',want);
  }
  await slider.focus();await p.keyboard.press('End');await check('A','ideal',100);await click(p.locator('#minus'));await check('A','ideal',90);await click(p.locator('#reset'));await check('A','ideal',0);await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await set(60);assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=row('B');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'friction header');await assertSamePalette(p,ds,await scene.screenshot(),'friction scene',{allowTwoLevelDither:true})}
  const key='bhcs.lab.friction-efficiency.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click(p.locator('#pull-5'));await click(p.locator('#pull-5'));await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/friction-efficiency/');await set(100);assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'9 surface pairs at six positions, force/energy/efficiency exact; legacy notebook preserved');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
