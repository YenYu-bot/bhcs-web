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
 const freePressure="<li><a href=\"tools/lab/pressure/\" data-search-terms=\"壓力與流體 自由拖動水下探頭、選擇液體、推拉密閉針筒，或調整大氣壓；比較即時數值與曲線，余老師提供可關閉的操作提示。 自然互動 自然實驗 互動實驗\">水壓與氣壓實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousPressure="<li><a href=\"tools/lab/pressure/\" data-search-terms=\"壓力與流體 先操作托里切利水銀氣壓計，再移動水下探頭比較表壓與絕對壓力，最後推拉密閉針筒觀察氣體壓縮。 自然互動 自然實驗 互動實驗\">水壓與氣壓實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeLead).length-1,1,'free-play res-science lead appears once');
 assert.equal(match[0].split(freePressure).length-1,1,'exact pressure free-play and old notebook row appears once');
 const freeMicro="<li><a href=\"tools/lab/microscope/\" data-search-terms=\"細胞與觀察 自由拖動玻片、操作粗細輪和光圈、切換物鏡與兩種細胞標本；比較成像方向、視野及複式與解剖顯微鏡。 自然互動 自然實驗 互動實驗\">顯微鏡實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMicro="<li><a href=\"tools/lab/microscope/\" data-search-terms=\"細胞與觀察 比較玻片和視野裡的像，用粗、細調節輪對焦，轉換物鏡看倍率與視野，調整光圈，觀察洋蔥表皮和水蘊草，再比較複式與解剖顯微鏡。 自然互動 自然實驗 互動實驗\">顯微鏡實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMicro).length-1,1,'exact microscope free-play and old notebook row appears once');
 const freeEnergy="<li><a href=\"tools/lab/energy/\" data-search-terms=\"力學與能量 直接拖動或播放小車下滑，自訂質量、起始高度和摩擦生熱比例，讓位能、動能、熱能、速率即時連動並比較同位置的不同設定。 自然互動 自然實驗 互動實驗\">能量轉換實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousEnergy="<li><a href=\"tools/lab/energy/\" data-search-terms=\"力學與能量 推車從斜坡滑下，看位能、動能和摩擦生熱怎麼交換；有摩擦時能量沒有消失，位能＋動能＋熱一直不變。 自然互動 自然實驗 互動實驗\">能量轉換實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEnergy).length-1,1,'exact energy free-play and old notebook row appears once');
 const freeBuoy="<li><a href=\"tools/lab/buoyancy/\" data-search-terms=\"浮力與排液量測 拖動鋁塊比較浸入程度、深度、液體密度與排液重；增減砝碼，即時比較同一密封盒在清水和濃鹽水的浮沉。 自然互動 自然實驗 互動實驗\">浮力實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousBuoy="<li><a href=\"tools/lab/buoyancy/\" data-search-terms=\"浮力與排液量測 把鋁塊慢慢放進清水和濃鹽水，用彈簧秤量出浮力和排開液體的重量；再調整密封盒的質量，找出浮與沉的規律。 自然互動 自然實驗 互動實驗\">浮力實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeBuoy).length-1,1,"exact buoyancy free-play and old notebook row appears once");
 const freePhoto="<li><a href=\"tools/lab/photosynthesis/\" data-search-terms=\"養分與光合作用 自由移動檯燈、調整二氧化碳與水溫，即時比較水蘊草的氣泡速率，觀察光合作用的限制因素。 自然互動 自然實驗 互動實驗\">光合作用實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousPhoto="<li><a href=\"tools/lab/photosynthesis/\" data-search-terms=\"養分與光合作用 改變光照、二氧化碳和水溫，數水蘊草冒出的氧氣泡，找出是哪個條件限制了光合作用。 自然互動 自然實驗 互動實驗\">光合作用實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePhoto).length-1,1,"exact photosynthesis free-play and old notebook row appears once");
 const freeQuake="<li><a href=\"tools/lab/earthquake/\" data-search-terms=\"板塊與地震 拖動板塊觀察三種邊界、移動測站比較 P 與 S 波到達時間，自由切換 1～3 站找震央。 自然互動 自然實驗 互動實驗\">板塊與地震實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousQuake="<li><a href=\"tools/lab/earthquake/\" data-search-terms=\"板塊與地震 比較三種板塊邊界的震源深淺，用 P 波與 S 波的時間差推算距離，再用三個測站找出震央。 自然互動 自然實驗 互動實驗\">板塊與地震實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeQuake).length-1,1,"exact earthquake free-play and old notebook row appears once");
 const freeGenetics="<li><a href=\"tools/lab/genetics/\" data-search-terms=\"遺傳 自由搭配豌豆親代、點選棋盤方格觀察配子組合，試交高莖豌豆並比較理論機率與抽樣結果。 自然互動 自然實驗 互動實驗\">遺傳實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousGenetics="<li><a href=\"tools/lab/genetics/\" data-search-terms=\"遺傳 用棋盤方格排出豌豆高莖與矮莖的子代基因型，做試交，再比較理論機率和實際抽樣。 自然互動 自然實驗 互動實驗\">遺傳實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeGenetics).length-1,1,"exact genetics free-play and old notebook row appears once");
 const freeCell="<li><a href=\"tools/lab/cell-division/\" data-search-terms=\"細胞分裂與生殖 自由切換有絲分裂與減數分裂、拖動染色體觀察分離，並比較每個細胞的染色體數和 DNA 相對量。 自然互動 自然實驗 互動實驗\">細胞分裂實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousCell="<li><a href=\"tools/lab/cell-division/\" data-search-terms=\"細胞分裂與生殖 一步一步看有絲分裂和減數分裂：細胞數、染色體數和 DNA 量怎麼變，同源染色體什麼時候分開。 自然互動 自然實驗 互動實驗\">細胞分裂實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeCell).length-1,1,"exact cell division free-play and old notebook row appears once");
 const freeCirc="<li><a href=\"tools/lab/circulation/\" data-search-terms=\"運輸作用 直接點選四條主要血管追蹤肺循環與體循環，拖動運動強度觀察心跳、每搏輸出量和心輸出量。 自然互動 自然實驗 互動實驗\">血液循環實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousCirc="<li><a href=\"tools/lab/circulation/\" data-search-terms=\"運輸作用 沿著血液走一圈：分辨肺循環與體循環、動脈與靜脈，再比較運動時的心跳與心輸出量。 自然互動 自然實驗 互動實驗\">血液循環實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeCirc).length-1,1,"exact circulation free-play and old notebook row appears once");
 const freeNerve="<li><a href=\"tools/lab/nerve-reflex/\" data-search-terms=\"協調作用 實際觸發膝跳、縮手和接球，觀察訊號經脊髓或大腦的路徑；拖尺比較落下距離和反應時間，也可試玩接尺。 自然互動 自然實驗 互動實驗\">神經反射實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousNerve="<li><a href=\"tools/lab/nerve-reflex/\" data-search-terms=\"協調作用 比較膝跳反射、縮手反射與接球的神經路線，看中樞在脊髓還是大腦，再用接尺實驗量反應時間。 自然互動 自然實驗 互動實驗\">神經反射實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeNerve).length-1,1,"exact nerve reflex free-play and old notebook row appears once");
 const freeHome="<li><a href=\"tools/lab/homeostasis/\" data-search-terms=\"恆定性 拖動環境溫度觀察皮膚血管與汗腺；自由比較進食、胰島素與運動對血糖的影響。 自然互動 自然實驗 互動實驗\">體內恆定實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousHome="<li><a href=\"tools/lab/homeostasis/\" data-search-terms=\"恆定性 天氣冷熱時身體怎麼維持 37 °C，飯後、胰島素不足與運動時血糖怎麼被拉回正常。 自然互動 自然實驗 互動實驗\">體內恆定實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeHome).length-1,1,"exact homeostasis free-play and old notebook row appears once");
 const freeEnzyme="<li><a href=\"tools/lab/enzyme/\" data-search-terms=\"酵素 自由移動試管至不同水浴、調整 pH，獨立比較兩份酵素樣本的活性與高溫變性。 自然互動 自然實驗 互動實驗\">酵素實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousEnzyme="<li><a href=\"tools/lab/enzyme/\" data-search-terms=\"酵素 把唾液澱粉酶放進不同溫度與 pH，用碘液看澱粉有沒有被分解；高溫變性後冷卻也回不來。 自然互動 自然實驗 互動實驗\">酵素實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEnzyme).length-1,1,"exact enzyme free-play and old notebook row appears once");
 const freePlant="<li><a href=\"tools/lab/plant-exchange/\" data-search-terms=\"植物生理 拖動光照與氣孔開度、調整空氣濕度，觀察光合作用、呼吸作用、淨氧氣交換及蒸散。 自然互動 自然實驗 互動實驗\">植物氣體交換實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousPlant="<li><a href=\"tools/lab/plant-exchange/\" data-search-terms=\"植物生理 改變光照、氣孔開度與濕度，比較葉子的光合作用、呼吸作用、淨氧氣交換與蒸散。 自然互動 自然實驗 互動實驗\">植物氣體交換實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePlant).length-1,1,"exact plant exchange free-play and old notebook row appears once");
 const freeEco="<li><a href=\"tools/lab/ecosystem/\" data-search-terms=\"生態 自由調整食物鏈能量傳遞比例，拖動時間與承載量，比較單一族群的成長曲線。 自然互動 自然實驗 互動實驗\">生態系實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousEco="<li><a href=\"tools/lab/ecosystem/\" data-search-terms=\"生態 看能量沿食物鏈每往上一層剩多少，再看兔子族群如何增加到環境承載量。 自然互動 自然實驗 互動實驗\">生態系實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEco).length-1,1,"exact ecosystem free-play and old notebook row appears once");
 const freeRate="<li><a href=\"tools/lab/reaction-rate/\" data-search-terms=\"反應速率與表面積 雙瓶同步比較接觸面積、濃度、溫度與催化劑，觀察氣泡、反應物及集氣活塞。 自然互動 自然實驗 互動實驗\">反應速率實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousRate="<li><a href=\"tools/lab/reaction-rate/\" data-search-terms=\"反應速率與表面積 只改變同質量大理石的顆粒大小，比較大塊、顆粒和粉末的模擬反應。模擬時間未經實驗校準。 自然互動 自然實驗 互動實驗\">反應速率實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeRate).length-1,1,"exact reaction rate free-play and old notebook row appears once");
 const freeSolubility="<li><a href=\"tools/lab/solubility/\" data-search-terms=\"物質與溶液 直接拖藥匙或量杯，自由改變溶質、水量與溫度，比較兩杯結晶、飽和與濃度。 自然互動 自然實驗 互動實驗\">溶解度實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousSolubility="<li><a href=\"tools/lab/solubility/\" data-search-terms=\"物質與溶液 一匙一匙把教學溶質加進水裡，看杯底何時留下固體；再升溫、降溫、加水，分清溶解度、飽和與濃度。 自然互動 自然實驗 互動實驗\">溶解度實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeSolubility).length-1,1,"exact solubility free-play and old notebook row appears once");
 const freeHeat="<li><a href=\"tools/lab/heat/\" data-search-terms=\"熱量與比熱 同步加熱水和鐵或不同質量的鐵，比較同熱量下的溫度計液柱、熱量格與溫升。 自然互動 自然實驗 互動實驗\">比熱實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousHeat="<li><a href=\"tools/lab/heat/\" data-search-terms=\"熱量與比熱 用同一個電熱板加熱水和鐵，看溫度計和溫度–時間圖比較誰升溫快；再只改質量，分清熱量、溫升與比熱。 自然互動 自然實驗 互動實驗\">比熱實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeHeat).length-1,1,"exact heat free-play and legacy row appears once");
 const freeRefraction="<li><a href=\"tools/lab/reflection-refraction/\" data-search-terms=\"光學 直接拖動雷射筆比較平面鏡反射、水與玻璃的光路，再觀察射向空氣時的臨界角與全反射。 自然互動 自然實驗 互動實驗\">光的反射與折射實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousRefraction="<li><a href=\"tools/lab/reflection-refraction/\" data-search-terms=\"光學 用法線量角，比較光在介面上反射與折射的方向，再觀察光從玻璃射入空氣時的臨界角與全反射。 自然互動 自然實驗 互動實驗\">光的反射與折射實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeRefraction).length-1,1,"exact refraction free-play and legacy row appears once");
 const freeNeutralization="<li><a href=\"tools/lab/neutralization/\" data-search-terms=\"酸鹼中和 同步操作兩支滴定管，比較濃度不同的鹼液、中和點、酚酞變色及過量離子。 自然互動 自然實驗 互動實驗\">酸鹼中和實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousNeutralization="<li><a href=\"tools/lab/neutralization/\" data-search-terms=\"酸鹼中和 用虛擬滴定管比較中和點與酚酞變色，觀察濃度及酸鹼反應比例和滴定體積的關係。 自然互動 自然實驗 互動實驗\">酸鹼中和實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeNeutralization).length-1,1,"exact neutralization free-play and legacy row appears once");
 const freeIndicator="<li><a href=\"tools/lab/indicator/\" data-search-terms=\"物質與化學 拖動滴管或點五支試管，比較石蕊、酚酞與廣用指示劑的顏色；各組新溶液分開觀察。 自然互動 自然實驗 互動實驗\">酸鹼指示劑實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousIndicator="<li><a href=\"tools/lab/indicator/\" data-search-terms=\"物質與化學 把石蕊、酚酞和廣用指示劑滴進五種溶液，用顏色判斷酸鹼性與強弱。 自然互動 自然實驗 互動實驗\">酸鹼指示劑實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeIndicator).length-1,1,"exact indicator free-play and legacy row appears once");
 const freeLens="<li><a href=\"tools/lab/lens/\" data-search-terms=\"光學與透鏡成像 自由拖動蠟燭與光屏，觀察凸透鏡及凹透鏡的兩條主光線、對焦、實像和虛像。 自然互動 自然實驗 互動實驗\">透鏡成像實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousLens="<li><a href=\"tools/lab/lens/\" data-search-terms=\"光學與透鏡成像 分別移動物體和光屏，比較凸透鏡、凹透鏡的實像與虛像，觀察對焦與成像倍率。 自然互動 自然實驗 互動實驗\">透鏡成像實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeLens).length-1,1,"exact lens free-play and legacy row appears once");
 const freeMirror="<li><a href=\"tools/lab/mirror/\" data-search-terms=\"光學與面鏡成像 自由拖動蠟燭與鏡前光屏，切換平面鏡、凸面鏡與凹面鏡，觀察反射光路、實虛像與對焦。 自然互動 自然實驗 互動實驗\">面鏡成像實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMirror="<li><a href=\"tools/lab/mirror/\" data-search-terms=\"光學與面鏡成像 比較平面鏡、凸面鏡與凹面鏡。切換凹面鏡的五種物距，比較焦點內外，並用光屏檢查能否接到實像。 自然互動 自然實驗 互動實驗\">面鏡成像實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMirror).length-1,1,"exact mirror free-play and legacy row appears once");
 const freeColor="<li><a href=\"tools/lab/color/\" data-search-terms=\"光學 自由開關紅綠藍燈、拖或點青洋紅黃顏料疊色，比較三原色相加與相減，並用四種光色同步照射三種物體。 自然互動 自然實驗 互動實驗\">色光與顏料實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousColor="<li><a href=\"tools/lab/color/\" data-search-terms=\"光學 疊合紅綠藍三種色光和青、洋紅、黃三種顏料，再用不同色光照物體，比較相加與相減混色。 自然互動 自然實驗 互動實驗\">色光與顏料實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeColor).length-1,1,"exact color free-play and legacy row appears once");
 const freeEye="<li><a href=\"tools/lab/eye/\" data-search-terms=\"光學 自由切換正常眼、近視及遠視和遠近物體，拖或點凹凸鏡片，比較視網膜焦點、水晶體與矯正前後清晰度。 自然互動 自然實驗 互動實驗\">眼睛與視力矯正實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousEye="<li><a href=\"tools/lab/eye/\" data-search-terms=\"光學 看光線在眼球裡成像的位置，比較正常眼、近視與遠視，再選對鏡片把像移回視網膜。 自然互動 自然實驗 互動實驗\">眼睛與視力矯正實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEye).length-1,1,"exact eye free-play and legacy row appears once");
 const freeWaveSound="<li><a href=\"tools/lab/wave-sound/\" data-search-terms=\"波與聲 同步比較行進聲波的疏密與粒子運動、開閉管與不同管長的共振；可調頻率、拖曳相位與聽短音。 自然互動 自然實驗 互動實驗\">波動與聲音實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousWaveSound="<li><a href=\"tools/lab/wave-sound/\" data-search-terms=\"波與聲 用喇叭和空氣柱比較頻率與波長，找出兩端開口與一端封閉的管各在哪些頻率共振，再換管長比較基頻。 自然互動 自然實驗 互動實驗\">波動與聲音實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeWaveSound).length-1,1,"exact wave-sound free-play and legacy row appears once");
 const freeWave="<li><a href=\"tools/lab/wave/\" data-search-terms=\"波與聲 拖時間觀察繩上的質點與波峰、固定端與自由端反射、同向與反向脈波疊加、三種駐波。 自然互動 自然實驗 互動實驗\">波的疊加與駐波實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousWave="<li><a href=\"tools/lab/wave/\" data-search-terms=\"波與聲 看繩波前進時質點怎麼動，比較固定端與自由端的反射，讓兩個脈波相遇疊加，再數駐波的節點、算波長。 自然互動 自然實驗 互動實驗\">波的疊加與駐波實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeWave).length-1,1,"exact wave free-play and legacy row appears once");
 const freeSpring="<li><a href=\"tools/lab/spring-friction/\" data-search-terms=\"力的測量 拖砝碼比較彈簧伸長與彈性限度，同時拉木塊觀察靜摩擦、動摩擦、不同重量與接觸面積。 自然互動 自然實驗 互動實驗\">彈簧與摩擦實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousSpring="<li><a href=\"tools/lab/spring-friction/\" data-search-terms=\"力的測量 掛砝碼量伸長，觀察靜摩擦到滑動的臨界點，再比較正向力與接觸面積。 自然互動 自然實驗 互動實驗\">彈簧與摩擦實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeSpring).length-1,1,"exact spring-friction free-play and legacy row appears once");
 const freeLever="<li><a href=\"tools/lab/lever/\" data-search-terms=\"力矩與槓桿平衡 自由拖掛砝碼、調整力臂或掛在支點，觀察木板初始轉向和兩邊力矩，試出平衡。 自然互動 自然實驗 互動實驗\">槓桿實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousLever="<li><a href=\"tools/lab/lever/\" data-search-terms=\"力矩與槓桿平衡 移動、加掛砝碼，看槓桿往哪邊倒，比較兩邊力矩，找出讓兩邊平衡的規律。 自然互動 自然實驗 互動實驗\">槓桿實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeLever).length-1,1,"exact lever free-play and legacy row appears once");
 const freePulley="<li><a href=\"tools/lab/pulley/\" data-search-terms=\"滑輪、拉力與功 自由切換定滑輪、動滑輪與兩種滑輪組，拖繩同步比較相同高度或相同拉繩距離下的箱高、拉力與功。 自然互動 自然實驗 互動實驗\">滑輪實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousPulley="<li><a href=\"tools/lab/pulley/\" data-search-terms=\"滑輪、拉力與功 用定滑輪、動滑輪和滑輪組把同一個木箱升高 20 cm，比較拉力、拉繩距離、施力方向和功。 自然互動 自然實驗 互動實驗\">滑輪實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePulley).length-1,1,"exact pulley free-play and legacy row appears once");
 const freeIncline="<li><a href=\"tools/lab/incline/\" data-search-terms=\"斜面、拉力與功 自由選長度、高度並拖木箱同步比較；相同坡面比較摩擦力及輸入功、位能與轉熱。 自然互動 自然實驗 互動實驗\">斜面實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousIncline="<li><a href=\"tools/lab/incline/\" data-search-terms=\"斜面、拉力與功 沿不同長度、高度的斜面把同一個木箱拉上去，比較怎樣最省力、功有沒有改變，以及摩擦的影響。 自然互動 自然實驗 互動實驗\">斜面實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeIncline).length-1,1,"exact incline free-play and legacy row appears once");
 const freeFriction="<li><a href=\"tools/lab/friction-efficiency/\" data-search-terms=\"摩擦、功與機械效率 拖動同重量木箱，同距離比較光滑、粗糙、砂紙坡面；觀察轉熱、輸入功、有效功和機械效率。 自然互動 自然實驗 互動實驗\">摩擦與機械效率實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousFriction="<li><a href=\"tools/lab/friction-efficiency/\" data-search-terms=\"摩擦、功與機械效率 同一個木箱、同一個斜面，只換光滑、粗糙、砂紙三種坡面，看拉力做的功有多少變成位能、多少被摩擦變成熱，算出機械效率。 自然互動 自然實驗 互動實驗\">摩擦與機械效率實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeFriction).length-1,1,"exact friction free-play and legacy row appears once");
 const freeBalance="<li><a href=\"tools/lab/balance/\" data-search-terms=\"物質與化學 自由拖放或點選分子，逐一配對氫、氧、氮、碳原子；比較三種反應的係數及最簡整數比。 自然互動 自然實驗 互動實驗\">化學反應式平衡實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousBalance="<li><a href=\"tools/lab/balance/\" data-search-terms=\"物質與化學 調整係數，數一數兩邊每種原子的個數，把氫氣燃燒、合成氨與甲烷燃燒的反應式平衡。 自然互動 自然實驗 互動實驗\">化學反應式平衡實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeBalance).length-1,1,"exact balance free-play and legacy row appears once");
 const freeAtom="<li><a href=\"tools/lab/atom/\" data-search-terms=\"原子結構 自由拖放三種粒子，固定參考原子同步比較元素、同位素、質量數、離子電荷及電子層。 自然互動 自然實驗 互動實驗\">原子結構實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousAtom="<li><a href=\"tools/lab/atom/\" data-search-terms=\"原子結構 用質子、中子、電子組出原子：質子數決定元素，電子多少決定離子電荷，中子數不同是同位素。 自然互動 自然實驗 互動實驗\">原子結構實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeAtom).length-1,1,"exact atom free-play and legacy row appears once");
 const freeNewton="<li><a href=\"tools/lab/newton/\" data-search-terms=\"力學 同步播放兩台小車，自由改變質量、拉力、摩擦與初速，比較每半秒位置、速度和加速度。 自然互動 自然實驗 互動實驗\">力與運動實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousNewton="<li><a href=\"tools/lab/newton/\" data-search-terms=\"力學 改變拉力、質量與摩擦力，看小車每秒的位置，找出合力、質量與加速度的關係。 自然互動 自然實驗 互動實驗\">力與運動實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeNewton).length-1,1,"exact newton free-play and legacy row appears once");
 const freeCircuit="<li><a href=\"tools/lab/circuit/\" data-search-terms=\"電與磁 自由接燈泡、換電池與開關，雙電路同步比較串聯並聯的亮度、分流、電流及電壓。 自然互動 自然實驗 互動實驗\">電路實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousCircuit="<li><a href=\"tools/lab/circuit/\" data-search-terms=\"電與磁 接通開關，比較電池數、串聯與並聯時每顆燈泡的電流、電壓與亮度。 自然互動 自然實驗 互動實驗\">電路實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeCircuit).length-1,1,"exact circuit free-play and legacy row appears once");
 const freeElectric="<li><a href=\"tools/lab/electric-power/\" data-search-terms=\"電流熱效應 兩杯水同步加熱，比較固定電壓與固定電流時電阻、功率、溫升及累積用電量。 自然互動 自然實驗 互動實驗\">電流熱效應實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousElectric="<li><a href=\"tools/lab/electric-power/\" data-search-terms=\"電流熱效應 用電表與加熱實驗，比較固定電壓、固定電流時的電功率、電能及水溫。 自然互動 自然實驗 互動實驗\">電流熱效應實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeElectric).length-1,1,"exact electric power free-play and legacy row appears once");
 const freeElectrolysis="<li><a href=\"tools/lab/electrolysis/\" data-search-terms=\"電流的化學效應 觀察鋅銅電池電極與電子流向、電解水氣體體積，並同步比較碳棒和銅棒電解硫酸銅。 自然互動 自然實驗 互動實驗\">電池與電解實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousElectrolysis="<li><a href=\"tools/lab/electrolysis/\" data-search-terms=\"電流的化學效應 鋅銅電池的電子怎麼流、電解水產生的氫和氧、電解硫酸銅析出銅與電鍍。 自然互動 自然實驗 互動實驗\">電池與電解實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeElectrolysis).length-1,1,"exact electrolysis free-play and legacy row appears once");
 const freeElectromagnetism="<li><a href=\"tools/lab/electromagnetism/\" data-search-terms=\"電與磁 雙線圈同步比較匝數、電流、迴紋針與磁極；拖磁鐵同步觀察兩組檢流計，停下即歸零。 自然互動 自然實驗 互動實驗\">電磁實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousElectromagnetism="<li><a href=\"tools/lab/electromagnetism/\" data-search-terms=\"電與磁 通電線圈變成電磁鐵：改變匝數與電流比較吸起的迴紋針，電流反向磁極也反向；再把磁鐵插進線圈，看感應電流。 自然互動 自然實驗 互動實驗\">電磁實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeElectromagnetism).length-1,1,"exact electromagnetism free-play and legacy row appears once");
 const freeElectrostatics="<li><a href=\"tools/lab/electrostatics/\" data-search-terms=\"靜電 自由拖動兩組帶電棒並接拔接地線，觀察電子分布、接地與移開順序及接觸起電。 自然互動 自然實驗 互動實驗\">靜電感應實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousElectrostatics="<li><a href=\"tools/lab/electrostatics/\" data-search-terms=\"靜電 帶電棒靠近金屬球，看電子怎麼移動；比較只靠近、接地、兩種移開順序與接觸起電。 自然互動 自然實驗 互動實驗\">靜電感應實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeElectrostatics).length-1,1,"exact electrostatics free-play and legacy row appears once");
 const freeEquilibrium="<li><a href=\"tools/lab/equilibrium/\" data-search-terms=\"可逆反應 雙燒瓶同步觀察粒子與正逆反應速率，調整起始組成、溫度，並拖放反應物比較新平衡。 自然互動 自然實驗 互動實驗\">化學平衡實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousEquilibrium="<li><a href=\"tools/lab/equilibrium/\" data-search-terms=\"可逆反應 密閉燒瓶裡的可逆反應：從哪一邊開始都到同一個平衡，改變溫度或加入反應物，平衡會移動。 自然互動 自然實驗 互動實驗\">化學平衡實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeEquilibrium).length-1,1,"exact equilibrium free-play and legacy row appears once");
 const freeMetal="<li><a href=\"tools/lab/metal/\" data-search-terms=\"氧化還原 自由選擇鋅鐵銅與鹽類溶液、稀鹽酸，拖入兩個燒杯並排觀察金屬片消耗、析出物、顏色及氣泡。 自然互動 自然實驗 互動實驗\">金屬活性實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMetal="<li><a href=\"tools/lab/metal/\" data-search-terms=\"氧化還原 把鋅片、鐵片、銅片放進硫酸銅、硫酸亞鐵與稀鹽酸，觀察析出物與氣泡，用證據排出金屬的活性大小。 自然互動 自然實驗 互動實驗\">金屬活性實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMetal).length-1,1,"exact metal free-play and legacy row appears once");
 const freeMoon="<li><a href=\"tools/lab/moon/\" data-search-terms=\"天文 自由拖動月球同步觀察月相與受光面；轉動交點線，從側視比較新月、滿月與日月食候選條件。 自然互動 自然實驗 互動實驗\">月相與日月食實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMoon="<li><a href=\"tools/lab/moon/\" data-search-terms=\"天文 讓月球繞地球走一圈，看月相怎麼變；再比較交點位置，找出日食與月食的條件。 自然互動 自然實驗 互動實驗\">月相與日月食實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMoon).length-1,1,"exact moon free-play and legacy row appears once");
 const freeMotion="<li><a href=\"tools/lab/motion/\" data-search-terms=\"位置、速度與運動圖 自由播放原往返小車或設定兩車初速度與加速度，同步觀察位置、速度圖、正負面積與位移。 自然互動 自然實驗 互動實驗\">小車運動圖實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMotion="<li><a href=\"tools/lab/motion/\" data-search-terms=\"位置、速度與運動圖 操作小車並比對位置與速度圖，練習讀圖與累積觀察證據。 自然互動 自然實驗 互動實驗\" aria-describedby=\"previous-motion\">小車運動圖實驗桌</a> <span class=\"science-new\">引導實驗桌</span><details class=\"subtle\" id=\"previous-motion\"><summary>舊版（僅供查舊紀錄）</summary><a href=\"tools/motion-graphs-desk/\">舊版小車運動圖實驗桌（入門與原紀錄）</a> ・ <a href=\"tools/motion-graphs-desk/v2/\">舊版進階五案例與原紀錄</a>；各版紀錄分開保存，新練習請用上方新版。</details></li>";
 assert.equal(match[0].split(freeMotion).length-1,1,"exact motion free-play and legacy row appears once");
 const freeMotor="<li><a href=\"tools/lab/motor/\" data-search-terms=\"電與磁 同步手轉兩組線圈，改變電流、磁場、換向器與電池數，觀察導線受力、力矩與轉動差異。 自然互動 自然實驗 互動實驗\">直流馬達實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousMotor="<li><a href=\"tools/lab/motor/\" data-search-terms=\"電與磁 看通電線圈在磁場中兩邊導線的受力，改變電流與磁場方向，比較有沒有換向器，找出馬達持續轉動的原因。 自然互動 自然實驗 互動實驗\">直流馬達實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeMotor).length-1,1,"exact motor free-play and legacy row appears once");
 const freePhase="<li><a href=\"tools/lab/phase/\" data-search-terms=\"熱學 同步加熱兩杯冰，自訂質量與時間，觀察冰水比例、沸騰氣泡、汽化及溫度曲線的水平段。 自然互動 自然實驗 互動實驗\">熱與物態實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousPhase="<li><a href=\"tools/lab/phase/\" data-search-terms=\"熱學 持續加熱一塊冰，看溫度曲線在熔化與沸騰時為什麼變平，再比較質量加倍的結果。 自然互動 自然實驗 互動實驗\">熱與物態實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freePhase).length-1,1,"exact phase free-play and legacy row appears once");
 const freeStoich="<li><a href=\"tools/lab/stoichiometry/\" data-search-terms=\"化學計量 同步比較兩組反應，拖動反應物質量，看原子重新組合、限量試劑、剩餘粒子及質量守恆。 自然互動 自然實驗 互動實驗\">化學計量實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousStoich="<li><a href=\"tools/lab/stoichiometry/\" data-search-terms=\"化學計量 把反應物的質量換成莫耳數，看係數比、誰先用完，以及反應前後總質量不變。 自然互動 自然實驗 互動實驗\">化學計量實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeStoich).length-1,1,"exact stoichiometry free-play and legacy row appears once");
 const freeTides="<li><a href=\"tools/lab/tides/\" data-search-terms=\"潮汐 拖動兩組月球和時間，觀察海岸漲退、大小潮的潮差及每天滿潮延後。 自然互動 自然實驗 互動實驗\">潮汐實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousTides="<li><a href=\"tools/lab/tides/\" data-search-terms=\"潮汐 看一天兩次的漲退潮，再比較新月、上弦與滿月時的大潮和小潮。 自然互動 自然實驗 互動實驗\">潮汐實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeTides).length-1,1,"exact tides free-play and legacy row appears once");
 const freeSeasons="<li><a href=\"tools/lab/seasons/\" data-search-terms=\"天文 拖動兩組地球、改變節氣、緯度與地軸傾斜，對照正午太陽、旗桿影子及晝夜長度。 自然互動 自然實驗 互動實驗\">四季實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousSeasons="<li><a href=\"tools/lab/seasons/\" data-search-terms=\"天文 比較夏至、冬至與春分的正午太陽高度和白天長度，換緯度、把地軸扶正，找出四季的原因。 自然互動 自然實驗 互動實驗\">四季實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeSeasons).length-1,1,"exact seasons free-play and legacy row appears once");
 const freeWeather="<li><a href=\"tools/lab/weather/\" data-search-terms=\"天氣與氣候 比較兩組高低氣壓與南北半球，播放氣流、移動冷暖鋒及滯留鋒，觀察雲雨和過境變化。 自然互動 自然實驗 互動實驗\">天氣系統實驗桌</a> <span class=\"science-new\">自由操作實驗</span></li>";
 const previousWeather="<li><a href=\"tools/lab/weather/\" data-search-terms=\"天氣與氣候 比較高低氣壓的風向與上升下沉氣流，南北半球的差別，以及冷鋒、暖鋒、滯留鋒的雲雨。 自然互動 自然實驗 互動實驗\">天氣系統實驗桌</a> <span class=\"science-new\">引導實驗桌</span></li>";
 assert.equal(match[0].split(freeWeather).length-1,1,"exact weather free-play and legacy row appears once");
 const beforeFreePlay=match[0].replace(freeLead,newLead).replace(freePressure,previousPressure).replace(freeMicro,previousMicro).replace(freeEnergy,previousEnergy).replace(freeBuoy,previousBuoy).replace(freePhoto,previousPhoto).replace(freeQuake,previousQuake).replace(freeGenetics,previousGenetics).replace(freeCell,previousCell).replace(freeCirc,previousCirc).replace(freeNerve,previousNerve).replace(freeHome,previousHome).replace(freeEnzyme,previousEnzyme).replace(freePlant,previousPlant).replace(freeEco,previousEco).replace(freeRate,previousRate).replace(freeSolubility,previousSolubility).replace(freeHeat,previousHeat).replace(freeRefraction,previousRefraction).replace(freeNeutralization,previousNeutralization).replace(freeIndicator,previousIndicator).replace(freeLens,previousLens).replace(freeMirror,previousMirror).replace(freeColor,previousColor).replace(freeEye,previousEye).replace(freeWaveSound,previousWaveSound).replace(freeWave,previousWave).replace(freeSpring,previousSpring).replace(freeLever,previousLever).replace(freePulley,previousPulley).replace(freeIncline,previousIncline).replace(freeFriction,previousFriction).replace(freeBalance,previousBalance).replace(freeAtom,previousAtom).replace(freeNewton,previousNewton).replace(freeCircuit,previousCircuit).replace(freeElectric,previousElectric).replace(freeElectrolysis,previousElectrolysis).replace(freeElectromagnetism,previousElectromagnetism).replace(freeElectrostatics,previousElectrostatics).replace(freeEquilibrium,previousEquilibrium).replace(freeMetal,previousMetal).replace(freeMoon,previousMoon).replace(freeMotion,previousMotion).replace(freeMotor,previousMotor).replace(freePhase,previousPhase).replace(freeStoich,previousStoich).replace(freeTides,previousTides).replace(freeSeasons,previousSeasons).replace(freeWeather,previousWeather);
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
 const countTitle='<h3>國中英文<span class="count">51 項</span></h3>';
 assert.equal(match[0].split(capRow).length-1,1,'exact CAP links appear once');
 assert.equal(match[0].split(countTitle).length-1,1,'derived English count appears once');
 // 2026-12-29: the old VocabMaster entry left the public page; put exactly it back before comparing with the prior hash.
 const removedVocabMaster='<a href="https://yenyu-bot.github.io/vocabmaster/" title="單字複習工具，入口需帳號登入；帳號適用對象與取得方式請洽老師確認。" aria-describedby="vocab-entry-note" target="_blank" rel="noopener">VocabMaster 單字練習（帳號登入）</a><p class="resource-entry-note" id="vocab-entry-note">單字入口：需帳號登入，學生以學號登入，老師與主管用原帳號登入。系統會保存練習進度與積分；帳號取得請洽老師，紀錄的保存期限、查閱與刪除方式請洽櫃檯 04-2232-0448。</p>';
 assert.ok(!resources.includes('yenyu-bot.github.io/vocabmaster/'),'the old VocabMaster entry is gone');
 // 2026-12-28: approved 百宏英文 entry (sign-in, students of 百宏 only) in the 英檢・單字 row; reverse exactly it and its count.
 const baihongEnglish='<a href="https://www.bhcs.com.tw/english/" data-stages="國小 國中 高中" data-grades="g2 g3 g4 g6 elem g7 g8 g9 jh g10 g11 hs" title="百宏學生的英文單字與拼讀練習，需用自己的帳號登入；登入後只看得到老師排給自己班級的教材。" aria-describedby="baihong-english-entry-note" target="_blank" rel="noopener">百宏英文（帳號登入）</a><p class="resource-entry-note" id="baihong-english-entry-note">百宏英文入口：百宏學生使用，需帳號登入，學生以學號登入。老師已排教材的班級才看得到內容。系統會保存練習進度；帳號取得請洽老師，紀錄的保存期限、查閱與刪除方式請洽櫃檯 04-2232-0448。</p>';
 assert.equal(match[0].split(baihongEnglish).length-1,1,'exact 百宏英文 entry appears once');
 assert.equal(hash(match[0].replace(baihongEnglish,removedVocabMaster).replace(capRow,'').replace(countTitle,countTitle.replace('51 項','49 項'))),expected,'exact junior-high English with approved privacy notices and workbook scope guidance, excluding the separately checked CAP links and count');
 }else assert.equal(hash(match[0]),expected,id+' unchanged');}
assert.equal((resources.match(/href="tools\/english-vocabulary-109-115.html"/g)||[]).length,1);assert.match(resources,/'res-hs-english':\['高中','quiz'\]/);assertResourceDirectoryTotal(resources);assert.match(resources,/id="vocabulary-practice-note"/);
assert.match(html,/<link rel="canonical" href="https:\/\/www.bhcs.com.tw\/tools\/english-vocabulary-109-115.html">/);assert.ok(!html.includes('noindex'));assert.ok(!html.includes('隔離驗收版'));assert.ok(!html.includes('libfile_'));assert.ok(!html.includes('appgprj_'));assert.ok(!html.includes('several74727'));assert.ok(!html.includes('localStorage'));assert.ok(!html.includes('fetch('));assert.ok(!/\b(?:src|href)=["']https?:/.test(html.replace(/<a\b[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/,'')),'No external resource dependencies');
const workflow=fs.readFileSync(path.join(root,'.github/workflows/ci.yml'),'utf8');assert.match(workflow,/run: node scripts\/check_vocabulary_practice_browser.cjs/);assert.match(workflow,/name: vocabulary-practice-review/);assert.match(workflow,/poppler-utils/);
console.log('PASS: original 80-question bank and answers; 127 year subsets x 5 counts; 1000 shuffles; same-paper restore; source privacy; additive resource links; unchanged legacy categories; required browser/PDF CI.');
