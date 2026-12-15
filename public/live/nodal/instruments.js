// Nodal illustration kit: navigation instruments in fine line, each with a route
// of hollow nodes that runs out of it and ends in one bright point.
const NS = 'http://www.w3.org/2000/svg'
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e }
let uid = 0
const svg = (host, w, h, o) => el('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: '100%', fill: 'none', stroke: o.ink || '#fff', 'stroke-width': o.w || 1, 'stroke-linecap': 'round', preserveAspectRatio: o.par || 'xMidYMid meet', style: 'overflow:visible' }, host)
const P = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
const circ = (g, cx, cy, r, a = {}) => el('circle', { cx, cy, r, ...a }, g)
const line = (g, x1, y1, x2, y2, a = {}) => el('line', { x1, y1, x2, y2, ...a }, g)
const ticks = (g, cx, cy, r, n, lens, a0 = 0, a1 = Math.PI * 2, sw = .8) => {
  for (let k = 0; k <= n; k++) {
    if (a1 - a0 >= Math.PI * 2 - 1e-6 && k === n) break
    const a = a0 + ((a1 - a0) * k) / n, l = k % 10 === 0 ? lens[2] : k % 5 === 0 ? lens[1] : lens[0]
    const [x1, y1] = P(cx, cy, r, a), [x2, y2] = P(cx, cy, r - l, a)
    line(g, x1, y1, x2, y2, { 'stroke-width': sw })
  }
}
const label = (g, x, y, s, o, size = 10, rot = 0) => { const t = el('text', { x, y, fill: o.ink || '#fff', stroke: 'none', 'font-size': size, 'font-family': 'Hanken Grotesk, sans-serif', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'letter-spacing': '.04em', transform: rot ? `rotate(${rot} ${x} ${y})` : '' }, g); t.textContent = s; return t }

// a route: hollow nodes joined by a line, the last one filled and ringed
export function path(g, pts, o = {}) {
  el('polyline', { points: pts.map((p) => p.join(',')).join(' '), 'stroke-width': o.pw || 1.2 }, g)
  pts.forEach((p, i) => {
    const last = i === pts.length - 1
    if (last) { circ(g, p[0], p[1], 11, { 'stroke-width': .8 }); circ(g, p[0], p[1], 5.5, { fill: o.hot || '#fff', stroke: 'none' }) }
    else circ(g, p[0], p[1], i === 0 ? 5 : 4, { fill: o.fill || '#2236F5', 'stroke-width': 1.2 })
  })
}

export function astrolabe(host, o = {}) {
  const s = svg(host, 600, 600, o), g = el('g', {}, s), cx = 300, cy = 318
  // throne and shackle
  el('path', { d: `M${cx - 56} ${cy - 214} C${cx - 50} ${cy - 246} ${cx - 22} ${cy - 252} ${cx} ${cy - 262} C${cx + 22} ${cy - 252} ${cx + 50} ${cy - 246} ${cx + 56} ${cy - 214}` }, g)
  el('path', { d: `M${cx - 34} ${cy - 222} C${cx - 28} ${cy - 238} ${cx - 12} ${cy - 242} ${cx} ${cy - 248} C${cx + 12} ${cy - 242} ${cx + 28} ${cy - 238} ${cx + 34} ${cy - 222}`, 'stroke-width': .7 }, g)
  circ(g, cx, cy - 266, 5); circ(g, cx, cy - 284, 14); circ(g, cx, cy - 284, 10, { 'stroke-width': .6 })
  // mater: limb with degree scale and numerals
  circ(g, cx, cy, 226, { 'stroke-width': 1.4 }); circ(g, cx, cy, 218); circ(g, cx, cy, 200); circ(g, cx, cy, 186, { 'stroke-width': .7 })
  ticks(g, cx, cy, 218, 360, [5, 9, 18], 0, Math.PI * 2, .5)
  for (let d = 0; d < 360; d += 30) { const a = (d - 90) * Math.PI / 180, [x, y] = P(cx, cy, 193, a); label(g, x, y, String(d), o, 8.5, d) }
  // plate: horizon, almucantars toward the zenith, azimuth lines
  const id = 'hz' + uid++, Z = [cx, cy - 74]
  const cp = el('clipPath', { id }, el('defs', {}, s)); circ(cp, cx, cy - 34, 150)
  circ(g, cx, cy - 34, 150, { 'stroke-width': 1.1 })
  for (let i = 1; i <= 8; i++) { const t = i / 9; circ(g, cx, cy - 34 + (Z[1] - (cy - 34)) * t, 150 * (1 - t), { 'stroke-width': .6 }) }
  const az = el('g', { 'clip-path': `url(#${id})`, 'stroke-width': .5 }, g)
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, [x, y] = P(Z[0], Z[1], 260, a); line(az, Z[0], Z[1], x, y) }
  circ(g, cx, cy, 186 * .46, { 'stroke-dasharray': '2 4', 'stroke-width': .7 })
  line(g, cx - 186, cy, cx + 186, cy, { 'stroke-width': .6 }); line(g, cx, cy - 186, cx, cy + 186, { 'stroke-width': .6 })
  // rete: ecliptic ring and star pointers
  const ex = cx + 18, ey = cy - 46, er = 128
  circ(g, ex, ey, er, { 'stroke-width': 1.2 }); circ(g, ex, ey, er - 10, { 'stroke-width': .6 }); ticks(g, ex, ey, er, 72, [4, 6, 10], 0, Math.PI * 2, .5)
  // star pointers: flames off the rete, each ending on a star
  ;[[-2.5, 38], [-1.95, -30], [-1.2, 44], [-.4, -26], [.35, 34], [1.0, -34], [1.7, 40], [2.35, -24], [3.0, 30], [3.7, -36]].forEach(([a, L]) => {
    const [b1x, b1y] = P(ex, ey, er, a - .07), [b2x, b2y] = P(ex, ey, er, a + .07), [tx, ty] = P(ex, ey, er + L, a + .12), [mx, my] = P(ex, ey, er + L * .55, a - .02)
    el('path', { d: `M${b1x} ${b1y} Q${mx} ${my} ${tx} ${ty} Q${(b2x + tx) / 2} ${(b2y + ty) / 2} ${b2x} ${b2y}Z`, fill: o.fill || '#2236F5', 'stroke-width': .9 }, g)
    circ(g, tx, ty, 2.4, { fill: o.ink || '#fff', stroke: 'none' })
  })
  // rete bars to the hub
  ;[-1.6, .0, 1.6, 3.14].forEach((a) => { const [x, y] = P(ex, ey, er - 10, a); line(g, cx, cy, x, y, { 'stroke-width': .8 }) })
  circ(g, cx, cy, 70, { 'stroke-width': .8 })
  // rule with sighting vanes
  const ra = -0.36, [r1x, r1y] = P(cx, cy, 232, ra), [r2x, r2y] = P(cx, cy, 232, ra + Math.PI)
  const nx = Math.cos(ra + Math.PI / 2) * 5, ny = Math.sin(ra + Math.PI / 2) * 5
  el('polygon', { points: `${r1x + nx},${r1y + ny} ${r1x - nx},${r1y - ny} ${r2x - nx},${r2y - ny} ${r2x + nx},${r2y + ny}`, 'stroke-width': 1.2, fill: o.fill || '#2236F5' }, g)
  line(g, r1x, r1y, r2x, r2y, { 'stroke-width': .5 })
  circ(g, cx, cy, 9, { fill: o.fill || '#2236F5', 'stroke-width': 1.2 }); circ(g, cx, cy, 3, { fill: o.ink || '#fff', stroke: 'none' })
  if (o.route !== false) path(g, [[r1x, r1y], [556, 172], [520, 108], [584, 52]], o)
  return s
}

export function rose(host, o = {}) {
  const s = svg(host, 600, 600, o), g = el('g', {}, s), cx = 300, cy = 300
  circ(g, cx, cy, 240, { 'stroke-width': 1.4 }); circ(g, cx, cy, 232); circ(g, cx, cy, 212); circ(g, cx, cy, 206, { 'stroke-width': .6 })
  ticks(g, cx, cy, 232, 128, [5, 8, 12], 0, Math.PI * 2, .6)
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  names.forEach((n, i) => { if (i === 0) return; const a = -Math.PI / 2 + i * Math.PI / 4, [x, y] = P(cx, cy, 222, a); label(g, x, y, n, o, 9, i * 45) })
  // 32 points: quarter winds, half winds, principal winds; each split by a spine
  const point = (a, R, w, sw) => {
    const [tx, ty] = P(cx, cy, R, a), [lx, ly] = P(cx, cy, w, a - Math.PI / 4 * (w > 40 ? .5 : .4)), [rx, ry] = P(cx, cy, w, a + Math.PI / 4 * (w > 40 ? .5 : .4))
    el('polygon', { points: `${cx},${cy} ${lx},${ly} ${tx},${ty} ${rx},${ry}`, fill: o.fill || '#2236F5', 'stroke-width': sw }, g)
    line(g, cx, cy, tx, ty, { 'stroke-width': sw * .7 })
    // hatch one half of each principal point
    if (w > 40) for (let k = 1; k < 9; k++) { const t = k / 9, [ax, ay] = [cx + (tx - cx) * t, cy + (ty - cy) * t], [bx, by] = [cx + (lx - cx) * t * 1.02, cy + (ly - cy) * t * 1.02]; line(g, ax, ay, bx + (tx - bx) * t * .0, by + (ty - by) * t * .0, { 'stroke-width': .4 }) }
  }
  for (let k = 0; k < 32; k += 2) point(-Math.PI / 2 + (k + 1) * Math.PI / 16, 150, 22, .7)
  for (let k = 0; k < 8; k++) point(-Math.PI / 2 + Math.PI / 4 + k * Math.PI / 2, 176, 30, .9)
  for (let k = 0; k < 4; k++) point(-Math.PI / 2 + k * Math.PI / 2, 204, 64, 1.1)
  circ(g, cx, cy, 58, { 'stroke-width': .8, fill: 'none' }); circ(g, cx, cy, 52, { 'stroke-dasharray': '2 3', 'stroke-width': .6 })
  circ(g, cx, cy, 10, { fill: o.fill || '#2236F5', 'stroke-width': 1.2 }); circ(g, cx, cy, 3, { fill: o.ink || '#fff', stroke: 'none' })
  // fleur-de-lis at north
  const fy = cy - 244
  el('path', { d: `M${cx} ${fy - 2} C${cx - 6} ${fy - 14} ${cx - 4} ${fy - 26} ${cx} ${fy - 36} C${cx + 4} ${fy - 26} ${cx + 6} ${fy - 14} ${cx} ${fy - 2}Z`, 'stroke-width': 1.1, fill: o.fill || '#2236F5' }, g)
  el('path', { d: `M${cx - 4} ${fy - 8} C${cx - 16} ${fy - 6} ${cx - 24} ${fy - 16} ${cx - 18} ${fy - 26} C${cx - 16} ${fy - 18} ${cx - 10} ${fy - 14} ${cx - 2} ${fy - 16}M${cx + 4} ${fy - 8} C${cx + 16} ${fy - 6} ${cx + 24} ${fy - 16} ${cx + 18} ${fy - 26} C${cx + 16} ${fy - 18} ${cx + 10} ${fy - 14} ${cx + 2} ${fy - 16}`, 'stroke-width': 1 }, g)
  line(g, cx - 14, fy - 6, cx + 14, fy - 6, { 'stroke-width': 1.1 })
  if (o.route !== false) path(g, [[cx, cy], [418, 236], [500, 284], [572, 160]], o)
  return s
}

export function sextant(host, o = {}) {
  const s = svg(host, 600, 600, o), g = el('g', {}, s), ox = 300, oy = 96, R = 420
  const a0 = Math.PI / 2 - 0.56, a1 = Math.PI / 2 + 0.56
  const arc = (r, sw = 1) => { const [x0, y0] = P(ox, oy, r, a0), [x1, y1] = P(ox, oy, r, a1); return el('path', { d: `M${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`, 'stroke-width': sw }, g) }
  arc(R, 1.4); arc(R - 10, .6); arc(R - 34, 1); arc(R - 44, .6)
  ticks(g, ox, oy, R - 10, 120, [5, 8, 14], a0, a1, .5)
  for (let k = 0; k <= 12; k++) { const a = a1 - ((a1 - a0) * k) / 12, [x, y] = P(ox, oy, R - 25, a); label(g, x, y, String(k * 10), o, 8.5, (a - Math.PI / 2) * 180 / Math.PI) }
  // frame: two radii and a lattice of rings
  ;[a0, a1].forEach((a) => { const [x, y] = P(ox, oy, R - 44, a); line(g, ox, oy, x, y, { 'stroke-width': 1.2 }); const [x2, y2] = P(ox, oy, R - 44, a + (a === a0 ? .05 : -.05)); line(g, ox, oy + 14, x2, y2, { 'stroke-width': .6 }) })
  ;[[-.08, 196, 30], [-.26, 286, 26], [.12, 286, 26]].forEach(([da, r, rr]) => { const [x, y] = P(ox, oy, r, Math.PI / 2 + da); circ(g, x, y, rr, { 'stroke-width': .9 }); circ(g, x, y, rr - 6, { 'stroke-width': .5, 'stroke-dasharray': '2 3' }) })
  // telescope along the frame
  const tA = Math.PI / 2 + .3, [t0x, t0y] = P(ox, oy, 160, tA), [t1x, t1y] = P(ox, oy, 330, tA)
  const nx = Math.cos(tA + Math.PI / 2) * 9, ny = Math.sin(tA + Math.PI / 2) * 9
  el('polygon', { points: `${t0x + nx},${t0y + ny} ${t1x + nx * .8},${t1y + ny * .8} ${t1x - nx * .8},${t1y - ny * .8} ${t0x - nx},${t0y - ny}`, fill: o.fill || '#2236F5', 'stroke-width': 1 }, g)
  for (let k = 1; k < 5; k++) { const t = k / 5, x = t0x + (t1x - t0x) * t, y = t0y + (t1y - t0y) * t, f = 1 - t * .2; line(g, x + nx * f, y + ny * f, x - nx * f, y - ny * f, { 'stroke-width': .6 }) }
  // horizon mirror, half silvered
  const [hx, hy] = P(ox, oy, 118, tA - .02)
  el('rect', { x: hx - 16, y: hy - 22, width: 32, height: 44, transform: `rotate(-18 ${hx} ${hy})`, fill: o.fill || '#2236F5', 'stroke-width': 1 }, g)
  line(g, hx - 15, hy, hx + 15, hy, { 'stroke-width': .6, transform: `rotate(-18 ${hx} ${hy})` })
  // index arm with vernier and index mirror
  const iA = Math.PI / 2 + 0.18, [ix, iy] = P(ox, oy, R + 14, iA), inx = Math.cos(iA + Math.PI / 2) * 6, iny = Math.sin(iA + Math.PI / 2) * 6
  el('polygon', { points: `${ox + inx},${oy + iny} ${ix + inx},${iy + iny} ${ix - inx},${iy - iny} ${ox - inx},${oy - iny}`, fill: o.fill || '#2236F5', 'stroke-width': 1.3 }, g)
  const [vx, vy] = P(ox, oy, R - 4, iA); el('rect', { x: vx - 20, y: vy - 8, width: 40, height: 16, transform: `rotate(${(iA - Math.PI / 2) * 180 / Math.PI} ${vx} ${vy})`, fill: o.fill || '#2236F5', 'stroke-width': 1 }, g)
  el('rect', { x: ox - 26, y: oy - 34, width: 52, height: 30, fill: o.fill || '#2236F5', 'stroke-width': 1.2 }, g)
  line(g, ox - 24, oy - 19, ox + 24, oy - 19, { 'stroke-width': .5 })
  circ(g, ox, oy, 8, { fill: o.fill || '#2236F5', 'stroke-width': 1.2 }); circ(g, ox, oy, 2.6, { fill: o.ink || '#fff', stroke: 'none' })
  // handle behind the right radius
  { const [h0x, h0y] = P(ox, oy, 170, a0 - .02), [h1x, h1y] = P(ox, oy, 300, a0 - .02), px = Math.cos(a0 - Math.PI / 2) * 40, py = Math.sin(a0 - Math.PI / 2) * 40
    el('path', { d: `M${h0x} ${h0y} C${h0x + px} ${h0y + py} ${h1x + px} ${h1y + py} ${h1x} ${h1y}`, 'stroke-width': 1.2 }, g)
    el('path', { d: `M${h0x} ${h0y} C${h0x + px * .7} ${h0y + py * .7} ${h1x + px * .7} ${h1y + py * .7} ${h1x} ${h1y}`, 'stroke-width': .6 }, g) }
  if (o.route !== false) path(g, [[ox, oy], [404, 58], [470, 112], [566, 34]], o)
  return s
}

export function armillary(host, o = {}) {
  const s = svg(host, 600, 600, o), g = el('g', {}, s), cx = 300, cy = 262, R = 186
  const F = o.fill || '#2236F5', I = o.ink || '#fff'
  const ell = (p, x, y, rx, ry, sw = 1, extra = {}) => el('ellipse', { cx: x, cy: y, rx, ry, 'stroke-width': sw, ...extra }, p)
  // fixed meridian ring with degree scale
  circ(g, cx, cy, R + 14, { 'stroke-width': 1.4 }); circ(g, cx, cy, R + 4, { 'stroke-width': .7 }); ticks(g, cx, cy, R + 14, 120, [4, 6, 10], 0, Math.PI * 2, .5)
  // celestial sphere tilted on its axis
  const c = el('g', { transform: `rotate(-23.4 ${cx} ${cy})` }, g)
  const ry = .26
  ;[[0, 1, 1.2], [.4, .917, .8], [-.4, .917, .8], [.82, .57, .7], [-.82, .57, .7]].forEach(([dy, k, sw]) => ell(c, cx, cy - dy * R, R * k, R * k * ry, sw))
  ell(c, cx, cy, R * .3, R, .8); ell(c, cx, cy, R * .3, R, .5, { transform: `rotate(0)`, 'stroke-dasharray': '2 3', rx: R * .62 })
  line(c, cx, cy - R - 60, cx, cy + R + 40, { 'stroke-width': 1.3 })
  circ(c, cx, cy - R - 60, 5, { fill: F, 'stroke-width': 1.1 })
  // ecliptic band with zodiac marks
  const e = el('g', { transform: `rotate(23.4 ${cx} ${cy})` }, c)
  ell(e, cx, cy, R * .99, R * .99 * ry + 10, 1.3, { fill: 'none' }); ell(e, cx, cy, R * .99, R * .99 * ry - 4, .7)
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, x = cx + Math.cos(a) * R * .99, y1 = cy + Math.sin(a) * (R * .99 * ry + 10), y2 = cy + Math.sin(a) * (R * .99 * ry - 4); line(e, x, y1, cx + Math.cos(a) * R * .99, y2, { 'stroke-width': .8 }) }
  // earth
  circ(g, cx, cy, 26, { fill: F, 'stroke-width': 1.2 }); ell(g, cx, cy, 26, 8, .6); ell(g, cx, cy, 10, 26, .6)
  // horizon ring, level
  ell(g, cx, cy + 20, R + 46, (R + 46) * .2, 1.3, { fill: 'none' }); ell(g, cx, cy + 20, R + 36, (R + 36) * .2 - 3, .6)
  // stand
  el('path', { d: `M${cx - 7} ${cy + R + 14} L${cx - 7} ${cy + R + 58} L${cx - 64} ${cy + R + 92} L${cx + 64} ${cy + R + 92} L${cx + 7} ${cy + R + 58} L${cx + 7} ${cy + R + 14}`, 'stroke-width': 1.1, fill: F }, g)
  line(g, cx - 34, cy + R + 76, cx + 34, cy + R + 76, { 'stroke-width': .6 })
  ell(g, cx, cy + R + 92, 64, 9, 1, { fill: F })
  const tx = cx - Math.sin(23.4 * Math.PI / 180) * (R + 60), ty = cy - Math.cos(23.4 * Math.PI / 180) * (R + 60)
  if (o.route !== false) path(g, [[tx, ty], [146, 40], [74, 88], [22, 26]], o)
  return s
}

// the mark, as a path in a 100 box
export const MARK = 'M0 0H14V100H0ZM86 0H100V100H86ZM64 0H86V14H64ZM14 86H36V100H14ZM14 4.81L86 76.81V95.19L14 23.19Z'

// logo tile with routes fanning out to both edges, pulses travelling along them
export function fan(host, o = {}) {
  const w = o.w || 1440, h = o.h || 380, cx = w / 2, cy = h / 2, tw = o.tw || 66, th = o.th || 108, n = o.n || 7
  const ink = o.ink || '#6F7BFF', bg = o.bg || '#0E0F14', hot = o.hot || '#fff'
  const s = el('svg', { viewBox: `0 0 ${w} ${h}`, width: '100%', height: '100%', preserveAspectRatio: o.par || 'xMidYMid slice', fill: 'none', stroke: ink, 'stroke-linecap': 'round' }, host)
  const lines = []
  ;[-1, 1].forEach((sd) => {
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2, y0 = cy + k * ((th - 30) / (n - 1))
      const p = [[cx + sd * tw / 2, y0], [cx + sd * (tw / 2 + 64), y0], [cx + sd * (tw / 2 + 64 + 170), cy + k * (h / n) * .62], [cx + sd * (w / 2 + 40), cy + k * (h / n) * 1.15]]
      lines.push(p)
      el('polyline', { points: p.map((q) => q.join(',')).join(' '), 'stroke-width': 1 }, s)
      circ(s, p[1][0], p[1][1], 3.2, { fill: bg, 'stroke-width': 1 })
      circ(s, p[2][0], p[2][1], 7, { fill: bg, 'stroke-width': 1 })
      // a branch off every other line
      if (i % 2 === 0) { const bx = p[2][0] + sd * 120, by = p[2][1] + (k < 0 ? -1 : 1) * 34; el('line', { x1: p[2][0], y1: p[2][1], x2: bx, y2: by, 'stroke-width': .8 }, s); circ(s, bx, by, 4, { fill: bg, 'stroke-width': .9 }) }
      const mx = p[2][0] + (p[3][0] - p[2][0]) * .55, my = p[2][1] + (p[3][1] - p[2][1]) * .55
      circ(s, mx, my, 4.5, { fill: bg, 'stroke-width': .9 })
    }
  })
  // stems above and below the tile
  ;[-1, 1].forEach((sd) => { const y1 = cy + sd * th / 2, y2 = cy + sd * (h / 2 + 10); el('line', { x1: cx, y1, x2: cx, y2, 'stroke-width': 1 }, s); circ(s, cx, cy + sd * (th / 2 + (h / 2 - th / 2) * .5), 5, { fill: bg, 'stroke-width': 1 }) })
  // tile with the mark
  el('rect', { x: cx - tw / 2, y: cy - th / 2, width: tw, height: th, fill: o.tile || '#2236F5', stroke: 'none' }, s)
  const ms = tw * .56 / 100
  el('path', { d: MARK, fill: '#fff', stroke: 'none', transform: `translate(${cx - tw * .28} ${cy - tw * .28}) scale(${ms})` }, s)
  if (o.animate === false || matchMedia('(prefers-reduced-motion: reduce)').matches) return s
  // pulses
  const seg = (p) => { const L = []; let t = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); L.push(d); t += d } return { L, t } }
  const P2 = lines.map((p) => ({ p, ...seg(p) }))
  const dots = Array.from({ length: o.pulses || 6 }, (_, i) => ({ c: circ(s, -10, -10, 3, { fill: hot, stroke: 'none' }), l: (i * 5) % P2.length, t: Math.random() }))
  let last = performance.now()
  const tick = (now) => {
    const dt = Math.min(50, now - last); last = now
    dots.forEach((d) => {
      d.t += dt / 2600; if (d.t > 1) { d.t = 0; d.l = Math.floor(Math.random() * P2.length) }
      const q = P2[d.l]; let x = d.t * q.t, j = 0; while (j < q.L.length - 1 && x > q.L[j]) { x -= q.L[j]; j++ }
      const f = Math.min(1, x / q.L[j]), a = q.p[j], b = q.p[j + 1]
      d.c.setAttribute('cx', a[0] + (b[0] - a[0]) * f); d.c.setAttribute('cy', a[1] + (b[1] - a[1]) * f)
      d.c.setAttribute('opacity', d.t > .85 ? (1 - d.t) / .15 : 1)
    })
    if (s.isConnected) requestAnimationFrame(tick) // drawn once into an image: stop when detached
  }
  requestAnimationFrame(tick)
  return s
}
