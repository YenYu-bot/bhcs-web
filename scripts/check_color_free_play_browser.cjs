'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),{assertSamePalette}=require('./lab-color-compare.cjs'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const add=['#16181D','#E8352B','#2EB24A','#F5E02E','#2B55E8','#E033C8','#2ED3E0','#FFFFFF'];
const sub=['#FFFFFF','#2ED3E0','#E033C8','#2B55E8','#F5E02E','#2EB24A','#E8352B','#16181D'];
const sample=[[30,20],[75,80],[305,80],[190,75],[190,265],[135,184],[245,184],[190,152]];
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{for(const w of [1280,390,320]){
  const mobile=w<600,ctx=await b.newContext({viewport:{width:w,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],fails=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url())});
  const click=async s=>{const l=p.locator(s);if(mobile)await l.tap();else await l.click()};
  await p.goto(origin+'/tools/science/');const card=p.locator('.resource').filter({has:p.locator('a.open[href="../lab/color/"]')});assert.equal(await card.count(),1);assert.match(await card.textContent(),/自由操作實驗/);await card.locator('a.open').click();await p.waitForSelector('[data-color-key]');
  async function actualPixels(selector,points){
    const svg=p.locator(selector);await svg.scrollIntoViewIfNeeded();const coords=await svg.evaluate((s,pp)=>{const b=s.getBoundingClientRect(),m=s.getScreenCTM();return pp.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(m);return [Math.round(q.x-b.x),Math.round(q.y-b.y)]})},points);
    const buffer=await svg.screenshot({animations:'disabled'});return p.evaluate(async({b64,coords})=>{const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+b64)).blob()),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d');c.drawImage(image,0,0);return coords.map(([x,y])=>{const a=c.getImageData(x,y,1,1).data;return '#'+Array.from(a).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()})},{b64:buffer.toString('base64'),coords});
  }
  function colorNear(actual,want){const a=actual.slice(1).match(/../g).map(s=>parseInt(s,16)),b=want.slice(1).match(/../g).map(s=>parseInt(s,16));assert.ok(a.every((n,i)=>Math.abs(n-b[i])<=2),actual+' != '+want);}
  const mask=()=>p.locator('#mix-scene').evaluate(e=>+e.dataset.active);
  async function checkMix(active,expected){
   assert.equal(await mask(),active);
   for(let k=1;k<8;k++){const el=p.locator('[data-region="'+k+'"]');if((active&k)===k)assert.equal(await el.getAttribute('fill'),expected[k]);else assert.equal(await el.count(),0);}
   const actual=await actualPixels('#mix-scene',sample);for(let i=0;i<8;i++)colorNear(actual[i],expected[i&active]);
  }
  const allCombos=async(ks,expected)=>{for(let target=0;target<8;target++){await click('#clear-all');for(let i=0;i<3;i++)if(target&(1<<i))await click('[data-color-key="'+ks[i]+'"]');await checkMix(target,expected);}};
  async function snap(name){if(process.env.COLOR_SCREENSHOT){await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(150);await p.screenshot({path:process.env.COLOR_SCREENSHOT+'-'+name+'-'+w+'.png',fullPage:true});}}
  await allCombos(['r','g','b'],add);await snap('light');
  await click('[data-mode="pigment"]');await allCombos(['c','m','y'],sub);await snap('pigment');
  const drag=async(k,cancel=false,miss=false)=>{const tool=p.locator('[data-color-key="'+k+'"]'),svg=p.locator('#mix-scene');await p.locator('#mix-panel').scrollIntoViewIfNeeded();const t=await tool.boundingBox(),s=await svg.boundingBox(),start={x:t.x+t.width/2,y:t.y+t.height/2},end=miss?{x:t.x+2,y:t.y+t.height-2}:{x:s.x+s.width/2,y:s.y+s.height/2};
   if(mobile){const c=await ctx.newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6}]});await p.waitForTimeout(60);assert.equal(await p.locator('.drag-ghost').count(),1);await c.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await c.detach();}else{await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:6});assert.equal(await p.locator('.drag-ghost').count(),1);if(cancel){await tool.evaluate(e=>{if(e.hasPointerCapture(1))e.releasePointerCapture(1)});await p.mouse.move(end.x+1,end.y);}await p.mouse.up();}
   assert.equal(await p.locator('.drag-ghost').count(),0);
  };
  await click('#clear-all');await drag('c');await checkMix(1,sub);await drag('m',true);await checkMix(1,sub);await drag('y',false,true);await checkMix(1,sub);
  await click('[data-color-key="y"]');await checkMix(5,sub);
  if(mobile){for(let i=0;i<3;i++){await click('#clear-all');await drag('c');await checkMix(1,sub);await click('[data-color-key="y"]');await checkMix(5,sub);}}
  await click('[data-mode="object"]');const expected={white:[add[1],add[2],add[7]],red:[add[1],add[0],add[1]],green:[add[0],add[2],add[2]],blue:[add[0],add[0],add[4]]};
  for(const [k,colors] of Object.entries(expected)){await click('[data-light="'+k+'"]');
    const sources=await p.locator('[data-lamp-color],[data-beam]').evaluateAll(es=>es.map(e=>e.getAttribute('fill')));assert.equal(sources.length,6);assert.ok(sources.every(v=>v===({white:add[7],red:add[1],green:add[2],blue:add[4]})[k]));
for(let i=0;i<3;i++){const name=['apple','leaf','paper'][i];assert.equal(await p.locator('[data-object="'+name+'"]').getAttribute('fill'),colors[i]);}
    const actual=await actualPixels('#object-scene',[[84,171],[203,169],[308,174]]);for(let i=0;i<3;i++)colorNear(actual[i],colors[i]);}
  await snap('blue');
  await click('[data-mode="light"]');await checkMix(7,add);await click('[data-mode="pigment"]');await checkMix(5,sub);
  await p.locator('[data-color-key="m"]').focus();await p.keyboard.press('Enter');await checkMix(7,sub);
  await click('#guide-toggle');assert.equal(await p.locator('#coach').isVisible(),false);await click('#guide-toggle');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(w===390){
   await p.evaluate(async()=>{document.activeElement?.blur();await document.fonts.ready});await p.waitForTimeout(500);const scene=p.locator('#mix-scene'),head=p.locator('.head'),a=await head.screenshot({animations:'disabled'}),v=await scene.screenshot({animations:'disabled'});await p.emulateMedia({colorScheme:'dark'});const c=await ctx.newCDPSession(p);await c.send('Emulation.setAutoDarkModeOverride',{enabled:true});assert.match(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),/only light|light only/);await assertSamePalette(p,a,await head.screenshot({animations:'disabled'}),'color header');await assertSamePalette(p,v,await scene.screenshot({animations:'disabled'}),'color mixture',{allowTwoLevelDither:true});await checkMix(7,sub);await c.send('Emulation.setAutoDarkModeOverride',{enabled:false});await c.detach();await p.emulateMedia({colorScheme:'light'});
  }
  const key='bhcs.lab.color.v1';assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);assert.equal(await p.locator('a[href="legacy.html"]').count(),0);await p.goto(new URL('legacy.html',p.url()).href);await p.waitForSelector('html[data-notebook-ready]');await click('[data-key="g"] button[data-v="true"]');await click('#save');await p.waitForTimeout(750);assert.equal(await p.locator('#note-count').textContent(),'1');
  const notebook=()=>p.evaluate(k=>new Promise((resolve,reject)=>{const req=indexedDB.open('bhcs.lab.notebooks.v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('notebooks').objectStore('notebooks').get(k);q.onerror=()=>reject(q.error);q.onsuccess=()=>{resolve(q.result);db.close()}}}),key);
  const old=await notebook();assert.equal(old?.value?.records?.length,1);await p.goto(origin+'/tools/lab/color/');await click('[data-mode="object"]');await click('[data-light="blue"]');assert.deepEqual(await notebook(),old);
  assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);await ctx.close();console.log('PASS color '+w+'px all additive/subtractive actual pixels, 12 object colors, direct controls and drag');
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
