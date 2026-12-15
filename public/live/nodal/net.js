// Nodal constellation: a web of chains and pools joined by hairlines.
// The chosen route is drawn heavier, with a pulse travelling along it.
const NS = 'http://www.w3.org/2000/svg'
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e }

export function net(host, o = {}) {
  const opt = Object.assign({ w: 900, h: 600, spokes: 10, rings: 4, r0: 60, dr: 70, sx: 1.5, line: '#FFFFFF', faint: '#6E7DFF', node: '#FFFFFF', hot: '#FFFFFF', fill: '#2236F5', route: null, labels: {}, still: false, seed: 5, jitter: 0.12, speed: 1 }, o)
  const svg = el('svg', { viewBox: `0 0 ${opt.w} ${opt.h}`, width: '100%', height: '100%', fill: 'none', preserveAspectRatio: opt.par || 'xMidYMid meet' }, host)
  const cx = opt.w / 2, cy = opt.h / 2
  let s = opt.seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const N = [], key = (r, k) => `${r}:${(k + opt.spokes) % opt.spokes}`, at = {}
  N.push({ id: 'c', x: cx, y: cy }); at.c = N[0]
  for (let r = 1; r <= opt.rings; r++) for (let k = 0; k < opt.spokes; k++) {
    const a = (k / opt.spokes) * Math.PI * 2 + (r % 2 ? 0 : Math.PI / opt.spokes) + (opt.sym ? 0 : (rnd() - 0.5) * opt.jitter)
    const R = opt.r0 + (r - 1) * opt.dr + (opt.sym ? 0 : (rnd() - 0.5) * opt.dr * 0.25)
    const n = { id: key(r, k), x: cx + Math.cos(a) * R * opt.sx, y: cy + Math.sin(a) * R }; N.push(n); at[n.id] = n
  }
  // symmetric decisions: mirror left/right so the web reads as drawn, not scattered
  const h = (r, k, salt) => { const m = opt.sym ? Math.min(k, (opt.spokes - k) % opt.spokes) : k; const x = Math.sin(r * 127.1 + m * 311.7 + salt * 74.7 + opt.seed) * 43758.5453; return x - Math.floor(x) }
  const E = []
  for (let k = 0; k < opt.spokes; k++) E.push(['c', key(1, k)])
  for (let r = 1; r <= opt.rings; r++) for (let k = 0; k < opt.spokes; k++) {
    if (h(r, k, 1) > 0.25) E.push([key(r, k), key(r, k + 1)])
    if (r < opt.rings) { E.push([key(r, k), key(r + 1, k)]); if (h(r, k, 2) > 0.5) E.push([key(r, k), key(r + 1, k - 1)], [key(r, opt.spokes - k), key(r + 1, opt.spokes - k + 1)]) }
  }
  const gE = el('g', {}, svg), gR = el('g', {}, svg), gN = el('g', {}, svg)
  E.forEach(([a, b]) => el('line', { x1: at[a].x, y1: at[a].y, x2: at[b].x, y2: at[b].y, stroke: opt.faint, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, gE))
  N.forEach((n) => { n.el = el('circle', { cx: n.x, cy: n.y, r: n.id === 'c' ? 6 : 3.4, fill: opt.fill, stroke: opt.node, 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, gN) })
  for (const id in opt.labels) {
    const n = at[id]; if (!n) continue
    const right = n.x >= cx, t = el('text', { x: n.x + (right ? 12 : -12), y: n.y + 4, 'text-anchor': right ? 'start' : 'end', fill: opt.line, 'font-size': 13, 'font-family': 'Funnel Sans, sans-serif' }, svg); t.textContent = opt.labels[id]
  }
  let pulse, pts = [], len = 0, segs = []
  const setRoute = (ids) => {
    gR.innerHTML = ''; N.forEach((n) => { n.el.setAttribute('fill', opt.fill); n.el.setAttribute('r', n.id === 'c' ? 6 : 3.4) })
    if (!ids) return
    pts = ids.map((i) => at[i]).filter(Boolean)
    el('polyline', { points: pts.map((p) => `${p.x},${p.y}`).join(' '), stroke: opt.hot, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, gR)
    pts.forEach((p) => { p.el.setAttribute('fill', opt.hot); p.el.setAttribute('r', 5) })
    segs = []; len = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(l); len += l }
    pulse = el('circle', { r: 7, fill: opt.fill, stroke: opt.hot, 'stroke-width': 2.4, 'vector-effect': 'non-scaling-stroke' }, gR)
  }
  setRoute(opt.route)
  let t0 = performance.now()
  const step = (now) => {
    if (pulse && len) {
      let d = opt.still ? len * 0.62 : (((now - t0) / 1000 * 140 * opt.speed) % (len + 120)); d = Math.min(d, len)
      let i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++ }
      const a = pts[i], b = pts[i + 1], f = Math.min(1, d / segs[i])
      pulse.setAttribute('cx', a.x + (b.x - a.x) * f); pulse.setAttribute('cy', a.y + (b.y - a.y) * f)
    }
    if (!opt.still) requestAnimationFrame(step)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) opt.still = true
  requestAnimationFrame(step)
  return { setRoute, at }
}
