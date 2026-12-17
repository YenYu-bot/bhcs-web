import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { parseCustomWords, customSpellingIndex } from "../game/custom-words.mjs";

const samples = "cat 貓\ndog,狗\napple｜蘋果\nice cream | 冰淇淋\nbanana 香蕉 ba-ta-ta\nship 船\nICE CREAM | 冰品\nboat | 船\nice cream 冰淇淋\nfish || 魚";
const {rows,warnings} = parseCustomWords(samples);
assert.deepEqual(rows.map(({en,zh})=>[en,zh]), [
  ["cat","貓"],["dog","狗"],["apple","蘋果"],["ice cream","冰淇淋"],["banana","香蕉"],["ship","船"],
]);
assert.equal(rows[4].split, undefined);
assert.deepEqual(warnings.map(w=>w.number),[5,7,8,9,10]);
assert.equal(parseCustomWords("Banana | 香蕉 | ba-na-na").rows[0].split,"Ba-na-na");
assert.equal(parseCustomWords("have a look | 看 一 看").rows[0].zh,"看 一 看");
assert.equal(parseCustomWords("T-shirt | T 恤 | T-shirt").rows[0].split,undefined);
assert.equal(parseCustomWords("ICE  CREAM | 冰淇淋").rows.length,0);
const longList = Array.from({length:102}, (_, i) => "word"+String.fromCharCode(97+Math.floor(i/26),97+i%26)+" | 意思"+i).join("\n");
assert.equal(parseCustomWords(longList).rows.length,100);
assert.equal(parseCustomWords(longList).warnings.length,1);

const src = readFileSync(new URL("../game/main.js",import.meta.url),"utf8");
assert.match(src,/import\{parseCustomWords,customSpellingIndex\}/);
assert.match(src,/customWords:L,customPreview,/);
assert.match(src,/出題清單預覽/);
const parser = src.slice(src.indexOf("function um("),src.indexOf("var J7="));
const generator = src.slice(src.indexOf("function N7("),src.indexOf("var L7="));
const context = {
  parseCustomWords, customSpellingIndex, Math:{random:()=>0.8}, Le:()=>[],U7:()=>[],
  l: items=>items.includes("meaning") ? "meaning" : items.at(-1), G: items=>items, o:(lo, hi)=>Math.min(lo+2,hi),
  g:(topic,question,answer)=>({topic,question,answer}), Re:()=>true,
};
const make=vm.runInNewContext(parser+generator+"(s, type)=>N7('g3',['type:'+type],um(s).rows,'han',0)",context);
const basic="cat 貓\ndog 狗\napple 蘋果\n";
assert.equal(make(basic+"ice cream | 冰淇淋","meaning").answer,"ice cream");
assert.match(make(basic+"ice cream | 冰淇淋","meaning").question,/冰淇淋/);
assert.match(make(basic+"ice cream | 冰淇淋","spelling").answer,/^[a-z]$/i);
assert.equal(make(basic+"banana 香蕉 ba-ta-ta","split").answer,"banana");
assert.equal(make(basic+"banana 香蕉 ba-na-na","split").answer,"ba-na-na");
console.log("Custom English import and shipped question generator checks passed.");
