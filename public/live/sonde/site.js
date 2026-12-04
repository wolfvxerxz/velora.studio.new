// Sonde: icons, drawings and the scroll story.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- icons, drawn from the station model ---------- */
const S = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor"';
const ICONS = {
  clear: `<circle cx="12" cy="12" r="7" ${S}/>`,
  few: `<circle cx="12" cy="12" r="7" ${S}/><path d="M12 5a7 7 0 0 1 7 7h-7z" ${F}/>`,
  half: `<circle cx="12" cy="12" r="7" ${S}/><path d="M12 5a7 7 0 0 1 0 14z" ${F}/>`,
  overcast: `<circle cx="12" cy="12" r="7.75" ${F}/>`,
  rain: `<circle cx="8" cy="9" r="1.9" ${F}/><circle cx="16" cy="9" r="1.9" ${F}/><circle cx="12" cy="16" r="1.9" ${F}/>`,
  drizzle: `<path d="M8.5 7.5a1.9 1.9 0 1 1 0 .01M8.5 9.4c0 2-1 3.2-2.2 3.8" ${S}/><path d="M16 12a1.9 1.9 0 1 1 0 .01M16 13.9c0 2-1 3.2-2.2 3.8" ${S}/>`,
  fog: `<path d="M4 8h16M4 12h16M4 16h16" ${S}/>`,
  frost: `<path d="M12 4v16M5.07 8l13.86 8M5.07 16l13.86-8M10 5.5l2 1.5 2-1.5M10 18.5l2-1.5 2 1.5" ${S}/>`,
  storm: `<path d="M13.5 3.5 7 13h5l-1.5 7.5L17 11h-5z" ${S}/>`,
  barb: `<circle cx="17" cy="17" r="2.5" ${S}/><path d="M15.2 15.2 5 5M5 5l4.2-2.2M7.6 7.6l4.2-2.2" ${S}/>`,
  rising: `<path d="M4 18 11 7h9" ${S}/>`,
  falling: `<path d="M4 6l7 11h9" ${S}/>`,
  leaf: `<path d="M12 3.5c3.6 4.3 6 7.6 6 10.6a6 6 0 0 1-12 0c0-3 2.4-6.3 6-10.6z" ${S}/><path d="M9.2 14.6a2.9 2.9 0 0 0 2.4 2.6" ${S}/>`,
  temp: `<path d="M10 13.8V5.5a2 2 0 0 1 4 0v8.3a4 4 0 1 1-4 0z" ${S}/><circle cx="12" cy="17" r="1.6" ${F}/><path d="M12 15.4V9" ${S}/>`,
  soil: `<path d="M3 8.5h18" ${S}/><path d="M7 12v7M12 12v4M17 12v6" ${S}/><circle cx="7" cy="19.5" r="1" ${F}/><circle cx="12" cy="16.5" r="1" ${F}/><circle cx="17" cy="18.5" r="1" ${F}/>`,
  sun: `<circle cx="12" cy="12" r="3.75" ${S}/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" ${S}/>`,
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const paintIcons = (root = document) => $$('.ic[data-i]', root).forEach(el => { el.innerHTML = icon(el.dataset.i); });
Object.assign(ICONS, HUGE);
paintIcons();

/* ---------- soft closed curves ---------- */
function blob(cx, cy, R, seed, wob = .08, sx = 1.3, n = 160) {
  const h = [1, 2, 3, 5].map((k, i) => [k, Math.sin(seed * 9.1 + i * 2.3) * wob / (i + 1), seed * 3.7 + i]);
  let d = '';
  for (let j = 0; j <= n; j++) {
    const t = j / n * Math.PI * 2;
    let r = R; h.forEach(([k, a, p]) => { r += R * a * Math.sin(k * t + p); });
    d += (j ? 'L' : 'M') + (cx + r * Math.cos(t) * sx).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1);
  }
  return d + 'Z';
}

/* ---------- pressure lines ---------- */

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });
$$('.fc').forEach((el, k) => el.style.setProperty('--k', k));
$$('.r, .fc').forEach(el => io.observe(el));

/* ---------- nav ---------- */
const nav = $('.nav');
const links = $$('.nav__links a');
const secs = links.map(a => $(a.getAttribute('href')));
const spy = scrollSpy($('.nav__links'), links);

/* ---------- the stage: the window settles as you arrive ---------- */
const stage = $('#stage'), app = $('#app');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function frame() {
  const vh = innerHeight, y = scrollY;
  nav.classList.toggle('solid', y > 8);
  let cur = -1;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .45) cur = i; });
  if (vh + y >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
  spy(cur);
  if (!reduce) {
    const r = stage.getBoundingClientRect();
    const t = easeIO(clamp((vh - r.top) / (vh * .75)));
    stage.style.setProperty('--s', (.96 + .04 * t).toFixed(4));
    app.style.setProperty('--y', (48 * (1 - t)).toFixed(1) + 'px');
  }
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { frame(); ticking = false; }); } }, { passive: true });
addEventListener('resize', frame);
frame();

/* ---------- tonight's chart ---------- */
(() => {
  const T = [3.8, 3.1, 2.4, 1.8, 1.2, .6, .1, -.4, -.8, -.6, -.1, .9, 2.6];  // 20:00 → 08:00
  const TOWN = [4.2, 3.8, 3.3, 2.9, 2.5, 2.1, 1.7, 1.4, 1.1, 1, 1.3, 2.1, 3.4];
  const W = 600, H = 190, L = 34, R = 8, top = 14, bot = 22;
  const x = i => L + i * (W - L - R) / (T.length - 1);
  const y = v => top + (5 - v) / 7 * (H - top - bot);        // 5 … −2 °C
  const path = a => a.map((v, i) => {
    if (!i) return `M${x(0)} ${y(v)}`;
    const x0 = x(i - 1), x1 = x(i), m = (x1 - x0) / 2;
    return `C${x0 + m} ${y(a[i - 1])} ${x1 - m} ${y(v)} ${x1} ${y(v)}`;
  }).join('');
  let s = '<defs><clipPath id="below"><rect x="0" y="' + y(0) + '" width="' + W + '" height="' + H + '"/></clipPath></defs>';
  [4, 2, -2].forEach(v => { s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="0" y="${y(v) + 3}">${v > 0 ? v : '−' + -v} °C</text>`; });
  s += `<path class="below" clip-path="url(#below)" d="${path(T)}L${x(T.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/>`;
  s += `<line class="zero" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/><text x="0" y="${y(0) + 3}">0 °C</text>`;
  s += `<path class="ghost" d="${path(TOWN)}" stroke-dasharray="3 3"/>`;
  s += `<text x="${x(12) - 4}" y="${y(TOWN[12]) - 8}" text-anchor="end">Town forecast</text>`;
  s += `<path class="line" id="tline" pathLength="1" d="${path(T)}"/>`;
  s += `<circle class="now" cx="${x(1)}" cy="${y(T[1])}" r="3.5"/>`;
  s += `<text class="tag" x="${x(8)}" y="${y(T[8]) + 16}" text-anchor="middle">−0.8 °C at 04:10</text>`;
  ['20:00', '22:00', '00:00', '02:00', '04:00', '06:00', '08:00'].forEach((t, i) => { s += `<text x="${x(i * 2)}" y="${H - 4}" text-anchor="${i ? i === 6 ? 'end' : 'middle' : 'start'}">${t}</text>`; });
  $('#chart').innerHTML = s;
  const ln = $('#tline');
  if (!reduce) {
    ln.style.strokeDasharray = 1; ln.style.strokeDashoffset = 1;
    setTimeout(() => { ln.style.transition = 'stroke-dashoffset 2.2s cubic-bezier(.65,0,.35,1)'; ln.style.strokeDashoffset = 0; }, 700);
  }
})();

/* ---------- the field map ---------- */
const NOTES = {
  cold: ['temp', '−0.8 °C in the low rows', '1.6 °C on the hilltop, 40 m away'],
  wind: ['barb', '22 km/h through the hedge gap', 'Under 8 km/h behind the hedge'],
  wet: ['leaf', 'East block wet for 9 hours', 'The west block dried by 07:20'],
  sun: ['sun', 'First sun at 07:50 in the low rows', 'Forty minutes after the hilltop'],
};
(() => {
  const W = 720, H = 400;
  let s = '';
  for (let i = 0; i < 9; i++) s += `<path class="contour" d="${blob(140, 330, 50 + i * 62, 3 + i * .3, .07, 1.5)}"/>`;
  for (let k = 0; k < 34; k++) { const x0 = 40 + k * 20; s += `<line class="row" x1="${x0}" y1="40" x2="${x0 - 30}" y2="${H - 30}"/>`; }
  // cold air pocket, low rows bottom-left
  s += '<g class="lyr" data-l="cold">';
  [[.05, 200], [.07, 150], [.09, 108], [.12, 72], [.16, 40]].forEach(([o, R]) => { s += `<path class="cold" style="opacity:${o}" d="${blob(150, 320, R, 1.3 + R / 90, .09, 1.6)}"/>`; });
  s += '</g>';
  // wind arrows, stronger through the gap
  s += '<g class="lyr" data-l="wind">';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const cx = 90 + c * 110, cy = 70 + r * 85, gap = Math.abs(cy - 200) < 60 ? 1 : 0, len = gap ? 34 : 14;
    s += `<path class="arrow" style="opacity:${gap ? 1 : .45}" d="M${cx - len} ${cy - len * .25}L${cx + len} ${cy + len * .25}M${cx + len - 6} ${cy + len * .25 - 4}L${cx + len} ${cy + len * .25}L${cx + len - 5} ${cy + len * .25 + 5}"/>`;
  }
  s += '<rect class="hedge" x="0" y="0" width="8" height="176"/><rect class="hedge" x="0" y="224" width="8" height="176"/>';
  s += '</g>';
  // wet leaves, east block
  s += '<g class="lyr" data-l="wet">';
  [[.06, 170], [.09, 120], [.13, 80], [.18, 44]].forEach(([o, R]) => { s += `<path class="wet" style="opacity:${o}" d="${blob(560, 170, R, 2.1 + R / 70, .1, 1.3)}"/>`; });
  s += '</g>';
  // first sun: the hill's shadow over the low rows
  s += '<g class="lyr" data-l="sun"><defs><linearGradient id="shade" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:var(--shade)" stop-opacity=".24"/><stop offset=".45" style="stop-color:var(--shade)" stop-opacity=".06"/><stop offset=".62" stop-color="#E59A2E" stop-opacity="0"/><stop offset="1" stop-color="#FF9D2E" stop-opacity=".26"/></linearGradient></defs><rect width="720" height="400" fill="url(#shade)"/></g>';
  [[150, 318, 'Low rows'], [600, 96, 'Hilltop'], [540, 210, 'East block']].forEach(([x, y, n], i) => { s += `<g class="stn"><circle class="ping" style="animation-delay:-${(i * .87).toFixed(2)}s" cx="${x}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="5"/><text x="${x + 10}" y="${y + 3.5}">${n}</text></g>`; });
  s += '<text class="lbl" x="40" y="30">Hedge</text><text class="lbl" x="610" y="114">214 m</text><text class="lbl" x="160" y="336">174 m</text>';
  $('#map').innerHTML = s;
})();
const note = $('#mapnote');
const LAYERS = [['cold', 'temp', 'Cold air'], ['wind', 'barb', 'Wind'], ['wet', 'leaf', 'Wet leaves'], ['sun', 'sun', 'First sun']];
let layer = 'cold', mapAuto = null;
function setLayer(l) {
  layer = l;
  $$('#map .lyr').forEach(g => g.classList.toggle('on', g.dataset.l === l));
  note.classList.add('swap');
  setTimeout(() => {
    const [ic, t, s2] = (window.liveNote && window.liveNote(l)) || NOTES[l];
    $('.ic', note).innerHTML = icon(ic); $('.ic', note).dataset.i = ic; $('#mn-t').textContent = t; $('#mn-s').textContent = s2;
    note.classList.toggle('swap', false);
  }, 200);
}
$('#map .lyr[data-l="cold"]').classList.add('on');

/* ---------- the map, one night played back: 18:00 to 08:00 ---------- */
(() => {
  const map = $('#map'), NS = 'http://www.w3.org/2000/svg', win = $('.win--map');
  const mk = (tag, attrs, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.append(e); return e; };
  const layer = l => $(`#map .lyr[data-l="${l}"]`);
  const R = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const H0 = 18, SPAN = 14, LOOP = 20;                     // hours 18 → 08, twenty seconds a night
  const at = (arr, h) => { const x = Math.max(0, Math.min(arr.length - 1.0001, h)), i = Math.floor(x), u = x - i; return arr[i] + (arr[i + 1] - arr[i]) * u; };
  const clock = h => { const m = Math.round(((H0 + h) % 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const deg = v => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} °C`;

  // the night, hour by hour from 18:00
  const T = {
    low:  [8.6, 7.2, 5.9, 4.6, 3.5, 2.5, 1.6, .8, .1, -.5, -.8, -.6, -.2, .9, 3.2],
    hill: [9.0, 8.1, 7.2, 6.4, 5.6, 4.9, 4.2, 3.6, 3.0, 2.5, 2.1, 1.8, 1.6, 2.4, 4.0],
    east: [8.8, 7.6, 6.5, 5.4, 4.4, 3.5, 2.7, 2.0, 1.4, .9, .6, .5, .6, 1.6, 3.6],
  };
  const GAP = [22, 19, 16, 13, 10, 8, 6, 5, 4, 4, 3, 4, 6, 9, 12];
  const FROST = 8 + 1 / 6, SENT = 8 + 1 / 6;                // 02:10
  const DEW = 4, DRY = 13.33;                               // 22:00 → 07:20
  const RISE_HILL = 13 + 1 / 6, RISE_LOW = 13 + 5 / 6;      // 07:10, 07:50

  // station readouts under each name
  const ST = [['low', 150, 318], ['hill', 600, 96], ['east', 540, 210]];
  const vals = {};
  $$('#map .stn').forEach((g, n) => { const [key, x, y] = ST[n]; vals[key] = mk('text', { class: 'val', x: x + 10, y: y + 16 }, g, ''); });
  $$('#map .lbl').forEach(t => { if (/m$/.test(t.textContent)) t.remove(); });

  // ---- cold air ----
  const LOW = [150, 320], cold = layer('cold');
  const zone = mk('g', { class: 'zone' }, cold);
  mk('ellipse', { cx: 168, cy: 316, rx: 132, ry: 78 }, zone);
  mk('text', { x: 168, y: 226, 'text-anchor': 'middle' }, zone, 'Below 0 °C');
  const coldG = mk('g', { class: 'fx fx--cold' }, cold);
  const coldP = Array.from({ length: 56 }, () => ({ el: mk('line', {}, coldG) }));
  const spawnCold = p => { p.x = R(260, 720); p.y = R(40, 380); p.age = 0; p.life = R(4, 7); p.sp = R(26, 46); p.ph = R(0, 6); };
  coldP.forEach(p => { spawnCold(p); p.age = R(0, p.life); });
  const sent = mk('g', { class: 'chip', transform: 'translate(208 262)' }, cold);
  mk('rect', { x: 0, y: 0, width: 156, height: 24, rx: 12 }, sent);
  mk('text', { x: 12, y: 16 }, sent, 'Text sent 02:10 · fans on');
  const pockets = $$('.cold', cold);

  // ---- wind ----
  const windL = layer('wind');
  const gapK = y => Math.exp(-Math.pow((y - 200) / 48, 2));
  const windG = mk('g', { class: 'fx fx--wind' }, windL);
  const windP = Array.from({ length: 60 }, () => ({ el: mk('line', {}, windG) }));
  const spawnWind = (p, any) => { p.y = R(24, 386); p.x = any ? R(-40, 720) : R(-80, -10); p.k = .35 + .65 * gapK(p.y) + R(-.05, .05); p.ph = R(0, 6); };
  windP.forEach(p => spawnWind(p, true));
  const spray = mk('g', { class: 'chip chip--ok', transform: 'translate(28 166)' }, windL);
  mk('rect', { x: 0, y: 0, width: 128, height: 24, rx: 12 }, spray);
  mk('text', { x: 12, y: 16 }, spray, 'Spray window open');

  // ---- wet leaves ----
  const wetL = layer('wet'), wetBlobs = $$('.wet', wetL);
  const wetG = mk('g', { class: 'fx fx--wet' }, wetL);
  const wetP = Array.from({ length: 48 }, () => ({ el: mk('circle', { r: 2 }, wetG) }));
  const spawnWet = p => { p.x = 560 + gauss() * 150; p.y = 170 + gauss() * 110; p.age = 0; p.life = R(1.6, 3.4); p.r = R(1.2, 2.8); };
  wetP.forEach(p => { spawnWet(p); p.age = R(0, p.life); });

  // ---- first sun ----
  const sunL = layer('sun'), shade = $('#shade');
  const night = mk('rect', { class: 'night', width: 720, height: 400 }, sunL);
  sunL.prepend(night);
  const sunG = mk('g', { class: 'fx fx--sun' }, sunL);
  const sunP = Array.from({ length: 34 }, () => ({ el: mk('circle', { r: 2.2 }, sunG) }));
  const spawnSun = p => { p.x = R(380, 720); p.y = R(20, 260); p.age = 0; p.life = R(3, 6); p.vx = R(-6, 6); p.vy = R(-10, -3); };
  sunP.forEach(p => { spawnSun(p); p.age = R(0, p.life); });

  // ---- the time bar ----
  const bar = document.createElement('div');
  bar.className = 'night-bar';
  bar.innerHTML = `<button class="nb__play" aria-label="Pause"><span class="ic" data-i="pause"></span></button><span class="nb__t">18:00</span><div class="nb__track" role="slider" aria-label="Time of night" aria-valuemin="0" aria-valuemax="14" tabindex="0"><i class="nb__fill"></i><i class="nb__ev" title="Text sent 02:10"></i><i class="nb__knob"></i><span class="nb__ticks">${['18', '20', '22', '00', '02', '04', '06', '08'].map(x => `<b>${x}</b>`).join('')}</span></div>`;
  win.append(bar);
  const playBtn = $('.nb__play', bar), tEl = $('.nb__t', bar), track = $('.nb__track', bar), fill = $('.nb__fill', bar), knob = $('.nb__knob', bar);
  $('.nb__ev', bar).style.left = `${FROST / SPAN * 100}%`;
  const paintPlay = () => { $('.ic', playBtn).innerHTML = icon(playing ? 'pause' : 'play'); playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play the night'); };

  let h = 0, playing = !reduce, hold = 0, scrub = false;
  const active = () => $('#map .lyr.on')?.dataset.l;

  // what the note says at this hour
  window.liveNote = l => {
    const lo = at(T.low, h), hi = at(T.hill, h), g = at(GAP, h);
    if (l === 'cold') return h >= SENT ? ['temp', `${deg(lo)} in the low rows`, 'Frost since 02:10. Fans on at 02:30, text sent.'] : ['temp', `${deg(lo)} in the low rows`, `${deg(hi)} on the hilltop, 40 m higher`];
    if (l === 'wind') return ['barb', `${Math.round(g)} km/h through the hedge gap`, g < 10 ? 'Under 10 km/h. Spray window open.' : `${Math.round(g * .35)} km/h behind the hedge. Too windy to spray.`];
    if (l === 'wet') { const w = Math.max(0, Math.min(h, DRY) - DEW); return ['leaf', w ? `East block wet for ${Math.floor(w)} h ${String(Math.round(w % 1 * 60)).padStart(2, '0')} m` : 'Leaves dry for now', w ? 'Dew settled at 22:00. Mildew risk climbs after 6 h.' : 'Dew forecast to settle at 22:00']; }
    return h < RISE_HILL ? ['sun', 'Sun rises on the hilltop at 07:10', 'The low rows wait another forty minutes'] : h < RISE_LOW ? ['sun', 'Sun on the hilltop', 'Low rows still in shade until 07:50'] : ['sun', 'Sun on the low rows', 'Frost lifts. Fans can stop.'];
  };
  const noteT = $('#mn-t'), noteS = $('#mn-s');
  const say = () => { if (note.classList.contains('swap')) return; const r = window.liveNote(active()); if (noteT.textContent !== r[1]) noteT.textContent = r[1]; if (noteS.textContent !== r[2]) noteS.textContent = r[2]; };

  function readouts(l) {
    if (l === 'cold') { vals.low.textContent = deg(at(T.low, h)); vals.hill.textContent = deg(at(T.hill, h)); vals.east.textContent = deg(at(T.east, h)); }
    if (l === 'wind') { const g = at(GAP, h); vals.low.textContent = `${Math.round(g * .45)} km/h`; vals.hill.textContent = `${Math.round(g * 1.2)} km/h`; vals.east.textContent = `${Math.round(g * .6)} km/h`; }
    if (l === 'wet') { const w = Math.max(0, Math.min(h, DRY) - DEW), f = x => x > 0 ? `Wet ${Math.floor(x)} h ${String(Math.round(x % 1 * 60)).padStart(2, '0')} m` : 'Dry'; vals.east.textContent = f(w); vals.low.textContent = f(Math.max(0, w - 1.5)); vals.hill.textContent = f(Math.max(0, w * .25 - .5)); }
    if (l === 'sun') { vals.hill.textContent = h >= RISE_HILL ? 'In sun' : 'Sun 07:10'; vals.low.textContent = h >= RISE_LOW ? 'In sun' : 'Sun 07:50'; vals.east.textContent = h >= 13.5 ? 'In sun' : 'Sun 07:30'; }
  }

  let raf = 0, last = 0, t = 0, seen = false;
  function frame(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt;
    if (playing && !scrub) { if (hold > 0) { hold -= dt; if (hold <= 0) h = 0; } else { h += dt * SPAN / LOOP; if (h >= SPAN) { h = SPAN; hold = 1.6; } } }
    const p = h / SPAN;
    fill.style.transform = `scaleX(${p})`; knob.style.left = `${p * 100}%`;
    const c = clock(h); if (tEl.textContent !== c) tEl.textContent = c;
    track.setAttribute('aria-valuenow', h.toFixed(1)); track.setAttribute('aria-valuetext', c);
    const l = active(); readouts(l); say();

    if (l === 'cold') {
      const lo = at(T.low, h), k = Math.max(0, Math.min(1, (7 - lo) / 8));
      cold.style.setProperty('--k', k.toFixed(3));
      pockets.forEach(e => e.style.setProperty('--grow', (.55 + .45 * k).toFixed(3)));
      zone.classList.toggle('on', lo < 0); sent.classList.toggle('on', h >= SENT && h < 13.9);
      const n = Math.round(coldP.length * (.15 + .85 * k));
      coldP.forEach((q, i) => {
        if (i >= n) { q.el.setAttribute('opacity', 0); return; }
        q.age += dt; if (q.age > q.life) spawnCold(q);
        const dx = LOW[0] - q.x, dy = LOW[1] - q.y, d = Math.hypot(dx, dy) || 1;
        if (d < 30) { spawnCold(q); return; }
        const sw = Math.sin(t * .9 + q.ph) * .35, ux = dx / d, uy = dy / d, sp = q.sp * (.6 + 40 / (d + 40)) * (.5 + k);
        const vx = (ux - uy * sw) * sp, vy = (uy + ux * sw) * sp;
        q.x += vx * dt; q.y += vy * dt;
        q.el.setAttribute('x1', q.x.toFixed(1)); q.el.setAttribute('y1', q.y.toFixed(1));
        q.el.setAttribute('x2', (q.x - vx * .32).toFixed(1)); q.el.setAttribute('y2', (q.y - vy * .32).toFixed(1));
        q.el.setAttribute('opacity', (Math.sin(Math.PI * Math.min(1, q.age / q.life)) * .85).toFixed(2));
      });
    }
    if (l === 'wind') {
      const g = at(GAP, h); spray.classList.toggle('on', g < 10);
      windP.forEach(q => {
        const sp = (40 + g * 14) * q.k;
        q.x += sp * dt; if (q.x > 760) spawnWind(q);
        const y = q.y + Math.sin(q.x / 60 + q.ph) * 3, len = 6 + sp * .1;
        q.el.setAttribute('x1', q.x.toFixed(1)); q.el.setAttribute('y1', y.toFixed(1));
        q.el.setAttribute('x2', (q.x - len).toFixed(1)); q.el.setAttribute('y2', y.toFixed(1));
        q.el.setAttribute('opacity', ((.25 + .6 * gapK(q.y)) * Math.min(1, .25 + g / 14)).toFixed(2));
      });
    }
    if (l === 'wet') {
      const w = Math.max(0, Math.min(h, DRY) - DEW), k = Math.min(1, w / 9), drying = h > DRY ? Math.min(1, (h - DRY) / .6) : 0;
      wetBlobs.forEach(e => e.style.setProperty('--grow', (.35 + .65 * k * (1 - drying)).toFixed(3)));
      wetL.style.setProperty('--k', (k * (1 - drying)).toFixed(3));
      const n = Math.round(wetP.length * k * (1 - drying));
      wetP.forEach((q, i) => {
        if (i >= n) { q.el.setAttribute('opacity', 0); return; }
        q.age += dt; if (q.age > q.life) spawnWet(q);
        const s = Math.sin(Math.PI * q.age / q.life);
        q.el.setAttribute('cx', q.x.toFixed(1)); q.el.setAttribute('cy', q.y.toFixed(1));
        q.el.setAttribute('r', (q.r * (.6 + .4 * s)).toFixed(2)); q.el.setAttribute('opacity', (s * .9).toFixed(2));
      });
    }
    if (l === 'sun') {
      const dawn = Math.max(0, Math.min(1, (h - 11.5) / 1.6)), lit = Math.max(0, Math.min(1, (h - RISE_HILL + .3) / (RISE_LOW - RISE_HILL + .3)));
      night.setAttribute('opacity', (.42 * (1 - dawn)).toFixed(3));
      shade.setAttribute('gradientTransform', `translate(${(-.55 * lit).toFixed(3)} 0)`);
      sunL.style.setProperty('--k', dawn.toFixed(3));
      sunP.forEach(q => {
        q.age += dt; if (q.age > q.life) spawnSun(q);
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.el.setAttribute('cx', q.x.toFixed(1)); q.el.setAttribute('cy', q.y.toFixed(1));
        q.el.setAttribute('opacity', (Math.sin(Math.PI * q.age / q.life) * .9 * dawn).toFixed(2));
      });
    }
    raf = requestAnimationFrame(frame);
  }

  // controls: play, pause, scrub, arrow keys
  playBtn.addEventListener('click', () => { playing = !playing; if (playing && h >= SPAN) { h = 0; hold = 0; } paintPlay(); });
  const seek = e => { const r = track.getBoundingClientRect(); h = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * SPAN; hold = 0; };
  track.addEventListener('pointerdown', e => { scrub = true; track.setPointerCapture(e.pointerId); seek(e); bar.classList.add('scrub'); });
  track.addEventListener('pointermove', e => { if (scrub) seek(e); });
  const up = () => { scrub = false; bar.classList.remove('scrub'); };
  track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { h = Math.max(0, Math.min(SPAN, h + (e.key === 'ArrowRight' ? .5 : -.5))); e.preventDefault(); } });

  if (reduce) { h = 10; playing = false; }
  paintPlay();
  const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? go() : stop(); }).observe(map);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : go());
  frame(performance.now()); cancelAnimationFrame(raf); raf = 0;
})();
const seg = segmented($('.layers'), LAYERS.map(([value, ic, label]) => ({ value, icon: ic, label })), (v, user) => {
  if (user) { clearInterval(mapAuto); mapAuto = 'off'; }
  setLayer(v);
});
new IntersectionObserver(([e]) => {
  if (mapAuto === 'off' || reduce) return;
  clearInterval(mapAuto); mapAuto = null;
  // layers stay put while the night plays; the tabs switch them
}, { threshold: .6 }).observe($('.win--map'));

/* ---------- rail ---------- */
const rail = $('#rail'), prev = $('#prev'), next = $('#next');
const step = () => $('.fc').offsetWidth + 16;
const wall = new Spring(0, SP.WALL, v => { rail.style.transform = Math.abs(v) > .05 ? `translateX(${v}px)` : ''; }, .05);
const nudge = dir => wall.set(0, -dir * 900);
const atStart = () => rail.scrollLeft < 4, atEnd = () => rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4;
prev.onclick = () => atStart() ? nudge(-1) : rail.scrollBy({ left: -step() });
next.onclick = () => atEnd() ? nudge(1) : rail.scrollBy({ left: step() });
const countEl = $('#count span');
let shown = 1;
const ends = () => {
  prev.classList.toggle('dim', atStart()); next.classList.toggle('dim', atEnd());
  const n = atEnd() ? 6 : Math.round(rail.scrollLeft / step()) + 1;
  if (n !== shown) { shown = n; countEl.classList.add('swap'); clearTimeout(countEl.t); countEl.t = setTimeout(() => { countEl.textContent = n; countEl.classList.toggle('swap', false); }, 110); }
};
rail.addEventListener('scroll', ends, { passive: true }); ends();

/* drag with a mouse: grab, fling, settle on a card; the ends stretch and spring back */
(() => {
  let d = null;
  const lean = () => parseFloat((rail.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0;
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    d = { x: e.clientX, s: rail.scrollLeft, lx: e.clientX, lt: performance.now(), v: 0, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved) { if (Math.abs(dx) < 5) return; d.moved = true; rail.classList.add('dragging'); }
    const max = rail.scrollWidth - rail.clientWidth, to = d.s - dx;
    rail.scrollLeft = Math.max(0, Math.min(max, to));
    const over = to < 0 ? -to : to > max ? max - to : 0;
    rail.style.transform = over ? `translateX(${over * .35}px)` : '';
    const now = performance.now(), dt = Math.max(1, now - d.lt);
    d.v = d.v * .6 + (e.clientX - d.lx) / dt * .4; d.lx = e.clientX; d.lt = now;
  });
  const end = () => {
    if (!d) return;
    const { moved, v } = d; d = null;
    if (!moved) return;
    const over = lean();
    if (over) { wall.x = over; wall.v = 0; wall.set(0); }
    rail.classList.remove('dragging');
    const max = rail.scrollWidth - rail.clientWidth, target = rail.scrollLeft - v * 260;
    const i = Math.round(Math.max(0, Math.min(max, target)) / step());
    rail.scrollTo({ left: Math.min(max, i * step()), behavior: 'smooth' });
    const eat = e => { e.preventDefault(); e.stopPropagation(); };
    rail.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => rail.removeEventListener('click', eat, { capture: true }), 0);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  rail.addEventListener('dragstart', e => e.preventDefault());
})();

/* ---------- messages ---------- */
const MSG = [
  ['02:10', 'Frost likely in rows 12 to 18 by 04:10.', 'Start the fans at 02:30. The hilltop stays above zero.', 'Sent to Vuk at 02:10, two hours before it happened.'],
  ['06:45', 'Leaves stayed wet for nine hours in the east block.', 'Mildew risk is high. Spray today if you can.', 'Sent after the dew, when the count was certain.'],
  ['07:30', 'Wind stays under 10 km/h until 13:40.', 'Spray before then. It picks up to 22 km/h by 15:00.', 'Sent at breakfast, with the window to spare.'],
  ['18:05', '6 mm of rain since midnight, 31 % at 10 cm.', 'You can skip tonight’s irrigation.', 'Sent before the pump would have started.'],
  ['05:50', 'Leaves reach 35 °C in the south rows by 13:00.', 'Pick the south rows before noon.', 'Sent before the pickers arrived.'],
  ['16:20', 'A hail cell is 38 km west, moving towards you.', 'Expected at 17:30 if it holds. Close the nets.', 'Sent seventy minutes before the first stone.'],
];
const items = $$('#msglist button'), card = $('#note'), cap = $('#n-cap');
let mi = 0, anim = null, paused = false, started = false;
function showMsg(i) {
  mi = i;
  items.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
  card.classList.add('swap'); cap.classList.add('swap');
  setTimeout(() => {
    const [t, s1, s2, c] = MSG[i];
    $('#n-time').textContent = t; cap.textContent = c;
    const nd = $('#n-do'); nd.textContent = s2; nd.classList.add('wait');
    card.classList.toggle('swap', false); cap.classList.toggle('swap', false);
    streamText($('#n-say'), s1, () => nd.classList.toggle('wait', false));
  }, 260);
  run();
}
function run() {
  if (anim) anim.cancel();
  if (reduce) return;
  const bar = $('.prog', items[mi]);
  anim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 5000, easing: 'linear', fill: 'forwards' });
  if (paused || !started) anim.pause();
  anim.onfinish = () => showMsg((mi + 1) % MSG.length);
}
items.forEach((b, k) => b.addEventListener('click', () => showMsg(k)));
const grid = $('.rest__grid');
grid.addEventListener('pointerenter', () => { paused = true; anim && anim.pause(); });
grid.addEventListener('pointerleave', () => { paused = false; started && anim && anim.play(); });
new IntersectionObserver(([e]) => { started = e.isIntersecting; if (!anim) return; started && !paused ? anim.play() : anim.pause(); }, { threshold: .4 }).observe(grid);
run();

/* ---------- compare symbols ---------- */
const SYM = { y: 'overcast', h: 'half', n: 'clear' };
$$('.tbl [data-v]').forEach(el => { el.insertAdjacentHTML('afterbegin', `<span class="sym">${icon(SYM[el.dataset.v])}</span>`); });

/* ---------- hero: words arrive in reading order ---------- */
textReveal($$('.hero__h, .hero__sub'), 26, 200);

/* ---------- live readings flash when they change ---------- */
(() => {
  const hpa = valueFlash('hpa', 1012.4, 1), air = valueFlash('air', 3.1, 1);
  window.sentFlash = valueFlash('sent', 412, 0);
  if (reduce) return;
  let p = 1012.4, a = 3.1;
  setInterval(() => { p = Math.round((p - .1) * 10) / 10; if (p < 1010.9) p = 1012.4; hpa(p); }, 4800);
  setInterval(() => { a = Math.round((a - .1) * 10) / 10; if (a < 1.9) a = 3.1; air(a); }, 6400);
})();

/* ---------- press depth, reserve ---------- */
$$('.pill, .arrows button').forEach(pressDepth);
loadingButton($('#reserve'), () => new Promise(res => setTimeout(res, 1400)));

/* ---------- hero: alerts arriving, newest on top ---------- */
(() => {
  const ALERTS = [
    ['frost', 'East block', '02:10', 'Frost likely in rows 12 to 18 by 04:10.', 'Start the fans at 02:30.'],
    ['barb', 'Hilltop', '07:30', 'Wind stays under 10 km/h until 13:40.', 'Spray before then.'],
    ['leaf', 'Orchard', '06:45', 'Leaves stayed wet for nine hours.', 'Mildew risk is high today.'],
    ['rain', 'Low rows', '18:05', '6 mm since midnight, soil at 31 %.', 'Skip tonight’s irrigation.'],
    ['storm', 'East block', '16:20', 'A hail cell is 38 km west, moving your way.', 'Close the nets by 17:15.'],
    ['sun', 'South rows', '05:50', 'Leaves reach 35 °C by 13:00.', 'Pick the south rows before noon.'],
  ];
  const stack = $('#stack');
  let n = 0, sent = 412;
  const lay = () => [...stack.children].forEach((el, k) => {
    el.style.setProperty('--k', k);
    if (k > 2) { el.classList.add('gone'); setTimeout(() => el.remove(), 600); }
  });
  function push() {
    const [ic, field, t, say, act] = ALERTS[n++ % ALERTS.length];
    const el = document.createElement('div');
    el.className = 'al new';
    el.innerHTML = `<div class="al__top"><span class="ic" data-i="${ic}"></span><span>${field}</span><time>${t}</time></div><p>${say}</p><p class="muted">${act}</p>`;
    paintIcons(el);
    stack.prepend(el);
    lay();
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('new')));
  }
  push(); push(); push();
  if (reduce) return;
  let timer = null;
  const tick = () => { push(); sent += 1 + Math.floor(Math.random() * 3); window.sentFlash(sent); };
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(tick, 3400);
  }).observe(stack);
})();

/* ---------- readings under the chart: rise in turn, count up, trace the last eight hours ---------- */
(() => {
  const reads = $('.reads');
  onView(reads, () => {
    reads.classList.add('on');
    $$('.cnt', reads).forEach((el, k) => {
      const to = +el.dataset.to, dp = +(el.dataset.d || 0);
      setTimeout(() => new Spring(0, SP.COUNT, v => { el.textContent = v.toFixed(dp); }, .01).set(to), 120 + k * 70);
    });
  }, .6);
})();

/* ---------- light and dark ---------- */
(() => {
  const btn = $('#theme'), root = document.documentElement;
  const paint = () => {
    const dark = root.dataset.theme === 'dark';
    $('.ic', btn).innerHTML = icon(dark ? 'sunny' : 'moon');
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  paint();
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; localStorage.setItem('sonde-theme', next); paint(); };
    if (!document.startViewTransition || reduce) return apply();
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' });
    });
  });
})();
