import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';import {JSDOM} from 'jsdom';import {completedDeskPublic} from './science/catalog.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),doc=p=>new JSDOM(read(p)).window.document;
const directory=doc('tools/science/index.html'),resources=doc('ziyuan.html');
assert.equal(directory.querySelectorAll('.resource').length,52);
const baseline=JSON.parse(read('scripts/public-desk-legacy-baseline.json'));
assert.equal(baseline.source_commit,'10598e94b905bdc81c2087cd791ec28c909cce1c');
for(const t of completedDeskPublic){
 for(const outdated of ['尚未列入教材目錄','獨立試用版'])assert(!read(`tools/${t.file}index.html`).includes(outdated),'public desk must not retain outdated listing copy '+t.id);
 const oldFile=`tools/science/${t.id}.html`,newFile=`tools/${t.file}index.html`;
 const old=directory.querySelector(`a[href="../science/${t.id}.html"]`)?.closest('.resource');const next=old?.nextElementSibling;
 assert(next?.querySelector(`a[href="../${t.file}"]`),'adjacent topic pair '+t.id);assert.match(old.textContent,/舊版自由探究/);assert.match(next.textContent,/引導實驗桌/);
 const oldRow=resources.querySelector(`a[href="${oldFile}"]`)?.closest('li');assert(oldRow?.nextElementSibling?.querySelector(`a[href="tools/${t.file}"]`),'resource adjacency');assert.match(oldRow.textContent,/舊版自由探究/);assert.match(oldRow.nextElementSibling.textContent,/兩版紀錄分開保存/);
 const raw=read(oldFile),stripped=raw.replace(/<!-- completed-desk-nav:start -->\n[\s\S]*?\n<!-- completed-desk-nav:end -->\n/,'');assert.notEqual(raw,stripped);assert.equal(crypto.createHash('sha256').update(stripped).digest('hex'),baseline.sha256[oldFile],'all legacy bytes outside navigation unchanged');
 const oldDoc=doc(oldFile),fresh=doc(newFile);assert(oldDoc.querySelector(`a[href="../${t.file}"]`));assert(fresh.querySelector(`a[href="../science/${t.id}.html"]`));for(const d of [oldDoc,fresh]){assert(d.querySelector('a[href="../../ziyuan.html#res-science"]'));assert(d.querySelector('a[href="./"],a[href="../science/"]'));}assert(!fresh.querySelector('meta[name="robots"]')?.content.includes('noindex'));assert(read('sitemap.xml').includes(`https://www.bhcs.com.tw/tools/${t.file}</loc>`));
}
console.log('PASS 52 entries, adjacent topic pairs, reciprocal links, legacy byte identity, and no unpublished prototypes');

const inlineSources=[...read('ziyuan.html').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!m[1].includes('src=')&&!m[1].includes('application/ld+json')).map(m=>m[2]);
// Reverse only the approved vocabulary category metadata before checking the old hashes.
const vocabularyMeta=",'res-hs-english':['高中','quiz']";
assert.equal(inlineSources.reduce((n,s)=>n+s.split(vocabularyMeta).length-1,0),1,'exactly one approved vocabulary filter entry');
// 2026-11-21: the two featured picks point to the lab desks that replaced the removed researcher stations.
const picksNow="'tools/lab/microscope/','tools/lab/circuit/'",picksBefore="'tools/microscope-lab.html','tools/circuit-lab.html'";
assert.equal(inlineSources.reduce((n,s)=>n+s.split(picksNow).length-1,0),1,'exactly one approved featured-pick change');
// 2026-12-16: 國中國文練習卷 joins the finder as stage 國中, type print, subject 國文 (approved additions only).
const chineseFilter=[[",'res-chinese':['國中','print']",''],[",'res-chinese':'國文'",''],["||sec==='res-chinese'",''],[",['國文','國文']",'']];
for(const[now]of chineseFilter)assert.equal(inlineSources.reduce((n,s)=>n+s.split(now).length-1,0),1,'exactly one approved 國文 filter change: '+now);
const withoutChinese=s=>chineseFilter.reduce((t,[now,before])=>t.replace(now,before),s);
// 2026-12-22: landing on #res-… jumps straight to the section instead of a long smooth scroll that kept moving the page after load.
const hashJumpNow="sec.scrollIntoView({behavior:'instant'})",hashJumpBefore='sec.scrollIntoView()';
assert.equal(inlineSources.reduce((n,s)=>n+s.split(hashJumpNow).length-1,0),1,'exactly one approved hash-landing change');
// Allow only the new, per-link Chinese search aliases; preserve the rest of the finder.
const searchAliasNow='a.title,a.dataset.searchTerms,noteOf(a)',searchAliasBefore='a.title,noteOf(a)';
assert.equal(inlineSources.reduce((n,s)=>n+s.split(searchAliasNow).length-1,0),1,'exactly one approved per-link search alias input');
// 2026-12-27 P0-R1: math search aliases, g9b grade regex fix, multi-value data-type, and elem grade label.
const p0r1Finder=[
 [" const MATH_ALIASES={'res-math':'數學出題器 出題器 練習卷 計算練習 國小數學 小學數學 小一 小二 小三 小四 小五 小六','res-jh-math':'數學出題器 出題器 練習卷 計算練習 國中數學 國一 國二 國三','res-hs-math':'數學出題器 出題器 練習卷 計算練習 高中數學 高一 高二'};\n",''],
 [",MATH_ALIASES[a.closest('.res-sec')?.id]",''],
 ['href.match(/\\/g(\\d+)(?:x|b)?-/)','href.match(/\\/g(\\d+)(?:x)?-/)'],
 ['a.dataset.type?a.dataset.type.split(/\\s+/):','a.dataset.type?[a.dataset.type]:'],
 ["['elem','國小（不分年級）']","['elem','國小自然']"]
];
for(const[now]of p0r1Finder)assert.equal(inlineSources.reduce((n,s)=>n+s.split(now).length-1,0),1,'exactly one approved P0-R1 finder change: '+now);
const withoutP0R1=s=>p0r1Finder.reduce((t,[now,before])=>t.replace(now,before),s);
const inline=inlineSources.map(s=>crypto.createHash('sha256').update(withoutP0R1(withoutChinese(s.replace(hashJumpNow,hashJumpBefore)).replace(searchAliasNow,searchAliasBefore).replace(vocabularyMeta,'').replace(picksNow,picksBefore))).digest('hex'));
// Approve only the exact normalized finder for per-link tags, the compact
// filter panel and the return-state fix; other inline scripts keep their historical hashes.
const gameFinderRevision=new Map([['ae2dee34353c359abd981da47a32005dbe5752fc4f8c744f3d1302447a5a9cdc','d65ec41c143823eb6983a88d3f4822d385233adbaf8b6560afd22bc5956245f7']]);
assert.deepEqual(inline,baseline.resource_inline_script_sha256.map(hash=>gameFinderRevision.get(hash)??hash),'resource finder must match the exact approved filter and shortcut behavior');

// Execute the actual researcher shell: main children are redistributed into four screens.
// A static link check alone cannot detect navigation hidden in the challenge screen.
for(const t of completedDeskPublic){
 const dom=new JSDOM(read(`tools/science/${t.id}.html`),{url:`https://www.bhcs.com.tw/tools/science/${t.id}.html?noga=1&nofonts=1`,runScripts:'outside-only'});
 const {window:w}=dom,d=w.document;w.scrollTo=()=>{};w.matchMedia=()=>({matches:true});w.requestAnimationFrame=callback=>(callback(),1);
 const css=d.createElement('style');css.textContent=read('assets/researcher-lab.css');d.head.append(css);
 w.eval(read('assets/researcher-lab.js'));
 const link=d.querySelector(`a[href="../${t.file}"]`),nav=link.closest('nav');
 assert.equal(nav.parentElement,d.body,'navigation must remain outside transformed main');
 for(const screen of ['prepare','bench','notebook','check']){
  d.querySelector(`.researcher-nav button[data-to="${screen}"]`).click();
  assert.equal(d.querySelector('.researcher-screen.is-active').dataset.screen,screen);
  assert(!nav.closest('.researcher-screen,[hidden],[aria-hidden="true"]'),t.id+' '+screen+' navigation has no hidden ancestor');
  for(let el=link;el;el=el.parentElement){const style=w.getComputedStyle(el);assert.notEqual(style.display,'none');assert.notEqual(style.visibility,'hidden');}
 }
 dom.window.close();
}
console.log('PASS actual researcher shell keeps version navigation visible through all four screens');

// The eight replacements use the accepted labs as the primary link in both
// directories; legacy tools remain discoverable without adding counted cards.
const newPaths=['lens','mirror','motion','reaction-rate','spring-friction','electric-power','neutralization','pressure','reflection-refraction','lever','pulley','incline','buoyancy','heat','solubility','metal','friction-efficiency','wave-sound','electromagnetism','energy','electrostatics','atom','stoichiometry','equilibrium','electrolysis','cell-division','circulation','ecosystem','enzyme','homeostasis','nerve-reflex','plant-exchange','moon','seasons','tides','weather','circuit','phase','balance','indicator','newton','color','eye','microscope','photosynthesis','genetics','earthquake','wave','motor'];
const oldByLab={weather:'lab/weather/legacy.html',seasons:'lab/seasons/legacy.html',tides:'lab/tides/legacy.html',stoichiometry:'lab/stoichiometry/legacy.html',phase:'lab/phase/legacy.html',motor:'lab/motor/legacy.html',moon:'lab/moon/legacy.html',metal:'lab/metal/legacy.html',equilibrium:'lab/equilibrium/legacy.html',electrostatics:'lab/electrostatics/legacy.html',electromagnetism:'lab/electromagnetism/legacy.html',electrolysis:'lab/electrolysis/legacy.html','electric-power':'lab/electric-power/legacy.html',circuit:'lab/circuit/legacy.html',newton:'lab/newton/legacy.html',atom:'lab/atom/legacy.html',balance:'lab/balance/legacy.html','friction-efficiency':'lab/friction-efficiency/legacy.html',incline:'lab/incline/legacy.html',pulley:'lab/pulley/legacy.html',lever:'lab/lever/legacy.html','spring-friction':'lab/spring-friction/legacy.html',wave:'lab/wave/legacy.html','wave-sound':'lab/wave-sound/legacy.html',eye:'lab/eye/legacy.html',color:'lab/color/legacy.html',mirror:'lab/mirror/legacy.html',lens:'lab/lens/legacy.html',indicator:'lab/indicator/legacy.html',neutralization:'lab/neutralization/legacy.html','reflection-refraction':'lab/reflection-refraction/legacy.html',heat:'lab/heat/legacy.html',solubility:'lab/solubility/legacy.html',motion:'motion-graphs-desk/',pressure:'lab/pressure/legacy.html',microscope:'lab/microscope/legacy.html',energy:'lab/energy/legacy.html',buoyancy:'lab/buoyancy/legacy.html',photosynthesis:'lab/photosynthesis/legacy.html',earthquake:'lab/earthquake/legacy.html',genetics:'lab/genetics/legacy.html','cell-division':'lab/cell-division/legacy.html',circulation:'lab/circulation/legacy.html','nerve-reflex':'lab/nerve-reflex/legacy.html',homeostasis:'lab/homeostasis/legacy.html',enzyme:'lab/enzyme/legacy.html','plant-exchange':'lab/plant-exchange/legacy.html',ecosystem:'lab/ecosystem/legacy.html','reaction-rate':'lab/reaction-rate/legacy.html'};
const manifest=JSON.parse(directory.querySelector('script[type="application/ld+json"]').textContent).hasPart;
assert.equal(manifest.length,52);
for(const id of newPaths){
 const local=`lab/${id}/`,source=`tools/${local}index.html`;
 const card=directory.querySelector(`.resource > a.open[href="../${local}"]`)?.closest('.resource');
 const row=resources.querySelector(`#res-science li > a[href="tools/${local}"]`)?.closest('li');
 assert(card&&row&&fs.existsSync(path.join(root,source)),id+' primary in both catalogues');
 assert.equal(manifest.filter(item=>item.url===`https://www.bhcs.com.tw/tools/${local}`).length,1,id+' appears once in catalog schema');
 assert(!doc(source).querySelector('meta[name="robots"]'),id+' is indexable');assert.equal(doc(source).querySelector('link[rel="canonical"]')?.getAttribute('href'),`https://www.bhcs.com.tw/tools/${local}`,id+' self canonical');
 assert.equal(read('sitemap.xml').split(`<loc>https://www.bhcs.com.tw/tools/${local}</loc>`).length,2,id+' listed once in sitemap');
 const fallback=oldByLab[id];
 if(fallback){
  assert(!row.querySelector('details,[aria-describedby^="previous-"]'),id+' no legacy disclosure or stale accessibility reference');
  assert(!card.querySelector('details'),id+' no directory legacy disclosure');
  assert.equal(doc(source).querySelectorAll('a[href="legacy.html"]').length,0,id+' no legacy link on new desk');
  assert(fs.existsSync(path.join(root,'tools',fallback+(fallback.endsWith('/')?'index.html':''))),id+' legacy URL retained');
  assert(fs.existsSync(path.join(root,'tools',local,'legacy.html')),id+' legacy desk retained');
  assert(!directory.querySelector(`.resource > a.open[href="../${fallback}"]`),id+' no duplicate default in directory');
  assert(!resources.querySelector(`#res-science li > a[href="tools/${fallback}"]`),id+' no duplicate default in resources');
  assert(!manifest.some(item=>item.url===`https://www.bhcs.com.tw/tools/${fallback}`),id+' old link is not a second schema entry');
 }
}
for(const [dir,href] of [[directory,'../motion-graphs-desk/v2/'],[resources,'tools/motion-graphs-desk/v2/'],[directory,'../lab/motion/legacy.html'],[resources,'tools/lab/motion/legacy.html']])assert(!dir.querySelector(`a[href="${href}"]`));
console.log('PASS eight accepted primary cutovers plus separate mirror; legacy URLs preserved, public links removed, indexing, and untouched topics');

// 2026-11-20: the 新探究 pages these desks replaced were removed; no old-version link or catalogue entry remains.
for(const t of [...directory.querySelectorAll('.resource a'),...resources.querySelectorAll('#res-science a')])assert.doesNotMatch(t.getAttribute('href'),/(^|\/)science\/(?!.*-guided\.html)[a-z-]+\.html$/,'no link to a removed 新探究 page: '+t.getAttribute('href'));
console.log('PASS no catalogue link to a removed 新探究 page');

// 2026-11-19: the seven older desks are retired. Each old URL is a noindex redirect to its tools/lab desk,
// is absent from both catalogues and the sitemap.
const retired={'lever-desk':'lever','pulley-desk':'pulley','incline-desk':'incline','buoyancy-lab':'buoyancy','specific-heat-desk':'heat','solubility-desk':'solubility','metal-activity-desk':'metal'};
for(const [old,lab] of Object.entries(retired)){
 const d=doc(`tools/${old}/index.html`);
 assert.match(d.querySelector('meta[name="robots"]')?.content||'',/noindex/,old+' redirect is noindex');
 assert.equal(d.querySelector('meta[http-equiv="refresh"]')?.content,`0; url=../lab/${lab}/`,old+' redirects');
 assert.equal(d.querySelector('link[rel="canonical"]')?.href,`https://www.bhcs.com.tw/tools/lab/${lab}/`,old+' canonical');
 assert(!directory.querySelector(`a[href="../${old}/"]`)&&!resources.querySelector(`a[href="tools/${old}/"]`),old+' not listed');
 assert(!read('sitemap.xml').includes(`/tools/${old}/<`),old+' not in sitemap');
}
console.log('PASS seven retired desks redirect to their tools/lab replacements');
