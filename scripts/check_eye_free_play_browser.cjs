'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click()},txt=async s=>(await p.locator(s).textContent()).trim();
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/eye/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForFunction(()=>document.querySelector('#scene').dataset.clear==='true');
  const read=()=>p.locator('#scene').evaluate(e=>({...e.dataset}));
  const near=(x,y)=>assert.ok(Math.abs(+x-y)<.003,x+' != '+y);
  const check=async(type,dist,lens)=>{
   const length={normal:24,myopia:26,hyperopia:22}[type],focus=24+{none:0,concave:2,convex:-2}[lens],off=focus-length,where=off<0?'front':off>0?'behind':'on',a=await read();
   assert.equal(a.type,type);assert.equal(a.dist,dist);assert.equal(a.lens,lens);assert.equal(a.where,where);assert.equal(a.clear,String(!off));near(a.length,length);near(a.focus,focus);near(await p.locator('#crystal').getAttribute('rx'),dist==='near'?16:9);near(await p.locator('#focus-dot').getAttribute('cx'),110+focus*9);near(await p.locator('#blur-now-amount').getAttribute('stdDeviation'),Math.abs(off)*1.7);assert.equal(await p.locator('#focus-dot').getAttribute('fill'),off?'#d88130':'#1e8a6d');assert.equal(await txt('#eye-length-note'),({normal:'正常眼球長度・示意',myopia:'眼球較長・示意',hyperopia:'眼球較短・示意'})[type]);
   for(const k of ['top','bottom']){
    const path=await p.locator('[data-ray="'+k+'"]').getAttribute('d'),parts=path.match(/-?[0-9.]+/g).map(Number),x=parts.at(-2),y=parts.at(-1);
    near(x,110+length*9-26*((y-130)/72)**2);
    const ext=await p.locator('[data-extension="'+k+'"]').getAttribute('d');
    if(where==='behind'){assert.ok(ext);const d=ext.match(/-?[0-9.]+/g).map(Number);near(d[0],x);near(d[1],y);near(d[2],110+focus*9);near(d[3],130);}
    else {assert.equal(ext,'');if(where==='front'){near(parts.at(-4),110+focus*9);near(parts.at(-3),130);}else {near(x,110+length*9);near(y,130);}}
   }
  };
  // Genuine visual evidence: evaluate contrast of nearby pixels in the tree/book
  // rather than merely inspect the blur attribute.
  async function sharpness(selector){
   const buffer=await p.locator(selector).screenshot({animations:'disabled'});return p.evaluate(async b64=>{const im=await createImageBitmap(await(await fetch('data:image/png;base64,'+b64)).blob()),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const {data}=ctx.getImageData(0,0,c.width,c.height);let sum=0,n=0;for(let y=10;y<c.height-10;y++)for(let x=10;x<c.width-10;x++){const i=4*(y*c.width+x);for(let j=0;j<3;j++){sum+=(data[i+j]-data[i+4+j])**2;n++;}}return sum/n;},buffer.toString('base64'));
  }
  async function snap(name){if(process.env.EYE_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(150);await p.screenshot({path:process.env.EYE_SCREENSHOT+'-'+name+'-'+w+'.png',fullPage:true});}}
  for(const type of ['normal','myopia','hyperopia'])for(const dist of ['far','near']){
    await click('button[data-type="'+type+'"]');await click('button[data-dist="'+dist+'"]');
    for(const lens of ['none','concave','convex']){await click('button[data-lens="'+lens+'"]');await check(type,dist,lens);}
  }
  await click('#reset');await check('normal','far','none');await snap('normal');
  const normalCrystal=await p.locator('#crystal').boundingBox();await click('button[data-dist="near"]');await check('normal','near','none');assert.ok((await p.locator('#crystal').boundingBox()).width>normalCrystal.width*1.7);
  await click('button[data-type="myopia"]');await click('button[data-dist="far"]');await check('myopia','far','none');await snap('myopia');
  const blurred=await sharpness('.preview:nth-child(2) svg');
  const drag=async(k,cancel=false,miss=false)=>{const tool=p.locator('button[data-lens="'+k+'"]'),svg=p.locator('#scene');await p.locator('.visual').scrollIntoViewIfNeeded();const t=await tool.boundingBox(),end=miss?{x:t.x+3,y:t.y+4}:await svg.evaluate(s=>{const q=new DOMPoint(64,130).matrixTransform(s.getScreenCTM());return {x:q.x,y:q.y}}),start={x:t.x+t.width/2,y:t.y+t.height/2};
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6}]});await p.waitForTimeout(60);assert.equal(await p.locator('.drag-ghost').count(),1);await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach();}else{await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:6});assert.equal(await p.locator('.drag-ghost').count(),1);if(cancel){await tool.evaluate(e=>{if(e.hasPointerCapture(1))e.releasePointerCapture(1)});await p.mouse.move(end.x+1,end.y);}await p.mouse.up();}
   assert.equal(await p.locator('.drag-ghost').count(),0);
  };
  await drag('concave');await check('myopia','far','concave');await snap('myopia-fixed');const corrected=await sharpness('.preview:nth-child(2) svg');assert.ok(corrected>blurred*1.25,'real visual contrast improves after correct lens: '+corrected+' vs '+blurred);
  await drag('convex',true);await check('myopia','far','concave');await drag('convex',false,true);await check('myopia','far','concave');await click('button[data-lens="convex"]');await check('myopia','far','convex');
  await click('button[data-type="hyperopia"]');await click('button[data-dist="near"]');await check('hyperopia','near','none');const bookBlur=await sharpness('.preview:nth-child(2) svg');await snap('hyperopia');
  await drag('convex');await check('hyperopia','near','convex');assert.ok(await sharpness('.preview:nth-child(2) svg')>bookBlur*1.25);await snap('hyperopia-fixed');
  if(mobile){for(let i=0;i<3;i++){await click('button[data-lens="none"]');await check('hyperopia','near','none');await drag('convex');await check('hyperopia','near','convex');await click('button[data-lens="concave"]');await check('hyperopia','near','concave');}}
  await p.locator('button[data-lens="none"]').focus();await p.keyboard.press('Enter');await check('hyperopia','near','none');await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);await click('#guide-toggle');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(w===390){
   await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(500);const scene=p.locator('#scene'),head=p.locator('.head'),a=await head.screenshot({animations:'disabled'}),v=await scene.screenshot({animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await head.screenshot({animations:'disabled'}),'eye header');await assertSamePalette(p,v,await scene.screenshot({animations:'disabled'}),'eye diagram',{allowTwoLevelDither:true});await c.send('Emulation.setAutoDarkModeOverride',{enabled:false});await c.detach();await p.emulateMedia({colorScheme:'light'});
  }
  const key='bhcs.lab.eye.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(750);assert.equal(await txt('#note-count'),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/eye/');await click('button[data-type="myopia"]');await click('button[data-lens="concave"]');assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS eye '+w+'px all 18 settings, true ray endpoints, lens thickness, visual blur and direct touch/drag');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
