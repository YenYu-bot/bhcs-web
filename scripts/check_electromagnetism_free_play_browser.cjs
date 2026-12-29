'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
  const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/electromagnetism/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();
  const card=id=>p.locator('.mag-card[data-side='+id+']');await card('A').locator('svg').waitFor({state:'attached'});
  async function check(id,n,i){
   const c=card(id),f=4*Math.PI*1e-7*n*i/.2*1000,count=Math.round(Math.abs(f)*8);
   assert.equal(await c.locator('.clip').count(),count);assert.equal(await c.locator('.loose-clip').count(),20-count);assert.equal(await c.locator('.coil-front').count(),n/10);
   assert.equal(await c.locator('.compass').getAttribute('data-angle'),String(i===0?-90:i>0?0:180));assert.deepEqual(await c.locator('.pole').allTextContents(),i===0?[]:i>0?['S','N']:['N','S']);
   assert.equal(await c.locator('.field-line').count(),i===0?0:Math.min(8,Math.ceil(Math.abs(i)*n/50)));
   assert.equal(parseFloat(await p.locator('.result-row').nth(1).locator('b').nth(id==='A'?0:1).textContent()),Number(Math.abs(f).toFixed(3)));
  }
  for(const [preset,nb,ib] of [['turns',200,1],['current',100,2],['polarity',100,-1]]){await click(p.locator('[data-preset='+preset+']'));await check('A',100,1);await check('B',nb,ib)}
  for(const n of [50,100,200]){await card('B').locator('[data-turns]').selectOption(String(n));for(const i of [-2,-1,0,1,2]){await card('B').locator('[data-current]').selectOption(String(i));await check('B',n,i)}}
  await click(p.locator('[data-preset=turns]'));assert.match(await p.locator('#meaning').textContent(),/線圈長度相同.*磁場越強.*迴紋針數是示意/);if(process.env.MAGNET_SHOTS)await p.screenshot({path:'/tmp/electromagnet-'+width+'.png',fullPage:true});
  assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('A').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'electromagnetism header');await assertSamePalette(p,ds,await scene.screenshot(),'electromagnetism scene',{allowTwoLevelDither:true})}
  await click(p.locator('[data-mode=induce]'));
  const def=async id=>Number(await card(id).locator('.galvanometer').getAttribute('data-deflection'));
  const waitPose=async (dir,scale)=>{await p.waitForFunction(([d,s])=> Number(document.querySelector('[data-side=A] .galvanometer').dataset.deflection)===d*2*s,[dir,scale]);assert.equal(await def('B'),dir*4*scale)};
  assert.equal(await def('A'),0);await p.locator('#insert').focus();await p.keyboard.press('Enter');await waitPose(1,1);await click(p.locator('#pause'));assert.equal(await def('A'),0);assert.equal(await def('B'),0);
  await click(p.locator('#insert'));await waitPose(1,1);await p.waitForFunction(()=>document.querySelector('#position').value==='100');assert.equal(await def('A'),0);
  await click(p.locator('[data-speed=fast]'));await p.locator('#withdraw').focus();await p.keyboard.press('Enter');await waitPose(-1,2);await p.waitForFunction(()=>document.querySelector('#position').value==='0');assert.equal(await def('B'),0);
  await card('B').locator('[data-turns]').selectOption('100');await click(p.locator('#insert'));await p.waitForFunction(()=>Number(document.querySelector('[data-side=B] .galvanometer').dataset.deflection)===4);assert.equal(await def('A'),4);await p.waitForFunction(()=>document.querySelector('#position').value==='100');assert.equal(await def('A'),0);
  await card('B').locator('[data-turns]').selectOption('200');await click(p.locator('#reset'));
  const mag=card('A').locator('.bar-magnet');await mag.scrollIntoViewIfNeeded();const mb=await mag.boundingBox(),mx=mb.x+mb.width*.3,my=mb.y+mb.height/2,target=mx+mb.width*.8;
  if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mx,y:my}]});for(let j=1;j<=6;j++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:mx+(target-mx)*j/6,y:my}]});assert.ok(await def('A')>0);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(mx,my);await p.mouse.down();await p.mouse.move(target,my,{steps:6});assert.ok(await def('A')>0);await p.mouse.up()}
  assert.ok(Number(await mag.getAttribute('data-position'))>50);assert.equal(await def('A'),0);await click(p.locator('#reset'));
  const slider=p.locator('#position');await slider.scrollIntoViewIfNeeded();const r=await slider.boundingBox(),x=r.x+8,y=r.y+r.height/2,xx=r.x+r.width*.75;
  if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/6,y}]});assert.ok(await def('A')>0);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,y,{steps:6});assert.ok(await def('A')>0);await p.mouse.up()}
  assert.ok(Number(await slider.inputValue())>50);await p.waitForFunction(()=>Number(document.querySelector('[data-side=A] .galvanometer').dataset.deflection)===0);
  await slider.focus();await p.keyboard.press('End');assert.equal(await slider.inputValue(),'100');await p.waitForFunction(()=>Number(document.querySelector('[data-side=B] .galvanometer').dataset.deflection)===0);
  if(process.env.MAGNET_SHOTS)await p.screenshot({path:'/tmp/electromagnet-induce-'+width+'.png',fullPage:true});
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await ctx.close();console.log('electromagnetism free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
