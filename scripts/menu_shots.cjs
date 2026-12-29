const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out='/tmp/menu';fs.mkdirSync(out,{recursive:true});
const T={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch();
 // 頁首選單：排成一列時電話鈕不能被切掉；收進 ☰ 時打開就看得到百宏英文，而且最後一項還在畫面裡。
 for(const file of ['index.html','wenzhang/adhd-odd.html'])for(const [width,height] of [[390,844],[844,390],[820,1180],[1024,768],[1160,600],[1161,844],[1280,844],[1440,844]]){
  const ctx=await browser.newContext({viewport:{width,height}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),at=file+' '+width+'x'+height;
  await p.goto(base+'/'+file,{waitUntil:'load'});const burger=p.locator('.burger'),first=p.locator('.nav a').first(),call=p.locator('.nav .callbtn');
  assert.equal(await burger.isVisible(),width<=1160,at+': menu button');
  if(width<=1160){assert.equal(await first.isVisible(),false,at+': menu starts closed');await burger.click();}
  assert.equal(await first.innerText(),'百宏英文',at);
  if(width<=1160)await call.scrollIntoViewIfNeeded();   // 很矮的畫面（手機橫放）選單自己可以捲
  const box=await call.boundingBox(),wide=await p.evaluate(()=>document.documentElement.clientWidth);
  assert.ok(box.x>=0&&box.x+box.width<=wide&&box.y+box.height<=height,at+': the whole menu fits '+JSON.stringify(box));
  if(width>1160){const f=await first.boundingBox(),b=await p.locator('.brand').boundingBox();assert.ok(Math.abs(f.y+f.height/2-box.y-box.height/2)<4&&f.x>=b.x+b.width,at+': one row');}
  if(file==='index.html')await p.screenshot({path:path.join(out,'menu-'+width+'.png')});
  assert.match(await first.evaluate(a=>a.href),/^http:\/\/127\.0\.0\.1:\d+\/english\/$/,at);console.log('PASS',at);await ctx.close();
 }
await browser.close();server.close();console.log('ALL PASS')})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
