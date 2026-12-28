// Living things are modelled here the way a sculptor adds clay: rounded lumps that flow into each other, turned into one
// smooth skin. The skin can then grow fur: thin shells above it, each showing only the cross-section of its hairs.
import * as THREE from '../lib/three.module.min.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

// Lumps. All take { k: how softly it joins what is there, cut: carve instead of add, color: [r, g, b] 0..1 linear, fur: metres, comb: [x, y, z] }
export const limb = (a, b, r0, r1 = r0, o = {}) => ({ a, b, r0, r1, k: .05, ...o }); // a tapered rod between two points
export const lump = (c, r, o = {}) => ({ c, r: Array.isArray(r) ? r : [r, r, r], k: .05, ...o, m: o.turn && new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn))).transpose().elements }); // an ellipsoid, `turn` in radians
export const both = (...parts) => parts.flat(9).flatMap(p => { const f = v => v && [-v[0], v[1], v[2]]; return [p, p.c ? { ...lump(f(p.c), p.r, { ...p, c: f(p.c), turn: p.turn && [p.turn[0], -p.turn[1], -p.turn[2]], comb: f(p.comb) }) } : { ...p, a: f(p.a), b: f(p.b), comb: f(p.comb) }]; }); // the part and its mirror image

function reach(p, x, y, z) {
  if (p.c) {
    let dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2]; const m = p.m; if (m) { const X = m[0] * dx + m[3] * dy + m[6] * dz, Y = m[1] * dx + m[4] * dy + m[7] * dz; dz = m[2] * dx + m[5] * dy + m[8] * dz; dx = X; dy = Y; }
    const [a, b, c] = p.r, ex = dx / a, ey = dy / b, ez = dz / c, k0 = Math.sqrt(ex * ex + ey * ey + ez * ez), fx = ex / a, fy = ey / b, fz = ez / c, k1 = Math.sqrt(fx * fx + fy * fy + fz * fz); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
  }
  const [ax, ay, az] = p.a, bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az, h = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz || 1));
  const ux = x - ax - bx * h, uy = y - ay - by * h, uz = z - az - bz * h; return Math.sqrt(ux * ux + uy * uy + uz * uz) - lerp(p.r0, p.r1, h);
}
export function field(parts) { // the distance to the skin at any point, below zero inside
  return (x, y, z) => { let d = 9; for (const p of parts) { const e = reach(p, x, y, z); if (p.cut) { const h = Math.max(0, p.k - Math.abs(-e - d)) / p.k; d = Math.max(d, -e) + h * h * p.k * .25; } else { const h = Math.max(0, p.k - Math.abs(e - d)) / p.k; d = Math.min(d, e) - h * h * p.k * .25; } } return d; };
}

// Turns lumps into a mesh. `cell` is the size of a facet in metres. `paint(x, y, z, nx, ny, nz, c)` may change c = [r, g, b, fur length].
// Look-ups far from the skin are skipped, so half a centimetre on something cat-sized takes a few hundredths of a second.
export function sculpt(parts, { cell = .02, paint, color = [.5, .5, .5], fur = 0, comb = [0, -1, 0] } = {}) {
  const f = field(parts), lo = [9, 9, 9], hi = [-9, -9, -9];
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
    let mask = 0; for (let q = 0; q < 8; q++) { v[q] = S[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) mask |= 1 << q; } if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); m++; }
    id[at(i, j, k)] = P.length / 3; whose.push(near.get(at(i - i % B, j - j % B, k - k % B)) ?? [parts, f]); P.push(o[0] + (i + x / m) * cell, o[1] + (j + y / m) * cell, o[2] + (k + z / m) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = S[at(i, j, k)] < 0; if (s !== S[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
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
