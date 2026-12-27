'use strict';
// 水壓與氣壓實驗桌：實際讀值、對照守門、自由探究、答題、舊紀錄與刷新。
const {runDesk,assert}=require('./lab_desk_browser_harness.cjs');
runDesk('/tools/lab/pressure/legacy.html',async t=>{
  const p=t.p, count=()=>t.text('#note-count');
  const select=async i=>{const l=p.locator('#observation-options label').nth(i);if(t.mobile)await l.tap();else await l.click();};
  const visible=()=>p.locator('#observation-choice').isVisible();
  const unchanged=async n=>{await t.save();assert.equal(await count(),String(n));};
  const wrongThenRight=async(n,wrong,correct)=>{
    assert.equal(await visible(),true);
    await unchanged(n); assert.match(await t.text('#bubble'),/先選出/);
    await select(wrong);await unchanged(n);
    await select(correct);await t.save();assert.equal(await count(),String(n+1));
  };

  assert.match(await t.kicker(),/任務 1/);
  assert.deepEqual(await t.readouts(),['101.3','76.0','真空']);
  // Early quiz cannot issue a conclusion before the three experiments.
  await p.locator('#steps button').nth(3).click();
  assert.equal(await p.locator('#quiz button').count(),0);
  await p.locator('#bubble button').click();
  assert.match(await t.kicker(),/任務 1/);
  // Out-of-order target is explored but not recorded until baseline exists.
  await t.tool();
  assert.deepEqual((await t.readouts()).slice(0,2),['80.0','60.0']);
  assert.equal(await visible(),false);
  await unchanged(0); assert.match(await t.text('#bubble'),/先收下對照組/);
  await t.tool(); await t.save(); await t.tool();
  assert.match(await t.text('#observation-comparison'),/76.0 cm.*60.0 cm/);
  await t.noOverflow('air observation');
  await wrongThenRight(1,0,1); await t.next();

  assert.match(await t.kicker(),/任務 2/);
  await t.btn(4); await unchanged(2); assert.match(await t.text('#bubble'),/0 m、1 m/);
  await t.btn(1);
  assert.deepEqual(await t.readouts(),['0.5','5.0','106.3']);
  await unchanged(2); // freely explore a depth outside the three evidence conditions
  await t.btn(0); await t.save();
  await t.btn(4); await unchanged(3);
  await t.btn(2); assert.deepEqual(await t.readouts(),['1','10.0','111.3']); await t.save();
  await t.btn(4); assert.deepEqual(await t.readouts(),['2','20.0','121.3']);
  assert.match(await t.text('#table'),/0 m.*0.0 kPa.*101.3 kPa.*1 m.*10.0 kPa.*111.3 kPa/);
  assert.match(await t.text('#observation-comparison'),/0.0 kPa.*10.0 kPa.*20.0 kPa/);
  // Modifying the measurement and returning must invalidate an unsubmitted answer.
  await select(0);await t.btn(2);await t.btn(4);assert.equal(await p.locator('#observation-options input:checked').count(),0);
  await select(0);await p.reload();await p.waitForSelector('html[data-notebook-ready]');
  await p.locator('#observation-options input').first().waitFor();
  assert.equal(await p.locator('#observation-options input:checked').count(),0);
  await t.noOverflow('water observation');
  await wrongThenRight(4,1,0);await t.next();

  assert.match(await t.kicker(),/任務 3/);
  await t.btn(2);await unchanged(5);
  await t.btn(0);await t.save();await t.btn(2);await unchanged(6);
  await t.btn(1);assert.deepEqual(await t.readouts(),['0.75','135.1','101.3']);await t.save();await t.btn(2);
  assert.deepEqual(await t.readouts(),['0.50','202.6','101.3']);
  assert.match(await t.text('#table'),/1.00 L.*101.3 kPa.*101.3 kPa·L.*0.75 L.*135.1 kPa.*101.3 kPa·L/);
  assert.match(await t.text('#observation-comparison'),/101.3 kPa.*135.1 kPa.*202.6 kPa/);
  await t.noOverflow('gas observation');
  for(const label of await p.locator('#observation-options label').all()) assert.ok((await label.boundingBox()).height>=44);
  await wrongThenRight(7,1,2);await t.next();
  await t.quiz([1,1,0,2]);
  assert.match(await t.text('#finish-list'),/76 cm.*60 cm.*20 kPa.*202\.6 kPa/);
  await p.locator('#finish-dialog [data-close]').click();
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');
  assert.equal(await count(),'8');
  await p.click('#open-notes');
  const records=await p.locator('#notes-body tr').allTextContents();
  assert.equal(records.length,8);
  assert.equal(records.filter(r=>r.includes('我的觀察：')).length,3);
  assert.match(records[1],/76.0 → 60.0 cm，變低/);
  assert.match(records[4],/每深 1 m 增加 10 kPa/);
  assert.match(records[7],/壓力加倍，乘積不變/);
  await p.locator('#notes-dialog [data-close]').click();
  // An old-format notebook already contains these eight evidence records but
  // no answers. Upgrading must not invent answers, reset, or require replay.
  const old=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('bhcs.lab.notebooks.v1',1);
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result, tx=db.transaction('notebooks','readwrite'), bucket=tx.objectStore('notebooks');
      const key='bhcs.lab.pressure.v1', get=bucket.get(key); let entry;
      get.onsuccess=()=>{entry=get.result;entry.value.records.forEach(r=>delete r.observation);entry.rev++;bucket.put(entry,key);};
      tx.oncomplete=()=>{db.close();resolve(entry.value);};tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }));
  assert.equal(old.records.length,8);assert.equal(old.done.length,4);
  await p.reload();await p.waitForSelector('html[data-notebook-ready]');
  assert.equal(await count(),'8');assert.match(await t.text('#task-go'),/看成果/);
  await p.click('#open-notes');
  const legacy=await p.locator('#notes-body tr').allTextContents();
  assert.equal(legacy.length,8);assert.equal(legacy.filter(r=>r.includes('我的觀察：')).length,0);
  await p.locator('#notes-dialog [data-close]').click();
}).catch(e=>{console.error(e);process.exit(1);});
