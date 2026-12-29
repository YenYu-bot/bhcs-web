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
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/mirror/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForFunction(()=>document.querySelector('#scene').dataset.kind==='virtual');
  const read=()=>p.locator('#scene').evaluate(e=>({...e.dataset}));
  const near=(x,y)=>assert.ok(Math.abs(+x-y)<1e-7,x+' != '+y);
  const check=async(u,v,m,kind)=>{const a=await read();near(a.u,u);assert.equal(a.kind,kind);if(kind==='focus'){assert.equal(a.v,'');assert.equal(a.m,'');}else{near(a.v,v);near(a.m,m)}
   const lines=await p.evaluate(()=>['#ray-a','#ray-b'].map(id=>document.querySelector(id).getAttribute('d').match(/-?[0-9.]+/g).map(Number)));
   const slopes=lines.map(l=>(l[3]-l[1])/(l[2]-l[0]));
   for(const l of lines)assert.ok(l[2]<l[0],'reflected solid ray travels back toward mirror front');
   if(kind==='focus')near(slopes[0],slopes[1]);else {
    const cross=(lines[1][1]-lines[0][1]+slopes[0]*lines[0][0]-slopes[1]*lines[1][0])/(slopes[0]-slopes[1]);near(cross,320-7.2*v);
    near(lines[0][1]+slopes[0]*(cross-lines[0][0]),148-54*m);
    if(Math.abs(m)<=2.7){const dimensions=await p.evaluate(()=>['#reference-picture','#eye-picture'].map(id=>document.querySelector(id).getBoundingClientRect().height));assert.ok(Math.abs(dimensions[1]/dimensions[0]-Math.abs(m))<.002,'actual displayed candle height ratio');}
   }
   if(kind==='virtual'){assert.ok((await p.locator('#virtual-a').getAttribute('d')).length>0);assert.equal(await p.locator('#screen-picture').isVisible(),false);}
   else assert.equal(await p.locator('#virtual-a').getAttribute('d'),'');
  };
  const drag=async(k,delta,edge=0,cancel=false)=>{const target=p.locator('#'+k);await p.locator('#scene').scrollIntoViewIfNeeded();const point=await target.evaluate((e,{edge,k})=>{const q=new DOMPoint(edge,k==='object'?-45:60).matrixTransform(e.getScreenCTM());return {x:q.x,y:q.y}},{edge,k});const px=(await p.locator('#scene').boundingBox()).width/640*7.2,end={x:point.x+delta*px,y:point.y};
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});for(let i=1;i<=4;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+(end.x-point.x)*i/4,y:point.y}]});await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(point.x,point.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:4});await p.mouse.up();}
  };
  async function snap(name){if(process.env.MIRROR_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(100);await p.screenshot({path:process.env.MIRROR_SCREENSHOT+'-'+name+'-'+w+'.png',fullPage:true});}}
  await check(30,-30,1,'virtual');assert.match(await txt('#kind'),/等大/);await snap('plane');
  await drag('object',10,12);await check(20,-20,1,'virtual');
  await click('[data-u="30"]');await click('[data-mirror="convex"]');await check(30,-7.5,.25,'virtual');assert.equal(await txt('#magnification'),'0.25 倍');await snap('convex');
  await click('[data-mirror="concave"]');await check(30,15,-.5,'real');const initialImageHeight=await p.locator('#eye-picture').evaluate(e=>e.getBoundingClientRect().height);assert.match(await txt('#screen-status'),/未對焦/);await snap('blur');
  await drag('screen',7,8);near((await read()).screen,15);assert.equal(await p.locator('#screen-status').getAttribute('data-sharp'),'true');await snap('sharp');
  await click('[data-u="20"]');await check(20,20,-1,'real');await drag('screen',-5,-8);near((await read()).screen,20);assert.equal(await p.locator('#screen-status').getAttribute('data-sharp'),'true');
  // Screen and object share a horizontal coordinate; independent grips remain usable.
  await drag('object',5,0);await check(15,30,-2,'real');const enlargedImageHeight=await p.locator('#eye-picture').evaluate(e=>e.getBoundingClientRect().height);assert.ok(Math.abs(enlargedImageHeight/initialImageHeight-4)<.003,'same scale across .5x and 2x cases');await drag('screen',-10,0);near((await read()).screen,30);assert.equal(await p.locator('#screen-status').getAttribute('data-sharp'),'true');await snap('real');
  await click('[data-u="10"]');await check(10,0,0,'focus');assert.match(await txt('#screen-status'),/光線平行/);
  await click('[data-u="6"]');await check(6,-15,2.5,'virtual');assert.match(await txt('#screen-status'),/不能投/);await snap('virtual');
  await p.locator('#object-distance').fill('10.5');await check(10.5,210,-20,'real');assert.match(await txt('#offscreen'),/超出/);assert.equal(await p.locator('#image').isVisible(),false);
  await p.locator('#object').focus();await p.keyboard.press('ArrowRight');await check(10,0,0,'focus');
  if(mobile){
    for(let i=0;i<3;i++){await click('#reset');await click('[data-mirror="concave"]');await drag('screen',7,8);near((await read()).screen,15);await click('#screen-minus');near((await read()).screen,15.5);await click('[data-u="20"]');await check(20,20,-1,'real');}
    await click('#reset');await drag('object',5,12,true);const after=+(await read()).u;assert.ok(after>=25&&after<=30);await click('[data-mirror="convex"]');near((await read()).u,after);
  }
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);await click('#guide-toggle');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(w===390){
   await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(500);const scene=p.locator('#scene'),head=p.locator('.head'),a=await head.screenshot({animations:'disabled'}),v=await scene.screenshot({animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await head.screenshot({animations:'disabled'}),'mirror header');await assertSamePalette(p,v,await scene.screenshot({animations:'disabled'}),'mirror scene',{allowTwoLevelDither:true});await c.send('Emulation.setAutoDarkModeOverride',{enabled:false});await c.detach();await p.emulateMedia({colorScheme:'light'});
  }
  const key='bhcs.lab.mirror.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('#save');await p.waitForTimeout(750);assert.equal(await txt('#note-count'),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);near(old.value.records[0].v,-30);await p.goto(origin+'/tools/lab/mirror/');await click('[data-mirror="concave"]');await click('[data-u="6"]');assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS mirror '+w+'px plane/convex/concave, correct reflecting rays, equal-coordinate grips, sharp screen');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
