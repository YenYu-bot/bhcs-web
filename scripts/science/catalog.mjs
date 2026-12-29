// One source of truth for the science directory. The first-batch researcher stations were replaced by lab desks on 2026-11-21.
export const legacy = [
 ['mini-lab/','小小科學實驗室','國小自然','國小中高年級','生活實驗與安全','在成人指導下認識器材與控制變因。','生活觀察','安全操作、記錄變化','15–20'],
 ['frog-dissection/','青蛙虛擬解剖實驗室','生物','國中','生物體構造','辨識器官及系統關係；含擬真解剖圖，建議教師陪同。','器官與系統','器官位置、系統功能','20–30'],
].map(([file,title,subject,grade,unit,description,prior,goals,minutes])=>({file,title,subject,grade,unit,description,prior,goals,minutes,kind:'互動模擬',batch:1}));

export const guidedPublic = Object.freeze([Object.freeze({
 file:'science/circuit-guided.html',title:'電路接線與電流實驗室',subject:'理化',grade:'國中',unit:'電與磁',
 description:'親手接線、操作開關及電表，以五次量測比較不同接法的電流、電壓與燈泡亮度。',
 prior:'開關與完整通路',goals:'電流表與電壓表接法、單一路徑與雙路徑電流比較',
 minutes:'25–35',kind:'引導實驗',batch:3
})]);

// Standalone applications are discoverable, but never receive the legacy research shell.
export const standalonePublic = Object.freeze([Object.freeze({
 file:'lab/buoyancy/',title:'浮力實驗桌',subject:'理化',grade:'國中',unit:'浮力與排液量測',
 description:'拖動鋁塊比較浸入程度、深度、液體密度與排液重；增減砝碼，即時比較同一密封盒在清水和濃鹽水的浮沉。',
 prior:'重量、質量與單位換算',goals:'浮力與排液重、完全浸沒的深度比較、浮沉與密度',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/buoyancy/legacy.html',previousLabel:'舊版浮力研究手冊與原紀錄'
}),Object.freeze({
 file:'lab/lever/',title:'槓桿實驗桌',subject:'理化',grade:'國中',unit:'力矩與槓桿平衡',
 description:'自由拖掛砝碼、調整力臂或掛在支點，觀察木板初始轉向和兩邊力矩，試出平衡。',
 prior:'力、距離與單位換算',goals:'力矩比較、槓桿平衡、依原始觀察比較與解釋',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/lever/legacy.html',previousLabel:'舊版槓桿研究手冊與原紀錄'
}),Object.freeze({
 file:'lab/pulley/',title:'滑輪實驗桌',subject:'理化',grade:'國中',unit:'滑輪、拉力與功',
 description:'自由切換定滑輪、動滑輪與兩種滑輪組，拖繩同步比較相同高度或相同拉繩距離下的箱高、拉力與功。',
 prior:'力、距離與單位換算',goals:'理想滑輪的力與距離交換、功的計算、依原始觀察比較與解釋',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/pulley/legacy.html',previousLabel:'舊版滑輪研究手冊與原紀錄'
}),Object.freeze({
 file:'lab/incline/',title:'斜面實驗桌',subject:'理化',grade:'國中',unit:'斜面、拉力與功',
 description:'自由選長度、高度並拖木箱同步比較；相同坡面比較摩擦力及輸入功、位能與轉熱。',
 prior:'力、距離與單位換算',goals:'沿坡距離與垂直升高、理想斜面省力不省功、摩擦的影響',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/incline/legacy.html',previousLabel:'舊版斜面研究手冊與原紀錄'
}),Object.freeze({
 file:'lab/friction-efficiency/',title:'摩擦與機械效率實驗桌',subject:'理化',grade:'國中',unit:'摩擦、功與機械效率',
 description:'拖動同重量木箱，同距離比較光滑、粗糙、砂紙坡面；觀察轉熱、輸入功、有效功和機械效率。',
 prior:'力、距離、功與單位換算',goals:'公平比較、輸入功與有效功、摩擦轉為熱、機械效率的計算',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/friction-efficiency/legacy.html',previousLabel:'舊版摩擦與機械效率研究手冊與原紀錄'
}),Object.freeze({
 file:'motion-graphs-desk/',title:'小車運動圖實驗桌',subject:'理化',grade:'國中',unit:'位置、速度與運動圖',
 description:'先觀察小車、讀位置並自己作圖，再以五個案例判讀 x–t、v–t 圖、等加速度、折返及位移與路程。入門與進階紀錄分開保存在目前瀏覽器與網站；私人原型站紀錄不會自動移入官網。',
 prior:'位置、時間、正負數與座標圖',goals:'圖的斜率與方向、速度與加速度符號、折返、帶正負號面積與路程',
 minutes:'30–45',kind:'互動模擬'
})]);

// Completed guided desks sit beside their original exploration topic in both directories.
export const completedDeskPublic=Object.freeze([
].map(Object.freeze));

// Public lab desks, in directory order. The earlier 新探究 pages they replaced were removed.
export const primaryLabDesks=Object.freeze([
 {id:'optics',file:'lab/lens/',title:'透鏡成像實驗桌',unit:'光學與透鏡成像',minutes:'5–15',kind:'自由操作實驗',description:'自由拖動蠟燭與光屏，觀察凸透鏡及凹透鏡的兩條主光線、對焦、實像和虛像。',previousFile:'lab/lens/legacy.html',previousLabel:'舊版透鏡成像研究手冊與原紀錄'},
 {id:'wave-sound',file:'lab/wave-sound/',title:'波動與聲音實驗桌',unit:'波與聲',minutes:'5–15',kind:'自由操作實驗',description:'同步比較行進聲波的疏密與粒子運動、開閉管與不同管長的共振；可調頻率、拖曳相位與聽短音。',previousFile:'lab/wave-sound/legacy.html',previousLabel:'舊版波動與聲音研究手冊與原紀錄'},
 {id:'electromagnetism',file:'lab/electromagnetism/',title:'電磁實驗桌',unit:'電與磁',minutes:'5–15',kind:'自由操作實驗',description:'雙線圈同步比較匝數、電流、迴紋針與磁極；拖磁鐵同步觀察兩組檢流計，停下即歸零。',previousFile:'lab/electromagnetism/legacy.html',previousLabel:'舊版電磁研究手冊與原紀錄'},
 {id:'pressure-fluid',file:'lab/pressure/',title:'水壓與氣壓實驗桌',unit:'壓力與流體',minutes:'5–15',kind:'自由操作實驗',description:'自由拖動水下探頭、選擇液體、推拉密閉針筒，或調整大氣壓；比較即時數值與曲線，余老師提供可關閉的操作提示。',previousFile:'lab/pressure/legacy.html',previousLabel:'舊版水壓與氣壓研究手冊與原紀錄'},
 {id:'solubility',file:'lab/solubility/',title:'溶解度實驗桌',unit:'物質與溶液',minutes:'5–15',kind:'自由操作實驗',description:'直接拖藥匙或量杯，自由改變溶質、水量與溫度，比較兩杯結晶、飽和與濃度。',previousFile:'lab/solubility/legacy.html',previousLabel:'舊版溶解度研究手冊與原紀錄'},
 {id:'energy',file:'lab/energy/',title:'能量轉換實驗桌',unit:'力學與能量',minutes:'5–15',kind:'自由操作實驗',description:'直接拖動或播放小車下滑，自訂質量、起始高度和摩擦生熱比例，讓位能、動能、熱能、速率即時連動並比較同位置的不同設定。',previousFile:'lab/energy/legacy.html',previousLabel:'舊版能量轉換研究手冊與原紀錄'},
 {id:'moon-eclipse',file:'lab/moon/',title:'月相與日月食實驗桌',subject:'地科',unit:'天文',minutes:'5–15',kind:'自由操作實驗',description:'自由拖動月球同步觀察月相與受光面；轉動交點線，從側視比較新月、滿月與日月食候選條件。',previousFile:'lab/moon/legacy.html',previousLabel:'舊版月相與日月食研究手冊與原紀錄'},
 {id:'seasons',file:'lab/seasons/',title:'四季實驗桌',subject:'地科',unit:'天文',minutes:'5–15',kind:'自由操作實驗',description:'拖動兩組地球、改變節氣、緯度與地軸傾斜，對照正午太陽、旗桿影子及晝夜長度。',previousFile:'lab/seasons/legacy.html',previousLabel:'舊版研究手冊與原紀錄'},
 {id:'plant-exchange',file:'lab/plant-exchange/',title:'植物氣體交換實驗桌',subject:'生物',unit:'植物生理',minutes:'5–15',kind:'自由操作實驗',description:'拖動光照與氣孔開度、調整空氣濕度，觀察光合作用、呼吸作用、淨氧氣交換及蒸散。',previousFile:'lab/plant-exchange/legacy.html',previousLabel:'舊版植物氣體交換研究手冊與原紀錄'},
 {id:'ecosystem',file:'lab/ecosystem/',title:'生態系實驗桌',subject:'生物',unit:'生態',minutes:'5–15',kind:'自由操作實驗',description:'自由調整食物鏈能量傳遞比例，拖動時間與承載量，比較單一族群的成長曲線。',previousFile:'lab/ecosystem/legacy.html',previousLabel:'舊版生態系研究手冊與原紀錄'},
 {id:'reaction-rate',file:'lab/reaction-rate/',title:'反應速率實驗桌',unit:'反應速率與表面積',minutes:'5–15',kind:'自由操作實驗',description:'雙瓶同步比較接觸面積、濃度、溫度與催化劑，觀察氣泡、反應物及集氣活塞。',previousFile:'lab/reaction-rate/legacy.html',previousLabel:'舊版反應速率研究手冊與原紀錄'},
 {id:'reflection-refraction',file:'lab/reflection-refraction/',title:'光的反射與折射實驗桌',unit:'光學',minutes:'5–15',kind:'自由操作實驗',description:'直接拖動雷射筆比較平面鏡反射、水與玻璃的光路，再觀察射向空氣時的臨界角與全反射。',previousFile:'lab/reflection-refraction/legacy.html',previousLabel:'舊版光的反射與折射研究手冊與原紀錄'},
 {id:'atom-builder',file:'lab/atom/',title:'原子結構實驗桌',subject:'理化',unit:'原子結構',minutes:'5–15',kind:'自由操作實驗',description:'自由拖放三種粒子，固定參考原子同步比較元素、同位素、質量數、離子電荷及電子層。',previousFile:'lab/atom/legacy.html',previousLabel:'舊版原子結構研究手冊與原紀錄'},
 {id:'stoichiometry',file:'lab/stoichiometry/',title:'化學計量實驗桌',subject:'理化',unit:'化學計量',minutes:'5–15',kind:'自由操作實驗',description:'同步比較兩組反應，拖動反應物質量，看原子重新組合、限量試劑、剩餘粒子及質量守恆。',previousFile:'lab/stoichiometry/legacy.html',previousLabel:'舊版化學計量研究手冊與原紀錄'},
 {id:'weather-systems',file:'lab/weather/',title:'天氣系統實驗桌',subject:'地科',unit:'天氣與氣候',minutes:'5–15',kind:'自由操作實驗',description:'比較兩組高低氣壓與南北半球，播放氣流、移動冷暖鋒及滯留鋒，觀察雲雨和過境變化。',previousFile:'lab/weather/legacy.html',previousLabel:'舊版研究手冊與原紀錄'},
 {id:'circulation',file:'lab/circulation/',title:'血液循環實驗桌',subject:'生物',unit:'運輸作用',minutes:'5–15',kind:'自由操作實驗',description:'直接點選四條主要血管追蹤肺循環與體循環，拖動運動強度觀察心跳、每搏輸出量和心輸出量。',previousFile:'lab/circulation/legacy.html',previousLabel:'舊版血液循環研究手冊與原紀錄'},
 {id:'nerve-reflex',file:'lab/nerve-reflex/',title:'神經反射實驗桌',subject:'生物',unit:'協調作用',minutes:'5–15',kind:'自由操作實驗',description:'實際觸發膝跳、縮手和接球，觀察訊號經脊髓或大腦的路徑；拖尺比較落下距離和反應時間，也可試玩接尺。',previousFile:'lab/nerve-reflex/legacy.html',previousLabel:'舊版神經反射研究手冊與原紀錄'},
 {id:'homeostasis',file:'lab/homeostasis/',title:'體內恆定實驗桌',subject:'生物',unit:'恆定性',minutes:'5–15',kind:'自由操作實驗',description:'拖動環境溫度觀察皮膚血管與汗腺；自由比較進食、胰島素與運動對血糖的影響。',previousFile:'lab/homeostasis/legacy.html',previousLabel:'舊版體內恆定研究手冊與原紀錄'},
 {id:'spring-friction',file:'lab/spring-friction/',title:'彈簧與摩擦實驗桌',unit:'力的測量',minutes:'5–15',kind:'自由操作實驗',description:'拖砝碼比較彈簧伸長與彈性限度，同時拉木塊觀察靜摩擦、動摩擦、不同重量與接觸面積。',previousFile:'lab/spring-friction/legacy.html',previousLabel:'舊版彈簧與摩擦研究手冊與原紀錄'},
 {id:'electric-power',file:'lab/electric-power/',title:'電流熱效應實驗桌',unit:'電流熱效應',minutes:'5–15',kind:'自由操作實驗',description:'兩杯水同步加熱，比較固定電壓與固定電流時電阻、功率、溫升及累積用電量。',previousFile:'lab/electric-power/legacy.html',previousLabel:'舊版電流熱效應研究手冊與原紀錄'},
 {id:'electrostatics',file:'lab/electrostatics/',title:'靜電感應實驗桌',unit:'靜電',minutes:'5–15',kind:'自由操作實驗',description:'自由拖動兩組帶電棒並接拔接地線，觀察電子分布、接地與移開順序及接觸起電。',previousFile:'lab/electrostatics/legacy.html',previousLabel:'舊版靜電感應研究手冊與原紀錄'},
 {id:'equilibrium',file:'lab/equilibrium/',title:'化學平衡實驗桌',subject:'理化',unit:'可逆反應',minutes:'5–15',kind:'自由操作實驗',description:'雙燒瓶同步觀察粒子與正逆反應速率，調整起始組成、溫度，並拖放反應物比較新平衡。',previousFile:'lab/equilibrium/legacy.html',previousLabel:'舊版化學平衡研究手冊與原紀錄'},
 {id:'metal-activity',file:'lab/metal/',title:'金屬活性實驗桌',unit:'氧化還原',minutes:'5–15',kind:'自由操作實驗',description:'自由選擇鋅鐵銅與鹽類溶液、稀鹽酸，拖入兩個燒杯並排觀察金屬片消耗、析出物、顏色及氣泡。',previousFile:'lab/metal/legacy.html',previousLabel:'舊版金屬活性研究手冊與原紀錄'},
 {id:'cell-electrolysis',file:'lab/electrolysis/',title:'電池與電解實驗桌',subject:'理化',unit:'電流的化學效應',minutes:'5–15',kind:'自由操作實驗',description:'觀察鋅銅電池電極與電子流向、電解水氣體體積，並同步比較碳棒和銅棒電解硫酸銅。',previousFile:'lab/electrolysis/legacy.html',previousLabel:'舊版電池與電解研究手冊與原紀錄'},
 {id:'specific-heat',file:'lab/heat/',title:'比熱實驗桌',unit:'熱量與比熱',minutes:'5–15',kind:'自由操作實驗',description:'同步加熱水和鐵或不同質量的鐵，比較同熱量下的溫度計液柱、熱量格與溫升。',previousFile:'lab/heat/legacy.html',previousLabel:'舊版比熱研究手冊與原紀錄'},
 {id:'neutralization',file:'lab/neutralization/',title:'酸鹼中和實驗桌',unit:'酸鹼中和',minutes:'5–15',kind:'自由操作實驗',description:'同步操作兩支滴定管，比較濃度不同的鹼液、中和點、酚酞變色及過量離子。',previousFile:'lab/neutralization/legacy.html',previousLabel:'舊版酸鹼中和研究手冊與原紀錄'},
 {id:'cell-division',file:'lab/cell-division/',title:'細胞分裂實驗桌',subject:'生物',unit:'細胞分裂與生殖',minutes:'5–15',kind:'自由操作實驗',description:'自由切換有絲分裂與減數分裂、拖動染色體觀察分離，並比較每個細胞的染色體數和 DNA 相對量。',previousFile:'lab/cell-division/legacy.html',previousLabel:'舊版細胞分裂研究手冊與原紀錄'},
 {id:'enzyme',file:'lab/enzyme/',title:'酵素實驗桌',subject:'生物',unit:'酵素',minutes:'5–15',kind:'自由操作實驗',description:'自由移動試管至不同水浴、調整 pH，獨立比較兩份酵素樣本的活性與高溫變性。',previousFile:'lab/enzyme/legacy.html',previousLabel:'舊版酵素研究手冊與原紀錄'},
 {id:'tides',file:'lab/tides/',title:'潮汐實驗桌',subject:'地科',unit:'潮汐',minutes:'5–15',kind:'自由操作實驗',description:'拖動兩組月球和時間，觀察海岸漲退、大小潮的潮差及每天滿潮延後。',previousFile:'lab/tides/legacy.html',previousLabel:'舊版潮汐研究手冊與原紀錄'},
 {id:'circuit-desk',file:'lab/circuit/',title:'電路實驗桌',unit:'電與磁',minutes:'5–15',kind:'自由操作實驗',description:'自由接燈泡、換電池與開關，雙電路同步比較串聯並聯的亮度、分流、電流及電壓。',previousFile:'lab/circuit/legacy.html',previousLabel:'舊版電路研究手冊與原紀錄'},
 {id:'phase-desk',file:'lab/phase/',title:'熱與物態實驗桌',unit:'熱學',minutes:'5–15',kind:'自由操作實驗',description:'同步加熱兩杯冰，自訂質量與時間，觀察冰水比例、沸騰氣泡、汽化及溫度曲線的水平段。',previousFile:'lab/phase/legacy.html',previousLabel:'舊版熱與物態研究手冊與原紀錄'},
 {id:'balance-desk',file:'lab/balance/',title:'化學反應式平衡實驗桌',unit:'物質與化學',minutes:'5–15',kind:'自由操作實驗',description:'自由拖放或點選分子，逐一配對氫、氧、氮、碳原子；比較三種反應的係數及最簡整數比。',previousFile:'lab/balance/legacy.html',previousLabel:'舊版化學反應式平衡研究手冊與原紀錄'},
 {id:'indicator-desk',file:'lab/indicator/',title:'酸鹼指示劑實驗桌',unit:'物質與化學',minutes:'5–15',kind:'自由操作實驗',description:'拖動滴管或點五支試管，比較石蕊、酚酞與廣用指示劑的顏色；各組新溶液分開觀察。',previousFile:'lab/indicator/legacy.html',previousLabel:'舊版酸鹼指示劑研究手冊與原紀錄'},
 {id:'newton-desk',file:'lab/newton/',title:'力與運動實驗桌',unit:'力學',minutes:'5–15',kind:'自由操作實驗',description:'同步播放兩台小車，自由改變質量、拉力、摩擦與初速，比較每半秒位置、速度和加速度。',previousFile:'lab/newton/legacy.html',previousLabel:'舊版力與運動研究手冊與原紀錄'},
 {id:'color-desk',file:'lab/color/',title:'色光與顏料實驗桌',unit:'光學',minutes:'5–15',kind:'自由操作實驗',description:'自由開關紅綠藍燈、拖或點青洋紅黃顏料疊色，比較三原色相加與相減，並用四種光色同步照射三種物體。',previousFile:'lab/color/legacy.html',previousLabel:'舊版色光與顏料研究手冊與原紀錄'},
 {id:'eye-desk',file:'lab/eye/',title:'眼睛與視力矯正實驗桌',unit:'光學',minutes:'5–15',kind:'自由操作實驗',description:'自由切換正常眼、近視及遠視和遠近物體，拖或點凹凸鏡片，比較視網膜焦點、水晶體與矯正前後清晰度。',previousFile:'lab/eye/legacy.html',previousLabel:'舊版眼睛與視力矯正研究手冊與原紀錄'},
 {id:'microscope-desk',file:'lab/microscope/',title:'顯微鏡實驗桌',subject:'生物',unit:'細胞與觀察',minutes:'5–15',kind:'自由操作實驗',description:'自由拖動玻片、操作粗細輪和光圈、切換物鏡與兩種細胞標本；比較成像方向、視野及複式與解剖顯微鏡。',previousFile:'lab/microscope/legacy.html',previousLabel:'舊版顯微鏡研究手冊與原紀錄'},
 {id:'photosynthesis-desk',file:'lab/photosynthesis/',title:'光合作用實驗桌',subject:'生物',unit:'養分與光合作用',minutes:'5–15',kind:'自由操作實驗',description:'自由移動檯燈、調整二氧化碳與水溫，即時比較水蘊草的氣泡速率，觀察光合作用的限制因素。',previousFile:'lab/photosynthesis/legacy.html',previousLabel:'舊版光合作用研究手冊與原紀錄'},
 {id:'genetics-desk',file:'lab/genetics/',title:'遺傳實驗桌',subject:'生物',unit:'遺傳',minutes:'5–15',kind:'自由操作實驗',description:'自由搭配豌豆親代、點選棋盤方格觀察配子組合，試交高莖豌豆並比較理論機率與抽樣結果。',previousFile:'lab/genetics/legacy.html',previousLabel:'舊版遺傳研究手冊與原紀錄'},
 {id:'earthquake-desk',file:'lab/earthquake/',title:'板塊與地震實驗桌',subject:'地科',unit:'板塊與地震',minutes:'5–15',kind:'自由操作實驗',description:'拖動板塊觀察三種邊界、移動測站比較 P 與 S 波到達時間，自由切換 1～3 站找震央。',previousFile:'lab/earthquake/legacy.html',previousLabel:'舊版板塊與地震研究手冊與原紀錄'},
 {id:'wave-desk',file:'lab/wave/',title:'波的疊加與駐波實驗桌',unit:'波與聲',minutes:'5–15',kind:'自由操作實驗',description:'拖時間觀察繩上的質點與波峰、固定端與自由端反射、同向與反向脈波疊加、三種駐波。',previousFile:'lab/wave/legacy.html',previousLabel:'舊版波的疊加與駐波研究手冊與原紀錄'},
 {id:'motor-desk',file:'lab/motor/',title:'直流馬達實驗桌',unit:'電與磁',minutes:'5–15',kind:'自由操作實驗',description:'同步手轉兩組線圈，改變電流、磁場、換向器與電池數，觀察導線受力、力矩與轉動差異。',previousFile:'lab/motor/legacy.html',previousLabel:'舊版直流馬達研究手冊與原紀錄'}
].map(t=>Object.freeze({subject:'理化',grade:'國中',kind:'引導實驗桌',...t})));

export const mirrorLabDesk=Object.freeze({
 file:'lab/mirror/',title:'面鏡成像實驗桌',subject:'理化',grade:'國中',unit:'光學與面鏡成像',
 description:'自由拖動蠟燭與鏡前光屏，切換平面鏡、凸面鏡與凹面鏡，觀察反射光路、實虛像與對焦。',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'lab/mirror/legacy.html',previousLabel:'舊版面鏡成像研究手冊與原紀錄'
});


export const motionLabDesk=Object.freeze({
 file:'lab/motion/',title:'小車運動圖實驗桌',subject:'理化',grade:'國中',unit:'位置、速度與運動圖',
 description:'自由播放原往返小車或設定兩車初速度與加速度，同步觀察位置、速度圖、正負面積與位移。',
 minutes:'5–15',kind:'自由操作實驗',previousFile:'motion-graphs-desk/',previousLabel:'舊版小車運動圖實驗桌（入門與原紀錄）',
 additionalPreviousFile:'motion-graphs-desk/v2/',additionalPreviousLabel:'舊版進階五案例與原紀錄',
 thirdPreviousFile:'lab/motion/legacy.html',thirdPreviousLabel:'舊版引導實驗桌與研究手冊'
});
