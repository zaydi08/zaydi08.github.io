// The cats. They breathe, sway their tails, flick an ear, blink when they feel like it, and look at the visitor.
import * as THREE from '../lib/three.module.min.js';
import { damp } from './effects.js';
import { put, weld } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let count = 0, eyeM;

// Every cat is cut from the same shapes, welded wherever nothing between them moves, so a cat is a handful of draw calls
const cut = {}, shape = (k, make) => (cut[k] ??= make());
const ball = (r, a, b, ...at) => put(new THREE.SphereGeometry(r, a, b), ...at), tube = (r, ...pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 20, r, 10);

export function makeCat(M, mesh, scale = 1) {
  const g = new THREE.Group(), b = M.basalt, torso = new THREE.Group(); g.add(torso);
  mesh(shape('body', () => weld([put(new THREE.LatheGeometry([[0, 0], [.5, 0], [.56, .15], [.52, .4], [.4, .75], [.3, 1.05], [.24, 1.3], [.2, 1.45], [0, 1.5]].map(p => new THREE.Vector2(...p)), 32), 0, 0, 0, 0, 0, 0, .82, 1, 1), ball(.27, 24, 18, 0, .95, .16, 0, 0, 0, 1.05, 1.45, 1)])), b, 0, 0, 0, torso);
  // Legs, paws and haunches. The tail wraps round to the front. Its last stretch hangs from its own joint so it can sway.
  const legs = mesh(shape('legs', () => weld([[-1, 1].map(s => [put(new THREE.CylinderGeometry(.13, .08, 1, 18), s * .13, .5, .34, -.24), ball(.11, 16, 12, s * .14, .06, .53, 0, 0, 0, 1, .65, 1.5), ball(.3, 20, 16, s * .3, .28, .02, 0, 0, 0, .62, .95, 1.15)]), tube(.06, [0, .1, -.45], [.3, .08, -.5], [.5, .07, -.32], [.57, .06, -.05])])), b, 0, 0, 0, g);
  legs.userData.feet = [[-.47, -.56, .47, .5], [-.25, .3, .25, .7], [.1, -.55, .62, .05]]; // where it presses on the floor
  const tip = new THREE.Group(); tip.position.set(.57, .06, -.05); g.add(tip); mesh(shape('tip', () => weld([ball(.06, 12, 8), tube(.057, [0, 0, 0], [0, .002, .24], [-.09, .01, .47], [-.27, .03, .6]), ball(.057, 12, 8, -.27, .03, .6)])), b, 0, 0, 0, tip);
  const collar = mesh(shape('collar', () => new THREE.TorusGeometry(.235, .05, 12, 36)), M.gold, 0, 1.3, .03, torso); collar.rotation.x = Math.PI / 2 - .2; collar.scale.z = 1.6;
  const head = new THREE.Group(); head.position.set(0, 1.62, .1); g.add(head);
  mesh(shape('head', () => weld([ball(.27, 28, 22, 0, 0, 0, 0, 0, 0, 1, .9, .95), ball(.12, 20, 14, 0, -.09, .2, 0, 0, 0, 1.15, .75, 1)])), b, 0, 0, 0, head);
  mesh(shape('nose', () => ball(.028, 10, 8)), M.gold, 0, -.045, .315, head).castShadow = false;
  eyeM ??= new THREE.MeshStandardMaterial({ color: 0x0b3f3a, emissive: 0x4ff0d8, emissiveIntensity: 1.5, roughness: .15 }); const eyes = [], ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * .16, .16, -.02); head.add(ear); ears.push(ear); const cone = mesh(shape('ear', () => new THREE.ConeGeometry(.12, .32, 4, 1)), b, 0, .12, 0, ear); cone.rotation.set(-.08, Math.PI / 4, -s * .16); cone.scale.z = .75;
    if (s > 0) mesh(shape('ring', () => new THREE.TorusGeometry(.05, .012, 8, 20)), M.gold, .065, .06, .04, ear).castShadow = false;
    const e = mesh(shape('eye', () => ball(.05, 16, 12)), eyeM, s * .115, .035, .222, head); e.scale.set(1.2, .72, .5); e.rotation.set(0, s * .35, s * .3); e.castShadow = false; eyes.push(e);
  }
  g.scale.setScalar(scale); g.userData = { head, eyes, ears, tip, torso, seed: ++count * 7.13, blink: 2 + count % 5, flick: 3 + count % 4, shut: 0, pet: 0, turn: 0, nod: 0 };
  return g;
}

const eye = V(0, 0, 0);
// `watch` is where the visitor's eyes are
export function moveCat(g, dt, time, watch) {
  const c = g.userData, t = time + c.seed; eye.copy(watch); g.worldToLocal(eye);
  c.pet = Math.max(0, c.pet - dt / 3.2); const joy = Math.sin(Math.min(1, (1 - c.pet) * 5) * Math.PI / 2) * Math.min(1, c.pet * 4) * (c.pet > 0 ? 1 : 0), breath = Math.sin(t * 1.5) * .5 + .5;
  c.torso.scale.set(1 + breath * .014, 1 + breath * .007, 1 + breath * .02); c.head.position.y = 1.62 + breath * .011 - joy * .05;
  c.turn += (Math.max(-1.1, Math.min(1.1, Math.atan2(eye.x, eye.z))) - c.turn) * damp(2.6, dt); c.nod += (Math.max(-.25, Math.min(.3, Math.atan2(1.6 - eye.y, Math.hypot(eye.x, eye.z)))) - c.nod) * damp(2, dt);
  // Petted: it leans in, tips its head, shuts its eyes and shivers with the purr
  c.head.rotation.set(c.nod - joy * .3, c.turn * (1 - joy * .7) + joy * Math.sin(t * 2.6) * .22, joy * (.34 + Math.sin(t * 3.4) * .1)); c.torso.rotation.z = joy * -.035 + joy * Math.sin(time * 70) * .004;
  c.blink -= dt; if (c.blink < 0) { c.shut = .17; c.blink = Math.random() < .2 ? .3 : 1.6 + Math.random() * 6; } c.shut = Math.max(0, c.shut - dt); const lid = Math.max(joy > .15 ? 1 - .18 / Math.max(.18, joy) + .1 : 0, c.shut > 0 ? 1 : 0); for (const e of c.eyes) e.scale.y += ((.72 * (1 - lid) + .07) - e.scale.y) * damp(34, dt);
  c.flick -= dt; if (c.flick < 0) { c.flick = 2.5 + Math.random() * 7; c.which = Math.random() < .5 ? 0 : 1; c.twitch = 1; } c.twitch = Math.max(0, (c.twitch || 0) - dt * 2.8);
  c.ears.forEach((e, i) => { const s = i ? 1 : -1, f = i === c.which ? Math.sin(c.twitch * 19) * c.twitch * .5 : 0; e.rotation.set(-joy * .5, f * .6, -s * joy * .45 + f * .5); });
  c.tip.rotation.set(-(Math.max(0, Math.sin(t * .8)) ** 6) * .35 - joy * .5, Math.sin(t * .9) * .12 + Math.sin(t * .37) * .12 - .05 + joy * Math.sin(t * 6) * .3, 0);
}
