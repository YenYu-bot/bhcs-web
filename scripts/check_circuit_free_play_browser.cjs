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
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/circuit/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-bulb]');
 const card=s=>p.locator('.circuit-card[data-side="'+s+'"]');
 async function check(s,layout,cells,on){
  const n=layout==='single'?1:2,R=layout==='series'?10:layout==='parallel'?2.5:5,I=on?1.5*cells/R:0,each=I/(layout==='parallel'?2:1),P=each*each*5;const c=card(s);assert.equal(await c.locator('[data-bulb]').count(),n);close(parseFloat(await c.locator('[data-current]').textContent()),I);
  for(const lamp of await c.locator('[data-bulb]').all()){close(Number(await lamp.getAttribute('data-power')),P);assert.equal(await lamp.locator('.glow').count(),on?1:0);const expectedRays=on?Math.ceil(Math.sqrt(Number((P).toFixed(3))/1.8)*12):0;assert.equal(await lamp.locator('.ray').count(),expectedRays);if(on)close(Number(await lamp.locator('.glow').getAttribute('r')),20+25*Math.sqrt(Number(P.toFixed(3))/1.8))}
  const flows=await c.locator('.flow').evaluateAll(els=>els.map(x=>Number(x.dataset.amps)));if(on){assert.ok(flows.length>2);assert.ok(flows.every(x=>Math.abs(x-I)<.0006||Math.abs(x-each)<.0006));if(layout==='parallel')assert.ok(flows.some(x=>Math.abs(x-each)<.0006)&&flows.some(x=>Math.abs(x-I)<.0006))}else assert.equal(flows.length,0);
  const k=s==='A'?0:1;assert.equal(await c.locator('[data-switch-btn="'+k+'"]').getAttribute('aria-pressed'),String(on));
  const result=p.locator('.result-row').nth(1).locator('b').nth(k);close(parseFloat(await result.textContent()),P);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 for(const layout of ['single','series','parallel'])for(const cells of [1,2]){
  await click(card('B').locator('[data-layout="'+layout+'"]'));await click(card('B').locator('[data-cells="'+cells+'"]'));
  if(await card('B').locator('[data-switch-btn]').getAttribute('aria-pressed')==='false')await click(card('B').locator('[data-switch-btn]'));
  await check('B',layout,cells,true);await click(card('B').locator('[data-switch-btn]'));await check('B',layout,cells,false);await check('A','series',1,true)
 }
 const drag=async(src,dst,cancel=false)=>{await src.scrollIntoViewIfNeeded();const a=await src.boundingBox(),z=await dst.boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2,xx=z.x+z.width/2,yy=z.y+z.height/2;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/8,y:y+(yy-y)*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,yy,{steps:8});if(cancel)await src.dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}await p.waitForTimeout(100)};
 await click(p.locator('[data-preset=battery]'));const a=card('A');await drag(a.locator('[data-part=bulb]'),a.locator('[data-drop=parallel] rect'));await check('A','parallel',1,true);
 await drag(a.locator('[data-bulb="2"]'),a.locator('[data-drop=series] rect'));await check('A','series',1,true);
 await drag(a.locator('[data-bulb="2"]'),a.locator('[data-part=bulb]'));await check('A','single',1,true);
 await drag(a.locator('[data-part=cell]'),a.locator('[data-cell-drop]'));await check('A','single',2,true);
 await drag(a.locator('[data-drag=cell]'),a.locator('[data-part=cell]'));await check('A','single',1,true);
 await drag(a.locator('[data-part=bulb]'),a.locator('[data-drop=parallel] rect'),true);await check('A','single',1,true);
 await drag(a.locator('[data-part=bulb]'),a.locator('h3'));await check('A','single',1,true);
 await a.locator('[data-switch]').focus();await p.keyboard.press('Enter');await check('A','single',1,false);
 await click(p.locator('[data-preset=layout]'));await check('A','series',1,true);await check('B','parallel',1,true);
 if(process.env.CIRCUIT_SHOTS)await p.screenshot({path:'/tmp/circuit-'+width+'.png',fullPage:true});
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('A').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'circuit header');await assertSamePalette(p,ds,await scene.screenshot(),'circuit scene',{allowTwoLevelDither:true})}
 if(width===390){
  await p.emulateMedia({reducedMotion:'no-preference'});
  const fl=card('B').locator('.flow').first();const first=await fl.evaluate(e=>{const a=e.getAnimations()[0];return a&&{time:a.currentTime,duration:a.effect.getTiming().duration,state:a.playState}});assert.equal(first.state,'running');assert.ok(first.duration>0);await p.waitForTimeout(100);assert.ok(await fl.evaluate(e=>e.getAnimations()[0].currentTime)>first.time);await click(card('B').locator('[data-switch-btn]'));await check('B','parallel',1,false);assert.equal(await card('B').locator('.flow').count(),0);
 }
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.deepEqual(errors,[]);await ctx.close();console.log('circuit free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
