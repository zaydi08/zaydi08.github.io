// The building: rooms, lights and furniture. Units are metres, -z is deeper into the pyramid.
import * as THREE from '../lib/three.module.min.js';
import { buildDen } from './den.js';
import { buildProjects } from './projects.js';
import { buildFlyover } from './flyover.js';
import { buildRapid } from './rapid.js';
import { buildWork } from './work.js';
import { buildMore } from './more.js';
import { buildLinks } from './links.js';
import { buildOutdoors } from './outdoors.js';
import { buildCoffin } from './coffin.js';
import { buildMaze } from './maze.js';
import { makeCat } from './cats.js';
import { makeSight } from './sight.js';
import { makeMaterials } from './materials.js';
import { makeFire, stamps, waterMaterial } from './effects.js';
import { inscription } from './quotes.js';
import { ROOMS, NODE, LINKS, DOORS, BEHIND, SIGNS, CROSS } from './route.js';
export { ROOMS };
import { makeTextures, mural, column, glyph, sign, rnd, pick, INK, GLYPHS, canvas, texture } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A box with its edges taken off. Each face keeps its own flat normals and the bevels blend from one to the next,
// so an edge catches a thin line of light. The pattern of triangles is the same for every box, so it's worked out once.
let pattern;
export function bevelBox(w, h, d, ox = 0, oy = 0, b = Math.min(.028, Math.min(w, h, d) * .16)) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, half = [w / 2, h / 2, d / 2];
  if (!pattern) {
    const at = i => [p.getX(i), p.getY(i), p.getZ(i)].map(Math.sign), up = i => [n.getX(i), n.getY(i), n.getZ(i)], same = (a, b) => at(a).join() === at(b).join(), all = [...Array(24).keys()], extra = [];
    const face = (a, b, c) => { const A = V(...at(a)), N = V(...at(b)).sub(A), O = V(0, 0, 0); for (const i of [a, b, c]) O.add(V(...up(i))); const pos = i => V(...at(i)).addScaledVector(V(...up(i)), .2); N.copy(pos(b)).sub(pos(a)).cross(pos(c).sub(pos(a))); extra.push(...(N.dot(O) > 0 ? [a, b, c] : [a, c, b])); };
    for (const i of all) for (const j of all) if (j > i && same(i, j)) { const e = up(i), f = up(j), along = [0, 1, 2].find(k => !e[k] && !f[k]); if (at(i)[along] > 0) continue; const far = (k, m) => all.find(q => up(q).join() === up(k).join() && at(q).every((v, a) => a === along ? v === -at(k)[a] : v === at(k)[a])); const I = far(i), J = far(j); face(i, j, J); face(i, J, I); }
    for (const i of all) { const s = all.filter(j => same(i, j)); if (s[0] === i) face(...s); }
    pattern = extra;
  }
  for (let i = 0; i < 24; i++) {
    const N = [n.getX(i), n.getY(i), n.getZ(i)], P = [p.getX(i), p.getY(i), p.getZ(i)].map((v, a) => N[a] ? v : v - Math.sign(v) * Math.min(b, half[a] * .45)); p.setXYZ(i, ...P);
    N[0] ? u.setXY(i, P[2] + ox, P[1] + oy) : N[1] ? u.setXY(i, P[0] + ox, P[2] + oy) : u.setXY(i, P[0] + ox, P[1] + oy); // texture at true scale
  }
  g.setIndex([...g.index.array, ...pattern]); g.clearGroups(); return g;
}

export function buildWorld(scene, { low = false } = {}) {
  const T = makeTextures(), M = makeMaterials(T);
  const inside = new THREE.Group(), outside = new THREE.Group(), solid = [], torches = [], hits = [], stains = [];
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
  // How worn the floor is: smooth where the visitor's own route runs, dusty in the corners
  const paths = LINKS.map(([a, b]) => [NODE[a], NODE[b]]); let under = [0, 0, 0], tread = [];
  const beneath = r => { under = r.at || [0, 0, 0]; const on = p => p[1] > under[1] + .5 && p[1] < under[1] + 4.5; tread = paths.filter(([a, b]) => on(a) && on(b)); }; // only the ways that run over this room's floor
  const trodden = (x, z) => { x += under[0]; z += under[2]; let d = 9; for (const [a, b] of tread) { const ux = b[0] - a[0], uz = b[2] - a[2], k = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - a[0] - ux * k, z - a[2] - uz * k)); } const t = Math.max(0, Math.min(1, (2.1 - d) / 1.7)); return t * t * (3 - 2 * t); };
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
    if (k === 'floor') { const w = new Float32Array(b.p.length / 3); for (let i = 0; i < w.length; i++) w[i] = trodden(b.p[i * 3], b.p[i * 3 + 2]); g.setAttribute('worn', new THREE.BufferAttribute(w, 1)); }
    const m = new THREE.Mesh(g, M[k]); m.receiveShadow = true; into.add(m); if (k !== 'frieze') solid.push(m);
  } };
  for (const r of Object.values(ROOMS)) if (!r.deep) { beneath(r); raise(r); flush(r.far ? far : inside); } // each room keeps its own walls, so it can be left out when it's out of sight

  beneath(ROOMS.pool);

  // ---------- Helpers ----------
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = inside) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (w, h, d, m, x, y, z, parent) => mesh(bevelBox(w, h, d, x, y), m, x, y, z, parent);
  const turn = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };
  function decal(map, w, h, x, y, z, side, parent = inside, extra = {}) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, ...extra }));
    o.position.set(x, y, z); o.rotation.y = turn[side] ?? side; o.receiveShadow = true; parent.add(o); return o;
  }
  const touch = (o, label, act) => { o.userData = { label, act }; hits.push(o); return o; };
  function torch(x, y, z, side, k = 1, parent = inside) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn[side] ?? 0; parent.add(g);
    mesh(new THREE.CylinderGeometry(.13, .05, .3, 10), M.bronze, 0, -.1, .3, g);
    const arm = mesh(new THREE.CylinderGeometry(.03, .03, .42, 6), M.bronze, 0, -.24, .14, g); arm.rotation.x = 1.1;
    const soot = { p: V(0, 1.02, .02).applyEuler(g.rotation).add(g.position), q: g.quaternion.clone(), w: .85, h: 1.9 }; stains.push(soot);
    torches.push({ p: V(0, .22, .32).applyEuler(g.rotation).add(g.position), s: rnd() * 50, k, n: V(0, 0, 1).applyEuler(g.rotation), soot });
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
    return new THREE.MeshStandardMaterial({ map: texture(c, { repeat: false }), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 });
  })();
  function doorway(x, z, side, w, h, name, parent = inside) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn[side]; parent.add(g);
    for (const s of [-1, 1]) box(.45, h + .1, .5, M.stone, s * (w / 2 + .1), h / 2, .05, g);
    box(w + 1.5, .55, .62, M.stone, 0, h + .27, .08, g); box(w + 1.9, .2, .86, M.stone, 0, h + .64, .12, g);
    const d = mesh(new THREE.PlaneGeometry(3, .75), wing, 0, h + 1.2, .06, g); d.castShadow = false; d.renderOrder = -.5; // painted on the wall, so it goes down before anything see-through
    if (name) decal(sign(name, { h: 160, size: 84, bg: '#2a1709' }), Math.min(3.1, w + 1.1), Math.min(3.1, w + 1.1) * .155, 0, h + .27, .4, 0, g, { transparent: false });
    return d;
  }
  // A slab of stone that slides aside, into the wall, when someone walks the route in `link`
  function doorSlab(x, z, side, w, h, parent, link, up = false) {
    const g = new THREE.Group(), s = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn[side]; parent.add(g); g.add(s); box(w, h, .3, M.stone, 0, h / 2, 0, s); for (const k of [-1, 1]) { box(w - .5, .08, .05, M.bronze, 0, h / 2 + k * .95, .16, s); decal(texture(glyph('𓂀', INK.gold), { repeat: false }), 1.1, 1.1, 0, h / 2, k * .157, k < 0 ? Math.PI : 0, s); }
    return { g, s, w, link, up, open: 0, t: -1 };
  }
  doorway(0, -34, 'n', 3, 3.6, 'Burial chamber');
  doorway(-8, -25, 'w', 3, 3.6, 'Work'); doorway(8, -25, 'e', 3, 3.6, 'Projects'); doorway(0, -16, 's', 3.4, 3.7, 'Way out');
  doorway(13, -25, 'w', 3, 3.6, 'Way back'); doorway(-13, -25, 'e', 3, 3.6, 'Way back'); doorway(-26, -25, 'w', 3, 3.6, 'All aboard'); doorway(-8, -37.1, 'e', 2.4, 3, 'Way back');
  doorway(1.7, -7.4, 'e', 2.2, 3, 'Side passage'); doorway(6.5, -46, 'e', 2.2, 3, 'Passages');
  // Doors into the tunnels. The lintel says which way it goes and carries the signs of the rooms beyond, the same ones that are painted on the walls down there.
  for (const [id, r] of Object.entries(ROOMS)) for (const [side, mid, w, h, t] of r.d || []) {
    if (!t || r.deep) continue; const [a, , c] = r.at || [0, 0, 0], x = side === 'e' ? r.x[1] : side === 'w' ? r.x[0] : mid, z = side === 's' ? r.z[1] : side === 'n' ? r.z[0] : mid, D = DOORS.find(d => { const q = CROSS[d.cross], ns = d.side === 'n' || d.side === 's'; return Math.hypot((ns ? q.x : d.at) - x - a, (ns ? d.at : q.z) - z - c) < .6; }), goals = BEHIND[D.cross]; // only the two halls people set out from have these
    if (id !== 'entry' && id !== 'tomb') { const f = doorway(x, z, side, w, h, goals ? (D.cross === 'e0' || D.cross === 't0' ? 'Up' : 'Down') : 'Way back', r.far ? far : inside).parent; if (goals?.length < 3) for (const s of [-1, 1]) decal(texture(glyph(SIGNS[goals.at(s < 0 ? 0 : -1)], INK.gold), { repeat: false }), .46, .46, s * .82, h + .27, .41, 0, f); }
    const [ox, oz] = { n: [0, -.3], s: [0, .3], w: [-.3, 0], e: [.3, 0] }[side], hit = mesh(new THREE.BoxGeometry(ox ? .1 : w, h, oz ? .1 : w), new THREE.MeshBasicMaterial({ visible: false }), x + ox, h / 2, z + oz, r.far ? far : inside); hit.castShadow = false; touch(hit, 'Into the tunnels', 'enter').userData.i = D.cross;
  }

  // ---------- The cat ----------
  const cat = (scale, o) => makeCat(M, mesh, scale, o);

  // ---------- Hall ----------
  const colGeo = new THREE.LatheGeometry([[.95, 0], [.95, .28], [.7, .32], [.66, .6], [.62, 5.6], [.66, 5.7], [.66, 5.9], [.78, 6.25], [1.05, 6.8], [1.32, 7.15], [1.3, 7.25], [.8, 7.3], [.8, 8]].map(p => new THREE.Vector2(...p)), 40);
  { const p = colGeo.attributes.position, u = colGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, Math.min(1, p.getY(i) / 7.3)); }
  for (const x of [-4.7, 4.7]) for (const z of [-18.6, -21.8, -27.4, -32.4]) mesh(colGeo, M.column, x, 0, z);
  box(2.1, .22, 2.1, M.stone, 0, .11, -25); box(1.6, .5, 1.6, M.stone, 0, .47, -25);
  decal(sign('MANAGEMENT', { w: 512, h: 128, size: 60, color: '#2a1709' }), 1.4, .35, 0, .47, -24.19, 'n');
  const boss = cat(1); boss.position.set(0, .72, -25); inside.add(boss);
  const catHit = touch(mesh(new THREE.BoxGeometry(1.4, 2.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.9, -25), 'Pet the cat', 'cat'); catHit.castShadow = false; catHit.userData.of = [boss];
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
  // Rings spread wherever an edit is born. The last eight are remembered.
  const rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)), water = new THREE.Mesh(new THREE.CircleGeometry(2.62, 48), waterMaterial({ deep: 0x01161c, shallow: 0x0a5a5c, roof: 0x0d3a5c, flame: 0xffa860, wave: .3 }, 'uniform vec4 rings[8];', `
      float r=length(l),g=atan(l.y,l.x),ring=0.;for(int i=0;i<8;i++){float age=t-rings[i].z,d=distance(l,rings[i].xy);if(age>0.&&age<4.){float k=sin((d-age*.75)*22.)*exp(-pow((d-age*.75)*5.,2.))*exp(-age*1.1)*rings[i].w;ring+=k;n.xz+=normalize(l-rings[i].xy+1e-4)*vec2(1.,-1.)*k*.35;}}n=normalize(n);
      float arms=sin(g*2.+r*2.6-t*.7+a*3.)*.5+.5,w2=sin(r*8.-t*2.+sin(g*3.+t*.4))*.5+.5;
      vec3 c=mix(deep,shallow*1.6,arms*.55+w2*.2)+vec3(.12,.75,.66)*pow(w2,9.)*.3+vec3(.2,1.1,1.)*exp(-r*1.5)*.9+vec3(.3,1.1,1.)*max(0.,ring)*.7;c=mix(c,c.brg*1.8+vec3(.8,.28,0.),heat);c*=smoothstep(2.62,2.25,r)*.85+.15;float edge=1.;`));
  water.material.uniforms.rings = { value: rings }; let nextRing = 0; const ripple = (x, z, k) => { rings[nextRing].set(x - well.x, -(z - well.z), water.material.uniforms.t.value, k); nextRing = (nextRing + 1) % 8; };
  water.rotation.x = -Math.PI / 2; water.position.set(well.x, .42, well.z); inside.add(water);
  const poster = (url, w, h, x, y, z, side, label, act) => {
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
  const coffin = buildCoffin({ T, M, inside, mesh, box, decal, touch, low });
  // Sealed doors for whatever comes next
  for (const z of [-43.4, -49]) {
    const g = new THREE.Group(); g.position.set(-6.5, 0, z); g.rotation.y = turn.w; inside.add(g);
    box(2, 2.9, .3, M.stone, 0, 1.45, .02, g); box(2.4, .3, .5, M.stone, 0, 3.05, .08, g);
    decal(texture(glyph('𓂀', INK.gold), { repeat: false }), .8, .8, 0, 1.9, .18, 0, g);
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
  // ---------- Invisible ink, revealed by the visitor's torch ----------
  const ink = { torch: { value: V(0, -50, 0) } };
  function secretInk(text, w, x, y, z, side) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5,
      uniforms: { map: { value: sign(text, { size: 84, color: '#fff' }) }, torch: ink.torch },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 torch;varying vec2 u;varying vec3 w;void main(){float k=smoothstep(1.7,.3,distance(w,torch));gl_FragColor=vec4(vec3(.25,1.,.85)*k*1.6,texture2D(map,u).a*k);}' }));
    o.position.set(x, y, z); o.rotation.y = turn[side]; inside.add(o);
  }

  const den = buildDen({ T, M, inside, mesh, box, decal, touch, torch, cat, torches, brazier, quote, carve, ink: secretInk }), projects = buildProjects({ T, M, inside, mesh, box, decal, touch, torch, cat, brazier, poster }), fly = buildFlyover({ M, far, mesh, box, decal, touch, torch, cat }), rapid = buildRapid({ M, far, mesh, box, decal, touch, torch, cat });

  secretInk('The cat was here first', 3, 7.95, 5.4, -30, 'e');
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
  torch(-6.5, 2.5, -46.2, 'w');

  // The rooms so far were all built at ground level. Some of them stand higher or lower, so their fires and the soot above them go along. The rest of each room follows below.
  const within = (r, p) => p.x > r.x[0] - .6 && p.x < r.x[1] + .6 && p.z > r.z[0] - .6 && p.z < r.z[1] + .6; for (const t of torches) { const id = Object.keys(ROOMS).find(k => within(ROOMS[k], t.p)); t.room = id; if (ROOMS[id]?.at) { const by = V(...ROOMS[id].at); t.p.add(by); t.soot?.p.add(by); } }

  raise(ROOMS.pool); const maze = buildMaze({ T, M, inside, torches, quad, flush, mesh, box, decal, touch, torch, cat, doorway, doorSlab, columnGeo: colGeo });
  const more = buildMore({ T, M, inside, outside, mesh, box, decal, touch, torch, brazier, cat, carve }), work = buildWork({ T, M, scene, inside, mesh, box, decal, touch, torch, torches, brazier, cat, solid }); flush();
  const desert = buildOutdoors({ T, M, outside, mesh, box, cat, torches, decal, touch, low });

  // ---------- Fire ----------
  for (const t of torches) if (!t.room && !t.cell && !t.out && t.p.y > 0) t.room = Object.keys(ROOMS).find(k => !ROOMS[k].at && within(ROOMS[k], t.p));
  for (const t of torches) { t.lit = 1; t.now = 1; t.lean = 0; t.flare = 0; }
  const flames = makeFire(torches, low); scene.add(flames.fire, flames.embers); inside.add(stamps(T.soot, stains, .85));

  const links = buildLinks({ T, M, inside, touch, low });
  // Everything that isn't a passage, so it can all be switched off for someone deep in the passages
  maze.rooms = new THREE.Group(); for (const o of [...inside.children]) if (o !== maze.group && o.material?.map !== T.soot) maze.rooms.add(o); inside.add(maze.rooms);
  const sight = makeSight({ rooms: ROOMS, inside: maze.rooms, outside, far, maze: maze.group, mine: work.mine.group }); sight.sort(maze.rooms); sight.sort(far); sight.cell.library.add(den.snitch); sight.settle();

  // ---------- The dark under things ----------
  // Anything that touches a floor presses a soft shadow into it. Found by measuring, so nothing has to ask for one.
  scene.updateMatrixWorld(true); const feet = [], bb = new THREE.Box3(), size = V(0, 0, 0), mid = V(0, 0, 0), flat = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2), spin = new THREE.Quaternion(), P0 = V(0, 0, 0), S0 = V(0, 0, 0), up = V(0, 1, 0);
  const press = (root, floors = [0]) => root.traverse(o => {
    if (!o.isMesh || !o.castShadow || o.isInstancedMesh || o.material.visible === false || !o.geometry.attributes.position) return; const spots = o.userData.feet;
    o.matrixWorld.decompose(P0, spin, S0); const yaw = new THREE.Euler().setFromQuaternion(spin, 'YXZ').y; spin.setFromAxisAngle(up, yaw);
    if (spots) { for (const [a, b, c, d] of spots) { mid.set((a + c) / 2, 0, (b + d) / 2).applyMatrix4(o.matrixWorld); const y = floors.reduce((p, q) => Math.abs(q - mid.y) < Math.abs(p - mid.y) ? q : p); if (Math.abs(y - mid.y) > .35) continue; feet.push({ p: V(mid.x, y + .014, mid.z), q: spin.clone().multiply(flat), w: Math.abs(c - a) * S0.x * 1.5 + .12, h: Math.abs(d - b) * S0.z * 1.5 + .12 }); } return; }
    o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); const y = floors.find(f => Math.abs(bb.min.y - f) < .09); if (y === undefined) return; bb.getSize(size); if (size.y < .05 || size.x > 6 || size.z > 6) return; bb.getCenter(mid);
    const k = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw)), D = c * c - k * k, w = Math.abs(D) > .3 ? (size.x * c - size.z * k) / D : size.x * .75, h = Math.abs(D) > .3 ? (size.z * c - size.x * k) / D : size.z * .75; feet.push({ p: V(mid.x, y + .014, mid.z), q: spin.clone().multiply(flat), w: Math.max(.1, w) * 1.45 + .1, h: Math.max(.1, h) * 1.45 + .1 });
  });
  for (const [id, g] of Object.entries(sight.cell)) press(g, [ROOMS[id].at?.[1] || 0]); for (const o of sight.rest) press(o);
  press(maze.group, [...new Set(Object.values(CROSS).map(c => c.y))]); press(work.mine.group, [0, ...work.mine.stops.slice(1).map(s => s[1])]); scene.add(stamps(T.contact, feet, .8));

  const cats = [boss, guard, ...(den.cats || []), ...(projects.cats || []), ...(fly.cats || []), ...rapid.cats, ...work.cats, ...maze.cats, ...more.cats, ...desert.cats];
  sight.melt(new Set([wing, ...['stone', 'block', 'basalt', 'lapis', 'gold', 'bronze', 'red', 'column', 'wood'].map(k => M[k])]), [...cats, coffin.root, links.root, den.snitch, fly.craft, fly.idle, ...projects.moving, ...rapid.moving], hits);
  maze.group.traverse(o => { if (o.userData.act) o.userData.deep = true; }); // what only somebody down there can reach
  return { ...more, more, links, work, den, projects, fly, rapid, far, T, M, inside, outside, solid, torches, hits, boss, guard, water, ripple, well, coffin, ink, flames, maze, desert, cats, touch, sight, cell: sight.cell, show: (camera, inMine) => sight.show(camera, inMine, torches) };
}
