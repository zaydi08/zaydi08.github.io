// Flyover's room. A cat hides under the sand with a recorder. Each plane that passes is heard falling in
// pitch, and the sand glows wherever that sound would fit. This is a small copy of Flyover's own maths
// (github.com/zaydi08/flyover): three numbers per pass, every place compared, then a check against luck.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, fbm, mural, glyph, column, INK } from './textures.js';
import { findSlab, WIDE, TALL } from './find.js';
import { bevel, put, weld, tinted, moulding, patch } from './shapes.js';
import { damp } from './effects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
const C = V(42.6, .34, -25), R = 3.1;         // the sand: its centre and radius in the room
const KM = 3 / R, SOUND = .34;                // the sand is 6 km across; sound covers .34 km a second
const SIGMA = { t: 3, d: .16 }, SLOT = 170, MAX = 5, PASS = 4.6, REACH = .5; // timing error in s, distance error as a share, s of recording per plane, most planes, s of animation, how close a dig has to be
const PINK = '#ff5fae';
const river = z => -1.75 + Math.sin(z * 1.5 + .6) * .3 + z * .12;
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Dunes with a long windward back and a sharp crest, flat by the river and at the rim
const dune = (x, z) => {
  const r = Math.min(1, Math.hypot(x, z) / R), n = fbm(x / 9 + .5, z / 9 + .5, 7), w = (x * .55 + z * .3 + n * 1.5 + 9) % 1, crest = w < .7 ? ease(0, 1, w / .7) : 1 - ease(0, 1, (w - .7) / .3), wet = Math.abs(x - river(z));
  return ((n - .42) * .42 + (crest - .3) * .17 * ease(.35, .6, n)) * (1 - r ** 4) * ease(.12, .75, wet) - .05 * (1 - ease(.1, .3, wet)) * (1 - r ** 6);
};

// A little gold plane with falcon wings. It flies toward +x.
export function plane(M, mesh, parent) {
  const g = new THREE.Group(), Z = Math.PI / 2; parent.add(g);
  mesh(weld([put(new THREE.LatheGeometry([[0, -.31], [.012, -.31], [.03, -.22], [.052, -.06], [.06, .06], [.057, .17], [.045, .24], [.05, .245], [.048, .258], [0, .262]].map(p => new THREE.Vector2(...p)), 22), 0, 0, 0, 0, 0, -Z), put(new THREE.SphereGeometry(.022, 14, 10), .272, 0, 0, 0, 0, 0, 1.5, 1, 1), [-1, 1].map(s => put(new THREE.CapsuleGeometry(.014, .07, 3, 8), .1, .0, s * .19, 0, 0, Z))]), M.gold, 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(.05, 18, 14), std({ color: 0x0d2a3a, roughness: .08 }), .09, .043, 0, g).scale.set(1.5, .8, .8);
  // Three layers of falcon feathers to a wing, each longer and further back, swept and lifted at the tips
  const layer = (chord, half, x, y, n) => [-1, 1].flatMap(s => Array.from({ length: n }, (_, i) => { const k = (i + .5) / n; return put(bevel(chord * (1.05 - k * .5), .012 - i * .0004, half / n * 1.12, .004), x - k * k * .07, y + k * .03, s * (.03 + half * k), s * -.09, s * .1); }));
  mesh(weld([layer(.17, .32, .06, .035, 4), put(bevel(.09, .012, .32, .005), -.25, .03)]), M.lapis, 0, 0, 0, g); mesh(weld(layer(.09, .4, -.04, .03, 7)), M.gold, 0, 0, 0, g);
  mesh(weld([layer(.075, .44, -.105, .024, 9), put(bevel(.1, .13, .014, .006), -.26, .09, 0, 0, 0, -.25)]), M.red, 0, 0, 0, g);
  const prop = mesh(weld([put(bevel(.008, .26, .024, .003)), put(bevel(.008, .024, .26, .003))]), M.bronze, .275, 0, 0, g); g.userData.prop = prop; return g;
}

export function buildFlyover({ M, far, mesh, box, decal, touch, torch, cat }) {
  const pit = new THREE.Group(); pit.position.copy(C); far.add(pit);
  // The desert: dunes, a river, three pyramids and some palms
  const S = 512, pics = [canvas(S), canvas(S), canvas(S)], [g, ng, ag] = pics.map(c => c.getContext('2d')), [im, nm, am] = [g, ng, ag].map(c => c.createImageData(S, S)), relief = new Float32Array(S * S);
  // One height field for the ripples and banks gives the colour, the slope and the shine
  for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k += 4) {
    const x = (i / S * 2 - 1) * R, z = (j / S * 2 - 1) * R, u = i / S, v = j / S, w = Math.abs(x - river(z)) + (fbm(u, v, 24) - .5) * .06, n = fbm(u, v, 6), ripple = (Math.sin((v * 30 + u * 9 + n * 7) * Math.PI * 2) * .5 + .5) ** 1.5, gr = fbm(u, v, 48);
    const water = 1 - ease(.115, .145, w), bank = 1 - ease(.22, .34, w), dry = ease(.24, .5, w), h = relief[j * S + i] = (ripple * (.4 + n * .7) * dry + (gr - .5) * .35 * (1 - water)) * .9 + ease(.1, .2, w) * 1.1, t = .72 + (n - .5) * .5 + ripple * .16 * dry + (gr - .5) * .24, deep = 1 - ease(0, .12, w);
    const sand = [222 * t, 163 * t, 101 * t], green = [84 * t * 1.35, 118 * t * 1.35, 48 * t * 1.35], q = bank * (.45 + gr); for (let a = 0; a < 3; a++) { const s = sand[a] + (green[a] - sand[a]) * Math.min(1, q); im.data[k + a] = s + ([24 - deep * 14, 104 - deep * 40, 128 - deep * 28][a] - s) * water; }
    am.data[k] = 255; am.data[k + 1] = 245 - water * 228; am.data[k + 2] = water * 255; im.data[k + 3] = nm.data[k + 3] = am.data[k + 3] = 255;
  }
  for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k += 4) { const at = (x, y) => relief[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))], dx = (at(i - 1, j) - at(i + 1, j)) * 1.1, dy = (at(i, j + 1) - at(i, j - 1)) * 1.1, l = 127 / Math.hypot(dx, dy, 1); nm.data[k] = dx * l + 128; nm.data[k + 1] = dy * l + 128; nm.data[k + 2] = l + 128; }
  g.putImageData(im, 0, 0); ng.putImageData(nm, 0, 0); ag.putImageData(am, 0, 0); const [base, slope, shine] = pics.map((c, i) => texture(c, { repeat: false, color: !i }));
  const heat = canvas(S), heatMap = texture(heat, { repeat: false }), geo = new THREE.BufferGeometry(), P = [], U = [], I = [], A = 110, B = 44;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, r = j / B * R, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, dune(x, z), z); U.push((x / R + 1) / 2, 1 - (z / R + 1) / 2); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; I.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
  // Sun-side crests catch a warm rim, grains glint, and the river runs and mirrors whatever is low behind it
  const now = { value: 0 }, sandM = std({ map: base, normalMap: slope, roughnessMap: shine, roughness: 1, emissive: 0xffffff, emissiveMap: heatMap, emissiveIntensity: 1, normalScale: new THREE.Vector2(1.1, 1.1) }); sandM.onBeforeCompile = s => {
    s.uniforms.t = now; s.fragmentShader = 'uniform float t;float wet;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `vec2 rv=vMapUv*vec2(1.,-1.);wet=texture2D(roughnessMap,vMapUv).b;vec2 fine=(texture2D(normalMap,vMapUv*5.3+.17).xy-.5)*.55*(1.-wet);
      #include <normal_fragment_maps>
      vec2 run=vec2(sin(rv.y*170.+t*2.4+sin(rv.x*130.)*1.6)+sin(rv.y*310.+rv.x*260.+t*3.3)*.6,sin(rv.x*240.+rv.y*90.-t*1.9))*.05*wet;normal=normalize(normal+(tbn*vec3(fine+run,0.)));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 look=normalize(vViewPosition);float graze=pow(1.-max(0.,dot(normal,look)),5.);vec3 back=reflect(-look,normal);float sky2=smoothstep(.75,.98,sin(back.x*9.+back.y*5.)*.5+.5);vec2 cell=floor(vMapUv*620.);float gem=step(.9965,fract(sin(dot(cell,vec2(12.98,78.23)))*43758.5));
      totalEmissiveRadiance+=wet*(vec3(.1,.34,.42)*(.06+graze*.9)+vec3(1.,.62,.26)*sky2*(.03+graze*.8))+(1.-wet)*diffuseColor.rgb*(gem*pow(max(0.,sin(dot(cell,vec2(3.1,1.7))+dot(back,vec3(17.)))),12.)*2.4+pow(1.-max(0.,dot(normal,look)),3.)*.16);`);
  }; sandM.customProgramCacheKey = () => 'rooms-sand';
  const sand = touch(mesh(geo, sandM, 0, 0, 0, pit), 'Dig here', 'dig'); sand.castShadow = false;
  // The bowl: a stone lip rolled over, with a band of gold let into it and studs round the outside
  const ring = [[R - .03, -.34], [R - .03, .1], [R - .01, .17], [R + .04, .215], [R + .1, .225], [R + .38, .225], [R + .45, .21], [R + .5, .17], [R + .52, .1], [R + .52, -.02], [R + .48, -.05], [R + .48, -.24], [R + .54, -.27], [R + .54, -.34]].map(p => new THREE.Vector2(...p)).reverse(), lip = new THREE.LatheGeometry(ring, 96), lu = lip.attributes.uv; for (let i = 0; i < lu.count; i++) lu.setXY(i, lu.getX(i) * 20, lu.getY(i) * 1.6);
  mesh(lip, M.stone, 0, 0, 0, pit); mesh(weld([put(new THREE.TorusGeometry(R + .24, .035, 8, 128), 0, .222, 0, Math.PI / 2, 0, 0, 1, 1, .7), put(new THREE.TorusGeometry(R + .49, .02, 6, 128), 0, -.035, 0, Math.PI / 2), Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.2832; return put(new THREE.SphereGeometry(.036, 10, 8), Math.cos(a) * (R + .48), -.145, Math.sin(a) * (R + .48)); })]), M.gold, 0, 0, 0, pit);
  const TOMBS = [[1.55, -1.5, .5], [2.05, -.85, .36], [1.0, -2.1, .28]];
  const steps = TOMBS.flatMap(([x, z, s]) => Array.from({ length: 11 }, (_, i) => { const w = s * 1.42 * (1 - i / 11.6); return put(bevel(w, s * .1, w, .006), x, dune(x, z) - .04 + s * (.05 + i * .1), z); })); mesh(weld(steps), M.stone, 0, 0, 0, pit); // built up in courses, like the one you are inside
  mesh(weld(TOMBS.map(([x, z, s]) => put(new THREE.ConeGeometry(s * .11, s * .13, 4), x, dune(x, z) - .04 + s * 1.16, z, 0, Math.PI / 4))), M.gold, 0, 0, 0, pit);
  // Palms by the water: a leaning trunk and fronds that arch over, all in one mesh with the colour in its corners
  const palms = [[-1.3, -1.5, 1], [-2.15, .5, 1.1], [-1.2, 1.5, .95], [-2.35, -.5, .9], [-1.42, -.28, .8], [-2.02, 1.2, .75], [-1.58, 2.1, .9], [-2.3, -1.45, .8]], tree = [], bend = y => .12 * y * y / .16;
  for (let i = 0; i < 7; i++) { const y = i * .062; tree.push(tinted(put(new THREE.CylinderGeometry(.017 - i * .0009, .013 - i * .0009, .066, 7), bend(y) * .5, y + .03, 0, 0, 0, -bend(y) * 1.4), i % 2 ? 0x7a5230 : 0x9a6c40)); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + (i % 2) * .2, f = new THREE.PlaneGeometry(.27, .075, 6, 2), q = f.attributes.position; for (let j = 0; j < q.count; j++) { const x = q.getX(j) / .27 + .5, w = q.getY(j) / .0375; q.setXYZ(j, x * .24, (i % 2 ? .1 : .055) * Math.sin(x * 2.4) - x * x * (i % 2 ? .13 : .19) - Math.abs(w) * .014, w * .04 * Math.sin(Math.min(1, x * 1.15 + .1) * 3) ** .6); } f.computeVertexNormals(); tree.push(tinted(put(f, .058, .43, 0, 0, a), i % 2 ? 0x6f9a3e : 0x4f7f3a)); }
  const o = new THREE.Object3D(), grove = new THREE.InstancedMesh(weld(tree), std({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 }), palms.length); grove.castShadow = grove.receiveShadow = true; pit.add(grove);
  palms.forEach(([x, z, s], i) => { o.position.set(x, dune(x, z) - .01, z); o.rotation.y = i * 2.3; o.scale.setScalar(s); o.updateMatrix(); grove.setMatrixAt(i, o.matrix); });

  // The recorder's slab, on the far wall
  const W = 7.4, H = 3.1, slab = canvas(1480, 620), slabMap = texture(slab, { repeat: false });
  mesh(moulding(W, H), M.gold, 47.85, 3.3, C.z, far).rotation.y = -Math.PI / 2; decal(slabMap, W, H, 47.84, 3.3, C.z, 'e', far, { transparent: false, emissive: 0xffffff, emissiveMap: slabMap, emissiveIntensity: .85 });

  // On the left wall, the real video it placed
  const real = findSlab(), rw = 7.4, rh = rw * TALL / WIDE, rx = 43.4, ry = 3.45; // the torch on this wall is just left of it
  const surround = mesh(moulding(rw, rh), M.gold, rx, ry, -31.89, far); touch(decal(real.map, rw, rh, rx, ry, -31.87, 'n', far, { transparent: false, emissive: 0xffffff, emissiveMap: real.map, emissiveIntensity: .85 }), 'The real video it placed', 'find').userData.of = [surround];
  const ping = mesh(new THREE.RingGeometry(.92, 1, 48), new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), rx + (real.x / WIDE - .5) * rw, ry + (.5 - real.y / TALL) * rh, -31.85, far); ping.castShadow = ping.receiveShadow = false;

  // Painted falcons on the right, and one bird no scribe can explain
  const sky = mural(1500, 900, (g, w) => {
    column(g, 120, 130, 9); column(g, w - 120, 130, 9);
    for (let i = 0; i < 4; i++) { const x = 235 + i * 262, odd = i === 2; if (!odd) { g.drawImage(glyph('𓅃', [INK.red, INK.teal, INK.blue, INK.gold][i], INK.dark, 512), x, 330, 250, 300); continue; }
      g.save(); g.translate(x + 125, 480); g.lineWidth = 9; g.strokeStyle = INK.dark; g.fillStyle = INK.gold; const part = f => { g.beginPath(); f(); g.fill(); g.stroke(); };
      g.fillStyle = INK.red; part(() => { g.moveTo(-20, -18); g.lineTo(28, -18); g.lineTo(-22, -112); g.lineTo(-52, -112); g.closePath(); }); part(() => { g.moveTo(-112, -14); g.lineTo(-84, -14); g.lineTo(-112, -74); g.lineTo(-128, -74); g.closePath(); });
      g.fillStyle = INK.gold; part(() => g.ellipse(0, 0, 122, 27, 0, 0, 7)); g.fillStyle = INK.blue; part(() => { g.moveTo(-14, 8); g.lineTo(36, 8); g.lineTo(-28, 118); g.lineTo(-60, 118); g.closePath(); }); g.restore(); }
    for (let i = 0; i < 9; i++) g.drawImage(glyph('𓇳𓅃𓂀𓈖𓊝𓅃𓇳𓋹𓂀'.match(/./gu)[i], [INK.blue, INK.red, INK.teal][i % 3]), 232 + i * 116, 150, 104, 104);
    g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '600 50px Zilla'; g.fillText('Falcon, falcon, falcon, and whatever that is.', w / 2, 760, w - 420);
  });
  decal(sky, 5.2, 3.12, 43.2, 3.1, -18.03, 's', far);
  for (const [z, s] of [[-31.99, 'n'], [-18.01, 's']]) torch(38.6, 3, z, s); for (const z of [-29.6, -20.4]) torch(35, 3, z, 'w'); // kept to this side: further out they would show through the pyramid

  // The one hiding
  const kit = cat(.5); pit.add(kit); const rec = new THREE.Group(); rec.position.set(.62, 0, .55); kit.add(rec);
  mesh(bevel(.5, .34, .34, .03), M.lapis, 0, .17, 0, rec); const horn = mesh(new THREE.LatheGeometry([[.03, -.28], [.035, -.12], [.07, .05], [.15, .18], [.3, .27], [.31, .275], [.3, .28]].map(p => new THREE.Vector2(...p)), 32), Object.assign(M.gold.clone(), { side: THREE.DoubleSide }), 0, .62, .06, rec); horn.rotation.x = .5; mesh(weld([put(bevel(.53, .03, .37, .01), 0, .32), put(bevel(.53, .03, .37, .01), 0, .03), [-1, 1].map(s => put(new THREE.CylinderGeometry(.07, .07, .03, 20), s * .12, .18, .175, Math.PI / 2))]), M.gold, 0, 0, 0, rec); kit.visible = false;
  const craft = plane(M, mesh, pit); craft.visible = false; const idle = plane(M, mesh, pit); idle.scale.setScalar(.8);
  // Each plane's shadow, soft, sliding over the dunes under it
  const sc = canvas(128), sx = sc.getContext('2d'); sx.filter = 'blur(5px)'; sx.fillStyle = '#000'; sx.fillRect(28, 58, 66, 12); sx.fillRect(46, 18, 22, 92); sx.fillRect(28, 48, 10, 32); const shadeMap = texture(sc, { repeat: false });
  const shades = [craft, idle].map(() => { const m = mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeMap, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -6 }), 0, 0, 0, pit); m.castShadow = m.receiveShadow = false; return m; });
  const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.032, 0), std({ color: 0xd8a468, roughness: 1 }), 26); puff.frustumCulled = false; puff.visible = false; pit.add(puff);
  const hole = mesh(new THREE.CircleGeometry(.17, 24), new THREE.MeshBasicMaterial({ color: 0x3a2412, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, 0, 0, pit); hole.rotation.x = -Math.PI / 2; hole.castShadow = hole.receiveShadow = false;
  // Lays a shadow on the dune below a plane. Higher up it is wider and fainter.
  const Y = V(0, 1, 0), tilt = V(0, 0, 0), yaw = new THREE.Quaternion(), cast = (i, k) => { const p = [craft, idle][i], m = shades[i], { x, y, z } = p.position, d = 1 - ease(R * .86, R * .99, Math.hypot(x, z)), s = p.scale.x * (.9 + y * .12), e = .12; m.visible = p.visible && d * k > .01; if (!m.visible) return; m.position.set(x, dune(x, z) + .03, z); m.quaternion.setFromUnitVectors(Y, tilt.set(dune(x - e, z) - dune(x + e, z), 2 * e, dune(x, z - e) - dune(x, z + e)).normalize()).multiply(yaw.setFromAxisAngle(Y, p.rotation.y)); m.scale.setScalar(s); m.material.opacity = d * k; };
  return { cats: [kit], now, cast, ping, pit, sand, heat, heatMap, slab, slabMap, kit, craft, idle, puff, hole, TOMBS };
}

export function startFlyover({ W, say, sound, calm, update }) {
  const F = W.fly, rand = (a, b) => a + Math.random() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.283);
  // Every place on the sand that gets compared
  const N = 128, cells = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N * 2 - 1) * R, z = ((j + .5) / N * 2 - 1) * R; if (x * x + z * z < R * R * .96) cells.push([x * KM, z * KM, i, j]); }
  let cat, planes, found, best, luck, pass, text, glow = 0, want = 0, dug = 0, puffT = 9, rise = 0;

  // What one place hears of a pass: when the closest point is heard, and distance over speed (km, s)
  const hear = (p, x, z) => { const a = (x - p.x) * p.ux + (z - p.z) * p.uz, off = (x - p.x) * p.uz - (z - p.z) * p.ux, d = Math.hypot(off, p.alt); return [p.t0 + a / p.v + d / SOUND, Math.log(d / p.v), d]; };
  // The pitch heard at time s after the closest point is heard, as a share of the engine's own pitch.
  // Same formula as straight_flyby in Flyover's physics.py.
  const pitch = (s, v, d) => { const c = SOUND, q = s + d / c, a = c * c - v * v, x = (c * c * q - Math.sqrt(c ** 4 * q * q - a * (c * c * q * q - d * d))) / a, r = Math.hypot(d, v * x); return [1 / (1 + v * v * x / (r * c)), r]; };

  const label = t => { F.sand.userData = { label: t, act: 'dig' }; };
  function hide() {
    let x, z; do { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * 2.35; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.abs(x - river(z)) < .5 || F.TOMBS.some(([a, b, s]) => Math.hypot(x - a, z - b) < s + .45) || cat && Math.hypot(x - cat.x, z - cat.z) < 1);
    cat = { x, z }; planes = []; found = false; label('Dig here'); best = luck = pass = null; want = 0; rise = 0; F.kit.visible = false; F.craft.visible = false; F.hole.material.opacity = 0;
    text = 'A cat is under this sand with a recorder. Send a plane over.'; paint(); slab(); update();
  }
  function send() {
    if (pass || found || planes.length >= MAX) return;
    const n = planes.length, a = n ? planes[n - 1].a + rand(.75, 1.35) * (Math.random() < .5 ? 1 : -1) : rand(0, 6.283), off = rand(.35, 1.25) * (Math.random() < .5 ? 1 : -1), v = rand(.055, .075);
    const p = { a, ux: Math.cos(a), uz: Math.sin(a), v, alt: rand(.5, .85), f0: rand(150, 205), t0: 0, name: 'ABCDE'[n] }; p.x = cat.x * KM + off * p.uz; p.z = cat.z * KM - off * p.ux;
    const [t, dv, d] = hear(p, cat.x * KM, cat.z * KM), at = 88 + n * SLOT + rand(-12, 12); p.t0 = at - t; p.at = at; p.d = d; // closest point heard `at` seconds into the recording
    p.heard = [at + gauss() * SIGMA.t * .6, dv + gauss() * SIGMA.d * .5]; p.fit = cells.map(([x, z]) => hear(p, x, z));
    // Where it enters and leaves, on a circle a little wider than the sand
    const cx = p.x / KM, cz = p.z / KM, b = cx * p.ux + cz * p.uz, q = Math.sqrt(4.9 ** 2 - (cx * cx + cz * cz - b * b)); p.from = -b - q; p.to = -b + q; planes.push(p); want = Math.min(want, .35);
    pass = { p, t: 0 }; F.hole.material.opacity = 0; text = `Plane ${p.name} is passing. Watch the pitch fall.`;
    if (calm) { pass.t = 1; land(); return; }
    const K = 160, f = new Float32Array(K), l = new Float32Array(K); for (let i = 0; i < K; i++) { const [r, m] = pitch(when(p, i / (K - 1)) - p.at, v, d); f[i] = p.f0 * r; l[i] = Math.min(.5, .2 / m) * Math.min(1, i / 14, (K - 1 - i) / 14); } sound.plane(f, l, PASS);
    F.craft.visible = true; update();
  }
  const when = (p, k) => p.t0 + (p.from + (p.to - p.from) * k) * KM / p.v; // seconds into the recording at share k of the animation
  function land() { pass = null; F.craft.visible = false; search(); paint(); slab(); want = 1; glow = calm ? 1 : Math.min(glow, .3); update(); }

  // How badly each place fits all the passes, once the unknown start time is taken out
  function misfit(times) {
    const n = planes.length, out = new Float32Array(cells.length); let low = 1e9, at = 0;
    for (let c = 0; c < cells.length; c++) {
      let m = 0, s = 0; for (let i = 0; i < n; i++) m += times[i] - planes[i].fit[c][0]; m /= n;
      for (let i = 0; i < n; i++) { const q = planes[i], a = (times[i] - q.fit[c][0] - m) / SIGMA.t, b = (q.heard[1] - q.fit[c][1]) / SIGMA.d; s += a * a + b * b; }
      out[c] = s; if (s < low) { low = s; at = c; }
    }
    return { out, low, at };
  }
  const WORDS = ['', 'One plane', 'Two planes', 'Three planes', 'Four planes', 'Five planes'];
  function search() {
    const n = planes.length, real = misfit(planes.map(p => p.heard[0])); luck = 0; best = { x: cells[real.at][0] / KM, z: cells[real.at][1] / KM, out: real.out, low: real.low };
    if (n > 1) for (let i = 0; i < 20; i++) if (misfit(planes.map(() => rand(0, MAX * SLOT))).low <= real.low) luck++;
    best.sure = n > 2 && !luck;
    text = n === 1 ? 'One plane. It fits anywhere on the glow. Send another.' : n === 2 ? 'Two planes. Fewer places fit, but it could be luck.' : best.sure ? `${WORDS[n]}. Tap the brightest spot to dig.` : n < MAX ? 'Luck does nearly as well. Send another plane.' : 'Still not enough evidence. Dig on a hunch.';
  }

  // The glow, drawn over the sand
  const small = canvas(N), sg = small.getContext('2d'), mist = canvas(32), mg = mist.getContext('2d'); mg.imageSmoothingQuality = 'high';
  function paint() {
    const g = F.heat.getContext('2d'), S = F.heat.width; g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    if (best) {
      const im = sg.createImageData(N, N); cells.forEach(([, , i, j], c) => { const p = Math.exp(-.5 * (best.out[c] - best.low)), k = (j * N + i) * 4; im.data[k] = 255 * Math.min(1, p * 1.2); im.data[k + 1] = 255 * (p * .07 + p ** 6 * .4); im.data[k + 2] = 255 * Math.min(1, p * .62 + p ** 4 * .1); im.data[k + 3] = 255; });
      sg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, S, S);
      mg.drawImage(small, 0, 0, 32, 32); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < planes.length; i++) g.drawImage(mist, 0, 0, S, S); g.globalCompositeOperation = 'source-over'; // a soft halo, so a small spot still shows
      g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,205,120,.75)'; for (const p of planes) { const m = k => [((p.x / KM + p.ux * k) / R + 1) / 2 * S, ((p.z / KM + p.uz * k) / R + 1) / 2 * S]; g.beginPath(); g.moveTo(...m(-9)); g.lineTo(...m(9)); g.stroke(); } g.setLineDash([]);
    }
    F.heatMap.needsUpdate = true;
  }

  // The recording: a dark slab with the pitch of each pass in pink
  const back = canvas(1480, 620); { const g = back.getContext('2d'); g.fillStyle = '#0c131b'; g.fillRect(0, 0, 1480, 620); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(70,150,175,${Math.random() * .28})`; g.fillRect(70 + Math.random() * 1380, 92 + Math.random() * 408, 3, 2); }
    g.fillStyle = '#f6e2b4'; g.font = '46px Bevan'; g.textBaseline = 'middle'; g.fillText('What the recorder heard', 70, 50); g.font = '600 38px Zilla'; g.fillStyle = '#9fc3cf'; g.textAlign = 'right'; g.fillText('time →', 1450, 52); g.save(); g.translate(38, 296); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('pitch →', 0, 0); g.restore(); }
  const px = t => 70 + t / (MAX * SLOT) * 1380, py = f => 500 - (f - 60) / 420 * 408;
  function trace(g, p, k) {
    for (const [h, w, s] of [[2, 3, 'rgba(110,205,215,.5)'], [1, 7, PINK]]) { g.beginPath(); let on = false; for (let i = 0; i <= 90; i++) { if (i / 90 > k) break; const t = p.at - 78 + i / 90 * 156, f = p.f0 * h * pitch(t - p.at, p.v, p.d)[0]; on ? g.lineTo(px(t), py(f)) : g.moveTo(px(t), py(f)); on = true; } g.lineWidth = w; g.strokeStyle = s; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
  }
  function slab() {
    const g = F.slab.getContext('2d'); g.drawImage(back, 0, 0);
    for (const p of planes) {
      const live = pass?.p === p; trace(g, p, live ? Math.max(0, Math.min(1, (when(p, pass.t) - p.at + 78) / 156)) : 1); if (live) continue;
      const x = px(p.at - 78), y = py(p.f0 * 1.28), w = px(156) - px(0); g.lineWidth = 3; g.strokeStyle = '#e8eef2'; g.strokeRect(x - 6, y, w + 12, py(p.f0 * .78) - y); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 44, 44, 44); g.fillStyle = '#0c131b'; g.font = '600 34px Zilla'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.name, x + 16, y - 21);
    }
    const n = planes.length, line = !best ? 'Listening…' : best.sure ? `Likely spot found. Luck matched it ${luck} times in 20.` : n < 3 ? 'Not enough evidence' : `Not enough evidence. Luck matched it ${luck} times in 20.`;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '44px Bevan'; g.fillStyle = best?.sure ? '#ffb3d8' : '#f6e2b4'; g.fillText(line, 70, 562, 1370); F.slabMap.needsUpdate = true;
  }

  const o = new THREE.Object3D(), bits = Array.from({ length: 26 }, () => ({})), spot = V(0, 0, 0);
  function burst(x, z, k) { spot.set(x, dune(x, z), z); puffT = 0; F.puff.visible = !calm; if (!calm) W.puffs?.dust(F.pit.localToWorld(V(x, spot.y + .05, z)), k > .9 ? 18 : 9, { spread: .16, wild: .7 * k, size: .34 * k, life: 1.5, v: V(0, .9 * k, 0) }); bits.forEach(b => { const a = rand(0, 6.283), s = rand(.3, 1) * k; b.x = Math.cos(a) * s; b.z = Math.sin(a) * s; b.y = rand(1.2, 2.6) * k; b.s = rand(.5, 1.5); }); }
  function dig(ray) {
    if (found) { sound.purr(); return say('It was never lost. It was recording.'); } if (pass) return;
    const c = new THREE.Raycaster(ray.origin, ray.direction), hit = c.intersectObject(F.sand)[0]; if (!hit) return; const p = F.pit.worldToLocal(hit.point.clone()), miss = Math.hypot(p.x - cat.x, p.z - cat.z), n = planes.length; dug++;
    if (miss > REACH) { burst(p.x, p.z, .7); F.hole.position.set(p.x, dune(p.x, p.z) + .02, p.z); F.hole.material.opacity = .75; sound.thud(.5); return say(!n ? 'Just sand. Send a plane over and see what glows.' : Math.hypot(p.x - best.x, p.z - best.z) > REACH ? 'Just sand. Try where the glow is brightest.' : n < MAX ? 'Just sand. Even the best guess can miss. Send another plane.' : 'Just sand. Even the best guess can miss. Try close by.'); }
    found = true; label('Pet the cat'); rise = calm ? 1 : 0; F.hole.material.opacity = 0; F.kit.visible = true; F.kit.position.set(cat.x, dune(cat.x, cat.z) - .9, cat.z); F.kit.rotation.y = Math.atan2(-1, 0) ; burst(cat.x, cat.z, 1); sound.chime(); sound.purr();
    const off = best && Math.round(Math.hypot(best.x - cat.x, best.z - cat.z) * KM * 100) * 10;
    text = !n ? 'Found with no planes. That was luck, which Flyover checks for.' : `Found with ${WORDS[n].toLowerCase()}. The best guess was ${off < 10 ? 'spot on' : off + ' m away'}.`; update();
  }

  const at = V(0, 0, 0);
  hide();
  return {
    send, hide, dig, get text() { return text; }, get found() { return found; }, get busy() { return !!pass; }, get left() { return MAX - planes.length; }, get state() { return { cat, planes, best, luck, pass }; },
    active(v) { if (!v && pass) land(); label(!v ? 'Walk in' : found ? 'Pet the cat' : 'Dig here'); },
    frame(dt, time) {
      const T = calm ? 0 : time, a = T * .32, breeze = Math.sin(T * .9); F.now.value = T; F.idle.position.set(Math.cos(a) * 2.75, 4.35 + Math.sin(T * .7) * .15, Math.sin(a) * 2.75); F.idle.rotation.set(.42 + breeze * .07, -a - Math.PI / 2, Math.cos(T * .7) * .06, 'YXZ'); F.idle.userData.prop.rotation.x = T * 31; F.cast(1, .3);
      if (pass) {
        const { p } = pass; pass.t = Math.min(1, pass.t + dt / PASS); const k = pass.t, m = p.from + (p.to - p.from) * k, e = Math.min(1, k * 9, (1 - k) * 9); F.craft.position.set(p.x / KM + p.ux * m, p.alt / KM + .15, p.z / KM + p.uz * m); const bank = (1 - ease(0, .24, k)) * .95 - ease(.78, 1, k) * .95; F.craft.rotation.set(bank + Math.sin(time * 2.1) * .06, -p.a, Math.sin(time * 1.4) * .025 + ease(.8, 1, k) * .2, 'YXZ'); F.craft.scale.setScalar(Math.max(.001, e * 1.5)); F.craft.userData.prop.rotation.x = time * 37; F.cast(0, .4 * e); // it rolls level over the sand, then peels away
        slab(); if (k >= 1) land();
      } else F.cast(0, 0);
      if (!calm) { const k = time * .45 % 1; F.ping.scale.setScalar(.1 + k * .75); F.ping.material.opacity = (1 - k) ** 2 * .9; }
      glow += (want - glow) * damp(2.6, dt); F.sand.material.emissiveIntensity = glow * (calm ? 1 : .93 + Math.sin(time * 2.4) * .07); F.sand.material.color.setScalar(1 - glow * .5);
      if (F.kit.visible) { rise = Math.min(1, rise + dt * .95); const b = 1 - (1 - rise) ** 3, shake = rise > .5 && rise < 1 ? Math.sin(rise * 95) * Math.sin((rise - .5) * 2 * Math.PI) : 0; F.kit.position.y = dune(cat.x, cat.z) - .9 * (1 - b) + Math.sin(b * Math.PI) * .22; F.kit.rotation.z = shake * .1; F.kit.scale.setScalar(.5).y = .5 * (1 + Math.sin(b * Math.PI) * .12); if (shake && rise < .8) W.puffs?.dust(F.pit.localToWorld(V(cat.x, dune(cat.x, cat.z) + .5, cat.z)), 1, { spread: .2, wild: .8, size: .16, life: .8 }); } // up it comes, and shakes the sand off
      if (F.puff.visible) { puffT += dt; bits.forEach((b, i) => { o.position.set(spot.x + b.x * puffT, spot.y + b.y * puffT - 3.4 * puffT * puffT, spot.z + b.z * puffT); o.scale.setScalar(b.s * Math.max(0, 1 - puffT * 1.1)); o.updateMatrix(); F.puff.setMatrixAt(i, o.matrix); }); F.puff.instanceMatrix.needsUpdate = true; if (puffT > 1) F.puff.visible = false; }
    },
  };
}
