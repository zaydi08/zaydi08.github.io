// The winding passages: narrow ways between the rooms, with something at the end of most of them.
// Their plan is in route.js. This file builds the walls and what hangs on them.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, fit, glyph, mural, rnd, pick, INK, GLYPHS } from './textures.js';
import { CROSS, DIR, OPPOSITE, DOORS, HALF, HIGH, PITCH } from './route.js';
import { damp, waterMaterial } from './effects.js';
import { weather } from './materials.js';

// ---------- Fun facts, painted at the end of six of the ways ----------
// Each one hangs where TABLETS in route.js puts its number, counting from 0. The one with `boat` is told by the boat.
export const FACTS = [
  { text: 'My favorite programming language is C++.', sign: '𓏞' },
  { text: 'My favorite artist is Kanye West.', sign: '𓏣' },
  { text: 'I was born in Cairo, Egypt.', sign: '𓊝', boat: true },
  { text: 'I speak English, Arabic and Spanish.', sign: '𓀁' },
  { text: 'I’ve been playing soccer since I was 3 years old, and my idol is Mohamed Salah.', sign: '𓀗' },
  { text: 'You can catch me at the Cat Hollow Tuesday basketball runs.', sign: '𓀙' },
];
// What the plate says at a crossing. Anywhere not named here gets a line from ASIDES.
export const LINES = {
  b4_3: 'Six fun facts about me are painted down here. Pick a way.', a0_2: 'A side passage. It comes out at WikiPulse, eventually.', b6_4: 'A dead end, but a good one.', b0_9: 'You came a long way for this one.', b3_9: 'Nobody has been down here in a while.', a2_2: 'Most people miss this one.', b4_0: 'Round the corner from the falling stones.', pool: 'Deep under everything, and still floating.',
  b5_5: 'Small paw prints. They seem to know where they are going.', b2_7: 'The paw prints did not stop here.',
};
export const ASIDES = ['The cat went one way. The dust went the other.', 'You have been here before. Probably.', 'The scratched arrows are honest. The statues are not.', 'The builders got lost in here too. They called it design.', 'Listen. No? Good.', 'This one feels right. They all do.', 'The map draws the ways you have walked.', 'That statue was facing the other way.'];

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), nZ = V(0, 0, -1), Z = V(0, 0, 1), nX = V(-1, 0, 0), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const ALONG = { n: X, s: nX, w: nZ, e: Z }, SIDES = Object.keys(DIR); // which way a wall runs, seen from inside. It is also the right-hand side of someone facing that wall.
const dir = s => V(DIR[s][0], 0, DIR[s][1]), next = (c, s) => typeof c.ways[s] === 'string' ? CROSS[c.ways[s]] : null, cells = Object.values(CROSS);

// ---------- The plan's moods ----------
const LOW = 2.5, TALL = 4, SKY = 8.4, HOLE = .5;
const MOON = ['b5_3', 'a1_2', 'a3_1', 'b4_1', 'b5_5', 'b2_7', 'b4_8', 'b7_7', 'b0_8']; // a crack in the roof lets the cold in here
const STOOP = ['a0_0', 'a1_0', 'b5_1', 'b4_4', 'b1_6', 'b2_6', 'b1_9', 'b2_8', 'b5_9', 'b6_7', 'b7_8']; // mind your head
const EYES = ['b2_8', 'a4_1', 'b6_9', 'b4_5', 'b2_9']; // somebody is watching from the dark here. They are gone when you get there.
// What hangs at the end of a view, by hand where it matters most. Everywhere else takes the next one from the list.
const ENDS = { b6_3: 'cat', a1_2: 'eye', b4_9: 'cat', b0_6: 'scales', b7_9: 'cat', b5_5: 'dark' }, USUAL = ['boat', 'cat', 'eye', 'script', 'cats', 'dark', 'falcon', 'jar', 'lion', 'cat', 'scribe', 'claws', 'scales'];
const high = c => MOON.includes(c.id) ? TALL : STOOP.includes(c.id) ? LOW : HIGH;

// The shortest way from every crossing to the nearest of `goals`: which side to leave by
function lead(goals) { const to = {}, q = [...goals]; for (const g of goals) to[g] = null; while (q.length) { const c = CROSS[q.shift()]; for (const s of SIDES) { const n = next(c, s); if (n && !(n.id in to)) { to[n.id] = OPPOSITE[s]; q.push(n.id); } } } return to; }

// ---------- One sheet for everything painted, scratched or spun ----------
// Sixteen squares, so a whole stretch of passage needs only one draw call for all of it
const SHEET = { eye: 0, scales: 1, falcon: 2, cats: 3, boat: 4, lion: 5, scribe: 6, script: 7, claws: 8, arrow: 9, tally: 10, web: 11, crack: 12, strip: 13, blob: 14, paw: 15 };
function drawSheet() {
  const c = canvas(2048, 2048), g = c.getContext('2d'), S = 512, at = (n, f) => { const k = SHEET[n]; g.save(); g.beginPath(); g.rect(k % 4 * S, (k >> 2) * S, S, S); g.clip(); g.translate(k % 4 * S, (k >> 2) * S); f(); g.restore(); };
  const big = (ch, ink, x, y, w, h = w) => g.drawImage(glyph(ch, ink, INK.dark, 512), x, y, w, h), base = () => { g.fillStyle = INK.red; g.fillRect(30, 462, 452, 9); g.fillStyle = INK.blue; g.fillRect(30, 478, 452, 5); };
  // Paint that has been flaking for a very long time
  const worn = n => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .25 + rnd() * .75; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 1 + rnd() ** 4 * 26, 1 + rnd() ** 4 * 16, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  at('eye', () => { big('𓂀', INK.teal, 26, 26, 460); worn(260); });
  at('scales', () => { big('𓁢', INK.blue, 20, 60, 330, 400); big('𓍝', INK.gold, 270, 190, 230, 270); base(); worn(300); });
  at('falcon', () => { big('𓅃', INK.red, 60, 50, 400, 410); big('𓇳', INK.gold, 30, 40, 110); base(); worn(300); });
  at('cats', () => { [INK.dark, INK.red, INK.teal].forEach((k, i) => big('𓃠', k, 14 + i * 160, 250 - i * 20, 175, 210 + i * 20)); big('𓆟', INK.blue, 330, 90, 130, 90); base(); worn(280); });
  at('boat', () => { big('𓊝', INK.teal, 40, 70, 430, 390); big('𓇳', INK.gold, 40, 40, 100); base(); worn(300); });
  at('lion', () => { big('𓃭', INK.gold, 20, 130, 470, 330); base(); worn(280); });
  at('scribe', () => { big('𓁟', INK.teal, 90, 40, 340, 420); base(); worn(300); });
  at('script', () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal, INK.dark])), 34 + i * 116, 16 + j * 97, 92, 92); g.fillStyle = INK.dark; for (let i = 0; i < 5; i++) g.fillRect(22 + i * 116, 10, 4, 490); worn(380); });
  const scratch = (pts, w) => { for (const [ink, o, k] of [['#120a05', 0, 1], ['#e8cfa0', w * .55, .35]]) { g.strokeStyle = ink; g.globalAlpha = k * .9; g.lineCap = 'round'; for (let n = 0; n < pts.length - 1; n++) { const [x, y] = pts[n], [X, Y] = pts[n + 1], m = 14; let a = x, b = y; for (let i = 1; i <= m; i++) { const t = i / m, u = x + (X - x) * t + (rnd() - .5) * 4, v = y + (Y - y) * t + (rnd() - .5) * 4; g.lineWidth = w * (.5 + Math.sin(t * 3) * .5) * (.7 + rnd() * .5) + 1; g.beginPath(); g.moveTo(a + o, b + o); g.lineTo(u + o, v + o); g.stroke(); a = u; b = v; } } } g.globalAlpha = 1; };
  at('claws', () => { for (let i = 0; i < 4; i++) scratch([[120 + i * 78, 60 + i * 14], [90 + i * 74, 250], [40 + i * 66, 450 - i * 22]], 15); });
  at('arrow', () => { scratch([[60, 262], [440, 250]], 17); scratch([[320, 140], [446, 250]], 17); scratch([[446, 250], [330, 372]], 17); });
  at('tally', () => { for (let j = 0; j < 3; j++) for (let i = 0; i < (j < 2 ? 2 : 1); i++) { const x = 60 + i * 210, y = 60 + j * 140; for (let k = 0; k < (j < 2 ? 4 : 3); k++) scratch([[x + k * 36, y], [x + k * 36 + 6, y + 92]], 10); if (j < 2) scratch([[x - 24, y + 74], [x + 134, y + 14]], 10); } });
  at('web', () => { const A = Array.from({ length: 9 }, (_, i) => i / 8 * Math.PI), from = [256, 6], R = i => (i % 8 ? 330 + (i * 97 % 60) + (Math.sin(A[i]) ** 2) * 110 : 252), P = (i, k) => [from[0] + Math.cos(A[i]) * R(i) * k, from[1] + Math.sin(A[i]) * R(i) * k]; g.strokeStyle = '#d8dce0'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { g.globalAlpha = .8; g.beginPath(); g.moveTo(...from); g.lineTo(...P(i, 1)); g.stroke(); } for (let r = 1; r < 9; r++) { g.globalAlpha = .75 - r * .05; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 8; i++) { if (rnd() < .1) continue; const a = P(i, r / 9), b = P(i + 1, r / 9), m = [(a[0] + b[0]) / 2 * .93 + from[0] * .07, (a[1] + b[1]) / 2 * .93 + from[1] * .07]; g.moveTo(...a); g.quadraticCurveTo(...m, ...b); } g.stroke(); } g.globalAlpha = 1; });
  at('crack', () => { const go = (x, y, a, w, n) => { for (let i = 0; i < n && w > 1; i++) { const X = x + Math.cos(a) * 26, Y = y + Math.sin(a) * 26; g.strokeStyle = '#080503'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += (rnd() - .5) * 1.1; w *= .93; if (rnd() < .24) go(x, y, a + (rnd() < .5 ? -1 : 1), w * .6, 7); } }; go(20, 250, .05, 15, 19); });
  at('strip', () => { g.fillStyle = INK.blue; g.fillRect(0, 0, S, 128); g.fillStyle = INK.gold; g.fillRect(0, 0, S, 10); g.fillRect(0, 118, S, 10); for (let i = 0; i < 6; i++) g.drawImage(glyph(['𓂀', '𓋹', '𓇳', '𓋹', '𓂀', '𓆓'][i], [INK.cream, INK.gold, INK.red][i % 3]), 8 + i * 84, 24, 80, 80); worn(90); });
  at('blob', () => { for (let i = 0; i < 26; i++) { const a = rnd() * 7, r = rnd() ** .5 * 185, k = 22 + rnd() * 48 * (1.3 - r / 185), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * .8, f = g.createRadialGradient(x, y, k * .5, x, y, k); f.addColorStop(0, '#ffff'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, S, S); } });
  at('paw', () => { g.fillStyle = '#e9d3a8'; g.beginPath(); g.ellipse(256, 330, 105, 82, 0, 0, 7); g.fill(); for (const [x, y, a] of [[110, 210, -.5], [205, 120, -.15], [307, 120, .15], [402, 210, .5]]) { g.beginPath(); g.ellipse(x, y, 42, 60, a, 0, 7); g.fill(); } });
  return texture(fit(c, 1.3e6), { repeat: false });
}
// Collects flat rectangles cut from the sheet, and turns them into one mesh
class Decals {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(tile, o, U, W, w, h, { flip = false, ink = [1, 1, 1, 1], v = [0, 1] } = {}) { // `o` is the middle
    const k = SHEET[tile], n = U.clone().cross(W), s = this.p.length / 3, e = .004; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.p.push(o.x + U.x * (a - .5) * w + W.x * (b - .5) * h, o.y + U.y * (a - .5) * w + W.y * (b - .5) * h, o.z + U.z * (a - .5) * w + W.z * (b - .5) * h); this.n.push(n.x, n.y, n.z); const x = flip ? 1 - a : a, y = v[0] + (v[1] - v[0]) * b; this.u.push((k % 4 + e + x * (1 - 2 * e)) / 4, 1 - ((k >> 2) + 1 - e - y * (1 - 2 * e)) / 4); this.c.push(...ink); }
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  mesh(mat, parent) { if (!this.i.length) return; const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m); return m; }
}
// Melts the meshes in a group into one per material. `deep` takes the groups inside it too.
function melt(root, deep = true) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = V(0, 0, 0), feet = [], bb = new THREE.Box3(), list = [];
  (deep ? f => root.traverse(f) : f => root.children.forEach(f))(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.act && !o.userData.loose && !o.geometry.attributes.color && !o.material.transparent && o.material.visible !== false) list.push(o); });
  for (const o of list) {
    if (!by.has(o.material)) by.set(o.material, { p: [], n: [], u: [], i: [] }); const b = by.get(o.material), g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, s = b.p.length / 3; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
    if (g.index) for (const i of g.index.array) b.i.push(s + i); else for (let i = 0; i < P.count; i++) b.i.push(s + i);
    g.computeBoundingBox(); bb.copy(g.boundingBox).applyMatrix4(m); if (deep && bb.min.y < .09 && bb.max.y > .06) feet.push([bb.min.x, bb.min.z, bb.max.x, bb.max.z]); o.removeFromParent();
  }
  let first = true; for (const [mat, b] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.userData.feet = first ? feet : []; first = false; root.add(o); }
}

export function buildMaze({ T, M, inside, torches, quad, flush, mesh, box, decal, touch, torch, cat, doorway, doorSlab, columnGeo }) {
  const g = new THREE.Group(), pool = new THREE.Group(); inside.add(g); g.add(pool);
  // Colder, wetter stone than upstairs, so the shadows go blue and only the flames are warm
  const own = M, chill = (k, color, kind, rough) => { const m = M[k].clone(); m.color.set(color); m.roughness = rough; return weather(m, T, kind); }; M = { ...M, stone: chill('stone', 0xa9b4c0, 'loose', .8), block: chill('block', 0x8f9aa6, 'loose', .8), wood: chill('wood', 0x7d7f80, 'loose', .9) }; Object.assign(own, { damp: chill('wall', 0x8b98a8, 'wall', .74), dampTop: chill('ceil', 0x5f6c7c, 'loose', .8) });
  flush(pool); for (const m of pool.children) if (m.material === M.wall) m.material = own.damp; const slabs = [], eyes = [], heads = [], moons = [], G = {}, near = d => .3 + .7 * Math.min(1, d / .9);
  const sheet = drawSheet(), paintM = new THREE.MeshStandardMaterial({ map: sheet, transparent: true, vertexColors: true, roughness: 1, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), wetM = new THREE.MeshStandardMaterial({ map: sheet, transparent: true, opacity: .86, color: 0x0a0d10, roughness: .04, envMapIntensity: 5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 3, 2.6) }), ball = new THREE.SphereGeometry(.035, 10, 8), pair = (r = 1) => { const e = new THREE.Group(); for (const k of [-1, 1]) { const m = new THREE.Mesh(ball, eyeM); m.position.x = k * .075; m.scale.set(1.2, .75, 1); m.userData.loose = true; e.add(m); } e.scale.setScalar(r); return e; };
  // A cat of stone. Its head is left loose, so it can keep an eye on people.
  function statue(k, x, y, z, side, parent) { const s = cat(k, { stone: true }), { head } = s.userData; s.position.set(x, y, z); s.rotation.y = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side]; parent.add(s); head.removeFromParent(); const body = [...s.children]; melt(s); body.forEach(b => b.isGroup && b.removeFromParent()); s.add(head); melt(head); for (const e of [...head.children]) if (e.isGroup) e.removeFromParent(); s.children.forEach(o => { o.userData.feet = []; }); head.children.forEach(o => { o.userData.feet = []; o.userData.loose = true; }); heads.push({ s, head, turn: 0 }); return s; }
  const tablet = f => mural(1200, 900, (q, w, h) => {
    q.drawImage(glyph(f.sign, INK.blue, INK.dark, 512), w / 2 - 150, 70, 300, 300); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.drawImage(glyph(pick([...'𓅃𓃠𓂀𓇳𓋹𓆓']), pick([INK.red, INK.teal, INK.gold])), w / 2 + s * (245 + i * 105) - 48, 175, 96, 96);
    const wrap = (text, max) => { const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (q.measureText(t).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = t; } return out; };
    q.fillStyle = INK.dark; q.textAlign = 'center'; let size = 104, lines; do { size -= 4; q.font = `${size}px Bevan`; lines = wrap(f.text, w - 190); } while (lines.length * size * 1.22 > 420); lines.forEach((l, i) => q.fillText(l, w / 2, 400 + (420 - lines.length * size * 1.22) / 2 + size * (.9 + i * 1.22)));
  }, .12);

  // ---------- Things to find on the way ----------
  const link = new THREE.TorusGeometry(.045, .012, 5, 10); link.scale(1, 1.5, 1);
  const chain = (x, top, z, n, p) => { for (let i = 0; i < n; i++) mesh(link, M.bronze, x + Math.sin(i * .4) * .006, top - i * .112, z, p).rotation.y = i % 2 * Math.PI / 2; };
  const root = (x, y, z, len, p) => { const pts = [], a = rnd() * 7; for (let i = 0; i < 6; i++) pts.push(V(x + Math.cos(a + i * .7) * .05 * i * rnd(), y - len * i / 5, z + Math.sin(a + i * .7) * .05 * i * rnd())); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .01 + rnd() * .012, 5), M.wood, 0, 0, 0, p); };
  const rubble = (x, z, a, b, n, p) => { for (let i = 0; i < n; i++) { const s = .08 + rnd() * .17, m = box(s * 1.5, s, s * 1.2, M.block, x - a * i * .15 * rnd(), s / 2 - .01, z - b * i * .17, p); m.rotation.y = rnd() * 3; m.rotation.z = (rnd() - .5) * .3; } };
  const pot = (x, y, z, k, p) => mesh(potGeo, pick([M.red, M.bronze, M.lapis]), x, y, z, p).scale.setScalar(k);
  const facts = lead([...cells.filter(c => c.tablet).map(c => c.id), 'b0_7']), paws = lead(['b0_7']); let turnOf = 0;

  // ---------- The passages, one crossing at a time ----------
  // Each crossing keeps its own walls, floor and furniture, so whatever is round a corner costs nothing
  for (const c of cells) {
    const P = G[c.id] = new THREE.Group(), D = new Decals(), wet = new Decals(), top = high(c), moon = MOON.includes(c.id), t0 = torches.length; g.add(P);
    const shade = (a, y) => near(y + .12) * (moon ? 1 : near(top - y + .12)), wall = (o, s, w, off) => quad('damp', o, ALONG[s], Y, w, top, { off, shade });
    const floor = (x0, z0, w, d) => quad('floor', V(x0, 0, z0 + d), X, nZ, w, d, { shade: () => .72, step: .55 }), ceil = (x0, z0, w, d, k = .45) => w > 0 && quad('dampTop', V(x0, top, z0), X, Z, w, d, { shade: () => k, step: 1.1 });
    floor(c.x - HALF, c.z - HALF, HALF * 2, HALF * 2);
    if (moon) { // a square chimney, with the night at the top of it
      const a = HALF - HOLE; ceil(c.x - HALF, c.z - HALF, HALF * 2, a); ceil(c.x - HALF, c.z + HOLE, HALF * 2, a); ceil(c.x - HALF, c.z - HOLE, a, HOLE * 2); ceil(c.x + HOLE, c.z - HOLE, a, HOLE * 2);
      for (const s of SIDES) quad('damp', V(c.x, top, c.z).addScaledVector(dir(s), HOLE).addScaledVector(ALONG[s], -HOLE), ALONG[s], Y, HOLE * 2, SKY - top, { shade: (u, y) => .5 + y * .25 });
      for (let i = 0; i < 7; i++) { const a = rnd() * 7, s = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); root(c.x + Math.cos(a) / s * .46, top + .5, c.z + Math.sin(a) / s * .46, .7 + rnd() * .9, P); } // roots come in with the light
      moons.push({ id: c.id, p: V(c.x, SKY - .4, c.z) }); wet.add('blob', V(c.x + .1, .012, c.z - .1), X, nZ, 1.7, 1.5);
    } else ceil(c.x - HALF, c.z - HALF, HALF * 2, HALF * 2);
    const at = (s, along = 0, out = .02, y = 0) => V(c.x, y, c.z).addScaledVector(dir(s), HALF - out).addScaledVector(ALONG[s], along), open = SIDES.filter(s => c.ways[s]), blank = SIDES.filter(s => !c.ways[s]);
    const light = (s, along, k = .8) => { const p = at(s, along, 0); torch(p.x, 2, p.z, s, k, P); };

    // What each blank wall gets. One at the end of a long view gets something worth walking to.
    const ends = blank.filter(s => c.ways[OPPOSITE[s]]), main = c.tablet ? null : ends.find(s => { const n = next(c, OPPOSITE[s]); return n && n.ways[OPPOSITE[s]]; }) || ends[0] || blank[0], want = !main ? null : ENDS[c.id] || USUAL[turnOf++ % USUAL.length], niche = ['cat', 'jar', 'dark'].includes(want);
    for (const s of blank) {
      const face = at(s, -HALF, 0), U = ALONG[s], off = c.x * 1.3 + c.z * .7; if (s !== main || !niche) { wall(face, s, HALF * 2, off); continue; }
      const a = .62, w = HALF * 2 - a * 2, y0 = .92, y1 = 2.02, d = .5, into = dir(s), dim = () => .42, q = (o, u, v, l, h, k = shade) => quad('damp', o, u, v, l, h, { off, shade: k }), p = (along, y, deep = 0) => face.clone().addScaledVector(U, along).addScaledVector(into, deep).setY(y), back = into.clone().negate();
      q(p(0, 0), U, Y, a, top); q(p(a + w, 0), U, Y, a, top); q(p(a, 0), U, Y, w, y0); q(p(a, y1), U, Y, w, top - y1, (u, y) => shade(u, y + y1));
      q(p(a, y0, d), U, Y, w, y1 - y0, dim); q(p(a, y0), into, Y, d, y1 - y0, dim); q(p(a + w, y0, d), back, Y, d, y1 - y0, dim); q(p(a, y0), U, into, w, d, () => .7); q(p(a, y1, d), U, back, w, d, () => .25);
      const m = p(HALF, 0, d * .5), turned = DIR[s][0] ? [.3, 1.16] : [1.16, .3]; box(turned[0], .1, turned[1], M.stone, ...p(HALF, y0 - .04, -.02), P); box(turned[0], .16, turned[1], M.stone, ...p(HALF, y1 + .07, -.02), P);
      if (want === 'cat') statue(.42, m.x, y0, m.z, s, P); else if (want === 'jar') { pot(m.x, y0, m.z, .62, P); pot(m.x + U.x * .28, y0, m.z + U.z * .28, .36, P); } else { const e = pair(1.25); e.position.copy(m).setY(y0 + .42); P.add(e); eyes.push({ e, t: rnd() * 5, min: 1.9, max: 9 }); }
    }
    if (want && !niche) D.add(want, at(main, .12, .012, 1.52), ALONG[main], Y, want === 'eye' ? 1.75 : 1.6, want === 'eye' ? 1.75 : 1.6);
    if (top > LOW && !c.tablet && blank.length && (c.stop || rnd() < .22)) { const s = blank.find(q => q !== main); if (s) light(s, 0); else light(main, -.86); }
    for (const s of blank) if (s !== main && !c.tablet && torches.length === t0) { // scratches, where there's no torch to spoil the dark
      const way = facts[c.id], r = way && dir(way).dot(ALONG[s]); if (r && rnd() < .75) D.add('arrow', at(s, 0, .012, 1.5), ALONG[s], Y, .62, .62, { flip: r < 0, ink: [1, 1, 1, .95] }); else D.add(rnd() < .45 ? 'claws' : rnd() < .6 ? 'tally' : 'script', at(s, .1, .012, 1.45), ALONG[s], Y, .95, .95);
    }

    // Halfway to each neighbour, or all the way to a door
    for (const s of open) {
      const way = c.ways[s], [dx, dz] = DIR[s], face = at(s, 0, 0), len = typeof way === 'object' ? Math.abs((dx ? way.at - face.x : way.at - face.z)) : PITCH / 2 - HALF, mid = face.clone().addScaledVector(dir(s), len / 2), w = dx ? len : HALF * 2, d = dx ? HALF * 2 : len;
      floor(mid.x - w / 2, mid.z - d / 2, w, d); ceil(mid.x - w / 2, mid.z - d / 2, w, d);
      for (const q of dx ? ['n', 's'] : ['e', 'w']) wall(mid.clone().addScaledVector(dir(q), HALF).addScaledVector(ALONG[q], -len / 2), q, len, mid.x + mid.z);
      const n = next(c, s); if (!n || n.id < c.id || c.id === 'b5_7' && n.id === 'b5_8') continue; // each gap once, and not where the slab is
      const lo = Math.min(top, high(n)), hi = Math.max(top, high(n)), e = face.clone().addScaledVector(dir(s), len), stands = [c, n].some(q => q.tablet && q.ways[q === c ? s : OPPOSITE[s]] && q.tablet[0] === (q === c ? OPPOSITE[s] : s)), B = (a, h, b, m, along, y, out = 0) => box(dx ? b : a, h, dx ? a : b, m, e.x + (dx ? out : along), y, e.z + (dx ? along : out), P);
      if (hi > lo) B(HALF * 2 + .1, hi - lo + .3, .34, M.stone, 0, (hi + lo) / 2 - .1);
      if (stands) continue; const r = rnd(); // the visitor stops here, so keep it clear
      if (hi > lo || r < .5) { for (const k of [-1, 1]) { B(.26, lo - .3, .46, M.stone, k * (HALF - .1), (lo - .3) / 2); B(.34, .16, .56, M.stone, k * (HALF - .1), .08); } B(HALF * 2 + .1, .34, .52, M.stone, 0, lo - .16); for (const k of [-1, 1]) D.add('strip', e.clone().addScaledVector(dir(s), k * .268).setY(lo - .16), ALONG[k > 0 ? OPPOSITE[s] : s], Y, 1.86, .27, { v: [.75, 1] }); }
      else if (r < .72) { for (const k of [-1, 1]) B(.15, lo - .16, .15, M.wood, k * (HALF - .13), (lo - .16) / 2).rotation[dx ? 'x' : 'z'] = k * (dx ? 1 : -1) * .035; const b = B(HALF * 2 + .1, .17, .18, M.wood, 0, lo - .13); b.rotation[dx ? 'x' : 'z'] = (rnd() - .5) * .09; } // somebody is holding the ceiling up
      else if (r < .86) { const k = rnd() < .5 ? -1 : 1, b = B(.12, 2.35, .2, M.wood, k * (HALF - .3), 1.12); b.rotation[dx ? 'x' : 'z'] = k * (dx ? 1 : -1) * .2; }
    }
    // The corners the route doesn't cut
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const A = a < 0 ? 'w' : 'e', B = b < 0 ? 'n' : 's', walls = !c.ways[A] + !c.ways[B]; if (!walls) { if (rnd() < .22 && top > LOW) chain(c.x + a * .86, top, c.z + b * .86, 6 + (rnd() * 7 | 0), P); continue; }
      const r = rnd(), x = c.x + a * .8, z = c.z + b * .8; if (!c.tablet || walls === 2) { if (r < .24) rubble(x, z, a, b, 3 + (rnd() * 3 | 0), P); else if (r < .42) { pot(x, 0, z, .42 + rnd() * .3, P); if (rnd() < .5) pot(x - a * (c.ways[B] ? .02 : .42), 0, z - b * (c.ways[B] ? .42 : .02), .3 + rnd() * .12, P); } else if (r < .5 && top > LOW) chain(x, top, z, 6 + (rnd() * 8 | 0), P); }
      if (walls === 2 && rnd() < .8) { const n = V(-a, 0, -b).normalize(), U = Y.clone().cross(n); D.add('web', V(c.x + a * (HALF - .3), top - .43, c.z + b * (HALF - .3)), U, Y, .86, .86, { ink: [.8, .85, .95, .5] }); }
    }
    if (rnd() < .3) D.add('crack', V(c.x, .012, c.z), rnd() < .5 ? X : Z, rnd() < .5 ? nZ : nX, 1.9, 1.9, { ink: [1, 1, 1, .8] });
    if (!moon && rnd() < .34) wet.add('blob', V(c.x + (rnd() - .5) * .8, .012, c.z + (rnd() - .5) * .8), X, nZ, .8 + rnd() * .9, .7 + rnd() * .7);

    if (c.tablet) {
      const [side, n] = c.tablet, p = at(side, 0, .09, 1.62), map = tablet(FACTS[n]), f = new THREE.Group(); f.position.copy(p); f.rotation.y = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side]; P.add(f);
      box(1.82, 1.4, .12, M.gold, 0, 0, -.04, f); touch(decal(map, 1.68, 1.26, 0, 0, .025, 0, f, { transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .2 }), 'Fun fact', 'fact').userData.i = n;
      const b = blank.find(q => q !== side); light(b, .12 * Math.sign(ALONG[b].dot(dir(side))), .8); // one flame, off to the side
    }
    // Paw prints, all the way from the first crossing to somebody bigger
    for (let q = 'b4_3', from = null; q; ) { const s = q === 'b0_7' ? 'w' : paws[q], n = q === 'b0_7' ? null : CROSS[q].ways[s]; if (q === c.id) { const walk = (a, sign) => { const u = dir(a).multiplyScalar(sign), r = u.clone().cross(Y), start = sign < 0 ? 1.7 : .3; for (let i = 0; i < 4; i++) { const k = sign < 0 ? start - i * .42 : start + i * .42, o = V(c.x, .013, c.z).addScaledVector(dir(a), k).addScaledVector(r, (i % 2 ? .085 : -.085) + .2); D.add('paw', o, r, u, .13, .13, { ink: [1, .9, .75, .6] }); } }; if (from) walk(from, -1); if (s) walk(s, 1); } from = s && OPPOSITE[s]; q = n; }
    if (EYES.includes(c.id)) { const e = pair(), s = open[0], o = V(c.x, .6, c.z).addScaledVector(dir(s), -.6).addScaledVector(ALONG[s], .5); e.position.copy(o); P.add(e); eyes.push({ e, t: rnd() * 5, min: 4.2, max: 11 }); }
    for (const d of DOORS) if (d.cross === c.id) doorway(d.at - Math.sign(d.at - c.x) * .45, c.z, d.side, HALF * 2, 2.45, d.name, P).removeFromParent();
    flush(P); melt(P); D.mesh(paintM, P); wet.mesh(wetM, P); for (let i = t0; i < torches.length; i++) torches[i].cell = c.id;
  }
  // Stone slabs close two of the ways, and grind aside for whoever walks up
  slabs.push(doorSlab(6.72, -46, 'e', 2.5, 3.05, G.b4_3, ['crack', 'b4_3'])); { const a = CROSS.b5_7; slabs.push(doorSlab(a.x, a.z - PITCH / 2, 'n', 2.3, HIGH, G.b5_7, ['b5_7', 'b5_8'], true)); }

  // Cold light down the chimneys
  const air = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying float y;varying vec3 n,v,w;void main(){y=uv.y;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 q=viewMatrix*a;n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float t;varying float y;varying vec3 n,v,w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2),s=N(w.xz*2.3+vec2(t*.1,w.y*.5-t*.07))*.6+N(w.xy*3.1+vec2(-t*.06,t*.05)+w.z)*.4;gl_FragColor=vec4(vec3(.42,.68,1.)*f*(.12+.88*y)*smoothstep(0.,.1,y)*(.25+s)*.3,1.);${OUT}}` }), beamGeo = new THREE.CylinderGeometry(.42, .86, SKY - .1, 28, 1, true), lidM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, 1.5, 2.4) });
  for (const m of moons) { const b = new THREE.Mesh(beamGeo, air), lid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lidM); b.position.set(m.p.x, SKY / 2, m.p.z); lid.position.set(m.p.x, SKY - .05, m.p.z); lid.rotation.x = Math.PI / 2; G[m.id].add(b, lid); }

  const sunk = buildPool({ T, M: { ...M, wood: own.wood }, pool, mesh, box, decal, touch, torch, cat, doorway, columnGeo, tablet }); for (const t of torches) if (!t.cell && t.p.z < -54.5 && t.p.x < -7) t.cell = 'pool';
  G.pool = pool;

  // ---------- What can be seen from where ----------
  // Down each straight as far as it goes, one step into every side way off it, and the corner beyond that
  const seen = {}; for (const c of cells) { const S = seen[c.id] = new Set([c.id]); for (const s of SIDES) for (let q = c; q; q = next(q, s)) { S.add(q.id); for (const [x, w] of Object.entries(q.ways)) { S.add(typeof w === 'string' ? w : w.pool ? 'pool' : q.id); const far = next(q, x); if (far && next(far, s)) S.add(far.ways[s]); } } } seen.pool = new Set(['pool', ...seen.b0_7]);
  const mine = torches.filter(t => t.cell), show = new Set(), look = V(0, 0, 0), up = V(0, 0, 0); for (const t of mine) t.reach = t.cell === 'pool' ? 200 : 58;
  let cold = null, k = 0; const outs = DOORS.filter(d => !d.pool);
  return {
    group: g, slabs, cats: [sunk.queen], ...sunk,
    // `beam` is the one light with a shadow. Nobody else needs it down here, so it shines down the nearest chimney.
    frame(dt, time, eye, beam, gaze) {
      show.clear(); let any = false, deep = true; const add = id => { any = true; for (const q of seen[id]) show.add(q); };
      if (eye.x < -7 && eye.z < -54) add('pool'); else { for (const c of cells) if (Math.abs(c.x - eye.x) < 2 && Math.abs(c.z - eye.z) < 2) add(c.id); if (!any) { deep = false; add(DOORS.reduce((a, b) => Math.hypot(a.at - eye.x, CROSS[a.cross].z - eye.z) < Math.hypot(b.at - eye.x, CROSS[b.cross].z - eye.z) ? a : b).cross); } }
      for (const id in G) G[id].visible = show.has(id); for (const t of mine) t.hid = !show.has(t.cell); // no light through walls
      this.rooms.visible = !deep || outs.some(d => show.has(d.cross) && Math.abs(CROSS[d.cross].z - eye.z) < 2 && gaze.x * Math.sign(d.at - eye.x) > .35 && (d.cross !== 'b4_3' || slabs[0].t >= 0)); // deep in here, nothing else is in sight
      air.uniforms.t.value = time;
      if (beam) { let best = null; for (const m of moons) if (show.has(m.id)) { m.d = Math.hypot(m.p.x - eye.x, m.p.z - eye.z); if (!best || m.d < best.d) best = m; } if (best !== cold) { k *= 1 - damp(9, dt); if (k < .03) { cold = best; k = 0; } } else if (cold) k += (1 - k) * damp(4, dt); if (cold) { beam.position.copy(cold.p); beam.target.position.set(cold.p.x + .02, 0, cold.p.z); beam.angle = .17; beam.color.setRGB(.5, .74, 1); } beam.intensity = 110 * k; } else k = 0;
      // The statues do not move. They would like that to be clear.
      for (const h of heads) { let p = h.s.parent; if (p && !p.visible) continue; look.copy(eye); h.s.worldToLocal(look); const want = Math.max(-1.25, Math.min(1.25, Math.atan2(look.x, look.z))); h.turn += (want - h.turn) * damp(.9, dt); h.head.rotation.set(Math.max(-.35, Math.min(.2, -Math.atan2(look.y - 1.6, Math.hypot(look.x, look.z)))), h.turn, 0); }
      for (const q of eyes) { if (!q.e.parent.visible) { q.e.visible = false; continue; } const d = q.e.getWorldPosition(up).distanceTo(eye), on = d < q.max && d > q.min && Math.sin(time * .9 + q.t) > -.6 && (time * 1.3 + q.t) % 3.1 > .16; q.e.visible = on; if (on) q.e.lookAt(eye); }
      if (pool.visible) sunk.sail(dt, time);
    },
  };
}
const potGeo = new THREE.LatheGeometry([[0, 0], [.2, 0], [.34, .3], [.36, .55], [.22, .85], [.16, .95], [.24, 1.05], [.22, 1.06]].map(p => new THREE.Vector2(...p)), 18);

// ---------- The sunken chamber ----------
function buildPool({ T, M, pool, mesh, box, decal, touch, torch, cat, doorway, columnGeo, tablet }) {
  const shore = -9.4, mid = -60.4, still = new THREE.Group(); pool.add(still);
  // Black depth instead of a floor
  for (const m of pool.children) if (m.material === M.floor) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < shore + .3) p.setY(i, -5); p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
  box(2.4, .34, 11, M.stone, shore + 1.2, .17, -60.5, still); box(.14, .1, 11, M.gold, shore + .02, .33, -60.5, still); for (let i = 0; i < 2; i++) box(.5, .2 - i * .1, 2.6, M.stone, shore - .22 - i * .45, .1 - i * .05, mid, still);
  for (const x of [-11.3, -14.5, -17.7]) for (const s of [-1, 1]) mesh(columnGeo, M.column, x, -.3, mid + s * 3.65, still).scale.set(.66, .75, .66);
  for (const [z, s] of [[-65.2, .9], [-64.6, .6], [-56, .75]]) mesh(potGeo, pick([M.gold, M.lapis, M.red]), -7.6, .34, z, still).scale.setScalar(s);
  for (const [x, z, s] of [[-13, -66, 'n'], [-13, -55, 's'], [-19, mid - 2.35, 'w'], [-19, mid + 2.35, 'w'], [-8.3, -55, 's']]) torch(x, 2.7, z, s, 1, pool);
  doorway(-7, -59.6, 'e', 2.2, 3, 'Way back', pool);
  // Her Majesty, three metres tall
  box(2.9, 1, 3.1, M.lapis, -17.3, 0, mid, still); box(3, .1, 3.2, M.gold, -17.3, .5, mid, still); box(2.4, .22, 2.6, M.basalt, -17.3, .64, mid, still);
  const queen = cat(1.8, { stone: true }); queen.position.set(-17.45, .74, mid); queen.rotation.y = Math.PI / 2; pool.add(queen); const { head, torso, tip } = queen.userData; for (const q of [queen, torso, tip]) melt(q, false); { const eyes = queen.userData.eyes; eyes.forEach(e => e.removeFromParent()); melt(head, false); const bright = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 3.4, 2.9) }); eyes.forEach(e => { e.material = bright; head.add(e); }); }
  const glowM = c => new THREE.SpriteMaterial({ map: T.glow, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); for (const s of [-1, 1]) { const h = new THREE.Sprite(glowM(new THREE.Color(.1, .75, .62))); h.position.set(s * .115, .035, .3); h.scale.setScalar(.46); head.add(h); }

  // The boat that carries the sun through the night. The cats do the sailing.
  const boat = new THREE.Group(), L = 2.15, skin = M.wood.clone(); skin.side = THREE.DoubleSide; pool.add(boat);
  const rim = u => .5 + .78 * Math.abs(u) ** 3.4, keel = u => -.12 + 1.26 * Math.abs(u) ** 4.2, wide = u => .56 * Math.max(0, 1 - Math.abs(u) ** 2.7) ** .75 + .035;
  const loft = (nu, nv, f) => { const g = new THREE.BufferGeometry(), p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, q = f(u, j / nv); p.push(...q); uv.push(q[0] * .8, j / nv * 1.3); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  mesh(loft(44, 14, (u, v) => { const a = v * Math.PI, y0 = rim(u), y1 = keel(u); return [u * L, y0 - (y0 - y1) * Math.sin(a) ** .75, Math.cos(a) * wide(u)]; }), skin, 0, 0, 0, boat); mesh(loft(30, 1, (u, v) => [u * L * .8, .4 + .1 * Math.abs(u) ** 3, (v * 2 - 1) * wide(u * .8) * .96]), skin, 0, 0, 0, boat);
  const tube = (pts, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8), m, 0, 0, 0, boat), run = k => Array.from({ length: 23 }, (_, i) => { const u = i / 11 - 1; return [u * L, rim(u) + .01, k * (wide(u) + .012)]; });
  for (const k of [-1, 1]) { tube(run(k), .032, M.gold, 60); tube(run(k).map(([x, y, z]) => [x, y - .11, z * 1.005]), .014, M.red, 60); }
  for (const s of [-1, 1]) { tube([[s * 2.02, 1.02, 0], [s * 2.24, 1.45, 0], [s * 2.3, 1.9, 0], [s * 2.12, 2.2, 0], [s * 1.84, 2.18, 0]], .06, M.gold, 26); const b = mesh(new THREE.ConeGeometry(.17, .3, 14, 1, true), M.gold, s * 1.74, 2.12, 0, boat); b.material = M.gold; b.rotation.z = s * -1.15 + (s > 0 ? Math.PI * 0 : 0); mesh(new THREE.SphereGeometry(.09, 14, 10), M.lapis, s * 1.8, 2.15, 0, boat); for (const y of [1.3, 1.62]) mesh(new THREE.TorusGeometry(.068, .02, 6, 16), M.lapis, s * (y < 1.5 ? 2.17 : 2.275), y, 0, boat).rotation.x = Math.PI / 2; }
  // The shrine, and the sun it carries
  for (const x of [-.42, .42]) for (const z of [-.26, .26]) mesh(new THREE.CylinderGeometry(.028, .036, .62, 10), M.gold, x, .72, z, boat); box(1.04, .1, .74, M.lapis, 0, .46, 0, boat); box(1.02, .07, .7, M.lapis, 0, 1.05, 0, boat); box(1.14, .055, .8, M.gold, 0, 1.11, 0, boat); box(.6, .1, .4, M.gold, 0, 1.18, 0, boat);
  for (const s of [-1, 1]) tube([[s * .12, 1.2, 0], [s * .4, 1.34, 0], [s * .5, 1.68, 0], [s * .38, 2.02, 0]], .036, M.gold, 20);
  const sunM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 2.5, .62) }), sun = new THREE.Mesh(new THREE.SphereGeometry(.31, 32, 24), sunM); sun.position.set(0, 1.6, 0); const halo = new THREE.Sprite(glowM(new THREE.Color(.95, .38, .08))); halo.position.copy(sun.position); halo.scale.setScalar(2.6);
  for (const [z, k] of [[-.62, 1], [.62, -1]]) { const o = new THREE.Group(); o.position.set(-1.35, .95, z); o.rotation.set(k * .22, 0, -.7); boat.add(o); mesh(new THREE.CylinderGeometry(.022, .022, 2, 8), M.wood, 0, 0, 0, o); box(.17, .55, .03, M.red, 0, -1.05, 0, o); }
  const crew = (x, k, r) => { const s = cat(k, { stone: true }); s.position.set(x, .42, 0); s.rotation.y = r; boat.add(s); }; crew(1.2, .3, Math.PI / 2); crew(-1.22, .27, Math.PI / 2);
  boat.position.set(-13.4, .16, mid); boat.rotation.y = Math.PI / 2; melt(boat); for (const o of [...boat.children]) o.isGroup && o.removeFromParent(); boat.add(sun, halo);
  const hit = mesh(new THREE.BoxGeometry(4.4, 2, 1.2), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.1, 0, boat); hit.castShadow = false; touch(hit, 'Fun fact', 'fact').userData.i = 2;
  const card = tablet(FACTS[2]); box(.12, 1.72, 2.24, M.gold, -7.06, 2, -63.2, still); // on the wall by the door, for the way out
  touch(decal(card, 2.1, 1.575, -7.13, 2, -63.2, 'e', pool, { transparent: false, emissive: 0xffffff, emissiveMap: card, emissiveIntensity: .25 }), 'Fun fact', 'fact').userData.i = 2;
  melt(still); pool.traverse(o => { if (o.isMesh && !o.userData.act) o.userData.feet = []; });

  // Black water. Without a true mirror it still finds the flames, the sun and her eyes by following each reflected ray.
  const lights = [[-13, 2.95, -65.6, 0], [-13, 2.95, -55.4, 0], [-18.6, 2.95, mid - 2.35, 0], [-18.6, 2.95, mid + 2.35, 0], [-13.4, 1.76, mid, 1], [-17, 3.75, mid - .2, 2], [-17, 3.75, mid + .2, 2]];
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 11), waterMaterial({ deep: 0x00060a, shallow: 0x01202a, roof: 0x04101e, flame: 0x3a1c0a, wave: .07 }, '', `vec3 c=mix(shallow,deep,smoothstep(0.,1.6,4.8-l.x));float edge=1.;
      float k=mirror>.5?.45:1.;vec3 q=reflect(-v,n);${lights.map(([x, y, z, k]) => `{vec3 d=vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})-w;float s=length(cross(d,q)*vec3(1.,.55,1.));c+=k*${k === 1 ? 'vec3(1.7,.72,.16)*(exp(-s*s*9.)+.16*exp(-s*1.7))' : k ? 'vec3(.1,1.,.85)*exp(-s*s*70.)' : 'vec3(1.5,.6,.16)*(exp(-s*s*12.)+.1*exp(-s*2.))'};}`).join('')}
      if(mirror>.5)c+=texture2D(seen,m.xy/m.w+n.xz*.05).rgb*.5;`)); water.rotation.x = -Math.PI / 2; water.position.set(shore - 4.8, .16, -60.5); pool.add(water);
  // Light thrown back up by the water, crawling over the walls
  const shimmer = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;varying vec2 u;void main(){u=uv;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `uniform float t;varying vec3 w;varying vec2 u;void main(){vec2 p=vec2(w.x+w.z,w.y*.8)*1.9,q=p;float c=0.;for(int i=0;i<3;i++){float k=float(i)+1.;q=p+vec2(cos(t*.5/k-q.x)+sin(t*.4+q.y),sin(t*.45-q.y)+cos(t*.35/k+q.x));c+=1./length(vec2(p.x/(sin(q.x+t*.3)/.09),p.y/(cos(q.y+t*.3)/.09))+1e-3);}c=pow(clamp(c*.11,0.,1.),1.6);gl_FragColor=vec4(vec3(.08,.42,.5)*c*smoothstep(4.4,.2,w.y)*smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*1.5,1.);${OUT}}` });
  for (const [w, x, z, r] of [[11, -18.97, -60.5, Math.PI / 2], [9.6, -14.2, -65.97, 0], [9.6, -14.2, -55.03, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.3), shimmer); m.position.set(x, 2.3, z); m.rotation.y = r; pool.add(m); }
  return { water, boat, queen, sail(dt, time) { boat.position.y = .13 + Math.sin(time * .9) * .03; boat.rotation.set(Math.sin(time * .7) * .025, Math.PI / 2 + .2 + Math.sin(time * .13) * .07, Math.sin(time * .83 + 1) * .022); boat.position.z = mid + Math.sin(time * .11) * .22; halo.material.rotation = time * .03; halo.scale.setScalar(2.6 + Math.sin(time * 1.7) * .08); shimmer.uniforms.t.value = time; } };
}
