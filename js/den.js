// The treasury and the six rooms its tunnels lead to: music, math, books, quotes, fun facts and the court.
// Each room is built where ROOMS puts it with its floor at 0. The whole room is moved up or down afterwards,
// so anything that moves while the page runs belongs to its room and is placed in the room's own coordinates.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, glyph, sign, mural, rnd, pick, INK } from './textures.js';
import { ALBUMS, BOOKS } from './art.js';
import { euler, gasket, inscription } from './quotes.js';
import { bevel, put, weld, moulding, patch, hang, calm } from './shapes.js';
import { damp } from './effects.js';
import { ROOMS, SIGNS, DOORS } from './route.js';
import { FACTS, factTablet } from './maze.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), unseen = () => new THREE.MeshBasicMaterial({ visible: false });
const lit = (map, k = .3) => ({ map, transparent: false, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k });
const PLAIN = [[.3, 0], [.3, .1], [.27, .14], [.08, .14], [.05, .12], [.03, .06], [0, .05], [0, 0]]; // a frame of plain stone
const walls = k => { const { x: [w, e], z: [n, s], h } = ROOMS[k]; return { w, e, n, s, h, x: (w + e) / 2, z: (n + s) / 2 }; };
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

export function buildDen({ T, M, inside, mesh, decal, touch, torch, cat, torches, brazier, quote, carve, ink }) {
  const load = url => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // Gold that has been polished: the same metal as everywhere else, smoother and brighter. It borrows the reflections once they exist.
  const polish = M.gold.clone(); polish.roughness = .62; polish.color.setRGB(1.2, 1.14, 1.05);
  const now = { value: 0 }, G = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), o = new THREE.Object3D(), Y = V(0, 1, 0), many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.receiveShadow = true; return m; };
  const group = (x, y, z, turn = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; inside.add(g); return g; };
  const zone = (w, h, d, x, y, z, label, act, parent) => { const m = mesh(new THREE.BoxGeometry(w, h, d), unseen(), x, y, z, parent); m.castShadow = false; return touch(m, label, act); };
  const dark = M.wood.clone(); dark.color.set(0xd6cfa8); // the same planks, oiled
  // A cup turned on a lathe: a stepped foot, a knop on the stem, two engraved bands round the bowl and a rolled lip
  const bowl = t => .055 + .225 * Math.sin(Math.min(1, t) * 1.35) ** .8, turned = [[0, 0], [.19, 0], [.2, .012], [.2, .035], [.17, .05], [.16, .07], [.08, .1], [.05, .135], [.042, .17], [.06, .185], [.075, .205], [.06, .225], [.042, .24], [.05, .275]];
  for (let i = 0; i <= 30; i++) { const t = i / 30, band = (t > .34 && t < .4) || (t > .6 && t < .66) ? .012 : (t > .4 && t < .42) || (t > .58 && t < .6) || t > .66 && t < .68 ? -.004 : 0; turned.push([bowl(t) + band, .28 + t * .38]); }
  turned.push([.295, .665], [.3, .675], [.295, .688], [.28, .688], [.262, .67], [.25, .56], [.2, .43], [.1, .34], [0, .32]);
  const grip = new THREE.CatmullRomCurve3([V(.2, .38, 0), V(.29, .37, 0), V(.38, .45, 0), V(.4, .56, 0), V(.34, .64, 0), V(.29, .6, 0), V(.31, .555, 0)]);
  const cup = (fine = 40) => weld([put(new THREE.LatheGeometry(turned.filter((_, i) => fine > 20 || i < 14 || i > 43 || i % 3 === 0).map(p => new THREE.Vector2(...p)), fine), 0, .1), [0, Math.PI].map(a => put(new THREE.TubeGeometry(grip, 26, .019, 8), 0, .1, 0, 0, a)), [0, Math.PI].map(a => put(new THREE.SphereGeometry(.028, 12, 10), Math.cos(a) * .31, .655, 0)), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283; return put(new THREE.SphereGeometry(.013, 8, 6), Math.cos(a) * .262, .575, Math.sin(a) * .262); })]);

  // ---------- The treasury: gold in heaps, and a painted key to the tunnels ----------
  const gold = walls('treasury');
  // What a heap is made of, seen from above: coins on coins. The top layer of it is real.
  const turnedPost = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 24);
  const hoard = (() => {
    const c = canvas(512), g = c.getContext('2d'), b = canvas(512), h = b.getContext('2d'); g.fillStyle = '#7a4d12'; g.fillRect(0, 0, 512, 512); h.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 620; i++) { const x = rnd() * 512, y = rnd() * 512, r = 25 + rnd() * 4, sq = .55 + rnd() * .45, a = rnd() * PI, k = i / 620, l = 50 + rnd() * 16 + k * 14, z = 60 + k * 150 + rnd() * 30 | 0;
      for (const dx of x < 30 ? [0, 512] : x > 482 ? [0, -512] : [0]) for (const dy of y < 30 ? [0, 512] : y > 482 ? [0, -512] : [0]) for (const [q, base, rim, w] of [[g, `hsl(${36 + rnd() * 8} 74% ${l}%)`, `hsl(34 80% ${l * .55}%)`, 3], [h, `rgb(${z},${z},${z})`, `rgb(${z + 24},${z + 24},${z + 24})`, 5]]) { q.beginPath(); q.ellipse(x + dx, y + dy, r, r * sq, a, 0, 7); q.fillStyle = base; q.fill(); q.lineWidth = w; q.strokeStyle = rim; q.stroke(); } }
    const m = polish.clone(); m.map = texture(c); m.bumpMap = texture(b, { color: false }); m.bumpScale = 3; m.normalMap = null; m.color.setRGB(1, 1, 1); return m;
  })();
  const flatCoin = G(.05, .011, 10), coins = [], gems = [], loot = [], mounds = [];
  // Loose metal settles at one slope, with a long skirt, and leans on whatever wall is in its way
  function heap(x, z, R, H, { n = R * R * 62, room = gold } = {}) {
    const p0 = rnd() * 6, p1 = rnd() * 6, reach = a => R * (1 + .15 * Math.sin(a * 2 + p0) + .09 * Math.sin(a * 3 + p1)), at = 0;
    const top = (px, pz) => { const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz) / reach(Math.atan2(dz, dx)); if (d >= 1) return at; const t = 1 - d; return H * (t * .8 + t ** 3 * .28 - Math.exp(-d * d * 30) * .1) * (1 + .13 * Math.sin(px * 4.1 + p0) * Math.sin(pz * 3.7 + p1)); };
    const P = [x, top(x, z), z], U = [x / .9, z / .9], I = [], rings = 11, segs = 40, cx = v => Math.max(room.w + .01, Math.min(room.e - .01, v)), cz = v => Math.max(room.n + .01, Math.min(room.s - .01, v));
    for (let j = 1; j <= rings; j++) for (let i = 0; i < segs; i++) { const a = i / segs * PI * 2, d = reach(a) * j / rings, px = cx(x + Math.cos(a) * d), pz = cz(z + Math.sin(a) * d); P.push(px, j === rings ? -.02 : top(px, pz), pz); U.push(px / .9, pz / .9); const k = 1 + (j - 1) * segs, e = (i + 1) % segs; if (j === 1) I.push(0, 1 + e, 1 + i); else { const q = k - segs; I.push(q + i, q + e, k + e, q + i, k + e, k + i); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); mounds.push(g);
    const lay = (list, count, far, jitter, lift) => { for (let i = 0; i < count; i++) { const a = rnd() * 6.283, d = reach(a) * far * Math.sqrt(rnd()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (px < room.w + .07 || px > room.e - .07 || pz < room.n + .07 || pz > room.s - .07) continue; const y = top(px, pz), on = y > .02; list.push([px, y + lift + (on ? rnd() * .02 : 0), pz, on ? (top(px - .05, pz) - top(px + .05, pz)) * 10 + (rnd() - .5) * jitter : (rnd() - .5) * .05, on ? (top(px, pz - .05) - top(px, pz + .05)) * 10 + (rnd() - .5) * jitter : (rnd() - .5) * .05]); } };
    lay(coins, n, 1.22, 1.1, .008); lay(gems, R * 5, .95, 2, .03); return top;
  }
  const nw = heap(-18.5, -44.7, 2.55, 1.85), sw = heap(-18.3, -36, 2.45, 1.45); heap(-16.5, -45.5, 1.25, .75); heap(-10.3, -45.35, 1.5, .62); heap(-13.2, -34.9, 1, .42); heap(-15.6, -34.9, 1.2, .5);
  const onto = (top, x, z, sink, g, ...turn) => loot.push(put(g, x, top(x, z) - sink, z, ...turn));
  onto(nw, -18.2, -44.1, .1, cup(20), .3, 1, .55, 1); onto(nw, -17.3, -44.9, .1, cup(16), 1.2, .4, .5, .85); onto(nw, -18.9, -43.4, -.02, new THREE.TorusGeometry(.2, .026, 10, 36), 1.15, 0, .3); onto(nw, -17.6, -43.8, -.03, put(G(.3, .02, 32, .25), 0), .5, 0, -.45); onto(nw, -19.3, -44.4, -.02, new THREE.SphereGeometry(.13, 20, 14));
  onto(sw, -17.9, -36.8, .1, cup(20), -.4, 2, -.5, 1); onto(sw, -18.9, -37, -.03, put(G(.34, .02, 32, .28), 0), .55, 0, .25); onto(sw, -17.1, -36, -.02, new THREE.TorusGeometry(.17, .024, 10, 32), 1.2, 0, -.3); onto(sw, -19.2, -36.3, .08, cup(16), .9, 0, .7, .9);
  // Two slim obelisks with gold tips, half buried
  const needle = h => { const g = new THREE.CylinderGeometry(.17, .24, h, 4, 1).rotateY(PI / 4), tip = new THREE.CylinderGeometry(.001, .17, .3, 4, 1).rotateY(PI / 4); return [put(g, 0, h / 2), put(tip, 0, h + .15)].map(q => q.toNonIndexed()).map(q => { q.computeVertexNormals(); return q; }); };
  { const two = [needle(3.1).map(g => put(g, -19.35, 0, -45.35, 0, .1, .03)), needle(2.6).map(g => put(g, -19.3, 0, -35.25, .04, -.15, .05))]; mesh(weld(two.map(n => n[0])), M.basalt); mesh(weld(two.map(n => n[1])), polish); }
  // Chests: planks, straps and a rounded lid. The open ones are full.
  const planks = [], straps = [];
  for (const [x, z, a, open] of [[-15, -35.55, PI + .14, 1], [-11.4, -35.1, PI - .1, 0], [-16.7, -44.35, .5, 1]]) {
    const w = 1.15, h = .52, d = .68, into = (list, g) => list.push(put(g, x, 0, z, 0, a)), lean = open ? -1.75 : 0, lid = g => put(put(g, 0, 0, d / 2), 0, h, -d / 2, lean);
    for (const g of [put(bevel(w, .05, d, .012), 0, .06), put(bevel(w, h - .06, .05, .012), 0, h / 2 + .03, d / 2 - .025), put(bevel(w, h - .06, .05, .012), 0, h / 2 + .03, -d / 2 + .025), ...[-1, 1].map(s => put(bevel(.05, h - .06, d - .06, .012), s * (w / 2 - .025), h / 2 + .03)), lid(new THREE.CylinderGeometry(d / 2, d / 2, w, 18, 1, false, 0, PI).rotateZ(PI / 2)), lid(put(bevel(w - .01, .03, d - .02, .01), 0, .015))]) into(planks, g);
    for (const s of [-.42, 0, .42]) { into(straps, put(bevel(.07, h, .02, .006), s, h / 2 + .03, d / 2 + .005)); into(straps, lid(new THREE.CylinderGeometry(d / 2 + .012, d / 2 + .012, .07, 18, 1, false, 0, PI).rotateZ(PI / 2).translate(s, 0, 0))); }
    into(straps, put(bevel(.16, .17, .035, .01), 0, h - .06, d / 2 + .015)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) into(straps, put(bevel(.09, .09, .09, .015), sx * (w / 2 - .03), .045, sz * (d / 2 - .03)));
    if (open) { const c = Math.cos(a), s = Math.sin(a), box = { w: x - .62, e: x + .62, n: z - .62, s: z + .62 }; mounds.push(put(new THREE.SphereGeometry(.5, 24, 10, 0, 6.283, 0, 1.2), x, h - .24, z, 0, a, 0, 1.02, .66, .58)); for (let i = 0; i < 46; i++) { const u = (rnd() - .5) * .96, v = (rnd() - .5) * .52, y = h - .24 + .33 * Math.sqrt(Math.max(.05, 1 - (u / .51) ** 2 - (v / .29) ** 2)); coins.push([x + u * c + v * s, y + .01, z - u * s + v * c, u * 1.1 + (rnd() - .5) * .8, v * 1.1 + (rnd() - .5) * .8]); } }
  }
  mesh(weld(planks), dark); mesh(weld(straps), M.bronze);
  mesh(weld(mounds), hoard); mesh(weld(loot), polish);
  const coin = many(flatCoin, polish, coins.length), lean = V(0, 0, 0); coins.forEach(([x, y, z, a, b], i) => { o.position.set(x, y, z); o.quaternion.setFromUnitVectors(Y, lean.set(a, 1, b).normalize()); o.scale.set(1, 1, 1); o.updateMatrix(); coin.setMatrixAt(i, o.matrix); coin.setColorAt(i, tint.setHSL(.1 + rnd() * .03, .6, .78 + rnd() * .22)); }); inside.add(coin);
  const gem = many(new THREE.OctahedronGeometry(.055, 0), std({ roughness: .06, metalness: .1, flatShading: true, emissive: 0x181818 }), gems.length), hues = [0xd81f2a, 0x1f63e0, 0x14a878, 0x8a2fd0].map(c => new THREE.Color(c));
  gems.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.setScalar(.7 + rnd() * .7); o.updateMatrix(); gem.setMatrixAt(i, o.matrix); gem.setColorAt(i, hues[i % 4]); }); inside.add(gem);
  // Vessels, stood where there was room
  const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 28), jar = () => lathe([[0, 0], [.13, 0], [.15, .02], [.13, .05], [.24, .3], [.29, .55], [.25, .78], [.13, .92], [.1, 1.02], [.11, 1.12], [.17, 1.17], [.16, 1.19], [.09, 1.12]]), ears = () => [-1, 1].map(s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * .11, 1.08, 0), V(s * .24, 1.1, 0), V(s * .31, .95, 0), V(s * .25, .77, 0)]), 14, .022, 7)), squat = () => lathe([[0, 0], [.16, 0], [.3, .14], [.34, .3], [.28, .44], [.18, .5], [.22, .56], [.2, .56], [.14, .49]]);
  mesh(weld([put(weld([jar(), ears()]), -12.3, 0, -45.45, 0, .4, 0, .95), put(squat(), -15.95, 0, -45.4, 0, 0, 0, .9)]), M.gold);
  mesh(weld([put(weld([jar(), ears()]), -9.1, 0, -35.15, 0, .5, 0, 1.15), put(squat(), -19.45, 0, -38.45, 0, 0, 0, 1.1), put(squat(), -8.6, 0, -45.35)]), M.lapis);
  mesh(weld([put(weld([jar(), ears()]), -9.8, 0, -35.05, 0, 1.4, 0, .9), put(jar(), -19.62, 0, -42.45, 0, 0, 0, 1.05), put(squat(), -12.1, 0, -35.35, 0, 0, 0, .8)]), M.red);
  // The key: which sign means which room, and which door goes up or down to it
  { const names = Object.fromEntries(DOORS.map(d => [d.stop, d.name])), of = up => Object.keys(SIGNS).filter(k => ROOMS[k]?.at && ROOMS[k].at[1] > 0 === up && names[k] && k !== 'physics' && k !== 'wikipulse' && k !== 'flyover'), w = 2.55, h = 3.3;
    const map = mural(900, 1165, (g, W) => {
      g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '80px Bevan'; g.fillText('Follow the signs', W / 2, 148);
      let y = 186; for (const [up, title, ink] of [[true, 'West door, going up', INK.red], [false, 'North door, going down', INK.blue]]) {
        g.fillStyle = ink; g.fillRect(74, y, W - 148, 66); g.fillStyle = INK.cream; g.font = '600 48px Zilla'; g.textAlign = 'center'; g.fillText(title, W / 2, y + 49); for (const s of [-1, 1]) { const x = W / 2 + s * 338, m = y + 33, k = up ? -1 : 1; g.beginPath(); g.moveTo(x - 24, m - 15 * k); g.lineTo(x + 24, m - 15 * k); g.lineTo(x, m + 19 * k); g.fill(); } y += 66;
        for (const id of of(up)) { g.drawImage(glyph(SIGNS[id], ink, INK.dark, 256), 104, y + 6, 116, 116); g.fillStyle = INK.dark; g.textAlign = 'left'; g.font = '86px Bevan'; g.fillText(names[id], 262, y + 94, W - 340); y += 126; } y += 22;
      }
    }, .1);
    decal(map, w, h, -10.75, 2.35, gold.n + .03, 'n', undefined, lit(map, .3)); mesh(moulding(w, h, PLAIN), M.stone, -10.75, 2.35, gold.n + .01); }
  for (const [x, z, s] of [[-16.6, gold.n, 'n'], [-15.1, gold.s, 's'], [-10.2, gold.s, 's'], [gold.w, -38.3, 'w'], [gold.w, -43.1, 'w']]) torch(x, 3, z, s, 1); brazier(-8.6, -43.6, .95, inside, 1.2);

  // ---------- Music: a cabinet of albums, each with its record ----------
  const mus = walls('music');
  const discMap = (() => { const c = canvas(512), g = c.getContext('2d'), q = g.createConicGradient(0, 256, 256); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? '#ffd873' : '#b77a1c'); g.fillStyle = q; g.beginPath(); g.arc(256, 256, 252, 0, 7); g.fill(); g.strokeStyle = '#8d5c1466'; g.lineWidth = 1.5; for (let i = 96; i < 248; i += 4) { g.beginPath(); g.arc(256, 256, i, 0, 7); g.stroke(); } g.fillStyle = INK.red; g.beginPath(); g.arc(256, 256, 80, 0, 7); g.fill(); g.fillStyle = INK.gold; g.fillRect(250, 186, 12, 40); g.fillStyle = '#20140c'; g.beginPath(); g.arc(256, 256, 12, 0, 7); g.fill(); return texture(c, { repeat: false }); })();
  // Light smears along the grooves of a record, so the shine stays put while the disc turns under it
  const grooves = m => { m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vW,vC;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vC=modelMatrix[3].xyz;');
    s.fragmentShader = 'varying vec3 vW,vC;float streak(vec3 l,vec3 v,vec3 t){float d=dot(t,normalize(normalize(l-vW)+v));return pow(max(0.,1.-d*d),70.);}\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 arm=vW-vC;float R=length(arm);vec3 run=normalize(cross(vec3(1.,0.,0.),arm)),look=normalize(cameraPosition-vW);float ring=.86+.14*sin(R*R*210.);
      totalEmissiveRadiance+=vec3(1.,.66,.26)*(streak(vC+vec3(1.3,1.5,1.9),look,run)*1.1+streak(vC+vec3(1.6,1.2,-2.1),look,run)*.8)*ring*smoothstep(.33,.36,R)*smoothstep(.99,.96,R);`); }; m.customProgramCacheKey = () => 'rooms-record'; };
  // Things that slide out when tapped. `at` places one: t runs from 0 on the shelf to 1 held out to the visitor.
  const pulls = [], ease = t => t * t * (3 - 2 * t), span = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
  const pullable = (kind, thing, g, at) => { const p = { kind, thing, at, out: false, t: 0 }; at(0); pulls.push(p); return p; };
  // A record cabinet: two shelves of sleeves under a winged sun, and a shelf of spare records below
  const cabinet = group(mus.w, 0, mus.z, PI / 2), RW = 9.9, SLEEVE = 1.56, ROWS = [1.12, 3.06];
  mesh(bevel(RW, 4.75, .06, .01), M.lapis, 0, 2.5, .04, cabinet);
  mesh(weld([put(bevel(RW + .5, .22, 1.05, .03), 0, .11, .5), ...ROWS.map(y => put(bevel(RW, .11, .86, .02), 0, y - .055, .45)), put(bevel(RW + .3, .16, .95, .03), 0, 4.86, .46), put(bevel(RW + .6, .12, 1.1, .03), 0, 5.12, .52), [-1, 1].map(s => put(bevel(.12, 4.6, .8, .02), s * (RW / 2 + .02), 2.5, .42)), [-1.65, 1.65].map(x => put(bevel(.08, .82, .76, .015), x, .63, .42))]), dark, 0, 0, 0, cabinet);
  mesh(weld([...ROWS.map(y => put(bevel(RW, .05, .03, .01), 0, y - .05, .89)), ...ROWS.map(y => put(bevel(RW - .1, .035, .03, .01), 0, y + .02, .87)), put(bevel(RW + .3, .06, .03, .01), 0, 4.98, .97), put(bevel(RW + .5, .05, .03, .01), 0, .2, 1.03), [-1, 1].flatMap(s => [.36, 1.3, 2.2, 3.2, 4.2, 4.66].map(y => put(G(.105, .06, 20), s * (RW / 2 + .02), y, .9)))]), M.gold, 0, 0, 0, cabinet);
  mesh(weld([-1, 1].map(s => put(turnedPost([[0, .22], [.1, .22], [.115, .3], [.085, .4], [.095, 2.4], [.08, 4.1], [.09, 4.2], [.17, 4.5], [.19, 4.74], [0, 4.78]]), s * (RW / 2 + .02), 0, .9))), M.red, 0, 0, 0, cabinet);
  // The winged sun over the middle, each wing three long feathers
  mesh(weld([put(new THREE.SphereGeometry(.23, 28, 18), 0, 5.14, 1.06, 0, 0, 0, 1, 1, .45), [-1, 1].flatMap(s => [0, 1, 2].map(j => { const l = 1.75 - j * .42; return put(bevel(l, .085, .03, .012), s * (.2 + l / 2), 5.25 - j * .1, 1.1 - j * .012, 0, 0, s * .035); }))]), M.gold, 0, 0, 0, cabinet);
  // Warm light washing down the back of each shelf, painted on so that it costs no lamp
  { const c = canvas(64, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#ffb765'); q.addColorStop(.25, '#a8642a'); q.addColorStop(1, '#120a04'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); const wash = new THREE.MeshBasicMaterial({ map: texture(c, { repeat: false }), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [y, h] of [[ROWS[0], 1.83], [ROWS[1], 1.72]]) { const m = mesh(new THREE.PlaneGeometry(RW - .1, h), wash, 0, y + h / 2, .08, cabinet); m.castShadow = m.receiveShadow = false; }
    mesh(weld([[2.93, .3], [4.76, .3]].map(([y, z]) => put(bevel(RW - .3, .02, .05, .006), 0, y, z))), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, .6) }), 0, 0, 0, cabinet).castShadow = false; }
  { const list = []; for (let x = -RW / 2 + .14; x < RW / 2 - .14; x += .036) { if (Math.abs(Math.abs(x) - 1.65) < .07 || rnd() < .03) continue; list.push(x); } const m = many(new THREE.BoxGeometry(.028, .7, .7), std({ roughness: .75 }), list.length), C = new THREE.Color(); list.forEach((x, i) => { o.position.set(x, .58, .4 + rnd() * .03); o.rotation.set(0, 0, (rnd() - .5) * .03); o.scale.set(1, .96 + rnd() * .04, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C.setHSL(rnd() < .6 ? .04 + rnd() * .08 : rnd(), .2 + rnd() * .35, .1 + rnd() * .38)); }); cabinet.add(m); }
  const card = std({ color: 0x1b1613, roughness: .8 });
  const discs = ALBUMS.map((A, i) => {
    const x = (i % 4 - 1.5) * 2.4 - .16, y = ROWS[i < 4 ? 1 : 0] + .01, g = new THREE.Group(), map = load(A.img); cabinet.add(g);
    mesh(bevel(SLEEVE, SLEEVE, .05, .008), card, 0, SLEEVE / 2, 0, g); decal(map, SLEEVE - .01, SLEEVE - .01, 0, SLEEVE / 2, .027, 0, g, { ...lit(map, .24), roughness: 1 });
    const d = mesh(new THREE.CircleGeometry(SLEEVE / 2 - .04, 64), std({ map: discMap, roughness: .36, metalness: .75, emissive: 0xffffff, emissiveMap: discMap, emissiveIntensity: .13, side: THREE.DoubleSide }), 0, SLEEVE / 2, 0, g); grooves(d.material);
    const hit = mesh(new THREE.BoxGeometry(SLEEVE + .5, SLEEVE + .1, .2), unseen(), .2, SLEEVE / 2, 0, g); hit.castShadow = false; Object.assign(touch(hit, A.title, 'pull').userData, { i: A.id, of: [g] });
    pullable('music', A, g, t => { const k = span(t, 0, .7), s = span(t, .4, 1); g.position.set(x * (1 - .45 * k), y + .16 * k, .62 + 2.5 * k); g.rotation.x = -.11 * (1 - k); d.position.x = .3 + .55 * s; });
    return d;
  });
  // An arched harp, drums and a stone bench to listen from
  { const neck = new THREE.CatmullRomCurve3([V(-.5, .2, 0), V(-.62, .55, 0), V(-.6, 1.05, 0), V(-.4, 1.5, 0), V(-.05, 1.78, 0)]), body = [put(new THREE.SphereGeometry(.5, 28, 16), .02, .24, 0, 0, 0, .1, 1.25, .34, .42), new THREE.TubeGeometry(neck, 30, .042, 10), put(new THREE.SphereGeometry(.075, 16, 12), -.05, 1.8, 0), put(bevel(1.25, .035, .06, .01), .06, .42, 0, 0, 0, .1), ...[-1, 1].map(s => put(bevel(.05, .34, .05, .01), s * .3 + .05, .1, 0, .25 * s))];
    const strings = Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = neck.getPoint(.3 + t * .66), b = V(-.36 + t * .92, .4 + t * .09, 0), q = b.clone().sub(a), l = q.length(); return put(new THREE.CylinderGeometry(.0045, .0045, l, 4), ...a.add(b).multiplyScalar(.5).toArray(), 0, 0, Math.atan2(-q.x, q.y)); });
    const h = group(-45.35, 0, mus.n + .8, .45); mesh(weld(body), dark, 0, 0, 0, h); mesh(weld(strings), std({ color: 0xe9d9b0, roughness: .6 }), 0, 0, 0, h).castShadow = false; h.scale.setScalar(1.1);
    const hide = std({ color: 0xd9c39a, roughness: .85 }), shell = [], skins = [], ropes = []; for (const [x, z, r, t] of [[-45.7, mus.s - .8, .36, .8], [-44.75, mus.s - .6, .27, .58]]) { shell.push(put(lathe([[0, 0], [r * .86, 0], [r, t * .3], [r * 1.05, t * .5], [r, t * .72], [r * .9, t], [0, t]]), x, 0, z)); skins.push(put(G(r * .93, .02, 28), x, t + .005, z), put(new THREE.TorusGeometry(r * .92, .02, 8, 28), x, t - .03, z, PI / 2)); for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 6.283, s = i % 2 ? 1 : -1; ropes.push(put(G(.008, t * .95, 5), x + Math.cos(a) * r * 1.03, t * .5, z + Math.sin(a) * r * 1.03, 0, -a, 0).applyMatrix4(new THREE.Matrix4())); } }
    mesh(weld(shell), M.red); mesh(weld(skins), hide); mesh(weld(ropes), hide);
    mesh(weld([put(bevel(.55, .13, 2.9, .035), -41.6, .42, mus.z), [-1, 1].map(s => put(bevel(.44, .36, .4, .03), -41.6, .18, mus.z + s * 1.05))]), M.stone); }
  for (const s of [-1, 1]) { const side = s < 0 ? 'n' : 's', z = s < 0 ? mus.n : mus.s; torch(-44.3, 3.1, z, side, 1); torch(-40, 3.1, z, side, .9); } torch(mus.e, 2.8, -43.6, 'e', .7); torch(mus.e, 2.8, -37.4, 'e', .7);

  // ---------- Math: two trophies, the figures carved over them, and Hilbert between them ----------
  const mat = walls('math'), hilbert = quote(['We must know.', 'We will know.'], 'David Hilbert', 3.2, 1.73, mat.w + .005, 3.3, mat.z, 'w');
  for (const [z, art, big, small, n, id] of [[mat.z + 3, euler, 'USAMO', 'Bronze medalist', 1, 'usamo'], [mat.z - 3, gasket, 'AIME', 'Qualified three times', 3, 'aime']]) {
    const w = 2.5, g = group(mat.w + 1.1, 0, z, PI / 2);
    mesh(weld([put(bevel(w + .3, .12, 1.2, .02), 0, .06), put(bevel(w + .18, .09, 1.08, .025), 0, .165)]), M.stone, 0, 0, 0, g); mesh(bevel(w, .74, .9, .02), M.lapis, 0, .57, 0, g);
    const cups = new THREE.Group(), at = i => [(i - (n - 1) / 2) * .8, 1.03, .02], k = n > 1 ? 1.1 : 1.35; g.add(cups);
    const trim = [put(bevel(w + .1, .05, 1, .018), 0, 1), put(bevel(w + .05, .03, .95, .01), 0, .955), put(bevel(w + .05, .035, .95, .012), 0, .225), put(moulding(2.12, .6, [[.05, 0], [.05, .02], [.03, .032], [.01, .02], [0, .004]]), 0, .585, .45)];
    mesh(weld(trim), M.gold, 0, 0, 0, g); mesh(weld(Array.from({ length: n }, (_, i) => put(cup(), ...at(i), 0, .5, 0, k))), polish, 0, 0, 0, cups); mesh(weld(Array.from({ length: n }, (_, i) => put(bevel(.4, .1, .4, .02), at(i)[0], 1.03 + .05 * k, .02, 0, 0, 0, k))), M.basalt, 0, 0, 0, cups);
    const plaque = sign(big, { w: 1000, h: 280, size: 150, color: '#ffd98a', sub: small }); decal(plaque, 2.1, .588, 0, .585, .456, 0, g, { emissive: 0xffffff, emissiveMap: plaque, emissiveIntensity: .7 });
    carve(art(2.35), 2.35, 2.35, mat.w + .005, 3.15, z, 'w');
    const h = mesh(new THREE.BoxGeometry(w + .2, 4.3, 1.1), unseen(), 0, 2.15, 0, g); h.castShadow = false; touch(h, big, id).userData.of = [cups];
  }
  // The five regular solids on a low altar, and a mason's tools against the wall
  mesh(weld([put(bevel(.95, .16, 2.7, .03), mat.w + .65, .08, mat.z), put(bevel(.7, .62, 2.4, .03), mat.w + .6, .47, mat.z), put(bevel(.86, .12, 2.55, .035), mat.w + .62, .84, mat.z)]), M.stone);
  [[new THREE.TetrahedronGeometry(.24), M.red, .08, Math.atan(Math.SQRT2)], [new THREE.BoxGeometry(.29, .29, .29), M.lapis, .145], [new THREE.OctahedronGeometry(.24), M.bronze, .1387], [new THREE.DodecahedronGeometry(.22), M.basalt, .175], [new THREE.IcosahedronGeometry(.22), M.gold, .175]].forEach(([g, m, y], i) => {
    // Turned so that it rests on a face, as the real thing would
    const p = g.attributes.position, n = V(0, 0, 0), A = V(0, 0, 0).fromBufferAttribute(p, 0), B = V(0, 0, 0).fromBufferAttribute(p, 1), C = V(0, 0, 0).fromBufferAttribute(p, 2); if (i !== 1) { n.copy(B).sub(A).cross(C.sub(A)).normalize(); y = Math.abs(n.dot(A)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(n, V(0, -1, 0))); } g.rotateY(i * 1.3 + .4);
    mesh(g, m, mat.w + .62, .9 + y, mat.z + (2 - i) * .49);
  });
  { const rod = l => bevel(.05, l, .05, .008), level = [put(bevel(.07, 1.5, .05, .01), -.36, .7, 0, 0, 0, -.5), put(bevel(.07, 1.5, .05, .01), .36, .7, 0, 0, 0, .5), put(bevel(.85, .07, .05, .01), 0, .55)], a = group(-42.6, 0, mat.n + .34); a.rotation.x = -.16; mesh(weld([level, put(rod(1.9), 1.15, .94, 0, 0, 0, .1), put(rod(1.7), 1.35, .84, 0, 0, 0, .06), put(rod(2.1), 1.52, 1.04, 0, 0, 0, -.03)]), dark, 0, 0, 0, a); mesh(weld([put(G(.004, .75, 4), 0, .98, .04), put(new THREE.ConeGeometry(.035, .1, 12), 0, .56, .04, PI)]), M.bronze, 0, 0, 0, a);
    const coil = Array.from({ length: 5 }, (_, i) => put(new THREE.TorusGeometry(.25 - (i % 2) * .02, .022, 7, 30), -39.9 + (i % 3) * .012, .025 + i * .038, mat.s - .7, PI / 2)); mesh(weld(coil), std({ color: 0xa5854f, roughness: .95 })); mesh(weld([0, .16, .32].map((x, i) => put(G(.035, .5, 8), -41.2 + x, .035 + (i === 1 ? .0 : 0), mat.s - .55 - i * .07, PI / 2, 0, .2 + i * .1))), M.wood); }
  for (const s of [-1, 1]) { const side = s < 0 ? 'n' : 's', z = s < 0 ? mat.n : mat.s; torch(-45, 3, z, side, 1); torch(-40.2, 3, z, side, .9); } for (const s of [-1, 1]) torch(mat.w, 3, mat.z + s * 4.75, 'w', .7); torch(mat.e, 2.8, -54.4, 'e', .7);

  // ---------- Books: an old library ----------
  const lib = walls('library'), shelfX = -26.05, shelfZ = lib.n; let wit;
  // Leather spines, rounded, some banded with gold, and every so often one that leans on its neighbour
  const spines = [], colors = [0x7a1f1a, 0x2e5a3a, 0x1b3a78, 0x8a5a1c, 0x4a2a5e, 0x1f4f55, 0xc9a75a, 0x5a2d18].map(c => new THREE.Color(c));
  const row = (g, x0, x1, y, h) => { for (let x = x0, n = 0; x < x1 - .09; n++) { const w = .055 + rnd() * .075, t = h * (.72 + rnd() * .26), lean = n > 1 && rnd() < .1 && x + w + t * .13 < x1 ? .12 : 0; if (rnd() < .045) { x += .06 + rnd() * .14; continue; } spines.push([g, x + w / 2 + (lean ? t * .06 + .01 : 0), y + t / 2 + (lean ? w * .05 : 0), w * .95, t, lean, rnd() * .05]); x += w + (lean ? t * .12 + .015 : 0); } };
  // A case stands in its own group with the wall behind it at 0 and its front toward -z
  const caseOf = (g, wide, tall, shelves, uprights, deep = .62) => { mesh(bevel(wide, tall - .15, .06, .01), backing, 0, tall / 2, -.03, g); mesh(weld([put(bevel(wide + .24, .2, deep + .16, .03), 0, .1, -deep / 2 - .06), put(bevel(wide + .28, .1, deep + .2, .025), 0, tall, -deep / 2 - .08), put(bevel(wide + .12, .09, deep + .1, .03), 0, tall - .09, -deep / 2 - .04), shelves.map(([y, a = -wide / 2, b = wide / 2]) => put(bevel(b - a, .06, deep, .012), (a + b) / 2, y, -deep / 2)), uprights.map(x => put(bevel(.11, tall - .2, deep + .04, .02), x, tall / 2 + .05, -deep / 2 - .02))]), dark, 0, 0, 0, g); };
  const backing = Object.assign(M.wood.clone(), { color: new THREE.Color(0x8a6a4a) }), A = group(shelfX, 0, shelfZ, PI);
  caseOf(A, 9.1, 4.4, [[1.17], [3.27], [2.25, -4.55, -3.12], [2.25, 3.12, 4.55]], [-4.5, -3.12, 3.12, 4.5]);
  mesh(weld([put(bevel(6.1, .02, .02, .006), 0, 1.19, -.63), [-1, 1].flatMap(s => [.4, 4.05].map(y => put(new THREE.SphereGeometry(.035, 14, 10), s * 4.5, y, -.67)))]), M.gold, 0, 0, 0, A);
  row(A, -4.42, -3.2, .22, .88); row(A, -3.04, 3.04, .22, .88); row(A, 3.2, 4.42, .22, .88); for (const s of [-1, 1]) for (const y of [1.21, 2.29]) row(A, s < 0 ? -4.42 : 3.2, s < 0 ? -3.2 : 4.42, y, .95); row(A, -4.42, -3.2, 3.31, .9); row(A, -3.04, 3.04, 3.31, .9); row(A, 3.2, 4.42, 3.31, .9);
  // The real books stand taller than the rest and stick out of the shelf. A tap slides one out and turns its cover to the visitor.
  const pages = std({ color: 0xe6d3a4, roughness: .9 }), TALL = 1.78, cell = 146;
  const backs = (() => { // all the spines on one sheet, lettered from top to bottom
    const c = canvas(cell * BOOKS.length, 1024), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    BOOKS.forEach((B, i) => { g.save(); g.translate(i * cell, 0); g.fillStyle = B.cloth; g.fillRect(0, 0, cell, 1024); const q = g.createLinearGradient(0, 0, cell, 0); q.addColorStop(0, '#0008'); q.addColorStop(.3, '#fff1'); q.addColorStop(.6, '#0000'); q.addColorStop(1, '#0008'); g.fillStyle = q; g.fillRect(0, 0, cell, 1024);
      g.fillStyle = B.ink; for (const y of [34, 50, 962, 978]) g.fillRect(0, y, cell, y === 34 || y === 978 ? 9 : 4); g.translate(cell / 2, 0); g.rotate(PI / 2); g.font = '92px Bevan'; g.fillText(B.title, 385, 4, 610); g.font = '600 50px Zilla'; g.fillText(B.short || B.by, 825, 2, 235); g.restore(); });
    return texture(c, { repeat: false }); })(), spineM = std({ ...lit(backs, .3), roughness: .6 });
  { const gap = 6.08 / BOOKS.length; let edge = 3.04;
    BOOKS.forEach((B, i) => { const h = TALL, w = h * B.wide, d = B.thick, x = 3.04 - gap * (i + .5), g = new THREE.Group(), m = load(B.img); A.add(g); // the group turns about the spine; the pages run back from it
      mesh(bevel(d - .05, h - .06, w - .05, .01), pages, 0, 0, w / 2, g); mesh(weld([put(bevel(.024, h, w, .008), d / 2 - .012, 0, w / 2), put(bevel(.024, h, w, .008), -d / 2 + .012, 0, w / 2), put(bevel(d, h, .03, .012), 0, 0, .012)]), std({ color: B.cloth, roughness: .6 }), 0, 0, 0, g);
      const cover = decal(m, w - .01, h - .01, -d / 2 - .003, 0, w / 2, -PI / 2, g, { ...lit(m, .26), roughness: 1 }), back = decal(backs, d - .012, h - .012, 0, 0, -.006, 's', g); back.material.dispose(); back.material = spineM; const uv = back.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / BOOKS.length); cover.castShadow = back.castShadow = false;
      const hit = mesh(new THREE.BoxGeometry(d + .14, h + .1, w + .1), unseen(), 0, 0, w / 2, g); hit.castShadow = false; Object.assign(touch(hit, B.title, 'pull').userData, { i: B.id, of: [g] });
      const y = 1.2 + h / 2 + .005; pullable('library', B, g, t => { const k = span(t, 0, .62), r = span(t, .45, 1); g.position.set(x + (x * .5 + w / 2 - x) * r, y + .1 * k, -.82 - 1.6 * k); g.rotation.y = -1.45 * r; });
      row(A, x + d / 2 + .03, edge, 1.21, 1.36); edge = x - d / 2 - .03; }); row(A, -3.04, edge, 1.21, 1.36); }
  const banner = (() => { const c = canvas(600, 1000), g = c.getContext('2d'); g.fillStyle = '#1b3a78'; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 0); g.lineTo(600, 840); g.lineTo(300, 1000); g.lineTo(0, 840); g.fill(); g.strokeStyle = '#b07a3c'; g.lineWidth = 22; g.beginPath(); g.moveTo(26, 20); g.lineTo(574, 20); g.lineTo(574, 824); g.lineTo(300, 970); g.lineTo(26, 824); g.closePath(); g.stroke(); g.drawImage(glyph('𓅃', '#c08a4a', '#0c1c40', 512), 75, 210, 450, 500); g.fillStyle = '#e2b77a'; g.textAlign = 'center'; g.font = '78px Bevan'; g.fillText('Ravenclaw', 300, 140); return texture(c, { repeat: false }); })();
  const flag = decal(banner, 1.72, 2.86, -20.33, 2.95, lib.n + .1, 'n', undefined, { emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: .2, side: THREE.DoubleSide, roughness: .95, polygonOffset: false, alphaTest: .5 }); flag.geometry = new THREE.PlaneGeometry(1.72, 2.86, 18, 24); hang(flag.material, now, .055); flag.castShadow = true; touch(flag, 'Whose house is this?', 'house');
  mesh(weld([put(G(.032, 1.9, 14), 0, 0, 0, 0, 0, PI / 2), [-1, 1].flatMap(s => [put(new THREE.SphereGeometry(.06, 18, 14), s * .98), put(new THREE.TorusGeometry(.045, .012, 8, 20), s * .88, 0, 0, 0, PI / 2)])]), M.gold, -20.33, 4.4, lib.n + .1);
  wit = quote(['Wit beyond', 'measure is man’s', 'greatest treasure'], 'Ravenclaw', 3.6, 2.6, lib.e - .005, 2.95, -61.9, 'e'); const choices = quote(['It is our choices,', ['Harry, that show', .9], 'what we truly are,', ['far more than', .72], ['our abilities.', .8]], 'Albus Dumbledore', 3.6, 3.16, lib.e - .005, 2.75, -66.1, 'e');
  // Scrolls in pigeonholes along the west wall
  { const g = group(lib.w, 0, -65.55, -PI / 2), wide = 3.9, cols = 9, rows = 7, cw = wide / cols, ch = .46, tall = rows * ch + .32; caseOf(g, wide, tall, Array.from({ length: rows }, (_, i) => [.24 + i * ch]), Array.from({ length: cols + 1 }, (_, i) => -wide / 2 + i * cw), .5);
    const c = canvas(64), q = c.getContext('2d'); q.fillStyle = '#e2c993'; q.fillRect(0, 0, 64, 64); q.strokeStyle = '#7a5a2c'; q.lineWidth = 2; q.beginPath(); for (let a = 0; a < 38; a += .2) q.lineTo(32 + Math.cos(a) * a * .82, 32 + Math.sin(a) * a * .82); q.stroke();
    const list = []; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const n = rnd() < .13 ? 0 : 1 + (rnd() * 5 | 0); [[-.085, 0], [.075, 0], [0, .12], [-.12, .13], [.12, .125]].slice(0, n).forEach(([x, y]) => list.push([-wide / 2 + (i + .5) * cw + x, .275 + j * ch + y + .055, -.29 - rnd() * .12, .85 + rnd() * .3])); }
    const roll = many(G(.058, .46, 12).rotateX(PI / 2), std({ map: texture(c, { repeat: false }), roughness: .95 }), list.length); list.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set((rnd() - .5) * .08, (rnd() - .5) * .12, rnd() * 6); o.scale.set(s, s, 1); o.updateMatrix(); roll.setMatrixAt(i, o.matrix); roll.setColorAt(i, tint.setHSL(.1 + rnd() * .02, .3, .55 + rnd() * .4)); }); g.add(roll); }
  // A reading table with a book left open by its lamp, a stool, and a ladder for the top shelf
  { const g = group(-21.7, 0, -64.6, -.22); mesh(weld([put(bevel(1.75, .07, .9, .02), 0, .78), [-1, 1].flatMap(s => [put(bevel(.09, .74, .09, .015), s * .74, .37, .33), put(bevel(.09, .74, .09, .015), s * .74, .37, -.33), put(bevel(.05, .07, .66, .012), s * .74, .2)]), put(bevel(1.4, .06, .05, .012), 0, .2), put(bevel(.44, .06, .4, .02), -.15, .46, .85, 0, .3), [-1, 1].flatMap(a => [-1, 1].map(b => put(bevel(.05, .44, .05, .01), -.15 + a * .16, .22, .85 + b * .14, 0, .3))), [-1, 1].map(s => put(bevel(.065, 4.1, .075, .012), -1.15 + s * .22, 2, -2.85, -.2)), Array.from({ length: 11 }, (_, i) => put(G(.02, .44, 8), -1.15, .3 + i * .335, -2.85 - (.3 + i * .335 - 2) * .2, 0, 0, PI / 2))]), dark, 0, 0, 0, g);
    const c = canvas(512, 360), q = c.getContext('2d'); q.fillStyle = '#ead8ac'; q.fillRect(0, 0, 512, 360); q.fillStyle = '#4a321c'; for (const x of [36, 286]) for (let i = 0; i < 15; i++) for (let k = x, e = x + 190 - (i === 14 ? 80 : 0); k < e;) { const l = 10 + rnd() * 26; q.fillRect(k, 34 + i * 20, Math.min(l, e - k), 6); k += l + 7; } const s = q.createLinearGradient(196, 0, 316, 0); s.addColorStop(0, '#0000'); s.addColorStop(.5, '#2a170988'); s.addColorStop(1, '#0000'); q.fillStyle = s; q.fillRect(196, 0, 120, 360);
    const leaf = new THREE.PlaneGeometry(.62, .42, 16, 1), p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / .31; p.setZ(i, .05 * Math.sin(Math.min(1, x * 1.35) * PI) ** .8 * (1 - x * .4) + .012); } leaf.computeVertexNormals(); const book = mesh(leaf, std({ map: texture(c, { repeat: false }), roughness: .95 }), .1, .825, .1, g); book.rotation.set(-PI / 2, 0, .12);
    mesh(weld([put(bevel(.66, .02, .46, .008), .1, .822, .1, 0, .12), put(bevel(.34, .07, .26, .012), .62, .85, -.18, 0, .4), put(bevel(.3, .06, .22, .012), .63, .915, -.18, 0, -.1)]), std({ color: 0x5a1a16, roughness: .6 }), 0, 0, 0, g); mesh(weld([put(G(.09, .035, 20, .06), -.55, .85, -.15), put(G(.012, .05, 8), -.55, .885, -.15)]), M.bronze, 0, 0, 0, g); mesh(weld([[-.3, -.25, .5], [-.12, -.28, .3]].map(([x, z, l]) => put(G(.03, l, 12), x, .845, z, 0, .2, PI / 2))), pages, 0, 0, 0, g);
    g.updateMatrix(); torches.push({ p: V(-.55, .95, -.15).applyMatrix4(g.matrix), s: 7, k: .28 }); }
  const bookG = new THREE.BoxGeometry(1, 1, .4, 6, 1, 1), bp = bookG.attributes.position; for (let i = 0; i < bp.count; i++) if (bp.getZ(i) < 0) bp.setZ(i, -.17 - .055 * Math.sqrt(Math.max(0, 1 - (bp.getX(i) * 2) ** 2))); bookG.computeVertexNormals();
  const leather = std({ roughness: .62, normalMap: T.plain.normalMap, normalScale: new THREE.Vector2(.5, .5) }); leather.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vB;varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=vec3(position.x,(position.y+.5)*length(instanceMatrix[1].xyz),position.z);vS=fract(instanceMatrix[3].x*13.7+instanceMatrix[3].z*7.3);').replace('#include <uv_vertex>', '#include <uv_vertex>\nvNormalMapUv=vec2(position.x*length(instanceMatrix[0].xyz)+instanceMatrix[3].x,position.y*length(instanceMatrix[1].xyz))*3.;');
    s.fragmentShader = 'varying vec3 vB;varying float vS;float gilt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float face=step(vB.z,-.165),y=vB.y,a=abs(y-.16),b=abs(y-.52-vS*.2),c=abs(y-.2);gilt=(step(a,.011)+step(c,.005)+step(b,.01)+step(abs(y-.62-vS*.2),.005))*step(.42,vS);
      gilt+=step(.68,vS)*step(abs(vB.x),.24)*step(abs(y-.36-vS*.06),.05)*step(.35,fract(y*34.))*.8;gilt=clamp(gilt,0.,1.)*face;
      float rib=smoothstep(.022,.0,min(abs(y-.28),min(abs(y-.44),abs(y-.8))))*face;diffuseColor.rgb*=(.62+.5*sqrt(max(0.,1.-4.*vB.x*vB.x)))*(1.+rib*.45)*(1.15+vS*.35);
      if(vB.z>-.16&&abs(vB.x)<.46)diffuseColor.rgb=vec3(.62,.5,.33);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.24),gilt);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,gilt);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gilt;');
  }; leather.customProgramCacheKey = () => 'rooms-books';
  const shelf = many(bookG, leather, spines.length), m4 = new THREE.Matrix4(); spines.forEach(([g, x, y, w, h, lean, deep], i) => { g.updateMatrix(); o.position.set(x, y, -.3 + deep); o.rotation.set(0, 0, lean); o.scale.set(w, h, 1); o.updateMatrix(); shelf.setMatrixAt(i, m4.multiplyMatrices(g.matrix, o.matrix)); shelf.setColorAt(i, pick(colors)); }); shelf.castShadow = true; inside.add(shelf);
  for (const [x, z, s, k] of [[lib.w, -61.7, 'w', 1], [lib.e, -64, 'e', .9], [-28, lib.s, 's', .8], [-21.2, lib.s, 's', .8], [-21.35, lib.n, 'n', .7], [lib.w, -67.9 + .05, 'w', .8]]) torch(x, s === 'n' ? 1.5 : x === lib.w && z < -65 ? 4 : 2.9, z, s, k);
  ink?.('It does not do to dwell on bugs', 3.4, lib.w + .02, 4.15, -61.6, 'w');

  // Candles in the air over the books, and a golden ball with wings that will not hold still
  const bob = 'uniform float t;vec3 bob(vec3 p){return vec3(sin(t*.31+p.z*4.)*.03,sin(t*.8+p.x*3.1+p.z)*.055+sin(t*.47+p.z*5.)*.035,cos(t*.27+p.x*4.)*.03);}\n', lights = 22;
  const wax = patch(std({ color: 0xf3e2bc, roughness: .5 }), 'candle', { t: now }, { head: 'varying float vUp;\n', vhead: bob, vert: 'vUp=position.y;transformed+=bob(instanceMatrix[3].xyz);', frag: 'totalEmissiveRadiance+=vec3(1.,.4,.1)*(.06+1.1*pow(smoothstep(-.12,.17,vUp),2.));' }); // the wax glows where the flame shines into it
  const stick = weld([put(G(.034, .32, 12, .037)), put(G(.041, .02, 12, .037), 0, .152), Array.from({ length: 4 }, (_, i) => put(new THREE.CapsuleGeometry(.009, .05 + i * .02, 3, 6), Math.cos(i * 1.9) * .035, .11 - i * .012, Math.sin(i * 1.9) * .035)), put(G(.004, .04, 5), 0, .175)]);
  const candle = new THREE.InstancedMesh(stick, wax, lights), flameG = new THREE.PlaneGeometry(.62, .62); o.scale.set(1, 1, 1);
  const flame = new THREE.InstancedMesh(flameG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: now }, vertexShader: bob + 'varying vec2 u;varying float s;void main(){u=uv*2.-1.;vec3 c=instanceMatrix[3].xyz;s=fract(c.x*7.3)*20.;c+=bob(c)+vec3(0.,.245,0.);vec4 q=viewMatrix*modelMatrix*vec4(c,1.);q.xy+=position.xy;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float t;varying vec2 u;varying float s;void main(){vec2 p=u*vec2(5.6,2.8);p.x+=sin(t*5.+s)*.09*(p.y+.6)+sin(t*13.+s*2.)*.03*(p.y+.6);float y=clamp((p.y+.55)/(1.05+sin(t*9.+s)*.05),0.,1.),w=.3*sin(pow(y,.55)*3.1416)+.001,b=smoothstep(1.,.25,abs(p.x)/w)*step(-.55,p.y)*step(y,.999);gl_FragColor=vec4(mix(vec3(1.4,.55,.4),vec3(5.,2.9,1.),smoothstep(.0,.3,y))*b+vec3(1.,.46,.14)*(exp(-dot(u,u)*7.)*.26)*smoothstep(1.,.6,length(u)),1.);${OUT}}` }), lights);
  o.rotation.set(0, 0, 0); for (let i = 0; i < lights; i++) { o.position.set(lib.w + .8 + rnd() * 10, 3.75 + rnd() * 1.5, lib.n + 1.1 + rnd() * 5.2); o.updateMatrix(); candle.setMatrixAt(i, o.matrix); flame.setMatrixAt(i, o.matrix); } candle.castShadow = false; inside.add(candle, flame);
  const snitch = new THREE.Group(); snitch.position.set(lib.x, 3, lib.z); snitch.visible = false; inside.add(snitch); mesh(weld([new THREE.SphereGeometry(.12, 28, 20), [0, .7, -.7].map(a => put(new THREE.TorusGeometry(.1205 * Math.cos(a), .0045, 6, 40), 0, Math.sin(a) * .1205, 0, Math.PI / 2)), [0, 1.05, 2.1].map(a => put(new THREE.TorusGeometry(.1205, .0035, 6, 40), 0, 0, 0, 0, a)), [-1, 1].map(s => put(G(.03, .03, 14, .022), s * .118, .02, 0, 0, 0, -s * Math.PI / 2))]), polish, 0, 0, 0, snitch);
  // Each wing is a fan of long feathers
  const feather = l => new THREE.CapsuleGeometry(.022, l, 3, 8).scale(1, 1, .12).rotateZ(-Math.PI / 2).translate(l / 2, 0, 0), wingM = std({ color: 0xffdf9a, metalness: .75, roughness: .32, emissive: 0x6b4a18, emissiveIntensity: .7, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .1, .03, 0); const w = mesh(weld(Array.from({ length: 6 }, (_, i) => put(feather(.44 - i * .052), 0, .012 - i * .012, -i * .004, 0, 0, .42 - i * .17))), wingM, 0, 0, 0, p); w.rotation.y = s < 0 ? Math.PI : 0; w.castShadow = false; snitch.add(p); return p; });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(.42), unseen()); snitch.add(sh); touch(sh, 'Catch it', 'snitch').userData.of = [snitch];

  // ---------- The court: a hoop at the real height, and a goal with the cat in it ----------
  const court = walls('court'), RIM = V(court.x, 3.05, court.n + 1.68), r = .28, face = court.n + 1.25; // `face` is the front of the backboard
  const board = (() => { const c = canvas(720, 440), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 720, 440); g.lineWidth = 20; g.strokeStyle = INK.red; g.strokeRect(14, 14, 692, 412); g.lineWidth = 12; g.strokeStyle = INK.blue; g.strokeRect(255, 190, 210, 160); g.drawImage(glyph('𓂀', INK.teal), 300, 45, 120, 120); return texture(c, { repeat: false }); })();
  const hoop = new THREE.Group(); inside.add(hoop); decal(board, 1.83, 1.07, RIM.x, 3.52, face, 'n', hoop, { transparent: false, roughness: .55, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: .12 });
  mesh(weld([put(bevel(1.87, 1.11, .06, .015), RIM.x, 3.52, face - .045), put(moulding(1.81, 1.05, [[.06, -.05], [.06, .02], [.045, .035], [.015, .035], [0, .02], [0, 0]]), RIM.x, 3.52, face - .005), [-1, 1].flatMap(s => [put(G(.035, 1.17, 12), RIM.x + s * .5, 3.86, court.n + .59, PI / 2), put(G(.035, 1.17, 12), RIM.x + s * .5, 3.2, court.n + .59, PI / 2), put(G(.026, 1.34, 10), RIM.x + s * .5, 3.53, court.n + .59, PI / 2 - .51), put(bevel(.18, .95, .05, .012), RIM.x + s * .5, 3.53, court.n + .025), put(bevel(.1, .8, .05, .012), RIM.x + s * .5, 3.53, face - .09)]), put(G(.026, 1, 10), RIM.x, 3.86, court.n + .62, 0, 0, PI / 2), put(G(.026, 1, 10), RIM.x, 3.2, court.n + .62, 0, 0, PI / 2), put(bevel(.24, .17, .035, .01), RIM.x, RIM.y + .03, face + .025), put(bevel(.15, .03, RIM.z - r - face, .008), RIM.x, RIM.y, (RIM.z - r + face) / 2)]), M.bronze, 0, 0, 0, hoop);
  mesh(weld([put(new THREE.TorusGeometry(r, .021, 12, 48), 0, 0, 0, Math.PI / 2), Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return put(new THREE.TorusGeometry(.018, .005, 5, 10), Math.cos(a) * r, -.026, Math.sin(a) * r, 0, -a); })]), std({ color: 0xe04a18, roughness: .32, metalness: .35 }), RIM.x, RIM.y, RIM.z, hoop);
  // Both nets are real cord with holes in it. The hoop's flicks as a ball drops through; the goal's catches the shot.
  const cord = (rx, ry, d) => { const c = canvas(64), g = c.getContext('2d'); g.strokeStyle = '#efe3c8'; g.lineWidth = d ? 7 : 6; g.beginPath(); if (d) { g.moveTo(-8, -8); g.lineTo(72, 72); g.moveTo(72, -8); g.lineTo(-8, 72); } else { g.moveTo(32, -2); g.lineTo(32, 66); g.moveTo(-2, 32); g.lineTo(66, 32); } g.stroke(); const t = texture(c); t.repeat.set(rx, ry); return t; };
  const flick = { value: 0 }, netG = new THREE.CylinderGeometry(r, r * .58, .46, 28, 10, true).translate(0, -.02, 0);
  const net = mesh(netG, patch(std({ map: cord(12, 4, 1), transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .9 }), 'hoopnet', { flick }, { head: 'uniform float flick;\n', vert: 'float at=uv.y-flick;transformed.xz*=1.-.14*sin(uv.y*3.1)+exp(-at*at*16.)*flick*.42;transformed.y+=(1.-uv.y)*sin(flick*11.)*flick*.17;' }), RIM.x, RIM.y - .23, RIM.z, hoop); net.castShadow = false;
  zone(2, 1.9, .8, RIM.x, 3.4, RIM.z - .2, 'Shoot a hoop', 'hoop').userData.of = [hoop];
  const GOAL = V(court.w + 2.15, 0, court.n + 1.1), gw = 3.6, gh = 2.1, white = std({ color: 0xf2e6cc });
  const goal = new THREE.Group(); goal.position.copy(GOAL); inside.add(goal);
  mesh(weld([[-1, 1].flatMap(s => [put(G(.06, gh, 18), s * gw / 2, gh / 2), put(new THREE.SphereGeometry(.06, 14, 10), s * gw / 2, gh), put(G(.02, 1, 8), s * gw / 2, .02, -.5, Math.PI / 2), put(G(.018, 2.18, 8), s * gw / 2, gh / 2 - .01, -.72, -.265), put(G(.018, .44, 8), s * gw / 2, gh, -.22, Math.PI / 2)]), put(G(.06, gw, 18), 0, gh, 0, 0, 0, Math.PI / 2), put(G(.02, gw, 8), 0, .02, -1, 0, 0, Math.PI / 2)]), white, 0, 0, 0, goal);
  mesh(weld([-1, 1].flatMap(s => [0, 1].map(k => put(new THREE.TorusGeometry(.066, .014, 8, 24), s * gw / 2, .04 + k * (gh - .16), 0, Math.PI / 2)))), M.gold, 0, 0, 0, goal);
  const depth = y => -.44 - (gh - y) / gh * .56, P = [], U = [], I = [], sheet = (nx, ny, f) => { const b = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const q = f(i / nx, j / ny); P.push(q[0], q[1], q[2]); U.push(q[3], q[4]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = b + j * (nx + 1) + i; I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } };
  sheet(30, 18, (u, v) => { const y = (1 - v) * gh; return [(u - .5) * gw, y, depth(y), u * gw, y]; }); sheet(30, 4, (u, v) => [(u - .5) * gw, gh, -.44 * v, u * gw, gh + .44 * v]); for (const s of [-1, 1]) sheet(6, 12, (u, v) => [s * gw / 2, v * gh, depth(v * gh) * u, depth(v * gh) * u, v * gh]);
  const netBack = new THREE.BufferGeometry(); netBack.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); netBack.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); netBack.setIndex(I); netBack.computeVertexNormals();
  const punch = { value: new THREE.Vector4(0, 1, 0, 0) }; // where the ball struck, how long ago, how hard
  const back = mesh(netBack, patch(std({ map: cord(8, 8), transparent: true, alphaTest: .22, side: THREE.DoubleSide, roughness: .9 }), 'goalnet', { punch, t: now }, { head: 'uniform vec4 punch;uniform float t;\n', vert: `float slack=sin(clamp(position.y/${gh.toFixed(2)},0.,1.)*3.14)*smoothstep(0.,-.5,position.z);vec2 away=position.xy-punch.xy;float far2=dot(away,away);
    transformed.z+=slack*(-.04+sin(position.x*2.3+t*.7)*.012-punch.w*exp(-punch.z*2.6)*(exp(-far2*2.4)*.5*cos(punch.z*8.)+sin(sqrt(far2)*7.-punch.z*17.)*.055*exp(-far2*.35)));` }), 0, 0, 0, goal); back.castShadow = false;
  const keeper = cat(.72); keeper.position.set(GOAL.x, 0, GOAL.z + .12); inside.add(keeper);
  for (const s of [-1, 1]) { const g = mesh(new THREE.SphereGeometry(.17, 16, 12), std({ color: 0xf2b632 }), s * .52, 1.05, .2, keeper); g.scale.set(1, 1.25, .6); const a = mesh(new THREE.CapsuleGeometry(.06, .3, 4, 10), M.basalt, s * .36, .98, .12, keeper); a.rotation.z = s * 1.2; }
  zone(gw, gh, .3, GOAL.x, gh / 2, GOAL.z + .2, 'Take a penalty', 'goal').userData.of = [goal, keeper];
  const discipline = quote([['The price of', .72], 'discipline is always', ['less than the', .72], 'pain of regret'], 'Nido R. Qubein', 3.9, 2.54, GOAL.x, 3.95, court.n + .005, 'n');
  const phi = 1.618034, ico = []; for (const a of [-1, 1]) for (const b of [-phi, phi]) ico.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  const soccer = std({ ...sphereMap(256, d => { const s = ico.map(v => v.dot(d)).sort((a, b) => b - a), seam = Math.min(1, Math.abs(s[0] - .935) * 55, s[0] < .935 ? (s[0] - s[1]) * 32 : 1), c = s[0] > .935 ? [30, 28, 33] : [240, 234, 220], k = .45 + .55 * seam; return [c[0] * k, c[1] * k, c[2] * k, 60 + 150 * Math.sqrt(seam)]; }), bumpScale: 2.2, roughness: .38 });
  const basket = std({ ...sphereMap(256, (d, x, y) => { const l = Math.min(Math.abs(d.x), Math.abs(d.y), Math.abs(Math.abs(d.z) - .58 - d.y * d.y * .28)), k = Math.min(1, Math.max(0, (l - .016) * 60)), n = (Math.sin(x * 1.9) * Math.sin(y * 1.9 + (x & 1)) + 1) * 26 * k, t = .86 + n / 180; return [26 + 190 * k * t, 16 + 104 * k * t, 11 + 34 * k * t, 70 + 110 * k + n]; }), bumpScale: 2.4, roughness: .68 });
  // The lines, painted on the stone and scuffed by feet. One half is drawn and the other mirrors it.
  { const c = canvas(1024), g = c.getContext('2d'), wide = 6.5, deep = 9, k = 1024 / wide, q = 1024 / deep, cream = '#ecdcb4'; g.scale(k, q); g.fillStyle = '#8f2f1fd0'; g.fillRect(0, 0, 1.83, 5.8); g.strokeStyle = cream; g.lineWidth = .055;
    g.beginPath(); g.moveTo(1.83, 0); g.lineTo(1.83, 5.8); g.lineTo(-1, 5.8); g.moveTo(6.02, 0); g.lineTo(6.02, 1.68); g.arc(0, 1.68, 6.02, 0, PI / 2); g.moveTo(1.83, 5.8); g.arc(0, 5.8, 1.83, 0, PI / 2); g.moveTo(1.22, 1.68); g.arc(0, 1.68, 1.22, 0, PI / 2); g.stroke(); g.setLineDash([.32, .3]); g.beginPath(); g.arc(0, 5.8, 1.83, -PI / 2, 0); g.stroke(); g.setLineDash([]); g.fillStyle = cream; for (const z of [2.2, 3, 3.9, 4.8]) g.fillRect(1.86, z, .16, .055);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { const x = rnd() * wide, z = rnd() * deep, s = .02 + rnd() ** 3 * .34, worn = Math.exp(-((x - .4) ** 2 + (z - 5) ** 2) * .16); g.globalAlpha = .12 + rnd() * .3 + worn * .22; g.beginPath(); g.ellipse(x, z, s * (1 + rnd() * 2), s * .4, rnd() * 3, 0, 7); g.fill(); }
    const map = texture(c); map.wrapS = THREE.MirroredRepeatWrapping; map.repeat.set(2, 1); map.offset.set(-1, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(wide * 2, deep), std({ map, transparent: true, roughness: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -PI / 2; m.position.set(court.x, .008, court.n + deep / 2); m.receiveShadow = true; m.renderOrder = -1; inside.add(m); }
  // Two steps of stone to sit on along each side, and a rack for the balls
  const seats = [3.3, 2.2]; { const list = []; for (const s of [-1, 1]) for (const [d, y] of [[1.3, .21], [.65, .63]]) for (let z = court.s - .35, end = court.n + seats[s < 0 ? 0 : 1]; z > end + .1;) { const l = Math.min(1.1 + rnd() * .6, z - end); list.push(put(bevel(d - rnd() * .025, .42 - rnd() * .012, l - .012, .03), (s < 0 ? court.w : court.e) - s * d / 2, y, z - l / 2, 0, (rnd() - .5) * .008)); z -= l; } mesh(weld(list), M.stone).userData.feet = []; }
  const rack = { x: court.e - 2.4, z: court.n + .62, wide: 2, y: [.98, .46] }; // a shelf for each kind of ball: hoops above, football below
  mesh(weld([[-1, 1].flatMap(s => [-1, 1].map(d => put(bevel(.07, 1.3, .07, .012), rack.x + s * (rack.wide / 2 + .05), .65, rack.z + d * .2))), [-1, 1].map(s => put(bevel(.06, .06, .4, .012), rack.x + s * (rack.wide / 2 + .05), 1.27, rack.z)), rack.y.map(y => put(bevel(rack.wide + .1, .04, .4, .012), rack.x, y - .02, rack.z))]), dark); mesh(weld(rack.y.flatMap(y => [-1, 1].map(d => put(G(.016, rack.wide + .1, 8), rack.x, y + .06, rack.z + d * .19, 0, 0, PI / 2)))), M.bronze);
  { const map = mural(1000, 760, (g, w, h) => { const men = [...'𓀙𓀗𓀠']; men.forEach((c, i) => g.drawImage(glyph(c, [INK.red, INK.blue, INK.teal][i], INK.dark, 512), 90 + i * 270, 230 - (i === 1 ? 40 : 0), 330, 380)); g.fillStyle = '#c9772e'; g.strokeStyle = INK.dark; g.lineWidth = 6; g.beginPath(); g.arc(w / 2 + 4, 138, 46, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 42, 138); g.lineTo(w / 2 + 50, 138); g.moveTo(w / 2 + 4, 92); g.lineTo(w / 2 + 4, 184); g.stroke(); g.fillStyle = INK.dark; g.fillRect(90, 628, w - 180, 9); for (let i = 0; i < 16; i++) { g.fillStyle = [INK.red, INK.gold, INK.blue, INK.gold][i % 4]; g.fillRect(90 + i * 51.4, 648, 44, 40); } }, .22); decal(map, 3.6, 2.74, court.e - 2.4, 3.95, court.n + .02, 'n'); }
  for (const [x, z, s] of [[court.x - 1.85, court.n, 'n'], [court.x + 1.85, court.n, 'n'], [court.w, -91.4, 'w'], [court.e, -91.4, 'e'], [court.w, -85.6, 'w'], [court.e, -85.6, 'e']]) torch(x, 3.3, z, s, 1.1);

  // ---------- Quotes: a quiet hall, six bays, one low flame in each ----------
  const hall = walls('quotes'), slabs = [], sills = [], own = (lines, by, w, h) => ({ material: inscription(lines, by, w, h) });
  const BAYS = [[-37.45, hall.n, 'n', own(['Carpe diem'], 'Horace', 2.9, 1.3), 3.7, 1.66], [-41.95, hall.n, 'n', own(['What I cannot', 'create, I do not', ['understand.', .85]], 'Richard Feynman', 2.6, 1.9), 3.6, 2.63], [hall.w, -71.68, 'w', hilbert, 3.8, 2.05], [hall.w, -67.32, 'w', discipline, 3.8, 2.47], [-41.95, hall.s, 's', choices, 3.3, 2.9], [-37.45, hall.s, 's', wit, 3.6, 2.6]];
  for (const [x, z, side, q, w, h] of BAYS) {
    const turn = { n: 0, s: PI, w: PI / 2 }[side], g = group(x, 0, z, turn), at = (px, pz) => V(px, 0, pz).applyAxisAngle(Y, turn).add(g.position);
    // A recess between two half-round piers under a heavy lintel. The wall at the back is one great slab.
    slabs.push([put(bevel(3.98, 3.5, .1, .02), 0, 2.15, .03), put(bevel(4.42, .34, .3, .04), 0, 4.03, .13), put(bevel(4.3, .13, .24, .03), 0, 3.8, .1), put(bevel(4.42, .22, .42, .04), 0, .11, .19), put(bevel(4.2, .2, .3, .03), 0, .31, .13), [-1, 1].map(s => put(G(.11, 3.4, 16, .125), s * 2.09, 2.1, .05))].flat(3).map(p => put(p, x, 0, z, 0, turn)));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), q.material); m.position.set(0, 2.36, .085); m.receiveShadow = true; g.add(m);
    const f = at(side === 'n' ? -1.3 : side === 's' ? 1.3 : z < hall.z ? -1.25 : 1.25, .72); brazier(f.x, f.z, .42, inside, .7);
  }
  mesh(weld(slabs), M.stone);
  mesh(weld([put(bevel(2.6, .14, .6, .035), -40.4, .4, hall.z), [-1, 1].map(s => put(bevel(.36, .34, .46, .03), -40.4 + s * .9, .17, hall.z))]), M.stone);

  // ---------- Fun facts: six painted panels round a plain chamber ----------
  const den = walls('facts'), pw = 3.45, ph = pw * .75, frames = [];
  [[-6.25, den.n, 'n'], [-1.95, den.n, 'n'], [den.e, den.z - 2.14, 'e'], [den.e, den.z + 2.14, 'e'], [-1.95, den.s, 's'], [-6.25, den.s, 's']].forEach(([x, z, side], i) => {
    const map = factTablet(FACTS[i]), turn = { n: 0, s: PI, e: -PI / 2 }[side], [nx, nz] = { n: [0, 1], s: [0, -1], e: [-1, 0] }[side]; frames.push(put(moulding(pw, ph, PLAIN), x + nx * .01, 1.98, z + nz * .01, 0, turn));
    touch(decal(map, pw, ph, x + nx * .05, 1.98, z + nz * .05, side, undefined, lit(map, .26)), 'Fun fact', 'fact').userData.i = i;
  }); mesh(weld(frames), M.stone);
  mesh(weld([put(bevel(2.1, .2, 2.1, .035), -4.4, .1, den.z), put(bevel(1.6, .2, 1.6, .035), -4.4, .3, den.z)]), M.stone); brazier(-4.4, den.z, 1.02, inside, 1.2);
  for (const z of [den.n, den.s]) torch(-4.1, 3.05, z, z === den.n ? 'n' : 's', .8); torch(den.e, 3.05, den.z, 'e', .8); torch(den.w, 2.7, -73.4, 'w', .8);

  let hoopT = 0; const cells = { library: flag, court: hoop, music: discs[0] };
  return { RIM, r, GOAL, gw, gh, keeper, soccer, basket, snitch, wings, discs, net, polish, rack, seats, face, cats: [keeper],
    // Pulls a record or book out, putting back any other. Gives back what is out now, or null if it went back in.
    pull(id) { const p = pulls.find(p => p.thing.id === id), out = !p.out; for (const q of pulls) if (q.kind === p.kind) q.out = false; p.out = out; return out ? p.thing : null; },
    swish() { hoopT = 1; }, catch(x, y, k = 1) { punch.value.set(x - GOAL.x, y, 0, k); },
    // The nets, the banner, the candles and the records, whether or not the games have loaded. Rooms nobody can see hold still.
    frame(dt, time) {
      if (polish.envMap !== M.gold.envMap) { hoard.envMap = polish.envMap = M.gold.envMap; hoard.needsUpdate = polish.needsUpdate = true; } polish.envMapIntensity = M.gold.envMapIntensity * 2.1; hoard.envMapIntensity = M.gold.envMapIntensity * 1.6;
      const games = shown(cells.court); if (!calm && (games || shown(cells.library))) now.value = time;
      if (games) { hoopT *= 1 - damp(2.4, dt); flick.value = calm || hoopT < .01 ? 0 : hoopT; punch.value.z += dt; if (calm) punch.value.w = 0; }
      for (const p of pulls) { if (!shown(cells[p.kind])) p.out = false; const goal = p.out ? 1 : 0; if (p.t !== goal) p.at(p.t = calm ? goal : p.t < goal ? Math.min(1, p.t + dt / 1.1) : Math.max(0, p.t - dt / .8)); }
      if (!calm && shown(cells.music)) for (const d of discs) d.rotation.z = -time * .5;
    } };
}

const tint = new THREE.Color();
// Paints a ball from the direction each point faces. `f` gives red, green, blue and height.
function sphereMap(n, f) {
  const make = () => { const c = canvas(n * 2, n), g = c.getContext('2d'); return [c, g, g.createImageData(n * 2, n)]; }, [c, g, im] = make(), [b, h, hi] = make(), d = V(0, 0, 0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) { const a = x / n * Math.PI, e = y / n * Math.PI; d.set(-Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)); const q = f(d, x, y), i = (y * n * 2 + x) * 4; for (let k = 0; k < 3; k++) { im.data[i + k] = q[k]; hi.data[i + k] = q[3]; } im.data[i + 3] = hi.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(hi, 0, 0); return { map: texture(c, { repeat: false }), bumpMap: texture(b, { repeat: false, color: false }) };
}

