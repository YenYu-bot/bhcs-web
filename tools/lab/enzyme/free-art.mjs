const INK = '#23304A', BATH = { 0: 160, 37: 285, 60: 410 }, n1 = v => v.toFixed(1);
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export function defs(el, rig) {
  const d = el('defs', {}, rig), g = (tag, id, stops, a = {}) => { const n = el(tag, { id, ...a }, d); for (const [o, c, op] of stops) el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op ?? 1 }, n); };
  g('linearGradient', 'ez-glass', [[0, '#CFE3F2', .55], [.12, '#FFFFFF', .7], [.3, '#E8F3FB', .18], [.8, '#E8F3FB', .14], [.92, '#FFFFFF', .55], [1, '#B7D2E6', .6]]);
  g('radialGradient', 'ez-enz', [[0, '#9FD0F2'], [.6, '#4E95D6'], [1, '#2A5FA0']], { cx: .35, cy: .3, r: .85 });
  g('radialGradient', 'ez-enz-bad', [[0, '#C9C2B6'], [1, '#8A8275']], { cx: .35, cy: .3, r: .85 });
  g('linearGradient', 'ez-sub', [[0, '#FFE8A0'], [1, '#E9B94A']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  g('linearGradient', 'ez-bottle', [[0, '#A9CFE8'], [.4, '#E8F4FB'], [1, '#8FB9D6']]);
  const w = { 0: ['#E4F2FB', '#BFE0F4'], 37: ['#DDF0F5', '#A9D6E6'], 60: ['#FBE3D6', '#F0B69A'] };
  for (const t in w) g('linearGradient', `ez-w${t}`, [[0, w[t][0], .9], [1, w[t][1], .95]], { x1: 0, y1: 0, x2: 0, y2: 1 });
}
// 酵素分子：表面平滑的一團，右邊有活性部位（凹槽）；narrow 讓凹槽變形
export function enzymeShape(el, g, cx, cy, R, narrow, fill) {
  let d = ''; const N = 80;
  for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI - Math.PI, bump = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5 + 2), notch = Math.abs(a) < .42 ? (1 - .46 * Math.pow(Math.cos(a / .42 * Math.PI / 2), .6) * (narrow ? .55 : 1)) : 1;
    const rr = R * bump * notch * (narrow && Math.abs(a) < .6 ? 1 + .06 * Math.sin(a * 9) : 1); d += `${i ? 'L' : 'M'}${n1(cx + rr * Math.cos(a))} ${n1(cy + rr * Math.sin(a) * .86)}`; }
  el('path', { d: d + 'Z', fill: '#000', opacity: .12, transform: 'translate(4 6)' }, g);
  el('path', { d: d + 'Z', fill, stroke: '#1F4F86', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
  el('ellipse', { cx: cx - R * .35, cy: cy - R * .38, rx: R * .26, ry: R * .12, fill: '#fff', opacity: .35, transform: `rotate(-25 ${cx - R * .35} ${cy - R * .38})` }, g);
}
// 受質：澱粉是一串葡萄糖（六角形），蛋白質是一串胺基酸（彩色小球）
export function substrate(el, g, enzyme, x, y, n, rot = 0) {
  const q = el('g', { transform: `rotate(${rot} ${x} ${y})` }, g);
  for (let i = 0; i < n; i++) { const cx = x + i * 26;
    if (i) el('path', { d: `M${cx - 16} ${y}h6`, stroke: '#8A6A3A', 'stroke-width': 3 }, q);
    if (enzyme === 'pepsin') el('circle', { cx, cy: y, r: 10, fill: ['#F08A7E', '#8FCB6E', '#F4C04E', '#9AA7E0'][i % 4], stroke: INK, 'stroke-width': 1.5 }, q);
    else { let h = ''; for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI + Math.PI / 6; h += `${k ? 'L' : 'M'}${n1(cx + 11 * Math.cos(a))} ${n1(y + 11 * Math.sin(a))}`; } el('path', { d: h + 'Z', fill: 'url(#ez-sub)', stroke: '#A2781E', 'stroke-width': 1.6 }, q); } }
  return q;
}

