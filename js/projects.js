// The project hall. Turn left for the physics engine, turn right for WikiPulse. Each has its own room behind it.
import * as THREE from '../lib/three.module.min.js';
import { sign, mural, glyph, canvas, texture, rnd, pick, INK } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
const NORTH = -31.5, SOUTH = -18.5, EAST = 33;

export function buildProjects({ T, M, inside, mesh, box, decal, touch, cat, poster }) {
  const plinth = (x, z, name, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; inside.add(g);
    box(1.6, .16, 1.6, M.stone, 0, .08, 0, g); box(1.25, .6, 1.25, M.stone, 0, .46, 0, g);
    decal(sign(name, { w: 900, h: 220, size: 100, bg: '#173f86' }), 1.18, .29, 0, .46, .635, 0, g, { transparent: false }); return g;
  };
  const zone = (g, label, act, i, h = 2.4) => { const m = mesh(new THREE.BoxGeometry(1.6, h, 1.6), new THREE.MeshBasicMaterial({ visible: false }), 0, h / 2, 0, g); m.castShadow = false; touch(m, label, act).userData.i = i; };
  const head = (t, sub, x, z, side) => decal(sign(t, { w: 1100, h: 280, size: 112, sub, bg: '#2a1709' }), 4.4, 1.12, x, 1.7, z, side, undefined, { transparent: false });
  const wall = (z, side, x, img, ratio, name, sub, scroll, demo) => {
    poster(img, 4.4, 4.4 / ratio, x, 3.95, z, side, `Read about ${name === 'WikiPulse' ? name : 'the ' + name.toLowerCase()}`, scroll); head(name, sub, x, z + (side === 'n' ? .03 : -.03), side);
    const p = plinth(25, z + (side === 'n' ? 1.5 : -1.5), 'Step inside', side === 'n' ? 0 : Math.PI); zone(p, 'Go in and try it', 'goto', demo); return p;
  };

  // Left: a small pyramid with a stone going round it
  const a = wall(NORTH, 'n', 21.6, 'img/sandbox.jpg', 1400 / 836, 'Physics engine', '3D rigid bodies, from scratch in C++23', 'physics-engine', 'physics');
  for (const [x, y] of [[-.34, 0], [0, 0], [.34, 0], [-.17, 1], [.17, 1], [0, 2]]) for (const z of y === 0 ? [-.17, .17] : [0]) box(.32, .32, .32, y % 2 ? M.gold : M.red, x, .92 + y * .33, z, a);
  const stone = mesh(new THREE.SphereGeometry(.12, 20, 16), M.basalt, 0, 1.6, 0, a);

  // Right: a small planet of edits
  const b = wall(SOUTH, 's', 21.6, 'img/wikipulse.jpg', 1.5, 'WikiPulse', 'Spots breaking news from Wikipedia edits', 'wiki-pulse', 'wikipulse');
  const globe = new THREE.Group(); globe.position.y = 1.38; b.add(globe); mesh(new THREE.SphereGeometry(.44, 32, 24), std({ color: 0x123c46, emissive: 0x0b2a30, roughness: .35 }), 0, 0, 0, globe);
  const N = 260, p = new Float32Array(N * 3), c = new Float32Array(N * 3), k = new THREE.Color();
  for (let i = 0; i < N; i++) { const v = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.46 + (rnd() < .2 ? rnd() * .3 : 0)); p.set([v.x, v.y, v.z], i * 3); k.set(pick([0x5ff0dc, 0xffd873, 0xffa062])); c.set([k.r, k.g, k.b], i * 3); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('color', new THREE.BufferAttribute(c, 3));
  globe.add(new THREE.Points(G, new THREE.PointsMaterial({ map: T.glow, size: .11, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

  // A signpost where the two ways split
  const post = new THREE.Group(); post.position.set(19.4, 0, -25); post.rotation.y = -Math.PI / 2; inside.add(post);
  mesh(new THREE.CylinderGeometry(.34, .42, .2, 20), M.stone, 0, .1, 0, post); mesh(new THREE.CylinderGeometry(.055, .07, 2.5, 12), M.bronze, 0, 1.3, 0, post); mesh(new THREE.SphereGeometry(.12, 18, 12), M.gold, 0, 2.6, 0, post);
  const arrow = (t, dir, y, go) => {
    const w = 1000, h = 230, cv = canvas(w, h), g = cv.getContext('2d'); if (dir > 0) { g.translate(w, 0); g.scale(-1, 1); }
    g.beginPath(); g.moveTo(8, h / 2); g.lineTo(130, 10); g.lineTo(w - 10, 10); g.lineTo(w - 10, h - 10); g.lineTo(130, h - 10); g.closePath(); g.fillStyle = '#e6c988'; g.fill(); g.strokeStyle = INK.dark; g.lineWidth = 12; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK.dark; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '104px Bevan'; g.fillText(t, w / 2 - dir * 50, h / 2 + 6, w - 230);
    const o = decal(texture(cv, { repeat: false }), 1.95, .45, dir * .62, y, .08, 0, post, { side: THREE.DoubleSide }); o.rotation.z = -dir * .035; touch(o, `Turn ${dir < 0 ? 'left' : 'right'}`, 'nook').userData.i = go;
  };
  arrow('Physics engine', -1, 2.12, 'turnLeft'); arrow('WikiPulse', 1, 1.6, 'turnRight');

  // Straight ahead, a spot saved for what comes next
  decal(mural(2000, 900, (g, w) => {
    for (let i = 0; i < 7; i++) g.drawImage(glyph(['𓀀', '𓀙', '𓀁', '𓉴', '𓀗', '𓀛', '𓀃'][i], [INK.red, INK.blue, INK.teal, INK.gold, INK.teal, INK.blue, INK.red][i], INK.dark, 512), 90 + i * 262, 250, 262, 360);
    g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '92px Bevan'; g.fillText('Things I’ve built', w / 2, 180); g.font = '600 56px Zilla'; g.fillText('Turn left or right. There’s a working demo in each room.', w / 2, 740);
  }), 9, 4.05, EAST - .03, 3.1, -25, 'e');
  const d = plinth(30.6, -25, 'Next project', -Math.PI / 2), kit = cat(.5); kit.position.y = .76; d.add(kit); zone(d, 'Next project', 'next');

  // An orrery turning overhead
  const orrery = new THREE.Group(); orrery.position.set(24.4, 5.5, -25); inside.add(orrery); mesh(new THREE.SphereGeometry(.26, 28, 20), std({ color: 0xffb53c, emissive: 0xff9a2a, emissiveIntensity: 1.6 }), 0, 0, 0, orrery);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffa040, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(1.9); orrery.add(glow); mesh(new THREE.CylinderGeometry(.02, .02, 1.5, 8), M.gold, 0, .75, 0, orrery);
  const planets = [[.68, .06, 0xc9b18a, 4.1], [1.05, .09, 0xe2a55c, 2.6], [1.45, .1, 0x3f86d8, 1.9], [1.87, .075, 0xc4552f, 1.35], [2.5, .2, 0xd9b380, .62], [3.1, .17, 0xe8cf94, .4]].map(([r, s, col, w], i) => {
    const g = new THREE.Group(); g.rotation.set((rnd() - .5) * .16, rnd() * 6, (rnd() - .5) * .16); orrery.add(g); mesh(new THREE.TorusGeometry(r, .013, 6, 90), M.gold, 0, 0, 0, g).rotation.x = Math.PI / 2;
    const q = mesh(new THREE.SphereGeometry(s, 22, 16), std({ color: col }), r, 0, 0, g); if (i === 5) mesh(new THREE.TorusGeometry(s * 1.75, .025, 4, 40), M.gold, 0, 0, 0, q).rotation.x = 1.2; return { g, w };
  });
  return { kit, frame(dt, time) { globe.rotation.y += dt * .35; stone.position.set(Math.cos(time * 1.3) * .62, 1.35 + Math.sin(time * 2.6) * .22, Math.sin(time * 1.3) * .62); for (const q of planets) q.g.rotation.y += dt * q.w * .5; } };
}
