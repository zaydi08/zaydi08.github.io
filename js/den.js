// The treasury: math, music and book walls.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, glyph, sign, mural, rnd, pick, INK } from './textures.js';
import { ALBUMS, BOOKS } from './art.js';
import { euler, gasket } from './quotes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), unseen = () => new THREE.MeshBasicMaterial({ visible: false });
const lit = (map, k = .3) => ({ map, transparent: false, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k });
const NORTH = -48.98, SOUTH = -34.62, WEST = -27.98; // the treasury's walls

export function buildDen({ T, M, inside, mesh, box, decal, touch, torch, cat, torches, brazier, quote, carve }) {
  const load = url => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const caption = (t, w, x, y, z, side) => decal(sign(t, { w: 900, h: 150, size: 88, bg: '#2a1709' }), w, w / 6, x, y, z, side, undefined, { transparent: false });
  const framed = (map, w, h, x, y, z, side, label, act, i) => { const along = side === 'w'; box(along ? .1 : w + .22, h + .22, along ? w + .22 : .1, M.gold, x, y, z); const o = decal(map, w, h, x + (along ? .07 : 0), y, z + (side === 'n' ? .07 : side === 's' ? -.07 : 0), side, undefined, lit(map)); touch(o, label, act); o.userData.i = i; return o; };

  // ---------- Math: trophies under two carved figures, with a goal on one side and a hoop on the other ----------
  quote(['We must know. We will know.'], 'David Hilbert', 9.4, 1.22, -17, 4.93, NORTH - .005, 'n');
  const cup = new THREE.LatheGeometry([[0, 0], [.2, 0], [.2, .05], [.06, .1], [.045, .24], [.1, .3], [.22, .44], [.27, .66], [.25, .66], [.2, .46], [0, .34]].map(p => new THREE.Vector2(...p)), 30);
  const bright = M.gold.clone(); bright.emissive.set(0xc47a12); bright.emissiveIntensity = .55;
  for (const [x, art, big, small, n, id] of [[-19.7, euler, 'USAMO', 'Bronze medalist', 1, 'usamo'], [-14.3, gasket, 'AIME', 'Qualified three times', 3, 'aime']]) {
    const w = 2.5, g = new THREE.Group(); g.position.set(x, 0, NORTH + 1.1); inside.add(g); box(w + .2, .16, 1.1, M.stone, 0, .08, 0, g); box(w, .8, .9, M.lapis, 0, .54, 0, g); box(w + .08, .08, .98, M.gold, 0, .97, 0, g);
    const plaque = sign(big, { w: 1000, h: 330, size: 150, color: '#ffd98a', sub: small }); decal(plaque, 2.1, .69, 0, .55, .46, 0, g, { emissive: 0xffffff, emissiveMap: plaque, emissiveIntensity: .7 });
    carve(art(2.5), 2.5, 2.5, x, 3, NORTH - .005, 'n');
    for (let i = 0; i < n; i++) { const c = new THREE.Group(); c.position.set((i - (n - 1) / 2) * .78, 1.01, 0); c.scale.setScalar(n > 1 ? 1.1 : 1.35); g.add(c); mesh(cup, bright, 0, 0, 0, c); for (const k of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.12, .02, 8, 20), bright, k * .28, .5, 0, c); h.scale.y = 1.2; } }
    const h = mesh(new THREE.BoxGeometry(w + .2, 4.3, 1.1), unseen(), 0, 2.15, 0, g); h.castShadow = false; touch(h, big, id);
  }
  const RIM = V(-10.3, 3.05, -48.03), r = .34;
  const board = (() => { const c = canvas(720, 440), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 720, 440); g.lineWidth = 20; g.strokeStyle = INK.red; g.strokeRect(14, 14, 692, 412); g.lineWidth = 12; g.strokeStyle = INK.blue; g.strokeRect(255, 190, 210, 160); g.drawImage(glyph('𓂀', INK.teal), 300, 45, 120, 120); return texture(c, { repeat: false }); })();
  box(1.9, 1.16, .08, M.bronze, RIM.x, 3.62, -48.54); decal(board, 1.86, 1.12, RIM.x, 3.62, -48.49, 'n', undefined, { transparent: false });
  for (const s of [-1, 1]) box(.08, .08, .5, M.bronze, RIM.x + s * .5, 3.62, -48.78);
  mesh(new THREE.TorusGeometry(r, .024, 10, 36), std({ color: 0xd9481f, roughness: .4 }), RIM.x, RIM.y, RIM.z).rotation.x = Math.PI / 2; box(.2, .04, .2, M.bronze, RIM.x, RIM.y, -48.4);
  const net = mesh(new THREE.CylinderGeometry(r, r * .6, .46, 14, 4, true), new THREE.MeshBasicMaterial({ color: 0xe9dcc0, wireframe: true }), RIM.x, RIM.y - .23, RIM.z); net.castShadow = false;
  const zone = (w, h, d, x, y, z, label, act) => { const m = mesh(new THREE.BoxGeometry(w, h, d), unseen(), x, y, z); m.castShadow = false; return touch(m, label, act); };
  zone(2.1, 2, .7, RIM.x, 3.5, -48.3, 'Shoot a hoop', 'hoop');
  const GOAL = V(-24.8, 0, -47.9), gw = 3.6, gh = 2.1, white = std({ color: 0xf2e6cc });
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.06, .06, gh, 14), white, GOAL.x + s * gw / 2, gh / 2, GOAL.z);
  mesh(new THREE.CylinderGeometry(.06, .06, gw + .12, 14), white, GOAL.x, gh, GOAL.z).rotation.z = Math.PI / 2;
  const netM = (() => { const c = canvas(64), g = c.getContext('2d'); g.strokeStyle = '#f4ead4'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); const t = texture(c); t.repeat.set(16, 9); return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }); })();
  const back = mesh(new THREE.PlaneGeometry(gw, 2.32), netM, GOAL.x, gh / 2, GOAL.z - .5); back.rotation.x = .44; back.castShadow = false;
  const keeper = cat(.72); keeper.position.set(GOAL.x, 0, GOAL.z + .12); inside.add(keeper);
  for (const s of [-1, 1]) { const g = mesh(new THREE.SphereGeometry(.17, 16, 12), std({ color: 0xf2b632 }), s * .52, 1.05, .2, keeper); g.scale.set(1, 1.25, .6); const a = mesh(new THREE.CapsuleGeometry(.06, .3, 4, 10), M.basalt, s * .36, .98, .12, keeper); a.rotation.z = s * 1.2; }
  zone(gw, gh, .3, GOAL.x, gh / 2, GOAL.z + .2, 'Take a penalty', 'goal');
  quote([['The price of', .72], 'discipline is always', ['less than the', .72], 'pain of regret'], 'Nido R. Qubein', 4.3, 2.8, GOAL.x, 3.95, NORTH - .005, 'n');
  const phi = 1.618034, ico = []; for (const a of [-1, 1]) for (const b of [-phi, phi]) ico.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  const soccer = std({ map: sphereMap(256, d => { const s = ico.map(v => v.dot(d)).sort((a, b) => b - a); return s[0] > .935 ? [28, 26, 30] : (s[0] - s[1] < .02 && s[0] < .93) ? [120, 112, 100] : [244, 238, 224]; }), roughness: .45 });
  const basket = std({ map: sphereMap(256, d => { const w = .035, l = Math.abs(d.x) < w || Math.abs(d.y) < w || Math.abs(Math.abs(d.z) - .58 - d.y * d.y * .28) < w; return l ? [30, 18, 12] : [214, 104, 36]; }), roughness: .75 });

  // ---------- Music: four albums, each with its record ----------
  const discMap = (() => { const c = canvas(512), g = c.getContext('2d'), q = g.createConicGradient(0, 256, 256); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? '#ffd873' : '#b77a1c'); g.fillStyle = q; g.beginPath(); g.arc(256, 256, 252, 0, 7); g.fill(); g.strokeStyle = '#8d5c1466'; g.lineWidth = 2; for (let i = 96; i < 248; i += 7) { g.beginPath(); g.arc(256, 256, i, 0, 7); g.stroke(); } g.fillStyle = INK.red; g.beginPath(); g.arc(256, 256, 80, 0, 7); g.fill(); g.fillStyle = INK.gold; g.fillRect(250, 186, 12, 40); g.fillStyle = '#20140c'; g.beginPath(); g.arc(256, 256, 12, 0, 7); g.fill(); return texture(c, { repeat: false }); })();
  const discs = ALBUMS.map((A, i) => {
    const z = -41.8 + (1.5 - i) * 3.4;
    const d = decal(discMap, 2, 2, WEST + .05, 3.3, z - .72, 'w', undefined, { roughness: .4, metalness: .2, emissive: 0xffffff, emissiveMap: discMap, emissiveIntensity: .18 });
    framed(load(A.img), 2.1, 2.1, WEST + .1, 3.3, z + .28, 'w', A.title.replace('\n', ' '), A.id);
    const c = canvas(1000, 420), g = c.getContext('2d'); g.fillStyle = '#2a1709'; g.fillRect(0, 0, 1000, 420); g.strokeStyle = INK.gold; g.lineWidth = 10; g.strokeRect(16, 16, 968, 388); g.textAlign = 'center'; g.fillStyle = '#ffd98a'; g.font = '104px Bevan'; g.fillText(A.artist, 500, 150, 920); g.fillStyle = '#fff1d2'; g.font = '600 66px Zilla'; A.title.split('\n').forEach((l, k, a) => g.fillText(l, 500, (a.length > 1 ? 246 : 284) + k * 80, 920));
    decal(texture(c, { repeat: false }), 2.9, 1.22, WEST, 1.35, z, 'w', undefined, { transparent: false });
    return d;
  });

  // ---------- Books: a long shelf with four covers facing out ----------
  const cx = -19, wide = 11.4; box(wide, .16, .75, M.bronze, cx, .3, SOUTH - .38); for (const y of [1.45, 3.85]) box(wide, .1, .62, M.bronze, cx, y, SOUTH - .32); box(wide, 3.6, .06, std({ color: 0x3a2010 }), cx, 2.05, SOUTH - .02);
  for (const s of [-1, 1]) box(.2, 3.8, .78, M.bronze, cx + s * wide / 2, 2, SOUTH - .38);
  const spines = [], colors = [0x7a1f1a, 0x2e5a3a, 0x1b3a78, 0x8a5a1c, 0x4a2a5e, 0x1f4f55, 0xc9a75a, 0x5a2d18].map(c => new THREE.Color(c));
  const row = (x0, x1, y, h) => { for (let x = x0; x < x1 - .1;) { const w = .09 + rnd() * .1, t = h * (.74 + rnd() * .26); spines.push([x + w / 2, y + t / 2, w * .94, t]); x += w; } };
  row(cx - 5.5, cx + 5.5, .38, 1); for (let i = 0; i < 5; i++) row(cx - 5.5 + i * 2.24 + (i ? .05 : 0), cx - 5.5 + i * 2.24 + (i === 4 ? 2 : .42), 1.5, 1.9);
  const shelf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .4), std({ color: 0xffffff }), spines.length), o = new THREE.Object3D();
  spines.forEach(([x, y, w, h], i) => { o.position.set(x, y, SOUTH - .3); o.scale.set(w, h, 1); o.updateMatrix(); shelf.setMatrixAt(i, o.matrix); shelf.setColorAt(i, pick(colors)); }); shelf.receiveShadow = true; inside.add(shelf);
  BOOKS.forEach((B, i) => { const x = cx + 3.36 - i * 2.24, h = 2.2, w = h * B.wide, m = load(B.img); box(w + .03, h + .03, .16, std({ color: 0xe6d3a4 }), x, 2.63, SOUTH - .5); touch(decal(m, w, h, x, 2.63, SOUTH - .59, 's', undefined, lit(m, .42)), B.title, B.id); });
  const banner = (() => { const c = canvas(600, 1000), g = c.getContext('2d'); g.fillStyle = '#1b3a78'; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 0); g.lineTo(600, 840); g.lineTo(300, 1000); g.lineTo(0, 840); g.fill(); g.strokeStyle = '#b07a3c'; g.lineWidth = 22; g.beginPath(); g.moveTo(26, 20); g.lineTo(574, 20); g.lineTo(574, 824); g.lineTo(300, 970); g.lineTo(26, 824); g.closePath(); g.stroke(); g.drawImage(glyph('𓅃', '#c08a4a', '#0c1c40', 512), 75, 210, 450, 500); g.fillStyle = '#e2b77a'; g.textAlign = 'center'; g.font = '78px Bevan'; g.fillText('Ravenclaw', 300, 140); return texture(c, { repeat: false }); })();
  touch(decal(banner, 2.3, 3.83, -26.4, 3, SOUTH, 's', undefined, { emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: .25 }), 'Whose house is this?', 'house'); mesh(new THREE.CylinderGeometry(.045, .045, 2.6, 10), M.gold, -26.4, 4.93, SOUTH - .03).rotation.z = Math.PI / 2;
  quote(['Wit beyond measure', 'is man’s greatest treasure'], 'Ravenclaw', 9.4, 1.5, cx, 4.87, SOUTH + .005, 's');
  quote(['It is our choices,', ['Harry, that show', .9], 'what we truly are,', ['far more than', .72], ['our abilities.', .8]], 'Albus Dumbledore', 4.1, 3.6, -10.45, 3.5, SOUTH + .005, 's');

  // Candles in the air over the books, and a golden ball with wings that will not hold still
  const candle = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .04, .32, 10), std({ color: 0xf3e6c4, emissive: 0x7a4a1a, emissiveIntensity: .5 }), 22); o.scale.set(1, 1, 1);
  for (let i = 0; i < 22; i++) { o.position.set(i % 2 ? -27 + rnd() * 4.5 : -15.4 + rnd() * 6, 5 + rnd() * 1.3, -40.5 + rnd() * 4.4); o.updateMatrix(); candle.setMatrixAt(i, o.matrix); torches.push({ p: o.position.clone().add(V(0, .22, 0)), s: rnd() * 50, k: .22 }); } inside.add(candle);
  const snitch = new THREE.Group(); inside.add(snitch); mesh(new THREE.SphereGeometry(.12, 20, 16), M.gold, 0, 0, 0, snitch);
  const wingG = new THREE.CircleGeometry(.24, 12, 0, Math.PI); wingG.scale(1, .34, 1); const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.x = s * .1; const w = mesh(wingG, std({ color: 0xfff2cf, side: THREE.DoubleSide, emissive: 0x6b5220 }), s * .24, 0, 0, p); w.castShadow = false; snitch.add(p); return p; });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(.42), unseen()); snitch.add(touch(sh, 'Catch it', 'snitch'));

  // Flames between the pictures
  for (const x of [-22.1, -17, -12]) torch(x, 2.7, NORTH - .02, 'n', .8); for (const z of [-48.2, -35.4]) torch(WEST - .02, 4.6, z, 'w', .8);
  for (const z of [-40.1, -43.5]) torch(WEST - .02, 4.75, z, 'w', .6); for (const x of [-13.4, -24.8]) brazier(x, -36.6, .95, inside, 1.3); brazier(-8.9, -45.5);
  return { RIM, r, GOAL, gw, gh, keeper, soccer, basket, snitch, wings, discs, net };
}

function sphereMap(n, f) {
  const c = canvas(n * 2, n), g = c.getContext('2d'), im = g.createImageData(n * 2, n), d = V(0, 0, 0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) { const a = x / n * Math.PI, b = y / n * Math.PI; d.set(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)); const [R, G, B] = f(d), i = (y * n * 2 + x) * 4; im.data[i] = R; im.data[i + 1] = G; im.data[i + 2] = B; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return texture(c, { repeat: false });
}
