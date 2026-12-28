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
  const cp = el('clipPath', { id: 'ho-skin' }, d); el('rect', { x: 120, y: 150, width: 520, height: 330, rx: 18 }, cp);
}
// 平滑曲線（Catmull-Rom 轉貝茲）
const smooth = pts => { let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
  d += `C${n1(p1[0] + (p2[0] - p0[0]) / 6)} ${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)} ${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])} ${n1(p2[1])}`; } return d; };

// 皮膚切面：表皮、真皮（毛囊、汗腺、微血管）、皮下脂肪、肌肉
export function skin(el, txt, rig, r, reduce) {
  const L = 120, R = 640, top = 196, g = el('g', { 'clip-path': 'url(#ho-skin)' }, rig), kind = r.kind;
  el('rect', { x: L, y: 150, width: R - L, height: 52, fill: kind === 'cold' ? '#DCEBF7' : kind === 'hot' ? '#FFE6C7' : '#F4F0E6' }, g);
  const surf = x => top + 3 * Math.sin(x / 26) + (kind === 'cold' && Math.abs(((x - 220) % 160) - 80) < 12 ? -6 * Math.cos((((x - 220) % 160) - 80) / 12 * Math.PI / 2) : 0);
  let sd = `M${L} ${surf(L)}`; for (let x = L; x <= R; x += 6) sd += `L${x} ${n1(surf(x))}`;
  el('path', { d: sd + `L${R} 480L${L} 480Z`, fill: 'url(#ho-derm)' }, g);
  el('path', { d: sd + `L${R} 232Q${(L + R) / 2} 244 ${L} 232Z`, fill: 'url(#ho-epi)' }, g);
  let cells = ''; for (let x = L; x < R; x += 14) cells += `M${x} ${n1(surf(x) + 6)}l3 22`; el('path', { d: cells, stroke: '#D7967A', 'stroke-width': 1, opacity: .5 }, g);
  el('path', { d: sd, fill: 'none', stroke: '#B97357', 'stroke-width': 2.5 }, g);
  // 皮下脂肪與肌肉
  for (let i = 0; i < 26; i++) { const x = L + 10 + (i % 13) * 40 + (Math.floor(i / 13) % 2) * 20, y = 372 + Math.floor(i / 13) * 26; el('ellipse', { cx: x, cy: y, rx: 20, ry: 13, fill: 'url(#ho-fat)', stroke: '#D9B45A', 'stroke-width': 1.2 }, g); }
  const mus = el('g', { transform: kind === 'cold' && !reduce ? '' : '' }, g);
  el('rect', { x: L, y: 420, width: R - L, height: 60, fill: 'url(#ho-muscle)' }, mus);
  let fib = ''; for (let y = 428; y < 480; y += 9) fib += `M${L} ${y}C${L + 130} ${y - 4} ${L + 260} ${y + 4} ${R} ${y}`; el('path', { d: fib, fill: 'none', stroke: '#9E463E', 'stroke-width': 1.2, opacity: .6 }, mus);
  if (kind === 'cold' && !reduce) el('animateTransform', { attributeName: 'transform', type: 'translate', values: '0 0;2 0;-2 0;0 0', dur: '.18s', repeatCount: 'indefinite' }, mus);
  // 毛囊與毛髮（冷：豎起、起雞皮疙瘩）
  for (const hx of [220, 380, 540]) { const ang = kind === 'cold' ? -10 : -42, rad = ang * Math.PI / 180;
    el('path', { d: `M${hx - 9} ${surf(hx) + 4}Q${hx - 14} 290 ${hx - 6} 330h20Q${hx + 12} 290 ${hx + 8} ${surf(hx) + 4}`, fill: '#EDC2A6', stroke: '#B97357', 'stroke-width': 1.5 }, g);
    el('ellipse', { cx: hx + 4, cy: 330, rx: 12, ry: 8, fill: '#C98B68', stroke: '#8A5A3A', 'stroke-width': 1.2 }, g);
    const tilt = (kind === 'cold' ? 8 : 52) * Math.PI / 180; void rad;
    el('path', { d: `M${hx + 2} 326V${n1(surf(hx))}l${n1(44 * Math.sin(tilt))} ${n1(-44 * Math.cos(tilt))}`, fill: 'none', stroke: '#3B2A20', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d: `M${hx + 12} 300l26 -40`, stroke: '#C0574E', 'stroke-width': kind === 'cold' ? 5 : 3, 'stroke-linecap': 'round', opacity: .8 }, g); }
  // 汗腺（盤繞的管子，導管通到表面）
  for (const sx of [300, 460]) { let coil = `M${sx} ${surf(sx)}C${sx + 6} 240 ${sx - 6} 300 ${sx} 336`; for (let k = 0; k < 4; k++) coil += `c10 -6 14 8 4 12s-14 6 -4 12`;
    el('path', { d: coil, fill: 'none', stroke: '#7FB2E5', 'stroke-width': kind === 'hot' ? 5 : 3.5, 'stroke-linecap': 'round' }, g);
    if (kind === 'hot') el('path', { d: `M${sx} ${surf(sx)}C${sx + 6} 240 ${sx - 6} 300 ${sx} 336`, fill: 'none', stroke: '#2F86D6', 'stroke-width': 2, 'stroke-dasharray': '4 6' }, g); }
  // 微血管：熱時舒張（粗、紅），冷時收縮（細、暗）
  const w = { cold: 5, neutral: 11, hot: 20 }[kind], col = { cold: '#9E3A44', neutral: '#C8372D', hot: '#E2453A' }[kind];
  const v = `M${L} 282C${L + 90} 252 ${L + 160} 300 ${L + 260} 276S${R - 100} 250 ${R} 280`;
  el('path', { d: v, fill: 'none', stroke: '#7A1E24', 'stroke-width': w + 3, 'stroke-linecap': 'round', opacity: .5 }, g);
  el('path', { d: v, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
  el('path', { d: v, fill: 'none', stroke: '#FF9C8E', 'stroke-width': w * .28, 'stroke-linecap': 'round', opacity: .8, transform: `translate(0 ${-w * .2})` }, g);
  if (kind === 'hot') for (let i = 0; i < 6; i++) { const x = L + 50 + i * 86 + rnd(i, 2) * 20, y = surf(x) - 8 - rnd(i, 3) * 10; el('path', { d: `M${n1(x)} ${n1(y - 12)}q-8 10 -7 16a7 7 0 0 0 14 0q1 -6 -7 -16z`, fill: 'url(#ho-drop)', stroke: '#4F93C4', 'stroke-width': 1.2 }, rig); }
  el('rect', { x: L, y: 150, width: R - L, height: 330, rx: 18, fill: 'none', stroke: INK, 'stroke-width': 3 }, rig);
  for (const [y, t] of [[216, '表皮'], [300, '真皮'], [380, '皮下脂肪'], [452, '肌肉']]) { el('rect', { x: R + 6, y: y - 17, width: t.length * 22 + 12, height: 28, rx: 6, fill: '#FFF8EC', stroke: '#C9BFAE' }, rig); txt(rig, R + 12 + t.length * 11, y + 4, t, { 'font-size': 21, fill: '#5A6478' }); }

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

