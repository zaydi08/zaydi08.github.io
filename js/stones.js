// The falling stones. Zayd's C++ engine, compiled to WebAssembly (see native/), does all the physics.
// This file only builds the scene and draws where the engine says each body is.
import * as THREE from '../lib/three.module.min.js';
import load from '../lib/engine.js';
import { rnd, pick } from './textures.js';

// The engine works in its own coordinates. `room` turns them to fit the chamber.
const S = .8, BASE = [21.5, -25], SHOTS = 8;

export async function startStones({ W, sound, plate }) {
  const E = await load(), kinds = [], M = W.M;
  const boxG = new THREE.BoxGeometry(1, 1, 1), ballG = new THREE.SphereGeometry(1, 24, 18);
  const stone = new THREE.InstancedMesh(boxG, new THREE.MeshStandardMaterial({ map: W.T.outer.map, bumpMap: W.T.outer.bumpMap, bumpScale: 2, roughness: .9 }), 90), balls = new THREE.InstancedMesh(ballG, M.basalt, SHOTS);
  const room = new THREE.Group(); room.position.set(53, 0, -20); room.rotation.y = Math.PI / 2; W.inside.add(room); room.updateMatrixWorld();
  for (const m of [stone, balls]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; room.add(m); }
  const o = new THREE.Object3D(), col = new THREE.Color(); let shot = 0, on = false, acc = 0, float = false, said = 0, cost = 0, touched = false;

  function rebuild() {
    E._clear_world(); kinds.length = 0; shot = 0; float = false; E._set_gravity(-9.81); touched = false;
    const wall = (x, y, z, hx, hy, hz) => { E._add_box(x, y, z, hx, hy, hz, 0); kinds.push(null); };
    wall(21.5, -.5, -25, 10, .5, 10); wall(21.5, 9, -25, 10, .5, 10); wall(12.5, 4, -25, .5, 5, 10); wall(30.5, 4, -25, .5, 5, 10); wall(21.5, 4, -33.5, 10, 5, .5); wall(21.5, 4, -16.5, 10, 5, .5);
    let n = 0; const add = (x, y, z, w, h, d, m, c) => { E._add_box(x, y, z, w / 2, h / 2, d / 2, m); stone.setColorAt(n, col.set(c)); kinds.push({ m: stone, i: n++, s: [w, h, d] }); };
    for (let k = 0; k < 5; k++) { const w = 5 - k; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) {
      if (k === 0 && i === 2 && j === 2) continue; // someone left something in here
      add(BASE[0] + (i - (w - 1) / 2) * (S + .012), S / 2 + k * S, BASE[1] + (j - (w - 1) / 2) * (S + .012), S, S, S, 4, k === 4 ? 0xffb21f : pick([0xf2c88a, 0xe2b071, 0xd8a468, 0xf7d59c])); } }
    for (let i = 0; i < 13; i++) add(16.2 + i * .62, .55, -19.6, .16, 1.1, .6, 1.2, i % 2 ? 0x4c8be0 : 0xc4553a);
    stone.count = n; stone.instanceColor.needsUpdate = true;
    for (let i = 0; i < SHOTS; i++) { E._add_ball(17 + i * .66, .3, -32.3, .3, 7, 0, 0, 0); kinds.push({ m: balls, i, s: [.3, .3, .3] }); }
    first = kinds.length - SHOTS; sync();
  }
  let first = 0;
  function sync() {
    const p = E._state() >> 2, H = E.HEAPF32; let awake = 0;
    kinds.forEach((k, i) => { if (!k) return; const q = p + i * 8; awake += H[q + 7]; o.position.set(H[q], H[q + 1], H[q + 2]); o.quaternion.set(H[q + 3], H[q + 4], H[q + 5], H[q + 6]); o.scale.set(...k.s); o.updateMatrix(); k.m.setMatrixAt(k.i, o.matrix); });
    stone.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = true; stone.boundingSphere = balls.boundingSphere = null; return awake;
  }
  rebuild();
  return {
    rebuild, floating: () => float,
    active(v) { on = v; },
    hit: ray => ray.intersectObjects([stone, balls], false)[0],
    throw(from, way) { touched = true; const v = 17, p = room.worldToLocal(from.clone().addScaledVector(way, .8)), dir = way.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); E._throw_body(first + shot, p.x, p.y - .15, p.z, dir.x * v, dir.y * v + 1.6, dir.z * v); shot = (shot + 1) % SHOTS; sound.thud(.5); },
    blast() { touched = true; E._blast(BASE[0] - .6, .3, BASE[1] + .5, 6, 62); sound.stone(1.3); },
    gravity() { touched = true; float = !float; E._set_gravity(float ? .12 : -9.81); if (float) E._blast(BASE[0], -1, BASE[1], 9, 9); return float; },
    frame(dt, camera) {
      if (!on) return; acc = Math.min(acc + dt, .05); let n = 0; const t0 = performance.now();
      while (acc >= 1 / 120) { E._step(1 / 120); acc -= 1 / 120; n++; }
      if (n) { cost = cost * .95 + (performance.now() - t0) / n * .05; const awake = sync(); if (touched && performance.now() - said > 400) { said = performance.now(); const all = kinds.filter(Boolean).length; plate(`${all} stones, ${all - awake} asleep, ${cost.toFixed(2)} ms a step. C++ running in your browser.`); } }
    },
  };
}
