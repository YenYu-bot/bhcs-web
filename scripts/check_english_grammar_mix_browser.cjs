// Real browser regression for the existing grammar mix page (no external requests).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const cp = require('node:child_process');

async function checkGrammarMix(p, out, width) {
  const core = await import('../assets/english-grammar/core.js');
  const {TOPICS} = await import('../assets/english-grammar/topics.js');
  const sorted = [7,8,9].flatMap(g=>TOPICS.filter(t=>t.grade===g));
  assert.equal(sorted.length,44);
  const opts = (count,tr=0) => ({
    level:2,tense:'M',abbr:'F',zh:false,count,tr,seed:10125,
    auditR2:true,canSplit:true,canShort:true
  });
  const expected = (count,tr=0) => core.buildMixSheet(sorted,opts(count,tr));
  const restore = async (count,tr=0) => {
    const sh=expected(count,tr);
    await p.locator('#codeIn').fill(sh.code);
    await p.locator('#restore').click();
    assert.equal(await p.locator('#codeIn').inputValue(),sh.code);
    return sh;
  };
  const actual = () => p.locator('#sheet .sec:not(.tr) h3 .tp').allTextContents();
  const questions = () => p.locator('#sheet .sec li').allTextContents();
  const paperText = () => p.locator('#paperCoverage').textContent();
  const checkCoverage = async (sh) => {
    const grammarIds=new Set(sh.sections.filter(s=>s.items.length).map(s=>s.topic));
    const translationIds=new Set((sh.translation?.items||[]).map(it=>it.topic));
    const parts=[];
    if(sh.opts.tr!==core.TR_ONLY) parts.push('文法題：'+(sorted.filter(t=>grammarIds.has(t.id)).map(t=>t.title).join('、')||'無'));
    if(sh.opts.tr) parts.push('整句翻譯：'+(sorted.filter(t=>translationIds.has(t.id)).map(t=>t.title).join('、')||'無'));
    assert.equal(await paperText(),parts.join('；'));
    assert.deepEqual(await actual(),sh.sections.filter(s=>s.items.length).map(s=>'【'+s.topicTitle+'】'));
    assert.equal(await p.locator('#sheet .sec:not(.tr) li').count(),sh.sections.reduce((n,s)=>n+s.items.length,0));
    assert.equal(await p.locator('#sheet .tr li').count(),sh.translation?.items.length||0);
    assert.doesNotMatch(await p.locator('#sheet').textContent(),/undefined/);
  };
  await p.locator('#sheet .sec').first().waitFor();
  await p.locator('button[data-all="all"]').click();
  assert.equal(await p.locator('#topics input:checked').count(),44);
  assert.equal(await p.locator('#count').inputValue(),'30');
  assert.match(await p.locator('#topicHint').textContent(),/文法題涵蓋 30／44.*本卷文法題未涵蓋/);
  assert.equal(await p.locator('#raiseTopicCount').textContent(),'將題數提高到 44 題');
  assert.equal(await p.locator('#raiseTopicCount').isVisible(),true);
  assert.equal((await actual()).length,30);
  await p.locator('#raiseTopicCount').click();
  assert.equal(await p.locator('#count').inputValue(),'44');
  assert.equal((await actual()).length,44);
  assert.equal(await p.locator('#raiseTopicCount').isVisible(),false);
  assert.match(await p.locator('#sheet .sec h3').last().textContent(),/^四十四、/);
  assert.match(await p.locator('#topicHint').textContent(),/文法題涵蓋 44／44/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'phone page must not scroll horizontally; A4 stays in the local preview scroller');
  for (const count of [21,30,44,50]) {
    const sh=await restore(count);
    await checkCoverage(sh);
  }
  const sh=await restore(20,5);
  await checkCoverage(sh);
  assert.match(await p.locator('#sheet .tr h3').textContent(),/^二十一、整句翻譯/);
  assert.match(await p.locator('#topicHint').textContent(),/文法題涵蓋 20／44.*整句翻譯涵蓋 5／44/);
  const first=await questions();
  assert.equal(first.length,25);
  const studentAnswers=await p.locator('#sheet .a').evaluateAll(els=>els.map(e=>getComputedStyle(e).visibility));
  assert.ok(studentAnswers.every(v=>v==='hidden'));
  await p.getByText('教用版',{exact:true}).first().click();
  assert.equal(await p.locator('#codeIn').inputValue(),sh.code);
  assert.deepEqual(await questions(),first);
  const teacherAnswers=await p.locator('#sheet .a').evaluateAll(els=>els.map(e=>getComputedStyle(e).visibility));
  assert.ok(teacherAnswers.every(v=>v==='visible'));
  if(width===1280) {
    const normalized = s=>s.replace(/\s+/g,'');
    for (const teacher of [false,true]) {
      await p.getByText(teacher?'教用版':'學用版',{exact:true}).first().click();
      await p.emulateMedia({media:'print'});
      const file=path.join(out,'grammar-mix-20plus5-'+(teacher?'teacher':'student')+'.pdf');
      await p.pdf({path:file,preferCSSPageSize:true});
      const words = normalized(cp.execFileSync('pdftotext',['-raw',file,'-'],{encoding:'utf8'}));
      assert.ok(words.includes('文法題涵蓋20／44個主題'));
      assert.ok(words.includes('整句翻譯涵蓋5／44個主題'));
      assert.ok(words.includes('二十一、整句翻譯'));
      assert.ok(words.includes(sh.code));
      // Translating text is present on both forms, its English answer only on teacher print.
      assert.equal(words.includes(normalized(sh.translation.items[0].en)),teacher);
      assert.doesNotMatch(words,/undefined/);
      await p.emulateMedia({media:'screen'});
    }
  }
  // Both online paths must retain score semantics; translation is self-check, not counted.
  await p.getByText('學用版',{exact:true}).first().click();
  await p.locator('#online').click();
  const counts=(await p.locator('#online-practice .practice-hint').nth(1).textContent()).match(/可自動判分 (\d+) 題｜自行核對 (\d+) 題（不計分）/);
  assert.ok(counts&&Number(counts[2])>=5,'all optional translations are self-check');
  assert.equal(Number(counts[1])+Number(counts[2]),25);
  await p.locator('#online').click();
  const only=await restore(20,core.TR_ONLY);
  await checkCoverage(only);
  assert.equal((await actual()).length,0);
  assert.equal(await p.locator('#sheet .sec h3').count(),1);
  assert.match(await p.locator('#topicHint').textContent(),/整句翻譯涵蓋 20／44/);
  assert.doesNotMatch(await p.locator('#topicHint').textContent(),/文法題涵蓋/);
  await p.locator('#online').click();
  assert.equal(await p.locator('#online-practice .practice-hint').nth(1).textContent(),'可自動判分 0 題｜自行核對 20 題（不計分）');
  await p.locator('#online').click();
  await p.locator('button[data-none="all"]').click();
  assert.match(await p.locator('#status').textContent(),/請至少勾選一個主題/);
  assert.equal(await p.locator('#print').isDisabled(),true);
  assert.equal(await p.locator('#online').isVisible(),false);
  assert.equal(await p.locator('#raiseTopicCount').isVisible(),false);
  // Leave the page valid for any following site assertions.
  await restore(30);
}

module.exports = checkGrammarMix;
if (require.main === module) {
  const {chromium}=require('playwright');
  const root=path.resolve(__dirname,'..');
  const out=path.resolve(process.env.GRAMMAR_MIX_OUTPUT||'grammar-mix-artifacts');
  const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
  const server=http.createServer((req,res)=>{
    const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
    try{res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}
    catch{res.writeHead(404).end()}
  });
  (async()=>{
    fs.mkdirSync(out,{recursive:true});
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    const base='http://127.0.0.1:'+server.address().port;
    const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}: {});
    try {
      for(const width of [390,1280]) {
        const ctx=await browser.newContext({viewport:{width,height:900}});
        await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
        const p=await ctx.newPage(),errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(base+'/tools/english-grammar-mix.html',{waitUntil:'networkidle'});
        await p.evaluate(()=>document.fonts.ready);
        await checkGrammarMix(p,out,width);
        assert.deepEqual(errors,[]);
        await ctx.close();
        console.log('PASS grammar mix browser '+width);
      }
    } finally {await browser.close();server.close()}
  })().catch(e=>{console.error(e);server.close();process.exitCode=1});
}
