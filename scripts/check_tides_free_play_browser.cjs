'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});

 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/tides/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);assert.equal(await entry.locator('.subtle a').count(),0);await entry.locator('a.open').click();
 const box=id=>p.locator('#scenes .sample[data-side='+id+']'),slider=p.locator('#time'),chart=p.locator('#chart');await box('B').locator('.coast .water').waitFor();
 const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b);
 async function seek(t){await slider.evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},t)}
 async function day(id,d){await box(id).locator('input').evaluate((e,d)=>{e.value=d;e.dispatchEvent(new Event('input',{bubbles:true}))},d)}
 async function verify(id,d,t){
 const a=2*Math.PI*d/29.5,amp=.6+.4*Math.abs(Math.cos(a)),lag=d*50/60%12.42,h=amp*Math.cos(2*Math.PI*(t-lag)/12.42),y=80-h*43,orb=box(id).locator('.orbit'),coast=box(id).locator('.coast');
 close(+await orb.getAttribute('data-day'),d);close(+await orb.getAttribute('data-amp'),amp);close(+await coast.getAttribute('data-h'),h);
 close(+await orb.locator('.moon-handle').getAttribute('cx'),118-41*Math.cos(a));close(+await orb.locator('.moon-handle').getAttribute('cy'),57+41*Math.sin(a));close(+await orb.locator('.bulge').getAttribute('rx'),19+12*amp);assert.match(await orb.locator('.bulge').getAttribute('transform'),/rotate/);
 close(+(await coast.locator('.waterline').getAttribute('d')).match(/M0 ([^H]+)/)[1],y);
 close(+(await coast.locator('.boat').getAttribute('transform')).match(/translate\(70 ([^)]+)\)/)[1],y);
 close(+(await coast.locator('.water').getAttribute('d')).match(/M0 ([^Q]+)/)[1],y);
 close(+await chart.locator('.dot[data-side='+id+']').getAttribute('cx'),37+287*t/24);close(+await chart.locator('.dot[data-side='+id+']').getAttribute('cy'),103-66*h);
 const line=await chart.locator('.tide-line[data-side='+id+']').getAttribute('d');const pos=[...line.matchAll(/[ML]([^ ]+) ([^ ]+)/g)].map(x=>+x[2]);assert.equal(pos.length,241);assert.ok(Math.abs(Math.max(...pos)-(103+66*amp))<.03);assert.ok(Math.abs(Math.min(...pos)-(103-66*amp))<.03);
 }
 for(const [a,b] of [[0,7.5],[15,22.25],[0,1],[5,19.5],[29.5,0]]){await day('A',a);await day('B',b);for(const t of [0,3,6,12,18,24]){await seek(t);await verify('A',a,t);await verify('B',b,t)}}
 await click(p.locator('[data-preset=spring]'));await seek(0);await verify('A',0,0);await verify('B',7.5,0);
 if(process.env.TIDES_SHOTS)await p.screenshot({path:'/tmp/tides-high-'+width+'.png',fullPage:true});
 await seek(6.2);if(process.env.TIDES_SHOTS)await p.screenshot({path:'/tmp/tides-low-'+width+'.png',fullPage:true});
 await click(p.locator('[data-preset=day]'));assert.match(await p.locator('#compare [data-side=A]').textContent(),/00:00/);assert.match(await p.locator('#compare [data-side=B]').textContent(),/00:50/);
 async function drag(svg,from,to,cancel=false){await svg.scrollIntoViewIfNeeded();const coords=await svg.evaluate((e,[a,b])=>{const p=e.createSVGPoint();return [a,b].map(v=>{p.x=v[0];p.y=v[1];const q=p.matrixTransform(e.getScreenCTM());return {x:q.x,y:q.y}})},[from,to]);const [{x,y},{x:xx,y:yy}]=coords;if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=8;j++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*j/8,y:y+(yy-y)*j/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,yy,{steps:8});if(cancel)await svg.evaluate(e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));await p.mouse.up()}}
 await click(p.locator('#reset'));const orb=box('A').locator('.orbit');await drag(orb,[77,57],[118,98],true);close(+await orb.getAttribute('data-day'),0);await drag(orb,[77,57],[118,98]);close(+await orb.getAttribute('data-day'),7.5,.26);
 await seek(2);await drag(chart,[37+287*2/24,103],[37+287*.75,103],true);close(+await slider.inputValue(),2);await drag(chart,[37+287*2/24,103],[37+287*.75,103]);close(+await slider.inputValue(),18,.2);
 await slider.focus();await p.keyboard.press('Home');close(+await slider.inputValue(),0);await click(p.locator('#play'));await p.waitForTimeout(850);await click(p.locator('#play'));const stop=+await slider.inputValue();assert.ok(stop>0&&stop<24);await p.waitForTimeout(300);close(+await slider.inputValue(),stop);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(80);const h=p.locator('.head'),dh=await h.screenshot(),s=box('A').locator('.coast'),ds=await s.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await h.screenshot(),'tides header');await assertSamePalette(p,ds,await s.screenshot(),'tides coast',{allowTwoLevelDither:true})}
 if(width<500){await click(p.locator('button[data-zoom=A]'));assert.ok(await box('A').isVisible());assert.ok(!(await box('B').isVisible()));await click(p.locator('button[data-zoom=B]'));assert.ok(await box('B').isVisible());assert.ok(!(await box('A').isVisible()));await click(p.locator('button[data-zoom=both]'));assert.ok(await box('A').isVisible()&&await box('B').isVisible())}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.locator('html[data-notebook-ready=ready]').waitFor();assert.deepEqual(errors,[]);await ctx.close();console.log('tides free play',width,'passed');
}}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
