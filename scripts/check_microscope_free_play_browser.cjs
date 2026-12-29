'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp'};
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
   const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   async function drag(s,dx,dy){
    const l=p.locator(s);await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width/2,y=a.y+a.height/2;
    if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=8;j++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+scale*dx*j/8,y:y+scale*dy*j/8}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+scale*dx,y+scale*dy,{steps:8});await p.mouse.up();}
    await p.waitForTimeout(100);
   }
   await p.goto(origin+'/tools/science/');
   const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/microscope/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();
   await p.waitForSelector('[data-handle=slide]');assert.match(p.url(),/\/tools\/lab\/microscope\/$/);
   assert.match(await text('#purpose-text'),/方向/);assert.match(await text('#observe-text'),/F/);assert.equal(await text('#primary'),'正中央');assert.equal(await p.locator('#task-go,#save,#quiz').count(),0);
   await drag('[data-handle=slide]',40,0);assert.equal(await text('#primary'),'偏左');assert.match(await text('#compare'),/玻片往右移像往左移/);
   await click('[data-slide="up"]');assert.equal(await text('#primary'),'偏下');await click('#target');assert.equal(await text('#primary'),'偏左');
   await drag('[data-handle=slide]',-40,0);assert.equal(await text('#primary'),'正中央');assert.match(await text('#coach-message'),/回到正中央/);
   await click('[data-mode=optics]');assert.equal(await text('#third'),'10');
   await drag('[data-handle=coarse]',0,44);assert.equal(await text('#third'),'80');
   await drag('[data-handle=fine]',0,22);assert.equal(await text('#third'),'100');
   await drag('[data-handle=aperture]',-22,0);assert.match(await text('#scene-status'),/太亮/);await click('[data-aperture="3"]');
   await click('[data-tool="10"]');assert.equal(await text('#primary'),'100');assert.equal(await text('#second'),'1.6');
   await click('[data-obj="40"]');assert.equal(await text('#primary'),'400');assert.equal(await text('#second'),'0.4');assert.equal(await p.locator('#coarse').isDisabled(),true);assert.match(await text('#scene-status'),/太暗/);
   await click('[data-aperture="1"]');assert.match(await text('#scene-status'),/適中/);await click('[data-spec=elodea]');
   if(mobile){const f=await p.locator('#scene').boundingBox();assert.ok(f.y>=0&&f.y+f.height<=844,'eyepiece stays visible after lower control');}
   await noOverflow();await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);
   await click('[data-mode=kind]');assert.equal(await text('#primary'),'倒立');await click('[data-kind=stereo]');assert.equal(await text('#primary'),'正立');assert.equal(await text('#second'),'立體');
   await click('[data-mode=optics]');assert.equal(await text('#primary'),'400');assert.equal(await text('#third'),'100');await noOverflow();
   // The legacy notebook remains the previous app under the same origin and keys.
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await p.locator('#save').click();await p.waitForTimeout(1000);assert.equal(await text('#note-count'),'1');
   await p.locator('a.lab-brand').click();await p.waitForSelector('[data-handle=slide]');assert.equal(await text('#primary'),'正中央');
   assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');assert.equal(await text('#note-count'),'1');await p.locator('#open-notes').click();assert.equal(await p.locator('#notes-body tr').count(),1);
   assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);await ctx.close();console.log('PASS microscope free play and preserved old notebook '+w+'px');
  }
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
