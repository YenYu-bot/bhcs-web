'use strict';
const { runDesk, assert } = require('./lab_desk_browser_harness.cjs');
const route = '/tools/lab/buoyancy/legacy.html';
const legacyKey = 'bhcs.lab.buoyancy.v1';
const legacyObservations = [
  {device:'float', slots:2, mass:80, fluid:'water', outcome:'float', frac:.8},
  {device:'float', slots:4, mass:120, fluid:'water', outcome:'sink', frac:null},
  {device:'float', slots:4, mass:120, fluid:'brine', outcome:'stay', frac:null},
  {device:'float', slots:0, mass:40, fluid:'water', outcome:'float', frac:.4},
].map((row,i) => ({...row, n:i+1, at:'2026-11-20T08:00:00.000Z'}));

async function readSavedNotebook(p) {
  return p.evaluate(async key => {
    const ns = await new Promise((resolve,reject) => {
      const open = indexedDB.open('bhcs.lab.notebooks.v1');
      open.onsuccess=()=>resolve(open.result); open.onerror=()=>reject(open.error);
    });
    try {
      return await new Promise((resolve,reject) => {
        const tx=ns.transaction(ns.objectStoreNames[0]);
        const req=tx.objectStore(ns.objectStoreNames[0]).get(key);
        req.onsuccess=()=>resolve(req.result.value); req.onerror=()=>reject(req.error);
      });
    } finally { ns.close(); }
  }, legacyKey);
}

runDesk(route, async t => {
  const {p,mobile}=t;
  const press=sel=>mobile?p.locator(sel).tap():p.locator(sel).click();
  const beforeNext=async()=>assert.equal(await p.locator('#task-go').isVisible(), false);
  await press('#save'); await press('#task-go');
  await press('#lower-5'); await press('#lower-5'); await press('#save'); await press('#task-go');
  await p.locator('#calc-buoy').fill('0.5'); await p.locator('#calc-disp').fill('0.5'); await press('#check');
  await press('#task-go'); await press('#lower-5'); await press('#lower-5'); await press('#save'); await press('#task-go');
  assert.match(await t.kicker(), /任務 5/);
  assert.match(await t.text('#task-goal'), /清水中懸浮.*換濃鹽水/);

  let slots=0;
  async function select(n,fluid){
    while(slots<n){await press('#ballast-plus');slots++;}
    while(slots>n){await press('#ballast-minus');slots--;}
    await press('#pick-'+fluid);
  }
  async function record(n,fluid,label){
    await select(n,fluid); await press('#drop');
    assert.match(await t.text('#rig'),label);
    await press('#save');
  }
  // Explicit signal cannot be inherited from a drop animation for a different liquid.
  await p.emulateMedia({reducedMotion:'no-preference'});
  await press('#drop'); await press('#pick-brine'); await t.wait(1000);
  assert.equal(await p.locator('#drop').isEnabled(), true);
  await press('#save'); assert.equal(await t.text('#ev-count'),'3');
  await p.emulateMedia({reducedMotion:'reduce'});

  await record(2,'water',/浮在液面/);
  await record(4,'water',/沉到底/);
  await record(4,'brine',/懸浮在液體中/);
  await beforeNext();
  await record(3,'water',/懸浮在液體中/);
  await beforeNext();
  await record(2,'brine',/浮在液面/); // Different number of weights cannot substitute.
  await beforeNext();
  await record(3,'brine',/浮在液面/);
  assert.match(await t.kicker(),/已完成/);
  await t.noOverflow('float evidence');
  await press('#task-go');
  await t.quiz([1,0,2]);
  assert.match(await t.text('#finish-list'),/同一個 100 g 盒子在清水中懸浮，換濃鹽水後浮在液面/);
  await p.reload();
  await p.waitForSelector('html[data-notebook-ready]');
  assert.match(await t.kicker(), /已完成/);
  await press('#task-go');
  assert.match(await t.text('#finish-list'),/同一個 100 g/);

  // Import an actual old-shaped complete notebook, then reload without upgrading its evidence.
  const fixture={v:1,step:'quiz',p:10,saved:true,slots:4,ffluid:'brine',dropped:true,
    records:legacyObservations,done:['air','water','arch','brine','float','quiz'],
    calc:{buoy:'0.5',disp:'0.5'},quiz:{i:2,pick:2}};
  await p.evaluate(async ({key,fixture})=>{
    await new Promise((resolve,reject)=>{
      const req=indexedDB.deleteDatabase('bhcs.lab.notebooks.v1');
      req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('database did not close'));
    });
    localStorage.setItem(key,JSON.stringify(fixture));
  },{key:legacyKey,fixture});
  await p.reload();
  await p.waitForSelector('html[data-notebook-ready]');
  assert.match(await t.kicker(),/已完成/); assert.deepEqual(await readSavedNotebook(p),fixture);
  await press('#task-go');
  assert.match(await t.text('#finish-list'),/試了 4 次；保留舊版完成進度/);
  assert.doesNotMatch(await t.text('#finish-list'),/同一個 100 g/);
  assert.deepEqual(await readSavedNotebook(p),fixture);
}).catch(e=>{console.error(e);process.exitCode=1;});
