// Zayd's portrait in the hall, the camel outside, and the summit.
import * as THREE from '../lib/three.module.min.js';
import { sign } from './textures.js';
import { cartouche } from './quotes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildMore(K) {
  const { T, M, inside, outside, mesh, box, decal, touch, torch, brazier, cat, carve } = K;
  const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), sprite = (c, s, o = .8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); return m; };
  portrait(); camel();
  return { summit: summit() };

  // ---------- The portrait, on the hall's west wall ----------
  function portrait() {
    const map = new THREE.TextureLoader().load('img/zayd.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const z = -30.1;
    box(.12, 3.82, 3.12, M.gold, -7.95, 2.85, z); box(.16, 3.6, 2.9, M.lapis, -7.94, 2.85, z);
    const pic = decal(map, 2.7, 3.375, -7.85, 2.85, z, 'w', undefined, { transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3 }); touch(pic, 'About me', 'about');
    carve(cartouche('𓊃𓄿𓇌𓂧', 3.9, 1.2), 3.9, 1.2, -7.985, 5.68, z, 'w');
    torch(-8, 2.8, -32.5, 'w'); for (const k of [-1, 1]) brazier(-7.2, z + k * 2.05, .95, inside, .9);
    // A slab that splits fractions the Egyptian way, across from the scribe
    const slab = new THREE.Group(); slab.position.set(-2.75, 0, -21.4); slab.rotation.y = .45; inside.add(slab); box(1.2, .85, .5, M.stone, 0, .42, 0, slab); const top = box(1.3, .1, .8, M.stone, 0, .92, 0, slab); top.rotation.x = .3;
    const face = decal(sign('3/4', { w: 512, h: 256, size: 130, color: '#2a1709' }), 1, .5, 0, .985, .02, 0, slab); face.rotation.x = -Math.PI / 2 + .3;
    const h = mesh(new THREE.BoxGeometry(1.4, 1.2, .9), new THREE.MeshBasicMaterial({ visible: false }), 0, .62, 0, slab); h.castShadow = false; touch(h, 'Split a fraction the Egyptian way', 'fractions');
  }

  // ---------- The camel, parked outside ----------
  function camel() {
    const fur = std({ color: 0xc8965a, roughness: 1 }), dark = std({ color: 0x7c5530 }), g = new THREE.Group(); g.position.set(9.4, 0, 11.6); g.rotation.y = -.75; g.scale.setScalar(1.25); outside.add(g);
    const ball = (r, a, b, c, sx, sy, sz, m = fur) => { const o = mesh(new THREE.SphereGeometry(r, 22, 16), m, a, b, c, g); o.scale.set(sx, sy, sz); return o; };
    ball(.42, 0, .95, -.35, .8, .8, 1.35); ball(.27, 0, 1.3, -.4, .75, 1.05, .95); for (const s of [-1, 1]) for (const k of [0, 1]) { mesh(new THREE.CylinderGeometry(.075, .05, .85, 10), fur, s * .2, .42, k ? -.72 : .02, g); ball(.075, s * .2, .04, k ? -.7 : .05, 1, .6, 1.3, dark); }
    const neck = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .95, .1), V(0, .92, .42), V(0, 1.25, .58), V(0, 1.6, .6)]), 20, .105, 12), fur, 0, 0, 0, g); ball(.15, 0, 1.68, .68, .85, .9, 1.25); ball(.1, 0, 1.62, .87, .95, .8, 1.1); for (const s of [-1, 1]) { ball(.03, s * .1, 1.74, .76, 1, 1, 1, M.basalt); ball(.05, s * .11, 1.84, .58, .6, 1.2, .5); }
    box(.62, .08, .55, M.red, 0, 1.32, -.4, g); box(.64, .3, .05, M.gold, 0, 1.18, -.13, g);
  }

  // ---------- Summit ----------
  function summit() {
    const g = new THREE.Group(); outside.add(g);
    const c = cat(.8); c.position.set(1.4, 55.6, -40.7); c.rotation.y = .9; g.add(c); box(1.2, 1.7, 1.2, M.stone, 1.4, 54.8, -40.7, g); const h = mesh(new THREE.BoxGeometry(1, 1.9, 1.1), new THREE.MeshBasicMaterial({ visible: false }), 1.4, 56.4, -40.7, g); h.castShadow = false; touch(h, 'Ask how it got up here', 'topcat');
    // Constellations, hidden until someone asks the stars. Points are degrees right and up from the view.
    const sky = [
      ['The Cat', [[-38, 30], [-35, 37], [-31, 33], [-27, 33], [-23, 37], [-20, 30], [-24, 24], [-34, 24], [-38, 30]]],
      ['The Free Kick', [[-10, 22], [-4, 28], [3, 32], [11, 33], [17, 30], [17, 24], [27, 24], [27, 30], [17, 30]]],
      ['The Lightning Bolt', [[37, 40], [31, 31], [37, 32], [31, 22]]],
    ].map(([name, pts]) => {
      const q = new THREE.Group(); g.add(q); q.visible = false; const to = ([a, b]) => { const y = VIEW + a * Math.PI / 180, e = (b - 13) * Math.PI / 180; return V(-Math.sin(-y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)).multiplyScalar(300).add(V(6, 57, -36)); };
      const p = pts.map(to), lm = new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, fog: false }); q.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), lm));
      const stars = p.map(v => { const s = sprite(0xe8f6ff, 11, 0); s.material.fog = false; s.position.copy(v); q.add(s); return s; });
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(name, { w: 900, h: 150, size: 84, color: '#dff2ff' }), transparent: true, opacity: 0, fog: false, depthWrite: false })); const mid = pts.reduce((a, b) => [a[0] + b[0] / pts.length, a[1]], [0, Math.min(...pts.map(q => q[1])) - 4]); label.position.copy(to(mid)); label.scale.set(66, 11, 1); q.add(label);
      return { q, lm, stars, label, k: 0 };
    });
    let want = false;
    return { cat: c, toggle() { want = !want; return want; }, frame(dt) { sky.forEach((s, i) => { const ready = !i || sky[i - 1].k > .5 || !want; s.k = Math.max(0, Math.min(1, s.k + (want && ready ? dt * .7 : want ? 0 : -dt * 2))); s.q.visible = s.k > 0; s.lm.opacity = s.k * .75; s.label.material.opacity = s.k; s.stars.forEach(m => { m.material.opacity = s.k; }); }); } };
  }
}
// The summit looks west-north-west, toward the sunset
export const VIEW = Math.atan2(-.8, .6);
