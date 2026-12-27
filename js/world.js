// The building: rooms, lights and furniture. Units are metres, -z is deeper into the pyramid.
import * as THREE from '../lib/three.module.min.js';
import { buildDen } from './den.js';
import { buildProjects } from './projects.js';
import { buildFlyover } from './flyover.js';
import { buildWork } from './work.js';
import { buildMore } from './more.js';
import { buildLinks } from './links.js';
import { inscription } from './quotes.js';
import { makeTextures, mural, column, glyph, sign, rnd, pick, INK, GLYPHS, canvas, texture, fbm } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// d: doorways as [side, centre, width, height]. A "0" side is left open (corridor ends).
// far: reaches past the pyramid's slope, so it is only drawn while someone is near it.
export const ROOMS = {
  entry:  { x: [-1.7, 1.7], z: [-16, 3], h: 3.7, open: 'ns' },
  hall:   { x: [-8, 8], z: [-34, -16], h: 8, d: [['s', 0, 3.4, 3.7], ['n', 0, 3, 3.6], ['w', -25, 3, 3.6], ['e', -25, 3, 3.6]], fancy: 1 },
  east:   { x: [8, 13], z: [-26.5, -23.5], h: 3.6, open: 'ew' },
  projects: { x: [13, 33], z: [-31.5, -18.5], h: 7, d: [['w', -25, 3, 3.6], ['n', 28, 3, 3.6], ['s', 28, 3, 3.6], ['e', -25, 3, 3.6]], fancy: 1 },
  flyway: { x: [33, 35], z: [-26.5, -23.5], h: 3.6, open: 'ew', far: 1 },
  sky:    { x: [35, 48], z: [-32, -18], h: 8.6, d: [['w', -25, 3, 3.6]], fancy: 1, far: 1 },
  physway: { x: [26.5, 29.5], z: [-33, -31.5], h: 3.6, open: 'ns' },
  stones: { x: [20, 36], z: [-50, -33], h: 8.5, d: [['s', 28, 3, 3.6]], fancy: 1 },
  wikiway: { x: [26.5, 29.5], z: [-18.5, -17], h: 3.6, open: 'ns' },
  well:   { x: [21, 35], z: [-17, -5], h: 7.2, d: [['n', 28, 3, 3.6]], fancy: 1 },
  west:   { x: [-13, -8], z: [-26.5, -23.5], h: 3.6, open: 'ew' },
  work:   { x: [-26, -13], z: [-31.5, -18.5], h: 6, d: [['e', -25, 3, 3.6], ['w', -25, 3, 3.6]], fancy: 1 },
  north:  { x: [-1.5, 1.5], z: [-40, -34], h: 3.6, open: 'ns', d: [['w', -37.1, 2.4, 3]] },
  side:   { x: [-8, -1.5], z: [-38.3, -35.9], h: 3.2, open: 'ew' },
  treasury: { x: [-28, -8], z: [-49, -34.6], h: 7, d: [['e', -37.1, 2.4, 3]], fancy: 1 },
  tomb:   { x: [-6.5, 6.5], z: [-52, -40], h: 5.6, d: [['s', 0, 3, 3.6], ['e', -46, 2.2, 3]], fancy: 1 },
  crack:  { x: [6.5, 9.5], z: [-47.1, -44.9], h: 3, open: 'ew' },
  secret: { x: [9.5, 19.5], z: [-51, -41], h: 5, d: [['w', -46, 2.2, 3]], fancy: 1 },
};

export function buildWorld(scene) {
  const T = makeTextures();
  const mat = (o, ex) => new THREE.MeshStandardMaterial({ map: o.map, bumpMap: o.bumpMap, bumpScale: 5, roughness: .95, vertexColors: true, ...ex });
  const M = {
    wall: mat(T.wall), floor: mat(T.floor, { roughness: .8 }),
    ceil: mat(T.wall, { color: 0xb89a78 }), stars: new THREE.MeshStandardMaterial({ map: T.stars, roughness: 1, vertexColors: true }),
    frieze: new THREE.MeshStandardMaterial({ map: T.frieze, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
    stone: new THREE.MeshStandardMaterial({ map: T.plain.map, bumpMap: T.plain.bumpMap, bumpScale: 2, roughness: .95 }),
    block: new THREE.MeshStandardMaterial({ map: T.outer.map, bumpMap: T.outer.bumpMap, bumpScale: 3, roughness: .95 }),
    basalt: new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: .32, metalness: .1 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf0ad35, roughness: .32, metalness: .75, emissive: 0x5a3200, emissiveIntensity: .55 }),
    lapis: new THREE.MeshStandardMaterial({ color: 0x1f4f95, roughness: .5 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9c2a1b, roughness: .6 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5d3a1c, roughness: .5, metalness: .6 }),
    column: new THREE.MeshStandardMaterial({ map: T.column, roughness: .95 }),
  };
  const inside = new THREE.Group(), outside = new THREE.Group(), solid = [], torches = [], hits = [];
  scene.add(inside, outside);

  // ---------- Walls, floors and ceilings ----------
  const bufs = {};
  // A subdivided rectangle. The vertex colours darken it toward corners, floor and ceiling.
  function quad(key, o, U, W, w, h, { shade = () => 1, tile = 1, step = .6, off = 0 } = {}) {
    const b = (bufs[key] ??= { p: [], n: [], u: [], c: [], i: [] }), nx = Math.max(1, Math.round(w / step)), ny = Math.max(1, Math.round(h / step));
    const n = U.clone().cross(W), s = b.p.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const a = (i / nx) * w, c = (j / ny) * h, k = shade(a, c);
      b.p.push(o.x + U.x * a + W.x * c, o.y + U.y * a + W.y * c, o.z + U.z * a + W.z * c);
      b.n.push(n.x, n.y, n.z); b.u.push((a + off) * tile, c * tile); b.c.push(k, k, k);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = s + j * (nx + 1) + i; b.i.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1);
    }
  }
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1);
  const soft = d => .42 + .58 * Math.min(1, d / 1.3), far = new THREE.Group(); inside.add(far);
  const raise = r => {
    const [x0, x1] = r.x, [z0, z1] = r.z, w = x1 - x0, d = z1 - z0, open = r.open || '';
    const flat = (a, c, A, C) => soft(Math.min(open.includes('e') ? 9 : Math.min(a, A - a), open.includes('n') ? 9 : Math.min(c, C - c)));
    quad('floor', V(x0, 0, z1), X, nZ, w, d, { shade: (a, c) => flat(a, c, w, d) });
    quad(r.fancy ? 'stars' : 'ceil', V(x0, r.h, z0), X, Z, w, d, { shade: (a, c) => flat(a, c, w, d) });
    const sides = {
      n: [V(x0, 0, z0), X, w, a => a - x0], s: [V(x1, 0, z1), nX, w, a => x1 - a],
      w: [V(x0, 0, z1), nZ, d, a => z1 - a], e: [V(x1, 0, z0), Z, d, a => a - z0],
    };
    for (const [side, [o, U, len, at]] of Object.entries(sides)) {
      if (open.includes(side)) continue;
      const part = (a, b, y0, y1) => b > a && quad('wall', o.clone().addScaledVector(U, a).setY(y0), U, Y, b - a, y1 - y0, {
        off: a + o.x + o.z, shade: (p, q) => soft(open ? 9 : Math.min(p + a, len - p - a)) * soft(q + y0 + .25) * soft(r.h - q - y0 + .25) });
      const doors = (r.d || []).filter(q => q[0] === side).map(q => [at(q[1]) - q[2] / 2, at(q[1]) + q[2] / 2, q[3]]).sort((p, q) => p[0] - q[0]);
      let from = 0; for (const [a, b, top] of doors) { part(from, a, 0, r.h); part(a, b, top, r.h); from = b; }
      part(from, len, 0, r.h);
      if (r.fancy) quad('frieze', o.clone().setY(r.h - 1.35).addScaledVector(U.clone().cross(Y), .012), U, Y, len, 1, { tile: 1, step: 4 });
    }
  };
  const flush = (into = inside) => { for (const [k, b] of Object.entries(bufs)) {
    delete bufs[k];
    const g = new THREE.BufferGeometry();
    if (k === 'frieze') for (let i = 0; i < b.u.length; i += 2) b.u[i] /= 4;
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
    const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; into.add(m); if (k !== 'frieze') solid.push(m);
  } };
  for (const r of Object.values(ROOMS)) if (!r.far) raise(r); flush();
  for (const r of Object.values(ROOMS)) if (r.far) raise(r); flush(far);

  // ---------- Helpers ----------
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = inside) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  function box(w, h, d, m, x, y, z, parent) {
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // texture at true scale
    for (let i = 0; i < 24; i++) u.setXY(i, u.getX(i) * S[i >> 2][0] + x, u.getY(i) * S[i >> 2][1] + y);
    return mesh(g, m, x, y, z, parent);
  }
  const turn = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };
  function decal(map, w, h, x, y, z, side, parent = inside, extra = {}) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, ...extra }));
    o.position.set(x, y, z); o.rotation.y = turn[side] ?? side; o.receiveShadow = true; parent.add(o); return o;
  }
  const touch = (o, label, act) => { o.userData = { label, act }; hits.push(o); return o; };
  function torch(x, y, z, side, k = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn[side] ?? 0; inside.add(g);
    mesh(new THREE.CylinderGeometry(.13, .05, .3, 10), M.bronze, 0, -.1, .3, g);
    const arm = mesh(new THREE.CylinderGeometry(.03, .03, .42, 6), M.bronze, 0, -.24, .14, g); arm.rotation.x = 1.1;
    torches.push({ p: V(0, .22, .32).applyEuler(g.rotation).add(g.position), s: rnd() * 50, k });
  }
  function brazier(x, z, y = 1.1, parent = inside, k = 1.7) {
    mesh(new THREE.CylinderGeometry(.42, .16, .34, 16), M.bronze, x, y - .15, z, parent);
    mesh(new THREE.CylinderGeometry(.07, .2, y - .3, 8), M.bronze, x, (y - .3) / 2, z, parent);
    torches.push({ p: V(x, y + .3, z), s: rnd() * 50, k });
  }

  // Door frames with a winged sun, and a name over each
  const wing = (() => {
    const c = canvas(768, 192), g = c.getContext('2d'); g.translate(384, 100);
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 13 - r * 2; i++) {
      g.save(); g.scale(s, 1); g.translate(44 + i * 24, -30 + r * 26 - i * 1.5); g.rotate(-.5 + i * .02); g.fillStyle = [INK.blue, INK.teal, INK.red][r];
      g.beginPath(); g.ellipse(0, 20, 10, 32, 0, 0, 7); g.fill(); g.strokeStyle = INK.gold; g.lineWidth = 3; g.stroke(); g.restore();
    }
    g.fillStyle = INK.red; g.strokeStyle = INK.gold; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.stroke();
    return texture(c, { repeat: false });
  })();
  function doorway(x, z, side, w, h, name) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn[side]; inside.add(g);
    for (const s of [-1, 1]) box(.45, h + .1, .5, M.stone, s * (w / 2 + .1), h / 2, .05, g);
    box(w + 1.5, .55, .62, M.stone, 0, h + .27, .08, g); box(w + 1.9, .2, .86, M.stone, 0, h + .64, .12, g);
    const d = decal(wing, 3, .75, 0, h + 1.2, .06, 0, g);
    if (name) decal(sign(name, { h: 160, size: 84, bg: '#2a1709' }), Math.min(3.1, w + 1.1), Math.min(3.1, w + 1.1) * .155, 0, h + .27, .4, 0, g, { transparent: false });
    return d;
  }
  doorway(0, -34, 'n', 3, 3.6, 'Burial chamber');
  doorway(-8, -25, 'w', 3, 3.6, 'Work'); doorway(8, -25, 'e', 3, 3.6, 'Projects'); doorway(0, -16, 's', 3.4, 3.7, 'Way out');
  doorway(28, -31.5, 'n', 3, 3.6, 'Physics engine'); doorway(28, -18.5, 's', 3, 3.6, 'WikiPulse');
  doorway(33, -25, 'e', 3, 3.6, 'Flyover'); far.add(doorway(35, -25, 'w', 3, 3.6, 'Way back').parent); doorway(13, -25, 'w', 3, 3.6, 'Way back'); doorway(-13, -25, 'e', 3, 3.6, 'Way back'); doorway(-26, -25, 'w', 3, 3.6, 'All aboard'); doorway(28, -33, 's', 3, 3.6, 'Way back'); doorway(28, -17, 'n', 3, 3.6, 'Way back'); doorway(-8, -37.1, 'e', 2.4, 3, 'Way back');

  // ---------- The cat ----------
  function cat(scale = 1) {
    const g = new THREE.Group(), b = M.basalt;
    const body = mesh(new THREE.LatheGeometry([[0, 0], [.5, 0], [.56, .15], [.52, .4], [.4, .75], [.3, 1.05], [.24, 1.3], [.2, 1.45], [0, 1.5]].map(p => new THREE.Vector2(...p)), 32), b, 0, 0, 0, g);
    body.scale.set(.82, 1, 1);
    const chest = mesh(new THREE.SphereGeometry(.27, 24, 18), b, 0, .95, .16, g); chest.scale.set(1.05, 1.45, 1);
    for (const s of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(.13, .08, 1, 18), b, s * .13, .5, .34, g); leg.rotation.x = -.24;
      const paw = mesh(new THREE.SphereGeometry(.11, 16, 12), b, s * .14, .06, .53, g); paw.scale.set(1, .65, 1.5);
      const hip = mesh(new THREE.SphereGeometry(.3, 20, 16), b, s * .3, .28, .02, g); hip.scale.set(.62, .95, 1.15);
    }
    const tail = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .1, -.45), V(.4, .07, -.42), V(.58, .06, 0), V(.48, .06, .42), V(.3, .07, .56)]), 30, .06, 10), b, 0, 0, 0, g);
    const collar = mesh(new THREE.TorusGeometry(.235, .05, 12, 36), M.gold, 0, 1.3, .03, g); collar.rotation.x = Math.PI / 2 - .2; collar.scale.z = 1.6;
    const head = new THREE.Group(); head.position.set(0, 1.62, .1); g.add(head);
    mesh(new THREE.SphereGeometry(.27, 28, 22), b, 0, 0, 0, head).scale.set(1, .9, .95);
    mesh(new THREE.SphereGeometry(.12, 20, 14), b, 0, -.09, .2, head).scale.set(1.15, .75, 1);
    mesh(new THREE.SphereGeometry(.028, 10, 8), M.gold, 0, -.045, .315, head);
    const eyeM = new THREE.MeshStandardMaterial({ color: 0x0b3f3a, emissive: 0x4ff0d8, emissiveIntensity: 1.6, roughness: .2 }), eyes = [];
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(.12, .32, 4, 1), b, s * .16, .28, -.02, head); ear.rotation.set(-.08, Math.PI / 4, -s * .16); ear.scale.z = .75;
      const e = mesh(new THREE.SphereGeometry(.05, 16, 12), eyeM, s * .115, .035, .222, head); e.scale.set(1.2, .72, .5); e.rotation.set(0, s * .35, s * .3); eyes.push(e);
    }
    const ring = mesh(new THREE.TorusGeometry(.05, .012, 8, 20), M.gold, .225, .22, .02, head);
    g.scale.setScalar(scale); g.userData.head = head; g.userData.eyes = eyes;
    return g;
  }

  // ---------- Hall ----------
  const colGeo = new THREE.LatheGeometry([[.95, 0], [.95, .28], [.7, .32], [.66, .6], [.62, 5.6], [.66, 5.7], [.66, 5.9], [.78, 6.25], [1.05, 6.8], [1.32, 7.15], [1.3, 7.25], [.8, 7.3], [.8, 8]].map(p => new THREE.Vector2(...p)), 28);
  { const p = colGeo.attributes.position, u = colGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, Math.min(1, p.getY(i) / 7.3)); }
  for (const x of [-4.7, 4.7]) for (const z of [-18.6, -21.8, -27.4, -32.4]) mesh(colGeo, M.column, x, 0, z);
  box(2.1, .22, 2.1, M.stone, 0, .11, -25); box(1.6, .5, 1.6, M.stone, 0, .47, -25);
  decal(sign('MANAGEMENT', { w: 512, h: 128, size: 60, color: '#2a1709' }), 1.4, .35, 0, .47, -24.19, 'n');
  const boss = cat(1); boss.position.set(0, .72, -25); inside.add(boss);
  const catHit = touch(mesh(new THREE.BoxGeometry(1.4, 2.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.9, -25), 'Pet the cat', 'cat'); catHit.castShadow = false;
  // Painted walls either side of the north door
  const scribe = (g, w, h) => {
    column(g, 110, 130, 10); column(g, w - 110, 130, 10);
    g.drawImage(glyph('𓀀', INK.red, INK.dark, 512), w / 2 - 300, 330, 430, 430);
    g.fillStyle = INK.dark; g.save(); g.translate(w / 2 + 120, 640); g.fillRect(0, 0, 170, 16); g.rotate(-1.25); g.translate(0, 0); g.restore();
    g.save(); g.translate(w / 2 + 285, 645); g.transform(1, 0, .25, 1, 0, 0); g.fillStyle = INK.dark; g.fillRect(-14, -140, 18, 140); g.restore();
    g.fillStyle = '#58c9bf'; g.beginPath(); g.moveTo(w / 2 + 240, 520); g.lineTo(w / 2 + 268, 630); g.lineTo(w / 2 + 150, 626); g.fill();
    g.fillStyle = INK.teal; g.fillRect(w / 2 + 90, 662, 230, 22); g.fillRect(w / 2 + 110, 684, 18, 110); g.fillRect(w / 2 + 286, 684, 18, 110);
    for (let i = 0; i < 5; i++) g.drawImage(glyph(['𓆣', '𓃠', '𓂀', '𓏏', '𓈖'][i], pick([INK.blue, INK.teal, INK.gold])), 185 + i * 128, 130, 130, 130);
    g.fillStyle = INK.dark; g.font = '52px Bevan'; g.textAlign = 'center'; g.fillText('What I’m into', w / 2, 890);
  };
  const judge = (g, w, h) => {
    column(g, 110, 130, 10); column(g, w - 110, 130, 10);
    g.drawImage(glyph('𓁢', INK.blue, INK.dark, 512), 190, 300, 400, 480); g.drawImage(glyph('𓁟', INK.teal, INK.dark, 512), w - 570, 300, 400, 480);
    g.drawImage(glyph('𓋹', INK.gold, INK.dark, 300), w / 2 - 105, 440, 210, 260);
    for (let i = 0; i < 5; i++) g.drawImage(glyph(['𓅃', '𓆏', '𓇳', '𓊝', '𓆓'][i], pick([INK.red, INK.blue, INK.gold])), 185 + i * 128, 130, 130, 130);
    g.fillStyle = INK.dark; g.font = '52px Bevan'; g.textAlign = 'center'; g.fillText('Say hello', w / 2, 890);
  };
  touch(decal(mural(1000, 1000, scribe), 3.5, 3.5, -5, 2.5, -33.97, 'n'), 'Go and see what I’m into', 'goto').userData.i = 'treasury';
  touch(decal(mural(1000, 1000, judge), 3.5, 3.5, 5, 2.5, -33.97, 'n'), 'Go and say hello', 'goto').userData.i = 'burial';
  for (const [x, s, z] of [[-7.97, 'w', -20.2], [7.97, 'e', -20.2], [7.97, 'e', -30]]) decal(mural(1400, 1000, (g, w) => {
    for (let i = 0; i < 3; i++) g.drawImage(glyph(pick([...'𓅃𓁢𓁟𓃠𓃭𓊝𓀁']), pick([INK.red, INK.blue, INK.teal, INK.gold]), INK.dark, 512), 110 + i * 400, 330, 390, 480);
    for (let i = 0; i < 11; i++) { g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal])), 80 + i * 114, 90, 104, 104); g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal])), 80 + i * 114, 200, 104, 104); }
  }), 5, 3.6, x, 2.6, z, s);
  // The scribe's desk
  { const g = new THREE.Group(); g.position.set(2.75, 0, -21.4); g.rotation.y = -.45; inside.add(g);
    box(1.5, .1, .8, M.stone, 0, .9, 0, g); for (const s of [-1, 1]) box(.14, .86, .66, M.stone, s * .6, .43, 0, g);
    const page = mesh(new THREE.PlaneGeometry(1.05, .6), new THREE.MeshStandardMaterial({ map: sign('𓊃𓄿𓇌𓂧', { w: 1024, h: 560, size: 210, font: 'Glyphs', color: '#2a1709', bg: '#e6c988' }), roughness: 1 }), 0, .97, .02, g); page.rotation.x = -Math.PI / 2 + .12;
    const pot = mesh(new THREE.CylinderGeometry(.07, .09, .16, 14), M.lapis, .62, 1.03, -.2, g);
    const reed = mesh(new THREE.CylinderGeometry(.008, .012, .4, 6), M.gold, .64, 1.2, -.2, g); reed.rotation.z = -.4;
    const hit = mesh(new THREE.BoxGeometry(1.6, .5, 1), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.05, 0, g); hit.castShadow = false; touch(hit, 'Write your name in hieroglyphs', 'write'); }

  // ---------- Corridor ----------
  // Cuts a quote into a wall
  const quote = (lines, by, w, h, x, y, z, side) => carve(inscription(lines, by, w, h), w, h, x, y, z, side);
  function carve(material, w, h, x, y, z, side) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.position.set(x, y, z); m.rotation.y = turn[side]; m.receiveShadow = true; inside.add(m); return m; }
  quote(['Carpe diem'], '', 8, 1.36, 0, 5.94, -33.985, 'n');
  // Split in two, so the stone pyramid stands between the halves
  quote(['What I cannot', ['create,', .6]], '', 4.5, 1.5, 24.1, 6.25, -49.985, 'n'); quote([['I do not', .66], 'understand.'], '', 4.5, 1.5, 31.9, 6.25, -49.985, 'n'); quote(['Richard Feynman'], '', 2.9, .38, 32.6, 5.24, -49.985, 'n');
  const notice = decal(sign('CURSE NOTICE', { w: 900, h: 420, size: 86, bg: '#e6c988', color: '#9c2a1b', sub: 'Waived for recruiters and cats' }), 1.9, .89, -1.68, 1.9, -7, 'w');
  for (const s of [-1, 1]) decal(mural(1400, 700, (g, w) => { for (let i = 0; i < 4; i++) g.drawImage(glyph(pick([...'𓀀𓀁𓅃𓃠𓊝𓁢']), pick([INK.red, INK.blue, INK.teal]), INK.dark, 512), 100 + i * 300, 130, 300, 420); }), 5, 2.5, s * 1.68, 1.95, -12.5, s < 0 ? 'w' : 'e');

  // ---------- The well (WikiPulse) ----------
  const well = V(28, 0, -10.4);
  mesh(new THREE.TorusGeometry(2.7, .32, 10, 48), M.stone, well.x, .28, well.z).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(3, 3.12, .5, 48, 1, true), M.stone, well.x, .25, well.z);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.62, 48), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, heat: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,heat;varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x);
      float w=sin(r*9.-t*2.2+sin(a*3.+t*.4))*.5+.5;float s=sin(a*2.+r*2.6-t*.7)*.5+.5;
      vec3 c=mix(vec3(.0,.12,.16),vec3(.05,.62,.6),s*.45+w*.22);c+=vec3(.5,1.,.9)*pow(w,10.)*.3+exp(-r*1.3)*vec3(.3,.9,.8);
      c=mix(c,c.brg*1.5+vec3(.5,.2,0.),heat);gl_FragColor=vec4(c*smoothstep(2.62,2.3,r)+.02,1.);}` }));
  water.rotation.x = -Math.PI / 2; water.position.set(well.x, .42, well.z); inside.add(water);
  const poster = (url, w, h, x, y, z, side, label, act, name) => {
    const t = url.isTexture ? url : new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn[side]; inside.add(g);
    box(w + .3, h + .3, .14, M.gold, 0, 0, .05, g);
    const pic = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .55, roughness: .6 }), 0, 0, .13, g); pic.castShadow = false;
    return touch(pic, label, act);
  };
  poster('img/wikipulse.jpg', 3.9, 2.6, 34.98, 2.9, -7.6, 'e', 'Read about WikiPulse', 'wiki-pulse');
  poster('img/article.jpg', 3.9, 2.6, 21.02, 2.9, -7.6, 'w', 'Read about WikiPulse', 'wiki-pulse');

  // ---------- Falling stones (physics) ----------
  poster('img/sandbox.jpg', 4.2, 2.5, 20.02, 3.6, -42.6, 'w', 'Read about the physics engine', 'physics-engine');
  decal(mural(1800, 900, (g, w) => {
    for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) { g.fillStyle = pick([INK.gold, '#d19a4a', '#c98a3a']); g.fillRect(w / 2 - (5 - r) * 55 + i * 110, 640 - r * 110, 104, 104); g.strokeStyle = INK.dark; g.lineWidth = 5; g.strokeRect(w / 2 - (5 - r) * 55 + i * 110, 640 - r * 110, 104, 104); }
    g.drawImage(glyph('𓀙', INK.red, INK.dark, 512), 150, 330, 400, 430); g.drawImage(glyph('𓀛', INK.red, INK.dark, 512), w - 540, 330, 400, 430);
    g.fillStyle = INK.dark; g.font = '44px Bevan'; g.textAlign = 'center'; g.fillText('Please do touch the exhibits', w / 2, 826);
  }), 7.6, 3.8, 28, 3.05, -49.97, 'n');

  // ---------- Burial chamber ----------
  box(3, .35, 4.6, M.stone, 0, .17, -47.4); box(2, 1.15, 3.7, M.lapis, 0, .92, -47.4);
  for (const y of [.5, 1.38]) box(2.06, .12, 3.76, M.gold, 0, y, -47.4);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) decal(texture(glyph(pick([...'𓋹𓂀𓆣𓅃𓃠']), INK.gold), { repeat: false }), .6, .6, s * 1.012, .95, -45.9 - i * .74, s > 0 ? -turn.e : turn.e);
  decal(texture(glyph('𓂀', INK.gold), { repeat: false }), 1, 1, 0, .95, -45.53, 'n');
  const lid = new THREE.Group(); lid.position.set(0, 1.45, -47.4); inside.add(lid);
  { const face = M.gold; box(2.06, .16, 3.76, M.lapis, 0, .08, 0, lid);
    const torso = mesh(new THREE.CapsuleGeometry(.6, 1.7, 8, 24), M.gold, 0, .22, -.1, lid); torso.rotation.x = Math.PI / 2; torso.scale.set(1.05, 1, .4);
    for (let i = 0; i < 6; i++) { const s = mesh(new THREE.TorusGeometry(.6, .045, 8, 28, Math.PI), i % 2 ? M.red : M.lapis, 0, .22, -.45 + i * .32, lid); s.scale.set(1.08, .43, 1); }
    const nemes = mesh(new THREE.SphereGeometry(.56, 24, 16), M.lapis, 0, .42, -1.2, lid); nemes.scale.set(1.2, .8, .8);
    const f = mesh(new THREE.SphereGeometry(.36, 24, 18), M.gold, 0, .74, -1.08, lid); f.scale.set(.85, .72, 1);
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.055, 12, 8), M.basalt, s * .12, .95, -.98, lid); e.scale.set(1.4, .5, .7); }
    const beard = mesh(new THREE.CylinderGeometry(.05, .08, .4, 10), M.lapis, 0, .7, -.68, lid); beard.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(.1, .75, 6, 12), M.gold, 0, .45, -.35, lid); a.rotation.set(Math.PI / 2, 0, s * .8); }
  }
  const lidHit = touch(mesh(new THREE.BoxGeometry(2.4, 2.3, 4), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.3, -47.4), 'Open the sarcophagus', 'contact'); lidHit.castShadow = false;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.6), new THREE.MeshBasicMaterial({ color: 0xffca5c, map: T.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); inner.rotation.x = -Math.PI / 2; inner.position.set(0, 1.47, -47.4); inside.add(inner);
  // Sealed doors for whatever comes next
  for (const z of [-43.4, -49]) {
    const g = new THREE.Group(); g.position.set(-6.5, 0, z); g.rotation.y = turn.w; inside.add(g);
    box(2, 2.9, .3, M.stone, 0, 1.45, .02, g); box(2.4, .3, .5, M.stone, 0, 3.05, .08, g);
    decal(texture(glyph('𓆣', INK.gold), { repeat: false }), .8, .8, 0, 1.9, .18, 0, g);
    decal(sign('Next project\nstill underground', { w: 700, h: 260, size: 72, color: '#2a1709' }), 1.7, .63, 0, .95, .18, 0, g);
  }
  // Treasure
  const potGeo = new THREE.LatheGeometry([[0, 0], [.2, 0], [.34, .3], [.36, .55], [.22, .85], [.16, .95], [.24, 1.05], [.22, 1.06]].map(p => new THREE.Vector2(...p)), 24);
  [[-3.6, -50.8, 1.2, 'gold'], [-2.7, -51.2, .9, 'lapis'], [3, -51, 1.3, 'red'], [3.9, -50.6, 1, 'gold'], [5.4, -49.6, .85, 'lapis'], [-5.3, -46.3, .9, 'red']].forEach(([x, z, s, m]) => mesh(potGeo, M[m], x, 0, z).scale.setScalar(s));
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .09, .022, 12), M.gold, 420), o = new THREE.Object3D();
  for (let i = 0; i < 420; i++) { const L = i % 2, a = rnd() * 7, r = rnd() ** .7 * 1.25; o.position.set((L ? 4.6 : -4.4) + Math.cos(a) * r, Math.max(.02, (1.2 - r) * .55 * rnd() + .03), -50.4 + Math.sin(a) * r * .8); o.rotation.set(rnd() * 1.2 - .6, rnd() * 3, rnd() * 1.2 - .6); o.updateMatrix(); coins.setMatrixAt(i, o.matrix); }
  inside.add(coins);
  const guard = cat(.62); guard.position.set(4.9, 0, -42); guard.rotation.y = -2.4; inside.add(guard);
  decal(mural(1800, 900, (g, w) => {
    g.drawImage(glyph('𓊝', INK.teal, INK.dark, 700), w / 2 - 330, 170, 660, 600);
    [...'𓁢𓅃'].forEach((c, i) => g.drawImage(glyph(c, [INK.blue, INK.red][i], INK.dark, 512), i ? w - 520 : 130, 250, 400, 480));
    for (let i = 0; i < 12; i++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue])), 110 + i * 132, 80, 110, 110);
  }), 6.4, 3.1, 0, 2.5, -51.97, 'n');
  // The slab that hides the last room
  const slab = new THREE.Group(); slab.position.set(6.55, 0, -46); slab.rotation.y = turn.e; inside.add(slab);
  box(2.3, 3.05, .3, M.stone, 0, 1.52, 0, slab);
  for (let i = 0; i < 3; i++) { const r = mesh(new THREE.TorusGeometry(.2, .035, 8, 24), M.bronze, -.6 + i * .6, 1.7, .16, slab); r.name = 'socket' + i; }
  decal(sign('Three scarabs open me', { w: 900, h: 130, size: 70, color: '#2a1709' }), 1.9, .27, 0, 1.2, .16, 0, slab);
  touch(slab.children[0], 'Try the sealed slab', 'slab');

  // ---------- The secret ----------
  const dj = new THREE.Group(); dj.position.set(16, 0, -46); dj.rotation.y = -Math.PI / 2; inside.add(dj);
  const wrap = (() => { const c = canvas(256), g = c.getContext('2d'); g.fillStyle = '#e3d3a8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { g.strokeStyle = pick(['#a98f5c', '#c5b07c', '#8d7446']); g.lineWidth = 2 + rnd() * 3; g.beginPath(); const y = i * 10; g.moveTo(0, y); g.lineTo(256, y + (rnd() - .5) * 34); g.stroke(); } const t = texture(c); t.repeat.set(1, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); })();
  const part = {};
  part.body = new THREE.Group(); part.body.position.y = .95; dj.add(part.body);
  mesh(new THREE.CapsuleGeometry(.3, .55, 8, 20), wrap, 0, .38, 0, part.body);
  part.head = new THREE.Group(); part.head.position.y = 1.1; part.body.add(part.head); mesh(new THREE.SphereGeometry(.26, 22, 18), wrap, 0, .08, 0, part.head).scale.y = 1.12;
  for (const s of [-1, 1]) { box(.19, .12, .06, M.basalt, s * .115, .12, .24, part.head); }
  box(.08, .03, .05, M.basalt, 0, .15, .26, part.head);
  for (const [n, s] of [['l', -1], ['r', 1]]) {
    const a = (part['arm' + n] = new THREE.Group()); a.position.set(s * .34, .72, 0); part.body.add(a); mesh(new THREE.CapsuleGeometry(.09, .62, 6, 12), wrap, 0, -.34, 0, a);
    const l = (part['leg' + n] = new THREE.Group()); l.position.set(s * .15, .95, 0); dj.add(l); mesh(new THREE.CapsuleGeometry(.12, .7, 6, 12), wrap, 0, -.46, 0, l);
  }
  const strip = mesh(new THREE.PlaneGeometry(.09, .8), wrap, -.3, .1, -.2, part.body); strip.material.side = THREE.DoubleSide;
  box(2.4, 1, .7, M.lapis, 0, .5, .95, dj); box(2.5, .1, .8, M.gold, 0, 1.03, .95, dj);
  part.decks = [-.65, .65].map(x => { const d = mesh(new THREE.CylinderGeometry(.33, .33, .04, 28), M.basalt, x, 1.1, .95, dj); box(.1, .05, .1, M.red, .2, .02, 0, d); return d; });
  decal(texture(glyph('𓃠', INK.gold), { repeat: false }), .8, .8, 0, .5, 1.31, 0, dj);
  touch(mesh(new THREE.BoxGeometry(2.6, 2.6, 2), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.3, .4, dj), 'Fun fact', 'fact').castShadow = false;
  const ball = mesh(new THREE.IcosahedronGeometry(.5, 3), new THREE.MeshStandardMaterial({ color: 0xffe2a0, metalness: 1, roughness: .15, flatShading: true, emissive: 0x6b4a10 }), 15, 3.55, -46);
  const spotGeo = new THREE.PlaneGeometry(.42, .42), spots = new THREE.InstancedMesh(spotGeo, new THREE.MeshBasicMaterial({ map: T.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 90); inside.add(spots);
  spots.frustumCulled = false;
  for (let i = 0; i < 90; i++) spots.setColorAt(i, new THREE.Color(pick([0xff5a3c, 0x3cd8c8, 0xffc23c, 0x4f86ff])));

  // ---------- Hidden scarabs ----------
  const scarabs = [[-5, .3, -31, .5], [33.9, .25, -6.1, -2.4], [28, .22, -41.5, -.03]].map(([x, y, z, r], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r; inside.add(g);
    mesh(new THREE.SphereGeometry(.2, 22, 16), M.gold, 0, 0, 0, g).scale.set(.85, .6, 1.15); mesh(new THREE.SphereGeometry(.11, 16, 12), M.lapis, 0, 0, .24, g).scale.set(1.2, .7, .8);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CapsuleGeometry(.018, .16, 4, 8), M.gold, s * .2, -.06, .14 - k * .14, g); l.rotation.z = s * 1.1; l.rotation.y = s * (k - 1) * .5; }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffb84a, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.3); g.add(halo);
    const hit = touch(new THREE.Mesh(new THREE.SphereGeometry(.42), new THREE.MeshBasicMaterial({ visible: false })), 'Take the scarab', 'scarab'); hit.userData.i = i; g.add(hit);
    return g;
  });

  const den = buildDen({ T, M, inside, mesh, box, decal, touch, torch, cat, torches, brazier, quote, carve }), projects = buildProjects({ T, M, inside, mesh, box, decal, touch, torch, cat, brazier, poster }), fly = buildFlyover({ M, far, mesh, box, decal, touch, torch, cat });

  // ---------- Invisible ink, revealed by the visitor's torch ----------
  const ink = { torch: { value: V(0, -50, 0) } };
  function secretInk(text, w, x, y, z, side) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5,
      uniforms: { map: { value: sign(text, { size: 84, color: '#fff' }) }, torch: ink.torch },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 torch;varying vec2 u;varying vec3 w;void main(){float k=smoothstep(1.7,.3,distance(w,torch));gl_FragColor=vec4(vec3(.25,1.,.85)*k*1.6,texture2D(map,u).a*k);}' }));
    o.position.set(x, y, z); o.rotation.y = turn[side]; inside.add(o);
  }
  secretInk('The cat was here first', 3, 7.95, 5.4, -30, 'e');
  secretInk('It does not do to dwell on bugs', 3.4, -14.3, 4.9, -48.55, 'n');
  secretInk('Bots do not count as people', 3.4, 23.3, 1.3, -5.03, 's');
  secretInk('Look under the pyramid', 3.4, 28, 6.4, -49.94, 'n');
  secretInk('He is still in there', 2.6, 0, 4.4, -51.93, 'n');

  // ---------- Torches ----------
  for (const z of [-3, -9.6]) torch(1.7, 2.3, z, 'e'); torch(-1.7, 2.3, -4.4, 'w');
  for (const s of [-1, 1]) { const w = s < 0 ? 'w' : 'e'; torch(s * 8, 2.8, -22.6, w); torch(s * 8, 2.8, -27.4, w); torch(s * 2.35, 2.7, -34, 'n'); torch(s * 10.5, 2.4, -26.5, 'n');
    torch(s * 1.5, 2.3, s < 0 ? -39.3 : -37, w); torch(s * 4, 2.4, -52, 'n'); }
  for (const x of [14.3]) for (const z of [-30.2, -19.8]) brazier(x, z); for (const x of [18.6, 31.6]) { torch(x, 3, -31.5, 'n'); torch(x, 3, -18.5, 's'); } for (const z of [-27.25, -22.75]) torch(33, 2.7, z, 'e', .5);
  for (const x of [23.7, 32.3]) brazier(x, -34.4); for (const x of [22.8, 33.2]) torch(x, 3.2, -50, 'n'); for (const z of [-38.4, -47]) { torch(20, 3, z, 'w'); torch(36, 3, z, 'e'); }
  for (const x of [22.3, 33.7]) brazier(x, -15.9); for (const x of [23.7, 32.3]) torch(x, 3.3, -5, 's'); torch(21, 3, -11.4, 'w'); torch(35, 3, -11.4, 'e');
  torch(-6.5, 2.5, -46.2, 'w'); torch(9.5, 3, -49, 'w'); torch(9.5, 3, -43, 'w');

  const more = buildMore({ T, M, inside, outside, mesh, box, decal, touch, torch, brazier, cat, carve }), work = buildWork({ T, M, scene, inside, mesh, box, decal, touch, torch, torches, brazier, cat, solid }); flush();
  outdoors({ T, M, outside, mesh, box, cat, torches, decal, solid });

  // ---------- Fire ----------
  const fireG = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); fireG.index = p.index; fireG.setAttribute('position', p.attributes.position); fireG.setAttribute('uv', p.attributes.uv); }
  fireG.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(torches.flatMap(t => [t.p.x, t.p.y, t.p.z, t.k])), 4)); fireG.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(torches.map(t => t.s)), 1)); fireG.instanceCount = torches.length;
  const fire = new THREE.Mesh(fireG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute vec4 at;attribute float sd;varying vec2 u;varying float s;void main(){u=uv;s=sd;vec4 c=viewMatrix*vec4(at.xyz,1.);float cd=step(at.w,.3);c.xy+=position.xy*vec2(1.5,1.9)*(at.w<.3?.32:mix(.8,1.25,step(1.2,at.w)))+vec2(0.,.12*(1.-cd));gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float t;varying vec2 u;varying float s;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=(u-.5)*vec2(1.5,1.9);float halo=exp(-dot(p,p)*7.)*.34;p.y+=.28;float y=clamp(p.y/.8,0.,1.);
        p.x+=(n(vec2(p.x*4.+s,p.y*4.-t*3.5+s))-.5)*.34*y;float w=.17*sqrt(max(0.,1.-y))*smoothstep(-.12,.12,p.y)+.001;
        float f=smoothstep(1.,.1,abs(p.x)/w)*smoothstep(1.,.55,y+n(vec2(s,t*4.))*.3)*step(-.12,p.y);
        vec3 c=mix(vec3(1.,.28,.04),vec3(1.,.82,.4),f);gl_FragColor=vec4(c*f*1.7+vec3(1.,.45,.12)*halo,1.);}` }));
  fire.frustumCulled = false; scene.add(fire);

  const links = buildLinks({ T, M, inside, touch });
  return { ...more, links, work, den, projects, fly, far, T, M, inside, outside, solid, torches, hits, boss, guard, water, well, lid, inner, slab, dj, part, ball, spots, scarabs, ink, fire, sky: outside.userData.sky, crown: outside.userData.crown };
}

// ---------- Dusk in the desert ----------
function outdoors({ T, M, outside, mesh, box, cat, torches, decal, solid }) {
  const add = (g, m, x, y, z) => mesh(g, m, x, y, z, outside);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,45.1)))*43758.5);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);float side=dot(normalize(n.xz+1e-4),normalize(vec2(-.85,-.3)))*.5+.5;
        vec3 low=mix(vec3(.80,.36,.24),vec3(.95,.46,.17),side),mid=mix(vec3(.10,.27,.36),vec3(.52,.30,.26),side*side),top=vec3(.02,.11,.17);
        vec3 c=mix(low,mid,smoothstep(0.,.24,y));c=mix(c,top,smoothstep(.14,.62,y));
        float sd=max(dot(n,normalize(vec3(-.85,.07,-.3))),0.);c+=vec3(1.,.38,.12)*pow(sd,16.)*.5+vec3(1.,.8,.5)*smoothstep(.9988,.9992,sd)*2.;
        vec3 q=floor(n*330.);float s=h(q);c+=step(.9975,s)*smoothstep(.22,.6,y)*(.55+.45*sin(t*2.+s*9000.));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  outside.add(sky); outside.userData.sky = sky;

  const sand = new THREE.PlaneGeometry(520, 520, 150, 150); sand.rotateX(-Math.PI / 2);
  const p = sand.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), path = Math.min(1, Math.max(0, (Math.abs(x) - 9) / 30)), far = Math.min(1, Math.hypot(x, z) / 160);
    const h = Math.sin(x * .045 + Math.sin(z * .03) * 1.7) * Math.cos(z * .036 + x * .012) * 5 + fbm(x / 520 + .5, z / 520 + .5, 9) * 6;
    p.setY(i, -.06 + path * h * (.25 + far) - path * 1.2);
  }
  sand.computeVertexNormals();
  const rip = canvas(256), rg = rip.getContext('2d'), im = rg.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const u = (i % 256) / 256, v = ((i / 256) | 0) / 256, k = (Math.sin((v * 9 + (fbm(u, v, 4) - .5) * 1.3) * Math.PI * 2) * .5 + .5) * 200 + fbm(u, v, 30) * 55; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255; }
  rg.putImageData(im, 0, 0); const rt = texture(rip, { color: false }); rt.repeat.set(130, 130);
  add(sand, new THREE.MeshStandardMaterial({ color: 0xe0a765, bumpMap: rt, bumpScale: 3, roughness: 1 }), 0, 0, 0);

  // The pyramid, block by block
  const H = 1.5, IN = 1.19, HALF = 44, CZ = 1.8 - HALF, list = [];
  for (let k = 0; k < 36; k++) {
    const half = HALF - k * IN, y = k * H + H / 2;
    for (const face of [0, 1, 2]) for (let a = -half; a < half - .4;) {
      const w = Math.min(half - a, 1.9 + rnd() * 1.6), c = a + w / 2, j = rnd() * .22; a += w;
      if (face === 0 && Math.abs(c) < 1.9 + w / 2 && k < 3) continue;
      list.push(face === 0 ? [c, y, CZ + half - 1.3 - j, w, 2.6, 0] : [(face === 1 ? -1 : 1) * (half - 1.3 - j), y, CZ - c, w, 2.6, Math.PI / 2]);
    }
  }
  const im2 = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.block, list.length), o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach(([x, y, z, w, d, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(w - .03, H - .02, d); o.updateMatrix(); im2.setMatrixAt(i, o.matrix); im2.setColorAt(i, col.setHSL(.085 + rnd() * .015, .3, .72 + rnd() * .25)); });
  im2.castShadow = im2.receiveShadow = true; outside.add(im2);
  const core = add(new THREE.ConeGeometry(HALF * 1.36, 53, 4), new THREE.MeshStandardMaterial({ color: 0x54381f, roughness: 1 }), 0, 25, CZ - 1.5); core.rotation.y = Math.PI / 4; core.visible = false;
  const crown = add(new THREE.ConeGeometry(2.4, 2.6, 4), M.gold.clone(), 0, 36 * H + 1.2, CZ); crown.rotation.y = Math.PI / 4; crown.material.emissiveIntensity = 1.4; outside.userData.crown = crown;

  // Gatehouse
  for (const s of [-1, 1]) {
    const py = add(new THREE.CylinderGeometry(1.75, 2.35, 8, 4, 1), M.wallOut ??= new THREE.MeshStandardMaterial({ map: T.wall.map.clone(), bumpMap: T.wall.bumpMap, bumpScale: 5, roughness: .95, flatShading: true }), s * 3.95, 4, 3.2); py.rotation.y = Math.PI / 4; py.scale.z = .9;
    box(3.1, .5, 2.9, M.stone, s * 3.95, 8.2, 3.2, outside);
    decal(mural(500, 1000, (g, w) => { g.drawImage(glyph(s < 0 ? '𓁢' : '𓅃', s < 0 ? INK.blue : INK.red, INK.dark, 512), 50, 300, 400, 560); for (let i = 0; i < 3; i++) g.drawImage(glyph(pick(GLYPHS), INK.teal), 70 + i * 120, 90, 120, 120); }), 1.9, 3.8, s * 3.95, 3.5, 4.86, 0, outside).rotation.x = -.05;
    const c = cat(1.5); c.position.set(s * 4.4, .9, 9.5); c.rotation.y = -s * .35; outside.add(c); box(1.9, .9, 2.3, M.stone, s * 4.4, .45, 9.5, outside);
    for (const z of [6.4, 15]) { mesh(new THREE.CylinderGeometry(.42, .16, .34, 16), M.bronze, s * 2.7, .95, z, outside); mesh(new THREE.CylinderGeometry(.07, .2, .8, 8), M.bronze, s * 2.7, .4, z, outside); torches.push({ p: V(s * 2.7, 1.4, z), s: rnd() * 50, k: 1.9, out: 1 }); }
  }
  box(4.8, 1.5, 2.2, M.stone, 0, 4.6, 2.9, outside); box(5.4, .4, 2.8, M.stone, 0, 5.5, 3, outside);
  decal(sign('ZAYD IBRAHIM', { h: 220, size: 118, color: '#2a1709' }), 4.3, .92, 0, 4.6, 4.02, 0, outside);
  for (let i = 0; i < 26; i++) for (const s of [-1, 0, 1]) box(1.05, .14, 1.35, M.stone, s * 1.1 + (rnd() - .5) * .06, -.04 + rnd() * .04, 4.6 + i * 1.42, outside).rotation.y = (rnd() - .5) * .04;

  // Neighbours, palms and parking
  for (const [x, z, s] of [[-150, -170, 42], [-205, -130, 26], [150, -190, 34]]) { const n = add(new THREE.ConeGeometry(s, s * .9, 4), new THREE.MeshStandardMaterial({ color: 0xc99257, roughness: 1 }), x, s * .4, z); n.rotation.y = Math.PI / 4; n.castShadow = false; }
  const leafM = new THREE.MeshStandardMaterial({ color: 0x48702f, roughness: .9, side: THREE.DoubleSide }), leaf = new THREE.PlaneGeometry(.55, 3.4, 2, 8); leaf.translate(0, 1.7, 0);
  { const q = leaf.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = y / 3.4; q.setX(i, q.getX(i) * Math.sin(Math.PI * (k * .92 + .06)) * 1.3); q.setZ(i, -(k ** 2) * 1.9 * -1 + Math.abs(q.getX(i)) * -.5); q.setY(i, y * (1 - k * .25)); } leaf.computeVertexNormals(); }
  for (const [x, z, h] of [[-13, 12, 6.4], [-15.4, 9.5, 5], [14.5, 14, 7], [17.5, 9, 5.4], [-20, 24, 6]]) {
    const g = new THREE.Group(); g.position.set(x, -.5, z); g.rotation.y = rnd() * 6; outside.add(g);
    mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(.2, h * .6, 0), V(1, h, 0)), 14, .19, 8), M.bronze, 0, 0, 0, g);
    for (let i = 0; i < 13; i++) { const l = mesh(leaf, leafM, 1, h, 0, g); l.rotation.set(1.15 + rnd() * .55, i * .485, 0, 'YXZ'); }
  }
  box(.12, 1.9, .12, M.bronze, 7.6, .9, 13, outside); const sg = new THREE.Group(); sg.position.set(7.6, 1.75, 13.08); sg.rotation.y = -.25; outside.add(sg);
  box(2.1, .85, .07, new THREE.MeshStandardMaterial({ color: 0xe6c988, roughness: 1 }), 0, 0, 0, sg);
  decal(sign('Camel parking', { w: 800, h: 300, size: 100, color: '#2a1709', sub: '2 hour limit' }), 2, .75, 0, 0, .045, 0, sg);

  const sun = new THREE.DirectionalLight(0xffb066, 3.4); sun.position.set(-60, 34, 46); sun.target.position.set(0, 8, -8); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 60, bottom: -30, near: 1, far: 200 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .12;
  outside.add(sun, sun.target); outside.userData.sun = sun;
}

// ---------- The treasury: everything that isn't code ----------
function sphereMap(px, f) { // paints a ball by asking f(direction) for a colour
  const c = canvas(px * 2, px), g = c.getContext('2d'), im = g.createImageData(px * 2, px), d = V(0, 0, 0);
  for (let y = 0, k = 0; y < px; y++) for (let x = 0; x < px * 2; x++, k += 4) { const th = (y / px) * Math.PI, ph = (x / px) * Math.PI; d.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); const q = f(d); im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); return texture(c, { repeat: false });
}
