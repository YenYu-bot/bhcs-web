const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const mime={'.webp':'image/webp','.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+new URL(req.url,'http://x').pathname);if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 for(const [label,block] of [['with-islands',false],['no-islands',true]]){
  const ctx=await browser.newContext({viewport:{width:390,height:900}});
  await ctx.route('**/*',r=>{const u=r.request().url();if(!u.startsWith(origin)||(block&&u.includes('/islands/islands.js')))return r.abort();r.continue();});
  await ctx.addInitScript(()=>{localStorage.setItem('bhcs_noga','1');window.__log=[];const t0=performance.now();
   const L=(e)=>__log.push(Math.round(performance.now()-t0)+' '+e);
   addEventListener('scroll',()=>L('scroll '+Math.round(scrollY)),{passive:true});
   ['mousedown','mouseup','click','focusin'].forEach(ev=>document.addEventListener(ev,e=>L(ev+' '+e.target.tagName+'.'+(e.target.className||'')+' '+(e.target.textContent||'').trim().slice(0,20)+' @'+e.clientY+' sy'+Math.round(scrollY)),true));
   addEventListener('resize',()=>L('resize '+innerWidth+'x'+innerHeight));
   new ResizeObserver(()=>L('bodyH '+document.body.scrollHeight)).observe(document.documentElement);
  });
  await ctx.exposeBinding('__L',({page:p},m)=>console.log(label,'EV',p.url().replace(origin,''),m));
  await ctx.addInitScript(()=>{const t0=performance.now();const L=m=>window.__L&&window.__L(Math.round(performance.now()-t0)+' '+m);
   document.addEventListener('DOMContentLoaded',()=>{L('DCL isl-on='+!!document.querySelector('.isl-on'));const ro=new ResizeObserver(()=>L('docH '+document.documentElement.scrollHeight+' sy'+Math.round(scrollY)));ro.observe(document.body)});
   addEventListener('load',()=>L('load isl-on='+!!document.querySelector('.isl-on')+' sy'+Math.round(scrollY)));
   let st=0;addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(()=>L('scrolled-to '+Math.round(scrollY)),50)},{passive:true});
   ['mousedown','mouseup','click'].forEach(ev=>document.addEventListener(ev,e=>L(ev+' '+e.target.tagName+' @'+e.clientY+' sy'+Math.round(scrollY)),true));
  });
  const page=await ctx.newPage();
  if(process.env.FULLSEQ){
   await page.goto(origin+'/tools/science/');await page.locator('#search').fill('比熱');
   await Promise.all([page.waitForURL(origin+'/tools/lab/heat/'),page.locator('.resource:not([hidden]) a.open[href="../lab/heat/"]').first().click()]);
   await page.locator('h1').waitFor({state:'visible'});await page.screenshot({path:'/tmp/y.png',fullPage:true});
   await ctx.request.get(origin+'/tools/science/specific-heat.html');
   await page.goBack();await page.goForward();console.log(label,'seq at',page.url());
  }
  await page.goto(origin+'/ziyuan.html#res-science');console.log(label,'goto done');
  await page.locator('#resource-search').fill('比熱');
  const link=page.locator('#res-science a[href="tools/lab/heat/"]');
  await link.waitFor({state:'visible'});
  await link.scrollIntoViewIfNeeded();
  const info=async(tag)=>console.log(label,tag,JSON.stringify(await link.evaluate(a=>{const r=a.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {sy:scrollY,top:r.top,h:r.height,hit:e&&(e.tagName+'.'+e.className),docH:document.documentElement.scrollHeight}})));
  await info('after-scroll');
  await page.screenshot({path:'/tmp/x.png',fullPage:true});
  await info('after-fullpage');
  await page.waitForTimeout(800);await info('after-800ms');
  const shot=await page.screenshot({type:'jpeg',quality:40});console.log('SHOT',label,shot.toString('base64'));
  try{await Promise.all([page.waitForURL(origin+'/tools/lab/heat/',{timeout:8000}),link.click({timeout:8000})]);console.log(label,'NAV OK');}catch(e){console.log(label,'NAV FAIL',String(e).slice(0,300));}
  console.log(label,'LOG',JSON.stringify(await page.evaluate(()=>window.__log).catch(()=>'gone')));
  await ctx.close();
 }
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
