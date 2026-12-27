// What a visitor can tap lights up along its edges and swells a little. A tap squashes it and lets it spring back.
import * as THREE from '../lib/three.module.min.js';

const STEP = 1 / 240, STIFF = 420, LOOSE = 20; // the spring's fixed time step, pull and drag
const VERT = `uniform vec3 low, grow; varying vec3 at, n, v;
  void main(){ at = (position - low) * grow; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); v = -q.xyz; gl_Position = projectionMatrix * q; }`;
// Round things glow where they turn away from the eye. Boxes and pictures glow along their edges.
const FRAG = `uniform vec3 size; uniform float k, wide, edge, rim, disc; varying vec3 at, n, v;
  void main(){
    vec3 d = min(at, size - at); float e = max(min(d.x, d.y), min(max(d.x, d.y), d.z));
    if (disc > 0.) e = disc - length(at - size * .5);
    float w = max(wide, fwidth(e) * 1.6), line = exp(-max(e, 0.) / w), f = pow(1. - abs(dot(normalize(n), normalize(v))), 2.6);
    gl_FragColor = vec4(vec3(1., .56, .16) * k * (.016 + line * edge * 2.2 + f * rim * 2.2), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function makeHover(scene, calm) {
  const known = new WeakMap(), byTarget = new WeakMap(), sprung = new WeakSet(), live = new Set(), V = () => new THREE.Vector3(), box = new THREE.Box3(), inv = new THREE.Matrix4(), move = new THREE.Matrix4();
  let now = null, last = null, rest = 0;

  const solid = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.userData.glow && m.geometry.attributes.normal && [m.material].flat().every(a => a.visible && a.blending !== THREE.AdditiveBlending);
  // The visible meshes in `o`, or null if it is too much to light up at once
  function meshes(o) {
    const list = [], walk = c => { if (!c.visible && c !== o) return; if (solid(c)) list.push(c); c.children.forEach(walk); }; walk(o);
    if (!list.length || list.length > 60) return null;
    o.updateWorldMatrix(true, true); const all = new THREE.Box3(); for (const m of list) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); all.union(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }
    const s = all.getSize(V()); return Math.max(s.x, s.y, s.z) > 8 ? null : { list, reach: s.length() / 2 };
  }
  // A box has nearly all its corners close to two or more of its outer faces
  function boxy(g, low, size) {
    const p = g.attributes.position, step = Math.max(1, Math.floor(p.count / 200)); let hit = 0, n = 0;
    for (let i = 0; i < p.count; i += step, n++) { let c = 0; for (let a = 0; a < 3; a++) { const s = size.getComponent(a), d = (p.getComponent(i, a) - low.getComponent(a)) / (s || 1); if (s < 1e-4 || d < .08 || d > .92) c++; } if (c > 1) hit++; }
    return hit > n * .9;
  }
  function glowFor(m, many) {
    const g = m.geometry, src = [m.material].flat()[0], low = g.boundingBox.min, raw = g.boundingBox.getSize(V()), grow = m.getWorldScale(V()), size = raw.clone().multiply(grow), flat = Math.min(size.x, size.y, size.z) < .004, sides = size.toArray().sort((a, b) => a - b), disc = g.type === 'CircleGeometry' ? sides[2] / 2 : 0;
    const box = flat || boxy(g, low, raw), U = { low, grow, size, k: 0, wide: Math.min(.05, Math.max(.008, sides[1] * .035)), edge: box ? many ? .55 : 1 : 0, rim: flat ? 0 : box ? .12 : 1, disc };
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(U).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: src.side, polygonOffset: true, polygonOffsetFactor: src.polygonOffset ? src.polygonOffsetFactor : 0, polygonOffsetUnits: (src.polygonOffset ? src.polygonOffsetUnits : 0) - 4 })); // a hair in front, but not so far that it shows through a wall
    o.userData.glow = true; o.raycast = () => {}; o.castShadow = o.receiveShadow = false; o.frustumCulled = m.frustumCulled; o.renderOrder = m.renderOrder + 1; return { o, m };
  }
  // The part of a hit that shows: what it names in `userData.of`, itself, or the small group it sits in
  function find(hit) {
    let of = hit.userData.of; if (of) of = [of].flat(); else of = hit.isMesh && [hit.material].flat().every(m => m.visible) ? [hit] : hit.parent && hit.parent !== scene ? [hit.parent] : [];
    of = of.filter(o => o && !of.some(p => { for (let q = o.parent; q; q = q.parent) if (q === p) return true; return false; }));
    const twin = of.length === 1 && byTarget.get(of[0]); if (twin) return twin; // two hits can share one thing
    const seen = of.map(o => [o, meshes(o)]).filter(x => x[1]), many = seen.reduce((n, x) => n + x[1].list.length, 0) > 5;
    const e = {
      on: 0, flash: 0, shown: false, glows: seen.flatMap(([, s]) => s.list.map(m => glowFor(m, many))),
      swell: 0, vs: 0, squash: 0, vq: 0, // two springs: the size, and how flat it is pressed
      springs: calm || hit.userData.noSpring ? [] : seen.filter(([o]) => !o.userData.noSpring && !o.isInstancedMesh && (o.matrixAutoUpdate || sprung.has(o))).map(([o, s]) => {
        sprung.add(o);
        const all = new THREE.Box3(); inv.copy(o.matrixWorld).invert(); for (const m of s.list) all.union(box.copy(m.geometry.boundingBox).applyMatrix4(move.multiplyMatrices(inv, m.matrixWorld)));
        return { o, mid: all.getCenter(V()), k: Math.min(1, 2 / s.reach) }; // big things swell less, so they stay inside their frames
      }),
    };
    if (of.length === 1 && e.glows.length) byTarget.set(of[0], e); return e;
  }
  const get = hit => { let e = known.get(hit); if (!e) { e = find(hit); if (e.glows.length) known.set(hit, e); } return e; };
  const wake = e => { live.add(e); if (!e.shown) { e.shown = true; for (const { o, m } of e.glows) m.add(o); } };

  // The swelling goes straight into the finished matrix, about the thing's own middle. Its position, turn and
  // size are never touched, so whatever else moves it carries on undisturbed.
  function shape(e) {
    for (const { o, mid, k } of e.springs) {
      const w = 1 + (e.swell + e.squash * .55) * k, h = 1 + (e.swell - e.squash) * k;
      o.matrixAutoUpdate = false; o.updateMatrix(); move.makeScale(w, h, w).setPosition(mid.x * (1 - w), mid.y * (1 - h), mid.z * (1 - w)); o.matrix.multiply(move); o.matrixWorldNeedsUpdate = true;
    }
  }
  function sleep(e) {
    for (const { o } of e.springs) { o.matrixAutoUpdate = true; o.matrixWorldNeedsUpdate = true; } for (const { o } of e.glows) o.removeFromParent();
    e.shown = false; e.on = e.flash = e.swell = e.vs = e.squash = e.vq = 0; live.delete(e);
  }
  return {
    // The thing under the pointer, or null. Call it whenever you like, even every frame.
    over(hit) { if (!hit) { now = last = null; return; } if (hit === last) return; last = hit; wake(now = get(hit)); },
    tap(hit) { if (!hit) return; const e = get(hit); wake(e); e.flash = .8; e.vq = 2.6; },
    // Call after everything else has moved and before drawing
    frame(dt, time) {
      if (!live.size) return; rest = Math.min(.1, rest + dt); let n = 0; while (rest >= STEP) { rest -= STEP; n++; }
      for (const e of live) {
        const held = e === now, goal = held ? .026 : 0;
        for (let i = 0; i < n; i++) { e.vs += ((goal - e.swell) * STIFF - e.vs * LOOSE) * STEP; e.swell += e.vs * STEP; e.vq += (-e.squash * STIFF - e.vq * LOOSE) * STEP; e.squash += e.vq * STEP; }
        e.on += ((held ? 1 : 0) - e.on) * (1 - Math.exp(-dt * (held ? 14 : 9))); e.flash *= Math.exp(-dt * 4.5);
        if (!held && e.on < .01 && e.flash < .01 && Math.abs(e.swell) + Math.abs(e.squash) < 2e-4 && Math.abs(e.vs) + Math.abs(e.vq) < .01) { sleep(e); continue; }
        const k = Math.max(e.on, e.flash) * (calm ? 1 : 1 + Math.sin(time * 3.2) * .14) + e.flash * .25; for (const { o } of e.glows) o.material.uniforms.k.value = k;
        shape(e);
      }
    },
  };
}
