// Zayd's portrait in the hall, the camel outside, and the summit.
import * as THREE from '../lib/three.module.min.js';
import { sign, canvas, texture } from './textures.js';
import { cartouche } from './quotes.js';
import { bake, loft, height } from './outdoors.js';
import { damp } from './effects.js';
import { sculpt, limb, lump, both, field, pelt, layers, furMaterial } from './sculpt.js';
import { put, weld, moulding, bevel } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// The top of an Egyptian shaft: a rounded roll, a hollow curving out over it, and a square lip. Rings for `loft`.
const gorge = (y, h, a, out, r) => [...Array.from({ length: 8 }, (_, i) => [y + r - r * Math.cos(i / 7 * Math.PI), a + r * Math.sin(i / 7 * Math.PI)]), ...Array.from({ length: 9 }, (_, i) => [y + r * 2 + (h - r * 2) * .78 * Math.sin(i / 8 * 1.57), a + out * (1 - Math.cos(i / 8 * 1.57))]), [y + h * .8, a + out + .008], [y + h, a + out + .008]];

export function buildMore(K) {
  const { T, M, inside, outside, mesh, box, decal, touch, torch, brazier, cat, carve } = K;
  const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), sprite = (c, s, o = .8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); return m; };
  portrait(); const beast = camel(), top = summit();
  // `cats` are for the main loop to bring to life. The camel looks after itself.
  return { summit: top, camel: beast, cats: [top.cat], frame(dt, time, eye, calm) { beast.frame(dt, time, eye, calm); top.frame(dt, time, eye, calm); } };

  // ---------- The portrait, on the hall's west wall ----------
  function portrait() {
    const map = new THREE.TextureLoader().load('img/zayd.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const z = -30.1;
    // A shallow stone surround, then gilded wood: a carved outer moulding, a band of lapis, and a bead against the picture
    const W = 2.66, H = 3.335, frame = new THREE.Group(); frame.position.set(-8, 2.85, z); frame.rotation.y = Math.PI / 2; inside.add(frame);
    mesh(weld([put(moulding(W + .5, H + .5, [[.24, 0], [.24, .035], [.225, .05], [.17, .05], [.16, .04], [.15, .04], [.135, .07], [.11, .083], [.08, .083], [.06, .07], [.05, .045], [0, .045], [0, 0]])), put(new THREE.PlaneGeometry(W + .52, H + .52), 0, 0, .03)]), M.stone, 0, 0, 0, frame);
    mesh(weld([put(moulding(W + .26, H + .26, [[.13, .0], [.13, .12], [.122, .133], [.108, .136], [.1, .13], [.094, .14], [.09, .163], [.076, .182], [.056, .19], [.036, .186], [.022, .172], [.016, .152], [.012, .146], [0, .146], [0, .125]])), put(moulding(W, H, [[.05, .125], [.05, .15], [.043, .161], [.032, .166], [.021, .161], [.014, .15], [.009, .15], [0, .164], [0, .145]])), [-1, 1].map(y => [-1, 1].map(x => put(new THREE.TorusGeometry(.062, .013, 10, 32), x * (W / 2 + .188), y * (H / 2 + .188), .186)))]), M.gold, 0, 0, 0, frame);
    mesh(weld([moulding(W + .1, H + .1, [[.085, .136], [0, .136]]), [-1, 1].map(y => [-1, 1].map(x => put(new THREE.SphereGeometry(.056, 20, 12), x * (W / 2 + .188), y * (H / 2 + .188), .182, 0, 0, 0, 1, 1, .5)))]), M.lapis, 0, 0, 0, frame);
    const pic = decal(map, 2.7, 3.375, -7.85, 2.85, z, 'w', undefined, { transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3, roughness: .55 }); touch(pic, 'About me', 'about');
    carve(cartouche('𓊃𓄿𓇌𓂧', 3.9, 1.2), 3.9, 1.2, -7.985, 5.68, z, 'w');
    torch(-8, 2.8, -32.5, 'w'); for (const k of [-1, 1]) brazier(-7.2, z + k * 2.05, .95, inside, .9);
    // A slab that splits fractions the Egyptian way, across from the scribe
    const slab = new THREE.Group(); slab.position.set(-2.75, 0, -21.4); slab.rotation.y = .45; inside.add(slab); mesh(weld([put(bevel(1.36, .1, .66, .02), 0, .05), loft([[.09, .025], [.13, .025], [.15, .005], [.64, -.045], ...gorge(.64, .12, -.045, .075, .018)], .6, .25), put(bevel(1.3, .1, .8, .016), 0, .92, 0, .3), put(moulding(1.12, .62, [[.05, 0], [.045, .012], [.034, .018], [.02, .018], [.008, .01], [0, 0]]), 0, .9675, .0148, .3 - Math.PI / 2)]), M.stone, 0, 0, 0, slab); mesh(put(bevel(1.33, .028, .83, .008), 0, .888, -.009, .3), M.bronze, 0, 0, 0, slab);
    const face = decal(sign('3/4', { w: 512, h: 256, size: 130, color: '#2a1709' }), 1, .5, 0, .985, .02, 0, slab); face.rotation.x = -Math.PI / 2 + .3;
    const h = mesh(new THREE.BoxGeometry(1.4, 1.2, .9), new THREE.MeshBasicMaterial({ visible: false }), 0, .62, 0, slab); h.castShadow = false; touch(h, 'Split a fraction the Egyptian way', 'fractions'); h.userData.of = [slab];
  }

  // ---------- The camel, parked outside ----------
  function camel() {
    const { g, body, neck, head, jaw, tail, rest, lod } = makeCamel(M, Math.min(innerWidth, innerHeight) < 600); 
    // It stands on the slope: leaning by as much as the sand falls from its hind feet to its front ones
    const fore = height(9.31, 11.69), rear = height(10.11, 10.84), fall = (rear - fore) / 1.165; g.position.set(9.4, fore + fall * .125 - .012, 11.6); g.rotation.set(Math.atan(fall), -.75, 0, 'YXZ'); g.scale.setScalar(1.25); outside.add(g); g.updateMatrixWorld(true);
    // The shade that gathers under its feet and belly, laid over the dune
    const P = [], C = [], I = [], at = V(0, 0, 0); for (const [x, z, r, k] of [[.138, .1, .27, .62], [-.138, .1, .27, .62], [.137, -.83, .25, .62], [-.137, -.83, .25, .62], [0, -.36, 1, .38]]) { const s = P.length / 3; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 16; j++) { const a = j / 8 * Math.PI, q = r * i / 8; at.set(x + Math.cos(a) * q * .8, 0, z + Math.sin(a) * q); g.localToWorld(at); P.push(at.x, height(at.x, at.z) + .012, at.z); C.push(1, 1, 1, k * Math.min(1, 1.7 - i * .2125)); if (i < 8 && j < 16) { const n = s + i * 17 + j; I.push(n, n + 1, n + 17, n + 1, n + 18, n + 17); } } }
    const shade = new THREE.BufferGeometry(); shade.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); shade.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); shade.setIndex(I); outside.add(new THREE.Mesh(shade, new THREE.MeshBasicMaterial({ color: 0x140b06, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })));
    // It chews, stops to think about it, chews again, and now and then looks round at whoever is standing there
    const to = V(0, 0, 0); let turn = 0, nod = 0; const pose = (t, dt, eye) => {
      const chew = Math.max(0, Math.min(1, Math.sin(t * .34) * 3 + 1.4)), c = t * 5.2, br = Math.sin(t * 1.15); jaw.position.set(Math.sin(c) * .011 * chew, rest.y - (Math.cos(c) * .5 + .5) * .004 * chew, rest.z); jaw.rotation.x = (Math.cos(c) * .5 + .5) * .1 * chew;
      body.scale.set(1 + br * .009, 1 + br * .006, 1); let want = Math.sin(t * .21) * .3 + Math.sin(t * .083) * .22; if (eye) { to.copy(eye); g.worldToLocal(to); if (to.length() < 11 && to.z > -2) want = Math.max(-.8, Math.min(.8, Math.atan2(to.x, to.z))); }
      turn += (want - turn) * damp(1.3, dt); nod += (Math.sin(t * .47) * .05 + Math.max(0, Math.sin(t * .13)) ** 8 * .16 - nod) * damp(2, dt); neck.rotation.set(nod + br * .006, turn * .35, 0); head.rotation.set(-nod * .7 + Math.sin(c) * .012 * chew, turn * .65, Math.sin(t * .29) * .05); const swat = Math.max(0, Math.sin(t * .7)) ** 6; tail.rotation.set(-.05 - swat * .25, 0, Math.sin(t * 1.1) * .12 + Math.sin(t * 7) * .4 * swat);
    }; pose(4, 1, null);
    return { group: g, frame(dt, time, eye, calm) { if (eye) lod(eye.distanceTo(g.position)); if (!calm && time !== undefined && (!eye || eye.distanceToSquared(g.position) < 6400)) pose(time, dt, eye); } };
  }

  // ---------- Summit ----------
  function summit() {
    const g = new THREE.Group(), night = outside.userData.night ??= { value: 0 }; outside.add(g);
    const c = cat(.8); c.position.set(1.4, 55.6, -40.7); c.rotation.y = .9; g.add(c); mesh(weld([put(bevel(1.24, .16, 1.24, .025), 0, .08), put(bevel(1.14, .12, 1.14, .02), 0, .215), loft([[.27, .02], [.3, .02], [.325, 0], [1.24, -.045], ...gorge(1.24, .26, -.045, .115, .03)], .52, .52), put(bevel(1.2, .07, 1.2, .014), 0, 1.615)]), M.stone, 1.4, 53.95, -40.7, g);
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

// ---------- The camel ----------
// One skin over the whole animal, bent by joints inside it, so nothing shows where the neck meets the chest.
// Lengths are before the 1.25 scale it is given outside. +z is forward.
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
const speck = (x, y = 0, z = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); }, blotch = (x, y, z) => (Math.sin(x * 9.1 + y * 4.3 + 1) + Math.sin(y * 7.7 - z * 5.9) + Math.sin(z * 11.3 + x * 5.1 + 2) + Math.sin(y * 17 + z * 13 + x * 19) * .6) / 7 + .5;
const NECK = V(0, 1.13, .2), POLL = V(0, 1.655, .63), CHIN = V(0, 1.62, .675), RUMP = V(0, 1.27, -1.0);
const spine = new THREE.CatmullRomCurve3([V(0, 1.14, .1), V(0, 1.055, .34), V(0, 1.12, .53), V(0, 1.35, .615), V(0, 1.55, .61), V(0, 1.66, .64)]), bones = spine.getSpacedPoints(10);
const alongNeck = (x, y, z) => { let best = 9, at = 0; for (let i = 0; i < 10; i++) { const a = bones[i], b = bones[i + 1], by = b.y - a.y, bz = b.z - a.z, h = clamp(((y - a.y) * by + (z - a.z) * bz) / (by * by + bz * bz)), d = Math.hypot(y - a.y - by * h, z - a.z - bz * h); if (d < best) { best = d; at = (i + h) / 10; } } return at; };
const girth = s => lerp(.15, .064, step(0, .75, s)); // half the neck's thickness

function camelParts() {
  const H = (x, y, z) => [x, POLL.y + y, POLL.z + z], neck = [], K = { k: .05 };
  for (let i = 0; i < 10; i++) { const a = bones[i], b = bones[i + 1], r = girth(i / 10), q = girth((i + 1) / 10); neck.push(limb([0, a.y, a.z], [0, b.y, b.z], r * .86, q * .86, { k: .03 })); const t = V(0, b.y - a.y, b.z - a.z).normalize(), o = r * .42; neck.push(limb([0, a.y - t.z * o, a.z + t.y * o], [0, b.y - t.z * o, b.z + t.y * o], r * .62, q * .62, { k: .05 })); } // deeper than it is wide, with the windpipe in front
  const trunk = [
    lump([0, 1.15, -.2], [.235, .3, .42], { k: .1 }), lump([0, 1.1, .02], [.19, .3, .24], { k: .12 }), lump([0, 1.235, -.58], [.195, .2, .34], { k: .12 }), lump([0, 1.24, -.84], [.165, .185, .19], { k: .1 }),
    lump([0, 1.45, -.4], [.135, .245, .285], { k: .17, turn: [-.1, 0, 0] }), lump([0, 1.36, -.06], [.085, .13, .2], { k: .12 }), lump([0, .835, .05], [.06, .035, .1], { k: .05 }),
    ...both(limb([.13, 1.32, -.1], [.165, 1.0, .06], .085, .085, { k: .1 }), lump([.115, 1.33, -.86], [.045, .04, .07], { k: .08 }), limb([.13, 1.2, -.86], [.135, .95, -.73], .115, .088, { k: .09 })),
  ];
  const top = both(limb([.16, 1.0, .02], [.148, .74, .035], .088, .062, { k: .06 }), limb([.148, .74, .035], [.14, .52, .06], .062, .045, { k: .04 }), lump([.165, .95, -.05], [.045, .06, .05], K),
    limb([.137, .95, -.73], [.137, .76, -.8], .086, .062, { k: .06 }), limb([.137, .76, -.8], [.137, .58, -.9], .06, .042, { k: .04 }), limb([.137, .72, -.9], [.137, .58, -.93], .012, .02, { k: .04 }));
  const paw = (x, z) => [lump([x, .04, z + .005], [.05, .045, .062], { k: .04 }), ...[-1, 1].map(s => lump([x + s * .03, .025, z + .03], [.037, .03, .07], { k: .026, turn: [.08, s * .1, 0] }))];
  const front = [limb([.14, .56, .055], [.138, .5, .065], .049, .046, { k: .03 }), lump([.138, .475, .072], [.052, .062, .05], { k: .03 }), limb([.138, .45, .062], [.138, .15, .05], .037, .03, { k: .03 }), limb([.138, .45, .04], [.138, .15, .03], .02, .018, { k: .03 }), lump([.138, .125, .05], [.042, .045, .042], { k: .03 }), limb([.138, .12, .05], [.138, .05, .08], .033, .036, { k: .03 }), ...paw(.138, .085)];
  const hind = [limb([.137, .62, -.875], [.137, .56, -.905], .046, .041, { k: .03 }), limb([.137, .62, -.92], [.137, .56, -.935], .017, .021, { k: .03 }), lump([.137, .54, -.91], [.041, .055, .05], { k: .03 }), limb([.137, .52, -.9], [.137, .15, -.865], .035, .028, { k: .03 }), limb([.137, .52, -.925], [.137, .15, -.885], .018, .016, { k: .03 }), lump([.137, .125, -.865], [.038, .043, .04], { k: .03 }), limb([.137, .12, -.865], [.137, .05, -.84], .031, .034, { k: .03 }), ...paw(.137, -.835)];
  const skull = [
    ...neck.slice(-4), lump(H(0, .035, .01), [.062, .06, .09], { k: .04 }), limb(H(0, .03, .06), H(0, -.022, .25), .054, .036, { k: .03 }), limb(H(0, .058, .06), H(0, .002, .25), .03, .025, { k: .03 }), lump(H(0, -.02, .265), [.043, .037, .055], { k: .03 }),
    ...both(lump(H(.043, .058, .062), [.027, .02, .04], { k: .025, turn: [0, .25, 0] }), lump(H(.04, -.012, .04), [.032, .055, .065], { k: .035 }), limb(H(.052, .012, .06), H(.034, -.012, .17), .016, .012, { k: .03 }), lump(H(.0205, -.049, .297), [.0205, .032, .031], { k: .01 }),
      lump(H(.029, -.004, .285), [.014, .018, .026], { k: .018 }), lump(H(.066, .036, .073), [.011, .016, .021], { k: .008, cut: true }), limb(H(.057, .058, .058), H(.063, .055, .094), .0085, .007, { k: .008 }), limb(H(.057, .02, .062), H(.06, .02, .09), .007, .006, { k: .01 }),
      lump(H(.06, .098, -.035), [.02, .042, .012], { k: .015, turn: [-.35, .55, -.5] }), lump(H(.066, .1, -.02), [.0105, .028, .009], { k: .008, cut: true, turn: [-.35, .55, -.5] }), limb(H(.022, -.011, .318), H(.034, .007, .296), .0035, .005, { k: .006, cut: true })),
    lump(H(0, -.05, .33), [.004, .034, .026], { k: .006, cut: true }),
  ];
  const chops = [limb(H(0, -.052, .07), H(0, -.078, .2), .034, .024, { k: .03 }), limb(H(0, -.078, .2), H(0, -.078, .262), .024, .021, { k: .02 }), lump(H(0, -.083, .285), [.026, .017, .03], { k: .02, turn: [-.15, 0, 0] }), ...both(limb(H(.03, -.03, .04), H(.015, -.066, .19), .024, .014, { k: .03 }))];
  const tail = [limb([0, 1.29, -.95], [0, 1.2, -1.035], .036, .03, { k: .03 }), limb([0, 1.2, -1.035], [0, .84, -1.06], .026, .012, { k: .02 }), lump([0, .8, -1.06], [.019, .085, .021], { k: .03 })];
  return { trunk, bare: skull.filter(p => !(p.c && p.c[1] > POLL.y + .09)), body: [...trunk, ...neck, ...top], front, hind, skull, chops, tail };
}

// Where the cloth covers it no hair is grown, and none is drawn
const RUG = { z0: -.77, z1: -.06, low: .97 }, covered = (x, y, z) => z > RUG.z0 + .03 && z < RUG.z1 - .03 && y > RUG.low + .1 + (x === 0 ? 1 : 0);
const SAND = [.37, .232, .125], PALE = [.46, .325, .2], WOOL = [.095, .053, .029], HIDE = [.075, .05, .038], DUST = [.42, .295, .175];
const toward = (c, d, k) => { for (let i = 0; i < 3; i++) c[i] = lerp(c[i], d[i], k); };
function coat(kind, shape) {
  const solid = field(shape), eye = [.064, POLL.y + .036, POLL.z + .073];
  return (x, y, z, nx, ny, nz, c) => {
    const m = blotch(x, y, z), tuft = speck(x, y, z), ax = Math.abs(x), hz = z - POLL.z, hy = y - POLL.y; c[0] = SAND[0]; c[1] = SAND[1]; c[2] = SAND[2]; let long = .013;
    toward(c, PALE, .55 * step(.2, -.8, ny) * (kind === 'body' ? 1 : .5));
    if (kind === 'body') {
      const s = z > .1 && y > .9 ? alongNeck(x, y, z) : 0, on = step(.2, .55, s), mane = on * step(.35, .85, Math.hypot(ny, nz)), hump = step(1.44, 1.62, y - m * .06) * step(.05, -.12, z), yoke = step(.3, .1, Math.hypot((y - 1.33) * .75, z - .0)) * step(1.0, 1.15, y), brisket = step(.0, .12, z) * step(.5, .9, nz - ny * .3) * step(.85, 1, y) * (1 - on);
      const w = clamp(Math.max(mane * lerp(.6, .8, s), hump, yoke * .6, brisket * .6) * (.75 + m * .5)); toward(c, WOOL, w * .85); long = lerp(.013, .03, w); long = lerp(long, .012, step(.8, 1, s));
      if (y < .9) { const l = step(.95, .6, y); toward(c, DUST, l * .4); long = lerp(long, .007, l); }
      if (y < .87 && ax < .07) { toward(c, HIDE, .8); long = 0; } if (covered(x, y, z)) long = 0;
    } else if (kind === 'leg') {
      long = .006; toward(c, DUST, step(.5, .05, y) * .75); const knee = z > -.4 ? step(.06, .03, Math.hypot(y - .47, (z - .12) * .8)) : step(.05, .02, Math.hypot(y - .56, z + .96)); toward(c, HIDE, knee * .65); if (knee > .3) long = .002;
      toward(c, WOOL, step(.05, .0, Math.abs(y - .13)) * (nz < 0 ? .5 : .15)); if (y < .075) { long = 0; toward(c, HIDE, step(.03, .012, y) * .6); } if (y < .05 && Math.abs(ax - .1375) < .007 && nz > 0) toward(c, HIDE, .8);
    } else if (kind === 'head') {
      const s = alongNeck(x, y, z); long = lerp(.013, .0045, step(-.03, .06, hz)); if (hz < .02) { const w = step(.35, .85, Math.hypot(ny, nz)) * step(.06, -.04, hz) * .8; toward(c, WOOL, w * (.6 + m * .4)); long = lerp(long, .03, w * (hy > .06 || hy < -.03 ? 1 : .3)); }
      toward(c, PALE, .35 * step(.16, .28, hz)); const e = Math.hypot(ax - eye[0], (y - eye[1]) * 1.1, (z - eye[2]) * .85); toward(c, PALE, .35 * step(.05, .033, e)); toward(c, HIDE, .8 * step(.0265, .0205, e)); if (e < .025) long = 0;
      const q = clamp(((ax - .021) * .014 + (hy + .012) * .02 - (hz - .315) * .024) / .00117), slit = Math.hypot(ax - .021 - q * .014, hy + .012 - q * .02, hz - .315 + q * .024); toward(c, HIDE, .95 * step(.0095, .004, slit)); if (hz > .235) long = lerp(.0045, .002, step(.24, .29, hz)); if (ax < .0065 && hz > .29 && hy < -.015) toward(c, HIDE, .8); toward(c, HIDE, .8 * step(-.058, -.07, hy) * step(.12, .2, hz)); // lips and the split between them
      if (hy > .07 && ax > .035 && hz < 0) { long = .0045; if (solid(x + Math.sign(x) * .012, y, z + .014) < .002) toward(c, HIDE, .45); }
    } else if (kind === 'jaw') { long = .005; toward(c, PALE, .4); if (ny > .45) { toward(c, HIDE, .95); long = 0; } if (hz > .25) { long = .002; toward(c, HIDE, .35 * step(.27, .31, hz)); } if (hz < .16 && ny < 0) { long = .016; toward(c, WOOL, .35); } }
    else { long = .006; const t = step(.98, .86, y); toward(c, WOOL, .3 + t * .6); long = lerp(long, .03, t); }
    const dim = lerp(kind === 'body' ? .55 : .35, 1, clamp(solid(x + nx * .07, y + ny * .07, z + nz * .07) / .06)) * lerp(.8, 1.16, m) * (kind === 'body' ? lerp(.76, 1.22, tuft) : lerp(.92, 1.08, tuft)); c[0] *= dim; c[1] *= dim; c[2] *= dim; c[3] = long * (kind === 'body' ? lerp(.6, 1.25, tuft) : 1); // wool sits in tufts
  };
}
// Which joints move a point: [trunk, neck, head, jaw, tail]
const joints = (kind, x, y, z) => { if (kind === 'jaw') return [3, 0, 0, 1, 0, 0]; if (kind === 'tail') { const k = step(1.27, 1.16, y); return [0, 4, 0, 1 - k, k, 0]; } if (kind === 'leg' || z < .1 || y < .8) return [0, 1, 2, 1, 0, 0]; if (z - POLL.z > .07) return [0, 1, 2, 0, 0, 1]; const s = alongNeck(x, y, z), n = step(.08, .62, s), h = step(.76, .97, s); return [0, 1, 2, 1 - n, n * (1 - h), n * h]; };
function fuse(list) { // joins skins and cloth, and notes which joints move each point. `list` is [shape, kind or fn]
  const keys = { position: 3, normal: 3, uv: 2, color: 3, ...(list[0][0].attributes.hair && { hair: 4 }) }, n = list.reduce((s, [g]) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), I = []; let base = 0;
  for (const k in keys) { const a = new Float32Array(n * keys[k]); let at = 0; for (const [g] of list) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, keys[k])); }
  const who = new Uint16Array(n * 4), how = new Float32Array(n * 4); for (const [g, kind] of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const j = typeof kind === 'function' ? kind(i, p) : joints(kind, p.getX(i), p.getY(i), p.getZ(i)); who.set([j[0], j[1], j[2]], (base + i) * 4); how.set([j[3], j[4], j[5]], (base + i) * 4); } for (const i of g.index.array) I.push(i + base); base += p.count; }
  out.setAttribute('skinIndex', new THREE.BufferAttribute(who, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(how, 4)); out.setIndex(I); return out;
}

// Woven wool: bands and diamonds in madder, indigo, ochre and undyed yarn, thread by thread. The top eighth is plain, for dyed things.
function weave() {
  const S = 512, c = canvas(S), g = c.getContext('2d'), d = g.createImageData(S, S), P = { m: [122, 34, 27], i: [30, 42, 72], o: [181, 128, 56], c: [208, 190, 156], k: [46, 30, 24], w: [232, 232, 232] };
  const grit = Float32Array.from({ length: 4096 }, (_, i) => speck(i)), worn = Float32Array.from({ length: 256 }, (_, i) => .86 + .22 * blotch((i & 15) * .38, (i >> 4) * .29, 1));
  const at = (u, v) => { // u across, v from the spine (0) to the hem (1)
    if (v > .955) return 'k'; if (v > .935) return 'c'; const tri = (n, q) => Math.abs(((u * n) % 1) - .5) * 2 + Math.abs(q) * 2; // 0 in the middle of a diamond, over 1 outside it
    if (v > .62 && v < .9) { const q = (v - .76) / .28, t = tri(5, q); return Math.abs(q) > .47 ? 'o' : t < .22 ? 'c' : t < .45 ? 'm' : t < .72 ? 'o' : t < .92 ? 'k' : t < 1.06 ? 'c' : 'i'; }
    const r = v < .62 ? v / .62 : (v - .9) / .035; if (v >= .9) return r < .5 ? 'm' : 'i'; const b = (r * 4) % 1; if (b > .9) return 'c'; if (b > .84) return 'k'; if (b > .76) return 'o'; if (b < .06) return 'k'; if (b > .3 && b < .52) { const t = tri(16, (b - .41) / .22); return t < .5 ? 'o' : t < .95 ? 'k' : 'm'; } return 'm'; };
  for (let y = 0; y < S; y++) { const v = y / S, thread = speck(y >> 1, 3) * .16, row = v < .125; for (let x = 0; x < S; x++) {
    const jog = (grit[(x >> 2) * 37 + (y >> 2) * 151 & 4095] - .5) * .004, q = P[row ? 'w' : at(x / S, (v - .125) / .875 + jog)], twill = ((x + (y >> 1) * 2) & 3) < 2 ? 1.05 : .9, k = (.86 + thread) * twill * (.93 + grit[x * 73 + y * 1231 & 4095] * .14) * (row ? 1 : worn[(y >> 5) * 16 + (x >> 5)] * (1 - x % 32 / 32) + worn[(y >> 5) * 16 + Math.min(15, (x >> 5) + 1)] * (x % 32 / 32)), i = (y * S + x) * 4;
    d.data[i] = q[0] * k + 5; d.data[i + 1] = q[1] * k + 4; d.data[i + 2] = q[2] * k + 3; d.data[i + 3] = 255; } }
  g.putImageData(d, 0, 0); const map = texture(c, { repeat: false }); map.flipY = false;
  const b = canvas(64), h = b.getContext('2d'), e = h.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const over = ((x >> 3) + (y >> 3)) & 1, u = (x % 8 - 3.5) / 4, v = (y % 8 - 3.5) / 4, i = (y * 64 + x) * 4; e.data[i] = 128 + (over ? v * 20 : u * 80); e.data[i + 1] = 128 - (over ? v * 80 : u * 20); e.data[i + 2] = 225; e.data[i + 3] = 255; } h.putImageData(e, 0, 0); const normalMap = texture(b, { color: false }); normalMap.repeat.set(22, 22);
  return { map, normalMap };
}

// Tack: everything is laid on the animal's own surface, so it fits
function tack(P) {
  const list = [], hide = field(P.trunk), face = field([...P.bare, ...P.chops]), dye = (g, c, at) => { const n = g.attributes.position.count, col = new Float32Array(n * 3), uv = g.attributes.uv; for (let i = 0; i < n; i++) { const p = g.attributes.position, s = lerp(.8, 1.15, speck(Math.round(p.getX(i) * 60), Math.round(p.getY(i) * 60), Math.round(p.getZ(i) * 60))); col.set([c[0] * s, c[1] * s, c[2] * s], i * 3); if (at) uv.setXY(i, .1 + uv.getX(i) % 1 * .8, .02 + (uv.getY(i) % 1) * .08); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const land = (f, o, d, R, gap) => { let t = R; for (let i = 0; i < 60; i++) { const e = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) - gap; if (e < .0008 || t < .005) break; t -= e * .75; } return V(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); };
  const rigid = j => () => [j, 0, 0, 1, 0, 0], RED = [.2, .03, .022], JUTE = [.42, .3, .17], INK = [.03, .045, .09], CREAM = [.55, .46, .33], TAN = [.17, .085, .04];
  // Three strands twisted together
  const rope = (pts, r, closed = false, color = JUTE) => { const c = new THREE.CatmullRomCurve3(pts, closed), L = c.getLength(), n = Math.ceil(L / (r * 1.5)), g = new THREE.TubeGeometry(c, n, r, 7, closed), p = g.attributes.position, m = V(0, 0, 0), v = V(0, 0, 0); for (let i = 0; i <= n; i++) { c.getPointAt((i / n) % (closed ? 1 : 1.0001), m); for (let j = 0; j <= 7; j++) { const k = i * 8 + j; v.fromBufferAttribute(p, k).sub(m).multiplyScalar(1 + .24 * Math.cos(3 * j / 7 * 6.2832 + i * 1.5)).add(m); p.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return dye(g, color, true); };
  // A cloth laid over the back: rays find the hide, and past its widest point the cloth hangs straight
  const drape = (z0, z1, long, gap, nz, nu, shape) => { const p = [], uv = [], I = [], ends = [[], []];
    for (let j = 0; j <= nz; j++) { const kz = j / nz, z = lerp(z0, z1, kz), rows = [], L = long(z, kz), O = [0, 1.18, z]; let wide = 0, len = [0]; for (let i = 0; i <= 44; i++) { const a = i / 44 * 1.95, q = land(hide, O, [Math.sin(a), Math.cos(a), 0], .75, gap); if (a > .7) { if (q.x < wide) q.x = wide; wide = Math.max(wide, q.x); } rows.push(q); if (i) len.push(len[i - 1] + q.distanceTo(rows[i - 1])); } const last = rows[44]; rows.push(V(last.x + .015, last.y - .6, z)); len.push(len[44] + .6);
      for (let i = -nu; i <= nu; i++) { const s = Math.abs(i) / nu, at = s * L; let k = 1; while (len[k] < at) k++; const q = rows[k - 1].clone().lerp(rows[k], (at - len[k - 1]) / (len[k] - len[k - 1])), side = Math.sign(i) || 1; q.x *= side; shape(q, s, kz, side, z); p.push(q.x, q.y, q.z); uv.push(kz, .125 + s * .875); if (Math.abs(i) === nu) ends[i > 0 ? 1 : 0].push(q); } }
    const w = nu * 2 + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return { g, ends }; };
  const rug = drape(RUG.z0, RUG.z1, z => .6 + .17 * Math.exp(-(((z + .4) / .17) ** 2)), .014, 40, 34, (q, s, kz, side, z) => { const f = step(.55, 1, s); q.x += side * f * (Math.sin(z * 31 + side) * .011 + Math.sin(z * 67 + side * 2) * .005 + .012); q.y += Math.sin(kz * 9 + side) * .006 * f + Math.sin(z * 40 + s * 9) * .0018; });
  list.push([dye(rug.g, [1, 1, 1]), rigid(0)]);
  for (const e of rug.ends) { list.push([rope(e, .007, false, CREAM), rigid(0)]); // a bound hem, and tassels under it
    const c = new THREE.CatmullRomCurve3(e); for (let i = 0; i <= 17; i++) { const q = c.getPointAt((i + .3) / 17.6), l = .075 + speck(i, e[0].x) * .02, col = [RED, INK, JUTE, CREAM][i % 4], t = new THREE.CylinderGeometry(.006, .0125, l, 7, 3, true), k = new THREE.SphereGeometry(.0095, 8, 6), lean = (speck(i, 7) - .5) * .25; const p = t.attributes.position; for (let v = 0; v < p.count; v++) if (p.getY(v) < 0) { const w = 1 + .35 * Math.cos(Math.atan2(p.getZ(v), p.getX(v)) * 3 + i); p.setX(v, p.getX(v) * w); p.setZ(v, p.getZ(v) * w); } t.rotateX(lean); t.translate(q.x, q.y - l / 2 - .012, q.z); k.translate(q.x, q.y - .013, q.z); list.push([dye(t, col, true), rigid(0)], [dye(k, col.map(v => v * .8), true), rigid(0)]); } }
  // A quilted cushion across the hump
  const pad = drape(-.64, -.18, () => .23, .02, 26, 18, (q, s, kz, side, z) => { const a = Math.abs(kz * 2 - 1), puff = (1 - s ** 7) * (1 - a ** 7), quilt = Math.abs(Math.sin(kz * Math.PI * 5)) ** .5, n = V(q.x, Math.max(.05, q.y - 1.3), 0).normalize(); q.addScaledVector(n, .036 * puff * (.62 + .38 * quilt) + .004); });
  const flat = dye(pad.g, RED.map(v => v * 1.2), true); { const u = flat.attributes.uv, p = flat.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, .1 + (p.getZ(i) + .7) * 1.3, .015 + Math.abs(p.getX(i)) * .3); } list.push([flat, rigid(0)]);
  // The girth, and the halter
  const ring = (f, o, n, gap, R, dir) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return land(f, o, dir(a), R, gap); });
  for (const dz of [0, .024]) list.push([rope(ring(hide, [0, 1.15, -.13 + dz], 30, .01, .6, a => [Math.sin(a), Math.cos(a), 0]), .011, true, TAN), rigid(0)]);
  const h = (x, y, z) => [x, POLL.y + y, POLL.z + z], nose = ring(face, h(0, -.035, .19), 20, .006, .16, a => [Math.sin(a), Math.cos(a), Math.cos(a) * -.12]), crown = ring(face, h(0, .0, -.0), 24, .008, .2, a => [Math.sin(a), Math.cos(a) * .9, Math.cos(a) * -.5]);
  list.push([rope(nose, .0065, true, RED), rigid(2)], [rope(nose.map(q => q.clone().add(V(0, .003, -.014))), .0065, true, CREAM), rigid(2)], [rope(crown, .0065, true, RED), rigid(2)]);
  for (const s of [-1, 1]) { list.push([rope([0, .2, .4, .6, .8, 1].map(k => land(face, h(0, lerp(.0, -.03, k), lerp(-.01, .183, k)), [s, 0, 0], .16, .007)), .006, false, RED), rigid(2)]); const q = nose[s > 0 ? 5 : 15], k = new THREE.TorusGeometry(.012, .0032, 7, 16); k.rotateY(Math.PI / 2); k.translate(q.x + s * .004, q.y, q.z); list.push([dye(k, [.3, .22, .1], true), rigid(2)]); }
  // Woollen bobbles on the brow, and a neck cord with a bell
  for (let i = -2; i <= 2; i++) { const q = land(face, h(0, .03, .05), [i * .24, 1, -.1], .16, .008), b = new THREE.IcosahedronGeometry(.0125, 2); const p = b.attributes.position; b.setIndex([...Array(p.count).keys()]); for (let v = 0; v < p.count; v++) { const w = lerp(.88, 1.1, speck(Math.round(p.getX(v) * 3e3), Math.round(p.getY(v) * 3e3), Math.round(p.getZ(v) * 3e3))); p.setXYZ(v, p.getX(v) * w, p.getY(v) * w, p.getZ(v) * w); } b.translate(q.x, q.y, q.z); list.push([dye(b, [RED, TAN, CREAM, TAN, RED][i + 2], true), rigid(2)]); }
  // The lead: from under the chin it swings beside the neck and is tied to the saddle, so it gives as the head turns
  const lead = rope([V(0, POLL.y - .1, POLL.z + .175), V(.03, 1.44, .82), V(.13, 1.2, .75), V(.2, 1.08, .5), V(.225, 1.17, .22), V(.2, 1.4, .0), V(.09, 1.58, -.1), V(.02, 1.62, -.13)], .0085); list.push([lead, (i, p) => { const k = Math.floor(i / 8) * 8 / p.count, a = step(.02, .3, k), b = step(.25, .8, k); return [2, 1, 0, 1 - a, a * (1 - b), a * b]; }]);
  // Two rows of long lashes
  for (const s of [-1, 1]) for (const row of [0, 1]) for (let i = 0; i < 13; i++) { const u = i / 12, a = (u - .5) * 2, root = V(s * (.069 - a * a * .003), POLL.y + .053 - a * a * .008 - row * .003, POLL.z + .073 + a * .021), l = .021 * (1 - a * a * .35) * (row ? .75 : 1), tip = root.clone().add(V(s * l * .95, -l * (.02 + row * .25), a * l * .6)), mid = root.clone().lerp(tip, .5).add(V(s * .002, .0035, 0)), g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(root, mid, tip), 4, .0009, 3); const p = g.attributes.position; for (let k = 16; k < 20; k++) p.setXYZ(k, tip.x, tip.y, tip.z); list.push([dye(g, [.02, .013, .01], true), rigid(2)]); }
  return fuse(list);
}
function saddle() { // two wooden trestles, one each side of the hump, held apart by rails
  const out = [], stick = (a, b, r, q = r, flat = 1) => { const A = V(...a), d = V(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(q, r, l, 12, 4); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * flat); const w = 1 + .05 * Math.sin(p.getY(i) * 37 + r * 900); p.setX(i, p.getX(i) * w); u.setXY(i, u.getY(i) * l * .9, u.getX(i) * .22); } g.computeVertexNormals(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(...A.addScaledVector(d, l / 2).toArray()); out.push(g); };
  for (const [z, top, foot] of [[-.115, 1.6, 1.25], [-.685, 1.55, 1.25]]) { for (const s of [-1, 1]) { const l = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-s * .045, top + .03, z), V(s * .06, top - .06, z), V(s * .2, 1.42, z), V(s * .278, foot, z), V(s * .284, foot - .05, z)]), 22, .019, 9); const u = l.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .2); out.push(l); } stick([0, top - .06, z], [0, top + .15, z], .02, .016); const k = new THREE.SphereGeometry(.031, 18, 12); k.scale(1, .8, 1); k.translate(0, top + .165, z); out.push(k); const c = new THREE.TorusGeometry(.021, .007, 8, 18); c.rotateX(Math.PI / 2); c.translate(0, top + .125, z); out.push(c); }
  for (const s of [-1, 1]) for (const [x, y] of [[.296, 1.255], [.243, 1.375]]) stick([s * x, y, -.735], [s * x, y, -.07], .016); return weld(out);
}

export function makeCamel(M, low) {
  const P = camelParts(), g = new THREE.Group(), part = (at, to, base = V(0, 0, 0)) => { const b = new THREE.Bone(); b.position.copy(at).sub(base); to.add(b); return b; }, z = low ? 1.35 : 1;
  const body = part(V(0, 0, 0), g), neck = part(NECK, body), head = part(POLL, neck, NECK), jaw = part(CHIN, head, POLL), tail = part(RUMP, body), rest = jaw.position.clone();
  const cut = (parts, cell, kind, comb, all = parts) => [sculpt(parts, { cell: cell * z, paint: coat(kind, all), comb }), kind], leg = p => cut(p, .0145, 'leg', [0, -1, -.15]), mirror = ([s, kind]) => { const m = s.clone(); for (const k of ['position', 'normal', 'hair']) { const a = m.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } const I = m.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return [m, kind]; };
  const f = leg(P.front), h = leg(P.hind), hide = fuse([cut(P.body, .027, 'body', [0, -.6, -.75], [...P.trunk, ...P.body.slice(-12)]), f, mirror(f), h, mirror(h), cut(P.skull, .0088, 'head', [0, -.25, -.95]), cut(P.chops, .0085, 'jaw', [0, -.3, -.9]), cut(P.tail, .011, 'tail', [0, -1, 0])]);
  g.updateMatrixWorld(true); const bonesIn = new THREE.Skeleton([body, neck, head, jaw, tail]), reach = new THREE.Sphere(V(0, .95, -.1), 1.5), wear = (geo, mat, shade) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(bonesIn, new THREE.Matrix4()); m.boundingSphere = reach; m.castShadow = shade; m.receiveShadow = true; m.userData.loose = true; g.add(m); return m; };
  const under = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), skin = wear(hide, under, true); skin.name = 'skin';
  // Only the parts with hair on them get shells
  const hairy = new THREE.BufferGeometry(), I = hide.index.array, w = hide.attributes.hair, keep = []; for (const k in hide.attributes) hairy.setAttribute(k, hide.attributes[k]); for (let i = 0; i < I.length; i += 3) if (w.getW(I[i]) + w.getW(I[i + 1]) + w.getW(I[i + 2]) > .004) keep.push(I[i], I[i + 1], I[i + 2]); hairy.setIndex(keep);
  const shells = low ? 6 : 10, coats = pelt(hairy, shells); for (const k of ['skinIndex', 'skinWeight']) coats.setAttribute(k, hide.attributes[k]); const hairs = furMaterial({ thick: .005, lie: 1.25, gloss: .28, key: 'camel' }), grow = hairs.onBeforeCompile, fur = wear(coats, hairs, false);
  hairs.onBeforeCompile = s => { grow(s); s.fragmentShader = s.fragmentShader.replace('vRoot/0.00500', 'vRoot/(vLong<.0062?.0023:.005)').replace('mix(mix(.72,1.3,id),1.,far*.7)', 'mix(mix(.72,1.3,id),mix(.74,1.26,hs(floor(q*vec3(.4,.3,.3)))),far)'); }; // the short hair of the face and legs is finer, and from further off locks of hair still show
  wear(tack(P), new THREE.MeshStandardMaterial({ ...weave(), vertexColors: true, roughness: .95, side: THREE.DoubleSide, normalScale: new THREE.Vector2(.5, .5) }), true);
  const wood = new THREE.Mesh(saddle(), M.wood); wood.castShadow = wood.receiveShadow = true; body.add(wood);
  const eyes = new THREE.Mesh(weld([-1, 1].map(s => put(new THREE.SphereGeometry(.0185, 24, 18), s * .0515, .036, .074))), new THREE.MeshPhysicalMaterial({ color: 0x1c0a04, roughness: .06, envMapIntensity: 1.6 })); head.add(eyes);
  return { g, body, neck, head, jaw, tail, rest, lod(d) { const k = clamp((21 - d) / 12); fur.visible = k > .02; coats.instanceCount = layers(Math.max(2, Math.ceil(shells * k))); under.color.setScalar(lerp(.92, .55, k)); } };
}
