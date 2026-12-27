// 學習資源頁的島嶼地圖。島上的教材清單一律從頁面下方現有的資源連結讀取（.res-sec），
// 這裡只寫「哪個分區放在哪座島、哪個科目區」與名牌位置，所以新增教材不必改這個檔。
// 新增一個 .res-sec 分區時，把它的 id 加進某座島的 ds[].secs（scripts/test_islands.mjs 會檢查漏掉的分區）。
// 跨學段的教材（例如 VocabMaster）在連結上標 data-stages，再用 ds[].also:[[分區 id, 學段, 分頁名稱]] 帶到其他島。
// 分區裡不在清單列中的連結（總覽頁、依單元查看、舊版入口）會放在清單最下方的「其他入口」，不計入項數。
// 座標是百分比：pin.d / hot.d 對應電腦版全景圖（3:2），pin.p / hot.p 對應手機版（2:3），ds[].at 對應島嶼近景（1:1）。
(function(){
'use strict';
var ISLANDS=[
 {id:'elem',no:'01',name:'國小島',c:'#E8620C',sub:'數學・自然・英文・遊戲',img:'island-elem',
  pin:{d:[19.5,43.4],p:[26,92.5]},up:{p:1},hot:{d:[21.2,62.3,16.3,36.5],p:[25,83,45,17]},
  ds:[{id:'math',name:'數學樂園',secs:['res-math'],at:[31,22]},
      {id:'sci',name:'自然小營地',secs:['res-elem-science'],at:[71,20]},
      {id:'eng',name:'英文小屋',secs:['res-elem-english'],also:[['res-english','國小','單字']],at:[24,51]},
      {id:'game',name:'遊戲廣場',secs:['res-pk','res-chinese'],stage:'國小',at:[72,51]}]},
 {id:'jh',no:'02',name:'國中島',c:'#3F7FB3',sub:'數學・自然・英文・國文・遊戲',img:'island-jh',
  pin:{d:[42.3,26],p:[60,41]},hot:{d:[47.5,51.9,28.6,50],p:[52,55,75,28]},
  ds:[{id:'math',name:'數學村',secs:['res-jh-math'],at:[37,19]},
      {id:'game',name:'遊戲廣場',secs:['res-pk'],at:[69,17]},
      {id:'eng',name:'英文港',secs:['res-english'],at:[84,41]},
      {id:'sci',name:'自然森林',secs:['res-science'],at:[50,42]},
      {id:'chi',name:'國文書院',secs:['res-chinese'],at:[20,47]}]},
 {id:'hs',no:'03',name:'高中島',c:'#7B5EA7',sub:'數學・英文',img:'island-hs',
  pin:{d:[76.5,42.5],p:[26,19]},hot:{d:[78.9,60.6,19.2,36.5],p:[29,30,42,18]},
  ds:[{id:'math',name:'數學塔',secs:['res-hs-math'],at:[34,28]},
      {id:'eng',name:'單字站',secs:['res-hs-english'],also:[['res-english','高中','單字']],at:[71,36]}]},
 {id:'exam',no:'04',name:'升學燈塔',c:'#C8352B',sub:'會考・學測歷屆',direct:['res-exam'],
  pin:{d:[65.8,18.2],p:[74,15]},hot:{d:[65.8,27.6,7.2,17.4],p:[74,23,22,12]}}
];
var DOCK={id:'picks',no:'★',name:'第一次來？',c:'#06A77D',sub:'精選入口',
 pin:{d:[42.6,87.7],p:[71,82]},up:{d:1},hot:{d:[34.2,83.2,21.5,15.6],p:[72,87,25,8]}};
window.BHCS_ISLANDS={islands:ISLANDS,dock:DOCK};

var root=document.getElementById('islands');
if(!root||!document.querySelector('.res-sec'))return;
var BASE=(document.currentScript&&document.currentScript.src||'assets/islands/islands.js').replace(/islands\.js.*$/,'art/');
var stage=root.querySelector('.isl-stage'),bar=root.querySelector('.isl-bar'),$=function(s,r){return (r||document).querySelector(s)};
var mq=window.matchMedia('(max-width: 600px), (max-aspect-ratio: 4/5)');
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
var night=false,cur=null,lastFocus=null,lastKey='',panel=null,panelEntry=false;
try{night=localStorage.getItem('bhcs-isl-night')==='1'}catch(e){}

function el(tag,attrs,kids){var n=document.createElement(tag);for(var k in attrs||{}){if(k==='text')n.textContent=attrs[k];else if(k==='style')n.style.cssText=attrs[k];else n.setAttribute(k,attrs[k])}(kids||[]).forEach(function(c){if(c)n.appendChild(c)});return n}
function labelOf(node){var c=node.cloneNode(true);c.querySelectorAll('small,.count').forEach(function(s){s.remove()});return c.textContent.replace(/\s+/g,' ').trim()}
function shown(a){return !a.classList.contains('resource-hidden')&&!(a.closest('li')&&a.closest('li').classList.contains('resource-hidden'))}
function noteOf(a){var n=a.nextElementSibling;return n&&n.classList.contains('resource-entry-note')?n:null}
function groupsOf(secs,stageName){
 var out=[];
 secs.forEach(function(id){var sec=document.getElementById(id);if(!sec)return;
  var title=labelOf(sec.querySelector('h3')||sec).split(' · ')[0];
  sec.querySelectorAll('.trow,.science-category').forEach(function(row){
   var lab=row.querySelector('.tlabel,h4');
   var links=[].slice.call(row.querySelectorAll('.tpills > a, li > a')).filter(function(a){return !stageName||(a.getAttribute('data-stages')||'').indexOf(stageName)>=0});
   if(links.length)out.push({g:(secs.length>1?title+'・':'')+labelOf(lab),links:links});
  });
 });
 return out;
}
function groupsOfD(d){
 var out=groupsOf(d.secs,d.stage);
 (d.also||[]).forEach(function(x){var links=groupsOf([x[0]],x[1]).reduce(function(a,g){return a.concat(g.links)},[]);if(links.length)out.push({g:x[2],links:links})});
 return out;
}
function moreOf(secs){
 var out=[];secs.forEach(function(id){var sec=document.getElementById(id);if(!sec)return;
  [].slice.call(sec.querySelectorAll('a[href]')).forEach(function(a){if(!a.matches('.tpills > a, .science-category li > a'))out.push(a)})});
 return out;
}
function picksLinks(){return [].slice.call(document.querySelectorAll('.res-pick')).length?[].slice.call(document.querySelectorAll('.res-pick')):[]}
function linksOf(o){
 if(o.id==='picks')return picksLinks();
 if(o.direct)return groupsOf(o.direct).reduce(function(a,g){return a.concat(g.links)},[]);
 var seen=[];(o.ds||[o]).forEach(function(d){groupsOfD(d).forEach(function(g){g.links.forEach(function(a){if(seen.indexOf(a)<0)seen.push(a)})})});return seen;
}
function count(o){var ls=linksOf(o);return o.id==='picks'?ls.length:ls.filter(shown).length}
function filtering(){var s=$('#resource-filter-status');return !!s&&!/^(顯示全部|共 )/.test(s.textContent.trim())}

function pin(o,num,cls,x,y,c){
 var n=count(o),total=linksOf(o).length;
 var b=el('button',{type:'button','class':'isl-pin'+(cls||'')+(filtering()&&!n&&o.id!=='picks'?' dim':''),style:'--c:'+c+';left:'+x+'%;top:'+y+'%',
  'aria-label':num+' '+o.name+'，'+(filtering()&&o.id!=='picks'?'符合 '+n+' 項，共 '+total:total)+' 項'+(o.sub?'，'+o.sub:'')},
  [el('i',{text:num}),el('span',{},[el('b',{text:o.name},[]),el('em',{text:(filtering()&&o.id!=='picks'?n+' / '+total:total)+' 項'}),o.sub?el('small',{text:o.sub}):null])]);
 return b;
}
// 夜晚圖只在切到夜晚時才載入（記住夜晚模式的人一開頁就載），首屏只載白天圖。
function mapPicture(t){var p=el('picture',{'class':t==='night'?'isl-n':''});
 p.appendChild(el('source',{media:'(max-width: 600px), (max-aspect-ratio: 4/5)',srcset:BASE+'map-phone-'+t+'.webp',width:'1024',height:'1536'}));
 var img=el('img',{src:BASE+'map-desktop-'+t+'.webp',alt:'',width:'1536',height:'576',decoding:'async'});
 // 桌機全景圖的邊緣會淡進色帶；夜晚圖載好後把底下的白天圖藏起來，邊緣才不會透出白天的淺色。
 if(t==='night')img.addEventListener('load',function(){if(p.parentNode)p.parentNode.classList.add('isl-nready')});
 p.appendChild(img);return p}
function islandImg(I,t){return el('img',{'class':t==='night'?'isl-n':'',src:BASE+I.img+'-'+t+'.webp',alt:'',width:'1024',height:'1024',decoding:'async'})}
function mapImages(){var frag=document.createDocumentFragment();frag.appendChild(mapPicture('day'));if(night)frag.appendChild(mapPicture('night'));return frag}
function islandImages(I){var frag=document.createDocumentFragment();frag.appendChild(islandImg(I,'day'));if(night)frag.appendChild(islandImg(I,'night'));return frag}
function loadNight(){var day=stage.querySelector('picture,img');if(!day||stage.querySelector('.isl-n'))return;day.parentNode.insertBefore(cur?islandImg(cur,'night'):mapPicture('night'),day.nextSibling)}
function clearStage(){stage.querySelectorAll('picture,img,.isl-pin,.isl-hot,.isl-lift').forEach(function(n){n.remove()})}
function mapPins(){
 stage.querySelectorAll('.isl-pin,.isl-hot,.isl-lift').forEach(function(n){n.remove()});
 var k=mq.matches?'p':'d';
 // 篩選或搜尋時，「第一次來？」碼頭和頁面上的精選區一起隱藏（精選區由篩選程式隱藏），清除後恢復。
 var all=filtering()?ISLANDS:ISLANDS.concat([DOCK]);
 // 電腦版：每座島疊一層只露出那座島的地圖圖層，滑鼠移上島或名牌（或用鍵盤移到名牌）時這層微微浮起、變亮。手機版不加。
 if(k==='d')all.forEach(function(o){var h=o.hot.d;stage.appendChild(el('i',{'class':'isl-lift','aria-hidden':'true','data-i':o.id,
  style:'--x:'+h[0]+'%;--y:'+h[1]+'%;--rx:'+(h[2]*0.62)+'%;--ry:'+(h[3]*0.62)+'%;--dimg:url('+BASE+'map-desktop-day.webp);--nimg:url('+BASE+'map-desktop-night.webp)'}))});
 all.forEach(function(o){
  var h=o.hot[k];stage.appendChild(el('button',{type:'button','class':'isl-hot',tabindex:'-1','aria-hidden':'true','data-i':o.id,style:'left:'+h[0]+'%;top:'+h[1]+'%;width:'+h[2]+'%;height:'+h[3]+'%'}));
 });
 all.forEach(function(o){var p=o.pin[k],b=pin(o,o.no,o.up&&o.up[k]?' up':'',p[0],p[1],o.c);b.setAttribute('data-i',o.id);stage.appendChild(b)});
 requestAnimationFrame(unclash);
}
function islandPins(I){
 stage.querySelectorAll('.isl-pin').forEach(function(n){n.remove()});
 I.ds.forEach(function(dd,j){var b=pin(dd,String(j+1),' sm',dd.at[0],dd.at[1],I.c);b.setAttribute('data-d',dd.id);stage.appendChild(b)});
 requestAnimationFrame(unclash);
}
function drawMap(){
 cur=null;root.classList.remove('isl-in');stage.className='isl-stage';clearStage();stage.appendChild(mapImages());mapPins();
 $('.isl-back',bar).hidden=true;$('.isl-where',bar).textContent='';
}
function drawIsland(I){
 cur=I;root.classList.add('isl-in');stage.className='isl-stage isl-sq';clearStage();stage.appendChild(islandImages(I));islandPins(I);
 $('.isl-back',bar).hidden=false;var w=$('.isl-where',bar);w.textContent=I.no+' '+I.name;w.style.setProperty('--c',I.c);
}
function unclash(){
 // 名牌不出地圖、不互相重疊：先把超出邊界的拉回來，再把重疊的上下錯開，最後再確認一次沒有超出上下邊界。
 var ps=[].slice.call(stage.querySelectorAll('.isl-pin')),sr=stage.getBoundingClientRect();
 function add(p,prop,v){p.style[prop]=((parseFloat(p.style[prop])||0)+v)+'px'}
 function clampX(p){var r=p.getBoundingClientRect();if(r.left<sr.left+2)add(p,'marginLeft',sr.left+2-r.left);else if(r.right>sr.right-2)add(p,'marginLeft',sr.right-2-r.right)}
 function clampY(p){var r=p.getBoundingClientRect();if(r.top<sr.top+2)add(p,'marginTop',sr.top+2-r.top);else if(r.bottom>sr.bottom-2)add(p,'marginTop',sr.bottom-2-r.bottom)}
 ps.forEach(function(p){p.style.marginTop='';p.style.marginLeft='';clampX(p);clampY(p)});
 for(var k=0;k<3;k++)for(var i=0;i<ps.length;i++)for(var j=0;j<i;j++){var a=ps[j].getBoundingClientRect(),b=ps[i].getBoundingClientRect();
  if(a.right>b.left+2&&b.right>a.left+2&&a.bottom>b.top+2&&b.bottom>a.top+2){var up=b.top<a.top,dd=up?(b.bottom-a.top+6):(a.bottom-b.top+6);
   var fits=up?b.top-dd>=sr.top+2:b.bottom+dd<=sr.bottom-2;if(!fits){up=!up;dd=up?(b.bottom-a.top+6):(a.bottom-b.top+6)}add(ps[i],'marginTop',up?-dd:dd)}}
 ps.forEach(clampY);
}
function openPanel(title,sub,c,groups,mark,more){
 closePanel(true);lastFocus=document.activeElement;if(lastFocus&&lastFocus.closest&&lastFocus.closest('.isl-pin'))lastKey=lastFocus.getAttribute('data-d')||lastFocus.getAttribute('data-i');
 var filt=filtering();
 groups=groups.map(function(g){return {g:g.g,links:g.links.filter(function(a){return !filt||shown(a)})}}).filter(function(g){return g.links.length});
 var total=groups.reduce(function(n,g){return n+g.links.length},0);
 panel=el('aside',{'class':'isl-panel',role:'dialog','aria-modal':'true','aria-label':title,style:'--c:'+c});
 var head=el('div',{'class':'isl-ph'},[el('i',{text:mark}),el('div',{},[el('h3',{text:title},[]),el('p',{text:total+' 項'+(sub?' · '+sub:'')+(filt?' · 依目前篩選':'')})]),el('button',{type:'button','class':'isl-x','aria-label':'關閉'},[document.createTextNode('×')])]);
 panel.appendChild(head);
 var tabs=null;if(groups.length>1){tabs=el('div',{'class':'isl-tabs',role:'group','aria-label':'分類'});groups.forEach(function(g,j){tabs.appendChild(el('button',{type:'button','data-t':String(j),'aria-pressed':String(j===0),text:g.g+' '+g.links.length}))});panel.appendChild(tabs)}
 var body=el('div',{'class':'isl-pb'});
 if(!groups.length)body.appendChild(el('p',{text:'這一區沒有符合目前篩選的教材。'}));
 groups.forEach(function(g,j){var box=el('div',{'data-g':String(j)});if(tabs&&j)box.hidden=true;if(!tabs)box.appendChild(el('h4',{text:g.g}));var ul=el('ul');
  g.links.forEach(function(a){var li=el('li'),na=el('a',{href:a.getAttribute('href')});
   var t=a.querySelector('b')?a.querySelector('b').textContent:a.textContent;na.textContent=t.replace(/\s+/g,' ').trim();
   if(a.target)na.target=a.target;if(a.rel)na.rel=a.rel;if(a.title)na.title=a.title;li.appendChild(na);
   var src=noteOf(a)||a.querySelector('.res-pick-note');if(src)li.appendChild(el('p',{'class':'isl-note',text:src.textContent.trim()}));ul.appendChild(li)});
  box.appendChild(ul);body.appendChild(box)});
 if(more&&more.length){var mp=el('div',{'class':'isl-more'},[el('h4',{text:'其他入口'})]);
  var reg=more.filter(function(a){return !a.closest('details')}),leg=more.filter(function(a){return !!a.closest('details')});
  reg.forEach(function(a){var na=el('a',{href:a.getAttribute('href'),text:a.textContent.replace(/\s+/g,' ').trim()});if(a.target)na.target=a.target;if(a.rel)na.rel=a.rel;mp.appendChild(na)});
  if(leg.length){var det=el('details',{'class':'isl-legacy'},[el('summary',{text:'舊版（僅供查舊紀錄）'}),el('p',{'class':'isl-note',text:'各版紀錄分開保存，新練習請用上方新版。'})]);
   leg.forEach(function(a){var na=el('a',{href:a.getAttribute('href'),text:a.textContent.replace(/\s+/g,' ').trim()});if(a.target)na.target=a.target;if(a.rel)na.rel=a.rel;det.appendChild(na)});
   mp.appendChild(det)}
  body.appendChild(mp)}
 body.appendChild(el('a',{'class':'isl-full',href:'#resource-list-title',text:'看完整清單 ↓'}));
 panel.appendChild(body);document.body.appendChild(panel);
 document.documentElement.classList.add('isl-lock');
 panel.addEventListener('keydown',trapTab);
 requestAnimationFrame(function(){if(!panel)return;panel.classList.add('open');$('.isl-x',panel).focus()});
}
function closePanel(silent){if(!panel)return;var p=panel;panel=null;panelEntry=false;p.remove();document.documentElement.classList.remove('isl-lock');if(!silent)refocus()}
// 關閉清單後，把焦點放回剛才點的名牌（名牌可能因為重畫而換成新的元素）。
function refocus(){var t=(lastKey&&stage.querySelector('.isl-pin[data-d="'+lastKey+'"],.isl-pin[data-i="'+lastKey+'"]'))||(lastFocus&&lastFocus!==document.body&&document.contains(lastFocus)?lastFocus:null);if(t)t.focus()}
// 清單開著時，Tab／Shift+Tab 只在清單裡循環。
function trapTab(e){if(e.key!=='Tab'||!panel)return;var f=[].slice.call(panel.querySelectorAll('a[href],button')).filter(function(n){return !n.closest('[hidden]')});if(!f.length)return;
 var first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}else if(f.indexOf(document.activeElement)<0){e.preventDefault();first.focus()}}
// 關清單：如果開清單時有新增一筆瀏覽紀錄，就用「上一頁」關，讓返回鍵和 Esc、× 的結果一樣。
function dismissPanel(){if(!panel)return;if(panelEntry){panelEntry=false;history.back();return}closePanel();if(/^#isl-/.test(location.hash))history.replaceState(null,'',cur?'#isl-'+cur.id:location.pathname+location.search)}
// GA4：只送固定代號（島、區、有無結果）。site.js 的 bhcsTrack 會依統計開關與 noga 排除決定送不送。
function track(name,params){if(typeof window.bhcsTrack==='function')window.bhcsTrack(name,params)}
var openedIsland='',openedArea='';
function openIsland(id,did,push){
 var I=ISLANDS.filter(function(x){return x.id===id})[0];
 openedIsland=id;openedArea=did||'all';
 if(push&&!did)track('island_open',{island:id});
 if(id==='picks'){openPanel('第一次來？從這裡開始','精選入口',DOCK.c,[{g:'精選入口',links:picksLinks()}],'★');if(push)panelEntry=go('#isl-picks');return}
 if(!I)return;
 if(I.direct){drawMap();openPanel(I.name,I.sub,I.c,groupsOf(I.direct),'燈',moreOf(I.direct));if(push)panelEntry=go('#isl-'+id);return}
 drawIsland(I);var pushed=push&&go('#isl-'+id+(did?'-'+did:''));
 var d=I.ds.filter(function(x){return x.id===did})[0];
 if(d)openPanel(d.name,I.name,I.c,groupsOfD(d),d.name.charAt(0),d.stage?[]:moreOf(d.secs));
 if(d&&pushed)panelEntry=true;
}
function go(h){if(location.hash===h)return false;history.pushState({isl:1},'',h);return true}
function route(){var m=/^#isl-([a-z]+)(?:-([a-z]+))?$/.exec(location.hash),had=!!panel;closePanel(true);if(!m){if(cur||root.classList.contains('isl-in'))drawMap()}else openIsland(m[1],m[2],false);if(had&&!panel)refocus()}
function setNight(v){night=v;if(v)loadNight();root.classList.toggle('isl-night',v);var b=$('.isl-dn',bar);b.setAttribute('aria-pressed',String(v));b.textContent=v?'☀ 白天':'☾ 夜晚';try{localStorage.setItem('bhcs-isl-night',v?'1':'0')}catch(e){}}
function refresh(){if(cur)islandPins(cur);else mapPins()}

// 搜尋列在地圖上方（頁面順序）；篩選程式把「第一次來？」精選區插在搜尋列下方，移到地圖下方，讓首屏先看到搜尋框和地圖。
var picksSec=document.querySelector('.res-picks');if(picksSec&&picksSec.compareDocumentPosition(root)&Node.DOCUMENT_POSITION_FOLLOWING)root.after(picksSec);
// 總數說明：跨學段教材（例如 VocabMaster、雙人 PK）會出現在多座島，所以各島項數加總會多於總數。
var countNote=$('#isl-count',root);if(countNote)countNote.textContent='共 '+document.querySelectorAll('.res-sec .tpills > a, .res-sec .science-category li > a').length+' 項；跨學段教材會出現在多座島，各島項數加總會多於總數。';
root.classList.add('isl-on');setNight(night);
stage.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;lastKey=t.getAttribute('data-d')||t.getAttribute('data-i')||'';
 if(t.getAttribute('data-i'))openIsland(t.getAttribute('data-i'),null,true);
 else if(t.getAttribute('data-d')&&cur)openIsland(cur.id,t.getAttribute('data-d'),true)});
document.addEventListener('click',function(e){var t=e.target.closest('.isl-panel button,.isl-panel .isl-full');if(!t)return;
 if(t.classList.contains('isl-x'))dismissPanel();
 else if(t.classList.contains('isl-full'))closePanel(true);
 else if(t.getAttribute('data-t')){panel.querySelectorAll('.isl-tabs button').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});panel.querySelectorAll('[data-g]').forEach(function(g){g.hidden=g.getAttribute('data-g')!==t.getAttribute('data-t')})}});
$('.isl-back',bar).addEventListener('click',function(){closePanel(true);history.pushState(null,'',location.pathname+location.search);drawMap()});
$('.isl-dn',bar).addEventListener('click',function(){setNight(!night)});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(panel){dismissPanel()}else if(cur&&root.contains(document.activeElement)){history.pushState(null,'',location.pathname+location.search);drawMap();var f=stage.querySelector('.isl-pin');if(f)f.focus()}});
window.addEventListener('popstate',route);
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.isl-panel .isl-pb li a,.isl-panel .isl-more a');if(a)track('island_pick',{island:openedIsland||'none',area:openedArea||'all'})});
// 搜尋：停止輸入 1.5 秒後送一次「有沒有結果」，不送搜尋字串；同一個字串不重送。
var searchBox=document.getElementById('resource-search'),searchTick=0,lastSearch='';
if(searchBox)searchBox.addEventListener('input',function(){clearTimeout(searchTick);searchTick=setTimeout(function(){var v=searchBox.value.trim();if(!v||v===lastSearch)return;lastSearch=v;var s=document.getElementById('resource-filter-status');track('resource_search',{has_result:s&&/^符合/.test(s.textContent.trim())?'yes':'no'})},1500)});
var tick=0;
['input','change','click'].forEach(function(ev){document.addEventListener(ev,function(e){if(e.target.closest&&e.target.closest('#islands,.isl-panel'))return;clearTimeout(tick);tick=setTimeout(refresh,60)},true)});
// 浮起效果只給滑鼠和鍵盤；觸控點一下就直接進島，不先浮起。
var canHover=window.matchMedia('(hover: hover) and (pointer: fine)');
function lift(id,on){if(cur||mq.matches)return;stage.querySelectorAll('[data-i="'+id+'"]').forEach(function(n){if(n.classList.contains('isl-lift')||n.classList.contains('isl-pin'))n.classList.toggle('lit',on)})}
function liftFrom(e,on){var t=e.target.closest&&e.target.closest('.isl-hot,.isl-pin');if(!t||!stage.contains(t)||!t.getAttribute('data-i'))return;if(on&&e.relatedTarget&&t.contains(e.relatedTarget))return;lift(t.getAttribute('data-i'),on)}
stage.addEventListener('mouseover',function(e){if(canHover.matches)liftFrom(e,true)});
stage.addEventListener('mouseout',function(e){var t=e.target.closest&&e.target.closest('.isl-hot,.isl-pin');if(t&&e.relatedTarget&&t.contains(e.relatedTarget))return;liftFrom(e,false)});
stage.addEventListener('focusin',function(e){liftFrom(e,true)});
stage.addEventListener('focusout',function(e){liftFrom(e,false)});
(mq.addEventListener?mq.addEventListener('change',function(){if(!cur)mapPins()}):mq.addListener(function(){if(!cur)mapPins()}));
window.addEventListener('resize',function(){requestAnimationFrame(unclash)});
// 網頁字型（Noto Sans TC）晚一點才載入，名牌會變寬；字型載完再避讓一次，名牌才不會互相蓋住。
if(document.fonts){if(document.fonts.ready)document.fonts.ready.then(function(){requestAnimationFrame(unclash)});if(document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',function(){requestAnimationFrame(unclash)})}
drawMap();if(/^#isl-/.test(location.hash))route();
})();
