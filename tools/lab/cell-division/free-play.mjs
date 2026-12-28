import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],svg=$('#scene'),NS='http://www.w3.org/2000/svg';
const S={type:'mitosis',n2:4,stages:{mitosis:0,meiosis:0},chart:'dna',centromere:true,guide:true,playing:false};
const stage=()=>S.stages[S.type],model=(type=S.type,st=stage(),n2=S.n2)=>calculate('cell-division',{type,n2:String(n2),stage:st});
const short={mitosis:['複製前','複製後','前期','中期','後期','末期'],meiosis:['複製前','複製後','I 中期','I 結束','II 中期','II 結束']};
const note={mitosis:['DNA 尚未複製，每條染色體含一個 DNA 分子。','DNA 量加倍；著絲點數不變，所以染色體數不變。','染色體濃縮，準備排列。','已複製的染色體單獨排在赤道板。','姊妹染色分體分開，尚未分裂的單一細胞內染色體數暫時加倍。','細胞質分裂完成，兩個子細胞各有原本的染色體數。'],meiosis:['DNA 尚未複製，每條染色體含一個 DNA 分子。','DNA 複製一次；接下來要分裂兩次。','成對的同源染色體排列在赤道板兩側，每條仍有兩個 DNA 分子。','同源染色體已分開；兩個細胞各少一半染色體，但仍有姊妹染色分體。','兩個細胞的染色體各自排列，準備分開姊妹染色分體。','第二次分裂完成，四個細胞各含一套染色體；每條含一個 DNA 分子。']};
const cues={mitosis:['把階段滑桿拉到複製後，DNA 量變了嗎？','切到中期，注意每條 X 狀染色體仍只有一個著絲點。','切到中期，看看染色體如何排列在細胞中央。','把中央染色體往任一側拉，看看姊妹染色分體分離。','選擇末期，看看單一細胞內兩倍的染色體如何分配。','切換減數分裂的最後階段，比較子細胞數與染色體數。'],meiosis:['切換到複製後，看看 DNA 加倍但染色體數是否改變。','選I中期，注意同源染色體配對而不是姊妹染色分體配對。','拖動中間的染色體，觀察同源染色體先分開。','切到II中期，看看每條染色體仍有幾個 DNA 分子。','拖動其中一個細胞中央的染色體，觀察姊妹染色分體分離。','切回I結束，比較兩次分裂後的 DNA 量和染色體數。']};
const colors=[['#c94d63','#f193a1'],['#3d79bf','#86b8ed'],['#288a69','#90cbb0'],['#855ac0','#c3a5eb']];
const el=(tag,attrs,parent=svg)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs??{}))if(v!=null)n.setAttribute(k,v);parent.append(n);return n;};
const label=(parent,x,y,t,attrs={})=>{const n=el('text',{x,y,'text-anchor':'middle','font-size':17,'font-weight':800,fill:'#534472',...attrs},parent);n.textContent=t;return n;};
function chromosome(g,x,y,p,h,replicated,length,angle=0,thread=false){
 const color=colors[p][h],w=Math.max(3.5,length*.15),q=el('g',{'data-chromosome':p+'-'+h,transform:`translate(${x} ${y}) rotate(${angle})`},g);
 for(const s of replicated?[-1,1]:[0]){
  const b=s?length*.24:0,off=s?length*.05:0;
  const d=thread?`M${s*b} ${-length/2}Q${-length*.38+s*b} ${-length*.3} ${s*off} 0T${s*b} ${length/2}`:`M${s*b+(s?0:-length*.13)} ${-length/2}Q${s*off} ${-length*.16} 0 0Q${s*off} ${length*.16} ${s*b+(s?0:length*.13)} ${length/2}`;
  el('path',{d,fill:'none',stroke:color,'stroke-width':thread?Math.max(2,w*.55):w,'stroke-linecap':'round','data-dna':'1'},q);
  if(!thread)el('path',{d,fill:'none',stroke:'#fff','stroke-width':Math.max(1,w*.19),'stroke-opacity':.22,'stroke-linecap':'round'},q);
 }
 if(S.centromere)el('circle',{cx:0,cy:0,r:Math.max(2.5,w*.43),fill:'#4a3a56','data-centromere':'1'},q);
}
function membrane(g,cx,cy,rx,ry,nuclear,seed,pinch=false){
 const d=pinch?`M${cx-rx} ${cy}Q${cx-rx} ${cy-ry} ${cx-rx*.46} ${cy-ry}Q${cx} ${cy-ry*.74} ${cx+rx*.46} ${cy-ry}Q${cx+rx} ${cy-ry} ${cx+rx} ${cy}Q${cx+rx} ${cy+ry} ${cx+rx*.46} ${cy+ry}Q${cx} ${cy+ry*.74} ${cx-rx*.46} ${cy+ry}Q${cx-rx} ${cy+ry} ${cx-rx} ${cy}Z`:null;
 if(d)el('path',{d,fill:'url(#cyto)',stroke:'#ca9ab6','stroke-width':3},g);else el('ellipse',{cx,cy,rx,ry,fill:'url(#cyto)',stroke:'#ca9ab6','stroke-width':3},g);
 for(let i=0;i<18;i++){const a=(i*2.399+seed),r=.6+.27*Math.sin(i*13.8);el('circle',{cx:cx+Math.cos(a)*rx*r,cy:cy+Math.sin(a)*ry*r,r:1.5+(i%3)*.5,fill:'#cc9ab6',opacity:.29},g);}
 if(nuclear)el('ellipse',{cx,cy,rx:rx*.65,ry:ry*.78,fill:'url(#nucleus)',stroke:'#aa8bc3','stroke-width':2.2,'stroke-dasharray':nuclear==='fading'?'8 5':null},g);
}
function pole(g,x,y){for(let i=0;i<10;i++){const a=i*Math.PI/5;el('line',{x1:x,y1:y,x2:x+10*Math.cos(a),y2:y+10*Math.sin(a),stroke:'#e9a349','stroke-width':1.3},g);}el('circle',{cx:x,cy:y,r:5,fill:'#e79a40',stroke:'#b67a35','stroke-width':1.3},g);}
function spindle(g,px,py,x,y){el('path',{d:`M${px} ${py}Q${(px+x)/2} ${(py+y)/2} ${x} ${y}`,fill:'none',stroke:'#9a9cc5','stroke-width':1.45,opacity:.77},g);}
const paired=()=>Array.from({length:S.n2/2},(_,p)=>[[p,0],[p,1]]).flat();
const halfList=i=>Array.from({length:S.n2/2},(_,p)=>[p,(i+p)%2]);
let preview=0;
function drawCell(g,r,c,cx,cy,rx,ry){
 const st=stage(),me=S.type==='meiosis',inter=st<2,final=st===5,firstDone=me&&st===3,anaphase=!me&&st===4,metaphase=!me&&st===3||me&&st===4,meI=me&&st===2;
 const data=me&&st>=3?halfList(final?Math.floor(c/2):c):paired();
 membrane(g,cx,cy,rx,ry,inter||final||firstDone?true:(!me&&st===2?'fading':false),c+st,anaphase||preview>.7);
 const left=cx-rx*.78,right=cx+rx*.78;
 if(metaphase||meI||anaphase){pole(g,left,cy);pole(g,right,cy);el('path',{d:`M${cx} ${cy-ry*.86}V${cy+ry*.86}`,stroke:'#b2a0d2','stroke-width':1.5,'stroke-dasharray':'6 5',opacity:.8},g);}
 if(meI){
  const pairs=S.n2/2,gap=Math.min(55,ry*1.4/pairs),len=Math.min(41,gap*.68);
  for(let p=0;p<pairs;p++){
   const y=cy+(p-(pairs-1)/2)*gap,spread=18+preview*rx*.42;
   for(const h of [0,1]){const side=(h+p)%2,x=cx+(side?1:-1)*spread;spindle(g,side?right:left,cy,x,y);chromosome(g,x,y,p,h,true,len*(1-p*.075));}
  }
 }else if(anaphase||metaphase){
  const gap=Math.min(53,ry*1.62/data.length),len=Math.min(42,gap*.73);
  data.forEach(([p,h],i)=>{
   const y=cy+(i-(data.length-1)/2)*gap;
   if(anaphase||preview>0){const a=(anaphase?rx*.4:Math.max(5,preview*rx*.47));for(const sign of [-1,1]){const x=cx+sign*a;spindle(g,sign<0?left:right,cy,x,y);chromosome(g,x,y,p,h,false,len*(1-p*.075));}}
   else{spindle(g,left,cy,cx-7,y);spindle(g,right,cy,cx+7,y);chromosome(g,cx,y,p,h,true,len*(1-p*.075));}
  });
 }else{
  const columns=data.length<=4?2:4,rows=Math.ceil(data.length/columns),gapX=rx*1.12/columns,gapY=ry*1.22/rows,len=Math.min(46,gapX*.8,gapY*.78);
  data.forEach(([p,h],i)=>{const x=cx+(i%columns-(columns-1)/2)*gapX,y=cy+(Math.floor(i/columns)-(rows-1)/2)*gapY;chromosome(g,x,y,p,h,r.replicated,len*(1-p*.06),inter||final||firstDone?(i%2?-16:17):i*27,inter||final||firstDone);});
 }
 if(r.cells>1)label(g,cx,cy+ry+17,'子細胞 '+(c+1),{'font-size':13});
}
function canDrag(){const s=stage();return S.type==='mitosis'?s===3:s===2||s===4;}
function draw(){
 svg.replaceChildren();svg.dataset.dragReady=String(canDrag());
 const r=model(),defs=el('defs',{});for(const [id,c1,c2] of [['cyto','#fff8ee','#f3d8ce'],['nucleus','#f3edff','#ded1f2']]){const gr=el('radialGradient',{id,cx:'.4',cy:'.35',r:'.75'},defs);el('stop',{'stop-color':c1},gr);el('stop',{offset:1,'stop-color':c2},gr);}
 el('rect',{x:12,y:12,width:616,height:296,rx:20,fill:'#f8f3fd',stroke:'#e4d9f3'},svg);
 const slots=r.cells===1?[[320,160,211,132]]:r.cells===2?[[166,153,136,123],[474,153,136,123]]:[[174,83,111,57],[466,83,111,57],[174,228,111,57],[466,228,111,57]];
 slots.forEach(([cx,cy,rx,ry],i)=>{const g=el('g',{'data-cell':i});drawCell(g,r,i,cx,cy,rx,ry);});
 if(canDrag()){
  const target=slots[0], [x,y,rx,ry]=target;
  const hit=el('rect',{x:x-rx*.46,y:y-ry*.84,width:rx*.92,height:ry*1.68,rx:20,fill:'transparent','data-handle':'chromosomes',role:'button',tabindex:0,'aria-label':'向左或向右拖動染色體分離'});
  void hit;
  if(preview){el('rect',{x:220,y:278,width:200,height:25,rx:12.5,fill:'#fff',stroke:'#c9b4e7'},svg);label(svg,320,296,'分離預覽・放開後顯示結果',{'font-size':13,fill:'#7753ae','pointer-events':'none'});}else{el('rect',{x:242,y:278,width:156,height:25,rx:12.5,fill:'#fff',stroke:'#c9b4e7'},svg);label(svg,320,296,'← 拖動分離 →',{'font-size':14,fill:'#7753ae','pointer-events':'none'});}
 }else if(stage()===0||stage()===1||stage()===5||S.type==='meiosis'&&stage()===3){label(svg,320,301,'染色質示意（未濃縮）',{'font-size':14,fill:'#79698f'});}
}
function controls(){
 const r=model(),st=stage(),names=short[S.type];
 $('#stage-title').textContent=names[st];$('#hint').textContent=canDrag()?'拖動染色體 ↔':'自由切換階段';$('#coach-message').textContent=cues[S.type][st];
 $('#cells').textContent=r.cells+' 個';$('#chromosomes').textContent=r.perCell+' 條';$('#dna').textContent=r.dna+'C';$('#chromatid-note').textContent=`每細胞 DNA 分子：${r.dna*S.n2/2} 個｜${r.replicated?'每條有 2 個 DNA':'每條有 1 個 DNA'}`;
 $('#timeline').value=st;$('#position').textContent=(st+1)+' / 6';$('#status-title').textContent=r.stageName;$('#status-text').textContent=note[S.type][st];
 $('#mitosis-final').textContent='2 個 × '+S.n2+' 條';$('#meiosis-final').textContent='4 個 × '+S.n2/2+' 條';$('#play').textContent=S.playing?'II 暫停':'▶ 播放階段';
 $$('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===S.type)));$$('[data-n]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===S.n2)));$$('[data-chart]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chart===S.chart)));
 $('#stage-buttons').innerHTML=names.map((name,i)=>`<button data-stage="${i}" aria-pressed="${i===st}">${name}</button>`).join('');
 const max=S.chart==='dna'?4:S.n2*2;
 $('#chart').innerHTML=names.map((name,i)=>{const a=model(S.type,i),v=S.chart==='dna'?a.dna:a.perCell;return `<button data-chart-stage="${i}" aria-pressed="${i===st}"><b>${v}${S.chart==='dna'?'C':''}</b><span class="track"><i style="height:${100*v/max}%"></i></span><span class="chart-name">${name}</span></button>`;}).join('');
}
function render(){preview=0;draw();controls();}
let timer;
function pause(){S.playing=false;clearInterval(timer);$('#play').textContent='▶ 播放階段';}
function selectStage(i,stop=true){if(stop)pause();if(!Number.isInteger(i)||i<0||i>5||i===stage())return;S.stages[S.type]=i;render();}
$('#timeline').oninput=e=>selectStage(+e.target.value);
function onTapGroup(parent,selector,act){let touch=null,handled=-Infinity;parent.addEventListener('pointerdown',e=>{const x=e.target.closest(selector);touch=x&&e.pointerType==='touch'?{id:e.pointerId,x:e.clientX,y:e.clientY,target:x}:null;});parent.addEventListener('pointercancel',()=>{touch=null;});parent.addEventListener('pointerup',e=>{if(touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<8){handled=performance.now();act(touch.target);}touch=null;});parent.addEventListener('click',e=>{if(performance.now()-handled<250&&e.detail!==0)return;const b=e.target.closest(selector);if(b)act(b);});}
onTapGroup($('.modes'),'[data-type]',b=>{if(S.type===b.dataset.type)return;pause();S.type=b.dataset.type;render();});
onTapGroup($('.top-control'),'[data-n]',b=>{if(S.n2===+b.dataset.n)return;pause();S.n2=+b.dataset.n;render();});
onTapGroup($('#stage-buttons'),'[data-stage]',b=>selectStage(+b.dataset.stage));
onTapGroup($('#chart'),'[data-chart-stage]',b=>selectStage(+b.dataset.chartStage));
$$('[data-chart]').forEach(b=>b.onclick=()=>{S.chart=b.dataset.chart;controls();});
$('#play').onclick=()=>{if(S.playing){pause();return;}if(stage()===5){S.stages[S.type]=0;render();}S.playing=true;controls();timer=setInterval(()=>{if(stage()>=5){pause();return;}selectStage(stage()+1,false);if(stage()===5)pause();},1300);};
$('#reset').onclick=()=>{pause();S.stages[S.type]=0;render();};
$('#guide-toggle').onclick=()=>{S.guide=!S.guide;$('#coach').hidden=!S.guide;$('#guide-toggle').textContent=S.guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(S.guide));};
$('#centromere').onclick=()=>{S.centromere=!S.centromere;$('#centromere').setAttribute('aria-pressed',String(S.centromere));$('#centromere').textContent=S.centromere?'● 著絲點':'○ 著絲點';draw();};
let drag=null;
const xy=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
svg.addEventListener('pointerdown',e=>{if(!canDrag()||!e.target.closest('[data-handle]')||!e.isPrimary||e.button!==0)return;pause();e.preventDefault();drag={id:e.pointerId,x:xy(e).x,stage:stage()};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;preview=Math.min(1,Math.abs(xy(e).x-drag.x)/86);draw();});
function end(e,cancel=false){if(drag?.id!==e.pointerId)return;const moved=preview>=.28;drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);preview=0;if(moved&&!cancel)selectStage(stage()+1);else draw();}
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',e=>end(e,true));svg.addEventListener('lostpointercapture',e=>end(e,true));
svg.addEventListener('keydown',e=>{if(!e.target.closest('[data-handle]')||!['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();selectStage(stage()+1);});
render();
