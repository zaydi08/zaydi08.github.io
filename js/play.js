// Hoops and penalties in the treasury, on a second copy of Zayd's physics engine.
import * as THREE from '../lib/three.module.min.js';
import load from '../lib/engine.js';

const BALLS = 4, G = 9.81;

export async function startPlay({ W, sound, say, plate }) {
  const E = await load(), { RIM, r, GOAL, gw, gh, keeper, soccer, basket, snitch, wings, discs, net } = W.den;
  const fixed = (x, y, z, hx, hy, hz, bounce = .5) => { const id = E._add_box(x, y, z, hx, hy, hz, 0); E._set_material(id, bounce, .5); return id; };
  fixed(-18, -.5, -41.8, 12, .5, 9); fixed(-18, 7.5, -41.8, 12, .5, 9); fixed(-28.5, 3, -41.8, .5, 5, 9); fixed(-7.5, 3, -41.8, .5, 5, 9); fixed(-18, 3, -49.5, 12, 5, .5, .15); fixed(-18, 3, -34.1, 12, 5, .5);
  fixed(RIM.x, 3.62, -48.54, .95, .58, .05, .45);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; E._set_material(E._add_ball(RIM.x + Math.cos(a) * r, RIM.y, RIM.z + Math.sin(a) * r, .024, 0, 0, 0, 0), .4, .4); }
  for (const s of [-1, 1]) fixed(GOAL.x + s * gw / 2, gh / 2, GOAL.z, .06, gh / 2, .06, .6);
  fixed(GOAL.x, gh, GOAL.z, gw / 2, .06, .06, .6);
  const cat = fixed(GOAL.x, .65, GOAL.z + .12, .34, .65, .2, .5);

  const kinds = {}, all = [];
  for (const [k, R, mat, bounce, x0, z0] of [['hoop', .17, basket, .72, -11.6, -46.4], ['goal', .16, soccer, .6, GOAL.x - 1.5, -45.6]]) {
    const list = Array.from({ length: BALLS }, (_, i) => {
      const x = x0 + i * .42, z = z0, id = E._add_ball(x, R, z, R, .5, 0, 0, 0); E._set_material(id, bounce, .5);
      const m = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), mat); m.castShadow = m.receiveShadow = true; W.inside.add(m); return { id, m, p: new THREE.Vector3(), last: new THREE.Vector3(), shot: null };
    });
    kinds[k] = { list, next: 0, tries: 0, made: 0 }; all.push(...list);
  }
  let on = false, acc = 0, eye = new THREE.Vector3(), clock = 0, kx = GOAL.x, swing = 0, hop = 0;
  const score = () => plate(`Hoops ${kinds.hoop.made} of ${kinds.hoop.tries}. Penalties ${kinds.goal.made} of ${kinds.goal.tries}.`);
  function sync() {
    const p = E._state() >> 2, H = E.HEAPF32;
    for (const b of all) { const q = p + b.id * 8; b.last.copy(b.p); b.p.set(H[q], H[q + 1], H[q + 2]); b.m.position.copy(b.p); b.m.quaternion.set(H[q + 3], H[q + 4], H[q + 5], H[q + 6]); }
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
    E._throw_body(b.id, from.x, from.y, from.z, v.x, v.y, v.z); b.p.copy(from); b.last.copy(from); b.shot = { kind, age: 0 }; sound.thud(.5); score();
  }
  function judge(b) {
    const s = b.shot, K = kinds[s.kind]; let msg;
    if (s.kind === 'hoop') {
      if (b.last.y > RIM.y && b.p.y <= RIM.y && Math.hypot(b.p.x - RIM.x, b.p.z - RIM.z) < r) { K.made++; msg = ['Swish.', 'Nothing but net.', 'Good.', 'And one.'][K.made % 4]; sound.swish(); swing = 1; }
      else if (s.age > 2.7) msg = 'Off the mark. Aim for the rim.';
    } else if (b.last.z > GOAL.z - .15 && b.p.z <= GOAL.z - .15 && Math.abs(b.p.x - GOAL.x) < gw / 2 && b.p.y < gh) { K.made++; msg = ['Goal!', 'Top bins.', 'The cat dived the wrong way.'][K.made % 3]; sound.chime(); }
    else if (s.age > 1.45) msg = Math.abs(b.p.x - GOAL.x) < gw / 2 + .3 ? 'Saved. The cat is smug about it.' : 'Wide.';
    if (msg) { b.shot = null; say(msg, 2200); score(); }
  }
  sync();
  return {
    shoot, kinds,
    active(v) { on = v; },
    dodge() { hop += 2.6; },
    frame(dt, camera, time) {
      const near = camera.position.z < -30 && camera.position.x < 3; snitch.visible = near; if (!near) return;
      const t = time * .8 + hop; snitch.position.set(-18.4 + Math.sin(t) * 4.6, 3.3 + Math.sin(t * 2.3) * .8, -38.4 + Math.sin(t * 1.4 + 1) * 1.6); snitch.rotation.y = t; wings.forEach((w, i) => { w.rotation.z = Math.sin(time * 38) * .7 * (i ? 1 : -1); }); discs.forEach(d => { d.rotation.z = -time * .5; });
      eye.copy(camera.position); if (!on) return;
      clock += dt; kx = GOAL.x + Math.sin(clock * 1.5) * 1.05 + Math.sin(clock * 3.7) * .22; keeper.position.x = kx; keeper.position.y = Math.abs(Math.sin(clock * 6)) * .07; keeper.rotation.z = -Math.cos(clock * 1.5) * .09;
      swing = Math.max(0, swing - dt * 1.6); net.scale.set(1 - swing * .2, 1 + Math.sin(swing * 9) * .25 * swing, 1 - swing * .2);
      acc = Math.min(acc + dt, .05);
      while (acc >= 1 / 120) { E._move_body(cat, kx, .65, GOAL.z + .12); E._step(1 / 120); acc -= 1 / 120; sync(); for (const b of all) if (b.shot) { b.shot.age += 1 / 120; judge(b); } }
    },
  };
}
