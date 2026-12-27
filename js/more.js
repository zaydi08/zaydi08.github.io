// Zayd's portrait in the hall, the camel outside, and the summit.
import * as THREE from '../lib/three.module.min.js';
import { sign } from './textures.js';
import { cartouche } from './quotes.js';
import { bake, loft, height } from './outdoors.js';
import { damp } from './effects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildMore(K) {
  const { T, M, inside, outside, mesh, box, decal, touch, torch, brazier, cat, carve } = K;
  const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), sprite = (c, s, o = .8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); return m; };
  portrait(); const beast = camel(), top = summit();
  // `cats` are for the main loop to bring to life. The camel looks after itself.
  return { summit: top, camel: beast, cats: [top.cat], frame(dt, time, eye, calm) { beast.frame(dt, time, eye, calm); top.frame(dt, time, eye, calm); } };

  // ---------- The portrait, on the hall's west wall ----------
  function portrait() {
    const map = new THREE.TextureLoader().load('img/zayd.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const z = -30.1;
    box(.12, 3.82, 3.12, M.gold, -7.95, 2.85, z); box(.16, 3.6, 2.9, M.lapis, -7.94, 2.85, z); for (const y of [-1, 1]) for (const k of [-1, 1]) { const stud = mesh(new THREE.SphereGeometry(.06, 14, 10), M.lapis, -7.88, 2.85 + y * 1.855, z + k * 1.505); stud.scale.x = .5; }
    const pic = decal(map, 2.7, 3.375, -7.85, 2.85, z, 'w', undefined, { transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3, roughness: .55 }); touch(pic, 'About me', 'about');
    carve(cartouche('𓊃𓄿𓇌𓂧', 3.9, 1.2), 3.9, 1.2, -7.985, 5.68, z, 'w');
    torch(-8, 2.8, -32.5, 'w'); for (const k of [-1, 1]) brazier(-7.2, z + k * 2.05, .95, inside, .9);
    // A slab that splits fractions the Egyptian way, across from the scribe
    const slab = new THREE.Group(); slab.position.set(-2.75, 0, -21.4); slab.rotation.y = .45; inside.add(slab); mesh(loft([[0, .06], [.12, .06], [.16, 0], [.7, -.05], [.76, 0], [.84, .06]], .6, .25, 1), M.stone, 0, 0, 0, slab); const top = box(1.3, .1, .8, M.stone, 0, .92, 0, slab); top.rotation.x = .3; const trim = box(1.34, .035, .84, M.bronze, 0, .9, 0, slab); trim.rotation.x = .3;
    const face = decal(sign('3/4', { w: 512, h: 256, size: 130, color: '#2a1709' }), 1, .5, 0, .985, .02, 0, slab); face.rotation.x = -Math.PI / 2 + .3;
    const h = mesh(new THREE.BoxGeometry(1.4, 1.2, .9), new THREE.MeshBasicMaterial({ visible: false }), 0, .62, 0, slab); h.castShadow = false; touch(h, 'Split a fraction the Egyptian way', 'fractions'); h.userData.of = [slab];
  }

  // ---------- The camel, parked outside ----------
  function camel() {
    const fur = std({ color: 0xa06d3e, roughness: 1, normalMap: T.sand.normalMap, normalScale: new THREE.Vector2(.35, .35) }), wool = std({ color: 0x8a5c33, roughness: 1 }), g = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group(), tail = new THREE.Group();
    g.position.set(9.4, Math.max(height(9.4, 11.6), height(10, 10.9)), 11.6); g.rotation.y = -.75; g.scale.setScalar(1.25); outside.add(g); g.add(body); neck.position.set(0, .98, .06); body.add(neck); head.position.set(0, .68, .55); neck.add(head); jaw.position.set(0, -.07, .06); head.add(jaw); tail.position.set(0, 1.02, -.92); body.add(tail);
    const ball = (r, a, b, c, sx, sy, sz, m = fur, to = body) => { const o = mesh(new THREE.SphereGeometry(r, 24, 18), m, a, b, c, to); o.scale.set(sx, sy, sz); return o; }, limb = (pts, r0, r1, m, to, n = 14) => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 1, 12), p = t.attributes.position, c = V(0, 0, 0); for (let i = 0; i <= n; i++) { t.parameters.path.getPointAt(i / n, c); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= 12; j++) { const k = i * 13 + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); } } return mesh(t, m, 0, 0, 0, to); };
    ball(.42, 0, .95, -.35, .8, .8, 1.35); ball(.3, 0, 1.0, .08, .85, .95, .9); ball(.33, 0, .98, -.72, .84, .95, .85); ball(.27, 0, 1.3, -.4, .75, 1.05, .95); ball(.15, 0, 1.54, -.42, .8, .8, .9, wool);
    for (const s of [-1, 1]) for (const k of [0, 1]) { const z = k ? -.74 : .04; limb([V(s * .19, .88, z), V(s * .2, .5, z + (k ? -.07 : .03)), V(s * .2, .28, z + (k ? .03 : 0)), V(s * .2, .05, z)], .125, .05, fur, g); ball(.068, s * .2, .47, z + (k ? -.06 : .04), 1, 1.1, 1, fur, g); ball(.085, s * .2, .035, z + .03, 1, .5, 1.3, wool, g); }
    limb([V(0, -.03, -.02), V(0, -.09, .34), V(0, .22, .52), V(0, .64, .52)], .19, .098, fur, neck, 22); limb([V(0, -.2, .3), V(0, -.02, .53), V(0, .3, .6)], .06, .05, wool, neck);
    ball(.145, 0, .02, .02, .85, .92, 1.2, fur, head); ball(.1, 0, -.02, .2, .92, .72, 1.25, fur, head); ball(.075, 0, .15, -.05, 1, .7, 1.1, wool, head); ball(.082, 0, -.02, .14, .85, .5, 1.35, fur, jaw);
    for (const s of [-1, 1]) { ball(.028, s * .108, .065, .09, .7, 1, 1, M.basalt, head); ball(.042, s * .1, .095, .08, .7, .45, 1.1, fur, head); ball(.05, s * .11, .17, -.08, .6, 1.2, .5, fur, head); ball(.012, s * .04, .015, .315, 1, .6, 1, M.basalt, head); }
    const strap = mesh(new THREE.TorusGeometry(.1, .012, 6, 24), M.red, 0, -.02, .16, head); strap.scale.set(.96, .82, 1); const ring = mesh(new THREE.TorusGeometry(.13, .012, 6, 24), M.red, 0, .02, -.03, head); ring.scale.set(.92, 1, 1); limb([V(.09, -.03, .15), V(.16, -.32, .02), V(.12, -.62, -.2), V(.2, -.62, -.42)], .011, .011, M.red, head);
    limb([V(0, 0, 0), V(0, -.12, -.1), V(0, -.4, -.12)], .035, .02, fur, tail); ball(.045, 0, -.44, -.12, 1, 1.6, 1, wool, tail);
    // A saddle cloth that hangs over both sides
    const cloth = new THREE.CylinderGeometry(.44, .44, .62, 26, 1, true, -1.72, 3.44); cloth.rotateX(Math.PI / 2); cloth.rotateZ(Math.PI); const rug = mesh(cloth, std({ color: 0x9c2a1b, roughness: .95, side: THREE.DoubleSide }), 0, 1.0, -.38, body); rug.scale.set(.86, 1.02, 1);
    for (const z of [-.68, -.08]) { const hem = mesh(new THREE.TorusGeometry(.445, .018, 6, 30, 3.44), M.gold, 0, 1.0, z, body); hem.rotation.z = Math.PI / 2 - 1.72; hem.scale.set(1.02, .86, 1); } const seat = ball(.2, 0, 1.52, -.4, 1.25, .42, 1.35, M.lapis);
    for (const [q, stop] of [[tail], [jaw], [head, jaw], [neck, head], [body, neck, tail]].map(l => [l[0], l.slice(1)])) { stop.forEach(k => k.removeFromParent()); bake(q); stop.forEach(k => q.add(k)); } body.removeFromParent(); bake(g); g.add(body);
    // It chews, stops to think about it, chews again, and now and then looks round at whoever is standing there
    const to = V(0, 0, 0); let turn = 0, nod = 0; const pose = (t, dt, eye) => {
      const chew = Math.max(0, Math.min(1, Math.sin(t * .34) * 3 + 1.4)), c = t * 5.2, br = Math.sin(t * 1.15); jaw.position.set(Math.sin(c) * .017 * chew, -.07 - (Math.cos(c) * .5 + .5) * .02 * chew, .06); jaw.rotation.x = (Math.cos(c) * .5 + .5) * .13 * chew;
      body.scale.set(1 + br * .009, 1 + br * .006, 1); let want = Math.sin(t * .21) * .3 + Math.sin(t * .083) * .22; if (eye) { to.copy(eye); g.worldToLocal(to); if (to.length() < 11 && to.z > -2) want = Math.max(-.8, Math.min(.8, Math.atan2(to.x, to.z))); }
      turn += (want - turn) * damp(1.3, dt); nod += (Math.sin(t * .47) * .05 + Math.max(0, Math.sin(t * .13)) ** 8 * .16 - nod) * damp(2, dt); neck.rotation.set(nod + br * .006, turn * .35, 0); head.rotation.set(-nod * .7 + Math.sin(c) * .012 * chew, turn * .65, Math.sin(t * .29) * .05); const swat = Math.max(0, Math.sin(t * .7)) ** 6; tail.rotation.set(-.05 - swat * .25, 0, Math.sin(t * 1.1) * .12 + Math.sin(t * 7) * .4 * swat);
    }; pose(4, 1, null);
    return { group: g, frame(dt, time, eye, calm) { if (!calm && time !== undefined && (!eye || eye.distanceToSquared(g.position) < 6400)) pose(time, dt, eye); } };
  }

  // ---------- Summit ----------
  function summit() {
    const g = new THREE.Group(), night = outside.userData.night ??= { value: 0 }; outside.add(g);
    const c = cat(.8); c.position.set(1.4, 55.6, -40.7); c.rotation.y = .9; g.add(c); mesh(loft([[0, .08], [.2, .08], [.26, 0], [1.36, -.04], [1.42, .02], [1.52, .08], [1.65, .08]], .52, .52), M.stone, 1.4, 53.95, -40.7, g);
    // From the ground the cat is a speck, so a single dark shape stands in for all of its pieces
    const far = new THREE.Group(); far.position.copy(c.position); far.rotation.copy(c.rotation); far.scale.copy(c.scale); c.updateMatrixWorld(true); { const inv = c.matrixWorld.clone().invert(); c.traverse(o => { if (o.isMesh) { const m = new THREE.Mesh(o.geometry, M.basalt); m.applyMatrix4(inv.clone().multiply(o.matrixWorld)); far.add(m); } }); } bake(far); g.add(far); c.visible = false; const h = mesh(new THREE.BoxGeometry(1, 1.9, 1.1), new THREE.MeshBasicMaterial({ visible: false }), 1.4, 56.4, -40.7, g); h.castShadow = false; touch(h, 'Ask how it got up here', 'topcat'); h.userData.of = [c];
    // Constellations, hidden until someone asks the stars. Points are degrees right and up from the view.
    const sky = [
      ['The Cat', [[-38, 30], [-35, 37], [-31, 33], [-27, 33], [-23, 37], [-20, 30], [-24, 24], [-34, 24], [-38, 30]]],
      ['The Free Kick', [[-10, 22], [-4, 28], [3, 32], [11, 33], [17, 30], [17, 24], [27, 24], [27, 30], [17, 30]]],
      ['The Lightning Bolt', [[37, 40], [31, 31], [37, 32], [31, 22]]],
    ].map(([name, pts]) => {
      const q = new THREE.Group(); g.add(q); q.visible = false; const to = ([a, b]) => { const y = VIEW + a * Math.PI / 180, e = (b - 13) * .86 * Math.PI / 180; return V(-Math.sin(-y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)).multiplyScalar(300).add(V(6, 57, -36)); };
      const p = pts.map(to), lm = new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, fog: false }); q.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), lm));
      const stars = p.map(v => { const s = sprite(0xe8f6ff, 9, 0); s.material.fog = false; s.position.copy(v); q.add(s); return s; });
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: sign(name, { w: 900, h: 150, size: 84, color: '#dff2ff' }), transparent: true, opacity: 0, fog: false, depthWrite: false })); const mid = pts.reduce((a, b) => [a[0] + b[0] / pts.length, a[1]], [0, Math.min(...pts.map(q => q[1])) - 4]); label.position.copy(to(mid)); label.scale.set(66, 11, 1); q.add(label);
      return { q, lm, stars, label, k: 0 };
    });
    let want = false;
    return { cat: c, toggle() { want = !want; return want; }, frame(dt, time = 0, eye, calm) { if (eye) { c.visible = eye.y > 24; far.visible = !c.visible; } night.value += ((want ? 1 : 0) - night.value) * (calm ? 1 : damp(1.6, dt)); sky.forEach((s, i) => { const ready = !i || sky[i - 1].k > .5 || !want; s.k = Math.max(0, Math.min(1, s.k + (want && ready ? dt * .7 : want ? 0 : -dt * 2))); s.q.visible = s.k > 0; s.lm.opacity = s.k * .85; s.label.material.opacity = s.k; s.stars.forEach((m, j) => { m.material.opacity = s.k * (calm ? 1 : .85 + Math.sin(time * 2.1 + j * 2.4) * .15); }); }); } };
  }
}
// The summit looks west-north-west, toward the sunset
export const VIEW = Math.atan2(-.8, .6);
