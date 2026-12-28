// Original vocabulary and additive-resource integration contract.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const assertResourceDirectoryTotal=require('./resource-directory-test-support.cjs');
const root=path.resolve(__dirname,'..'),file='tools/english-vocabulary-109-115.html';
const html=fs.readFileSync(path.join(root,file),'utf8'),resources=fs.readFileSync(path.join(root,'ziyuan.html'),'utf8');
const bank=JSON.parse(html.match(/<script id="question-bank" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const approved='69585560d3e2ef2d0c10e9c85d1f4d334126d9cc6fee999c50d035be8a9c0f11';
assert.equal(hash(JSON.stringify(bank.map(({id,year,number,text,segments,options,answer})=>({id,year,number,text,segments,options,answer})))),approved,'All 80 approved source texts, underlines, options and answers are unchanged');
assert.equal(bank.length,80);assert.equal(new Set(bank.map(q=>q.id)).size,80);assert.equal(new Set(bank.map(q=>q.text.replace(/\s+/g,' '))).size,80);
const keys={115:'BCBADACBCD',114:'CAACCDDABA',113:'BABBDCDCAB',112:'ACCBDDBAAD',111:'BACAACBDDB',110:'CCAADDBDACBAACB',109:'BBDDBACDCCAADAB'};
for(const [year,answers] of Object.entries(keys)){const qs=bank.filter(q=>q.year===+year);assert.equal(qs.length,answers.length);assert.equal(qs.map(q=>q.answer).join(''),answers);for(let i=0;i<qs.length;i++)assert.equal(qs[i].number,i+1);}
for(const q of bank){assert.equal(q.options.length,4);assert.ok(q.options.every(o=>o.length));assert.equal(q.segments.map(s=>s.text).join(''),q.text);}
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m=>!m[0].includes('type="application/json"')).map(m=>m[1]);for(const src of scripts)new vm.Script(src);
const sandbox={module:{exports:{}}};vm.runInNewContext(scripts.find(s=>s.includes("const VERSION='BHV1'")),sandbox);const core=sandbox.module.exports;
const years=[109,110,111,112,113,114,115];for(let mask=1;mask<128;mask++){const selected=years.filter((_,i)=>mask&(1<<i));for(const count of [10,20,30,50,'all']){const exam=core.createExam(bank,selected,count),pool=bank.filter(q=>selected.includes(q.year));assert.equal(exam.length,count==='all'?pool.length:Math.min(count,pool.length));assert.equal(new Set(exam.map(q=>q.id)).size,exam.length);assert.ok(exam.every(q=>selected.includes(q.year)));assert.equal(JSON.stringify(core.decodeExam(bank,core.encodeExam(bank,exam))),JSON.stringify(exam));}}
for(let i=0;i<1000;i++){const e=core.createExam(bank,years,20);assert.equal(e.length,20);assert.equal(new Set(e.map(q=>q.id)).size,20);}
for(const c of ['BHV1-0.0','BHV1-zz','BHV2-0','BHV1-','BHV1--1','<script>'])assert.throws(()=>core.decodeExam(bank,c));assert.throws(()=>core.createExam(bank,[],10));assert.equal(core.grade(bank,Object.fromEntries(bank.map(q=>[q.id,q.answer]))).correct,80);assert.equal(core.grade(bank,{}).answered,0);
const legacy={"res-math":"07a9d53914885f568348e851dc5a3974a105e1ef75d6ed80807b28e3c3df3c2f","res-elem-science":"6024cb5618f0d2b612e2c0f4ea662ae65e7ffbe4db4d1850fe0b8f9fcf5de167","res-jh-math":"852fd743f2d6256243365e7ef8adfd1251463e340cdeadf3801f1a7cdf1f3bd5","res-science":"61179bce668434a3d30189aae4b15994a9f5ed4540b4d0ad3f1f1947581b9284","res-english":"32ba828f0b0bfc912e7838b51f6e5f67a71f919795376ea5cd7268a3feac0c50","res-hs-math":"3a9f58b0bae1ad29d0e89625d61599da14da57de687b4ae4df36bf5e8300e52c","res-exam":"eecc45ace7ee096aa2d8ea649dcb5729eadd7f5afd013cac0203edbcbb3f8290"};for(const [id,expected] of Object.entries(legacy)){const match=[...resources.matchAll(/<section class="res-sec" id="([^"]+)">[\s\S]*?<\/section>/g)].find(m=>m[1]===id);assert.ok(match,id+' retained');if(id==='res-science'){
 // The authorized catalog cutovers change only this one legacy category.
 assert.equal(expected,'61179bce668434a3d30189aae4b15994a9f5ed4540b4d0ad3f1f1947581b9284');
 // 2026-12-27 P0-R1: restore prior lead copy and strip per-link data-search-terms added by build_science.mjs.
 const newLead='新版引導實驗桌採任務、操作、研究手冊與概念檢核流程；操作紀錄只存在本機瀏覽器，不需登入、不上傳學生資料。';
 const oldLead='新一批探究教材採任務、操作、紀錄與檢核流程；原有演示工具持續保留。';
 // 2026-12-27 approved pressure free-play cutover: exact revised lead and single old-notebook link.
 const freeLead="可自由操作，也有引導實驗桌供選擇；操作紀錄只存在本機瀏覽器，不需登入、不上傳學生資料。";
 const freePressure="<li><a href=\"tools/lab/pressure/\" data-search-terms=\"壓力與流體 自由拖動水下探頭、選擇液體、推拉密閉針筒，或調整大氣壓；比較即時數值與曲線，余老師提供可關閉的操作提示。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-pressure\">水壓與氣壓實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-pressure\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/pressure/legacy.html\">舊版水壓與氣壓研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousPressure="<li><a href=\"tools/lab/pressure/\" data-search-terms=\"壓力與流體 先操作托里切利水銀氣壓計，再移動水下探頭比較表壓與絕對壓力，最後推拉密閉針筒觀察氣體壓縮。 自然互動 自然實驗 互動實驗\">水壓與氣壓實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeLead).length-1,1,'free-play res-science lead appears once');
 assert.equal(match[0].split(freePressure).length-1,1,'exact pressure free-play and old notebook row appears once');
 const freeMicro="<li><a href=\"tools/lab/microscope/\" data-search-terms=\"細胞與觀察 自由拖動玻片、操作粗細輪和光圈、切換物鏡與兩種細胞標本；比較成像方向、視野及複式與解剖顯微鏡。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-microscope\">顯微鏡實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-microscope\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/microscope/legacy.html\">舊版顯微鏡研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousMicro="<li><a href=\"tools/lab/microscope/\" data-search-terms=\"細胞與觀察 比較玻片和視野裡的像，用粗、細調節輪對焦，轉換物鏡看倍率與視野，調整光圈，觀察洋蔥表皮和水蘊草，再比較複式與解剖顯微鏡。 自然互動 自然實驗 互動實驗\">顯微鏡實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMicro).length-1,1,'exact microscope free-play and old notebook row appears once');
 const freeEnergy="<li><a href=\"tools/lab/energy/\" data-search-terms=\"力學與能量 直接拖動或播放小車下滑，自訂質量、起始高度和摩擦生熱比例，讓位能、動能、熱能、速率即時連動並比較同位置的不同設定。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-energy\">能量轉換實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-energy\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/energy/legacy.html\">舊版能量轉換研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousEnergy="<li><a href=\"tools/lab/energy/\" data-search-terms=\"力學與能量 推車從斜坡滑下，看位能、動能和摩擦生熱怎麼交換；有摩擦時能量沒有消失，位能＋動能＋熱一直不變。 自然互動 自然實驗 互動實驗\">能量轉換實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEnergy).length-1,1,'exact energy free-play and old notebook row appears once');
 const freeBuoy="<li><a href=\"tools/lab/buoyancy/\" data-search-terms=\"浮力與排液量測 拖動鋁塊比較浸入程度、深度、液體密度與排液重；增減砝碼，即時比較同一密封盒在清水和濃鹽水的浮沉。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-buoyancy\">浮力實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-buoyancy\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/buoyancy/legacy.html\">舊版浮力研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousBuoy="<li><a href=\"tools/lab/buoyancy/\" data-search-terms=\"浮力與排液量測 把鋁塊慢慢放進清水和濃鹽水，用彈簧秤量出浮力和排開液體的重量；再調整密封盒的質量，找出浮與沉的規律。 自然互動 自然實驗 互動實驗\">浮力實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeBuoy).length-1,1,"exact buoyancy free-play and old notebook row appears once");
 const freePhoto="<li><a href=\"tools/lab/photosynthesis/\" data-search-terms=\"養分與光合作用 自由移動檯燈、調整二氧化碳與水溫，即時比較水蘊草的氣泡速率，觀察光合作用的限制因素。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-photosynthesis\">光合作用實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-photosynthesis\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/photosynthesis/legacy.html\">舊版光合作用研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousPhoto="<li><a href=\"tools/lab/photosynthesis/\" data-search-terms=\"養分與光合作用 改變光照、二氧化碳和水溫，數水蘊草冒出的氧氣泡，找出是哪個條件限制了光合作用。 自然互動 自然實驗 互動實驗\">光合作用實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePhoto).length-1,1,"exact photosynthesis free-play and old notebook row appears once");
 const freeQuake="<li><a href=\"tools/lab/earthquake/\" data-search-terms=\"板塊與地震 拖動板塊觀察三種邊界、移動測站比較 P 與 S 波到達時間，自由切換 1～3 站找震央。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-earthquake\">板塊與地震實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-earthquake\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/earthquake/legacy.html\">舊版板塊與地震研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousQuake="<li><a href=\"tools/lab/earthquake/\" data-search-terms=\"板塊與地震 比較三種板塊邊界的震源深淺，用 P 波與 S 波的時間差推算距離，再用三個測站找出震央。 自然互動 自然實驗 互動實驗\">板塊與地震實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeQuake).length-1,1,"exact earthquake free-play and old notebook row appears once");
 const freeGenetics="<li><a href=\"tools/lab/genetics/\" data-search-terms=\"遺傳 自由搭配豌豆親代、點選棋盤方格觀察配子組合，試交高莖豌豆並比較理論機率與抽樣結果。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-genetics\">遺傳實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-genetics\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/genetics/legacy.html\">舊版遺傳研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousGenetics="<li><a href=\"tools/lab/genetics/\" data-search-terms=\"遺傳 用棋盤方格排出豌豆高莖與矮莖的子代基因型，做試交，再比較理論機率和實際抽樣。 自然互動 自然實驗 互動實驗\">遺傳實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeGenetics).length-1,1,"exact genetics free-play and old notebook row appears once");
 const freeCell="<li><a href=\"tools/lab/cell-division/\" data-search-terms=\"細胞分裂與生殖 自由切換有絲分裂與減數分裂、拖動染色體觀察分離，並比較每個細胞的染色體數和 DNA 相對量。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-cell-division\">細胞分裂實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-cell-division\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/cell-division/legacy.html\">舊版細胞分裂研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousCell="<li><a href=\"tools/lab/cell-division/\" data-search-terms=\"細胞分裂與生殖 一步一步看有絲分裂和減數分裂：細胞數、染色體數和 DNA 量怎麼變，同源染色體什麼時候分開。 自然互動 自然實驗 互動實驗\">細胞分裂實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeCell).length-1,1,"exact cell division free-play and old notebook row appears once");
 const freeCirc="<li><a href=\"tools/lab/circulation/\" data-search-terms=\"運輸作用 直接點選四條主要血管追蹤肺循環與體循環，拖動運動強度觀察心跳、每搏輸出量和心輸出量。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-circulation\">血液循環實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-circulation\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/circulation/legacy.html\">舊版血液循環研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousCirc="<li><a href=\"tools/lab/circulation/\" data-search-terms=\"運輸作用 沿著血液走一圈：分辨肺循環與體循環、動脈與靜脈，再比較運動時的心跳與心輸出量。 自然互動 自然實驗 互動實驗\">血液循環實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeCirc).length-1,1,"exact circulation free-play and old notebook row appears once");
 const freeNerve="<li><a href=\"tools/lab/nerve-reflex/\" data-search-terms=\"協調作用 實際觸發膝跳、縮手和接球，觀察訊號經脊髓或大腦的路徑；拖尺比較落下距離和反應時間，也可試玩接尺。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-nerve-reflex\">神經反射實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-nerve-reflex\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/nerve-reflex/legacy.html\">舊版神經反射研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousNerve="<li><a href=\"tools/lab/nerve-reflex/\" data-search-terms=\"協調作用 比較膝跳反射、縮手反射與接球的神經路線，看中樞在脊髓還是大腦，再用接尺實驗量反應時間。 自然互動 自然實驗 互動實驗\">神經反射實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeNerve).length-1,1,"exact nerve reflex free-play and old notebook row appears once");
 const freeHome="<li><a href=\"tools/lab/homeostasis/\" data-search-terms=\"恆定性 拖動環境溫度觀察皮膚血管與汗腺；自由比較進食、胰島素與運動對血糖的影響。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-homeostasis\">體內恆定實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-homeostasis\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/homeostasis/legacy.html\">舊版體內恆定研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousHome="<li><a href=\"tools/lab/homeostasis/\" data-search-terms=\"恆定性 天氣冷熱時身體怎麼維持 37 °C，飯後、胰島素不足與運動時血糖怎麼被拉回正常。 自然互動 自然實驗 互動實驗\">體內恆定實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeHome).length-1,1,"exact homeostasis free-play and old notebook row appears once");
 const freeEnzyme="<li><a href=\"tools/lab/enzyme/\" data-search-terms=\"酵素 自由移動試管至不同水浴、調整 pH，獨立比較兩份酵素樣本的活性與高溫變性。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-enzyme\">酵素實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-enzyme\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/enzyme/legacy.html\">舊版酵素研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousEnzyme="<li><a href=\"tools/lab/enzyme/\" data-search-terms=\"酵素 把唾液澱粉酶放進不同溫度與 pH，用碘液看澱粉有沒有被分解；高溫變性後冷卻也回不來。 自然互動 自然實驗 互動實驗\">酵素實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEnzyme).length-1,1,"exact enzyme free-play and old notebook row appears once");
 const freePlant="<li><a href=\"tools/lab/plant-exchange/\" data-search-terms=\"植物生理 拖動光照與氣孔開度、調整空氣濕度，觀察光合作用、呼吸作用、淨氧氣交換及蒸散。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-plant-exchange\">植物氣體交換實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-plant-exchange\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/plant-exchange/legacy.html\">舊版植物氣體交換研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousPlant="<li><a href=\"tools/lab/plant-exchange/\" data-search-terms=\"植物生理 改變光照、氣孔開度與濕度，比較葉子的光合作用、呼吸作用、淨氧氣交換與蒸散。 自然互動 自然實驗 互動實驗\">植物氣體交換實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePlant).length-1,1,"exact plant exchange free-play and old notebook row appears once");
 const freeEco="<li><a href=\"tools/lab/ecosystem/\" data-search-terms=\"生態 自由調整食物鏈能量傳遞比例，拖動時間與承載量，比較單一族群的成長曲線。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-ecosystem\">生態系實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-ecosystem\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/ecosystem/legacy.html\">舊版生態系研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousEco="<li><a href=\"tools/lab/ecosystem/\" data-search-terms=\"生態 看能量沿食物鏈每往上一層剩多少，再看兔子族群如何增加到環境承載量。 自然互動 自然實驗 互動實驗\">生態系實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEco).length-1,1,"exact ecosystem free-play and old notebook row appears once");
 const freeRate="<li><a href=\"tools/lab/reaction-rate/\" data-search-terms=\"反應速率與表面積 雙瓶同步比較接觸面積、濃度、溫度與催化劑，觀察氣泡、反應物及集氣活塞。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-reaction-rate\">反應速率實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-reaction-rate\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/reaction-rate/legacy.html\">舊版反應速率研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousRate="<li><a href=\"tools/lab/reaction-rate/\" data-search-terms=\"反應速率與表面積 只改變同質量大理石的顆粒大小，比較大塊、顆粒和粉末的模擬反應。模擬時間未經實驗校準。 自然互動 自然實驗 互動實驗\">反應速率實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeRate).length-1,1,"exact reaction rate free-play and old notebook row appears once");
 const freeSolubility="<li><a href=\"tools/lab/solubility/\" data-search-terms=\"物質與溶液 直接拖藥匙或量杯，自由改變溶質、水量與溫度，比較兩杯結晶、飽和與濃度。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-solubility\">溶解度實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-solubility\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/solubility/legacy.html\">舊版溶解度研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousSolubility="<li><a href=\"tools/lab/solubility/\" data-search-terms=\"物質與溶液 一匙一匙把教學溶質加進水裡，看杯底何時留下固體；再升溫、降溫、加水，分清溶解度、飽和與濃度。 自然互動 自然實驗 互動實驗\">溶解度實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeSolubility).length-1,1,"exact solubility free-play and old notebook row appears once");
 const freeHeat="<li><a href=\"tools/lab/heat/\" data-search-terms=\"熱量與比熱 同步加熱水和鐵或不同質量的鐵，比較同熱量下的溫度計液柱、熱量格與溫升。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-heat\">比熱實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-heat\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/heat/legacy.html\">舊版比熱研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousHeat="<li><a href=\"tools/lab/heat/\" data-search-terms=\"熱量與比熱 用同一個電熱板加熱水和鐵，看溫度計和溫度–時間圖比較誰升溫快；再只改質量，分清熱量、溫升與比熱。 自然互動 自然實驗 互動實驗\">比熱實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeHeat).length-1,1,"exact heat free-play and legacy row appears once");
 const freeRefraction="<li><a href=\"tools/lab/reflection-refraction/\" data-search-terms=\"光學 直接拖動雷射筆比較平面鏡反射、水與玻璃的光路，再觀察射向空氣時的臨界角與全反射。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-reflection-refraction\">光的反射與折射實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-reflection-refraction\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/reflection-refraction/legacy.html\">舊版光的反射與折射研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousRefraction="<li><a href=\"tools/lab/reflection-refraction/\" data-search-terms=\"光學 用法線量角，比較光在介面上反射與折射的方向，再觀察光從玻璃射入空氣時的臨界角與全反射。 自然互動 自然實驗 互動實驗\">光的反射與折射實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeRefraction).length-1,1,"exact refraction free-play and legacy row appears once");
 const freeNeutralization="<li><a href=\"tools/lab/neutralization/\" data-search-terms=\"酸鹼中和 同步操作兩支滴定管，比較濃度不同的鹼液、中和點、酚酞變色及過量離子。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-neutralization\">酸鹼中和實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-neutralization\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/neutralization/legacy.html\">舊版酸鹼中和研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousNeutralization="<li><a href=\"tools/lab/neutralization/\" data-search-terms=\"酸鹼中和 用虛擬滴定管比較中和點與酚酞變色，觀察濃度及酸鹼反應比例和滴定體積的關係。 自然互動 自然實驗 互動實驗\">酸鹼中和實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeNeutralization).length-1,1,"exact neutralization free-play and legacy row appears once");
 const freeIndicator="<li><a href=\"tools/lab/indicator/\" data-search-terms=\"物質與化學 拖動滴管或點五支試管，比較石蕊、酚酞與廣用指示劑的顏色；各組新溶液分開觀察。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-indicator\">酸鹼指示劑實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-indicator\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/indicator/legacy.html\">舊版酸鹼指示劑研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousIndicator="<li><a href=\"tools/lab/indicator/\" data-search-terms=\"物質與化學 把石蕊、酚酞和廣用指示劑滴進五種溶液，用顏色判斷酸鹼性與強弱。 自然互動 自然實驗 互動實驗\">酸鹼指示劑實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeIndicator).length-1,1,"exact indicator free-play and legacy row appears once");
 const freeLens="<li><a href=\"tools/lab/lens/\" data-search-terms=\"光學與透鏡成像 自由拖動蠟燭與光屏，觀察凸透鏡及凹透鏡的兩條主光線、對焦、實像和虛像。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-lens\">透鏡成像實驗桌</a> <span class=\"science-new\">自由操作實驗</span><details class=\"subtle\" id=\"previous-lens\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/lab/lens/legacy.html\">舊版透鏡成像研究手冊與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 const previousLens="<li><a href=\"tools/lab/lens/\" data-search-terms=\"光學與透鏡成像 分別移動物體和光屏，比較凸透鏡、凹透鏡的實像與虛像，觀察對焦與成像倍率。 自然互動 自然實驗 互動實驗\">透鏡成像實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeLens).length-1,1,"exact lens free-play and legacy row appears once");
 const beforeFreePlay=match[0].replace(freeLead,newLead).replace(freePressure,previousPressure).replace(freeMicro,previousMicro).replace(freeEnergy,previousEnergy).replace(freeBuoy,previousBuoy).replace(freePhoto,previousPhoto).replace(freeQuake,previousQuake).replace(freeGenetics,previousGenetics).replace(freeCell,previousCell).replace(freeCirc,previousCirc).replace(freeNerve,previousNerve).replace(freeHome,previousHome).replace(freeEnzyme,previousEnzyme).replace(freePlant,previousPlant).replace(freeEco,previousEco).replace(freeRate,previousRate).replace(freeSolubility,previousSolubility).replace(freeHeat,previousHeat).replace(freeRefraction,previousRefraction).replace(freeNeutralization,previousNeutralization).replace(freeIndicator,previousIndicator).replace(freeLens,previousLens);
 assert.equal(beforeFreePlay.split(newLead).length-1,1,'P0-R1 res-science lead appears once');
 const withoutSearch=beforeFreePlay.replace(newLead,oldLead).replace(/ data-search-terms="[^"]*"/g,'');
 // 2026-12-22: one 國二理化 entry (the 小小科學實驗室 進階教室) joins 理化 on the resource page only; reverse exactly it and its two counts.
 const labSafety='<li><a href="tools/mini-lab/lab-safety.html" data-grades="g8">實驗室安全與器材（國二理化・小小科學實驗室進階教室）</a></li>';
 assert.equal(withoutSearch.split(labSafety).length-1,1,'exact 國二理化 lab-safety entry appears once');
 const beforeLabSafety=withoutSearch.replace(labSafety,'').replace('國中自然 · 互動教材<span class="count">52 項','國中自然 · 互動教材<span class="count">51 項').replace('理化 <small>36 項','理化 <small>35 項');
 assert.equal(hash(beforeLabSafety),'bbff1a82a9fc5bea9f0a1aa017309fd145b20316dbba25281d70d031be55c06b','exact catalog after pressure, reflection, seven-desk, friction-desk and physics lab-desk cutovers');
 }else if(id==='res-math'){
 // 2026-12-27 P0-R1: approved overview link in #res-math lead.
 const overview='<a href="tools/math/">數學出題器總覽 →</a>';
 assert.equal(match[0].split(overview).length-1,1,'P0-R1 res-math overview link appears once');
 assert.equal(hash(match[0].replace(overview,'')),expected,'res-math unchanged outside approved P0-R1 overview link');
 }else if(id==='res-elem-science'){
 // 2026-12-27 P0-R1: approved title disambiguation and search aliases on tools/mini-lab/.
 const elemTerms=' data-search-terms="國小自然 自然互動 自然實驗 互動實驗 小小研究員虛擬實驗室 過濾 酸鹼 密度 光合作用 太陽能"';
 const elemTitle='小小科學實驗室（國小七個動手實驗）',oldElemTitle='小小研究員虛擬實驗室（七個動手實驗）';
 assert.equal(match[0].split(elemTerms).length-1,1,'P0-R1 elem-science search terms appear once');
 assert.equal(match[0].split(elemTitle).length-1,1,'P0-R1 elem-science disambiguated title appears once');
 assert.equal(hash(match[0].replace(elemTerms,'').replace(elemTitle,oldElemTitle)),expected,'res-elem-science unchanged outside approved P0-R1 search/title update');
 }else if(id==='res-hs-math'){
 // 2026-12-27 P0-R1: approved overview link and data-grades="g10" on the 11 高一下・第二冊 links.
 const overview='<a href="tools/math/">總覽頁 →</a>';
 assert.equal(match[0].split(overview).length-1,1,'P0-R1 res-hs-math overview link appears once');
 assert.equal(match[0].split(' data-grades="g10"').length-1,11,'P0-R1 g10 tags appear on exactly 11 高一下 links');
 assert.equal(hash(match[0].replace(overview,'').replace(/ data-grades="g10"/g,'')),expected,'res-hs-math unchanged outside approved P0-R1 overview link and g10 tags');
 }else if(id==='res-english'){
 // Allow exactly the two CAP links and their count; retain the prior hash for everything else.
 const capRow="        <div class=\"trow\"><div class=\"tlabel\">會考專練</div><div class=\"tpills\"><a href=\"tools/english-cap-grammar.html\">會考情境文法</a><a href=\"tools/english-cap-reading.html\">歷屆會考閱讀測驗</a></div></div>\n";
 const countTitle='<h3>國中英文<span class="count">52 項</span></h3>';
 assert.equal(match[0].split(capRow).length-1,1,'exact CAP links appear once');
 assert.equal(match[0].split(countTitle).length-1,1,'derived English count appears once');
 // 2026-12-22: VocabMaster also serves 國小 and 高中 students, so its link carries those stages for the filter and the island map.
 const vocabMasterStages=' data-stages="國小 國中 高中" data-grades="g2 g3 g4 g6 elem g7 g8 g9 jh g10 g11 hs"';
 assert.equal(match[0].split('<a href="https://yenyu-bot.github.io/vocabmaster/"'+vocabMasterStages+' title=').length-1,1,'VocabMaster stage tags appear once, on its own link');
 // 2026-12-28: approved 百宏英文 entry (sign-in, students of 百宏 only) directly after the VocabMaster notice; reverse exactly it and its count.
 const baihongEnglish='<a href="https://yenyu-bot.github.io/vocabmaster/trial.html" data-stages="國小 國中 高中" data-grades="g2 g3 g4 g6 elem g7 g8 g9 jh g10 g11 hs" title="百宏學生的英文單字與拼讀練習，需用自己的帳號登入；登入後只看得到老師排給自己班級的教材。" aria-describedby="baihong-english-entry-note" target="_blank" rel="noopener">百宏英文（帳號登入）</a><p class="resource-entry-note" id="baihong-english-entry-note">百宏英文入口：百宏學生使用，需帳號登入，學生以學號登入。目前為新版試用，老師已排教材的班級才看得到內容。系統會保存練習進度；帳號取得請洽老師，紀錄的保存期限、查閱與刪除方式請洽櫃檯 04-2232-0448。</p>';
 assert.equal(match[0].split(baihongEnglish).length-1,1,'exact 百宏英文 entry appears once');
 assert.equal(hash(match[0].replace(baihongEnglish,'').replace(vocabMasterStages,'').replace(capRow,'').replace(countTitle,countTitle.replace('52 項','49 項'))),expected,'exact junior-high English with approved privacy notices and workbook scope guidance, excluding the separately checked CAP links and count');
 }else assert.equal(hash(match[0]),expected,id+' unchanged');}
assert.equal((resources.match(/href="tools\/english-vocabulary-109-115.html"/g)||[]).length,1);assert.match(resources,/'res-hs-english':\['高中','quiz'\]/);assertResourceDirectoryTotal(resources);assert.match(resources,/id="vocabulary-practice-note"/);
assert.match(html,/<link rel="canonical" href="https:\/\/www.bhcs.com.tw\/tools\/english-vocabulary-109-115.html">/);assert.ok(!html.includes('noindex'));assert.ok(!html.includes('隔離驗收版'));assert.ok(!html.includes('libfile_'));assert.ok(!html.includes('appgprj_'));assert.ok(!html.includes('several74727'));assert.ok(!html.includes('localStorage'));assert.ok(!html.includes('fetch('));assert.ok(!/\b(?:src|href)=["']https?:/.test(html.replace(/<a\b[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/,'')),'No external resource dependencies');
const workflow=fs.readFileSync(path.join(root,'.github/workflows/ci.yml'),'utf8');assert.match(workflow,/run: node scripts\/check_vocabulary_practice_browser.cjs/);assert.match(workflow,/name: vocabulary-practice-review/);assert.match(workflow,/poppler-utils/);
console.log('PASS: original 80-question bank and answers; 127 year subsets x 5 counts; 1000 shuffles; same-paper restore; source privacy; additive resource links; unchanged legacy categories; required browser/PDF CI.');
