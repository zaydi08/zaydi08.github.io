// The mine: a yard with a cart in it, and one stop down the line for each job.
import * as THREE from '../lib/three.module.min.js';
import { sign, canvas, texture, mural, glyph, INK } from './textures.js';
import { buildMine, timber, hewn, worn, fuse, ring } from './mine.js';

// The yard is laid out facing north, then turned to face west: x runs along the far wall, z toward the door.
const BACK = -5.97;

export function buildWork({ T, M, scene, inside: tomb, mesh, box, decal, touch, torch, torches, brazier, cat, solid }) {
  const inside = new THREE.Group(); inside.position.set(-20, 0, -25); inside.rotation.y = Math.PI / 2; tomb.add(inside);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
  const mine = buildMine({ T, M, scene, solid, torches }), cats = [], pet = (scale, x, y, z, ry, g) => { const c = cat(scale); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); cats.push(pet0(c)); return c; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), wood = (w, h, d, x, y, z, g, bevel = .012) => mesh(hewn(w, h, d, bevel, x * 1.7 + y * .9 + z), mine.wood, x, y, z, g), slab = (w, h, d, m, x, y, z, g, bevel = .025) => mesh((m === M.stone || m === M.block ? hewn : timber)(w, h, d, bevel, x + z), m, x, y, z, g);
  const cloth = c => std({ color: c, roughness: .95 }), linen = cloth(0xe6c988), scarlet = cloth(0x8e2418);
  // A cat keeps its joints, but the pieces between them are drawn together
  const pet0 = c => { const u = c.userData, eyes = u.eyes || []; for (const e of eyes) e.castShadow = false; for (const j of [c, u.torso, u.head, u.tip, ...(u.ears || [])]) if (j?.isGroup) fuse(j, eyes, false); return c; };
  const hit = (w, h, d, x, y, z, g, label, act, of = [g]) => { const m = mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }), x, y, z, g); m.castShadow = false; touch(m, label, act); m.userData.of = of; return m; };
  // A moulded frame with a dark back, so a sign sits inside it
  const frame4 = (w, h, x, y, z, g, m = M.gold, t = .1) => { slab(w + .06, h + .06, .05, m, x, y, z - .035, g, .01); for (const k of [-1, 1]) { slab(w + t * 2, t, .13, m, x, y + k * (h + t) / 2, z - .02, g, .028); slab(t, h + .02, .13, m, x + k * (w + t) / 2, y, z - .02, g, .028); } };
  const plaque = (name, role, w, x, y, z, g) => { frame4(w, w * .3, x, y, z, g); decal(sign(name, { w: 1000, h: 300, size: 92, sub: role, bg: '#2a1709' }), w, w * .3, x, y, z, 0, g, { transparent: false }); };

  // ---------- The yard ----------
  // The line map: tap a stop to ride straight to it
  const NAMES = [['Stray Studios', 'Freelance'], ['Pulsar', 'SWE intern'], ['CS 128', 'Teaching assistant'], ['Coming next', 'Still digging']];
  const board = (() => {
    const c = canvas(1500, 700), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 1500, 700); 
    g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '84px Bevan'; g.fillText('The work line', 750, 170);
    g.strokeStyle = INK.red; g.lineWidth = 20; g.beginPath(); g.moveTo(230, 350); g.lineTo(930, 350); g.stroke(); g.setLineDash([26, 26]); g.beginPath(); g.moveTo(945, 350); g.lineTo(1270, 350); g.stroke(); g.setLineDash([]);
    NAMES.forEach(([a, b], i) => { const x = 230 + i * 347; g.beginPath(); g.arc(x, 350, 34, 0, 7); g.fillStyle = i === 3 ? INK.gold : INK.cream; g.fill(); g.lineWidth = 14; g.strokeStyle = INK.dark; g.stroke(); g.fillStyle = INK.dark; g.font = '45px Bevan'; g.fillText(a, x, 470); g.font = '42px Zilla'; g.fillText(b, x, 526); });
    return texture(c, { repeat: false });
  })();
  const map = new THREE.Group(); map.position.set(-4.05, 2.75, BACK); inside.add(map); const painted = decal(board, 4.1, 1.92, 0, 0, .06, 0, map, { transparent: false }); for (const k of [-1, 1]) { slab(4.34, .14, .13, mine.wood, 0, k * 1.0, .05, map, .025); slab(.14, 1.9, .13, mine.wood, k * 2.1, 0, .05, map, .025); for (const j of [-1, 1]) { slab(.26, .26, .025, M.bronze, k * 2.1, j * 1.0, .12, map, .008); mesh(new THREE.SphereGeometry(.03, 10, 7), M.gold, k * 2.1, j * 1.0, .135, map); } } fuse(map, [painted]);
  NAMES.forEach(([a], i) => { hit(.92, 1.3, .1, -4.05 - 1.42 + i * .948, 2.6, BACK + .12, inside, `Ride to ${a}`, 'ride', [map]).userData.i = i + 1; });
  const deck = mine.cart; hit(1.5, 1.9, 2.1, 0, .9, 0, deck, 'Hop in', 'ride', [mine.body]).userData.i = 1;
  // A buffer at the near end of the rails, and a cat who runs the station
    const bolt = ring([[.026, -.008], [.026, 0], [.017, .002], [.016, .012], [0, .014]], 6).rotateX(Math.PI / 2);
  const buffer = (x, z, g, ry = 0) => {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    for (const s of [-.55, .55]) { wood(.17, .98, .17, s, .49, 0, b, .02); const q = wood(.12, .95, .12, s, .36, .34 * -1, b, .015); q.rotation.x = .75; slab(.19, .05, .19, mine.iron, s, .96, 0, b, .01); }
    mesh(hewn(1.5, .25, .13, .02, x + z), mine.paint, 0, .8, .1, b); for (const s of [-.66, 0, .66]) { slab(.07, .262, .145, mine.iron, s, .8, .1, b, .006); for (const y of [.74, .86]) mesh(bolt, mine.iron, s, y, .178, b); } // one heavy beam, its red paint nearly gone
    for (const s of [-.4, .4]) { mesh(new THREE.CylinderGeometry(.05, .05, .2, 12), mine.iron, s, .58, .16, b).rotation.x = Math.PI / 2; mesh(ring([[0, .03], [.1, .025], [.12, 0], [.11, -.03], [0, -.03]], 18), mine.steel, s, .58, .28, b).rotation.x = Math.PI / 2; } wood(1.25, .14, .12, 0, .58, .04, b); return fuse(b);
  };
  buffer(0, 3.9, inside);
  const master = pet(.62, -2.35, .34, 1, .5, inside); slab(.84, .1, .84, M.stone, -2.35, .05, 1, inside, .03); slab(.74, .24, .74, M.stone, -2.35, .22, 1, inside, .04);
  const cap = new THREE.Group(); cap.position.set(0, .24, 0); master.userData.head.add(cap); // felt that has lost its stiffness, a leather band and peak, a brass badge
  const felt = worn(std({ color: 0x5c1712, roughness: 1 }), 'felt', T), hide = worn(std({ color: 0x1d120b, roughness: .5 }), 'hide', T), brass = worn(std({ color: 0xa87f3c, metalness: 1, roughness: .35 }), 'steel', T);
  { const g = ring([[.188, -.05], [.196, -.03], [.2, 0], [.212, .045], [.216, .062], [.21, .078], [.19, .088], [.13, .08], [.06, .072], [0, .07]], 40), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), y = P.getY(i), k = Math.max(0, y); P.setY(i, y + k * (.12 * Math.sin(a * 2 + 1) - .3 * Math.sin(a) * -.6 + .07 * Math.sin(a * 5))); P.setX(i, P.getX(i) * (1 + k * .5 * Math.sin(a * 3))); } g.computeVertexNormals(); mesh(g, felt, 0, .01, 0, cap); }
  mesh(ring([[.19, -.052], [.2005, -.05], [.2035, -.035], [.2035, -.018], [.2, -.012], [.19, -.012]], 40), hide, 0, 0, 0, cap);
  { const p = [], ix = [], N = 20, R = 4; for (const under of [0, 1]) for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 2.1, t = j / R, out = .196 + t * .105 * Math.cos(a * 1.42) ** .7; p.push(Math.sin(a) * out, -.045 - t * t * .03 - (1 - Math.cos(a)) * .03 - under * .007, Math.cos(a) * out); } const S = (N + 1) * (R + 1); for (const u of [0, 1]) for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = u * S + j * (N + 1) + i, b = a + N + 1; u ? ix.push(a, a + 1, b + 1, a, b + 1, b) : ix.push(a, b + 1, a + 1, a, b, b + 1); } for (let i = 0; i < N; i++) { const a = R * (N + 1) + i; ix.push(a, a + S, a + S + 1, a, a + S + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); mesh(g, hide, 0, 0, 0, cap); }
  mesh(ring([[0, .014], [.012, .013], [.02, .008], [.028, .009], [.031, .004], [.031, 0]].reverse(), 18).rotateX(Math.PI / 2), brass, 0, .022, .203, cap); fuse(cap);
  hit(1, 1.7, 1, -2.35, .85, 1, inside, 'Talk to the station master', 'master', [master]);

  // The weighing of the resume
  const s = new THREE.Group(); s.position.set(3.9, 0, -2.6); s.rotation.y = -.35; inside.add(s); slab(1.4, .14, 1, M.stone, 0, .07, 0, s, .03); slab(1.2, .18, .82, M.stone, 0, .22, 0, s, .03);
  mesh(ring([[0, .3], [.26, .3], [.27, .34], [.2, .37], [.11, .42], [.07, .52], [.055, .7], [.075, .74], [.075, .78], [.05, .82], [.042, 1.6], [.07, 1.66], [.08, 1.72], [.05, 1.76], [.05, 1.95], [.1, 1.98], [.11, 2.04], [.07, 2.12], [0, 2.17]], 26), M.gold, 0, 0, 0, s);
  const beam = new THREE.Group(); beam.position.y = 1.9; s.add(beam); for (const k of [-1, 1]) { const b = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .02, .07), V(k * .3, .075, .07), V(k * .6, .03, .05), V(k * .82, 0, 0)]), 16, .026, 8), M.gold, 0, 0, 0, beam); b.scale.y = 1; mesh(new THREE.TorusGeometry(.035, .011, 6, 14), M.gold, k * .82, -.01, 0, beam); } mesh(new THREE.CylinderGeometry(.075, .075, .06, 20), M.gold, 0, .02, .08, beam).rotation.x = Math.PI / 2; const needle = mesh(new THREE.ConeGeometry(.018, .34, 6), mine.steel, 0, -.18, .1, beam); needle.rotation.x = Math.PI;
  const dish = ring([[0, -.03], [.14, -.025], [.26, .015], [.33, .075], [.345, .08], [.335, .055], [.26, -.01], [.14, -.05], [0, -.055]].reverse(), 30), link = new THREE.TorusGeometry(.017, .0045, 5, 9), LINKS = 26; link.scale(.72, 1, 1);
  const pans = [-1, 1].map(k => {
    const p = new THREE.Group(); s.add(p); mesh(dish, M.gold, 0, -.82, 0, p); const o = new THREE.Object3D(), chain = new THREE.InstancedMesh(link, M.gold, LINKS * 3); chain.castShadow = false; p.add(chain);
    for (let c = 0; c < 3; c++) { const a = c * Math.PI * 2 / 3 + .5, end = V(Math.cos(a) * .335, -.745, Math.sin(a) * .335), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), end.clone().normalize().negate()); for (let i = 0; i < LINKS; i++) { o.position.copy(end).multiplyScalar((i + .5) / LINKS); o.quaternion.copy(q); o.rotateY(i % 2 * Math.PI / 2); o.updateMatrix(); chain.setMatrixAt(c * LINKS + i, o.matrix); } }
    return { p, k, sway: 0, v: 0 };
  });
  const roll = mesh(ring([[0, -.2], [.02, -.21], [.035, -.195], [.05, -.215], [.07, -.21], [.07, .21], [.05, .215], [.035, .195], [.02, .21], [0, .2]], 16), linen, 0, -.76, 0, pans[0].p); roll.rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(.074, .074, .045, 16), scarlet, 0, -.76, 0, pans[0].p).rotation.z = Math.PI / 2;
  // An ostrich feather, curling over at the tip
  const feather = (() => { const N = 26, p = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, w = .004 + Math.sin(Math.max(0, t * 1.15 - .15) * Math.PI) ** .7 * .085 * (1 - .12 * (i % 3)), x = .16 * t * t * t, y = t * .52 - .1 * t ** 5; for (const e of [-1, 0, 1]) p.push(x + e * w, y - Math.abs(e) * .03, Math.abs(e) * .03 + t * t * .06); if (i) { const b = i * 3; for (const e of [0, 1]) ix.push(b + e - 3, b + e - 2, b + e + 1, b + e - 3, b + e + 1, b + e); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return mesh(g, std({ color: 0xf5efe0, side: THREE.DoubleSide, emissive: 0xf5efe0, emissiveIntensity: .1 }), -.06, -.8, 0, pans[1].p); })(); feather.rotation.z = .1;
  hit(2, 2.2, 1, 0, 1.1, 0, s, 'Weigh a resume', 'weigh');
  for (const z of [-29.4, -20.6]) { torch(-26, 3, z === -29.4 ? -31 : -22.9, 'w'); brazier(-15.1, z === -29.4 ? -30 : -20, 1.1, tomb, 1.1); }
  // Builders on the side walls, still carrying
  for (const [x, side] of [[-6.47, 'w'], [6.47, 'e']]) decal(mural(1400, 760, (g, w) => { [...'𓀗𓀙𓉴𓀛'].forEach((c, i) => g.drawImage(glyph(c, [INK.red, INK.blue, INK.gold, INK.teal][i], INK.dark, 512), 90 + i * 310, 170, 300, 430)); }), 4.6, 2.5, x, 2.5, side === 'w' ? -2.6 : -3.4, side, inside);

  // ---------- Down the line ----------
  // Each stop is built facing the track, 5.6 m to the right of it
  const stop = (i, right = 5.6, along = 0) => { const f = mine.frame(mine.halts[i]), g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.r, right).addScaledVector(f.t, along); g.rotation.y = right ? Math.atan2(-f.r.x, -f.r.z) : Math.atan2(-f.t.x, -f.t.z); mine.group.add(g); g.updateMatrixWorld(true); return g; };
  const coal = std({ color: 0x140a06, emissive: 0xff4a10, emissiveIntensity: 1.1, roughness: 1, flatShading: true });
  const bowl = (x, z, g, k = .9, y = 1) => { const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b); mesh(ring([[0, y - .3], [.1, y - .29], [.24, y - .18], [.335, y - .01], [.36, y], [.36, y + .025], [.325, y + .02], [.22, y - .1], [0, y - .12]], 24), M.bronze, 0, 0, 0, b); mesh(ring([[.045, y - .28], [.07, y - .34], [.04, y - .4], [.035, .3], [.075, .22], [.05, .16]], 14), M.bronze, 0, 0, 0, b); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, l = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .24, 0), V(.12, .2, 0), V(.2, .06, 0), V(.27, .02, 0)]), 8, .022, 6), M.bronze, 0, 0, 0, b); l.rotation.y = a; } for (let i = 0; i < 9; i++) { const c = mesh(new THREE.IcosahedronGeometry(.075, 0), coal, Math.cos(i * 2.4) * .2 * (i / 9) ** .5, y - .05 + (i % 3) * .015, Math.sin(i * 2.4) * .2 * (i / 9) ** .5, b); c.rotation.set(i, i * 2, 0); c.castShadow = false; } const p = g.localToWorld(V(x, y + .28, z)); torches.push({ p, s: (p.x * 5 + p.z * 11) % 50 + 50, k }); };
  const dates = (a, b) => { const c = canvas(520, 384), g = c.getContext('2d'); g.fillStyle = '#2a1709'; g.fillRect(0, 0, 520, 384); g.strokeStyle = INK.gold; g.lineWidth = 10; g.strokeRect(16, 16, 488, 352); g.fillStyle = '#f6d488'; g.textAlign = 'center'; g.font = '88px Bevan'; g.fillText(a, 260, 182); g.font = '64px Zilla'; g.fillText(b, 260, 282); return texture(c, { repeat: false }); };
  const mile = (n, when, x, z, ry, g) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); slab(.95, 1.22, .2, M.stone, 0, .61, 0, q, .035); slab(1.08, .12, .32, M.stone, 0, .06, 0, q, .03); slab(1.03, .08, .26, M.stone, 0, 1.24, 0, q, .025); for (const k of [-1, 1]) { slab(.92, .03, .03, M.gold, 0, .82 + k * .325, .105, q, .008); slab(.03, .66, .03, M.gold, k * .435, .82, .105, q, .008); } const t = dates(when, n); decal(t, .84, .62, 0, .82, .105, 0, q, { transparent: false, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .45 }); };

  const stud = new THREE.SphereGeometry(.022, 8, 6), settle = (g, ...keep) => fuse(g, [...cats, ...keep]);
  // Stop 1, Stray Studios: a market stall selling websites, run by strays
  const stall = stop(1), crate = (w, x, y, z, ry) => { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; stall.add(c); slab(w * .94, w * .94, w * .94, dark, 0, w / 2, 0, c, .005); for (const f of [0, 1, 2, 3]) { const s = new THREE.Group(); s.rotation.y = f * Math.PI / 2; c.add(s); for (let i = 0; i < 4; i++) wood(w * .98, w / 4 - .012, .025, 0, w * (i + .5) / 4, w / 2 - .02, s, .006); for (const k of [-1, 1]) wood(.07, w, .03, k * (w / 2 - .035), w / 2, w / 2, s, .008); } for (let i = 0; i < 4; i++) wood(w / 4 - .01, .025, w, w * (i + .5) / 4 - w / 2, w - .005, 0, c, .006); return c; };
  const dark = std({ color: 0x140c07, roughness: 1 });
  for (let i = 0; i < 9; i++) wood(.29, .8, .05, -1.2 + i * .3, .46, .33, stall, .01); slab(2.7, .8, .6, dark, 0, .44, 0, stall, .01); for (const y of [.12, .78]) { slab(2.8, .075, .05, M.bronze, 0, y, .365, stall, .012); for (let i = 0; i < 9; i++) mesh(stud, M.gold, -1.2 + i * .3, y, .392, stall).castShadow = false; } slab(2.95, .09, .95, M.stone, 0, .945, .03, stall, .028);
  for (const x of [-1.35, 1.35]) for (const z of [-.75, .4]) wood(.1, 2.36, .1, x, 1.18, z, stall, .015); for (const [y, z] of [[2.36, .4], [2.52, -.75]]) wood(2.95, .08, .08, 0, y, z, stall);
  // The awning: heavy cloth that sags between its poles, with a scalloped hem
  { const c = canvas(576, 64), g = c.getContext('2d'); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#c9b48a' : '#74261b'; g.fillRect(i * 64, 0, 64, 64); g.fillStyle = '#0002'; g.fillRect(i * 64, 0, 2, 64); } for (let i = 0; i < 90; i++) { const x = i * 131 % 576, y = i * 47 % 64, r = 6 + i * 7 % 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? '#3a281818' : '#fff4d814'); q.addColorStop(1, '#3a281800'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } { const q = g.createLinearGradient(0, 0, 0, 22); q.addColorStop(0, '#2a1a0e88'); q.addColorStop(1, '#2a1a0e00'); g.fillStyle = q; g.fillRect(0, 0, 576, 22); } for (let y = 0; y < 64; y += 2) { g.fillStyle = y % 4 ? '#00000012' : '#ffffff10'; g.fillRect(0, y, 576, 1); }
    const nx = 72, rows = [], p = [], u = [], ix = []; for (let j = 0; j <= 14; j++) { const t = j / 10, hem = Math.max(0, j - 10) / 4; for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * 3.06, sag = Math.sin(Math.min(1, t) * Math.PI) * .085 * (.55 + .45 * Math.abs(Math.cos(i / nx * Math.PI))) + (hem ? 0 : Math.sin(i / nx * Math.PI * 9) ** 2 * .012 * Math.min(1, t)), drop = hem * (.13 + .11 * Math.abs(Math.sin(i / nx * Math.PI * 9))); p.push(x * (1 - .012 * Math.sin(Math.min(1, t) * Math.PI)), 2.6 - Math.min(1, t) * .23 - sag - drop, -.92 + Math.min(1, t) * 1.55 + hem * .035 + (hem ? Math.sin(i / nx * Math.PI * 18) * .012 * hem : 0)); u.push(i / nx, t); if (i && j) { const b = j * (nx + 1) + i; ix.push(b, b - nx - 1, b - 1, b - 1, b - nx - 1, b - nx - 2); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(ix); q.computeVertexNormals(); mesh(q, std({ map: texture(c), roughness: .95, side: THREE.DoubleSide, normalMap: T.wood.normalMap, normalScale: new THREE.Vector2(.25, .25) }), 0, 0, 0, stall); }
  // Five websites on the counter, painted on one sheet
  const sheet = canvas(2100, 320), sg = sheet.getContext('2d'); [INK.red, INK.blue, INK.teal, INK.gold, INK.green].forEach((accent, n) => { const g = sg; g.save(); g.translate(n * 420, 0); g.fillStyle = INK.cream; g.fillRect(0, 0, 420, 320); g.fillStyle = INK.dark; g.fillRect(0, 0, 420, 44); g.fillStyle = accent; g.fillRect(26, 70, 368, 110); g.fillStyle = INK.dark; for (let i = 0; i < 3; i++) g.fillRect(26 + i * 128, 206, 112, 60 + (i + n) % 3 * 14); g.restore(); });
  const pages = std({ map: texture(sheet, { repeat: false }), roughness: .7 }); for (let i = 0; i < 5; i++) { const q = new THREE.Group(); q.position.set(-1.06 + i * .53, 1.2, .2); q.rotation.x = -.3; stall.add(q); slab(.5, .39, .03, mine.wood, 0, 0, -.02, q, .008); const g = new THREE.PlaneGeometry(.45, .34), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (u.getX(k) + i) / 5); mesh(g, pages, 0, 0, .002, q); wood(.03, .3, .03, 0, -.03, -.09, q).rotation.x = .55; }
  frame4(2.8, .9, 0, 3.1, .34, stall); for (const x of [-1.1, 1.1]) wood(.09, .5, .09, x, 2.5, .3, stall); decal(sign('Stray Studios', { w: 1000, h: 320, size: 112, sub: 'Freelance web developer', bg: '#2a1709' }), 2.8, .9, 0, 3.1, .34, 0, stall, { transparent: false });
  pet(.5, -.1, .98, -.5, .1, stall); pet(.55, -2.1, 0, .5, .5, stall); pet(.42, 2, .5, -.1, -.4, stall); crate(.68, 2, 0, -.1, -.08).scale.y = .74; crate(.62, 2.75, 0, -.5, .4);
  bowl(-2.6, -.6, stall); bowl(3.1, .6, stall); mile('to now', 'Jan 2026', -1.9, 1.75, .25, stall);
  hit(3.4, 3.6, 2.2, 0, 1.8, -.1, stall, 'Stray Studios', 'stray-studios');

  settle(stall);

  // Stop 2, Pulsar Microelectronics: a meeting room that can't be booked twice, and a heap of offer letters
  const meet = stop(2);
  slab(2.2, .1, 1.2, M.stone, 0, .83, 0, meet, .035); slab(2.06, .05, 1.06, M.bronze, 0, .765, 0, meet, .012); slab(.44, .66, .5, M.stone, 0, .42, 0, meet, .04); slab(.7, .1, .72, M.stone, 0, .05, 0, meet, .03);
  for (const [x, z, ry] of [[-.72, -.85, .2], [0, -.95, 0], [.72, -.85, -.2]]) { pet(.62, x, .32, z, ry, meet); slab(.52, .07, .52, M.bronze, x, .285, z, meet, .02); for (const a of [-1, 1]) for (const b of [-1, 1]) wood(.06, .26, .06, x + a * .19, .13, z + b * .19, meet); }
  for (const x of [-.72, 0, .72]) { const p = slab(.34, .008, .44, linen, x, .885, .02, meet, .003); p.rotation.y = x * -.3 + .05; const q = mesh(new THREE.CylinderGeometry(.006, .012, .26, 6), M.gold, x + .13, .9, .08, meet); q.rotation.set(1.5, 0, .5); mesh(new THREE.CylinderGeometry(.03, .04, .05, 12), M.lapis, x - .24, .905, -.12, meet); }
  for (const x of [-1.35, 1.35]) { wood(.14, 3.05, .14, x, 1.52, -1.64, meet, .02); slab(.24, .1, .24, mine.iron, x, .05, -1.64, meet, .015); } wood(2.9, .12, .12, 0, 2.02, -1.66, meet);
  plaque('Pulsar Microelectronics', 'Software engineering intern', 2.7, 0, 2.6, -1.55, meet);
  const diary = (() => { // the week's bookings: every cell is taken once
    const c = canvas(700, 620), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 700, 620); g.fillStyle = INK.dark; g.font = '54px Bevan'; g.textAlign = 'center'; g.fillText('Room bookings', 350, 78);
    g.font = '34px Zilla'; ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => g.fillText(d, 98 + i * 126, 136));
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { g.strokeStyle = '#2a170966'; g.lineWidth = 3; g.strokeRect(38 + x * 126, 156 + y * 82, 120, 76); if ((x * 3 + y * 2) % 5 < 4) { g.fillStyle = [INK.red, INK.blue, INK.teal, INK.gold, INK.green][(x * 2 + y) % 5]; g.fillRect(44 + x * 126, 162 + y * 82, 108, 64); } }
    return texture(c, { repeat: false });
  })();
  const wall = new THREE.Group(); wall.position.set(-2.75, 0, -1.1); wall.rotation.y = .5; meet.add(wall); frame4(1.7, 1.5, 0, 1.75, 0, wall, mine.wood, .09); for (const x of [-.8, .8]) wood(.1, 1.02, .1, x, .51, -.06, wall); for (const x of [-.7, .7]) for (const y of [1.08, 2.42]) mesh(stud, M.gold, x * 1.13, y, .06, wall); decal(diary, 1.7, 1.5, 0, 1.75, 0, 0, wall, { transparent: false });
  // The heap: rolled letters, each tied with a red ribbon
  const post = new THREE.Group(), rolls = []; meet.add(post); for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) rolls.push([2.05 + i * .23 + r * .115, .11 + r * .19]);
  for (const [geo, m] of [[ring([[0, -.27], [.02, -.285], [.032, -.27], [.045, -.3], [.06, -.28], [.075, -.31], [.105, -.305], [.108, 0], [.105, .305], [.075, .31], [.06, .28], [.045, .3], [.032, .27], [.02, .285], [0, .27]], 16), linen], [new THREE.CylinderGeometry(.112, .112, .05, 16, 1, true), scarlet]]) { const im = new THREE.InstancedMesh(geo, m, rolls.length), o = new THREE.Object3D(), tone = new THREE.Color(); rolls.forEach(([x, y], i) => { o.position.set(x, y, -.2 + Math.sin(i * 7) * .05); o.rotation.set(Math.PI / 2, Math.sin(i * 5) * .05, i * 2.1, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tone.setScalar(.82 + (i * 37 % 10) * .024)); }); im.castShadow = im.receiveShadow = true; post.add(im); }
  slab(1.34, .44, .06, mine.wood, 2.62, 1.52, -.5, post, .015); wood(.09, 1.5, .09, 2.62, .74, -.57, post); for (const k of [-1, 1]) mesh(stud, M.gold, 2.62 + k * .59, 1.52, -.468, post); decal(sign('Offer letters', { w: 620, h: 190, size: 78, color: '#f6d488' }), 1.25, .38, 2.62, 1.52, -.465, 0, post);
  bowl(-4.3, -.5, meet); bowl(4.3, -.3, meet); mile('to August', 'May 2026', -2.05, 1.6, .3, meet);
  hit(2.8, 3.2, 2.4, 0, 1.6, -.6, meet, 'Pulsar Microelectronics', 'pulsar'); settle(wall); settle(post); settle(meet, wall, post);
  hit(2, 2, .5, 0, 1.6, .1, wall, 'Pulsar Microelectronics', 'pulsar'); hit(1.5, 1.8, 1, 2.62, .9, -.25, meet, 'Pulsar Microelectronics', 'pulsar', [post]);

  const chalk = std({ color: 0xf3ead2, roughness: 1 });
  // Stop 3, CS 128: a lesson on pointers
  const room = stop(3), slate = (() => {
    // The chalk is written on its own sheet, thinned by the grain of the slate, then laid over old smudges
    const c = canvas(1400, 800), b = c.getContext('2d'), sheet = canvas(1400, 800), g = sheet.getContext('2d'); b.fillStyle = '#1c2c28'; b.fillRect(0, 0, 1400, 800); b.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = 100 + (i * 397) % 1200, y = 60 + (i * 211) % 680, r = b.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, '#dfe8dc0e'); r.addColorStop(1, '#dfe8dc00'); b.save(); b.translate(x, y); b.rotate(-.35 + i % 5 * .1); b.scale(150 + i % 4 * 60, 42); b.fillStyle = r; b.fillRect(-1, -1, 2, 2); b.restore(); }
    g.fillStyle = '#f3ead2'; g.font = '84px Bevan'; g.fillText('CS 128', 90, 150); g.font = '46px Zilla'; g.fillText('Teaching assistant, University of Illinois', 90, 215);
    g.font = '600 56px monospace'; ['Tomb* tomb = nullptr;', 'tomb->open();'].forEach((l, i) => g.fillText(l, 90, 350 + i * 84));
    g.fillStyle = '#f2a98f'; g.fillText('// Segmentation fault', 90, 540); g.fillText('// (tomb dumped)', 90, 612);
    g.strokeStyle = '#f3ead2'; g.lineWidth = 7; g.strokeRect(1010, 330, 270, 120); g.beginPath(); g.moveTo(1145, 450); g.lineTo(1145, 600); g.moveTo(1110, 560); g.lineTo(1145, 605); g.lineTo(1180, 560); g.stroke(); g.fillStyle = '#f3ead2'; g.font = '46px Zilla'; g.textAlign = 'center'; g.fillText('tomb', 1145, 405); g.fillText('nothing here', 1145, 665);
    const im = g.getImageData(0, 0, 1400, 800); let q = 9; for (let k = 3; k < im.data.length; k += 4) if (im.data[k]) { q = q * 16807 % 2147483647; im.data[k] *= .74 + .26 * Math.min(1, (q & 255) / 150); } g.putImageData(im, 0, 0); b.globalAlpha = .14; b.filter = 'blur(5px)'; b.drawImage(sheet, 3, 2); b.filter = 'none'; b.globalAlpha = 1; b.drawImage(sheet, 0, 0);
    return texture(c, { repeat: false });
  })();
  const lesson = decal(slate, 4.1, 2.34, 0, 2.62, -1.1, 0, room, { transparent: false, roughness: .82, emissive: 0xffffff, emissiveMap: slate, emissiveIntensity: .25 }); touch(lesson, 'CS 128', 'cs-128').userData.of = [lesson]; frame4(4.02, 2.26, 0, 2.62, -1.12, room, mine.wood, .12);
  slab(3.6, .05, .16, mine.wood, 0, 1.36, -1, room, .012); for (let i = 0; i < 4; i++) { const k = mesh(new THREE.CylinderGeometry(.016, .016, .11 + i % 2 * .03, 8), chalk, .5 + i * .17, 1.4, -.98 + i % 2 * .03, room); k.rotation.set(0, i * .7, Math.PI / 2); } slab(.24, .07, .1, scarlet, -.9, 1.42, -.98, room, .015); slab(.24, .03, .1, mine.wood, -.9, 1.47, -.98, room, .01);
  for (const x of [-1.8, 1.8]) { wood(.14, 1.62, .14, x, .81, -1.2, room, .02); wood(.1, 1.3, .1, x, .55, -1.5, room).rotation.x = .42; slab(.17, .1, .17, mine.iron, x, .05, -1.2, room); }
  const navy = cloth(0x1c3f80); [[-1.15, .55, 2.95], [0, .75, 3.3], [1.15, .55, -2.9]].map(([x, z, ry]) => { const c = x ? scarlet : navy; slab(.66, .2, .66, c, x, .11, z, room, .085); for (const y of [.075, .15]) { const e = mesh(new THREE.TorusGeometry(.43, .012, 5, 4), M.gold, x, y, z, room); e.rotation.set(Math.PI / 2, 0, Math.PI / 4); e.castShadow = false; } return pet(.56, x, .215, z, ry, room); });
  pet(.85, 2.75, 0, -.6, -.5, room); // office hours
  bowl(-3.3, -.7, room); bowl(3.9, .4, room, .9, 1.1); mile('to now', 'Dec 2026', -2.3, 1.6, .25, room); settle(room);

  // The last stop: a doorway nobody has opened yet
  const dig = stop(4, 0, 5.55), glowing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.3), new THREE.MeshBasicMaterial({ map: (() => { const c = canvas(260, 330), g = c.getContext('2d'), r = g.createRadialGradient(130, 200, 10, 130, 190, 210); r.addColorStop(0, '#fff3c4'); r.addColorStop(.35, '#ffc04d'); r.addColorStop(.75, '#a3540f'); r.addColorStop(1, '#3a1a06'); g.fillStyle = r; g.fillRect(0, 0, 260, 330); return texture(c, { repeat: false }); })(), color: 0xffffff })); glowing.position.set(0, 1.65, -.05); dig.add(glowing);
  for (const x of [-1.5, 1.5]) { for (const [y, h] of [[.56, 1.1], [1.68, 1.1], [2.81, 1.12]]) slab(.5, h, .6, M.stone, x, y, .05, dig, .035); slab(.62, .14, .72, M.stone, x, .07, .07, dig, .03); } slab(3.9, .85, .7, M.stone, 0, 3.8, .08, dig, .04); slab(4.3, .2, .9, M.stone, 0, 4.32, .1, dig, .05); for (const y of [3.42, 4.17]) slab(3.6, .035, .04, M.gold, 0, y, .435, dig, .012); decal(sign('Coming next', { w: 1024, h: 200, size: 120, bg: '#2a1709' }), 3.4, .66, 0, 3.8, .44, 0, dig, { transparent: false });
  const heap = [[-.95, .3, .9, .6, .1], [-.2, .28, .85, .56, -.12], [.62, .32, 1, .64, .08], [-.7, .86, .8, .52, -.1], [.1, .84, .86, .54, .14], [.86, .88, .66, .5, -.06], [-.86, 1.38, .7, .48, .16], [.5, 1.36, .9, .5, -.1], [.98, 1.84, .5, .44, .1], [-1.02, 1.82, .42, .4, -.1]]; heap.forEach(([x, y, w, h, r]) => { slab(w - .015, h - .02, .5, M.block, x, y, .14, dig, .05).rotation.set(0, r, r * .5); });
  for (const [x, z, w, r] of [[-1.7, 1.5, .5, .4], [-2.3, 1.05, .7, -.2], [1.35, 1.35, .42, .7]]) slab(w, w * .7, w, M.block, x, w * .35, z, dig, .05).rotation.y = r;
  const rope = std({ color: 0xa5814c, roughness: 1 });
  // Scaffolding, a builder in a hard hat, and a pickaxe
  for (const x of [2.15, 4]) for (const z of [.25, 1.35]) { wood(.11, 3.3, .11, x, 1.65, z, dig, .018); for (const y of [1.46, 3.06]) for (const k of [-.035, 0, .035]) { const r = mesh(new THREE.TorusGeometry(.078, .013, 5, 12), rope, x, y + k, z, dig); r.rotation.x = Math.PI / 2; r.castShadow = false; } }
  for (const y of [1.55, 3.15]) { for (let i = 0; i < 5; i++) wood(2.12, .05, .24, 3.07 + Math.sin(i * 4 + y) * .03, y + .015, .28 + i * .262, dig, .01); for (const z of [.25, 1.35]) wood(2.0, .08, .08, 3.07, y - .055, z, dig); } for (const k of [-1, 1]) wood(.07, 2.35, .06, 3.07, .8, k > 0 ? 1.42 : .18, dig).rotation.z = k * .9;
  for (let i = 0; i < 6; i++) wood(.42, .045, .045, 4.22, .3 + i * .5, .8, dig).rotation.y = Math.PI / 2; for (const z of [.6, 1]) wood(.055, 3.2, .055, 4.22, 1.6, z, dig);
  const digger = pet(.66, 2.85, 1.59, .75, -.35, dig), hat = new THREE.Group(); hat.position.set(0, .16, .01); hat.scale.setScalar(.8); digger.userData.head.add(hat); mesh(ring([[.348, -.016], [.356, -.008], [.35, .002], [.31, .008], [.282, .02], [.272, .05], [.262, .1], [.232, .155], [.18, .2], [.1, .226], [0, .233]], 40), mine.steel, 0, 0, .01, hat); mesh(new THREE.TorusGeometry(.247, .011, 6, 26, 2.3).scale(1, .9, 1).rotateZ(.42).rotateY(Math.PI / 2), mine.steel, 0, .006, .01, hat); mesh(ring([[.274, .022], [.279, .025], [.2765, .046], [.271, .048]], 40), hide, 0, 0, .01, hat); for (const s of [-1, 1]) mesh(bolt, mine.iron, s * .272, .07, 0, hat).rotation.y = s * Math.PI / 2; fuse(hat);
  const axe = (k, g) => { const q = new THREE.Group(); q.scale.setScalar(k); g.add(q); const h = mesh(ring([[0, 0], [.045, .01], [.05, .05], [.036, .12], [.034, 1.1], [.042, 1.42], [.046, 1.52], [0, 1.53]], 10), mine.wood, 0, 0, 0, q); h.scale.z = .75; slab(.13, .17, .13, mine.iron, 0, 1.42, 0, q, .02);
    for (const s of [-1, 1]) { const p = [], ix = [], N = 9; for (let i = 0; i <= N; i++) { const t = i / N, r = .052 * (1 - t) + .004, x = s * (.05 + t * .55), y = 1.42 - t * t * .17; for (let c = 0; c < 4; c++) p.push(x, y + [1, 0, -1, 0][c] * r * 1.15, [0, 1, 0, -1][c] * r); if (i) for (let c = 0; c < 4; c++) { const a = i * 4 + c, b = i * 4 + (c + 1) % 4; s > 0 ? ix.push(a - 4, a, b, a - 4, b, b - 4) : ix.push(a - 4, b, a, a - 4, b - 4, b); } } const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); v.setIndex(ix); const f = v.toNonIndexed(); f.computeVertexNormals(); mesh(f, mine.steel, 0, 0, 0, q); } return q; };
  const pick = axe(1, dig); pick.position.set(-2.05, 0, .95); pick.rotation.set(-.32, .3, .1);
  // The one the digger works with. It turns about the paws.
  const tool = new THREE.Group(); tool.position.set(2.56, 1.86, 1.12); dig.add(tool); { const q = axe(.74, tool); q.position.y = -.2; fuse(tool); }
  bowl(-3, .9, dig, .9, 1.1); bowl(1.75, 1.9, dig, .7, .85);
  
  // Light finding its way out: soft rays through the gaps, and gold specks drifting on them
  const leak = { t: { value: 0 }, k: { value: 1 } }, additive = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: leak, ...o }), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const rays = (() => { const p = [], u = [], ix = []; [[-.55, 1.98, -.5, .3, .16], [.05, 2.35, .1, .5, .3], [.66, 2.3, .62, .3, .2], [-.05, 1.2, -.2, .16, .08], [.55, 1.02, .8, .14, .1], [-.95, 2.6, -1, .3, .2]].forEach(([x, y, dx, w, h], i) => { const b = i * 4; for (const [a, e] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + a * w * (1 + e * 1.5) / 2 + dx * e * .7, y + (e ? -.5 - h : h) , .3 + e * 1.75); u.push(a, e, i); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(u, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, additive({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 q;varying vec3 v;void main(){v=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,k;varying vec3 v;void main(){float a=pow(1.-v.x*v.x,2.)*pow(1.-v.y,1.6)*smoothstep(0.,.3,v.y),n=.8+.2*sin(t*.7+v.z*2.3)+.1*sin(v.x*9.+v.z*5.+t*.4);gl_FragColor=vec4(vec3(1.,.56,.17)*a*n*k*.36,1.);${OUT}}` })); dig.add(m); return m; })();
  const motes = (() => { const n = 90, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, additive({ vertexShader: 'uniform float t;varying float a;void main(){vec3 s=position;float l=fract(t*(.07+s.z*.07)+s.x*7.),y=mix(.7,2.9,s.y);vec3 p=vec3((s.x-.5)*2.*(1.+l*.5)+sin(t*.6+s.z*20.)*.16*l,y+l*(.35+s.z*.5)+sin(t*.5+s.x*30.)*.08,.35+l*(1.1+s.z*.8));vec4 c=modelViewMatrix*vec4(p,1.);float tw=.5+.5*sin(t*(2.+s.z*3.)+s.x*50.);a=smoothstep(0.,.12,l)*(1.-l)*(.3+tw*tw);gl_Position=projectionMatrix*c;gl_PointSize=clamp((13.+s.z*14.)/-c.z,1.5,6.);}', fragmentShader: `uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(4.2,2.1,.6)*smoothstep(.5,.0,d)*a*k,1.);${OUT}}` })); m.frustumCulled = false; dig.add(m); return m; })();
  settle(dig, glowing, tool, rays, motes); for (const o of [rays, motes, glowing]) o.raycast = () => {};
  const door = hit(4, 4.4, 1.6, 0, 2.2, .3, dig, 'Coming next', 'soon'); door.userData.of = [dig]; door.userData.noSpring = true; const f4 = mine.frame(mine.halts[4] + 2.7), stopper = buffer(0, 0, mine.group, Math.atan2(-f4.t.x, -f4.t.z)); stopper.position.copy(f4.p);

  const look = (g, y, x = 0, z = 0) => g.localToWorld(V(x, y, z)), stops = [[stall, 1], [meet, 2], [room, 3], [dig, 4]].map(([g, n]) => ({ g, at: mine.halts[n] }));
  // One swing of the pick: drawn back slowly, held for a breath, then thrown. It rings off the stone and settles.
  const REST = -.12, BACK2 = -.95, HIT = 1.02, CYCLE = 4.6, chipAt = V(1.76, 2.42, .45), away = V(1.1, 1.3, 1.2), soft = x => x * x * (3 - 2 * x); let beat = 0, struck = false;
  const swing = t => t < .9 ? REST + (BACK2 - REST) * soft(t / .9) : t < 1.12 ? BACK2 - .05 * Math.sin((t - .9) / .22 * Math.PI) : t < 1.34 ? BACK2 + (HIT - BACK2) * ((t - 1.12) / .22) ** 2.4 : t < 2.1 ? HIT - Math.abs(Math.sin((t - 1.34) * 15)) * .2 * Math.exp(-(t - 1.34) * 7) : t < 3.1 ? HIT + (REST - HIT) * soft((t - 2.1)) : REST;
  let tilt = 0, speed = 0, want = 0;
  function pose() { beam.rotation.z = tilt; for (const { p, k, sway } of pans) { p.position.set(k * .82 * Math.cos(tilt), 1.89 + k * .82 * Math.sin(tilt), 0); p.rotation.z = sway; } }
  function dress(t) { const a = swing(t); tool.rotation.set(0, -.65, a, 'YXZ'); digger.rotation.z = Math.max(-.1, Math.min(.1, a * .07)); digger.position.y = 1.59; } pose(); dress(4);
  return {
    mine, cats, digger, looks: [null, look(stall, 1.75), look(meet, 1.7), look(room, 1.85, 0, -1), look(dig, 2.1, .3)],
    weigh(side) { want = side * .2; speed += side * 2.4; },
    frame(dt, time, calm) {
      if (calm) { tilt = want; speed = 0; for (const p of pans) p.sway = p.v = 0; } else for (let n = Math.max(1, Math.ceil(dt / .008)), h = dt / n, i = 0; i < n; i++) {
        const a = (want - tilt) * 26 - speed * 1.9; speed += a * h; tilt = Math.max(-.42, Math.min(.42, tilt + speed * h));
        for (const p of pans) { p.v += (-p.sway * 13 - p.v * 1.1 + a * .16 * p.k * Math.sin(tilt) + a * .05) * h; p.sway = Math.max(-.3, Math.min(.3, p.sway + p.v * h)); } // the pans hang from chains and swing after the beam has moved
      }
      pose(); mine.idle(dt, time, calm); for (const s of stops) s.g.visible = Math.abs(mine.at - s.at) < 24;
      const near = dig.visible, k = calm ? 1 : 1 + Math.sin(time * 1.4) * .12 + Math.sin(time * 3.7) * .04; glowing.material.color.setScalar(1.5 * k); leak.k.value = k; leak.t.value = calm ? 3 : time; coal.emissiveIntensity = calm ? 1.1 : 1.1 + Math.sin(time * 2.3) * .22 + Math.sin(time * 5.1) * .12;
      if (!near) return; if (calm) return dress(4);
      beat = (beat + dt) % CYCLE; dress(beat); if (beat < 1.3) struck = false; else if (!struck && beat < 2) { struck = true; const P = mine.puffs; if (P) { const p = dig.localToWorld(chipAt.clone()), v = away.clone().transformDirection(dig.matrixWorld).multiplyScalar(2); P.sparks(p, 7, v, 1.3); P.dust(p, 4, { size: .3, life: 1.2 }); } }
    },
  };
}
