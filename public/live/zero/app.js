(() => {
const G = window.G;
const $ = s => document.querySelector(s);
const MAIL = 'hello@zero.studio';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- pixel type ---------- */
function paths(text, ox = 0, oy = 0) {
  let d = '', c = '';
  [...text.toUpperCase()].forEach((ch, k) => {
    if (ch === ' ') return;
    const g = G[ch] || G['?'];
    const gw = g[0].length, off = Math.floor((6 - gw) / 2);
    g.forEach((row, j) => {
      let i = 0;
      while (i < row.length) {
        if (row[i] !== '#') { i++; continue; }
        let s = i; while (i < row.length && row[i] === '#') i++;
        const seg = `M${ox + k * 6 + off + s} ${oy + j}h${i - s}v1h${s - i}z`;
        if (ch === '█') c += seg; else d += seg;
      }
    });
  });
  return { d, c };
}
const units = t => Math.max(1, [...t].length * 6 - 1);
function svg(text, p) {
  const w = units(text), { d, c } = paths(text);
  return `<svg width="${w * p}" height="${7 * p}" viewBox="0 0 ${w} 7" aria-hidden="true"><path d="${d}"/>${c ? `<path class="cur" d="${c}"/>` : ''}</svg>`;
}
const tier = () => innerWidth > 1100 ? 0 : innerWidth > 700 ? 1 : 2;
function contentWidth(el) {
  const box = el.closest('.panel,.wrap');
  const cs = getComputedStyle(box);
  return box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
}
function renderPx(el) {
  if (!el.dataset.t) el.dataset.t = el.dataset.char ? '' : el.textContent;
  let t = el.dataset.t, p;
  if (el.dataset.fit) {
    const band = el.parentElement.classList.contains('band') || el.parentElement.classList.contains('mailband');
    const W = contentWidth(el);
    p = Math.floor(W / (units(el.dataset.ft || t) + (band ? 4 : 0)));
    p = Math.max(+el.dataset.min || 1, Math.min(+el.dataset.max || 99, p));
  } else {
    const ps = (el.dataset.p || '3').split(',').map(Number);
    p = ps[Math.min(tier(), ps.length - 1)];
  }
  if (el.dataset.char) {
    const n = Math.floor((contentWidth(el) + p) / (6 * p));
    t = el.dataset.char.repeat(Math.max(1, n));
  }
  el.innerHTML = svg(t, p);
  if (!el.dataset.char) { el.setAttribute('aria-label', el.dataset.t.replace('█', '')); el.setAttribute('role', 'img'); }
  const band = el.closest('.band');
  if (band) band.style.setProperty('--bp', p + 'px');
}
function setPx(el, text) { el.dataset.t = text; renderPx(el); }

/* ---------- wrapped pixel paragraphs ---------- */
function renderPxp(el) {
  if (!el.dataset.t) el.dataset.t = el.textContent.trim().replace(/\s+/g, ' ');
  const p = 2, W = el.clientWidth || el.parentElement.clientWidth;
  const max = Math.max(8, Math.floor((W + p) / (6 * p)));
  const lines = []; let cur = '';
  el.dataset.t.split(' ').forEach(w => {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  const n = lines.length;
  if (n > 1 && !lines[n - 1].includes(' ')) {
    const prev = lines[n - 2].split(' ');
    if (prev.length > 2) { const w = prev.pop(); lines[n - 2] = prev.join(' '); lines[n - 1] = w + ' ' + lines[n - 1]; }
  }
  const LH = 11;
  const d = lines.map((l, i) => paths(l, 0, i * LH).d).join('');
  const w = Math.max(...lines.map(units)), hh = n * LH - 4;
  el.innerHTML = `<span class="sr">${el.dataset.t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span><svg width="${w * p}" height="${hh * p}" viewBox="0 0 ${w} ${hh}" aria-hidden="true"><path d="${d}"/></svg>`;
}
const PXP = '.copy, .opts .desc, .steps p, .tcap p, .lede, .qa p';

/* ---------- motion helpers ---------- */
const NOISE = '01#%/<>=+*?';
const jobs = new WeakMap();
function stop(el) { const j = jobs.get(el); if (j) cancelAnimationFrame(j); }
// glyphs resolve left to right through noise; width stays put because the scale is fitted to data-ft
function scramble(el, to, dur = 650, delay = 0) {
  stop(el);
  if (reduce) return setPx(el, to);
  const a = [...to], n = a.length;
  let t0 = null, last = 0;
  const step = now => {
    if (t0 === null) t0 = now + delay;
    const p = (now - t0) / dur;
    if (p < 0) { if (!last) { last = 1; setPx(el, a.map(ch => ch === ' ' ? ' ' : NOISE[(Math.random() * NOISE.length) | 0]).join('')); } jobs.set(el, requestAnimationFrame(step)); return; }
    if (p >= 1) { setPx(el, to); jobs.delete(el); return; }
    if (now - last > 45) {
      last = now;
      let s = '';
      for (let i = 0; i < n; i++) {
        const ch = a[i];
        if (ch === ' ' || p > .25 + .75 * (i / n)) s += ch;
        else s += NOISE[(Math.random() * NOISE.length) | 0];
      }
      setPx(el, s);
    }
    jobs.set(el, requestAnimationFrame(step));
  };
  jobs.set(el, requestAnimationFrame(step));
}
// characters appear one at a time behind a block cursor
function typeOn(el, to, cps = 55, done) {
  stop(el);
  if (reduce) { setPx(el, to); return done && done(); }
  const a = [...to];
  let t0 = null, shown = -1;
  const step = now => {
    if (t0 === null) t0 = now;
    const k = Math.min(a.length, Math.floor((now - t0) / 1000 * cps));
    if (k !== shown) { shown = k; setPx(el, a.slice(0, k).join('') + (k < a.length ? '█' : '')); }
    if (k < a.length) jobs.set(el, requestAnimationFrame(step)); else { jobs.delete(el); done && done(); }
  };
  jobs.set(el, requestAnimationFrame(step));
}
const renderAll = () => { document.querySelectorAll('.px').forEach(renderPx); document.querySelectorAll('.pxp').forEach(renderPxp); };

/* ---------- files panel ---------- */
const FILES = [
  { n: '/services', v: '<DIR>', d: '8 SERVICES', go: '#services' },
  { n: '/readme', v: '<DIR>', d: 'HOW WE WORK', go: '#readme' },
  { n: '/process', v: '<DIR>', d: '4 STEPS TO V1.0', go: '#process' },
  { n: '/posts', v: '<DIR>', d: 'FROM OUR FEED', go: '#posts' },
  { n: '/faq', v: '<DIR>', d: 'QUESTIONS, ANSWERED', go: '#faq' },
  { n: '/contact', v: '<DIR>', d: MAIL, go: '#contact' },
  { n: 'spec.md', v: '0.0', d: 'A FEW LINES ON WHAT AND WHY' },
  { n: 'repo.git', v: '0.1', d: 'FIRST COMMIT' },
  { n: 'api.ts', v: '0.5', d: 'THE BACKEND' },
  { n: 'beta.app', v: '0.9', d: 'IN FRONT OF REAL USERS' },
  { n: 'ship.app', v: '1.0', d: 'LIVE' },
];
const rows = $('#rows'), mini = $('#mini');
let sel = 0;
FILES.forEach((f, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<span class="px" data-p="2,2,2">${f.n}</span><span class="px" data-p="2,2,2"></span>`;
  li.lastChild.textContent = f.v; li.firstChild.textContent = f.n;
  li.addEventListener('mouseenter', () => select(i));
  li.addEventListener('click', () => { select(i); open(i); });
  rows.appendChild(li);
});
function select(i) {
  sel = (i + FILES.length) % FILES.length;
  [...rows.children].forEach((li, k) => li.classList.toggle('on', k === sel));
  setPx(mini, FILES[sel].d);
}
function open(i) {
  const f = FILES[i];
  if (f.go) return go(f.go);
  print('cat ' + f.n, [f.d]);
}
const go = h => document.querySelector(h).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
$('#files').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { select(sel + 1); e.preventDefault(); }
  if (e.key === 'ArrowUp') { select(sel - 1); e.preventDefault(); }
  if (e.key === 'Enter') open(sel);
});

/* ---------- terminal ---------- */
const log = $('#log'), cmd = $('#cmd'), typed = $('#typed');
function line(text, cls = '') {
  const s = document.createElement('span');
  s.className = 'px ' + cls; s.dataset.p = '2,2,2'; s.textContent = text;
  return s;
}
function print(input, out) {
  const box = document.createElement('div');
  box.className = 'entry';
  if (input !== null) box.appendChild(line('$ ' + input));
  out.forEach(o => box.appendChild(line(o, input !== null ? 'out' : '')));
  log.appendChild(box);
  while (log.children.length > 3) log.firstChild.remove();
  log.querySelectorAll('.px').forEach(renderPx);
  log.style.display = 'flex';
}
const ghost = $('#ghost');
function drawTyped() { setPx(typed, (cmd.value || '') + '█'); ghost.hidden = !!cmd.value; }
const CMDS = {
  help: () => ['SERVICES  README  PROCESS', 'POSTS  FAQ  CONTACT', 'COPY  MAIL  THEME  CLEAR'],
  ls: () => { const n = FILES.slice(1).map(f => f.n), o = []; for (let i = 0; i < n.length; i += 3) o.push(n.slice(i, i + 3).join('  ')); return o; },
  services: () => (go('#services'), ['OPENING /SERVICES']),
  process: () => (go('#process'), ['OPENING /PROCESS']),
  readme: () => (go('#readme'), ['OPENING /README']),
  posts: () => (go('#posts'), ['OPENING /POSTS']),
  faq: () => (go('#faq'), ['OPENING /FAQ']),
  man: () => (go('#faq'), ['OPENING MAN ZERO']),
  contact: () => (go('#contact'), ['OPENING /CONTACT']),
  copy: () => (copyMail(), ['COPIED ' + MAIL]),
  mail: () => (location.href = 'mailto:' + MAIL + '?subject=Brief', ['OPENING MAIL']),
  theme: () => (theme(), ['THEME SWITCHED']),
  whoami: () => ['VUK'],
  pwd: () => ['~/ZERO'],
  clear: () => (log.innerHTML = '', null),
};
function run(raw) {
  const v = raw.trim(); if (!v) return;
  const [c, ...rest] = v.toLowerCase().split(/\s+/);
  let out;
  if (c === 'cat' || c === 'open') {
    const f = FILES.find(f => f.n.replace('/', '') === (rest[0] || '').replace('/', ''));
    out = f ? (f.go ? (go(f.go), ['OPENING ' + f.n]) : [f.d]) : ['NO SUCH FILE: ' + (rest[0] || '')];
  } else if (c === 'sudo') out = ['NICE TRY. SEND A BRIEF FIRST.'];
  else if (CMDS[c]) out = CMDS[c]();
  else out = ['NOT FOUND: ' + c.slice(0, 14), 'TYPE HELP'];
  if (out) print(v, out);
}
cmd.addEventListener('input', () => { cmd.value = cmd.value.replace(/[^\x20-\x7e]/g, '').slice(0, 28); drawTyped(); });
cmd.addEventListener('keydown', e => { if (e.key === 'Enter') { run(cmd.value); cmd.value = ''; drawTyped(); } });

/* ---------- f-keys ---------- */
const toast = $('#toast');
let tt;
function say(t) { setPx(toast, t); toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1600); }
function copyMail() { navigator.clipboard?.writeText(MAIL).then(() => say('COPIED ' + MAIL), () => say(MAIL)); }
function theme() { document.documentElement.classList.toggle('inv'); }
const KEYS = {
  1: () => print('help', CMDS.help()),
  2: copyMail,
  3: () => (location.href = 'mailto:' + MAIL + '?subject=Brief'),
  9: theme,
  10: () => go('#top'),
};
$('#fkeys').addEventListener('click', e => { const b = e.target.closest('button'); if (b && KEYS[b.dataset.k]) KEYS[b.dataset.k](); });
const mailPx = $('#copymail .px');
let mt;
$('#copymail').addEventListener('click', () => {
  copyMail();
  clearTimeout(mt);
  scramble(mailPx, 'COPIED. SAY HI.█', 420);
  mt = setTimeout(() => scramble(mailPx, 'HELLO@ZERO.STUDIO█', 520), 1600);
});

/* ---------- services (sconfig) ---------- */
const OPTS = [
  ['WEB APPS', 'ENABLED', 'Fast, accessible web apps, front end to back end.'],
  ['IOS APPS', 'ENABLED', 'Native SwiftUI apps, all the way to the App Store.'],
  ['BACKEND & APIS', 'ENABLED', 'APIs, databases and auth that hold up under load.'],
  ['PROTOTYPES', 'ENABLED', 'Working builds you can put in front of people.'],
  ['LAUNCH SITES', 'ENABLED', 'Landing pages, built, fast and live.'],
  ['INFRA & DEVOPS', 'ENABLED', 'Deploys, monitoring and CI, set up once and kept quiet.'],
  ['RETAINERS', 'MANUAL', 'Ongoing development after v1.0, when you need it.'],
  ['LONG MEETINGS', 'DISABLED', 'Short calls and written notes. More time for the work.'],
];
const opts = $('#opts');
OPTS.forEach(([a, b, c], i) => {
  const li = document.createElement('li');
  if (i === 4 || i === 6) li.classList.add('gap');
  li.innerHTML = `<span class="px" data-p="2,2,2">${i + 1}) ${a}:</span><span class="px st" data-p="2,2,2">${b}</span><span class="desc">${c}</span>`;
  li.addEventListener('click', () => choose(i));
  opts.appendChild(li);
});
function choose(i) {
  [...opts.children].forEach((li, k) => li.classList.toggle('on', k === i));
}
function probe() {
  const ins = $('#inspect');
  const lis = [...opts.children];
  if (reduce) { lis.forEach(li => li.classList.add('in')); setPx(ins, 'INSPECTING STUDIO... DONE'); return; }
  let dots = 0;
  const di = setInterval(() => { dots = (dots + 1) % 4; setPx(ins, 'INSPECTING STUDIO' + '.'.repeat(dots)); }, 180);
  lis.forEach((li, i) => {
    const val = li.querySelector('.st');
    setTimeout(() => { setPx(val, '......'); li.classList.add('in'); }, 150 + i * 110);
    setTimeout(() => scramble(val, OPTS[i][1], 380), 520 + i * 110);
  });
  setTimeout(() => { clearInterval(di); setPx(ins, 'INSPECTING STUDIO... DONE'); }, 520 + lis.length * 110 + 380);
}

/* ---------- process ladder ---------- */
const ladder = $('#ladder');
let cells = [];
function buildLadder() {
  const W = ladder.clientWidth;
  const narrow = W < 700;
  const cols = narrow ? 6 : 11, chars = narrow ? 4 : 6, R = narrow ? 12 : 16;
  const cw = chars * 6 - 1, gap = narrow ? 6 : 9;
  const vw = cols * (cw + gap) - gap, vh = R * 10 + 14;
  const p = Math.max(1, Math.min(2, Math.floor(W / vw)));
  let html = '';
  for (let k = 0; k < cols; k++) {
    const x = k * (cw + gap), fill = Math.round(k / (cols - 1) * R);
    for (let r = 0; r < R; r++) {
      const on = r >= R - fill;
      const s = on ? ((r + k) % 2 ? '010101' : '101010').slice(0, chars) : '·'.repeat(chars);
      const { d } = paths(s, x, r * 10);
      html += `<path class="o" data-on="${on ? 1 : 0}" data-r="${R - r}" data-k="${k}" d="${d}"/>`;
    }
    const v = (k / (cols - 1)).toFixed(1);
    html += `<path class="lb" d="${paths('V' + v, x, R * 10 + 7).d}"/>`;
  }
  ladder.innerHTML = `<svg width="${vw * p}" height="${vh * p}" viewBox="0 0 ${vw} ${vh}" style="width:${vw * p}px">${html}</svg>`;
  cells = [...ladder.querySelectorAll('path[data-on="1"]')];
  if (ladder.dataset.done || reduce) cells.forEach(c => c.setAttribute('class', 'i'));
}
function growLadder() {
  if (ladder.dataset.done) return;
  ladder.dataset.done = 1;
  cells.forEach(c => setTimeout(() => c.setAttribute('class', 'i'), (+c.dataset.k * 70) + (+c.dataset.r * 35)));
}

/* ---------- reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  if (e.target === opts) probe();
  if (e.target.matches('h2')) { const px = e.target.querySelector('.px'); scramble(px, px.dataset.ft, 800); }
  if (e.target === ladder) growLadder();
  if (e.target.classList.contains('tile')) e.target.classList.add('in');
  if (e.target === board) startBoard();
  io.unobserve(e.target);
}), { rootMargin: '0px 0px -15% 0px' });

/* ---------- global keys ---------- */
const inView = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight * .7 && r.bottom > innerHeight * .3; };
addEventListener('keydown', e => {
  const fk = /^F(\d+)$/.exec(e.key);
  if (fk && KEYS[fk[1]] && fk[1] !== '5' && palette.hidden) { e.preventDefault(); KEYS[fk[1]](); return; }
  if (!palette.hidden || document.activeElement === cmd || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[1-8]$/.test(e.key) && inView($('#services'))) { choose(+e.key - 1); return; }
  if (inView($('.hero')) && document.activeElement !== $('#files')) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { $('#files').focus(); select(sel + (e.key === 'ArrowDown' ? 1 : -1)); e.preventDefault(); }
    else if (e.key.length === 1 && /[a-z]/i.test(e.key)) cmd.focus();
  }
});

/* ---------- clock ---------- */
function tick() { const d = new Date(); setPx($('#clock'), String(d.getHours()).padStart(2, '0') + (reduce || d.getSeconds() % 2 ? ':' : ' ') + String(d.getMinutes()).padStart(2, '0')); }

/* ---------- nav hover ---------- */
document.querySelectorAll('.menu a').forEach(a => {
  const px = a.querySelector('.px');
  a.addEventListener('mouseenter', () => scramble(px, px.dataset.ft, 300));
});

/* ---------- magnetic zero ---------- */
const mark = $('.bgmark'), lead = $('.lead');
let cellsZ = [];
(function buildMark() {
  const d = mark.querySelector('path').getAttribute('d');
  const pts = [...d.matchAll(/M(\d+) (\d+)/g)].map(m => [+m[1], +m[2]]);
  mark.innerHTML = pts.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('');
  cellsZ = [...mark.children].map((r, i) => ({ r, x: pts[i][0] + .5, y: pts[i][1] + .5 }));
})();
let mf = 0, mp = null;
function pushMark() {
  mf = 0;
  cellsZ.forEach(c => {
    let tx = 0, ty = 0;
    if (mp) {
      const dx = c.x - mp.x, dy = c.y - mp.y, dist = Math.hypot(dx, dy), R = 2.6;
      if (dist < R) {
        const f = (1 - dist / R) * 1.1 / (dist || 1);
        tx = Math.round(dx * f * 4) / 4; ty = Math.round(dy * f * 4) / 4;
      }
    }
    c.r.style.transform = tx || ty ? `translate(${tx}px,${ty}px)` : '';
  });
}
if (!reduce && matchMedia('(hover:hover)').matches) {
  lead.addEventListener('pointermove', e => {
    const m = mark.getScreenCTM(); if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    mp = { x: pt.x, y: pt.y };
    if (!mf) mf = requestAnimationFrame(pushMark);
  });
  lead.addEventListener('pointerleave', () => { mp = null; if (!mf) mf = requestAnimationFrame(pushMark); });
}

/* ---------- active step ---------- */
const steps = [...document.querySelectorAll('.steps li')];
steps.forEach(li => { const px = li.querySelector('.px'); li.dataset.base = px.dataset.t || px.textContent.replace('█', ''); });
let activeStep = -1;
function markStep() {
  const mid = innerHeight * .55;
  let k = 0;
  steps.forEach((li, i) => { if (li.getBoundingClientRect().top < mid) k = i; });
  if (k === activeStep) return;
  activeStep = k;
  steps.forEach((li, i) => {
    const band = li.querySelector('.band'), px = band.querySelector('.px');
    band.classList.toggle('sel', i === k); band.classList.toggle('dim', i !== k);
    li.classList.toggle('on', i === k);
    setPx(px, li.dataset.base + (i === k ? '█' : ''));
  });
}
let sf = 0;
addEventListener('scroll', () => { if (!sf) sf = requestAnimationFrame(() => { sf = 0; markStep(); }); }, { passive: true });

/* ---------- intro ---------- */
function intro(welcome) {
  const lines = [...document.querySelectorAll('.head .px')];
  [...rows.children].forEach((li, i) => setTimeout(() => li.classList.add('in'), reduce ? 0 : 80 + i * 45));
  if (reduce) return;
  lines.forEach((el, i) => scramble(el, el.dataset.ft, 900, 150 + i * 260));
}

/* ---------- command palette ---------- */
const PAL = [
  ['GO TO SERVICES', () => go('#services')],
  ['GO TO README', () => go('#readme')],
  ['GO TO PROCESS', () => go('#process')],
  ['GO TO POSTS', () => go('#posts')],
  ['GO TO FAQ', () => go('#faq')],
  ['GO TO CONTACT', () => go('#contact')],
  ['COPY EMAIL', copyMail],
  ['EMAIL US', () => (location.href = 'mailto:' + MAIL + '?subject=Brief')],
  ['SWITCH THEME', theme],
  ['BACK TO TOP', () => go('#top')],
];
const palette = $('#palette'), plist = $('#plist'), pcmd = $('#pcmd'), ptyped = $('#ptyped'), pghost = $('#pghost');
PAL.forEach(([t], i) => {
  const li = document.createElement('li');
  li.innerHTML = `<span class="px" data-p="2,2,2"></span>`;
  li.firstChild.textContent = t;
  li.addEventListener('mouseenter', () => pmark(i));
  li.addEventListener('click', () => prun(i));
  plist.appendChild(li);
});
let psel = 0, lastFocus = null;
const pvisible = () => [...plist.children].filter(li => !li.hidden);
function pmark(i) { psel = i; [...plist.children].forEach((li, k) => li.classList.toggle('on', k === i)); }
function pfilter() {
  const q = pcmd.value.trim().toUpperCase();
  [...plist.children].forEach((li, k) => { li.hidden = !!q && !PAL[k][0].includes(q); });
  const v = pvisible(); pmark(v.length ? [...plist.children].indexOf(v[0]) : -1);
  setPx(ptyped, pcmd.value.toUpperCase() + '█'); pghost.hidden = !!pcmd.value;
}
function popen() {
  lastFocus = document.activeElement;
  palette.hidden = false; pcmd.value = ''; pfilter();
  requestAnimationFrame(() => palette.classList.add('on'));
  pcmd.focus();
}
function pclose() { palette.classList.remove('on'); palette.hidden = true; lastFocus && lastFocus.focus && lastFocus.focus(); }
function prun(i) { if (i < 0) return; pclose(); PAL[i][1](); }
pcmd.addEventListener('input', () => { pcmd.value = pcmd.value.replace(/[^\x20-\x7e]/g, '').slice(0, 24); pfilter(); });
pcmd.addEventListener('keydown', e => {
  const v = pvisible().map(li => [...plist.children].indexOf(li)), at = v.indexOf(psel);
  if (e.key === 'ArrowDown') { e.preventDefault(); if (v.length) pmark(v[(at + 1) % v.length]); }
  if (e.key === 'ArrowUp') { e.preventDefault(); if (v.length) pmark(v[(at - 1 + v.length) % v.length]); }
  if (e.key === 'Enter') { e.preventDefault(); prun(psel); }
  if (e.key === 'Escape') { e.preventDefault(); pclose(); }
});
palette.addEventListener('click', e => { if (e.target === palette) pclose(); });
$('#kbtn').addEventListener('click', popen);
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.hidden ? popen() : pclose(); }
}, true);

/* ---------- posts rail ---------- */
const rail = $('#rail');
document.querySelectorAll('.arrows button').forEach(b => b.addEventListener('click', () => {
  const card = rail.querySelector('.post');
  rail.scrollBy({ left: +b.dataset.dir * (card.offsetWidth + 16), behavior: reduce ? 'auto' : 'smooth' });
}));
let drag = null;
rail.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') return;
  drag = { x: e.clientX, l: rail.scrollLeft, moved: false };
  rail.setPointerCapture(e.pointerId); rail.classList.add('drag');
});
rail.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 3) drag.moved = true;
  rail.scrollLeft = drag.l - dx;
});
const endDrag = () => { drag = null; rail.classList.remove('drag'); };
rail.addEventListener('pointerup', endDrag); rail.addEventListener('pointercancel', endDrag);
rail.addEventListener('dragstart', e => e.preventDefault());

/* ---------- faq ---------- */
document.querySelectorAll('.qa').forEach(d => d.addEventListener('toggle', () => { setPx(d.querySelector('.tog'), d.open ? '-' : '+'); if (d.open) renderPxp(d.querySelector('p')); }));

/* ---------- readme board ---------- */
const board = $('.board');
document.querySelectorAll('.tile').forEach((c, i) => c.style.setProperty('--d', i * 80 + 'ms'));
// pixel zero drawn in 0/1 digits; on-cells flicker between 0 and 1
const ZMAP = ['..####..', '.######.', '###..###', '##....##', '##....##', '##....##', '##....##', '###..###', '.######.', '..####..'];
const mtx = $('#mtx');
let mcells = ZMAP.map(r => [...r].map(c => (c === '#' ? (Math.random() < .5 ? '0' : '1') : '·')));
function drawMtx() {
  const p = tier() === 2 ? 2 : 3;
  let on = '', off = '';
  mcells.forEach((row, j) => {
    const line = row.join(' ');
    const onL = line.replace(/·/g, ' '), offL = line.replace(/[01]/g, ' ');
    on += paths(onL, 0, j * 10).d; off += paths(offL, 0, j * 10).d;
  });
  const w = units(mcells[0].join(' ')), hh = ZMAP.length * 10 - 3;
  mtx.innerHTML = `<svg width="${w * p}" height="${hh * p}" viewBox="0 0 ${w} ${hh}"><path class="off" d="${off}"/><path d="${on}"/></svg>`;
}
const cyc = [...document.querySelectorAll('#cyc li')];
let ci = 0;
function stepCyc() { cyc.forEach((li, k) => li.classList.toggle('on', k === ci)); ci = (ci + 1) % cyc.length; }
const blocks = $('#blocks'), ldt = $('#ldt');
blocks.innerHTML = '<i></i>'.repeat(10);
let pct = 0, hold = 0;
function stepLoad() {
  if (hold) { hold--; if (!hold) pct = 0; }
  else { pct = Math.min(100, pct + 2 + Math.round(Math.random() * 6)); if (pct === 100) hold = 14; }
  setPx(ldt, pct === 100 ? 'SHIPPED V1.0' : 'BUILDING ' + pct + '%');
  [...blocks.children].forEach((b, k) => b.classList.toggle('on', k < Math.round(pct / 10)));
}
let boardOn = false;
function startBoard() {
  if (boardOn) return; boardOn = true;
  drawMtx(); stepCyc(); stepLoad();
  if (reduce) { pct = 50; setPx(ldt, 'BUILDING 50%'); [...blocks.children].forEach((b, k) => b.classList.toggle('on', k < 5)); return; }
  setInterval(() => {
    for (let n = 0; n < 4; n++) {
      const j = (Math.random() * ZMAP.length) | 0, i = (Math.random() * 8) | 0;
      if (mcells[j][i] !== '·') mcells[j][i] = mcells[j][i] === '0' ? '1' : '0';
    }
    drawMtx();
  }, 140);
  setInterval(stepCyc, 1400);
  setInterval(stepLoad, 160);
}

/* ---------- boot ---------- */
function boot() {
  document.querySelectorAll('.px[data-fit]').forEach(el => { el.dataset.ft = el.dataset.t || el.textContent; });
  document.querySelectorAll('.menu .px, h2 .px').forEach(el => { el.dataset.ft = el.textContent; });
  if (tier() === 2) { ghost.textContent = 'TYPE HELP'; mini.textContent = 'TAP A FOLDER TO OPEN IT'; }
  document.querySelectorAll('.tcap h3 > .px').forEach(el => el.classList.replace('px', 'pxp'));
  document.querySelectorAll(PXP).forEach(el => el.classList.add('pxp'));
  renderAll();
  rows.firstChild.classList.add("on"); drawTyped(); tick(); setInterval(tick, 1000);
  intro(tier() < 2 ? ['ZERO STUDIO V1.0. TYPE HELP, OR USE THE ARROW KEYS.'] : ['ZERO STUDIO V1.0.', 'TYPE HELP TO START.']);
  buildLadder(); markStep();
  io.observe(opts); io.observe(ladder); io.observe(board);
  document.querySelectorAll('.tile').forEach(c => io.observe(c));
  drawMtx(); stepCyc();
  document.querySelectorAll('.shead h2').forEach(h => io.observe(h));
}
let rt;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { renderAll(); buildLadder(); drawMtx(); }, 120); });
document.fonts.ready.then(boot);
})();
