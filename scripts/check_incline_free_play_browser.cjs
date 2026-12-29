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
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/incline/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-side=B] svg');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};const mode=async m=>{await click(p.locator('[data-mode='+m+']'));assert.equal(await p.locator('[data-mode='+m+']').getAttribute('aria-pressed'),'true')};
  const slider=p.locator('#progress');const set=async v=>slider.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  const choose=async(k,v)=>p.locator('[data-setting='+k+']').selectOption(String(v));const row=side=>p.locator('[data-side='+side+'] svg');
  const lay=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' expected '+b);
  const shot=async name=>{if(process.env.INCLINE_SHOTS)await p.screenshot({path:'/tmp/incline-'+name+'-'+width+'.png',fullPage:true})};
  const S=2.6,X=42,Y=218,lens=[40,50,80,100],hs=[10,20,30];
  async function check(side,L,H,pct,rough=false){const s=row(side),dist=L*pct/100,h=H*pct/100,fr=rough?2:0,F=10*H/L+fr;
   const attrs=await s.evaluate(e=>Object.fromEntries(['L','H','s','h','force','friction','input','useful','heat'].map(k=>[k,Number(e.getAttribute('data-'+({L:'length',H:'top',s:'travel',h:'rise'}[k]||k)))])));
   for(const [k,v] of Object.entries({L,H,s:dist,h,force:F,friction:fr,input:F*dist/100,useful:10*h/100,heat:fr*dist/100}))near(attrs[k],v);
   const b=s.locator('[data-box-x]');near(+await b.getAttribute('data-box-x'),X+Math.sqrt(L*L-H*H)*pct/100*S);near(+await b.getAttribute('data-box-y'),Y-h*S);
   assert.match(await b.getAttribute('transform'),/rotate\(-/);await lay();
  }
  // Exhaustive valid paired parameters in both ideal modes and physical friction mode.
  await mode('length');for(const h of hs){await choose('H',h);for(const a of lens)for(const b of lens){await choose('lenA',a);await choose('lenB',b);for(const pct of [0,30,60,100]){await set(pct);await check('A',a,h,pct);await check('B',b,h,pct)}}}
  await choose('H',20);await choose('lenA',40);await choose('lenB',80);await set(100);await shot('length');
  await mode('height');for(const L of lens){await choose('L',L);for(const a of hs)for(const b of hs){await choose('hA',a);await choose('hB',b);for(const pct of [0,30,60,100]){await set(pct);await check('A',L,a,pct);await check('B',L,b,pct)}}}
  await choose('L',80);await choose('hA',10);await choose('hB',30);await set(100);await shot('height');
  await mode('friction');for(const pct of [0,30,60,100]){await set(pct);await check('A',100,60,pct,false);await check('B',100,60,pct,true)}await shot('friction');
  // True oblique drag on the actual physical handle. Cancel returns both ramps to the preceding state.
  await mode('length');await choose('lenA',40);await choose('lenB',80);await choose('H',20);
  await set(0);
  for(const [pct,cancel] of [[50,false],[80,true],[0,false]]){const start=Number(await slider.inputValue());const handle=p.locator('[data-side=A] [data-pull-target]');await handle.scrollIntoViewIfNeeded();const box=await handle.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,scale=await row('A').evaluate(e=>e.getScreenCTM().d),delta=40*(pct-start)/100*S*scale,dx=delta*Math.sqrt(3)/2,dy=-delta/2;
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:8});if(cancel)await p.locator('#scenes').dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
    const want=cancel?start:pct;await check('A',40,20,want);await check('B',80,20,want)
  }
  await slider.scrollIntoViewIfNeeded();const bb=await slider.boundingBox(),x=bb.x+10,y=bb.y+bb.height/2,end=bb.x+bb.width*.8;await slider.focus();await p.keyboard.press('Home');assert.equal(await slider.inputValue(),'0');
  if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*i/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
  assert.ok(Number(await slider.inputValue())>=60);await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await mode('friction');await set(80);await lay();assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=row('B');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'incline header');await assertSamePalette(p,ds,await scene.screenshot(),'incline scene',{allowTwoLevelDither:true})}
  const key='bhcs.lab.incline.v2';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  const plus=p.locator('#pull-5');for(let i=0;i<2;i++)await click(plus);await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/incline/');await mode('friction');await set(100);assert.deepEqual(await notebook(),old);
  // Complete the original six-step manual via the retained entry, then refresh.
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await p.locator('#note-count').textContent(),'1');
  const next=()=>click(p.locator('#task-go')),keep=()=>click(p.locator('#save')),pull=async(n,selector='#pull-5')=>{for(let i=0;i<n;i++)await click(p.locator(selector))};
  await next();await pull(4);await keep();await next();
  await pull(1,'#pull-1');await keep();await click(p.locator('#pick-L [aria-label="80 cm"]'));await pull(1,'#pull-1');await keep();await click(p.locator('#pick-L [aria-label="50 cm"]'));await click(p.locator('#pick-H [aria-label="30 cm"]'));await pull(1,'#pull-1');await keep();await next();
  for(const id of ['lift','short','long'])await p.locator('#calc-'+id).fill('2');await click(p.locator('#check'));await next();
  await pull(5);await keep();await click(p.locator('#pick-rough'));await pull(5);await keep();await next();
  for(const [i,k] of [1,1,2].entries()){await click(p.locator('#quiz button').nth(k));if(i<2)await click(p.locator('#bubble button').filter({hasText:'下一題'}))}
  await next();await p.waitForSelector('#finish-dialog[open]');assert.equal(await p.locator('#stars').getAttribute('aria-label'),'完成 6 個任務中的 6 個');
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');const completed=await notebook();assert.equal(completed.value.records.length,7);assert.equal(completed.value.done.length,6);
  await p.goto(origin+'/tools/lab/incline/');await mode('friction');await set(100);assert.deepEqual(await notebook(),completed);

  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'85 paired comparisons at four positions, exact slope geometry/force/work, true oblique drag and notebook');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
