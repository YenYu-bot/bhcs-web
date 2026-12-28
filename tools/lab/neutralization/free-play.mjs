import {calculate} from '../../../scripts/science/models.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const cups=[{id:'a',name:'A・0.10 M',cb:.1},{id:'b',name:'B・0.05 M',cb:.05}];
const ACID={ca:.1,va:25},nH=ACID.ca*ACID.va,fmt=v=>String(Math.round(v*1000)/1000),vol=v=>String(Math.round(v*10)/10),kind={acidic:'酸性',neutral:'中性',basic:'鹼性'};
let volume=0,playing=false,guide=true,interval=0,dropTimer=0;
const calc=(c,v=volume)=>calculate('neutralization',{...ACID,cb:c.cb,vb:v});
const Y=v=>172-(25+v)*.55,By=v=>18+v/60*76;
const readout=(title,attr,cls='')=>'<span class="'+cls+'">'+title+'<b '+attr+'></b></span>';
function tube(c,i){return '<article class="sample" data-cup="'+c.id+'"><h3>'+c.name+' 氫氧化鈉</h3><svg class="apparatus" viewBox="0 0 180 212" role="group" aria-label="'+c.name+' 滴定管與酚酞錐形瓶">'+
 '<defs><linearGradient id="glass-'+i+'" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#d3e7ee" stop-opacity=".65"/><stop offset=".25" stop-color="#fff" stop-opacity=".25"/><stop offset=".7" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#b9d6e1" stop-opacity=".65"/></linearGradient><linearGradient id="metal-'+i+'" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#566a80"/><stop offset=".5" stop-color="#cbd5de"/><stop offset="1" stop-color="#8195a5"/></linearGradient><clipPath id="flask-'+i+'"><path d="M76 115H104V139L131 182Q136 192 125 196H55Q44 192 49 182L76 139Z"/></clipPath></defs>'+
 '<rect x="5" y="5" width="170" height="202" rx="13" fill="#fbf8fe" stroke="#ecdfef"/><rect x="24" y="11" width="7" height="184" rx="3" fill="url(#metal-'+i+')"/><path d="M26 38H89" stroke="#8194a6" stroke-width="5" stroke-linecap="round"/><rect x="13" y="194" width="47" height="8" rx="3" fill="#768398"/>'+
 '<rect x="83" y="13" width="14" height="89" rx="4" fill="white" stroke="#809fb1"/><rect class="burette-fill" data-burette x="86" y="18" width="8" height="76" rx="1" fill="#cbe1ec"/><path d="M85 18V96" stroke="#fff" stroke-width="2" opacity=".9"/>'+
 [0,15,30,45,60].map(v=>'<path d="M98 '+By(v)+'h5" stroke="#7794a7"/><text x="106" y="'+(By(v)+3)+'" font-size="8" fill="#637c91">'+v+'</text>').join('')+
 '<path d="M89 102v9" stroke="#809fb1" stroke-width="4" stroke-linecap="round"/><g class="tap-cock" data-cock="'+i+'" role="button" tabindex="0" aria-label="同步滴入 0.1 mL 鹼液"><rect x="58" y="72" width="64" height="60" rx="12" fill="transparent"/><circle cx="90" cy="102" r="11" fill="#eddff5" opacity=".9" stroke="#b9a1d1" stroke-width=".8"/><circle cx="90" cy="102" r="5" fill="#8798a7" stroke="#526d80"/><rect x="70" y="99" width="13" height="6" rx="3" fill="#8570b8" stroke="#5c4d83" stroke-width="1"/><path d="M81 102h15" stroke="#7f90a2" stroke-width="3"/></g>'+
 '<path class="drop" data-drop d="M90 111q-5 7 0 10q5-3 0-10z" fill="#66a2c6"/>'+
 '<g clip-path="url(#flask-'+i+')"><rect class="liquid" data-liquid x="44" y="'+Y(0)+'" width="92" height="'+(196-Y(0))+'" fill="#e8f6f9"/><path data-meniscus d="M45 '+Y(0)+'Q90 '+(Y(0)+4)+' 135 '+Y(0)+'" stroke="#fff" stroke-width="2" fill="none"/></g>'+
 '<path d="M76 115H104V139L131 182Q136 192 125 196H55Q44 192 49 182L76 139Z" fill="url(#glass-'+i+')" stroke="#83a5b5" stroke-width="1.5"/><ellipse cx="90" cy="115" rx="15" ry="3.2" fill="#f5fbff" stroke="#83a5b5"/><path d="M79 128V139L56 181" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".88"/><path d="M57 191q32 4 66 0" stroke="#effbff" fill="none" stroke-width="2"/>'+
 '<rect x="112" y="122" width="54" height="24" rx="6" fill="#fff" stroke="#d9cadf"/><text x="139" y="132" text-anchor="middle" font-size="8" fill="#86688d">酚酞</text><text data-color-text x="139" y="142" text-anchor="middle" font-size="9.5" font-weight="800" fill="#735b7f">無色</text></svg>'+
 '<div class="sample-readout">'+readout('pH','data-ph')+readout('酚酞','data-color','swatch')+'</div><div class="ions"><div class="ion"><span>H⁺</span><div class="ion-track"><i class="matched" data-h-matched></i><i class="acid" data-h-left></i></div></div><div class="ion"><span>OH⁻</span><div class="ion-track"><i class="matched" data-oh-matched></i><i class="base" data-oh-left></i></div></div><p class="ion-note" data-ion-note></p></div></article>';
}
function build(){ $('#samples').innerHTML=cups.map(tube).join('');for(const b of $$('[data-cock]')){b.addEventListener('click',()=>add(.1));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();add(.1);}})}
 const X=v=>34+v/60*269,Yp=p=>174-p/14*148;
 $('#graph').innerHTML='<rect x="4" y="4" width="312" height="192" rx="10" fill="#fcf7ff" stroke="#e8d9ef"/>'+[0,7,14].map(v=>'<path d="M34 '+Yp(v)+'H303" stroke="'+(v===7?'#a6c7bd':'#e6dcef')+'" stroke-dasharray="'+(v===7?'4 3':'none')+'"/><text x="29" y="'+(Yp(v)+4)+'" font-size="11" text-anchor="end" fill="#80698d">'+v+'</text>').join('')+[0,15,30,45,60].map(v=>'<text x="'+X(v)+'" y="189" font-size="10" text-anchor="middle" fill="#80698d">'+v+'</text>').join('')+'<text x="33" y="18" font-size="10" fill="#80698d">pH</text><text x="302" y="201" font-size="10" text-anchor="end" fill="#80698d">mL</text>'+cups.map((c,i)=>'<path d="M'+Array.from({length:601},(_,j)=>X(j/10)+' '+Yp(calc(c,j/10).pH)).join('L')+'" fill="none" stroke="'+(i?'#258fb0':'#a653b4')+'" stroke-width="2.5"/><circle data-marker="'+i+'" cx="'+X(0)+'" cy="'+Yp(calc(c,0).pH)+'" r="5" fill="'+(i?'#258fb0':'#a653b4')+'" stroke="#fff" stroke-width="1.5"/>').join('');
 render();
}
function updateCup(p,c,i){
 const r=calc(c),nOH=c.cb*volume,nMatch=Math.min(nH,nOH),h=Math.max(0,nH-nOH),oh=Math.max(0,nOH-nH),y=Y(volume);
 p.dataset.kind=r.kind;p.dataset.ph=r.pH;p.dataset.pink=r.pink;p.dataset.volume=volume;
 const liq=p.querySelector('[data-liquid]');liq.setAttribute('y',y);liq.setAttribute('height',196-y);liq.setAttribute('fill',r.pink?'#e978ae':'#e8f6f9');
 p.querySelector('[data-meniscus]').setAttribute('d','M45 '+y+'Q90 '+(y+4)+' 135 '+y);
 const bur=p.querySelector('[data-burette]');bur.setAttribute('y',By(volume));bur.setAttribute('height',Math.max(0,94-By(volume)));
 p.querySelector('[data-ph]').textContent=r.pH.toFixed(2);p.querySelector('[data-color]').textContent=r.pink?'粉紅':'無色';
 const ct=p.querySelector('[data-color-text]');ct.textContent=r.pink?'粉紅':'無色';ct.setAttribute('fill',r.pink?'#b82d73':'#735b7f');
 for(const [attr,v] of [['h-matched',nMatch],['oh-matched',nMatch],['h-left',h],['oh-left',oh]]){const n=p.querySelector('[data-'+attr+']');n.style.width=(v/6*100)+'%';n.dataset.amount=v;}
 p.querySelector('[data-ion-note]').textContent=r.kind==='neutral'?'H⁺ 與 OH⁻ 恰好等量':r.excess+' 剩餘 '+fmt(r.excess==='H⁺'?h:oh)+' mmol';
 const marker=$('[data-marker="'+i+'"]');marker.setAttribute('cx',34+volume/60*269);marker.setAttribute('cy',174-r.pH/14*148);
}
function render(){
 const rs=cups.map(c=>calc(c));$$('[data-cup]').forEach((p,i)=>updateCup(p,cups[i],i));
 $('#volume').value=volume;$('#volume-value').textContent=vol(volume)+' mL';$('#flow').textContent=playing?'Ⅱ 暫停滴定':volume>=60?'▶ 重新滴定':'▶ 同步滴定';$('#flow').setAttribute('aria-pressed',String(playing));$$('button[data-volume]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.volume===volume)));$$('[data-add]').forEach(b=>b.disabled=volume>=60);
 $('#summary').innerHTML='<strong>'+vol(volume)+' mL／瓶</strong>A '+kind[rs[0].kind]+'　｜　B '+kind[rs[1].kind];
 const rows=[['鹼液濃度','0.10 M','0.05 M'],['已加入 OH⁻',fmt(cups[0].cb*volume)+' mmol',fmt(cups[1].cb*volume)+' mmol'],['pH',rs[0].pH.toFixed(2),rs[1].pH.toFixed(2)],['酸鹼性',kind[rs[0].kind],kind[rs[1].kind]],['酚酞',rs[0].pink?'粉紅':'無色',rs[1].pink?'粉紅':'無色'],['需多少才中和',vol(rs[0].veq)+' mL',vol(rs[1].veq)+' mL']];
 $('#comparison').innerHTML='<div class="compare-row"><span>比較項目</span><b>A</b><b>B</b></div>'+rows.map(([name,a,b])=>'<div class="compare-row"><span>'+name+'</span><b>'+a+'</b><b>'+b+'</b></div>').join('');
 let note=volume===0?'兩瓶有相同的 H⁺ 量，先看兩瓶都無色，再同步加鹼。':volume===25?'A 恰好中和、B 仍是酸性，兩瓶酚酞都無色。無色不等於中性。':volume===50?'B 恰好中和，仍為無色；A 已是鹼性而變粉紅。濃度減半，需兩倍體積才中和。':volume>25&&volume<50?'A 已偏鹼、B 還偏酸；滴入體積一樣，但 A 的 OH⁻ 較多。'+(rs[0].pink?'A 已呈粉紅，表示偏鹼，不是剛好中和。':'A 尚未達酚酞變色範圍。'):volume>50?'兩杯都已超過中和所需鹼量。'+(rs.every(r=>r.pink)?'酚酞雙雙粉紅，表示兩瓶的 pH 均超過變色範圍。':'酚酞要超過變色範圍才粉紅。'):'A 加入的 OH⁻ 比 B 多，但兩杯還有剩餘 H⁺。加鹼不一定立刻達到中和。';
 $('#meaning-text').textContent=note;
}
function setVolume(v){volume=Math.max(0,Math.min(60,Math.round(v*10)/10));render();}
function pulse(){clearTimeout(dropTimer);const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;for(const d of $$('[data-drop]')){d.classList.remove('falling','static');void d.getBoundingClientRect();d.classList.add('falling');if(reduced)d.classList.add('static');}dropTimer=setTimeout(()=>$$('[data-drop]').forEach(d=>d.classList.remove('falling','static')),480);}
function stop(){clearInterval(interval);playing=false;render();}
function add(v){if(volume>=60)return;stop();setVolume(volume+v);pulse();}
function toggle(){if(playing){stop();return;}if(volume>=60)setVolume(0);playing=true;render();interval=setInterval(()=>{if(volume>=60){stop();return;}setVolume(volume+.5);pulse();if(volume>=60)stop();},320);}
$('#volume').addEventListener('input',e=>{const requested=+e.target.value;stop();setVolume(requested);});$$('[data-add]').forEach(b=>b.onclick=()=>add(+b.dataset.add));$$('button[data-volume]').forEach(b=>b.onclick=()=>{stop();setVolume(+b.dataset.volume);});
$('#flow').onclick=toggle;$('#reset').onclick=()=>{stop();setVolume(0);clearTimeout(dropTimer);$$('[data-drop]').forEach(d=>d.classList.remove('falling','static'));};$('#guide-toggle').onclick=()=>{guide=!guide;$('#coach').hidden=!guide;$('#guide-toggle').textContent=guide?'余老師引導 ✓':'余老師引導';$('#guide-toggle').setAttribute('aria-pressed',String(guide));};document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
build();
