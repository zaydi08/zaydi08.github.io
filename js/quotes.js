// Everything cut into the walls. Each stroke is a V-shaped groove, the way masons cut real inscriptions,
// so torchlight catches one side of a letter and leaves the other in shadow.
import * as THREE from '../lib/three.module.min.js';
import { canvas, rnd } from './textures.js';

const FACE = 'Carved', TAU = Math.PI * 2;
const SOLID = 225; // seams where two strokes overlap are not quite opaque, and are not edges
const clamp = v => Math.max(0, Math.min(1, v));
const shine = { value: -1 }; // where the glint is on its way across the lettering
export const setShine = t => { shine.value = t; };

// `shapes(g, outline, grow)` draws whatever is filled, or its outline when `outline` is set. `fat` thickens it by that many pixels.
// `lines` are [width, path] pairs. `gain(y)` lifts the gold in small lettering. Returns the material for a wall decal.
function engrave(W, H, deep, shapes, { lines = [], fat = 0, gain } = {}) {
  const g = canvas(W, H).getContext('2d', { willReadFrequently: true }), full = deep + fat, n = W * H; g.lineJoin = g.lineCap = 'round'; g.fillStyle = g.strokeStyle = '#fff';
  shapes(g, false); if (fat) { g.lineWidth = fat * 2; shapes(g, true); } for (const [w, path] of lines) { g.lineWidth = w; g.beginPath(); path(g); g.stroke(); }
  const mask = new Uint32Array(g.getImageData(0, 0, W, H).data.buffer), D = new Float32Array(n), S = new Float32Array(n), X = new Int16Array(n), Y = new Int16Array(n);
  // Depth grows with distance from the edge. Two sweeps hand each pixel the nearest edge pixel its neighbours know of.
  // Edge pixels are part covered, which says where inside them the edge runs.
  for (let i = 0; i < n; i++) { const a = mask[i] >>> 24; D[i] = a > SOLID ? 1e6 : a / 255 - .5; }
  const ask = (i, j, dx, dy) => { if (D[j] - 1.42 >= D[i]) return; const x = X[j] + dx, y = Y[j] + dy, s = i + x + y * W, d = Math.sqrt(x * x + y * y) + D[s]; if (d < D[i]) { D[i] = d; X[i] = x; Y[i] = y; } };
  for (let y = 1; y < H; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) if (mask[i] >>> 24 > SOLID) { ask(i, i - 1, -1, 0); ask(i, i - W - 1, -1, -1); ask(i, i - W, 0, -1); ask(i, i - W + 1, 1, -1); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2, i = y * W + x; x > 0; x--, i--) if (mask[i] >>> 24 > SOLID) { ask(i, i + 1, 1, 0); ask(i, i + W + 1, 1, 1); ask(i, i + W, 0, 1); ask(i, i + W - 1, -1, 1); }
  for (let i = 0; i < n; i++) { const d = D[i]; D[i] = d < 0 ? 0 : d > full ? full : d; }
  for (let i = 1; i < n - 1; i++) S[i] = (D[i - 1] + D[i] * 2 + D[i + 1]) / 4;
  for (let i = W; i < n - W; i++) D[i] = (S[i - W] + S[i] * 2 + S[i + W]) / 4;
  const color = new Uint8Array(n * 4), bump = new Uint8Array(n * 4); new Uint32Array(color.buffer).fill(0x00050c1a); new Uint32Array(bump.buffer).fill(0x00ff8080); let grit = 0;
  for (let y = 0; y < H; y++) for (let x = 0, lift = gain ? gain(y) : 1, i = y * W, k = (H - 1 - y) * W * 4; x < W; x++, i++, k += 4) { // textures start at the bottom row
    const a = mask[i] >>> 24; if (!a) continue;
    grit = grit * .6 + (rnd() - .5) * .4;
    const dx = ((D[i + 1] || 0) - (D[i - 1] || 0)) * .75, up = ((D[i - W] || 0) - (D[i + W] || 0)) * .75, nz = 1 / Math.sqrt(dx * dx + up * up + 1), nx = dx * nz, ny = up * nz;
    bump[k] = nx * 127 + 128; bump[k + 1] = ny * 127 + 128; bump[k + 2] = nz * 127 + 128; bump[k + 3] = clamp((D[i] * lift / full - .38) * 2.6) * 255;
    // Painted-in shading, so the cut still reads where no torch reaches: light falls from the upper left
    const v = clamp((ny * .8 - nx * .45 + nz * .08) * 1.3 + grit * .2), q = 1 - D[i] / full * .3;
    color[k] = (18 + 200 * v) * q; color[k + 1] = (8 + 146 * v) * q; color[k + 2] = (3 + 82 * v) * q; color[k + 3] = a;
  }
  const map = (data, space) => { const t = new THREE.DataTexture(data, W, H); t.colorSpace = space; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const M = new THREE.MeshStandardMaterial({ map: map(color, THREE.SRGBColorSpace), normalMap: map(bump, THREE.NoColorSpace), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3 });
  // A vein of gold at the bottom of each cut, and a glint that runs along it now and then
  M.onBeforeCompile = s => {
    s.uniforms.shine = shine; s.fragmentShader = 'uniform float shine;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      float vein = texture2D(normalMap, vNormalMapUv).a, run = vNormalMapUv.x + vNormalMapUv.y * .18 - shine;
      totalEmissiveRadiance += vec3(1., .5, .1) * vein * (.85 + 1.4 * exp(-run * run * 60.));`);
  };
  return M;
}

const density = () => Math.min(innerWidth, innerHeight) < 600 ? 190 : 300; // pixels per metre of wall
const diamond = (g, x, y, r) => { g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.closePath(); };

// `lines` are strings, or [string, k] where k is the share of the width that line may fill
export function inscription(lines, by, w, h) {
  const W = Math.round(Math.min(2400, w * density())), H = Math.round(W * h / w), t = canvas(8).getContext('2d'), foot = by ? H * .22 : 0;
  const rows = lines.map(l => { const [text, k] = Array.isArray(l) ? l : [l, 1]; t.font = `200px ${FACE}`; const b = t.measureText(text), up = t.measureText('H').actualBoundingBoxAscent / 200; return { text, up, s: Math.min(W * .97 * k / b.width * 200, H * (lines.length > 1 || by ? .8 : 1.2)) }; });
  const gap = .3, tall = rows.reduce((a, r) => a + r.s * r.up, 0) + gap * rows.slice(1).reduce((a, r) => a + r.s * r.up, 0), f = Math.min(1, (H * .95 - foot) / tall);
  let y = (H - foot - tall * f) / 2; rows.forEach((r, i) => { r.s *= f; y += r.s * r.up * (i ? 1 + gap : 1); r.y = y; });
  const small = Math.min(foot * .8, W * .058), yy = H - foot * .16; t.font = `${small}px ${FACE}`; const half = by ? t.measureText(by).width / 2 + small * .7 : 0, reach = Math.min(W * .47 - half, W * .16);
  const big = Math.max(...rows.map(r => r.s));
  return engrave(W, H, Math.ceil(big * .085), (g, outline) => {
    const put = (s, x, y) => outline ? g.strokeText(s, x, y) : g.fillText(s, x, y); g.textAlign = 'center';
    for (const r of rows) { g.font = `${r.s}px ${FACE}`; put(r.text, W / 2, r.y); }
    if (!by) return; g.font = `${small}px ${FACE}`; put(by, W / 2, yy);
    g.beginPath(); for (const s of [-1, 1]) { const a = W / 2 + s * half, m = yy - small * .33; diamond(g, a, m, small * .24); g.moveTo(a + s * small * .4, m - small * .07); g.lineTo(a + s * reach, m); g.lineTo(a + s * small * .4, m + small * .07); g.closePath(); } outline ? g.stroke() : g.fill();
  }, { fat: Math.round(big * .016), gain: y => { if (y > H - foot) return 2.4; const r = rows.find(r => y < r.y + r.s * .15); return r ? Math.min(1.5, big / r.s) : 1; } });
}

// A name in hieroglyphs inside the oval that kings used
export function cartouche(glyphs, w, h) {
  const W = Math.round(w * density()), H = Math.round(W * h / w), b = H * .06;
  return engrave(W, H, Math.ceil(H * .05), (g, outline) => {
    g.textBaseline = 'middle'; g.font = `${H * .43}px Glyphs`; const set = [...glyphs], wide = set.map(c => g.measureText(c).width), gap = H * .13; let x = W / 2 - H * .05 - (wide.reduce((a, b) => a + b) + gap * (set.length - 1)) / 2;
    set.forEach((c, i) => { outline ? g.strokeText(c, x, H * .52) : g.fillText(c, x, H * .52); x += wide[i] + gap; });
  }, { fat: Math.round(H * .018), gain: () => 2.4, lines: [[b, g => g.roundRect(b, b, W - H * .2 - b, H - b * 2, H * .42)], [b, g => { g.moveTo(W - H * .1, b * 1.6); g.lineTo(W - H * .1, H - b * 1.6); }]] });
}

// Two drawings for the math wall
const figure = (size, draw) => { const W = Math.round(size * density()), lines = []; draw((w, path) => lines.push([w * W, g => path(g, v => W / 2 + v * W * .47)]), (x, y, r, w = .02) => lines.push([w * W, g => { const o = W / 2, k = W * .47; g.moveTo(o + (x + r) * k, o - y * k); g.arc(o + x * k, o - y * k, r * k, 0, TAU); }])); return engrave(W, W, Math.ceil(W * .012), () => {}, { lines }); };

// A triangle with its circumcircle, altitudes, nine-point circle and Euler line
export const euler = size => figure(size, (line, circle) => {
  const P = [112, 208, 334].map(a => [Math.cos(a * TAU / 360) * .97, Math.sin(a * TAU / 360) * .97]), H = [0, 1].map(i => P[0][i] + P[1][i] + P[2][i]);
  const seg = (a, b, w) => line(w, (g, m) => { g.moveTo(m(a[0]), m(-a[1])); g.lineTo(m(b[0]), m(-b[1])); });
  circle(0, 0, .97, .024); circle(H[0] / 2, H[1] / 2, .485, .014);
  P.forEach((a, i) => { const b = P[(i + 1) % 3], c = P[(i + 2) % 3]; seg(a, b, .024); const d = [c[0] - b[0], c[1] - b[1]], k = ((a[0] - b[0]) * d[0] + (a[1] - b[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2); seg(a, [b[0] + d[0] * k, b[1] + d[1] * k], .012); });
  const l = Math.hypot(...H), u = H.map(v => v / l * .97); seg(u, u.map(v => -v), .018);
  for (const k of [0, 1 / 3, .5, 1]) circle(H[0] * k, H[1] * k, .018, .026);
});

// Three circles that touch, then the largest circle that fits in every gap, over and over
export const gasket = size => figure(size, (line, circle) => {
  const r = .97 / (1 + 2 / Math.sqrt(3)), C = [90, 210, 330].map(a => { const d = .97 - r; return [1 / r, Math.cos(a * TAU / 360) * d / r, Math.sin(a * TAU / 360) * d / r]; }), out = [-1 / .97, 0, 0];
  const cut = c => { const R = 1 / Math.abs(c[0]); circle(c[1] / c[0], c[2] / c[0], R, Math.max(.008, Math.min(.024, R * .07))); };
  [out, ...C].forEach(cut);
  // Descartes: with four circles that all touch, the other circle touching the same three has curvature 2(a+b+c)-d
  const fill = (a, b, c, d, n) => { const e = [0, 1, 2].map(i => 2 * (a[i] + b[i] + c[i]) - d[i]); if (1 / e[0] < .022 || !n) return; cut(e); fill(a, b, e, c, n - 1); fill(a, c, e, b, n - 1); fill(b, c, e, a, n - 1); };
  fill(C[0], C[1], C[2], out, 5); for (let i = 0; i < 3; i++) fill(out, C[i], C[(i + 1) % 3], C[(i + 2) % 3], 5);
});
