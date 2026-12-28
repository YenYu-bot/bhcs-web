const INK = '#23304A', ENVS = [10, 25, 35];
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const n1 = v => v.toFixed(1);
export function defs(el, rig) {
  const d = el('defs', {}, rig), g = (tag, id, stops, a = {}) => { const n = el(tag, { id, ...a }, d); for (const [o, c, op] of stops) el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, n); };
  g('linearGradient', 'ho-epi', [[0, '#F3C9AE'], [1, '#E6AE90']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'ho-derm', [[0, '#F8DCCB'], [1, '#F2CDB8']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'ho-muscle', [[0, '#D9867A'], [1, '#B4594F']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('radialGradient', 'ho-fat', [[0, '#FFF6C8'], [1, '#F2D77E']], { cx: .4, cy: .35, r: .7 });
  g('linearGradient', 'ho-tube', [[0, '#DDEAF4'], [.35, '#FFFFFF'], [1, '#C9DCEA']]);
  g('radialGradient', 'ho-drop', [[0, '#FFFFFF'], [.4, '#BFE3F7'], [1, '#6FB4E0']], { cx: .35, cy: .3, r: .8 });
  g('radialGradient', 'ho-bowl', [[0, '#FFFFFF'], [1, '#D7DDE6']], { cx: .4, cy: .3, r: .9 });
  g('linearGradient', 'ho-pan', [[0, '#F6C9A8'], [1, '#E09A76']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'ho-surface', [[0, '#FFF4E4'], [.35, '#F9CEAF'], [1, '#D68F77']], {x1:0,y1:0,x2:0,y2:1});
  g('radialGradient', 'ho-follicle', [[0,'#FEDCC8'], [.75,'#C88769'], [1,'#A95F50']], {cx:.35,cy:.2,r:.85});
  g('linearGradient', 'ho-hair', [[0,'#32231E'], [.45,'#8D5940'], [1,'#3D2A25']]);
  g('linearGradient', 'ho-gland', [[0,'#B2E8F4'], [.5,'#5B99C3'], [1,'#3D73A8']]);
  g('radialGradient', 'ho-air-cold', [[0,'#FFFFFF'], [1,'#D0E6F9']], {cx:.5,cy:.1,r:1});
  g('radialGradient', 'ho-air-hot', [[0,'#FFF5D9'], [1,'#FCE0B9']], {cx:.5,cy:.1,r:1});
  g('linearGradient', 'ho-vessel', [[0,'#E98888'], [.45,'#B13240'], [1,'#8F2439']], {x1:0,y1:0,x2:0,y2:1});
  const cp = el('clipPath', { id: 'ho-skin' }, d); el('rect', { x: 120, y: 150, width: 520, height: 330, rx: 18 }, cp);
}
// 平滑曲線（Catmull-Rom 轉貝茲）
const smooth = pts => { let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
  d += `C${n1(p1[0] + (p2[0] - p0[0]) / 6)} ${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)} ${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])} ${n1(p2[1])}`; } return d; };

// 皮膚切面：表皮、真皮（毛囊、汗腺、微血管）、皮下脂肪、肌肉
export function skin(el, txt, rig, r, reduce) {
  const L=120,R=640,top=196,kind=r.kind,g=el('g',{'clip-path':'url(#ho-skin)','data-skin-kind':kind},rig);
  const hairXs=[220,380,540],sweatXs=[300,460];
  const surf=x=>top+2.5*Math.sin(x/26)-(kind==='cold'?hairXs.reduce((v,h)=>v+8*Math.exp(-((x-h)**2)/130),0):0);
  const surface=Array.from({length:105},(_,i)=>[L+i*5,surf(L+i*5)]);
  const sd=smooth(surface);
  el('rect',{x:L,y:150,width:R-L,height:52,fill:kind==='cold'?'url(#ho-air-cold)':kind==='hot'?'url(#ho-air-hot)':'#F8F5EB'},g);
  el('path',{d:sd+'L640 480H120Z',fill:'url(#ho-derm)'},g);
  // Papillary dermis: irregular interlocking epidermal interface and fine connective-tissue fibres.
  let boundary='';for(let x=R;x>=L;x-=10)boundary+='L'+x+' '+n1(231+6*Math.sin(x/14)+2*Math.sin(x/5));
  el('path',{d:sd+boundary+'Z',fill:'url(#ho-epi)'},g);
  for(let row=0;row<3;row++)for(let i=0;i<40;i++){let x=L+7+i*13+(row%2)*4,y=surf(x)+8+row*7;el('ellipse',{cx:x,cy:y,rx:6.1,ry:3.2,fill:row===2?'#E8A78E':'#F9D4B6',stroke:'#C98170','stroke-width':.6,opacity:.7},g);}
  el('path',{d:sd,fill:'none',stroke:'#9F6253','stroke-width':3},g);
  el('path',{d:sd,fill:'none',stroke:'#FFE6C9','stroke-width':1.5,transform:'translate(0 3)'},g);
  for(let i=0;i<54;i++){let x=L+12+rnd(i,5)*500,y=246+rnd(i,8)*113;el('path',{d:'M'+n1(x)+' '+n1(y)+'q12 -9 24 0t24 0',fill:'none',stroke:'#C78E81','stroke-width':1.2,opacity:.25},g);}
  // Rounded adjoining adipocytes beneath the dermis; peripheral nuclei are small, not bubbles.
  el('path',{d:'M120 363Q170 351 220 362T320 362T420 362T520 362T640 362V425H120Z',fill:'#F3DB9B'},g);
  for(let j=0;j<2;j++)for(let i=0;i<15;i++){const x=L+8+i*37+(j%2)*17,y=374+j*24+3*rnd(i,j+1),rx=17+3*rnd(i,9);el('ellipse',{cx:x,cy:y,rx,ry:14,fill:'url(#ho-fat)',stroke:'#CC9F4D','stroke-width':1},g);el('ellipse',{cx:x-rx*.62,cy:y+7,rx:3.4,ry:1.7,fill:'#A77967'},g);}
  const mus=el('g',{'data-muscle':kind==='cold'?'shivering':'resting'},g);
  el('rect',{x:L,y:420,width:R-L,height:60,fill:'url(#ho-muscle)'},mus);
  for(let y=428;y<480;y+=10){el('path',{d:'M120 '+y+'C260 '+(y-4)+' 460 '+(y+4)+' 640 '+y,fill:'none',stroke:'#FAC7B1','stroke-width':5,opacity:.5},mus);for(let i=0;i<45;i++)el('path',{d:'M'+(L+i*12+(y%3)*3)+' '+(y-2)+'l1 4',stroke:'#A04D48','stroke-width':.8,opacity:.34},mus);}
  if(kind==='cold'&&!reduce)el('animateTransform',{attributeName:'transform',type:'translate',values:'0 0;2 0;-2 0;0 0',dur:'.18s',repeatCount:'indefinite'},mus);
  // Vessel network in the dermis, with clearly changing diameter of the superficial arteriole.
  const w={cold:5,neutral:11,hot:20}[kind],col={cold:'#9E3A44',neutral:'#C8372D',hot:'#E2453A'}[kind];
  for(let i=0;i<7;i++){const x=L+38+i*72;el('path',{d:'M'+x+' 306C'+(x-14)+' 284 '+(x-21)+' 252 '+x+' 245C'+(x+20)+' 252 '+(x+13)+' 286 '+(x+26)+' 306',fill:'none',stroke:'#C46072','stroke-width':kind==='hot'?3.3:kind==='cold'?1.5:2.2,'stroke-linecap':'round',opacity:.78},g);}
  el('path',{d:'M120 346C225 316 313 359 400 335S550 311 640 344',fill:'none',stroke:'#6C83A5','stroke-width':7,opacity:.8,'stroke-linecap':'round'},g);
  const v='M120 298C205 278 278 310 380 293S527 273 640 298';
  el('path',{d:v,fill:'none',stroke:'#83364A','stroke-width':w+4,'stroke-linecap':'round',opacity:.83},g);
  el('path',{d:v,fill:'none',stroke:col,'stroke-width':w,'stroke-linecap':'round','data-vessel-lumen':w},g);
  el('path',{d:v,fill:'none',stroke:'#FFB3A4','stroke-width':Math.max(1,w*.24),'stroke-linecap':'round',opacity:.83,transform:'translate(0 '+(-w*.2)+')'},g);
  // Follicles, hair shafts and arrector pili muscle. Surface shaft rotates under cold.
  for(const hx of hairXs){
    const rootX=hx-11,headY=surf(hx),dx=kind==='cold'?7:35,dy=kind==='cold'?-31:-23;
    el('path',{d:'M'+(hx-9)+' '+(headY+3)+'C'+(hx-9)+' 249 '+(rootX-12)+' 285 '+(rootX-15)+' 324Q'+rootX+' 350 '+(rootX+16)+' 324C'+(rootX+13)+' 293 '+(hx+8)+' 240 '+(hx+8)+' '+(headY+3),fill:'url(#ho-follicle)',stroke:'#9E5E54','stroke-width':1.5},g);
    el('ellipse',{cx:rootX,cy:330,rx:10,ry:9,fill:'#8C5544',stroke:'#B57761','stroke-width':2},g);
    el('path',{d:'M'+rootX+' 327Q'+(hx-7)+' 245 '+hx+' '+headY+'Q'+(hx+dx*.5)+' '+(headY+dy*.65)+' '+(hx+dx)+' '+(headY+dy),fill:'none',stroke:'url(#ho-hair)','stroke-width':3.8,'stroke-linecap':'round','data-hair-angle':kind==='cold'?'upright':'slanted'},g);
    el('path',{d:'M'+(rootX+12)+' 302Q'+(hx+26)+' 273 '+(hx+45)+' 247',fill:'none',stroke:'#B95050','stroke-width':kind==='cold'?7:4,'stroke-linecap':'round'},g);
    el('path',{d:'M'+(rootX+12)+' 301Q'+(hx+26)+' 272 '+(hx+45)+' 246',fill:'none',stroke:'#E49083','stroke-width':1.5,'stroke-linecap':'round'},g);
  }
  // Secretory coils and ducts connected to the skin surface; hot state shows sweat at the pores.
  for(const sx of sweatXs){const y=surf(sx),duct='M'+sx+' '+y+'C'+(sx+7)+' 245 '+(sx-7)+' 290 '+sx+' 333',coil='M'+sx+' 333c-15 -12 -24 10 -12 16s28 -6 21 -17s-23 -7 -20 9s27 23 34 1s-10 -28 -19 -18s-1 26 13 24';el('path',{d:duct,fill:'none',stroke:'#396C91','stroke-width':6,'stroke-linecap':'round'},g);el('path',{d:duct,fill:'none',stroke:'#9EC4E3','stroke-width':3,'stroke-linecap':'round'},g);el('path',{d:coil,fill:'none',stroke:'#456B9D','stroke-width':8,'stroke-linecap':'round','stroke-linejoin':'round'},g);el('path',{d:coil,fill:'none',stroke:'url(#ho-gland)','stroke-width':5,'stroke-linecap':'round','stroke-linejoin':'round'},g);el('ellipse',{cx:sx,cy:y,rx:3.4,ry:2,fill:'#749DBA'},g);
    if(kind==='hot'){el('path',{d:duct,fill:'none',stroke:'#247CC0','stroke-width':2,'stroke-dasharray':'4 6'},g);for(let i=0;i<2;i++){let x=sx+(i?13:-10),dy=i?24:10;el('path',{d:'M'+x+' '+(y-dy-12)+'q-8 10 -7 16a7 7 0 0 0 14 0q1 -6 -7 -16z',fill:'url(#ho-drop)',stroke:'#347CB3','stroke-width':1.2,'data-sweat-drop':'true'},g);}}
  }
  el('rect',{x:L,y:150,width:R-L,height:330,rx:18,fill:'none',stroke:'#8A625D','stroke-width':2.5},rig);
  for(const [y,t] of [[216,'表皮'],[280,'真皮'],[382,'皮下脂肪'],[452,'肌肉']]){el('path',{d:'M'+R+' '+y+'h8',stroke:'#8E7067','stroke-width':1.5},rig);el('rect',{x:R+8,y:y-15,width:t.length*20+10,height:28,rx:6,fill:'#FFFDF7',stroke:'#C9BFAE'},rig);txt(rig,R+13+t.length*10,y+5,t,{'font-size':19,fill:'#4E545A'});}
}
export function thermo(el, txt, g, x, top, bot, T) {
  const ty = t => bot - 26 - (bot - 26 - top - 14) * (t + 0) / 45;
  el('rect', { x: x - 30, y: top - 18, width: 60, height: bot - top + 40, rx: 16, fill: '#FFF8EC', stroke: INK, 'stroke-width': 2.5 }, g);
  el('rect', { x: x - 8, y: top, width: 16, height: bot - top - 14, rx: 8, fill: 'url(#ho-tube)', stroke: '#6E97BB', 'stroke-width': 2 }, g);
  for (const t of [0, 10, 20, 30, 40]) { el('path', { d: `M${x + 8} ${ty(t)}h8`, stroke: INK, 'stroke-width': 1.5 }, g); txt(g, x - 20, ty(t) + 4, String(t), { 'font-size': 10, fill: '#5A6478' }); }
  const col = el('rect', { x: x - 3.5, y: ty(T), width: 7, height: bot - 20 - ty(T), fill: '#D9342B' }, g);
  el('circle', { cx: x, cy: bot - 14, r: 12, fill: '#D9342B', stroke: '#6E97BB', 'stroke-width': 2 }, g);
  return { col, ty };
}

