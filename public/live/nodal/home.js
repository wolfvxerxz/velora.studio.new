import { RM as _rm, setup, bez, hex, track, run, halftone, svgImage } from './vis.js'
import { astrolabe, rose } from './instruments.js'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const RM = _rm

// tabs swap the command
const CMD = ['Route 2.4 ETH on Base to USDC on Solana, cheapest path.', 'nodal route 2.4 ETH.base USDC.solana --sign', 'POST /v1/route  { "from": "2.4 ETH.base", "to": "USDC.solana" }', "await nodal.route({ from: '2.4 ETH.base', to: 'USDC.solana' })"]
$$('#tabs button').forEach(b => b.onclick = () => { $$('#tabs button').forEach(x => x.classList.toggle('on', x === b)); const s = $('#cmd'); s.classList.add('sw'); setTimeout(() => { s.textContent = CMD[b.dataset.t]; s.classList.remove('sw') }, 160) })
const cp = $('.cp'); let cpT; cp.onclick = () => { navigator.clipboard?.writeText($('#cmd').textContent).catch(() => {}); cp.classList.add('done'); clearTimeout(cpT); cpT = setTimeout(() => cp.classList.remove('done'), 1400) }
const ind = $('#tabs .ind'), moveInd = b => { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)` }
moveInd($('#tabs button.on')); $$('#tabs button').forEach(b => b.addEventListener('click', () => moveInd(b))); addEventListener('resize', () => moveInd($('#tabs button.on')))
document.fonts.ready.then(() => moveInd($('#tabs button.on')))
// tooltips: after the first one opens, neighbours open instantly
let tipT; document.querySelectorAll('[data-tip]').forEach(el => { el.addEventListener('pointerenter', () => { clearTimeout(tipT); setTimeout(() => document.body.classList.add('tips-warm'), 350) }); el.addEventListener('pointerleave', () => { clearTimeout(tipT); tipT = setTimeout(() => document.body.classList.remove('tips-warm'), 400) }) })
// entrances: hero once on load (marketing stagger ~120ms), each section's parts once when reached (40-70ms, varied)
const enter = (els, base, step) => els.forEach((el, i) => { el.classList.add('e'); el.style.setProperty('--d', base + i * step + (i % 2 ? 12 : 0) + 'ms') })
enter([...$$('.hc>*'), $('.hero .stage'), $('.stats')], 60, 110)
requestAnimationFrame(() => requestAnimationFrame(() => $$('.hero .e').forEach(e => e.classList.add('in'))))
const groups = [['#recipes', '.hd'], ['#start', '.hd'], ['#net-sec', '.hd'], ['#chains', '.hd'], ['#updates', '.hd']]
groups.forEach(([sec, sel]) => { const root = document.querySelector(sec); if (!root) return; const els = root.matches(sel) ? [root] : [...root.querySelectorAll(sel)]; enter(els, 0, els.length > 4 ? 45 : 70)
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { els.forEach(x => x.classList.add('in')); o.disconnect() } }), { rootMargin: '0px 0px -12% 0px' }).observe(root) })

// live feed
const CH = { Base: '#5B8CFF', Solana: '#62E3A2', Ethereum: '#8A92FF', Arbitrum: '#7FB2FF', Optimism: '#FF6F6F', Polygon: '#C99BFF', Avalanche: '#FF8A8A', 'BNB Chain': '#F5DE18' }
const CHN_L = { Base: 'base', Arbitrum: 'arbitrum-one', Optimism: 'optimism', Polygon: 'polygon', Avalanche: 'avalanche', 'BNB Chain': 'binance-smart-chain', Solana: 'solana', Ethereum: 'ethereum' }, CHL = c => `logos/chain/${CHN_L[c]}.svg`
const names = Object.keys(CH), toks = ['ETH', 'USDC', 'SOL', 'USDT', 'WBTC', 'ARB']
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const row = () => { const a = names[Math.floor(rnd() * names.length)]; let b = names[Math.floor(rnd() * names.length)]; if (b === a) b = names[(names.indexOf(a) + 3) % names.length]; const amt = (rnd() * 40000 + 50).toFixed(0), t = toks[Math.floor(rnd() * toks.length)]; const s = (0.3 + rnd() * 1.4).toFixed(1); const d = document.createElement('div'); d.className = 'fr'; d.innerHTML = `<b><span class="chp"><img src="${CHL(a)}" alt=""><img src="${CHL(b)}" alt=""></span>${a} → ${b}</b><span>${Number(amt).toLocaleString('en-US')} ${t}</span><span>${2 + Math.floor(rnd() * 3)} legs</span><em>${s} s</em>`; return d }
const feed = $('#feed'); for (let i = 0; i < 5; i++) feed.append(row())
// each tick: the new route slides in from the left at the top, the rows glide down one slot,
// and the oldest route slides out to the right. Transform/opacity only, so nothing jumps or resets.
const EZ = 'cubic-bezier(.65,0,.35,1)', EO = 'cubic-bezier(.23,1,.32,1)'
function tick() {
  if (document.hidden) return
  const rows = [...feed.children].filter(x => !x.classList.contains('out')), last = rows[rows.length - 1], h = rows[0].offsetHeight
  // oldest row leaves the flow (pinned where it is) and exits right
  last.style.cssText = `position:absolute;left:0;right:0;top:${last.offsetTop}px`; last.classList.add('out')
  last.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translate(48px, ${h}px)`, opacity: 0 }], { duration: 700, easing: EZ, fill: 'forwards' }).onfinish = () => last.remove()
  // the rest glide down one slot
  rows.slice(0, -1).forEach(x => x.animate([{ transform: `translateY(${-h}px)` }, { transform: 'translateY(0)' }], { duration: 700, easing: EZ }))
  // new row slides in from the left
  const r = row(); feed.prepend(r)
  r.animate([{ transform: 'translateX(-48px)', opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { transform: 'translateX(0)', opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: EO, delay: 120, fill: 'backwards' })
}
if (!RM) setInterval(tick, 2600)
let n = 1204407; setInterval(() => { n += 1 + Math.floor(Math.random() * 5); { const v = n.toLocaleString('en-US'); $('#k1').textContent = v; $$('.cntv').forEach(e => e.textContent = v) } }, 900)

// chart: 24 hourly columns drawn as halftone dots, the newest column breathing
const c = $('#chart'), V = [22, 18, 15, 12, 10, 9, 11, 16, 24, 31, 38, 42, 45, 47, 44, 46, 50, 53, 49, 52, 55, 58, 54, 57]
let mx = -1, my = -1; c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }); c.addEventListener('pointerleave', () => mx = my = -1)
function draw(t) {
  const d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight
  if (c.width !== w * d) { c.width = w * d; c.height = h * d }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h)
  const G = 6, cols = Math.floor(w / G), rows = Math.floor(h / G)
  const bins = new Map(), bin = f => { let b = bins.get(f); if (!b) bins.set(f, b = new Path2D()); return b }
  for (let i = 0; i < cols; i++) {
    const hour = Math.min(23, Math.floor(i / cols * 24)), f = i / cols * 24 - hour
    const cp = _rm ? 1 : window.__chs ? Math.min(1, (performance.now() - window.__chs) / 1400) : 0, cq = Math.max(0, Math.min(1, cp * 1.8 - i / cols * .8))
    const v = (V[hour] + (V[Math.min(23, hour + 1)] - V[hour]) * f) / 60 * (1 - (1 - cq) ** 3)
    const top = rows * (1 - v), live = hour === 23
    for (let j = 0; j < rows; j++) {
      const px = i * G + G / 2, py = j * G + G / 2, on = j >= top
      const hov = mx >= 0 && Math.abs(px - mx) < 14
      if (!on) { const b = bin(hov ? '#2A2A28' : '#1F1F1E'); b.moveTo(px + .8, py); b.arc(px, py, .8, 0, 6.2832); continue }
      const k = Math.round((j - top) / Math.max(1, rows - top) * 16) / 16
      const b = bin(hov ? '#EEEEEC' : live ? `rgba(61,214,140,${(Math.round((.55 + .45 * Math.sin(t / 300 + j * .4) ** 2) * 20) / 20).toFixed(2)})` : `rgb(${Math.round(90 + 80 * (1 - k))},${Math.round(90 + 78 * (1 - k))},${Math.round(86 + 74 * (1 - k))})`)
      b.moveTo(px + 2.1, py); b.arc(px, py, 2.1, 0, 6.2832)
    }
  }
  for (const [f, b] of bins) { x.fillStyle = f; x.fill(b) }
}
// only redraw while the chart is on screen
let chOn = false; new IntersectionObserver(es => chOn = es[0].isIntersecting, { rootMargin: '100px' }).observe(c)
const chLoop = t => { if (chOn) draw(t); requestAnimationFrame(chLoop) }
draw(0); RM || requestAnimationFrame(chLoop)

// sidebar: highlight the section in view
// nav: live route line + counter, active link follows the section
const nav = $('#nav'), navA = $$('.nav nav a')
// letters roll up one by one on hover: each letter is a two-high column
$$('.row1 nav a, .nb, .btn').forEach(a => { const t = [...a.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!t) return; const w = t.textContent.trim(); a.setAttribute('aria-label', w)
  const rl = document.createElement('span'); rl.className = 'rl'; rl.setAttribute('aria-hidden', 'true')
  rl.innerHTML = [...w].map((ch, k) => ch === ' ' ? '<span style="width:.3em"></span>' : `<span><span style="--k:${k}"><span>${ch}</span><span>${ch}</span></span></span>`).join('')
  t.replaceWith(rl) })
// split at the very top, joined once you scroll
// section tops cached (absolute), so scrolling never forces a layout read
let secT = [], secDirty = true; new ResizeObserver(() => secDirty = true).observe(document.body)
let lastCur = -2; const onScroll = () => { if (secDirty) { secT = navA.map(a => { const el = document.querySelector(a.getAttribute('href')); return el ? el.getBoundingClientRect().top + scrollY : 1e9 }); secDirty = false }
  let cur = -1; secT.forEach((t, i) => { if (t - scrollY < innerHeight * .4) cur = i }); if (cur !== lastCur) { lastCur = cur; navA.forEach((a, i) => a.classList.toggle('on', i === cur)) } }
addEventListener('scroll', onScroll, { passive: true }); onScroll()
// ---------- shattered nav: six cracked pieces at the top, scroll pulls them back into one bar
{
  const body = $('#navb'), wrap = document.createElement('div'); wrap.className = 'shards'; nav.prepend(wrap)
  // crack lines: jagged, top to bottom, in % of the bar
  const CUT = [[-6, -6, -6, -6], [17, 15.6, 18.4, 16.6], [37.5, 39.2, 36.4, 38.4], [58.2, 56.6, 59.4, 57.4], [79, 80.6, 77.8, 79.6], [106, 106, 106, 106]]
  const YS = [0, 34, 66, 100], H = 58, at = (L, y) => { for (let k = 0; k < 3; k++) if (y <= YS[k + 1]) { const u = (y - YS[k]) / (YS[k + 1] - YS[k]); return L[k] + (L[k + 1] - L[k]) * u } }
  const col = L => L.map((x, k) => [x, YS[k] === 0 ? -20 : YS[k] === 100 ? 120 : YS[k]])
  const poly = pts => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(',')})`
  const slice = (a, b) => [...col(CUT[a]), ...col(CUT[b]).reverse()]
  // the middle piece is crunched in half along a jagged horizontal crack
  const a2 = at(CUT[2], H), a3 = at(CUT[3], H), HZ = [[a2, H], [a2 + 4, H - 6], [a2 + 8, H + 5], [a2 + 12, H - 4], [a2 + 16, H + 3], [a3, H - 1]]
  const top = [[CUT[2][0], -20], [CUT[2][1], 34], ...HZ, [CUT[3][1], 34], [CUT[3][0], -20]]
  const bot = [...HZ, [CUT[3][2], 66], [CUT[3][3], 120], [CUT[2][3], 120], [CUT[2][2], 66]]
  // broken pose: x, y (px), tilt (deg), depth
  const P = [[slice(0, 1), -46, 12, -4.2, 1], [slice(1, 2), -18, -10, 2.6, 3], [top, -4, -16, -2.2, 4], [bot, 8, 18, 2.8, 2], [slice(3, 4), 22, 8, -3.2, 3], [slice(4, 5), 48, -8, 3.6, 1]]
  // the cracks are drawn on the bar itself, so they stay after it heals
  const svg = body.querySelector('.seams'), pl = (pts, c) => `<polyline class="${c}" points="${pts.map(([x, y]) => `${x},${Math.max(0, Math.min(100, y))}`).join(' ')}"/>`
  const lines = [1, 2, 3, 4].map(i => col(CUT[i])).concat([HZ])
  svg.innerHTML = lines.map(L => pl(L.map(([x, y]) => [x + .12, y]), 'lt') + pl(L, '')).join('')
  const shards = P.map(([pts, x, y, r, z]) => { const sh = document.createElement('div'); sh.className = 'sh'; sh.style.zIndex = z; const sc = document.createElement('div'); sc.className = 'sc'; sc.style.clipPath = poly(pts); sh.append(sc); wrap.append(sh); return { sh, sc, x, y, r } })
  let trks = null
  const fill = () => { trks = null; const html = body.outerHTML.replace(/ id="[^"]*"/g, '').replace(/mark-small\.svg[^"]*/g, 'mark-static.svg'); shards.forEach(s => { s.sc.innerHTML = html; s.sc.querySelectorAll('a,button').forEach(el => { el.tabIndex = -1 }) }) }
  wrap.setAttribute('aria-hidden', 'true'); fill()
  new MutationObserver(() => { if (nav.classList.contains('broken')) fill() }).observe(body, { subtree: true, childList: true, characterData: true })
  // scroll sets the target, a spring-ish follow gives it weight; the last stretch snaps
  // the bar patches itself back together while the pointer is on or near it
  let near = false
  addEventListener('pointermove', e => { const r = nav.getBoundingClientRect(), m = 28; near = e.pointerType === 'mouse' && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m }, { passive: true })
  document.addEventListener('pointerleave', () => { near = false })
  let vel = 0, cur = scrollY > 0 ? 1 : 0, last = performance.now(), joined = false, TW = 0
  const RANGE = 220, ease = b => b * b * (3 - 2 * b)
  const tick = now => {
    const dt = Math.min(now - last, 50) / 1000; last = now
    const tgt = near ? 1 : Math.min(1, scrollY / RANGE); { const k = near ? 190 : 85; vel += (k * (tgt - cur) - 2 * Math.sqrt(k) * vel) * dt; cur = Math.max(0, Math.min(1, cur + vel * dt)) }
    if (tgt === 1 && cur > .9995 && Math.abs(vel) < .02) { cur = 1; vel = 0 }
    const j = cur >= 1
    if (!TW) TW = body.querySelector('.tg').offsetWidth; if (!trks) trks = [...nav.querySelectorAll('.trk')]; { const v = `translate3d(${(-(now * .032) % TW).toFixed(2)}px,0,0)`; for (const t of trks) t.style.transform = v }
    if (j !== joined) { joined = j; nav.classList.toggle('broken', !j); if (!j) fill() }
    if (!j) { const b = ease(1 - cur), t = now / 1000
      shards.forEach((s, i) => { const f = Math.sin(t * .9 + i * 1.7) * b, x = s.x * b + f * 1.2, y = s.y * b + f * 1.6, r = s.r * b + f * .25
        s.sh.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(3)}deg)`; const sa = Math.min(1, b * 6); s.sh.style.filter = sa > .01 ? `drop-shadow(0 ${(10 * sa).toFixed(1)}px ${(18 * sa).toFixed(1)}px rgba(0,0,0,${(.55 * sa).toFixed(3)}))` : 'none' }) }
    requestAnimationFrame(tick)
  }
  nav.classList.toggle('broken', cur < 1); joined = cur >= 1; requestAnimationFrame(tick)
}
// one hover pill that slides between links; first hover appears in place, later ones glide
const hl = $('.hl'), navEl = $('.nav nav')
const pill = a => { const r = a.getBoundingClientRect(), p = navEl.getBoundingClientRect(); if (!hl.classList.contains('on')) { hl.classList.add('jump'); requestAnimationFrame(() => hl.classList.remove('jump')) } hl.style.width = r.width + 'px'; hl.style.transform = `translateX(${r.left - p.left}px)`; hl.classList.add('on') }
navA.forEach(a => a.addEventListener('mouseenter', () => pill(a)))
navEl.addEventListener('mouseleave', () => hl.classList.remove('on'))
// developers menu: opens on hover, grows from the trigger, forgiving on the way down
const dv = $('.nav a.dv'), mega = $('#mega'); let mT
const openM = () => { clearTimeout(mT); const r = dv.getBoundingClientRect(), m = mega.getBoundingClientRect(); mega.style.setProperty('--o', (r.left + r.width / 2 - m.left) + 'px'); nav.classList.add('mo') }
const closeM = (d = 140) => { clearTimeout(mT); mT = setTimeout(() => nav.classList.remove('mo'), d) }
dv.addEventListener('mouseenter', openM); dv.addEventListener('mouseleave', () => closeM()); mega.addEventListener('mouseenter', openM); mega.addEventListener('mouseleave', () => closeM())
$$('.nav nav a:not(.dv)').forEach(a => a.addEventListener('mouseenter', () => closeM(0)))
$$('#mega [data-tab]').forEach(a => a.addEventListener('click', () => { closeM(0); const b = $$('#tabs button').find(x => x.textContent.trim() === a.dataset.tab); b?.click() }))
$('#mega .mq').addEventListener('click', () => closeM(0))
if ($('#mqc').offsetWidth) halftone($('#mqc'), (x, w, h) => { const C = ['#8A92FF', '#3DD68C', '#70B8FF', '#FF8A3D']; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { x.strokeStyle = C[k]; x.lineWidth = 7; x.beginPath(); x.moveTo(-10, h * (.2 + k * .2)); x.bezierCurveTo(w * .35, h * (.2 + k * .2), w * .5, h * .55, w + 10, h * .55); x.stroke() } x.fillStyle = '#fff'; x.beginPath(); x.arc(w * .82, h * .55, 12, 0, 7); x.fill() }, { G: 7 })
// block height ticks every couple of seconds
let blk = 21904112; setInterval(() => { blk += 1; $$('.blkv').forEach(e => e.textContent = blk.toLocaleString('en-US')) }, 2100)
// search palette: ⌘K opens instantly (keyboard actions never animate)
const PAL = [['Sections', [['Recipes', '#recipes', 'grid-view'], ['Developers', '#start', 'command-line'], ['Network', '#net-sec', 'globe-02'], ['Chains', '#chains', 'link-square-02'], ['Changelog', '#updates', 'clock-01']]],
  ['Recipes', $$('.rc').map(r => [r.querySelector('b').textContent.trim(), r.getAttribute('href'), null, r.style.getPropertyValue('--c')])],
  ['Account', [['Get an API key', 'app.html#keys', 'key-01'], ['Sign in', 'app.html#keys', 'login-01']]]]
const pal = $('#pal'), pq = $('#pq'), pls = $('#pls'); let sel = 0, hits = []
const drawP = () => { const q = pq.value.trim().toLowerCase(); hits = []; let h = ''
  PAL.forEach(([g, items]) => { const f = items.filter(i => i[0].toLowerCase().includes(q)); if (!f.length) return; h += `<h6>${g}</h6>`; f.forEach(i => { h += `<a href="${i[1]}" data-k="${hits.length}">${i[3] ? `<span class="sw" style="--c:${i[3]}"></span>` : ''}${i[0]}</a>`; hits.push(i) }) })
  pls.innerHTML = h || '<p>No matches. Try “bridge” or “chains”.</p>'; sel = Math.min(sel, hits.length - 1); mark() }
const mark = () => $$('#pls a').forEach((a, i) => a.classList.toggle('on', i === sel))
const openP = () => { pal.hidden = false; pq.value = ''; sel = 0; drawP(); pq.focus() }
const closeP = () => { pal.hidden = true }
document.addEventListener('click', e => { if (e.target.closest('.nav .sk')) openP() })
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openP() : closeP() } else if (!pal.hidden) { if (e.key === 'Escape') closeP(); else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % hits.length; mark() } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; mark() } else if (e.key === 'Enter' && hits[sel]) { location.href = hits[sel][1]; closeP() } } })
pq.addEventListener('input', () => { sel = 0; drawP() })
pls.addEventListener('mousemove', e => { const a = e.target.closest('a'); if (a) { sel = +a.dataset.k; mark() } })
pls.addEventListener('click', e => { if (e.target.closest('a')) closeP() })
pal.addEventListener('mousedown', e => { if (e.target === pal) closeP() })

// ---------- hero route network: chains on a ring, routes through the Nodal hub, packets in chain colours
{
  const c = $('#net'), stage = c.parentElement
  const NODES = [['Ethereum', '#8A92FF'], ['Base', '#5B8CFF'], ['Arbitrum', '#7FB2FF'], ['Optimism', '#FF6F6F'], ['Polygon', '#C99BFF'], ['Solana', '#3DD68C'], ['Avalanche', '#FF8A8A'], ['BNB Chain', '#F5DE18'], ['Linea', '#70B8FF'], ['Scroll', '#FFB86B'], ['zkSync', '#B5B3AD'], ['Blast', '#E6E35A']]
  let pos = [], labs = []
  const place = (w, h) => { pos = NODES.map((n, i) => { const a = i / NODES.length * Math.PI * 2 - Math.PI / 2; return [w / 2 + Math.cos(a) * w * .38, h * .46 + Math.sin(a) * h * .36] })
    labs.forEach(l => l.remove()); labs = NODES.map((n, i) => { const l = document.createElement('span'); l.className = 'lab'; l.textContent = n[0]; l.style.left = pos[i][0] + 'px'; l.style.top = pos[i][1] + 16 + 'px'; stage.append(l); return l }) }
  const pk = Array.from({ length: 10 }, (_, i) => ({ a: i % 12, b: (i * 5 + 3) % 12, t: i / 5, d: 5 + (i % 3) }))
  let W = 0, last = performance.now()
  halftone(c, (x, w, h, t) => {
    if (w !== W || !pos.length) { W = w; place(w, h) }
    const cx = w / 2, cy = h * .46
    x.lineCap = 'round'
    const now = performance.now(), dt = Math.min(now - last, 60) / 1000; last = now
    pos.forEach(([px, py]) => { x.strokeStyle = 'rgb(120,120,120)'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + cx) / 2, (py + cy) / 2 + 20, cx, cy); x.stroke() })
    // the hero route
    const R = [1, 2, 5]; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(...pos[1]); x.quadraticCurveTo(cx, cy, ...pos[2]); x.quadraticCurveTo(cx, cy, ...pos[5]); x.stroke()
    pos.forEach(([px, py], i) => { x.fillStyle = R.includes(i) ? '#fff' : 'rgb(150,150,150)'; x.beginPath(); x.arc(px, py, R.includes(i) ? 12 : 8, 0, 7); x.fill() })
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, 20, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill()
    pk.forEach(p => { p.t += dt / p.d; if (p.t > 2) { p.t = 0; p.a = Math.floor(Math.random() * 12); p.b = (p.a + 3 + Math.floor(Math.random() * 7)) % 12 } const [A, B] = p.t < 1 ? [pos[p.a], [cx, cy]] : [[cx, cy], pos[p.b]], f = p.t % 1, u = f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2, q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]; x.fillStyle = NODES[p.t < 1 ? p.a : p.b][1]; x.beginPath(); x.arc(q[0], q[1], 13, 0, 7); x.fill() })
    labs.forEach((l, i) => l.classList.toggle('on', R.includes(i)))
  }, { G: 9, anim: true, every: 1 })
}

// ---------- globe: a sphere of dots turning, chains lit, arcs between them
{
  const c = $('#globe'), m = track(c.parentElement); let S
  const resize = () => S = setup(c); resize(); addEventListener('resize', resize)
  const pts = []; for (let la = -84; la <= 84; la += 4.5) { const n = Math.max(6, Math.round(84 * Math.cos(la * Math.PI / 180))); for (let k = 0; k < n; k++) pts.push([la * Math.PI / 180, k / n * Math.PI * 2]) }
  const CHN = [[.6, .3, '#8A92FF'], [.5, 1.2, '#5B8CFF'], [.2, 2.1, '#3DD68C'], [-.3, 2.9, '#FF6F6F'], [.9, 3.8, '#C99BFF'], [-.6, 4.6, '#F5DE18'], [.1, 5.4, '#7FB2FF'], [-.1, .9, '#FF8A3D']]
  const ARC = [[0, 2], [1, 5], [2, 6], [3, 7], [4, 0], [6, 1]]
  run(c, t => {
    const { x, w, h } = S, cx = w * .5, cy = h * .5, R = Math.min(w * .3, h * .42), rot = t * .003
    x.clearRect(0, 0, w, h)
    const P = (la, lo) => { const X = Math.cos(la) * Math.sin(lo + rot), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(lo + rot); return [cx + X * R, cy - Y * R, Z] }
    for (const [la, lo] of pts) { const [px, py, z] = P(la, lo); if (z < -.1) continue; const near = Math.max(0, 1 - Math.hypot(px - m.x, py - m.y) / 110), v = (z + .1) / 1.1; const g = Math.round(40 + 120 * v + 80 * near); x.fillStyle = `rgb(${g},${g},${g - 3})`; x.beginPath(); x.arc(px, py, .6 + 1.5 * v + 1.5 * near, 0, 7); x.fill() }
    ARC.forEach(([a, b], k) => { const A = P(CHN[a][0], CHN[a][1]), B = P(CHN[b][0], CHN[b][1]); if (A[2] < -.3 || B[2] < -.3) return; const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1, lift = R * .35, qx = mx + dx / L * lift, qy = my + dy / L * lift
      const gp = _rm ? 9 : window.__gls ? (performance.now() - window.__gls) / 700 : 0, ap = Math.max(0, Math.min(1, gp - 1.4 - k * .45)); if (ap <= 0) return; const N = 26, ph = (t * .008 + k * .3) % 1; for (let i = 0; i <= N * ap; i++) { const u = i / N, px = (1 - u) ** 2 * A[0] + 2 * (1 - u) * u * qx + u * u * B[0], py = (1 - u) ** 2 * A[1] + 2 * (1 - u) * u * qy + u * u * B[1], hot = Math.abs(u - ph) < .08; x.fillStyle = hot ? CHN[a][2] : '#6F6D66'; x.beginPath(); x.arc(px, py, hot ? 3.4 : 1.6, 0, 7); x.fill() } })
    CHN.forEach(([la, lo, col], ci) => { const [px, py, z] = P(la, lo); if (z < 0) return; const gq = _rm ? 1 : window.__gls ? Math.max(0, Math.min(1, (performance.now() - window.__gls) / 260 - ci * .5)) : 0; if (gq <= 0) return; const e = 1 - (1 - gq) ** 3, ring = gq < 1 ? (9 + 3 * z) * (1 + (1 - gq) * 1.6) : 9 + 3 * z; x.fillStyle = col; x.beginPath(); x.arc(px, py, (4 + 2 * z) * e, 0, 7); x.fill(); x.strokeStyle = col; x.globalAlpha = .35 * e; x.lineWidth = 1; x.beginPath(); x.arc(px, py, ring, 0, 7); x.stroke(); x.globalAlpha = 1 })
  })
}

// ---------- instrument inset: halftone astrolabe
{ const img = svgImage(h => astrolabe(h, { ink: '#fff', fill: '#fff', hot: '#fff', route: false }), 4); img.onload = () => halftone($('#astro'), (x, w, h, t) => { const s = w * 1.1; x.save(); x.translate(w / 2, h / 2); x.rotate(t * .004); x.drawImage(img, -s / 2, -s * 318 / 600, s, s); x.restore() }, { G: 5, anim: true, every: 2 }) }

// ---------- card patterns
const roseImg = svgImage(h => rose(h, { ink: '#fff', fill: '#fff', hot: '#fff' }), 3)
// wide, short panels: draw the pattern at a natural ratio in the middle instead of stretching it
const fit = f => (x, w, h, t) => { const W = Math.min(w, h * 2.3); if (W >= w) return f(x, w, h, t); x.save(); x.translate((w - W) / 2, 0); f(x, W, h, t); x.restore() }
const PAT = {
  split: (x, w, h, t) => { const y0 = h * .5; x.strokeStyle = '#fff'; for (let i = 0; i < 6; i++) { const y = h * (.12 + .76 * i / 5); x.lineWidth = 3; x.beginPath(); x.moveTo(-10, y0); x.bezierCurveTo(w * .35, y0, w * .3, y, w * .55, y); x.bezierCurveTo(w * .8, y, w * .7, y0, w + 10, y0); x.stroke() } const p = (t * .006) % 1, q = bez([-10, y0, w * .35, y0, w * .3, h * .12, w * .55, h * .12], Math.min(1, p * 1.6)); x.fillStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], 9, 0, 7); x.fill() },
  rings: (x, w, h, t) => { const cx = w * .5, cy = h * .5; x.strokeStyle = '#fff'; for (let i = 0; i < 8; i++) { x.lineWidth = i % 3 ? 2.5 : 5; const r = 10 + i * 9, a = t * .005 * (i % 2 ? 1 : -1) + i; x.beginPath(); x.arc(cx, cy, r, a, a + 4 + (i % 3)); x.stroke() } },
  fan: (x, w, h, t) => { const ox = w * .12, oy = h * .5; x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.beginPath(); x.arc(ox, oy, 11, 0, 7); x.fill(); for (let i = 0; i < 8; i++) { const ty = h * (.1 + .8 * i / 7), tx = w * .88; x.lineWidth = 2; x.beginPath(); x.moveTo(ox, oy); x.bezierCurveTo(w * .45, oy, w * .5, ty, tx, ty); x.stroke(); const on = ((t * .02) % 11) > i; x.beginPath(); x.arc(tx, ty, on ? 6 : 4, 0, 7); on ? x.fill() : x.stroke() } },
  lock: (x, w, h, t) => { const n = 8, cx = w / 2, cy = h * .5, R = h * .36, ph = (t * .012) % (n + 3); x.strokeStyle = '#fff'; x.lineWidth = ph > n ? 4 : 2.5; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(ph, n) / n); x.stroke(); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; x.fillStyle = '#000'; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); x.stroke(); if (ph > i + .6) { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 8, 0, 7); x.fill() } } },
  rose: (x, w, h, t) => { const s = h * 1.1; x.save(); x.translate(w / 2, h / 2); x.rotate(-t * .003); x.drawImage(roseImg, -s / 2, -s / 2, s, s); x.restore() },
  hub: (x, w, h, t) => { const n = 9, cx = w / 2, cy = h / 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * .004, px = cx + Math.cos(a) * w * .34, py = cy + Math.sin(a) * h * .34; x.strokeStyle = '#888'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(cx, cy); x.stroke(); x.fillStyle = '#bbb'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill() } x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 16, 0, 7); x.fill() },
  wave: (x, w, h, t) => { x.strokeStyle = '#fff'; for (let k = 0; k < 4; k++) { x.lineWidth = k === 1 ? 5 : 2.5; x.beginPath(); for (let i = 0; i <= 60; i++) { const px = i / 60 * w, py = h * (.3 + .14 * k) + Math.sin(i * .22 + t * .03 + k) * h * .1; i ? x.lineTo(px, py) : x.moveTo(px, py) } x.stroke() } },
  drops: (x, w, h, t) => { x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const px = w * (.18 + .16 * i), lv = .3 + .5 * ((Math.sin(t * .02 + i * 1.3) + 1) / 2); x.fillRect(px - 10, h * (.88 - .7 * lv), 20, h * .7 * lv); x.strokeStyle = '#777'; x.lineWidth = 2; x.strokeRect(px - 10, h * .18, 20, h * .7) } }
}
roseImg.onload = () => document.querySelectorAll('canvas[data-p]').forEach(c => { const col = getComputedStyle(c.parentElement).getPropertyValue('--c').trim() || '#EEEEEC'; halftone(c, fit(PAT[c.dataset.p]), { reveal: true, G: 6, anim: true, every: 2, tint: hex(col), rad: .5 }) })

// ---------- closing band: lanes funnel into one route
halftone($('#band'), (x, w, h, t) => { // routes enter from the left, merge, and run into the call-to-action on the right
  const nar = w < 560, fx = w * (nar ? .6 : .4), fy = h * (nar ? .27 : .5), ex = w * (nar ? .88 : .55), Y = i => h * (nar ? .05 + .44 * i / 8 : .08 + .84 * i / 8), seg = y => [-10, y, w * (nar ? .3 : .2), y, w * (nar ? .36 : .24), fy, fx, fy]
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 6; for (let i = 0; i < 9; i++) { const q = seg(Y(i)); x.beginPath(); x.moveTo(q[0], q[1]); x.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); x.stroke() }
  x.lineWidth = 11; x.beginPath(); x.moveTo(fx, fy); x.lineTo(ex, fy); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, fy, 16, 0, 7); x.fill()
  const p = (t * .008) % 1; x.fillStyle = '#3DD68C'; for (let i = 0; i < 9; i++) { const q = bez(seg(Y(i)), (p + i * .11) % 1); x.beginPath(); x.arc(q[0], q[1], 9, 0, 7); x.fill() }
  const r = (t * .008 + .5) % 1; x.beginPath(); x.arc(fx + (ex - fx) * r, fy, 10, 0, 7); x.fill()
}, { G: 10, anim: true, every: 2, reveal: true })


// ---------- story: one route, told section by section (each plays once, when it comes into view)
{
  const seen = (el, fn, th = .35) => { if (!el) return; const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); fn() } }), { threshold: th }); io.observe(el) }
  const now = () => performance.now()
  // 1. recipes and updates: each pattern assembles, card after card
  ;[['#recipes .rcs', '.rc canvas', 90], ['.ups', 'canvas', 140]].forEach(([wrap, sel, step]) => seen($(wrap), () => [...$(wrap).querySelectorAll(sel)].forEach((c, i) => setTimeout(() => c._rs = now(), i * step)), .01))
  // 2. developers: the request types itself, gets quoted, routed, then settles
  const cmd = $('#cmd'), st = $('#st'), stt = $('#stt'), full = cmd.textContent, done = stt.textContent
  const say = (txt, wait) => { stt.classList.add('sw'); setTimeout(() => { stt.textContent = txt; st.classList.toggle('wait', wait); stt.classList.remove('sw') }, 140) }
  if (!_rm) { cmd.textContent = ''; stt.textContent = 'Waiting for a request'; st.classList.add('wait') }
  seen($('#start .box'), () => { if (_rm) return
    let i = 0; const ty = setInterval(() => { cmd.textContent = full.slice(0, ++i); if (i >= full.length) { clearInterval(ty)
      say('Quoting 412 routes across 31 chains', true)
      setTimeout(() => say('Routing Base → Arbitrum → Solana', true), 900)
      setTimeout(() => say(done, false), 1900) } }, 24) }, .5)
  seen($('.livec .card'), () => { window.__chs = now() }, .3)
  // 3. numbers count up from zero
  const count = el => { const raw = el.textContent, m = raw.match(/^([^0-9]*)([0-9][0-9,]*\.?[0-9]*)(.*)$/); if (!m || el.children.length || el.id === 'k1') return
    const [, pre, num, post] = m, dec = (num.split('.')[1] || '').length, to = parseFloat(num.replace(/,/g, '')), t0 = now()
    const fmt = v => pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + post
    el.textContent = fmt(0); const f = () => { const p = Math.min(1, (now() - t0) / 1100), e = 1 - (1 - p) ** 3; el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(f); else el.textContent = raw }; requestAnimationFrame(f) }
  if (!_rm) [['.hf .stats', 'b'], ['.livec .kp', 'b'], ['.tbl tbody', 'td:nth-child(2), td:nth-child(4)']].forEach(([wrap, sel]) => seen($(wrap), () => [...$(wrap).querySelectorAll(sel)].forEach((el, i) => setTimeout(() => count(el), i * 40)), .3))
  // 4. network: arcs draw between chains
  seen($('.globe'), () => { window.__gls = now() }, .15)
  // 5. chains: each chain's settle time fills in as a bar in its colour, fastest is shortest
  $$('.tbl tbody tr').forEach(tr => { const td = tr.children[2], v = parseFloat(td.textContent), col = CH[tr.children[0].textContent.trim()] || '#EEEEEC'
    td.innerHTML = `<div class="stl"><span class="sv">${td.textContent}</span><span class="stbar"><i style="--w:${(8 + 92 * Math.sqrt(v / 12.1)).toFixed(1)}%;--c:${col}"></i></span></div>` })
  seen($('.tbl'), () => $$('.tbl .stbar i').forEach((b, i) => setTimeout(() => b.classList.add('in'), 120 + (i % 6) * 70)), .01)
  // 6. the closing funnel delivers
  seen($('.band'), () => { $('#band')._rs = now() }, .01)
}


// ---------- assemble: every section arrives broken and locks together as you scroll (scrubbed, both ways)
if (!_rm) {
  let sd = 7; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  // a jagged crack between two points, in % of the element; seeded so it is the same every load
  const crack = (a, b, n, amp) => { const pts = [], nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1; for (let i = 0; i <= n; i++) { const t = i / n, j = i === 0 || i === n ? 0 : (rr() - .5) * 2 * amp; pts.push([a[0] + (b[0] - a[0]) * t + nx / L * j, a[1] + (b[1] - a[1]) * t + ny / L * j]) } return pts }
  const O = -9, I = 109, rev = a => a.slice().reverse(), ox = ([x, y]) => [x <= 0 ? O : x >= 100 ? I : x, y <= 0 ? O : y >= 100 ? I : y]
  const poly = pts => `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`
  const two = (dir, at, at2, amp) => { if (dir === 'v') { const c = crack([at, 0], [at2, 100], 8, amp); return { s: [[[O, O], [c[0][0], O], ...c, [c.at(-1)[0], I], [O, I]], [[c[0][0], O], [I, O], [I, I], [c.at(-1)[0], I], ...rev(c)]], k: [c] } }
    const c = crack([0, at], [100, at2], 10, amp); return { s: [[[O, O], [I, O], [I, c.at(-1)[1]], ...rev(c), [O, c[0][1]]], [[O, c[0][1]], ...c, [I, c.at(-1)[1]], [I, I], [O, I]]], k: [c] } }
  const strips = (n, amp) => { const cs = []; for (let i = 1; i < n; i++) cs.push(crack([0, 100 * i / n + (rr() - .5) * 6], [100, 100 * i / n + (rr() - .5) * 6], 14, amp))
    const s = Array.from({ length: n }, (_, i) => [...(i ? cs[i - 1] : [[0, 0], [100, 0]]), ...(i < n - 1 ? rev(cs[i]) : [[100, 100], [0, 100]])].map(ox)); return { s, k: cs } }
  const radial = (cx, cy, n) => { const rays = Array.from({ length: n }, (_, i) => { const a = (i + .25 + rr() * .5) / n * Math.PI * 2; return crack([cx, cy], [cx + Math.cos(a) * 160, cy + Math.sin(a) * 80], 7, 2) })
    return { s: rays.map((r, i) => [...r, ...rev(rays[(i + 1) % n])]), k: rays, a: rays.map((r, i) => { const b = rays[(i + 1) % n]; return Math.atan2(r.at(-1)[1] + b.at(-1)[1] - 2 * cy, r.at(-1)[0] + b.at(-1)[0] - 2 * cx) }) } }

  const NS = 'http://www.w3.org/2000/svg', items = []
  const add = (el, { s: shapes, k: cracks }, moves, lag = 0, hold = false) => { if (!el) return
    // the crack drawn on every piece: a dark bevel inside the break and a lit edge on it; the clip keeps each piece's own side
    const svg = `<svg class="crk" viewBox="0 0 100 100" preserveAspectRatio="none">${cracks.map(c => { const d = c.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' '); return `<polyline points="${d}" class="cb"/><polyline points="${d}" class="cl"/>` }).join('')}</svg>`
    const parts = shapes.map((sh, i) => { const c = el.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); c.querySelectorAll('a,button,input').forEach(n => n.tabIndex = -1)
      c.classList.add('shd'); c.setAttribute('aria-hidden', 'true'); c.style.clipPath = poly(sh); c.insertAdjacentHTML('beforeend', svg); el.after(c); if (moves[i].o) c.style.transformOrigin = moves[i].o; return { c, k: c.lastElementChild, m: moves[i], cv: [...c.querySelectorAll('canvas')] } })
    items.push({ el, parts, hold, src: [...el.querySelectorAll('canvas')], lag, cur: -1, on: null, pos: null, maxD: Math.min(.6, Math.max(0, ...moves.map(m => m.d || 0))) }) }
  const measure = it => { const { el } = it; it.pos = [el.offsetTop, el.offsetLeft, el.offsetWidth, el.offsetHeight] }
  const place = it => { const [t, l, w, h] = it.pos; for (const p of it.parts) { const s = p.c.style; s.top = t + 'px'; s.left = l + 'px'; s.width = w + 'px'; s.height = h + 'px' } }
  // piece canvases are 1x copies, allocated ahead of time so breaking never stalls a frame
  const prep = it => it.parts.forEach(p => p.cv.forEach((c, i) => { const o = it.src[i]; if (!o) return; const w = Math.max(1, Math.round(o.clientWidth)), h = Math.max(1, Math.round(o.clientHeight)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } c._x = c._x || c.getContext('2d') }))
  const copy = it => it.parts.forEach(p => p.cv.forEach((c, i) => { const o = it.src[i]; if (!o || !o.width || !o.height || !c.width || !c.height || !c._x) return; c._x.clearRect(0, 0, c.width, c.height); c._x.drawImage(o, 0, 0, c.width, c.height) }))
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200))

  // clip a polygon by the half-plane closer to site a than b (for glass shards)
  const half = (P, a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], f = q => (q[0] - mx) * nx + (q[1] - my) * ny, out = []
    P.forEach((q, i) => { const r = P[(i + 1) % P.length], fq = f(q), fr = f(r); if (fq <= 0) out.push(q); if (fq * fr < 0) { const t = fq / (fq - fr); out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]) } }); return out }
  const glass = (sites) => { const cells = sites.map((a, i) => sites.reduce((P, b, j) => i === j ? P : half(P, a, b), [[O, O], [I, O], [I, I], [O, I]])); return { s: cells, k: cells.map(c => [...c, c[0]]) } }
  // iris: wedges around a centre with straight blades
  const iris = (cx, cy, n) => { const ang = Array.from({ length: n }, (_, i) => i / n * Math.PI * 2 + .3), R = 200, ray = a => [[cx, cy], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]]
    return { s: ang.map((a, i) => [[cx, cy], ray(a)[1], ray(ang[(i + 1) % n])[1]]), k: ang.map(ray) } }
  const cen = P => [P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length]
  const cl = v => Math.max(0, Math.min(100, v))

  // 1. recipes: each card's halves swing shut like doors, hinged on their outer edges
  $$('#recipes .rc').forEach((el, i) => { const sh = two('v', 36 + rr() * 12, 54 + rr() * 12, 5)
    add(el, sh, [{ ry: 78, z: -60, x: -20, o: '0% 50%', d: 0 }, { ry: -78, z: -60, x: 20, o: '100% 50%', d: .12 }], i * .06) })
  // 2. developers: the panel is torn across and snaps shut with a little overshoot
  add($('#start .dev'), two('h', 40, 58, 6), [{ y: -90, x: -30, r: -4, e: 'back', d: 0 }, { y: 110, x: 40, r: 3, e: 'back', d: .1 }])
  // 3. live card: glass, shards fly in out of the screen, nearest the corner first
  { const st = Array.from({ length: 8 }, (_, i) => [8 + rr() * 84, 6 + rr() * 88]), g = glass(st)
    add($('.livec .card'), g, g.s.map(P => { const [x, y] = cen(P), dist = Math.hypot(x, y) / 141; return { z: 420, x: (x - 50) * 2.2, y: (y - 50) * 2.2, rx: (rr() - .5) * 60, ry: (rr() - .5) * 60, r: (rr() - .5) * 30, d: dist * .45, e: 'expo' } }), .04) }
  // 4. network: the globe frame closes like a camera iris
  { const ir = iris(50, 50, 6); add($('.globe'), ir, ir.s.map((P, i) => ({ r: -42, s: 1.1, o: '50% 50%', d: (i % 2) * .08, e: 'quart' })), 0, true) }
  // 5. chains: split-flap, strips fall into place top to bottom
  { const n = 6, sh = strips(n, 1); add($('.tbl'), sh, sh.s.map((_, i) => { const t = cl(100 * i / n); return { rx: -100, o: `50% ${t}%`, d: i * .07, e: 'back' } })) }
  // 6. updates: each card is folded on its crack and opens
  $$('.ups a').forEach((el, i) => { const at = 44 + rr() * 6, sh = two('h', at, at + (rr() - .5) * 4, 3)
    add(el, sh, [{ rx: 96, o: `50% ${at + 2}%`, d: 0, e: 'quart' }, { rx: -40, y: 40, o: `50% ${at}%`, d: .1, e: 'quart' }], (i % 2) * .08) })
  // 7. closing band: shards spiral in from depth
  { const r = radial(40, 50, 6); add($('.band'), r, r.a.map((a, i) => ({ x: Math.cos(a) * 180, y: Math.sin(a) * 120, z: 260, r: 40 + i * 8, s: .8, d: i / 6 * .4, e: 'expo' })), 0, true) }

  // positions only change on layout changes, never per frame
  let dirty = true; new ResizeObserver(() => { dirty = true; items.forEach((it, i) => idle(() => prep(it), { timeout: 1500 + i * 100 })) }).observe(document.body); addEventListener('resize', () => dirty = true)
  const EZ = { cubic: t => 1 - (1 - t) ** 3, quart: t => 1 - (1 - t) ** 4, expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t), back: t => { const c = 1.45; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 } }, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  let last = performance.now(), fr = 0
  const tick = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; fr++
    const vh = innerHeight, sc = Math.min(1, innerWidth / 1200)
    // read everything first
    if (dirty) { items.forEach(measure); dirty = false; items.forEach(it => it.vis && place(it)) }
    const tops = items.map(it => it.el.getBoundingClientRect().top)
    // then write
    items.forEach((it, n) => { const raw = Math.max(0, Math.min(1, (vh * .96 - tops[n]) / (vh * .5))), tgt = Math.max(0, Math.min(1, raw * (1 + it.lag * 2) - it.lag * 2))
      if (it.cur < 0) it.cur = tgt; else it.cur += (tgt - it.cur) * (1 - Math.exp(-dt * 7))
      if (Math.abs(tgt - it.cur) < .001) it.cur = tgt
      const broken = it.cur < .999, show = broken && it.cur > .002 && tops[n] < vh + 60 && tops[n] > -it.pos[3] - 60
      // the real element hides while broken; pieces only exist on screen while actually moving
      if (broken !== it.on) { it.on = broken; it.el.style.visibility = broken ? 'hidden' : '' }
      if (show !== it.vis) { it.vis = show; if (show) { place(it); copy(it) } if (it.hold) it.src.forEach(c => c._hold = show); it.parts.forEach(p => p.c.style.display = show ? 'block' : 'none') }
      if (!show) return
      if (!it.hold && it.src.length && fr % 6 === 0) copy(it)
      const ck = (1 - sm(.9, .995, it.cur)).toFixed(3)
      for (const p of it.parts) { const m = p.m, span = 1 - it.maxD, lp = Math.max(0, Math.min(1, (it.cur - (m.d || 0)) / span)), k = 1 - EZ[m.e || 'cubic'](lp), sx = sc
        p.c.style.transform = `perspective(1400px) translate3d(${((m.x || 0) * k * sx).toFixed(2)}px,${((m.y || 0) * k).toFixed(2)}px,${((m.z || 0) * k).toFixed(1)}px) rotateX(${((m.rx || 0) * k).toFixed(2)}deg) rotateY(${((m.ry || 0) * k).toFixed(2)}deg) rotate(${((m.r || 0) * k).toFixed(2)}deg) scale(${(1 + ((m.s || 1) - 1) * k).toFixed(4)})`
        p.c.style.opacity = Math.min(1, lp * 3.5).toFixed(3); p.k.style.opacity = ck } })
    requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
}


// ---------- footer: the wordmark is a window onto live routes; rows drift, scrolling pushes them, the cursor slows them
{
  const c = $('#ftw'), wrap = c.parentElement, CHC = { Base: '#5B8CFF', Solana: '#62E3A2', Ethereum: '#8A92FF', Arbitrum: '#7FB2FF', Optimism: '#FF6F6F', Polygon: '#C99BFF', Avalanche: '#FF8A8A', 'BNB Chain': '#F5DE18' }
  const NM = Object.keys(CHC), TK = ['ETH', 'USDC', 'SOL', 'USDT', 'WBTC']
  let S, rows = [], mask, lay, fillM, ready = false, sd = 5; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  const strip = (lh, fs, bright) => { // one row of routes, drawn once into a tile that repeats seamlessly
    const items = Array.from({ length: 7 }, () => { const a = NM[Math.floor(rr() * NM.length)]; let b = NM[Math.floor(rr() * NM.length)]; if (b === a) b = NM[(NM.indexOf(a) + 2) % NM.length]; return [a, b, (rr() * 40000 + 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ' + TK[Math.floor(rr() * TK.length)], (.3 + rr() * 1.4).toFixed(1) + ' s'] })
    const m = document.createElement('canvas').getContext('2d'); const F = `500 ${fs}px Satoshi, sans-serif`; m.font = F
    const gap = fs * 1.1, bw = fs * 1.7, parts = items.map(([a, b, amt, t]) => { const r1 = `${a} → ${b}`, w1 = m.measureText(r1).width, w2 = m.measureText(amt).width, w3 = m.measureText(t).width; return { a, b, r1, amt, t, w: bw + fs * .5 + w1 + fs * .7 + w2 + fs * .7 + w3 + gap, w1, w2 } })
    const W = Math.ceil(parts.reduce((s, p) => s + p.w, 0)), d = Math.min(2, devicePixelRatio), cv = document.createElement('canvas'); cv.width = W * d; cv.height = Math.ceil(lh * d); const x = cv.getContext('2d'); x.scale(d, d); x.font = F; x.textBaseline = 'middle'
    let px = 0; const y = lh / 2 + fs * .04
    for (const p of parts) { const z = fs * .95, tile = (c, X) => { x.save(); x.beginPath(); x.roundRect(X, y - z / 2, z, z, z * .26); x.clip(); x.drawImage(LOGO[c], X, y - z / 2, z, z); x.restore() }
      if (bright && LOGO[p.a]?.complete) { tile(p.b, px + z * .7); tile(p.a, px) } else { x.fillStyle = '#232322'; x.beginPath(); x.roundRect(px, y - z / 2, z * 1.7, z, z * .26); x.fill() }
      let q = px + bw + fs * .5; x.fillStyle = bright ? '#EEEEEC' : '#252524'; x.fillText(p.r1, q, y); q += p.w1 + fs * .7; x.fillStyle = bright ? '#8C8C88' : '#20201F'; x.fillText(p.amt, q, y); q += p.w2 + fs * .7; x.fillStyle = bright ? '#3DD68C' : '#20201F'; x.fillText(p.t, q, y); px += p.w }
    return { cv, W } }
  const LOGO = Object.fromEntries(NM.map(c => { const im = new Image(); im.src = CHL(c); return [c, im] }))
  const build = async () => { await document.fonts.load('600 200px Satoshi').catch(() => {}); await document.fonts.load('500 16px Satoshi').catch(() => {})
    await Promise.all(Object.values(LOGO).map(im => im.decode().catch(() => {})))
    const w = wrap.clientWidth, o = document.createElement('canvas').getContext('2d'); o.font = '600 100px Satoshi, sans-serif'
    const fsW = w / o.measureText('Nodal').width * 100 * .995, h = Math.round(fsW * .74); c.style.height = h + 'px'; S = setup(c)
    const d = Math.min(2, devicePixelRatio); mask = document.createElement('canvas'); mask.width = w * d; mask.height = h * d; const mx = mask.getContext('2d'); mx.scale(d, d); mx.fillStyle = '#fff'; mx.font = `600 ${fsW}px Satoshi, sans-serif`; mx.textBaseline = 'alphabetic'; mx.fillText('Nodal', (w - mx.measureText('Nodal').width) / 2, h - fsW * .005)
    // a faint fill of the letters so the word holds its shape between words
    fillM = document.createElement('canvas'); fillM.width = mask.width; fillM.height = mask.height; { const f = fillM.getContext('2d'); f.drawImage(mask, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = w < 640 ? '#30302E' : '#242423'; f.fillRect(0, 0, fillM.width, fillM.height) }
    lay = document.createElement('canvas'); lay.width = w * d; lay.height = h * d
    const nar = w < 640, lh = nar ? Math.max(6, Math.round(h / 14)) : Math.max(11, Math.round(h / 24)), fs = Math.max(5, Math.round(lh * .74)); sd = 5; rows = []
    for (let i = 0; i * lh < h; i++) { const b = strip(lh, fs, true); sd -= 1; const k = strip(lh, fs, false); sd += 1; rr()
      rows.push({ y: i * lh, lh, b, k, dir: i % 2 ? 1 : -1, base: 18 + rr() * 40, sp: 1, off: rr() * b.W }) }
    ready = true }
  build(); let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 150) }).observe(wrap)
  const m = track(c); let on = false; new IntersectionObserver(es => on = es[0].isIntersecting, { rootMargin: '60px' }).observe(c)
  let last = performance.now(), lastY = scrollY, push = 0
  const step = now => { requestAnimationFrame(step); const dt = Math.min(.05, (now - last) / 1000); last = now; const sy = scrollY, dy = sy - lastY; lastY = sy
    if (!ready || !on) return
    push += (dy * 6 - push) * (1 - Math.exp(-dt * 6)) // scroll speed pushes the rows, then settles
    const { x, w, h } = S, d = Math.min(2, devicePixelRatio), lx = lay.getContext('2d')
    x.clearRect(0, 0, w, h); lx.setTransform(d, 0, 0, d, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, w, h)
    for (const r of rows) { const near = m.y < -1e3 ? 0 : Math.max(0, 1 - Math.abs(m.y - (r.y + r.lh / 2)) / 70), tgt = 1 - .9 * near; r.sp += (tgt - r.sp) * (1 - Math.exp(-dt * 8))
      if (!_rm) r.off = (r.off + r.dir * (r.base * r.sp + push * (1 - near * .9)) * dt) % r.b.W
      let o = r.off; if (o > 0) o -= r.b.W
      for (let px = o; px < w; px += r.b.W) { x.drawImage(r.k.cv, px, r.y, r.b.W, r.lh); lx.drawImage(r.b.cv, px, r.y, r.b.W, r.lh) } }
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'destination-in'; lx.drawImage(mask, 0, 0)
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(fillM, 0, 0); x.drawImage(lay, 0, 0); x.setTransform(d, 0, 0, d, 0, 0) }
  requestAnimationFrame(step)
}
