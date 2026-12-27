// The royal sarcophagus. A granite step, a lapis chest inlaid with gold, and a gold king asleep on the lid.
// Open it and it wakes: a tremor, light in the crack, a slab too heavy to hurry, and a chest full of gold.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, glyph } from './textures.js';
import { sculpt, limb, lump } from './sculpt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, wander = t => { const i = Math.floor(t), f = t - i; return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f); };
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', HASH = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';

// ---------- Inlay ----------
// Each ink is a material: its colour, how high it stands, how rough it is and whether it is metal. Everything is
// drawn twice, once in colour and once as those three numbers, so gold wire really stands proud of the glass.
const INKS = { gold: ['#e8b765', .86, .3, 1], skin: ['#efc47c', .86, .25, 1], limb: ['#e6b768', .86, .3, 1], wire: ['#efbd66', 1, .26, 1], dull: ['#6a4720', .4, .58, 1], lapis: ['#1b2f66', .42, .2, 0], sky: ['#27457f', .42, .22, 0], night: ['#101d42', .36, .2, 0], teal: ['#2f8078', .44, .26, 0], red: ['#85261a', .44, .2, 0], white: ['#d8ccb2', .5, .3, 0], black: ['#07070a', .46, .08, 0] };
export function inlay(w, h, k, T) {
  const c = [canvas(Math.round(w * k), Math.round(h * k)), canvas(Math.round(w * k), Math.round(h * k))], g = c.map(q => q.getContext('2d', { willReadFrequently: true })), W = c[0].width, H = c[0].height;
  const code = i => `rgb(${INKS[i][1] * 255 | 0},${INKS[i][2] * 255 | 0},${INKS[i][3] * 255 | 0})`, both = f => g.forEach((q, i) => f(q, i));
  const P = {
    // Draw in metres. `x`, `y` is where the origin falls, in metres from the top left. `up` turns y to point up.
    frame(x, y, up) { both(q => q.setTransform(k, 0, 0, up ? -k : k, x * k, y * k)); return P; },
    paint(ink, f) { both((q, i) => { q.fillStyle = q.strokeStyle = i ? code(ink) : INKS[ink][0]; q.lineCap = q.lineJoin = 'round'; f(q); }); return P; },
    fill: (ink, path) => P.paint(ink, q => q.fill(path)), line: (ink, path, width) => P.paint(ink, q => { q.lineWidth = width; q.stroke(path); }), rect: (ink, ...r) => P.paint(ink, q => q.fillRect(...r)),
    clip(path, f) { both(q => { q.save(); q.clip(path); }); f(); both(q => q.restore()); },
    glyph(ch, x, y, s) { const px = Math.min(512, Math.ceil(s * k * 1.3)); both((q, i) => q.drawImage(i ? glyph(ch, code('gold'), code('wire'), px) : glyph(ch, '#e09a34', '#ffdc92', px), x - s / 2, y - s / 2, s, s)); },
    // Only the height, drawn with a gradient: for pleats and anything else that is round
    swell(style, f) { g[1].save(); g[1].globalCompositeOperation = 'multiply'; g[1].fillStyle = style; f(g[1]); g[1].restore(); return P; }, relief: g[1],
    done(normal = 1, ex, shine, round = 1) {
      { const s = canvas(W >> round, H >> round), q = s.getContext('2d'), G = g[1]; G.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(c[1], 0, 0, s.width, s.height); G.globalAlpha = .8; G.drawImage(s, 0, 0, W, H); } // no edge made by hand is knife-sharp
      const A = g[0].getImageData(0, 0, W, H), D = g[1].getImageData(0, 0, W, H), N = new ImageData(W, H), d = D.data, a = A.data, z = N.data, h = new Float32Array(W * H);
      for (let i = 0; i < h.length; i++) h[i] = d[i * 4];
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, u = y ? i - W : i, b = y < H - 1 ? i + W : i, dx = (h[l] - h[r]) * .011 * normal, dy = (h[b] - h[u]) * .011 * normal, m = dx || dy ? 127 / Math.sqrt(dx * dx + dy * dy + 1) : 127, p = i * 4;
        z[p] = dx * m + 128; z[p + 1] = dy * m + 128; z[p + 2] = m + 128; z[p + 3] = 255;
        // Dirt has settled beside every raised edge
        const low = Math.max(0, (h[l] + h[r] + h[u] + h[b]) / 4 - h[i]) / 255, t = 1 - Math.min(.55, low * 2.4); a[p] *= t; a[p + 1] *= t; a[p + 2] *= t; d[p] = 255;  d[p + 3] = a[p + 3] = 255;
      }
      const n = canvas(W, H); n.getContext('2d').putImageData(N, 0, 0); g[0].putImageData(A, 0, 0); g[1].putImageData(D, 0, 0); const o = { repeat: false }, arm = texture(c[1], { ...o, color: false });
      return aged(new THREE.MeshStandardMaterial({ map: texture(c[0], o), normalMap: texture(n, { ...o, color: false }), roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1, ...ex }), shine);
    },
  }; return P;
}
// What three thousand years do, for metal and glass alike: leaf that lies unevenly, hairline scratches, smudges, and dust on
// whatever faces up. Laid on from three sides, in metres, so it needs no help from the shape.
let leaf; function patina() {
  if (leaf) return leaf; const n = 512, c = canvas(n), g = c.getContext('2d', { willReadFrequently: true }); const layer = (q, a) => { const s = canvas(q), d = s.getContext('2d'), im = d.createImageData(q, q); for (let i = 0; i < q * q; i++) im.data.set([v = at(i * 1.37 + q) * 255, v, v, 255], i * 4); d.putImageData(im, 0, 0); g.save(); g.globalAlpha = a; g.translate(n / 2, n / 2); g.rotate(q); g.drawImage(s, -n * .72, -n * .72, n * 1.44, n * 1.44); g.restore(); }; let v;
  layer(5, 1); layer(11, .5); const smudge = g.getImageData(0, 0, n, n).data; layer(24, .34); layer(60, .14); layer(170, .035); g.globalAlpha = 1;
  for (let i = 0; i < 260; i++) { const x = at(i) * n, y = at(i + 300) * n, a = at(i + 600) * 6.3, l = 8 + at(i + 900) ** 3 * 150; g.strokeStyle = `rgba(${i % 3 ? '0,0,0' : '255,255,255'},${.05 + at(i + 80) * .16})`; g.lineWidth = .5 + at(i + 40) * .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 4, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const im = g.getImageData(0, 0, n, n), h = im.data, H = Float32Array.from({ length: n * n }, (_, i) => h[i * 4]); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const q = (a, b) => H[Math.min(n - 1, Math.max(0, y + b)) * n + Math.min(n - 1, Math.max(0, x + a))]; h[i * 4] = 128 + (q(-1, 0) - q(1, 0) + q(-2, -1) - q(2, -1) + q(-2, 1) - q(2, 1)) * 1.1; h[i * 4 + 1] = 128 + (q(0, -1) - q(0, 1) + q(-1, -2) - q(-1, 2) + q(1, -2) - q(1, 2)) * 1.1; h[i * 4 + 2] = smudge[i * 4]; } g.putImageData(im, 0, 0);
  leaf = texture(c, { color: false }); leaf.wrapS = leaf.wrapT = THREE.MirroredRepeatWrapping; return leaf;
}
export function aged(m, shine = .05, dusty = .5) {
  m.onBeforeCompile = s => {
    s.uniforms.leaf = { value: patina() }; s.uniforms.shine = { value: shine }; s.uniforms.dusty = { value: dusty };
    s.vertexShader = 'varying vec3 vAt,vN;varying float vTop;varying mat3 vTurn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vN=normal;vTurn=mat3(modelMatrix);vTop=normalize(vTurn*normal).y;');
    s.fragmentShader = 'varying vec3 vAt,vN;varying float vTop;varying mat3 vTurn;uniform sampler2D leaf;uniform float shine,dusty;\n' + s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 aw=vN*vN,aq=vAt*1.7+vec3(.37,.21,.63),ax=texture2D(leaf,aq.zy).xyz,ay=texture2D(leaf,aq.xz).xyz,az=texture2D(leaf,aq.xy).xyz,am=ax*aw.x+ay*aw.y+az*aw.z;
      float smudge=smoothstep(.3,.72,am.z),dust=smoothstep(.35,1.,vTop)*(.12+.5*smoothstep(.4,.75,am.z*.6+texture2D(leaf,aq.xz*3.7).z*.4))*mix(dusty,.3,metalnessFactor);
      roughnessFactor=clamp(roughnessFactor+(smudge-.35)*mix(.12,.3,metalnessFactor),.06,1.);
      diffuseColor.rgb*=mix(mix(vec3(.62,.66,.74),vec3(1.12,1.08,1.),smudge),mix(vec3(1.),vec3(.8,.66,.5),smudge),metalnessFactor);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.235,.165),dust);roughnessFactor=mix(roughnessFactor,.95,dust);metalnessFactor*=1.-dust;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vTurn*(vec3(0.,ax.y-.5,ax.x-.5)*aw.x+vec3(ay.x-.5,0.,ay.y-.5)*aw.y+vec3(az.x-.5,az.y-.5,0.)*aw.z)*mix(.14,.27,metalnessFactor));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*metalnessFactor*shine;'); // metal keeps a trace of its own colour where a dark room gives it nothing to mirror
  }; m.customProgramCacheKey = () => 'aged'; return m;
}

// Real lapis: near-black blue stone, clouded with a lighter blue, veined with white calcite and peppered with fool's gold
function lazuli() {
  const n = 512, c = canvas(n), g = c.getContext('2d'), wrap = (x, y, r, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } }; g.fillStyle = '#10162c'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 420; i++) { const r = 6 + at(i + 11) ** 2 * 54, q = g.createRadialGradient(0, 0, 0, 0, 0, r), col = ['#1f2d58', '#090d1c', '#2a3a68', '#0c1226'][i % 4]; q.addColorStop(0, col + '55'); q.addColorStop(1, col + '00'); wrap(at(i) * n, at(i + 500) * n, r, () => { g.rotate(at(i + 70) * 3); g.scale(1, .45); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); }); }
  for (let i = 0; i < 15; i++) { let a = .6 + (at(i + 33) - .5) * .8, x = 0, y = 0; const p = new Path2D(), l = 20 + at(i + 44) * 22; p.moveTo(0, 0); for (let j = 0; j < l; j++) { a += (at(i * 50 + j) - .5) * .7 + (.6 - a) * .12; x += Math.cos(a) * 6; y += Math.sin(a) * 6; p.lineTo(x, y); } wrap(at(i + 90) * n, at(i + 190) * n, 260, () => { for (const [w, s] of [[5, '#8ea0c81c'], [1.1, '#c9cedb70']]) { g.lineWidth = w * (.6 + at(i) * .9); g.strokeStyle = s; g.stroke(p); } }); }
  for (let i = 0; i < 1500; i++) { const k = i % 6, x = (at((i / 9 | 0) + 700) + (at(i + 1300) - .5) * .16) * n, y = (at((i / 9 | 0) + 900) + (at(i + 2900) - .5) * .16) * n, r = k ? .5 + at(i) * .6 : .9 + at(i) * 1.1; g.fillStyle = i % 3 ? '#b8924a' : '#d9bd78'; wrap(x, y, 3, () => g.fillRect(-r / 2, -r / 2, r * 1.3, r)); }
  return texture(c);
}

// ---------- Shapes ----------
// Several shapes in one, so they are drawn in one call
export function fuse(list) {
  const p = [], n = [], u = [], x = []; for (const g of list) { const s = p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.push(U.getX(i), U.getY(i)); } if (g.index) for (const i of g.index.array) x.push(i + s); else for (let i = 0; i < P.count; i++) x.push(i + s); g.dispose(); }
  return shape(p, u, x, n);
}
function shape(p, u, x, n) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); n ? g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)) : g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > .01)) N.setXYZ(i, 0, 0, 1); return g; } // a point without a direction would spoil the glow of the whole picture
// A profile [how far out, how high, how worn] carried round a rectangle, as a mason would run a moulding.
function moulding(w, d, prof, { uv, cap, cuts = 1, tile = 1 } = {}) {
  const p = [], n = [], u = [], x = [], seg = prof.slice(1).map((b, i) => { const a = prof[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]; });
  for (let s = 0; s < 4; s++) {
    const c = [0, 1, 0, -1][s], S = [1, 0, -1, 0][s], W = s % 2 ? d : w, D = s % 2 ? w : d; let run = 0; // side s faces (c, S) in x, z
    seg.forEach((q, i) => {
      const near = j => seg[j] && seg[j][0] * q[0] + seg[j][1] * q[1] > .75, mix = j => near(j) ? [q[0] + seg[j][0], q[1] + seg[j][1]] : q, base = p.length / 3;
      [[prof[i], mix(i - 1), run], [prof[i + 1], mix(i + 1), run + q[2]]].forEach(([P, N, v], end) => { const L = Math.hypot(N[0], N[1]); for (let j = 0; j <= cuts; j++) {
        const t = j / cuts - .5, bite = P[2] ? P[2] * Math.max(0, wander(t * 17 + s * 31) * .7 + wander(t * 61 + s * 7) * .5 - .45) : 0, a = t * (W + P[0] * 2), o = D / 2 + P[0] - bite; // along, out
        p.push(S * a + c * o, P[1] - bite * .6, -c * a + S * o); n.push(c * N[0] / L, N[1] / L, S * N[0] / L); u.push(...(uv ? uv(s, a, W, v, (P[1] - prof[0][1]) / (prof.at(-1)[1] - prof[0][1])) : [a * tile, v * tile]));
      } });
      for (let j = 0; j < cuts; j++) { const a = base + j, b = a + cuts + 1; x.push(a, a + 1, b + 1, a, b + 1, b); } run += q[2];
    });
  }
  if (cap) { const [o, y] = prof.at(-1), a = w / 2 + o, b = d / 2 + o, s = p.length / 3; for (const [i, j] of [[-a, b], [a, b], [a, -b], [-a, -b]]) { p.push(i, y, j); n.push(0, 1, 0); u.push(i * tile, -j * tile); } x.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  return shape(p, u, x, n);
}
// A smooth line through [where, value] pairs
const through = q => z => { let i = 0; while (i < q.length - 2 && z > q[i + 1][0]) i++; const a = q[i], b = q[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h), m = j => { const l = q[Math.max(0, j - 1)], r = q[Math.min(q.length - 1, j + 1)]; return (r[1] - l[1]) / (r[0] - l[0]) * h; }; const s = t * t, c = s * t; return (2 * c - 3 * s + 1) * a[1] + (c - 2 * s + t) * m(i) + (3 * s - 2 * c) * b[1] + (c - s) * m(i + 1); };
const bump = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b));

// The king's body, seen from above. x runs across, z from shoulders to toes.
const wide = through([[-1.1, .5], [-.9, .6], [-.74, .74], [-.5, .79], [-.1, .77], [.25, .63], [.65, .5], [1.05, .41], [1.3, .39], [1.48, .43], [1.62, .41], [1.7, .37]]), tall = through([[-1.1, .74], [-.75, .74], [-.3, .64], [.2, .46], [.65, .36], [1.05, .3], [1.28, .31], [1.46, .46], [1.62, .48], [1.7, .44]]);
function body(x, z) {
  const w = wide(z), H = tall(z), q = Math.min(1, Math.abs(x) / w), edge = H * .5; let y = edge + (H - edge) * Math.pow(1 - q ** 2.3, .55);
  y += .028 * ramp(.92, .89, Math.hypot(x, (z + 1.02) * 1.12)) * ramp(1, .9, q); // the collar lies on top
  const strap = ramp(.13, .16, Math.abs(x)) * ramp(.46, .43, Math.abs(x)) * ramp(-.33, -.37, z); y += strap * .055;
  y += .014 * bump(Math.abs(x) - .19, 0, .13, 1) * ramp(.2, .6, z) * ramp(1.4, 1.2, z) - .022 * bump(x, 0, .05, 1) * ramp(.4, .8, z); return y; // two legs under the wrapping
}
function sheet(nx, ny, f) { const p = [], u = [], x = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [a, b, c, s, t] = f(i / nx, j / ny, i, j); p.push(a, b, c); u.push(s, t); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; x.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } return shape(p, u, x); }
const BODY = { w: 1.6, h: 2.8, top: 1.1 }, HEAD = { w: 1.32, h: 1.06, top: .62 };
function bodyShape(nx, nz) { // the outer ring of points drops straight to the lid
  return sheet(nx, nz, (i, j, a, b) => { const t = Math.min(1, Math.max(0, (a - 1) / (nx - 2))) * 2 - 1, z = 1.7 - clamp((b - 1) / (nz - 1)) * 2.75, w = wide(z), x = w * Math.sin(t * Math.PI / 2), y = !a || a === nx || !b ? 0 : body(x, z); return [x, y, z, .5 + x * .985 / BODY.w, 1 - (z + BODY.top) / BODY.h]; });
}
// Lumps and their mirror images, and the distance to them all: the same blend as sculpt.js, written for tens of thousands of quick questions
const both = (...parts) => parts.flat(9).flatMap(p => { const f = v => [-v[0], v[1], v[2]]; return [p, p.c ? lump(f(p.c), p.r, { k: p.k, cut: p.cut, turn: p.turn && [p.turn[0], -p.turn[1], -p.turn[2]] }) : { ...p, a: f(p.a), b: f(p.b) }]; });
function field(parts) {
  const n = parts.length, S = Float64Array.from(parts.flatMap(p => p.c ? [...p.c, ...p.r, ...p.r.map(r => 1 / (r * r)), 0, 0, 0] : [...p.a, ...p.b.map((v, i) => v - p.a[i]), p.r0, p.r1 - p.r0, 1 / (p.b.reduce((t, v, i) => t + (v - p.a[i]) ** 2, 0) || 1), 0, 0, 0])), round = parts.map(p => !!p.c), turn = parts.map(p => p.m), K = parts.map(p => p.k), cut = parts.map(p => !!p.cut);
  return (x, y, z) => {
    let d = 9; for (let i = 0; i < n; i++) {
      const o = i * 12, k = K[i]; let X = x - S[o], Y = y - S[o + 1], Z = z - S[o + 2], e; const m = turn[i]; if (m) { const a = m[0] * X + m[3] * Y + m[6] * Z, b = m[1] * X + m[4] * Y + m[7] * Z; Z = m[2] * X + m[5] * Y + m[8] * Z; X = a; Y = b; }
      if (round[i]) { const a = X * X * S[o + 6], b = Y * Y * S[o + 7], c = Z * Z * S[o + 8], k0 = Math.sqrt(a + b + c), k1 = Math.sqrt(a * S[o + 6] + b * S[o + 7] + c * S[o + 8]); e = k1 < 1e-9 ? -.01 : k0 * (k0 - 1) / k1; }
      else { const a = S[o + 3], b = S[o + 4], c = S[o + 5], h = clamp((X * a + Y * b + Z * c) * S[o + 8]); X -= a * h; Y -= b * h; Z -= c * h; e = Math.sqrt(X * X + Y * Y + Z * Z) - S[o + 6] - S[o + 7] * h; }
      if (cut[i]) { const h = Math.max(0, k - Math.abs(-e - d)) / k; d = Math.max(d, -e) + h * h * k * .25; } else { const h = Math.max(0, k - Math.abs(e - d)) / k; d = Math.min(d, e) - h * h * k * .25; }
    } return d;
  };
}
// Forearms crossed on the chest, each hand closed round a shaft. HOLD is where a fist is, UPWARD the way its shaft points.
const HOLD = [V(-.215, .735, -.37), V(.215, .755, -.37)], UPWARD = [V(-.42, .3, -.72).normalize(), V(.42, .3, -.72).normalize()];
const strip = (t, across) => { const z = Math.min(1.67, 1.22 + clamp(t) * .38 + Math.max(0, t - 1) * .25); return [.5 + (-.65 + Math.max(-.13, Math.min(.13, across))) / BODY.w, 1 - (z + BODY.top) / BODY.h]; }; // where along the painted strip
function armsShape(low) {
  return fuse([1, -1].flatMap((s, i) => { // s is the side the elbow is on
    const F = HOLD[i], up = UPWARD[i], over = s < 0 ? .035 : 0, e = V(s * .63, .53, .05), w = F.clone().add(V(s * .085, .01, .045)), mid = e.clone().lerp(w, .5); mid.y += .045 + over;
    const arm = rope([V(s * .66, .44, -.5), V(s * .69, .47, -.22), e, mid, w, F.clone().add(V(s * .03, 0, .015))], t => t < .4 ? .115 - t * .03 : .103 - (t - .4) * .078, low ? 30 : 48, low ? 12 : 20), U = arm.attributes.uv; for (let q = 0; q < U.count; q++) U.setXY(q, ...strip((U.getX(q) - .42) * 2.1, (U.getY(q) - .5) * .24));
    const t = V(-s, 0, 0).addScaledVector(up, s * up.x).normalize(), n = up.clone().cross(t); if (n.y < 0) n.negate(); const q = (x, y, z) => F.clone().addScaledVector(t, x).addScaledVector(n, y).addScaledVector(up, z).toArray(), parts = [limb(q(-.09, .0, -.03), q(-.045, .004, .01), .05, .046, { k: .03 }), limb(q(-.045, .004, -.04), q(-.045, .004, .045), .036, .036, { k: .03 })]; // across the shaft, away from the chest, along it
    for (let f = 0; f < 4; f++) { const z = (1.5 - f) * .0365 - .006, r = [.0178, .019, .0185, .016][f], j = [[-.056, .018], [-.03, .048], [.014, .052], [.045, .024], [.036, -.014]]; for (let m = 0; m < 4; m++) parts.push(limb(q(...j[m], z), q(...j[m + 1], z), r * (1 - m * .05), r * (.95 - m * .05), { k: m ? .007 : .012 })); }
    parts.push(limb(q(-.055, .02, .06), q(-.012, .052, .085), .022, .02, { k: .015 }), limb(q(-.012, .052, .085), q(.036, .036, .082), .02, .0155, { k: .007 }));
    const g = sculpt(parts, { cell: low ? .012 : .0085 }), H = g.attributes.uv; for (let q = 0; q < H.count; q++) H.setXY(q, ...strip(1.15, 0)); return [arm, g];
  }));
}
// The mask, seen from the front: x across, y up, and how far it stands out
const rim = through([[-.42, .5], [-.3, .56], [-.2, .57], [-.05, .53], [.12, .475], [.27, .425], [.38, .345], [.46, .24], [.52, .13], [.56, .01]]);
const jaw = through([[-.34, .03], [-.32, .085], [-.27, .14], [-.18, .19], [-.06, .225], [.06, .235], [.17, .228], [.23, .215]]);
const cloth = (x, y) => { const q = Math.min(1, Math.abs(x) / rim(y)), up = clamp((y + .1) / .66); return (.35 - .1 * ramp(.1, -.35, y)) * Math.pow(Math.max(0, 1 - q ** 2.2), .6) * Math.sqrt(1 - up ** 3.2) + .03 * ramp(.034, .012, Math.abs(y - (.222 - x * x * 1.35))) * ramp(.3, .24, Math.abs(x)); };
// A young man's face, in metres: x across, y up, z toward the visitor. Bone first, then flesh, then the folds round the eyes.
const FACE = { w: .52, h: .62, top: .24 }, HOOD = [.03, .345];
function faceShape(low) {
  const line = (pts, r, o) => pts.slice(1).map((b, i) => limb(pts[i], b, r[i] ?? r.at(-1), r[i + 1] ?? r.at(-1), o));
  const bone = [limb([0, -.2, .1], [0, -.45, .1], .13, .13), 
    lump([0, .05, .17], [.222, .29, .222], { k: .06 }), lump([0, -.12, .2], [.183, .205, .185], { k: .09 }), ...both(lump([.135, .115, .235], [.075, .1, .088], { k: .07 })), // skull, jaw and temples
    ...both(lump([.128, -.03, .287], [.068, .05, .066], { k: .09 }), lump([.1, -.13, .275], [.078, .09, .08], { k: .09 }), limb([.17, -.1, .17], [.05, -.285, .315], .038, .03, { k: .08 })), // cheekbones, cheeks, jawline
    lump([0, -.283, .335], [.05, .036, .04], { k: .07 }), lump([0, -.165, .325], [.075, .06, .062], { k: .07 }), // chin, and the swell the lips sit on
    ...both(lump([.099, .045, .425], [.066, .03, .046], { cut: 1, k: .05 }), lump([.09, .038, .305], [.066, .046, .058], { k: .012 })), // sockets and eyeballs
    ...both(line([[.026, .094, .375], [.075, .115, .376], [.13, .11, .349], [.175, .085, .308]], [.012, .012, .01, .006], { k: .04 })), // brow
    ...both(line([[.03, .028, .358], [.05, .0475, .3645], [.09, .0605, .3665], [.13, .053, .35], [.168, .035, .318]], [.005, .0072, .0085, .0075, .0045], { k: .009 }), line([[.03, .028, .358], [.06, .0205, .3605], [.1, .0165, .357], [.14, .0225, .338], [.168, .035, .318]], [.0045, .0055, .006, .0055, .0045], { k: .009 })), // lids
    limb([0, .1, .37], [0, .03, .397], .02, .0165, { k: .035 }), limb([0, .03, .397], [0, -.062, .437], .0165, .022, { k: .02 }), lump([0, -.07, .441], [.0245, .0205, .024], { k: .016 }), // nose
    ...both(lump([.0285, -.075, .41], [.0165, .0165, .024], { k: .014 }), lump([.0135, -.093, .428], [.0075, .009, .0105], { cut: 1, k: .006, turn: [.3, 0, .3] }), limb([.045, -.09, .385], [.075, -.15, .355], .003, .004, { cut: 1, k: .03 })), // nostrils, and the fold beside them
    limb([0, -.103, .412], [0, -.128, .41], .005, .007, { cut: 1, k: .022 }),
    ...both(limb([.0095, -.1455, .399], [.071, -.161, .358], .0168, .0055, { k: .012 }), limb([.006, -.183, .3935], [.06, -.169, .363], .0215, .008, { k: .012 }), limb([0, -.1625, .4215], [.036, -.1615, .4035], .003, .0028, { cut: 1, k: .007 }), limb([.036, -.1615, .4035], [.077, -.158, .366], .0028, .0045, { cut: 1, k: .008 })), limb([-.03, -.2165, .391], [.03, -.2165, .391], .008, .008, { cut: 1, k: .03 }), // lips
  ], ears = both(
    lump([.25, .03, .292], [.036, .062, .02], { k: .02, turn: [0, .45, .16] }), limb([.215, .005, .27], [.24, .02, .285], .03, .024, { k: .02 }), lump([.236, -.035, .3], [.0165, .02, .013], { k: .014 }), // the shell, and its lobe
    lump([.251, .032, .316], [.0225, .042, .0175], { cut: 1, k: .009, turn: [0, .45, .16] }), line([[.262, .002, .296], [.2565, .03, .302], [.263, .058, .297]], [.006, .0068, .005], { k: .008 }), lump([.232, .016, .311], [.008, .011, .009], { k: .008 }), limb([.235, -.043, .33], [.235, -.043, .3], .0055, .0055, { cut: 1, k: .003 })), crest = [ // ears, their lobes pierced; then the cobra and the vulture on the brow
    ...line([[.03, .225, .37], [.03, .27, .398], [.03, .345, .4], [.03, .395, .41], [.03, .407, .44]], [.013, .015, .017, .015, .013], { k: .012 }), lump([.03, .345, .404], [.043, .062, .0135], { k: .012 }), lump([.03, .406, .455], [.0205, .0135, .03], { k: .01 }),
    ...line([[-.034, .23, .37], [-.034, .285, .395], [-.034, .335, .398], [-.034, .365, .418]], [.02, .018, .0125, .014], { k: .012 }), lump([-.034, .37, .43], [.018, .019, .026], { k: .01 }), ...line([[-.034, .369, .452], [-.034, .362, .472], [-.034, .342, .478]], [.0085, .007, .0025], { k: .006 }),
  ];
  // The skin is found by looking in toward the middle of the head from all round the front, which leaves fine points where the eyes are
  const nx = low ? 90 : 156, ny = low ? 76 : 136, p = [], nor = [], u = [], x = [], T = Array.from({ length: nx + 1 }, (_, i) => { const t = i / nx * 2 - 1; return 1.95 * (.52 * t + .48 * t * t * t); }), E = .0022;
  const span = q => q.c ? [q.c, Math.max(...q.r)] : [q.a.map((v, i) => (v + q.b[i]) / 2), Math.hypot(...q.a.map((v, i) => v - q.b[i])) / 2 + Math.max(q.r0, q.r1)], size = bone.map(span), last = new Float32Array(nx + 1).fill(.4);
  for (let j = 0; j <= ny; j++) {
    const y = -.37 + j / ny * .6, near = bone.map((q, i) => [q, ...size[i]]).filter(([q, c, r]) => Math.abs(c[1] - y) < r + q.k), [L, C, Q] = [-1, 0, 1].map(s => field(near.filter(([q, c, r]) => (s ? c[0] * s + r + q.k > .055 : Math.abs(c[0]) - r - q.k < .15)).map(q => q[0])));
    for (let i = 0; i <= nx; i++) {
      const a = T[i], X = Math.sin(a), Z = Math.cos(a), f = a > .62 ? Q : a < -.62 ? L : C; let r = Math.min(.42, Math.max(last[i], last[Math.max(0, i - 1)]) + .03), d; for (let q = 0; q < 14; q++) { d = f(X * r, y, .1 + Z * r); r -= d * .92; if (d < .0004 && d > -.002) break; } last[i] = r = Math.max(.05, r);
      const A = X * r, B = .1 + Z * r, a0 = f(A + E, y - E, B - E), a1 = f(A - E, y - E, B + E), a2 = f(A - E, y + E, B - E), a3 = f(A + E, y + E, B + E), N = [a0 - a1 - a2 + a3, -a0 - a1 + a2 + a3, -a0 + a1 - a2 + a3], l = Math.hypot(...N) || 1;
      p.push(A, y, B); nor.push(N[0] / l, N[1] / l, N[2] / l); u.push(.5 + Math.max(-.255, Math.min(.255, A)) / FACE.w, 1 - (FACE.top - y) / FACE.h); if (i && j) { const c = j * (nx + 1) + i, b = c - nx - 1; x.push(b - 1, b, c, b - 1, c, c - 1); }
    }
  }
  const small = [ears, crest].map(q => sculpt(q.flat(9), { cell: low ? .0095 : .007 })); small.forEach((g, i) => { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let q = 0; q < P.count; q++) { const X = P.getX(q), Y = P.getY(q), hood = i && N.getZ(q) > .2 && X > -.012 && P.getZ(q) < .432 && Y < .4; U.setXY(q, .5 + (i ? hood ? -.215 + X - HOOD[0] : .2 : .2) / FACE.w, 1 - (FACE.top - (hood ? -.32 + (Y - HOOD[1]) * .9 : -.3)) / FACE.h); } });
  return fuse([shape(p, u, x, nor), ...small]);
}
function headShape(low) {
  const n = low ? 40 : 72; return sheet(n, n, (i, j, a, b) => { const t = clamp((a - 1) / (n - 2)) * 2 - 1, y = -.42 + clamp((b - 1) / (n - 1)) ** .85 * .979, x = rim(y) * Math.sin(t * Math.PI / 2); return [x, y, !a || a === n || !b ? -.5 : cloth(x, y), .5 + x * .985 / HEAD.w, 1 - (HEAD.top - y) / HEAD.h]; });
}
// A tube whose thickness changes along the way
const rope = (pts, r, n, round = 8) => { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, round), P = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const k = r(i / n); for (let j = 0; j <= round; j++) { const m = i * (round + 1) + j; P.setXYZ(m, q.x + (P.getX(m) - q.x) * k, q.y + (P.getY(m) - q.y) * k, q.z + (P.getZ(m) - q.z) * k); } } g.computeVertexNormals(); return g; };

// ---------- Paint ----------
const path = f => { const p = new Path2D(); f(p); return p; }, poly = (...q) => path(p => { q.forEach((v, i) => i ? p.lineTo(...v) : p.moveTo(...v)); });
function paintBody(k, T) {
  const P = inlay(BODY.w, BODY.h, k, T).frame(BODY.w / 2, BODY.top); P.rect('gold', -.8, -1.1, 1.6, 2.8);
  // Feathers, folded round the legs
  const hue = ['lapis', 'teal', 'lapis', 'red'], mid = [[.2, .53], [.61, .92], [1, 1.29]];
  P.clip(path(p => { p.moveTo(-wide(.16) + .05, .14); for (let z = .14; z < 1.32; z += .04) p.lineTo(-wide(z) + .045, z); for (let z = 1.32; z > .13; z -= .04) p.lineTo(wide(z) - .045, z); p.closePath(); }), () => {
    for (let r = 13; r >= 0; r--) for (let i = -6; i <= 6; i++) { const x = (i + (r % 2) / 2) * .118, z = .1 + r * .092; const f = path(p => { p.moveTo(x - .056, z); p.lineTo(x - .056, z + .06); p.quadraticCurveTo(x - .05, z + .13, x, z + .145); p.quadraticCurveTo(x + .05, z + .13, x + .056, z + .06); p.lineTo(x + .056, z); p.closePath(); }); P.fill(hue[r % 4], f); P.line('wire', f, .012); P.line('wire', poly([x, z], [x, z + .11]), .007); }
    for (const [a, i] of [[.14, 0], [.55, 1], [.94, 2], [1.3, 3]]) { P.rect('gold', -.8, a - .01, 1.6, .09); P.rect(i % 2 ? 'red' : 'lapis', -.8, a + .014, 1.6, .042); for (let x = -.8; x < .8; x += .07) P.rect('wire', x, a + .014, .014, .042); }
  });
  P.rect('gold', -.095, .13, .19, 1.24); P.rect('night', -.075, .15, .15, 1.2); [...'𓋹𓅃𓂀𓊽𓆓𓇳𓋴'].forEach((c, i) => P.glyph(c, 0, .235 + i * .168, .135));
  // The broad collar
  const cx = -1.02; [['gold', .92], ['teal', .895], ['gold', .81], ['red', .79], ['gold', .725], ['lapis', .705], ['gold', .63], ['teal', .61], ['gold', .545], ['red', .525], ['gold', .47], ['lapis', .45], ['gold', .38]].forEach(([c, r]) => P.fill(c, path(p => p.ellipse(0, cx, r, r / 1.12, 0, 0, 7))));
  for (const [r0, r1, n] of [[.815, .892, 64], [.63, .705, 54], [.47, .525, 40], [.73, .79, 60], [.55, .61, 46]]) P.line('wire', path(p => { for (let i = 1; i < n; i++) { const a = i / n * Math.PI, c = Math.cos(a), s = Math.sin(a) / 1.12; p.moveTo(c * r0, cx + s * r0); p.lineTo(c * r1, cx + s * r1); } }), .009);
  // The ends of the headcloth
  for (const s of [-1, 1]) { P.rect('gold', s * .295 - .165, -1.1, .33, .76); for (let i = 0; i < 9; i++) P.rect('lapis', s * .295 - .15, -1.09 + i * .083, .3, .044); }
  // A strip for the arms, in a corner the body never reaches: skin, then bracelets at the wrist
  P.rect('limb', -.8, 1.2, .3, .5); for (const [c, y, h] of [['wire', 1.5, .09], ['lapis', 1.508, .02], ['red', 1.535, .02], ['teal', 1.562, .02], ['wire', 1.36, .05], ['lapis', 1.368, .034]]) P.rect(c, -.8, y, .3, h); for (let i = 0; i < 24; i++) P.rect('wire', -.8 + i * .0125, 1.5, .003, .09);
  return P.done(1);
}
function paintHead(k, T) {
  const P = inlay(HEAD.w, HEAD.h, k, T).frame(HEAD.w / 2, HEAD.top, true), n = 34; P.rect('gold', -.7, -.5, 1.4, 1.2);
  // The pleated cloth fans out from the brow: gold ribs standing up, glass laid between them
  const wedge = (a, b, r = 1.2) => poly([Math.cos(a) * .1, Math.sin(a) * .1 - .02], [Math.cos(a) * r, Math.sin(a) * r - .02], [Math.cos(b) * r, Math.sin(b) * r - .02], [Math.cos(b) * .1, Math.sin(b) * .1 - .02]), turn = i => (i - .25) / n * Math.PI * 2 + Math.PI / 2;
  for (let i = 0; i < n; i++) P.fill('lapis', wedge(turn(i), turn(i + .47)));
  if (P.relief.createConicGradient) { const c = P.relief.createConicGradient(turn(0), 0, -.02), v = q => `rgb(${q},255,255)`; for (let i = 0; i < n; i++) for (const [t, q] of [[0, 255], [.47, 255], [.475, 120], [.56, 200], [.735, 255], [.91, 200], [.995, 120]]) c.addColorStop((i + t) / n, v(q)); P.swell(c, q => q.fillRect(-.7, -.5, 1.4, 1.2)); }
  for (const s of [-1, 1]) P.line('gold', path(p => { for (let y = -.42; y < .56; y += .02) y === -.42 ? p.moveTo(s * rim(y), y) : p.lineTo(s * rim(y), y); }), .036);
  const band = path(p => { p.moveTo(-.31, .092); p.quadraticCurveTo(0, .352, .31, .092); }); P.line('gold', band, .07); P.line('wire', band, .052); return P.done(.8);
}
// The face: burnished gold, with lapis brows and cosmetic lines let into it, and eyes of calcite and obsidian
function paintFace(k, T) {
  const P = inlay(FACE.w, FACE.h, k, T).frame(FACE.w / 2, FACE.top, true); P.rect('skin', -.3, -.4, .6, .7);
  for (const s of [-1, 1]) {
    const X = v => v * s, eye = path(p => { p.moveTo(X(.0325), .0285); p.bezierCurveTo(X(.05), .053, X(.115), .071, X(.167), .0355); p.bezierCurveTo(X(.135), .0155, X(.08), .0105, X(.0325), .0285); p.closePath(); });
    P.fill('night', path(p => { p.moveTo(X(.026), .088); p.bezierCurveTo(X(.06), .122, X(.135), .13, X(.212), .066); p.bezierCurveTo(X(.14), .108, X(.075), .102, X(.026), .088); p.closePath(); })); // brow
    P.fill('night', path(p => { p.moveTo(X(.15), .043); p.bezierCurveTo(X(.18), .038, X(.2), .036, X(.226), .038); p.lineTo(X(.226), .024); p.bezierCurveTo(X(.195), .022, X(.175), .024, X(.15), .032); p.closePath(); })); P.line('night', eye, .022); P.line('wire', eye, .003);
    P.fill('white', eye); P.clip(eye, () => { P.fill('black', path(p => p.arc(X(.096), .0435, .0245, 0, 7))); P.fill('red', path(p => p.arc(X(.036), .029, .006, 0, 7))); P.fill('red', path(p => p.arc(X(.162), .037, .005, 0, 7))); });
  }
  // The cobra's hood, in a corner the face does not reach
  for (let i = -3; i < 4; i++) P.rect(i % 2 ? 'red' : 'lapis', -.237, -.32 + i * .0135 - .005, .044, .0095); P.rect('wire', -.2185, -.37, .007, .1); return P.done(.6, undefined, .07);
}
// One sheet for the chest: long side, front, the cornice's row of leaves, and the sole of the foot
const LONG = 3.7, SIDE = .76, SHEET = { w: 3.7, h: 1.85 };
function paintChest(k, T) {
  const P = inlay(SHEET.w, SHEET.h, k, T).frame(0, 0); P.rect('sky', 0, 0, 3.7, 1.85);
  const niche = (x, y, w, h) => { P.rect('gold', x, y, w, h); ['teal', 'red', 'teal'].forEach((c, i) => P.rect(c, x + w * (.12 + i * .28), y + .02, w * .2, h - .04)); for (const j of [.25, .5, .75]) P.rect('wire', x, y + h * j - .008, w, .016); };
  const side = (y, W, spots) => { P.rect('gold', 0, y, W, SIDE); P.rect('lapis', .035, y + .035, W - .07, SIDE - .07); P.rect('wire', .05, y + .05, W - .1, SIDE - .1); P.rect('sky', .062, y + .062, W - .124, SIDE - .124); spots.forEach(([c, x, s]) => c ? P.glyph(c, x, y + SIDE / 2, s) : niche(x - s / 2, y + .062, s, SIDE - .124)); };
  side(0, LONG, [...'𓋹𓅃𓂀𓃠𓊽'].flatMap((c, i) => [[c, .37 + i * .74, .56], i ? [0, i * .74, .11] : 0].filter(Boolean)));
  side(SIDE, 2, [['𓂀', 1, .82], ['𓋹', .33, .5], ['𓋹', 1.67, .5], [0, .125, .11], [0, 1.875, .11]]);
  for (let i = 0; i < 48; i++) { const x = i * SHEET.w / 48, w = SHEET.w / 48, y = SIDE * 2 + .01; P.rect('gold', x, y, w, .3); P.rect(['sky', 'teal', 'sky', 'red'][i % 4], x + .008, y + .045, w - .016, .26); P.fill('wire', path(p => p.arc(x + w / 2, y + .045, .022, 0, 7))); }
  P.rect('gold', 2.1, .8, .8, .5); P.rect('sky', 2.14, .84, .72, .42); P.glyph('𓋹', 2.5, 1.05, .37); P.glyph('𓅃', 2.29, 1.05, .28); P.glyph('𓅃', 2.71, 1.05, .28); return P.done(1, undefined, .3);
}
const patch = (x, y, w, h) => (u, v) => [(x + u * w) / SHEET.w, 1 - (y + (1 - v) * h) / SHEET.h];

// ---------- The whole thing ----------
export const LID = { wait: .95, slide: 2.4, far: 1.2, tip: .1 }; // seconds of tremor, seconds of grinding, metres, radians
export function buildCoffin({ T, M, inside, mesh, touch, low }) {
  const root = new THREE.Group(); root.position.set(0, 0, -47.4); inside.add(root); const lid = new THREE.Group(), figure = new THREE.Group(); lid.position.y = 1.45; root.add(lid); lid.add(figure);
  const px = low ? .5 : 1, chest = paintChest(460 * px, T), skin = paintBody(480 * px, T), mask = paintHead(776 * px, T), flesh = paintFace(1500 * px, T), gilt = aged(M.gold.clone(), .03);
  const put = (g, m, x = 0, y = 0, z = 0, to = root) => mesh(g, m, x, y, z, to), arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), roll = (y, r, o = 0) => arc(6, t => [o + Math.sin(t * Math.PI) * r, y - Math.cos(t * Math.PI) * r]);
  // Step: two courses of granite, their edges knocked about by whoever carried the chest in
  put(fuse([moulding(3, 4.6, [[0, -.02], [0, .16, .02], [-.012, .185, .035], [-.04, .2, .02], [-.13, .2]], { cuts: low ? 24 : 60 }), moulding(2.74, 4.34, [[0, .19], [0, .305, .02], [-.012, .335, .035], [-.045, .35, .02], [-.3, .35]], { cap: 1, cuts: low ? 24 : 60 })]), M.basalt);
  // Chest
  const uv = { long: patch(0, 0, LONG, SIDE), front: patch(0, SIDE, 2, SIDE), leaves: patch(0, SIDE * 2 + .01, SHEET.w, .3) };
  put(fuse([moulding(2, LONG, [[0, .46], [0, 1.21]], { uv: (s, a, W, v, y) => (s % 2 ? uv.long : uv.front)(a / W + .5, y) }), moulding(2, LONG, arc(8, t => [.1 * (1 - Math.cos(t * Math.PI / 2)), 1.23 + .165 * Math.sin(t * Math.PI / 2)]), { uv: (s, a, W, v, y) => uv.leaves(.5 + a / 4.05, y) })]), chest);
  put(fuse([moulding(2, LONG, [[-.05, .35], [.05, .35], [.055, .37], [.055, .43], [.045, .455], [0, .46]]), moulding(2, LONG, roll(1.215, .026)), moulding(2, LONG, [[.1, 1.392], [.112, 1.4], [.112, 1.435], [.1, 1.45], [-.14, 1.45], [-.15, 1.44], [-.15, .9]])]), gilt);
  // Lid
  const deep = M.lapis.clone(); deep.color.set(0x66708f); deep.map = lazuli(); deep.color.set(0xb4aca0); deep.normalMap = deep.aoMap = deep.roughnessMap = null; deep.roughness = .2; aged(deep, 0, .16);
  put(moulding(2.1, 3.8, [[-1.04, 0], [-.012, 0], [0, .012], [0, .1], [-.015, .115], [-.03, .118]]), gilt, 0, 0, 0, figure); put(moulding(2.1, 3.8, [[-.03, .115], [-.045, .15], [-.075, .18], [-.12, .2]], { cap: 1, tile: 2.6 }), deep, 0, 0, 0, figure);
  put(fuse([moulding(1.78, 3.46, [[.012, .195], [.012, .215], [0, .222], [-.03, .222], [-.042, .215], [-.042, .195]])]), gilt, 0, 0, 0, figure);
  const king = new THREE.Group(); king.position.set(0, .2, .02); figure.add(king); put(bodyShape(low ? 50 : 84, low ? 84 : 140), skin, 0, 0, 0, king);
  const sole = new THREE.PlaneGeometry(.56, .33); { const q = patch(2.1, .8, .8, .5), a = sole.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, ...q(a.getX(i), a.getY(i))); } put(sole, chest, 0, .215, 1.704, king);
  const head = new THREE.Group(); head.position.set(0, .86, -1.12); head.rotation.x = -.5; head.scale.setScalar(1.22); king.add(head); put(headShape(low), mask, 0, 0, 0, head); put(faceShape(low), flesh, 0, 0, 0, head); put(armsShape(low), skin, 0, 0, 0, king);
  // Beard, crook and flail
  const stripes = (() => { // bands of glass for the shafts on the left half, plaited hair for the beard on the right
    const P = inlay(.5, 1, 256 * px, T).frame(0, 0); P.rect('gold', 0, 0, 1, 1); for (let i = 0; i < 7; i++) { P.rect('wire', 0, i / 7 - .008, .25, .101); P.rect('night', 0, i / 7, .25, .085); }
    P.rect('night', .25, 0, .25, 1); for (let i = -1; i < 14; i++) for (let j = 0; j < 4; j++) P.line('gold', poly([.25 + j * .0625, i / 14 + (j % 2) * .045], [.3125 + j * .0625, i / 14 + ((j + 1) % 2) * .045]), .019);
    const m = P.done(1); for (const q of ['map', 'normalMap', 'roughnessMap']) m[q].wrapS = m[q].wrapT = THREE.RepeatWrapping; return m; })();
  const wound = (g, n, o = .02) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, o + a.getY(i) * .46, a.getX(i) * n); return g; };
  put(wound(rope([V(0, -.3, .33), V(0, -.36, .37), V(0, -.46, .43), V(0, -.56, .5), V(0, -.6, .535)], t => .034 + t * .022 - ramp(.93, 1, t) * .04, 18, 14), 1.4, .52), stripes, 0, 0, 0, head);
  // Both shafts run through the fists and over the shoulders; the crook's end curls round, the flail's three strings hang
  const from = (i, t) => HOLD[i].clone().addScaledVector(UPWARD[i], t), crook = [from(0, -.2), from(0, -.05), from(0, .2), from(0, .42), V(-.5, 1.03, -.9), V(-.57, 1.19, -1.0), V(-.65, 1.29, -1.05), V(-.75, 1.29, -1.03), V(-.785, 1.2, -.98), V(-.74, 1.13, -.95)], flail = [from(1, -.2), from(1, -.05), from(1, .2), from(1, .42), V(.5, 1.05, -.9), V(.58, 1.2, -1)];
  const cap = (p, r) => new THREE.SphereGeometry(r, 14, 10).translate(p.x, p.y, p.z), plain = g => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, .1, .885); return g; };
  put(fuse([wound(rope(crook, () => .03, low ? 40 : 64, 12), 2.6), wound(rope(flail, () => .03, 34, 12), 1.9), ...[from(0, -.2), crook.at(-1), from(1, -.2), flail.at(-1)].map(p => plain(cap(p, .034))), ...[0, 1, 2].flatMap(i => { const p = [V(.58, 1.2, -1), V(.64 + i * .03, 1.19, -.94), V(.66 + i * .062, 1.0, -.87 + i * .02), V(.66 + i * .075, .8, -.8 + i * .02)]; return [wound(rope(p, t => .012 + t * .015, 18, 9), 1.2), plain(cap(p[3], .028))]; })]), stripes, 0, 0, 0, king);
  put(moulding(.8, .5, [[0, 0], [0, .72], [-.03, .75]], { cap: 1, tile: 2.6 }), deep, 0, 0, -1.5, king);

  // ---------- What is inside ----------
  const hoard = new THREE.Group(); hoard.visible = false; root.add(hoard);
  const pile = (x, z) => 1.13 + .17 * (1 - (x / .85) ** 2) * (1 - (z / 1.7) ** 4) + (wander(x * 4 + 9) + wander(z * 3.1 + 30)) * .045; hoard.add(new THREE.Mesh(sheet(10, 20, (i, j) => { const x = (i - .5) * 1.7, z = (.5 - j) * 3.4; return [x, pile(x, z) - .03, z, x, z]; }), M.gold));
  const N = low ? 150 : 330, coins = new THREE.InstancedMesh(low ? new THREE.CylinderGeometry(.075, .075, .014, 12) : new THREE.LatheGeometry([[0, -.004], [.063, -.005], [.068, -.008], [.075, -.006], [.075, .006], [.068, .008], [.063, .005], [0, .004]].map(p => new THREE.Vector2(...p)), 16), M.gold, N), o = new THREE.Object3D(); for (let i = 0; i < N; i++) { const x = (at(i + 3) - .5) * 1.55, z = (at(i + 777) - .5) * 3.25; o.position.set(x, pile(x, z) + at(i + 50) * .03, z); o.rotation.set((at(i + 91) - .5) * 1.5, at(i + 5) * 6, (at(i + 131) - .5) * 1.5); o.scale.setScalar(.8 + at(i + 9) * .5); o.updateMatrix(); coins.setMatrixAt(i, o.matrix); } hoard.add(coins);
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.055), new THREE.MeshStandardMaterial({ roughness: .06, metalness: .1, flatShading: true }), 16), hue = [0x18b0a0, 0xc02818, 0x2458c8].map(c => new THREE.Color(c)); for (let i = 0; i < 16; i++) { const x = (at(i + 400) - .62) * 1.1, z = (at(i + 440) - .5) * 3; o.position.set(x, pile(x, z) + .05, z); o.rotation.set(at(i) * 3, at(i + 8) * 3, 0); o.scale.set(1, .75, 1).multiplyScalar(.8 + at(i + 70) * .6); o.updateMatrix(); gems.setMatrixAt(i, o.matrix); gems.setColorAt(i, hue[i % 3]); } hoard.add(gems);

  // ---------- Light ----------
  const light = new THREE.PointLight(0xffa838, 0, 8, 2); light.position.set(-.3, 2.05, -47.05); inside.parent.add(light); // outside every room: hiding a light would make every material compile again
  const U = { t: { value: 0 }, k: { value: 0 }, gap: { value: new THREE.Vector2(-.85, -.84) }, seam: { value: 0 }, px: { value: 900 } }, glowing = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader, fragmentShader: fragmentShader + OUT + '}' });
  // Sheets of light standing in the gap. Each ray leans away from a point deep under the gold.
  const rays = new THREE.Mesh(fuse((low ? [-.2, -1.1] : [.5, -.2, -.9, -1.5]).map((z, i) => { const g = new THREE.PlaneGeometry(5.4, 3.5).translate(0, 3.1, z), a = g.attributes.normal; for (let j = 0; j < 4; j++) a.setXYZ(j, i * 7.3, 0, 0); return g; })), glowing(
    'varying vec2 p;varying float s;void main(){p=position.xy-vec2(0.,1.35);s=normal.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `uniform float t,k;uniform vec2 gap;varying vec2 p;varying float s;${HASH}void main(){float D=1.5,c=(gap.x+gap.y)*.5,w=(gap.y-gap.x)*.5,h=max(p.y,0.),a=(p.x-c)*D/(D+h);float in_=smoothstep(w*1.05+.02,w*.45,abs(a));
      float r=n1(vec2(a*5.+s+t*.07,s+t*.11))*.6+n1(vec2(a*15.-t*.12+s*3.,t*.16))*.55;r=smoothstep(.32,1.,r);float mist=.55+.75*n1(vec2(p.x*1.1+s,p.y*1.3-t*.22));
      float up=smoothstep(-.12,.1,p.y)*exp(-h*1.05)*smoothstep(3.3,1.6,h);gl_FragColor=vec4(vec3(1.,.47,.1)*in_*(.16+r)*mist*up*k*${low ? '1.25' : '.72'},1.);`)); rays.frustumCulled = false; rays.renderOrder = 3;
  // The bright line under the lid before it moves
  const seam = new THREE.Mesh(moulding(2.1, 3.8, [[.07, -.05], [.07, .06]], { uv: (s, a, W, v, y) => [a + s * 9, y] }), glowing('varying vec2 u;varying float x;void main(){u=uv;x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `uniform float t,seam;varying vec2 u;varying float x;${HASH}void main(){float g=smoothstep(.5,.0,abs(u.y-.5)),n=n1(vec2(u.x*3.,t*5.))*.7+n1(vec2(u.x*11.,t*9.))*.5;gl_FragColor=vec4(vec3(10.,4.2,.8)*pow(g,2.)*smoothstep(.25,.95,n)*seam,1.);`)); seam.position.y = 1.452; seam.renderOrder = 3;
  const m = low ? 44 : 110, mg = new THREE.BufferGeometry(), sd = new Float32Array(m * 3).map(() => Math.random()); mg.setAttribute('position', new THREE.BufferAttribute(sd, 3));
  const motes = new THREE.Points(mg, glowing(`uniform float t,k,px;uniform vec2 gap;varying float a;void main(){vec3 s=position;float r=.09+s.y*.1,l=fract(t*r+s.x*7.),q=s.x*40.;vec3 p=vec3(mix(gap.x,gap.y,s.x)+(s.x-.5)*l*1.9+sin(t*.8+q+l*5.)*.16*(.3+l),1.32+l*(1.5+s.y*1.4),(s.z-.5)*3.1+cos(t*.6+q*2.)*.2);
      vec4 c=modelViewMatrix*vec4(p,1.);a=smoothstep(0.,.08,l)*(1.-l)*k*(.55+.45*sin(t*(2.+s.y*4.)+q));gl_Position=projectionMatrix*c;gl_PointSize=clamp(px*(.011+s.z*.013)/-c.z,1.5,9.);}`, `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(5.,2.5,.7)*pow(smoothstep(.5,.0,d),1.6)*a,1.);`)); motes.frustumCulled = false; motes.renderOrder = 4;
  for (const q of [rays, seam, motes]) { q.visible = false; root.add(q); }

  const hit = touch(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 4), new THREE.MeshBasicMaterial({ visible: false })), 'Open the sarcophagus', 'contact'); hit.position.set(0, 1.45, 0); root.add(hit); hit.userData.of = [figure];

  // ---------- Opening ----------
  let clock = -1, drip = 0, landed = false, shake = 0, lift = 0; const end = LID.wait + LID.slide, spot = V(), fall = V(0, -.55, 0);
  const crumb = (puffs, n, o) => { if (!puffs) return; const s = Math.random() * 11.8, z = Math.random() < .3 ? 1.95 : (Math.random() - .5) * 3.8, x = z === 1.95 ? (Math.random() - .5) * 2.1 : s > 5.9 ? 1.12 : -1.12; puffs.dust(root.localToWorld(spot.set(x, 1.42, z)), n, { spread: .06, wild: .14, size: .2, life: 1.1, v: fall, ...o }); };
  return {
    root, lid, light, hit, onStop: null, // main.js may hang a thud on onStop
    get opened() { return clock >= 0; }, get lift() { return lift; }, get shake() { return shake; },
    open(calm) { if (clock >= 0) return; clock = calm ? 99 : 0; hit.raycast = () => {}; hoard.visible = rays.visible = seam.visible = motes.visible = true; },
    frame(dt, time, calm, puffs, camera) {
      if (clock < 0) return; if (calm) clock = Math.max(clock, 99); clock += dt; const c = clock, go = clamp((c - LID.wait) / LID.slide), after = Math.max(0, c - end);
      // Static friction holds it, then it creeps, catches, and runs on until the edge stops it dead
      const run = go ** 2.3 * (1 + .9 * (1 - go)) , grab = go > 0 && go < 1 ? (wander(c * 5) - .5) * .02 * Math.sin(go * Math.PI) : 0, move = Math.min(1, run + grab), moving = go > 0 && go < 1, tremble = c < end ? ramp(0, .5, c) * (moving ? .55 + move * .45 : .5 + .5 * ramp(.35, .8, wander(c * 7))) : 0;
      const j = calm ? 0 : tremble * .007, bounce = after && after < 1.6 ? Math.exp(-after * 6.5) : 0;
      lid.position.set(move * LID.far + (wander(c * 41) - .5) * j, 1.45 + Math.abs(wander(c * 53) - .5) * j + bounce * Math.abs(Math.sin(after * 19)) * .02, (wander(c * 37 + 9) - .5) * j); lid.rotation.set(0, (move < 1 ? Math.sin(go * Math.PI) * .035 : 0) + (wander(c * 29) - .5) * j * .5, -ramp(.35, 1, go) * LID.tip - bounce * Math.sin(after * 19) * .022);
      if (!landed && c >= end) { landed = true; if (!calm) { this.onStop?.(); if (puffs) for (let i = 0; i < 9; i++) puffs.dust(root.localToWorld(spot.set(1.15, 1.4, -1.8 + i * .45)), 3, { spread: .16, wild: .9, size: .5, life: 1.9 }); } }
      if (c < end && !calm) { drip += dt * (moving ? 26 : 16 * tremble); while (drip > 1) { drip--; crumb(puffs, 1, moving && Math.random() < .3 ? { size: .42, life: 1.7, wild: .3 } : undefined); } }
      shake = calm ? 0 : Math.max(tremble * (moving ? .4 : .28), after && after < 1.2 ? Math.exp(-after * 5.5) : 0); lift = calm ? 1 : c < 2 ? .3 * ramp(.7, 2, c) : .3 + .7 * clamp((c - 2) / 1.3);
      const slow = calm ? 1 : .92 + .08 * Math.sin(time * .9) + (wander(time * 1.4) - .5) * .07, flick = c < LID.wait + .3 && !calm ? wander(c * 11) * wander(c * 23 + 4) * ramp(.15, .9, c) * .6 : 0, k = ramp(.02, .85, move) * slow;
      light.intensity = 13 * k + flick * 10; light.position.x = -.62 + move * .3; U.t.value = calm ? 8 : time; U.k.value = k; U.gap.value.set(-.85, Math.min(.85, Math.max(-.84, lid.position.x - 1.02))); U.seam.value = calm ? 0 : ramp(.12, .8, c) * ramp(.5, .12, move); seam.visible = U.seam.value > .001; if (camera) U.px.value = (camera.fov > 70 ? 1100 : 900);
    },
  };
}
