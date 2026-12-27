// Hoops and penalties in the treasury, on a second copy of Zayd's physics engine.
import * as THREE from '../lib/three.module.min.js';
import load from '../lib/engine.js';
import { damp } from './effects.js';
import { calm } from './shapes.js';

const BALLS = 4, G = 9.81;

export async function startPlay({ W, sound, say, plate }) {
  const E = await load(), { RIM, r, GOAL, gw, gh, keeper, soccer, basket, snitch, wings } = W.den;
  const fixed = (x, y, z, hx, hy, hz, bounce = .5) => { const id = E._add_box(x, y, z, hx, hy, hz, 0); E._set_material(id, bounce, .5); return id; };
  fixed(-18, -.5, -41.8, 12, .5, 9); fixed(-18, 7.5, -41.8, 12, .5, 9); fixed(-28.5, 3, -41.8, .5, 5, 9); fixed(-7.5, 3, -41.8, .5, 5, 9); fixed(-18, 3, -49.5, 12, 5, .5, .15); fixed(-18, 3, -34.1, 12, 5, .5);
  fixed(RIM.x, 3.62, -48.54, .95, .58, .05, .45);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; E._set_material(E._add_ball(RIM.x + Math.cos(a) * r, RIM.y, RIM.z + Math.sin(a) * r, .024, 0, 0, 0, 0), .4, .4); }
  for (const s of [-1, 1]) fixed(GOAL.x + s * gw / 2, gh / 2, GOAL.z, .06, gh / 2, .06, .6);
  fixed(GOAL.x, gh, GOAL.z, gw / 2, .06, .06, .6);
  const cat = fixed(GOAL.x, .65, GOAL.z + .12, .34, .65, .2, .5);

  const kinds = {}, all = [];
  for (const [k, R, mat, bounce, x0, z0] of [['hoop', .17, basket, .72, -11.6, -46.4], ['goal', .16, soccer, .6, GOAL.x - 1.5, -45.6]]) {
    const ball = new THREE.SphereGeometry(R, 40, 28), list = Array.from({ length: BALLS }, (_, i) => {
      const x = x0 + i * .42, z = z0, id = E._add_ball(x, R, z, R, .5, 0, 0, 0); E._set_material(id, bounce, .5);
      const squash = new THREE.Group(), m = new THREE.Mesh(ball, mat); m.castShadow = m.receiveShadow = true; squash.add(m); W.cell.treasury.add(squash); return { id, m, squash, R, p: new THREE.Vector3(), last: new THREE.Vector3(), seen: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), way: new THREE.Vector3(0, 1, 0), flat: 0, spin: 0, turned: 0, axis: new THREE.Vector3(1, 0, 0), fresh: 3, shot: null };
    });
    kinds[k] = { list, next: 0, tries: 0, made: 0 }; all.push(...list);
  }
  let on = false, acc = 0, eye = new THREE.Vector3(), clock = 0, kx = GOAL.x, hop = 0, hopped = 0, next = 6, dive = null, lean = 0, reach = 0, crouch = 0, quiet = 0; const size = keeper.scale.x, was = new THREE.Vector3();
  const score = () => plate(`Hoops ${kinds.hoop.made} of ${kinds.hoop.tries}. Penalties ${kinds.goal.made} of ${kinds.goal.tries}.`);
  function sync() {
    const p = E._state() >> 2, H = E.HEAPF32;
    for (const b of all) { const q = p + b.id * 8; b.last.copy(b.p); b.p.set(H[q], H[q + 1], H[q + 2]); b.squash.position.copy(b.p); b.q.set(H[q + 3], H[q + 4], H[q + 5], H[q + 6]); }
  }
  // A ball gives where it hits and springs round again. Its spin in the air is only for the eye; the engine's own turning is kept.
  const hit = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), extra = new THREE.Quaternion(), tilt = new THREE.Quaternion(), rise = new THREE.Vector3(0, .25, 0);
  function look(dt, ran) { // `ran` is how long the engine ran for, which is not always one frame
    quiet -= dt;
    for (const b of all) {
      if (ran) { hit.copy(b.p).sub(b.seen).divideScalar(ran); b.seen.copy(b.p); const jolt = b.v.distanceTo(hit); if (b.fresh > 0) b.fresh--; else if (jolt > 1.6) {
        b.way.copy(hit).sub(b.v).normalize(); b.flat = Math.min(.24, jolt * .026); b.spin *= .5;
        if (jolt > 2.6 && b.p.y < b.R + .12) W.puffs?.dust(b.p, 2, { spread: .1, wild: .45, size: .22, life: .9 }); if (quiet < 0) { sound.thud(Math.min(.4, jolt * .04)); quiet = .08; }
      } b.v.copy(hit); }
      b.flat *= 1 - damp(13, dt); b.spin *= 1 - damp(.5, dt); b.turned += b.spin * dt; const f = calm ? 0 : b.flat; extra.setFromAxisAngle(b.axis, b.turned); tilt.setFromUnitVectors(Y, b.way); b.squash.quaternion.copy(tilt); b.squash.scale.set(1 + f * .5, 1 - f, 1 + f * .5); b.m.quaternion.copy(tilt.invert()).multiply(extra).multiply(b.q);
    }
  }
  // Where the tap lands decides the shot, so aiming matters
  const plane = new THREE.Plane(), want = new THREE.Vector3();
  function shoot(kind, ray) {
    const K = kinds[kind], b = K.list[K.next], hoop = kind === 'hoop'; K.next = (K.next + 1) % BALLS; K.tries++;
    const spot = hoop ? RIM : new THREE.Vector3(GOAL.x, 1, GOAL.z);
    plane.setFromNormalAndCoplanarPoint(hoop ? new THREE.Vector3(eye.x - RIM.x, 0, eye.z - RIM.z).normalize() : new THREE.Vector3(0, 0, 1), spot);
    if (!ray || !ray.intersectPlane(plane, want)) want.set(...(hoop ? [RIM.x + (Math.random() - .5) * .3, RIM.y + .06, RIM.z + (Math.random() - .5) * .3] : [GOAL.x + (Math.random() - .5) * (gw - .7), .4 + Math.random() * 1.3, GOAL.z]));
    else if (hoop) { want.x = RIM.x + (want.x - RIM.x) * .35; want.z = RIM.z + (want.z - RIM.z) * .35; want.y = RIM.y + .06 + (want.y - RIM.y) * .15; } // a little help, since the rim is a small target
    const from = eye.clone().add(new THREE.Vector3(hoop ? .2 : -.2, hoop ? -.1 : -1.5, hoop ? -.5 : -.9)), t = hoop ? 1.45 : .72;
    // Solve for the throw that arrives at `want` after t seconds, allowing for gravity
    const v = want.clone().sub(from).divideScalar(t); v.y += G * t / 2;
    E._throw_body(b.id, from.x, from.y, from.z, v.x, v.y, v.z); b.p.copy(from); b.last.copy(from); b.shot = { kind, age: 0 }; b.seen.copy(from); b.fresh = 2; b.v.copy(v); b.turned = 0; b.axis.set(v.z, 0, -v.x).normalize(); b.spin = calm ? 0 : hoop ? -9 : 15; if (!hoop) dive = { t: 0, x: want.x, y: want.y }; sound.thud(.5); score();
  }
  function judge(b) {
    const s = b.shot, K = kinds[s.kind]; let msg;
    if (s.kind === 'hoop') {
      if (b.last.y > RIM.y && b.p.y <= RIM.y && Math.hypot(b.p.x - RIM.x, b.p.z - RIM.z) < r) { K.made++; msg = ['Swish.', 'Nothing but net.', 'Good.', 'And one.'][K.made % 4]; sound.swish(); W.den.swish(); }
      else if (s.age > 2.7) msg = 'Off the mark. Aim for the rim.';
    } else if (b.last.z > GOAL.z - .15 && b.p.z <= GOAL.z - .15 && Math.abs(b.p.x - GOAL.x) < gw / 2 && b.p.y < gh) { K.made++; msg = ['Goal!', 'Top bins.', 'The cat dived the wrong way.'][K.made % 3]; sound.chime(); W.den.catch(b.p.x, b.p.y, 1); W.puffs?.dust(b.p, 3, { spread: .15, wild: .4, size: .25, life: .9 }); }
    else if (s.age > 1.45) msg = Math.abs(b.p.x - GOAL.x) < gw / 2 + .3 ? 'Saved. The cat is smug about it.' : 'Wide.';
    if (msg) { b.shot = null; say(msg, 2200); score(); }
  }
  sync();
  return {
    shoot, kinds,
    active(v) { on = v; },
    dodge() { hop += 2.6; next = 5; },
    frame(dt, camera, time) {
      const near = camera.position.z < -30 && camera.position.x < 3; snitch.visible = near; if (!near) return;
      // It flutters along, hangs for a moment, then darts
      if (!calm) { next -= dt; if (next < 0) { hop += .5 + Math.random() * .9; next = 3 + Math.random() * 6; } } hopped += (hop - hopped) * (calm ? 1 : damp(4.5, dt)); const t = (calm ? 0 : time * .8) + hopped, dash = Math.min(1, (hop - hopped) * 1.2), j = calm ? 0 : 1;
      snitch.position.set(-18.4 + Math.sin(t) * 4.6 + Math.sin(time * 7.1) * .025 * j, 3.3 + Math.sin(t * 2.3) * .8 + Math.sin(time * 9.3) * .03 * j + dash * .25, -38.4 + Math.sin(t * 1.4 + 1) * 1.6);
      hit.copy(snitch.position).sub(was); was.copy(snitch.position); if (hit.lengthSq() > 1e-8) { const yaw = Math.atan2(hit.x, hit.z), d = Math.atan2(Math.sin(yaw - snitch.rotation.y), Math.cos(yaw - snitch.rotation.y)); snitch.rotation.y += d * damp(5, dt); snitch.rotation.z += (Math.max(-.7, Math.min(.7, -d)) - snitch.rotation.z) * damp(6, dt); snitch.rotation.x = dash * .5; }
      wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (.12 + (calm ? 0 : Math.sin(time * (38 + dash * 14)) * .62)); w.rotation.y = s * dash * .7; });
      eye.copy(camera.position); if (!on) return;
      clock += dt; kx = GOAL.x + Math.sin(clock * 1.5) * 1.05 + Math.sin(clock * 3.7) * .22; keeper.position.x = kx;
      // For a shot it sinks onto its haunches, springs long and thin toward the ball, then gathers itself. The engine's cat only ever moves sideways.
      let to = 0, down = 0, long = 0; if (dive) { dive.t += dt; const u = dive.t; if (u < .17) down = 1; else if (u < .85) { to = Math.max(-1, Math.min(1, (dive.x - kx) * 1.4)); long = .35 + Math.min(1, dive.y / 1.6) * .65; } else if (u < 1.05) down = .6; else dive = null; }
      lean += (to - lean) * damp(to ? 15 : 6, dt); reach += (long - reach) * damp(long ? 16 : 7, dt); crouch += (down - crouch) * damp(20, dt); const m = calm ? 0 : 1, tall = 1 + (reach * .2 - crouch * .2) * m, step = Math.abs(Math.sin(clock * 6)) * .07 * (1 - reach) * (1 - crouch);
      keeper.position.y = step * m + reach * .3 * m; keeper.rotation.z = (-Math.cos(clock * 1.5) * .09 - lean * .62) * m; keeper.scale.set(size / Math.sqrt(tall), size * tall, size / Math.sqrt(tall));
      acc = Math.min(acc + dt, .05); let ran = 0;
      while (acc >= 1 / 120) { ran += 1 / 120; E._move_body(cat, kx, .65, GOAL.z + .12); E._step(1 / 120); acc -= 1 / 120; sync(); for (const b of all) if (b.shot) { b.shot.age += 1 / 120; judge(b); } } if (dt > 0) look(dt, ran);
    },
  };
}
