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
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/pulley/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-side=B] svg');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};
  const mode=async m=>{await click(p.locator('[data-mode='+m+']'));assert.equal(await p.locator('[data-mode='+m+']').getAttribute('aria-pressed'),'true')};
  const range=p.locator('#amount');const set=async v=>range.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  const choose=async(a,b)=>{await p.locator('#a-device').selectOption(a);await p.locator('#b-device').selectOption(b)};
  const row=side=>p.locator('[data-side='+side+'] svg'),n={fixed:1,movable:2,combo2:2,combo4:4},base={fixed:120,movable:160,combo2:95,combo4:75};
  const lay=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const shot=async name=>{if(process.env.PULLEY_SHOTS)await p.screenshot({path:'/tmp/pulley-'+name+'-'+width+'.png',fullPage:true})};
  async function check(side,dev,h){const s=row(side);assert.equal(await s.getAttribute('data-device'),dev);assert.equal(Number(await s.getAttribute('data-height')),h);assert.equal(Number(await s.getAttribute('data-rope')),n[dev]*h);assert.equal(Number(await s.getAttribute('data-segments')),n[dev]);assert.equal(Number(await s.locator('[data-crate-y]').getAttribute('data-crate-y')),268-3*h);assert.equal(Number(await s.locator('[data-handle-y]').getAttribute('data-handle-y')),base[dev]+(dev==='movable'?-1:1)*3*n[dev]*h);
    const lines=await s.locator('path[stroke="#25a59f"]').evaluateAll(es=>es.filter(e=>e.getAttribute('d').includes('L')).length);assert.equal(lines,n[dev],'actual supporting strands');
    const wheelYs=await s.locator('[data-wheel=movable]').evaluateAll(es=>es.map(e=>Number(e.getAttribute('data-wheel-y'))));assert.equal(wheelYs.length,dev==='fixed'?0:dev==='combo4'?2:1);assert.ok(wheelYs.every(y=>y===238-3*h));
    // Sum actual straight rope lengths excluding arcs. All arcs have fixed radius.
    return s.locator('path[stroke="#25a59f"],path[stroke="#b78b52"]').evaluateAll(es=>es.map(e=>e.getAttribute('d')).filter(d=>d.includes('L')).reduce((sum,d)=>{let v=d.match(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/);return sum+Math.hypot(+v[1]-v[3],+v[2]-v[4])},0))
  }
  const devs=Object.keys(n);
  for(const m of ['height','rope']){await mode(m);for(const a of devs)for(const b of devs){await choose(a,b);await set(0);const l0=await check('A',a,0),r0=await check('B',b,0);for(const amount of [m==='height'?1:4,m==='height'?10:12,20]){await set(amount);const ah=m==='height'?amount:amount/n[a],bh=m==='height'?amount:amount/n[b];assert.ok(Math.abs(await check('A',a,ah)-l0)<.01);assert.ok(Math.abs(await check('B',b,bh)-r0)<.01);const w=await p.locator('#comparison strong').allTextContents();assert.deepEqual(w,[String(ah/10)+' J',String(bh/10)+' J']);await lay()}}}
  await choose('fixed','combo4');await mode('height');await set(20);await shot('height');await mode('rope');await set(20);await shot('rope');
  // True handle drags in the correct physical direction, with cancel restoration.
  await mode('height');for(const d of devs){
    await choose(d,'combo4');await set(0);
    const h=p.locator('[data-side=A] [data-pull-target]');await h.scrollIntoViewIfNeeded();const b=await h.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,scale=await row('A').evaluate(e=>e.getScreenCTM().d);
    const end=y+3*n[d]*6*scale*(d==='movable'?-1:1);
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(end-y)*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,end,{steps:8});await p.mouse.up()}
    await check('A',d,6);await check('B','combo4',6);await set(0);
    // Wrong direction at zero must not raise the load.
    const bb=await p.locator('[data-side=A] [data-pull-target]').boundingBox(),xx=bb.x+bb.width/2,yy=bb.y+bb.height/2,wrong=yy-(end-y);
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xx,y:yy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xx,y:wrong}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    else{await p.mouse.move(xx,yy);await p.mouse.down();await p.mouse.move(xx,wrong,{steps:6});await p.mouse.up()}
    assert.equal(await range.inputValue(),'0');
    const cb=await p.locator('[data-side=A] [data-pull-target]').boundingBox(),cx=cb.x+cb.width/2,cy=cb.y+cb.height/2,ce=cy+(end-y);
    if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:ce}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})}
    else{await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx,ce,{steps:6});await p.locator('#scenes').dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
    assert.equal(await range.inputValue(),'0','cancel restores both ropes');
  }
  await range.scrollIntoViewIfNeeded();await range.focus();await p.keyboard.press('Home');let box=await range.boundingBox(),x=box.x+10,y=box.y+box.height/2,end=box.x+box.width*.8;
  if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*i/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
  assert.ok(Number(await range.inputValue())>=12);await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await choose('movable','combo4');await set(12);await lay();assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=row('B');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'pulley header');await assertSamePalette(p,ds,await scene.screenshot(),'pulley scene',{allowTwoLevelDither:true})}
  const key='bhcs.lab.pulley.v2';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');for(let i=0;i<4;i++)await click(p.locator('#pull-5'));await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/pulley/');await choose('combo2','combo4');await set(20);assert.deepEqual(await notebook(),old);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await p.locator('#note-count').textContent(),'1');
  const next=()=>click(p.locator('#task-go'));const lift=async()=>{for(let i=0;i<4;i++)await click(p.locator('#pull-5'));await click(p.locator('#save'))};
  await next();await lift();await next();await lift();await click(p.locator('#pick-combo4'));await lift();await next();
  for(const k of ['fixed','movable','combo4'])await p.locator('#calc-'+k).fill('2');await click(p.locator('#check'));await next();
  for(const [i,v] of [1,1,2].entries()){await click(p.locator('#quiz button').nth(v));if(i<2)await click(p.locator('#bubble button').filter({hasText:'下一題'}))}
  await next();assert.ok(await p.locator('#finish-dialog').isVisible());assert.match(await p.locator('#stars').getAttribute('aria-label'),/5 個任務中的 5 個/);
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');const complete=await notebook();assert.equal(complete?.value?.records?.length,4);assert.equal(complete?.value?.done?.length,5);
  await p.goto(origin+'/tools/lab/pulley/');await mode('rope');await set(20);assert.deepEqual(await notebook(),complete);

  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'32 device/mode comparisons, actual rope geometry, wheel/box motion, true drag and notebook');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
