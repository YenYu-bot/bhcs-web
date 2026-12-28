'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const symbols=['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca'];
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,390,320])){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  const click=async loc=>width<500?loc.tap():loc.click();
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/atom/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('svg[data-side=B]');
  const svg=p.locator('svg[data-side=B]');
  const check=async (side,s)=>{
   const node=p.locator('svg[data-side='+side+']'),parent=p.locator('.atom-card[data-side='+side+']'),q=s.p-s.e;
   for(const k of ['p','n','e'])assert.equal(await node.locator('[data-particle='+k+']').count(),s[k]);
   assert.equal(await parent.locator('.symbol').textContent(),symbols[s.p-1]);assert.deepEqual(await parent.locator('.num span').allTextContents(),[String(s.p+s.n),String(s.p)]);assert.equal(await parent.locator('.charge').textContent(),q?(q>0?'+':'−')+Math.abs(q):'');
   let rem=s.e,sh=[];for(const cap of [2,8,8,2]){if(!rem)break;const n=Math.min(cap,rem);sh.push(n);rem-=n}if(!sh.length)sh=[0];assert.deepEqual(await node.locator('[data-shell]').evaluateAll(es=>es.map(e=>+e.dataset.count)),sh);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const set=async (k,v)=>{let cur=+await p.locator('[data-value='+k+']').textContent();while(cur!==v){const d=cur<v?1:-1;await click(p.locator('[data-control="'+(d>0?'plus':'minus')+'-'+k+'"]'));cur+=d}};
  await check('A',{p:6,n:6,e:6});await check('B',{p:6,n:8,e:6});
  for(const [name,s] of Object.entries({C:{p:6,n:6,e:6},O:{p:8,n:8,e:8},Na:{p:11,n:12,e:11},Cl:{p:17,n:18,e:17}})){
   await click(p.locator('[data-preset='+name+']'));await check('B',s);
   for(const k of ['p','n','e']){await set(k,s[k]+1);await check('B',{...s,[k]:s[k]+1});await set(k,s[k])}
   await click(p.locator('#pin'));await check('A',s);await set('e',s.e-1);await check('B',{...s,e:s.e-1});await check('A',s);await click(p.locator('#copy'));await check('B',s);
  }
  const drag=async (sel,x,y,cancel=false,fromParticle=false)=>{
   const from=p.locator(sel).first();await from.scrollIntoViewIfNeeded();
   const coord=()=>svg.evaluate((e,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(e.getScreenCTM());return{x:p.x,y:p.y}},[x,y]);let pt=await coord();if(pt.y>810||pt.y<70){await p.evaluate(y=>scrollBy(0,y>810?y-760:y-120),pt.y);pt=await coord()}const src=await from.boundingBox(),sx=src.x+src.width/2,sy=src.y+src.height/2;assert.ok(sy>=0&&sy<900,'source visible '+sy);
   assert.ok(pt.y>=0&&pt.y<900,'drag target on screen: '+JSON.stringify(pt));
   if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+(pt.x-sx)*i/8,y:sy+(pt.y-sy)*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
   else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(pt.x,pt.y,{steps:8});if(cancel)await from.dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
  };
  await click(p.locator('#reset'));await drag('[data-control=plus-n]',160,160);await check('B',{p:6,n:9,e:6});await drag('[data-control=plus-e]',160,88);await check('B',{p:6,n:9,e:7});await drag('[data-control=plus-p]',160,88);await check('B',{p:6,n:9,e:7});await drag('[data-control=plus-n]',160,160,true);await check('B',{p:6,n:9,e:7});
  await p.locator('[data-control=plus-p]').focus();await p.keyboard.press('Enter');await check('B',{p:7,n:9,e:7});
  // Electron removal requires dragging out of the actual SVG, not just to another shell.
  await svg.scrollIntoViewIfNeeded();await drag('svg[data-side=B] [data-particle=e]',160,-18);await check('B',{p:7,n:9,e:6});
  await click(p.locator('[data-preset=Cl]'));await set('p',20);await set('e',20);await set('n',24);await check('B',{p:20,n:24,e:20});await set('p',1);await set('e',0);await set('n',0);await check('B',{p:1,n:0,e:0});assert.ok(await p.locator('[data-control=minus-p]').isDisabled());assert.ok(await p.locator('[data-control=minus-e]').isDisabled());
  await click(p.locator('#reset'));if(process.env.ATOM_SHOTS)await p.screenshot({path:'/tmp/atom-'+width+'.png',fullPage:true});
  assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head');const dh=await head.screenshot(),ds=await svg.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'atom header');await assertSamePalette(p,ds,await svg.screenshot(),'atom scene',{allowTwoLevelDither:true})}
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('atom free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
