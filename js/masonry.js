// Rough stonework for the passages: walls laid block by block, worn steps, boulders. Everything one stretch of passage
// is made of goes into a few big meshes, one for each material, with its colour kept in the corners of the triangles.
import * as THREE from '../lib/three.module.min.js';
import { rnd } from './textures.js';
import { bevel } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
// Nothing down here is straight. The rock leans a few centimetres this way and that, by the same amount for everything
// at the same place, so two walls that meet still meet.
const bend = q => { const { x, y, z } = q; q.x += .021 * Math.sin(y * 1.7 + z * 1.23 + 1) + .013 * Math.sin(z * 2.9 - y * 2.2 + x * .7); q.y += .013 * Math.sin(x * 1.5 + z * 1.9) + .008 * Math.sin(x * 3.1 - z * 2.7); q.z += .021 * Math.sin(y * 1.6 - x * 1.31 + 2) + .013 * Math.sin(x * 2.8 + y * 2.4 - z * .6); };
// Every wall has its courses at the same heights, which is what lets a chipped corner match on both of its faces
const COURSES = [0, .5, .92, 1.46, 2.02, 2.5, 3.1, 3.56, 4];
export const courses = (top, from = 0, sink = .08) => [from - sink, ...COURSES.filter(y => y > from + .05 && y < top - .1), top + (sink && .06)];
const q = { x: 0, y: 0, z: 0, u: 0, v: 0, k: 1, w: 0 }, A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), N = V(0, 0, 0), m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), o3 = new THREE.Object3D();

export class Rock {
  constructor(y0 = 0) { this.y0 = y0; this.sets = {}; this.tint = [1, 1, 1]; }
  // Room for `points` more corners and `turns` more numbers in the index
  set(key, points, turns) {
    const b = (this.sets[key] ??= { n: 0, k: 0, room: 0, turns: 0, p: null, m: null, u: null, c: null, w: null, i: null });
    if (b.n + points > b.room) { b.room = Math.max(4096, b.room * 2, b.n + points); for (const [f, w] of [['p', 3], ['m', 3], ['u', 2], ['c', 3], ['w', 1]]) { const a = new Float32Array(b.room * w); if (b[f]) a.set(b[f]); b[f] = a; } }
    if (b.k + turns > b.turns) { b.turns = Math.max(16384, b.turns * 2, b.k + turns); const a = new Uint32Array(b.turns); if (b.i) a.set(b.i); b.i = a; } return b;
  }
  // A sheet of nu by nv quads. `at(i, j, q)` says where each point is, how bright (k) and how trodden (w)
  grid(key, nu, nv, at, straight) {
    const b = this.set(key, (nu + 1) * (nv + 1), nu * nv * 6), s = b.n, [r, g, l] = this.tint, w = nu + 1, { p: P, m: M, u: T, c: K, i: I } = b;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { q.k = 1; q.w = 0; at(i, j, q); if (!straight) { q.y += this.y0; bend(q); q.y -= this.y0; } const n = b.n++, k = n * 3; P[k] = q.x; P[k + 1] = q.y; P[k + 2] = q.z; T[n * 2] = q.u; T[n * 2 + 1] = q.v; K[k] = r * q.k; K[k + 1] = g * q.k; K[k + 2] = l * q.k; b.w[n] = q.w; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (let h = 0; h < 2; h++) {
      const a = s + j * w + i, c = h ? a + w + 1 : a + 1, d = h ? a + w : a + w + 1, A = a * 3, C = c * 3, D = d * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], ux = P[C] - ax, uy = P[C + 1] - ay, uz = P[C + 2] - az, vx = P[D] - ax, vy = P[D + 1] - ay, vz = P[D + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      M[A] += x; M[A + 1] += y; M[A + 2] += z; M[C] += x; M[C + 1] += y; M[C + 2] += z; M[D] += x; M[D + 1] += y; M[D + 2] += z; I[b.k++] = a; I[b.k++] = c; I[b.k++] = d;
    }
    for (let k = s * 3; k < b.n * 3; k += 3) { const l = Math.sqrt(M[k] * M[k] + M[k + 1] * M[k + 1] + M[k + 2] * M[k + 2]) || 1; M[k] /= l; M[k + 1] /= l; M[k + 2] /= l; }
  }
  // A wall, floor or ceiling of separate stones. It starts at `o`, runs `w` along U and is laid in `rows` up W.
  // `c0` and `c1` are the ways the rock lies from a corner people walk round, which is knocked about.
  panel(key, o, U, W, w, rows, { cut = 1.05, out = .016, groove = .022, tone = .2, shade, worn, c0, c1, tints } = {}) {
    N.copy(U).cross(W).normalize(); const { x: nx, y: ny, z: nz } = N, last = rows.length - 2;
    for (let r = 0; r <= last; r++) {
      const b0 = rows[r], b1 = rows[r + 1], n = Math.max(1, Math.round(w / cut)), odd = n > 1 && r % 2 ? .5 : 0, at = [0]; for (let k = 1; k < n + (odd ? 1 : 0); k++) { const a = (k - odd + (rnd() - .5) * .34) / n * w; if (a - at.at(-1) > .22 && w - a > .22) at.push(a); } at.push(w);
      for (let k = 0; k < at.length - 1; k++) {
        const a0 = at[k], a1 = at[k + 1], L = a1 - a0, H = b1 - b0, ga = Math.min(.032, L * .25), gb = Math.min(.03, H * .25), as = [a0, a0 + (c0 && !a0 ? Math.min(.14, L * .4) : ga)], bs = [b0, b0 + gb, b1 - gb, b1];
        if (L > .75) as.push((a0 + a1) / 2); as.push(a1 - (c1 && a1 === w ? Math.min(.14, L * .4) : ga), a1); const nu = as.length - 1, proud = (rnd() - .35) * out * 1.6, light = 1 + (rnd() - .5) * tone, ou = rnd() * 9, ov = rnd() * 9, turned = rnd() < .5 ? -1 : 1, bad = rnd() < .16 ? (rnd() * 4 | 0) : -1;
        if (tints) { const t = (a0 + a1) / 2 / w; this.tint = tints[0].map((c, i) => c + (tints[1][i] - c) * t); }
        this.grid(key, nu, 3, (i, j, q) => {
          const a = as[i], rim = !i || i === nu || !j || j === 3, edge = !i && !a0 || i === nu && a1 === w || !j && !r || j === 3 && r === last, b = bs[j] + (!j && r ? -.018 : j === 3 && r < last ? .018 : 0); // courses reach a little way behind each other, so no crack goes right through
          let d = edge ? 0 : rim ? -groove : proud + (hash(a, b, ou) - .5) * out * .7, k = light * (rim && !edge ? .5 : 1); if (bad >= 0 && (i === 1) === !!(bad & 1) && (j === 1) === !!(bad & 2) && (i === 1 || i === nu - 1) && (j === 1 || j === 2)) { d -= .034; k *= .86; }
          q.x = o.x + U.x * a + W.x * b + nx * d; q.y = o.y + U.y * a + W.y * b + ny * d; q.z = o.z + U.z * a + W.z * b + nz * d;
          const c = !i && !a0 ? c0 : i === nu && a1 === w ? c1 : null; if (c) { const f = .012 + hash(Math.round(q.x * 100), Math.round((q.y + this.y0) * 100), Math.round(q.z * 100)) ** 3 * .1; q.x += c.x * f; q.z += c.z * f; k *= 1.12; }
          q.u = a * turned + ou; q.v = b + ov; q.k = shade ? k * shade(a, b) : k; q.w = worn ? worn(a, b) : 0;
        });
      }
    }
  }
  // Adds a ready-made shape. `rough` knocks its corners about, the same way for every face that shares one.
  add(key, g, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, tint = this.tint, rough = 0, order = 'YXZ' } = {}) {
    o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, order); s.isVector3 ? o3.scale.copy(s) : o3.scale.setScalar(s); o3.updateMatrix(); m4.copy(o3.matrix); nm.getNormalMatrix(m4);
    const { position: p, normal: n, uv: u } = g.attributes, b = this.set(key, p.count, g.index ? g.index.count : p.count), base = b.n, ou = rnd() * 9, ov = rnd() * 9;
    for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); const h = rough ? hash(Math.round(A.x * 40) + ou, Math.round(A.y * 40), Math.round(A.z * 40) + ov) : 0, h2 = rough ? hash(h, ou, A.y > 0 ? 1 : 2) : 0, k = 1 - h * .16, j = b.n++ * 3; B.fromBufferAttribute(n, i); if (rough) A.multiplyScalar(1 - h * h * rough).addScalar((h2 - .5) * rough * .12); A.applyMatrix4(m4).toArray(b.p, j); B.applyMatrix3(nm).normalize().toArray(b.m, j); b.u[j / 3 * 2] = u ? u.getX(i) + ou : 0; b.u[j / 3 * 2 + 1] = u ? u.getY(i) + ov : 0; for (let c = 0; c < 3; c++) b.c[j + c] = tint[c] * k; }
    if (g.index) for (const i of g.index.array) b.i[b.k++] = base + i; else for (let i = 0; i < p.count; i++) b.i[b.k++] = base + i;
  }
  stone(key, w, h, d, x, y, z, { edge = .025, rough = .05, ...at } = {}) { const size = [w, h, d].map(v => v.toFixed(2)).join(); if (!CUT.has(size)) CUT.set(size, bevel(w, h, d, Math.min(edge, w * .3, h * .3, d * .3))); this.add(key, CUT.get(size), x, y, z, { rough, ...at }); }
  rubble(x, y, z, n, spread, tint = this.tint) { for (let i = 0; i < n; i++) { const r = .035 + rnd() ** 2 * .12, a = rnd() * 7, d = rnd() ** .7 * spread; this.add('rock', LUMP, x + Math.cos(a) * d, y + r * .45, z + Math.sin(a) * d, { s: C.set(r * (1 + rnd() * .5), r * .8, r).clone(), rx: rnd() * 6, ry: rnd() * 6, tint, rough: .3 }); } }
  // Sand blown against the foot of a wall. `o` is on the wall, U runs along it and `into` points out into the way.
  drift(o, U, into, w, tint) { const old = this.tint; this.tint = tint; const n = Math.max(3, Math.round(w / .4)), a0 = rnd() * 9, high = .07 + rnd() * .09; this.grid('rock', n, 3, (i, j, q) => { const a = i / n * w, end = Math.sin(i / n * Math.PI), h = end * high * (.6 + .4 * Math.sin(a * 2.1 + a0)), d = j / 3 * (.2 + .32 * end * (.7 + .3 * Math.sin(a * 1.7 + a0 * 2))); q.x = o.x + U.x * a + into.x * (d - .03); q.z = o.z + U.z * a + into.z * (d - .03); q.y = o.y + U.y * a + h * (1 - j / 3) ** 1.6 - (j === 3 ? .03 : 0) + .006; q.u = a; q.v = d; }); this.tint = old; }
  // A flight of steps going up along D from `o`, hollowed out down the middle by everyone who came before
  steps(key, o, D, L, run, rise, half, tints) {
    const n = Math.round(Math.abs(rise) / .2), r = rise / n, t = run / n, s = [-.04], tilt = [0], lift = [0]; for (let k = 0; k < n; k++) { s.push((k + .5) * t + (rnd() - .5) * .03); tilt.push((rnd() - .5) * .022); lift.push(k === n - 1 ? 0 : (rnd() - .5) * .016); } tilt[n] = 0; s.push(run + .04);
    const dish = x => .042 * Math.exp(-((x / .44) ** 2)), top = (k, x) => k * r + tilt[k] * x + lift[k];
    for (let k = 0; k <= n; k++) { // tread k, with the riser below it
      const cutAt = (rnd() - .5) * 1.1; for (const [x0, x1] of [[-half, cutAt], [cutAt, half]]) {
        const f = (k + .5) / (n + 1), light = 1 + (rnd() - .5) * .22, ou = rnd() * 9, ov = rnd() * 9, a = s[k], b = s[k + 1], prof = k ? [[a, 0], [a - .01, 1], [a - .004, 2], [a + .03, 3], [(a + b) / 2, 3], [b + .02, 4]] : [[a, 4], [(a + b) / 2, 3], [b + .02, 4]]; this.tint = tints[0].map((c, i) => c + (tints[1][i] - c) * f);
        this.grid(key, 5, prof.length - 1, (i, j, q) => {
          const x = x0 + (x1 - x0) * i / 5, [sa, kind] = prof[j], d = dish(x), H = top(k, x), chip = kind === 1 || kind === 2 ? hash(k, i, ou) ** 5 * .045 : 0, last = k === n && j === prof.length - 1, first = !k && !j, y = last || first ? k * r + .003 : kind === 0 ? top(k - 1, x) - d * .4 - .025 : kind === 1 ? H - .045 - d * 1.2 - chip : kind === 2 ? H - .012 - d * 1.15 - chip : kind === 3 ? H - d : H - d * .4;
          q.x = o.x + D.x * (sa + chip * .7) + L.x * x; q.y = o.y + y; q.z = o.z + D.z * (sa + chip * .7) + L.z * x; q.u = x + ou; q.v = sa + y + ov; q.w = Math.exp(-((x / .5) ** 2)); q.k = light * (kind === 0 ? .55 : kind === 4 ? .72 : 1) * (Math.abs(x) > half - .1 ? .6 : 1) * (i === (x0 === -half ? 5 : 0) ? .62 : 1);
        });
      }
    }
  }
  // Turns what was collected into meshes
  meshes(M, parent) {
    for (const [key, b] of Object.entries(this.sets)) {
      const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', b.p, 3], ['normal', b.m, 3], ['uv', b.u, 2], ['color', b.c, 3], ['worn', b.w, 1]]) if (k !== 'worn' || key.startsWith('slab')) g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, b.n * n), n)); g.setIndex(new THREE.BufferAttribute(b.n < 65536 ? Uint16Array.from(b.i.subarray(0, b.k)) : b.i.slice(0, b.k), 1));
      const m = new THREE.Mesh(g, M[key]); m.castShadow = key !== 'slab'; m.receiveShadow = true; m.userData.feet = []; parent.add(m);
    } this.sets = {};
  }
}
const LUMP = new THREE.IcosahedronGeometry(1, 0), CUT = new Map();
