'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const spec={water:{terms:[{H:2},{O:2},{H:2,O:1}],left:2,answer:[2,1,2]},ammonia:{terms:[{N:2},{H:2},{N:1,H:3}],left:2,answer:[1,3,2]},methane:{terms:[{C:1,H:4},{O:2},{C:1,O:2},{H:2,O:1}],left:2,answer:[1,2,1,2]}};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of (process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,390,320])){
  const ctx=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
  const click=async loc=>width<500?loc.tap():loc.click();
  await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/balance/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();await p.waitForSelector('[data-group]');
  const check=async (rx,coeff)=>{
   const {terms,left,answer}=spec[rx],counts=[{},{}];for(let i=0;i<terms.length;i++){const n=coeff[i],g=p.locator('[data-group="'+i+'"]');assert.equal(await g.locator('.mol-token').count(),n);for(const [k,v] of Object.entries(terms[i])){assert.equal(await g.locator('.mol-token [data-atom="'+k+'"]').count(),v*n);const o=counts[i<left?0:1];o[k]=(o[k]||0)+v*n}}
   for(const k of Object.keys(counts[0])){const node=p.locator('[data-element="'+k+'"]');const [l,r]=counts.map(c=>c[k]);for(const [side,count] of [['left',l],['right',r]]){const row=node.locator('[data-side="'+side+'"]');assert.equal(await row.locator('.dot').count(),count);assert.equal(await row.locator('.extra').count(),count-Math.min(l,r));assert.equal(+await row.getAttribute('data-count'),count)}}
   const balanced=Object.keys(counts[0]).every(k=>counts[0][k]===counts[1][k]);assert.equal(await p.locator('.status').getAttribute('data-state'),balanced?(coeff.every((n,i)=>n===answer[i])?'simplest':'scaled'):'not-balanced');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  for(const [rx,obj] of Object.entries(spec)){
   await click(p.locator('[data-rx="'+rx+'"]'));
   for(const coeff of [obj.terms.map(()=>1),obj.answer,obj.answer.map(n=>n*2),obj.terms.map(()=>6)]){
    await click(p.locator('#reset'));for(let i=0;i<coeff.length;i++)for(let j=1;j<coeff[i];j++)await click(p.locator('[data-control="plus-'+i+'"]'));await check(rx,coeff);
   }
  }
  await click(p.locator('[data-rx=water]'));
  const drag=async (sel,dest,cancel=false)=>{const from=p.locator(sel),to=p.locator(dest);await from.scrollIntoViewIfNeeded();const src=await from.boundingBox(),dst=await to.boundingBox(),x=src.x+src.width/2,y=src.y+src.height/2,xx=dst.x+dst.width/2,yy=dst.y+dst.height/2;
   if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(xx-x)*i/8,y:y+(yy-y)*i/8}]});await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,yy,{steps:8});if(cancel)await from.dispatchEvent('pointercancel',{pointerId:1});await p.mouse.up()}
  };
  await drag('[data-control=plus-0]','[data-bin="0"]');await check('water',[2,1,1]);
  await drag('[data-control=plus-0]','[data-bin="0"]',true);await check('water',[2,1,1]);
  await drag('[data-control=mol-0-0]','[data-bin="1"]');await check('water',[1,1,1]);
  await p.locator('[data-control=plus-0]').focus();await p.keyboard.press('Enter');await check('water',[2,1,1]);
  await click(p.locator('[data-control=plus-2]'));await check('water',[2,1,2]);
  if(process.env.BALANCE_SHOTS)await p.screenshot({path:'/tmp/balance-'+width+'.png',fullPage:true});
  assert.match(await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/only light|light only/);
  if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=p.locator('[data-group="0"]');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'balance header');await assertSamePalette(p,ds,await scene.screenshot(),'balance molecules',{allowTwoLevelDither:true})}
  await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);
  assert.deepEqual(errors,[]);await ctx.close();console.log('balance free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
