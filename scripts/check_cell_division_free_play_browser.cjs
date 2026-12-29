'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click();},txt=async s=>(await p.locator(s).textContent()).trim(),overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+w);
  const choose=async i=>{await click('[data-stage="'+i+'"]');assert.equal(await p.locator('#timeline').inputValue(),String(i));};
  async function drag(dx,cancel=false){
   const l=p.locator('[data-handle=chromosomes]');await l.scrollIntoViewIfNeeded();const a=await l.boundingBox(),scale=await p.locator('#scene').evaluate(x=>x.getScreenCTM().a),x=a.x+a.width*.4,y=a.y+a.height*.43;
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*scale*i/8,y}]});await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach();}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx*scale,y,{steps:8});await p.mouse.up();}
   await p.waitForTimeout(150);
  }
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/cell-division/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-cell]');await overflow();
  if(w===390){await p.evaluate(async()=>{document.activeElement?.blur();scrollTo(0,0);await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await p.waitForTimeout(650);const clip=await p.locator('.head').boundingBox(),sc=await p.locator('#scene').boundingBox();assert.ok(sc.y>=0&&sc.y+sc.height<=844);const a=await p.screenshot({clip,animations:'disabled'}),s=await p.screenshot({clip:sc,animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),true);await assertSamePalette(p,a,await p.screenshot({clip,animations:'disabled'}),'cell division header');await assertSamePalette(p,s,await p.screenshot({clip:sc,animations:'disabled'}),'cell division scene',{allowTwoLevelDither:true});await c.detach();await p.emulateMedia({colorScheme:'light'});}
  // Independently calculate expected counts for all 48 combinations, then
  // compare real SVG chromosome/DNA paths for every rendered cell.
  for(const type of ['mitosis','meiosis']){await click('[data-type="'+type+'"]');for(const n of [2,4,6,8]){await click('[data-n="'+n+'"]');for(let i=0;i<6;i++){
   await choose(i);
   const me=type==='meiosis',cells=(me?[1,1,1,2,2,4]:[1,1,1,1,1,2])[i],chrom=(me?[n,n,n,n/2,n/2,n/2]:[n,n,n,n,n*2,n])[i],dna=(me?[2,4,4,2,2,1]:[2,4,4,4,4,2])[i],molecules=dna*n/2;
   assert.equal(await txt('#cells'),cells+' 個');assert.equal(await txt('#chromosomes'),chrom+' 條');assert.equal(await txt('#dna'),dna+'C');
   assert.equal(await p.locator('[data-cell]').count(),cells);
   for(const c of await p.locator('[data-cell]').all()){assert.equal(await c.locator('[data-chromosome]').count(),chrom);assert.equal(await c.locator('[data-dna]').count(),molecules);assert.equal(await c.locator('[data-centromere]').count(),chrom);}
   // The actual chart value for selected stage equals the readout.
   assert.equal(await txt('[data-chart-stage="'+i+'"] b'),dna+'C');
  }}}
  // Ensure homolog assignment is consistent across meiosis I and II, and
  // both sister cells derive from the same first-division cell.
  await click('[data-n="4"]');await choose(3);const first=await p.locator('[data-cell]').evaluateAll(c=>c.map(g=>[...g.querySelectorAll('[data-chromosome]')].map(x=>x.dataset.chromosome)));
  await choose(5);const second=await p.locator('[data-cell]').evaluateAll(c=>c.map(g=>[...g.querySelectorAll('[data-chromosome]')].map(x=>x.dataset.chromosome)));assert.deepEqual(second,[first[0],first[0],first[1],first[1]]);assert.notDeepEqual(first[0],first[1]);
  await choose(2);if(mobile){await drag(52,true);assert.equal(await p.locator('#timeline').inputValue(),'2');}await drag(65);assert.equal(await p.locator('#timeline').inputValue(),'3');assert.equal(await txt('#cells'),'2 個');
  await choose(4);await drag(-65);assert.equal(await p.locator('#timeline').inputValue(),'5');assert.equal(await txt('#cells'),'4 個');
  if(process.env.CELL_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.CELL_SCREENSHOT+'-meiosis-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-type=mitosis]');await choose(3);await drag(-65);assert.equal(await p.locator('#timeline').inputValue(),'4');assert.equal(await txt('#chromosomes'),'8 條');assert.equal(await txt('#dna'),'4C');
  await click('#centromere');assert.equal(await p.locator('[data-centromere]').count(),0);await click('#centromere');assert.equal(await p.locator('[data-centromere]').count(),8);
  if(process.env.CELL_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(650);await p.screenshot({path:process.env.CELL_SCREENSHOT+'-mitosis-'+w+'.png',fullPage:true,animations:'disabled'});}
  await click('[data-chart=chromosomes]');assert.equal(await txt('[data-chart-stage="4"] b'),'8');await click('[data-chart-stage="1"]');assert.equal(await txt('#dna'),'4C');assert.equal(await txt('#chromosomes'),'4 條');await click('[data-chart=dna]');
  await p.locator('#timeline').focus();await p.keyboard.press('End');assert.equal(await txt('#cells'),'2 個');await p.keyboard.press('Home');assert.equal(await txt('#cells'),'1 個');assert.equal(await txt('#dna'),'2C');
  await click('#play');await p.waitForFunction(()=>document.querySelector('#timeline').value==='1');await click('#play');const prior=await p.locator('#timeline').inputValue();await p.waitForTimeout(1450);assert.equal(await p.locator('#timeline').inputValue(),prior);await click('#reset');assert.equal(await p.locator('#timeline').inputValue(),'0');
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);assert.equal(await p.locator('.purpose').isVisible(),true);await click('#guide-toggle');await overflow();
  const key='bhcs.lab.cell-division.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('[data-key=stage] button[data-v="1"]');await click('#save');await p.waitForTimeout(800);assert.equal(await txt('#note-count'),'1');const old=await p.evaluate(k=>localStorage.getItem(k),key);await p.locator('a.lab-brand').click();await p.waitForSelector('[data-cell]');await click('[data-n="6"]');assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS cell division '+w+'px 48 stage/count combinations, DNA paths, homolog continuity, drag/cancel, animation, palette and legacy');
 }}finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
