// The cart line under the pyramid: a tunnel, its rails and the cart. What stands at each stop is in work.js.
import * as THREE from '../lib/three.module.min.js';
import { damp } from './effects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The line, in metres. It is straight wherever the cart stops.
const TRACK = [
  [-16.4, 0, -25], [-19.4, 0, -25], [-26, 0, -25], [-30, -.2, -25], [-33.6, -2.2, -24.3], [-37.6, -4.8, -21.6], [-42, -5.5, -18.8],
  [-46.5, -5.5, -18], [-51.5, -5.5, -18], [-56.5, -5.5, -18],
  [-61.4, -5.9, -19.8], [-64.3, -7.4, -24], [-65, -8.8, -29],
  [-65, -9, -33.5], [-65, -9, -38.5], [-65, -9, -43.5],
  [-63.8, -9.4, -48.6], [-60, -10.7, -52.6], [-55, -11.4, -54.2],
  [-50.5, -11.5, -54.3], [-45.5, -11.5, -54.3], [-40.5, -11.5, -54.3],
  [-35.4, -11.9, -53.2], [-31, -12.9, -50], [-28.9, -13.4, -45.6],
  [-28.7, -13.5, -42], [-28.7, -13.5, -37.4], [-28.7, -13.5, -30.4],
];
const HALTS = [[-19.4, 0, -25], [-51.5, -5.5, -18], [-65, -9, -38.5], [-45.5, -11.5, -54.3], [-28.7, -13.5, -37.4]];

// ---------- Shapes shared with the stops ----------
// A sawn beam or a slab with its edges knocked off. The grain runs along the longest side, at true scale.
export function timber(w, h, d, bevel = .012, shift = 0) {
  const half = [w / 2, h / 2, d / 2], long = half.indexOf(Math.max(...half)), c = Math.min(bevel, ...half.map(v => v * .9)), p = [], n = [], u = [], ix = [], id = (x, y, z, a) => (x * 4 + y * 2 + z) * 3 + a;
  for (let i = 0; i < 8; i++) { const s = [i & 4 ? 1 : -1, i & 2 ? 1 : -1, i & 1 ? 1 : -1]; for (let a = 0; a < 3; a++) { const q = half.map((v, k) => s[k] * (k === a ? v : v - c)), m = [0, 0, 0]; m[a] = s[a]; p.push(...q); n.push(...m); const e = a === long ? (a + 1) % 3 : long, f = 3 - a - e; u.push(q[e] + shift, q[f] + shift * 1.7 + a * .31); } }
  const tri = (a, b, c) => { const A = V(...p.slice(a * 3, a * 3 + 3)), B = V(...p.slice(b * 3, b * 3 + 3)), C = V(...p.slice(c * 3, c * 3 + 3)); B.clone().sub(A).cross(C.clone().sub(A)).dot(A.add(B).add(C)) < 0 ? ix.push(a, c, b) : ix.push(a, b, c); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, at = (a, sa, b, sb, c, sc) => { const v = [0, 0, 0]; v[a] = sa; v[b] = sb; v[c] = sc; return v; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const s of [0, 1]) quad(id(...at(a, s, b, 0, c, 0), a), id(...at(a, s, b, 1, c, 0), a), id(...at(a, s, b, 1, c, 1), a), id(...at(a, s, b, 0, c, 1), a));
    for (const s of [0, 1]) for (const t of [0, 1]) quad(id(...at(a, s, b, t, c, 0), a), id(...at(a, s, b, t, c, 1), a), id(...at(a, s, b, t, c, 1), b), id(...at(a, s, b, t, c, 0), b)); }
  for (let i = 0; i < 8; i++) tri(i * 3, i * 3 + 1, i * 3 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
// Joins the still parts of a group that share a material into one mesh each, so a whole stall costs a few draw calls.
// Anything in `keep`, and any invisible hit box, is left alone. `deep` also reaches into child groups.
export function fuse(root, keep = [], deep = true) {
  const bins = new Map(), nm = new THREE.Matrix3(), v = V(), I = new THREE.Matrix4();
  (function walk(o, m) { for (const c of [...o.children]) {
    if (keep.includes(c) || c.userData.keep || c.userData.label || c.isInstancedMesh || c.isPoints) continue; c.updateMatrix(); const w = m.clone().multiply(c.matrix);
    if (c.isMesh && !c.children.length && c.material.visible && !Array.isArray(c.material)) { const k = c.material.uuid + c.castShadow; (bins.get(k) || bins.set(k, []).get(k)).push([c, w]); } else if (deep && !c.isMesh) walk(c, w);
  } })(root, I);
  for (const list of bins.values()) {
    if (list.length < 2) continue; const p = [], n = [], u = [], cl = [], ix = [], feet = [], mat = list[0][0].material;
    for (const [c, w] of list) {
      const g = c.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, base = p.length / 3, box = new THREE.Box3(); nm.getNormalMatrix(w);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(w); p.push(v.x, v.y, v.z); box.expandByPoint(v); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (mat.vertexColors) C ? cl.push(C.getX(i), C.getY(i), C.getZ(i)) : cl.push(1, 1, 1); }
      if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(base + i);
      if (box.min.y < .06) feet.push([box.min.x, box.min.z, box.max.x, box.max.z]); c.removeFromParent();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix);
    const o = new THREE.Mesh(g, mat); o.castShadow = list[0][0].castShadow; o.receiveShadow = true; o.userData.feet = feet; root.add(o); // `feet` remembers what stood on the floor
  }
  return root;
}
export const ring = (list, seg = 20) => new THREE.LatheGeometry(list.map(q => new THREE.Vector2(...q)), seg);

export function buildMine({ T, M, scene, solid, torches }) {
  const group = new THREE.Group(); scene.add(group);
  const curve = new THREE.CatmullRomCurve3(TRACK.map(p => V(...p)), false, 'centripetal'); curve.arcLengthDivisions = 1600;
  const L = curve.getLength(), STEP = .25, table = Array.from({ length: Math.ceil(L / STEP) + 1 }, (_, i) => curve.getPointAt(Math.min(1, i * STEP / L)));
  const point = (s, out = V()) => { const k = Math.min(table.length - 1.001, Math.max(0, s / STEP)), i = Math.floor(k); return out.lerpVectors(table[i], table[i + 1], k - i); };
  // Position and axes of the track at a distance along it
  const frame = s => { const p = point(s), t = point(s + .4).sub(point(s - .4)).normalize(), r = t.clone().cross(UP).normalize(); return { p, t, r, u: r.clone().cross(t) }; };
  const find = q => { const v = V(...q); let best = 0; table.forEach((p, i) => { if (p.distanceTo(v) < table[best].distanceTo(v)) best = i; }); return best * STEP; };
  const halts = HALTS.map(find), mouth = find([-25.95, 0, -25]), cave = [1, 2, 3].map(i => halts[i]), last = halts[4], railEnd = last + 2.9;

  // ---------- Rock ----------
  // Laid on from three sides and blended, so it never stretches round a corner. Beds of harder stone run through
  // it, gold runs in thin veins, water streaks the walls and stands on the floor.
  const rock = (() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = q => {
      Object.assign(q.uniforms, { rA: { value: T.rock.map }, rN: { value: T.rock.normalMap }, rR: { value: T.rock.armMap }, drifts: { value: T.drifts } });
      q.vertexShader = 'varying vec3 wp, wn;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        wp = position; wn = normal;
        #ifdef USE_INSTANCING
          wp = (instanceMatrix * vec4(position, 1.)).xyz; wn = mat3(instanceMatrix) * normal;
        #endif`);
      q.fragmentShader = `varying vec3 wp, wn; uniform sampler2D rA, rN, rR, drifts; vec3 wB, wG; vec2 rArm; float rGold, rPool;
        vec4 three(sampler2D t, float s) { vec3 p = wp / s; return texture2D(t, p.zy) * wB.x + texture2D(t, p.xz) * wB.y + texture2D(t, p.xy) * wB.z; }\n` + q.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 sharp = normalize(cross(dFdx(wp), dFdy(wp))); vec3 soft = normalize(wn); if (dot(sharp, soft) < 0.) sharp = -sharp; wG = normalize(mix(soft, sharp, .72));
          wB = pow(abs(wG), vec3(5.)); wB /= wB.x + wB.y + wB.z;
          vec2 fl = wp.xz + wp.y * vec2(.37, .61); vec3 dA = texture2D(drifts, fl * .045).rgb, dB = texture2D(drifts, fl.yx * .21 + .3).rgb, dS = texture2D(drifts, vec2(wp.x + wp.z, wp.y * .12) * .23).rgb;
          float up = smoothstep(.72, .93, wG.y), h = wp.y * 1.15 + dA.r * 3.4 + dB.g * .5, bed = fract(h), lay = floor(h), tone = fract(sin(lay * 91.7) * 437.5);
          vec3 stone = three(rA, 2.9).rgb; stone = mix(stone, vec3(dot(stone, vec3(.36))), .55); stone = mix(stone, vec3(.21), .42) * vec3(.8, .96, 1.2); // cold stone, so the flames read as warm
          stone *= mix(1., mix(.66, 1.32, tone) * (1. - .45 * smoothstep(.1, .0, min(bed, 1. - bed))), 1. - up); stone *= mix(vec3(1.12, .97, .86), vec3(.88, 1., 1.12), smoothstep(.36, .62, dA.g)); stone *= mix(.7, 1.25, dA.b * .5 + dB.r * .5);
          rArm = three(rR, 2.9).rg; float run = smoothstep(.54, .68, dS.g * .75 + dA.r * .3) * (1. - up); rArm.g = max(rArm.g, .56) * (1. - run * .5); stone *= 1. - run * .4;
          rPool = up * smoothstep(.555, .6, dA.g * .55 + dB.b * .12 + .4 * texture2D(drifts, wp.xz * .13 + .6).r); rArm.g = mix(rArm.g, .05, rPool); stone *= 1. - rPool * .72;
          rGold = (1. - up) * smoothstep(.016, .006, abs(dB.g - .5 + (dB.b - .5) * .1)) * smoothstep(.53, .6, dA.r) * smoothstep(.4, .62, rArm.r); stone = mix(stone, vec3(1., .62, .2), rGold); rArm.g = mix(rArm.g, .3, rGold);
          diffuseColor.rgb *= stone;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rArm.g, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rGold;')
        .replace('#include <normal_fragment_maps>', `{ vec3 p = wp / 2.9, a = texture2D(rN, p.zy).xyz * 2. - 1., b = texture2D(rN, p.xz).xyz * 2. - 1., c = texture2D(rN, p.xy).xyz * 2. - 1.; float k = .62 * (1. - rPool * .96); a.xy *= k; b.xy *= k; c.xy *= k;
          vec3 w = normalize(vec3(0., a.y, a.x) * wB.x + vec3(b.x, 0., b.y) * wB.y + vec3(c.x, c.y, 0.) * wB.z + mix(wG, vec3(0., 1., 0.), rPool * .9)); normal = normalize((viewMatrix * vec4(w, 0.)).xyz); }`)
        .replace('#include <aomap_fragment>', 'float cave = mix(1., rArm.r, .7) * mix(.4, 1., vColor.g); reflectedLight.indirectDiffuse *= cave * vec3(1.15, 1.6, 2.3); reflectedLight.indirectSpecular *= cave * mix(1., .35, rPool);');
    };
    m.customProgramCacheKey = () => 'mine-rock'; return m;
  })();
  const bulge = s => Math.max(...cave.map(c => 1 - smooth(4.6, 7.4, Math.abs(s - c)))), hall = s => smooth(last - 7, last - 3, s);
  const rough = (x, y, z) => (Math.sin(1.7 * x + 2.1 * y + Math.sin(z * 1.3)) + Math.sin(2.3 * z - 1.1 * x + 1.3 * y) + .6 * Math.sin(4.7 * x + 3.9 * z + y) + .6 * Math.sin(5.3 * y + 4.1 * z - 2 * x)) / 3.2;
  // Split stone: space is cut into cells, and each cell breaks along a flat face of its own
  const luck = (() => { let q = 11; return Float32Array.from({ length: 4096 }, () => (q = q * 16807 % 2147483647) / 2147483647); })(), cell = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 5 & 511;
  function split(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let best = 9, out = 0;
    for (let i = X - 1; i < X + 2; i++) for (let j = Y - 1; j < Y + 2; j++) for (let k = Z - 1; k < Z + 2; k++) { const h = cell(i, j, k) * 8, a = x - i - luck[h], b = y - j - luck[h + 1], c = z - k - luck[h + 2], d = a * a + b * b + c * c; if (d < best) { best = d; out = luck[h + 3] - .5 + (a * (luck[h + 4] - .5) + b * (luck[h + 5] - .5) + c * (luck[h + 6] - .5)) * 1.5; } }
    return out;
  }
  // How far the rock is cut back at a place, in metres. Below zero it sticks out into the tunnel.
  const crag = (q, k) => (split(q.x * .62, q.y * .8, q.z * .62) * .62 + split(q.x * 1.5 + 9, q.y * 1.9, q.z * 1.5) * .26 + rough(q.x, q.y, q.z) * .1 + .06) * k * 1.25;
  // One slice across the tunnel: the floor from left to right, then the wall and roof back over. Stops get a cave on the right.
  const WALL = 38, FLOOR = 12;
  function slice(s, shrink = 1) {
    const f = frame(s), b = bulge(s), e = hall(s), open = smooth(mouth, mouth + 3, s), wr = 1.66 + .3 * open + b * 7 + e * 3.4, wl = 1.66 + .3 * open + b * .3 + e * 3.4, h = 3.72 - .4 * open + b * 2 + e * 2.3;
    const cx = (wr - wl) / 2, a = (wr + wl) / 2, put = (x, y, d) => { const p = f.p.clone().addScaledVector(f.r, cx + (x - cx) * shrink).addScaledVector(UP, y); if (d) p.addScaledVector(f.r, Math.sign(x - cx) * d * Math.min(1, Math.abs(x - cx) / a * 1.4)).addScaledVector(UP, d * Math.min(1, y / h)); return p; };
    const floor = Array.from({ length: FLOOR + 1 }, (_, i) => { const x = -wl - .45 + (wl + wr + .9) * i / FLOOR, p = put(x, 0); if (Math.abs(x) > 1.1) p.y += (rough(p.x * 1.3, 0, p.z * 1.3) + .4) * .05 * open; p.k = .52 + .48 * smooth(0, 1.1, Math.min(x + wl, wr - x)); return p; });
    const wall = Array.from({ length: WALL + 1 }, (_, i) => { const t = Math.PI * i / WALL, c = Math.cos(t), y = Math.sin(t) ** .55 * h * (shrink < 1 ? shrink : 1), x = cx + a * Math.sign(c) * Math.abs(c) ** .5, q = put(x, y), low = i && i < WALL, d = Math.max(-.1 - .3 * Math.max(b, e), crag(q, open * (.72 + .5 * Math.max(b, e)) * (low ? 1 : .3))), p = put(x, y - (low ? 0 : .12), d); p.k = clamp(1.02 - d * 1.15, .3, 1.25) * (.5 + .5 * smooth(0, .9, y)); return p; });
    return { s, f, floor, wall, wl, wr, h };
  }
  const buf = { p: [], c: [], i: [], rows: [] };
  function skin(rows, tint = 1) { // stitch rows of points into a surface
    const n = rows[0].length, s = buf.p.length / 3;
    for (const row of rows) for (const p of row) { const k = p.k * tint; buf.p.push(p.x, p.y, p.z); buf.c.push(k, k, k); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const q = s + j * n + i; buf.i.push(q, q + 1, q + n + 1, q, q + n + 1, q + n); }
    return { from: s, n, rows: rows.length };
  }
  const slices = []; for (let s = mouth; s < L - .3; s += .4) slices.push(slice(s));
  const floorS = skin(slices.map(q => q.floor)), wallS = skin(slices.map(q => q.wall)), end = slices.at(-1).s; // the face still being dug
  const faceS = skin([1, .85, .7, .55, .4, .25, .12, .02].map(k => { const w = slice(end, k).wall, t = frame(end).t; return w.map(p => { const d = k === 1 ? 0 : crag(p, 1); p.addScaledVector(t, k === 1 ? 0 : .1 + d); p.k = clamp(1 - d, .4, 1.1) * .8; return p; }); }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3)); g.setIndex(buf.i); g.computeVertexNormals(); const nn = g.attributes.normal.array;
  // Cut into lengths, so only the stretch in view is drawn or searched by the pointer
  const CUT = 32, shells = []; for (let j = 0; j < slices.length - 1; j += CUT) { const b = { p: [], n: [], c: [], i: [] }, last = j + CUT >= slices.length - 1;
    for (const S of last ? [floorS, wallS, faceS] : [floorS, wallS]) { const a = S === faceS ? 0 : j, z = S === faceS ? S.rows - 1 : Math.min(j + CUT, S.rows - 1), base = b.p.length / 3; for (let q = (S.from + a * S.n) * 3, e = (S.from + (z + 1) * S.n) * 3; q < e; q++) { b.p.push(buf.p[q]); b.n.push(nn[q]); b.c.push(buf.c[q]); } for (let r = 0; r < z - a; r++) for (let i = 0; i < S.n - 1; i++) { const q = base + r * S.n + i; b.i.push(q, q + 1, q + S.n + 1, q, q + S.n + 1, q + S.n); } }
    const h = new THREE.BufferGeometry(); for (const [k, v] of [['position', b.p], ['normal', b.n], ['color', b.c]]) h.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); h.setIndex(b.i); const m = new THREE.Mesh(h, rock); m.receiveShadow = true; group.add(m); solid.push(m); shells.push(m); }

  // ---------- Rails, sleepers and props ----------
  const steel = new THREE.MeshStandardMaterial({ color: 0xc4c0b8, metalness: 1, roughness: .26 }), iron = new THREE.MeshStandardMaterial({ color: 0x7d746b, metalness: .7, roughness: .5 }), rust = new THREE.MeshStandardMaterial({ color: 0x6b3b22, metalness: .35, roughness: .85 }), wood = M.wood.clone(); wood.normalScale.setScalar(.45);
  const rows = []; for (let s = .3; s < railEnd; s += .4) rows.push(frame(s));
  // Rust everywhere but the strip the wheels run on
  function rails(P, m) {
    const p = [], ix = []; for (const side of [-.4, .4]) for (let e = 0; e < P.length - 1; e++) { const b = p.length / 3; for (const f of rows) for (const [x, y] of [P[e], P[e + 1]]) { const q = f.p.clone().addScaledVector(f.r, side + x).addScaledVector(f.u, y); p.push(q.x, q.y, q.z); } for (let j = 0; j < rows.length - 1; j++) { const q = b + j * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setIndex(ix); r.computeVertexNormals(); const o = new THREE.Mesh(r, m); o.castShadow = o.receiveShadow = true; group.add(o);
  }
  rails([[-.075, .1], [-.07, .115], [-.014, .13], [-.014, .165], [-.034, .175], [-.034, .194]], rust); rails([[.034, .194], [.034, .175], [.014, .165], [.014, .13], [.07, .115], [.075, .1]], rust); rails([[-.034, .194], [-.026, .2], [.026, .2], [.034, .194]], steel);
  const mat = new THREE.Matrix4(), rot = new THREE.Matrix4(), O = new THREE.Object3D(); let dice = 5; const rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647;
  const many = (geo, m, list, shadow = true) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = shadow; im.receiveShadow = true; group.add(im); return im; };
  const set = (f, x, y, roll = 0, along = 0) => { const q = f.p.clone().addScaledVector(f.r, x).addScaledVector(f.u, y).addScaledVector(f.t, along); mat.makeBasis(f.r, f.u, f.t.clone().negate()); if (roll) mat.multiply(rot.makeRotationZ(roll)); return mat.clone().setPosition(q); };
  const ties = [], spikes = []; for (let s = .5; s < railEnd; s += .72) { const f = frame(s); ties.push(set(f, Math.sin(s * 9) * .03, .05, Math.sin(s * 5) * .012)); for (const x of [-.4, .4]) for (const k of [-1, 1]) spikes.push(set(f, x + k * .085, .115, 0, k * .035)); }
  many(timber(1.25, .11, .21, .018), wood, ties); many(timber(.045, .04, .045, .012), rust, spikes, false);
  const posts = [], beams = [], braces = [], straps = [], bolts = [], cups = []; let n = 0;
  const cup = ring([[0, -.16], [.045, -.15], [.055, -.1], [.09, 0], [.12, .1], [.125, .12], [.105, .12], [.07, .02], [0, .02]], 12);
  const lamp = (f, x, y) => { // a torch on a post, facing the track
    const side = -Math.sign(x), p = f.p.clone().addScaledVector(f.r, x + side * .27).addScaledVector(UP, y); O.position.copy(p).y -= .14; O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); cups.push(O.matrix.clone());
    straps.push(set(f, x + side * .19, y - .2, Math.PI / 2).multiply(rot.makeScale(.22, .62, .3))); torches.push({ p, s: (p.x * 7 + p.z * 3) % 50 + 50, k: 1 });
  };
  for (let s = mouth + 1.6; s < L - 8; s += 3.9) {
    if (bulge(s) > .01 || hall(s) > .01) continue; const f = frame(s); f.t.y = 0; f.t.normalize(); f.u = UP; const lean = Math.sin(s * 3) * .03;
    for (const x of [-1.42, 1.42]) { const k = Math.sign(x); posts.push(set(f, x, 1.36, x * .03 + lean)); braces.push(set(f, x - k * .3, 2.43, k * .78 + lean)); straps.push(set(f, x + k * .02, 2.52, Math.PI / 2 + x * .03 + lean)); for (const y of [2.46, 2.6]) bolts.push(set(f, x, y, 0, -.155), set(f, x, y, 0, .155)); }
    beams.push(set(f, 0, 2.82, lean)); if (n++ % 2 === 0) lamp(f, n % 4 === 1 ? -1.42 : 1.42, 2.05);
  }
  many(timber(.25, 2.8, .26, .03), wood, posts); many(timber(3.35, .28, .29, .03), wood, beams); many(timber(.13, .92, .16, .02), wood, braces); many(timber(.24, .285, .3, .006), iron, straps); many(new THREE.SphereGeometry(.026, 7, 5), iron, bolts, false); many(cup, M.bronze, cups, false);

  // Broken stone along the foot of the walls, gravel under the sleepers
  const lump = new THREE.IcosahedronGeometry(.5, 1); { const p = lump.attributes.position, c = [], v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + split(v.x * 2.4 + 5, v.y * 2.4, v.z * 2.4 + 3) * .5; v.multiplyScalar(k); v.y *= .72; p.setXYZ(i, v.x, v.y, v.z); const q = .45 + .55 * smooth(-.3, .15, v.y); c.push(q, q, q); } lump.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); lump.computeVertexNormals(); }
  const chip = new THREE.IcosahedronGeometry(.5, 0); chip.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(chip.attributes.position.count * 3).fill(.8), 3));
  const drop = (q, x, size) => { O.position.copy(q.f.p).addScaledVector(q.f.r, x); O.position.y += size * .2; O.position.addScaledVector(q.f.t, rnd() * .4); O.rotation.set(rnd() * .5, rnd() * 6.3, rnd() * .5); O.scale.set(size * (.8 + rnd() * .5), size * (.7 + rnd() * .5), size * (.8 + rnd() * .5)); O.updateMatrix(); return O.matrix.clone(); };
  const stones = [], grit = []; slices.forEach((q, i) => {
    if (q.s < mouth + 1) return; for (const k of [-1, 1]) { const w = k < 0 ? q.wl : q.wr, wide = w > 3; if (rnd() < (wide ? .62 : .5)) { const big = rnd() ** 3; stones.push(drop(q, k * (w + .12 - rnd() * (wide ? .7 : .28)), .14 + big * (wide ? .75 : .36))); } }
    if (q.s < railEnd) for (let j = 0; j < 3; j++) grit.push(drop(q, (rnd() + rnd() - 1) * 1.15, .035 + rnd() * .06));
  });
  many(lump, rock, stones); many(chip, rock, grit, false);
  // Stone icicles where the roof drips, and quartz where the diggers missed it
  const icicle = ring([[.16, .1], [.13, 0], [.085, -.22], [.07, -.38], [.04, -.6], [.022, -.85], [0, -1]].reverse(), 9); { const p = icicle.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + p.getY(i) * 6) * .14; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } icicle.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(.95), 3)); icicle.computeVertexNormals(); }
  const hang = [], tips = [], gems = []; slices.forEach((q, i) => {
    const wide = q.wr > 5 || q.wl > 4, roof = 9 + Math.floor(rnd() * 20), p = q.wall[roof]; if (wide && rnd() < .7 && q.s > mouth + 4) { const l = .25 + rnd() ** 2 * .85; O.position.copy(p).y += .06; O.rotation.set((rnd() - .5) * .1, rnd() * 6, (rnd() - .5) * .1); O.scale.set(.5 + l * .7, l, .5 + l * .7); O.updateMatrix(); hang.push(O.matrix.clone()); if (l > .4) tips.push({ x: p.x, y: p.y - l, z: p.z, floor: q.f.p.y, s: rnd() }); }
    if (i % 19 === 7 && q.s > mouth + 5) { const e = rnd() < .5 ? 3 : WALL - 3, a = q.wall[e], b = q.wall[e < 9 ? e + 1 : e - 1], into = q.f.r.clone().multiplyScalar(e < 9 ? -1 : 1); for (let j = 0; j < 7; j++) { O.position.lerpVectors(a, b, rnd()).addScaledVector(q.f.t, (rnd() - .5) * .3).addScaledVector(into, -.06); const l = .16 + rnd() * .3; O.scale.set(l * .5, l, l * .5); O.quaternion.setFromUnitVectors(UP, V((rnd() - .5) * 1.1, .25 + rnd() * .7, (rnd() - .5) * 1.1).addScaledVector(into, 1).normalize()); O.updateMatrix(); gems.push(O.matrix.clone()); } }
  });
  many(icicle, rock, hang, false); const gem = new THREE.CylinderGeometry(.16, .2, .8, 6, 1).toNonIndexed(), point6 = new THREE.ConeGeometry(.16, .3, 6, 1).toNonIndexed(); gem.translate(0, .4, 0); point6.translate(0, .95, 0); gem.setAttribute('position', new THREE.Float32BufferAttribute([...gem.attributes.position.array, ...point6.attributes.position.array], 3)); gem.deleteAttribute('uv'); gem.deleteAttribute('normal'); gem.computeVertexNormals();
  many(gem, new THREE.MeshStandardMaterial({ color: 0x5fb4d6, roughness: .1, metalness: .15, emissive: 0x1c7ca4, emissiveIntensity: .4, envMapIntensity: 2.2 }), gems, false);
  const drips = many(new THREE.SphereGeometry(.016, 6, 5), new THREE.MeshStandardMaterial({ color: 0xcfe6f2, roughness: .05, emissive: 0x2b4a58, emissiveIntensity: .6 }), tips.map(() => new THREE.Matrix4().makeScale(0, 0, 0)), false); drips.frustumCulled = false; drips.visible = false;

  // ---------- The cart ----------
  // `cart` follows the rails. `body` rides on its springs, so it can lean, dip and bounce while the wheels stay down.
  const cart = new THREE.Group(), body = new THREE.Group(), under = new THREE.Group(); group.add(cart); cart.add(under, body);
  const add = (geo, m, x, y, z, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const lean = .21, Y = .47, H = .74, rivet = new THREE.SphereGeometry(.017, 7, 5), stud = (x, y, z, m = iron) => add(rivet, m, x, y, z);
  for (let i = 0; i < 4; i++) { const y = Y + H * (i + .5) / 4, w = .424 + .156 * (i + .5) / 4, l = .615 + .225 * (i + .5) / 4; for (const s of [-1, 1]) { add(timber(.04, H / 4 - .001, l * 2 + .03, .008, i * .37 + s), wood, s * w, y, 0).rotation.z = -s * lean; add(timber(w * 2, H / 4 - .001, .04, .008, i * .53 + s * 2), wood, 0, y, s * l).rotation.x = s * lean * 1.4; } }
  for (let i = 0; i < 4; i++) add(timber(.212, .05, 1.26, .008, i), wood, -.32 + i * .213, .48, 0);
  for (const s of [-1, 1]) { // bands, rim, corners and studs
    for (const z of [-.42, .42]) { add(timber(.018, .8, .075, .005), iron, s * .53, .845, z).rotation.z = -s * lean; for (let i = 0; i < 4; i++) stud(s * (.468 + i * .042), .57 + i * .19, z); }
    for (const x of [-.27, .27]) { add(timber(.07, .8, .018, .005), iron, x, .845, s * .756).rotation.x = s * lean * 1.4; for (let i = 0; i < 4; i++) stud(x, .57 + i * .19, s * (.683 + i * .058)); }
    add(timber(.085, .06, 1.8, .015), M.bronze, s * .592, 1.225, 0); add(timber(1.27, .06, .085, .015), M.bronze, 0, 1.225, s * .858); for (const z of [-1, 1]) { const a = V(s * .435, Y, z * .63), b = V(s * .6, 1.22, z * .86), o = add(timber(.075, a.distanceTo(b), .075, .02), iron, 0, 0, 0); o.position.lerpVectors(a, b, .5); o.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
    add(timber(1.02, .05, .012, .004), M.gold, 0, .88, s * .772).rotation.x = s * lean * 1.4; add(timber(.075, .11, 1.5, .02), iron, s * .3, .41, 0, under);
  }
  const hoop = new THREE.TorusGeometry(.045, .012, 6, 14); for (const s of [-1, 1]) add(hoop, iron, 0, .56, s * .72).rotation.y = Math.PI / 2;
  // Spoked wheels, turning in pairs on their axles
  const axles = [-.5, .5].map(z => { const a = new THREE.Group(); a.position.set(0, .38, z); under.add(a); add(new THREE.CylinderGeometry(.035, .035, .98, 10), iron, 0, 0, 0, a).rotation.z = Math.PI / 2;
    for (const x of [-.4, .4]) { const tyre = add(ring([[.155, -.045], [.18, -.045], [.182, .03], [.215, .036], [.215, .05], [.155, .05], [.155, -.045]], 28), steel, x, 0, 0, a); tyre.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2; add(ring([[0, -.075], [.03, -.075], [.05, -.055], [.055, .055], [0, .06]], 14), M.gold, x * 1.04, 0, 0, a).rotation.z = Math.PI / 2; for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3, o = add(timber(.03, .125, .035, .008), iron, x, Math.cos(q) * .1, Math.sin(q) * .1, a); o.rotation.x = q; } } return fuse(a); });
  for (const z of [-.5, .5]) for (const x of [-.52, .52]) add(timber(.05, .15, .15, .02), iron, x, .39, z, under);
  const brake = new THREE.Group(); brake.position.set(.66, .5, .3); body.add(brake); add(timber(.03, .72, .035, .008), iron, 0, .36, 0, brake); add(new THREE.SphereGeometry(.04, 12, 9), M.gold, 0, .73, 0, brake);
  // The lantern: a bent hook, and a cage that swings from it
  const hook = V(.42, 1.7, -1.2); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.42, .95, -.83), V(.42, 1.35, -.91), V(.42, 1.7, -.95), V(.42, 1.8, -1.07), V(.42, 1.76, -1.2), hook]), 24, .014, 7), iron, 0, 0, 0).castShadow = false;
  const swing = new THREE.Group(); swing.position.copy(hook); body.add(swing); const LEN = .3, glass = new THREE.MeshStandardMaterial({ color: 0x3a1c04, emissive: 0xff8a2a, emissiveIntensity: 3.6 }), flame = add(ring([[0, -.055], [.022, -.045], [.032, -.015], [.024, .025], [.01, .06], [0, .08]], 12), glass, 0, -LEN + .015, 0, swing);
  const cage = [[ring([[0, .16], [.02, .155], [.03, .13], [.085, .095], [.09, .08], [.0, .085]], 14), M.gold, 0], [ring([[0, -.085], [.082, -.085], [.09, -.07], [.075, -.055], [0, -.055]], 14), M.gold, 0]]; for (const [q, m] of cage) add(q, m, 0, -LEN, 0, swing);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; add(timber(.008, .16, .008, .002), M.gold, Math.cos(a) * .072, -LEN + .015, Math.sin(a) * .072, swing); } add(new THREE.TorusGeometry(.03, .006, 5, 12), M.gold, 0, -.01, 0, swing); add(timber(.007, .11, .007, .002), M.gold, 0, -.09, 0, swing);
  fuse(under, axles); fuse(brake); fuse(swing, [flame]); swing.traverse(o => { o.castShadow = false; }); fuse(body, [swing, brake]);

  // ---------- How it rides ----------
  // Three springs (lean, dip, bounce) and a pendulum, stepped finely so they behave the same at any frame rate
  const motion = { roll: 0, pitch: 0, bump: 0 }, S = { roll: 0, pitch: 0, bump: 0, side: 0, fore: 0, vs: 0, vf: 0, v: 0, a: 0, spark: 0, grab: 0, ridden: false }, tmp = V(), kick = V();
  const turnAt = s => { const a = frame(s - .7).t, b = frame(s + .7).t, r = frame(s).r; return b.sub(a).dot(r) / 1.4; }; // how sharply the line turns right, per metre
  function step(dt, side, push, still) {
    const f = frame(at), n = Math.max(1, Math.ceil(dt / .006)), h = dt / n, spring = (k, to, stiff, drag) => { S[k] += ((to - motion[k]) * stiff - S[k] * drag) * h; motion[k] += S[k] * h; }, lat = clamp(side, -11, 11) * .75;
    for (let i = 0; i < n; i++) {
      spring('roll', clamp(-side * .0062, -.1, .1), 90, 8); spring('pitch', clamp(push * .0075, -.05, .05), 80, 7); spring('bump', 0, 320, 11);
      S.vs += ((-9.8 * f.r.y - lat) * Math.cos(S.side) - 9.8 * Math.sin(S.side) - S.vs * .42) / LEN * h; S.vf += ((-9.8 * f.t.y - push) * Math.cos(S.fore) - 9.8 * Math.sin(S.fore) - S.vf * .42) / LEN * h;
      S.side = clamp(S.side + S.vs * h, -1.15, 1.15); S.fore = clamp(S.fore + S.vf * h, -1, 1);
    }
    if (still) for (const k of ['roll', 'pitch', 'bump']) motion[k] = S[k] = 0;
  }
  function pose(shake = 0) { // rattle comes from the rail itself, so it follows distance and not time
    const r = (Math.sin(at * 5.3) * .6 + Math.sin(at * 8.9 + 1) * .4) * shake, q = Math.sin(at * 6.7 + 2) * shake; body.position.set(q * .006, motion.bump + r * .007, 0); body.rotation.set(motion.pitch + q * .006, 0, motion.roll + r * .009);
    swing.rotation.set(S.fore - motion.pitch, 0, S.side - motion.roll); brake.rotation.x = .1 - S.grab * .42;
  }
  let at = halts[0]; const ahead = V();
  function place(s) {
    const f = frame(s); mat.makeBasis(f.r, f.u, f.t.clone().negate()); cart.quaternion.setFromRotationMatrix(mat); cart.position.copy(f.p);
    const turn = (s - at) / .18 % 6.2832; for (const w of axles) w.rotation.x -= turn; at = s;
  }
  place(halts[0]); S.fore = 0; pose();
  const mine = {
    group, cart, body, halts, place, frame, wood, steel, iron, rock, motion, puffs: null, get at() { return at; }, length: L,
    path: table.filter((_, i) => i % 6 === 0 && i * STEP < railEnd).map(p => [p.x, p.z]), stops: HALTS,
    // One frame of a ride: `s` along the line, `v` in metres a second (below zero going back up)
    ride(dt, s, v, calm) {
      const was = at; place(s); S.ridden = true; if (calm || !(dt > 0)) { S.v = v; pose(); return; }
      const pace = Math.abs(v), k = turnAt(s), side = v * v * k; S.a += (clamp((v - S.v) / dt, -14, 14) - S.a) * damp(14, dt); S.v = v;
      const slow = Math.max(0, -S.a * Math.sign(v)); S.grab += ((slow > 1.5 && pace > .6 ? 1 : 0) - S.grab) * damp(6, dt);
      // A knock from each axle as it crosses a joint in the rails
      for (const o of [-.5, .5]) if (Math.floor((s + o) / 4.8) !== Math.floor((was + o) / 4.8) && Math.abs(s - was) < 4) { const hit = Math.min(1, pace / 10); S.bump += .3 * hit; S.pitch += o * .5 * hit; S.vf += o * .8 * hit; }
      step(dt, side, S.a, false); pose(Math.min(1.25, pace / 9)); flicker(dt);
      const P = mine.puffs; if (!P) return; const f = frame(s), go = Math.sign(v) || 1, hard = clamp((Math.abs(side) - 4) / 9, 0, 1);
      S.spark += dt * (hard * 85 + clamp((slow - 2) / 3, 0, 1) * clamp(pace / 5, 0, 1) * 26);
      if (S.spark >= 1) { const n = Math.floor(S.spark); S.spark -= n; const out = hard > .02 ? -Math.sign(side) : Math.random() < .5 ? -1 : 1; tmp.copy(f.p).addScaledVector(f.r, out * .47).addScaledVector(f.u, .22).addScaledVector(f.t, go * .55); kick.copy(f.t).multiplyScalar(v * .78).addScaledVector(f.r, out * 1.5).addScaledVector(f.u, 1.7); P.sparks(tmp, n, kick, 1.3); }
      if (hard > .3 && Math.random() < dt * 5) { tmp.copy(f.p).addScaledVector(f.t, -go * .9).addScaledVector(f.u, .1); P.dust(tmp, 2, { size: .35, life: 1.1 }); }
    },
    // Every other frame: let the springs and the lantern come to rest, and the roof drip
    idle(dt, time, calm) {
      if (!S.ridden && !calm) { S.a = S.v = 0; S.grab += (1 - S.grab) * damp(6, dt); step(dt, 0, 0, false); pose(); flicker(dt); } S.ridden = false; if (calm) { S.side = S.fore = S.vs = S.vf = 0; step(0, 0, 0, true); pose(); }
      drips.visible = !calm && tips.length > 0; if (drips.visible) { tips.forEach((d, i) => { const q = time * (.22 + d.s * .16) + d.s * 7, l = (q - Math.floor(q)) / (.22 + d.s * .16), y = d.y - 4.9 * Math.max(0, l - 1) ** 2, grow = Math.min(1, l); mat.makeScale(grow, grow * (l > 1 ? 1.9 : 1.2), grow); if (y < d.floor + .02) mat.makeScale(0, 0, 0); drips.setMatrixAt(i, mat.setPosition(d.x, y, d.z)); }); drips.instanceMatrix.needsUpdate = true; }
    },
    seat(s, out) { const f = frame(s); return out.copy(f.p).addScaledVector(f.u, 1.8).addScaledVector(f.t, -.46); },
    // Where the light that shows the tunnel sits: just ahead of the cart
    lantern(s, out) { const f = frame(s); return out.copy(f.p).addScaledVector(f.u, 1.35).addScaledVector(f.t, 1.4).addScaledVector(f.r, .3); },
    lanternAt(out) { return flame.getWorldPosition(out); },
    // Where to look while moving: a little further down the line
    ahead(s) { return point(Math.min(L - 1, s + 4.2), ahead).addScaledVector(UP, 1.5); },
    bend(s) { const a = frame(s - .5).t, b = frame(s + 2.5).t; return a.z * b.x - a.x * b.z; },
  };
  let burn = 0; function flicker(dt) { burn += dt; const k = 1 + Math.sin(burn * 11) * .06 + Math.sin(burn * 17.3) * .05; flame.scale.set(2 - k, k, 2 - k); glass.emissiveIntensity = 3.6 * k; }
  return mine;
}
