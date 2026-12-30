// Regression contract for .github/workflows/ci.yml itself: triggers, concurrency, the required jobs,
// the CI Gate's fail-closed check, and that nothing the old serial workflows ran has gone missing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ciWorkflow, ciJobs } from './ci_workflow_test_support.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let tests = 0;
const test = (name, fn) => { fn(); tests++; console.log('PASS', name); };

const wf = ciWorkflow();
const jobs = ciJobs(wf);
const OPTIONAL = ['science-stations', 'science-motion'];
const REQUIRED = ['changes', 'browser-fonts', 'core', 'site', 'science-layout', 'science-stations', 'science-motion', 'science-guided', 'math-browser', 'math-regression', 'math-diversity'];

/** Top-level block of the workflow (e.g. "on", "concurrency") as raw text. */
function block(key) {
  const lines = wf.split('\n');
  const start = lines.findIndex((l) => l === `${key}:` || l.startsWith(`${key}: `));
  assert.ok(start >= 0, `top-level ${key} exists`);
  const out = [lines[start]];
  for (const l of lines.slice(start + 1)) { if (/^\S/.test(l)) break; out.push(l); }
  return out.join('\n');
}
const count = (s, needle) => s.split(needle).length - 1;

test('legacy standalone math workflow is removed so math runs only through CI Gate', () => {
  assert.equal(fs.existsSync(path.join(root, '.github/workflows/math-fix-regressions.yml')), false,
    'legacy math-fix-regressions.yml must stay deleted');
});

test('triggers: every pull request, pushes to main, and a manual run', () => {
  const on = block('on');
  assert.match(on, /\n {2}pull_request:\s*(\n|$)/, 'pull_request with no branch filter');
  assert.ok(!/\n {2}pull_request:\s*\n {4}branches/.test(on), 'pull_request is not limited to some base branches');
  assert.match(on, /\n {2}push:\n {4}branches: \[[^\]]*\bmain\b[^\]]*\]/, 'push to main');
  assert.match(on, /\n {2}workflow_dispatch:/, 'manual run');
});

test('concurrency: a PR re-push cancels its own older run; main runs are grouped per commit and never cancelled', () => {
  const c = block('concurrency');
  assert.ok(c.includes('group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.sha }}'), 'PR number, otherwise the commit');
  assert.ok(c.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' }}"), 'cancel only for pull requests');
  assert.ok(!c.includes('github.ref'), 'not grouped by branch: a third push to main would drop the queued second run');
});

test('the required jobs exist and CI Gate needs exactly them', () => {
  for (const id of REQUIRED) assert.ok(jobs[id], `job ${id}`);
  assert.ok(jobs.gate, 'gate job');
  assert.deepEqual([...jobs.gate.needs].sort(), [...REQUIRED].sort(), 'CI Gate needs every required job and nothing else');
  assert.deepEqual(Object.keys(jobs).filter((id) => id !== 'gate').sort(), [...REQUIRED].sort(), 'no job runs outside the gate');
});

test('CI Gate always runs, with narrowly authorized science skips', () => {
  const g = jobs.gate.text;
  assert.match(g, /(^|\n) {4}name: CI Gate\n/, 'fixed check name "CI Gate"');
  assert.match(g, /(^|\n) {4}if: always\(\)\n/, 'runs even when a job failed or was skipped');
  assert.ok(g.includes('RESULTS: ${{ toJSON(needs) }}'), 'reads every needed job result');
  assert.ok(g.includes('$jobs.changes.outputs.scope'));
  for (const id of OPTIONAL) {
    assert.deepEqual(jobs[id].needs, ['browser-fonts', 'changes']);
    assert.ok(jobs[id].text.includes("needs.changes.result != 'success' || needs.changes.outputs.scope != 'content-only'"));
  }
  for (const id of REQUIRED.filter(x => !OPTIONAL.includes(x))) {
    assert.ok(!jobs[id].text.includes("outputs.scope != 'content-only'"));
  }
});

test('every script the old serial workflows ran still runs exactly once', () => {
  const OLD_RESEARCHER = [
    'build_math_brand.mjs', 'build_resources.py', 'build_science.mjs', 'build_shell.py', 'build_site.mjs', 'build_sitemap.py',
    'check_math_brand_browser.cjs',
    'check_p4_vector_browser.cjs', 'check_researcher_composition.cjs',
    'check_resources.py', 'check_science_integration.cjs', 'check_site_browser.cjs', 'classify_math_drills.mjs',
  ];
  const OLD_MATH = ['math_local_check.mjs', 'test_math_drills.mjs', 'enforce_math_diversity.mjs', 'print_math_diversity_failures.cjs'];
  assert.equal(OLD_RESEARCHER.length, 13);
  for (const s of [...OLD_RESEARCHER, ...OLD_MATH]) {
    assert.equal(count(wf, `scripts/${s}`), 1, `scripts/${s} runs exactly once`);
    assert.ok(fs.existsSync(path.join(root, 'scripts', s)), `scripts/${s} exists`);
  }
  assert.equal(count(wf, 'npm test --prefix scripts'), 1, 'the unit test chain runs once');
  assert.equal(count(wf, 'run: git diff --exit-code\n'), 1, 'one build idempotence check');
  assert.ok(jobs.core.text.includes('git diff --exit-code -- docs/p2-math-validation'), 'P2 classification is checked');
});

test('every artifact the old workflows uploaded is still uploaded once, kept 14 days', () => {
  const REVIEW = [
    ['p2-math-validation', 'math-validation-artifacts/'], ['researcher-composition-review', 'composition-artifacts/'],
    ['public-site-review', 'site-artifacts/'],
    ['p1-math-brand-review', 'math-brand-artifacts/'], ['p4-vector-review', 'p4-vector-artifacts/'],
  ];
  assert.equal(REVIEW.length, 5);
  for (const [name, dir] of REVIEW) {
    assert.equal(count(wf, `name: ${name}\n`), 1, `${name} uploaded once`);
    assert.ok(wf.includes(`name: ${name}\n          path: ${dir}\n          retention-days: 14`), `${name} → ${dir}, 14 days`);
  }
  assert.equal(count(wf, 'name: math-validation-artifacts\n'), 1, 'the math diversity report is uploaded');
});

test('browser jobs install Chromium before their checks; every browser check gets the Playwright NODE_PATH', () => {
  for (const id of ['site', 'science-layout', 'science-stations', 'science-motion', 'science-guided', 'math-browser']) {
    const t = jobs[id].text;
    const install = t.indexOf('playwright install --with-deps chromium');
    assert.ok(install >= 0 && count(t, 'playwright install --with-deps chromium') === 1, `${id} installs Chromium once`);
    for (const m of t.matchAll(/run: node scripts\/(check_[a-z_0-9]+\.cjs)/g)) {
      assert.ok(m.index > install, `${m[1]} runs after the install in ${id}`);
      assert.match(t, new RegExp(`NODE_PATH: /tmp/bhcs-composition/node_modules\\n(?: {10}\\S.*\\n)*\\s+run: node scripts/${m[1].replace(/\./g, '\\.')}`), `${m[1]} has NODE_PATH`);
    }
  }
});

test('all browser install steps have bounded fail-closed timeouts', () => {
  const expected = {'site': 1, 'science-layout': 1, 'science-stations': 1, 'science-motion': 2, 'science-guided': 1, 'math-browser': 1};
  let total = 0;
  for (const [id, expectedCount] of Object.entries(expected)) {
    const t = jobs[id].text;
    const installs = [...t.matchAll(/^      - name: Install (?:Chromium[^\n]*|virtual display[^\n]*)\n[\s\S]*?(?=^      - |$(?![\s\S]))/gm)].map(m => m[0]);
    assert.equal(installs.length, expectedCount, id + ' retains every browser setup step');
    for (const install of installs) {
      assert.match(install, /^      - name: [^\n]+\n        timeout-minutes: 10\n        run: /);
      assert.ok(!/^        if:|continue-on-error:/m.test(install), id + ' setup cannot be skipped or ignored');
    }
    assert.ok(!t.includes('continue-on-error:'), id + ' setup failure cannot be ignored');
    assert.ok(jobs.gate.needs.includes(id), id + ' remains a required gate dependency');
    total += installs.length;
  }
  assert.equal(total, 7, 'six Chromium installs and one additional virtual display install');
});

test('browser jobs share a verified Noble font without allowing failed setup through', () => {
  const p = jobs['browser-fonts'].text;
  assert.equal(count(wf, 'scripts/install_ci_browser_fonts.sh fetch'), 1);
  assert.match(p, /timeout-minutes: 51\n        run: bash scripts\/install_ci_browser_fonts\.sh fetch /);
  assert.match(p, /uses: actions\/upload-artifact@v4[\s\S]*?name: bhcs-browser-fonts[\s\S]*?if-no-files-found: error/);
  assert.ok(!p.includes('continue-on-error:'));
  const expected = ['site', 'science-layout', 'science-stations', 'science-motion', 'science-guided', 'math-browser'];
  assert.equal(count(wf, 'scripts/install_ci_browser_fonts.sh install'), expected.length);
  for (const id of expected) {
    const { text: t, needs } = jobs[id];
    assert.deepEqual(needs, OPTIONAL.includes(id) ? ['browser-fonts', 'changes'] : ['browser-fonts'], id + ' waits for the artifact');
    assert.match(t, /uses: actions\/download-artifact@v4\n        timeout-minutes: 5\n        with:\n          name: bhcs-browser-fonts/);
    const install = t.indexOf('scripts/install_ci_browser_fonts.sh install');
    assert.ok(t.indexOf('actions/download-artifact@v4') < install);
    assert.ok(install < t.search(/run: (?:xvfb-run -a )?node scripts\//));
  }
  assert.match(jobs.site.text, /run: bash scripts\/install_ci_browser_fonts\.sh install .* poppler-utils/);
});

test('math regression: four shards cover every regression file exactly once', () => {
  const t = jobs['math-regression'].text;
  assert.match(t, /\n {6}fail-fast: false\n/, 'one failing shard does not hide the others');
  assert.match(t, /\n {8}shard: \[0, 1, 2, 3\]\n/, 'shards 0–3');
  assert.match(t, /\n {10}TOTAL: 4\n/, 'TOTAL matches the matrix');
  assert.ok(t.includes("find scripts/math-regressions -maxdepth 1 -name '*.mjs' ! -name helper.mjs | LC_ALL=C sort"), 'file list');
  assert.ok(t.includes('if (( i % TOTAL == SHARD )); then'), 'round-robin by index');
  const files = fs.readdirSync(path.join(root, 'scripts/math-regressions')).filter((f) => f.endsWith('.mjs') && f !== 'helper.mjs').sort();
  assert.ok(files.length > 0);
  const seen = new Map();
  for (let shard = 0; shard < 4; shard++) files.forEach((f, i) => { if (i % 4 === shard) seen.set(f, (seen.get(f) ?? 0) + 1); });
  assert.deepEqual([...seen.keys()].sort(), files, 'every file lands in a shard');
  assert.ok([...seen.values()].every((n) => n === 1), 'and in only one');
});

test('G7 equation layout regression runs in the site gate without replacing the public-site check', () => {
  const script = 'scripts/check_g7_equation_layout_browser.cjs';
  assert.equal(count(wf, script), 1);
  assert.ok(jobs.site.text.includes(`run: node ${script}`));
  assert.ok(fs.existsSync(path.join(root, script)));
  assert.ok(jobs.site.text.includes('run: node scripts/check_site_browser.cjs'));
});


test('friction efficiency lab desk browser gate is required and fail closed', () => {
  const script = 'scripts/check_friction_efficiency_lab_browser.cjs';
  assert.equal(count(wf, script), 1);
  assert.ok(jobs['science-stations'].text.includes(`run: node ${script}`));
  assert.ok(fs.existsSync(path.join(root, script)));
  assert.ok(!wf.includes('friction-efficiency-desk-artifacts/'));
  assert.ok(JSON.parse(fs.readFileSync(path.join(root, 'scripts/package.json'), 'utf8')).scripts.test.includes('node lab_friction_efficiency_model.test.mjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('solubility free-play gate remains additional to legacy notebook checks', () => {
  const script='scripts/check_solubility_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('specific heat free-play gate is additional and legacy notebooks remain covered', () => {
  const script='scripts/check_heat_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('reflection and refraction free-play gate is additional and legacy notebooks remain covered', () => {
  const script='scripts/check_refraction_free_play_browser.cjs';
  const legacy='scripts/check_reflection_refraction_desk_browser.cjs';
  assert.equal(count(wf,legacy),1);
  assert.ok(jobs['science-stations'].text.includes('node '+legacy));
  assert.ok(fs.readFileSync(path.join(root,legacy),'utf8').includes("runDesk('/tools/lab/reflection-refraction/legacy.html'"));
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('neutralization free-play gate is additional and legacy notebooks remain covered', () => {
  const script='scripts/check_neutralization_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('indicator free-play gate is additional and both original desk flows target legacy', () => {
  const script='scripts/check_indicator_free_play_browser.cjs';
  const legacy='scripts/check_lab_desks_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.equal(count(wf,legacy),1);
  assert.ok(jobs['science-stations'].text.includes('node '+legacy));
  assert.equal(count(fs.readFileSync(path.join(root,legacy),'utf8'),"'reaction-rate','indicator','color','eye','wave-sound','wave'].includes(id)?'legacy.html':''"),2);
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('lens free-play gate retains original notebook coverage', () => {
  const script='scripts/check_lens_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('mirror free-play gate retains original notebook coverage', () => {
  const script='scripts/check_mirror_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('color free-play gate retains both original shared desk and notebook paths', () => {
  const script='scripts/check_color_free_play_browser.cjs',legacy='scripts/check_lab_desks_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.equal(count(wf,legacy),1);
  assert.equal(count(fs.readFileSync(path.join(root,legacy),'utf8'),"'reaction-rate','indicator','color','eye','wave-sound','wave'].includes(id)?'legacy.html':''"),2);
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('eye free-play gate retains both original shared desk and notebook paths', () => {
  const script='scripts/check_eye_free_play_browser.cjs',legacy='scripts/check_lab_desks_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.equal(count(wf,legacy),1);
  assert.equal(count(fs.readFileSync(path.join(root,legacy),'utf8'),"'reaction-rate','indicator','color','eye','wave-sound','wave'].includes(id)?'legacy.html':''"),2);
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('wave-sound free-play gate retains both original shared desk and notebook paths', () => {
  const script='scripts/check_wave_sound_free_play_browser.cjs',legacy='scripts/check_lab_desks_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.equal(count(wf,legacy),1);
  assert.equal(count(fs.readFileSync(path.join(root,legacy),'utf8'),"'reaction-rate','indicator','color','eye','wave-sound','wave'].includes(id)?'legacy.html':''"),2);
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('wave free-play gate retains both original shared desk and notebook paths', () => {
  const script='scripts/check_wave_free_play_browser.cjs',legacy='scripts/check_lab_desks_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.equal(count(wf,legacy),1);
  assert.equal(count(fs.readFileSync(path.join(root,legacy),'utf8'),"'reaction-rate','indicator','color','eye','wave-sound','wave'].includes(id)?'legacy.html':''"),2);
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('spring-friction free-play gate preserves the independent legacy desk and notebook path', () => {
  const script='scripts/check_spring_friction_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='spring-friction'?'#scenes [data-side=B]'"));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('lever free-play gate preserves independent legacy desk and notebook path', () => {
  const script='scripts/check_lever_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='lever'?'#scene [data-weight]'"));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('pulley free-play gate preserves independent legacy relative drag and notebook path', () => {
  const script='scripts/check_pulley_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(wf.includes('node scripts/check_relative_lab_drag_browser.cjs'));
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_relative_lab_drag_browser.cjs'),'utf8').includes("runDesk('/tools/lab/pulley/legacy.html',"));
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='pulley'?'#scenes [data-handle]'"));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('incline free-play gate preserves original model and notebook path', () => {
  const script='scripts/check_incline_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  assert.ok(wf.includes('node scripts/check_science_notebook_browser.cjs'));
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='incline'?'#scenes [data-box-x]'"));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('friction efficiency free-play gate preserves original guided and relative drag checks', () => {
  const script='scripts/check_friction_free_play_browser.cjs';
  assert.equal(count(wf,script),1);
  assert.ok(jobs['science-stations'].text.includes('node '+script));
  assert.ok(fs.existsSync(path.join(root,script)));
  for(const legacy of ['scripts/check_friction_efficiency_lab_browser.cjs','scripts/check_relative_lab_drag_browser.cjs']){
    assert.ok(wf.includes('node '+legacy));
    assert.ok(fs.readFileSync(path.join(root,legacy),'utf8').includes("runDesk('/tools/lab/friction-efficiency/legacy.html',"));
  }
  assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='friction-efficiency'?'#scenes [data-box-x]'"));
  assert.ok(!jobs['science-stations'].text.includes('continue-on-error: true'));
});

test('motion graphs native gate retains all station checks and mandatory artifacts', () => {
 const station=jobs['science-motion'].text;
 assert.equal(count(station,'run: sudo apt-get install -y xvfb xauth'),1);
 assert.ok(station.indexOf('run: sudo apt-get install -y xvfb xauth')<station.indexOf('run: xvfb-run -a node scripts/check_motion_graphs_desk_browser.cjs'));
 assert.equal(count(station,'run: xvfb-run -a node scripts/check_motion_graphs_desk_browser.cjs'),1);
 assert.ok(station.indexOf('playwright install --with-deps chromium')<station.indexOf('run: xvfb-run -a node scripts/check_motion_graphs_desk_browser.cjs'));
 assert.ok(station.includes('name: motion-graphs-desk-review\n          path: motion-graphs-desk-artifacts/\n          retention-days: 14'));
 assert.ok(!station.includes('continue-on-error: true'));
 for(const old of ['friction_efficiency_lab'])assert.equal(count(jobs['science-stations'].text,`run: node scripts/check_${old}_browser.cjs`),1);
 assert.equal(count(jobs['science-stations'].text,'xvfb'),0,'motion graphs check lives only in science-motion');
 assert.ok(JSON.parse(fs.readFileSync(path.join(root,'scripts/package.json'),'utf8')).scripts.test.includes('npm run test:motion-graphs-desk'));
});



test('three desk entry navigation browser check is additive to the site gate',()=>{
 const t=jobs.site.text,script='run: node scripts/check_science_desk_entries_browser.cjs';
 assert.equal(count(wf,script),1); assert.ok(t.includes(script));
 assert.ok(t.includes('run: node scripts/check_site_browser.cjs'));
 assert.ok(t.includes('name: science-desk-entries-review\n          path: science-desk-entries-artifacts/\n          retention-days: 14'));
 assert.ok(!t.includes('continue-on-error:'));
 assert.ok(fs.existsSync(path.join(root,'scripts/check_science_desk_entries_browser.cjs')));
});

test('actual CI Gate jq rejects every unsuccessful or missing required job',()=>{
 const expression=jobs.gate.text.match(/jq -e '([^']+)'/)[1];
 const baseline=Object.fromEntries(REQUIRED.map(id=>[id,{result:'success'}]));
 baseline.changes.outputs={scope:'full'};
 const run=payload=>spawnSync('jq',['-e',expression],{input:JSON.stringify(payload),encoding:'utf8'});
 assert.equal(run(baseline).status,0);
 for(const id of REQUIRED){
  for(const result of ['failure','cancelled','skipped','pending']){
   const r=run({...baseline,[id]:{result}});assert.equal(r.status,1,`${id}: ${result}`);
  }
  const missing={...baseline};delete missing[id];assert.equal(run(missing).status,1,`${id}: missing`);
 }
 assert.equal(run({...baseline,unexpected:{result:'success'}}).status,1);
 const content={...baseline,changes:{result:'success',outputs:{scope:'content-only'}},
   ...Object.fromEntries(OPTIONAL.map(id=>[id,{result:'skipped'}]))};
 assert.equal(run(content).status,0);
 for(const scope of ['', 'unknown', 'full']) {
   assert.equal(run({...content,changes:{result:'success',outputs:{scope}}}).status,1);
 }
 for(const id of REQUIRED) {
   for(const result of ['failure','cancelled']) {
     assert.equal(run({...content,[id]:{...content[id],result}}).status,1);
   }
   if(!OPTIONAL.includes(id))assert.equal(run({...content,[id]:{...content[id],result:'skipped'}}).status,1);
   const missing={...content};delete missing[id];assert.equal(run(missing).status,1);
 }
});

console.log(`ci workflow: ${tests} tests passed`);

test('the seven retired desks have no browser gate or job; their redirects replace them', () => {
  for (const old of ['buoyancy_lab','lever_desk','pulley_desk','incline_desk','specific_heat_desk','solubility_desk','metal_activity_desk']) {
    assert.equal(count(wf, `check_${old}_browser.cjs`), 0, old + ' browser check removed');
    assert.ok(!fs.existsSync(path.join(root, `scripts/check_${old}_browser.cjs`)), old + ' script removed');
  }
  for (const id of ['specific-heat','solubility','metal-activity']) assert.equal(jobs[id], undefined, id + ' job removed');
  const tests = JSON.parse(fs.readFileSync(path.join(root, 'scripts/package.json'), 'utf8')).scripts.test;
  for (const old of ['buoyancy-lab','lever-desk','pulley-desk','incline-desk','specific-heat-desk','solubility-desk','metal-activity-desk']) assert.ok(tests.includes('npm run test:' + old), old + ' model tests still run');
});

test('balance free-play gate retains original shared desk and notebook checks',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_balance_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_balance_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='balance'||['microscope'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='balance'?'#molecule-trays [data-group]'"));
});

test('atom free-play gate retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_atom_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_atom_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='atom'||id==='balance'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='atom'?'#atom-scenes [data-side=B] svg'"));
});

test('newton free-play gate retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_newton_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_newton_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='newton'||id==='atom'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='newton'?'#scenes [data-side=B] .cart'"));
});

test('circuit free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_circuit_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_circuit_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='circuit'||id==='newton'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='circuit'?'#scenes [data-side=B] svg'"));
});

test('electric power free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_electric_power_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_electric_power_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='electric-power'||id==='circuit'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='electric-power'?'#scenes [data-side=B] svg'"));
});

test('electrolysis free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_electrolysis_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_electrolysis_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='electrolysis'||id==='electric-power'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='electrolysis'?'#scenes [data-kind=cell] svg'"));
});

test('electromagnetism free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_electromagnetism_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_electromagnetism_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='electromagnetism'||id==='electrolysis'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='electromagnetism'?'#scenes [data-side=B] svg'"));
});

test('electrostatics free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_electrostatics_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_electrostatics_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='electrostatics'||id==='electromagnetism'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='electrostatics'?'#scenes [data-side=B] svg'"));
});

test('equilibrium free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_equilibrium_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_equilibrium_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='equilibrium'||id==='electrostatics'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='equilibrium'?'#scenes [data-side=B] svg'"));
});

test('metal free play retains original desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_metal_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_metal_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='metal'?'#scenes [data-side=B] svg'"));
});

test('moon free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_moon_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_moon_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='moon'||id==='equilibrium'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='moon'?'#orbit .moon-handle'"));
});

test('motion free play retains three legacy entries and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_motion_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_motion_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='motion'?'#road .car'"));
});

test('motor free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_motor_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_motor_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='motor'||id==='moon'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='motor'?'#scenes [data-side=B] svg'"));
});

test('phase free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_phase_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_phase_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='phase'||id==='motor'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='phase'?'#scenes [data-side=B] svg'"));
});

test('stoichiometry free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_stoichiometry_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_stoichiometry_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='stoichiometry'||id==='phase'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='stoichiometry'?'#scenes [data-side=B] svg'"));
});

test('tides free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_tides_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_tides_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='tides'||id==='stoichiometry'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='tides'?'#scenes [data-side=B] svg'"));
});


test('seasons free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_seasons_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_seasons_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='seasons'||id==='tides'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='seasons'?'#scenes [data-side=B] svg'"));
});


test('weather free play retains original shared desk and notebook',()=>{
 assert.equal(count(jobs['science-stations'].text,'node scripts/check_weather_free_play_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_weather_free_play_browser.cjs')));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_lab_desks_browser.cjs'),'utf8').includes("id==='weather'||id==='seasons'"));
 assert.ok(fs.readFileSync(path.join(root,'scripts/check_science_notebook_browser.cjs'),'utf8').includes("station==='weather'?'#scenes [data-side=B] .weather-map'"));
});

test('GEPT microphone and recording regression runs in the existing site browser job',()=>{
 assert.equal(count(jobs.site.text,'node scripts/check_gept_recording_browser.cjs'),1);
 assert.ok(fs.existsSync(path.join(root,'scripts/check_gept_recording_browser.cjs')));
});
