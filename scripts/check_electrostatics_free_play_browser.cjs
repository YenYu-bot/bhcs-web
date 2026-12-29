'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const width of [1280,390,320]){
 const ctx=await b.newContext({viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,colorScheme:'dark',reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:true});
 const click=async l=>width<500?l.tap():l.click();await p.goto(origin+'/tools/science/');const entry=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/electrostatics/"]')});assert.equal(await entry.count(),1);assert.match(await entry.textContent(),/自由操作實驗/);await entry.locator('a.open').click();
 const card=id=>p.locator('.charge-card[data-side='+id+']'),act=(id,sel)=>click(card(id).locator(sel)),check=async(id,net,near,far,wire,position)=>{
  const c=card(id);assert.equal(await c.locator('.ledger .positive').count(),8);assert.equal(await c.locator('.ledger .electron:not(.empty)').count(),8-net);
  assert.match(await c.locator('.state').textContent(),new RegExp(net===0?'電中性':net>0?'正電':'負電'));
  if(position>0){for(const [side,sg] of [['near',near],['far',far]]){assert.equal(await c.locator('.ball-charge.'+side).count(),sg===0?0:3);if(sg!==0)assert.equal(await c.locator('.ball-charge.'+side).first().getAttribute('data-sign'),String(sg))}}
  else{assert.equal(await c.locator('.ball-charge').count(),net?6:0);if(net)assert.equal(await c.locator('.ball-charge').first().getAttribute('data-sign'),String(Math.sign(net)))}
  assert.equal(await c.locator('.ground-wire').count(),wire?1:0);assert.equal(await c.locator('.rod').getAttribute('data-position'),String(position));
 };
 await card('A').locator('svg').waitFor({state:'attached'});await check('A',0,0,0,false,0);await check('B',0,0,0,false,0);
 await click(p.locator('[data-preset=polar]'));await check('A',0,1,-1,false,1);await check('B',0,-1,1,false,1);assert.equal(await p.locator('.internal-arrow').count(),2);
 if(process.env.STATIC_SHOTS)await p.screenshot({path:'/tmp/electrostatics-'+width+'.png',fullPage:true});
 await act('A','[data-ground]');await check('A',3,1,0,true,1);assert.equal(await card('A').locator('.flow-arrow').count(),1);
 await act('B','[data-ground]');await check('B',-3,-1,0,true,1);assert.equal(await card('B').locator('.flow-arrow').count(),1);
 await act('A','[data-ground]');await check('A',3,1,0,false,1);await act('A','[data-pos="0"]');await check('A',3,0,0,false,0);
 await act('B','[data-pos="0"]');await check('B',0,0,0,true,0);await act('B','[data-ground]');await check('B',0,0,0,false,0);
 // Same experiment with both polarities and reverse order; contact always shares rod sign.
 for(const [rod,sg] of [['neg',-1],['pos',1]]){
  for(const id of ['A','B']){await act(id,'[data-restart]');await act(id,'[data-rod='+rod+']');await act(id,'[data-pos="1"]');await check(id,0,-sg,sg,false,1);await act(id,'[data-ground]');await check(id,-sg*3,-sg,0,true,1);assert.equal(await card(id).locator('[data-pos="2"]').isDisabled(),true)}
  await act('A','[data-ground]');await act('A','[data-pos="0"]');await check('A',-sg*3,0,0,false,0);await act('A','[data-ground]');await check('A',0,0,0,true,0);await act('A','[data-ground]');
  await act('B','[data-pos="0"]');await act('B','[data-ground]');await check('B',0,0,0,false,0);
  await act('B','[data-pos="2"]');assert.equal(await card('B').locator('[data-ground]').isDisabled(),true);await check('B',sg*3,0,sg,false,2);assert.equal(await card('B').locator('.contact-arrow').count(),1);await act('B','[data-pos="0"]');await check('B',sg*3,0,0,false,0)
 }
 await click(p.locator('[data-preset=order]'));await check('A',3,1,0,true,1);await check('B',3,1,0,true,1);
 if(process.env.STATIC_SHOTS)await p.screenshot({path:'/tmp/electrostatics-ground-'+width+'.png',fullPage:true});
 await act('A','[data-ground]');await act('A','[data-pos="0"]');await act('B','[data-pos="0"]');await act('B','[data-ground]');await check('A',3,0,0,false,0);await check('B',0,0,0,false,0);
 if(process.env.STATIC_SHOTS)await p.screenshot({path:'/tmp/electrostatics-result-'+width+'.png',fullPage:true});
 // Pointer and touch operate the rod on the drawing itself, not programmatic clicks.
 await click(p.locator('#reset'));const rod=card('A').locator('.rod');await rod.scrollIntoViewIfNeeded();const rb=await rod.boundingBox(),box=await card('A').locator('svg').boundingBox(),x=rb.x+rb.width/2,y=rb.y+rb.height/2;
 const drag=async(x,y,dx)=>{if(width<500){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let j=1;j<=4;j++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*j/4,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y,{steps:4});await p.mouse.up()}};
 await drag(x,y,box.width*35/300);await check('A',0,1,-1,false,1);await check('B',0,0,0,false,0);
 const rb2=await rod.boundingBox();await drag(rb2.x+rb2.width/2,rb2.y+rb2.height/2,-box.width*35/300);await check('A',0,0,0,false,0);
 await card('A').locator('[data-pos="1"]').focus();await p.keyboard.press('Enter');await check('A',0,1,-1,false,1);
 // Grounded rod cannot touch the sphere; reconnecting an unchanged ground is not a new electron transfer.
 for(const [id,sg] of [['A',-1],['B',1]]){
  await act(id,'[data-pos="1"]');await act(id,'[data-ground]');await check(id,-sg*3,-sg,0,true,1);
  await act(id,'[data-ground]');await act(id,'[data-ground]');await check(id,-sg*3,-sg,0,true,1);
  assert.match(await card(id).locator('.flow-note').textContent(),/電子總數不變/);assert.equal(await card(id).locator('.flow-arrow').count(),0);
  const groundedRod=card(id).locator('.rod');await groundedRod.scrollIntoViewIfNeeded();const bb=await groundedRod.boundingBox(),vb=await card(id).locator('svg').boundingBox();
  await drag(bb.x+bb.width/2,bb.y+bb.height/2,vb.width*32/300);await check(id,-sg*3,-sg,0,true,1);
  assert.match(await card(id).locator('.flow-note').textContent(),/先拔掉接地線/);assert.equal(await card(id).locator('.flow-arrow').count(),0);
 }
 await click(p.locator('#reset'));await act('A','[data-pos="1"]');
 assert.equal(await p.locator('.board').evaluate(e=>getComputedStyle(e).display),width>760?'grid':'flex');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(width===390){await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(120);const head=p.locator('.head'),scene=card('A').locator('svg');const dh=await head.screenshot(),ds=await scene.screenshot();await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:false});await p.emulateMedia({colorScheme:'light'});await assertSamePalette(p,dh,await head.screenshot(),'electrostatics header');await assertSamePalette(p,ds,await scene.screenshot(),'electrostatics scene',{allowTwoLevelDither:true})}
 await click(p.locator('#guide-toggle'));assert.equal(await p.locator('#coach').isVisible(),false);assert.deepEqual(errors,[]);await ctx.close();console.log('electrostatics free play',width,'passed');
 }}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
