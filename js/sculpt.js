// Living things are modelled here the way a sculptor adds clay: rounded lumps that flow into each other, turned into one
// smooth skin. The skin can then grow fur: thin shells above it, each showing only the cross-section of its hairs.
import * as THREE from '../lib/three.module.min.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

// Lumps. All take { k: how softly it joins what is there, cut: carve instead of add, color: [r, g, b] 0..1 linear, fur: metres, comb: [x, y, z] }
export const limb = (a, b, r0, r1 = r0, o = {}) => ({ a, b, r0, r1, k: .05, ...o }); // a tapered rod between two points
export const lump = (c, r, o = {}) => ({ c, r: Array.isArray(r) ? r : [r, r, r], k: .05, ...o, m: o.turn && new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn))).transpose().elements }); // an ellipsoid, `turn` in radians
export const both = (...parts) => parts.flat(9).flatMap(p => { const f = v => v && [-v[0], v[1], v[2]]; return [p, p.c ? { ...lump(f(p.c), p.r, { ...p, c: f(p.c), turn: p.turn && [p.turn[0], -p.turn[1], -p.turn[2]], comb: f(p.comb) }) } : { ...p, a: f(p.a), b: f(p.b), comb: f(p.comb) }]; }); // the part and its mirror image

// The same lump as plain numbers in a fixed order, which the browser works through several times faster
class Firm {
  constructor(p) {
    const q = p.c || p.a, e = p.b || q, r = p.r || [p.r0, p.r1, 1], m = p.m || [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.round = !!p.c; this.cut = !!p.cut; this.turned = !!p.m; this.k = +p.k; this.x = +q[0]; this.y = +q[1]; this.z = +q[2];
    this.bx = e[0] - q[0]; this.by = e[1] - q[1]; this.bz = e[2] - q[2]; this.over = 1 / (this.bx ** 2 + this.by ** 2 + this.bz ** 2 || 1); this.r0 = +r[0]; this.r1 = +r[1]; this.r2 = +r[2]; this.i0 = 1 / r[0]; this.i1 = 1 / r[1]; this.i2 = 1 / r[2]; this.least = -Math.min(r[0], r[1], r[2]);
    [this.m0, this.m1, this.m2, this.m3, this.m4, this.m5, this.m6, this.m7, this.m8] = m; this.c = p.c; this.a = p.a; this.b = p.b; this.r = p.r; this.m = p.m; this.color = p.color; this.fur = p.fur; this.comb = p.comb;
  }
}
const firm = p => p instanceof Firm ? p : new Firm(p);
function reach(p, x, y, z) {
  let dx = x - p.x, dy = y - p.y, dz = z - p.z;
  if (p.round) {
    if (p.turned) { const X = p.m0 * dx + p.m3 * dy + p.m6 * dz, Y = p.m1 * dx + p.m4 * dy + p.m7 * dz; dz = p.m2 * dx + p.m5 * dy + p.m8 * dz; dx = X; dy = Y; }
    dx *= p.i0; dy *= p.i1; dz *= p.i2; const k0 = Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= p.i0; dy *= p.i1; dz *= p.i2; const k1 = Math.sqrt(dx * dx + dy * dy + dz * dz); return k1 < 1e-9 ? p.least : k0 * (k0 - 1) / k1;
  }
  let h = (dx * p.bx + dy * p.by + dz * p.bz) * p.over; h = h < 0 ? 0 : h > 1 ? 1 : h; dx -= p.bx * h; dy -= p.by * h; dz -= p.bz * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - p.r0 - (p.r1 - p.r0) * h;
}
export function field(parts) { // the distance to the skin at any point, below zero inside
  const list = parts.map(firm), n = list.length;
  return (x, y, z) => { let d = 9; for (let i = 0; i < n; i++) { const p = list[i], k = p.k, e = reach(p, x, y, z); if (p.cut) { const g = -e, u = g - d, h = k - (u < 0 ? -u : u); d = g > d ? g : d; if (h > 0) d += h * h / k * .25; } else { const u = e - d, h = k - (u < 0 ? -u : u); d = e < d ? e : d; if (h > 0) d -= h * h / k * .25; } } return d; };
}

// Turns lumps into a mesh. `cell` is the size of a facet in metres. `paint(x, y, z, nx, ny, nz, c)` may change c = [r, g, b, fur length].
// Look-ups far from the skin are skipped, so half a centimetre on something cat-sized takes a few hundredths of a second.
export function sculpt(parts, { cell = .02, paint, color = [.5, .5, .5], fur = 0, comb = [0, -1, 0] } = {}) {
  parts = parts.map(firm); const f = field(parts), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of parts) if (!p.cut) for (let i = 0; i < 3; i++) { const R = p.c ? (p.m ? Math.max(...p.r) : p.r[i]) : 0; for (const [q, r] of p.c ? [[p.c, R]] : [[p.a, p.r0], [p.b, p.r1]]) { lo[i] = Math.min(lo[i], q[i] - r); hi[i] = Math.max(hi[i], q[i] + r); } }
  const pad = cell * 2.5, n = lo.map((v, i) => Math.ceil((hi[i] - v + pad * 2) / cell) + 1), [nx, ny, nz] = n, S = new Float32Array(nx * ny * nz).fill(9), o = lo.map(v => v - pad), at = (i, j, k) => i + nx * (j + ny * k), B = 4, near = new Map(), slack = cell * B * 1.5;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const X = o[0] + (i + B / 2) * cell, Y = o[1] + (j + B / 2) * cell, Z = o[2] + (k + B / 2) * cell, mid = f(X, Y, Z), far = Math.abs(mid) > cell * B * 1.9; // ellipsoids understate how far away they are, hence the margin
    // Each block only has to ask the lumps close enough to shape its bit of skin
    let g = f; if (!far) { const own = parts.filter(p => { const e = reach(p, X, Y, Z); return p.cut ? e < p.k - mid + slack : e < mid + p.k + slack; }); g = field(own); near.set(at(i, j, k), [own, g]); }
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) S[at(a, b, c)] = far ? mid : g(o[0] + a * cell, o[1] + b * cell, o[2] + c * cell);
  }
  // One vertex in every cell the skin passes through, one quad across every edge it crosses
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8), whose = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (Math.abs(S[at(i, j, k)]) > cell * 4) continue; let mask = 0; for (let q = 0; q < 8; q++) { v[q] = S[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) mask |= 1 << q; } if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); m++; }
    id[at(i, j, k)] = P.length / 3; whose.push(near.get(at(i - i % B, j - j % B, k - k % B)) ?? [parts, f]); P.push(o[0] + (i + x / m) * cell, o[1] + (j + y / m) * cell, o[2] + (k + z / m) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (Math.abs(S[at(i, j, k)]) > cell * 4) continue; const s = S[at(i, j, k)] < 0; if (s !== S[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== S[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s); if (s !== S[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Float32Array(N * 3), hair = new Float32Array(N * 4), e = cell * .6, c = [0, 0, 0, 0], w = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const [own, f] = whose[i], d = f(x, y, z); let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), g = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, g) || 1; a /= l; b /= l; g /= l;
    const pull = Math.max(-cell, Math.min(cell, d * 2 * e / l)); pos[i * 3] = x -= a * pull; pos[i * 3 + 1] = y -= b * pull; pos[i * 3 + 2] = z -= g * pull; nor.set([a, b, g], i * 3); uv.set([x + z, y], i * 2);
    // Colour, hair length and the way it lies are shared out between the lumps nearby
    let t = 0; c[0] = c[1] = c[2] = c[3] = w[0] = w[1] = w[2] = 0; for (const p of own) { if (p.cut) continue; const q = Math.exp(-Math.max(0, reach(p, x, y, z)) / (p.k * .35 + 1e-4)) + 1e-9, C = p.color || color, W = p.comb || comb; t += q; for (let m = 0; m < 3; m++) { c[m] += C[m] * q; w[m] += W[m] * q; } c[3] += (p.fur ?? fur) * q; } for (let m = 0; m < 4; m++) c[m] /= t;
    paint?.(x, y, z, a, b, g, c); col.set([c[0], c[1], c[2]], i * 3); const dot = w[0] * a + w[1] * b + w[2] * g; w[0] -= a * dot; w[1] -= b * dot; w[2] -= g * dot; const L = Math.max(Math.hypot(...w), t * .25); hair.set([w[0] / L, w[1] / L, w[2] / L, c[3]], i * 4); // hair lies along the skin
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('hair', new THREE.BufferAttribute(hair, 4)); G.setIndex(I); return G;
}

// ---------- Fur ----------
// A phone's screen is too small to tell so many shells apart
const phone = Math.min(innerWidth, innerHeight) < 600; export const layers = n => phone ? Math.ceil(n / 2) : n;
// `coat` is a sculpted skin. Returns the same skin repeated `shells` times for one draw call. Wear it over the skin itself.
export function pelt(coat, shells) {
  const g = new THREE.InstancedBufferGeometry(); g.index = coat.index; for (const k of ['position', 'normal', 'uv', 'color', 'hair']) g.setAttribute(k, coat.attributes[k]);
  g.setAttribute('shell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: shells }, (_, i) => (i + 1) / shells), 1)); g.instanceCount = shells; coat.computeBoundingSphere(); g.boundingSphere = coat.boundingSphere.clone(); g.boundingSphere.radius += .05; g.boundingBox = null; return g;
}
// The hairs. `thick` is the distance between them in metres; `lie` is how flat they lie, 0 standing to 2 sleek.
const coats = {};
export function furMaterial({ thick = .006, lie = 1.1, gloss = .5, key = 'fur' } = {}) {
  const id = [thick, lie, gloss, key].join(); if (coats[id]) return coats[id];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 - gloss * .55, metalness: 0, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 hair;attribute float shell;varying vec3 vRoot,vLie;varying float vShell,vLong;\n' + s.vertexShader.replace('#include <begin_vertex>', `vRoot=position;vShell=shell;vLong=hair.w;
      vec3 transformed=position+normal*hair.w*shell*(1.-.32*shell*${lie.toFixed(2)})+hair.xyz*hair.w*shell*shell*${lie.toFixed(2)};vLie=normalize((modelViewMatrix*vec4(hair.xyz+normal*.35,0.)).xyz);`);
    s.fragmentShader = `varying vec3 vRoot,vLie;varying float vShell,vLong;float hs(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n` + s.fragmentShader
      .replace('#include <alphatest_fragment>', `if(vLong<.0008)discard;
        vec3 q=vRoot/${thick.toFixed(5)},c=floor(q);float id=hs(c),far=clamp(length(fwidth(q))*.55,0.,1.);vec3 o=fract(q)-.5-(vec3(id,hs(c+7.),hs(c+19.))-.5)*.5;
        float tall=.45+.55*hs(c+3.),r=.62*(1.-vShell/tall),a=clamp((r-length(o))/max(.12,length(fwidth(q)))+.5,0.,1.)*step(vShell,tall);
        a=mix(a,pow(1.-vShell,1.4)*.8,far);if(a<.03)discard;diffuseColor.a=a; // from afar, single hairs melt into a soft edge
        diffuseColor.rgb*=mix(.3,1.25,pow(vShell,.7))*mix(mix(.72,1.3,id),1.,far*.7);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Hair shines in bands across its length, not in spots
        float vt=dot(vLie,normalize(vViewPosition)),band=pow(max(0.,1.-vt*vt),8.);reflectedLight.directSpecular*=mix(.25,1.6,band)*${gloss.toFixed(2)};reflectedLight.directDiffuse+=reflectedLight.directDiffuse*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*.8;`);
  };
  m.customProgramCacheKey = () => 'fur-' + id; return (coats[id] = m);
}
