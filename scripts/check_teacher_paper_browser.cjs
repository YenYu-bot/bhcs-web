// Real Chromium fixture for the opt-in teacher paper: no external requests or real data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),
  http=require('node:http'),cp=require('node:child_process'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'), out=process.env.TEACHER_PAPER_OUTPUT||fs.mkdtempSync(path.join(os.tmpdir(),'bhcs-teacher-paper-'));
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}
 catch{res.writeHead(404).end();}
});
const entries=[
 {id:'add',url:'/tools/math/g2-drills.html?topic=add',kind:'engine'},
 {id:'arithseq',url:'/tools/math/g8-drills.html?topic=arithseq',kind:'engine'},
 {id:'fraction',url:'/tools/fraction-decimal.html',kind:'fraction'}
];
const noPilot=['/tools/math/g2-drills.html?topic=sub','/tools/math/g8-drills.html?topic=factor','/tools/math/g7-drills.html?topic=linear'];
const text=async(p,sel)=>p.locator(sel).innerText();
const identity=async p=>(await text(p,'.tp-meta')).match(/TP-[0-9A-F]{16}/)?.[0];
async function rows(p,entry){
 if(entry.kind==='engine')return p.locator('#output .prob').evaluateAll(nodes=>nodes.map(n=>({no:n.querySelector('.no').textContent,q:n.querySelector('.expr').innerHTML,
   questionText:n.querySelector('.expr').textContent,answerText:n.querySelector('.ans').textContent,answer:n.querySelector('.ans').innerHTML,visible:getComputedStyle(n.querySelector('.ans')).display!=='none'})));
 return p.locator('#book .q').evaluateAll(nodes=>nodes.map(n=>{
   const clone=n.cloneNode(true);clone.querySelectorAll('.qn,.eq,.ans,.blank').forEach(x=>x.remove());
   return {no:n.querySelector('.qn').textContent,q:clone.innerHTML.replace(/\s+/g,' ').trim(),questionText:clone.textContent,answerText:n.querySelector('.ans')?.textContent||null,answer:n.querySelector('.ans')?.innerHTML||null,
     visible:!!n.querySelector('.ans')};}));
}
async function variant(p,entry,type){
 if(entry.kind==='engine')await p.locator('#version').selectOption(type);
 else await p.locator('input[name=ver][value='+type+']').check();
}
async function sheetPdf(p,id,ident,stale=false){
 const file=path.join(out,id+'.pdf');
 await p.pdf({path:file,preferCSSPageSize:true,printBackground:true});
 const info=cp.execFileSync('pdfinfo',[file],{encoding:'utf8'});
 assert.match(info,/Page size:\s+59[456]\.[\d]+ x 84[012]\.[\d]+ pts \(A4\)/,id+' A4 page size');
 const contents=cp.execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'}).replace(/\s+/g,'');
 if(stale){
  assert.ok(contents.includes('尚未固定')||contents.includes('設定已變更'),id+' stale print warning');
  assert.ok(!contents.includes(ident),id+' stale PDF cannot contain old paper ID');
 }else assert.ok(contents.includes(ident),id+' frozen ID appears in actual PDF');
 return +(info.match(/^Pages:\s+(\d+)/m)||[])[1];
}
const compact=s=>String(s).normalize('NFKC').replace(/\s+/g,'');
function checkPrintedRows(file,records,kind,teacher){
 const raw=cp.execFileSync('pdftotext',['-raw',file,'-'],{encoding:'utf8'}).replace(/\f/g,'\n');
 const re=kind==='engine'?/^\((\d+)\)/gm:/^(\d+)\./gm;
 const markers=[...raw.matchAll(re)];
 assert.deepEqual(markers.map(m=>+m[1]),records.map((_,i)=>i+1),'PDF ordered question numbers');
 for(let i=0;i<records.length;i++){
  const m=markers[i],r=records[i],end=markers[i+1]?.index??raw.length;
  const text=compact(raw.slice(m.index+m[0].length,end)),q=compact(r.questionText);
  const pos=text.indexOf(q);
  assert.ok(pos>=0,'PDF question '+(i+1)+' matches DOM: '+q+' in '+text.slice(0,150));
  if(teacher){
    const answer=compact(r.answerText);
    assert.ok(text.slice(pos+q.length).includes(answer),'PDF answer '+(i+1)+' matches teacher DOM: '+answer);
  }
 }
}
const view=rows=>rows.map(x=>[x.no,x.q]);
const assertFresh=async p=>{assert.equal(await p.locator('body').getAttribute('data-tp-ready'),'1');assert.ok(await p.locator('#print').isEnabled());};
const assertStale=async(p,entry)=>{
 assert.equal(await p.locator('body').getAttribute('data-tp-ready'),'0');
 assert.ok(await p.locator('#print').isDisabled());
 assert.equal(await p.evaluate(()=>window.__printed),0);
};
async function fracFixture(p,type='A',repeat=false){
 for(const c of await p.locator('.ty').all()){
  const key=await c.getAttribute('value');
  await c.setChecked(key===type);
 }
 for(const c of await p.locator('.bd').all())await c.setChecked((await c.getAttribute('value'))==='2');
 await p.locator('#count').fill('8');
 await p.locator('#fitone').isDisabled();
 await p.locator('#teacherRepeat').setChecked(repeat);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch(process.env.TEACHER_PAPER_CHROMIUM?{executablePath:process.env.TEACHER_PAPER_CHROMIUM,args:['--no-sandbox']}:{});
 try{
 for(const width of [1280,390]){
   const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,hasTouch:width<500,isMobile:false});
   await ctx.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
   await ctx.addInitScript(()=>{window.__printed=0;window.print=()=>{window.__printed++;};});
   for(const entry of entries){
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+entry.url);assert.equal(await p.locator('.tp-controls').count(),0,entry.id+' ordinary view');
    assert.equal(await p.locator('a.tp-mode').count(),1,entry.id+' visible opt-in link');
    assert.equal(await p.locator('a.tp-mode').evaluate(e=>getComputedStyle(e).borderTopColor),'rgb(201, 210, 222)','legacy opt-in border uses brand palette');
    await p.locator('a.tp-mode').click();await p.waitForLoadState('load');await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('.tp-controls').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(242, 244, 247)','pilot panel uses brand palette');
    assert.equal(await p.locator('.tp-controls').evaluate(e=>getComputedStyle(e).borderTopColor),'rgb(201, 210, 222)','pilot panel border uses brand palette');
    assert.equal(await p.locator('a.tp-mode').evaluate(e=>getComputedStyle(e).borderTopColor),'rgb(201, 210, 222)','pilot exit uses brand palette');
    const originalID=await identity(p);const originalRows=await rows(p,entry);
    await p.reload();await p.waitForLoadState('load');await assertFresh(p);
    assert.equal(await identity(p),originalID,'deterministic fixed default after reload');
    assert.deepEqual(view(await rows(p,entry)),view(originalRows));
    const gen=entry.kind==='engine'?'#generate':'#gen';
    if(entry.kind==='fraction'){
      assert.ok(await p.locator('#fitone').isDisabled());
      await fracFixture(p);await assertStale(p,entry);await p.locator(gen).click();
    }
    await assertFresh(p);let ident=await identity(p);assert.match(ident,/TP-[0-9A-F]{16}/);
    await p.locator('#print').click();assert.equal(await p.evaluate(()=>window.__printed),1,'fresh print control triggers print');
    await p.evaluate(()=>{window.__printed=0;});
    let student=await rows(p,entry);assert.ok(student.length>0);assert.ok(student.every(x=>!x.visible));
    assert.equal(new Set(student.map(x=>x.q)).size,student.length,'distinct normal draw');
    if(entry.kind==='fraction'){
      assert.equal(student.length,1,'bounded bank denominator 2');
      assert.match(await text(p,'.tp-meta'),/容量 1 題.*要求 8 題、實出 1 題.*不足 7 題/);
    }
    const max=await p.locator('.tp-controls').evaluate(el=>el.scrollWidth<=el.clientWidth+1);
    assert.ok(max,entry.id+' teacher controls do not overflow '+width);
    await p.screenshot({path:path.join(out,entry.id+'-'+width+'-student.png'),fullPage:true});
    const studentPages=await sheetPdf(p,entry.id+'-'+width+'-student',ident);
    checkPrintedRows(path.join(out,entry.id+'-'+width+'-student.pdf'),student,entry.kind,false);
    await variant(p,entry,'teacher');await assertFresh(p);
    assert.equal(await identity(p),ident,'teacher retains ID');
    const teacher=await rows(p,entry);
    assert.deepEqual(view(teacher),view(student),'same ordered questions');
    assert.ok(teacher.every(x=>x.visible&&x.answer!==null));
    if(entry.kind==='engine')assert.deepEqual(teacher.map(x=>x.answer),student.map(x=>x.answer));
    else assert.equal(teacher[0].answer,'0.5');
    const teacherPages=await sheetPdf(p,entry.id+'-'+width+'-teacher',ident);
    checkPrintedRows(path.join(out,entry.id+'-'+width+'-teacher.pdf'),teacher,entry.kind,true);
    assert.equal(teacherPages,studentPages,'same A4 page count for tested student/teacher');
    await p.screenshot({path:path.join(out,entry.id+'-'+width+'-teacher.png'),fullPage:true});
    if(entry.kind==='engine'){
      await p.locator('#version').selectOption('key');assert.equal(await identity(p),ident);
      const keys=await p.locator('.anskey li>span').evaluateAll(ns=>ns.map(n=>n.innerHTML));
      assert.deepEqual(keys,teacher.map(x=>x.answer),'same ordered key answers');
      assert.ok((await sheetPdf(p,entry.id+'-'+width+'-key',ident))>=studentPages+1);
    }else{
      await p.locator('#keypage').check();
      const keys=await p.locator('.k .ans').evaluateAll(ns=>ns.map(n=>n.innerHTML));
      assert.deepEqual(keys,teacher.map(x=>x.answer));
      assert.equal(await identity(p),ident);await p.locator('#keypage').uncheck();
    }
    // Change layout, then switch student view while stale. Returning the settings to
    // the frozen ones must actually show student, not the old teacher display.
    const cols=entry.kind==='engine'?'#columns':'#cols';
    const oldCols=await p.locator(cols).inputValue();
    const changed=oldCols==='2'?'3':'2';
    if(entry.kind==='engine')await p.locator(cols).selectOption(changed);else await p.locator(cols).fill(changed);
    await assertStale(p,entry);
    await variant(p,entry,'student');await assertStale(p,entry);
    await sheetPdf(p,entry.id+'-'+width+'-stale',ident,true);
    if(entry.kind==='engine')await p.locator(cols).selectOption(oldCols);else await p.locator(cols).fill(oldCols);
    await assertFresh(p);assert.ok((await rows(p,entry)).every(x=>!x.visible));
    assert.deepEqual(view(await rows(p,entry)),view(student));
    await p.locator(gen).click();assert.equal(await identity(p),ident,'same settings, seed, content identity');
    const seedInput=entry.kind==='engine'?'#teacherSeed':'#seed';
    await p.locator(seedInput).fill('0');await p.locator(gen).click();await assertStale(p,entry);
    assert.match(await text(p,'.tp-meta'),/種子必須是/);
    await p.locator(seedInput).fill('1');await p.locator(gen).click();await assertFresh(p);assert.equal(await identity(p),ident);
    assert.deepEqual(view(await rows(p,entry)),view(student));
    if(entry.kind==='engine'){
      await p.locator('#teacherSeed').fill('2');await assertStale(p,entry);await p.locator(gen).click();assert.notEqual(await identity(p),ident);
      const old=await identity(p);
      await p.locator('button[data-flow=mix]').click();await p.locator('#flowTotal').fill('8');await p.locator(gen).click();
      await assertFresh(p);assert.notEqual(await identity(p),old);
      assert.equal((await rows(p,entry)).length,8,'continuous draw');
      while(await p.locator('[data-mode]:checked').count())await p.locator('[data-mode]:checked').first().uncheck();
      await p.locator(gen).click();await assertStale(p,entry);
    }else{
      await p.locator('#teacherRepeat').check();await assertStale(p,entry);await p.locator(gen).click();
      await assertFresh(p);assert.notEqual(await identity(p),ident);
      assert.equal((await rows(p,entry)).length,8);assert.match(await text(p,'.tp-meta'),/刻意重複 7 題/);
      await fracFixture(p,'B');await p.locator(gen).click();await assertFresh(p);assert.notEqual(await identity(p),ident);
      assert.equal((await rows(p,entry)).length,1,'same seed other conversion no repeat');
      await p.locator('.ty[value=A]').check();await p.locator('.ty[value=C]').check();
      await p.locator(gen).click();await assertFresh(p);
      const multi=await rows(p,entry);assert.equal(multi.length,8);assert.equal(new Set(multi.map(x=>x.q)).size,8);
      // A/B each hold just one unique item; redistribute unused quota to C.
      assert.match(await text(p,'.tp-meta'),/容量 11 題.*實出 8 題/);
    }
    assert.deepEqual(errors,[],entry.id+' page errors');
    console.log('PASS',entry.id,width,'A4 student/teacher',studentPages,teacherPages);
    await p.close();
   }
   const p=await ctx.newPage();
   for(const url of noPilot){await p.goto(base+url);assert.equal(await p.locator('.tp-controls,.tp-mode').count(),0,'no pilot on unrelated topic '+url);}
   await ctx.close();
 }
 console.log('PASS teacher-paper 3 entries × desktop/mobile; PDFs in '+out);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
