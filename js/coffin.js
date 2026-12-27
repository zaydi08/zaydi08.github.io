// The royal sarcophagus. A granite step, a lapis chest inlaid with gold, and a gold king asleep on the lid.
// Open it and it wakes: a tremor, light in the crack, a slab too heavy to hurry, and a chest full of gold.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, glyph, fbm } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, wander = t => { const i = Math.floor(t), f = t - i; return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f); };
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', HASH = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';

// ---------- Inlay ----------
// Each ink is a material: its colour, how high it stands, how rough it is and whether it is metal. Everything is
// drawn twice, once in colour and once as those three numbers, so gold wire really stands proud of the glass.
const INKS = { gold: ['#ffc65e', .86, .27, 1], skin: ['#ffd27c', .86, .31, 1], limb: ['#e2aa50', .86, .55, 1], wire: ['#f2ae44', 1, .24, 1], lapis: ['#1c4a9c', .42, .2, 0], sky: ['#3a78de', .42, .2, 0], night: ['#12306c', .36, .22, 0], teal: ['#1f968c', .44, .24, 0], red: ['#b0301c', .44, .24, 0], white: ['#f6ead0', .5, .3, 0], black: ['#06070c', .46, .12, 0] };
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
    done(normal = 1, ex, shine) {
      const A = g[0].getImageData(0, 0, W, H), D = g[1].getImageData(0, 0, W, H), N = new ImageData(W, H), d = D.data, a = A.data, z = N.data, h = new Float32Array(W * H);
      for (let i = 0; i < h.length; i++) h[i] = d[i * 4]; const grime = new Float32Array(4096); for (let i = 0; i < 4096; i++) grime[i] = fbm((i & 63) / 64, (i >> 6) / 64, 5);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, u = y ? i - W : i, b = y < H - 1 ? i + W : i, dx = (h[l] - h[r]) * .011 * normal, dy = (h[b] - h[u]) * .011 * normal, m = dx || dy ? 127 / Math.sqrt(dx * dx + dy * dy + 1) : 127, p = i * 4;
        z[p] = dx * m + 128; z[p + 1] = dy * m + 128; z[p + 2] = m + 128; z[p + 3] = 255;
        // Dirt has settled beside every raised edge, and hands have dulled the metal unevenly
        const n = grime[(y >> 2 & 63) * 64 + (x >> 2 & 63)], low = Math.max(0, (h[l] + h[r] + h[u] + h[b]) / 4 - h[i]) / 255, t = (1 - Math.min(.55, low * 2.4)) * (.86 + n * .28); a[p] *= t; a[p + 1] *= t; a[p + 2] *= t; d[p] = 255; d[p + 1] = Math.min(255, d[p + 1] + (n - .4) * 70); d[p + 3] = a[p + 3] = 255;
      }
      const n = canvas(W, H); n.getContext('2d').putImageData(N, 0, 0); g[0].putImageData(A, 0, 0); g[1].putImageData(D, 0, 0); const o = { repeat: false }, arm = texture(c[1], { ...o, color: false });
      return glint(new THREE.MeshStandardMaterial({ map: texture(c[0], o), normalMap: texture(n, { ...o, color: false }), roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1, ...ex }), shine);
    },
  }; return P;
}
// Metal keeps a trace of its own colour where a dark room gives it nothing to mirror
function glint(m, k = .11) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,.92,.62)*metalnessFactor*${k.toFixed(3)};`); }; m.customProgramCacheKey = () => 'glint' + k; return m; }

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
const bump = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b)), off = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
const soft = (a, b, k) => { const h = clamp(.5 + (a - b) / k / 2); return b + (a - b) * h + k * h * (1 - h); }; // the higher of two, with the join rounded

// The king's body, seen from above. x runs across, z from shoulders to toes.
const wide = through([[-1.1, .5], [-.9, .6], [-.74, .74], [-.5, .79], [-.1, .77], [.25, .63], [.65, .5], [1.05, .41], [1.3, .39], [1.48, .43], [1.62, .41], [1.7, .37]]), tall = through([[-1.1, .74], [-.75, .74], [-.3, .64], [.2, .46], [.65, .36], [1.05, .3], [1.28, .31], [1.46, .46], [1.62, .48], [1.7, .44]]);
const ARM = [[-.66, .02, .2, -.33], [.66, .02, -.2, -.33]];
function body(x, z) {
  const w = wide(z), H = tall(z), q = Math.min(1, Math.abs(x) / w), edge = H * .5; let y = edge + (H - edge) * Math.pow(1 - q ** 2.3, .55);
  y += .028 * ramp(.92, .89, Math.hypot(x, (z + 1.02) * 1.12)) * ramp(1, .9, q); // the collar lies on top
  const strap = ramp(.13, .16, Math.abs(x)) * ramp(.46, .43, Math.abs(x)) * ramp(-.33, -.37, z); y += strap * .055;
  ARM.forEach(([a, b, c, d], i) => { const [r, t] = off(x, z, a, b, c, d), R = .125 - t * .035; if (r < R * 1.5) y = soft(y, H * (.93 + i * .03) - (1 - t) * .12 + Math.sqrt(Math.max(0, 1 - (r / R / 1.1) ** 2)) * .15 - (r > R * 1.1 ? .2 : 0), .03); const f = Math.hypot(x - c, z - d); if (f < .15) y = soft(y, H + .1 + Math.sqrt(1 - (f / .15) ** 2) * .09 - .04, .03); });
  y += .014 * bump(Math.abs(x) - .19, 0, .13, 1) * ramp(.2, .6, z) * ramp(1.4, 1.2, z) - .022 * bump(x, 0, .05, 1) * ramp(.4, .8, z); return y; // two legs under the wrapping
}
function sheet(nx, ny, f) { const p = [], u = [], x = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [a, b, c, s, t] = f(i / nx, j / ny, i, j); p.push(a, b, c); u.push(s, t); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; x.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } return shape(p, u, x); }
const BODY = { w: 1.6, h: 2.8, top: 1.1 }, HEAD = { w: 1.32, h: 1.06, top: .62 };
function bodyShape(nx, nz) { // the outer ring of points drops straight to the lid
  return sheet(nx, nz, (i, j, a, b) => { const t = Math.min(1, Math.max(0, (a - 1) / (nx - 2))) * 2 - 1, z = 1.7 - clamp((b - 1) / (nz - 1)) * 2.75, w = wide(z), x = w * Math.sin(t * Math.PI / 2), y = !a || a === nx || !b ? 0 : body(x, z); return [x, y, z, .5 + x * .985 / BODY.w, 1 - (z + BODY.top) / BODY.h]; });
}
// The mask, seen from the front: x across, y up, and how far it stands out
const rim = through([[-.42, .5], [-.3, .56], [-.2, .57], [-.05, .53], [.12, .475], [.27, .425], [.38, .345], [.46, .24], [.52, .13], [.56, .01]]);
const jaw = through([[-.34, .03], [-.32, .085], [-.27, .14], [-.18, .19], [-.06, .225], [.06, .235], [.17, .228], [.23, .215]]);
const cloth = (x, y) => { const q = Math.min(1, Math.abs(x) / rim(y)), up = clamp((y + .1) / .66); return (.34 - .1 * ramp(.1, -.35, y)) * Math.pow(Math.max(0, 1 - q ** 2.2), .6) * Math.sqrt(1 - up ** 3.2) + .025 * ramp(.03, 0, Math.abs(y - (.235 - x * x * .9)) - .02) * ramp(.3, .24, Math.abs(x)); };
function face(x, y) {
  const w = jaw(y), q = Math.min(1, Math.abs(x) / w), a = Math.abs(x); let d = .225 + .21 * Math.pow(1 - q ** 2.4, .5) * (1 - .3 * ramp(-.12, -.34, y));
  d += .012 * bump(a - .13, y + .075, .06, .06) - .03 * bump(a - .095, y - .048, .062, .03) + .017 * bump(a - .098, y - .045, .045, .018) + .018 * bump(a - .1, y - .1, .08, .016); // cheeks, sockets, eyes, brows
  const n = ramp(.115, -.05, y) * ramp(-.085, -.062, y); d += .074 * n * Math.exp(-((x / (.02 + n * .014)) ** 2)) + .016 * bump(a - .026, y + .06, .014, .014); // nose
  d += .03 * bump(x, y + .137, .062, .014) + .032 * bump(x, y + .167, .05, .015) - .014 * bump(x, y + .152, .07, .005) - .012 * bump(x, y + .1, .012, .02) + .03 * bump(x, y + .245, .055, .035) - .012 * bump(x, y + .2, .06, .014); return d; // lips and chin
}
function headShape(low) {
  const uv = (x, y) => [.5 + x / HEAD.w, 1 - (HEAD.top - y) / HEAD.h], n = low ? 40 : 72, parts = [];
  parts.push(sheet(n, n, (i, j, a, b) => { const t = clamp((a - 1) / (n - 2)) * 2 - 1, y = -.42 + clamp((b - 1) / (n - 1)) ** .85 * .979, x = rim(y) * Math.sin(t * Math.PI / 2); return [x, y, !a || a === n || !b ? -.5 : cloth(x, y), ...uv(x * .985, y)]; }));
  parts.push(sheet(low ? 44 : 76, low ? 56 : 96, (i, j, a) => { const e = !a || i === 1, y = -.34 + j * .57, x = jaw(y) * Math.sin((i - .5) * Math.PI); return [x, y, e ? .1 : face(x, y), ...uv(x, y)]; }));
  for (const s of [-1, 1]) { const e = new THREE.TorusGeometry(.036, .014, 8, 18, 5).scale(.72, 1.5, 1).rotateZ(s > 0 ? -1.1 : 1.1 + Math.PI - 5).rotateY(s * .55); e.translate(s * .252, .035, .3); const P = e.attributes; for (let i = 0; i < P.uv.count; i++) P.uv.setXY(i, ...uv(.14 * s, -.06)); parts.push(e); }
  return fuse(parts);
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
  ARM.forEach(([a, b, c, d]) => { const s = Math.sign(c - a); P.line('wire', poly([a, b], [c, d]), .26); P.line('limb', poly([a, b], [c, d]), .235); const u = [(c - a), (d - b)], l = Math.hypot(...u), n = [-u[1] / l, u[0] / l]; for (const [t, w, col] of [[.76, .085, 'lapis'], [.7, .02, 'wire'], [.82, .02, 'wire'], [.3, .05, 'lapis'], [.21, .03, 'red']]) { const x = a + u[0] * t, z = b + u[1] * t; P.paint(col, q => { q.lineCap = 'butt'; q.lineWidth = w; q.beginPath(); q.moveTo(x - n[0] * .125, z - n[1] * .125); q.lineTo(x + n[0] * .125, z + n[1] * .125); q.stroke(); }); }
    P.fill('limb', path(p => p.arc(c, d, .125, 0, 7))); for (let i = 0; i < 3; i++) P.line('black', poly([c - .1 * s + i * .05 * s, d + .015], [c - .07 * s + i * .05 * s, d + .1]), .006); });
  return P.done(1);
}
function paintHead(k, T) {
  const P = inlay(HEAD.w, HEAD.h, k, T).frame(HEAD.w / 2, HEAD.top, true), n = 23; P.rect('gold', -.7, -.5, 1.4, 1.2);
  // The striped cloth fans out from the brow
  for (let i = 0; i < n; i++) { const a = (i - .25) / n * Math.PI * 2 + Math.PI / 2, b = a + Math.PI / n; const w = poly([Math.cos(a) * .1, Math.sin(a) * .1 - .02], [Math.cos(a) * 1.2, Math.sin(a) * 1.2 - .02], [Math.cos(b) * 1.2, Math.sin(b) * 1.2 - .02], [Math.cos(b) * .1, Math.sin(b) * .1 - .02]); P.fill('lapis', w); }
  P.line('gold', path(p => { for (let y = -.42; y < .56; y += .02) y === -.42 ? p.moveTo(rim(y), y) : p.lineTo(rim(y), y); }), .03); P.line('gold', path(p => { for (let y = -.42; y < .56; y += .02) y === -.42 ? p.moveTo(-rim(y), y) : p.lineTo(-rim(y), y); }), .03);
  const skin = path(p => { p.moveTo(0, -.36); for (let y = -.34; y <= .24; y += .02) p.lineTo(jaw(y) + .018, y); for (let y = .24; y >= -.35; y -= .02) p.lineTo(-jaw(y) - .018, y); p.closePath(); }); P.line('gold', skin, .03); P.fill('skin', skin);
  const band = path(p => { p.moveTo(-.3, .15); p.quadraticCurveTo(0, .315, .3, .15); }); P.line('wire', band, .062); P.line('red', band, .014);
  for (const s of [-1, 1]) {
    const X = v => v * s, eye = path(p => { p.moveTo(X(.036), .036); p.quadraticCurveTo(X(.09), .096, X(.164), .046); p.quadraticCurveTo(X(.1), .008, X(.036), .036); p.closePath(); });
    P.line('lapis', path(p => { p.moveTo(X(.034), .105); p.quadraticCurveTo(X(.1), .15, X(.205), .092); }), .022); // brow
    P.line('night', path(p => { p.moveTo(X(.15), .046); p.lineTo(X(.222), .036); }), .02); P.line('night', eye, .024); P.fill('white', eye); P.clip(eye, () => P.fill('black', path(p => p.arc(X(.099), .055, .027, 0, 7)))); P.fill('white', path(p => p.arc(X(.108), .066, .006, 0, 7))); P.fill('red', path(p => p.arc(X(.046), .037, .006, 0, 7)));
  }
  P.line('wire', path(p => { p.moveTo(-.06, -.151); p.quadraticCurveTo(0, -.158, .06, -.151); }), .004); return P.done(.55, { normalScale: new THREE.Vector2(.8, .8) });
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
  const px = low ? .5 : 1, chest = paintChest(553 * px, T), skin = paintBody(480 * px, T), mask = paintHead(776 * px, T);
  const put = (g, m, x = 0, y = 0, z = 0, to = root) => mesh(g, m, x, y, z, to), arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), roll = (y, r, o = 0) => arc(6, t => [o + Math.sin(t * Math.PI) * r, y - Math.cos(t * Math.PI) * r]);
  // Step: two courses of granite, their edges knocked about by whoever carried the chest in
  put(fuse([moulding(3, 4.6, [[0, -.02], [0, .16, .02], [-.012, .185, .035], [-.04, .2, .02], [-.13, .2]], { cuts: low ? 24 : 60 }), moulding(2.74, 4.34, [[0, .19], [0, .305, .02], [-.012, .335, .035], [-.045, .35, .02], [-.3, .35]], { cap: 1, cuts: low ? 24 : 60 })]), M.basalt);
  // Chest
  const uv = { long: patch(0, 0, LONG, SIDE), front: patch(0, SIDE, 2, SIDE), leaves: patch(0, SIDE * 2 + .01, SHEET.w, .3) };
  put(fuse([moulding(2, LONG, [[0, .46], [0, 1.21]], { uv: (s, a, W, v, y) => (s % 2 ? uv.long : uv.front)(a / W + .5, y) }), moulding(2, LONG, arc(8, t => [.1 * (1 - Math.cos(t * Math.PI / 2)), 1.23 + .165 * Math.sin(t * Math.PI / 2)]), { uv: (s, a, W, v, y) => uv.leaves(.5 + a / 4.05, y) })]), chest);
  put(fuse([moulding(2, LONG, [[-.05, .35], [.05, .35], [.055, .37], [.055, .43], [.045, .455], [0, .46]]), moulding(2, LONG, roll(1.215, .026)), moulding(2, LONG, [[.1, 1.392], [.112, 1.4], [.112, 1.435], [.1, 1.45], [-.14, 1.45], [-.15, 1.44], [-.15, .9]])]), M.gold);
  // Lid
  const deep = M.lapis.clone(); deep.color.set(0x7f8fc4);
  put(moulding(2.1, 3.8, [[-1.04, 0], [-.012, 0], [0, .012], [0, .1], [-.015, .115], [-.03, .118]]), M.gold, 0, 0, 0, figure); put(moulding(2.1, 3.8, [[-.03, .115], [-.045, .15], [-.075, .18], [-.12, .2]], { cap: 1, tile: 2.6 }), deep, 0, 0, 0, figure);
  put(fuse([moulding(1.78, 3.46, [[.012, .195], [.012, .215], [0, .222], [-.03, .222], [-.042, .215], [-.042, .195]])]), M.gold, 0, 0, 0, figure);
  const king = new THREE.Group(); king.position.set(0, .2, .02); figure.add(king); put(bodyShape(low ? 50 : 84, low ? 84 : 140), skin, 0, 0, 0, king);
  const sole = new THREE.PlaneGeometry(.56, .33); { const q = patch(2.1, .8, .8, .5), a = sole.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, ...q(a.getX(i), a.getY(i))); } put(sole, chest, 0, .215, 1.704, king);
  const head = new THREE.Group(); head.position.set(0, .86, -1.12); head.rotation.x = -.5; head.scale.setScalar(1.22); king.add(head); put(headShape(low), mask, 0, 0, 0, head);
  // Cobra and vulture on the brow, beard, crook and flail
  const brow = [rope([V(0, .24, .34), V(0, .25, .4), V(0, .3, .43), V(0, .355, .42), V(0, .385, .445), V(0, .38, .475)].map(v => v.setX(.03)), t => t < .25 ? .014 : .014 + .022 * bump(t - .55, 0, .2, 1), 20), rope([V(-.035, .24, .36), V(-.035, .28, .41), V(-.035, .32, .43), V(-.035, .335, .46), V(-.035, .31, .49)], t => .022 * (1 - t * .75), 14)]; put(fuse(brow), M.gold, 0, 0, 0, head);
  const stripes = (() => { const P = inlay(.25, 1, 256 * px, T).frame(0, 0); P.rect('gold', 0, 0, 1, 1); for (let i = 0; i < 7; i++) P.rect('lapis', 0, i / 7, 1, .085); const m = P.done(1); for (const q of ['map', 'normalMap', 'roughnessMap']) { m[q].wrapS = m[q].wrapT = THREE.RepeatWrapping; } return m; })();
  const wound = (g, n) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getY(i), a.getX(i) * n); return g; }, over = (x, z, h) => V(x, body(Math.max(-wide(z) + .02, Math.min(wide(z) - .02, x)), z) + h, z);
  put(wound(rope([V(0, -.3, .33), V(0, -.36, .37), V(0, -.46, .43), V(0, -.56, .5), V(0, -.6, .535)], t => .034 + t * .022 - ramp(.93, 1, t) * .04, 18, 12), 1.4), stripes, 0, 0, 0, head);
  // Both shafts run straight from the fist to well clear of the shoulder; the crook's end curls in, the flail's three strings hang
  const crook = [V(-.1, .7, -.2), V(-.24, .84, -.42), V(-.5, 1.1, -.84), V(-.6, 1.24, -.98), V(-.68, 1.4, -1.02), V(-.8, 1.46, -1), V(-.9, 1.38, -.97), V(-.89, 1.25, -.95), V(-.8, 1.2, -.94)], flail = [V(.1, .7, -.2), V(.24, .86, -.42), V(.5, 1.12, -.84), V(.62, 1.3, -1)];
  put(fuse([wound(rope(crook, () => .034, low ? 30 : 48, 8), 2.4), wound(rope(flail, () => .034, 26, 8), 1.8), ...[0, 1, 2].map(i => wound(rope([V(.62, 1.3, -1), V(.7 + i * .03, 1.31, -.95), V(.72 + i * .075, 1.1, -.9 + i * .02), V(.72 + i * .085, .82, -.86 + i * .02)], t => .016 + t * .018, 14, 7), 1.2))]), stripes, 0, 0, 0, king);
  put(moulding(.8, .5, [[0, 0], [0, .72], [-.03, .75]], { cap: 1, tile: 2.6 }), deep, 0, 0, -1.5, king);

  // ---------- What is inside ----------
  const hoard = new THREE.Group(); hoard.visible = false; root.add(hoard);
  const pile = (x, z) => 1.13 + .17 * (1 - (x / .85) ** 2) * (1 - (z / 1.7) ** 4) + (wander(x * 4 + 9) + wander(z * 3.1 + 30)) * .045; hoard.add(new THREE.Mesh(sheet(10, 20, (i, j) => { const x = (i - .5) * 1.7, z = (.5 - j) * 3.4; return [x, pile(x, z) - .03, z, x, z]; }), M.gold));
  const N = low ? 150 : 330, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .075, .016, low ? 12 : 18), M.gold, N), o = new THREE.Object3D(); for (let i = 0; i < N; i++) { const x = (at(i + 3) - .5) * 1.55, z = (at(i + 777) - .5) * 3.25; o.position.set(x, pile(x, z) + at(i + 50) * .03, z); o.rotation.set((at(i + 91) - .5) * 1.5, at(i + 5) * 6, (at(i + 131) - .5) * 1.5); o.scale.setScalar(.8 + at(i + 9) * .5); o.updateMatrix(); coins.setMatrixAt(i, o.matrix); } hoard.add(coins);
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
