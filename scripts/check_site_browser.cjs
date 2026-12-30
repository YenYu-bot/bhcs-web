// Public pages and contact behavior. External requests are blocked; no test message is sent.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.SITE_OUTPUT||'site-artifacts');
const files=[...new Set(cp.execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{cwd:root,encoding:'utf8'}).trim().split('\n'))];
const allPages=files.filter(f=>f.endsWith('.html')&&!f.startsWith('scripts/'));
const pages=process.env.SITE_PAGES?process.env.SITE_PAGES.split(','):allPages;
// Analytics ownership and privacy guards (static): the GA loader lives only in assets/site.js and assets/science-events.js,
// and the analytics code never reads form fields or free text into gtag/dataLayer/track.
for(const f of allPages.filter(f=>fs.readFileSync(path.join(root,f),'utf8').includes('assets/site.js'))){const html=fs.readFileSync(path.join(root,f),'utf8');assert.ok(!html.includes('googletagmanager.com')&&!html.includes('G-GHN2GDS2RQ'),f+' must not embed its own GA loader');}
{const src=fs.readFileSync(path.join(root,'assets/site.js'),'utf8');assert.ok(src.includes("'G-GHN2GDS2RQ'"),'site.js owns the GA id');for(const line of src.split('\n'))if(/\b(gtag|track)\s*\(|dataLayer\.push/.test(line))assert.doesNotMatch(line,/家長姓名|聯絡電話|就讀學校|想了解的科目|目前遇到的狀況|trial-message|content|message\.value|form\.elements/,'analytics call must not touch form data: '+line.trim());}
// Legacy tool pages use site.js for privacy-aware GA page views only: no inline loader, no science-events adapter.
const legacyToolPages=['tools/frog-dissection/index.html','tools/vertical.html'];
for(const f of legacyToolPages){const html=fs.readFileSync(path.join(root,f),'utf8');assert.ok(!html.includes('G-GHN2GDS2RQ')&&!html.includes('googletagmanager.com/gtag/js'),f+' must not embed GA');assert.equal((html.match(/assets\/site\.js/g)||[]).length,1,f+' loads site.js exactly once');assert.ok(!html.includes('science-events.js'),f+' must not load science-events.js');}
for(const f of allPages)assert.ok(!fs.readFileSync(path.join(root,f),'utf8').includes('G-GHN2GDS2RQ'),f+' must not contain the GA id; loaders live in assets/site.js and assets/science-events.js');
// Mini-lab keyboard accessibility: labelled name field, native safety buttons with aria-pressed, keyboard-operable SVG stations.
{const mini=fs.readFileSync(path.join(root,'tools/mini-lab/index.html'),'utf8');assert.ok(mini.includes('<label class="sr-only" for="name">'),'mini-lab name field needs a label');assert.equal((mini.match(/<button type="button" class="rule" data-r="[a-z]+" aria-pressed="false">/g)||[]).length,3,'mini-lab safety rules are buttons with aria-pressed');assert.ok(!mini.includes('<div class="rule"'),'mini-lab rules must not be divs');assert.equal((mini.match(/class:'station',role:'button',tabindex:'0','aria-label':/g)||[]).length,2,'mini-lab stations are keyboard buttons');assert.ok(mini.includes('<a class="skip" href="#main">')&&mini.includes('<main id="main" tabindex="-1">'),'mini-lab skip link and main landmark');
 // Experiment keyboard alternatives: one shared drop path for pointer and keyboard, SVG actions bound through one helper, pointer drag kept.
 assert.ok(mini.includes('function completeDrop(')&&mini.includes('function renderDragAlternative(')&&mini.includes('function bindSvgAction('),'mini-lab shared drop path and svg action helper present');
 assert.equal((mini.match(/\.onDrop\(/g)||[]).length,1,'onDrop is called from completeDrop only');assert.ok(!/gg\.onclick/.test(mini),'no click-only SVG groups (toolGrid, hazards, sbtn)');
 assert.equal((mini.match(/bindSvgAction\(gg,/g)||[]).length,4,'toolGrid, both hazard renderers and sbtn use bindSvgAction');
 for(const ev of ['pointerdown','pointermove','pointerup'])assert.ok(mini.includes(`scene.addEventListener('${ev}'`),'pointer drag kept: '+ev);
 assert.ok(mini.includes("'data-item':it.id,'data-label':it.name"),'shelf draggables carry data-label');assert.ok(mini.includes('<div class="say" id="say" tabindex="-1">'),'#say is focusable for keyboard focus handoff');}
const gtagStub=()=>{window.__events=[];window.gtag=function(){window.__events.push([].slice.call(arguments))}};
const eventsOf=p=>p.evaluate(()=>window.__events.filter(e=>e[0]==='event').map(e=>[e[1],e[2]]));
const stopNavigation=p=>p.evaluate(()=>{window.__events.length=0;document.addEventListener('click',e=>e.preventDefault(),true)});
const capture=new Set(['index.html','lianluo.html','ziyuan.html','xuexi-xitong.html','chengguo.html','app.html','guozhong-shuxue.html','guozhong-lihua.html','guozhong-yingwen.html','wenzhang/index.html','wenzhang/duoding.html','wenzhang/chengji-pinxing.html','wenzhang/adhd-odd.html']);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return}try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');const body=fs.readFileSync(f);if(!f.endsWith('.html')){servedAssets.push(path.relative(root,f).split(path.sep).join('/'));res.setHeader('Cache-Control','public, max-age=600');}res.end(body)}catch{res.writeHead(404).end()}});
const servedAssets=[];// network fetches actually served by the test server (memory-cache hits never reach it)
const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function measureLayout(p,width){
 const measure=async()=>{
  await p.evaluate(()=>document.fonts.ready);await settle(p);
  return p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,badImages:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src')),h1:document.querySelectorAll('h1').length}));
 };
 const first=await measure();
 if(width===390&&first.overflow>0&&first.overflow<=2){
  const second=await measure();return {...second,initialOverflow:first.overflow,remeasured:true};
 }
 return first;
}
async function overflowingElements(p){
 return p.evaluate(()=>[...document.querySelectorAll('*')]
  .filter(e=>e.getBoundingClientRect().right>window.innerWidth+1)
  .slice(0,30).map(e=>{
   const rect=e.getBoundingClientRect();
   const selector=e.id?'#'+CSS.escape(e.id):(()=>{
    const parts=[];let node=e;
    while(node&&node.nodeType===1){
     let part=node.localName;
     if(node.classList.length)part+='.'+[...node.classList].slice(0,2).map(CSS.escape).join('.');
     if(node.parentElement){const siblings=[...node.parentElement.children].filter(s=>s.localName===node.localName);if(siblings.length>1)part+=`:nth-of-type(${siblings.indexOf(node)+1})`}
     parts.unshift(part);node=node.parentElement;
    }
    return parts.join(' > ');
   })();
   return{selector,width:Math.round(rect.width*100)/100,right:Math.round(rect.right*100)/100,content:(e.innerText||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,100)};
  }));
}

(async()=>{
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),results=[];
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
  assert.match(await first.evaluate(a=>a.href),/^http:\/\/127\.0\.0\.1:\d+\/english\/$/,at);await ctx.close();
 }
 try{
  // 寬螢幕（1440、1920）：地圖跟著畫面放大，不再縮在中間；網頁字型晚載入讓名牌變寬時，名牌仍不互相蓋住。
  for(const [width,height] of [[1440,900],[1920,1080]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await ctx.addInitScript(gtagStub);
   const p=await ctx.newPage();await p.goto(base+'/ziyuan.html',{waitUntil:'networkidle'});await settle(p);
   const sb=await p.locator('#resource-search').boundingBox(),st=await p.locator('#islands .isl-stage').boundingBox(),band=await p.locator('#islands').evaluate(s=>s.clientWidth);
   assert.ok(sb&&sb.y>=0&&sb.y+sb.height<=height,width+': search box is visible on the first screen');
   assert.ok(st.y+st.height*0.6<=height,width+': most of the map shows on the first screen without scrolling (map top '+Math.round(st.y)+'px)');
   assert.ok(st.width>=Math.min(band,(height-240)*8/3)-2&&Math.abs(st.width/st.height-8/3)<0.02,width+': the 8:3 panorama spans the band ('+Math.round(st.width)+'px)');assert.ok(Math.abs(st.x+st.width/2-band/2)<=2,width+': the panorama is centred');
   assert.ok(st.height<=height-240+1,width+': the whole map fits under the header and the search bar');
   await p.addStyleTag({content:'#islands .isl-pin b,#islands .isl-pin small{letter-spacing:3px}'});
   await p.evaluate(()=>document.fonts.dispatchEvent(new Event('loadingdone')));await settle(p);
   const pins=p.locator('#islands .isl-pin'),bs=[];for(let i=0;i<await pins.count();i++)bs.push(await pins.nth(i).boundingBox());
   for(let i=0;i<bs.length;i++)for(let j=0;j<i;j++){const a=bs[i],b=bs[j];assert.ok(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1,width+': island labels do not overlap after the web font widens them')}
   await p.evaluate(()=>{const bar=document.querySelector('.res-bar'),pinned=(parseFloat(getComputedStyle(bar).top)||0)+bar.getBoundingClientRect().height,isl=document.querySelector('#islands');scrollTo(0,isl.getBoundingClientRect().top+scrollY-pinned)});await settle(p);
   {const bar=await p.locator('.res-bar').boundingBox(),st2=await p.locator('#islands .isl-stage').boundingBox();assert.ok(st2.y>=bar.y+bar.height-1&&st2.y+st2.height<=height+1,width+': the whole map shows at once under the pinned search bar ('+JSON.stringify({bar:Math.round(bar.y+bar.height),top:Math.round(st2.y),bottom:Math.round(st2.y+st2.height)})+')')}
   await p.screenshot({path:path.join(out,width+'-ziyuan-wide.png')});
   // 滑鼠移上國中島：那座島的圖層浮起變亮、名牌一起浮起；移開就恢復。
   {const hot=await p.locator('#islands .isl-hot[data-i="jh"]').boundingBox();await p.mouse.move(hot.x+hot.width/2,hot.y+hot.height/2);await p.waitForTimeout(400);
    const on=await p.evaluate(()=>{const l=document.querySelector('#islands .isl-lift[data-i="jh"]');return{lit:l.classList.contains('lit'),op:getComputedStyle(l).opacity,pin:document.querySelector('#islands .isl-pin[data-i="jh"]').classList.contains('lit'),others:document.querySelectorAll('#islands .isl-lift.lit').length}});
    assert.ok(on.lit&&Number(on.op)>0.95&&on.pin&&on.others===1,width+': hovering an island lifts that island and its label only '+JSON.stringify(on));
    await p.screenshot({path:path.join(out,width+'-ziyuan-hover.png')});
    await p.mouse.move(2,2);await p.waitForTimeout(400);assert.equal(await p.locator('#islands .isl-lift.lit').count(),0,width+': moving away drops the lift');
    await p.locator('#islands .isl-pin[data-i="hs"]').focus();assert.equal(await p.locator('#islands .isl-lift.lit[data-i="hs"]').count(),1,width+': keyboard focus on a label lifts its island');await p.locator('#islands .isl-pin[data-i="hs"]').blur()}
   await ctx.close();
  }
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:width===390?844:800},reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await ctx.addInitScript(gtagStub);
   for(const file of pages){
    const p=await ctx.newPage(),errors=[],httpErrors=[];p.on('pageerror',e=>errors.push(e.message));const requested=[];p.on('request',r=>requested.push(r.url()));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)httpErrors.push(r.status()+' '+r.url())});
    const row={file,width};
    try{
     await p.goto(base+'/'+file,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
     await p.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));
     await p.waitForFunction(()=>[...document.images].every(i=>i.complete),null,{timeout:15000});await settle(p);
     const layout=await measureLayout(p,width);
     Object.assign(row,layout);assert.ok(layout.overflow<=2,'horizontal overflow');assert.deepEqual(layout.badImages,[],'broken images');
     if(file==='tools/science/index.html')assert.equal(layout.h1,1,'one directory h1');
     if(file==='tools/english-grammar-mix.html')await require('./check_english_grammar_mix_browser.cjs')(p,out,width);
     if(file==='donglingying.html'){
      // PR #469: classify the actual winter-camp hero CTA while retaining mid and dock; no request leaves this test.
      await stopNavigation(p);
      await p.locator('.winter-hero a[href*="line.me"]').click();
      assert.deepEqual(await eventsOf(p),[['cta_line',{page_group:'winter_camp',cta_location:'hero'}]]);
      await p.locator('.winter-hero a[href="#camp-details"]').click();
      assert.equal((await eventsOf(p)).length,1,'details anchor is not a conversion');
      await p.locator('.winter-contact a[href*="line.me"]').click();
      await p.locator('.winter-contact a[href^="tel:"]').click();
      const expected=[['cta_line',{page_group:'winter_camp',cta_location:'hero'}],['cta_line',{page_group:'winter_camp',cta_location:'mid'}],['cta_phone',{page_group:'winter_camp',cta_location:'mid'}]];
      if(width===390){await p.locator('.dock a[href^="tel:"]').click();expected.push(['cta_phone',{page_group:'winter_camp',cta_location:'dock'}])}
      assert.deepEqual(await eventsOf(p),expected,'CTA locations and anonymous event payloads');
     }
     if(file==='index.html'){
      assert.equal(await p.locator('.hero').first().locator('.hero-actions a:visible').count(),2);
      assert.equal(await p.locator('.card-more').count(),3);
      if(width===390){await p.locator('.burger').click();assert.equal(await p.locator('.burger').getAttribute('aria-expanded'),'true');await p.keyboard.press('Escape');assert.equal(await p.locator('.burger').getAttribute('aria-expanded'),'false');assert.ok(await p.locator('.burger').evaluate(el=>el===document.activeElement));}

      await stopNavigation(p);await p.locator('.hero .hero-actions a[href*="line.me"]').first().click();await p.locator('.hero .hero-actions a[href*="lianluo.html"]').first().click();if(width===390)await p.locator('.dock a[href^="tel:"]').click();
      const ev=await eventsOf(p);assert.deepEqual(ev[0],['cta_line',{page_group:'home',cta_location:'hero'}]);assert.deepEqual(ev[1],['cta_trial',{page_group:'home',cta_location:'hero'}]);if(width===390)assert.deepEqual(ev[2],['cta_phone',{page_group:'home',cta_location:'dock'}]);assert.equal(ev.length,width===390?3:2,'no extra events');
     }
     if(file==='guozhong-shuxue.html'){await stopNavigation(p);await p.locator('.subject-cta a[href*="lianluo.html"]').click();assert.deepEqual(await eventsOf(p),[['cta_trial',{page_group:'junior_math',cta_location:'mid'}]]);}
     if(await p.locator('script[src*="assets/site.js"]').count())assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'page must not insert a second GA loader when gtag exists');
     if(file==='ziyuan.html'){
      // 島嶼地圖：五個名牌不互相重疊、不超出地圖；進國中島、開數學村清單、Escape 關閉、回到全島。
      // 首載只下載白天的地圖（≤220KB），夜晚圖要切到夜晚才下載。
      {const art=requested.filter(u=>u.includes('/assets/islands/art/'));assert.equal(art.filter(u=>u.includes('-night')).length,0,'no night art on first load: '+art.join(' '));assert.equal(art.length,1,'exactly one map picture on first load: '+art.join(' '));
       await p.locator('#islands .isl-dn').click();await p.waitForFunction(()=>{const i=document.querySelector('#islands .isl-n img,#islands img.isl-n');return i&&i.complete&&i.naturalWidth>0});
       assert.ok(requested.some(u=>u.includes('/assets/islands/art/map-')&&u.includes('-night.webp')),'switching to night loads the night map');
       await p.locator('#islands .isl-dn').click();await settle(p);}
      // 首屏：搜尋框在地圖上方、一打開就看得到；地圖高度不超過桌機畫面高度-240px、手機 62vh；捲過地圖時搜尋列仍固定在上方。
      {const vh=p.viewportSize().height;const sb=await p.locator('#resource-search').boundingBox(),st=await p.locator('#islands .isl-stage').boundingBox();
       assert.ok(sb&&sb.y>=0&&sb.y+sb.height<=vh,'search box is visible on the first screen');assert.ok(sb.y<st.y,'search box sits above the map');
       assert.ok(st.height<=(width<=600?0.62*vh:vh-240)+1,'map height stays within the first-screen limit');
       await p.evaluate(()=>{const s=document.querySelector('#islands .isl-stage');scrollTo(0,s.getBoundingClientRect().bottom+scrollY-200)});await settle(p);
       const bar=await p.locator('.res-bar').boundingBox();assert.ok(bar&&bar.y>=-1&&bar.y<120,'search bar stays pinned while scrolling past the map');
       await p.evaluate(()=>scrollTo(0,0));await settle(p);}
      const islPins=p.locator('#islands .isl-pin');assert.equal(await islPins.count(),5,'four islands and the dock');
      if(width<=600)assert.equal(await p.locator('#islands .isl-lift').count(),0,width+': the phone map has no hover lift layers');
      const boxes=async()=>{const st=await p.locator('#islands .isl-stage').boundingBox();const bs=[];for(let i=0;i<await islPins.count();i++)bs.push(await islPins.nth(i).boundingBox());return{st,bs}};
      {const{st,bs}=await boxes();for(const b of bs)assert.ok(b.x>=st.x-1&&b.x+b.width<=st.x+st.width+1&&b.y>=st.y-1&&b.y+b.height<=st.y+st.height+1,'island label stays inside the map');
       for(let i=0;i<bs.length;i++)for(let j=0;j<i;j++){const a=bs[i],b=bs[j];assert.ok(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1,'island labels do not overlap')}}
      await p.locator('#islands').screenshot({path:path.join(out,width+'-ziyuan-islands.png')});
      // 手機名牌保留 12px 科目副標；375px 寬也不互相重疊、不超出地圖。
      if(width===390){assert.deepEqual(await islPins.evaluateAll(ps=>ps.map(b=>{const s=b.querySelector('small');return s&&getComputedStyle(s).display!=='none'?parseFloat(getComputedStyle(s).fontSize):0})),[12,12,12,12,12],'every phone label keeps a 12px subject line, the bottom 國小島 label too');
       await p.setViewportSize({width:375,height:812});await p.waitForTimeout(150);await settle(p);
       const{st,bs}=await boxes();for(const b of bs)assert.ok(b.x>=st.x-1&&b.x+b.width<=st.x+st.width+1&&b.y>=st.y-1&&b.y+b.height<=st.y+st.height+1,'375px: island label stays inside the map');
       for(let i=0;i<bs.length;i++)for(let j=0;j<i;j++){const a=bs[i],b=bs[j];assert.ok(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1,'375px: island labels do not overlap')}
       await p.locator('#islands').screenshot({path:path.join(out,'375-ziyuan-islands.png')});
       await p.setViewportSize({width:390,height:844});await p.waitForTimeout(150);await settle(p);}
      await p.locator('#islands .isl-pin[data-i="jh"]').click();await settle(p);
      assert.deepEqual((await eventsOf(p)).filter(e=>e[0]==='island_open'),[['island_open',{page_group:'resources',island:'jh'}]],'GA4 island_open sends only fixed codes');
      assert.equal(await islPins.count(),5,'five subject areas on 國中島');
      await p.waitForFunction(()=>[...document.querySelectorAll('#islands img')].every(i=>i.complete));await settle(p);
      await p.locator('#islands').screenshot({path:path.join(out,width+'-ziyuan-island-jh.png')});
      await islPins.first().click();await settle(p);
      assert.ok(await p.locator('.isl-panel').isVisible(),'subject list opens');assert.equal(await p.locator('.isl-panel .isl-pb li a').count(),59,'59 junior-high math entries');
      await p.screenshot({path:path.join(out,width+'-ziyuan-island-panel.png')});
      assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden','page behind the list does not scroll');
      for(let i=0;i<70;i++)await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('.isl-panel')),'Tab stays inside the open list');
      await p.keyboard.press('Escape');await p.locator('.isl-panel').waitFor({state:'detached'});assert.equal(new URL(p.url()).hash,'#isl-jh','Escape closes the list and stays on the island');
      assert.notEqual(await p.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden','page scrolls again');
      await islPins.first().click();await p.locator('.isl-panel').waitFor();await p.goBack();await p.locator('.isl-panel').waitFor({state:'detached'});
      assert.equal(new URL(p.url()).hash,'#isl-jh','browser back closes the list before leaving the island');assert.equal(await islPins.count(),5);
      await p.locator('#islands .isl-back').click();await settle(p);assert.equal(await islPins.count(),5);assert.equal(new URL(p.url()).hash,'','back to the whole map');
      await p.evaluate(()=>scrollTo(0,0));await settle(p);
      const filters=p.getByRole('button',{name:'篩選',exact:true});
      await filters.click();
      assert.equal(await filters.getAttribute('aria-expanded'),'true');
      const clipped=await p.locator('.res-stages').evaluate(el=>el.scrollWidth>el.clientWidth+1);assert.equal(clipped,false,'all stage choices fit');
      await p.locator('.res-stages [data-val="升學"]').click();assert.ok(await p.locator('#res-exam').isVisible());assert.equal(await p.locator('#res-hs-math').isVisible(),false);
      await p.locator('.res-stages [data-val="全部"]').click();await p.locator('#resource-search').fill('透鏡');assert.ok(await p.locator('#res-science').isVisible());
      await p.locator('#resource-search').fill('不存在的教材測試');assert.match(await p.locator('#resource-filter-status').textContent(),/找不到/);
      await p.locator('#resource-search').fill('');
      const grade=p.getByRole('combobox',{name:'年級',includeHidden:true}),subject=p.getByRole('combobox',{name:'科目',includeHidden:true});
      const shortcuts=p.locator('#resource-science-shortcuts');
      assert.ok(await shortcuts.isVisible(),'default directory keeps science shortcuts');
      assert.equal(await p.getByRole('combobox',{name:'版本',exact:true}).count(),0,'no misleading publisher filter');
      await grade.selectOption('g7');await subject.selectOption('數學');
      assert.ok(await p.locator('#res-jh-math a[href*="/g7-drills"]:visible').count(),'math resources for the chosen grade remain available');
      assert.equal(await p.locator('#res-jh-math a[href*="/g8-drills"]:visible').count(),0,'grade excludes grade 8');
      assert.equal(await shortcuts.isVisible(),false,'unfiltered shortcuts are outside the filtered results');
      await subject.selectOption('自然');
      const pk=p.locator('#res-pk a[href="game/"]');
      assert.ok(await pk.isVisible(),'cross-grade PK serves grade 7 science');
      assert.ok(await p.locator('#res-chinese a[href="tools/chinese-game.html"]').isHidden(),'science excludes the Chinese game');
      assert.ok(await p.locator('#res-science .science-category a:visible').count(),'grade 7 includes shared junior-high science');
      assert.equal(await shortcuts.isVisible(),false,'filtered results do not show unrelated shortcuts');
      await grade.selectOption('g10');
      assert.match(await p.locator('#resource-filter-status').textContent(),/找不到/);
      assert.equal(await pk.isVisible(),false,'PK does not serve high school');
      assert.equal(await shortcuts.isVisible(),false,'empty results do not show unrelated shortcuts');
      await grade.selectOption('all');await subject.selectOption('英文');
      const vocab=p.locator('#res-english a[href="tools/english-vocab.html"]');
      assert.ok(await vocab.isVisible(),'vocabulary workbook remains visible when filtering English');
      assert.match(await vocab.textContent(),/在「範圍」選課本版本/);
      const workbook=await ctx.newPage();
      try{
       await workbook.goto(await vocab.evaluate(a=>a.href),{waitUntil:'load'});
       const books=workbook.getByRole('combobox',{name:'範圍'});
       for(const publisher of ['翰林','康軒','南一'])
        assert.ok(await books.locator('option').filter({hasText:publisher}).count(),publisher+' appears in the workbook scope');
      }finally{await workbook.close()}
      await subject.selectOption('all');
      assert.ok(await shortcuts.isVisible(),'reset restores the directory shortcut');
      const field=p.locator('#resource-search');
      const status=p.locator('#resource-filter-status');
      await grade.selectOption('g3');await subject.selectOption('自然');
      assert.ok(await p.locator('#res-elem-science a[href="tools/mini-lab/"]').isVisible());
      await grade.selectOption('g7');await subject.selectOption('國文');
      assert.ok(await p.locator('#res-chinese a[href^="tools/chinese.html"]:visible').count());
      await subject.selectOption('英文');await p.locator('.res-types [data-val="print"]').click();await field.fill('現在簡單式');
      assert.ok(await p.locator('#res-english a[href="tools/english-grammar.html?topic=simple"]').isVisible());
      await p.getByRole('button',{name:'清除全部',exact:true}).click();
      assert.equal(await grade.inputValue(),'all');assert.equal(await subject.inputValue(),'all');assert.equal(await field.inputValue(),'');
      assert.equal(await filters.getAttribute('aria-expanded'),'false');
      await field.fill('自然實驗');assert.ok(await shortcuts.isVisible());assert.doesNotMatch(await status.textContent(),/找不到/);
      await field.fill('三視圖');await field.blur();
      const entry=p.locator('#res-jh-math a[href$="?topic=views"]');
      await entry.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));await settle(p);
      const beforeBack=await p.evaluate(()=>scrollY);
      // Register navigation before clicking: the URL can still be the directory
      // when Chromium resolves a pointer click before committing the new document.
      const expectedViews=new URL(await entry.getAttribute('href'),p.url());
      assert.equal(expectedViews.searchParams.get('topic'),'views');
      await Promise.all([p.waitForURL(expectedViews.href,{waitUntil:'domcontentloaded'}),entry.click()]);
      assert.equal(new URL(p.url()).pathname,expectedViews.pathname);
      assert.equal(new URL(p.url()).searchParams.get('topic'),'views');
      await p.goBack();await settle(p);assert.equal(await field.inputValue(),'三視圖');assert.ok(await entry.isVisible());
      const afterBack=await p.evaluate(()=>scrollY);
      assert.ok(Math.abs(afterBack-beforeBack)<90,'return restores the result position: '+beforeBack+' → '+afterBack);
      await field.fill('分數');await field.blur();await p.evaluate(()=>scrollTo(0,650));await settle(p);
      if(width===390){
       assert.ok((await p.locator('.res-bar').boundingBox()).height<110,'compact sticky search on phone');
       assert.ok(await status.isVisible(),'result count remains visible while scrolling');
       await filters.click();assert.ok(await p.locator('.res-types').isVisible(),'filter controls are reachable from a scrolled list');
       await grade.focus();await p.keyboard.press('Escape');assert.equal(await filters.getAttribute('aria-expanded'),'false');
      }
      await field.fill('');await field.blur();await p.evaluate(()=>scrollTo(0,0));
     }
     if(/^guozhong-(shuxue|lihua|yingwen)\.html$/.test(file)){assert.doesNotMatch(await p.locator('main').innerText(),/八成不是不會算|有一半是數學的問題|兩週後剩不到三成|真正的原因只有那一個單元/,'unsupported claims removed');assert.equal(await p.locator('.subject-jump a').count(),4,'subject jump nav');}
     if(file==='app.html'){const text=await p.locator('main').innerText();assert.match(await p.locator('#auto').textContent(),/選擇/,'desktop detect note');assert.equal(await p.locator('a[href^="https://apps.apple.com/"]').count(),1,'App Store link');assert.equal(await p.locator('a[href^="https://play.google.com/"]').count(),1,'Google Play link');assert.doesNotMatch(text,/QR code|認明開發者|開發者為百宏/,'no stale store claims');}
     if(file.startsWith('wenzhang/')){assert.equal(await p.locator('.masthead .brand img').count(),1);assert.equal(await p.locator('main#main').count(),1);assert.equal(await p.locator('.foot a[href="tel:+886422320448"]').count(),1);assert.equal(await p.locator('.dock').isVisible(),width===390);}
     if(capture.has(file)){await p.evaluate(()=>scrollTo(0,0));await settle(p);await p.screenshot({path:path.join(out,width+'-'+file.replaceAll('/','-')+'.png')});}
     if(width===390&&await p.locator('.foot .legal').count()){
      await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await settle(p);
      const gap=await p.locator('.foot').evaluate(el=>document.documentElement.scrollHeight-(el.getBoundingClientRect().bottom+scrollY));assert.ok(gap<=2,'no white gap below footer');
      assert.match(await p.locator('.foot .legal').textContent(),/週二 13:30 起/);
      if(capture.has(file))await p.screenshot({path:path.join(out,width+'-'+file.replaceAll('/','-')+'-footer.png')});
     }
     assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);row.pass=true;
    }catch(e){row.pass=false;row.error=e.message;row.errors=errors;row.httpErrors=httpErrors;if(e.message==='horizontal overflow')row.overflowElements=await overflowingElements(p).catch(()=>[]);await p.screenshot({path:path.join(out,width+'-'+file.replaceAll('/','-')+'-failure.png')}).catch(()=>{})}
    results.push(row);await p.close();
   }
   await ctx.close();
  }
  for(const [label,userAgent,expected] of [['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',/App Store/],['Android','Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',/Google Play/]]){
   const ctx=await browser.newContext({viewport:{width:390,height:844},userAgent});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await ctx.newPage(),errors=[],row={flow:'app detect',userAgent:label};p.on('pageerror',e=>errors.push(e.message));
   try{await p.goto(base+'/app.html?noga=1',{waitUntil:'domcontentloaded'});assert.match(await p.locator('#auto').textContent(),expected,label+' detect note');assert.deepEqual(errors,[]);row.pass=true}
   catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();
  }
  // 關掉 JavaScript：島嶼地圖不出現，改顯示逐科的文字入口，每一個都連到頁面上的科目區。
  {const ctx=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),row={flow:'resources without JavaScript'};
   try{await p.goto(base+'/ziyuan.html',{waitUntil:'load'});assert.equal(await p.locator('#islands .isl-stage').isVisible(),false,'no map without JavaScript');
    const hrefs=await p.locator('#islands .isl-links a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));const ids=await p.locator('.res-sec').evaluateAll(ss=>ss.map(s=>'#'+s.id));
    for(const id of ids)assert.ok(hrefs.includes(id),'text entrance to '+id);for(const h of hrefs)assert.ok(ids.includes(h),h+' points at a subject section');
    assert.ok(await p.locator('#islands .isl-links').isVisible());for(const h of hrefs)assert.equal(await p.locator(h).count(),1,h+' exists on the page');row.pass=true}catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();}
  {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),row={flow:'analytics loader'};
   try{await p.goto(base+'/index.html',{waitUntil:'networkidle'});assert.equal(await p.locator('script[src*="googletagmanager.com/gtag/js?id=G-GHN2GDS2RQ"]').count(),1,'single GA loader');assert.ok(await p.evaluate(()=>window.dataLayer.some(a=>a[0]==='config'&&a[1]==='G-GHN2GDS2RQ')),'config pushed');row.pass=true}catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();}
  {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),row={flow:'analytics opt-out noga'};
   try{await p.goto(base+'/index.html?noga=1',{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag),'undefined','noga: no gtag');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'noga: no loader');
    await p.goto(base+'/index.html',{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag+'|'+localStorage.getItem('bhcs_noga')),'undefined|1','exclusion persists');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'still no loader');row.pass=true}catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();}
  {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await ctx.addInitScript(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true,configurable:true})});const p=await ctx.newPage(),row={flow:'analytics opt-out gpc'};
   try{await p.goto(base+'/lianluo.html',{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag),'undefined','gpc: no gtag');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'gpc: no loader');await p.locator('#pname').fill('x');assert.equal(await p.evaluate(()=>(window.dataLayer||[]).length),0,'gpc: no events');row.pass=true}catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();}
  for(const [file,smoke] of [
   ['tools/vertical.html',async p=>{await p.locator('#gen').click();assert.ok(await p.locator('#out').evaluate(el=>el.children.length>0||el.textContent.trim().length>0),'vertical generates problems');}]
  ]){
   const row={flow:'legacy tool analytics',file};
   try{
    {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/net::ERR_FAILED|Failed to load resource/.test(m.text()))errors.push(m.text())});
     await p.goto(base+'/'+file,{waitUntil:'networkidle'});assert.equal(await p.locator('script[src*="googletagmanager.com/gtag/js?id=G-GHN2GDS2RQ"]').count(),1,'single GA loader');assert.ok(await p.evaluate(()=>typeof window.gtag==='function'&&window.dataLayer.some(a=>a[0]==='config'&&a[1]==='G-GHN2GDS2RQ')),'config pushed');
     await smoke(p);assert.deepEqual(errors,[],'tool runs without errors');await ctx.close();}
    {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage();
     await p.goto(base+'/'+file+'?noga=1',{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag+'|'+localStorage.getItem('bhcs_noga')),'undefined|1','noga stored, no gtag');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'noga: no loader');
     await p.goto(base+'/'+file,{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag),'undefined','exclusion persists');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'still no loader');await ctx.close();}
    {const ctx=await browser.newContext({viewport:{width:1280,height:800}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await ctx.addInitScript(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true,configurable:true})});const p=await ctx.newPage();
     await p.goto(base+'/'+file,{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>typeof window.gtag),'undefined','gpc: no gtag');assert.equal(await p.locator('script[src*="googletagmanager"]').count(),0,'gpc: no loader');await ctx.close();}
    row.pass=true;
   }catch(e){row.pass=false;row.error=e.message}
   results.push(row);
  }
  for(const width of [390,1280]){
   const row={flow:'mini-lab keyboard accessibility',width};
   const ctx=await browser.newContext({viewport:{width,height:width<700?844:900}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/net::ERR_FAILED|Failed to load resource/.test(m.text()))errors.push(m.text())});
   const active=()=>p.evaluate(()=>({tag:document.activeElement.tagName,id:document.activeElement.id,cls:document.activeElement.getAttribute('class')||'',text:(document.activeElement.textContent||'').trim(),label:document.activeElement.getAttribute('aria-label')}));
   const tabToStation=async()=>{for(let i=0;i<12;i++){await p.keyboard.press('Tab');const a=await active();if(/\bstation\b/.test(a.cls))return a;}throw new Error('no station reachable by Tab')};
   try{
    await p.goto(base+'/tools/mini-lab/',{waitUntil:'networkidle'});await settle(p);
    assert.equal(await p.locator('h1').count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,'no overflow');
    // A: accessible name
    assert.equal(await p.getByLabel('你的名字').count(),1,'name field labelled');assert.equal(await p.locator('#name').getAttribute('placeholder'),'輸入你的名字');
    // B: skip link is first in tab order and focuses main
    await p.keyboard.press('Tab');assert.deepEqual((await active()).text,'跳到主要內容','skip link first');await p.keyboard.press('Enter');await settle(p);assert.equal(await p.evaluate(()=>location.hash),'#main');assert.equal((await active()).id,'main','main landmark focused');
    // C: safety rules by keyboard
    await p.locator('#name').focus();await p.keyboard.type('鍵盤測試');const rules=p.locator('.rule');assert.equal(await rules.count(),3);
    for(const [i,key] of [[0,'Space'],[1,'Enter'],[2,'Space']]){assert.equal(await rules.nth(i).getAttribute('aria-pressed'),'false');await rules.nth(i).focus();await p.keyboard.press(key);assert.equal(await rules.nth(i).getAttribute('aria-pressed'),'true','rule '+i+' pressed via '+key);assert.ok(await rules.nth(i).evaluate(el=>el.classList.contains('on')&&el.tagName==='BUTTON'));}
    assert.equal(await p.locator('#enter').isDisabled(),false,'enter enabled after three rules');
    // D: enter the lab by keyboard; stations are keyboard buttons
    await p.locator('#enter').focus();await p.keyboard.press('Enter');await settle(p);assert.ok(await p.locator('#lab.screen.active').count()===1,'lab shown');
    const stations=await p.evaluate(()=>[...document.querySelectorAll('#room .station')].map(s=>({role:s.getAttribute('role'),tab:s.getAttribute('tabindex'),label:s.getAttribute('aria-label'),hit:!!s.querySelector('.station-hit')})));const expected=await p.evaluate(()=>EXPERIMENTS.length+1);
    assert.equal(stations.length,expected,'experiments plus advanced door');assert.ok(stations.every(s=>s.role==='button'&&s.tab==='0'&&s.label&&s.hit),'station semantics');assert.ok(stations.some(s=>s.label==='進階教室'),'advanced door labelled');
    // E: Tab reaches a station with a visible focus ring; Enter opens it
    const focused=await tabToStation();assert.ok(await p.evaluate(()=>{const s=document.activeElement;return s.matches(':focus-visible')&&getComputedStyle(s.querySelector('.station-hit')).strokeWidth==='5px'}),'station focus ring visible');
    await p.keyboard.press('Enter');await settle(p);assert.equal(await p.locator('#expScreen.screen.active').count(),1,'Enter opens experiment');assert.equal(await p.locator('#expTitle').textContent(),focused.label,'experiment title matches station');
    await p.locator('#quitExp').click();await settle(p);assert.equal(await p.locator('#lab.screen.active').count(),1);
    await tabToStation();await p.keyboard.press('Space');await settle(p);assert.equal(await p.locator('#expScreen.screen.active').count(),1,'Space opens experiment');
    // F: pointer regression on a fresh load
    await p.evaluate(()=>localStorage.removeItem('minilab'));await p.goto(base+'/tools/mini-lab/',{waitUntil:'networkidle'});await settle(p);
    for(let i=0;i<3;i++)await p.locator('.rule').nth(i).click();assert.deepEqual(await p.locator('.rule').evaluateAll(els=>els.map(e=>e.getAttribute('aria-pressed'))),['true','true','true'],'pointer toggles rules');await p.locator('#name').fill('滑鼠測試');await p.locator('#enter').click();await settle(p);
    await p.locator('#room .station').first().click();await settle(p);assert.equal(await p.locator('#expScreen.screen.active').count(),1,'click opens experiment');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,'no overflow in experiment');assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();
  }
  for(const width of [390,1280]){
   const row={flow:'mini-lab experiment keyboard alternatives',width};
   const ctx=await browser.newContext({viewport:{width,height:width<700?844:900}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await ctx.addInitScript(()=>{try{localStorage.setItem('minilab',JSON.stringify({name:'鍵盤測試',pts:0,badges:{safety:true},notes:[]}))}catch{}});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/net::ERR_FAILED|Failed to load resource/.test(m.text()))errors.push(m.text())});
   const open=(id,n)=>p.evaluate(([id,n])=>{startExp(EXPERIMENTS.find(e=>e.id===id));while(si<n)advance();return si},[id,n]).then(()=>settle(p));
   const state=()=>p.evaluate(()=>({si,st:JSON.parse(JSON.stringify(st)),pts:P.pts,say:document.getElementById('say').textContent,sayCls:document.getElementById('say').className}));
   const active=()=>p.evaluate(()=>({tag:document.activeElement.tagName,id:document.activeElement.id,cls:document.activeElement.getAttribute('class')||'',alt:document.activeElement.dataset?document.activeElement.dataset.alt:undefined,label:document.activeElement.getAttribute('aria-label')}));
   const noOverflow=async msg=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,msg);
   const tabToSvgAction=async()=>{await p.evaluate(()=>document.querySelector('.skip').focus());for(let i=0;i<12;i++){await p.keyboard.press('Tab');const a=await active();if(/\bsvg-action\b/.test(a.cls))return a;}throw new Error('no svg-action reachable by Tab')};
   const focusRing=()=>p.evaluate(()=>{const n=document.activeElement;const h=n.querySelector('.svg-action-hit');const t=document.createElement('i');t.style.color='var(--accent)';document.body.appendChild(t);const accent=getComputedStyle(t).color;t.remove();return n.matches(':focus-visible')&&!!h&&getComputedStyle(h).strokeWidth==='5px'&&getComputedStyle(h).stroke===accent});
   const altButtons=()=>p.evaluate(()=>[...document.querySelectorAll('#opts .drag-alt button[data-alt]')].map(b=>({alt:b.dataset.alt,text:b.textContent})));
   const sceneItems=()=>p.evaluate(()=>[...document.querySelectorAll('#scene [data-item]')].map(n=>({alt:n.dataset.item,text:`放入「${n.dataset.label}」`})));
   const keyDrop=async(alt,key)=>{await p.locator(`#opts [data-alt="${alt}"]`).focus();await p.keyboard.press(key);await settle(p);};
   const svgCenter=sel=>p.locator(sel).first().boundingBox().then(b=>({x:b.x+b.width/2,y:b.y+b.height/2}));
   const zoneCenter=()=>p.evaluate(()=>{const z=step().zone,q=scene.createSVGPoint();q.x=z.x+z.w/2;q.y=z.y+z.h/2;const c=q.matrixTransform(scene.getScreenCTM());return {x:c.x,y:c.y}});
   const dragItem=async item=>{const from=await svgCenter(`#scene [data-item="${item}"]`),to=await zoneCenter();await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps:3});await p.mouse.move(to.x,to.y,{steps:3});const over=await p.locator('#scene .zone.over').count();await p.mouse.up();await settle(p);return over};
   try{
    await p.goto(base+'/tools/mini-lab/',{waitUntil:'networkidle'});await settle(p);assert.equal(await p.locator('#lab.screen.active').count(),1,'saved name opens the lab');
    // A: generic single-zone drag (water, ordered layers) by keyboard only
    await open('water',2);let s0=await state();assert.equal(s0.si,2);assert.deepEqual(s0.st.layers,[]);
    assert.equal(await p.locator('#opts .drag-alt[role="group"][aria-label="拖曳替代操作"]').count(),1,'drag alternative panel present');assert.match(await p.locator('#opts .drag-alt p').textContent(),/不方便拖曳/);
    assert.deepEqual(await altButtons(),await sceneItems(),'panel mirrors the draggables in the scene');assert.equal((await altButtons()).length,4);await noOverflow('no overflow with drag panel');
    await keyDrop('gravel','Enter');let s1=await state();assert.deepEqual(s1.st.layers,[],'wrong order does not advance state');assert.equal(s1.pts,s0.pts,'wrong drop scores nothing');assert.match(s1.say,/現在還不能放碎石，先放棉花/);assert.match(s1.sayCls,/flash-no/);
    assert.equal((await active()).alt,'gravel','focus stays on the attempted item after the panel rebuilds');
    const order=['cotton','charcoal','sand','gravel'],names={cotton:'棉花',charcoal:'活性碳',sand:'細沙',gravel:'碎石'};
    for(const [i,item] of order.entries()){await keyDrop(item,i%2?'Space':'Enter');const s=await state();assert.deepEqual(s.st.layers,order.slice(0,i+1),'layer '+item);assert.equal(s.pts,s0.pts+10*(i+1),'score after '+item);assert.match(s.say,new RegExp('✔ 放好'+names[item]));assert.match(s.sayCls,/flash-ok/);
     if(i<3){const a=await active();assert.ok(a.alt&&a.tag==='BUTTON','focus moves to a remaining drag-alt button');}else assert.equal((await active()).id,'say','focus handed to the dialogue when the step completes');}
    await p.waitForTimeout(1400);assert.equal((await state()).si,3,'completed drag step auto-advances');const keyboardScore=(await state()).pts-s0.pts;assert.equal(keyboardScore,40);
    // B: single-item drag (photo lamp)
    await open('photo',1);assert.deepEqual((await altButtons()).map(b=>b.alt),['lamp','stone']);await keyDrop('stone','Enter');let sb=await state();assert.equal(sb.st.lamp,false);assert.match(sb.say,/要拖的是檯燈/);
    await keyDrop('lamp','Space');sb=await state();assert.equal(sb.st.lamp,true);assert.equal(sb.st.dist,'mid');assert.match(sb.say,/燈亮了/);await p.waitForTimeout(1400);assert.equal((await state()).si,2,'lamp step advances');
    // C: tool matching alternative (names vs. use descriptions, no tool names in targets)
    await open('tools',3);assert.equal(await p.locator('#opts .drag-alt #altName').count(),1);assert.equal(await p.locator('#opts .drag-alt #altTarget').count(),1);assert.equal(await p.locator('#opts .drag-alt label[for="altName"]').count(),1);assert.equal(await p.locator('#opts .drag-alt label[for="altTarget"]').count(),1);
    const opts=await p.evaluate(()=>({names:[...altName.options].filter(o=>o.value).map(o=>[o.value,o.text]),targets:[...altTarget.options].filter(o=>o.value).map(o=>[o.value,o.text]),tools:TOOLS.map(t=>[t.id,t.name,t.use.split('。')[0]])}));
    assert.equal(opts.names.length,15);assert.equal(opts.targets.length,15);assert.deepEqual(opts.names,opts.tools.map(t=>[t[0],t[1]]),'name options are the tool names');assert.deepEqual(opts.targets,opts.tools.map(t=>[t[0],t[2]]),'target options are the use descriptions');
    assert.ok(opts.targets.every(([,text])=>!opts.tools.some(t=>t[1]===text)),'target text never equals a tool name');assert.equal(await p.locator('#altMatch').isDisabled(),true,'match disabled until both chosen');await noOverflow('no overflow with match panel');
    await p.selectOption('#altName','beaker');await p.selectOption('#altTarget','tube');assert.equal(await p.locator('#altMatch').isDisabled(),false);const c0=await state();
    await p.locator('#altMatch').focus();await p.keyboard.press('Enter');await settle(p);let sc=await state();assert.deepEqual(sc.st.matched,[],'wrong target does not match');assert.equal(sc.pts,c0.pts);assert.match(sc.say,/那是試管，再找找/);
    assert.equal(await p.locator('#altName').inputValue(),'beaker','name selection kept after a wrong match');assert.equal(await p.locator('#altTarget').inputValue(),'tube','target selection kept after a wrong match');
    await p.selectOption('#altTarget','beaker');await p.locator('#altMatch').focus();await p.keyboard.press('Space');await settle(p);sc=await state();assert.deepEqual(sc.st.matched,['beaker'],'correct target matches');assert.equal(sc.pts,c0.pts+10);assert.match(sc.say,/燒杯配對成功/);
    assert.equal(await p.evaluate(()=>[...altName.options].filter(o=>o.value).length),14,'matched name removed');assert.equal(await p.evaluate(()=>[...altTarget.options].filter(o=>o.value).length),14,'matched target removed');assert.equal((await active()).id,'altName','focus returns to the panel');
    // D: toolGrid cards are keyboard buttons
    await open('tools',0);const cards=await p.evaluate(()=>[...document.querySelectorAll('#scene .svg-action')].map(n=>({role:n.getAttribute('role'),tab:n.getAttribute('tabindex'),label:n.getAttribute('aria-label'),hit:!!n.querySelector('.svg-action-hit')})));
    assert.equal(cards.length,15);assert.ok(cards.every((c,i)=>c.role==='button'&&c.tab==='0'&&c.hit&&c.label.startsWith(opts.tools[i][1]+'：')),'tool card semantics');
    const first=await tabToSvgAction();assert.ok(await focusRing(),'tool card focus ring visible');await p.keyboard.press('Enter');await settle(p);let sd=await state();assert.equal(sd.st.seen.length,1);assert.equal(sd.st.sel,'beaker');assert.match(sd.say,/燒杯/);
    assert.equal((await active()).label,first.label,'focus restored to the same card after redraw');await p.keyboard.press('Tab');await p.keyboard.press('Space');await settle(p);sd=await state();assert.equal(sd.st.seen.length,2);assert.equal(sd.st.sel,'tube');
    // E: safety hazards
    await open('rules',1);const haz=await p.evaluate(()=>[...document.querySelectorAll('#scene .svg-action')].map(n=>n.getAttribute('aria-label')));assert.equal(haz.length,6);assert.ok(haz.every(l=>l.startsWith('危險行為：')),'hazard labels');
    const h0=await state();await tabToSvgAction();assert.ok(await focusRing(),'hazard focus ring visible');await p.keyboard.press('Enter');await settle(p);const se=await state();assert.equal(se.st.found.length,1);assert.equal(se.pts,h0.pts+10);assert.match(se.say,/還有 5 個/);
    assert.equal(await p.locator('#scene .svg-action').count(),5,'found hazard no longer interactive');assert.match((await active()).cls,/svg-action/,'focus moves to a remaining hazard');
    // F: sbtn scene buttons
    await open('photo',2);await p.evaluate(()=>{st.lamp=true;st.dist='mid';draw()});const labels=await p.evaluate(()=>[...document.querySelectorAll('#scene .svg-action')].map(n=>n.getAttribute('aria-label')));assert.deepEqual(labels,['拉近','中等','拉遠']);
    await tabToSvgAction();assert.equal((await active()).label,'拉近');assert.ok(await focusRing(),'scene button focus ring');await p.keyboard.press('Space');await settle(p);assert.equal(await p.evaluate(()=>st.dist),'near');assert.equal((await active()).label,'拉近','focus restored after redraw');
    await open('solar',1);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#scene .svg-action')].map(n=>n.getAttribute('aria-label'))),['0°','20°','45°','70°','90°']);
    // G: pointer regression and score parity on the same water step
    await open('water',2);const g0=await state();const overWrong=await dragItem('gravel');assert.equal(overWrong,1,'zone highlights while dragging');let sg=await state();assert.deepEqual(sg.st.layers,[]);assert.equal(sg.pts,g0.pts);assert.match(sg.say,/先放棉花/);
    assert.ok(await p.evaluate(()=>!!document.querySelector('#scene [data-item="gravel"] animateTransform')),'wrong drop bounces back');
    for(const [i,item] of order.entries()){await dragItem(item);sg=await state();assert.deepEqual(sg.st.layers,order.slice(0,i+1));assert.equal(sg.pts,g0.pts+10*(i+1));if(i===0)assert.ok(await p.evaluate(()=>document.querySelectorAll('#fx *').length>0),'correct drop plays fx');}
    assert.equal(sg.pts-g0.pts,keyboardScore,'pointer and keyboard paths score the same');await p.waitForTimeout(1400);assert.equal((await state()).si,3);
    await open('tools',0);await p.locator('#scene .svg-action').nth(2).click();await settle(p);assert.equal(await p.evaluate(()=>st.sel),'flask','mouse click still selects a tool card');
    await open('photo',2);await p.locator('#scene .svg-action[aria-label="拉遠"]').click();await settle(p);assert.equal(await p.evaluate(()=>st.dist),'far','mouse click still drives scene buttons');
    // H: safe drinking-water feedback, indicator colours and saved notebook wording.
    await open('water',4);assert.match((await state()).say,/實驗用水不要喝/);
    await p.locator('#nextStep').click();const w0=await state();
    await p.getByRole('button',{name:'只要煮沸，就一定能喝',exact:true}).click();
    let sw=await state();assert.equal(sw.pts,w0.pts);assert.match(sw.say,/煮沸不能去除有害化學物/);
    await p.locator('#nextStep').waitFor();
    await open('water',5);await p.getByRole('button',{name:'只知道水變清了，實驗用水不能喝',exact:true}).click();
    sw=await state();assert.equal(sw.pts,w0.pts+10);assert.match(sw.say,/答對了/);await p.locator('#nextStep').waitFor();
    await open('cabbage',4);assert.match((await state()).say,/白醋和小蘇打水/);
    const c4=await state();await p.getByRole('button',{name:'白醋變紅色系，小蘇打水變藍綠色系',exact:true}).click();
    const sc4=await state();assert.equal(sc4.pts,c4.pts+10);assert.match(sc4.say,/小蘇打水是鹼性的/);assert.doesNotMatch(sc4.say,/蚊子|止癢/);
    await p.locator('#nextStep').waitFor();
    const legacy='過濾：大顆粒先被碎石、細沙攔下來，活性碳再吸附顏色和味道；但過濾過的水還不能直接喝，要煮沸消毒。';
    await p.evaluate(legacy=>{P.notes.push(legacy,EXP_WATER.note,'原有的其他筆記');save();},legacy);
    const beforeNotebook=await p.evaluate(()=>localStorage.getItem('minilab'));
    await p.locator('#toNotebook').click();
    const notes=await p.locator('#notes p').allTextContents();
    assert.equal(notes.filter(n=>/煮沸不能去除有害化學物/.test(n)).length,1);
    assert.ok(notes.includes('原有的其他筆記'));assert.ok(!notes.includes(legacy));
    assert.equal(await p.evaluate(()=>localStorage.getItem('minilab')),beforeNotebook,'displaying updated copy does not reset or rewrite learner progress');
    await noOverflow('no overflow at end');assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.pass=false;row.error=e.message}
   results.push(row);await ctx.close();
  }
  for(const width of [1280,390]){
   const ctx=await browser.newContext({viewport:{width,height:900}}),row={flow:'CAP grammar numbering',width};
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.goto(base+'/tools/english-cap-grammar.html');
    // Dialogue first, then enough single items to reach two digits before the cloze.
    await p.locator('#code').fill('BCG1-g01.g02.g03.g04.g05.g06.g07.g08.g09.g10-gp02');
    await p.locator('#restore').click();
    await p.evaluate(()=>document.fonts.ready);
    const verify=async(teacher)=>{
     const layout=await p.evaluate(()=>{
      const textTop=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects()[0].top;};
      return {overflow:document.documentElement.scrollWidth-innerWidth,items:[...document.querySelectorAll('.question')].map(e=>{
       const n=e.querySelector('.question-number'),t=e.querySelector('.prompt-text'),o=e.querySelector('.options');
       return {number:n.textContent,dy:Math.abs(textTop(n)-textTop(t)),indent:Math.abs(t.getBoundingClientRect().left-o.getBoundingClientRect().left)};
      })};
     });
     assert.ok(layout.overflow<=1,JSON.stringify(layout));
     assert.equal(layout.items.length,13);
     for(const [i,q] of layout.items.entries()){
      assert.equal(q.number,(i+1)+'.');
      assert(q.dy<=3&&q.indent<=2,JSON.stringify(q));
     }
     assert.equal(await p.locator('.answer').count(),teacher?13:0);
     if(teacher)assert.equal(await p.locator('.answer').first().evaluate(e=>getComputedStyle(e).color),'rgb(165, 29, 36)');
    };
    await verify(false);
    await p.locator('#teacher').check();await verify(true);
    if(width===1280){
     for(const teacher of [false,true]){
      await p.locator('#teacher').setChecked(teacher);
      await p.emulateMedia({media:'print'});await verify(teacher);
      const pdf=path.join(out,'cap-grammar-'+(teacher?'teacher':'student')+'.pdf');
      await p.pdf({path:pdf,preferCSSPageSize:true});
      const txt=cp.execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'});
      assert.match(txt,/13\.\s*短文空格/);
      assert.equal(/^\s*答案\s+[A-D]/m.test(txt),teacher);
      await p.emulateMedia({media:'screen'});
     }
    }
    assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.pass=false;row.error=e.message;row.errors=errors}
   results.push(row);await ctx.close();
  }
  // The real entry point for visits remains the local contact section; preserve trial CTA tracking.
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:844}}),row={flow:'school visit CTA',width};
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await ctx.addInitScript(gtagStub);
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.goto(base+'/index.html');const visit=p.getByRole('link',{name:'預約參觀教室',exact:true});
    assert.equal(await visit.getAttribute('href'),'lianluo.html#direct');
    // Observe the exact event before leaving the homepage; then follow the same link normally.
    await p.evaluate(()=>{window.__events.length=0;window.__stopVisit=e=>{if(e.target.closest('a[href="lianluo.html#direct"]'))e.preventDefault()};document.addEventListener('click',window.__stopVisit,true)});
    await visit.click();assert.deepEqual(await eventsOf(p),[['cta_trial',{page_group:'home',cta_location:'mid'}]]);
    await p.evaluate(()=>document.removeEventListener('click',window.__stopVisit,true));await visit.click();
    await p.waitForURL('**/lianluo.html#direct');assert.match(await p.locator('#direct').innerText(),/歡迎來電約時間/);
    assert.equal(await p.locator('#direct a[href^="tel:"]').getAttribute('href'),'tel:+886422320448');
    assert.equal(await p.locator('#direct a[href*="line.me"]').getAttribute('href'),'https://line.me/R/ti/p/%40bhcs');
    assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.pass=false;row.error=e.message;row.errors=errors}
   results.push(row);await ctx.close();
  }
  // Native fail-closed: no JS, blocked loader, and a failure partway through handler setup.
  for(const width of [390,1280])for(const mode of ['no-js','blocked-script','interrupted']){
   const ctx=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:mode!=='no-js'}),row={flow:'trial fail-closed',width,mode};
   const navigations=[];let ready=false;
   await ctx.route('**/*',r=>{
    const u=r.request().url();
    if(ready&&r.request().isNavigationRequest()&&!r.request().frame().parentFrame()){navigations.push(u);return r.abort()} // Ignore only the independent lazy-loaded map iframe.
    if(u.startsWith(base)){
     if(new URL(u).pathname==='/assets/site.js'&&mode==='blocked-script')return r.abort();
     return r.continue();
    }
    return r.abort();
   });
   if(mode==='interrupted')await ctx.addInitScript(()=>{const original=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,...args){if(this.id==='copy-trial'&&t==='click')throw Error('intentional partial initialization');return original.call(this,t,...args)}});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.goto(base+'/lianluo.html?noga=1');ready=true;
    for(const sel of ['#pname','#phone','#grade','#school','#subject','#note','#clear-trial','#copy-trial','#open-trial-line','button[type=submit]'])assert.ok(await p.locator(sel).isDisabled(),mode+' disabled '+sel);
    assert.match(await p.locator('#trial-unavailable').innerText(),/無法填寫/);assert.ok(await p.locator('#trial-unavailable').isVisible());
    assert.ok(await p.locator('#direct a[href^="tel:"]').isEnabled());assert.ok(await p.locator('#direct a[href*="line.me"]').isEnabled());
    assert.equal(await p.locator('#trial-form').getAttribute('action'),null);assert.equal(await p.locator('#trial-form').getAttribute('method'),'dialog');
    assert.equal(await p.locator('#trial-form [name]').count(),0,'native FormData cannot contain any personal field');
    await p.locator('#pname').click({force:true});await p.keyboard.type('synthetic only');await p.keyboard.press('Enter');
    assert.equal(await p.locator('#pname').inputValue(),'');assert.deepEqual(navigations,[]);
    // Defense in depth: even if controls were enabled without handlers, native submission cannot transmit fields.
    await p.evaluate(()=>{const f=document.getElementById('trial-form');document.getElementById('trial-fields').disabled=false;document.getElementById('pname').value='synthetic';document.getElementById('phone').value='0000000000';document.getElementById('grade').selectedIndex=1;if(new FormData(f).entries().next().done!==true)throw Error('unexpected native form data');f.submit()});
    await p.waitForTimeout(100);assert.deepEqual(navigations,[]);assert.equal(p.url(),base+'/lianluo.html?noga=1');
    if(mode==='interrupted')assert.deepEqual(errors,['intentional partial initialization']);
    row.pass=true;
   }catch(e){row.pass=false;row.error=e.message;row.errors=errors}
   results.push(row);await ctx.close();
  }
  for(const width of [390,1280])for(const storageDenied of [false,true]){
   const mobile=width===390;
   const ctx=await browser.newContext({viewport:{width,height:844},...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36',isMobile:true,hasTouch:true}:{})});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await ctx.addInitScript(gtagStub);await ctx.addInitScript(denied=>{window.__opened=[];window.open=(url,target,features)=>{window.__opened.push({url,target,features});return null};Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.__copied=v}},configurable:true});if(denied)Object.defineProperty(window,'sessionStorage',{get(){throw Error('Storage blocked')}})},storageDenied);
   const p=await ctx.newPage(),errors=[],row={flow:'trial form',width,storageDenied};p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.goto(base+'/lianluo.html');await p.locator('button[type=submit]').click();assert.equal(await p.evaluate(()=>__opened.length),0,'invalid form stays local');assert.deepEqual(await eventsOf(p),[],'invalid submit sends no event');assert.ok(await p.locator('#trial-unavailable').isHidden());
    assert.equal(await p.locator('.booking-steps li').count(),3,'three booking steps');assert.match(await p.locator('button[type=submit]').textContent(),/LINE/,'submit names LINE');assert.equal(await p.locator('#trial-draft-note').count(),1,'draft note present');
    await p.locator('#pname').fill('   ');await p.locator('#phone').fill('0900-000-000');await p.locator('#grade').selectOption({label:'國中八年級'});
    await p.locator('#pname').press('Enter');assert.equal(await p.evaluate(()=>__opened.length),0);assert.ok(await p.locator('#trial-preview').isHidden(), 'whitespace name rejected on Enter');
    assert.match(await p.locator('#pname').evaluate(e=>e.validationMessage),/不能只有空白/);
    await p.locator('#pname').fill('驗收家長');await p.locator('#phone').fill('　　');
    await p.locator('button[type=submit]').click();assert.equal(await p.evaluate(()=>__opened.length),0);assert.ok(await p.locator('#trial-preview').isHidden(),'whitespace phone rejected on click');
    await p.locator('#phone').fill('0900-000-000');await p.locator('#note').fill('理化 & 數學\n想了解費用 <測試>');
    assert.deepEqual(await eventsOf(p),[['trial_form_start',{page_group:'contact'}]],'form start once per load');
    if(mobile){assert.equal(await p.locator('.dock').isVisible(),false,'dock hides while typing');await p.locator('#note').blur();await p.locator('.dock').waitFor({state:'visible',timeout:3000});}
    if(!storageDenied){assert.match(await p.locator('#trial-draft-note').textContent(),/重新載入此分頁時.*最近 2 小時/);await p.reload();assert.equal(await p.locator('#pname').inputValue(),'驗收家長');assert.match(await p.locator('#note').inputValue(),/& 數學/)}else assert.match(await p.locator('#trial-draft-note').textContent(),/無法暫存/);
    await p.locator('#pname').press('Enter');assert.match(p.url(),/lianluo.html/);assert.ok(await p.locator('#trial-preview').isVisible());assert.match(await p.locator('#form-status').textContent(),/尚未送出/);
    assert.equal(await p.evaluate(()=>__opened.length),0,'preparing on either device does not open LINE');
    assert.deepEqual((await eventsOf(p)).filter(e=>e[0]==='trial_line_open'),[],'preview not counted as a LINE open');
    assert.match(await p.locator('#trial-message').inputValue(),/聯絡電話：0900-000-000/);
    assert.doesNotMatch(await p.locator('#trial-message').inputValue(),/方便聯絡時段：＿＿＿＿/);
    const open=p.locator('#open-trial-line');assert.equal(await open.isVisible(),mobile);
    if(!mobile)assert.match(await p.locator('#form-status').textContent(),/複製預約內容.*@bhcs/);
    await p.locator('#phone').fill('   ');await p.locator('#copy-trial').click();assert.equal(await p.evaluate(()=>window.__copied),undefined);assert.equal((await eventsOf(p)).filter(e=>e[0]==='trial_copy').length,0,'invalid copy not tracked');
    await p.locator('#phone').fill('0900-000-000');await p.locator('#note').fill('更新後的內容');await p.locator('#copy-trial').click();await p.waitForFunction(()=>window.__copied?.includes('更新後的內容'));assert.match(await p.evaluate(()=>__copied),/更新後的內容/);
    assert.equal(await p.evaluate(()=>__opened.length),0,'copying on either device does not open LINE');
    await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('Clipboard blocked')}});await p.locator('#copy-trial').click();assert.match(await p.locator('#form-status').textContent(),/已選取/);
    assert.ok(await p.locator('#trial-message').evaluate(e=>e.selectionEnd>e.selectionStart),'blocked clipboard leaves text selected');
    assert.equal(await p.evaluate(()=>__opened.length),0,'blocked clipboard never opens LINE');
    if(mobile){
     // Explicit open must also re-validate edited fields, then use the current text and fallback guidance.
     await p.locator('#phone').fill('　　');await open.click();assert.equal(await p.evaluate(()=>__opened.length),0);
     await p.locator('#phone').fill('0900-000-000');await p.locator('#note').fill('理化 & 數學\n想了解費用 <測試>');await open.click();
     const opened=await p.evaluate(()=>__opened);assert.equal(opened.length,1);assert.equal(opened[0].target,'_blank');assert.match(opened[0].features,/noopener,noreferrer/);assert.ok(opened[0].url.startsWith('https://line.me/R/oaMessage/%40bhcs/?'));assert.match(decodeURIComponent(new URL(opened[0].url).search.slice(1)),/理化 & 數學\n想了解費用 <測試>/);assert.match(await p.locator('#form-status').textContent(),/確認並按「傳送」/);
    }
    assert.deepEqual((await eventsOf(p)).filter(e=>e[0]==='trial_line_open'),mobile?[['trial_line_open',{page_group:'contact'}]]:[],'only valid explicit mobile LINE open tracked');
    assert.equal((await eventsOf(p)).filter(e=>e[0]==='trial_copy').length,2,'copy event per valid click');assert.doesNotMatch(JSON.stringify(await p.evaluate(()=>window.__events)),/驗收家長|0900-000-000|理化 & 數學|更新後的內容|<測試>/,'no form data in analytics events');
    await p.screenshot({path:path.join(out,'trial-preview-'+width+'-'+storageDenied+'.png')});
    await p.locator('#clear-trial').click();await p.reload();assert.equal(await p.locator('#pname').inputValue(),'');assert.equal(await p.locator('#trial-preview').isVisible(),false);
    if(!storageDenied){for(const value of [JSON.stringify({savedAt:Date.now()-3*60*60*1000,values:{家長姓名:'過期'}}),'{broken']){await p.evaluate(v=>sessionStorage.setItem('bhcs_trial_draft_v1',v),value);await p.reload();assert.equal(await p.locator('#pname').inputValue(),'')}}
    assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.pass=false;row.error=e.message;row.errors=errors}
   results.push(row);await ctx.close();
  }
 }finally{await browser.close();server.close()}
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));const failed=results.filter(r=>!r.pass);console.log(JSON.stringify({checked:results.length,failed:failed.length,failures:failed},null,2));if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
