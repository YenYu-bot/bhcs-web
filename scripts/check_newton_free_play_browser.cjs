'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const samples={force:[[1,2,0,0],[1,6,0,0]],mass:[[1,4,0,0],[4,4,0,0]],friction:[[2,2,0,0],[2,2,2,0]],coast:[[1,0,0,2],[1,0,2,2]]};
function expected([m,f,r,v],t){let a=(f-r)/m;if(v===0&&a<0)a=0;const u=a<0?Math.min(t,-v/a):t;return{x:v*u+a*u*u/2,v:Math.max(0,v+a*u)}}
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/newton/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('.cart');
 async function check(settings,t){
  for(let i=0;i<2;i++){const side=['A','B'][i],track=p.locator('.track[data-side="'+side+'"]'),cart=track.locator('.cart'),r=expected(settings[i],t);assert.ok(Math.abs(Number(await cart.getAttribute('data-x'))-r.x)<.00006);const transform=await cart.getAttribute('transform');assert.ok(Math.abs(Number(transform.match(/translate\(([\d.]+)/)[1])-(35+29*r.x))<.001);const points=track.locator('[data-time]');assert.equal(await points.count(),Math.floor((t+.0001)*2)+1);for(let k=0;k<await points.count();k++){const pt=points.nth(k);assert.ok(Math.abs(Number(await pt.getAttribute('cx'))-(35+29*expected(settings[i],k/2).x))<.001)}assert.match(await track.locator('[data-role=distance]').textContent(),new RegExp(r.v.toFixed(2).replace('.','\\.')+' m/s'))}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 for(const [mode,settings] of Object.entries(samples)){await click(p.locator('[data-preset='+mode+']'));await check(settings,0);await p.locator('#time').focus();await p.keyboard.press('End');await check(settings,2);await p.keyboard.press('Home');for(let i=0;i<20;i++)await p.keyboard.press('ArrowRight');await check(settings,1)}
 await click(p.locator('[data-preset=force]'));const range=p.locator('#time');await range.scrollIntoViewIfNeeded();const box=await range.boundingBox(),x=box.x+8,y=box.y+box.height/2,ex=box.x+box.width*.72;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(ex-x)*i/8,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(ex,y,{steps:8});await p.mouse.up()}
 const t=Number(await range.inputValue());assert.ok(t>.8&&t<1.8);await check(samples.force,t);
 await click(p.locator('#rewind'));await click(p.locator('#play'));await p.waitForFunction(()=>Number(document.querySelector('#time').value)>.2);await click(p.locator('#play'));const frozen=await range.inputValue();await p.waitForTimeout(120);assert.equal(await range.inputValue(),frozen);
 await click(p.locator('[data-preset=coast]'));const mass=p.locator('[data-setting="1-mass"]');await mass.focus();await p.keyboard.press('End');await range.focus();await p.keyboard.press('End');await check([[1,0,0,2],[4,0,2,2]],2);
 await click(p.locator('[data-preset=force]'));await range.focus();await p.keyboard.press('End');if(process.env.NEWTON_SHOTS)await p.screenshot({path:'/tmp/newton-'+width+'.png',fullPage:true});
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=p.locator('.track[data-side=A]');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'newton header');await assertSamePalette(p,ds,await scene.screenshot(),'newton track',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.deepEqual(errors,[]);await ctx.close();console.log('newton free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
