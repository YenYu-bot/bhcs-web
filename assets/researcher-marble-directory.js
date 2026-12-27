// Generated directory-only copy from researcher-lab.js SHA256 e9ebbb1431ac25b141f909ccf28ce1dbc5df39fa0a4b8ee6601a20f1f2883c06
(()=>{'use strict';
const path=location.pathname;
const imgBase=path.includes('/tools/science/')?'../mini-lab/img/':'mini-lab/img/';
const artBase=path.includes('/tools/science/')?'../../assets/science/':'../assets/science/';
const SCENES={biology:['microscope-lab','photosynthesis-factor-lab','genetics-simulation-lab','plant-exchange','ecosystem','circulation','nerve-reflex','homeostasis','cell-division','enzyme'],physics:['force-motion-lab','circuit-lab','optics','wave-sound','electromagnetism','pressure-fluid','energy','motion-graphs','lever-torque','pulley-incline','reflection-refraction','spring-friction','electric-power','electrostatics','specific-heat'],chemistry:['particle-reaction-lab','acid-base-indicator-lab','heat-phase-lab','buoyancy-density-lab','solubility','reaction-rate','atom-builder','stoichiometry','equilibrium','metal-activity','cell-electrolysis','neutralization'],earth:['plate-earthquake-lab','moon-eclipse','seasons','weather-systems','tides']};
const pageKey=(path.split('/').pop()||'').replace(/\.html$/,'');
const sceneName=Object.keys(SCENES).find(k=>SCENES[k].includes(pageKey));
const roomImg=alt=>'<img class="room" src="'+(sceneName?artBase+'scenes/scene-'+sceneName+'.webp':imgBase+'lab-room.jpg')+'" data-fallback="'+imgBase+'lab-room.jpg" alt="'+alt+'">';
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.dataset.fallback&&t.src.indexOf(t.dataset.fallback)<0){t.src=t.dataset.fallback}},true);

// 品牌字體與官網相同；離線或被擋時自動退回系統字體，不影響操作。
(function brandFonts(){if(new URLSearchParams(location.search).has('nofonts')||q0('link[data-bh-fonts]'))return;const l=document.createElement('link');l.rel='stylesheet';l.dataset.bhFonts='';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@900&family=IBM+Plex+Mono:wght@500;600&display=swap';document.head.appendChild(l);function q0(x){return document.querySelector(x)}})();
const safe=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
function header(home,title){const up=path.includes('/tools/science/')?'../../':'../';const h=document.createElement('div');h.className='researcher-header';h.innerHTML='<a class="researcher-brand" href="'+home+'"><i class="bh-logo" aria-hidden="true"></i><span><small>百宏文教 BHCS · 小小研究員虛擬實驗室</small><b>'+safe(title||'小小研究員・虛擬實驗室')+'</b></span></a><nav class="bh-header-links" aria-label="站內導覽"><a class="bh-header-link" href="'+up+'ziyuan.html">學習資源</a><a class="bh-header-link" href="'+up+'index.html">百宏文教官網</a><a class="researcher-home" href="'+home+'">← 研究基地</a></nav>';document.body.insertBefore(h,q('main'));document.body.style.setProperty('--bh-empty-art','url("'+new URL(imgBase+'doc-think.png',location.href).href+'")');}
function activeScreen(){return q('.researcher-screen.is-active')?.dataset.screen||''}
function screenHeading(id){const screen=q('.researcher-screen[data-screen="'+id+'"]'),heading=screen&&q('h1,h2,h3',screen);if(heading&&!heading.hasAttribute('tabindex'))heading.tabIndex=-1;return heading}
function stateFor(id){const prior=history.state&&typeof history.state==='object'?history.state:{};return {...prior,bhcsResearcher:true,screen:id}}
function show(id,options={}){const target=q('.researcher-screen[data-screen="'+id+'"]');if(!target)return;const previous=activeScreen(),push=options.push!==false;qa('.researcher-screen').forEach(s=>{const on=s===target;s.classList.toggle('is-active',on);s.setAttribute('aria-hidden',String(!on))});qa('.researcher-nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.to===id?'step':'false'));if(push&&previous&&previous!==id)history.pushState(stateFor(id),'');else if(options.replace)history.replaceState(stateFor(id),'');scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});if(options.focus!==false)requestAnimationFrame(()=>{if(!target.contains(document.activeElement))screenHeading(id)?.focus({preventScroll:true})});try{sessionStorage.setItem('bhcs-researcher-screen:'+path,id)}catch(_){ }updateNotebookReturn()}
function nav(screens){const n=document.createElement('nav');n.className='researcher-nav';n.setAttribute('aria-label','研究流程');n.setAttribute('role','navigation');screens.forEach((s,i)=>{const screen=q('.researcher-screen[data-screen="'+s.id+'"]');if(screen){screen.setAttribute('role','region');screen.setAttribute('aria-label',s.label);screen.setAttribute('aria-hidden',String(i!==0))}const b=document.createElement('button');b.type='button';const parts=s.label.match(/^([①②③④])\s*(.*)$/);b.innerHTML=parts?'<span class="researcher-step-number" aria-hidden="true">0'+(i+1)+'</span><span>'+safe(parts[2])+'</span>':safe(s.label);b.setAttribute('aria-label',s.label);b.dataset.to=s.id;b.setAttribute('aria-current',i===0?'step':'false');b.onclick=()=>show(s.id);n.appendChild(b)});q('.researcher-header').after(n);history.replaceState(stateFor(activeScreen()||screens[0].id),'');addEventListener('popstate',event=>{if(event.state?.bhcsResearcher&&event.state.screen)show(event.state.screen,{push:false,focus:true})})}
function recordCount(){const body=q('#records');return body?qa('tr',body).filter(row=>!q('.empty,[colspan]',row)).length:0}
function updateNotebookReturn(){const count=recordCount();qa('.researcher-done').forEach(box=>{box.hidden=count<2});qa('[data-return-second]').forEach(button=>{button.hidden=count>=2;button.closest('.researcher-return').hidden=count>=2});qa('[data-open-notebook]').forEach(button=>{button.textContent='查看研究手冊（'+count+'）'})}
function installNotebookReturn(note){const wrap=document.createElement('div');wrap.className='researcher-return';wrap.innerHTML='<button class="researcher-primary" type="button" data-return-second>回去做第二筆 →</button><p>保留兩筆只差一個條件的觀察，才能比較。</p>';wrap.querySelector('button').onclick=()=>show('bench');const intro=q('.researcher-notebook-intro',note);intro?.after(wrap);const done=document.createElement('div');done.className='researcher-done';done.hidden=true;done.innerHTML='<img src="'+imgBase+'doc-cheer.png" alt="" width="64" height="120" loading="lazy"><div><strong>兩筆證據到手了！</strong><p>先看下面的比較：這次只改了哪個條件？讀值往哪個方向變？說得出來，就去挑戰題檢查自己。</p><button class="researcher-primary" type="button">前往挑戰題 →</button></div>';q('button',done).onclick=()=>show('check');wrap.after(done);updateNotebookReturn()}
function coach(text,sub){const d=document.createElement('div');d.className='researcher-coach';d.innerHTML='<img src="'+imgBase+'doc-point.png" alt="" width="64" height="70"><div><strong>余老師提示</strong><p>'+text+'</p>'+(sub?'<p>'+sub+'</p>':'')+'</div>';return d}
function welcome(){const s=document.createElement('section');s.className='researcher-screen is-active';s.dataset.screen='prepare';s.innerHTML='<div class="researcher-welcome"><div class="researcher-welcome-copy"><span class="researcher-kicker">MICROSCOPE MISSION · 顯微觀察站</span><h2>今天不背答案，<br>自己把規律找出來。</h2><p>你會親手移動試片、調焦、換倍率，再用兩筆觀察回答：「影像為什麼反著跑？高倍到底看得更多還是更少？」</p><div class="researcher-promise"><b>今天的研究任務</b><span>① 低倍找到清楚影像</span><span>② 拖動玻片找出影像方向</span><span>③ 換細胞標本比較倍率</span></div><div class="researcher-kit"><span>🔬 顯微鏡</span><span>🧫 玻片</span><span>📒 研究手冊</span></div><button class="researcher-primary" type="button" data-start>領取任務卡 →</button><p><small>建議 10–15 分鐘。直接動手操作，把你看到的變化記進研究手冊。</small></p></div><div class="researcher-scene doc-right">'+roomImg('顯微觀察站的生物實驗桌場景')+'<img class="doc" src="'+imgBase+'doc-point.png" data-fallback="'+imgBase+'doc-wave.png" alt="余老師指向桌上的顯微鏡"><div class="researcher-bubble">先從低倍開始！<br>看清楚、動手移、再換高倍。</div></div></div>';s.querySelector('[data-start]').onclick=()=>show('bench');return s}
function microscope(){document.body.classList.add('researcher-ui');header('science/','虛擬顯微鏡');const main=q('main');const old=[...main.children];old.forEach(x=>x.remove());
 const prep=welcome(),bench=document.createElement('section'),note=document.createElement('section'),check=document.createElement('section');bench.className='researcher-screen';bench.dataset.screen='bench';note.className='researcher-screen';note.dataset.screen='notebook';check.className='researcher-screen';check.dataset.screen='check';
 bench.append(coach('從 4× 物鏡開始。影像清楚之後，拖動下方玻片找出移動方向，再換高倍比較。','拖曳玻片時看上方視野；觀察完成後，可直接在控制區收進研究手冊。'));
 const exp=old.find(x=>x.id==='experiment'),spec=old.find(x=>x.id==='specimens'),obs=old.find(x=>x.id==='observe'),record=old.find(x=>x.id==='record'),quiz=old.find(x=>x.id==='quiz'),guide=old.find(x=>x.classList&&x.classList.contains('lesson-route')),teaching=old.find(x=>x.matches&&x.matches('[aria-label="教材使用指南"]')),missions=old.find(x=>x.querySelector?.('.mission[data-mission]'));
 // Keep the original task nodes and their preset listeners; they live beside #specimens.
 if(missions){const buttons=qa('.mission',missions),tb=q('.missions',missions);if(tb){tb.classList.add('researcher-taskbar');tb.setAttribute('role','group');tb.setAttribute('aria-label','顯微鏡任務卡')}const select=chosen=>buttons.forEach(b=>{b.classList.toggle('is-current',b===chosen);b.setAttribute('aria-pressed',String(b===chosen))});select(null);buttons.forEach(b=>b.addEventListener('click',()=>select(b)));const txt=q('#missionText',missions);if(txt){txt.textContent='先選擇一張任務卡，或用目前的字母 e 玻片自由觀察。';txt.setAttribute('role','status');txt.setAttribute('aria-live','polite')}bench.append(missions)}
 if(exp)bench.append(exp);if(obs)bench.append(obs);if(spec){const reference=document.createElement('details'),summary=document.createElement('summary');reference.className='card section';summary.textContent='標本對照｜三種細胞有什麼不同？';summary.style.cssText='min-height:44px;padding:10px 0;box-sizing:border-box;cursor:pointer';reference.append(summary,spec);bench.append(reference)}

 note.innerHTML='<div class="researcher-notebook-intro"><img class="notebook-doc" src="'+imgBase+'doc-notebook.png" alt="" width="76" height="120" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'notebook-sticker\',textContent:\'📒\'}))"><div><h2>余老師的研究手冊</h2><p>留下低倍、高倍各一筆，再用自己的話寫：「我改了什麼？我看到什麼變化？」</p></div></div>';if(record)note.append(record);if(guide)note.append(guide);if(quiz)check.append(quiz);if(teaching)check.append(teaching);
 main.append(prep,bench,note,check);nav([{id:'prepare',label:'① 接任務'},{id:'bench',label:'② 動手做'},{id:'notebook',label:'③ 研究手冊'},{id:'check',label:'④ 挑戰題'}]);installNotebookReturn(note);
 q('#addRecord')?.addEventListener('click',()=>{setTimeout(updateNotebookReturn,60)});
 q('#checkQuiz')?.addEventListener('click',()=>{q('#quizScore')?.scrollIntoView({block:'center'})});
 let restore='';try{restore=sessionStorage.getItem('bhcs-researcher-screen:'+path)||''}catch(_){}
 if(['bench','notebook','check'].includes(restore))show(restore,{push:false,replace:true,focus:false});
}
const legacyStations={
 'genetics-simulation-lab.html':{title:'遺傳與機率研究站',kicker:'GENETICS MISSION',desc:'從親代配子、龐氏方格到隨機抽樣，自己找出「理論比例」和「實際抽樣」為什麼不一定完全相同。',kit:['🧬 基因型','▦ 龐氏方格','🎲 隨機抽樣']},
 'force-motion-lab.html':{title:'力與運動研究站',kicker:'FORCE & MOTION MISSION',desc:'改變質量、施力與摩擦，直接觀察合力、加速度和運動圖表怎麼一起變。',kit:['🚗 小車','➡️ 受力箭頭','📈 運動圖']},
 'circuit-lab.html':{title:'電路研究站',kicker:'CIRCUIT MISSION',desc:'改變接法、電壓與電阻，從電流路徑與讀值比較串聯、並聯和開路。',kit:['🔋 電源','💡 燈泡','⚡ 電流']},
 'particle-reaction-lab.html':{title:'粒子反應研究站',kicker:'REACTION MISSION',desc:'調整反應物數量，看粒子重新組合，追蹤哪些原子留下、哪些分子先用完。',kit:['⚛️ 粒子','🧪 反應','⚖️ 守恆']},
 'heat-phase-lab.html':{title:'熱與物態研究站',kicker:'HEAT MISSION',desc:'沿著加熱與冷卻曲線追蹤溫度、物態與粒子，找出相變平台的真正意義。',kit:['🌡️ 溫度','💧 物態','🔥 熱量']},
 'plate-earthquake-lab.html':{title:'板塊與地震研究站',kicker:'EARTH MISSION',desc:'切換板塊邊界、觸發地震，再用測站資料找出震央，分清震源、震央與地形。',kit:['🌏 板塊','📍 震央','〰️ 地震波']},
 'buoyancy-density-lab.html':{title:'浮力與密度研究站',kicker:'BUOYANCY MISSION',desc:'把不同物體放進液體，直接比較密度、浮力、排開體積與沉底後的支持力。',kit:['🧊 物體','💧 液體','⚖️ 浮力']},
 'acid-base-indicator-lab.html':{title:'酸鹼與指示劑研究站',kicker:'ACID–BASE MISSION',desc:'調整酸鹼濃度與體積，觀察混合後的 pH、剩餘離子與指示劑顏色。',kit:['🧪 酸鹼','🌈 指示劑','📏 pH']},
 'photosynthesis-factor-lab.html':{title:'光合作用因素研究站',kicker:'PLANT MISSION',desc:'改變光照、二氧化碳與溫度，觀察哪一項因素限制目前的光合作用速率。',kit:['☀️ 光照','🌿 植物','💨 CO₂']}
};
function legacyWelcome(meta){const s=document.createElement('section');s.className='researcher-screen is-active';s.dataset.screen='prepare';s.innerHTML='<div class="researcher-welcome"><div class="researcher-welcome-copy"><span class="researcher-kicker">'+safe(meta.kicker)+'</span><h2>'+safe(meta.title)+'</h2><p>'+safe(meta.desc)+'</p><div class="researcher-promise"><b>余老師的研究規則</b><span>① 每次只改一個條件</span><span>② 看圖像，也讀數值</span><span>③ 至少留下兩筆可以比較的紀錄</span></div><div class="researcher-kit">'+meta.kit.map(x=>'<span>'+safe(x)+'</span>').join('')+'</div><button class="researcher-primary" type="button" data-start>領取任務卡 →</button></div><div class="researcher-scene">'+roomImg('小小研究員虛擬實驗室場景')+'<img class="doc" src="'+imgBase+'doc-point.png" alt="余老師帶領研究任務"><div class="researcher-bubble">先動手做一輪，<br>再用兩筆證據找規律！</div></div></div>';s.querySelector('[data-start]').onclick=()=>show('bench');return s}
function legacyStation(){const key=path.split('/').pop(),meta=legacyStations[key];if(!meta)return false;document.body.classList.add('researcher-ui','legacy-researcher');header('science/',meta.title);const main=q('main');if(!main)return true;const old=[...main.children];old.forEach(x=>x.remove());const prep=legacyWelcome(meta),bench=document.createElement('section'),note=document.createElement('section'),check=document.createElement('section');bench.className='researcher-screen';bench.dataset.screen='bench';note.className='researcher-screen';note.dataset.screen='notebook';check.className='researcher-screen';check.dataset.screen='check';
 const guide=old.find(x=>x.classList?.contains('lesson-route')),exp=old.find(x=>x.classList?.contains('labgrid')),record=old.find(x=>x.id==='record'),quiz=old.find(x=>x.id==='quiz'),teaching=old.find(x=>x.matches?.('[aria-label="教材使用指南"]'));const expI=old.indexOf(exp),recI=old.indexOf(record),quizI=old.indexOf(quiz);const used=new Set([guide,record,quiz,teaching].filter(Boolean));
 bench.append(coach('先完成一輪操作，再只改一個條件做第二輪。觀察圖像、讀值和變化方向。','不用先猜答案；研究手冊要留下的是你真的看到的證據。'));if(exp){bench.append(exp);used.add(exp)}if(expI>=0&&recI>expI)old.slice(expI+1,recI).forEach(x=>{if(!used.has(x)){bench.append(x);used.add(x)}});
 note.innerHTML='<div class="researcher-notebook-intro"><img class="notebook-doc" src="'+imgBase+'doc-notebook.png" alt="" width="76" height="120" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'notebook-sticker\',textContent:\'📒\'}))"><div><h2>余老師的研究手冊</h2><p>把觀察結果收進手冊，再比較兩筆只差一個條件的紀錄。</p></div></div>';if(record){note.append(record);used.add(record)}if(guide){note.append(guide);used.add(guide)}
 if(quiz){check.append(quiz);used.add(quiz)}if(teaching){check.append(teaching);used.add(teaching)}old.forEach(x=>{if(!used.has(x))check.append(x)});main.append(prep,bench,note,check);nav([{id:'prepare',label:'① 接任務'},{id:'bench',label:'② 動手做'},{id:'notebook',label:'③ 研究手冊'},{id:'check',label:'④ 挑戰題'}]);installNotebookReturn(note);q('#addRecord')?.addEventListener('click',()=>setTimeout(updateNotebookReturn,60));q('#checkQuiz')?.addEventListener('click',()=>q('#quizScore')?.scrollIntoView({block:'center'}));let restore='';try{restore=sessionStorage.getItem('bhcs-researcher-screen:'+path)||''}catch(_){}if(['bench','notebook','check'].includes(restore))show(restore,{push:false,replace:true,focus:false});return true}
function scienceWelcome(conf){const s=document.createElement('section');s.className='researcher-screen is-active';s.dataset.screen='prepare';const tasks=(conf.tasks||[]).slice(0,3).map((t,i)=>'<span>'+'①②③'.charAt(i)+' '+safe(t.title.replace(/^① |^② |^③ /,''))+'</span>').join('');s.innerHTML='<div class="researcher-welcome"><div class="researcher-welcome-copy"><span class="researcher-kicker">SCIENCE MISSION · '+safe(conf.unit)+'研究站</span><h2>'+safe(conf.title.replace('實驗室','研究站'))+'</h2><p>'+safe(conf.description)+'</p><div class="researcher-promise"><b>今天的研究任務</b>'+tasks+'<em class="researcher-guess">先猜猜看：哪個讀值會變大或變小？先記在心裡，不用作答。</em></div><div class="researcher-kit"><span>🧪 改變條件</span><span>👀 讀取觀察</span><span>📒 留下證據</span></div><button class="researcher-primary" type="button" data-start>領取任務卡 →</button><p><small>建議 '+safe(conf.minutes)+' 分鐘。先猜也可以，不擋操作、不評對錯。</small></p></div><div class="researcher-scene">'+roomImg('小小研究員虛擬實驗室場景')+'<img class="doc" src="'+imgBase+'doc-point.png" alt="余老師帶領研究任務"><div class="researcher-bubble">先改一個條件，<br>再看數據怎麼變！</div></div></div>';s.querySelector('[data-start]').onclick=()=>show('bench');return s}
function scienceStation(){const configNode=q('#lab-config');if(!configNode)return;let conf;try{conf=JSON.parse(configNode.textContent)}catch(_){return}if(!conf.noPrediction)return;document.body.classList.add('researcher-ui','researcher-station');header('./',conf.title);const main=q('#main'),old=[...main.children];old.forEach(x=>x.remove());const prep=scienceWelcome(conf),bench=document.createElement('section'),note=document.createElement('section'),check=document.createElement('section');bench.className='researcher-screen';bench.dataset.screen='bench';note.className='researcher-screen';note.dataset.screen='notebook';check.className='researcher-screen';check.dataset.screen='check';
 const used=new Set(),lesson=old.find(x=>x.classList?.contains('lesson-meta')),missions=old.find(x=>x.querySelector?.('.missions')),exp=old.find(x=>x.id==='experiment'),records=old.find(x=>x.id==='records-section'),quiz=old.find(x=>x.id==='quiz'),teacher=old.find(x=>x.id==='teacher');
 [lesson,missions,exp,records,quiz,teacher].filter(Boolean).forEach(x=>used.add(x));if(lesson)prep.append(lesson);bench.append(coach('先挑一張任務卡，或自己設定條件；每次只改一個變因，觀察圖像與讀值怎麼變。','完成一輪後，把數據和自己的解釋收進研究手冊。'));if(missions)bench.append(missions);if(exp)bench.append(exp);
 note.innerHTML='<div class="researcher-notebook-intro"><img class="notebook-doc" src="'+imgBase+'doc-notebook.png" alt="" width="76" height="120" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'notebook-sticker\',textContent:\'📒\'}))"><div><h2>余老師的研究手冊</h2><p>至少保留兩筆只差一個條件的觀察，再用自己的話寫出數據怎麼變、你怎麼解釋。結果和你原本想的一樣嗎？</p></div></div>';if(records)note.append(records);if(quiz)check.append(quiz);if(teacher)check.append(teacher);old.filter(x=>!used.has(x)).forEach(x=>check.append(x));main.append(prep,bench,note,check);nav([{id:'prepare',label:'① 接任務'},{id:'bench',label:'② 動手做'},{id:'notebook',label:'③ 研究手冊'},{id:'check',label:'④ 挑戰題'}]);installNotebookReturn(note);
 const stage=q('#diagram');if(stage){const zoom=document.createElement('button');zoom.type='button';zoom.className='researcher-zoom';zoom.setAttribute('aria-pressed','false');zoom.textContent='🔍 放大圖解';zoom.onclick=()=>{const on=!stage.classList.contains('is-zoomed');stage.classList.toggle('is-zoomed',on);zoom.setAttribute('aria-pressed',String(on));zoom.textContent=on?'↩ 縮回全圖':'🔍 放大圖解'};stage.after(zoom);const fit=()=>{if(stage.classList.contains('is-zoomed'))return;stage.classList.remove('is-tall');stage.classList.toggle('is-tall',stage.scrollHeight>stage.clientHeight+8)};new MutationObserver(()=>requestAnimationFrame(fit)).observe(stage,{childList:true,subtree:true});addEventListener('resize',fit)}
 q('#add-record')?.addEventListener('click',()=>setTimeout(updateNotebookReturn,60));q('#check-quiz')?.addEventListener('click',()=>q('#quiz-score')?.scrollIntoView({block:'center'}));let restore='';try{restore=sessionStorage.getItem('bhcs-researcher-screen:'+path)||''}catch(_){}if(['bench','notebook','check'].includes(restore))show(restore,{push:false,replace:true,focus:false})}
function directory(){document.body.classList.add('researcher-directory');const main=q('main');if(!main)return;q('.hero')?.remove();const h=document.createElement('div');h.className='researcher-header';h.innerHTML='<a class="researcher-brand" href="./"><i class="bh-logo" aria-hidden="true"></i><span><small>百宏文教 BHCS · 自然探究</small><b>小小研究員・虛擬實驗室</b></span></a><nav class="bh-header-links" aria-label="站內導覽"><a class="bh-header-link" href="../mini-lab/">國小科學實驗室</a><a class="bh-header-link" href="../../index.html">百宏文教官網</a><a class="researcher-home" href="../../ziyuan.html">← 學習資源</a></nav>';document.body.insertBefore(h,main);const lobby=document.createElement('section');lobby.className='researcher-welcome researcher-lobby';lobby.innerHTML='<div class="researcher-welcome-copy"><span class="researcher-kicker">SCIENCE LAB · 國小自然／國中生物・理化・地科</span><h1>小小研究員<br>虛擬實驗室</h1><p>每一站都是一個可以動手的問題：改一個條件、看數據怎麼變、把證據記進研究手冊，最後用挑戰題檢查自己懂了沒。免登入，手機、平板、電腦都能用。</p><div class="researcher-promise"><b>第一次來？</b><span>從顯微鏡實驗桌開始最剛好。</span><span>跟著余老師操作，完成後把證據收進研究手冊。</span></div><div class="researcher-kit"><span>🔬 觀察</span><span>🧪 操作</span><span>📒 紀錄</span></div><a class="researcher-primary" href="../lab/microscope/">進入顯微鏡實驗桌 →</a></div><div class="researcher-scene"><img class="room" src="../mini-lab/img/lab-room.jpg" alt="小小研究員實驗室大廳"><img class="doc" src="../mini-lab/img/doc-wave.png" alt="余老師"><div class="researcher-bubble">挑一張任務卡，<br>今天想研究什麼？</div></div>';main.insertBefore(lobby,main.firstChild);
 const subjectIcons={生物:'icon-photo.png',理化:'icon-cabbage.png',地科:'icon-solar.png','國小自然':'icon-tools.png'};
 const STATION={'microscope-lab':['microscope','移動試片、換倍率，找出影像方向與視野大小的規律。'],'photosynthesis-factor-lab':['photosynthesis','只改光照、二氧化碳或溫度其中一項，找出是哪個因素限制了光合作用。'],'genetics-simulation-lab':['genetics','設定親代基因型，比較龐氏方格的理論比例和實際抽樣的子代數。'],'force-motion-lab':['force','改變施力或接觸面，比較合力、加速度與速度的變化。'],'buoyancy-density-lab':['buoyancy','把同一個物體放進不同液體，比較浮沉狀態與浮力讀值。'],'particle-reaction-lab':['particle','改變反應物的數量，找出誰先用完，並檢查反應前後原子數有沒有變。'],'acid-base-indicator-lab':['acid-base','改變酸與鹼的體積或濃度，觀察 pH 與指示劑顏色怎麼變。'],'heat-phase-lab':['heat','持續加熱，比較升溫階段和狀態變化階段的溫度曲線。'],'circuit-lab':['circuit','比較單燈、串聯和並聯，看電流與燈泡亮度有什麼不同。'],'plate-earthquake-lab':['plate','比較不同板塊邊界的震源深度，再用 P 波與 S 波的到達時間差找震央。'],'optics':['optics','把物體放在兩倍焦距外和焦點內，比較像的位置、大小與正倒。'],'wave-sound':['wave','固定聲速只改頻率，看波長怎麼變；再比較開管和閉管的共振。'],'electromagnetism':['electromagnet','改變匝數和電流，比較電磁鐵磁場的強弱與方向。'],'pressure-fluid':['pressure','改變深度或液體密度看水壓；再比較管子變窄時流速與壓力的變化。'],'solubility':['solubility','固定水量、改變溫度，比較能溶多少、還剩多少沒溶。'],'energy':['energy','改變高度或損耗比例，追蹤位能、動能與內能的總和。'],'moon-eclipse':['moon','移動月球位置，對照從地球看和從太空看的月相，再找日月食的條件。'],'seasons':['seasons','改變緯度和季節，比較正午太陽高度與白晝長度。'],'plant-exchange':['plant-exchange','改變光照、氣孔開度或濕度，分開比較光合作用、呼吸作用與蒸散。'],'ecosystem':['ecosystem','追蹤能量在食物網中往上傳還剩多少，再看族群數量怎麼接近承載量。'],'motion-graphs':['motion-graphs','改變初速度和加速度，從 x-t 圖的斜率讀速度、從 v-t 圖的面積讀位移。'],'specific-heat':['specific-heat','用同樣的熱源加熱兩種物質，比較溫度上升，用比熱解釋生活現象。'],'electrostatics':['electrostatics','比較帶電棒靠近、接地與接觸時，金屬球的電子怎麼移動、最後帶什麼電。'],'electric-power':['electric-power','比較固定電壓與固定電流時電阻對發熱的影響，並由電能估算水溫上升。'],'spring-friction':['spring-friction','掛砝碼找出彈簧伸長的規律，再拉木塊觀察靜摩擦力怎麼跟著拉力變。'],'lever-torque':['lever-torque','改變重物、施力和施力方向，比較兩側力矩，找出真正的力臂。'],'pulley-incline':['pulley-incline','換用定滑輪、動滑輪、滑輪組和斜面，比較施力、移動距離和做的功。'],'reaction-rate':['reaction-rate','固定大理石總質量與過量稀鹽酸，只改粒徑，觀察氣泡並用二氧化碳體積曲線比較速率與總量。'],'enzyme':['enzyme','改變溫度與 pH，比較兩種酵素的活性，看高溫變性為什麼救不回來。'],'cell-division':['cell-division','一步步比較有絲分裂與減數分裂，看染色體數與 DNA 量怎麼變。'],'homeostasis':['homeostasis','觀察血糖和體溫偏離後怎麼被拉回來，比較胰島素正常與不足的差別。'],'nerve-reflex':['nerve-reflex','比較三種反應的神經路徑，找出哪些經過大腦，再用接尺實驗算出反應時間。'],'circulation':['circulation','沿著血液走一圈，分辨體循環與肺循環，再比較運動時心跳與心輸出量的變化。'],'tides':['tides','改變月齡與時刻，觀察一天兩次滿潮，以及大潮、小潮與月相的關係。'],'weather-systems':['weather-systems','切換高低氣壓、半球與鋒面，判斷風怎麼轉、空氣往上或往下，以及過境前後的天氣。'],'neutralization':['neutralization','用氫氧化鈉滴定鹽酸，找出當量點，觀察 pH 與酚酞顏色的變化。'],'cell-electrolysis':['cell-electrolysis','比較鋅銅電池與電解：哪一極變輕變重、產生什麼氣體、電子與離子怎麼移動。'],'metal-activity':['metal-activity','把金屬片放進不同溶液，從析出或冒泡判斷活性大小，找出誰失去電子。'],'equilibrium':['equilibrium','觀察可逆反應怎麼達到平衡，改變溫度或加入反應物時平衡往哪裡移動。'],'stoichiometry':['stoichiometry','把反應物質量換成莫耳數，找出誰先用完、生成多少，並核對總質量。'],'atom-builder':['atom-builder','調整質子、中子、電子的數目，分辨元素、離子與同位素。'],'reflection-refraction':['reflection-refraction','改變入射角和介質，比較反射角與折射角，再找出平面鏡的像在哪裡。'],'lenses':['optics'],'convex-lens-imaging':['optics'],'eye-lesson':['optics'],'color-primaries':['optics'],'waves':['wave'],'dc-motor':['electromagnet'],'generator-sim':['electromagnet'],'moon-phases':['moon'],"mini-lab":["","從安全守則、器材認識到水質與酸鹼生活實驗，適合國小親子或師生共學。"],"frog-dissection":["circulation","依步驟觀察青蛙外部與內部器官構造，完成虛擬解剖與構造辨識。"],"circuit-guided":["circuit","親手接線、操作開關與安培計／伏特計，實測串並聯的電流與電壓分佈。"],"buoyancy":["buoyancy","把鋁塊放進清水與濃鹽水，量出浮力與排開液重，找出浮沉規律。"],"lever":["lever-torque","移動並加掛砝碼，比較左右兩邊力矩，找出槓桿平衡的條件。"],"pulley":["pulley-incline","比較定滑輪、動滑輪與滑輪組的拉力、拉繩距離與做的功。"],"incline":["pulley-incline","沿不同長度與高度的斜面拉木箱，比較省力程度、功與摩擦影響。"],"friction-efficiency":["spring-friction","在光滑、粗糙與砂紙坡面比較拉力做的功、位能與摩擦生熱，算出機械效率。"],"motion":["motion-graphs","操作小車並比對位置–時間圖與速度–時間圖，練習讀圖與累積觀察證據。"],"mirror":["reflection-refraction","比較平面鏡、凸面鏡與凹面鏡五種物距的成像性質與光屏實像。"],"lens":["optics","移動物體與光屏，比較凸透鏡與凹透鏡的實像、虛像與放大倍率。"],"pressure":["pressure","操作托里切利氣壓計、水下壓力探頭與密閉針筒，比較表壓、絕對壓力與氣體壓縮。"],"moon":["moon","讓月球繞地球公轉，對照月相變化並找出日食與月食的交點條件。"],"atom":["atom-builder","調整質子、中子與電子數量，分辨元素、離子電荷與同位素。"],"weather":["weather-systems","比較高低氣壓、南北半球風向與冷鋒、暖鋒、滯留鋒的天氣變化。"],"metal":["metal-activity","把鋅、鐵、銅放進鹽類溶液與稀鹽酸，用析出與氣泡證據排出金屬活性。"],"electrolysis":["cell-electrolysis","比較鋅銅電池電子流向、電解水產生氫氧氣體與電解硫酸銅電鍍。"],"heat":["specific-heat","用相同熱源加熱水與鐵，比較升溫曲線與質量變化，分清熱量、溫升與比熱。"],"circuit":["circuit","接通開關快速比較電池數、串聯與並聯的電流、電壓與燈泡亮度。"],"phase":["heat","持續加熱冰塊，追蹤熔化與沸騰的溫度平台並比較質量加倍的差異。"],"balance":["particle","調整反應式係數，清點反應前後各種原子個數，完成化學反應式平衡。"],"indicator":["acid-base","滴加石蕊、酚酞與廣用指示劑，用顏色變化判斷五種溶液的酸鹼強弱。"],"newton":["force","改變拉力、質量與摩擦力，從小車每秒位置找出合力、質量與加速度關係。"],"color":["optics","疊合紅綠藍三原色光與青洋紅黃顏料，比較相加與相減混色及物體顏色。"],"eye":["optics","觀察正常眼、近視與遠視的成像位置，挑選合適透鏡把像調回視網膜。"],"microscope":["microscope","移動玻片、粗細對焦、切換倍率與光圈，比較洋蔥、水蘊草與解剖顯微鏡。"],"photosynthesis":["photosynthesis","只改光照、二氧化碳或水溫其中一項，數氧氣泡找出光合作用限制因素。"],"genetics":["genetics","用棋盤方格排出豌豆基因型、做試交，並比較理論機率與實際隨機抽樣。"],"earthquake":["plate","比較三種板塊邊界的震源深度，再用 P 波與 S 波時間差與三測站找震央。"],"wave":["wave","觀察繩波質點振動、固定端與自由端反射、脈波疊加，並數駐波節點算波長。"],"motor":["electromagnet","觀察通電線圈在磁場中的受力，比較電流方向、磁場與換向器如何讓馬達持續轉動。"]};
 qa('.resource').forEach(c=>{const subject=c.dataset.subject||'國小自然';const href=(q('a.open,.open a,a[href]',c)||{}).getAttribute?.('href')||'';const key=href.replace(/\/$/,'').split('/').pop().replace(/\.html$/,'');const st=STATION[key]||[];const img=document.createElement('img');img.className='station-icon';img.alt='';img.loading='lazy';img.width=70;img.height=70;const fb='../mini-lab/img/'+(subjectIcons[subject]||'icon-tools.png');if(st[0]){img.src='../../assets/science/icons/icon-'+st[0]+'.webp';img.dataset.fallback=fb}else img.src=fb;c.prepend(img);const label=document.createElement('span');label.className='station-label';label.textContent='研究站';c.insertBefore(label,q('h2,h3',c));if(st[1]){const line=document.createElement('p');line.className='mission-line';line.textContent='任務：'+st[1];const open=q('.open',c);if(open)c.insertBefore(line,open);else c.appendChild(line)}
  const tags=qa('.tags .tag',c).map(t=>t.textContent.trim()),sub=q('p.subtle',c),parts=(sub?sub.textContent:'').split('·').map(x=>x.trim());
  const meta=document.createElement('p');meta.className='bh-meta';meta.textContent=[tags[1]||'',parts[0]||''].filter(Boolean).join(' · ');c.insertBefore(meta,q('h2,h3',c));
  const open=q('a.open',c);if(open){open.setAttribute('aria-label',open.textContent.trim());const mins=(parts[1]||'').replace('建議','').replace('分鐘','分').trim();open.innerHTML='<span>開始研究 →</span>'+(mins?'<span class="bh-time">'+safe(mins)+'</span>':'')}});
 const catalog=q('.catalog');if(catalog){const GROUPS=[['國小自然','ELEMENTARY','生活裡的實驗，建議大人陪同'],['生物','BIOLOGY','細胞、遺傳、植物與生態'],['理化','PHYSICS · CHEMISTRY','力、電、光、熱、物質與反應'],['地科','EARTH SCIENCE','板塊、月相、四季']];catalog.classList.add('bh-grouped');
  GROUPS.forEach(g=>{const cards=qa('.resource',catalog).filter(c=>(c.dataset.subject||'國小自然')===g[0]&&c.parentElement===catalog);if(!cards.length)return;const sec=document.createElement('section');sec.className='bh-group';sec.dataset.group=g[0];sec.innerHTML='<div class="bh-group-head"><h2>'+safe(g[0])+'</h2><span>'+safe(g[1])+'</span><p>'+safe(g[2])+'</p></div><div class="catalog"></div>';const grid=q('.catalog',sec);cards.forEach(c=>{const h=q('h2',c);if(h){const h3=document.createElement('h3');h3.innerHTML=h.innerHTML;h.replaceWith(h3)}grid.append(c)});catalog.append(sec)});
  const sync=()=>qa('.bh-group',catalog).forEach(sec=>{sec.hidden=!qa('.resource',sec).some(c=>!c.hidden)});qa('.filters input,.filters select').forEach(el=>el.addEventListener('input',()=>setTimeout(sync,0)));q('#clearFilters')?.addEventListener('click',()=>setTimeout(sync,0));sync()}
}
if(path.endsWith('/microscope-lab.html'))microscope();else if(path.endsWith('/tools/science/')||path.endsWith('/tools/science/index.html'))directory();else if(path.includes('/tools/science/')&&path.endsWith('.html'))scienceStation();else legacyStation();
// Give every legacy station the same save path as the newer stations.
function installBenchRecords(){
 const source=q('#addRecord'),bench=q('[data-screen="bench"]');
 if(!source||!bench)return;
 const box=document.createElement('div');box.className='researcher-save';
 box.innerHTML='<button type="button" class="researcher-primary researcher-bench-record">把這次觀察收進手冊</button><p class="researcher-save-status" role="status" aria-live="polite"></p><button type="button" class="researcher-notebook-link" data-open-notebook>查看研究手冊</button>';
 const save=q('.researcher-bench-record',box),message=q('.researcher-save-status',box);
 const sync=()=>{save.disabled=source.disabled;if(source.disabled&&source.dataset.recordSaveState==='persisted'){message.textContent='完成本輪操作後，就能保存觀察。';return;}if(source.dataset.recordSaveMessage){message.textContent=source.dataset.recordSaveMessage;return;}if(source.disabled)message.textContent='完成本輪操作後，就能保存觀察。';else if(!message.dataset.saved)message.textContent='觀察已準備好，可以收進手冊。';};
 save.addEventListener('click',()=>{const before=recordCount();source.click();if(source.dataset.recordSaveMessage){sync();}else if(recordCount()>before){message.dataset.saved='true';message.textContent='已收進第 '+recordCount()+' 筆觀察。只改一個條件，再做一次比較。';}updateNotebookReturn()});
 q('[data-open-notebook]',box).addEventListener('click',()=>show('notebook'));
 const target=q('#sampleStatus',bench)||q('.labgrid > .panel',bench);
 if(target?.id==='sampleStatus')target.after(box);else (target||bench).append(box);
 new MutationObserver(()=>{delete message.dataset.saved;sync()}).observe(source,{attributes:true,attributeFilter:['disabled','data-record-save-message','data-record-save-state']});sync();
}
function installNotebookUpdates(){
 const records=q('#records');if(!records)return;
 new MutationObserver(updateNotebookReturn).observe(records,{childList:true,subtree:true});updateNotebookReturn();
}
// Do not mark an unanswered question wrong or leave an old score after editing.
function installLegacyQuizFeedback(){
 const check=q('#checkQuiz'),score=q('#quizScore'),quiz=q('#quiz');if(!check||!score||!quiz)return;
 const questions=qa('.quizItem fieldset',quiz);
 check.addEventListener('click',event=>{
  const missing=questions.filter(fs=>!q('input:checked',fs));if(!missing.length)return;
  event.preventDefault();event.stopImmediatePropagation();
  questions.forEach(fs=>{const out=q('.feedback',fs.closest('.quizItem'));out.className='feedback';out.textContent=q('input:checked',fs)?'':'尚未作答，請先選擇答案。'});
  score.textContent='已答 '+(questions.length-missing.length)+'／'+questions.length+' 題，請補完未答題後再檢查。';
  const input=q('input',missing[0]);input?.focus({preventScroll:true});missing[0].scrollIntoView({block:'start',behavior:'instant'});
 },true);
 quiz.addEventListener('change',event=>{
  if(!event.target.matches('input[type="radio"]'))return;
  const out=q('.feedback',event.target.closest('.quizItem'));if(out){out.textContent='';out.className='feedback'}
  score.textContent='答案已變更，請重新檢查。';
 });
}
// 全對時給一個明確的收尾，並指回研究基地。
function installQuizCheer(){
 const score=q('#quizScore')||q('#quiz-score');if(!score)return;
 const home=path.includes('/tools/science/')?'./':'science/';
 const box=document.createElement('div');box.className='researcher-cheer';box.hidden=true;
 box.innerHTML='<img src="'+imgBase+'doc-cheer.png" alt="" width="64" height="120" loading="lazy"><div><strong>三題全對，這一站完成！</strong><p>記得回研究手冊看看自己的兩筆證據；準備好了就挑下一站。</p><a class="researcher-primary" href="'+home+'">回研究基地挑下一站 →</a></div>';
 score.after(box);
 const sync=()=>{const t=score.textContent||'',m=t.match(/答對\s*(\d+)\s*[／\/]\s*(\d+)/);box.hidden=!(m&&m[1]===m[2]&&!/請補完/.test(t))};
 new MutationObserver(sync).observe(score,{childList:true,characterData:true,subtree:true});sync();
}
installBenchRecords();installNotebookUpdates();installLegacyQuizFeedback();installQuizCheer();
// Keep the short speech notch level with the mouth in the painted image,
// including object-fit letterboxing, font wrapping and viewport changes.
function alignWelcomeSpeech(){
 qa('.researcher-scene').forEach(scene=>{
  const doc=q('.doc',scene),bubble=q('.researcher-bubble',scene);
  if(!doc||!bubble)return;
  const align=()=>{
   if(!scene.offsetWidth||!doc.naturalWidth)return;
   const s=scene.getBoundingClientRect(),bw=bubble.offsetWidth,bh=bubble.offsetHeight;
   // Reserve real space above the character, including the short downward tail.
   scene.style.setProperty('--speech-reserve',(bh+28)+'px');
   const d=doc.getBoundingClientRect();
   const scale=Math.min(d.width/doc.naturalWidth,d.height/doc.naturalHeight);
   const w=doc.naturalWidth*scale,h=doc.naturalHeight*scale;
   const x=d.left-s.left+(d.width-w)/2,y=d.top-s.top+(d.height-h)/2;
   const mirrored=getComputedStyle(doc).transform.startsWith('matrix(-1');
   const mouthFraction=doc.src.includes('doc-wave')?.5:.42;
   const mouthX=x+w*(mirrored?1-mouthFraction:mouthFraction);
   const pad=s.width<500?12:24;
   const left=Math.max(pad,Math.min(s.width-bw-pad,mouthX-bw/2));
   const top=Math.max(12,y+h*.025-bh-24);
   bubble.style.setProperty('--speech-left',left+'px');
   bubble.style.setProperty('--speech-top',top+'px');
   bubble.style.setProperty('--speech-tail-left',Math.max(16,Math.min(bw-36,mouthX-left-10))+'px');
   bubble.classList.add('is-aligned');
  };
  doc.addEventListener('load',align);
  if(typeof ResizeObserver!=='undefined'){
   const observer=new ResizeObserver(align);observer.observe(scene);observer.observe(doc);observer.observe(bubble);
  }
  document.fonts?.ready.then(align);align();
 });
}
alignWelcomeSpeech();
})();

/* 第一批研究站的余老師引導：頁面內有 <script type="application/json" id="lab-guide"> 時才啟動。
   沒有共用模型，所以確認題的答案取自按下主要按鈕後頁面上顯示的讀值（等讀值穩定才出題）。
   只做提示、不鎖住控制項；完成狀態記在 localStorage。 */
(function(){
 const cfgEl=document.getElementById('lab-guide');if(!cfgEl)return;
 let cfg;try{cfg=JSON.parse(cfgEl.textContent)}catch(_){return}
 const microscope=location.pathname.endsWith('/microscope-lab.html');
 const steps=(cfg.steps||[]).map((st,i)=>microscope?{...st,focus:{id:['obj4','obj10','obj10','obj4'][i],checked:true}}:st),runBtn=document.getElementById(cfg.run);if(!steps.length||!runBtn)return;
 const key='bhcs-legacy-guide-'+location.pathname.split('/').pop(),$=id=>document.getElementById(id);
 const panel=runBtn.closest('.panel,aside,section')||runBtn.parentNode;
 // 同一面板的控制項，再加上步驟中指名、但放在其他面板的控制項（例如顯微鏡的物鏡）
 const named=new Set(steps.flatMap(st=>[st.focus&&st.focus.id,...Object.keys(st.values||{})]).filter(Boolean));
 const controls=[...new Set([...panel.querySelectorAll('input,select'),...[...named].map(id=>document.getElementById(id)).filter(Boolean)])].filter(e=>e.id&&e.id!=='level'&&e.type!=='hidden');
 const initial=Object.fromEntries(controls.map(e=>[e.id,(e.type==='radio'||e.type==='checkbox')?e.checked:e.value]));
 const wrap=e=>e.closest('label,.field,.control')||e;
 const box=document.createElement('div');box.id='guide-box';box.className='guide-box'+(microscope?' microscope-guide':'');box.setAttribute('aria-live','polite');panel.insertBefore(box,panel.querySelector('h2,h3')?panel.querySelector('h2,h3').nextSibling:panel.firstChild);
 let gi=0,phase='',active=false,pollTimer=null,revision=0;
 // Microscope evidence belongs to a specific operation, not a cached answer string.
 const evidence=()=>JSON.stringify([controls.map(e=>[e.id,e.type==='radio'||e.type==='checkbox'?e.checked:e.value]),$('level')?.value,$('scopeCover')?.hidden,($(steps[gi]?.read)||{}).textContent]);
 const fresh=(stamp,snapshot)=>!microscope||(active&&phase==='check'&&revision===stamp&&focusOk(steps[gi])&&$('scopeCover')?.hidden&&evidence()===snapshot);
 function invalidateMicroscope(){
  if(!microscope||!active)return;
  revision++;clearInterval(pollTimer);
  // Keep evidence invalidation synchronous, but announce only a changed guide instruction.
  // Pointer moves can arrive every frame while the same observe/set instruction remains valid.
  if(steps[gi].focus&&!focusOk(steps[gi])){if(phase!=='set'){phase='set';render();mark()}return}
  if(phase==='observe'&&runUsable())return;
  toObserve();
 }
 const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
 const btn=(txt,fn,cls)=>{const b=node('button',txt,cls);b.type='button';b.addEventListener('click',fn);return b};
 const fire=e=>{e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
 const setCtl=(id,v)=>{const e=$(id);if(!e)return;if(e.type==='radio'||e.type==='checkbox'){if(e.checked!==!!v){if(e.type==='radio'&&v)e.click();else{e.checked=!!v;fire(e)}}}else if(String(e.value)!==String(v)){e.value=v;fire(e)}};
 const focusOk=st=>{const f=st.focus;if(!f)return true;const e=$(f.id);if(!e)return false;return f.checked!==undefined?e.checked===f.checked:String(e.value)===String(f.value)};
 const mark=()=>{const st=steps[gi]||{};const fw=new Set(controls.filter(e=>phase==='set'&&st.focus&&st.focus.id===e.id).map(wrap));new Set(controls.map(wrap)).forEach(w=>{const isF=fw.has(w);w.toggleAttribute('data-guide-focus',isF);w.toggleAttribute('data-guide-dim',active&&phase!==''&&!isF)});runBtn.toggleAttribute('data-guide-focus',active&&phase==='observe')};
 const clear=()=>document.querySelectorAll('[data-guide-focus],[data-guide-dim]').forEach(n=>{n.removeAttribute('data-guide-focus');n.removeAttribute('data-guide-dim')});
 const labelOf=id=>{const e=$(id);if(!e)return id;const l=document.querySelector('label[for="'+id+'"]');return (l?l.textContent:wrap(e).textContent||id).replace(/\s+/g,' ').trim().slice(0,20)};
 function render(){box.replaceChildren();
  if(!active){box.classList.add('guide-done');box.append(node('p',microscope?'倍率與視野入門已結束。接著選上方任務卡，親手調焦、移動玻片與比較細胞，再留下兩筆觀察紀錄。':'你已完成余老師的引導，現在可以自由練習：試試任務，或自己改條件觀察。'),btn(microscope?'重看倍率與視野入門':'重看引導',()=>start(0),'guide-replay'));return}
  box.classList.remove('guide-done');const st=steps[gi];box.append(node('strong',(microscope?'倍率與視野入門｜余老師引導 ':'余老師引導 ')+(gi+1)+'／'+steps.length),node('p',st.say));
  const todo=phase==='set'?(st.focus.checked!==undefined?'選擇「'+labelOf(st.focus.id)+'」。':'把「'+labelOf(st.focus.id)+'」調到 '+(st.focus.label||st.focus.value)+'。'):phase==='observe'?'按「'+runBtn.textContent.trim()+'」看結果。':phase==='wait'?'觀察中……':'';if(todo)box.append(node('p',todo,'guide-todo'));
  if(phase==='check'){const opts=node('div',null,'guide-options'),fb=node('p','','guide-feedback'),now=($(st.read)||{}).textContent,stamp=revision,snapshot=evidence();
   box.append(node('p',st.q,'guide-question'),opts,fb);
   st.options.forEach(([val,label])=>opts.append(btn(label,()=>{if(!fresh(stamp,snapshot)){invalidateMicroscope();return}if(String(now).trim()===val){fb.textContent='答對了！'+(st.explain||'');opts.querySelectorAll('button').forEach(b=>b.disabled=true);box.insertBefore(gi+1<steps.length?btn('下一步 →',()=>{if(!fresh(stamp,snapshot)){invalidateMicroscope();return}start(gi+1)},'primary'):btn(microscope?'完成入門，開始任務實驗 →':'完成引導，開始自由練習 →',()=>{if(!fresh(stamp,snapshot)){invalidateMicroscope();return}finish()},'primary'),box.querySelector('.guide-skip'))}else fb.textContent='再看一次：'+(st.hint||'看讀值。')})))}
  box.append(btn('跳過引導，直接自由練習',finish,'guide-skip'))}
 function start(i){if(microscope){revision++;clearInterval(pollTimer)}gi=i;active=true;const st=steps[i];if(microscope&&i===0)setCtl('obj4',true);if(i>0||st.values){if(!microscope)controls.forEach(e=>{if(e.type==='radio'){if(initial[e.id])setCtl(e.id,true)}else setCtl(e.id,initial[e.id])});Object.entries(st.values||{}).forEach(([k,v])=>setCtl(k,v))}
  if(st.focus&&!focusOk(st)){phase='set';render();mark()}else toObserve();if(i>0&&box.scrollIntoView)box.scrollIntoView({block:'nearest',behavior:'smooth'})}
 function finish(){if(microscope){revision++;clearInterval(pollTimer)}active=false;phase='';clear();try{localStorage.setItem(key,'done')}catch(_){}render()}
 controls.forEach(e=>['input','change'].forEach(ev=>e.addEventListener(ev,()=>{if(microscope){invalidateMicroscope();return}if(active&&phase==='set'&&focusOk(steps[gi]))toObserve()})));
 if(microscope){document.addEventListener('microscope-observation-change',invalidateMicroscope);$('level')?.addEventListener('change',invalidateMicroscope);$('reset')?.addEventListener('click',invalidateMicroscope);$('autofocus')?.addEventListener('click',invalidateMicroscope);document.querySelectorAll('.mission').forEach(b=>b.addEventListener('click',()=>{if(active)start(0)}));} 
 const runUsable=()=>!runBtn.disabled&&runBtn.offsetParent!==null&&getComputedStyle(runBtn).visibility!=='hidden';
 function waitRead(){phase='wait';render();mark();const st=steps[gi];let last=null,same=0,tries=0;clearInterval(pollTimer);
  pollTimer=setInterval(()=>{const t=(($(st.read)||{}).textContent||'').trim();tries++;if(t&&t!=='—'&&t===last)same++;else same=0;last=t;if(same>=2||tries>60){clearInterval(pollTimer);phase='check';render();mark()}},300)}
 // 主要按鈕用過後就隱藏或停用的頁面（例如顯微鏡），調好控制項就直接等讀值
 function toObserve(){if(runUsable()){phase='observe';render();mark()}else waitRead()}
 runBtn.addEventListener('click',()=>{if(!active)return;if(microscope){if(!focusOk(steps[gi])){invalidateMicroscope();return}revision++;waitRead()}else if(phase==='observe')waitRead()});
 if(!document.getElementById('science-guide-style'))document.head.insertAdjacentHTML('beforeend','<style id="science-guide-style">.guide-box{scroll-margin-top:110px;border:2px solid #d97b11;border-radius:12px;background:#fff8ee;padding:12px 14px;margin:0 0 14px}.guide-box strong{color:#b35c00}.guide-box p{margin:.35em 0}.guide-todo{font-weight:700}.guide-question{font-weight:700;margin-top:.6em}.guide-options{display:flex;flex-wrap:wrap;gap:8px;margin:.4em 0}.guide-options button{min-height:44px;padding:6px 14px;border:2px solid #436779;border-radius:10px;background:#fff;cursor:pointer}.guide-options button:disabled{opacity:.6}.guide-box>button{margin:.4em .4em 0 0;min-height:44px}.guide-box .guide-skip{background:none;border:0;color:#436779;text-decoration:underline;min-height:0;padding:4px 0}.guide-box.microscope-guide .guide-skip{min-height:44px}.guide-done{border-color:#087b78;background:#eefaf8}.guide-dim,[data-guide-dim]{opacity:.45}.guide-focus,[data-guide-focus]{outline:3px solid #d97b11;outline-offset:3px;border-radius:6px;animation:guidePulse 1.4s ease-in-out infinite}@keyframes guidePulse{50%{outline-color:rgba(217,123,17,.25)}}@media (prefers-reduced-motion:reduce){.guide-focus,[data-guide-focus]{animation:none}}</style>');
 let seen=false;try{seen=localStorage.getItem(key)==='done'}catch(_){}
 if(seen){active=false;render()}else{active=true;gi=0;phase=steps[0].focus&&!focusOk(steps[0])?'set':'observe';render();mark()}
})();
