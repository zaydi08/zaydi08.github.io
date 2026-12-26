// The cart line under the pyramid: a tunnel, its rails and the cart. What stands at each stop is in work.js.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, fbm } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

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

export function buildMine({ M, scene, solid, torches }) {
  const group = new THREE.Group(); scene.add(group);
  const curve = new THREE.CatmullRomCurve3(TRACK.map(p => V(...p)), false, 'centripetal'); curve.arcLengthDivisions = 1600;
  const L = curve.getLength(), STEP = .25, table = Array.from({ length: Math.ceil(L / STEP) + 1 }, (_, i) => curve.getPointAt(Math.min(1, i * STEP / L)));
  const point = (s, out = V()) => { const k = Math.min(table.length - 1.001, Math.max(0, s / STEP)), i = Math.floor(k); return out.lerpVectors(table[i], table[i + 1], k - i); };
  // Position and axes of the track at a distance along it
  const frame = s => { const p = point(s), t = point(s + .4).sub(point(s - .4)).normalize(), r = t.clone().cross(UP).normalize(); return { p, t, r, u: r.clone().cross(t) }; };
  const find = q => { const v = V(...q); let best = 0; table.forEach((p, i) => { if (p.distanceTo(v) < table[best].distanceTo(v)) best = i; }); return best * STEP; };
  const halts = HALTS.map(find), mouth = find([-25.95, 0, -25]), cave = [1, 2, 3].map(i => halts[i]), last = halts[4], railEnd = last + 2.9;

  // ---------- Rock ----------
  const rock = (() => {
    const n = 512, c = canvas(n), b = canvas(n), A = c.getContext('2d').createImageData(n, n), B = b.getContext('2d').createImageData(n, n);
    for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) {
      const u = x / n, v = y / n, w = fbm(u, v, 3), bed = Math.abs(((v * 5 + w * 1.5) % 1) - .5) * 2, chip = fbm(u, v, 14), grit = fbm(u + .3, v + .7, 60), h = bed ** .5 * .42 + chip * .42 + grit * .16, t = .5 + h * .62 + (w - .5) * .25;
      A.data[k] = 178 * t; A.data[k + 1] = 143 * t; A.data[k + 2] = 104 * t * (.95 + w * .1); A.data[k + 3] = 255; B.data[k] = B.data[k + 1] = B.data[k + 2] = 255 * h; B.data[k + 3] = 255;
    }
    c.getContext('2d').putImageData(A, 0, 0); b.getContext('2d').putImageData(B, 0, 0);
    // The texture is laid on from three sides and blended, so it never stretches round a corner
    const m = new THREE.MeshStandardMaterial({ map: texture(c), bumpMap: texture(b, { color: false }), bumpScale: 1, roughness: 1, vertexColors: true });
    m.onBeforeCompile = q => {
      q.vertexShader = 'varying vec3 wp, wn;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp = position; wn = normal;');
      q.fragmentShader = 'varying vec3 wp, wn;\nvec4 three(sampler2D t) { vec3 b = pow(abs(normalize(wn)), vec3(4.)); b /= b.x + b.y + b.z; vec3 p = wp / 3.1; return texture2D(t, p.zy) * b.x + texture2D(t, p.xz) * b.y + texture2D(t, p.xy) * b.z; }\n' + q.fragmentShader
        .replace('#include <map_fragment>', 'diffuseColor *= three(map);')
        .replace('#include <normal_fragment_maps>', 'float hgt = three(bumpMap).x * .34; normal = perturbNormalArb(-vViewPosition, normal, vec2(dFdx(hgt), dFdy(hgt)), faceDirection);');
    };
    return m;
  })();
  const bulge = s => Math.max(...cave.map(c => 1 - smooth(4.6, 7.4, Math.abs(s - c)))), hall = s => smooth(last - 7, last - 3, s);
  const rough = (x, y, z) => (Math.sin(1.7 * x + 2.1 * y + Math.sin(z * 1.3)) + Math.sin(2.3 * z - 1.1 * x + 1.3 * y) + .6 * Math.sin(4.7 * x + 3.9 * z + y) + .6 * Math.sin(5.3 * y + 4.1 * z - 2 * x)) / 3.2;
  // One slice across the tunnel: the floor from left to right, then the wall and roof back over. Stops get a cave on the right.
  const WALL = 22, FLOOR = 10;
  function slice(s, shrink = 1) {
    const f = frame(s), b = bulge(s), e = hall(s), open = smooth(mouth, mouth + 3, s), wr = 1.66 + .3 * open + b * 7 + e * 3.4, wl = 1.66 + .3 * open + b * .3 + e * 3.4, h = 3.72 - .4 * open + b * 2 + e * 2.3;
    const cx = (wr - wl) / 2, a = (wr + wl) / 2, put = (x, y, d) => { const p = f.p.clone().addScaledVector(f.r, cx + (x - cx) * shrink).addScaledVector(UP, y); if (d) p.addScaledVector(f.r, Math.sign(x - cx) * d * Math.min(1, Math.abs(x - cx) / a * 1.4)).addScaledVector(UP, d * Math.min(1, y / h)); return p; };
    const floor = Array.from({ length: FLOOR + 1 }, (_, i) => { const x = -wl - .45 + (wl + wr + .9) * i / FLOOR, p = put(x, 0); if (Math.abs(x) > 1.1) p.y += (rough(p.x * 1.3, 0, p.z * 1.3) + .4) * .05 * open; return p; });
    const wall = Array.from({ length: WALL + 1 }, (_, i) => { const t = Math.PI * i / WALL, c = Math.cos(t), y = Math.sin(t) ** .55 * h * (shrink < 1 ? shrink : 1), x = cx + a * Math.sign(c) * Math.abs(c) ** .5, q = put(x, y); return put(x, y - (i && i < WALL ? 0 : .12), rough(q.x, q.y, q.z) * .3 * open * (i && i < WALL ? 1 : .4)); });
    return { floor, wall, width: wl + wr };
  }
  const buf = { p: [], u: [], c: [], i: [] };
  function skin(rows, tint, along) { // stitch rows of points into a surface
    const n = rows[0].length, s = buf.p.length / 3;
    rows.forEach((row, j) => { let v = 0; row.forEach((p, i) => { if (i) v += p.distanceTo(row[i - 1]); const k = tint(i / (n - 1), j); buf.p.push(p.x, p.y, p.z); buf.u.push(along(j), v); buf.c.push(...k); }); });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const q = s + j * n + i; buf.i.push(q, q + 1, q + n + 1, q, q + n + 1, q + n); }
  }
  const slices = []; for (let s = mouth; s < L - .3; s += .55) slices.push({ s, ...slice(s) });
  const dim = (k, r, g, b) => [r * k, g * k, b * k];
  skin(slices.map(q => q.floor), t => dim(.5 + .5 * Math.min(1, Math.min(t, 1 - t) * 6), 1.1, 1, .86), j => slices[j].s);
  skin(slices.map(q => q.wall), t => dim(.45 + .55 * Math.min(1, Math.min(t, 1 - t) * 7), .92, .84, .8), j => slices[j].s);
  const end = slices.at(-1).s; // the face still being dug
  skin([1, .8, .6, .4, .2, .02].map(k => { const w = slice(end, k).wall, t = frame(end).t; return w.map(p => p.addScaledVector(t, k === 1 ? 0 : -.25 - rough(p.x * 1.2, p.y * 1.2, p.z) * .35)); }), () => [.8, .74, .7], j => j * .8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(buf.c, 3)); g.setIndex(buf.i); g.computeVertexNormals();
  const shell = new THREE.Mesh(g, rock); shell.receiveShadow = true; group.add(shell); solid.push(shell);

  // ---------- Rails, sleepers and props ----------
  const steel = new THREE.MeshStandardMaterial({ color: 0xa9a39a, metalness: .85, roughness: .34 });
  const wood = (() => { const c = canvas(256, 256), q = c.getContext('2d'); q.fillStyle = '#8a5a30'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { q.strokeStyle = ['#6d4322', '#a06c3c', '#7b4d28'][i % 3]; q.lineWidth = 1 + i % 3; q.beginPath(); const y = i * 3.7; q.moveTo(0, y); q.bezierCurveTo(80, y + Math.sin(i) * 7, 170, y - Math.cos(i * 1.7) * 7, 256, y); q.stroke(); } return new THREE.MeshStandardMaterial({ map: texture(c), roughness: .9 }); })();
  function rail(side) {
    const P = [[-.035, .1], [-.035, .2], [.035, .2], [.035, .1]], p = [], ix = [];
    const rows = []; for (let s = .3; s < railEnd; s += .4) rows.push(frame(s));
    for (let e = 0; e < 3; e++) { const b = p.length / 3; rows.forEach(f => { for (const [x, y] of [P[e], P[e + 1]]) { const q = f.p.clone().addScaledVector(f.r, side * .4 + x).addScaledVector(f.u, y); p.push(q.x, q.y, q.z); } }); for (let j = 0; j < rows.length - 1; j++) { const q = b + j * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setIndex(ix); r.computeVertexNormals(); const m = new THREE.Mesh(r, steel); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; group.add(m);
  }
  rail(-1); rail(1);
  const mat = new THREE.Matrix4(), rot = new THREE.Matrix4();
  const many = (geo, m, list) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = im.receiveShadow = true; group.add(im); return im; };
  const set = (f, x, y, roll = 0) => { const q = f.p.clone().addScaledVector(f.r, x).addScaledVector(f.u, y); mat.makeBasis(f.r, f.u, f.t.clone().negate()); if (roll) mat.multiply(rot.makeRotationZ(roll)); return mat.clone().setPosition(q); };
  const ties = []; for (let s = .5; s < railEnd; s += .72) ties.push(set(frame(s), Math.sin(s * 9) * .03, .05, Math.sin(s * 5) * .01)); many(new THREE.BoxGeometry(1.25, .1, .2), wood, ties);
  const posts = [], beams = []; let n = 0;
  const lamp = (f, x, y) => { // a torch on a post, facing the track
    const side = -Math.sign(x), p = f.p.clone().addScaledVector(f.r, x + side * .24).addScaledVector(UP, y), cup = new THREE.Mesh(new THREE.CylinderGeometry(.1, .04, .26, 10), M.bronze); cup.position.copy(p).y -= .16; group.add(cup);
    torches.push({ p, s: (p.x * 7 + p.z * 3) % 50 + 50, k: 1 });
  };
  for (let s = mouth + 1.6; s < L - 8; s += 3.9) {
    if (bulge(s) > .01 || hall(s) > .01) continue; const f = frame(s); f.t.y = 0; f.t.normalize(); f.u = UP; const lean = Math.sin(s * 3) * .03;
    for (const x of [-1.42, 1.42]) posts.push(set(f, x, 1.36, x * .03 + lean)); beams.push(set(f, 0, 2.8, lean)); if (n++ % 2 === 0) lamp(f, n % 4 === 1 ? -1.42 : 1.42, 2.05);
  }
  many(new THREE.BoxGeometry(.22, 2.75, .24), wood, posts); many(new THREE.BoxGeometry(3.3, .26, .28), wood, beams);

  // ---------- The cart ----------
  const cart = new THREE.Group(); group.add(cart);
  const add = (geo, m, x, y, z, parent = cart) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const tub = add(new THREE.CylinderGeometry(.82, .6, .74, 4, 1, true), wood.clone(), 0, .84, 0); tub.geometry.rotateY(Math.PI / 4); tub.geometry.scale(1, 1, 1.45); tub.material.side = THREE.DoubleSide; tub.material.color.set(0xd8b592); tub.geometry.computeVertexNormals();
  add(new THREE.BoxGeometry(.9, .07, 1.3), wood, 0, .48, 0);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.09, .1, 1.8), M.bronze, s * .59, 1.22, 0); add(new THREE.BoxGeometry(1.28, .1, .09), M.bronze, 0, 1.22, s * .855); add(new THREE.BoxGeometry(1.06, .07, .06), M.gold, 0, .86, s * .74).rotation.x = s * -.2; }
  const wheels = []; for (const x of [-.42, .42]) for (const z of [-.5, .5]) { const w = add(new THREE.CylinderGeometry(.2, .2, .09, 20), M.bronze, x, .38, z); w.rotation.z = Math.PI / 2; const h = add(new THREE.CylinderGeometry(.06, .06, .13, 10), M.gold, x, .38, z); h.rotation.z = Math.PI / 2; for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(.3, .1, .035), steel, 0, 0, 0, w).rotation.y = i * Math.PI / 2; wheels.push(w); }
  const lantern = add(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb347, emissiveIntensity: 2.4 }), 0, 1, -.97); add(new THREE.CylinderGeometry(.13, .1, .12, 14), M.gold, 0, 1, -.89).rotation.x = Math.PI / 2;

  let at = halts[0]; const ahead = V();
  function place(s) {
    const f = frame(s); mat.makeBasis(f.r, f.u, f.t.clone().negate()); cart.quaternion.setFromRotationMatrix(mat); cart.position.copy(f.p);
    for (const w of wheels) { w.rotation.x -= (s - at) / .2 % 6.2832; } at = s;
  }
  place(halts[0]);
  return {
    group, cart, halts, place, frame, wood, steel, get at() { return at; }, length: L,
    path: table.filter((_, i) => i % 6 === 0 && i * STEP < railEnd).map(p => [p.x, p.z]), stops: HALTS,
    seat(s, out) { const f = frame(s); return out.copy(f.p).addScaledVector(f.u, 1.8).addScaledVector(f.t, -.46); },
    // The lantern on the front, which lights the tunnel
    lantern(s, out) { const f = frame(s); return out.copy(f.p).addScaledVector(f.u, 1).addScaledVector(f.t, 1.15); },
    // Where to look while moving: a little further down the line
    ahead(s) { return point(Math.min(L - 1, s + 4.2), ahead).addScaledVector(UP, 1.5); },
    bend(s) { const a = frame(s - .5).t, b = frame(s + 2.5).t; return a.z * b.x - a.x * b.z; },
  };
}
