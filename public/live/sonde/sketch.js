// Sonde drawings: pencil, gouache washes, painted pieces. Shared with the case study.
(() => {
// Sonde case: the field mark, an isometric pencil, and every drawing in the frames.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const q = new URLSearchParams(location.search);
if (q.has('export')) document.body.classList.add('export');
if (q.has('video')) document.body.classList.add('video');

/* ---------- the mark: one field, its rows running past the edge, the sonde above ---------- */
const MARK_PATHS = [
  'M3 21L16 14.5L29 21L16 27.5Z',
  'M5.9 23.88L21.76 15.95',
  'M10.24 26.05L26.1 18.12',
  'M16 9.9V12.4',
];

/* ---------- the pencil ---------- */
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const jt = a => (rnd() - .5) * 2 * a;
const S = { s: 1, ox: 0, oy: 0, w: 1.15, ov: 2.4, p2: .3, fit: false, box: null };
// isometric: x runs right-down, y runs left-down, z goes up
const P = (x, y, z = 0) => {
  const p = [S.ox + (x - y) * .866 * S.s, S.oy + (x + y) * .5 * S.s - z * S.s];
  if (S.fit) { const b = S.box; b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
  return p;
};
let OUT = [];
const f = v => v.toFixed(2);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// one straight pencil line, carried past both ends, sometimes gone over twice
function seg(a, b, o = {}) {
  const w = o.w ?? S.w, ov = o.ov ?? S.ov, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  if (l < .2) return;
  const ux = dx / l, uy = dy / l, e0 = ov * (.15 + rnd() * .9), e1 = ov * (.15 + rnd() * .9);
  const A = [a[0] - ux * e0 + jt(.2), a[1] - uy * e0 + jt(.2)], B = [b[0] + ux * e1 + jt(.2), b[1] + uy * e1 + jt(.2)];
  const bow = jt(Math.min(.9, l * .008)), M = [(A[0] + B[0]) / 2 - uy * bow, (A[1] + B[1]) / 2 + ux * bow];
  OUT.push({ d: `M${f(A[0])} ${f(A[1])}Q${f(M[0])} ${f(M[1])} ${f(B[0])} ${f(B[1])}`, w, l, c: o.c, clip: o.clip });
  if (!o.single && l > 34 && rnd() < (o.p2 ?? S.p2)) {
    const t0 = .04 + rnd() * .3, t1 = .65 + rnd() * .33, off = (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .6);
    const A2 = lerp(A, B, t0), B2 = lerp(A, B, t1);
    OUT.push({ d: `M${f(A2[0] - uy * off)} ${f(A2[1] + ux * off)}L${f(B2[0] - uy * off)} ${f(B2[1] + ux * off)}`, w: w * .75, l: l * (t1 - t0), c: o.c, clip: o.clip, quick: 1 });
  }
}
// a soft curve through screen points
function crv(pts, o = {}) {
  if (pts.length < 2) return;
  const p = pts.map(([x, y], i) => i && i < pts.length - 1 ? [x + jt(o.j ?? .3), y + jt(o.j ?? .3)] : [x, y]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  OUT.push({ d, w: o.w ?? S.w, l: p.slice(1).reduce((s, v, i) => s + Math.hypot(v[0] - p[i][0], v[1] - p[i][1]), 0), c: o.c, clip: o.clip });
}
const W3 = (a, b, o) => seg(P(...a), P(...b), o);
// a ring on the ground (or at height z), drawn a little past closed
function ring(cx, cy, r, z = 0, o = {}) {
  const n = 36, a0 = rnd() * 6, over = o.over ?? .25, pts = [];
  for (let i = 0; i <= n; i++) { const t = a0 + (Math.PI * 2 + over) * i / n, k = 1 + .02 * Math.sin(t * 3 + a0); pts.push(P(cx + Math.cos(t) * r * k * (o.sx ?? 1), cy + Math.sin(t) * r * k * (o.sy ?? 1), z)); }
  crv(pts, o);
}
// a circle facing the viewer, in screen space
function disc(c, r, o = {}) {
  const n = 28, a0 = rnd() * 6, over = o.over ?? .3, pts = [];
  for (let i = 0; i <= n; i++) { const t = a0 + (Math.PI * 2 + over) * i / n; pts.push([c[0] + Math.cos(t) * r * (o.sx ?? 1), c[1] + Math.sin(t) * r * (o.sy ?? 1)]); }
  crv(pts, { j: .15, ...o });
}
// hatching inside a screen polygon
let CLIP = 0;
function hatch(poly, gap = 3.2, ang = -1.05, o = {}) {
  const id = `h${CLIP++}`;
  OUT.push({ defs: `<clipPath id="${id}"><path d="M${poly.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z"/></clipPath>` });
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const R = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 2, ux = Math.cos(ang), uy = Math.sin(ang);
  for (let k = -R; k <= R; k += gap) seg([cx - ux * R - uy * k, cy - uy * R + ux * k], [cx + ux * R - uy * k, cy + uy * R + ux * k], { w: o.w ?? S.w * .6, ov: 0, single: 1, clip: id, c: o.c });
}
// gouache colour laid under the pencil lines
const C = { field: '#7DB46A', field2: '#E3B54E', field3: '#5E9F58', vine: '#3F8F4E', frost: '#4A7FD6', sun: '#F08A2E', barn: '#E0603A', hill: '#A9C77A', tree: '#2F6E43' };
let WASH = true, WI = 0;
function wash(poly, col, pr = 0) { if (!WASH || S.fit) return; OUT.push({ wash: `M${poly.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`, col, pr }); }
const quad = (x, y, w, d, z = 0) => [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)];
const oval = (cx, cy, r, sx, sy, z = 0) => Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2; return P(cx + Math.cos(t) * r * sx, cy + Math.sin(t) * r * sy, z); });
const circ = (c, r) => Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; });
function txt(p, s, c = '', a = 'start', dx = 0, dy = 0) { OUT.push({ txt: s, x: p[0] + dx, y: p[1] + dy, c, a }); }

/* ---------- objects ---------- */
// a field: outline and its rows
function plot(x, y, w, d, o = {}) {
  wash(quad(x, y, w, d), o.wash || [C.field, C.field2, C.field3][WI++ % 3]);
  W3([x, y], [x + w, y], o); W3([x + w, y], [x + w, y + d], o); W3([x + w, y + d], [x, y + d], o); W3([x, y + d], [x, y], o);
  const n = o.rows ?? 6, dir = o.dir || 'x';
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (dir === 'x') W3([x, y + d * t], [x + w, y + d * t], { w: S.w * .7, ov: S.ov * .8, p2: 0, c: o.rc });
    else W3([x + w * t, y], [x + w * t, y + d], { w: S.w * .7, ov: S.ov * .8, p2: 0, c: o.rc });
  }
}
// vines: posts, a wire and a scribble of leaves along each row
function vines(x, y, w, d, n = 5, o = {}) {
  wash(quad(x, y, w, d), C.vine);
  for (let i = 0; i < n; i++) {
    const yy = y + d * (i + .5) / n, posts = Math.max(3, Math.round(w / 2.6));
    for (let k = 0; k <= posts; k++) { const xx = x + w * k / posts; W3([xx, yy, 0], [xx, yy, 1.4], { w: S.w * .8, ov: .6, p2: 0 }); }
    W3([x, yy, 1.35], [x + w, yy, 1.35], { w: S.w * .6, ov: 1, p2: 0 });
    const pts = []; for (let k = 0; k <= posts * 3; k++) { const xx = x + w * k / (posts * 3); pts.push(P(xx, yy, .95 + Math.sin(k * 1.7 + i) * .22 + jt(.08))); }
    crv(pts, { w: S.w * .75, j: .5, c: o.c });
  }
  W3([x, y], [x + w, y], { w: S.w * .7 }); W3([x + w, y], [x + w, y + d], { w: S.w * .7 }); W3([x + w, y + d], [x, y + d], { w: S.w * .7 }); W3([x, y + d], [x, y], { w: S.w * .7 });
}
// a box: visible edges, the right face hatched
function box(x, y, z, w, d, h, o = {}) {
  const c = (a, b, cc) => P(x + a * w, y + b * d, z + cc * h);
  [[[0, 0, 1], [1, 0, 1]], [[1, 0, 1], [1, 1, 1]], [[1, 1, 1], [0, 1, 1]], [[0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[1, 1, 0], [1, 1, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [0, 1, 0]]].forEach(([a, b]) => seg(c(...a), c(...b), o));
  if (o.shade !== false) hatch([c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)], o.gap ?? 3, -1.2);
}
// a barn with a gable roof running along x
function barn(x, y, w, d, h, rh) {
  const C = (a, b, z) => P(x + a * w, y + b * d, z);
  wash([C(0, 1, 0), C(1, 1, 0), C(1, 0, 0), C(1, 0, h), C(1, .5, h + rh), C(0, .5, h + rh), C(0, 1, h)], '#E0603A', 1);
  [[C(1, 0, 0), C(1, 0, h)], [C(1, 1, 0), C(1, 1, h)], [C(0, 1, 0), C(0, 1, h)], [C(1, 0, 0), C(1, 1, 0)], [C(1, 1, 0), C(0, 1, 0)], [C(0, 1, h), C(1, 1, h)]].forEach(([a, b]) => seg(a, b));
  seg(C(1, 0, h), C(1, .5, h + rh)); seg(C(1, .5, h + rh), C(1, 1, h)); seg(C(0, .5, h + rh), C(1, .5, h + rh)); seg(C(0, 1, h), C(0, .5, h + rh));
  hatch([C(1, 0, 0), C(1, 1, 0), C(1, 1, h), C(1, .5, h + rh), C(1, 0, h)], 3, -1.2);
  seg(C(1, .35, 0), C(1, .35, h * .65), { w: S.w * .8 }); seg(C(1, .65, 0), C(1, .65, h * .65), { w: S.w * .8 }); seg(C(1, .35, h * .65), C(1, .65, h * .65), { w: S.w * .8 });
}
// a frost fan: mast, head, two long blades
function fan(x, y, H, o = {}) {
  W3([x - .12, y, 0], [x - .12, y, H], { p2: 0 }); W3([x + .12, y, 0], [x + .12, y, H], { p2: 0 });
  for (let z = 1; z < H - .5; z += 1.1) W3([x - .12, y, z], [x + .12, y, z + .8], { w: S.w * .6, ov: .3, p2: 0 });
  box(x - .3, y - .3, H, .9, .6, .55, { gap: 2.2 });
  const hub = P(x + .75, y, H + .3), R = (o.r ?? 1.9) * S.s, a = -1.05, ux = Math.cos(a), uy = Math.sin(a), bw = Math.max(1.6, .22 * S.s);
  const n0 = OUT.length;
  [-1, 1].forEach(sg => { const tip = [hub[0] + ux * R * sg, hub[1] + uy * R * sg]; seg([hub[0] - uy * bw, hub[1] + ux * bw], [tip[0] - uy * bw * .4, tip[1] + ux * bw * .4], { ov: .6 }); seg([hub[0] + uy * bw, hub[1] - ux * bw], [tip[0] + uy * bw * .4, tip[1] - ux * bw * .4], { ov: .6 }); seg([tip[0] - uy * bw * .4, tip[1] + ux * bw * .4], [tip[0] + uy * bw * .4, tip[1] - ux * bw * .4], { ov: .3, p2: 0 }); });
  disc(hub, Math.max(1.6, .28 * S.s), { w: S.w * .9, over: .2 });
  for (let i = n0; i < OUT.length; i++) OUT[i].spin = hub;
  box(x - .6, y - .6, 0, 1.2, 1.2, .5, { gap: 2.4 });
}
// a weather station: mast, cups, a panel and the box
function station(x, y, H = 4) {
  W3([x, y, 0], [x, y, H]); W3([x - .9, y, H], [x + .9, y, H], { p2: 0 });
  [[-.9, 0], [.9, 0]].forEach(([dx]) => { const c = P(x + dx, y, H + .25); disc(c, .25 * S.s, { w: S.w * .8 }); });
  W3([x, y, H], [x, y, H + .5], { p2: 0 }); disc(P(x, y, H + .7), .22 * S.s, { w: S.w * .8 });
  const p = [P(x + .1, y - .1, H * .6), P(x + 1.2, y - .1, H * .6 + .3), P(x + 1.2, y + .9, H * .6 - .1), P(x + .1, y + .9, H * .6 - .4)];
  p.forEach((v, i) => seg(v, p[(i + 1) % 4], { p2: 0 })); hatch(p, 2.4, .3);
  box(x - .35, y - .35, H * .32, .7, .7, .8, { gap: 2.2 });
  [[-1.1, .8], [1.1, .8], [0, -1.2]].forEach(([dx, dy]) => W3([x, y, 1.1], [x + dx, y + dy, 0], { p2: 0 }));
}
// a rain gauge: a cylinder on a post
function gauge(x, y, r = .6, h = 1.4, z = 1.2) {
  W3([x, y, 0], [x, y, z], { p2: 0 });
  const top = [], bot = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI * 2; top.push(P(x + Math.cos(t) * r, y + Math.sin(t) * r, z + h)); }
  for (let i = 0; i <= 12; i++) { const t = -Math.PI / 4 + i / 12 * Math.PI; bot.push(P(x + Math.cos(t) * r, y + Math.sin(t) * r, z)); }
  crv(top, { j: .1 }); crv(bot, { j: .1 });
  W3([x + r * .707, y - r * .707, z], [x + r * .707, y - r * .707, z + h], { p2: 0 }); W3([x - r * .707, y + r * .707, z], [x - r * .707, y + r * .707, z + h], { p2: 0 });
}
function tree(x, y, h = 3, r = 1.2) {
  W3([x, y, 0], [x, y, h * .55], { p2: 0 });
  const c = P(x, y, h * .7), pts = [], n = 40, a0 = rnd() * 6; wash(circ(c, r * S.s * .95), C.tree, 1);
  for (let i = 0; i <= n; i++) { const t = a0 + i / n * Math.PI * 2.3, k = r * S.s * (1 + jt(.12)) * (1 - i / n * .25); pts.push([c[0] + Math.cos(t) * k, c[1] + Math.sin(t) * k * .95]); }
  crv(pts, { w: S.w * .8, j: .6 });
}
function balloon(x, y, z, r = 1.2) {
  const c = P(x, y, z); wash(circ(c, r * S.s), C.sun, 3); disc(c, r * S.s, { w: S.w * 1.1 });
  const b = P(x, y, z - r - 2.2); seg([c[0], c[1] + r * S.s], b, { p2: 0, ov: .4 });
  const s = .32 * S.s; [[[-s, 0], [s, 0]], [[s, 0], [s, s * 1.6]], [[s, s * 1.6], [-s, s * 1.6]], [[-s, s * 1.6], [-s, 0]]].forEach(([a, bb]) => seg([b[0] + a[0], b[1] + a[1]], [b[0] + bb[0], b[1] + bb[1]], { ov: .5, p2: 0 }));
}
// cold air lying in a hollow: rings and blue hatching on the ground
function pool(cx, cy, r, o = {}) {
  wash(oval(cx, cy, r, o.sx ?? 1.2, o.sy ?? .8), C.frost, 2);
  ring(cx, cy, r, 0, { c: 'f', w: S.w * 1.1, sy: o.sy ?? .8, sx: o.sx ?? 1.2 });
  ring(cx, cy, r * .62, 0, { c: 'f', w: S.w * .8, sy: o.sy ?? .8, sx: o.sx ?? 1.2 });
  const poly = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; poly.push(P(cx + Math.cos(t) * r * .62 * (o.sx ?? 1.2), cy + Math.sin(t) * r * .62 * (o.sy ?? .8))); }
  hatch(poly, 3, -.5, { c: 'f', w: S.w * .55 });
}
// a hill: contour rings stacked up
function hill(cx, cy, r, h, n = 5) { wash(oval(cx, cy, r, 1, .85), C.hill); for (let i = 0; i < n; i++) ring(cx, cy, r * (1 - i / n * .8), h * i / n, { w: S.w * (i ? .7 : .9), sy: .85 }); }
function moon(c, r) {
  const pts = []; for (let i = 0; i <= 22; i++) { const t = .7 + i / 22 * (Math.PI * 2 - 1.4); pts.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); }
  const R2 = r * .66, cx2 = c[0] + r * .6, b0 = Math.atan2(pts[pts.length - 1][1] - c[1], pts[pts.length - 1][0] - cx2), b1 = Math.atan2(pts[0][1] - c[1], pts[0][0] - cx2);
  const inner = []; for (let i = 0; i <= 14; i++) { const t = b0 - i / 14 * ((b0 - b1 + Math.PI * 2) % (Math.PI * 2)); inner.push([cx2 + Math.cos(t) * R2, c[1] + Math.sin(t) * R2]); }
  crv([...pts, ...inner.slice(1)], { j: .1 });
}
function sunrise(c, r) {
  wash(Array.from({ length: 17 }, (_, i) => { const t = Math.PI + i / 16 * Math.PI; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; }), C.sun, 3);
  const pts = []; for (let i = 0; i <= 16; i++) { const t = Math.PI + i / 16 * Math.PI; pts.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]); }
  crv(pts, { c: 's', j: .1 });
  for (let i = 0; i < 5; i++) { const t = Math.PI * 1.1 + i / 4 * Math.PI * .8; seg([c[0] + Math.cos(t) * r * 1.35, c[1] + Math.sin(t) * r * 1.35], [c[0] + Math.cos(t) * r * 1.8, c[1] + Math.sin(t) * r * 1.8], { c: 's', ov: .3, p2: 0 }); }
}
function snow(c, r, o = {}) { for (let k = 0; k < 3; k++) { const t = k * Math.PI / 3 + .25; seg([c[0] - Math.cos(t) * r, c[1] - Math.sin(t) * r], [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r], { ov: .4, p2: 0, ...o }); } }


/* ---------- the scroll story over the farm: one overlay per step ---------- */
const STF = [[0, 0, 'Hilltop', '2.5 °C', '', '#A9C77A'], [12, 0, 'Orchard', '1.4 °C', '', '#7DB46A'], [0, 12, 'East block', '0.9 °C', '', '#E3B54E'], [12, 12, 'Low rows', '−0.8 °C', 'tf', '#5E9F58']];
const HOWF = [[0, 0, 10, 8, 'North rows', '2.1 °C'], [12, 0, 10, 8, 'East block', '0.9 °C'], [24, 0, 8, 19, 'Long field', '1.6 °C'], [0, 10, 10, 9, 'Orchard', '1.2 °C'], [12, 10, 10, 9, 'Old vines', '0.4 °C'], [0, 21, 22, 7, '', '']];
// a dashed pencil line in screen space
function dline(p, q2, o = {}) { const L = Math.hypot(q2[0] - p[0], q2[1] - p[1]), st = (o.gap ?? 13) / L; for (let t = 0; t < 1 - st * .4; t += st) seg(lerp(p, q2, t), lerp(p, q2, Math.min(1, t + st * .5)), { ov: 0, p2: 0, w: S.w * .9, ...o }); }
function dash(x, y, w, d, o = {}) { const c = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)]; c.forEach((v, i) => dline(v, c[(i + 1) % 4], o)); }
// a curve that ends in an arrowhead
function arrow(pts, o = {}) {
  crv(pts, { j: .2, ...o }); const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  [.45, -.45].forEach(k => seg(b, [b[0] - Math.cos(an + k) * 8, b[1] - Math.sin(an + k) * 8], { ov: .3, p2: 0, c: o.c, w: o.w }));
}
function satellite(c) {
  const u = S.s * .55, d = [[c[0] - u, c[1]], [c[0], c[1] - u * .6], [c[0] + u, c[1]], [c[0], c[1] + u * .6]];
  d.forEach((v, i) => seg(v, d[(i + 1) % 4], { ov: .5, p2: 0 }));
  [-1, 1].forEach(k => { const x0 = c[0] + k * u * 1.25, x1 = c[0] + k * u * 3.6, r = [[x0, c[1] - u * .45 - k * u * .2], [x1, c[1] - u * .45 - k * u * .9], [x1, c[1] + u * .45 - k * u * .9], [x0, c[1] + u * .45 - k * u * .2]];
    r.forEach((v, i) => seg(v, r[(i + 1) % 4], { ov: .6, p2: 0 })); hatch(r, 3, 1.2, { w: S.w * .5 }); seg([c[0] + k * u, c[1] - k * u * .1], [x0, c[1] - k * u * .2], { ov: .2, p2: 0 }); });
}

/* ---------- scenes ---------- */
const SCENES = {
  // simple: one field and the sonde above it
  tile() { plot(0, 0, 10, 10, { rows: 6 }); balloon(5, 5, 11, 1.1); },
  fan() { plot(-3, -3, 7, 7, { rows: 0 }); fan(.5, .5, 7, { r: 2.2 }); },
  station() { plot(-2.5, -2.5, 5, 5, { rows: 0 }); station(0, 0, 5); gauge(2.4, 1.2, .5, 1, .9); },
  gauge() { gauge(0, 0, 1, 2.4, 2); plot(-2, -2, 4, 4, { rows: 0 }); },
  // classic: a vine block on a cold night, the fan running, cold air in the low end
  vineyard() { pool(9, 9, 4.2); vines(0, 0, 12, 10, 5); fan(5.5, 5, 7); txt(P(9, 14), 'Low rows, −0.8 °C', 'tf', 'middle', 0, 18); },
  night() { pool(9, 9, 4.2); vines(0, 0, 12, 10, 5); fan(5.5, 5, 7); moon(P(-3, 2, 11), 12); },
  sprayfield() {
    plot(0, 0, 14, 10, { rows: 7 }); box(2, 3.4, .6, 2.2, 1.6, 1.4, { gap: 2.4 });
    [[2.4, 3.3], [3.8, 3.3]].forEach(([a, b]) => ring(a, b, .55, .55, { sy: .6, w: S.w }));
    W3([1.6, .2, 1.1], [1.6, 9.8, 1.1], { p2: 0 });
    for (let yy = .8; yy < 9.6; yy += 1.4) { const n = P(1.6, yy, 1.1); [-.3, 0, .3].forEach(d => seg(n, [n[0] + d * 12, n[1] + 10], { c: 'f', ov: 0, w: S.w * .6, p2: 0 })); }
    station(12.5, -1.5, 4);
  },
  dawnfield() { hill(4, -7, 5, 3.2, 4); sunrise(P(4, -7, 4.2), 16); plot(0, 0, 10, 8, { rows: 6 }); },
  phone: { flat: 1, draw(W, H) {
    const r = 8, x = 6, y = 4, w = W - 12, h = H - 8;
    const C = [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]];
    for (let i = 0; i < 8; i += 2) seg(C[i], C[i + 1]);
    crv([C[1], [x + w - 1.5, y + 1.5], C[2]], { j: 0 }); crv([C[3], [x + w - 1.5, y + h - 1.5], C[4]], { j: 0 }); crv([C[5], [x + 1.5, y + h - 1.5], C[6]], { j: 0 }); crv([C[7], [x + 1.5, y + 1.5], C[0]], { j: 0 });
    seg([x + w * .38, y + 7], [x + w * .62, y + 7], { ov: .3, p2: 0 });
    const by = y + h * .3; [[.8, by], [.62, by + 7], [.7, by + 14]].forEach(([k, yy]) => seg([x + 8, yy], [x + 8 + (w - 16) * k, yy], { ov: .6, p2: 0, w: S.w * .8 }));
    snow([x + w / 2, y + h * .72], 7, { c: 'f' });
  } },
  stake() { plot(-3, -3, 6, 6, { rows: 4 }); W3([0, 0, 0], [0, 0, 3.4]); W3([.25, 0, 0], [.25, 0, 3.4], { p2: 0 }); box(-1.6, -.15, 2.2, 3.2, .3, 1.4, { gap: 2.6 }); },
  lost() {
    [[0, 0, 10, 0], [10, 0, 10, 10], [10, 10, 0, 10], [0, 10, 0, 0]].forEach(([a, b, c, d]) => { const p = P(a, b), q2 = P(c, d); for (let t = 0; t < .99; t += .08) seg(lerp(p, q2, t), lerp(p, q2, t + .04), { ov: 0, p2: 0, w: S.w * .9 }); });
    balloon(14, -6, 16, 1.1); crv([P(14, -6, 12.7), P(12, -3, 9), P(9, 0, 6), P(7.5, 2, 4)], { w: S.w * .7 });
  },
  fields4() {
    const F = [[0, 0, 'Hilltop', '2.5 °C', ''], [12, 0, 'Orchard', '1.4 °C', ''], [0, 12, 'East block', '0.9 °C', ''], [12, 12, 'Low rows', '−0.8 °C', 'tf']];
    F.forEach(([x, y, n, t, c], i) => {
      plot(x, y, 9, 9, { rows: [5, 4, 6, 7][i], dir: i % 2 ? 'y' : 'x', rc: c ? 'f' : '', wash: c ? C.frost : [C.field, C.field2, C.hill][i] });
      if (c) hatch([P(x, y), P(x + 9, y), P(x + 9, y + 9), P(x, y + 9)], 3.4, -.5, { c: 'f', w: S.w * .5 });
      const p = P(x + 4.5, y + 4.5); txt(p, n, 'halo', 'middle', 0, -3); txt(p, t, `halo ${c || 'g'}`, 'middle', 0, 11);
    });
  },
  // complete: the whole farm
  farm() {
    hill(-5, -4, 5.5, 4, 5);
    plot(0, 0, 10, 8, { rows: 8, dir: 'y' }); vines(12, 0, 10, 8, 4); plot(24, 0, 8, 19, { rows: 6 });
    plot(0, 10, 10, 9, { rows: 6 }); vines(12, 10, 10, 9, 4);
    plot(0, 21, 22, 7, { rows: 9, dir: 'y' }); pool(9, 24.5, 4.5, { sx: 1.7, sy: .55 });
    for (let x = 0; x < 22; x += 2.4) tree(x, -2.2, 2.6, .9);
    barn(24, 21, 7, 5, 2.6, 1.8); fan(17, 14.5, 6, { r: 1.8 }); station(23, 9.5, 3.6);
    balloon(16, -3, 15, 1.1);
    txt(P(9, 24.5), 'Low rows, −0.8 °C', 'halo tf', 'middle', 0, 4);
  },

  // the story: four fields, told in four steps
  story() { STF.forEach(([x, y, , , , col], i) => plot(x, y, 9, 9, { rows: [5, 4, 6, 7][i], dir: i % 2 ? 'y' : 'x', wash: col })); },
  st1() { STF.forEach(([x, y, n]) => txt(P(x + 4.5, y + 4.5), n, 'halo big', 'middle', 0, 5)); },
  st2() {
    wash(oval(16.5, 16.5, 3.6, 1, 1), C.frost, 2);
    STF.forEach(([x, y, , t, c]) => txt(P(x + 4.5, y + 4.5), t, `halo big ${c}`, 'middle', 0, 5));
  },
  st3() { wash(oval(16.5, 16.5, 3.6, 1, 1), C.frost, 2); ring(16.5, 16.5, 6.2, 0, { c: 'f', w: S.w * 1.4 }); },
  st4() { fan(18.6, 15.2, 6, { r: 1.8 }); txt(P(14.2, 19.2), 'Held at 0.4 °C', 'halo big w', 'middle', 0, 5); },
  // the farm from straight above, for the product map
  plan: { flat: 1, draw(W, H) {
    const F = [[0, 0, 190, 120, 2], [200, 0, 210, 120, 0], [420, 0, 180, 140, 3], [0, 130, 160, 170, -1], [170, 130, 240, 170, 1], [420, 150, 180, 150, 2]];
    F.forEach(([x, y, w, h, lv], i) => {
      const p = [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 2], [x + 2, y + h - 2]]; p.forEach((v, k) => seg(v, p[(k + 1) % 4], { w: 1.3 }));
      for (let k = 1; k < 6; k++) seg(i % 2 ? [x + w * k / 6, y + 6] : [x + 6, y + h * k / 6], i % 2 ? [x + w * k / 6, y + h - 6] : [x + w - 6, y + h * k / 6], { w: .7, ov: 1, p2: 0 });
      if (lv) hatch(p, [0, 7, 5, 3.5][Math.abs(lv)] || 3, -.8, { c: lv < 0 ? 'f' : '', w: lv < 0 ? .9 : .6 });
    });
    [[80, 215, 'Low rows', '−0.8 °C', 'tf'], [290, 215, 'East block', '0.9 °C', ''], [510, 60, 'Hilltop', '2.5 °C', '']].forEach(([x, y, a, b, c]) => { OUT.push({ dot: [x, y] }); txt([x, y], a, 'halo', 'start', 9, 3); txt([x, y], b, `halo ${c}`, 'start', 9, 16); });
  } },
  curve: { flat: 1, draw(W, H) {
    const temps = [6.8, 5.9, 4.6, 3.6, 3.1, 2.4, 1.2, .2, -.5, -.8, -.2, 1.5, 3.2], z = H - 46, Y = t => z - t * 11, X = i => 4 + i * (W - 8) / 12;
    for (let x = 2; x < W - 30; x += 8) seg([x, z], [x + 3.5, z], { w: .9, ov: 0, p2: 0 });
    txt([W, z], '0 °C', 'g', 'end', 0, -5);
    const pts = temps.map((t, i) => [X(i), Y(t)]); crv(pts, { w: 1.5, j: .2 });
    crv(pts.slice(7, 11), { w: 2.2, c: 'f', j: .1 });
    disc([X(9), Y(-.8)], 3, { c: 'f', w: 1.3 });
    txt([X(9), Y(-.8)], '−0.8 °C at 04:10', 'tf', 'middle', 0, 18);
    [['18:00', 0, 'start'], ['00:00', 6, 'middle'], ['06:00', 12, 'end']].forEach(([s, i, a]) => txt([X(i), H - 4], s, 'g', a));
  } },
  window: { flat: 1, draw(W) {
    seg([0, 40], [W, 40], { w: 1.1, ov: 0 });
    [['00:00', 0, 'start'], ['04:00', W / 3, 'middle'], ['08:00', W * 2 / 3, 'middle'], ['12:00', W, 'end']].forEach(([s, x, a]) => { seg([x, 40], [x, 45], { ov: 0, p2: 0, w: 1 }); txt([x, 62], s, 'g', a); });
    const a = W * 5.5 / 12, b = W * 8 / 12, p = [[a, 16], [b, 16], [b, 34], [a, 34]]; p.forEach((v, k) => seg(v, p[(k + 1) % 4], { w: 1.2 })); hatch(p, 3, -1.1);
  } },
  // icons: the same pencil, small
  'i-field': () => plot(0, 0, 10, 10, { rows: 4 }),
  'i-vines': () => vines(0, 0, 10, 8, 3),
  'i-tile': () => { plot(0, 0, 10, 10, { rows: 3 }); balloon(5, 5, 9, 1.4); },
  'i-station': () => station(0, 0, 2.6),
  'i-gauge': () => gauge(0, 0, 1, 2.4, 1.6),
  'i-spray': () => { box(0, 0, .6, 2.2, 1.6, 1.4, { gap: 2 }); ring(.4, 0, .55, .55, { sy: .6 }); W3([-.2, -2.5, 1.1], [-.2, 4, 1.1], { p2: 0 }); },
  'i-night': { flat: 1, draw(W) { moon([W / 2, W / 2], W * .34); } },
  'i-sun': { flat: 1, draw(W) { seg([W * .08, W * .7], [W * .92, W * .7], { ov: .6, p2: 0 }); sunrise([W / 2, W * .7], W * .2); } },
  'i-frost': { flat: 1, draw(W) { snow([W / 2, W / 2], W * .38); } },
  'i-text': { flat: 1, draw(W) { disc([W / 2, W * .44], W * .38, { sy: .8 }); seg([W * .3, W * .7], [W * .18, W * .92], { ov: .4, p2: 0 }); seg([W * .18, W * .92], [W * .44, W * .78], { ov: .4, p2: 0 }); } },
  'i-right': { flat: 1, draw(W) { seg([W * .15, W / 2], [W * .85, W / 2], { ov: .4, p2: 0 }); seg([W * .6, W * .25], [W * .85, W / 2], { ov: .3, p2: 0 }); seg([W * .6, W * .75], [W * .85, W / 2], { ov: .3, p2: 0 }); } },
  'i-down': { flat: 1, draw(W) { seg([W * .2, W * .2], [W * .8, W * .8], { ov: .4, p2: 0 }); seg([W * .8, W * .4], [W * .8, W * .8], { ov: .3, p2: 0 }); seg([W * .4, W * .8], [W * .8, W * .8], { ov: .3, p2: 0 }); } },
};

function draw(svg) {
  const name = svg.dataset.s, sc = SCENES[name];
  if (!sc) return;
  const W = +svg.getAttribute('width'), H = +svg.getAttribute('height'), small = W < 60;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const sd = [...name + W + H].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483646 + 1;
  Object.assign(S, { w: +(svg.dataset.w || (small ? 1.25 : 1.15)), ov: small ? .7 : 2.4, p2: small ? 0 : .3 }); WASH = !small && !('nowash' in svg.dataset); WI = 0;
  if (sc.flat) { seed = sd; OUT = []; CLIP = 0; sc.draw(W, H); }
  else {
    // measure, then fit the drawing into its box
    Object.assign(S, { s: 1, ox: 0, oy: 0, fit: true, box: [1e9, 1e9, -1e9, -1e9] }); seed = sd; OUT = []; (SCENES[svg.dataset.fit] || sc)();
    const b = S.box, pad = small ? 2 : +(svg.dataset.pad || 10), k = Math.min((W - pad * 2) / (b[2] - b[0]), (H - pad * 2) / (b[3] - b[1]));
    Object.assign(S, { fit: false, s: k, ox: (W - (b[2] - b[0]) * k) / 2 - b[0] * k, oy: (H - (b[3] - b[1]) * k) / 2 - b[1] * k });
    seed = sd; OUT = []; CLIP = 0; sc();
  }
  const id = svg.id || (svg.id = 'sk' + Math.random().toString(36).slice(2, 7));
  let t = .1, defs = '', s = '', top = '', wsh = [], spin = {};
  const speed = +(svg.dataset.speed || 1);
  OUT.forEach(k => {
    if (k.wash) { wsh.push(`<path d="${k.wash}" class="ws" data-pr="${k.pr}" style="fill:${k.col};--d:${(t + .15).toFixed(2)}s"/>`); return; }
    if (k.defs) { defs += k.defs.replace(/id="(h\d+)"/, `id="${id}-$1"`); return; }
    if (k.raw) { top += k.raw.replace('class="fl"', `class="fl" style="--d:${t.toFixed(2)}s"`); t += .4; return; }
    if (k.fill) { top += `<path class="fl" d="${k.fill}" style="--d:${t.toFixed(2)}s"/>`; t += .16; return; }
    if (k.dot) { top += `<circle class="fl" cx="${f(k.dot[0])}" cy="${f(k.dot[1])}" r="3" style="--d:${t.toFixed(2)}s"/>`; return; }
    if (k.txt) { top += `<text class="${k.c}" x="${f(k.x)}" y="${f(k.y)}" text-anchor="${k.a}" style="--d:${t.toFixed(2)}s">${k.txt}</text>`; return; }
    const dur = Math.min(.45, .06 + k.l / 700) * speed;
    const tgt = k.spin ? (spin[k.spin.join()] ??= { c: k.spin, s: '', t: 0 }) : null;
    const ps = `<path pathLength="1" d="${k.d}" stroke-width="${f(k.w * (k.clip ? 1.5 : 2.1))}"${k.c ? ` class="${k.c}"` : ''}${k.clip ? ` clip-path="url(#${id}-${k.clip})"` : ''} style="--d:${t.toFixed(2)}s;--t:${dur.toFixed(2)}s"/>`;
    if (tgt) { tgt.s += ps; tgt.t = t + dur; } else s += ps;
    t += k.clip ? dur * .12 : k.quick ? dur * .2 : dur * (k.l < 12 ? .2 : .42);
  });
  const br = `${id}-brush`;
  defs += `<filter id="${br}" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${(+sd || 7) % 97}" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="${((+sd || 7) * 7) % 89}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 4.9" result="m"/>
    <feComposite in="d" in2="m" operator="in"/>
  </filter>`;
  Object.values(spin).forEach(g => { s += `<g class="spin" style="transform-origin:${f(g.c[0])}px ${f(g.c[1])}px;--sd:${(g.t + .2).toFixed(2)}s">${g.s}</g>`; });
  wsh.sort((a, b) => +a.match(/data-pr="(\d)/)[1] - +b.match(/data-pr="(\d)/)[1]);
  if (wsh.length) { defs += gouache(`${id}-g`, sd); svg.classList.add('washed'); }
  const wl = wsh.length ? `<g filter="url(#${id}-g)">${wsh.join('')}</g>` : '';
  svg.innerHTML = OUT.some(k => k.raw) ? `<defs>${defs}</defs>${wl}${s}${top}` : `<defs>${defs}</defs>${wl}<g filter="url(#${br})">${s}</g>${top}`;
  svg.dataset.dur = t.toFixed(2);
}
// the mark: the balloon from the wordmark, rising over three rows of field
const markSVG = () => `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><g transform="translate(32 32) scale(.98) translate(-68.5 -47.3)" stroke="currentColor" stroke-linecap="round"><circle cx="69" cy="33.5" r="12.6" stroke-width="6.2"/><path d="M69 46.4V55.5" stroke-width="5"/><path d="M61 60.6L83 65.6" stroke-width="2.8"/><path d="M56.5 65.4L84 71.6" stroke-width="2.8"/><path d="M53 70.4L81 76.6" stroke-width="2.8"/></g></svg>`;
$$('[data-mark]').forEach(el => { el.innerHTML = markSVG(); });
$$('.sk').forEach(draw);


/* ---------- the ground: isobars, a weather map under every frame ---------- */
function isobars(fr, n) {
  const W = fr.offsetWidth, H = fr.offsetHeight, st = 6;
  let sd = 97 + n * 131; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const C = Array.from({ length: 4 }, () => ({ x: r() * W * 1.3 - W * .15, y: r() * H * 1.3 - H * .15, a: (r() < .5 ? -1 : 1) * (.6 + r()), s: (.25 + r() * .35) * Math.max(W, H) }));
  const v = (x, y) => C.reduce((t, c) => t + c.a * Math.exp(-((x - c.x) ** 2 + (y - c.y) ** 2) / (2 * c.s * c.s)), 0) + Math.sin(x / W * 2.1 + n) * .08;
  const nx = Math.ceil(W / st) + 1, ny = Math.ceil(H / st) + 1, g = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g.push(v(i * st, j * st));
  let d = '';
  for (let L = -2.4; L <= 2.4; L += .14) {
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i + 1], e = g[(j + 1) * nx + i];
      const k = (a > L) | (b > L) << 1 | (c > L) << 2 | (e > L) << 3;
      if (!k || k === 15) continue;
      const x = i * st, y = j * st, t = (p, q) => (L - p) / (q - p);
      const T = [x + st * t(a, b), y], R = [x + st, y + st * t(b, c)], B = [x + st * t(e, c), y + st], Lf = [x, y + st * t(a, e)];
      const S = { 1: [Lf, T], 2: [T, R], 3: [Lf, R], 4: [R, B], 5: [Lf, T, R, B], 6: [T, B], 7: [Lf, B], 8: [Lf, B], 9: [T, B], 10: [T, R, Lf, B], 11: [R, B], 12: [Lf, R], 13: [T, R], 14: [Lf, T] }[k];
      for (let m = 0; m < S.length; m += 2) d += `M${S[m][0].toFixed(1)} ${S[m][1].toFixed(1)}L${S[m + 1][0].toFixed(1)} ${S[m + 1][1].toFixed(1)}`;
    }
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'iso'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>`;
  fr.prepend(svg);
}
/* ---------- frames play when they come into view ---------- */
if (!document.body.classList.contains('export') && !document.body.classList.contains('video')) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .4 });
  $$('.fr').forEach(fr => io.observe(fr));
}
if (document.body.classList.contains('video')) $$('.fr').forEach(fr => fr.classList.add('on'));
window.seek = (id, t) => { document.getElementById(id).getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = t * 1000; }); };
window.sceneLength = id => Math.max(...$$('.sk, .pt', document.getElementById(id)).map(s => +s.dataset.dur || 0), 0);

/* ---------- painted pieces: gouache, dry brush, the subject is the paper ---------- */
const PAINT = {
  blank: { c: '#3567C8', draw: (W, H) => ({ field: rough(W, H), white: [], ink: [] }) },
  vines: { c: '#3C8A4F', draw: (W, H) => ({ field: rough(W, H),
    white: [[40, 150], [105, 163], [170, 176], [235, 189], [300, 202]].map(([b, t]) => `M${b - 13} ${H}L${b + 13} ${H}L${t + 2.5} 64L${t - 2.5} 64Z`).concat([`M0 0L${W} 0L${W} 58C${W * .7} 52 ${W * .3} 54 0 60Z`]),
    ink: [] }) },
  frost: { c: '#3567C8', draw: (W, H) => { const cx = W / 2, cy = H / 2, L = 112, wl = [];
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + .12, dx = Math.cos(a), dy = Math.sin(a); wl.push([`M${cx - dx * L} ${cy - dy * L}L${cx + dx * L} ${cy + dy * L}`, 15]);
      for (const s of [1, -1]) { const px = cx + s * dx * L * .62, py = cy + s * dy * L * .62;
        for (const b of [.7, -.7]) { const ba = a + (s > 0 ? 0 : Math.PI) + b; wl.push([`M${px} ${py}L${px + Math.cos(ba) * 34} ${py + Math.sin(ba) * 34}`, 10]); } } }
    return { field: rough(W, H), white: [], wl, ink: [`M${cx} ${cy - 9}a9 9 0 1 1-0.1 0Z`] }; } },
  station: { c: '#D49A2E', draw: (W, H) => ({ field: rough(W, H),
    white: [`M166 96L176 96L180 ${H}L162 ${H}Z`, `M138 150L206 146L208 196L140 198Z`, `M130 82a13 13 0 1 1-26 0a13 13 0 1 1 26 0Z`, `M240 86a13 13 0 1 1-26 0a13 13 0 1 1 26 0Z`, `M184 58a13 13 0 1 1-26 0a13 13 0 1 1 26 0Z`],
    wl: [[`M118 84L226 88`, 7], [`M171 60L171 100`, 7]],
    ink: [[164], [174], [184]].map(([y]) => `M150 ${y}L196 ${y - 1}L196 ${y + 3}L150 ${y + 4}Z`) }) },
  dawn: { c: '#E0603A', draw: (W, H) => { const cx = W / 2, cy = H - 12, wl = [];
    for (let k = 0; k < 7; k++) { const a = Math.PI * (k + 1) / 8, dx = -Math.cos(a), dy = -Math.sin(a); wl.push([`M${cx + dx * 84} ${cy + dy * 84}L${cx + dx * 112} ${cy + dy * 112}`, 9]); }
    return { field: rough(W, H), white: [`M${cx + 66} ${cy + 8}L${cx + 66} ${cy}a66 66 0 1 0-132 0L${cx - 66} ${cy + 8}Z`], wl, ink: [] }; } },
  stake: { c: '#2F6E43', draw: (W, H) => ({ field: rough(W, H),
    white: [`M163 140L177 140L180 ${H}L160 ${H}Z`, `M104 70L236 64L240 146L106 150Z`],
    ink: [`M134 98L206 95L206 103L134 106Z`, `M134 116L184 114L184 122L134 124Z`] }) },

  night: { c: '#3567C8', draw: (W, H) => ({
    field: `M14 16C90 9 200 13 287 10C291 90 286 200 290 290L10 289C13 200 8 90 14 16Z`,
    white: [`M30 290C40 236 80 206 150 200C220 196 262 226 272 290Z`, `M232 84a28 28 0 1 1-56 0a28 28 0 1 1 56 0Z`],
    colour: [],
    ink: [[106, 236], [150, 228], [194, 236]].map(([x, y]) => `M${x - 3.6} ${y}L${x + 3.6} ${y}L${x + 3.2} ${y + 26}L${x - 3.2} ${y + 26}Z`) }) },
  fan: { c: '#E9822A', draw: (W, H) => ({
    field: `M12 14C110 8 240 12 328 9C333 80 327 170 331 241L11 243C14 170 8 80 12 14Z`,
    white: [`M164 92L176 92L186 243L154 243Z`, `M170 86C140 78 96 60 64 40C58 36 60 30 68 32C104 44 146 66 172 78Z`, `M170 86C200 94 244 112 276 132C282 136 280 142 272 140C236 128 194 108 168 94Z`],
    colour: [],
    ink: [`M170 78a8 8 0 1 1-0.1 0Z`] }) },
  lost: { c: '#3C8A4F', draw: (W, H) => ({
    field: `M12 13C110 8 230 12 328 9C332 90 327 190 331 280L10 282C13 190 8 90 12 13Z`,
    white: [`M248 96a50 50 0 1 1-100 0a50 50 0 1 1 100 0Z`],
    colour: [],
    line: [`M198 150C196 170 210 184 200 204C192 220 204 232 212 240`],
    ink: [`M198 146a5 5 0 1 1-0.1 0Z`] }) },
};
function gouache(fid, sd) { const id = fid.slice(0, -2); return `    <filter id="${fid}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${sd % 89}" result="e"/>
      <feDisplacementMap in="SourceGraphic" in2="e" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="4.5" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency=".025 .55" numOctaves="3" seed="${sd % 61}" result="n"/>
      <feComposite in="b" in2="n" operator="arithmetic" k2="2.2" k3="-1.3" k4="-.15" result="r"/>
      <feComponentTransfer in="r" result="rt"><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer>
      <feComposite in="d" in2="rt" operator="in" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency=".012 .045" numOctaves="4" seed="${sd % 37}" result="m"/>
      <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .34 0 0 0 -.11" result="ma"/>
      <feComposite in="ma" in2="shape" operator="in" result="dark"/>
      <feTurbulence type="fractalNoise" baseFrequency=".006 .2" numOctaves="3" seed="${sd % 53}" result="s"/>
      <feColorMatrix in="s" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .42 0 0 0 -.21" result="sa"/>
      <feComposite in="sa" in2="shape" operator="in" result="light"/>
      <feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="${sd % 41}" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -30 0 0 0 24.6" result="ga"/>
      <feMerge result="all"><feMergeNode in="shape"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge>
      <feComposite in="all" in2="ga" operator="in"/>
    </filter>`; }
function rough(W, H) { const i = 12;
  return `M${i + 2} ${i + 3}C${W * .3} ${i - 3} ${W * .65} ${i + 2} ${W - i} ${i - 1}C${W - i + 4} ${H * .3} ${W - i - 2} ${H * .65} ${W - i + 2} ${H - i}C${W * .6} ${H - i + 3} ${W * .3} ${H - i - 2} ${i - 2} ${H - i + 1}C${i + 1} ${H * .65} ${i - 3} ${H * .3} ${i + 2} ${i + 3}Z`; }
function paint(svg) {
  const p = PAINT[svg.dataset.p]; if (!p) return;
  const W = +svg.getAttribute('width'), H = +svg.getAttribute('height'), s = p.draw(W, H);
  const id = 'pt-' + svg.dataset.p, sd = [...svg.dataset.p].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // the brush sweeps across the sheet in wide strokes, left to right, top to bottom
  const rows = 5, sw = H / rows * 1.5; let t = .15, msk = '';
  for (let r = 0; r < rows; r++) {
    const y = H * (r + .5) / rows, d = r % 2 ? `M${W + 20} ${y}L-20 ${y + 6}` : `M-20 ${y}L${W + 20} ${y + 6}`;
    msk += `<path pathLength="1" d="${d}" stroke-width="${sw.toFixed(0)}" style="--d:${t.toFixed(2)}s;--t:.5s"/>`; t += .3;
  }
  const inkT = t + .2;
  svg.innerHTML = `<defs>
    ${gouache(`${id}-g`, sd)}
    <filter id="${id}-e" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="${sd % 71}" result="e"/>
      <feDisplacementMap in="SourceGraphic" in2="e" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="2" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency=".04 .7" numOctaves="3" seed="${sd % 29}" result="n"/>
      <feComposite in="b" in2="n" operator="arithmetic" k2="2.2" k3="-1.3" k4="-.15" result="r"/>
      <feComponentTransfer in="r" result="rt"><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer>
      <feComposite in="d" in2="rt" operator="in"/>
    </filter>
    <mask id="${id}-m" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${W + 80}" height="${H + 80}"><g class="msk">${msk}</g></mask>
  </defs>
  <g mask="url(#${id}-m)">
    <path d="${s.field}" fill="${p.c}" filter="url(#${id}-g)"/>
    <g filter="url(#${id}-e)" fill="#fff">${s.white.map(d => `<path d="${d}"/>`).join('')}${(s.line || []).map(d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`).join('')}${(s.wl || []).map(([d, w]) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/>`).join('')}</g>
    <g filter="url(#${id}-g)" fill="none" stroke="${p.c}" stroke-linecap="round">${(s.colour || []).map(([d, w]) => `<path d="${d}" stroke-width="${w}"/>`).join('')}</g>
  </g>
  <g filter="url(#${id}-e)">${s.ink.map(d => `<path class="ink" d="${d}" fill="#1D1D16" style="--d:${inkT.toFixed(2)}s"/>`).join('')}</g>`;
  svg.dataset.dur = (inkT + .4).toFixed(2);
}

$$('.pt').forEach(paint);

/* pages without frames: each drawing plays when it scrolls into view */
{ const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .35 });
  $$('svg.sk, svg.pt').filter(s => !s.closest('.fr') && !s.classList.contains('how__o')).forEach(s => io.observe(s)); }

/* the farm pins while you scroll, and the story unfolds over it */
{ const how = $('#how');
  if (how) {
    const O = $$('.how__o', how), caps = $$('.how__c', how), msgs = $$('.how__msg', how), N = caps.length;
    let cur = -2;
    const set = k => {
      if (k === cur) return; cur = k;
      O.forEach(s => { const on = +s.dataset.step === k; if (on) { draw(s); s.classList.remove('on'); s.getBoundingClientRect(); s.classList.add('on'); } s.classList.toggle('vis', on); });
      caps.forEach((c, i) => c.classList.toggle('is-on', i === k));
      msgs.forEach(m => m.classList.toggle('is-on', (m.dataset.steps || '').split(',').includes(String(k))));
      how.style.setProperty('--k', k);
    };
    const tick = () => { const r = how.getBoundingClientRect(), p = -r.top / (r.height - innerHeight); set(p < .01 ? -1 : Math.min(N - 1, Math.floor(p * N))); };
    addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
  }
}

})();
