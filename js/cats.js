// The cats: Egyptian Maus, spotted and short-haired. They breathe, sway their tails, flick an ear, blink when they feel like it, and look at the visitor.
// The same animal can be had carved in stone.
import * as THREE from '../lib/three.module.min.js';
import { damp } from './effects.js';
import { put, weld } from './shapes.js';
import { sculpt, field, limb, lump, both, pelt, layers, furMaterial } from './sculpt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rnd = i => Math.abs(Math.sin(i * 91.7) * 47.3) % 1;
let count = 0, worn = 0;
// Every cat shares one set of shapes, made the first time it is asked for
const cut = {}, shape = (k, make) => (cut[k] ??= make());

// ---------- Anatomy ----------
// Sitting height 1.9 m, about four times life. Vertex colours are not colours but amounts: [how pale, how bright, how bare], so one shape serves every coat.
const EYE = [.063, .012, .102], R = .038, JOINT = [.47, .06, -.06], tail = [[0, .13, -.44], [.2, .075, -.56], [.4, .065, -.42], [.475, .06, -.2], JOINT], end = [[0, 0, 0], [0, 0, .19], [-.05, .005, .37], [-.15, .012, .52], [-.27, .02, .6]];
const BIG = 1.14, grown = g => { g.scale(BIG, BIG, BIG); for (const m of g.morphAttributes.position || []) for (let i = 0; i < m.array.length; i++) m.array[i] *= BIG; return g; }, rope = (pts, r0, r1, o) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 9, at = i => c.getPoint(i / n).toArray(), r = i => r0 + (r1 - r0) * i / n; return Array.from({ length: n }, (_, i) => limb(at(i), at(i + 1), r(i), r(i + 1), o)); };
const BODY = () => [
  lump([0, .8, .06], [.205, .36, .235], { turn: [-.22, 0, 0], k: .1 }), lump([0, .42, -.2], [.235, .34, .29], { turn: [-.35, 0, 0], k: .12 }), lump([0, .21, -.35], [.21, .2, .21], { k: .1 }), limb([0, 1.12, -.03], [0, .45, -.33], .13, .17, { k: .16 }), // ribs, belly, rump, spine
  limb([0, 1.05, .08], [0, 1.46, .065], .215, .145, { k: .14 }), lump([0, .92, .17], [.12, .24, .12], { turn: [-.05, 0, 0], k: .14 }), limb([0, .92, .17], [0, .6, .195], .125, .135, { k: .14 }), // neck and breastbone
  both(lump([.12, 1.05, .05], [.075, .2, .13], { turn: [-.3, 0, .16], k: .12 }), limb([.13, .9, .17], [.135, .64, .17], .085, .072, { k: .12 }), // shoulder blade, upper arm
    limb([.135, .64, .18], [.115, .24, .33], .068, .046, { k: .05 }), limb([.115, .24, .33], [.112, .075, .37], .046, .045, { k: .03 }), lump([.112, .055, .405], [.062, .048, .085], { k: .03 }), // forearm, wrist, paw
    lump([.225, .3, -.13], [.135, .27, .3], { turn: [-.35, -.1, .1], k: .08 }), lump([.27, .3, .1], [.075, .11, .09], { k: .07 }), limb([.265, .055, -.3], [.27, .05, .18], .055, .05, { k: .04 }), lump([.27, .05, .2], [.065, .046, .085], { k: .03 })), // thigh, knee, hind foot
  rope(tail, .07, .05, { k: .05 })].flat(9);
const PAWS = () => both([[.112, .43], [.27, .235]].map(([x, z]) => [-1.5, -.5, .5, 1.5].map(i => lump([x + i * .029, .036, z + .045 - Math.abs(i) * .011], [.0175, .031, .042], { k: .008 }))));
const HEAD = () => [
  lump([0, .035, -.03], [.146, .13, .16], { k: .06 }), lump([0, .055, .07], [.1, .08, .085], { k: .05 }), limb([0, .045, .125], [0, -.022, .212], .04, .027, { k: .045 }), // skull, brow, nose
  both(lump([.078, .008, .058], [.074, .062, .074], { k: .04 }), limb([.03, .056, .118], [.1, .062, .085], .018, .019, { k: .035 }), lump([.1, -.048, .035], [.066, .064, .088], { k: .05 }), lump([.032, -.066, .19], [.038, .032, .042], { k: .02 }), lump([.1, .105, -.04], [.05, .046, .036], { k: .05 })), // cheekbones, whisker pads, roots of the ears
  limb([0, -.094, .15], [0, -.095, .02], .038, .078, { k: .045 }), lump([0, -.1, .185], [.032, .026, .034], { k: .016 }), limb([0, -.02, -.07], [0, -.2, -.045], .12, .105, { k: .08 }), // jaw, chin, neck
  both(lump(EYE, R, { cut: true, k: .008 }), limb(EYE, onBall(1, 0, 0, R * 2).toArray(), R * .8, R * .95, { cut: true, k: .008 })), limb([0, -.066, .25], [0, -.085, .24], .003, .003, { cut: true, k: .012 })].flat(9);

// How pale, how bright, how bare, and how long the hair is
function onBody(x, y, z, a, b, c, o) { const low = Math.abs(x) > .3 && z < 0 || z < -.45 ? 0 : 1 - step(.1, .3, y), chest = step(-.2, 1, c) * step(.35, 1.25, y); o[0] = clamp(chest * .55 + step(.1, .8, -b) * .6 + low * .12); o[1] = 1 - .3 * step(.2, .8, -c) * step(.2, .7, b + .4); o[2] = 0; o[3] = .036 * (1 - low * .82) * (z > .12 && y < .7 ? .6 : 1) * (1 - .5 * step(1.2, 1.5, y)); }
function onHead(x, y, z, a, b, c, o) {
  const X = Math.abs(x), e = Math.hypot((X - EYE[0]) * .9, (y - EYE[1]) * 1.25, (z - EYE[2] - .03) * .5), muzzle = step(.15, .215, z) * step(-.02, -.055, y), chin = step(-.075, -.12, y) * step(-.02, .1, z);
  o[0] = clamp(Math.max(muzzle * .95, chin, step(-.09, -.15, y) * step(.25, .8, c) * .8, (1 - step(.038, .058, e)) * .4, step(.1, .02, Math.hypot(X - .06, y + .05, z - .17)) * .5)); o[1] = 1; o[2] = 0; o[3] = (.0065 + .017 * step(.15, -.02, z)) * (1 - step(.02, .012, Math.hypot(X, (y + .036) * 1.3, z - .235)));
}
// Where a point lies on the sheet of markings: bodies are drawn from the side, faces from the front
const SHEET = { body: (x, y, z) => [(z + x * .13 + .7) / 2.8, y / 1.7], head: (x, y) => [.5 + (x + .25), (y + .25) / .5], tip: (x, y, z) => [(z - x * .5 + .1) / 2, .97], stone: (x, y, z) => [Math.atan2(Math.abs(x), z + .05) * .32, y - z * .3], none: () => [.52, .02], fine: () => [.505, .02] };
function lay(g, how) { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) u.set(SHEET[how](p.getX(i), p.getY(i), p.getZ(i)), i * 2); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }
const daub = (g, r, b, k) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, b, k], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const plain = g => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); return o; };
// Twelve shells, ordered so that the first three, or six, are evenly spread too. Then a cat further off can wear fewer of them.
function coat(g) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .0035, p.getY(i) + n.getY(i) * .0035, p.getZ(i) + n.getZ(i) * .0035); // clear of the finer skin beneath
  const f = pelt(g, 12); f.setAttribute('shell', new THREE.InstancedBufferAttribute(Float32Array.from([12, 8, 4, 10, 6, 2, 11, 9, 7, 5, 3, 1], v => v / 12), 1)); return f; }

// An ear: a thin leaf of skin rolled into a cup, furry behind and nearly bare inside
function earShape(s) {
  const nu = 14, nv = 12, P = [], C = [], I = [], row = nu * 2 + 2;
  for (let j = 0; j <= nv; j++) for (let q = 0; q < row; q++) {
    const inner = q > nu, u = (inner ? row - 1 - q : q) / nu * 2 - 1, v = j / nv, w = .09 * (1 - v ** 1.7) ** .7 * (1 + .1 * Math.sin(v * 3)) + .004, f = u * (1.25 - v * .45), d = (.062 * (1 - v) + .008), t = inner ? .009 * (1 - Math.abs(u) ** 6) : 0;
    P.push(s * (w * Math.sin(f) / Math.sin(1.25 - v * .45) + v * .028), v * .2 - .045 - (1 - v) * .03 * Math.abs(u), .03 - d * Math.cos(f) + t - v * .012); const deep = inner ? step(1, .55, Math.abs(u)) : 0; C.push(inner ? .75 * (1 - deep) : .05, inner ? 1 - .45 * deep * (1 - v) : 1 - .5 * step(.75, 1, v), deep * .85);
  }
  for (let j = 0; j < nv; j++) for (let q = 0; q < row; q++) { const a = j * row + q, b = j * row + (q + 1) % row, c = a + row, d = b + row; s > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const hair = (from, to, sag, r, C, how = 'fine') => { const c = new THREE.QuadraticBezierCurve3(V(...from), V((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag, (from[2] + to[2]) / 2), V(...to)), g = new THREE.TubeGeometry(c, 7, 1, 3), p = g.attributes.position, m = V(0, 0, 0); for (let i = 0; i < p.count; i++) { const t = (i >> 2) / 7; c.getPoint(t, m); const k = r * (1 - t * .85); p.setXYZ(i, m.x + (p.getX(i) - m.x) * k, m.y + (p.getY(i) - m.y) * k, m.z + (p.getZ(i) - m.z) * k); } return daub(lay(g, how), ...C); };

// The eye looks a little outward and its outer corner sits higher. `a` across and `b` up are angles on the ball.
const gaze = new THREE.Matrix4(), onBall = (s, a, b, r) => V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(r).applyMatrix4(gaze.makeRotationFromEuler(new THREE.Euler(-.02, .32, .34, 'YXZ'))).add(V(...EYE)).multiply(V(s, 1, 1));
function eyeShape() {
  const P = [], N = [], U = [], I = [], v = V(0, 0, 0); for (const s of [-1, 1]) { const k = P.length / 3; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 24; j++) { const t = i / 10 * 1.45, f = j / 24 * 6.2832, x = Math.sin(t) * Math.cos(f), y = Math.sin(t) * Math.sin(f), a = Math.atan2(x, Math.cos(t)), b = Math.asin(y); const p = onBall(s, a, b, R); P.push(...p); v.copy(p).sub(V(s * EYE[0], EYE[1], EYE[2])).normalize(); N.push(...v); U.push((v.x * .99 - s * v.z * .14) * .5 + .5, v.y * .5 + .5); if (i < 10 && j < 24) { const q = k + i * 25 + j; s > 0 ? I.push(q, q + 25, q + 1, q + 1, q + 25, q + 26) : I.push(q, q + 1, q + 25, q + 1, q + 26, q + 25); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// Lids: a ring of skin from the wet dark rim out to under the fur. The second shape is the same ring shut.
function lidShape() {
  const n = 40, m = 6, P = [], Q = [], B = [], C = [], I = [], c = [0, 0, 0, 0], skin = field(HEAD().filter(p => !p.cut)); // the skin the lids run out into
  for (const s of [-1, 1]) { const k = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const f = i / n * 6.2832, x = Math.cos(f), y = Math.sin(f), t = (j / m) ** 1.4, a0 = x * 1.02, up = y > 0, b0 = (up ? .5 : .6) * Math.sign(y) * Math.abs(y) ** 1.3 * (up ? 1 + x * .12 : 1 - x * .1), out = 1.42, bs = -.2 * (1 - x * x) - Math.sign(y) * .03, r = R * (j === 0 ? 1.002 : 1.05 - t * t * .09), g = t ** .85, sit = v => { const n = v.clone().sub(V(s * EYE[0], EYE[1], EYE[2])).normalize(); for (let q = 0, k = 1; q < 6; q++) { const d = skin(v.x, v.y, v.z) - .001 - .002 * (1 - t); if (!q) k = d < 0 ? step(0, .1, t) : step(.35, 1, t); v.addScaledVector(n, -d * k * .8); } const o = V(s * EYE[0], EYE[1], EYE[2]), l = v.distanceTo(o); return v.sub(o).multiplyScalar(Math.max(R * (j ? 1.03 - t * .03 : 1.002), Math.min(R * 1.28, l)) / l).add(o); };
    const A = a0 + (x * out - a0) * g, b = b0 + (y * out - b0) * g, shut = bs + (y * out - bs) * g, p = sit(onBall(s, A, b, r)), q = sit(onBall(s, A, shut, r + R * .13)), h = sit(onBall(s, A, (b + shut) / 2, r + R * .13)).sub(p.clone().add(q).multiplyScalar(.5)); P.push(...p); Q.push(...q.sub(p)); B.push(...h);
    onHead(p.x, p.y, p.z, 0, 0, 1, c); j < 2 ? C.push(0, .07, 1) : C.push(Math.max(.15, c[0] * .6), t < .2 ? .5 : .95, 0); if (j < m && i < n) { const o = k + j * (n + 1) + i, w = o + n + 1; s > 0 ? I.push(o, w, o + 1, o + 1, w, w + 1) : I.push(o, o + 1, w, o + 1, w + 1, w); }
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); lay(g, 'head'); g.shut = Q; g.bulge = B; return g;
}
const NOSE = () => [lump([0, -.034, .232], [.02, .0115, .009], { k: .006 }), both(lump([.013, -.041, .232], [.0105, .009, .01], { k: .005 })), limb([0, -.045, .236], [0, -.058, .237], .009, .004, { k: .01 }), both(lump([.0125, -.044, .246], [.0045, .0036, .008], { cut: true, k: .003, turn: [0, .3, .5] }))].flat(9);
// Everything small on the face in one piece: lids, nose, whiskers, brows
function features() {
  const lids = lidShape(), nose = daub(sculpt(NOSE(), { cell: .0045 }), 0, .8, 1), W = [];
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const r = i % 4, h = i / 4 | 0, a = .1 - h * .24 + rnd(i) * .1, l = .15 + rnd(i + 5) * .09; W.push(hair([s * (.045 + r * .008), -.055 - h * .013, .222 - r * .012], [s * (.05 + l), -.07 + a * l * 1.6, .2 - l * (.25 + r * .16)], .02, .0011, [1, 1.15, 0], 'none')); } for (let i = 0; i < 3; i++) W.push(hair([s * (.055 + i * .012), .075, .14], [s * (.09 + i * .03), .16 - i * .015, .18], .012, .0009, [1, .7, 0])); }
  const g = weld([lids, nose, ...W]), n = g.attributes.position.count * 3, grow = a => { const f = new Float32Array(n); f.set(a); return new THREE.BufferAttribute(f, 3); }; g.morphAttributes.position = [grow(lids.shut), grow(lids.bulge)]; g.morphTargetsRelative = true; return g;
}

// ---------- Coats ----------
// The markings of a Mau, dark on light: spots on the flanks, bars on the legs, necklaces, and the M on the brow
function markings() {
  const c = document.createElement('canvas'), S = c.width = c.height = 1024, q = c.getContext('2d'); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; q.fillStyle = '#000'; q.fillRect(0, 0, S, S); q.lineCap = 'round'; q.globalCompositeOperation = 'lighter'; let ink = '255,0,0'; q.filter = 'blur(2.5px)';
  const B = (z, y) => [(z + .7) / 2.8 * S, (1 - y / 1.7) * S], stroke = (pts, w, a, at) => { q.strokeStyle = `rgba(${ink},${a})`; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = at(...pts[i]), [x1, y1] = at(...pts[i + 1]); q.lineWidth = (Array.isArray(w) ? w[i] : w) * (.85 + rnd() * .3); q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); } };
  for (let i = 0; i < 15; i++) for (let j = 0; j < 14; j++) { const y = .2 + i * .075 + (rnd() - .5) * .03, z = -.62 + j * .085 + (i % 2) * .042 + (rnd() - .5) * .03, front = y < .62 && z > .1; if (front || y > 1.18) continue; const [x, h] = B(z, y); q.fillStyle = `rgba(${ink},${.65 + rnd() * .35})`; q.beginPath(); q.ellipse(x, h, 7 + rnd() * 5, 10 + rnd() * 8, .5 + rnd() * .5, 0, 7); q.fill(); if (rnd() > .7) { q.beginPath(); q.ellipse(x + 6, h + 14, 6, 8, .6, 0, 7); q.fill(); } }
  for (let y = .16; y < .72; y += .078) stroke([[.12, y + .02], [.25, y - .012], [.36, y], [.56, y + .02]], 11, .8, B); // bars on the legs
  for (const y of [.86, 1.0, 1.13]) stroke([[.12, y + .1], [.22, y + .02], [.36, y - .01], [.5, y]], 9, .62, B); for (let z = -.5; z < .1; z += .11) stroke([[z, .02], [z, .1]], 15, .85, B); // necklaces, tail
  for (let i = 0; i < 7; i++) { q.fillStyle = '#f00'; q.fillRect((.1 + i * .085 + .04) / 2 * S, 0, i > 4 ? 60 : 17, 56); }
  // The face, seen from the front: `at` takes head coordinates
  for (const s of [-1, 1]) { const at = (x, y) => [(.75 + s * x) * S, (1 - (y + .25) / .5) * S], line = (w, a, ...p) => stroke(p, w, a, at);
    line([15, 17, 18, 16], .85, [.03, .058], [.036, .09], [.033, .13], [.04, .2]); line([12, 14, 15], .8, [.062, .075], [.075, .11], [.078, .2]); line(11, .7, [.008, .085], [.009, .13], [.008, .2]); line([10, 12], .7, [.033, .088], [.062, .083], [.092, .074]); // the M
    line([9, 11, 13, 14], .95, [.128, .012], [.15, -.004], [.17, -.012], [.24, -.002]); line([10, 13, 14], .8, [.085, -.052], [.13, -.066], [.19, -.06], [.24, -.06]); line([9, 10], .55, [.12, -.115], [.17, -.125], [.24, -.12]); line(8, .55, [.045, .025], [.036, -.02]); ink = '0,255,0'; line([5, 5, 4, 3], .9, [0, -.052], [.004, -.082], [.022, -.094], [.046, -.09], [.062, -.078]); ink = '255,0,0'; // mascara, cheeks, the inner corner
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const [x, y] = at(.03 + i * .011, -.055 - r * .012); q.fillStyle = 'rgba(0,255,0,.45)'; q.beginPath(); q.arc(x, y, 3.2, 0, 7); q.fill(); } } // the dots the whiskers grow from
  for (const s of [-1, 1]) { q.fillStyle = '#00f'; q.beginPath(); q.ellipse((.75 + s * .075) * S, (1 - .261 / .5) * S, .036 * S, .0285 * 2 * S, -s * .55, 0, 7); q.fill(); } // no hair grows over the eyes
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const COATS = [[0x6b4724, 0x9c7e5b, 0x120a05], [0x77726b, 0xb0aaa0, 0x100e0b], [0x744a2c, 0xac8a66, 0x3a1b0b], [0x3f3a35, 0x756c62, 0x080706]].map(c => c.map(h => new THREE.Color(h))); // bronze, silver, ruddy, smoke: [ground, pale, marking]
const BARE = new THREE.Color(0x90604f), made = {}, NAP = 256;
// Tufts: hairs that lie together catch the light together. Seen on every shell and on the bare skin, so the coat reads as fur at any distance.
function nap() { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = NAP; q.fillStyle = '#808080'; q.fillRect(0, 0, NAP, NAP); for (let i = 0; i < 2600; i++) { const x = rnd(i) * NAP, y = rnd(i + 9000) * NAP, l = 14 + rnd(i + 4000) * 34, w = (rnd(i + 700) - .5) * 7, v = rnd(i + 2000) * 255 | 0; q.strokeStyle = `rgba(${v},${v},${v},.5)`; q.lineWidth = .8 + rnd(i + 60) * 1.8; for (const o of [0, -NAP]) { q.beginPath(); q.moveTo(x, y + o); q.quadraticCurveTo(x, y + o + l / 2, x + w, y + o + l); q.stroke(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
// Light seeps through hair, so a shadow on a coat is never black nor cut with a knife
const SEEP = THREE.ShaderChunk.lights_fragment_begin.replace(/(get\w*Shadow\(.*?\)) : 1\.0;/g, '.42 + .58 * $1 : 1.0;'),
  WRAP = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance', 'reflectedLight.directDiffuse += saturate( ( dot( geometryNormal, directLight.direction ) + .35 ) / 1.35 ) * .8 * directLight.color');
function dress(m, i, sheet, fur) {
  const old = m.onBeforeCompile, [base, pale, mark] = COATS[i]; m.onBeforeCompile = s => {
    old.call(m, s); Object.assign(s.uniforms, { nap: { value: made.nap ??= nap() }, sheet: { value: sheet }, cBase: { value: base }, cPale: { value: pale }, cMark: { value: mark }, cBare: { value: BARE } });
    s.vertexShader = 'varying vec2 vSheet;varying vec3 vSkin;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvSheet=uv;vSkin=position;');
    if (!fur) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `if(abs(uv.x-.5125)<.0085&&abs(uv.y-.02)<.0005){float d=-(modelViewMatrix*vec4(transformed,1.)).z,k=length(modelViewMatrix[0].xyz);transformed+=normal*max(0.,min(d,7.)*.00075/k-.0007);if(uv.x<.51&&d>2.6*k)transformed=vec3(0.);}\n#include <project_vertex>`); // a whisker is never thinner than a pixel, or it would break into dots; the finest hairs are left out from afar
    s.fragmentShader = 'uniform sampler2D nap;varying vec3 vSkin;uniform sampler2D sheet;uniform vec3 cBase,cPale,cMark,cBare;varying vec2 vSheet;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', SEEP).replace('#include <lights_physical_pars_fragment>', WRAP).replace('#include <color_fragment>', `vec3 drawn=texture2D(sheet,vSheet).rgb;${fur ? 'if(drawn.b>.5&&vLong<.018)discard;' : ''}float dark=drawn.r*(1.-vColor.r*.9)*(1.-vColor.b);
      vec2 lay=vSheet.x>.5?vec2(atan(abs(vSkin.x),vSkin.y)*.55,vSkin.z*3.4):vec2(atan(abs(vSkin.x),vSkin.z+.05)*.95,-vSkin.y*2.6);float tuft=texture2D(nap,lay${fur ? '+vec2(0.,vShell*.03)' : ''}).r;
      vec3 hue=mix(cBase,cPale,vColor.r)*mix(1.,.45+tuft*1.1,1.-vColor.b);
      diffuseColor.rgb*=mix(mix(hue,cMark,dark*.88),cBare,vColor.b)*vColor.g*(1.-drawn.g*.85*(1.-vColor.b));`);
    if (fur) s.fragmentShader = s.fragmentShader.replace('vec3 q=vRoot/', 'vec3 q=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*vRoot/').replace('mix(.3,1.25', 'mix(mix(.8,.3,smoothstep(.007,.02,vLong)),mix(1.,1.25,smoothstep(.007,.02,vLong))').replace('diffuseColor.a=a;', 'diffuseColor.a=a;diffuseColor.rgb*=mix(1.1,.55,smoothstep(.4,1.,vShell/tall)*step(.6,fract(id*7.))*(1.-vColor.r)*(1.-far));'); // each hair is banded, dark at the tip
  }; m.customProgramCacheKey = () => 'cat-' + !!fur; return m;
}
const coatOf = i => made[i] ??= (() => { const sheet = made.sheet ??= markings(); return { skin: dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), i, sheet), fur: dress(furMaterial({ thick: .0046, lie: 1.25, gloss: .55, key: 'cat' + i }), i, sheet, true) }; })();
// A wet eye: amber round a slit, green toward the edge, fibres in the iris, and a dark ring where it meets the white
const eyeOf = () => made.eye ??= (() => { const m = new THREE.MeshStandardMaterial({ roughness: .06, envMapIntensity: 1.6 }); m.onBeforeCompile = s => {
  s.vertexShader = 'varying vec2 vEye;varying vec3 vIn;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvEye=uv*2.-1.;');
  s.fragmentShader = 'varying vec2 vEye;\n' + s.fragmentShader.replace('#include <color_fragment>', `vec2 e=vEye;float r=length(e),w=atan(e.y,e.x),fib=sin(w*47.+sin(w*13.)*3.)*.5+sin(w*83.+sin(w*7.+r*9.)*4.)*.5;
    float slit=length(vec2(e.x/.24,e.y/.62)),pupil=smoothstep(1.06,.94,slit);vec3 iris=mix(vec3(.5,.24,.04),vec3(.3,.31,.075),smoothstep(.22,.75,r+fib*.05));
    iris*=.82+.16*fib*smoothstep(.15,.5,r);iris*=mix(1.,.55,smoothstep(.1,.7,e.y));iris*=mix(1.,.12,smoothstep(.76,.9,r));diffuseColor.rgb=mix(iris,vec3(.004),pupil);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=iris*(1.-pupil)*.1;'); }; m.customProgramCacheKey = () => 'cat-eye'; return m; })();

export function makeCat(M, mesh, scale = 1, { stone = false } = {}) {
  const g = new THREE.Group(), torso = new THREE.Group(), tip = new THREE.Group(), head = new THREE.Group(), C = stone ? null : coatOf(worn++ % COATS.length); g.add(torso, tip, head); tip.position.set(...JOINT); head.position.set(0, 1.56, .1);
  // Skin, and over it the fur, which thins out with distance: nobody can see a hair from across the hall
  const sized = (k, q) => /head|ear/.test(k) ? grown(q) : q, wear = (k, make, parent, how) => {
    if (stone) return mesh(shape('stone-' + k, () => sized(k, plain(lay(make(), 'stone')))), M.basalt, 0, 0, 0, parent);
    const o = mesh(shape(k, () => sized(k, lay(make(), how))), C.skin, 0, 0, 0, parent); o.userData.loose = true; return o;
  }, fluff = (k, make, parent, how) => {
    if (stone) return; const o = mesh(shape('fur-' + k, () => coat(sized(k, lay(make(), how)))), C.fur, 0, 0, 0, parent); o.userData.loose = true; o.castShadow = false;
    o.onBeforeRender = (r, s, cam, f) => { const d = far.setFromMatrixPosition(o.matrixWorld).distanceTo(near.setFromMatrixPosition(cam.matrixWorld)) / g.scale.x; f.instanceCount = layers(d < 2.4 ? 12 : d < 5.5 ? 6 : d < 13 ? 3 : 0); };
  };
  const paw = () => sculpt(PAWS(), { cell: .015, paint: onBody }), body = wear('body', () => weld([sculpt(BODY(), { cell: .034, paint: onBody }), paw()]), torso, 'body'); body.userData.feet = [[-.4, -.55, .4, .3], [-.22, .28, .22, .52], [.1, -.62, .52, .05]]; // where it presses on the floor
  fluff('body', () => sculpt(BODY(), { cell: .05, paint: onBody, comb: [0, -1, -.35] }), torso, 'body');
  const tipSkin = (cell) => () => sculpt(rope(end, .05, .034, { k: .03 }), { cell, paint: (x, y, z, a, b, c, o) => { o[0] = 0; o[1] = 1; o[2] = 0; o[3] = .024; }, comb: [-.2, 0, 1] }); wear('tip', tipSkin(.024), tip, 'tip').userData.feet = []; fluff('tip', tipSkin(.034), tip, 'tip');
  wear('head', () => sculpt(HEAD(), { cell: .013, paint: onHead }), head, 'head'); fluff('head', () => sculpt(HEAD().filter(p => !p.cut), { cell: .03, paint: onHead, comb: [0, -.25, -1] }), head, 'head');
  const face = mesh(shape(stone ? 'stone-face' : 'face', () => grown(stone ? plain(weld([lidShape(), daub(sculpt(NOSE(), { cell: .0045 }), 0, 0, 0)])) : features())), stone ? M.basalt : C.skin, 0, 0, 0, head); if (!stone) { face.userData.loose = true; face.castShadow = false; }
  const eyes = [mesh(shape('eyes', () => grown(eyeShape())), eyeOf(), 0, 0, 0, head)], ears = []; eyes[0].castShadow = false;
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * .118, .15, -.035); head.add(ear); ears.push(ear);
    wear('ear' + s, () => { const tuft = Array.from({ length: 14 }, (_, i) => { const j = i / 14, r = rnd(i), q = rnd(i + 40); return hair([s * (-.078 + j * .035), -.035 + j * .1, .016 - r * .006], [s * (-.05 + j * .04 + r * .06), .03 + j * .09 + q * .035, .012 + q * .016], .012, .0011, [.6, .5 + r * .3, 0]); }); return put(weld([earShape(s), stone ? [] : tuft]), 0, 0, 0, -.1, s * .42, -s * .2); }, ear, 'none');
    if (s > 0) mesh(shape('ring', () => new THREE.TorusGeometry(.026, .0045, 8, 24)), M.gold, .094, .035, .012, ear).castShadow = false;
  }
  // A fine flat band of gold, tipped to follow the neck
  mesh(shape('collar', () => { const h = .026, r = .205; return put(new THREE.LatheGeometry([[r - .004, -h], [r + .004, -h], [r + .008, -h + .004], [r + .005, 0], [r + .008, h - .004], [r + .004, h], [r - .004, h]].map(p => new THREE.Vector2(...p)), 48), 0, 0, 0, .16, 0, 0); }), M.gold, 0, 1.24, .068, torso);
  g.scale.setScalar(scale); g.userData = { head, eyes, ears, tip, torso, face, seed: ++count * 7.13, blink: 2 + count % 5, flick: 3 + count % 4, shut: 0, lid: 0, pet: 0, turn: 0, nod: 0 };
  return g;
}

const eye = V(0, 0, 0), near = V(0, 0, 0), far = V(0, 0, 0);
// `watch` is where the visitor's eyes are
export function moveCat(g, dt, time, watch) {
  const c = g.userData, t = time + c.seed; eye.copy(watch); g.worldToLocal(eye);
  c.pet = Math.max(0, c.pet - dt / 3.2); const joy = Math.sin(Math.min(1, (1 - c.pet) * 5) * Math.PI / 2) * Math.min(1, c.pet * 4) * (c.pet > 0 ? 1 : 0), breath = Math.sin(t * 1.5) * .5 + .5;
  c.torso.scale.set(1 + breath * .014, 1 + breath * .006, 1 + breath * .009); c.head.position.y = 1.56 + breath * .009 - joy * .03; // the paws hardly move, so they stay planted
  c.turn += (Math.max(-1.1, Math.min(1.1, Math.atan2(eye.x, eye.z))) - c.turn) * damp(2.6, dt); c.nod += (Math.max(-.25, Math.min(.3, Math.atan2(1.6 - eye.y, Math.hypot(eye.x, eye.z)))) - c.nod) * damp(2, dt);
  // Petted: it leans in, tips its head, shuts its eyes and shivers with the purr
  c.head.rotation.set(c.nod - joy * .3, c.turn * (1 - joy * .7) + joy * Math.sin(t * 2.6) * .22, joy * (.34 + Math.sin(t * 3.4) * .1)); c.torso.rotation.z = joy * -.035 + joy * Math.sin(time * 70) * .004;
  c.blink -= dt; if (c.blink < 0) { c.shut = .17; c.blink = Math.random() < .2 ? .3 : 1.6 + Math.random() * 6; } c.shut = Math.max(0, c.shut - dt);
  c.lid += (Math.max(Math.min(1, joy * 1.1), c.shut > 0 ? 1 : 0) - c.lid) * damp(26, dt); const f = c.face?.morphTargetInfluences; if (f) { f[0] = c.lid; f[1] = 4 * c.lid * (1 - c.lid); }
  c.flick -= dt; if (c.flick < 0) { c.flick = 2.5 + Math.random() * 7; c.which = Math.random() < .5 ? 0 : 1; c.twitch = 1; } c.twitch = Math.max(0, (c.twitch || 0) - dt * 2.8);
  c.ears.forEach((e, i) => { const s = i ? 1 : -1, f = i === c.which ? Math.sin(c.twitch * 19) * c.twitch * .3 : 0; e.rotation.set(-joy * .35, f * .8, -s * joy * .3 + f * .3); });
  c.tip.rotation.set(-(Math.max(0, Math.sin(t * .8)) ** 6) * .3 - joy * .4, Math.sin(t * .9) * .1 + Math.sin(t * .37) * .1 + .04 + joy * Math.sin(t * 6) * .25, 0);
}
