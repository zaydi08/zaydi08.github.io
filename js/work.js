// The builders' yard: one exhibit for each job, and scales that weigh resumes.
import * as THREE from '../lib/three.module.min.js';
import { sign, canvas, texture, mural, glyph, INK } from './textures.js';

// The room is laid out facing north, then turned to face west: x runs along the far wall, z toward the door.
const BACK = -5.97;

export function buildWork({ M, inside: tomb, mesh, box, decal, touch, torch, brazier, cat }) {
  const inside = new THREE.Group(); inside.position.set(-20, 0, -25); inside.rotation.y = Math.PI / 2; tomb.add(inside);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
  const X = 0, group = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; inside.add(g); return g; };
  const hit = (w, h, d, y, g, label, act) => { const m = mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }), 0, y, 0, g); m.castShadow = false; return touch(m, label, act); };
  const plaque = (name, role, w, y, z, g) => { box(w + .16, w * .3 + .16, .1, M.gold, 0, y, z - .06, g); decal(sign(name, { w: 1000, h: 300, size: 92, sub: role, bg: '#2a1709' }), w, w * .3, 0, y, z, 0, g, { transparent: false }); };

  // Pulsar Microelectronics: a meeting room that is always booked
  const meet = group(X - 3.5, -.7, .5);
  box(2.1, .12, 1.15, M.stone, 0, .82, 0, meet); box(.5, .8, .6, M.stone, 0, .4, 0, meet);
  for (const [x, z, ry] of [[-.72, -.85, .2], [0, -.95, 0], [.72, -.85, -.2]]) { const c = cat(.62); c.position.set(x, .32, z); c.rotation.y = ry; meet.add(c); box(.5, .32, .5, M.bronze, x, .16, z, meet); }
  for (const x of [-.72, 0, .72]) { const p = mesh(new THREE.PlaneGeometry(.34, .44), std({ color: 0xe6c988 }), x, .89, .02, meet); p.rotation.x = -Math.PI / 2; }
  for (const x of [-1.25, 1.25]) box(.12, 2.9, .12, M.bronze, x, 1.45, -1.55, meet);
  plaque('Pulsar Microelectronics', 'Software engineering intern', 2.4, 2.45, -1.5, meet);
  hit(2.6, 2.9, 2.6, 1.45, meet, 'Pulsar Microelectronics', 'pulsar');

  // CS 128: a lesson on pointers
  const slate = (() => {
    const c = canvas(1400, 800), g = c.getContext('2d'); g.fillStyle = '#20322c'; g.fillRect(0, 0, 1400, 800); g.strokeStyle = '#8a5a2a'; g.lineWidth = 36; g.strokeRect(18, 18, 1364, 764);
    g.fillStyle = '#f3ead2'; g.font = '84px Bevan'; g.fillText('CS 128', 90, 150); g.font = '46px Zilla'; g.fillText('Teaching assistant, University of Illinois', 90, 215);
    g.font = '600 56px monospace'; ['Tomb* tomb = nullptr;', 'tomb->open();'].forEach((l, i) => g.fillText(l, 90, 350 + i * 84));
    g.fillStyle = '#f2a98f'; g.fillText('// Segmentation fault', 90, 540); g.fillText('// (tomb dumped)', 90, 612);
    g.strokeStyle = '#f3ead2'; g.lineWidth = 7; g.strokeRect(1010, 330, 270, 120); g.beginPath(); g.moveTo(1145, 450); g.lineTo(1145, 600); g.moveTo(1110, 560); g.lineTo(1145, 605); g.lineTo(1180, 560); g.stroke(); g.fillStyle = '#f3ead2'; g.font = '46px Zilla'; g.textAlign = 'center'; g.fillText('tomb', 1145, 405); g.fillText('nothing here', 1145, 665);
    return texture(c, { repeat: false });
  })();
  touch(decal(slate, 4.1, 2.34, X, 3.2, BACK, 'n', inside, { transparent: false, emissive: 0xffffff, emissiveMap: slate, emissiveIntensity: .25 }), 'CS 128', 'cs-128');

  // Stray Studios: a market stall selling websites
  const stall = group(X + 3.5, -.7, -.5), stripe = [std({ color: 0x9c2a1b }), std({ color: 0xf0d8a0 })];
  box(2.3, .9, .7, M.bronze, 0, .45, 0, stall); box(2.5, .08, .9, M.stone, 0, .94, 0, stall);
  for (const x of [-1.15, 1.15]) for (const z of [-.75, .4]) box(.09, 2.3, .09, M.bronze, x, 1.15, z, stall);
  for (let i = 0; i < 8; i++) box(.32, .05, 1.5, stripe[i % 2], -1.12 + i * .32, 2.4, -.1, stall).rotation.x = .24;
  const page = (accent, n) => { const c = canvas(420, 320), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 420, 320); g.fillStyle = INK.dark; g.fillRect(0, 0, 420, 44); g.fillStyle = accent; g.fillRect(26, 70, 368, 110); g.fillStyle = INK.dark; for (let i = 0; i < 3; i++) g.fillRect(26 + i * 128, 206, 112, 60 + (i + n) % 3 * 14); return texture(c, { repeat: false }); };
  [INK.red, INK.blue, INK.teal, INK.gold, INK.green].forEach((c, i) => { const p = decal(page(c, i), .46, .35, -.96 + i * .48, 1.2, .2, 0, stall, { transparent: false }); p.rotation.x = -.3; });
  box(2.66, .9, .08, M.gold, 0, 2.98, .28, stall); decal(sign('Stray Studios', { w: 1000, h: 320, size: 112, sub: 'Freelance web developer', bg: '#2a1709' }), 2.5, .8, 0, 2.98, .34, 0, stall, { transparent: false });
  hit(2.7, 3.4, 1.7, 1.7, stall, 'Stray Studios', 'stray-studios');

  // The weighing of the resume
  const s = group(X, -1); box(1.3, .3, .9, M.stone, 0, .15, 0, s); mesh(new THREE.CylinderGeometry(.05, .09, 1.7, 12), M.gold, 0, 1.1, 0, s); mesh(new THREE.SphereGeometry(.1, 16, 12), M.gold, 0, 1.98, 0, s);
  const beam = new THREE.Group(); beam.position.y = 1.9; s.add(beam); box(1.7, .06, .07, M.gold, 0, 0, 0, beam);
  const pans = [-1, 1].map(k => {
    const p = new THREE.Group(); s.add(p); mesh(new THREE.CylinderGeometry(.33, .2, .09, 24), M.gold, 0, -.82, 0, p);
    for (const [x, z] of [[-.27, 0], [.27, 0], [0, .27]]) { const r = mesh(new THREE.CylinderGeometry(.007, .007, .84, 5), M.gold, x / 2, -.4, z / 2, p); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, .8, -z).normalize()); }
    return { p, k };
  });
  const roll = mesh(new THREE.CylinderGeometry(.07, .07, .42, 14), std({ color: 0xe6c988 }), 0, -.7, 0, pans[0].p); roll.rotation.z = Math.PI / 2;
  const feather = mesh(new THREE.SphereGeometry(.1, 14, 10), std({ color: 0xf5efe0 }), 0, -.56, 0, pans[1].p); feather.scale.set(.7, 2.3, .16); feather.rotation.z = -.35;
  hit(2, 2.2, 1, 1.1, s, 'Weigh a resume', 'weigh');
  for (const z of [-29.4, -20.6]) { torch(-26, 3, z, 'w'); brazier(-15.1, z === -29.4 ? -30 : -20, 1.1, tomb, 1.1); }
  // Builders on the side walls, still carrying
  for (const [x, side] of [[-6.47, 'w'], [6.47, 'e']]) decal(mural(1400, 760, (g, w) => { [...'𓀗𓀙𓉴𓀛'].forEach((c, i) => g.drawImage(glyph(c, [INK.red, INK.blue, INK.gold, INK.teal][i], INK.dark, 512), 90 + i * 310, 170, 300, 430)); }), 4.6, 2.5, x, 2.5, side === 'w' ? -2.6 : -3.4, side, inside);

  let tilt = 0, speed = 0, want = 0;
  return {
    weigh(side) { want = side * .2; speed += side * 2.4; },
    frame(dt) {
      speed += ((want - tilt) * 26 - speed * 2.2) * Math.min(dt, .05); tilt += speed * Math.min(dt, .05); tilt = Math.max(-.42, Math.min(.42, tilt));
      beam.rotation.z = tilt; for (const { p, k } of pans) p.position.set(k * .82 * Math.cos(tilt), 1.9 + k * .82 * Math.sin(tilt), 0);
    },
  };
}
