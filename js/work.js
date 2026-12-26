// The mine: a yard with a cart in it, and one stop down the line for each job.
import * as THREE from '../lib/three.module.min.js';
import { sign, canvas, texture, mural, glyph, INK } from './textures.js';
import { buildMine } from './mine.js';

// The yard is laid out facing north, then turned to face west: x runs along the far wall, z toward the door.
const BACK = -5.97;

export function buildWork({ T, M, scene, inside: tomb, mesh, box, decal, touch, torch, torches, brazier, cat, solid }) {
  const inside = new THREE.Group(); inside.position.set(-20, 0, -25); inside.rotation.y = Math.PI / 2; tomb.add(inside);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
  const mine = buildMine({ M, scene, solid, torches }), cats = [], pet = (scale, x, y, z, ry, g) => { const c = cat(scale); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); cats.push(c); return c; };
  const hit = (w, h, d, x, y, z, g, label, act) => { const m = mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }), x, y, z, g); m.castShadow = false; return touch(m, label, act); };
  const plaque = (name, role, w, x, y, z, g) => { box(w + .16, w * .3 + .16, .1, M.gold, x, y, z - .06, g); decal(sign(name, { w: 1000, h: 300, size: 92, sub: role, bg: '#2a1709' }), w, w * .3, x, y, z, 0, g, { transparent: false }); };

  // ---------- The yard ----------
  // The line map: tap a stop to ride straight to it
  const NAMES = [['Stray Studios', 'Freelance'], ['Pulsar', 'SWE intern'], ['CS 128', 'Teaching assistant'], ['Coming next', 'Still digging']];
  const board = (() => {
    const c = canvas(1500, 700), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 1500, 700); g.strokeStyle = '#7b4d28'; g.lineWidth = 34; g.strokeRect(17, 17, 1466, 666);
    g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '84px Bevan'; g.fillText('The work line', 750, 170);
    g.strokeStyle = INK.red; g.lineWidth = 20; g.beginPath(); g.moveTo(230, 350); g.lineTo(930, 350); g.stroke(); g.setLineDash([26, 26]); g.beginPath(); g.moveTo(945, 350); g.lineTo(1270, 350); g.stroke(); g.setLineDash([]);
    NAMES.forEach(([a, b], i) => { const x = 230 + i * 347; g.beginPath(); g.arc(x, 350, 34, 0, 7); g.fillStyle = i === 3 ? INK.gold : INK.cream; g.fill(); g.lineWidth = 14; g.strokeStyle = INK.dark; g.stroke(); g.fillStyle = INK.dark; g.font = '45px Bevan'; g.fillText(a, x, 470); g.font = '42px Zilla'; g.fillText(b, x, 526); });
    return texture(c, { repeat: false });
  })();
  decal(board, 4.1, 1.92, -4.05, 2.75, BACK, 'n', inside, { transparent: false });
  NAMES.forEach(([a], i) => { hit(.92, 1.3, .1, -4.05 - 1.42 + i * .948, 2.6, BACK + .06, inside, `Ride to ${a}`, 'ride').userData.i = i + 1; });
  const deck = mine.cart; hit(1.5, 1.9, 2.1, 0, .9, 0, deck, 'Hop in', 'ride').userData.i = 1;
  // A buffer at the near end of the rails, and a cat who runs the station
  const buffer = (x, z, g, ry = 0) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); for (const s of [-.55, .55]) box(.16, .95, .16, mine.wood, s, .47, 0, b); for (let i = 0; i < 6; i++) box(.25, .2, .12, i % 2 ? std({ color: 0xf0d8a0 }) : M.red, -.625 + i * .25, .8, .02, b); return b; };
  buffer(0, 3.9, inside);
  const master = pet(.62, -2.35, .34, 1, .5, inside); box(.8, .34, .8, M.stone, -2.35, .17, 1, inside);
  const cap = new THREE.Group(); cap.position.set(0, .24, 0); master.userData.head.add(cap); mesh(new THREE.CylinderGeometry(.2, .19, .13, 24), M.red, 0, .02, 0, cap); mesh(new THREE.CylinderGeometry(.2, .2, .02, 24), M.gold, 0, -.04, 0, cap); mesh(new THREE.BoxGeometry(.26, .02, .14), M.basalt, 0, -.05, .2, cap);
  hit(1, 1.7, 1, -2.35, .85, 1, inside, 'Talk to the station master', 'master');

  // The weighing of the resume
  const s = new THREE.Group(); s.position.set(3.9, 0, -2.6); s.rotation.y = -.35; inside.add(s); box(1.3, .3, .9, M.stone, 0, .15, 0, s); mesh(new THREE.CylinderGeometry(.05, .09, 1.7, 12), M.gold, 0, 1.1, 0, s); mesh(new THREE.SphereGeometry(.1, 16, 12), M.gold, 0, 1.98, 0, s);
  const beam = new THREE.Group(); beam.position.y = 1.9; s.add(beam); box(1.7, .06, .07, M.gold, 0, 0, 0, beam);
  const pans = [-1, 1].map(k => {
    const p = new THREE.Group(); s.add(p); mesh(new THREE.CylinderGeometry(.33, .2, .09, 24), M.gold, 0, -.82, 0, p);
    for (const [x, z] of [[-.27, 0], [.27, 0], [0, .27]]) { const r = mesh(new THREE.CylinderGeometry(.007, .007, .84, 5), M.gold, x / 2, -.4, z / 2, p); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, .8, -z).normalize()); }
    return { p, k };
  });
  const roll = mesh(new THREE.CylinderGeometry(.07, .07, .42, 14), std({ color: 0xe6c988 }), 0, -.7, 0, pans[0].p); roll.rotation.z = Math.PI / 2;
  const feather = mesh(new THREE.SphereGeometry(.1, 14, 10), std({ color: 0xf5efe0 }), 0, -.56, 0, pans[1].p); feather.scale.set(.7, 2.3, .16); feather.rotation.z = -.35;
  hit(2, 2.2, 1, 0, 1.1, 0, s, 'Weigh a resume', 'weigh');
  for (const z of [-29.4, -20.6]) { torch(-26, 3, z === -29.4 ? -31 : -22.9, 'w'); brazier(-15.1, z === -29.4 ? -30 : -20, 1.1, tomb, 1.1); }
  // Builders on the side walls, still carrying
  for (const [x, side] of [[-6.47, 'w'], [6.47, 'e']]) decal(mural(1400, 760, (g, w) => { [...'𓀗𓀙𓉴𓀛'].forEach((c, i) => g.drawImage(glyph(c, [INK.red, INK.blue, INK.gold, INK.teal][i], INK.dark, 512), 90 + i * 310, 170, 300, 430)); }), 4.6, 2.5, x, 2.5, side === 'w' ? -2.6 : -3.4, side, inside);

  // ---------- Down the line ----------
  // Each stop is built facing the track, 5.6 m to the right of it
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const stop = (i, right = 5.6, along = 0) => { const f = mine.frame(mine.halts[i]), g = new THREE.Group(); g.position.copy(f.p).addScaledVector(f.r, right).addScaledVector(f.t, along); g.rotation.y = right ? Math.atan2(-f.r.x, -f.r.z) : Math.atan2(-f.t.x, -f.t.z); mine.group.add(g); g.updateMatrixWorld(true); return g; };
  const bowl = (x, z, g, k = .9, y = 1) => { mesh(new THREE.CylinderGeometry(.34, .14, .28, 16), M.bronze, x, y - .13, z, g); mesh(new THREE.CylinderGeometry(.06, .17, y - .26, 8), M.bronze, x, (y - .26) / 2, z, g); const p = g.localToWorld(V(x, y + .28, z)); torches.push({ p, s: (p.x * 5 + p.z * 11) % 50 + 50, k }); };
  const dates = (a, b) => { const c = canvas(520, 384), g = c.getContext('2d'); g.fillStyle = '#2a1709'; g.fillRect(0, 0, 520, 384); g.strokeStyle = INK.gold; g.lineWidth = 10; g.strokeRect(16, 16, 488, 352); g.fillStyle = '#f6d488'; g.textAlign = 'center'; g.font = '88px Bevan'; g.fillText(a, 260, 182); g.font = '64px Zilla'; g.fillText(b, 260, 282); return texture(c, { repeat: false }); };
  const mile = (n, when, x, z, ry, g) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); box(.95, 1.25, .2, M.stone, 0, .62, 0, q); const t = dates(when, n); decal(t, .84, .62, 0, .82, .105, 0, q, { transparent: false, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .45 }); };

  // Stop 1, Stray Studios: a market stall selling websites, run by strays
  const stall = stop(1), stripe = [std({ color: 0x9c2a1b }), std({ color: 0xf0d8a0 })];
  box(2.7, .9, .7, M.bronze, 0, .45, 0, stall); box(2.9, .08, .9, M.stone, 0, .94, 0, stall);
  for (const x of [-1.35, 1.35]) for (const z of [-.75, .4]) box(.09, 2.3, .09, mine.wood, x, 1.15, z, stall);
  for (let i = 0; i < 9; i++) box(.335, .05, 1.5, stripe[i % 2], -1.34 + i * .335, 2.4, -.1, stall).rotation.x = .24;
  const page = (accent, n) => { const c = canvas(420, 320), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 420, 320); g.fillStyle = INK.dark; g.fillRect(0, 0, 420, 44); g.fillStyle = accent; g.fillRect(26, 70, 368, 110); g.fillStyle = INK.dark; for (let i = 0; i < 3; i++) g.fillRect(26 + i * 128, 206, 112, 60 + (i + n) % 3 * 14); return texture(c, { repeat: false }); };
  [INK.red, INK.blue, INK.teal, INK.gold, INK.green].forEach((c, i) => { const p = decal(page(c, i), .5, .38, -1.06 + i * .53, 1.22, .2, 0, stall, { transparent: false }); p.rotation.x = -.3; });
  box(2.96, 1, .08, M.gold, 0, 3.05, .28, stall); decal(sign('Stray Studios', { w: 1000, h: 320, size: 112, sub: 'Freelance web developer', bg: '#2a1709' }), 2.8, .9, 0, 3.05, .34, 0, stall, { transparent: false });
  pet(.5, -.1, .98, -.5, .1, stall); pet(.55, -2.1, 0, .5, .5, stall); pet(.42, 2, .5, -.1, -.4, stall); box(.7, .5, .7, mine.wood, 2, .25, -.1, stall); box(.62, .62, .62, mine.wood, 2.75, .31, -.5, stall).rotation.y = .4;
  bowl(-2.6, -.6, stall); bowl(3.1, .6, stall); mile('to now', 'Jan 2026', -1.9, 1.75, .25, stall);
  hit(3.4, 3.6, 2.2, 0, 1.8, -.1, stall, 'Stray Studios', 'stray-studios');

  // Stop 2, Pulsar Microelectronics: a meeting room that can't be booked twice, and a heap of offer letters
  const meet = stop(2);
  box(2.1, .12, 1.15, M.stone, 0, .82, 0, meet); box(.5, .8, .6, M.stone, 0, .4, 0, meet);
  for (const [x, z, ry] of [[-.72, -.85, .2], [0, -.95, 0], [.72, -.85, -.2]]) { pet(.62, x, .32, z, ry, meet); box(.5, .32, .5, M.bronze, x, .16, z, meet); }
  for (const x of [-.72, 0, .72]) { const p = mesh(new THREE.PlaneGeometry(.34, .44), std({ color: 0xe6c988 }), x, .89, .02, meet); p.rotation.x = -Math.PI / 2; }
  for (const x of [-1.35, 1.35]) box(.12, 3, .12, mine.wood, x, 1.5, -1.62, meet);
  plaque('Pulsar Microelectronics', 'Software engineering intern', 2.7, 0, 2.6, -1.55, meet);
  const diary = (() => { // the week's bookings: every cell is taken once
    const c = canvas(700, 620), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 700, 620); g.fillStyle = INK.dark; g.font = '54px Bevan'; g.textAlign = 'center'; g.fillText('Room bookings', 350, 78);
    g.font = '34px Zilla'; ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => g.fillText(d, 98 + i * 126, 136));
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { g.strokeStyle = '#2a170966'; g.lineWidth = 3; g.strokeRect(38 + x * 126, 156 + y * 82, 120, 76); if ((x * 3 + y * 2) % 5 < 4) { g.fillStyle = [INK.red, INK.blue, INK.teal, INK.gold, INK.green][(x * 2 + y) % 5]; g.fillRect(44 + x * 126, 162 + y * 82, 108, 64); } }
    return texture(c, { repeat: false });
  })();
  const wall = new THREE.Group(); wall.position.set(-2.75, 0, -1.1); wall.rotation.y = .5; meet.add(wall); box(1.86, 1.66, .1, mine.wood, 0, 1.75, -.06, wall); for (const x of [-.8, .8]) box(.1, 1, .1, mine.wood, x, .5, -.06, wall); decal(diary, 1.7, 1.5, 0, 1.75, 0, 0, wall, { transparent: false });
  const paper = std({ color: 0xe6c988 }), rolls = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) rolls.push([2.05 + i * .23 + r * .115, .11 + r * .19]);
  const letters = new THREE.InstancedMesh(new THREE.CylinderGeometry(.105, .105, .62, 14), paper, rolls.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); rolls.forEach(([x, y], i) => letters.setMatrixAt(i, m4.compose(V(x, y, -.2 + Math.sin(i * 7) * .04), q4, V(1, 1, 1)))); letters.castShadow = letters.receiveShadow = true; meet.add(letters);
  box(1.3, .42, .06, mine.wood, 2.62, 1.52, -.5, meet); box(.08, 1.4, .08, mine.wood, 2.62, .7, -.55, meet); decal(sign('Offer letters', { w: 620, h: 190, size: 78, color: '#f6d488' }), 1.25, .38, 2.62, 1.52, -.465, 0, meet);
  bowl(-4.3, -.5, meet); bowl(4.3, -.3, meet); mile('to August', 'May 2026', -2.05, 1.6, .3, meet);
  hit(2.8, 3.2, 2.4, 0, 1.6, -.6, meet, 'Pulsar Microelectronics', 'pulsar'); hit(2, 2, .5, 0, 1.6, .1, wall, 'Pulsar Microelectronics', 'pulsar'); hit(1.5, 1.8, 1, 2.62, .9, -.25, meet, 'Pulsar Microelectronics', 'pulsar');

  // Stop 3, CS 128: a lesson on pointers
  const room = stop(3), slate = (() => {
    const c = canvas(1400, 800), g = c.getContext('2d'); g.fillStyle = '#20322c'; g.fillRect(0, 0, 1400, 800); g.strokeStyle = '#8a5a2a'; g.lineWidth = 36; g.strokeRect(18, 18, 1364, 764);
    g.fillStyle = '#f3ead2'; g.font = '84px Bevan'; g.fillText('CS 128', 90, 150); g.font = '46px Zilla'; g.fillText('Teaching assistant, University of Illinois', 90, 215);
    g.font = '600 56px monospace'; ['Tomb* tomb = nullptr;', 'tomb->open();'].forEach((l, i) => g.fillText(l, 90, 350 + i * 84));
    g.fillStyle = '#f2a98f'; g.fillText('// Segmentation fault', 90, 540); g.fillText('// (tomb dumped)', 90, 612);
    g.strokeStyle = '#f3ead2'; g.lineWidth = 7; g.strokeRect(1010, 330, 270, 120); g.beginPath(); g.moveTo(1145, 450); g.lineTo(1145, 600); g.moveTo(1110, 560); g.lineTo(1145, 605); g.lineTo(1180, 560); g.stroke(); g.fillStyle = '#f3ead2'; g.font = '46px Zilla'; g.textAlign = 'center'; g.fillText('tomb', 1145, 405); g.fillText('nothing here', 1145, 665);
    return texture(c, { repeat: false });
  })();
  touch(decal(slate, 4.1, 2.34, 0, 2.62, -1.1, 0, room, { transparent: false, emissive: 0xffffff, emissiveMap: slate, emissiveIntensity: .25 }), 'CS 128', 'cs-128'); box(4.2, 2.44, .08, mine.wood, 0, 2.62, -1.16, room);
  for (const x of [-1.8, 1.8]) box(.13, 1.6, .13, mine.wood, x, .8, -1.2, room);
  const pupils = [[-1.15, .55, 2.95], [0, .75, 3.3], [1.15, .55, -2.9]].map(([x, z, ry]) => { box(.62, .22, .62, [M.red, M.lapis, M.red][+(x > 0) + +(x >= 0)], x, .11, z, room); const c = cat(.56); c.position.set(x, .22, z); c.rotation.y = ry; room.add(c); return c; });
  pet(.85, 2.75, 0, -.6, -.5, room); // office hours
  bowl(-3.3, -.7, room); bowl(3.9, .4, room, .9, 1.1); mile('to now', 'Dec 2026', -2.3, 1.6, .25, room);

  // The last stop: a doorway nobody has opened yet
  const dig = stop(4, 0, 5.55), glowing = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.3), new THREE.MeshBasicMaterial({ map: (() => { const c = canvas(260, 330), g = c.getContext('2d'), r = g.createRadialGradient(130, 200, 10, 130, 190, 210); r.addColorStop(0, '#fff3c4'); r.addColorStop(.35, '#ffc04d'); r.addColorStop(.75, '#a3540f'); r.addColorStop(1, '#3a1a06'); g.fillStyle = r; g.fillRect(0, 0, 260, 330); return texture(c, { repeat: false }); })(), toneMapped: false })); glowing.position.set(0, 1.65, -.05); dig.add(glowing);
  for (const x of [-1.5, 1.5]) box(.5, 3.4, .6, M.stone, x, 1.7, .05, dig); box(3.9, .85, .7, M.stone, 0, 3.8, .08, dig); box(4.3, .2, .9, M.stone, 0, 4.32, .1, dig); decal(sign('Coming next', { w: 1024, h: 200, size: 120, bg: '#2a1709' }), 3.4, .66, 0, 3.8, .44, 0, dig, { transparent: false });
  const heap = [[-.95, .3, .9, .6, .1], [-.2, .28, .85, .56, -.12], [.62, .32, 1, .64, .08], [-.7, .86, .8, .52, -.1], [.1, .84, .86, .54, .14], [.86, .88, .66, .5, -.06], [-.86, 1.38, .7, .48, .16], [.5, 1.36, .9, .5, -.1], [.98, 1.84, .5, .44, .1], [-1.02, 1.82, .42, .4, -.1]]; heap.forEach(([x, y, w, h, r]) => { box(w, h, .5, M.block, x, y, .14, dig).rotation.set(0, r, r * .5); });
  for (const [x, z, w, r] of [[-1.7, 1.5, .5, .4], [-2.3, 1.05, .7, -.2], [1.35, 1.35, .42, .7]]) box(w, w * .7, w, M.block, x, w * .35, z, dig).rotation.y = r;
  // Scaffolding, a builder in a hard hat, and a pickaxe
  for (const x of [2.15, 4]) for (const z of [.25, 1.35]) box(.1, 3.3, .1, mine.wood, x, 1.65, z, dig); for (const y of [1.55, 3.15]) box(2.1, .08, 1.3, mine.wood, 3.07, y, .8, dig); const brace = box(.07, 2.4, .07, mine.wood, 3.07, .8, 1.4, dig); brace.rotation.z = .9;
  const digger = pet(.66, 2.85, 1.59, .75, -.35, dig), hat = new THREE.Group(); hat.position.set(0, .16, .01); digger.userData.head.add(hat); const yellow = std({ color: 0xf2b632, roughness: .4 }); mesh(new THREE.SphereGeometry(.27, 24, 12, 0, 6.2832, 0, 1.5708), yellow, 0, 0, 0, hat).scale.y = .8; mesh(new THREE.CylinderGeometry(.34, .34, .03, 24), yellow, 0, .01, .04, hat);
  const pick = new THREE.Group(); pick.position.set(-2.05, 0, .95); pick.rotation.set(-.32, .3, .1); dig.add(pick); mesh(new THREE.CylinderGeometry(.04, .045, 1.5, 10), mine.wood, 0, .75, 0, pick); box(.16, .16, .13, mine.steel, 0, 1.42, 0, pick);
  for (const s of [-1, 1]) { const q = mesh(new THREE.ConeGeometry(.075, .56, 10), mine.steel, s * .33, 1.385, 0, pick); q.rotation.z = -s * 1.72; }
  bowl(-3, .9, dig, .9, 1.1); bowl(1.75, 1.9, dig, .7, .85);
  hit(4, 4.4, 1.6, 0, 2.2, .3, dig, 'Coming next', 'soon'); const f4 = mine.frame(mine.halts[4] + 2.7), stopper = buffer(0, 0, mine.group, Math.atan2(-f4.t.x, -f4.t.z)); stopper.position.copy(f4.p);

  const look = (g, y, x = 0, z = 0) => g.localToWorld(V(x, y, z));
  let tilt = 0, speed = 0, want = 0;
  return {
    mine, cats, digger, looks: [null, look(stall, 1.75), look(meet, 1.7), look(room, 1.85, 0, -1), look(dig, 2.1, .3)],
    weigh(side) { want = side * .2; speed += side * 2.4; },
    frame(dt, time) {
      speed += ((want - tilt) * 26 - speed * 2.2) * Math.min(dt, .05); tilt += speed * Math.min(dt, .05); tilt = Math.max(-.42, Math.min(.42, tilt));
      beam.rotation.z = tilt; for (const { p, k } of pans) p.position.set(k * .82 * Math.cos(tilt), 1.9 + k * .82 * Math.sin(tilt), 0);
      glowing.material.color.setScalar(.7 + Math.sin(time * 1.4) * .14); pupils.forEach((c, i) => { c.userData.head.rotation.z = Math.sin(time * .5 + i * 2) * .12; });
    },
  };
}
