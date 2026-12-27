// The treasury: math, music and book walls.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, glyph, sign, rnd, pick, INK } from './textures.js';
import { ALBUMS, BOOKS } from './art.js';
import { euler, gasket } from './quotes.js';
import { bevel, put, weld, moulding, patch, hang, calm } from './shapes.js';
import { damp } from './effects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o }), unseen = () => new THREE.MeshBasicMaterial({ visible: false });
const lit = (map, k = .3) => ({ map, transparent: false, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k });
const NORTH = -48.98, SOUTH = -34.62, WEST = -27.98; // the treasury's walls

export function buildDen({ T, M, inside, mesh, box, decal, touch, torch, cat, torches, brazier, quote, carve }) {
  const load = url => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const caption = (t, w, x, y, z, side) => decal(sign(t, { w: 900, h: 150, size: 88, bg: '#2a1709' }), w, w / 6, x, y, z, side, undefined, { transparent: false });
  // Gold that has been polished: the same metal as everywhere else, smoother and brighter. It borrows the reflections once they exist.
  const polish = M.gold.clone(); polish.roughness = .62; polish.color.setRGB(1.2, 1.14, 1.05);
  const now = { value: 0 }, G = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);
  // A picture in a gold frame on the west wall
  const framed = (map, w, h, x, y, z, label, act) => { const f = mesh(moulding(w, h), M.gold, x, y, z); f.rotation.y = Math.PI / 2; const o = decal(map, w, h, x + .02, y, z, 'w', undefined, lit(map)); touch(o, label, act).userData.of = [o, f]; return o; };

  // ---------- Math: trophies under two carved figures, with a goal on one side and a hoop on the other ----------
  quote(['We must know. We will know.'], 'David Hilbert', 9.4, 1.22, -17, 4.93, NORTH - .005, 'n');
  // A cup turned on a lathe: a stepped foot, a knop on the stem, two engraved bands round the bowl and a rolled lip
  const bowl = t => .055 + .225 * Math.sin(Math.min(1, t) * 1.35) ** .8, turned = [[0, 0], [.19, 0], [.2, .012], [.2, .035], [.17, .05], [.16, .07], [.08, .1], [.05, .135], [.042, .17], [.06, .185], [.075, .205], [.06, .225], [.042, .24], [.05, .275]];
  for (let i = 0; i <= 30; i++) { const t = i / 30, band = (t > .34 && t < .4) || (t > .6 && t < .66) ? .012 : (t > .4 && t < .42) || (t > .58 && t < .6) || t > .66 && t < .68 ? -.004 : 0; turned.push([bowl(t) + band, .28 + t * .38]); }
  turned.push([.295, .665], [.3, .675], [.295, .688], [.28, .688], [.262, .67], [.25, .56], [.2, .43], [.1, .34], [0, .32]);
  const grip = new THREE.CatmullRomCurve3([V(.2, .38, 0), V(.29, .37, 0), V(.38, .45, 0), V(.4, .56, 0), V(.34, .64, 0), V(.29, .6, 0), V(.31, .555, 0)]);
  const cup = (fine = 40) => weld([put(new THREE.LatheGeometry(turned.filter((_, i) => fine > 20 || i < 14 || i > 43 || i % 3 === 0).map(p => new THREE.Vector2(...p)), fine), 0, .1), [0, Math.PI].map(a => put(new THREE.TubeGeometry(grip, 26, .019, 8), 0, .1, 0, 0, a)), [0, Math.PI].map(a => put(new THREE.SphereGeometry(.028, 12, 10), Math.cos(a) * .31, .655, 0)), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283; return put(new THREE.SphereGeometry(.013, 8, 6), Math.cos(a) * .262, .575, Math.sin(a) * .262); })]);
  for (const [x, art, big, small, n, id] of [[-19.7, euler, 'USAMO', 'Bronze medalist', 1, 'usamo'], [-14.3, gasket, 'AIME', 'Qualified three times', 3, 'aime']]) {
    const w = 2.5, g = new THREE.Group(); g.position.set(x, 0, NORTH + 1.1); inside.add(g);
    mesh(weld([put(bevel(w + .3, .12, 1.2, .02), 0, .06), put(bevel(w + .18, .09, 1.08, .025), 0, .165)]), M.stone, 0, 0, 0, g); mesh(bevel(w, .74, .9, .02), M.lapis, 0, .57, 0, g);
    const cups = new THREE.Group(), at = i => [(i - (n - 1) / 2) * .8, 1.03, .02], k = n > 1 ? 1.1 : 1.35; g.add(cups);
    const trim = [put(bevel(w + .1, .05, 1, .018), 0, 1), put(bevel(w + .05, .03, .95, .01), 0, .955), put(bevel(w + .05, .035, .95, .012), 0, .225), put(moulding(2.12, .6, [[.05, 0], [.05, .02], [.03, .032], [.01, .02], [0, .004]]), 0, .585, .45)];
    mesh(weld(trim), M.gold, 0, 0, 0, g); mesh(weld(Array.from({ length: n }, (_, i) => put(cup(), ...at(i), 0, .5, 0, k))), polish, 0, 0, 0, cups); mesh(weld(Array.from({ length: n }, (_, i) => put(bevel(.4, .1, .4, .02), at(i)[0], 1.03 + .05 * k, .02, 0, 0, 0, k))), M.basalt, 0, 0, 0, cups);
    const plaque = sign(big, { w: 1000, h: 280, size: 150, color: '#ffd98a', sub: small }); decal(plaque, 2.1, .588, 0, .585, .456, 0, g, { emissive: 0xffffff, emissiveMap: plaque, emissiveIntensity: .7 });
    carve(art(2.5), 2.5, 2.5, x, 3, NORTH - .005, 'n');
    const h = mesh(new THREE.BoxGeometry(w + .2, 4.3, 1.1), unseen(), 0, 2.15, 0, g); h.castShadow = false; touch(h, big, id).userData.of = [cups];
  }
  const RIM = V(-10.3, 3.05, -48.03), r = .34;
  const board = (() => { const c = canvas(720, 440), g = c.getContext('2d'); g.fillStyle = INK.cream; g.fillRect(0, 0, 720, 440); g.lineWidth = 20; g.strokeStyle = INK.red; g.strokeRect(14, 14, 692, 412); g.lineWidth = 12; g.strokeStyle = INK.blue; g.strokeRect(255, 190, 210, 160); g.drawImage(glyph('𓂀', INK.teal), 300, 45, 120, 120); return texture(c, { repeat: false }); })();
  const hoop = new THREE.Group(); inside.add(hoop); decal(board, 1.86, 1.12, RIM.x, 3.62, -48.495, 'n', hoop, { transparent: false, roughness: .55, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: .12 });
  mesh(weld([put(bevel(1.9, 1.16, .06, .015), RIM.x, 3.62, -48.54), put(moulding(1.84, 1.1, [[.06, -.05], [.06, .02], [.045, .035], [.015, .035], [0, .02], [0, 0]]), RIM.x, 3.62, -48.5), [-1, 1].flatMap(s => [put(G(.028, .56, 10), RIM.x + s * .5, 3.85, -48.76, 1.3), put(G(.028, .5, 10), RIM.x + s * .5, 3.42, -48.76, 1.57), put(bevel(.16, .7, .04, .012), RIM.x + s * .5, 3.65, -48.96)]), put(bevel(.24, .17, .035, .01), RIM.x, RIM.y + .03, -48.47), put(bevel(.15, .03, .14, .008), RIM.x, RIM.y, -48.41)]), M.bronze, 0, 0, 0, hoop);
  mesh(weld([put(new THREE.TorusGeometry(r, .021, 12, 48), 0, 0, 0, Math.PI / 2), Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return put(new THREE.TorusGeometry(.018, .005, 5, 10), Math.cos(a) * r, -.026, Math.sin(a) * r, 0, -a); })]), std({ color: 0xe04a18, roughness: .32, metalness: .35 }), RIM.x, RIM.y, RIM.z, hoop);
  // Both nets are real cord with holes in it. The hoop's flicks as a ball drops through; the goal's catches the shot.
  const cord = (rx, ry, d) => { const c = canvas(64), g = c.getContext('2d'); g.strokeStyle = '#efe3c8'; g.lineWidth = d ? 7 : 6; g.beginPath(); if (d) { g.moveTo(-8, -8); g.lineTo(72, 72); g.moveTo(72, -8); g.lineTo(-8, 72); } else { g.moveTo(32, -2); g.lineTo(32, 66); g.moveTo(-2, 32); g.lineTo(66, 32); } g.stroke(); const t = texture(c); t.repeat.set(rx, ry); return t; };
  const flick = { value: 0 }, netG = new THREE.CylinderGeometry(r, r * .58, .46, 28, 10, true).translate(0, -.02, 0);
  const net = mesh(netG, patch(std({ map: cord(12, 4, 1), transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .9 }), 'hoopnet', { flick }, { head: 'uniform float flick;\n', vert: 'float at=uv.y-flick;transformed.xz*=1.-.14*sin(uv.y*3.1)+exp(-at*at*16.)*flick*.42;transformed.y+=(1.-uv.y)*sin(flick*11.)*flick*.17;' }), RIM.x, RIM.y - .23, RIM.z, hoop); net.castShadow = false;
  const zone = (w, h, d, x, y, z, label, act) => { const m = mesh(new THREE.BoxGeometry(w, h, d), unseen(), x, y, z); m.castShadow = false; return touch(m, label, act); };
  zone(2.1, 2, .7, RIM.x, 3.5, -48.3, 'Shoot a hoop', 'hoop').userData.of = [hoop];
  const GOAL = V(-24.8, 0, -47.9), gw = 3.6, gh = 2.1, white = std({ color: 0xf2e6cc });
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
  quote([['The price of', .72], 'discipline is always', ['less than the', .72], 'pain of regret'], 'Nido R. Qubein', 4.3, 2.8, GOAL.x, 3.95, NORTH - .005, 'n');
  const phi = 1.618034, ico = []; for (const a of [-1, 1]) for (const b of [-phi, phi]) ico.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  const soccer = std({ ...sphereMap(256, d => { const s = ico.map(v => v.dot(d)).sort((a, b) => b - a), seam = Math.min(1, Math.abs(s[0] - .935) * 55, s[0] < .935 ? (s[0] - s[1]) * 32 : 1), c = s[0] > .935 ? [30, 28, 33] : [240, 234, 220], k = .45 + .55 * seam; return [c[0] * k, c[1] * k, c[2] * k, 60 + 150 * Math.sqrt(seam)]; }), bumpScale: 2.2, roughness: .38 });
  const basket = std({ ...sphereMap(256, (d, x, y) => { const l = Math.min(Math.abs(d.x), Math.abs(d.y), Math.abs(Math.abs(d.z) - .58 - d.y * d.y * .28)), k = Math.min(1, Math.max(0, (l - .016) * 60)), n = (Math.sin(x * 1.9) * Math.sin(y * 1.9 + (x & 1)) + 1) * 26 * k, t = .86 + n / 180; return [26 + 190 * k * t, 16 + 104 * k * t, 11 + 34 * k * t, 70 + 110 * k + n]; }), bumpScale: 2.4, roughness: .68 });

  // ---------- Music: four albums, each with its record ----------
  const discMap = (() => { const c = canvas(512), g = c.getContext('2d'), q = g.createConicGradient(0, 256, 256); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 2 ? '#ffd873' : '#b77a1c'); g.fillStyle = q; g.beginPath(); g.arc(256, 256, 252, 0, 7); g.fill(); g.strokeStyle = '#8d5c1466'; g.lineWidth = 1.5; for (let i = 96; i < 248; i += 4) { g.beginPath(); g.arc(256, 256, i, 0, 7); g.stroke(); } g.fillStyle = INK.red; g.beginPath(); g.arc(256, 256, 80, 0, 7); g.fill(); g.fillStyle = INK.gold; g.fillRect(250, 186, 12, 40); g.fillStyle = '#20140c'; g.beginPath(); g.arc(256, 256, 12, 0, 7); g.fill(); return texture(c, { repeat: false }); })();
  // Light smears along the grooves of a record, so the shine stays put while the disc turns under it
  const grooves = m => { m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vW,vC;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vC=modelMatrix[3].xyz;');
    s.fragmentShader = 'varying vec3 vW,vC;float streak(vec3 l,vec3 v,vec3 t){float d=dot(t,normalize(normalize(l-vW)+v));return pow(max(0.,1.-d*d),70.);}\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 arm=vW-vC;float R=length(arm);vec3 run=normalize(cross(vec3(1.,0.,0.),arm)),look=normalize(cameraPosition-vW);float ring=.86+.14*sin(R*R*210.);
      totalEmissiveRadiance+=vec3(1.,.66,.26)*(streak(vC+vec3(1.3,1.5,1.9),look,run)*1.1+streak(vC+vec3(1.6,1.2,-2.1),look,run)*.8)*ring*smoothstep(.33,.36,R)*smoothstep(.99,.96,R);`); }; m.customProgramCacheKey = () => 'rooms-record'; };
  const discs = ALBUMS.map((A, i) => {
    const z = -41.8 + (1.5 - i) * 3.4;
    const d = decal(discMap, 2, 2, WEST + .05, 3.3, z - .72, 'w', undefined, { roughness: .36, metalness: .75, emissive: 0xffffff, emissiveMap: discMap, emissiveIntensity: .13 }); grooves(d.material);
    framed(load(A.img), 2.1, 2.1, WEST + .08, 3.3, z + .28, A.title.replace('\n', ' '), A.id);
    const c = canvas(1000, 420), g = c.getContext('2d'); g.fillStyle = '#2a1709'; g.fillRect(0, 0, 1000, 420); g.strokeStyle = INK.gold; g.lineWidth = 10; g.strokeRect(16, 16, 968, 388); g.textAlign = 'center'; g.fillStyle = '#ffd98a'; g.font = '104px Bevan'; g.fillText(A.artist, 500, 150, 920); g.fillStyle = '#fff1d2'; g.font = '600 66px Zilla'; A.title.split('\n').forEach((l, k, a) => g.fillText(l, 500, (a.length > 1 ? 246 : 284) + k * 80, 920));
    decal(texture(c, { repeat: false }), 2.9, 1.22, WEST, 1.35, z, 'w', undefined, { transparent: false });
    return d;
  });

  // ---------- Books: a long shelf with four covers facing out ----------
  const cx = -19, wide = 11.4, dark = M.wood.clone(); dark.color.set(0xf2cf98); // the same planks, oiled
  mesh(bevel(wide, 3.6, .06, .01), Object.assign(M.wood.clone(), { color: new THREE.Color(0xa88660) }), cx, 2.05, SOUTH - .02);
  const planksOf = [put(bevel(wide + .3, .2, .84, .03), cx, .28, SOUTH - .42), put(bevel(wide + .16, .16, .74, .03), cx, .1, SOUTH - .37), put(bevel(wide, .1, .64, .016), cx, 1.45, SOUTH - .33), put(bevel(wide, .1, .66, .016), cx, 3.85, SOUTH - .34), put(bevel(wide + .36, .09, .86, .025), cx, 4.03, SOUTH - .43), put(bevel(wide + .2, .1, .76, .03), cx, 3.94, SOUTH - .38), [-1, 1].flatMap(s => [put(bevel(.22, 3.6, .72, .025), cx + s * wide / 2, 2.12, SOUTH - .36), put(bevel(.1, 3.1, .06, .02), cx + s * wide / 2, 2.12, SOUTH - .74)])];
  mesh(weld(planksOf), dark, 0, 0, 0); mesh(weld([1.45, 3.94].map(y => put(bevel(wide - .24, .022, .02, .006), cx, y, SOUTH - .665 - (y > 2 ? .1 : 0))).concat([-1, 1].flatMap(s => [.52, 3.72].map(y => put(new THREE.SphereGeometry(.045, 14, 10), cx + s * wide / 2, y, SOUTH - .77))))), M.gold, 0, 0, 0);
  // Leather spines, rounded, some banded with gold, and every so often one that leans on its neighbour
  const spines = [], colors = [0x7a1f1a, 0x2e5a3a, 0x1b3a78, 0x8a5a1c, 0x4a2a5e, 0x1f4f55, 0xc9a75a, 0x5a2d18].map(c => new THREE.Color(c));
  const row = (x0, x1, y, h) => { for (let x = x0, n = 0; x < x1 - .1; n++) { const w = .09 + rnd() * .1, t = h * (.74 + rnd() * .26), lean = n > 1 && rnd() < .1 && x + w + t * .13 < x1 ? .12 : 0; spines.push([x + w / 2 + (lean ? t * .06 + .01 : 0), y + t / 2 + (lean ? w * .05 : 0), w * .95, t, lean, rnd() * .05]); x += w + (lean ? t * .12 + .015 : 0); } };
  row(cx - 5.5, cx + 5.5, .38, 1); for (let i = 0; i < 5; i++) row(cx - 5.5 + i * 2.24 + (i ? .05 : 0), cx - 5.5 + i * 2.24 + (i === 4 ? 2 : .42), 1.5, 1.9);
  const bookG = new THREE.BoxGeometry(1, 1, .4, 6, 1, 1), bp = bookG.attributes.position; for (let i = 0; i < bp.count; i++) if (bp.getZ(i) < 0) bp.setZ(i, -.17 - .055 * Math.sqrt(Math.max(0, 1 - (bp.getX(i) * 2) ** 2))); bookG.computeVertexNormals();
  const leather = std({ roughness: .62, normalMap: T.plain.normalMap, normalScale: new THREE.Vector2(.5, .5) }); leather.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vB;varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=vec3(position.x,(position.y+.5)*length(instanceMatrix[1].xyz),position.z);vS=fract(instanceMatrix[3].x*13.7);').replace('#include <uv_vertex>', '#include <uv_vertex>\nvNormalMapUv=vec2(position.x*length(instanceMatrix[0].xyz)+instanceMatrix[3].x,position.y*length(instanceMatrix[1].xyz))*3.;');
    s.fragmentShader = 'varying vec3 vB;varying float vS;float gilt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float face=step(vB.z,-.165),y=vB.y,a=abs(y-.16),b=abs(y-.52-vS*.2),c=abs(y-.2);gilt=(step(a,.011)+step(c,.005)+step(b,.01)+step(abs(y-.62-vS*.2),.005))*step(.42,vS);
      gilt+=step(.68,vS)*step(abs(vB.x),.24)*step(abs(y-.36-vS*.06),.05)*step(.35,fract(y*34.))*.8;gilt=clamp(gilt,0.,1.)*face;
      float rib=smoothstep(.022,.0,min(abs(y-.28),min(abs(y-.44),abs(y-.8))))*face;diffuseColor.rgb*=(.62+.5*sqrt(max(0.,1.-4.*vB.x*vB.x)))*(1.+rib*.45)*(1.15+vS*.35);
      if(vB.z>-.16&&abs(vB.x)<.46)diffuseColor.rgb=vec3(.62,.5,.33);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.24),gilt);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,gilt);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gilt;');
  }; leather.customProgramCacheKey = () => 'rooms-books';
  const shelf = new THREE.InstancedMesh(bookG, leather, spines.length), o = new THREE.Object3D();
  spines.forEach(([x, y, w, h, lean, deep], i) => { o.position.set(x, y, SOUTH - .3 + deep); o.rotation.z = lean; o.scale.set(w, h, 1); o.updateMatrix(); shelf.setMatrixAt(i, o.matrix); shelf.setColorAt(i, pick(colors)); }); shelf.receiveShadow = shelf.castShadow = true; inside.add(shelf); o.rotation.z = 0;
  const pages = std({ color: 0xe6d3a4, roughness: .9 }), binding = [0x5a1a16, 0x9c1f16, 0x1c1714, 0x39597c]; // four real books standing face out
  BOOKS.forEach((B, i) => { const x = cx + 3.36 - i * 2.24, h = 2.2, w = h * B.wide, m = load(B.img), g = new THREE.Group(); g.position.set(x, 2.63, SOUTH - .5); inside.add(g); mesh(bevel(w - .03, h - .05, .12, .01), pages, 0, 0, 0, g); const c = std({ color: binding[i], roughness: .6 });
    mesh(weld([put(bevel(w + .05, h + .05, .024, .01), 0, 0, -.07), put(bevel(w + .05, h + .05, .024, .01), 0, 0, .07), put(bevel(.03, h + .05, .15, .012), w / 2 + .012, 0, 0)]), c, 0, 0, 0, g); const cover = decal(m, w, h, 0, 0, -.084, 's', g, lit(m, .42)); touch(cover, B.title, B.id).userData.of = [g]; });
  const banner = (() => { const c = canvas(600, 1000), g = c.getContext('2d'); g.fillStyle = '#1b3a78'; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 0); g.lineTo(600, 840); g.lineTo(300, 1000); g.lineTo(0, 840); g.fill(); g.strokeStyle = '#b07a3c'; g.lineWidth = 22; g.beginPath(); g.moveTo(26, 20); g.lineTo(574, 20); g.lineTo(574, 824); g.lineTo(300, 970); g.lineTo(26, 824); g.closePath(); g.stroke(); g.drawImage(glyph('𓅃', '#c08a4a', '#0c1c40', 512), 75, 210, 450, 500); g.fillStyle = '#e2b77a'; g.textAlign = 'center'; g.font = '78px Bevan'; g.fillText('Ravenclaw', 300, 140); return texture(c, { repeat: false }); })();
  const flag = decal(banner, 2.3, 3.83, -26.4, 3, SOUTH - .06, 's', undefined, { emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: .2, side: THREE.DoubleSide, roughness: .95, polygonOffset: false, alphaTest: .5 }); flag.geometry = new THREE.PlaneGeometry(2.3, 3.83, 18, 24); hang(flag.material, now, .055); flag.castShadow = true; touch(flag, 'Whose house is this?', 'house');
  mesh(weld([put(G(.04, 2.6, 14), 0, 0, 0, 0, 0, Math.PI / 2), [-1, 1].flatMap(s => [put(new THREE.SphereGeometry(.075, 18, 14), s * 1.34), put(new THREE.ConeGeometry(.045, .16, 14), s * 1.46, 0, 0, 0, 0, -s * Math.PI / 2), put(new THREE.TorusGeometry(.055, .014, 8, 20), s * 1.17, 0, 0, 0, Math.PI / 2)])]), M.gold, -26.4, 4.93, SOUTH - .09);
  quote(['Wit beyond measure', 'is man’s greatest treasure'], 'Ravenclaw', 9.4, 1.5, cx, 4.87, SOUTH + .005, 's');
  quote(['It is our choices,', ['Harry, that show', .9], 'what we truly are,', ['far more than', .72], ['our abilities.', .8]], 'Albus Dumbledore', 4.1, 3.6, -10.45, 3.5, SOUTH + .005, 's');

  // Candles in the air over the books, and a golden ball with wings that will not hold still
  const bob = 'uniform float t;vec3 bob(vec3 p){return vec3(sin(t*.31+p.z*4.)*.03,sin(t*.8+p.x*3.1+p.z)*.055+sin(t*.47+p.z*5.)*.035,cos(t*.27+p.x*4.)*.03);}\n', many = 26;
  const wax = patch(std({ color: 0xf3e2bc, roughness: .5 }), 'candle', { t: now }, { head: 'varying float vUp;\n', vhead: bob, vert: 'vUp=position.y;transformed+=bob(instanceMatrix[3].xyz);', frag: 'totalEmissiveRadiance+=vec3(1.,.4,.1)*(.06+1.1*pow(smoothstep(-.12,.17,vUp),2.));' }); // the wax glows where the flame shines into it
  const stick = weld([put(G(.034, .32, 12, .037)), put(G(.041, .02, 12, .037), 0, .152), Array.from({ length: 4 }, (_, i) => put(new THREE.CapsuleGeometry(.009, .05 + i * .02, 3, 6), Math.cos(i * 1.9) * .035, .11 - i * .012, Math.sin(i * 1.9) * .035)), put(G(.004, .04, 5), 0, .175)]);
  const candle = new THREE.InstancedMesh(stick, wax, many), flameG = new THREE.PlaneGeometry(.62, .62); o.scale.set(1, 1, 1);
  const flame = new THREE.InstancedMesh(flameG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: now }, vertexShader: bob + 'varying vec2 u;varying float s;void main(){u=uv*2.-1.;vec3 c=instanceMatrix[3].xyz;s=fract(c.x*7.3)*20.;c+=bob(c)+vec3(0.,.245,0.);vec4 q=viewMatrix*modelMatrix*vec4(c,1.);q.xy+=position.xy;gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float t;varying vec2 u;varying float s;void main(){vec2 p=u*vec2(5.6,2.8);p.x+=sin(t*5.+s)*.09*(p.y+.6)+sin(t*13.+s*2.)*.03*(p.y+.6);float y=clamp((p.y+.55)/(1.05+sin(t*9.+s)*.05),0.,1.),w=.3*sin(pow(y,.55)*3.1416)+.001,b=smoothstep(1.,.25,abs(p.x)/w)*step(-.55,p.y)*step(y,.999);gl_FragColor=vec4(mix(vec3(1.4,.55,.4),vec3(5.,2.9,1.),smoothstep(.0,.3,y))*b+vec3(1.,.46,.14)*(exp(-dot(u,u)*7.)*.26)*smoothstep(1.,.6,length(u)),1.);${OUT}}` }), many);
  for (let i = 0; i < many; i++) { o.position.set(i % 2 ? -27 + rnd() * 5.5 : -15.4 + rnd() * 6, 4.7 + rnd() * 1.6, -40.5 + rnd() * 4.4); o.updateMatrix(); candle.setMatrixAt(i, o.matrix); flame.setMatrixAt(i, o.matrix); } candle.castShadow = false; inside.add(candle, flame);
  const snitch = new THREE.Group(); snitch.visible = false; inside.add(snitch); mesh(weld([new THREE.SphereGeometry(.12, 28, 20), [0, .7, -.7].map(a => put(new THREE.TorusGeometry(.1205 * Math.cos(a), .0045, 6, 40), 0, Math.sin(a) * .1205, 0, Math.PI / 2)), [0, 1.05, 2.1].map(a => put(new THREE.TorusGeometry(.1205, .0035, 6, 40), 0, 0, 0, 0, a)), [-1, 1].map(s => put(G(.03, .03, 14, .022), s * .118, .02, 0, 0, 0, -s * Math.PI / 2))]), polish, 0, 0, 0, snitch);
  // Each wing is a fan of long feathers
  const feather = l => new THREE.CapsuleGeometry(.022, l, 3, 8).scale(1, 1, .12).rotateZ(-Math.PI / 2).translate(l / 2, 0, 0), wingM = std({ color: 0xffdf9a, metalness: .75, roughness: .32, emissive: 0x6b4a18, emissiveIntensity: .7, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .1, .03, 0); const w = mesh(weld(Array.from({ length: 6 }, (_, i) => put(feather(.44 - i * .052), 0, .012 - i * .012, -i * .004, 0, 0, .42 - i * .17))), wingM, 0, 0, 0, p); w.rotation.y = s < 0 ? Math.PI : 0; w.castShadow = false; snitch.add(p); return p; });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(.42), unseen()); snitch.add(sh); touch(sh, 'Catch it', 'snitch').userData.of = [snitch];

  // Treasure heaped in the corners, out of everyone's way
  const HEAPS = [[-27.35, -48.4, .62], [-8.62, -48.4, .55], [-17, -48.45, .5], [-8.6, -35.15, .5], [-22.35, -48.6, .36]], heapAt = (d, R) => R * .62 * Math.max(0, 1 - (d / R) ** 1.4), coins = [], loot = [];
  for (const [x, z, R] of HEAPS) {
    const dome = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(Math.max(1e-3, i / 8 * R), heapAt(i / 8 * R, R))).reverse(), 26); loot.push(put(dome, x, -.015, z));
    for (let i = 0; i < 150 * R; i++) { const d = R * 1.32 * Math.sqrt(rnd()), a = rnd() * 6.283, on = d < R; coins.push([x + Math.cos(a) * d, heapAt(d, R) + .008 + rnd() * .015, z + Math.sin(a) * d, on ? .5 : .06, a]); }
    loot.push(put(cup(16), x + R * .1, heapAt(R * .2, R) - .06, z + R * .05, .35 - rnd() * .5, rnd() * 6, .5, .62)); if (R > .45) loot.push(put(new THREE.SphereGeometry(.09, 18, 14), x - R * .5, heapAt(R * .6, R) + .05, z + R * .45), put(new THREE.TorusGeometry(.13, .02, 10, 30), x + R * .55, heapAt(R * .62, R) + .04, z + R * .4, 1.25, 0, .3));
  }
  mesh(weld(loot), polish, 0, 0, 0); const coin = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, .005], [.045, .005], [.048, .0085], [.055, .006], [.055, -.005], [0, -.005]].reverse().map(p => new THREE.Vector2(...p)), 10), polish, coins.length);
  coins.forEach(([x, y, z, tilt, a], i) => { o.position.set(Math.max(WEST + .06, x), Math.max(.008, y), Math.min(SOUTH - .06, Math.max(NORTH + .06, z))); o.rotation.set((rnd() - .5) * tilt * 2 + Math.sin(a) * tilt, rnd() * 6, (rnd() - .5) * tilt * 2 - Math.cos(a) * tilt); o.updateMatrix(); coin.setMatrixAt(i, o.matrix); }); coin.receiveShadow = true; inside.add(coin);
  const gem = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.055, 0), std({ roughness: .06, metalness: .1, flatShading: true, emissive: 0x181818 }), 30), hues = [0xd81f2a, 0x1f63e0, 0x14a878, 0x8a2fd0].map(c => new THREE.Color(c));
  for (let i = 0; i < 30; i++) { const [x, z, R] = HEAPS[i % 5], d = R * 1.1 * rnd(), a = rnd() * 6.283; o.position.set(Math.max(WEST + .06, x + Math.cos(a) * d), heapAt(d, R) + .035, Math.min(SOUTH - .06, Math.max(NORTH + .06, z + Math.sin(a) * d))); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.setScalar(.7 + rnd() * .7); o.updateMatrix(); gem.setMatrixAt(i, o.matrix); gem.setColorAt(i, hues[i % 4]); } inside.add(gem);

  // Flames between the pictures
  for (const x of [-22.1, -17, -12]) torch(x, 2.7, NORTH - .02, 'n', .8); for (const z of [-48.2, -35.4]) torch(WEST - .02, 4.6, z, 'w', .8);
  for (const z of [-40.1, -43.5]) torch(WEST - .02, 4.75, z, 'w', .6); for (const x of [-13.4, -24.8]) brazier(x, -36.6, .95, inside, 1.3); brazier(-8.9, -45.5);
  let hoopT = 0;
  return { RIM, r, GOAL, gw, gh, keeper, soccer, basket, snitch, wings, discs, net, polish, cats: [keeper],
    swish() { hoopT = 1; }, catch(x, y, k = 1) { punch.value.set(x - GOAL.x, y, 0, k); },
    // The nets, the banner, the candles and the records, whether or not the games have loaded
    frame(dt, time) { if (polish.envMap !== M.gold.envMap) { polish.envMap = M.gold.envMap; polish.needsUpdate = true; } polish.envMapIntensity = M.gold.envMapIntensity * 2.1; if (!calm) now.value = time; hoopT *= 1 - damp(2.4, dt); flick.value = calm || hoopT < .01 ? 0 : hoopT; punch.value.z += dt; if (calm) punch.value.w = 0; if (!calm) discs.forEach(d => { d.rotation.z = -time * .5; }); } };
}

// Paints a ball from the direction each point faces. `f` gives red, green, blue and height.
function sphereMap(n, f) {
  const make = () => { const c = canvas(n * 2, n), g = c.getContext('2d'); return [c, g, g.createImageData(n * 2, n)]; }, [c, g, im] = make(), [b, h, hi] = make(), d = V(0, 0, 0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) { const a = x / n * Math.PI, e = y / n * Math.PI; d.set(-Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)); const q = f(d, x, y), i = (y * n * 2 + x) * 4; for (let k = 0; k < 3; k++) { im.data[i + k] = q[k]; hi.data[i + k] = q[3]; } im.data[i + 3] = hi.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); h.putImageData(hi, 0, 0); return { map: texture(c, { repeat: false }), bumpMap: texture(b, { repeat: false, color: false }) };
}
