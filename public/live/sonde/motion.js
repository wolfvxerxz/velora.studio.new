// Sonde motion. Behaviours ported to plain JS from interior.dev (MIT, by Ozzy),
// keeping its spring values; restyled in Sonde's monochrome.
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SP = {
  CELL: { stiffness: 520, damping: 34, mass: .45 },
  CROSSFADE: { stiffness: 260, damping: 34, mass: .8 },
  GROW: { stiffness: 320, damping: 30, mass: .8 },
  ROLL: { stiffness: 460, damping: 32, mass: .55 },
  POP: { stiffness: 640, damping: 22, mass: .7 },
  SWEEP: { stiffness: 140, damping: 16, mass: 1 },
  COUNT: { stiffness: 120, damping: 24, mass: 1 },
  WALL: { stiffness: 700, damping: 30, mass: .6 },
};

/* A value that moves by spring and can be retargeted mid-flight, keeping its velocity. */
class Spring {
  constructor(x, cfg, render, rest = .001) { this.x = x; this.v = 0; this.to = x; this.cfg = cfg; this.render = render; this.rest = rest; this.raf = 0; render(x); }
  set(to, kick = 0) {
    this.to = to; this.v += kick;
    if (REDUCED) { this.x = to; this.v = 0; this.render(to); return; }
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.step(t)); }
  }
  jump(x) { cancelAnimationFrame(this.raf); this.raf = 0; this.x = this.to = x; this.v = 0; this.render(x); }
  step(t) {
    const { stiffness: k, damping: c, mass: m } = this.cfg;
    const dt = Math.min(64, t - this.last) / 1000; this.last = t;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) { const a = (-k * (this.x - this.to) - c * this.v) / m; this.v += a * h; this.x += this.v * h; }
    if (Math.abs(this.x - this.to) < this.rest && Math.abs(this.v) < this.rest * 10) { this.x = this.to; this.v = 0; this.render(this.x); this.raf = 0; return; }
    this.render(this.x);
    this.raf = requestAnimationFrame(tt => this.step(tt));
  }
}
const onView = (el, fn, threshold = .45) => {
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fn(); o.disconnect(); } }, { threshold });
  o.observe(el);
};

/* ---------- Text Reveal: words arrive in reading order ---------- */
function textReveal(els, step = 28, start = 120) {
  let i = 0;
  els.forEach(el => {
    const walk = node => [...node.childNodes].forEach(ch => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = document.createElement('span'); s.className = 'tw'; s.textContent = w;
          s.style.transitionDelay = (start + i++ * step) + 'ms'; frag.append(s);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1 && !ch.classList.contains('ic') && !ch.classList.contains('flash')) walk(ch);
    });
    walk(el);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(el => el.classList.add('tw-in'))));
}

/* ---------- Value Flash: digits roll, the change is marked ---------- */
function valueFlash(key, value, decimals) {
  const els = [...document.querySelectorAll(`.flash[data-k="${key}"]`)];
  const fmt = v => v.toFixed(decimals);
  const build = el => {
    el.innerHTML = '';
    el.cols = [...fmt(value)].map(ch => {
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.className = 'fx-sep'; s.textContent = ch; el.append(s); return null; }
      const col = document.createElement('span'); col.className = 'fx-d';
      const strip = document.createElement('span'); strip.className = 'fx-s';
      strip.innerHTML = '0123456789'.split('').map(d => `<span>${d}</span>`).join('');
      col.append(strip); el.append(col);
      const sp = new Spring(+ch, SP.ROLL, x => { strip.style.transform = `translateY(${-x * 10}%)`; });
      return sp;
    });
    const chip = document.createElement('span'); chip.className = 'fx-chip'; el.append(chip); el.chip = chip;
  };
  els.forEach(build);
  return next => {
    const d = next - value; value = next;
    const str = fmt(next);
    els.forEach(el => {
      let k = 0;
      [...str].forEach(ch => { if (/\d/.test(ch)) { while (!el.cols[k]) k++; el.cols[k].set(+ch); k++; } else k++; });
      const c = el.chip; c.textContent = (d < 0 ? '−' : '+') + Math.abs(d).toFixed(decimals);
      c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
      clearTimeout(c.t); c.t = setTimeout(() => c.classList.remove('on'), 1600);
    });
  };
}

/* ---------- Segmented Control: the thumb travels, the label inverts through it ---------- */
function segmented(root, items, onChange) {
  const n = items.length, tpl = `repeat(${n}, minmax(0, 1fr))`;
  const lab = it => `<span class="seg__l"><span class="ic" data-i="${it.icon}"></span>${it.label}</span>`;
  root.classList.add('seg'); root.setAttribute('role', 'radiogroup');
  root.innerHTML = `<div class="seg__g" style="grid-template-columns:${tpl}">${items.map(lab).join('')}</div>
    <div class="seg__t" style="width:${100 / n}%"><div class="seg__m"><div class="seg__g seg__inv" style="width:${n * 100}%;grid-template-columns:${tpl}">${items.map(lab).join('')}</div></div></div>
    <div class="seg__h" style="grid-template-columns:${tpl}">${items.map((it, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}"><span class="sr">${it.label}</span></button>`).join('')}</div>`;
  if (typeof paintIcons === 'function') paintIcons(root);
  const thumb = root.querySelector('.seg__t'), mask = root.querySelector('.seg__m');
  const btns = [...root.querySelectorAll('.seg__h button')], labels = [...root.querySelectorAll('.seg__g:not(.seg__inv) .seg__l')];
  let index = 0;
  const pos = new Spring(0, SP.CELL, x => { thumb.style.transform = `translateX(${x * 100}%)`; mask.style.transform = `translateX(${-x * 100}%)`; });
  const select = (i, user) => {
    if (i === index) return;
    index = i; pos.set(i);
    btns.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
    onChange(items[i].value, user);
  };
  btns.forEach((b, i) => {
    b.onclick = () => select(i, true);
    b.onpointerenter = () => labels.forEach((l, k) => l.classList.toggle('hov', k === i && k !== index));
    b.onkeydown = e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); const j = (index + d + n) % n; btns[j].focus(); select(j, true); }
    };
  });
  root.onpointerleave = () => labels.forEach(l => l.classList.remove('hov'));
  return { select: i => select(i, false), get index() { return index; } };
}

/* ---------- Scroll Spy: a pill under the section you are in ---------- */
function scrollSpy(navEl, links) {
  const pill = document.createElement('span'); pill.className = 'spy'; navEl.prepend(pill);
  let cur = -2;
  const x = new Spring(0, SP.CELL, v => { pill.style.transform = `translateX(${v}px)`; }, .1);
  const w = new Spring(0, SP.CELL, v => { pill.style.width = v + 'px'; }, .1);
  return i => {
    if (i === cur) return;
    const first = cur < 0;
    cur = i;
    links.forEach((a, k) => a.classList.toggle('on', k === i));
    pill.classList.toggle('on', i >= 0);
    if (i < 0) return;
    const a = links[i], r = a.getBoundingClientRect(), p = navEl.getBoundingClientRect();
    if (first) { x.jump(r.left - p.left); w.jump(r.width); } else { x.set(r.left - p.left); w.set(r.width); }
  };
}

/* ---------- Press Depth: the press lands, then lets go ---------- */
function pressDepth(el) {
  const s = new Spring(1, SP.CELL, v => { el.style.transform = `scale(${v})`; }, .0005);
  el.addEventListener('pointerdown', () => s.set(.96));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => s.set(1)));
}

/* ---------- Spark Bars: grow in, and the legend is the readout ---------- */
function sparkBars(root, vals, readout, fmtIdle, fmtAt) {
  const max = Math.max(...vals);
  root.innerHTML = vals.map(() => '<span class="sb"><i></i></span>').join('');
  const bars = [...root.children];
  const springs = bars.map((b, i) => new Spring(0, SP.GROW, v => { b.firstChild.style.transform = `scaleY(${Math.max(.04, v)})`; }));
  onView(root, () => springs.forEach((s, i) => setTimeout(() => s.set(vals[i] / max), i * 22)));
  const say = html => { readout.classList.add('swap'); clearTimeout(readout.t); readout.t = setTimeout(() => { readout.innerHTML = html; readout.classList.remove('swap'); }, 90); };
  bars.forEach((b, i) => b.addEventListener('pointerenter', () => { root.classList.add('hov'); bars.forEach((o, k) => o.classList.toggle('at', k === i)); say(fmtAt(i, vals[i])); }));
  root.addEventListener('pointerleave', () => { root.classList.remove('hov'); bars.forEach(o => o.classList.remove('at')); say(fmtIdle); });
}

/* ---------- Heat Cells: a season, one cell a night ---------- */
function heatCells(root, cols, rows, level) {
  const SHADE = [0, .26, .48, .72, 1];
  let h = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const l = level(c, r);
    h += `<i style="--o:${SHADE[l]};--d:${(c + r) * 14}ms" class="${l ? '' : 'z'}"></i>`;
  }
  root.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; root.style.gridTemplateRows = `repeat(${rows}, 1fr)`; root.style.gridAutoFlow = 'column';
  root.innerHTML = h;
  onView(root, () => root.classList.add('on'));
}

/* ---------- Segment Meter: a level read segment by segment ---------- */
function segmentMeter(el, value, total = 20, of = 50) {
  const fill = Math.round(value / of * total);
  el.innerHTML = Array.from({ length: total }, (_, i) => `<b class="${i < fill ? 'f' : ''}" style="transition-delay:${i * 16}ms"></b>`).join('');
  return fill;
}
function countUp(el, to) {
  return new Spring(0, SP.COUNT, v => { el.textContent = Math.round(v); }, .3).set(to);
}

/* ---------- Quota Ring: a dial that settles ---------- */
function quotaRing(svg, pct, numEl) {
  const R = 42, L = 2 * Math.PI * R, GAP = .25, ARC = L * (1 - GAP), rot = 90 + GAP * 180;
  let ticks = '';
  for (let i = 0; i < 28; i++) { const a = (rot + i / 27 * 360 * (1 - GAP)) * Math.PI / 180; ticks += `<line x1="${50 + 34 * Math.cos(a)}" y1="${50 + 34 * Math.sin(a)}" x2="${50 + 31 * Math.cos(a)}" y2="${50 + 31 * Math.sin(a)}"/>`; }
  svg.innerHTML = `<g class="tk">${ticks}</g><circle class="tr" cx="50" cy="50" r="${R}" stroke-dasharray="${ARC} ${L}" transform="rotate(${rot} 50 50)"/><circle class="fl" cx="50" cy="50" r="${R}" stroke-dasharray="0 ${L}" transform="rotate(${rot} 50 50)"/>`;
  const fl = svg.querySelector('.fl');
  const s = new Spring(0, SP.SWEEP, v => { fl.setAttribute('stroke-dasharray', `${Math.max(0, v) * ARC} ${L}`); }, .0005);
  onView(svg, () => { s.set(pct / 100); new Spring(0, SP.COUNT, v => { numEl.textContent = Math.round(v); }, .3).set(pct); });
}

/* ---------- Streaming Text: token by token, with a caret ---------- */
function streamText(el, text, after) {
  clearInterval(el.timer);
  if (REDUCED) { el.textContent = text; after && after(); return; }
  let n = 0;
  el.innerHTML = '<span class="st"></span><i class="caret"></i>';
  const out = el.firstChild;
  el.timer = setInterval(() => {
    n = Math.min(text.length, n + 4);
    out.textContent = text.slice(0, n);
    if (n >= text.length) { clearInterval(el.timer); setTimeout(() => { el.querySelector('.caret')?.remove(); after && after(); }, 260); }
  }, 34);
}

/* ---------- Loading Button: label to state, no layout shift ---------- */
function loadingButton(btn, run) {
  const set = s => { btn.dataset.state = s; };
  set('idle');
  btn.addEventListener('click', async () => {
    if (btn.dataset.state !== 'idle') return;
    set('busy'); await run(); set('done');
  });
}
