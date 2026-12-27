// The falling stones. Zayd's C++ engine, compiled to WebAssembly (see native/), does all the physics.
// This file only builds the scene, draws where the engine says each body is, and kicks up dust where they land.
import * as THREE from '../lib/three.module.min.js';
import load from '../lib/engine.js';
import { rnd, pick, wear } from './textures.js';
import { makeCat } from './cats.js';
import { bevel } from './shapes.js';

// The engine works in its own coordinates. `room` turns them to fit the chamber.
const S = .8, BASE = [21.5, -25], SHOTS = 8, TILE = [.16, 1.1, .6];

// Cut stone that carries its own marks as it tumbles: every block shows a different piece of the quarry, and its edges are rubbed pale
function hewn(T) {
  const m = new THREE.MeshStandardMaterial(wear(T.plain, { normalScale: new THREE.Vector2(1.05, 1.05) }));
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 cut;varying vec3 vAt;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv+=cut;vNormalMapUv+=cut;vRoughnessMapUv+=cut;vAoMapUv+=cut;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef TILE\nvAt=position/vec3(.08,.55,.3);\n#else\nvAt=position/.4;\n#endif');
    s.fragmentShader = 'varying vec3 vAt;float rub;\n' + s.fragmentShader.replace('#include <color_fragment>', `vec3 bare=diffuseColor.rgb;
      #include <color_fragment>
      vec3 q=abs(vAt);float mid=max(min(q.x,q.y),min(max(q.x,q.y),q.z));float grit=dot(sampledDiffuseColor.rgb,vec3(.6,.9,.6));
      #ifdef TILE
      vec2 f=vAt.zy;float dot3=min(min(length((f-vec2(0.,.5))*vec2(.3,.55)),length((f+vec2(0.,.5))*vec2(.3,.55))),length(f*vec2(.3,.55)));float line=step(abs(abs(f.y)-.86),.018)+smoothstep(.075,.065,dot3)*step(q.x,1.1)*step(.98,q.x);diffuseColor.rgb=mix(diffuseColor.rgb*1.25,vec3(.95,.68,.3),clamp(line,0.,1.)*.85);
      rub=smoothstep(.86,1.,mid+(grit-.75)*.3);
      #else
      rub=smoothstep(.9,.995,mid+(grit-.75)*.16);diffuseColor.rgb*=mix(.94,1.04,smoothstep(-1.,1.,vAt.y));
      #endif
      diffuseColor.rgb=mix(diffuseColor.rgb,bare*1.35,rub*.7);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,rub);');
  };
  return m;
}

export async function startStones({ W, sound, plate }) {
  const E = await load(), kinds = [], M = W.M, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const room = new THREE.Group(); room.position.set(53, 0, -20); room.rotation.y = Math.PI / 2; W.cell.stones.add(room); room.updateMatrixWorld();
  const lot = (g, m, n) => { if (n > 10) g.setAttribute('cut', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 2 }, rnd), 2)); const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; room.add(o); return o; };
  const tileM = hewn(W.T); tileM.defines = { ...tileM.defines, TILE: 1 };
  const stone = lot(bevel(S, S, S, .028), hewn(W.T), 60), tiles = lot(bevel(...TILE, .02), tileM, 13), capG = bevel(S, S, S, .02), cap = lot(capG, W.den?.polish || M.gold, 1), balls = lot(new THREE.SphereGeometry(.3, 28, 20), M.basalt, SHOTS), all = [stone, tiles, cap, balls];
  capG.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2.6; });
  const o = new THREE.Object3D(), col = new THREE.Color(); o.scale.set(1, 1, 1); let shot = 0, on = false, acc = 0, float = false, said = 0, cost = 0, touched = false, first = 0, hush = 0, busy = 0;

  // What the block missing from the bottom course makes room for
  const under = makeCat({ ...M, basalt: M.gold, gold: M.lapis }, (g, m, x = 0, y = 0, z = 0, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; }, .34, { stone: true });
  under.position.set(BASE[0], 0, BASE[1]); under.rotation.y = -Math.PI / 2; room.add(under);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 1.4), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1; under.add(hit); W.touch?.(hit, 'You looked', 'under'); hit.userData.of = [under];

  function rebuild() {
    E._clear_world(); kinds.length = 0; shot = 0; float = false; E._set_gravity(-9.81); touched = false; const n = new Map(all.map(m => [m, 0]));
    const wall = (x, y, z, hx, hy, hz) => { E._add_box(x, y, z, hx, hy, hz, 0); kinds.push(null); };
    wall(21.5, -.5, -25, 10, .5, 10); wall(21.5, 9, -25, 10, .5, 10); wall(12.5, 4, -25, .5, 5, 10); wall(30.5, 4, -25, .5, 5, 10); wall(21.5, 4, -33.5, 10, 5, .5); wall(21.5, 4, -16.5, 10, 5, .5);
    const body = (m, size) => { const i = n.get(m); n.set(m, i + 1); kinds.push({ m, i, size, p: V(0, 0, 0), v: V(0, 0, 0), wait: 0, fresh: 2 }); return i; };
    const add = (m, x, y, z, w, h, d, kg, c) => { E._add_box(x, y, z, w / 2, h / 2, d / 2, kg); const i = body(m, h); if (c) m.setColorAt(i, col.set(c).multiplyScalar(m === stone ? 1 + rnd() * .3 : 1.25)); };
    for (let k = 0; k < 5; k++) { const w = 5 - k; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) {
      if (k === 0 && i === 2 && j === 2) continue; // someone left something in here
      add(k === 4 ? cap : stone, BASE[0] + (i - (w - 1) / 2) * (S + .012), S / 2 + k * S, BASE[1] + (j - (w - 1) / 2) * (S + .012), S, S, S, 4, k === 4 ? 0 : pick([0xfbf0e2, 0xf0e2d2, 0xe6d6c8, 0xfffaf0, 0xeadccb, 0xf6e8d4])); } }
    for (let i = 0; i < 13; i++) add(tiles, 16.2 + i * .62, .55, -19.6, ...TILE, 1.2, i % 2 ? 0x4c8be0 : 0xc4553a);
    stone.count = n.get(stone); stone.instanceColor.needsUpdate = tiles.instanceColor.needsUpdate = true; first = kinds.length;
    for (let i = 0; i < SHOTS; i++) { E._add_ball(17 + i * .66, .3, -32.3, .3, 7, 0, 0, 0); body(balls, .6); }
    sync(0);
  }
  const p = V(0, 0, 0), v = V(0, 0, 0), up = V(0, .4, 0);
  function sync(dt) {
    const at = E._state() >> 2, H = E.HEAPF32; let awake = 0; const hard = [];
    kinds.forEach((k, i) => {
      if (!k) return; const q = at + i * 8; awake += H[q + 7]; p.set(H[q], H[q + 1], H[q + 2]); o.position.copy(p); o.quaternion.set(H[q + 3], H[q + 4], H[q + 5], H[q + 6]); o.updateMatrix(); k.m.setMatrixAt(k.i, o.matrix);
      // A speed that changes all at once means it hit something
      if (dt > 0) { v.copy(p).sub(k.p).divideScalar(dt); const jolt = v.distanceTo(k.v); k.wait -= dt; if (k.fresh > 0) k.fresh--; else if (jolt > 2.4 && k.wait < 0 && busy <= 0) { hard.push([jolt, k]); k.wait = .25; } k.v.copy(v); } k.p.copy(p);
    });
    for (const m of all) { m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; }
    // Only the hardest few make dust, and only the hardest one makes a sound
    hush -= dt; busy -= dt; if (hard.length) {
      hard.sort((a, b) => b[0] - a[0]); for (const [j, k] of hard.slice(0, 4)) { p.copy(k.p); p.y = Math.max(.06, p.y - k.size * .45); W.puffs?.dust(room.localToWorld(p), Math.min(6, 1 + j * .6 | 0), { spread: k.size * .45, wild: .4 + j * .07, size: .3 + Math.min(.6, j * .06), life: 1.5, v: up }); }
      if (hush <= 0) { sound.thud(Math.min(.55, hard[0][0] * .05)); hush = .09; }
    }
    return awake;
  }
  rebuild();
  return {
    rebuild, under, floating: () => float,
    active(v) { on = v; },
    hit: ray => ray.intersectObjects(all, false)[0],
    throw(from, way) { touched = true; const s = 17, p = room.worldToLocal(from.clone().addScaledVector(way, .8)), dir = way.clone().applyAxisAngle(V(0, 1, 0), -Math.PI / 2); kinds[first + shot].fresh = 2; E._throw_body(first + shot, p.x, p.y - .15, p.z, dir.x * s, dir.y * s + 1.6, dir.z * s); shot = (shot + 1) % SHOTS; sound.thud(.5); },
    blast() {
      touched = true; busy = .12; E._blast(BASE[0] - .6, .3, BASE[1] + .5, 6, 62); sound.stone(1.3); const c = room.localToWorld(V(BASE[0], .5, BASE[1])); // one big cloud, a low ring rolling outward, and a few sparks
      W.puffs?.dust(c, 26, { spread: 1.8, wild: 3.4, size: 1.5, life: 2.8, v: V(0, 1.6, 0) }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = V(Math.cos(a), 0, Math.sin(a)); W.puffs?.dust(p.copy(c).addScaledVector(d, 1.7).setY(.2), 2, { spread: .4, wild: .7, size: 1.1, life: 2.2, v: d.multiplyScalar(4.5).setY(.3) }); } W.puffs?.sparks?.(c, 14, V(0, 4, 0), 5);
    },
    gravity() { touched = true; float = !float; E._set_gravity(float ? .12 : -9.81); if (float) { E._blast(BASE[0], -1, BASE[1], 9, 9); W.puffs?.dust(room.localToWorld(V(BASE[0], .1, BASE[1])), 12, { spread: 2.2, wild: .5, size: .9, life: 3, v: V(0, .7, 0) }); } return float; },
    frame(dt, camera) {
      if (!on) return; acc = Math.min(acc + dt, .05); let n = 0; const t0 = performance.now();
      while (acc >= 1 / 120) { E._step(1 / 120); acc -= 1 / 120; n++; }
      if (n) { cost = cost * .95 + (performance.now() - t0) / n * .05; const awake = sync(n / 120); if (touched && performance.now() - said > 400) { said = performance.now(); const all = kinds.filter(Boolean).length; plate(`${all} stones, ${all - awake} asleep, ${cost.toFixed(2)} ms a step. C++ running in your browser.`); } }
    },
  };
}
