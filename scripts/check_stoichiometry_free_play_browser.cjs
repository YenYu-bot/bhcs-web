'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});

 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/stoichiometry/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);assert.equal(await entry.locator('.subtle a').count(),0);await entry.locator('a.open').click();
 const box=id=>p.locator('#scenes .trial[data-side='+id+']'),slider=(id,i)=>box(id).locator('input[data-mass="'+i+'"]');
 await box('B').locator('svg').waitFor();
 const mass={h2o:[[0,2,4,8],[0,16,32,64]],mgo:[[0,2.4,4.8,9.6],[0,1.6,3.2,6.4]]};
 async function set(id,i,v){await slider(id,i).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v)}
 async function verify(id,mode,ai,bi){
 const names=mode==='h2o'?['H₂','O₂','H₂O']:['Mg','O₂','MgO'],u=mode==='h2o'?.5:.05, a=mass[mode][0][ai],b=mass[mode][1][bi],nA=[0,2,4,8][ai],nB=[0,1,2,4][bi],extent=Math.min(nA/2,nB),nP=2*extent,leftA=nA-nP,leftB=nB-extent,svg=box(id).locator('svg');
 const items=(stage,name)=>svg.locator('[data-stage='+stage+'] .particle[data-formula="'+name+'"]');
 assert.equal(await items('before',names[0]).count(),nA);assert.equal(await items('before',names[1]).count(),nB);assert.equal(await items('after',names[2]).count(),nP);assert.equal(await items('after',names[0]).count(),leftA);assert.equal(await items('after',names[1]).count(),leftB);
 assert.equal(await svg.locator('[data-stage=before] [data-remain=true]').count(),leftA+leftB);
 for(const atom of ['H','O','Mg'])assert.equal(await svg.locator('[data-stage=before] [data-atom='+atom+']').count(),await svg.locator('[data-stage=after] [data-atom='+atom+']').count());
 assert.ok(Math.abs(Number(await svg.getAttribute('data-before'))-(a+b))<1e-9);assert.ok(Math.abs(Number(await svg.getAttribute('data-before'))-Number(await svg.getAttribute('data-after')))<1e-9);
 assert.match(await box(id).locator('.amount').textContent(),new RegExp('生成 '+String(Math.round(nP*u*(mode==='h2o'?18:40)*1000)/1000)+' g'));
 const positions=await svg.locator('.particle').evaluateAll(es=>es.map(e=>{const b=e.getBBox();return [b.x,b.y,b.x+b.width,b.y+b.height]}));assert.ok(positions.every(([x,y,xx,yy])=>xx-x<=36&&yy-y<=38));
 }
 for(const mode of ['h2o','mgo']){await click(p.locator('button[data-mode='+mode+']'));for(let a=0;a<4;a++)for(let b=0;b<4;b++){await set('A',0,a);await set('A',1,b);await verify('A',mode,a,b);await set('B',0,3-a);await set('B',1,3-b);await verify('B',mode,3-a,3-b)}await click(p.locator('[data-preset=oxygen]'));await verify('A',mode,2,2);await verify('B',mode,2,3);if(process.env.STOICH_SHOTS)await p.screenshot({path:'/tmp/stoich-'+mode+'-'+width+'.png',fullPage:true});await click(p.locator('[data-preset=both]'));await verify('A',mode,2,2);await verify('B',mode,3,3)}
 await click(p.locator('#reset'));await slider('B',1).scrollIntoViewIfNeeded();let r=await slider('B',1).boundingBox();const x=r.x+r.width-8,y=r.y+r.height/2,xx=r.x+8;
 if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/8,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,y,{steps:8});await p.mouse.up()}
 assert.equal(await slider('B',1).inputValue(),'0');await verify('B','h2o',2,0);
 await slider('B',1).focus();await p.keyboard.press('End');await verify('B','h2o',2,3);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});const h=p.locator('.head'),dh=await h.screenshot(),s=box('A').locator('svg'),ds=await s.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await h.screenshot(),'stoichiometry header');await assertSamePalette(p,ds,await s.screenshot(),'stoichiometry particles',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.locator('html[data-notebook-ready=ready]').waitFor();
 assert.deepEqual(errors,[]);await ctx.close();console.log('stoichiometry free play',width,'passed');
}}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
