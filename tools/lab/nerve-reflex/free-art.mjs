// Existing illustration helpers preserved from the original desk, for the free-play view.
const INK = '#23304A', SKIN = ['#F6CDB0', '#E2A986', '#C98B68'], SENS = '#2F86D6', MOT = '#D9483A';
function defs(el, rig) {
  const d = el('defs', {}, rig), g = (tag, id, stops, a = {}) => { const n = el(tag, { id, ...a }, d); for (const [o, c, op] of stops) el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, n); };
  g('linearGradient', 'nr-skin', [[0, SKIN[0]], [.6, SKIN[1]], [1, SKIN[2]]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'nr-skinh', [[0, SKIN[2]], [.4, SKIN[0]], [1, SKIN[1]]]);
  g('linearGradient', 'nr-short', [[0, '#5B7FC4'], [1, '#2F4F8E']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'nr-wood', [[0, '#E6C48C'], [1, '#B98A52']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'nr-metal', [[0, '#6C778A'], [.35, '#F2F5F9'], [.6, '#A9B3C2'], [1, '#596377']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('radialGradient', 'nr-white', [[0, '#FFFBF2'], [1, '#EBDDC4']]);
  g('radialGradient', 'nr-gray', [[0, '#D9B8C0'], [1, '#B98F9B']]);
  g('linearGradient', 'nr-ruler', [[0, '#FBE6A6'], [.5, '#F4D07A'], [1, '#E2B654']]);
  for (const [k, c] of [['s', SENS], ['m', MOT]]) { const m = el('marker', { id: 'nr-' + k, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: 'auto' }, d); el('path', { d: 'M0 0 L10 5 L0 10 z', fill: c }, m); }
}
// 坐著的腿（側面）：kick 為 true 時小腿往前踢
function leg(el, g, kick) {
  el('rect', { x: 92, y: 282, width: 210, height: 16, rx: 5, fill: 'url(#nr-wood)', stroke: INK, 'stroke-width': 2 }, g);
  el('path', { d: 'M110 298V440M286 298V440', stroke: '#8A6A3A', 'stroke-width': 8 }, g);
  const low = el('g', { transform: kick ? 'rotate(-38 298 266)' : '' }, g);
  // 小腿：前面是脛骨的直線，後面是小腿肚的弧
  el('path', { d: 'M286 262C284 300 290 330 292 400L318 402C318 360 324 330 318 300C316 282 314 270 310 262Z', fill: 'url(#nr-skinh)', stroke: INK, 'stroke-width': 2.2 }, low);
  el('path', { d: 'M288 390h32v22h-32z', fill: '#F4F7FA', stroke: INK, 'stroke-width': 1.8 }, low);
  el('path', { d: 'M286 410h36q26 2 30 20h-68z', fill: '#2B3550', stroke: INK, 'stroke-width': 2 }, low);
  // 大腿：靠髖部比較粗，往膝蓋收細
  el('path', { d: 'M96 228C170 222 250 234 296 246C318 252 322 276 304 284C250 290 170 290 96 290Z', fill: 'url(#nr-skin)', stroke: INK, 'stroke-width': 2.2 }, g);
  el('path', { d: 'M196 236C240 238 270 244 292 252', fill: 'none', stroke: '#FBE3D2', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .9 }, g);
  el('path', { d: 'M94 224C130 220 168 222 194 226L196 292C160 294 128 294 94 292Z', fill: 'url(#nr-short)', stroke: INK, 'stroke-width': 2.2 }, g);
  el('path', { d: 'M112 230V288', stroke: '#26437A', 'stroke-width': 1.5, opacity: .6 }, g);
  el('ellipse', { cx: 306, cy: 262, rx: 9, ry: 12, fill: '#F2C3A4', stroke: SKIN[2], 'stroke-width': 1.5 }, g);
  if (kick) el('path', { d: 'M330 360q30 -20 40 -60', fill: 'none', stroke: '#5A6478', 'stroke-width': 2.5, 'stroke-dasharray': '5 5', 'marker-end': 'url(#nr-m)' }, g);
  return low;
}
function hammer(el, g, x, y, rot) {
  const q = el('g', { transform: `rotate(${rot} ${x} ${y})` }, g);
  el('rect', { x: x - 3, y, width: 6, height: 70, rx: 3, fill: 'url(#nr-metal)', stroke: INK, 'stroke-width': 1.5 }, q);
  el('path', { d: `M${x - 20} ${y - 10}l40 0a10 10 0 0 1 0 20l-40 0a10 10 0 0 1 0 -20z`, fill: '#D9483A', stroke: INK, 'stroke-width': 2 }, q);
  return q;
}
function arm(el, g, hx, hy, open) {
  el('path', { d: `M84 ${hy - 24}Q160 ${hy - 30} ${hx - 34} ${hy - 14}L${hx - 34} ${hy + 14}Q160 ${hy + 26} 84 ${hy + 24}Z`, fill: 'url(#nr-skin)', stroke: INK, 'stroke-width': 2.2 }, g);
  el('path', { d: `M84 ${hy - 26}h40v52h-40z`, fill: '#E9EEF5', stroke: INK, 'stroke-width': 2 }, g);
  el('path', { d: `M${hx - 36} ${hy - 16}q22 -10 34 0q6 6 4 14${open ? 'l24 -6q6 2 2 8l-22 8l22 2q6 4 0 8l-24 0l18 6q4 6 -2 8l-28 -6' : 'q10 6 6 16q-8 8 -20 6'}q-10 4 -20 0z`, fill: 'url(#nr-skin)', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
  el('path', { d: `M${hx - 30} ${hy - 12}q10 -12 22 -10`, fill: 'none', stroke: SKIN[1], 'stroke-width': 2 }, g);
  if (!open) for (let k = 0; k < 3; k++) el('path', { d: `M${hx - 4 + k * 1} ${hy - 8 + k * 7}q6 1 10 -1`, fill: 'none', stroke: SKIN[2], 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g);
}
function pot(el, g, x, y) {
  el('path', { d: `M${x - 44} ${y}h88l-6 50q-38 10 -76 0z`, fill: '#5A6478', stroke: INK, 'stroke-width': 2.2 }, g);
  el('path', { d: `M${x - 48} ${y - 6}h96v8h-96z`, fill: '#3A4660', stroke: INK, 'stroke-width': 2 }, g);
  el('path', { d: `M${x + 44} ${y + 12}h30`, stroke: INK, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
  for (const dx of [-22, 0, 22]) el('path', { d: `M${x + dx} ${y - 12}c-10 -14 10 -22 0 -36c-8 -12 6 -18 0 -28`, fill: 'none', stroke: '#C9D0DA', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .8 }, g);
  el('ellipse', { cx: x, cy: y + 58, rx: 46, ry: 6, fill: '#E8432A', opacity: .5 }, g);
}
function eye(el, g, x, y) {
  el('path', { d: `M${x - 34} ${y}Q${x} ${y - 30} ${x + 34} ${y}Q${x} ${y + 30} ${x - 34} ${y}Z`, fill: '#FFFFFF', stroke: INK, 'stroke-width': 2.2 }, g);
  el('circle', { cx: x + 8, cy: y, r: 13, fill: '#6B4A2B' }, g); el('circle', { cx: x + 10, cy: y, r: 6, fill: '#111' }, g); el('circle', { cx: x + 5, cy: y - 5, r: 3, fill: '#fff' }, g);
  el('path', { d: `M${x - 38} ${y - 14}Q${x} ${y - 44} ${x + 38} ${y - 12}`, fill: 'none', stroke: '#5A3E2B', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
}
function ball(el, g, x, y) { el('circle', { cx: x, cy: y, r: 20, fill: '#F4C04E', stroke: INK, 'stroke-width': 2 }, g); el('path', { d: `M${x - 20} ${y}q20 -12 40 0M${x - 14} ${y - 14}q14 14 0 28M${x + 14} ${y - 14}q-14 14 0 28`, fill: 'none', stroke: '#C88A1E', 'stroke-width': 1.6 }, g); }
// 脊髓橫切面：外圈白質、蝴蝶形灰質；背根在上方、腹根在下方
function cord(el, txt, g, x, y, lit) {
  el('ellipse', { cx: x, cy: y, rx: 66, ry: 54, fill: 'url(#nr-white)', stroke: INK, 'stroke-width': 2.5 }, g);
  el('path', { d: `M${x} ${y - 6}C${x - 8} ${y - 30} ${x - 34} ${y - 46} ${x - 40} ${y - 30}C${x - 44} ${y - 16} ${x - 22} ${y - 8} ${x - 30} ${y + 6}C${x - 46} ${y + 24} ${x - 34} ${y + 44} ${x - 16} ${y + 34}C${x - 6} ${y + 26} ${x - 4} ${y + 12} ${x} ${y + 8}C${x + 4} ${y + 12} ${x + 6} ${y + 26} ${x + 16} ${y + 34}C${x + 34} ${y + 44} ${x + 46} ${y + 24} ${x + 30} ${y + 6}C${x + 22} ${y - 8} ${x + 44} ${y - 16} ${x + 40} ${y - 30}C${x + 34} ${y - 46} ${x + 8} ${y - 30} ${x} ${y - 6}Z`, fill: 'url(#nr-gray)', stroke: '#8E5C6A', 'stroke-width': 1.5 }, g);
  el('circle', { cx: x, cy: y + 1, r: 3.5, fill: '#fff', stroke: '#8E5C6A', 'stroke-width': 1 }, g);
  if (lit) el('ellipse', { cx: x, cy: y, rx: 72, ry: 60, fill: 'none', stroke: '#F4C04E', 'stroke-width': 5, opacity: .9 }, g);
  txt(g, x, y + 76, '脊髓（橫切面）', { 'font-size': 13, fill: '#5A6478' });
}

export { defs, leg, hammer, arm, pot, eye, ball, cord };
