// Every surface in the pyramid is painted here, in code.
import * as THREE from '../lib/three.module.min.js';

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const pick = a => a[Math.floor(rnd() * a.length)];

export const INK = { red: '#9c2a1b', blue: '#1f4f95', teal: '#1f8f88', gold: '#e2a02a', dark: '#2a1709', cream: '#f0d8a0', green: '#4f7f3a' };
export const GLYPHS = [...'𓂀𓀀𓁢𓁟𓅃𓃠𓆣𓊝𓆏𓊃𓄿𓇌𓂧𓀁𓀃𓋹𓆓𓅓𓈖𓇳𓊪𓏏𓎛𓃀𓎡𓂋𓆑𓎼𓇋𓅱𓋴𓈙𓐍𓃭𓆼𓅆'];

// Tiling value noise, 0..1
const grid = Float32Array.from({ length: 4096 }, rnd);
function noise(x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const g = (a, b) => grid[((((a % period) + period) % period) * 71 + (((b % period) + period) % period) * 13 + period * 29) & 4095];
  const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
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

// Stone blocks: `rows` courses, each cut into blocks. One tile covers `metres`.
function masonry({ size = 1024, rows, cuts, base, vary, joint = .012, metres, rough = 1 }) {
  const col = canvas(size), bump = canvas(size);
  const A = col.getContext('2d').createImageData(size, size), B = bump.getContext('2d').createImageData(size, size);
  const courses = Array.from({ length: rows }, () => {
    const n = pick(cuts), off = rnd(), xs = [0];
    for (let i = 1; i < n; i++) xs.push((i + (rnd() - .5) * .45) / n);
    return { off, xs, tone: xs.map(() => rnd()) };
  });
  for (let y = 0, k = 0; y < size; y++) {
    const v = y / size, r = Math.floor(v * rows), fy = v * rows - r, c = courses[r];
    for (let x = 0; x < size; x++, k += 4) {
      const u = x / size, wob = (fbm(u, v, 8) - .5) * .012;
      const cu = (u + c.off + wob + 1) % 1;
      let i = c.xs.length - 1; while (i && c.xs[i] > cu) i--;
      const right = c.xs[i + 1] ?? 1;
      const dx = Math.min(cu - c.xs[i], right - cu), dy = Math.min(fy, 1 - fy) / rows + wob * .5;
      const edge = Math.min(1, Math.max(0, Math.min(dx, dy) / joint));
      const n = fbm(u, v, 6), fine = noise(u * 160, v * 160, 160), pit = noise(u * 60, v * 60, 60) > .86 ? .75 : 1;
      const h = (edge ** .5) * (.62 + n * .28 * rough + fine * .1) * pit;
      const t = (.42 + .58 * edge) * (.74 + n * .4 + (c.tone[i] - .5) * vary + (fine - .5) * .1) * (pit < 1 ? .9 : 1);
      A.data[k] = base[0] * t; A.data[k + 1] = base[1] * t; A.data[k + 2] = base[2] * t * (.94 + n * .1); A.data[k + 3] = 255;
      B.data[k] = B.data[k + 1] = B.data[k + 2] = h * 255; B.data[k + 3] = 255;
    }
  }
  col.getContext('2d').putImageData(A, 0, 0); bump.getContext('2d').putImageData(B, 0, 0);
  const map = texture(col), bumpMap = texture(bump, { color: false });
  map.repeat.setScalar(1 / metres); bumpMap.repeat.setScalar(1 / metres);
  return { map, bumpMap };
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
  if (fill) {
    const d = g.getImageData(0, 0, px, px).data, out = new Uint8Array(px * px), q = [0];
    out[0] = 1;
    while (q.length) {
      const p = q.pop(), x = p % px, y = (p / px) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= px || ny >= px) continue;
        const n = ny * px + nx;
        if (!out[n] && d[n * 4 + 3] < 90) { out[n] = 1; q.push(n); }
      }
    }
    const f = canvas(px), fg = f.getContext('2d'), im = fg.createImageData(px, px), rgb = new THREE.Color(fill).getHex(THREE.SRGBColorSpace);
    for (let i = 0; i < px * px; i++) if (!out[i]) { im.data[i * 4] = rgb >> 16; im.data[i * 4 + 1] = (rgb >> 8) & 255; im.data[i * 4 + 2] = rgb & 255; im.data[i * 4 + 3] = 255; }
    fg.putImageData(im, 0, 0);
    g.globalCompositeOperation = 'destination-over'; g.drawImage(f, 0, 0);
  }
  return (cache[key] = c);
}

// Three thousand years of wear
function chip(c, amount = .34) {
  const g = c.getContext('2d'), n = canvas(256), ng = n.getContext('2d'), im = ng.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) {
    const v = fbm((i % 256) / 256, ((i / 256) | 0) / 256, 9);
    im.data[i * 4 + 3] = Math.max(0, Math.min(1, (amount + .04 - v) * 14)) * 235 + (v < .5 ? 26 : 0);
  }
  ng.putImageData(im, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < c.width; x += 512) for (let y = 0; y < c.height; y += 512) g.drawImage(n, x, y, 512, 512);
  g.globalCompositeOperation = 'source-over';
  return c;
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

// Painted scenes. `scene(g, w, h)` draws on a plaster ground.
export function mural(w, h, scene, wear = .3) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = INK.cream; g.fillRect(0, 0, w, h);
  g.lineWidth = 14; g.strokeStyle = INK.red; g.strokeRect(20, 20, w - 40, h - 40);
  g.lineWidth = 7; g.strokeStyle = INK.blue; g.strokeRect(40, 40, w - 80, h - 80);
  scene(g, w, h);
  return texture(chip(c, wear), { repeat: false });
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
  g.fillStyle = '#1c3d74'; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = '#eec25a'; g.lineCap = 'round';
  for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) {
    const x = 64 + i * 128 + (r % 2 ? 64 : 0), y = 64 + r * 128, a0 = rnd();
    g.lineWidth = 10;
    for (let k = 0; k < 5; k++) { const a = a0 + k * Math.PI * .4; g.beginPath(); g.moveTo(x % 1024, y); g.lineTo(x % 1024 + Math.cos(a) * 34, y + Math.sin(a) * 34); g.stroke(); }
    g.fillStyle = INK.red; g.beginPath(); g.arc(x % 1024, y, 7, 0, 7); g.fill();
  }
  const o = canvas(1024), og = o.getContext('2d'); og.fillStyle = '#7d5c38'; og.fillRect(0, 0, 1024, 1024); og.drawImage(chip(c, .3), 0, 0);
  const t = texture(o); t.repeat.setScalar(1 / 4); return t;
}

function columnPaint() {
  const c = canvas(1024, 1024), g = c.getContext('2d');
  g.fillStyle = '#c79a5c'; g.fillRect(0, 0, 1024, 1024);
  const band = (y, h, s) => { g.fillStyle = s; g.fillRect(0, y, 1024, h); };
  [[0, INK.blue], [26, INK.gold], [44, INK.red], [70, INK.gold], [88, INK.teal]].forEach(([y, s]) => { band(300 + y, 20, s); band(860 + y, 20, s); });
  for (let i = 0; i < 16; i++) { g.fillStyle = [INK.teal, INK.blue][i % 2]; g.beginPath(); g.moveTo(i * 64, 290); g.quadraticCurveTo(i * 64 + 4, 80, i * 64 + 32, 20); g.quadraticCurveTo(i * 64 + 60, 80, i * 64 + 64, 290); g.fill(); g.fillStyle = INK.gold; g.fillRect(i * 64 + 29, 110, 6, 180); }
  for (let i = 0; i < 8; i++) for (let r = 0; r < 4; r++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal])), i * 128 + 10, 420 + r * 108, 104, 104);
  return texture(chip(c, .22));
}

export function glow(stops = [[0, '#fff'], [.12, '#ffffffd0'], [.3, '#ffffff58'], [.6, '#ffffff14'], [1, '#fff0']]) {
  const c = canvas(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(s => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return texture(c, { repeat: false });
}

export function makeTextures() {
  return {
    wall: masonry({ rows: 5, cuts: [2, 3, 3, 4], base: [226, 176, 112], vary: .22, metres: 4, joint: .008 }),
    floor: masonry({ rows: 3, cuts: [2, 3], base: [186, 142, 92], vary: .3, metres: 4, joint: .009, rough: .7 }),
    outer: masonry({ size: 512, rows: 1, cuts: [1], base: [228, 178, 118], vary: .1, metres: 1, joint: .02, rough: 1.6 }),
    plain: masonry({ size: 512, rows: 1, cuts: [1], base: [232, 188, 128], vary: 0, metres: 1, joint: 1e-6, rough: 1.2 }), stars: starCeiling(), frieze: frieze(), column: columnPaint(), glow: glow(),
  };
}
export { canvas, texture, fbm };
