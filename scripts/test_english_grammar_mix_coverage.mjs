import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import * as core from '../assets/english-grammar/core.js';
import { TOPICS, ALL_TOPICS } from '../assets/english-grammar/topics.js';

const html = readFileSync(new URL('../tools/english-grammar-mix.html', import.meta.url), 'utf8');
const logic = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^import.*$/gm, '');
const sorted = [7, 8, 9].flatMap(grade => TOPICS.filter(t => t.grade === grade));
const codeFor = (count, tr=0, modern=true) => core.buildMixSheet(sorted, {
  level:2, tense:'M', abbr:'F', zh:false, seed:10125, count, tr,
  ...(modern ? {auditR2:true, canSplit:true, canShort:true} : {})
}).code;

function page(code) {
  const boxes = sorted.map(t => ({ value:t.id, checked:false }));
  const elements = new Map();
  const element = name => {
    if (!elements.has(name)) elements.set(name, {
      value: name === 'title' ? '英文文法總複習' : name === 'org' ? '百宏文教' : '',
      handlers:{}, classList:{remove(){}, add(){}},
      append(){},
      replaceChildren(){this.innerHTML='';},
      addEventListener(e, fn){this.handlers[e]=fn;},
      focus(){this.focused=true;}, closest(){return null;},
    });
    return elements.get(name);
  };
  const document = {
    createElement: () => ({}), getElementById: element,
    querySelectorAll(sel) { return sel.endsWith(':checked') ? boxes.filter(x => x.checked) : boxes; },
    querySelector() { return {value:[1,2,3].find(n => element('lv'+n).checked) ?? 2}; },
  };
  const api = {setSheet(s){this.sheet=s;}};
  runInNewContext(logic, {
    ...core, PUBLIC:TOPICS, ALL_TOPICS, document, Option:class {},
    URLSearchParams, location:{search:'?code='+code},
    installOnlinePractice:()=>api,
  });
  return { element, api, boxes };
}
const headings = p => [...p.element('sheet').innerHTML.matchAll(/<h3>([^<]*)/g)].map(m=>m[1]);
const publicRender = code => {
  const p = page(code);
  assert.equal(p.element('codeIn').value, code);
  const decoded = core.decodeMixCode(code, TOPICS);
  const expected = core.buildMixSheet(decoded.topics.map(k=>TOPICS.find(x=>x.id===k)), decoded.opts);
  // The production renderer must not silently change selected topics, questions, order or translation.
  for (const prop of ['sections','translation','total']) assert.deepEqual(p.api.sheet[prop], expected[prop]);
  assert.equal(p.api.sheet.code, code);
  return p;
};

test('actual mixed-sheet coverage, section labels through all 44 topics and both code versions',()=>{
  assert.equal(sorted.length,44);
  const cases = {20:'二十、',21:'二十一、',30:'三十、',44:'四十四、',50:'四十四、'};
  for (const modern of [false,true]) for (const [amount,last] of Object.entries(cases)) {
    const p = publicRender(codeFor(Number(amount),0,modern));
    assert.equal(headings(p).at(-1),last);
    assert.doesNotMatch(p.element('sheet').innerHTML,/undefined/);
    const covered = sorted.slice(0,Math.min(Number(amount),44));
    assert.match(p.element('topicHint').textContent,new RegExp('文法題涵蓋 '+covered.length+'／44'));
    const expectedTitles='文法題：'+covered.map(t=>t.title).join('、');
    assert.equal(p.element('sheet').innerHTML.match(/id="paperCoverage">([^<]+)/)[1],expectedTitles);
  }
  const p=publicRender(codeFor(30));
  assert.match(p.element('topicHint').textContent,/本卷文法題未涵蓋/);
  assert.ok(p.element('topicHint').textContent.includes(sorted[43].title));
  const beforeTeacher = p.element('sheet').innerHTML;
  p.element('verT').checked = true;
  p.element('form').handlers.change({target:p.element('verT')});
  assert.match(p.element('sheet').className,/teacher/);
  assert.equal(p.element('sheet').innerHTML.replace('<span class="teacher-tag">教用版</span>', ''),beforeTeacher);
  assert.equal(p.element('codeIn').value,codeFor(30));
  assert.equal(p.element('raiseTopicCount').hidden,false);
  assert.equal(p.element('raiseTopicCount').textContent,'將題數提高到 44 題');
  p.element('raiseTopicCount').handlers.click();
  assert.equal(p.element('count').value,44);
  assert.equal(p.api.sheet.total,44);
  assert.equal(p.api.sheet.opts.seed,10125);
  assert.equal(p.element('raiseTopicCount').hidden,true);
  assert.equal(p.element('count').focused,true);
  assert.equal(p.boxes.filter(x=>x.checked).length,44);
});

test('translation-only coverage and optional translation do not imply other topics are covered',()=>{
  const ext=publicRender(codeFor(20,5));
  assert.equal(headings(ext).at(-1),'二十一、整句翻譯：把中文句子翻成英文。');
  assert.match(ext.element('topicHint').textContent,/文法題涵蓋 20／44.*整句翻譯涵蓋 5／44/);
  assert.equal(ext.api.sheet.total,20);
  assert.equal(ext.api.sheet.translation.items.length,5);
  const only=publicRender(codeFor(20,core.TR_ONLY));
  assert.equal(only.api.sheet.sections.length,0);
  assert.equal(headings(only).length,1);
  assert.match(only.element('topicHint').textContent,/整句翻譯涵蓋 20／44/);
  assert.doesNotMatch(only.element('topicHint').textContent,/文法題涵蓋/);
  assert.equal(only.api.sheet.total,20);
  assert.equal(only.element('raiseTopicCount').hidden,false);
  only.element('raiseTopicCount').handlers.click();
  assert.equal(only.api.sheet.translation.items.length,44);
  assert.match(only.element('topicHint').textContent,/整句翻譯涵蓋 44／44/);
});
