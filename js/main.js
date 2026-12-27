// The tour: camera, stops, and what happens when you touch things.
import * as THREE from '../lib/three.module.min.js';
import { buildWorld, ROOMS } from './world.js';
import { rnd } from './textures.js';
import { startWell } from './well.js';
import { startStones } from './stones.js';
import { setShine } from './quotes.js';
import { startPlay } from './play.js';
import { startFlyover } from './flyover.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Edit these to change the tour ----------
const STOPS = [
  { id: 'gate', name: 'The gate', node: 'gate', look: [0, 9, 0] },
  { id: 'hall', name: 'Hall of Zayd', text: 'Pet the cat, or write your name in hieroglyphs.', node: 'hall', look: [0, 2.75, -26] },
  { id: 'projects', name: 'The project hall', text: 'Three things I built. Turn left, turn right or go straight on.', node: 'projects', look: [24, 2.7, -25] },
  { id: 'wikipulse', name: 'WikiPulse', text: 'Each light is a real Wikipedia edit.', inside: 'projects', node: 'well', look: [28, 2.95, -10.4] },
  { id: 'physics', name: 'Physics engine', text: 'Tap the pyramid to throw a stone at it.', inside: 'projects', node: 'stones', look: [28, 2.2, -41.5] },
  { id: 'flyover', name: 'Flyover', text: 'A cat is under this sand with a recorder. Send a plane over.', inside: 'projects', node: 'flyover', look: [42.6, .95, -25] },
  { id: 'work', name: 'The mine', text: 'Hop in the cart. It stops at every job I’ve had.', node: 'work', look: [-20.6, 1.9, -25] },
  { id: 'treasury', name: 'The treasury', text: 'What I’m into. Pick a wall.', node: 'treasury', look: [-24, 2.7, -43.2] },
  { id: 'burial', name: 'Burial chamber', text: 'Open the sarcophagus to find my links.', node: 'tomb', look: [0, 1.5, -47.6] },
  { id: 'summit', name: 'The summit', text: 'Best view in Egypt. The stars will talk if you ask.', node: 'summit', look: [7.5 - .8 * 20, 59.2, -35 - .6 * 20] },
  { id: 'secret', name: 'The afterparty', text: 'You found all three. Tap the DJ for fun facts about me.', node: 'secret', look: [15.5, 2.25, -46], hidden: true },
];
// Where the mine cart stops, in order. `scroll` is the card in index.html it opens.
const RIDE = [
  { name: 'The mine' },
  { name: 'Stray Studios', text: 'Freelance web developer. January 2026 to now.', scroll: 'stray-studios' },
  { name: 'Pulsar Microelectronics', text: 'Software engineering intern. May to August 2026.', scroll: 'pulsar' },
  { name: 'CS 128', text: 'Teaching assistant, University of Illinois. December 2026 to now.', scroll: 'cs-128' },
  { name: 'Coming next', text: 'Still digging this one.' },
];
// The mummy DJ says one of these per tap, in this order.
const FACTS = [
  'My favorite programming language is C++.',
  'My favorite artist is Kanye West.',
  'I was born in Cairo, Egypt.',
  'I speak English, Arabic and Spanish.',
  'I’ve been playing soccer since I was 3 years old, and my idol is Mohamed Salah.',
  'You can catch me at the Cat Hollow Tuesday basketball runs.',
];
const CAT = ['The cat allows it.', 'The cat has reviewed your code. The cat has notes.', 'The cat was worshipped here once. It has not forgotten.', 'The cat knows where the scarabs are. It will not be telling you.', 'You have petted the cat enough. The cat disagrees.'];

const MASTER = ['The station master has checked your ticket. It is a leaf. It will do.', 'The 3 o’clock cart left in 2560 BC. The next one is yours.', 'Keep your paws inside the cart.'];
const SOON = ['Something is glowing in there. The builder says two more weeks.', 'You knocked. Something knocked back.'];

// Each verdict tips the scales: 1 lifts the feather, -1 lifts the resume
const VERDICTS = [[1, 'Heavier than a feather. The scales would like an interview.'], [-1, 'Lighter than a feather. Too many buzzwords, not enough stone.'], [1, 'This one lists C++. The scales are listening.'], [-1, 'The feather has more experience.']];

// The route the camera follows between rooms
const NODE = {
  start: [17, 3.4, 47], path: [1.5, 1.9, 20], gate: [0, 1.75, 5], entry: [0, 1.7, -13], climb1: [9, 9, 17], climb2: [8, 34, -8], climb3: [9, 55, -25], summit: [7.5, 58.6, -35],
  hall: [0, 1.85, -17.4], hw: [-2, 1.7, -23.4], he: [2, 1.7, -23.4], hn: [-2.3, 1.7, -28], doorW: [-7, 1.7, -25], doorE: [7, 1.7, -25], doorN: [0, 1.7, -32.5], portrait: [-1, 2.15, -30.1],
  projects: [13.9, 2.2, -25], turnLeft: [23.8, 2.3, -21.4], turnRight: [23.8, 2.3, -28.6], fork: [27.6, 1.9, -25], doorP: [28, 1.7, -31.2], stones: [28, 2.3, -34], doorQ: [28, 1.7, -18.8], well: [28, 2.1, -16.4], straight: [23.4, 2.3, -25], doorF: [33.2, 1.9, -25], flyover: [35.6, 3.6, -25],
  work: [-13.9, 2.05, -25], bend: [-.3, 1.7, -36.4], side: [-5, 1.7, -37.1], north: [0, 1.7, -38], tomb: [0, 3.1, -41.3], crack: [5, 1.8, -45.4], secret: [10.6, 1.8, -46],
  treasury: [-9.2, 2.3, -38], flyFind: [43.4, 3.3, -25.2], denMath: [-17.6, 2.35, -37.4], denMusic: [-17.6, 2.6, -41.8], denBooks: [-18.6, 2.75, -45.6],
};
const LINKS = `start-path path-gate gate-entry entry-hall path-climb1 climb1-climb2 climb2-climb3 climb3-summit
  hall-hw hall-he hw-doorW he-doorE hw-hn he-doorN hn-doorN doorW-hn doorE-doorN hw-portrait hn-portrait
  doorE-projects projects-turnLeft projects-turnRight turnLeft-turnRight turnLeft-fork turnRight-fork fork-doorP doorP-stones fork-doorQ doorQ-well
  projects-straight straight-doorF fork-doorF doorF-flyover flyover-flyFind straight-turnLeft straight-turnRight straight-fork
  doorW-work doorN-bend bend-north bend-side side-treasury north-tomb tomb-crack crack-secret
  treasury-denMath treasury-denMusic treasury-denBooks denMath-denMusic denMusic-denBooks denMath-denBooks`.split(/\s+/).map(l => l.split('-'));
STOPS[0].node = 'start';
const byId = id => STOPS.findIndex(s => s.id === id);

// Browsers without 3D get everything as a plain page
const plain = () => root.classList.add('plain');
let state;

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const small = Math.min(innerWidth, innerHeight) < 600;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 900);
  await Promise.all([document.fonts.load('40px Glyphs', '𓂀'), document.fonts.load('40px Bevan'), document.fonts.load('40px Zilla'), document.fonts.load('40px Carved')]);
  const W = buildWorld(scene);

  // ---------- Light ----------
  const hemi = new THREE.HemisphereLight(0xffd9a8, 0x5a3a20, .5); scene.add(hemi);
  const lamps = Array.from({ length: small ? 4 : 5 }, () => { const l = new THREE.PointLight(0xffb67c, 0, 18, 1.65); l.userData = { on: 0 }; scene.add(l); return l; });
  const beam = new THREE.SpotLight(0xffe0ae, 0, 24, .5, .7, 1.2); beam.castShadow = true; beam.shadow.mapSize.set(1024, 1024); beam.shadow.bias = -.002; beam.shadow.normalBias = .03; scene.add(beam, beam.target);
  const hand = new THREE.PointLight(0xffc27a, 0, 6, 1.6); scene.add(hand);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.5, 2.1, 8, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float y;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(vec3(1.,.78,.48)*f*(.05+.2*y),1.);}' }));
  scene.add(shaft);
  const BEAMS = { hall: [0, 8, -24.6, 230], projects: [24.4, 7, -25, 150], wikipulse: [28, 7.2, -10.4, 60], physics: [29.4, 8.4, -40.4, 250], flyover: [42.6, 8.6, -24.6, 85], work: [-20.6, 6, -25, 150], treasury: [-18, 7, -41.8, 260], burial: [0, 5.6, -46.4, 120], secret: [14.5, 4.9, -46, 60] };
  // The cave roof over a stop in the mine. `k` fades the light in.
  function caveLight(n, k = 1) { const a = W.work.looks[n], f = W.work.mine.halts[n]; W.work.mine.seat(f, beam.position); beam.target.position.copy(a).y -= .6; beam.position.lerp(a, n === 4 ? .3 : .42).y += 2.1; beam.angle = .78; beam.intensity = 34 * k; shaft.visible = false; }
  function setBeam(id) { const b = BEAMS[id]; beam.intensity = b ? b[3] : 0; shaft.visible = !!b && id !== 'secret' && id !== 'flyover'; if (b) { beam.position.set(b[0], b[1] - .05, b[2]); beam.target.position.set(b[0] - (id === 'physics' ? 1.6 : 0), 0, b[2] - (id === 'physics' ? 1.4 : .4)); beam.angle = id === 'physics' ? .72 : .45; shaft.position.set(b[0], b[1] / 2, b[2]); shaft.scale.set(id === 'physics' ? 1.7 : 1, b[1] / 8, id === 'physics' ? 1.7 : 1); } }

  // Dust in the air
  const N = small ? 160 : 320, dp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) dp[i] = rnd() * 14;
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), new THREE.PointsMaterial({ map: W.T.glow, color: 0xffcf8f, size: .035, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);

  // ---------- Camera ----------
  const at = STOPS.map(s => V(...NODE[s.node]));
  const pos = V(...NODE.start), aim = V(...STOPS[0].look), turn = { x: 0, y: 0, vx: 0, vy: 0 };
  let here = 0, spot = STOPS[0].node, trip = null, time = 0;
  let found = new Set(), open = false; try { found = new Set(JSON.parse(localStorage.scarabs || '[]')); } catch {}
  const shown = () => STOPS.filter(s => !s.hidden || open);

  function route(a, b) {
    const prev = { [a]: null }, q = [a];
    while (q.length) { const n = q.shift(); if (n === b) break; for (const [x, y] of LINKS) { const m = x === n ? y : y === n ? x : null; if (m && !(m in prev)) { prev[m] = n; q.push(m); } } }
    const out = []; for (let n = b; n; n = prev[n]) out.unshift(n); return out;
  }
  function go(i) {
    const s = STOPS[i]; if (!s || (s.hidden && !open)) return;
    while (trip?.mine) trip.done();
    if (trip) trip.done();
    if (car) return i === here ? rideTo(0) : hopOff(() => go(i));
    if (spot === s.node) { turn.x = turn.y = 0; return; }
    $('gate').classList.toggle('gone', i !== 0); $('map').hidden = true; $('mapbtn').setAttribute('aria-expanded', false); hush();
    $('bar').hidden = $('top').hidden = i === 0; $('tools').replaceChildren();
    $('plate').children[0].textContent = s.name; $('plate').children[1].textContent = 'On the way…';
    glide(s.node, V(...s.look), () => finish(i), i);
  }
  // Follow the route to a node, end up facing `target`, then run `done`
  function glide(node, target, done, i = here, stop) {
    clearExits(); swivel = null; if (calm) return done();
    const pts = route(spot, node).map(n => V(...NODE[n])); if (pts.length === 1) return done(); pts[0] = pos.clone(); if (stop) pts[pts.length - 1] = stop;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = curve.getLength();
    trip = { to: i, curve, len, t: 0, dur: Math.min(node === 'summit' || spot === 'summit' ? 11 : 7.5, 1.4 + len / 7.5), from: gaze(), look: target.clone().sub(pts.at(-1)).normalize(), done };
    sound.steps(trip.dur);
  }
  // ---------- The mine cart ----------
  let car = 0, fade = 0; // `car` is the stop the visitor is sitting at. 0 means on foot.
  const mine = W.work.mine, seat = V();
  function rideTo(n) {
    while (trip) trip.done();
    if (n === car) return; hush(); clearExits(); swivel = null; $('map').hidden = true; $('mapbtn').setAttribute('aria-expanded', false);
    if (calm) return arrive(n);
    $('tools').replaceChildren(); $('plate').children[0].textContent = n ? RIDE[n].name : 'Back to the yard'; $('plate').children[1].textContent = n ? 'Hold on to your hat…' : 'Going up…'; $('next').children[0].textContent = 'Skip'; $('next').setAttribute('aria-label', 'Skip the ride');
    if (car) return roll(n);
    sound.thud(.5); hop(mine.seat(mine.halts[0], seat), V(-1, -.08, 0), 1.25, n, () => roll(n));
  }
  // A short move that keeps looking the same way, for climbing in and out
  function hop(to, look, dur, n, done) { const mid = pos.clone().lerp(to, .55); mid.y = Math.max(pos.y, to.y) + .28; const curve = new THREE.CatmullRomCurve3([pos.clone(), mid, to.clone()]); trip = { mine: true, steady: true, n, to: here, curve, len: curve.getLength(), t: 0, dur, from: gaze(), look: look.clone().normalize(), done }; }
  function roll(n) {
    const a = mine.at, b = mine.halts[n], len = Math.abs(b - a), end = mine.seat(b, V());
    trip = { mine: true, ride: true, n, to: here, a, b, t: 0, dur: Math.min(11, 1.8 + len / 8), from: gaze(), look: n ? W.work.looks[n].clone().sub(end).normalize() : V(-1, -.05, 0).normalize(), done: () => arrive(n) };
    sound.rails(trip.dur);
  }
  function arrive(n) {
    trip = null; mine.place(mine.halts[n]); turn.x = turn.y = turn.vx = turn.vy = 0;
    if (!n) { car = 0; nook = null; if (calm) return finish(here); mine.seat(mine.halts[0], pos); setBeam('work'); return hop(at[here], V(...STOPS[here].look).sub(at[here]), 1.3, 0, () => finish(here)); }
    car = n; nook = 'stop' + n; mine.seat(mine.halts[n], pos); aim.copy(W.work.looks[n]); caveLight(n); plate(); signs();
  }
  // Leaving the mine from the bottom: cut to black, then walk out of the yard
  function hopOff(then) {
    const out = () => { trip = null; car = 0; nook = null; mine.place(mine.halts[0]); pos.copy(at[here]); camera.position.copy(pos); camera.lookAt(0, 1.7, -25); setBeam('work'); fade = 1; then(); };
    hush(); clearExits(); swivel = null; if (calm) { fade = 0; return out(); }
    $('tools').replaceChildren(); $('map').hidden = true; trip = { cut: true, to: here, t: 0, dur: .45, from: gaze(), done: out };
  }
  const riding = () => STOPS[here].id === 'work' && (!trip || trip.mine);
  function finish(i) {
    if (car || mine.at !== mine.halts[0]) { car = 0; mine.place(mine.halts[0]); }
    trip = null; here = i; nook = null; spot = STOPS[i].node; pos.copy(at[i]); aim.set(...STOPS[i].look); turn.x = turn.y = turn.vx = turn.vy = 0; swivel = null;
    const s = STOPS[i]; setBeam(s.id); plate();
    if (i) try { history.replaceState(null, '', '#' + s.id); } catch {}
    signs(); stones?.active(s.id === 'physics'); wellRoom.active(s.id === 'wikipulse'); flyRoom.active(s.id === 'flyover'); play?.active(s.id === 'treasury');
  }
  // ---------- Signs on the ways out ----------
  const EXITS = {
    hall: [['work', 'Work', -7.8, 2.6, -25], ['projects', 'Projects', 7.8, 2.6, -25], ['treasury', 'Treasury', -2.7, 1, -33], ['burial', 'Burial chamber', 2.7, 1, -33]],
    projects: [['physics', 'Physics engine', 28, 2.2, -31.5], ['flyover', 'Flyover', 33, 2.1, -25], ['wikipulse', 'WikiPulse', 28, 2.2, -18.5], ['hall', 'Back to the hall', 11, 2, -25]],
    wikipulse: [['physics', 'Physics engine', 29.2, 2, -20], ['projects', 'Project hall', 26.8, 2, -20]], physics: [['wikipulse', 'WikiPulse', 26.8, 2, -30], ['projects', 'Project hall', 29.2, 2, -30]], flyover: [['projects', 'Project hall', 33, 2, -28]],
    work: [['hall', 'Back to the hall', -11, 2, -25]], treasury: [['hall', 'Back to the hall', -6, 2.6, -36]],
    burial: [['treasury', 'Treasury', -1, 2.3, -39.5], ['hall', 'Back to the hall', 1, 2.9, -38], ['summit', 'Climb to the summit', 0, 2.6, -36]],
    summit: [['hall', 'Back inside', 6, 53, -20]], secret: [['burial', 'Burial chamber', 8, 2, -46]],
  };
  let doors = [];
  const clearExits = () => { doors = []; $('exits').replaceChildren(); };
  const addExit = (text, p, f) => { const e = document.createElement('button'); e.textContent = text; e.onclick = f; e.dataset.t = text; $('exits').append(e); doors.push({ e, p }); };
  function signs() {
    clearExits(); const id = STOPS[here].id;
    if (nook && id !== 'treasury') return; // the bar already says where these lead
    for (const [to, text, ...p] of EXITS[id] || []) addExit(text, V(...p), () => go(byId(to)));
  }
  function placeExits() {
    const w = innerWidth, h = innerHeight, bar = $('bar').offsetTop || h, used = [];
    for (const d of doors) {
      d.w ??= d.e.offsetWidth; const q = tmp.copy(d.p).project(camera), back = q.z > 1, local = d.p.clone().applyMatrix4(camera.matrixWorldInverse);
      let x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h, edge = '';
      if (back || x < d.w / 2 + 12 || x > w - d.w / 2 - 12) { const right = local.x > 0; edge = right ? 'r' : 'l'; x = right ? w - d.w / 2 - 12 : d.w / 2 + 12; if (back || nook) y = bar - 34; }
      const text = edge === 'l' ? '← ' + d.e.dataset.t : edge === 'r' ? d.e.dataset.t + ' →' : d.e.dataset.t; if (d.e.textContent !== text) { d.e.textContent = text; d.w = d.e.offsetWidth; }
      y = Math.max(130, Math.min(bar - 40, y)); const free = v => v >= 100 && v <= bar - 28 && used.every(u => Math.abs(u.x - x) >= (u.w + d.w) / 2 + 6 || Math.abs(u.y - v) >= 48);
      y = [0, 48, -48, 96, -96, 144, -144, 192].map(k => y + k).find(free) ?? y; used.push({ x, y, w: d.w }); d.e.style.transform = `translate(${x - d.w / 2}px,${y - 20}px)`;
    }
  }
  const gaze = () => { const d = V(); camera.getWorldDirection(d); return d; };

  // On narrow screens, turn toward something that would be out of view
  let swivel = null;
  function face(p) { if (camera.aspect > 1.2) return; const a = Math.atan2(pos.x - p.x, pos.z - p.z) - Math.atan2(pos.x - aim.x, pos.z - aim.z); swivel = Math.atan2(Math.sin(a), Math.cos(a)); }

  // Closer looks inside a room. `tall` is where to look on a phone.
  const NOOKS = {
    portrait: { room: 'hall', button: 'Portrait', text: 'The pharaoh himself. Photographed, not painted.', look: [-8, 3.25, -30.1] },
    turnLeft: { room: 'projects', button: 'Turn left', name: 'Physics engine', text: '3D rigid bodies, from scratch in C++23.', look: [24.6, 2.75, -31.5], tall: [22.3, 2.75, -31.5], demo: 'physics', scroll: 'physics-engine' },
    turnRight: { room: 'projects', button: 'Turn right', name: 'WikiPulse', text: 'Spots breaking news from Wikipedia edits.', look: [24.6, 2.75, -18.5], tall: [22.3, 2.75, -18.5], demo: 'wikipulse', scroll: 'wiki-pulse' },
    straight: { room: 'projects', button: 'Go straight', name: 'Flyover', text: 'Placed a real video, about 90 m off, by the planes overhead.', look: [33, 2.75, -25.4], tall: [33, 2.75, -27.4], demo: 'flyover', scroll: 'flyover' },
    flyFind: { room: 'flyover', button: 'See its real find', name: 'Oyster Bay, New York', text: 'All it had was the sound, the date and “mainland US”.', look: [43.4, 2.9, -31.9], back: [43.4, 3.1, -20.6] },
    denMath: { room: 'treasury', button: 'Math', text: 'Tap a trophy, or take a shot.', look: [-17.6, 2.95, -49], tall: [-17, 2.95, -49], back: [-17, 2.35, -35.3] },
    denMusic: { room: 'treasury', button: 'Music', text: 'Four albums I love. Tap one.', look: [-28, 2.75, -41.8], back: [-12, 2.6, -41.8] },
    denBooks: { room: 'treasury', button: 'Books', text: 'Tap a book.', look: [-18.6, 3.1, -34.6], tall: [-18.7, 3.1, -34.6], back: [-17, 2.75, -47] },
  };
  let nook = null;
  function visit(k) {
    if (trip) return; const tall = camera.aspect < 1, N = NOOKS[k], look = V(...(tall && N.tall || N.look)), stop = V(...NODE[k]); if (tall && N.back) stop.set(...N.back); // phones need a step back
    hush(); $('tools').replaceChildren();
    glide(k, look, () => { trip = null; spot = nook = k; pos.copy(stop); aim.copy(look); turn.x = turn.y = turn.vx = turn.vy = 0; plate(); signs(); }, here, stop);
  }

  function plate() {
    const s = STOPS[here], N = car ? RIDE[car] : NOOKS[nook], list = shown(), n = list.indexOf(s), T = $('tools');
    $('plate').children[0].textContent = N?.name || s.name; $('plate').children[1].textContent = N ? N.text + (nook.startsWith('den') && camera.aspect < 1 ? ' Drag to look along the wall.' : '') : s.text || '';
    T.replaceChildren();
    const b = (t, f, cls = '') => { const e = document.createElement('button'); e.textContent = t; e.className = cls; e.onclick = () => f(e); T.append(e); };
    if (N?.demo) { b('Walk in', () => go(byId(N.demo)), 'lead'); b('Read about it', () => act(N.scroll)); }
    if (s.id === 'hall' && !N) b('About me', () => act('about'));
    if (nook === 'denMath') { b('USAMO', () => act('usamo')); b('AIME', () => act('aime')); }
    if (nook === 'denMath' && play) { b('Shoot a hoop', () => { face(W.den.RIM); play.shoot('hoop'); }); b('Take a penalty', () => { face(W.den.GOAL); play.shoot('goal'); }); }
    for (const [k, q] of Object.entries(NOOKS)) if (q.room === s.id && k !== nook && k !== 'flyFind') b(q.button, () => visit(k));
    if (nook === 'portrait') b('Step back', () => go(here));
    if (s.id === 'wikipulse') { b('Read about it', () => act('wiki-pulse')); b('Replay a breaking story', () => wellRoom.burst()); }
    if (s.id === 'physics') { b('Read about it', () => act('physics-engine')); if (stones) { b('Blast', () => stones.blast()); b(stones.floating() ? 'Gravity on' : 'Gravity off', e => { e.textContent = stones.gravity() ? 'Gravity on' : 'Gravity off'; }); b('Rebuild', () => stones.rebuild()); } }
    if (nook === 'flyFind') { b('Read about it', () => act('oyster-bay'), 'lead'); b('Back to the sand', () => go(here)); }
    if (s.id === 'flyover' && !nook) { $('plate').children[1].textContent = flyRoom.text; if (flyRoom.found) b('Hide again', () => flyRoom.hide(), 'lead'); else if (flyRoom.left) { b(flyRoom.left === 5 ? 'Send a plane' : 'Send another plane', () => flyRoom.send(), 'lead'); T.lastChild.disabled = flyRoom.busy; } b(NOOKS.flyFind.button, () => visit('flyFind')); b('Read about it', () => act('flyover')); }
    if (s.id === 'work' && !car) { b('Hop in', () => rideTo(1), 'lead small'); b('Weigh a resume', () => act('weigh')); }
    if (car && N.scroll) b('Read about it', () => act(N.scroll));
    if (car === 4) { b('Say hello', () => go(byId('burial'))); b('Ride back up', () => rideTo(0)); }
    if (s.id === 'burial') { if (lidGo) { $('plate').children[1].textContent = 'Pick one to say hello.'; W.links.all.forEach(L => { const a = L.a.cloneNode(true); a.className = 'icon'; T.append(a); }); } else b('Open it', () => act('contact'), 'lead'); }
    if (s.id === 'secret') b('Fun fact', () => act('fact'), 'lead');
    if (s.id === 'summit') b('Ask the stars', () => act('stars'));
    const last = n === list.length - 1; $('next').children[0].textContent = last ? 'Start over' : s.id === 'work' && !car ? 'Hop in' : car && car < 4 ? 'Ride on' : 'Next'; $('next').setAttribute('aria-label', last ? 'Back to the first room' : s.id === 'work' && !car ? 'Hop in the mine cart' : 'Next stop');
    $('progress').style.width = `${(n + car / 5) / (list.length - 1) * 100}%`;
    drawMap();
  }
  $('next').onclick = () => { if (riding()) { if (trip) { while (trip) trip.done(); return; } if (car < 4) return rideTo(car + 1); } const l = shown(), n = l.indexOf(STOPS[trip ? trip.to : here]); go(STOPS.indexOf(l[n === l.length - 1 ? 1 : n + 1])); };
  $('back').onclick = () => { if (riding()) { const k = trip ? trip.n : car; if (k) return rideTo(k - 1); } const l = shown(), n = l.indexOf(STOPS[trip ? trip.to : here]); go(STOPS.indexOf(l[Math.max(0, n - 1)])); };
  $('enter').onclick = () => go(1);

  // ---------- Map ----------
  const PLAIN = { hall: 'About me', projects: 'What I’ve built', work: 'Where I’ve worked', treasury: 'Math, music, books', burial: 'Contact' };
  const LINE = `<path d="M${mine.path.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#7b4d28" stroke-width="1.3" stroke-dasharray="1.6 1.1"/>${mine.stops.slice(1).map(p => `<circle cx="${p[0]}" cy="${p[2]}" r="1.9" fill="#1f4f95"/>`).join('')}`;
  function drawMap() {
    const r = Object.entries(ROOMS).filter(([k]) => open || !['crack', 'secret'].includes(k)).map(([k, { x, z }]) => `<rect x="${x[0]}" y="${z[0]}" width="${x[1] - x[0]}" height="${z[1] - z[0]}" fill="${{ hall: '#c0862f', well: '#1d8a86', stones: '#9c2a1b', sky: '#b8447f', tomb: '#173f86', treasury: '#8a3f7a', secret: '#4f7f3a', work: '#1f4f95', projects: '#c4553a' }[k] || '#8a6330'}"/>`).join('');
    const p = here && STOPS[here].id !== 'summit' ? pos : { x: 0, z: STOPS[here].id === 'summit' ? -42 : 1 };
    $('map').innerHTML = `<svg viewBox="-69 -58 119 64" role="img" aria-label="Floor plan of the pyramid">${r}${LINE}<circle cx="${p.x}" cy="${Math.min(p.z, 1)}" r="1.5" fill="#fff" stroke="#2a1709" stroke-width=".7"/></svg><ul>${shown().filter(s => !s.inside).map(s => `<li><button data-i="${STOPS.indexOf(s)}" ${STOPS[here] === s || STOPS[here].inside === s.id ? 'aria-current="true"' : ''}>${s.name}${PLAIN[s.id] ? `<small>${PLAIN[s.id]}</small>` : ''}</button></li>`).join('')}</ul>`;
  }
  $('map').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
  $('mapbtn').onclick = () => { const h = ($('map').hidden = !$('map').hidden); $('mapbtn').setAttribute('aria-expanded', !h); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); };

  // ---------- Things you can touch ----------
  let sayT; const hush = () => { $('say').hidden = true; };
  function say(t, ms = 5200) { if (!FACTS.includes(t)) delete $('say').dataset.label; $('say').textContent = t; $('say').hidden = false; clearTimeout(sayT); sayT = setTimeout(hush, ms); }
  function scroll(node, small) { $('paper').replaceChildren(node); $('scroll').classList.toggle('card', !!small); if (!$('scroll').open) $('scroll').showModal(); $('scroll').scrollTop = $('paper').scrollTop = 0; sound.stone(small ? .2 : .4); }
  $('shut').onclick = () => $('scroll').close();
  $('scroll').onclick = e => { if (e.target === $('scroll')) $('scroll').close(); };
  $('paper').addEventListener('click', e => { const a = e.target.closest('a[data-stop]'); if (a) { e.preventDefault(); $('scroll').close(); go(byId(a.dataset.stop)); } });
  let lidT = 0, lidGo = 0, pets = 0, facts = 0, weighed = 0, knocks = 0, chats = 0;
  function act(a, i) {
    if (a === 'fact') { sound.chime(); const n = facts++ % FACTS.length; $('say').dataset.label = `Fun fact ${n + 1} of ${FACTS.length}`; return say(FACTS[n], 8000); }
    if (a === 'cat') { say(CAT[pets++ % CAT.length]); sound.purr(); return; }
    if (a === 'scarab') return take(i);
    if (a === 'hoop' || a === 'goal') return play?.shoot(a, ray.ray);
    if (a === 'house') return say('Ravenclaw, obviously.');
    if (a === 'snitch') { sound.chime(); play?.dodge(); return say('Caught it. 150 points to Ravenclaw.'); }
    if (a === 'goto') return go(byId(i));
    if (a === 'dig') return STOPS[here].id === 'flyover' ? flyRoom.dig(ray.ray) : go(byId('flyover')); // seen through the doorway, it leads in
    if (a === 'find') return STOPS[here].id !== 'flyover' ? go(byId('flyover')) : nook === 'flyFind' ? act('oyster-bay') : visit('flyFind');
    if (a === 'nook') return visit(i);
    if (a === 'next') return say('Reserved for the next project. The cat is holding the spot.');
    if (a === 'ride') return rideTo(i);
    if (a === 'soon') { sound.stone(.5); return say(SOON[knocks++ % SOON.length]); }
    if (a === 'master') { sound.purr(); return say(MASTER[chats++ % MASTER.length]); }
    if (a === 'weigh') { const [side, t] = VERDICTS[weighed++ % VERDICTS.length]; W.work.weigh(side); sound.stone(.3); return say(t); }
    if (a === 'fractions') return scroll(fractions());
    if (a === 'stars') return W.summit.toggle() ? say('The ancients saw gods up here. I see other things.') : hush();
    if (a === 'topcat') return say('It walked. It will not be taking questions.');
    if (a === 'link') { const L = W.links.all[i].a; if (L.dataset.icon === 'email') say(L.href.replace('mailto:', '')); return L.click(); }
    if (a === 'slab') return open ? go(byId('secret')) : say(`The slab has three sockets. You have ${found.size || 'no'} scarab${found.size === 1 ? '' : 's'}.`);
    if (a === 'write') return scroll(writer());
    if (a === 'contact') { if (!lidGo) { lidGo = 1; sound.stone(1.6); setTimeout(() => { sound.chime(); if (STOPS[here].id === 'burial' && !trip) plate(); }, calm ? 0 : 900); } return; }
    const src = $(a); if (src) { const n = src.cloneNode(true); n.removeAttribute('id'); scroll(n, n.classList.contains('bit')); }
  }
  function take(i, quiet) {
    found.add(i); W.scarabs[i].visible = false; try { localStorage.scarabs = JSON.stringify([...found]); } catch {}
    $('count').textContent = `Scarabs ${found.size} of 3`;
    [...found].forEach((_, k) => { W.slab.getObjectByName('socket' + k).material = W.M.gold; });
    if (!quiet) { sound.chime(); say(found.size < 3 ? `A golden scarab. ${3 - found.size} to go.` : 'All three. Something heavy just moved in the burial chamber.', 6500); }
    if (found.size === 3) { open = true; if (!quiet) sound.stone(2); if (here) plate(); }
  }
  // Rough phonetic hieroglyphs, the way museum gift shops do it
  function writer() {
    const G = { a: '𓄿', b: '𓃀', c: '𓎡', d: '𓂧', e: '𓇋', f: '𓆑', g: '𓎼', h: '𓉔', i: '𓇋', j: '𓆓', k: '𓎡', l: '𓃭', m: '𓅓', n: '𓈖', o: '𓍯', p: '𓊪', q: '𓈎', r: '𓂋', s: '𓋴', t: '𓏏', u: '𓅱', v: '𓆑', w: '𓅱', x: '𓎡𓋴', y: '𓇌', z: '𓊃' };
    const d = document.createElement('div'); d.className = 'write';
    d.innerHTML = '<article><h2>The scribe’s desk</h2><p>Kings wrote their names inside an oval called a cartouche. Try yours.</p><label for="who"><b>Your name</b></label><input id="who" maxlength="18" autocomplete="off" value="Zayd"><div class="cartouche" lang="egy"></div><p>Hieroglyphs were not an alphabet, so this matches each letter to its closest sound.</p></article>';
    const inp = d.querySelector('input'), out = d.querySelector('.cartouche'), f = () => { out.textContent = [...inp.value.toLowerCase().normalize('NFD')].map(c => G[c] || '').join(' ') || '𓂀'; };
    inp.oninput = f; f(); return d;
  }

  // Egyptians wrote fractions as sums of different unit fractions. This takes the biggest one that fits, over and over.
  function fractions() {
    const d = document.createElement('div'); d.className = 'write';
    d.innerHTML = '<article><h2>Egyptian fractions</h2><p>Ancient Egyptian scribes wrote almost every fraction as a sum of different fractions with 1 on top. Try one.</p><div class="frac"><input id="fa" inputmode="numeric" maxlength="3" value="3" aria-label="Top number"> / <input id="fb" inputmode="numeric" maxlength="3" value="4" aria-label="Bottom number"></div><p class="sum" aria-live="polite"></p><p class="eg" lang="egy"></p></article>';
    const [A, B] = d.querySelectorAll('input'), out = d.querySelector('.sum'), eg = d.querySelector('.eg');
    const num = n => [['𓂭', 10000], ['𓆼', 1000], ['𓍢', 100], ['𓎆', 10], ['𓏺', 1]].map(([g, v]) => { const k = Math.floor(n / v); n %= v; return g.repeat(k); }).join('');
    const f = () => {
      let a = BigInt(A.value.replace(/\D/g, '') || 0), b = BigInt(B.value.replace(/\D/g, '') || 0); eg.textContent = '';
      if (!a || !b) return void (out.textContent = 'Give me two whole numbers.'); if (a >= b) return void (out.textContent = 'Keep the top smaller than the bottom.');
      const parts = []; while (a) { const q = (b + a - 1n) / a; parts.push(q); a = a * q - b; b *= q; }
      out.textContent = parts.map(q => { const s = String(q); return '1/' + (s.length > 15 ? s.slice(0, 6) + '… (' + s.length + ' digits)' : s); }).join(' + '); eg.textContent = parts.every(q => q < 100000n) ? parts.map(q => '𓂋' + num(Number(q))).join('   ') : '';
    };
    A.oninput = B.oninput = f; f(); return d;
  }

  // ---------- Rooms with something running ----------
  const wellRoom = startWell({ scene, W, small, say, sound });
  const flyRoom = startFlyover({ W, say, sound, calm, update: () => { if (STOPS[here].id === 'flyover' && !trip) plate(); } });
  let stones = null;
  startStones({ scene, W, say, sound, plate: t => { if (STOPS[here].id === 'physics' && !trip) $('plate').children[1].textContent = t; } }).then(s => { stones = s; s.active(STOPS[here].id === 'physics' && !trip); if (STOPS[here].id === 'physics') plate(); }).catch(e => { console.warn('Physics unavailable', e); STOPS[byId('physics')].text = 'My physics engine. This browser blocked the live demo, but the scroll has the details.'; if (STOPS[here].id === 'physics') plate(); });

  let play = null;
  startPlay({ W, sound, say, plate: t => { if (STOPS[here].id === 'treasury' && !trip) $('plate').children[1].textContent = t; } }).then(p => { play = p; if (STOPS[here].id === 'treasury' && !trip) { p.active(true); plate(); } }).catch(e => console.warn('Games unavailable', e));

  // ---------- Pointer ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9); let down = null, over = null, seen = false;
  const view = $('view'), cast = e => mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  // Nearest thing under the pointer that is not behind a wall
  function under() {
    ray.setFromCamera(mouse, camera);
    const wall = ray.intersectObjects(W.solid, false)[0], h = ray.intersectObjects(W.hits, false).filter(h => { for (let o = h.object; o; o = o.parent) if (o !== h.object && !o.visible) return false; return true; })[0];
    const block = here && STOPS[here].id === 'physics' && stones?.hit(ray), lim = wall ? wall.distance + .25 : 80;
    if (h && h.distance < lim && !(block && block.distance < h.distance)) return { ...h, thing: h.object.userData };
    if (block) return { ...block, block: true };
    return { wall };
  }
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, tx: turn.x, ty: turn.y, moved: 0 }; cast(e); });
  view.addEventListener('pointermove', e => {
    cast(e); seen = e.pointerType === 'mouse';
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy));
    if (down.moved > 6) { const k = 1.5 / Math.min(innerWidth, 900), lim = here ? 9 : .5; turn.x = Math.max(-lim, Math.min(lim, down.tx + dx * k * 1.4)); turn.y = Math.max(-.75, Math.min(.85, down.ty + dy * k)); }
  });
  const up = e => {
    if (!down) return; const m = down.moved; down = null; if (m > 6 || trip || !here) return;
    cast(e); const u = under();
    if (u.thing) act(u.thing.act, u.thing.i); else if (STOPS[here].id === 'physics' && stones && (u.block || !u.wall || !door(u.wall.point))) { const d = ray.ray.direction; if (u.block || u.wall?.point.y > .1) stones.throw(ray.ray.origin, d); }
    else if (u.wall && STOPS[here].id !== 'physics') door(u.wall.point);
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', () => { down = null; }); view.addEventListener('pointerleave', () => { seen = false; });
  // Tapping into a corridor walks you there
  const REGION = { well: 'wikipulse', wikiway: 'wikipulse', stones: 'physics', physway: 'physics', sky: 'flyover', flyway: 'flyover', projects: 'projects', east: 'projects', work: 'work', west: 'work', hall: 'hall', entry: 'hall', tomb: 'burial', north: 'burial', treasury: 'treasury', side: 'treasury', secret: 'secret' };
  const PAIR = { flyway: 'projects', wikiway: 'projects', physway: 'projects', east: 'hall', west: 'hall', north: 'hall', side: 'burial' };
  function door(p) {
    if (car) return false; if (STOPS[here].id === 'work' && p.x < -25.7) { rideTo(1); return true; }
    const id = STOPS[here].id, k = Object.keys(REGION).find(k => { const r = ROOMS[k]; return p.x > r.x[0] - .05 && p.x < r.x[1] + .05 && p.z > r.z[0] - .05 && p.z < r.z[1] + .05; }); if (!k || id === 'summit') return false;
    const to = REGION[k] === id ? PAIR[k] : REGION[k]; if (!to || to === id) return false; go(byId(to)); return true;
  }
  addEventListener('keydown', e => {
    if ($('scroll').open || e.target.closest?.('input')) return;
    if (e.key === 'ArrowRight') here || trip ? $('next').click() : $('enter').click(); else if (e.key === 'ArrowLeft' && (here || trip)) $('back').click();
    else if (e.key === 'm') $('mapbtn').click();
  });

  // ---------- Frame ----------
  function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 78 : w / h < 1.3 ? 68 : 58; camera.updateProjectionMatrix(); }
  addEventListener('resize', size); size();
  const fogIn = new THREE.FogExp2(0x1c0f07, .021), fogOut = new THREE.Fog(0xc98a58, 70, 420), look = V(), tmp = V(), mat = new THREE.Object3D();
  let faded = 0; const caveLight2 = (n, k) => n ? caveLight(n, k) : (setBeam('work'), beam.intensity *= k);
  const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;

  function frame(dt) {
    time += dt;
    if (trip) {
      const s = trip; s.t = Math.min(1, s.t + dt / s.dur); const k = ease(s.t); let tip = 0;
      if (s.cut) { fade = s.t; look.copy(s.from); }
      else if (s.ride) {
        const q = s.t * s.t * (3 - 2 * s.t), d = s.a + (s.b - s.a) * q, v = 4 * s.t * (1 - s.t), a = Math.min(1, s.t * 4), b = Math.max(0, (s.t - .66) / .34);
        mine.place(d); mine.seat(d, pos); pos.y += (Math.sin(d * 8.7) * .011 + Math.sin(d * 3.1) * .008) * v; tip = mine.bend(d) * .22 * v;
        look.copy(mine.ahead(d)).sub(pos).normalize().lerp(s.from, 1 - a * a * (3 - 2 * a)).lerp(s.look, b * b * (3 - 2 * b)).normalize();
        // The cart's lantern lights the way, then hands over to the cave
        if (s.t > .9) caveLight2(s.n, (s.t - .9) * 10); else { mine.lantern(d, beam.position); beam.target.position.copy(mine.ahead(d + 5)); beam.angle = .62; beam.intensity = 90 * Math.min(1, s.t * 8) * Math.min(1, (.9 - s.t) * 7); shaft.visible = false; }
      } else {
      s.curve.getPointAt(k, pos); if (!calm) pos.y += Math.sin(k * s.len * 2.1) * .035 * Math.min(1, (1 - Math.abs(k * 2 - 1)) * 6);
      s.curve.getPointAt(Math.min(1, k + 3.2 / s.len), look).sub(pos); look.y *= .5; if (look.lengthSq() < .3) look.copy(s.last || s.from); else s.last = look.clone().normalize(); look.normalize();
      const end = s.look, a = Math.min(1, s.t * 4), b = Math.max(0, (s.t - .72) / .28);
      if (s.steady) look.copy(s.from).lerp(end, k); else look.lerp(s.from, 1 - a * a * (3 - 2 * a)).lerp(end, b * b * (3 - 2 * b)); look.normalize();
      }
      if (s.t >= 1) s.done();
      camera.position.copy(pos); camera.lookAt(tmp.copy(pos).add(look)); if (tip) camera.rotateZ(tip);
    } else {
      if (down || calm && swivel === null) swivel = null; else if (swivel !== null) { turn.x += (swivel - turn.x) * (calm ? 1 : Math.min(1, dt * 7)); if (Math.abs(swivel - turn.x) < .01) swivel = null; }
      camera.position.copy(pos);
      if (!here) { camera.position.x += calm ? 0 : Math.sin(time * .11) * 2.6; camera.position.y += calm ? 0 : Math.sin(time * .17) * .3; aim.set(innerWidth < 720 ? 0 : -7, innerWidth < 720 ? 6 : 9.5, -6); }
      look.copy(aim).sub(camera.position); const yaw = Math.atan2(-look.x, -look.z) + turn.x, pitch = Math.atan2(look.y, Math.hypot(look.x, look.z)) + turn.y;
      camera.rotation.set(pitch + (calm ? 0 : Math.sin(time * .6) * .003), yaw + (calm ? 0 : Math.sin(time * .43) * .004), 0, 'YXZ');
    }
    camera.updateMatrixWorld();
    const z = camera.position.z, out = z > -14 && (z > 1 || !trip || STOPS[trip.to].id === 'gate' || z > -6);
    const facing = -camera.matrixWorld.elements[10];
    const high = camera.position.y > 7.9 && z < 20 && (spot === 'summit' || camera.position.y > 9);
    W.outside.visible = high || z > 3 || (z > -20 && facing > 0 && Math.abs(camera.position.x) < 4); const deep = Math.min(1, Math.max(0, (-1 - camera.position.y) / 3)); W.inside.visible = !high && camera.position.y > -3.4; W.far.visible = !high && z < -14 && camera.position.x > .5; mine.group.visible = !high && z < -5 && camera.position.x < 5 && (z > -34 || !!car || !!trip?.mine); scene.fog = high || z > 2.5 ? fogOut : fogIn; scene.background = null; const out2 = high || z > 2.5; renderer.setClearColor(out2 ? 0x12303a : 0x0d0603);
    hemi.intensity = out2 ? 1.2 : .95; hemi.color.set(out2 ? 0xa8bcd0 : 0xc3cfe6); hemi.groundColor.set(out2 ? 0x6a4526 : 0x8a7360);
    hemi.intensity -= .5 * deep;
    if (!trip?.cut && fade) fade = Math.max(0, fade - dt * 2.2); if (fade !== faded) $('cut').style.opacity = faded = fade;
    if (trip && !trip.mine && !trip.cut) { shaft.visible = false; beam.intensity *= 1 - Math.min(1, dt * 3); if (trip.t > .6 && BEAMS[STOPS[trip.to].id]) { setBeam(STOPS[trip.to].id); beam.intensity *= (trip.t - .6) / .4; } }

    // A handful of real lights, always at the nearest flames
    const near = W.torches.filter(t => t.k > .3).map(t => ({ t, d: t.p.distanceToSquared(camera.position) + (tmp.copy(t.p).sub(camera.position).dot(gazeV) < 0 ? 60 : 0) })).sort((a, b) => a.d - b.d).slice(0, lamps.length).map(n => n.t);
    const held = new Set(lamps.map(l => l.userData.t));
    for (const l of lamps) {
      const u = l.userData;
      if (!near.includes(u.t)) { u.on = Math.max(0, u.on - dt * 5); if (!u.on) { const n = near.find(t => !held.has(t)); held.delete(u.t); u.t = n; if (n) { held.add(n); l.position.copy(n.p); } } } else u.on = Math.min(1, u.on + dt * 4);
      const f = u.t ? 1 + (Math.sin(time * 11 + u.t.s) * .5 + Math.sin(time * 17.3 + u.t.s * 2) * .3 + Math.sin(time * 5.1 + u.t.s)) * .07 : 0;
      l.intensity = u.on * f * (u.t?.k || 0) * (u.t?.out ? 26 : 27);
    }
    const party = camera.position.x > 7 && camera.position.x < 20 && z < -39; if (party) hemi.intensity = .3; lamps.forEach((l, i) => party ? (l.color.setHSL((time * .06 + i * .27) % 1, 1, .55), l.intensity *= 1.7) : l.color.set(0xffb67c));
    camera.getWorldDirection(gazeV);
    // The pointer is a torch too
    const u = here && !trip && (seen || down) ? under() : null, hp = u?.point || u?.wall?.point;
    if (hp && camera.position.distanceTo(hp) < 22) { W.ink.torch.value.lerp(hp, Math.min(1, dt * 14)); hand.position.copy(W.ink.torch.value).lerp(camera.position, .09); hand.intensity += (5 - hand.intensity) * Math.min(1, dt * 5); } else hand.intensity *= 1 - Math.min(1, dt * 4);
    const t = u && !down && seen ? u.thing || (u.block && { label: 'Throw a stone' }) : null;
    if (t !== over) { over = t; view.classList.toggle('hot', !!t); $('tip').hidden = !t; if (t) $('tip').textContent = t.label; }
    if (t) $('tip').style.transform = `translate(${Math.min(innerWidth - 240, (mouse.x + 1) / 2 * innerWidth + 18)}px,${(1 - mouse.y) / 2 * innerHeight + 16}px)`;

    // Things that move by themselves
    W.fire.material.uniforms.t.value = W.water.material.uniforms.t.value = W.sky.material.uniforms.t.value = time;
    dust.position.set(0, 0, 0); const c = camera.position; dust.visible = z < 2 && !high;
    if (dust.visible) { for (let i = 0; i < N; i++) { const k = i * 3; dp[k] += Math.sin(time * .3 + i) * dt * .05; dp[k + 1] += dt * .03 * (1 + (i % 3)); for (let a = 0; a < 3; a++) { const o = c.getComponent(a) - 7; dp[k + a] = ((((dp[k + a] - o) % 14) + 14) % 14) + o; } } dust.geometry.attributes.position.needsUpdate = true; }
    for (const b of [W.boss, W.guard, W.den.keeper, W.projects.kit, W.summit.cat, ...(mine.group.visible ? W.work.cats : [])]) { tmp.copy(c); b.worldToLocal(tmp); const h = b.userData.head, y = Math.max(-1.1, Math.min(1.1, Math.atan2(tmp.x, tmp.z))); h.rotation.y += (y - h.rotation.y) * Math.min(1, dt * 2.5); const bl = (time + b.position.x) % 4.7 < .14 ? .08 : .72; b.userData.eyes.forEach(e => { e.scale.y = bl; }); }
    W.scarabs.forEach((s, i) => { s.position.y = [.3, .25, .22][i] + Math.sin(time * 1.6 + i) * .02; });
    lidT += (lidGo - lidT) * Math.min(1, dt * 1.6); W.lid.position.x = lidT * 1.35; W.lid.rotation.z = -lidT * .12; W.inner.material.opacity = lidT; W.links.frame(dt, time, lidT, camera, over, calm); setShine(calm ? -1 : time * .16 % 1.9 - .4);
    const so = open ? 1 : 0; W.slab.position.y += (-so * 3 - W.slab.position.y) * Math.min(1, dt * .9);
    if (z < -39) {
      const b = time * (calm ? 1 : 7.4), P = W.part; W.ball.rotation.y = time * .8;
      P.body.position.y = .95 + Math.abs(Math.sin(b / 2)) * .09; P.body.rotation.z = Math.sin(b / 2) * .1; P.head.rotation.set(Math.sin(b) * .16, 0, -Math.sin(b / 2) * .14);
      P.arml.rotation.set(-1.15 + Math.sin(b) * .2, 0, .15); P.armr.rotation.set(-2.7 + Math.sin(b) * .35, 0, .25 + Math.sin(b / 2) * .3); P.legl.rotation.x = Math.sin(b / 2) * .22; P.legr.rotation.x = -Math.sin(b / 2) * .22; P.decks.forEach((d, i) => { d.rotation.y = time * (i ? 3 : -3); });
      const R = ROOMS.secret, o = W.ball.position;
      for (let i = 0; i < 90; i++) { const a = i * 2.4 + time * .5, e = Math.asin(1 - 2 * (i + .5) / 90), dx = Math.cos(a) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(a) * Math.cos(e);
        const tx = (dx > 0 ? R.x[1] - o.x : o.x - R.x[0]) / Math.abs(dx), ty = (dy > 0 ? R.h - o.y : o.y) / Math.abs(dy), tz = (dz > 0 ? R.z[1] - o.z : o.z - R.z[0]) / Math.abs(dz), t = Math.min(tx, ty, tz) - .03;
        mat.position.set(o.x + dx * t, o.y + dy * t, o.z + dz * t); mat.rotation.set(t + .03 === ty ? Math.PI / 2 * (dy > 0 ? 1 : -1) : 0, t + .03 === tx ? (dx > 0 ? -1 : 1) * Math.PI / 2 : dz > 0 ? Math.PI : 0, 0); mat.updateMatrix(); W.spots.setMatrixAt(i, mat.matrix); }
      W.spots.instanceMatrix.needsUpdate = true;
    }
    if (!high && z < -5) { if (camera.position.x > 7 && z > -34) W.projects.frame(dt, time); if (camera.position.x > 20 && W.far.visible) flyRoom.frame(dt, time); if (camera.position.x < -7 && (z > -34 || car || trip?.mine)) W.work.frame(dt, time); } W.summit.frame(dt); if (doors.length) placeExits();
    wellRoom.frame(dt, camera, time); stones?.frame(dt, camera); play?.frame(dt, camera, time);
    renderer.render(scene, camera);
  }
  const gazeV = V(0, 0, -1);

  found.forEach(i => take(i, true)); $('count').textContent = `Scarabs ${found.size} of 3`;
  $('enter').disabled = false; $('enter').textContent = 'Enter the pyramid';
  drawMap();
  const jump = STOPS.findIndex(s => s.id === location.hash.slice(1) && !s.hidden);
  if (jump > 0) { $('gate').classList.add('gone'); $('bar').hidden = $('top').hidden = false; finish(jump); }

  let last = 0, slow = 0, n = 0, running = true;
  function loop(now) {
    if (!running) return; requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); 
    // If a device struggles, draw fewer pixels rather than fewer frames
    if (last && ++n > 30) { slow = slow * .95 + (now - last) * .05; if (slow > 27 && ratio > .75 && n > 90) { ratio = Math.max(.75, ratio * .8); n = 0; slow = 0; size(); } }
    last = now; frame(dt);
  }
  requestAnimationFrame(loop);
  Object.assign(window, { tomb: { go, visit, frame, act, take, turn, renderer, W, wellRoom, flyRoom, finish, rideTo, STOPS, get car() { return car; }, camera, stop() { running = false; }, get stones() { return stones; }, get trip() { return trip; }, get play() { return play; }, byId } });
}

start().catch(e => { console.warn('3D view unavailable', e); plain(); });
