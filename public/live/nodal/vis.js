// Nodal halftone kit: every visual is drawn, sampled into a dot grid, and swells under the cursor
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
export function setup(c) { const d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x, w, h } }
export const bez = (p, t) => { const u = 1 - t; return [u*u*u*p[0]+3*u*u*t*p[2]+3*u*t*t*p[4]+t*t*t*p[6], u*u*u*p[1]+3*u*u*t*p[3]+3*u*t*t*p[5]+t*t*t*p[7]] }
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export function track(el) { const m = { x: -1e4, y: -1e4 }; el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top }); el.addEventListener('pointerleave', () => { m.x = m.y = -1e4 }); return m }
const vis = new Map(), io = new IntersectionObserver(es => es.forEach(e => vis.set(e.target, e.isIntersecting)), { rootMargin: '120px' })
export function run(c, step) { io.observe(c); let t = 0; const f = () => { if (vis.get(c) !== false && !c._hold) step(t++); requestAnimationFrame(f) }; RM ? step(0) : f() }

// sample any painting into tinted dots
export function halftone(c, paint, o = {}) {
  const G = o.G || 8, RAD = o.rad || .48, T = o.tint || [238, 238, 236], B = o.base || [42, 42, 40], m = track(c.parentElement)
  const col = v => `rgb(${Math.round(B[0] + (T[0] - B[0]) * v)},${Math.round(B[1] + (T[1] - B[1]) * v)},${Math.round(B[2] + (T[2] - B[2]) * v)})`
  let S, ox, cells, k = 0, Q = 3, cw = 0, ch = 0
  // paint small (3 px per dot cell) so sampling stays cheap, then draw dots batched by colour
  const build = () => { S = setup(c); cw = Math.max(1, Math.ceil(S.w / G)); ch = Math.max(1, Math.ceil(S.h / G)); const off = document.createElement('canvas'); off.width = cw * Q; off.height = ch * Q; ox = off.getContext('2d', { willReadFrequently: true }); cells = null }
  const sample = t => {
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.fillStyle = '#000'; ox.fillRect(0, 0, cw * Q, ch * Q); ox.setTransform(Q / G, 0, 0, Q / G, 0, 0); paint(ox, S.w, S.h, t)
    const d = ox.getImageData(0, 0, cw * Q, ch * Q).data, W = cw * Q; cells = []
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      let sum = 0; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const q = ((cy * Q + j) * W + cx * Q + i) * 4; sum += Math.max(d[q], d[q + 1], d[q + 2]) }
      const q = ((cy * Q + 1) * W + cx * Q + 1) * 4
      cells.push([cx * G + G / 2, cy * G + G / 2, sum / (Q * Q) / 255, d[q] !== d[q + 2] || d[q] !== d[q + 1] ? [d[q], d[q + 1], d[q + 2]] : null])
    }
  }
  const draw = t => {
    if (!cells || (o.anim && k++ % (o.every || 2) === 0)) sample(t)
    const { x, w, h } = S; x.clearRect(0, 0, w, h)
    const p = RM || !o.reveal ? 1 : c._rs ? Math.min(1, (performance.now() - c._rs) / 1200) : 0
    if (p === 0) return
    const bins = new Map(), bin = f => { let b = bins.get(f); if (!b) bins.set(f, b = new Path2D()); return b }, faint = o.dot || '#1E1E1D'
    for (const [px, py, v, rgb] of cells) {
      const q = p >= 1 ? 1 : Math.max(0, Math.min(1, p * 1.7 - (px / w) * .7)), e = q * q * (3 - 2 * q)
      if (e <= 0) continue
      const near = m.x < -1e3 ? 0 : Math.max(0, 1 - Math.hypot(px - m.x, py - m.y) / 120)
      const vv = Math.min(1, Math.pow(v, .7) + near * (v > .03 ? .35 : .18)) * e
      let f, r
      if (vv < .03) { f = faint; r = .7 } else { r = .7 + (G * RAD - .7) * vv
        if (rgb && v > .1) { const mx = Math.max(...rgb) || 1; f = `rgb(${rgb.map(c => Math.round(c / mx * 255 / 8) * 8).join(',')})` } else f = col(Math.round((.2 + .8 * vv) * 24) / 24) }
      const b = bin(f); b.moveTo(px + r, py); b.arc(px, py, r, 0, 6.2832)
    }
    for (const [f, b] of bins) { x.fillStyle = f; x.fill(b) }
  }
  build(); run(c, draw); addEventListener('resize', build)
}

export function svgImage(make, sw = 3) {
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;width:600px;height:600px'; document.body.append(host)
  make(host); const s = host.querySelector('svg'); s.setAttribute('width', 600); s.setAttribute('height', 600)
  s.querySelectorAll('*').forEach(e => { const v = parseFloat(e.getAttribute('stroke-width') || 0); if (v) e.setAttribute('stroke-width', v * sw) }); s.setAttribute('stroke-width', sw); s.querySelectorAll('text').forEach(t => t.remove())
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); host.remove(); return img
}
