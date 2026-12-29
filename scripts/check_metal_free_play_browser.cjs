'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};

(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});

 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/metal/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();
 const card=id=>p.locator('.cup-card[data-side='+id+']'),act=(id,sel)=>click(card(id).locator(sel));await card('A').locator('svg').waitFor({state:'attached'});
 const check=async(id,expected,metal,sol)=>{const c=card(id);assert.equal(await c.locator('.precipitate').count(),expected==='deposit'?30:0);assert.equal(await c.locator('.gas-bubble').count(),expected==='gas'?12:0);assert.equal(await c.locator('.immersed').getAttribute('width'),expected==='none'?'36':'26');assert.match(await p.locator('[data-result='+id+'] strong').textContent(),expected==='none'?/未見明顯反應/:/^有反應$/);const color=await c.locator('.liquid').getAttribute('fill');assert.equal(color,({ZnCuSO4:'#e8f8fa',FeCuSO4:'#d7eacb',ZnFeSO4:'#edf4ee'}[metal+sol])||({CuSO4:'#8ed3e6',FeSO4:'#dbe8ce',ZnSO4:'#edf4ee',HCl:'#eff9fa'}[sol]));};
 async function drag(id,dy,cancel=false){const strip=card(id).locator('.strip .hit');await strip.scrollIntoViewIfNeeded();const r=await strip.boundingBox(),svg=await card(id).locator('svg').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/3,yy=y+dy*svg.width/256;if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=7;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(yy-y)*i/7}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,yy,{steps:7});if(cancel)await card(id).locator('.strip').evaluate(e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));await p.mouse.up()}}
 await drag('A',20);assert.equal(await card('A').locator('[data-dip]').isDisabled(),false);
 await drag('A',87,true);assert.equal(await card('A').locator('[data-dip]').isDisabled(),false);
 await drag('A',87);await check('A','deposit','Zn','CuSO4');assert.equal(await card('B').locator('[data-dip]').isDisabled(),false);
 await card('B').locator('.strip').focus();await p.keyboard.press('Enter');await check('B','none','Cu','CuSO4');
 if(process.env.METAL_SHOTS)await p.screenshot({path:'/tmp/metal-'+width+'.png',fullPage:true});
 // Independent expected matrix for all 12 textbook pairs.
 for(const m of ['Zn','Fe','Cu'])for(const s of ['CuSO4','FeSO4','ZnSO4','HCl']){
 await card('A').locator('[data-field=metal]').selectOption(m);await card('A').locator('[data-field=sol]').selectOption(s);await act('A','[data-renew]');await act('A','[data-dip]');
 await check('A',s==='HCl'&&m!=='Cu'?'gas':['ZnCuSO4','FeCuSO4','ZnFeSO4'].includes(m+s)?'deposit':'none',m,s);
 }
 await click(p.locator('[data-preset=acid]'));await act('A','[data-dip]');await act('B','[data-dip]');await check('A','gas','Fe','HCl');await check('B','none','Cu','HCl');
 if(process.env.METAL_SHOTS)await p.screenshot({path:'/tmp/metal-acid-'+width+'.png',fullPage:true});
 assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const h=p.locator('.head'),scene=card('A').locator('svg'),dh=await h.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await h.screenshot(),'metal header');await assertSamePalette(p,ds,await scene.screenshot(),'metal scene',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
 // Actual normal motion: surface changes during the reaction and replenishing cancels it.
 await p.emulateMedia({reducedMotion:'no-preference'});await click(p.locator('[data-preset=copper]'));await act('A','[data-dip]');await p.waitForTimeout(1200);assert.ok(await card('A').locator('.precipitate').count()>0);assert.ok(await card('A').locator('.precipitate').count()<30);await act('A','[data-renew]');await p.waitForTimeout(100);assert.equal(await card('A').locator('.precipitate').count(),0);
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.locator('#metal-btns button').first().waitFor();for(const n of [3,2]){for(let i=0;i<n;i++)await click(p.locator('#metal-btns button').nth(i));await click(p.locator('#save'));await click(p.locator('#task-go'))}
 for(const m of ['鋅 Zn','鐵 Fe','銅 Cu'])await click(p.locator('#order-btns button').getByText(m,{exact:true}).or(p.locator('#order-btns button').filter({hasText:m})).first());await click(p.locator('#check'));await click(p.locator('#task-go'));
 for(let i=0;i<3;i++)await click(p.locator('#metal-btns button').nth(i));await click(p.locator('#save'));assert.equal(await p.locator('#note-count').textContent(),'8');await click(p.locator('#task-go'));for(const [i,n] of [1,2,0].entries()){await click(p.locator('#quiz button').nth(n));if(i<2)await click(p.getByRole('button',{name:'下一題 →'}))}await click(p.locator('#task-go'));assert.equal(await p.locator('#stars').getAttribute('aria-label'),'完成 5 個任務中的 5 個');
 assert.deepEqual(errors,[]);await ctx.close();console.log('metal free play + legacy',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
