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
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/electric-power/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.locator('.thermo').first().waitFor({state:'attached'});
 const card=s=>p.locator('#scenes [data-side="'+s+'"]');
 async function check(side,supply,R,t){
   const V=supply==='V'?6:R,I=supply==='V'?6/R:1,P=V*I,E=P*t,T=25+E/420;
   const c=card(side);close(parseFloat(await c.locator('.temp-value').textContent()),Math.round(T*100)/100);
   close(Number(await c.locator('.thermo').getAttribute('height')),(T-25)*29);
   close(Number(await c.locator('.glow').getAttribute('opacity')),t?P/12:0);
   assert.equal(await c.locator('.heat-wave').count(),t?Math.ceil(P/12*6):0);
   const i=side==='A'?0:1;
   for(const [idx,val] of [[1,I],[2,V],[3,P],[4,E],[5,Math.round((T-25)*100)/100]])close(parseFloat(await p.locator('.result-row').nth(idx).locator('b').nth(i).textContent()),val);
   assert.match(await p.locator('[data-line="'+side+'"]').getAttribute('d'),/^M37 151L/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 const range=async(id,v)=>{const r=p.locator(id);await r.focus();await p.keyboard.press('Home');if(v===Number(await r.getAttribute('max')))await p.keyboard.press('End');else {let current=0;while(current<v){const delta=Math.round(Number(await r.getAttribute('max'))/10);await p.keyboard.press(v-current>=delta?'PageUp':'ArrowRight');const next=Number(await r.inputValue());assert.ok(next>current&&next<=v);current=next}}assert.equal(Number(await r.inputValue()),v)};
 for(const [mode,a,b] of [['V',['V',6],['V',12]],['I',['I',6],['I',12]],['mix',['V',12],['I',12]]]){
  await click(p.locator('[data-preset="'+mode+'"]'));await check('A',...a,0);await check('B',...b,0);
  for(const t of [70,140]){await range('#time',t);await check('A',...a,t);await check('B',...b,t)}
 }
 await click(card('B').locator('[data-ohm="6"]'));assert.equal(await p.locator('#time').inputValue(),'0');await check('A','V',12,0);await check('B','I',6,0);
 await click(p.locator('[data-preset=I]'));await click(p.locator('#play'));await p.waitForTimeout(400);await click(p.locator('#play'));let t=Number(await p.locator('#time').inputValue());assert.ok(t>0);await p.waitForTimeout(200);assert.equal(Number(await p.locator('#time').inputValue()),t);await check('B','I',12,t);
 // Actual pointer/touch scrub; compare independent model at resulting slider value.
 const slider=p.locator('#time');await slider.scrollIntoViewIfNeeded();const r=await slider.boundingBox(),x=r.x+r.width*.25,y=r.y+r.height/2,xx=r.x+r.width*.84;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/8,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,y,{steps:8});await p.mouse.up()}t=Number(await slider.inputValue());assert.ok(t>80);await check('A','I',6,t);await check('B','I',12,t);
 await range('#time',140);
 assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');
 if(process.env.ELECTRIC_SHOTS)await p.screenshot({path:'/tmp/electric-'+width+'.png',fullPage:true});
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('A').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'electric header');await assertSamePalette(p,ds,await scene.screenshot(),'electric scene',{allowTwoLevelDither:true})}
 await click(p.locator('[data-mode=meter]'));
 for(const min of [0,30,60,90,120]){await range('#hours',min);for(let i=0;i<2;i++){const v=i?min/120:Math.min(min,60)/60,c=p.locator('.meter-card').nth(i);close(parseFloat(await c.locator('h3 b').textContent()),v);assert.equal(await c.locator('.meter-steps .on').count(),Math.floor(v*10+1e-8));close(parseFloat(await p.locator('.result-row').nth(3).locator('b').nth(i).textContent()),Math.round(v*100)/100)}}
 if(process.env.ELECTRIC_SHOTS)await p.screenshot({path:'/tmp/electric-meter-'+width+'.png',fullPage:true});
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.deepEqual(errors,[]);await ctx.close();console.log('electric power free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
