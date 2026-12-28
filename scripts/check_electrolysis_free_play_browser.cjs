'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0006,`expected ${b}, got ${a}`);
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/electrolysis/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-kind=cell]');
 const card=s=>p.locator('#scenes [data-kind="'+s+'"]');
 const attr=async(l,k)=>Number(await l.getAttribute(k));
 async function check(mode,t){
  const h=t/96500/2,zn=-h*65.4,cu=h*63.5,o=h/2;
  if(mode==='water'){
   const c=card('water'),H=await attr(c.locator('[data-gas=h2]'),'height'),O=await attr(c.locator('[data-gas=o2]'),'height');close(H,h*12000);close(O,o*12000);if(t)close(H/O,2);
   assert.equal(await c.locator('.bubble.h2').count(),t?12:0);assert.equal(await c.locator('.bubble.o2').count(),t?6:0);assert.equal(await p.locator('.result-note').last().locator('b').textContent(),t?'2：1':'尚未產生');
  }else{
   for(const k of mode==='cell'?['cell']:['cuC','cuCu']){
    const c=card(k),N=k==='cell'?zn:cu,P=k==='cell'?cu:k==='cuCu'?-cu:0;
    close(await attr(c.locator('[data-electrode=neg]'),'data-mass'),N);close(await attr(c.locator('[data-electrode=pos]'),'data-mass'),P);
    const nw=await attr(c.locator('[data-electrode=neg] .electrode-body'),'data-width'),pw=await attr(c.locator('[data-electrode=pos] .electrode-body'),'data-width');
    assert.ok(k==='cell'?nw<=22:nw>=(k==='cuC'?16:22));assert.ok(k==='cell'?pw>=22:k==='cuCu'?pw<=22:pw===16);
    assert.equal(await c.locator('.deposit').count(),t?1:0);
    close(await attr(c.locator('.solution'),'data-blue'),k==='cuCu'?.8:.8-.5*t/1930);
    assert.equal(await c.locator('.bubble.oxygen').count(),k==='cuC'&&t?9:0);
    assert.equal(await c.locator('.flow').count(),t?2:0);
    if(k==='cell')assert.equal(await c.locator('.bulb').getAttribute('fill'),t?'#ffed9c':'#f2f5f7');
   }
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 for(const mode of ['cell','water','cu']){
  await click(p.locator('[data-mode="'+mode+'"]'));
  for(const t of [0,965,1930]){await click(p.locator('[data-time="'+t+'"]'));assert.equal(Number(await p.locator('#time').inputValue()),t);await check(mode,t)}
  if(process.env.ELECTROLYSIS_SHOTS)await p.screenshot({path:'/tmp/electrolysis-'+mode+'-'+width+'.png',fullPage:true});
 }
 await click(p.locator('[data-mode=water]'));await click(p.locator('#play'));await p.waitForTimeout(350);await click(p.locator('#play'));let t=Number(await p.locator('#time').inputValue());assert.ok(t>0);await p.waitForTimeout(200);assert.equal(Number(await p.locator('#time').inputValue()),t);await check('water',t);
 const slider=p.locator('#time');await slider.scrollIntoViewIfNeeded();const r=await slider.boundingBox(),x=r.x+r.width*.22,y=r.y+r.height/2,xx=r.x+r.width*.85;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/8,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,y,{steps:8});await p.mouse.up()}
 t=Number(await slider.inputValue());assert.ok(t>1200);await check('water',t);await slider.focus();await p.keyboard.press('Home');assert.equal(await slider.inputValue(),'0');await check('water',0);await p.keyboard.press('End');await check('water',1930);
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('water').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'electrolysis header');await assertSamePalette(p,ds,await scene.screenshot(),'electrolysis scene',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.deepEqual(errors,[]);await ctx.close();console.log('electrolysis free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
