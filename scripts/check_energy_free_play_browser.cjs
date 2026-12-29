'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const w of [1280,390,320]){
   const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],failed=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failed.push([r.status(),r.url()]);});
   const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click();await p.waitForTimeout(100);};
   const text=async s=>(await p.locator(s).textContent()).trim();
   const pos=async()=>Number(await p.locator('#position').inputValue());
   const vals=async(...v)=>assert.deepEqual(await Promise.all(['#total','#value-pe','#value-ke','#value-heat','#instant-speed'].map(text)),v);
   const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+' horizontal overflow');
   async function drag(dx,dy,edge=0){
    const l=p.locator('[data-handle=cart] rect[fill=transparent]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width/2+edge*scale,y=a.y+a.height/2;
    if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+scale*dx*j/8,y:y+scale*dy*j/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+scale*dx,y+scale*dy,{steps:8});await p.mouse.up();}
    await p.waitForTimeout(100);
   }
   await p.goto(origin+'/tools/science/');
   const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/energy/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();
   await p.waitForSelector('[data-handle=cart]');assert.match(p.url(),/\/tools\/lab\/energy\/$/);assert.equal(await p.locator('#save,#task-go,#quiz').count(),0);
   assert.match(await text('.purpose'),/重力位能、動能與熱能/);await vals('20.0','20.0 J','0.0 J','0.0 J','0.00 m/s');
   await drag(212,65);assert.equal(await pos(),50);await vals('20.0','10.0 J','10.0 J','0.0 J','4.47 m/s');
   // Relative drag with an off-centre grab still moves the same half track.
   await drag(212,65,15);assert.equal(await pos(),100);await vals('20.0','0.0 J','20.0 J','0.0 J','6.32 m/s');
   const oneWidth=parseFloat(await p.locator('#bar-ke').evaluate(x=>x.style.width));assert.ok(Math.abs(oneWidth-100*20/90)<.001);
   await click('[data-mass="2"]');await vals('40.0','0.0 J','40.0 J','0.0 J','6.32 m/s');assert.match(await text('#compare'),/20.0 J.*6.32 m\/s.*40.0 J.*6.32 m\/s/);
   assert.ok(Math.abs(parseFloat(await p.locator('#bar-ke').evaluate(x=>x.style.width))-2*oneWidth)<.001,'mass doubles absolute bar width');
   assert.ok(Math.abs(parseFloat(await p.locator('#stack-ke').evaluate(x=>x.style.width))-2*oneWidth)<.001,'mobile compact stack uses the same absolute scale');
   await click('[data-loss="30"]');await vals('40.0','0.0 J','28.0 J','12.0 J','5.29 m/s');assert.match(await text('#equation'),/0.0 \+ 28.0 \+ 12.0 = 40.0 J/);
   await click('[data-height="3"]');await vals('60.0','0.0 J','42.0 J','18.0 J','6.48 m/s');
   await p.locator('#position').fill('50');await vals('60.0','30.0 J','21.0 J','9.0 J','4.58 m/s');
   await click('[data-mass="3"]');assert.equal(await text('#total'),'90.0');
   await click('[data-loss="0"]');
   const loss=p.locator('#loss');await loss.scrollIntoViewIfNeeded();const lb=await loss.boundingBox(),lx=lb.x+9,ly=lb.y+lb.height/2,endx=lb.x+lb.width*.8;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:lx,y:ly}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:lx+(endx-lx)*j/8,y:ly}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}else{await p.mouse.move(lx,ly);await p.mouse.down();await p.mouse.move(endx,ly,{steps:8});await p.mouse.up();}
   const chosenLoss=Number(await loss.inputValue());assert.ok(chosenLoss>=35&&chosenLoss<=55,'native slider changes loss');assert.match(await p.locator('.cmp-row').first().textContent(),/生熱 0%/,'drag retains the pre-gesture reference');assert.match(await p.locator('.cmp-row.current').textContent(),new RegExp('生熱 '+chosenLoss+'%'));
   if(mobile){const rect=await p.locator('#scene').boundingBox();assert.ok(rect.y>=0&&rect.y+rect.height<=844,'cart remains visible after lower controls');}
   await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);
   await click('#reset');await vals('20.0','20.0 J','0.0 J','0.0 J','0.00 m/s');
   await click('#play');await p.waitForFunction(()=>Number(document.querySelector('#position').value)>8);
   await click('#play');const paused=await pos();assert.ok(paused<100);await p.waitForTimeout(250);assert.equal(await pos(),paused,'pause preserves position');
   await click('#play');await p.waitForFunction(()=>Number(document.querySelector('#position').value)===100&&document.querySelector('#play').getAttribute('aria-pressed')==='false');await vals('20.0','0.0 J','20.0 J','0.0 J','6.32 m/s');
   await click('#top');assert.equal(await pos(),0);
   await click('#forward');await p.waitForTimeout(350);assert.equal(await pos(),5,'tap exactly one increment');
   await click('#back');await p.waitForTimeout(350);assert.equal(await pos(),0);
   // Keyboard controls and reset preserve all inputs.
   await p.locator('#position').press('End');assert.equal(await pos(),100);await click('#reset');assert.equal(await pos(),0);await noOverflow();
   if(mobile){await p.evaluate(()=>scrollTo(0,0));const c=await ctx.newCDPSession(p);let x=w-5;await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:680}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:680-j*30}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();await p.waitForTimeout(250);assert.ok(await p.evaluate(()=>scrollY>0),'page margin remains scrollable');}
   if(process.env.ENERGY_SCREENSHOT_DIR){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(process.env.ENERGY_SCREENSHOT_DIR,'energy-'+w+'.png')});}
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await p.locator('#save').click();await p.waitForTimeout(1100);assert.equal(await text('#note-count'),'1');
   await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle=cart]');assert.equal(await pos(),0);
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await text('#note-count'),'1');await p.locator('#open-notes').click();assert.equal(await p.locator('#notes-body tr').count(),1);
   assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);await ctx.close();console.log('PASS energy animation, drag, comparison, legacy notebook '+w+'px');
  }
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
