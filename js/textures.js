// Every surface in the pyramid is painted here, in code.
import * as THREE from '../lib/three.module.min.js';

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const pick = a => a[Math.floor(rnd() * a.length)];

// Pigments as they look after three thousand years: ochre, Egyptian blue, malachite, orpiment, soot, gypsum
export const INK = { red: '#8c3322', blue: '#234f86', teal: '#2c7d72', gold: '#c98f35', dark: '#2a1a0e', cream: '#dccaa2', green: '#56743f' };
export const GLYPHS = [...'𓂀𓀀𓁢𓁟𓅃𓃠𓊝𓆏𓊃𓄿𓇌𓂧𓀁𓀃𓋹𓆓𓅓𓈖𓇳𓊪𓏏𓎛𓃀𓎡𓂋𓆑𓎼𓇋𓅱𓋴𓈙𓐍𓃭𓆼𓅆'];

// Tiling value noise, 0..1
const grid = Float32Array.from({ length: 4096 }, rnd);
function noise(x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period, x1 = x0 + 1 === period ? 0 : x0 + 1, k0 = y0 * 13 + period * 29, k1 = (y0 + 1 === period ? 0 : y0 + 1) * 13 + period * 29;
  const a = grid[(x0 * 71 + k0) & 4095], b = grid[(x1 * 71 + k0) & 4095], c = grid[(x0 * 71 + k1) & 4095], d = grid[(x1 * 71 + k1) & 4095];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (u, v, p) => noise(u * p, v * p, p) * .5 + noise(u * p * 2, v * p * 2, p * 2) * .28 + noise(u * p * 5, v * p * 5, p * 5) * .22;

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c, { repeat = true, color = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- Surfaces ----------
// Every surface starts as one height field. Its colour, normal, roughness and shade are all read off that
// field, so a chip that looks deep also catches the light and is dark inside.
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, step01 = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Tiling noise worked out small and stretched smoothly over `size`, which is far quicker than asking for every pixel
let baked = {};
const single = [[1, 1]], layered = [[1, .5], [2, .28], [5, .22]]; // `layered` gives the same values as fbm, a whole row at a time
function soft(size, p, octaves = layered, seedling = 0) {
  const key = [size, p, octaves.length, seedling].join(); if (baked[key]) return baked[key];
  const n = Math.min(size, 256), s = new Float32Array(n * n), col = new Int32Array(n), ease = new Float32Array(n);
  for (const [m, weight] of octaves) {
    const q = p * m, r0 = new Float32Array(q + 1), r1 = new Float32Array(q + 1), lattice = (row, b) => { for (let c = 0; c <= q; c++) row[c] = grid[((c % q) * 71 + (b % q) * 13 + q * 29) & 4095]; }; let at = -1;
    for (let x = 0; x < n; x++) { const X = (x / n + seedling) * q, i = Math.floor(X), f = X - i; col[x] = i % q; ease[x] = f * f * (3 - 2 * f); }
    for (let y = 0, i = 0; y < n; y++) {
      const Y = (y / n + seedling * 1.7) * q, j = Math.floor(Y), f = Y - j, v = f * f * (3 - 2 * f); if (j !== at) { at = j; lattice(r0, j); lattice(r1, j + 1); }
      for (let x = 0; x < n; x++, i++) { const c = col[x], u = ease[x], a = r0[c], b = r1[c], top = a + (r0[c + 1] - a) * u; s[i] += weight * (top + (b + (r1[c + 1] - b) * u - top) * v); }
    }
  }
  if (n === size) return (baked[key] = s);
  const out = new Float32Array(size * size), k = n / size;
  for (let y = 0; y < size; y++) { const v = y * k, j = v | 0, fy = v - j, r0 = j * n, r1 = ((j + 1) % n) * n; for (let x = 0; x < size; x++) { const u = x * k, i = u | 0, fx = u - i, i1 = (i + 1) % n, a = s[r0 + i], b = s[r1 + i]; out[y * size + x] = a + (s[r0 + i1] - a) * fx + (b - a + (s[r1 + i1] - b - s[r0 + i1] + a) * fx) * fy; } }
  return (baked[key] = out);
}
const grain = Float32Array.from({ length: 65536 }, rnd), speck = (x, y) => grain[((y & 255) << 8) + (x & 255)];

// `paint(i, x, y, out)` fills out = [height, red, green, blue, roughness, shade]. Colours run 0..255, the rest 0..1.
function surface(size, metres, strength, paint) {
  const n = size * size, H = new Float32Array(n), canvases = [canvas(size), canvas(size), canvas(size)], ctx = canvases.map(c => c.getContext('2d')), sheets = ctx.map(c => c.createImageData(size, size)), [A, N, R] = sheets.map(s => s.data), o = [0, 0, 0, 0, 0, 1];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    paint(i, x, y, o); const k = i * 4; H[i] = o[0]; A[k] = o[1]; A[k + 1] = o[2]; A[k + 2] = o[3]; R[k] = o[5] * 255; R[k + 1] = o[4] * 255; A[k + 3] = N[k + 3] = R[k + 3] = 255;
  }
  const g = strength * size / 1024;
  for (let y = 0, i = 0; y < size; y++) { const up = ((y || size) - 1) * size, dn = ((y + 1) % size) * size, end = size - 1; for (let x = 0; x < size; x++, i++) {
    const dx = (H[x ? i - 1 : i + end] - H[x < end ? i + 1 : i - end]) * g, dy = (H[dn + x] - H[up + x]) * g, l = 127 / Math.sqrt(dx * dx + dy * dy + 1), k = i * 4;
    N[k] = dx * l + 128; N[k + 1] = dy * l + 128; N[k + 2] = l + 128;
  } }
  sheets.forEach((d, i) => ctx[i].putImageData(d, 0, 0));
  const [map, normalMap, armMap] = canvases.map((c, i) => { const t = texture(c, { color: !i }); t.repeat.setScalar(1 / metres); return t; });
  return { map, normalMap, armMap };
}
// The settings a standard material needs to use one
export const wear = (s, ex) => ({ map: s.map, normalMap: s.normalMap, roughnessMap: s.armMap, aoMap: s.armMap, roughness: 1, ...ex });

// Stone blocks: `rows` courses, each cut into blocks. One tile covers `metres`. `sand` is how much has settled in the joints.
// Real dressed limestone: flat faces, fine joints, a sawn or pecked finish, bedding lines, pores, stains, and a few knocked corners.
function masonry({ size = 1024, rows, cuts, base, vary, joint = .004, metres, rough = 1, sand = .6, matte = .95, chips = 1 }) {
  const courses = Array.from({ length: rows }, () => {
    const n = pick(cuts), off = rnd(), xs = [0]; for (let i = 1; i < n; i++) xs.push((i + (rnd() - .5) * .45) / n);
    return { off, xs, b: xs.map(() => ({ tone: rnd(), warm: rnd() - .5, tx: (rnd() - .5) * .16, ty: (rnd() - .5) * .16, out: rnd(), way: rnd() < .5 ? 1 : -1, peck: rnd() })) };
  });
  const wobble = soft(size, 8), big = soft(size, 6), mid = soft(size, 23, layered, .37), bite = soft(size, 40, single, .61), drift = soft(size, 4, layered, .83), fine = soft(size, 50, single, .19), px = metres / size;
  return surface(size, metres, 13, (i, x, y, o) => {
    const u = x / size, v = y / size, r = Math.min(rows - 1, (v * rows) | 0), fy = v * rows - r, c = courses[r], wob = (wobble[i] - .5) * .004 + (fine[i] - .5) * .0016;
    let cu = u + c.off + wob; cu -= Math.floor(cu); let k = c.xs.length - 1; while (k && c.xs[k] > cu) k--;
    const B = c.b[k], left = c.xs[k], right = c.xs[k + 1] ?? 1, dx = Math.min(cu - left, right - cu), dy = Math.min(fy, 1 - fy) / rows + wob * .5, n = big[i], m = mid[i], q0 = fine[i];
    // Most edges are crisp. Here and there a corner or a stretch of edge has been knocked off.
    const near = Math.min(dx, dy), cx = Math.max(0, .03 - dx), cy = Math.max(0, .03 - dy), corner = Math.sqrt(cx * cx + cy * cy) / .03, gone = Math.max(0, bite[i] * .7 + m * .7 + q0 * .25 - 1.16 + corner * .3 + (n - .5) * .35) * .05 * chips;
    const edge = step01(0, joint * 1.3, near - gone), broken = clamp(gone * 60) * step01(.035, 0, near), f = speck(x, y), f2 = speck(x >> 1, (y >> 1) + 91), pore = f2 > .985 && m > .42 ? 1 : 0, pit = bite[i] > .9 && m > .55 ? step01(.9, .95, bite[i]) : 0;
    // The mason's strokes slant one way on each block and fade where the face has weathered
    const stroke = grain[(((x * B.way + y * 1.15) / 2.4 | 0) & 255) * 256 + (((y * B.way - x * .25) / 26 | 0) & 255)], worn = step01(.4, .62, n + (m - .5) * .4), tool = (stroke - .5) * (1 - worn) * (.35 + B.peck * .65), bed = grain[((y * 1.0 + wobble[i] * 26 | 0) & 255) * 256 + r] - .5;
    const slope = (cu - left - (right - left) / 2) * B.tx + (fy - .5) * B.ty * .5, h = edge * (.66 + B.out * .07 + slope * .35 + (n - .5) * .16 * rough + (m - .5) * .13 * rough + (q0 - .5) * .05 * rough + tool * .05 * rough + bed * .012) + (f - .5) * .014 - pore * .05 - pit * .13 - broken * .1;
    const fill = clamp((1 - edge) * 1.3 - .45 + (drift[i] - .5) * 1.4) * sand * (fy > .5 ? 1 : .5), dust = clamp(drift[i] * 1.6 - .8) * sand * .4, stain = step01(.52, .78, drift[(i + size * 200) % (size * size)] * .6 + m * .45);
    const t = (.46 + .54 * edge) * (.8 + (n - .5) * .16 + (m - .5) * .17 + (q0 - .5) * .08 + bed * .035 + tool * .06 + (B.tone - .5) * vary + (f - .5) * .09 + (f2 - .5) * .05) * (1 - pore * .3) * (1 - pit * .25) * (1 - stain * .17) * (1 + broken * .14), w = B.warm * vary * .22 + stain * .05, q = clamp(fill + dust);
    o[0] = h + fill * .2; o[1] = base[0] * t * (1 + w) * (1 - q) + 208 * q; o[2] = base[1] * t * (1 - q) + 180 * q; o[3] = base[2] * t * (1 - w * 1.8) * (.95 + n * .1) * (1 - q) + 140 * q;
    o[4] = clamp(matte + (.5 - m) * .16 - worn * .05 + q * .2); o[5] = (.4 + .6 * step01(0, joint * 3.6, near - gone * .6)) * (1 - pit * .4) * (1 - pore * .3);
  });
}
// The grain of cut stone seen from close by: crystals, pores and shell fragments. Laid over every stone surface at a small scale.
function grit(size = 512) {
  const a = soft(size, 13), b = soft(size, 37, single, .3), c = soft(size, 50, layered, .7);
  return surface(size, 1, 8, (i, x, y, o) => { const f = speck(x, y), g = speck(x >> 1, y >> 1), hole = step01(.7, .82, b[i] * .6 + c[i] * .45), h = a[i] * .32 + c[i] * .4 + f * .06 + g * .09 - hole * .34, t = clamp(.5 + (a[i] - .5) * .3 + (c[i] - .5) * .45 + (f - .5) * .16 + (g - .5) * .14 - hole * .3); o[0] = h; o[1] = o[2] = o[3] = t * 255; o[4] = 1; o[5] = 1; });
}

// Rough rock with beds of harder stone running through it, and damp where water has found a way down
function bedrock(size = 512) {
  const a = soft(size, 3), b = soft(size, 9, layered, .2), c = soft(size, 28, layered, .5), d = soft(size, 5, layered, .77);
  return surface(size, 1, 26, (i, x, y, o) => {
    const v = y / size, w = a[i], f = speck(x, y), q = (v * 4 + w * 1.9) % 1, bed = Math.min(q, 1 - q) * 2, ridge = 1 - Math.abs(b[i] * 2 - 1) * 1.6, crack = step01(.0, .1, Math.abs(d[i] - .5 + (c[i] - .5) * .12));
    const h = bed ** .6 * .3 + ridge * .34 + c[i] * .3 + f * .02 - (1 - crack) * .3, wet = step01(.52, .68, d[i] + (1 - h) * .16), t = (.42 + h * .72 + (f - .5) * .08) * (1 - wet * .38);
    o[0] = h; o[1] = (146 + w * 34) * t; o[2] = (124 + w * 14) * t; o[3] = (104 - w * 6 + wet * 12) * t; o[4] = clamp(.97 - wet * .66 - (h - .5) * .1); o[5] = clamp(.35 + h * .9) * (.6 + .4 * crack);
  });
}
// Old planks: long grain, a few knots, dry and split
function planks(size = 256) {
  const a = soft(size, 4), b = soft(size, 11, layered, .4);
  return surface(size, 1, 9, (i, x, y, o) => {
    const v = y / size, g = Math.sin((v * 22 + a[i] * 3.2) * Math.PI * 2) * .5 + .5, streak = grain[(y * 7 & 255) * 256 + ((x >> 4) & 255)], split = step01(.0, .05, Math.abs(((v * 3 + (a[i] - .5) * .25) % 1) - .5)), h = g * .35 + streak * .22 + b[i] * .3 + split * .3, t = .5 + h * .55;
    o[0] = h; o[1] = 146 * t; o[2] = 113 * t; o[3] = 78 * t; o[4] = .8 + (1 - g) * .2; o[5] = .5 + .5 * split;
  });
}
// Metal beaten by hand and rubbed by hands since. `green` is how far it has gone to verdigris.
function beaten(size, base, { green = 0, smooth = .22, line = 1 } = {}) {
  const a = soft(size, 6), b = soft(size, 17, layered, .3), c = soft(size, 5, layered, .9);
  return surface(size, 1, 3.4, (i, x, y, o) => {
    const brush = grain[(y & 255) * 256 + ((x >> 5) & 255)] * line, dent = b[i], rust = step01(.5, .66, c[i] + (dent - .5) * .5) * green, scratch = speck(x >> 3, y * 3) > .985 ? 1 : 0, t = .8 + dent * .26 + (brush - .5) * .08;
    o[0] = a[i] * .5 + dent * .35 + brush * .07 + rust * .1; o[1] = base[0] * t * (1 - rust) + 70 * rust; o[2] = base[1] * t * (1 - rust) + 118 * rust; o[3] = base[2] * t * (1 - rust) + 98 * rust;
    o[4] = clamp(smooth + dent * .24 + brush * .1 + scratch * .15 + rust * .5); o[5] = .7 + .3 * dent;
  });
}
// Polished stone, flecked with crystals
function granite(size, base, fleck, amount) {
  const a = soft(size, 7), b = soft(size, 50, single, .2);
  return surface(size, 1, .6, (i, x, y, o) => { const f = step01(.62, .8, b[i]) * amount + (speck(x, y) > .93 ? amount * .7 : 0), t = .8 + a[i] * .4; o[0] = a[i] * .3; for (let k = 0; k < 3; k++) o[k + 1] = base[k] * t * (1 - f) + fleck[k] * f; o[4] = .16 + f * .12 + a[i] * .1; o[5] = 1; });
}
// Wind ripples in sand
function ripples(size = 512) {
  const a = soft(size, 4), b = soft(size, 30), c = soft(size, 3, layered, .4);
  return surface(size, 1, 7, (i, x, y, o) => { const v = y / size, r = Math.sin((v * 9 + (a[i] - .5) * 1.5) * Math.PI * 2) * .5 + .5, h = r ** 1.4 * (.35 + c[i] * .9), f = speck(x, y), t = .8 + h * .2 + (b[i] - .5) * .16 + (f - .5) * .1; o[0] = h + f * .03; o[1] = 226 * t; o[2] = 170 * t; o[3] = 108 * t; o[4] = .96 - (f > .985 ? .5 : 0); o[5] = .7 + h * .3; });
}
// Slow, soft noise used to break up tiling, laid over the world at a size nobody can see repeat
function drifts() {
  const n = 256, c = canvas(n), g = c.getContext('2d'), im = g.createImageData(n, n), a = soft(n, 4, layered, .13), b = soft(n, 7, layered, .57), d = soft(n, 20, layered, .31);
  for (let i = 0; i < n * n; i++) { im.data[i * 4] = a[i] * 255; im.data[i * 4 + 1] = b[i] * 255; im.data[i * 4 + 2] = d[i] * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return texture(c, { color: false });
}
// Smoke stain above a flame, and the soft dark under something heavy
function soot() {
  const c = canvas(128, 256), g = c.getContext('2d'), im = g.createImageData(128, 256), a = soft(256, 9, layered, .2);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = 1 - y / 255, u = (x / 127 - .5) * 2, n = a[y * 256 + x], w = .2 + v * .62 + (n - .5) * .5, k = clamp(1 - Math.abs(u) / Math.max(.05, w)) ** 1.3 * step01(0, .1, v) * (1 - v) ** .9; im.data[(y * 128 + x) * 4 + 3] = clamp(k * 1.25) * 235; } g.putImageData(im, 0, 0); return texture(c, { repeat: false });
}
function contact() {
  const n = 64, c = canvas(n), g = c.getContext('2d'), im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = Math.abs(x / (n - 1) * 2 - 1), v = Math.abs(y / (n - 1) * 2 - 1), k = (1 - step01(.42, 1, u)) * (1 - step01(.42, 1, v)); im.data[(y * n + x) * 4 + 3] = k ** 1.4 * 200; } g.putImageData(im, 0, 0); return texture(c, { repeat: false });
}

// Real hieroglyphs, coloured in: flood from the outside, and whatever stays dry is the figure.
const cache = {};
export function glyph(ch, fill, line = INK.dark, px = 200) {
  const key = ch + fill + line + px;
  if (cache[key]) return cache[key];
  const c = canvas(px), g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${px * .68}px Glyphs`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = line;
  const m = g.measureText(ch), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const s = Math.min(1.6, (px * .9) / Math.max(w, h));
  g.setTransform(s, 0, 0, s, px / 2 + s * (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, px / 2 + s * (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  g.fillText(ch, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  if (fill) { // the border is one pixel of "outside" all the way round, so the flood never has to check for the edge
    const im = g.getImageData(0, 0, px, px), d = im.data, W = px + 2, out = new Uint8Array(W * W).fill(1), q = new Int32Array(px * px + 1); let n = 1;
    for (let y = 0, i = 3; y < px; y++) for (let x = 0, o = (y + 1) * W + 1; x < px; x++, i += 4, o++) out[o] = d[i] < 90 ? 0 : 2;
    q[0] = W + 1; out[W + 1] = 1;
    while (n) { const p = q[--n]; if (!out[p + 1]) { out[p + 1] = 1; q[n++] = p + 1; } if (!out[p - 1]) { out[p - 1] = 1; q[n++] = p - 1; } if (!out[p + W]) { out[p + W] = 1; q[n++] = p + W; } if (!out[p - W]) { out[p - W] = 1; q[n++] = p - W; } }
    const rgb = new THREE.Color(fill).getHex(THREE.SRGBColorSpace), R = rgb >> 16, G = (rgb >> 8) & 255, B = rgb & 255;
    for (let y = 0, i = 0; y < px; y++) for (let x = 0, o = (y + 1) * W + 1; x < px; x++, i += 4, o++) if (out[o] !== 1) { const a = d[i + 3] / 255, b = 1 - a; if (b) { d[i] = d[i] * a + R * b; d[i + 1] = d[i + 1] * a + G * b; d[i + 2] = d[i + 2] * a + B * b; d[i + 3] = 255; } }
    g.putImageData(im, 0, 0);
  }
  return (cache[key] = c);
}

// Three thousand years of wear
const holes = {};
function chip(c, amount = .34) {
  const g = c.getContext('2d'), n = holes[amount] ??= (() => {
    const n = canvas(256), ng = n.getContext('2d'), im = ng.createImageData(256, 256), v = soft(256, 9);
    for (let i = 0; i < 65536; i++) im.data[i * 4 + 3] = clamp((amount + .04 - v[i]) * 14) * 235 + (v[i] < .5 ? 26 : 0);
    ng.putImageData(im, 0, 0); return n;
  })();
  g.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < c.width; x += 512) for (let y = 0; y < c.height; y += 512) g.drawImage(n, x, y, 512, 512);
  // What is left has faded unevenly, cracked, and taken on dust and smoke
  g.globalCompositeOperation = 'source-atop'; const a = patina(); for (let x = 0; x < c.width; x += 512) for (let y = 0; y < c.height; y += 512) g.drawImage(a, x, y);
  g.globalCompositeOperation = 'source-over';
  return c;
}
let aged; function patina() {
  if (aged) return aged; const n = 512, c = canvas(n), g = c.getContext('2d'), im = g.createImageData(n, n), a = soft(n, 4, layered, .21), b = soft(n, 11, layered, .43), d = soft(n, 7, layered, .71), e = soft(n, 45, single, .15);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = i / n | 0, crack = (1 - step01(.0, .007, Math.abs(d[i] - .5 + (e[i] - .5) * .05))) * step01(.5, .66, b[i]), brush = grain[(y * 3 & 255) * 256 + (x >> 4 & 255)] - .5, dust = clamp((a[i] - .46) * 2.6 + (b[i] - .5) * .9) * .42 + brush * .07 + (speck(x, y) - .5) * .12, dark = clamp((.46 - a[i]) * 2 + (b[i] - .5) * .5) * .34 + crack * .4, k = i * 4;
    if (dark > dust) { im.data[k] = 52; im.data[k + 1] = 38; im.data[k + 2] = 26; im.data[k + 3] = clamp(dark) * 255; } else { im.data[k] = 205; im.data[k + 1] = 184; im.data[k + 2] = 150; im.data[k + 3] = clamp(dust) * 255; }
  }
  g.putImageData(im, 0, 0); return (aged = c);
}

// The band that runs round each room, 4 m long and 1 m tall
function frieze() {
  const c = canvas(2048, 512), g = c.getContext('2d');
  g.fillStyle = INK.cream; g.fillRect(0, 0, 2048, 512);
  const stripes = (y, dir) => [INK.blue, INK.gold, INK.red, INK.teal].forEach((s, i) => { g.fillStyle = s; g.fillRect(0, y + dir * i * 16 - 7, 2048, 13); });
  stripes(24, 1); stripes(488, -1);
  for (let i = 0; i < 16; i++) {
    const x = 64 + i * 128;
    g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal, INK.gold, INK.green])), x - 82, 176 - 82 + 80, 164, 164);
    if (i % 4 === 3) { g.fillStyle = INK.dark; g.fillRect(x + 61, 100, 5, 312); }
  }
  return texture(chip(c, .3));
}

// A phone's screen can't show a big picture's every dot, and its memory runs out sooner, so paintings are handed over smaller there
const phone = Math.min(innerWidth, innerHeight) < 600;
export function fit(c, most = 6e5) {
  const k = Math.sqrt(most / (c.width * c.height)); if (!phone || k > .95) return c;
  const o = canvas(Math.round(c.width * k), Math.round(c.height * k)), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o;
}

// Painted scenes. `scene(g, w, h)` draws on a plaster ground.
export function mural(w, h, scene, wear = .3) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = INK.cream; g.fillRect(0, 0, w, h);
  g.lineWidth = 14; g.strokeStyle = INK.red; g.strokeRect(20, 20, w - 40, h - 40);
  g.lineWidth = 7; g.strokeStyle = INK.blue; g.strokeRect(40, 40, w - 80, h - 80);
  scene(g, w, h);
  return texture(fit(chip(c, wear)), { repeat: false });
}
export function column(g, x, y, n, step = 74) {
  g.fillStyle = INK.dark; g.fillRect(x - step * .62, y - step * .5, 4, n * step); g.fillRect(x + step * .62, y - step * .5, 4, n * step);
  for (let i = 0; i < n; i++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal, INK.green])), x - step * .46, y + i * step - step * .46, step * .92, step * .92);
}

export function sign(text, { w = 1024, h = 256, size = 92, color = '#f6d488', bg, font = 'Bevan', sub } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${size}px ${font}, serif`;
  const lines = text.split('\n');
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 - (sub ? size * .35 : 0), w * .94));
  if (sub) { g.font = `${size * .5}px Zilla, serif`; g.fillText(sub, w / 2, h / 2 + size * .62, w * .94); }
  return texture(c, { repeat: false });
}

function starCeiling() {
  const c = canvas(1024), g = c.getContext('2d');
  g.fillStyle = '#23416a'; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = '#cfae66'; g.lineCap = 'round';
  for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) {
    const x = 64 + i * 128 + (r % 2 ? 64 : 0), y = 64 + r * 128, a0 = rnd();
    g.lineWidth = 10;
    for (let k = 0; k < 5; k++) { const a = a0 + k * Math.PI * .4; g.beginPath(); g.moveTo(x % 1024, y); g.lineTo(x % 1024 + Math.cos(a) * 34, y + Math.sin(a) * 34); g.stroke(); }
    g.fillStyle = INK.red; g.beginPath(); g.arc(x % 1024, y, 7, 0, 7); g.fill();
  }
  const o = canvas(1024), og = o.getContext('2d'); og.fillStyle = '#8b7455'; og.fillRect(0, 0, 1024, 1024); og.drawImage(chip(c, .3), 0, 0);
  const t = texture(o); t.repeat.setScalar(1 / 4); return t;
}

function columnPaint() {
  const c = canvas(1024, 1024), g = c.getContext('2d');
  g.fillStyle = '#c9b189'; g.fillRect(0, 0, 1024, 1024);
  const band = (y, h, s) => { g.fillStyle = s; g.fillRect(0, y, 1024, h); };
  [[0, INK.blue], [26, INK.gold], [44, INK.red], [70, INK.gold], [88, INK.teal]].forEach(([y, s]) => { band(300 + y, 20, s); band(860 + y, 20, s); });
  for (let i = 0; i < 16; i++) { g.fillStyle = [INK.teal, INK.blue][i % 2]; g.beginPath(); g.moveTo(i * 64, 290); g.quadraticCurveTo(i * 64 + 4, 80, i * 64 + 32, 20); g.quadraticCurveTo(i * 64 + 60, 80, i * 64 + 64, 290); g.fill(); g.fillStyle = INK.gold; g.fillRect(i * 64 + 29, 110, 6, 180); }
  for (let i = 0; i < 8; i++) for (let r = 0; r < 4; r++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal])), i * 128 + 10, 420 + r * 108, 104, 104);
  // The figures are cut into the stone and then painted, so the picture and its relief come from the same drawing
  const p = chip(c, .3).getContext('2d').getImageData(0, 0, 1024, 1024).data, a = soft(1024, 12, layered, .33), b = soft(1024, 40, layered, .52);
  return surface(1024, 1, 9, (i, x, y, o) => {
    const k = i * 4, on = p[k + 3] / 255, l = (p[k] * .3 + p[k + 1] * .6 + p[k + 2] * .1) / 255, s = .78 + a[i] * .22 + (b[i] - .5) * .22 + (speck(x, y) - .5) * .08, line = step01(.34, .12, l) * on;
    o[0] = a[i] * .12 + b[i] * .1 + on * .1 - line * .3 - step01(.7, .4, l) * on * .07 + speck(x, y) * .012; o[1] = p[k] * on * (.8 + s * .2) + 198 * s * (1 - on); o[2] = p[k + 1] * on * (.8 + s * .2) + 174 * s * (1 - on); o[3] = p[k + 2] * on * (.8 + s * .2) + 138 * s * (1 - on); o[4] = .84 + (b[i] - .5) * .2; o[5] = 1 - line * .35;
  });
}

export function glow(stops = [[0, '#fff'], [.12, '#ffffffd0'], [.3, '#ffffff58'], [.6, '#ffffff14'], [1, '#fff0']]) {
  const c = canvas(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(s => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return texture(c, { repeat: false });
}

export function makeTextures() {
  const T = {
    wall: masonry({ rows: 5, cuts: [2, 3, 3, 4], base: [222, 198, 162], vary: .2, metres: 4 }),
    floor: masonry({ rows: 3, cuts: [2, 3], base: [186, 168, 141], vary: .2, metres: 4, rough: .5, matte: .82, sand: .8, chips: .7 }),
    outer: masonry({ size: 512, rows: 1, cuts: [1], base: [224, 200, 164], vary: .1, metres: 1, joint: .02, rough: 1.5, sand: .3 }),
    plain: masonry({ size: 512, rows: 1, cuts: [1], base: [226, 204, 170], vary: 0, metres: 1, joint: 1e-6, rough: 1.1, sand: .2, chips: 0 }),
    grit: grit(), rock: bedrock(), wood: planks(), sand: ripples(), gold: beaten(512, [255, 212, 118]), bronze: beaten(256, [150, 98, 52], { green: .75, smooth: .34 }), granite: granite(256, [30, 31, 38], [120, 118, 126], .5), blue: granite(256, [34, 84, 164], [226, 190, 96], .55),
    stars: starCeiling(), frieze: frieze(), column: columnPaint(), glow: glow(), drifts: drifts(), soot: soot(), contact: contact(),
  };
  baked = {}; return T; // 30 MB of noise nobody needs again
}
export { canvas, texture, fbm };
