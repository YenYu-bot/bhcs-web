'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const width of [1280,390,320]){
   const mobile=width<600,ctx=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],failed=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failed.push([r.status(),r.url()]);});
   const click=async s=>{if(mobile)await p.locator(s).tap();else await p.locator(s).click();await p.waitForTimeout(100);},text=async s=>(await p.locator(s).textContent()).trim(),vals=async(...expected)=>assert.deepEqual(await Promise.all(['#primary','#second','#third'].map(text)),expected),noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow');
   // Use the published directory and its actual default link, not a prototype-only route.
   await p.goto(origin+'/tools/science/');
   const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/pressure/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);
   await card.locator('a.open').click();await p.waitForSelector('#scene [data-handle]');
   assert.match(p.url(),/\/tools\/lab\/pressure\/$/);
   assert.match(await text('#purpose-text'),/深度、密度/);assert.match(await text('#observe-text'),/水壓/);
   await vals('8.0','109.3','1000');assert.match(await text('#coach-message'),/1 m/);
   assert.equal(await p.locator('#save,#task-go,#quiz').count(),0);await noOverflow();
   // Actual drag in the device context, using same SVG coordinate mapping as student input.
   async function drag(mode,dx,dy){
    const l=p.locator('[data-handle="'+mode+'"]');await l.scrollIntoViewIfNeeded();const b=await l.boundingBox();
    const scale=await p.locator('#scene').evaluate(s=>s.getScreenCTM().a);
    // gas handle extends over shaft; center is inside the shaft. Water handle center is probe.
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(mobile){const client=await ctx.newCDPSession(p);
     await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*scale*i/8,y:y+dy*scale*i/8}]});
     await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach();await p.waitForTimeout(120);
    }else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*scale,y+dy*scale,{steps:8});await p.mouse.up();}
   }
   await drag('water',0,20.2);await vals('10.0','111.3','1000');assert.match(await text('#coach-message'),/2 m/);
   await drag('water',0,101);await vals('20.0','121.3','1000');assert.match(await text('#coach-message'),/換成油/);
   await click('[data-liquid="oil"]');await vals('16.0','117.3','800');assert.match(await text('#coach-message'),/清水 20 kPa、油 16 kPa/);
   await click('[data-liquid="salt"]');await vals('20.6','121.9','1030');
   // Tap once changes exactly one increment, including delayed synthetic click.
   await click('#minus');await p.waitForTimeout(350);await vals('19.6','120.9','1030');await click('#plus');await p.waitForTimeout(350);await vals('20.6','121.9','1030');
   await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('#purpose-text').isVisible(),true);
   await click('[data-mode="gas"]');await vals('101.3','1.00','101.3');await drag('gas',125,0);await vals('202.6','0.50','101.3');
   await click('#reset');await vals('101.3','1.00','101.3');await click('#guide-toggle');
   await drag('gas',62.5,0);await vals('135.1','0.75','101.3');assert.match(await text('#coach-message'),/0.50 L/);
   await drag('gas',62.5,0);await vals('202.6','0.50','101.3');assert.match(await text('#coach-message'),/兩倍/);
   await drag('gas',-125,0);await vals('101.3','1.00','101.3');assert.match(await text('#coach-message'),/再自由試/);await noOverflow();
   await click('[data-mode="air"]');await vals('76.0','101.3','1.00');await click('[data-air="80"]');await vals('60.0','80.0','0.79');await click('[data-air="101.3"]');await vals('76.0','101.3','1.00');assert.match(await text('#coach-message'),/更低/);await noOverflow();
   await click('[data-mode="water"]');await vals('20.6','121.9','1030');
   if(mobile){await p.evaluate(()=>scrollTo(0,0));const client=await ctx.newCDPSession(p);let x=width-5;await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:620}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:620-i*32}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach();await p.waitForTimeout(250);assert.ok(await p.evaluate(()=>scrollY>0),'page outside the SVG remains touch scrollable');}
   // Old data stay in same origin and storage key. Save exactly one record via legacy UI, then visit new page.
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');
   await p.locator('#save').click();await p.waitForTimeout(1200);assert.equal(await text('#note-count'),'1');
   await p.locator('a.lab-brand').click();await p.waitForSelector('#scene [data-handle]');await vals('8.0','109.3','1000');
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await text('#note-count'),'1');
   await p.locator('#open-notes').click();assert.equal(await p.locator('#notes-body tr').count(),1);
   assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);await ctx.close();console.log('PASS default pressure free play and preserved old notebook '+width+'px');
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
