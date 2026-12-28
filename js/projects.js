// The project hall. Turn left for the physics engine, right for WikiPulse, or go straight on for Flyover.
// Each has its own door, and a tunnel that leads down or up to its room.
import * as THREE from '../lib/three.module.min.js';
import { sign, mural, glyph, canvas, texture, rnd, pick, INK, fbm } from './textures.js';
import { plane } from './flyover.js';
import { findPoster } from './find.js';
import { bevel, put, weld, patch, calm } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', HALF = Math.PI / 2;
const NORTH = -31.5, SOUTH = -18.5, EAST = 33;

export function buildProjects({ T, M, inside, mesh, box, decal, touch, cat, poster }) {
  const readable = map => ({ transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .38 }); // lettering has to read where no torch reaches
  const plinth = (x, z, name, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; inside.add(g);
    mesh(weld([put(bevel(1.6, .11, 1.6, .02), 0, .055), put(bevel(1.44, .07, 1.44, .022), 0, .14), put(bevel(1.22, .56, 1.22, .018), 0, .44), put(bevel(1.38, .07, 1.38, .022), 0, .725)]), M.stone, 0, 0, 0, g); mesh(weld([put(bevel(1.26, .025, 1.26, .008), 0, .2), put(bevel(1.26, .025, 1.26, .008), 0, .68)]), M.gold, 0, 0, 0, g);
    const plate = sign(name, { w: 900, h: 220, size: 100, bg: '#173f86' }); decal(plate, 1.18, .29, 0, .44, .618, 0, g, readable(plate)); return g;
  };
  const zone = (g, label, act, i, h = 2.4) => { const m = mesh(new THREE.BoxGeometry(1.6, h, 1.6), new THREE.MeshBasicMaterial({ visible: false }), 0, h / 2, 0, g); m.castShadow = false; Object.assign(touch(m, label, act).userData, { i, of: [g] }); };
  const head = (t, sub, x, z, side, w = 4.4, y = 1.7) => { const s = sign(t, { w: 1100, h: 280, size: 112, sub, bg: '#2a1709' }); return decal(s, w, w * .2545, x, y, z, side, undefined, readable(s)); };
  const wall = (z, side, x, img, ratio, name, sub, scroll, demo) => {
    poster(img, 4.4, 4.4 / ratio, x, 3.95, z, side, `Read about ${name === 'WikiPulse' ? name : 'the ' + name.toLowerCase()}`, scroll); head(name, sub, x, z + (side === 'n' ? .03 : -.03), side);
    const p = plinth(25, z + (side === 'n' ? 1.5 : -1.5), 'Step inside', side === 'n' ? 0 : Math.PI); zone(p, 'Into the tunnel', 'enter', { physics: 'n0', wikipulse: 's0' }[demo]); return p;
  };

  // Left: a small pyramid with a stone going round it
  const a = wall(NORTH, 'n', 21.6, 'img/sandbox.jpg', 1400 / 836, 'Physics engine', '3D rigid bodies, from scratch in C++23', 'physics-engine', 'physics');
  const cubes = { gold: [], red: [] }; for (const [x, y] of [[-.34, 0], [0, 0], [.34, 0], [-.17, 1], [.17, 1], [0, 2]]) for (const z of y === 0 ? [-.17, .17] : [0]) cubes[y % 2 ? 'gold' : 'red'].push(put(bevel(.32, .32, .32, .018), x, .92 + y * .325, z, 0, (rnd() - .5) * .1)); for (const k in cubes) mesh(weld(cubes[k]), M[k], 0, 0, 0, a);
  const stone = mesh(new THREE.SphereGeometry(.12, 28, 20), M.basalt, 0, 1.6, 0, a), track = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const t = i / 40 * 6.2832; return V(Math.cos(t) * .62, 1.35 + Math.sin(t * 2) * .22, Math.sin(t) * .62); }), true); mesh(new THREE.TubeGeometry(track, 120, .007, 6, true), M.gold, 0, 0, 0, a).castShadow = false;

  // Right: a small planet of edits
  const b = wall(SOUTH, 's', 21.6, 'img/wikipulse.jpg', 1.5, 'WikiPulse', 'Spots breaking news from Wikipedia edits', 'wiki-pulse', 'wikipulse');
  const globe = new THREE.Group(), now = { value: 0 }; globe.position.y = 1.38; globe.rotation.z = .3; b.add(globe);
  // A dark sea with faint gridlines and a rim of light, under a brass meridian
  mesh(new THREE.SphereGeometry(.44, 40, 28), patch(std({ color: 0x0c2f3a, roughness: .22 }), 'globe', {}, { frag: 'float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);vec2 grid=abs(fract(vMapUv*vec2(18.,9.))-.5);float wire=smoothstep(.478,.497,max(grid.x,grid.y));totalEmissiveRadiance+=vec3(.05,.5,.52)*(rim*1.5+wire*.22)+vec3(.0,.035,.045);' }), 0, 0, 0, globe).material.map = blank();
  mesh(weld([put(new THREE.TorusGeometry(.53, .014, 8, 72)), put(new THREE.TorusGeometry(.5, .008, 8, 72)), [-1, 1].map(s => put(new THREE.CylinderGeometry(.012, .012, .12, 8), 0, s * .5)), [-1, 1].map(s => put(new THREE.SphereGeometry(.026, 12, 10), 0, s * .565))]), M.gold, 0, 1.38, 0, b).rotation.z = .3;
  mesh(weld([put(new THREE.CylinderGeometry(.035, .05, .1, 16), 0, .8), put(new THREE.CylinderGeometry(.2, .24, .04, 32), 0, .78)]), M.gold, 0, 0, 0, b);
  // Edits flare up all over it, each on its own clock, and some throw off a spark
  const N = 420, p = new Float32Array(N * 3), c = new Float32Array(N * 3), sd = new Float32Array(N), k = new THREE.Color();
  for (let i = 0; i < N; i++) { const v = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.447); p.set([v.x, v.y, v.z], i * 3); k.set(pick([0x5ff0dc, 0x5ff0dc, 0xffd873, 0xffa062])); c.set([k.r, k.g, k.b], i * 3); sd[i] = rnd(); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.setAttribute('sd', new THREE.BufferAttribute(sd, 1));
  const edits = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: now }, vertexShader: 'attribute vec3 color;attribute float sd;uniform float t;varying vec3 c;varying float k;void main(){float r=.1+fract(sd*17.)*.22,l=fract(t*r+sd*31.),up=step(.7,fract(sd*53.));float pop=exp(-l*7.);k=.16+pop*1.;k*=mix(1.,1.-l,up);c=color;vec3 q=position*(1.+up*l*.55);vec4 w=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*w;gl_PointSize=clamp(projectionMatrix[1][1]*(26.+pop*42.)/-w.z,1.5,26.);}',
    fragmentShader: `varying vec3 c;varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*k*(exp(-d*d*7.)*1.7+smoothstep(.32,.1,d)*1.5)*smoothstep(1.,.7,d),1.);${OUT}}` })); globe.add(edits);

  // Straight on: Flyover, with a spot beside it saved for what comes next
  poster(findPoster(), 3.3, 2.2, EAST, 3.75, -29.55, 'e', 'Read about Flyover', 'flyover');
  head('Flyover', 'Placed a real video by its planes', EAST - .03, -29.55, 'e', 3.3, 2.0);
  decal(mural(1500, 1000, (g, w) => {
    for (let i = 0; i < 5; i++) g.drawImage(glyph(['𓀀', '𓀙', '𓉴', '𓀗', '𓀃'][i], [INK.red, INK.blue, INK.gold, INK.teal, INK.red][i], INK.dark, 512), 95 + i * 262, 310, 262, 380);
    g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '110px Bevan'; g.fillText('Things I’ve built', w / 2, 210); g.font = '600 64px Zilla'; g.fillText('There’s a working demo in every room.', w / 2, 850, w - 160);
  }), 3.3, 2.2, EAST - .03, 3.75, -20.45, 'e');
  const f = plinth(31.6, -22.1, 'Step inside', -Math.PI / 2); zone(f, 'Into the tunnel', 'enter', 'e0'); const bird = plane(M, mesh, f); bird.scale.setScalar(1.7); mesh(weld([put(new THREE.CylinderGeometry(.018, .018, .62, 10), 0, 1.06), put(new THREE.CylinderGeometry(.12, .16, .04, 24), 0, .78), put(new THREE.SphereGeometry(.035, 14, 10), 0, 1.38)]), M.gold, 0, 0, 0, f);
  const d = plinth(31.6, -20, 'Next project', -Math.PI / 2), kit = cat(.5); kit.position.y = .76; d.add(kit); zone(d, 'Next project', 'next');

  // Three ways to go, inlaid in the floor under the light
  // The brass sits a little proud of the stone, in a dark bed. One picture gives its colour and height, the other says which parts are metal.
  const size = 1024, compass = (g, brass, bed) => {
    g.save(); g.translate(512, 580); g.lineJoin = 'miter'; const both = (f, w) => { for (const [s, extra] of [[bed, 12], [brass, 0]]) { g.strokeStyle = g.fillStyle = s; g.lineWidth = w + extra; f(extra); } };
    const ring = (r, w) => both(() => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }, w); ring(226, 22); ring(188, 7); ring(74, 9);
    for (let i = 0; i < 32; i++) { g.save(); g.rotate(i / 32 * 6.2832); both(e => { g.beginPath(); g.rect(-3 - e / 4, -214 - e / 3 + 11, 6 + e / 2, 14 + e / 2); g.fill(); }, 0); g.restore(); }
    for (let i = 0; i < 8; i++) { const long = i % 2 ? 128 : 172, w = i % 2 ? 15 : 24; g.save(); g.rotate(i / 8 * 6.2832); for (const h of [-1, 1]) both(e => { g.beginPath(); g.moveTo(0, -long - e / 2); g.lineTo(h * (w + e / 4), -82 + e / 4); g.lineTo(h * 2, -82 + e / 4); g.closePath(); if (e || h > 0) g.fill(); else { g.lineWidth = 3; g.stroke(); } }, 0); g.restore(); }
    for (const r of [-HALF, 0, HALF]) { g.save(); g.rotate(r); both(e => { g.beginPath(); g.moveTo(-42, -254); g.lineTo(-42, -360); g.lineTo(-120, -360); g.lineTo(0, -495); g.lineTo(120, -360); g.lineTo(42, -360); g.lineTo(42, -254); g.closePath(); e ? g.stroke() : g.fill(); }, 0); { g.strokeStyle = bed; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -272); g.lineTo(0, -440); g.stroke(); } g.restore(); }
    g.restore();
  };
  const cv = canvas(size), cg = cv.getContext('2d'), hv = canvas(size), hg = hv.getContext('2d'), mv = canvas(size), mg = mv.getContext('2d'); compass(cg, '#f0ae4c', '#1c1109');
  hg.fillStyle = '#707070'; hg.fillRect(0, 0, size, size); hg.filter = 'blur(2px)'; compass(hg, '#fff', '#000'); mg.fillStyle = '#00e000'; mg.fillRect(0, 0, size, size); compass(mg, '#00588c', '#00f000'); // green is how rough it is, blue how metallic
  { mg.globalAlpha = .4; for (let i = 0; i < 900; i++) { mg.fillStyle = `rgb(0,${rnd() < .5 ? 50 : 170},140)`; mg.globalCompositeOperation = 'source-atop'; const x = rnd() * size, y = rnd() * size; if (mg.getImageData(x, y, 1, 1).data[2] > 100) mg.fillRect(x, y, 2 + rnd() * 16, 1 + rnd()); } }
  const arm = texture(mv, { repeat: false, color: false }), inlay = mesh(new THREE.PlaneGeometry(8.4, 8.4), new THREE.MeshStandardMaterial({ map: texture(cv, { repeat: false }), bumpMap: texture(hv, { repeat: false, color: false }), bumpScale: 4, roughnessMap: arm, metalnessMap: arm, metalness: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }), 24.96, .004, -25); inlay.rotation.set(-HALF, 0, -HALF); inlay.castShadow = false;

  // An orrery turning overhead: brass rings, a gear train at the hub, and an arm out to each world
  const orrery = new THREE.Group(); orrery.position.set(24.4, 5.5, -25); inside.add(orrery);
  mesh(new THREE.SphereGeometry(.26, 32, 24), patch(std({ color: 0x2a0c00, roughness: 1 }), 'sun', { t: now }, { head: 'uniform float t;\n', frag: 'vec2 q=vMapUv*vec2(26.,13.);float gr=sin(q.x+sin(q.y*1.7+t*.5)*1.4)*sin(q.y*1.3+sin(q.x*.8-t*.4)*1.7),face=max(0.,dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=mix(vec3(1.1,.16,.01),vec3(2.2,.66,.06),face*.75+gr*.2);' }), 0, 0, 0, orrery).material.map = blank();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffa040, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(1.9); orrery.add(glow);
  const gear = (r, n, h) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.2832, q = i % 4 < 2 ? r : r * .86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const hole = new THREE.Path(); hole.absarc(0, 0, r * .62, 0, 6.2832, true); s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 }); return weld([put(g, 0, h / 2, 0, HALF), Array.from({ length: 4 }, (_, i) => put(new THREE.BoxGeometry(r * 1.3, h * .7, r * .1), 0, 0, 0, 0, i * Math.PI / 4))]); };
  const worlds = [[.68, .06, 0xc9b18a, 4.1], [1.05, .09, 0xe2a55c, 2.6], [1.45, .1, 0x3f86d8, 1.9], [1.87, .075, 0xc4552f, 1.35], [2.5, .2, 0xd9b380, .62], [3.1, .17, 0xe8cf94, .4]], fixed = [put(new THREE.CylinderGeometry(.022, .022, 1.5, 12), 0, .75), put(new THREE.LatheGeometry([[.03, 0], [.1, .02], [.12, .05], [.06, .09], [.09, .13], [.03, .17]].map(p => new THREE.Vector2(...p)), 24), 0, .86), put(new THREE.CylinderGeometry(.2, .26, .06, 32), 0, 1.47), put(new THREE.TorusGeometry(.3, .012, 8, 48), 0, 0, 0, 1.2, .4), put(new THREE.TorusGeometry(.33, .01, 8, 48), 0, 0, 0, .5, -.8)];
  const sunlit = m => patch(m, 'planet', {}, { frag: 'vec3 sun=normalize((viewMatrix*vec4(24.4,5.5,-25.,1.)).xyz+vViewPosition);totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.9,1.3,.75)*max(0.,dot(normal,sun))+vec3(.05,.07,.13));' }); // the side toward the sun is day
  const brass = sunlit(M.gold.clone()); // and so is the near side of every ring
  const planets = worlds.map(([r, s, col, w], i) => {
    const tip = [(rnd() - .5) * .16, 0, (rnd() - .5) * .16], g = new THREE.Group(), spin = new THREE.Group(); g.rotation.set(...tip); spin.rotation.y = rnd() * 6; g.add(spin); orrery.add(g);
    // Rings are flat straps, not wire, with a bead at every twelfth
    fixed.push(put(new THREE.LatheGeometry([[r - .008, -.016], [r + .008, -.016], [r + .008, .016], [r - .008, .016], [r - .008, -.016]].map(p => new THREE.Vector2(...p)), 96), 0, 0, 0, ...tip)); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.2832; fixed.push(put(put(new THREE.SphereGeometry(.017, 8, 6), Math.cos(a) * r, 0, Math.sin(a) * r), 0, 0, 0, ...tip)); }
    mesh(weld([put(new THREE.CylinderGeometry(.006, .009, r - .3, 6), .3 + (r - .3) / 2, .05 + i * .012, 0, 0, 0, HALF), put(new THREE.CylinderGeometry(.007, .007, .05 + i * .012, 6), r, (.05 + i * .012) / 2), ...(i === 5 ? [put(new THREE.RingGeometry(s * 1.4, s * 2.2, 48, 1), r, 0, 0, -HALF + .42), put(new THREE.RingGeometry(s * 1.4, s * 2.2, 48, 1), r, -.002, 0, HALF + .42), put(new THREE.TorusGeometry(s * 1.75, .006, 6, 48), r, 0, 0, HALF + .42)] : [])]), brass, 0, 0, 0, spin);
    const q = mesh(new THREE.SphereGeometry(s, 28, 20), sunlit(std({ map: world(i, col), roughness: i === 2 ? .35 : .75 })), r, 0, 0, spin); q.rotation.z = .3; return { g: spin, q, w };
  });
  mesh(weld(fixed), brass, 0, 0, 0, orrery); const gears = [[.24, 20, .7, 1.1], [.17, 14, .62, -1.57]].map(([r, n, y, w], i) => ({ m: mesh(gear(r, n, .035), brass, i * .02, y, 0, orrery), w }));
  let ang = 0;
  return { kit, cats: [kit], moving: [stone, bird, globe, orrery], frame(dt, time) {
    if (brass.envMap !== M.gold.envMap) { brass.envMap = M.gold.envMap; brass.needsUpdate = true; } brass.envMapIntensity = M.gold.envMapIntensity;
    if (calm) time = 0; else now.value = time; const t = time * 1.1;
    bird.position.set(Math.cos(t) * .5, 1.6 + Math.sin(time * 2.2) * .05, Math.sin(t) * .5); bird.rotation.set(.42 + Math.sin(time * 1.7) * .08, -t - HALF, Math.cos(time * 2.2) * .1, 'YXZ'); bird.userData.prop.rotation.x = time * 31;
    if (calm) return; globe.rotation.y += dt * .35; const s = time * 1.3; stone.position.set(Math.cos(s) * .62, 1.35 + Math.sin(s * 2) * .22, Math.sin(s) * .62); stone.rotation.set(s * 2, s, 0);
    for (const q of planets) { q.g.rotation.y += dt * q.w * .5; q.q.rotation.y += dt * .9; } for (const g of gears) g.m.rotation.y += dt * g.w * .5;
  } };
}

// Gives a sphere its own coordinates in the shader without a picture
let white; const blank = () => (white ??= (() => { const c = canvas(1), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); return texture(c); })());
// Six small worlds: two cratered, one with seas, one red with frost at the poles, two banded with cloud
function world(i, col) {
  const w = 256, h = 128, c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), k = new THREE.Color(col).convertLinearToSRGB(), base = [k.r * 255, k.g * 255, k.b * 255];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, n = fbm(u + i * .13, v * .5 + i * .31, 8), m = fbm(u + .4, v * .5, 19); let t = .62 + n * .8, q = base;
    if (i < 2) t *= m > .6 ? .68 : 1; else if (i === 2) { q = n > .53 ? (m > .5 ? [96, 132, 62] : [172, 146, 86]) : [30, 84, 158]; t = n > .53 ? .8 + m * .5 : .8 + n * .5; } else if (i > 3) { const b = Math.sin(v * (i === 4 ? 34 : 26) + n * 2.4) * .5 + .5; q = b > .5 ? base : [base[0] * .8, base[1] * .62, base[2] * .5]; t = .8 + b * .2 + (m - .5) * .4; const e = Math.hypot((u - .3) * 2, v - .63); if (i === 4 && e < .07) q = [206, 92, 58]; }
    const ice = i === 2 || i === 3 ? Math.max(0, Math.abs(v - .5) * 2 - .8 + (m - .5) * .3) * 8 : 0, z = Math.min(1, ice), p = (y * w + x) * 4; for (let a = 0; a < 3; a++) im.data[p + a] = q[a] * t * (1 - z) + 235 * z; im.data[p + 3] = 255;
  }
  g.putImageData(im, 0, 0); return texture(c);
}
