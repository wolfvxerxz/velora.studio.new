// Velora Icons: the whole set on one page, search, then colour and size.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
let uid = 0
// every style is split into chunks of CHUNK icons (in ORDER); a chunk is fetched the first time an icon in it is drawn
const POS = new Map(ORDER.map((n, i) => [n, i]))
const chunkOf = (n) => Math.floor((POS.get(n) ?? 0) / CHUNK)
const CH = {}
const load = (st, c) => { const k = `${st}/${c}`; return CH[k] || (CH[k] = fetch(`s/${k}.json?v=2`).then((r) => r.json()).then((j) => (CH[k] = j))) }
const ready = (st, n) => { const d = CH[`${st}/${chunkOf(n)}`]; return d && !d.then ? d : null }
const svg = (n, st) => {
  const d = ready(st || S.style, n); if (!d) return ''
  const k = ++uid, b = d.defs + (d.icons[n] || '')
  return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${b.replace(/(id="|url\(#)([^")]+)/g, `$1$2-${k}`)}</svg>`
}
const ic = (n, st = '') => `<i class="i" data-i="${n}"${st ? ` data-st="${st}"` : ''}></i>`
function paintEl(el) {
  const st = el.dataset.st || S.style, n = el.dataset.i
  if (el.dataset.ps === st) return
  if (ready(st, n)) { el.innerHTML = svg(n, st); el.dataset.ps = st; return }
  load(st, chunkOf(n)).then(() => { if ((el.dataset.st || S.style) === st && el.isConnected) { el.innerHTML = svg(n, st); el.dataset.ps = st } })
}
const paint = (root = document) => $$('.i[data-i]', root).forEach((el) => { if (!el.closest('#grid')) paintEl(el) })
// grid icons are drawn only when they come near the screen
const seen = new Set()
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.add(e.target); paintEl(e.target) } else seen.delete(e.target) }), { rootMargin: '600px 0px' })

const S = Object.assign({ theme: 'dark', size: 24, ink: '', style: 'zero' }, JSON.parse(localStorage.getItem('velora-icons') || '{}'))
const save = () => { localStorage.setItem('velora-icons', JSON.stringify(S)); localStorage.setItem('velora-icons-theme', S.theme) }
const INKS = ['', '#6E8BFF', '#3DD68C', '#FFB224', '#FF8A3D', '#FF5C7A', '#B18CFF']
const HEX = /^#[0-9a-f]{6}$/i
const inkNow = () => S.ink || getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()

function apply() {
  document.documentElement.dataset.theme = S.theme
  $('#theme').innerHTML = ic(S.theme === 'dark' ? 'sun-03' : 'moon-02', 'zero'); paint($('#theme')); $('#theme').setAttribute('aria-label', S.theme === 'dark' ? 'Light mode' : 'Dark mode')
  document.body.style.setProperty('--gs', S.size + 'px')
  document.body.style.setProperty('--inkc', S.ink || 'var(--ink)')
  $('#size').value = S.size; $('#sizev').textContent = S.size + ' px'
  $('#size').style.setProperty('--p', ((S.size - 16) / 48) * 100 + '%')
  const c = inkNow().toUpperCase()
  if (document.activeElement !== $('#hex')) $('#hex').value = c
  $('#hexdot').style.background = c; $('#pick').value = c.length === 7 ? c : '#ededed'
  $$('#ink button').forEach((b) => { const on = b.dataset.k === S.ink; b.classList.toggle('on', on); b.setAttribute('aria-checked', on) })
  $$('#sty button, #dcmp button').forEach((b) => { const on = b.dataset.st === S.style; b.classList.toggle('on', on); b.setAttribute('aria-checked', on) })
}

// gallery: the whole set, the curated icons first; searched by name (and by category for the curated ones)
const CAT = Object.fromEntries(Object.entries(GALLERY).flatMap(([c, ns]) => ns.map((n) => [n, c])))
const ALL = ORDER.map((n) => ({ n, k: `${n.replace(/-/g, ' ')} ${CAT[n] || ''}`.toLowerCase() }))
let q = ''
function grid() {
  const words = q.split(/\s+/).filter(Boolean)
  const list = words.length ? ALL.filter((x) => words.every((w) => x.k.includes(w))) : ALL
  io.disconnect(); seen.clear()
  $('#grid').innerHTML = list.map((x, i) => `<button class="cell${i < 40 ? ' in' : ''}" style="--n:${i}" data-n="${x.n}" aria-label="${x.n}"><span class="card"><span class="card__in">${ic(x.n)}<span class="cp" data-copy="${x.n}" title="Copy SVG">${ic('copy-01', 'zero')}</span></span></span><span class="cap"><span>${x.n}</span></span></button>`).join('')
  $$('#grid .i').forEach((el) => io.observe(el))
  $('#empty').hidden = !!list.length
  if (!list.length) {
    $('#emptyt').textContent = `Nothing called “${q}” yet. Try one of these:`
    $('#sugg').innerHTML = ['folder', 'user', 'chart', 'wallet', 'sun', 'mail'].map((w) => `<button data-w="${w}">${w}</button>`).join('')
  }
  $('#clr').hidden = !q
}
let qt = 0
$('#grid').addEventListener('click', (e) => { const cp = e.target.closest('.cp'); if (cp) { copySvg(cp.dataset.copy); return } const c = e.target.closest('.cell'); if (c) openDrawer(c) })
// copy: the icon as a standalone SVG, in the chosen style, colour and size
async function copySvg(n) {
  const st = S.style
  await load(st, chunkOf(n))
  const d = ready(st, n); if (!d) return
  const col = inkNow()
  const body = (d.defs + (d.icons[n] || '')).replace(/currentColor/g, col)
  const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${S.size}" height="${S.size}" viewBox="0 0 24 24" fill="none">${body}</svg>`
  try { await navigator.clipboard.writeText(out); toast(`Copied ${n}`) } catch { toast('Copy did not work in this browser') }
}
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 1600) }
$('#sugg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setQ(b.dataset.w) })
const input = $('#q')
const setQ = (v) => { input.value = v; q = v.trim().toLowerCase(); grid() }
input.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { q = input.value.trim().toLowerCase(); grid(); scrollTo({ top: Math.min(scrollY, $('#tools').offsetTop) }) }, 90) })
$('#clr').addEventListener('click', () => { setQ(''); input.focus() })

// colour
$('#ink').innerHTML = INKS.map((c) => `<button role="radio" data-k="${c}" style="--c:${c || 'var(--ink)'}" aria-label="${c || 'Default ink'}"></button>`).join('')
$('#ink').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { S.ink = b.dataset.k; save(); apply() } })
const setInk = (v) => { S.ink = v; save(); apply() }
$('#pick').addEventListener('input', (e) => setInk(e.target.value.toUpperCase()))
$('#hex').addEventListener('input', (e) => { let v = e.target.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (HEX.test(v)) setInk(v.toUpperCase()) })
$('#hex').addEventListener('blur', apply)
$('#hex').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur() })

// size
$('#size').addEventListener('input', (e) => { S.size = +e.target.value; save(); apply() })
$('#theme').addEventListener('click', () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); apply() })

addEventListener('keydown', (e) => {
  const typing = e.target.matches('input')
  if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); input.focus(); input.select(); return }
  if (e.key === 'Escape') { if ($('#drawer').classList.contains('open')) closeDrawer(); else if (e.target === input) setQ('') }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return
  const i = +e.key; if (i >= 1 && i <= STYLES.length) setStyle(STYLES[i - 1][0])
})

// style
$('#sty').innerHTML = STYLES.map(([k, l]) => `<button role="radio" data-st="${k}">${l}</button>`).join('')
function setStyle(k) {
  if (!STYLES.some(([x]) => x === k) || k === S.style) return
  S.style = k; save(); apply(); paint(); seen.forEach(paintEl)
}
document.addEventListener('click', (e) => { const b = e.target.closest('#sty button, #dcmp button'); if (b) setStyle(b.dataset.st) })

// detail
// FLIP: when the panel opens or closes the grid re-flows; every visible tile glides from its old spot to its new one
const EASE = 'cubic-bezier(.23, 1, .32, 1)', DUR = 380
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function flip(change) {
  if (calm() || innerWidth <= 900) { change(); return }
  const vh = innerHeight
  const els = $$('.cell, .tools .row, .search').filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > -40 && r.top < vh + 40 })
  const first = new Map(els.map((e) => [e, e.getBoundingClientRect()]))
  change()
  els.forEach((e) => {
    const a = first.get(e), b = e.getBoundingClientRect()
    const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height
    if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .005) return
    const keep = e.classList.contains('cell') ? `scale(${sx})` : `scaleX(${sx})`
    e.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) ${e.classList.contains('cell') ? keep : ''}` }, { transformOrigin: '0 0', transform: 'none' }], { duration: DUR, easing: EASE })
  })
}
function openDrawer(cell) {
  const n = cell.dataset.n
  $$('.cell.on').forEach((x) => x.classList.remove('on')); cell.classList.add('on')
  $('#dbig').innerHTML = ic(n); $('#dname').textContent = n
  $('#dsizes').innerHTML = [16, 20, 24, 32].map((s) => `<div><i class="i" data-i="${n}" style="width:${s}px;height:${s}px"></i><span>${s}</span></div>`).join('')
  $('#dcmp').innerHTML = STYLES.map(([k, l]) => `<button data-st="${k}">${ic(n, k)}<span>${l}</span></button>`).join('')
  paint($('#drawer')); apply()
  const was = $('#drawer').classList.contains('open')
  if (was) { $('.dw').animate([{ opacity: .4, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE }); return }
  $('#drawer').setAttribute('aria-hidden', 'false')
  flip(() => { document.body.classList.add('has-d'); $('#drawer').classList.add('open') })
  setTimeout(() => { const r = cell.getBoundingClientRect(); if (r.top < 140 || r.bottom > innerHeight) cell.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, DUR)
}
function closeDrawer() { if (!$('#drawer').classList.contains('open')) return; flip(() => document.body.classList.remove('has-d')); $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $$('.cell.on').forEach((x) => x.classList.remove('on')) }
$('#dx').addEventListener('click', closeDrawer)
$('#dcopy').addEventListener('click', () => { const c = $('.cell.on'); if (c) copySvg(c.dataset.n) })

Promise.all([load(S.style, 0), load('zero', 0)]).then(() => { grid(); apply(); paint() })
