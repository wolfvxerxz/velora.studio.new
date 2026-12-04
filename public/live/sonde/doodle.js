// Ink sketches: one confident pen stroke per line, ends that overshoot, hatching for fills.
// No texture. Drawn in on view; the instrument sketches answer the pointer.
const Doodle = (() => {
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const j = a => (rnd() - .5) * 2 * a;

  function smooth(p) {
    const f = v => v.toFixed(1);
    if (p.length < 3) return `M${f(p[0][0])} ${f(p[0][1])}L${f(p[1][0])} ${f(p[1][1])}`;
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }
  const len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const push = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [b[0] + dx / l * k, b[1] + dy / l * k]; };

  // one pen stroke: a little wobble, ends carried past where they should stop
  function stroke(pts, o = {}) {
    const w = o.w || 3, wob = o.wob ?? .7, ext = o.ext ?? 2.5, dense = [];
    pts.forEach((q, i) => {
      if (!i) return dense.push(q);
      const a = pts[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]) / 18));
      for (let k = 1; k <= n; k++) dense.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]);
    });
    if (ext && dense.length > 1) {
      dense[0] = push(dense[1], dense[0], ext * (.5 + rnd()));
      const L = dense.length - 1; dense[L] = push(dense[L - 1], dense[L], ext * (.5 + rnd()));
    }
    const q = dense.map(([x, y], i) => i && i < dense.length - 1 ? [x + j(wob), y + j(wob)] : [x + j(wob * .4), y + j(wob * .4)]);
    return [{ d: smooth(q), w, l: len(q), c: o.c, g: o.g, fast: o.fast, gap: o.gap }];
  }
  function loop(cx, cy, rx, ry, o = {}) {
    const a0 = o.a0 ?? rnd() * Math.PI * 2, over = o.over ?? .35, n = 30, ph = rnd() * 6, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = a0 + (Math.PI * 2 + over) * i / n, k = 1 + .03 * Math.sin(t * 3 + ph) + (i / n) * (o.drift ?? .05);
      pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
    }
    return stroke(pts, { ext: 0, ...o });
  }
  const line = (a, b, o = {}) => stroke([a, b], { wob: .4, ...o });
  const arc = (cx, cy, rx, ry, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
  // parallel hatching inside a box, like the stair treads in a sketch
  function hatch(x, y, w, h, gap, o = {}) {
    const s = [], sl = h * .45;
    for (let k = x + 2; k < x + w - 1; k += gap) s.push(...line([k, y + h], [Math.min(k + sl, x + w), y], { w: 1.8, ext: .8, fast: .3, gap: .12, ...o }));
    return s;
  }
  function snowflake(cx, cy, r, o = {}) {
    const s = [];
    for (let k = 0; k < 3; k++) { const t = k * Math.PI / 3 + .2; s.push(...line([cx - Math.cos(t) * r, cy - Math.sin(t) * r], [cx + Math.cos(t) * r, cy + Math.sin(t) * r], o)); }
    for (let k = 0; k < 6; k++) {
      const t = k * Math.PI / 3 + .2, bx = cx + Math.cos(t) * r * .62, by = cy + Math.sin(t) * r * .62, b = r * .32;
      [-1, 1].forEach(sg => { const u = t + sg * .8; s.push(...line([bx, by], [bx + Math.cos(u) * b, by + Math.sin(u) * b], { ...o, w: (o.w || 3) * .8, ext: 0 })); });
    }
    return s;
  }
  function rays(cx, cy, r0, r1, from, to, n, o = {}) {
    const s = [];
    for (let i = 0; i < n; i++) { const t = from + (to - from) * i / (n - 1); s.push(...line([cx + Math.cos(t) * r0, cy + Math.sin(t) * r0], [cx + Math.cos(t) * r1, cy + Math.sin(t) * r1], o)); }
    return s;
  }
  const T = (txt, x, y, s, more = {}) => ({ txt, x, y, s, ...more });

  const RAIN = [0, 0, .2, .4, .8, 1.4, 1.2, .8, .6, .4, .2, 0, 0, 0, 0, .2, .4, 0, 0, 0, 0, 0, 0, 0];
  const AIR = [[24, 98, '18:00', 6.8], [60, 102, '20:00', 5.9], [92, 114, '22:00', 4.6], [124, 128, '00:00', 3.6], [150, 134, '02:00', 3.1], [178, 137, '04:00', 2.8]];
  const WET = '0120013 1234210 0012343 2342210 3443421 1234432'.split(' ').map(w => [...w].map(Number));
  const SOIL = [['10 cm', 31], ['30 cm', 24], ['60 cm', 18]];

  const SCENES = {
    wind() {
      const cx = 64, cy = 100, r = 40, o = [];
      o.push(...loop(cx, cy, r, r, { a0: -1.9, w: 3.2 }));
      for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6, r0 = k % 3 ? r - 6 : r - 11; o.push(...line([cx + Math.cos(t) * r0, cy + Math.sin(t) * r0], [cx + Math.cos(t) * (r - 2), cy + Math.sin(t) * (r - 2)], { w: k % 3 ? 1.4 : 2.2, ext: 0, fast: .3, gap: .15 })); }
      const t = -Math.PI * .75, tip = [cx + Math.cos(t) * (r - 13), cy + Math.sin(t) * (r - 13)];
      o.push(...line([cx, cy], tip, { w: 3.6, g: 'nd', ext: 1 }), ...line(tip, [tip[0] + 11, tip[1] + 1], { w: 3, g: 'nd', ext: 0 }), ...line(tip, [tip[0] + 1, tip[1] + 11], { w: 3, g: 'nd', ext: 0 }));
      o.push(...loop(cx, cy, 3, 3, { w: 2.6, over: .5 }));
      o.push(T('14 km/h', 120, 98, 15, { id: 'v' }), T('NW, gusts', 120, 114, 9, { c: 'm', id: 's1' }), T('to 22', 120, 126, 9, { c: 'm', id: 's2' }));
      return o;
    },
    rain() {
      const x0 = 24, x1 = 176, base = 150, step = (x1 - x0) / (RAIN.length - 1), o = [];
      o.push(T('6.2 mm', 24, 52, 15, { id: 'v' }), T('since midnight', 82, 52, 9, { c: 'm', id: 's1' }));
      o.push(...stroke([[x0 - 4, base + 4], [x1 + 4, base + 3]], { w: 1.6, wob: .4 }));
      RAIN.forEach((h, i) => { const x = x0 + i * step; o.push(...line([x, base], [x, base - (h ? 6 + h * 52 : 2)], { w: h ? 4.4 : 2.4, g: i, ext: 0, fast: .5, gap: .22 })); });
      ['00', '06', '12', '18'].forEach((l, i) => o.push(T(l, x0 + i * 6 * step, 168, 8, { c: 'm', a: i ? 'middle' : 'start' })));
      o.push({ hits: RAIN.map((_, i) => [x0 + i * step - step / 2, 60, step, 100]) });
      return o;
    },
    air() {
      const o = [T('3.1 °C', 24, 56, 15, { id: 'v' }), T('Air, 1.5 m', 24, 70, 9, { c: 'm', id: 's1' }), T('92 %', 110, 56, 15), T('Humidity', 110, 70, 9, { c: 'm' })];
      o.push(...stroke(AIR.map(p => [p[0], p[1]]), { w: 3.4, wob: .5 }));
      for (let x = 24; x < 176; x += 10) o.push(...line([x, 154], [x + 5, 154], { w: 1.4, ext: 0, fast: .25, gap: .1 }));
      o.push(T('0 °C', 178, 168, 8, { c: 'm', a: 'end' }), { dot: true });
      o.push({ hits: [[20, 80, 164, 80]] });
      return o;
    },
    leaf() {
      const o = [T('31 wet nights', 24, 52, 15, { id: 'v' }), T('in six weeks', 24, 66, 9, { c: 'm', id: 's1' })], hits = [];
      const cw = 22, ch = 12, X = 24, Y = 80;
      WET.forEach((col, c) => col.forEach((lv, r) => {
        const x = X + c * (cw + 4), y = Y + r * (ch + 4), g = c * 7 + r;
        hits.push([x - 2, y - 2, cw + 4, ch + 4]);
        if (!lv) { o.push(...line([x + 5, y + ch / 2], [x + cw - 5, y + ch / 2], { w: 1.4, g, ext: 0, fast: .25, gap: .08 })); return; }
        o.push(...hatch(x, y, cw, ch, [0, 7, 5, 3.5, 2.6][lv], { g }));
      }));
      o.push(T('Oct', 24, 196, 8, { c: 'm' }), T('Nov', 176, 196, 8, { c: 'm', a: 'end' }), { hits });
      return o;
    },
    soil() {
      const o = [], hits = [];
      SOIL.forEach(([k, v], i) => {
        const y = 70 + i * 34, x = 60, w = 76, f = x + w * v / 50;
        o.push(T(k, 22, y + 4, 9, { c: 'm' }));
        o.push(...stroke([[x, y - 7], [x + w, y - 7], [x + w, y + 7], [x, y + 7], [x, y - 8]], { w: 1.6, wob: .4, ext: 2, g: i }));
        o.push(...hatch(x, y - 7, f - x, 14, 3.2, { g: i, w: 2 }));
        o.push(T(`${v} %`, 178, y + 5, 12, { a: 'end' }));
        hits.push([16, y - 16, 168, 32]);
      });
      o.push({ hits });
      return o;
    },
    sure() {
      const cx = 100, cy = 92, r = 44, o = [];
      o.push(...loop(cx, cy, r, r, { a0: -Math.PI / 2, over: 0, w: 1.4, drift: 0 }));
      o.push(...stroke(arc(cx, cy, r, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * .86, 30), { w: 6, wob: .4, ext: 0 }));
      o.push(T('86 %', cx, cy + 6, 18, { a: 'middle' }), T('Sure of tonight’s frost', cx, 166, 9, { c: 'm', a: 'middle' }));
      return o;
    },
    frost() {
      const rows = [[144, 134], [156, 141], [168, 145], [180, 145]];
      return [
        ...stroke([[14, 156], [38, 124], [62, 94], [84, 80], [104, 86], [124, 110], [144, 136], [166, 148], [190, 146]], { w: 3.6 }),
        ...stroke([[70, 62], [92, 58], [112, 70], [128, 92]], { w: 2.6 }),
        ...line([128, 92], [116, 90], { w: 2.6, ext: 0 }), ...line([128, 92], [129, 80], { w: 2.6, ext: 0 }),
        ...rows.flatMap(([x, y]) => line([x, y], [x - 3, y - 20], { w: 3 })),
        ...snowflake(166, 86, 19, { w: 3 }),
      ];
    },
    setup() {
      const field = [[34, 64], [92, 42], [168, 58], [176, 138], [112, 164], [40, 150], [34, 66]];
      return [
        ...stroke(field, { w: 3.6, wob: 1.2 }),
        ...[0, 1, 2, 3, 4, 5].flatMap(k => line([60 + k * 18, 70 - k * 3], [52 + k * 18, 148 - k], { w: 1.8 })),
        ...stroke([[118, 104], [136, 124], [178, 70]], { w: 5, wob: .6 }),
        ...rays(178, 70, 16, 28, -2.4, -.5, 4, { w: 2.6 }),
      ];
    },
    text() {
      return [
        ...loop(100, 94, 52, 48, { a0: 2.2, over: .3, w: 3.6 }),
        ...stroke([[66, 132], [52, 160], [84, 142]], { w: 3.6 }),
        ...snowflake(100, 94, 22, { w: 3 }),
        ...rays(100, 94, 66, 82, -2.3, -.8, 4, { w: 3 }),
      ];
    },
  };

  // ---------- pointer: each instrument answers like the widget it was ----------
  const HOVER = {
    rain(svg, i) {
      if (i == null) return ['6.2 mm', 'since midnight'];
      const h = String(i).padStart(2, '0'), n = String(i + 1).padStart(2, '0');
      return [`${RAIN[i].toFixed(1)} mm`, `${h}:00 to ${n}:00`];
    },
    leaf(svg, g) {
      if (g == null) return ['31 wet nights', 'in six weeks'];
      const lv = WET[Math.floor(g / 7)][g % 7], day = new Date(2026, 9, 1 + g);
      return [['Dry', 'Wet 2 h', 'Wet 4 h', 'Wet 7 h', 'Wet 9 h'][lv], day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })];
    },
    soil(svg, i) { return null; },
  };
  function wire(svg, name) {
    const hits = svg.querySelectorAll('.hit');
    const v = svg.querySelector('#' + name + '-v'), s1 = svg.querySelector('#' + name + '-s1');
    const set = (a, b) => { if (v && v.textContent !== a) v.textContent = a; if (s1 && s1.textContent !== b) s1.textContent = b; };
    if (name === 'air') {
      const dot = svg.querySelector('.dot'), hit = hits[0], pt = svg.createSVGPoint();
      hit.addEventListener('pointermove', e => {
        pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const x = Math.max(24, Math.min(178, p.x)); let k = 0; while (k < AIR.length - 2 && AIR[k + 1][0] < x) k++;
        const [ax, ay, , av] = AIR[k], [bx, by, , bv] = AIR[k + 1], u = (x - ax) / (bx - ax);
        dot.setAttribute('cx', x); dot.setAttribute('cy', ay + (by - ay) * u); svg.classList.add('hov');
        const mins = Math.round((18 * 60 + (k + u) * 120)) % 1440;
        set(`${(av + (bv - av) * u).toFixed(1)} °C`, `Air at ${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(Math.floor(mins % 60 / 10) * 10).padStart(2, '0')}`);
      });
      hit.addEventListener('pointerleave', () => { svg.classList.remove('hov'); set('3.1 °C', 'Air, 1.5 m'); });
      return;
    }
    if (name === 'wind') {
      svg.addEventListener('pointerenter', () => { svg.classList.add('gust'); set('22 km/h', 'a gust from'); svg.querySelector('#wind-s2').textContent = 'the north-west'; });
      svg.addEventListener('pointerleave', () => { svg.classList.remove('gust'); set('14 km/h', 'NW, gusts'); svg.querySelector('#wind-s2').textContent = 'to 22'; });
      return;
    }
    if (name === 'sure' || !hits.length) {
      svg.addEventListener('pointerenter', () => { if (!svg.classList.contains('on')) return; svg.classList.remove('on'); svg.getBoundingClientRect(); svg.classList.add('on', 'quick'); });
      return;
    }
    hits.forEach((h, i) => {
      h.addEventListener('pointerenter', () => {
        svg.classList.add('hov');
        svg.querySelectorAll('[data-g]').forEach(p => p.classList.toggle('at', +p.dataset.g === i));
        const r = HOVER[name] && HOVER[name](svg, i); if (r) set(...r);
      });
    });
    svg.addEventListener('pointerleave', () => {
      svg.classList.remove('hov');
      const r = HOVER[name] && HOVER[name](svg, null); if (r) set(...r);
    });
  }

  function render(svg) {
    const name = svg.dataset.d;
    seed = [...name].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483646 + 1;
    const items = SCENES[name]();
    let t = 0, s = '', txt = '', top = '';
    items.forEach(k => {
      if (k.hits) { k.hits.forEach(([x, y, w, h]) => { top += `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}"/>`; }); return; }
      if (k.dot) { top += '<circle class="dot" r="4" cx="0" cy="0"/>'; return; }
      if (k.txt != null) { txt += `<text class="dt${k.c ? ' ' + k.c : ''}"${k.id ? ` id="${name}-${k.id}"` : ''} x="${k.x}" y="${k.y}" font-size="${k.s}" text-anchor="${k.a || 'start'}" style="--d:${t.toFixed(2)}s">${k.txt}</text>`; return; }
      const dur = Math.min(.8, .12 + k.l / 520) * (k.fast || 1);
      s += `<path pathLength="1" d="${k.d}" stroke-width="${k.w.toFixed(2)}"${k.g != null ? ` data-g="${k.g}"` : ''}${k.c ? ` class="${k.c}"` : ''} style="--d:${t.toFixed(2)}s;--t:${dur.toFixed(2)}s"/>`;
      t += dur * (k.gap ?? .5);
    });
    svg.innerHTML = `<g class="ink">${s}</g>${txt}${top}`;
    if (name === 'wind') {
      const nd = [...svg.querySelectorAll('[data-g="nd"]')], g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'needle'); svg.querySelector('.ink').append(g); nd.forEach(p => g.append(p));
    }
    wire(svg, name);
  }
  return { render };
})();

document.querySelectorAll('.dd').forEach(svg => {
  Doodle.render(svg);
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { svg.classList.add('on'); ob.disconnect(); } }, { threshold: .5 }).observe(svg);
});
