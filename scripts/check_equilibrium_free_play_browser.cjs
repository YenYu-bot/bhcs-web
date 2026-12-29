'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`),eq=(K,total)=>total*K/(1+K);
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/equilibrium/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();
 const card=id=>p.locator('.flask-card[data-side='+id+']'),act=(id,sel)=>click(card(id).locator(sel)),slider=p.locator('#time');await card('A').locator('svg').waitFor({state:'attached'});
 async function check(id,K,total,B){
  const c=card(id);close(Number(await c.locator('.mixture').getAttribute('data-b')),B);
  assert.equal(await c.locator('.particle').count(),Math.round(total*3));assert.equal(await c.locator('.species-b').count(),Math.round(B*3));assert.equal(await c.locator('.species-a').count(),Math.round(total*3)-Math.round(B*3));
  close(Number(await c.locator('[data-rate=forward]').getAttribute('data-value')),K*(total-B));close(Number(await c.locator('[data-rate=reverse]').getAttribute('data-value')),B);
  const expected='rgb('+Math.round(252-77*B/16)+','+Math.round(246-155*B/16)+','+Math.round(233-166*B/16)+')';assert.equal(await c.locator('.mixture').getAttribute('fill'),expected);
  if(Math.abs(K*(total-B)-B)<1e-6){assert.match(await c.locator('.state').textContent(),/動態平衡/);assert.equal(await c.locator('.turnover:not([hidden])').count(),2);close(parseFloat(await c.locator('.arrow.forward').evaluate(e=>e.style.width)),parseFloat(await c.locator('.arrow.reverse').evaluate(e=>e.style.width)))}
 }
 async function range(t){await slider.focus();await p.keyboard.press('Home');if(t===12)await p.keyboard.press('End');else{for(let i=0;i<Math.round(t/1.2);i++)await p.keyboard.press('PageUp')}assert.equal(Number(await slider.inputValue()),t)}
 await check('A',2,10,0);await check('B',2,10,10);
 // Direct comparison from opposite starting sides, both reach the same equilibrium.
 await slider.focus();await p.keyboard.press('End');await check('A',2,10,eq(2,10));await check('B',2,10,eq(2,10));
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(process.env.EQ_SHOTS)await p.screenshot({path:'/tmp/equilibrium-'+width+'.png',fullPage:true});
 await click(p.locator('[data-preset=temp]'));await check('A',.5,10,0);await check('B',4,10,0);
 await range(6);const remain=(Math.exp(-3)-Math.exp(-6))/(1-Math.exp(-6));await check('A',.5,10,eq(.5,10)*(1-remain));await check('B',4,10,eq(4,10)*(1-remain));
 await range(12);await check('A',.5,10,eq(.5,10));await check('B',4,10,eq(4,10));assert.notEqual(await card('A').locator('.mixture').getAttribute('fill'),await card('B').locator('.mixture').getAttribute('fill'));
 if(process.env.EQ_SHOTS)await p.screenshot({path:'/tmp/equilibrium-temp-'+width+'.png',fullPage:true});
 // Temperature change retains amount at the instant of change, then relaxes.
 await act('A','[data-temp=high]');await check('A',4,10,eq(.5,10));await check('B',4,10,eq(4,10));await range(12);await check('A',4,10,eq(4,10));
 // At equilibrium add A to B only; count grows immediately and B changes continuously afterwards.
 await click(p.locator('[data-preset=add]'));await check('A',2,10,eq(2,10));await check('B',2,10,eq(2,10));
 await act('B','[data-jar]');await check('B',2,16,eq(2,10));assert.equal(await card('B').locator('[data-jar]').isDisabled(),true);await check('A',2,10,eq(2,10));await range(12);await check('B',2,16,eq(2,16));await check('A',2,10,eq(2,10));
 if(process.env.EQ_SHOTS)await p.screenshot({path:'/tmp/equilibrium-add-'+width+'.png',fullPage:true});
 await click(p.locator('[data-preset=add]'));const jar=card('B').locator('[data-jar]');await jar.scrollIntoViewIfNeeded();const rb=await jar.boundingBox(),db=await card('B').locator('.drawing').boundingBox(),sx=rb.x+rb.width/2,sy=rb.y+rb.height/2,ex=db.x+db.width/2,ey=Math.max(10,db.y+db.height*.7);
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let j=1;j<=8;j++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+(ex-sx)*j/8,y:sy+(ey-sy)*j/8}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(ex,ey,{steps:8});await p.mouse.up()}
 await check('B',2,16,eq(2,10));
 // Continuous synchronous playback, pause and resume; equilibrium arrows visibly continue in normal motion.
 await click(p.locator('[data-preset=start]'));await click(p.locator('#play'));await p.waitForTimeout(350);await click(p.locator('#play'));const t=Number(await slider.inputValue());assert.ok(t>0&&t<12);await p.waitForTimeout(200);assert.equal(Number(await slider.inputValue()),t);await p.locator('#play').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('#time').value==='12');await check('A',2,10,eq(2,10));assert.equal(await card('A').locator('.reaction-flow.moving').count(),1);
 await p.emulateMedia({reducedMotion:'no-preference'});assert.equal(await card('A').locator('.turnover').first().evaluate(e=>getComputedStyle(e).animationPlayState),'running');const colors=()=>card('A').locator('.species-b').evaluateAll(es=>es.map(e=>e.getAttribute('cx')+':'+e.getAttribute('cy')).join(','));const initialColors=await colors();await p.waitForTimeout(850);assert.notEqual(await colors(),initialColors);await check('A',2,10,eq(2,10));
 // Real scrub from the left toward the right.
 await click(p.locator('#rewind'));await slider.scrollIntoViewIfNeeded();const r=await slider.boundingBox(),x=r.x+8,y=r.y+r.height/2,xx=r.x+r.width*.8;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/6,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,y,{steps:6});await p.mouse.up()}
 assert.ok(Number(await slider.inputValue())>6);await range(12);
 assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('A').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'equilibrium header');await assertSamePalette(p,ds,await scene.screenshot(),'equilibrium scene',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await ctx.close();console.log('equilibrium free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
