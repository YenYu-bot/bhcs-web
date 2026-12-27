'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const station of ['pressure','microscope','energy']){
   const frames=[];
   for(const force of [false,true]){
    const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',colorScheme:force?'dark':'light'});
    const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
    await cdp.send('Emulation.setAutoDarkModeOverride',{enabled:force});
    await p.goto(origin+'/tools/lab/'+station+'/');
    await p.waitForFunction(()=>document.querySelector('#scene')?.children.length>0);
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.evaluate(()=>matchMedia('(prefers-color-scheme:dark)').matches),force);
    frames.push(await p.locator('.head').screenshot({animations:'disabled'}));
    frames.push(await p.locator('#scene').screenshot({animations:'disabled'}));
    const scheme=await p.locator('html').evaluate(el=>getComputedStyle(el).colorScheme);
    assert.ok(scheme.includes('only')&&scheme.includes('light'),station+' opt-out must cover forced browser colors');
    await ctx.close();
   }
   assert.ok(frames[0].equals(frames[2]),station+' header rendered colors changed');
   assert.ok(frames[1].equals(frames[3]),station+' experiment scene rendered colors changed');
   console.log('PASS '+station+' 390px light/forced-dark rendered pixels match');
  }
 }finally{await b.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
