'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[],fails=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/wave/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('#travel-wave');
  const click=async loc=>{if(width<500)await loc.tap();else await loc.click()};
  const mode=async name=>click(p.locator('[data-mode='+name+']'));
  const slider=p.locator('#phase');
  const controls=(k,v)=>p.locator('[data-key="'+k+'"][data-value="'+v+'"]');
  const phase=async v=>{await slider.focus();await p.keyboard.press('Home');for(let i=0;i<v;i++)await p.keyboard.press('ArrowRight')};
  const setPhase=async v=>{await slider.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},v)};
  const coord=async(id,n=0)=>p.locator('#'+id+' .rope').nth(n).getAttribute('d').then(d=>Array.from(d.matchAll(/[ML]([\d.]+) ([\d.]+)/g),m=>[Number(m[1]),Number(m[2])]));
  const peak=arr=>arr.reduce((a,b)=>b[1]<a[1]?b:a);
  const trough=arr=>arr.reduce((a,b)=>b[1]>a[1]?b:a);
  const marker=()=>p.locator('#travel-wave circle[fill="#f3a43c"]').evaluate(e=>[Number(e.getAttribute('cx')),Number(e.getAttribute('cy'))]);
  const layout=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
  const shot=async key=>{if(process.env.WAVE_SHOTS)await p.screenshot({path:'/tmp/wave-'+key+'-'+width+'.png',fullPage:true})};
  await layout();let first=await marker(),p0=peak(await coord('travel-wave'));
  await phase(25);let next=await marker(),p1=peak(await coord('travel-wave'));assert.equal(first[0],next[0]);assert.notEqual(first[1],next[1]);assert.notEqual(p0[0],p1[0]);
  await shot('travel');
  const box=await slider.boundingBox();let x=box.x+10,y=box.y+box.height/2,end=box.x+box.width*.8;
  for(let i=0;i<3;i++){
   await phase(0);await slider.scrollIntoViewIfNeeded();const s=await slider.boundingBox();x=s.x+10;y=s.y+s.height/2;end=s.x+s.width*.8;
   if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let k=1;k<=6;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*k/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(end,y,{steps:6});await p.mouse.up()}
   assert.ok(Number(await slider.inputValue())>55);assert.equal(await p.locator('#play').getAttribute('aria-pressed'),'false')
  }
  await click(p.locator('#reset'));await click(p.locator('#play'));await p.waitForTimeout(600);await click(p.locator('#play'));assert.ok(Number(await slider.inputValue())>0);const paused=await slider.inputValue();await p.waitForTimeout(300);assert.equal(await slider.inputValue(),paused);
  await mode('reflect');for(const t of [0,25,45,50,55,75,100]){
   await setPhase(t);const a=await coord('fixed-wave'),b=await coord('free-wave');assert.equal(a.at(-1)[1],120,'fixed endpoint at equilibrium');
   if(t===50)assert.ok(Math.abs(b.at(-1)[1]-36)<.01,'free endpoint doubles amplitude');
   if(t===25){assert.ok(peak(a)[1]<80);assert.ok(peak(b)[1]<80)}
   if(t===75){assert.ok(trough(a)[1]>160);assert.ok(peak(b)[1]<80);assert.ok(Math.abs(peak(b)[0]-trough(a)[0])<4)}
   await layout();
  }
  await setPhase(75);await shot('reflection');
  await mode('super');for(const sign of [2,-2]){await click(controls('a2',sign));for(const t of [0,25,50,75,100]){
   await setPhase(t);const a=await coord('components-wave',0),b=await coord('components-wave',1),s=await coord('sum-wave');for(let i=0;i<s.length;i++)assert.ok(Math.abs(s[i][1]-(a[i][1]+b[i][1]-120))<.03);
   if(t===50){if(sign===2)assert.equal(peak(s)[1],36);else assert.ok(s.every(v=>v[1]===120));await shot('super-'+sign)}
   if(t===100){assert.ok(peak(s.filter(v=>v[0]>450))[1]<80);if(sign===-2)assert.ok(trough(s)[0]<130);else assert.ok(peak(s.filter(v=>v[0]<130))[1]<80)}
   await layout();
  }}
  await mode('standing');for(const n of [1,2,3]){await click(controls('n',n));for(const t of [0,15,25,50,75,100]){
   await setPhase(t);const a=await coord('standing-wave',2);const nodes=await p.locator('#standing-wave circle[fill="#dc5670"]').evaluateAll(es=>es.map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]));assert.equal(nodes.length,n+1);assert.ok(nodes.every(q=>q[1]===120));for(const [x] of nodes){const q=a.reduce((m,v)=>Math.abs(v[0]-x)<Math.abs(m[0]-x)?v:m);assert.ok(Math.abs(q[1]-120)<2.5)}
   assert.match(await p.locator('#comparison').innerText(),new RegExp(String(240/n)+' cm'));
   await layout();
  }await setPhase(0);await shot('standing-'+n)}
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  await mode('travel');await setPhase(0);assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=p.locator('#travel-wave');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'wave header');await assertSamePalette(p,ds,await scene.screenshot(),'rope scene',{allowTwoLevelDither:true})}
  const key='bhcs.lab.wave.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
  await click(p.locator('[data-key="phase"] button[data-v="1"]'));await click(p.locator('#save'));await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/wave/');await mode('super');await click(controls('a2',-2));assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS',width,'travel/reflect/superposition/standing, real drag, palette and notebook');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
