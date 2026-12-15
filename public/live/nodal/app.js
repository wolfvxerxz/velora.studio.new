import { RM, halftone } from './vis.js'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]

// ---------- data
const CH = { Base: '#5B8CFF', Solana: '#62E3A2', Ethereum: '#8A92FF', Arbitrum: '#7FB2FF', Optimism: '#FF6F6F', Polygon: '#C99BFF', Avalanche: '#FF8A8A', 'BNB Chain': '#F5DE18' }
const TC = { ETH: '#8A92FF', USDC: '#70B8FF', SOL: '#62E3A2', USDT: '#3DD68C', WBTC: '#FF8A3D' }
const PX = { ETH: 3725, USDC: 1, SOL: 196.4, USDT: 1, WBTC: 98120 }
const TOK = [['ETH', 'Base'], ['USDC', 'Solana'], ['SOL', 'Solana'], ['USDC', 'Base'], ['ETH', 'Arbitrum'], ['ETH', 'Ethereum'], ['USDC', 'Ethereum'], ['USDT', 'Polygon'], ['USDC', 'Polygon'], ['WBTC', 'Ethereum'], ['ETH', 'Optimism'], ['USDC', 'Arbitrum']]
const VEN = ['Across', 'Jupiter', 'Uniswap', 'Stargate', 'deBridge', 'Curve', 'Aerodrome', 'Orca', 'Relay']
const RECIPES = [
  ['Bridge', 'Cheapest bridge each block, picked fresh when you sign.', ['USDC', 'Ethereum'], ['USDC', 'Base'], 5000],
  ['Swap', 'Large swaps split across pools so size stops moving your price.', ['ETH', 'Ethereum'], ['USDC', 'Arbitrum'], 250],
  ['Payouts', 'Fund payouts on another chain in one signature.', ['USDC', 'Base'], ['USDC', 'Polygon'], 20000],
  ['Treasury', 'Move treasury between assets and chains, all or nothing.', ['USDC', 'Ethereum'], ['ETH', 'Base'], 120000],
  ['Intents', 'Post an intent and 40 solvers compete for the fill.', ['ETH', 'Base'], ['SOL', 'Solana'], 10],
  ['Checkout', 'Take any token, keep USDC.', ['SOL', 'Solana'], ['USDC', 'Base'], 3],
  ['Rebalance', 'Hold your weights across chains.', ['ETH', 'Arbitrum'], ['USDC', 'Solana'], 40],
  ['Gas top-up', 'Never stuck without gas on the chain you need.', ['USDC', 'Base'], ['ETH', 'Optimism'], 50]]
const fmt = (v, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const dec = t => (t === 'USDC' || t === 'USDT' ? 2 : t === 'WBTC' ? 5 : 4)
const CHN_L = { Base: 'base', Arbitrum: 'arbitrum-one', Optimism: 'optimism', Polygon: 'polygon', Avalanche: 'avalanche', 'BNB Chain': 'binance-smart-chain', Solana: 'solana', Ethereum: 'ethereum' }
const chs = c => `logos/chain/${CHN_L[c]}.svg`
// a coin is the token's own mark with its chain as a small badge; chains alone are rounded tiles
const coin = (t, c) => `<span class="coin"><img src="logos/token/${t}.svg" alt=""><img class="cb" src="${chs(c)}" alt=""></span>`
const chi = c => `<img class="chi" src="${chs(c)}" alt="">`
const pair = (...cs) => `<span class="chp">${cs.map(chi).join('')}</span>`
let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// ---------- state
let A = ['ETH', 'Base'], B = ['USDC', 'Solana'], opts = [], sel = 0, phase = 'idle', prog = 0
const amtEl = $('#amt')

const tokBtn = (el, [t, c]) => { el.innerHTML = `${coin(t, c)}${t} <small>${c}</small><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9l-6 6-6-6"/></svg>` }

function routesFor() {
  const amt = parseFloat(amtEl.value.replace(/,/g, '')) || 0, raw = amt * PX[A[0]] / PX[B[0]]
  const mids = Object.keys(CH).filter(c => c !== A[1] && c !== B[1])
  seed = (A[1].length * 31 + B[1].length * 7 + A[0].length * 13 + B[0].length) || 9
  const mk = (path, fee, t) => { const legs = []; for (let i = 0; i < path.length - 1; i++) legs.push({ f: path[i], t: path[i + 1], v: VEN[Math.floor(rnd() * VEN.length)], s: +(t / (path.length - 1)).toFixed(1) }); return { path, legs, out: raw * (1 - fee) - (path.length - 1) * .6 / PX[B[0]], t } }
  const m1 = mids[Math.floor(rnd() * mids.length)], m2 = mids.filter(x => x !== m1)[Math.floor(rnd() * (mids.length - 1))]
  const same = A[1] === B[1]
  opts = same ? [mk([A[1], A[1]], .0006, .4), mk([A[1], m1, B[1]], .0009, 1.3), mk([A[1], m1, m2, B[1]], .0011, 2)]
    : [mk([A[1], m1, B[1]], .0007, .9), mk([A[1], B[1]], .0011, .7), mk([A[1], m1, m2, B[1]], .0006, 1.8)]
  opts.sort((a, b) => b.out - a.out); sel = 0
  return amt
}

function render() {
  const amt = routesFor(), o = opts[sel]
  tokBtn($('#tA'), A); tokBtn($('#tB'), B)
  $('#usdA').textContent = '$' + fmt(amt * PX[A[0]])
  $('#out').textContent = fmt(Math.max(0, o.out), dec(B[0]))
  $('#bal').textContent = `Balance ${A[0] === 'ETH' ? '3.12' : A[0] === 'SOL' ? '48.6' : A[0] === 'WBTC' ? '0.42' : '25,400.00'} ${A[0]}`
  $('#ops').innerHTML = opts.map((r, i) => `<button class="op${i === sel ? ' on' : ''}" data-i="${i}" role="radio" aria-checked="${i === sel}"><b>${pair(...r.path.filter((c, j) => j === 0 || c !== r.path[j - 1]))}${r.path.filter((c, j) => j === 0 || c !== r.path[j - 1]).join(' → ')}</b><span class="v">${fmt(Math.max(0, r.out), dec(B[0]))}</span><em>${r.legs.length} ${r.legs.length === 1 ? 'leg' : 'legs'} · ${[...new Set(r.legs.map(l => l.v))].join(', ')}</em><em class="s">${r.t.toFixed(1)} s</em></button>`).join('')
  $$('.op').forEach(b => b.onclick = () => { if (phase === 'run') return; sel = +b.dataset.i; $$('.op').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b) }); $('#out').textContent = fmt(Math.max(0, opts[sel].out), dec(B[0])); legs(); reset() })
  legs()
}

function legs() {
  const o = opts[sel]
  $('#mf').textContent = A[1]; $('#mt').textContent = B[1]
  $('.mh span:first-child').lastChild.textContent = ' · ' + A[0]; $('.mh span:last-child').lastChild.textContent = ' · ' + B[0]
  $('#meta').textContent = `${o.legs.length} ${o.legs.length === 1 ? 'leg' : 'legs'} · about ${o.t.toFixed(1)} s`
  const amtIn = parseFloat(amtEl.value.replace(/,/g, '')) || 0
  $('#legs').innerHTML = o.legs.map((l, i) => { const last = i === o.legs.length - 1, val = last ? `${fmt(Math.max(0, o.out), dec(B[0]))} ${B[0]}` : `${fmt(amtIn * PX[A[0]] * (1 - .0004 * (i + 1)), 2)} USDC`
    return `<div class="lg2" data-i="${i}"><span class="n wl">${i + 1}</span><b>${l.f === l.t ? pair(l.f) : pair(l.f, l.t)}${l.f === l.t ? l.f : l.f + ' → ' + l.t}</b><span>${l.v}</span><span>${val}</span><span class="t">${l.s.toFixed(1)} s</span></div>` }).join('')
  // chain labels under the map nodes
  const n = o.path.length; $('#nls').innerHTML = o.path.map((c, i) => { const L = (10 + 80 * i / (n - 1)).toFixed(2); return `<img class="nd" src="${chs(c)}" alt="" style="left:${L}%"><span class="nl" style="left:${L}%;top:calc(58% + 34px)">${c}<em>${i === 0 ? A[0] : i === n - 1 ? B[0] : 'via'}</em></span>` }).join('')
}

// ---------- status line + review / sign / settle
const stl = $('#stl'), stt = $('#stt'), go = $('#go')
const say = (t, cls) => { stt.classList.add('sw'); setTimeout(() => { stt.textContent = t; stl.className = 'pn stl' + (cls ? ' ' + cls : ''); stt.classList.remove('sw') }, 140) }
function reset() { phase = 'idle'; prog = 0; go.textContent = 'Review route'; go.disabled = false; $$('.lg2').forEach(r => r.classList.remove('act', 'ok')); say('Ready when you are') }
go.onclick = () => {
  const o = opts[sel]
  if (phase === 'idle') { phase = 'review'; go.textContent = 'Confirm and sign'; say(`Quote locked for 30 s · at least ${fmt(Math.max(0, o.out) * .995, dec(B[0]))} ${B[0]}`, ''); return }
  if (phase === 'done') { reset(); return }
  if (phase !== 'review') return
  phase = 'run'; go.disabled = true; go.textContent = 'Routing'
  const rows = $$('.lg2'), per = RM ? 0 : 1100, t0 = performance.now()
  const tick = () => { const k = Math.min(o.legs.length, (performance.now() - t0) / per || o.legs.length); prog = k
    const i = Math.min(o.legs.length - 1, Math.floor(k))
    rows.forEach((r, j) => { r.classList.toggle('ok', j < k && j < Math.floor(k) || k >= o.legs.length); r.classList.toggle('act', j === i && k < o.legs.length) })
    if (k < o.legs.length) { const l = o.legs[i], msg = `Leg ${i + 1} of ${o.legs.length} · ${l.f === l.t ? l.f : l.f + ' → ' + l.t} on ${l.v}`; if (stt.textContent !== msg && !stt.classList.contains('sw')) say(msg, 'run'); requestAnimationFrame(tick) }
    else { phase = 'done'; go.disabled = false; go.textContent = 'Route again'; const got = `${fmt(Math.max(0, o.out), dec(B[0]))} ${B[0]}`; say(`Settled in ${o.t.toFixed(1)} s · received ${got} on ${B[1]}`, 'ok'); addAct(true); toast(`Settled · ${got} on ${B[1]}`) } }
  say(`Leg 1 of ${o.legs.length}`, 'run'); requestAnimationFrame(tick)
}

// ---------- inputs
amtEl.addEventListener('input', () => { amtEl.value = amtEl.value.replace(/[^\d.,]/g, ''); render(); reset() })
$('#flip').onclick = () => { if (phase === 'run') return; const out = $('#out').textContent; [A, B] = [B, A]; amtEl.value = out; const f = $('#flip'); f.classList.remove('spin'); void f.offsetWidth; f.classList.add('spin'); render(); reset() }

// token picker: opens under its button, Escape or outside click closes
const pk = $('#pk'); let side = null
const openPk = (btn, s) => { side = s; const r = btn.getBoundingClientRect(); pk.style.top = r.bottom + 8 + 'px'; pk.style.left = Math.max(10, Math.min(innerWidth - 310, r.right - 300)) + 'px'
  $('#pkl').innerHTML = TOK.map(([t, c], i) => `<button role="option" data-i="${i}">${coin(t, c)}<span>${t}</span><small>${c}</small></button>`).join('')
  $$('#pkl button').forEach(b => b.onclick = () => { const v = TOK[+b.dataset.i]; if (side === 'A') { if (v[0] === B[0] && v[1] === B[1]) B = A; A = v } else { if (v[0] === A[0] && v[1] === A[1]) A = B; B = v } closePk(); render(); reset() })
  pk.classList.add('open'); $('#pkl button').focus() }
const closePk = () => { pk.classList.remove('open'); side = null }
$('#tA').onclick = e => { e.stopPropagation(); side === 'A' ? closePk() : openPk(e.currentTarget, 'A') }
$('#tB').onclick = e => { e.stopPropagation(); side === 'B' ? closePk() : openPk(e.currentTarget, 'B') }
document.addEventListener('click', e => { if (side && !pk.contains(e.target)) closePk() })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && side) closePk() })
addEventListener('scroll', () => side && closePk(), { passive: true })

// ---------- route map: the path drawn in dots, a packet travels it
halftone($('#rmap'), (x, w, h, t) => {
  const o = opts[sel]; if (!o) return; const n = o.path.length, P = o.path.map((c, i) => [w * (.1 + .8 * i / (n - 1)), h * .58])
  x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 5
  const seg = i => { const [a, b] = [P[i], P[i + 1]], lift = h * (i % 2 ? .16 : -.2); return [a[0], a[1], a[0] + (b[0] - a[0]) * .35, a[1] + lift, a[0] + (b[0] - a[0]) * .65, b[1] + lift, b[0], b[1]] }
  const bz = (q, u) => { const v = 1 - u; return [v * v * v * q[0] + 3 * v * v * u * q[2] + 3 * v * u * u * q[4] + u * u * u * q[6], v * v * v * q[1] + 3 * v * v * u * q[3] + 3 * v * u * u * q[5] + u * u * u * q[7]] }
  for (let i = 0; i < n - 1; i++) { const q = seg(i); x.globalAlpha = phase === 'run' || phase === 'done' ? (i < Math.floor(prog) || phase === 'done' ? 1 : .55) : .7; x.beginPath(); x.moveTo(q[0], q[1]); x.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); x.stroke() }
  x.globalAlpha = 1
  P.forEach((p, i) => { x.fillStyle = CH[o.path[i]]; x.beginPath(); x.arc(p[0], p[1], 30, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(p[0], p[1], 22, 0, 7); x.fill() }) // a dotted ring in the chain colour around the tile
  // packet: green while routing, a slow white scout when idle
  const k = phase === 'run' ? prog : phase === 'done' ? n - 1 : (t * .004) % (n - 1), i = Math.min(n - 2, Math.floor(k)), q = bz(seg(i), k - i)
  if (phase !== 'done') { x.fillStyle = phase === 'run' ? '#3DD68C' : '#fff'; x.beginPath(); x.arc(q[0], q[1], phase === 'run' ? 14 : 9, 0, 7); x.fill() }
}, { G: 7, anim: true, every: 1 })

// ---------- activity
const ACT = $('#act')
const actRow = (a, b, amt, t, legs, s, run, fresh) => `<tr${fresh ? ' class="new"' : ''}><td>${t}</td><td><span class="rt">${pair(a[1], b[1])}${a[1]} → ${b[1]}</span></td><td>${amt}</td><td>${legs}</td><td>${s}</td><td><span class="ss${run ? ' run' : ''}"><i class="dot"></i>${run ? 'Routing' : 'Settled'}</span></td></tr>`
seed = 4; ACT.innerHTML = Array.from({ length: 12 }, (_, i) => { const a = TOK[Math.floor(rnd() * TOK.length)]; let b = TOK[Math.floor(rnd() * TOK.length)]; if (b[1] === a[1]) b = TOK[(TOK.indexOf(b) + 3) % TOK.length]
  const v = a[0] === 'ETH' ? (rnd() * 8).toFixed(2) : a[0] === 'SOL' ? (rnd() * 300).toFixed(1) : a[0] === 'WBTC' ? (rnd() * .6).toFixed(3) : fmt(rnd() * 40000)
  return actRow(a, b, `${v} ${a[0]}`, `${i * 7 + 2} min ago`, 1 + Math.floor(rnd() * 3), (.3 + rnd() * 1.6).toFixed(1) + ' s', i === 0, false) }).join('')
function addAct() { const o = opts[sel]; ACT.insertAdjacentHTML('afterbegin', actRow(A, B, `${amtEl.value} ${A[0]}`, 'Just now', o.legs.length, o.t.toFixed(1) + ' s', false, true)) }

// ---------- keys
let shown = false; $('#rev').onclick = () => { shown = !shown; $('#key').textContent = shown ? 'nk_live_9b2e71c4d0a85f63e3f9a' : 'nk_live_••••••••••••••••3f9a'; $('#rev').setAttribute('aria-label', shown ? 'Hide key' : 'Show key') }
$('#cpk').onclick = () => { navigator.clipboard?.writeText('nk_live_9b2e71c4d0a85f63e3f9a').catch(() => {}); toast('Key copied') }
$('#tst').onclick = () => toast('Test event delivered · 200 OK in 84 ms')
$('#newk').onclick = () => toast('New key created · shown once in this tab')
let uDone = false
const usage = () => { if (uDone) return; uDone = true; seed = 21; const V = Array.from({ length: 30 }, (_, i) => .25 + .55 * (i / 29) + rnd() * .2)
  halftone($('#uch'), (x, w, h) => { const bw = w / 30; x.fillStyle = '#fff'; V.forEach((v, i) => x.fillRect(i * bw + 2, h * (1 - v), bw - 4, h * v)); x.fillStyle = '#3DD68C'; x.fillRect(29 * bw + 2, h * (1 - V[29]), bw - 4, h * V[29]) }, { G: 5 }) }

// ---------- tabs (hash-linked: #activity, #keys)
const ind = $('#tabs .ind')
const moveInd = b => { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)` }
const show = v => { $$('#tabs button').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); on && moveInd(b) }); $$('.vw').forEach(s => s.hidden = s.dataset.v !== v); if (v === 'keys') usage() }
$$('#tabs button').forEach(b => b.onclick = () => { history.replaceState(null, '', b.dataset.v === 'route' ? location.pathname + location.search : '#' + b.dataset.v); show(b.dataset.v) })
$('#toRoute').onclick = e => { e.preventDefault(); history.replaceState(null, '', location.pathname); show('route') }
addEventListener('resize', () => moveInd($('#tabs button.on')))

// ---------- toast
let tT; function toast(t) { const el = $('#toast'); el.querySelector('span').textContent = t; el.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 2200) }

// ---------- live block
let blk = 21904112; setInterval(() => { blk++; $('#blk').textContent = blk.toLocaleString('en-US') }, 2100)
setInterval(() => { const s = ['4 seconds ago', '12 seconds ago', 'just now']; $('#lu').textContent = s[Math.floor(Math.random() * 3)] }, 5000)

// ---------- boot: recipe from the landing (?r=), or a view from the hash
const r = +new URLSearchParams(location.search).get('r')
if (location.search.includes('r=') && RECIPES[r]) { const [name, desc, a, b, amt] = RECIPES[r]; A = a; B = b; amtEl.value = String(amt); $('#rh').textContent = name; $('#rp').textContent = desc; document.title = name + ' · Nodal console' }
render()
document.fonts.ready.then(() => show(['activity', 'keys'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'route'))
