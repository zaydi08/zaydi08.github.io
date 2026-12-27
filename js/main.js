// The tour: camera, stops, and what happens when you touch things.
import * as THREE from '../lib/three.module.min.js';
import { buildWorld, ROOMS } from './world.js';
import { NODE, LINKS, CROSS, POOL, DIR, OPPOSITE, isPassage, follow } from './route.js';
import { FACTS, LINES, ASIDES } from './maze.js';
import { makeSurroundings, moodMixer } from './materials.js';
import { breathe, damp, makeMirror, makePuffs, makeShaft } from './effects.js';
import { moveCat } from './cats.js';
import { makeHover } from './hover.js';
import { makePost } from './post.js';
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
  { id: 'passages', name: 'The winding passages', node: 'b4_3', look: [20, 1.6, -46] },
  { id: 'summit', name: 'The summit', text: 'Best view in Egypt. The stars will talk if you ask.', node: 'summit', look: [7.5 - .8 * 20, 59.2, -35 - .6 * 20] },
];
// Where the mine cart stops, in order. `scroll` is the card in index.html it opens.
const RIDE = [
  { name: 'The mine' },
  { name: 'Stray Studios', text: 'Freelance web developer. January 2026 to now.', scroll: 'stray-studios' },
  { name: 'Pulsar Microelectronics', text: 'Software engineering intern. May to August 2026.', scroll: 'pulsar' },
  { name: 'CS 128', text: 'Teaching assistant, University of Illinois. December 2026 to now.', scroll: 'cs-128' },
  { name: 'Coming next', text: 'Still digging this one.' },
];
const CAT = ['The cat allows it.', 'The cat has reviewed your code. The cat has notes.', 'The cat was worshipped here once. It has not forgotten.', 'The cat knows the way through the passages. It will not be telling you.', 'You have petted the cat enough. The cat disagrees.'];

const MASTER = ['The station master has checked your ticket. It is a leaf. It will do.', 'The 3 o’clock cart left in 2560 BC. The next one is yours.', 'Keep your paws inside the cart.'];
const SOON = ['Something is glowing in there. The builder says two more weeks.', 'You knocked. Something knocked back.'];

// Each verdict tips the scales: 1 lifts the feather, -1 lifts the resume
const VERDICTS = [[1, 'Heavier than a feather. The scales would like an interview.'], [-1, 'Lighter than a feather. Too many buzzwords, not enough stone.'], [1, 'This one lists C++. The scales are listening.'], [-1, 'The feather has more experience.']];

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
  // Three levels of quality. low: straight to the screen. medium: glow and grade. high: also corner shade and mirror water.
  // Add ?quality=low (or medium, or high) to the address to hold one still. Otherwise it steps down by itself if frames run long.
  const asked = new URLSearchParams(location.search).get('quality'), fixed = ['low', 'medium', 'high'].includes(asked), able = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  let tier = fixed ? asked : !able || navigator.deviceMemory <= 2 ? 'low' : small || navigator.maxTouchPoints > 1 && navigator.hardwareConcurrency <= 4 ? 'medium' : 'high'; const low = small || tier === 'low';
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6); const post = makePost(renderer), mirror = makeMirror(renderer);
  function setTier(t) { tier = t; post.setup({ samples: 4, ao: t === 'high' }); if (t === 'low') post.free(); root.classList.toggle('post', t !== 'low'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 900);
  await Promise.all([document.fonts.load('40px Glyphs', '𓂀'), document.fonts.load('40px Bevan'), document.fonts.load('40px Zilla'), document.fonts.load('40px Carved')]);
  const W = buildWorld(scene, { low }), P = W.puffs = makePuffs(scene, low), D = W.desert, H = makeHover(scene, calm), mix = moodMixer(), mood = mix.now; W.work.mine.puffs = D.puffs = P;

  // ---------- Light ----------
  const hemi = new THREE.HemisphereLight(0xffd9a8, 0x5a3a20, .5); scene.add(hemi);
  const around = makeSurroundings(renderer, D.skySource), airIn = around.inside, airGate = around.outside(); D.setTime(1); const airTop = around.outside(); D.setTime(0);
  W.inside.traverse(o => { const m = o.material; if (m?.metalness === 1 && !m.envMap) { m.envMap = airIn; m.envMapIntensity = 1.3 * (m.envMapIntensity || 1); } }); // gold always has torchlight to reflect, however dark the room
  const lamps = Array.from({ length: small ? 4 : 5 }, () => { const l = new THREE.PointLight(0xffb67c, 0, 18, 1.65); l.userData = { on: 0 }; scene.add(l); return l; });
  const beam = new THREE.SpotLight(0xffe0ae, 0, 24, .5, .7, 1.2); beam.castShadow = true; beam.shadow.mapSize.setScalar(low ? 768 : 1024); beam.shadow.bias = -.002; beam.shadow.normalBias = .03; scene.add(beam, beam.target);
  const hand = new THREE.PointLight(0xffc27a, 0, 6, 1.6); scene.add(hand);
  const shaft = makeShaft(low ? 260 : 620); scene.add(shaft.cone, shaft.dust);
  // x, y, z, strength, colour. Warm where people gather, cold where they don't.
  const BEAMS = { hall: [0, 8, -24.6, 210, 0xffdfae], projects: [24.4, 7, -25, 140, 0xffe2ba], wikipulse: [28, 7.2, -10.4, 70, 0x9fe8f0], physics: [29.4, 8.4, -40.4, 135, 0xffe0b0], flyover: [42.6, 8.6, -24.6, 95, 0xffd9b0], work: [-20.6, 6, -25, 140, 0xffdcae], treasury: [-18, 7, -41.8, 240, 0xffcf80], burial: [0, 5.6, -46.4, 85, 0xb4ccff], pool: [-14.4, 5.6, -60.4, 120, 0xa8d4ff] };
  // The cave roof over a stop in the mine. `k` fades the light in.
  function caveLight(n, k = 1) { const a = W.work.looks[n], f = W.work.mine.halts[n]; W.work.mine.seat(f, beam.position); beam.target.position.copy(a).y -= .6; beam.position.lerp(a, n === 4 ? .3 : .42).y += 2.1; beam.angle = .78; beam.intensity = 38 * k; beam.color.set(0xffdca8); shaft.cone.visible = false; shaft.beam.k.value = 0; }
  let beamK = 0;
  function setBeam(id, k = 1) {
    const b = BEAMS[id], q = id === 'physics'; beamK = b ? b[3] : 0; beam.intensity = beamK * k; shaft.cone.visible = !!b && id !== 'flyover'; shaft.beam.k.value = shaft.cone.visible ? k : 0; if (!b) return;
    beam.color.set(b[4]); shaft.beam.tint.copy(beam.color); beam.position.set(b[0], b[1] - .05, b[2]); beam.target.position.set(b[0] - (q ? 1.6 : 0), 0, b[2] - (q ? 1.4 : .4)); beam.angle = q ? .72 : .45; shaft.aim(beam.position, beam.target.position, .4, b[1] * (q ? .55 : .3));
  }

  // ---------- Camera ----------
  const at = STOPS.map(s => V(...NODE[s.node]));
  const pos = V(...NODE.start), aim = V(...STOPS[0].look), turn = { x: 0, y: 0, vx: 0, vy: 0 };
  let here = 0, spot = STOPS[0].node, trip = null, time = 0;
  const shown = () => STOPS, tmp = V();
  // `cross` is the crossing the visitor stands at in the passages, `facing` the way they look from it
  let cross = null, facing = 'e'; const walked = new Set(), PASS = STOPS.findIndex(s => s.id === 'passages'), crossing = id => CROSS[id] || POOL;

  function route(a, b) {
    const prev = { [a]: null }, q = [a], wind = isPassage(a) || isPassage(b); // the passages are never a short cut
    while (q.length) { const n = q.shift(); if (n === b) break; for (const [x, y] of LINKS) { const m = x === n ? y : y === n ? x : null; if (m && !(m in prev) && (wind || !isPassage(m))) { prev[m] = n; q.push(m); } } }
    const out = []; for (let n = b; n; n = prev[n]) out.unshift(n); return out;
  }
  function go(i) {
    const s = STOPS[i]; if (!s) return;
    while (trip?.mine) trip.done();
    if (trip) trip.done();
    if (car) return i === here ? rideTo(0) : hopOff(() => go(i), i);
    $('map').hidden = true; $('mapbtn').setAttribute('aria-expanded', false); if (cross && i === PASS) { turn.x = turn.y = 0; return; }
    if (spot === s.node) { turn.x = turn.y = 0; return; }
    $('gate').classList.toggle('gone', i !== 0); hush();
    $('bar').hidden = $('top').hidden = i === 0; if (cross) return blink(() => finish(i), i); // out of the passages in one step, from however deep
    $('tools').replaceChildren(); if (!here && s.id !== 'summit') wake();
    $('plate').children[0].textContent = s.name; $('plate').children[1].textContent = 'On the way…';
    glide(s.node, V(...s.look), () => finish(i), i);
  }
  // Follow the route to a node, end up facing `target`, then run `done`
  function glide(node, target, done, i = here, stop, way) {
    clearExits(); swivel = null; const names = way || route(spot, node); if (calm) { for (const S of W.maze.slabs) if (S.link.every(n => names.includes(n))) S.t = 9; return done(); }
    const pts = names.map(n => V(...NODE[n])); if (pts.length === 1) return done(); pts[0] = pos.clone(); if (stop) pts[pts.length - 1] = stop;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = curve.getLength(), narrow = names.some(isPassage); let hold = 0;
    for (const S of W.maze.slabs) if (S.t < 0 && S.link.every(n => names.includes(n))) { S.t = 0; if (S.g.position.distanceToSquared(pos) < 90) { hold = 1.5; sound.grind(2); } } // a stone in the way: wait for it, unless it is far enough off to be open in time
    trip = { to: i, curve, len, hold, narrow, t: 0, dur: narrow ? Math.min(12, .9 + len / 3.2) : Math.min(node === 'summit' || spot === 'summit' ? 13 : 8.5, 1.5 + len / 7), from: gaze(), look: target.clone().sub(pts.at(-1)).normalize(), done };
    heading(trip); setTimeout(() => { if (trip) sound.steps(trip.dur); }, hold * 1000);
  }
  // How the visitor turns on the way. Turns are kept as angles, so facing right about never flips the view, and a
  // big one gets more time. If looking where you walk would mean spinning round and back again, you back out instead.
  const yawOf = v => Math.atan2(-v.x, -v.z), near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b)), S01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function heading(s) {
    let turned = 0, y = steer.yaw = s.y0 = yawOf(s.from), t1 = 0; steer.tilt = s.p0 = Math.asin(s.from.y); steer.vy = steer.vt = 0; const end = yawOf(s.look), n = Math.max(2, Math.ceil(s.len)), a = V(), b = V();
    for (let i = 1; i <= n; i++) { s.curve.getPointAt((i - 1) / n, a); s.curve.getPointAt(Math.min(1, i / n), b).sub(a); if (Math.hypot(b.x, b.z) < .05) continue; const q = near(yawOf(b), y); if (i === 1) t1 = Math.abs(q - y); turned += Math.abs(q - y); y = q; }
    const t2 = Math.abs(near(end, y) - y), straight = Math.abs(near(end, s.y0) - s.y0); s.back = !s.narrow && s.len < 30 && straight < 2 && turned + t2 - straight > 2.9;
    s.turnIn = Math.max(.25 * s.dur, t1 * .95); s.turnOut = Math.max(.28 * s.dur, t2 * .95); if (s.back) s.dur = Math.max(s.dur, straight * 1.2); else s.dur = Math.max(s.dur, (s.turnIn + s.turnOut) * .8);
  }
  // Eases the view toward an angle: no jolt at either end, and never faster than a head turns
  function swing(key, v, want, dt) { if (!dt) return; const T = .16, w = 2 / T, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = Math.max(-1.6 * T, Math.min(1.6 * T, steer[key] - want)), to = steer[key] - c, q = (steer[v] + w * c) * dt; steer[v] = (steer[v] - w * q) * e; steer[key] = to + (c + q) * e; }
  // `way` is where the path leads, `a` how far the visitor has turned to it, `b` how far they have turned from it to what they came to see
  function face2(s, way, a, b, dt, out) {
    let yaw, tilt; const p1 = Math.asin(s.look.y);
    if (way) { s.wy = near(yawOf(way), s.wy ?? s.y0); if (b > 0) s.ey ??= near(yawOf(s.look), s.wy); yaw = s.y0 + (s.wy - s.y0) * a; tilt = s.p0 + (Math.atan2(way.y, Math.hypot(way.x, way.z)) - s.p0) * a; if (b > 0) { yaw += (s.ey - yaw) * b; tilt += (p1 - tilt) * b; } }
    else { yaw = s.y0 + (near(yawOf(s.look), s.y0) - s.y0) * a; tilt = s.p0 + (p1 - s.p0) * a; }
    swing('yaw', 'vy', yaw, dt); swing('tilt', 'vt', tilt, dt); const c = Math.cos(steer.tilt); return out.set(-Math.sin(steer.yaw) * c, Math.sin(steer.tilt), -Math.cos(steer.yaw) * c);
  }
  // Cut to black and back
  function blink(then, to = here) { hush(); clearExits(); swivel = null; if (calm) return then(); $('tools').replaceChildren(); $('map').hidden = true; trip = { cut: true, to, t: 0, dur: .4, from: gaze(), done: () => { trip = null; then(); fade = 1; } }; }

  // ---------- The winding passages ----------
  const SIDES = ['n', 'e', 's', 'w'], TURNS = ['Straight on', 'Right', 'Back', 'Left'];
  function stand(id, side) {
    const c = crossing(id); trip = null; here = PASS; nook = null; cross = spot = id; facing = c.tablet ? c.tablet[0] : id === 'pool' ? 'w' : side; pos.set(...NODE[id]); const [x, z] = DIR[facing]; aim.set(pos.x + x * 6, id === 'pool' ? 1.35 : 1.62, pos.z + z * 6);
    turn.x = turn.y = turn.vx = turn.vy = 0; swivel = null; setBeam(id === 'pool' ? 'pool' : ''); D.openGate(true); settleRooms('passages'); try { history.replaceState(null, '', '#passages'); } catch {} plate(); signs();
  }
  const mark = way => { for (let i = 1; i < way.length; i++) if (isPassage(way[i]) && isPassage(way[i - 1])) walked.add([way[i - 1], way[i]].sort().join('|')); };
  function walk(side) { // take one of the ways out of this crossing
    if (trip) return; const f = follow(cross, side), end = f.end || (f.door.pool && 'pool'); mark(f.path); hush(); $('tools').replaceChildren(); $('plate').children[1].textContent = ASIDES[(walked.size * 3) % ASIDES.length];
    if (end) { const c = crossing(end), d = DIR[c.tablet ? c.tablet[0] : end === 'pool' ? 'w' : f.side], q = V(...NODE[end]); return glide(end, q.clone().add(tmp.set(d[0] * 6, -.1, d[1] * 6)), () => stand(end, f.side), PASS, null, f.path); }
    const i = byId(f.door.stop), s = STOPS[i], way = [...f.path, ...route(f.door.node, s.node).slice(1)]; cross = null; $('plate').children[0].textContent = s.name; $('plate').children[1].textContent = 'On the way…'; glide(s.node, V(...s.look), () => finish(i), i, null, way);
  }
  function enter(id) { // in through one of the side doors
    if (trip) return; const c = CROSS[id], side = OPPOSITE[Object.keys(c.ways).find(k => c.ways[k].node)], way = route(spot, id), [x, z] = DIR[side]; mark(way); hush(); $('tools').replaceChildren(); $('plate').children[0].textContent = STOPS[PASS].name; $('plate').children[1].textContent = 'Mind your head…';
    glide(id, V(c.x + x * 6, 1.6, c.z + z * 6), () => stand(id, side), PASS, null, way);
  }
  // ---------- Torches that catch as someone comes ----------
  const hallT = W.torches.filter(t => Math.abs(t.p.x) < 8.3 && t.p.z < -15.9 && t.p.z > -34.3 && t.p.y > .5).sort((a, b) => b.p.z - a.p.z), queue = []; let woken = calm, hallLit = 1;
  if (!calm) for (const t of W.torches) if (t.passage) t.lit = 0;
  const douse = () => { if (calm || woken) return; for (const t of hallT) t.lit = 0; hallLit = 0; };
  function wake() { D.openGate(calm); if (calm || woken) return; douse(); sound.grind(2.2); setTimeout(() => sound.slam(), 2300); }
  function ignite(t) { t.lit = Math.max(t.lit, .01); t.catching = true; t.flare = 1.1; sound.ignite(); P.sparks(t.p, 7, V(0, 1.6, 0), 1.2); }
  function kindle(dt) {
    if (!woken && camera.position.z < -8.5 && camera.position.z > -40 && Math.abs(camera.position.x) < 9 && hallT[0].lit < .01) { woken = true; hallT.forEach((t, i) => queue.push([.15 + i * .21, t])); } // one by one, away down the hall
    for (let i = queue.length; i--;) { queue[i][0] -= dt; if (queue[i][0] <= 0) { ignite(queue[i][1]); queue.splice(i, 1); } }
    let n = 0; for (const t of W.torches) { if (t.passage && !t.lit && !t.hid && W.maze.group.visible && t.p.distanceToSquared(camera.position) < (t.reach || 58)) ignite(t); if (t.catching) { t.lit += (1 - t.lit) * damp(5, dt); if (t.lit > .995) { t.lit = 1; t.catching = false; } } t.flare *= Math.exp(-4 * dt); breathe(t, time, calm); }
    for (const t of hallT) n += t.lit; hallLit = n / hallT.length;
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
  function hop(to, look, dur, n, done) { const mid = pos.clone().lerp(to, .55); mid.y = Math.max(pos.y, to.y) + .28; const curve = new THREE.CatmullRomCurve3([pos.clone(), mid, to.clone()]); trip = { mine: true, steady: true, n, to: here, curve, len: curve.getLength(), t: 0, dur, from: gaze(), look: look.clone().normalize(), done }; heading(trip); }
  function roll(n) {
    const a = mine.at, b = mine.halts[n], len = Math.abs(b - a), end = mine.seat(b, V());
    trip = { mine: true, ride: true, n, to: here, a, b, t: 0, dur: Math.min(11, 1.8 + len / 8), from: gaze(), look: n ? W.work.looks[n].clone().sub(end).normalize() : V(-1, -.05, 0).normalize(), done: () => arrive(n) };
    steer.yaw = trip.y0 = yawOf(trip.from); steer.tilt = trip.p0 = Math.asin(trip.from.y); steer.vy = steer.vt = 0; sound.rails(trip.dur);
  }
  function arrive(n) {
    trip = null; mine.place(mine.halts[n]); turn.x = turn.y = turn.vx = turn.vy = 0;
    if (!n) { car = 0; nook = null; if (calm) return finish(here); mine.seat(mine.halts[0], pos); setBeam('work'); return hop(at[here], V(...STOPS[here].look).sub(at[here]), 1.3, 0, () => finish(here)); }
    car = n; nook = 'stop' + n; mine.seat(mine.halts[n], pos); aim.copy(W.work.looks[n]); caveLight(n); plate(); signs();
  }
  // Leaving the mine from the bottom: cut to black, then walk out of the yard
  function hopOff(then, to) {
    const out = () => { trip = null; car = 0; nook = null; mine.place(mine.halts[0]); pos.copy(at[here]); camera.position.copy(pos); camera.lookAt(0, 1.7, -25); setBeam('work'); fade = 1; then(); };
    hush(); clearExits(); swivel = null; if (calm) { fade = 0; return out(); }
    $('tools').replaceChildren(); $('map').hidden = true; trip = { cut: true, to, t: 0, dur: .45, from: gaze(), done: out };
  }
  const riding = () => STOPS[here].id === 'work' && (!trip || trip.mine);
  function finish(i) {
    cross = null; if (i === PASS) return stand('b4_3', 'e'); if (car || mine.at !== mine.halts[0]) { car = 0; mine.place(mine.halts[0]); }
    trip = null; here = i; nook = null; spot = STOPS[i].node; pos.copy(at[i]); aim.set(...STOPS[i].look); turn.x = turn.y = turn.vx = turn.vy = 0; swivel = null;
    const s = STOPS[i]; setBeam(s.id); plate();
    if (i) try { history.replaceState(null, '', '#' + s.id); } catch {}
    signs(); settleRooms(s.id); if (i) D.openGate(true); reveal = calm ? 0 : Math.max(reveal, .5);
  }
  let reveal = 0; const settleRooms = id => { stones?.active(id === 'physics'); wellRoom.active(id === 'wikipulse'); flyRoom.active(id === 'flyover'); play?.active(id === 'treasury'); };
  // ---------- Signs on the ways out ----------
  const EXITS = {
    hall: [['work', 'Work', -7.8, 2.6, -25], ['projects', 'Projects', 7.8, 2.6, -25], ['treasury', 'Treasury', -2.7, 1, -33], ['burial', 'Burial chamber', 2.7, 1, -33], ['@a0_2', 'Side passage', 1.7, 2, -8]],
    projects: [['physics', 'Physics engine', 28, 2.2, -31.5], ['flyover', 'Flyover', 33, 2.1, -25], ['wikipulse', 'WikiPulse', 28, 2.2, -18.5], ['hall', 'Back to the hall', 11, 2, -25]],
    wikipulse: [['physics', 'Physics engine', 29.2, 2, -20], ['projects', 'Project hall', 26.8, 2, -20], ['@a4_0', 'Side passage', 21.2, 1.7, -14.2]], physics: [['wikipulse', 'WikiPulse', 26.8, 2, -30], ['projects', 'Project hall', 29.2, 2, -30], ['@b6_0', 'Passages', 20.2, 1.7, -35.8]], flyover: [['projects', 'Project hall', 33, 2, -28]],
    work: [['hall', 'Back to the hall', -11, 2, -25]], treasury: [['hall', 'Back to the hall', -6, 2.6, -36]],
    burial: [['treasury', 'Treasury', -1, 2.3, -39.5], ['hall', 'Back to the hall', 1, 2.9, -38], ['summit', 'Climb to the summit', 0, 2.6, -36], ['passages', 'Winding passages', 6.4, 1.8, -46]],
    summit: [['hall', 'Back inside', 6, 53, -20]],
  };
  let doors = [];
  const clearExits = () => { doors = []; $('exits').replaceChildren(); };
  const addExit = (text, p, f, cls = '') => { const e = document.createElement('button'); e.textContent = text; e.onclick = f; e.dataset.t = text; e.className = cls; $('exits').append(e); doors.push({ e, p }); };
  function signs() {
    clearExits(); const id = STOPS[here].id;
    if (cross) { const c = crossing(cross); for (const side of Object.keys(c.ways)) { const f = follow(cross, side), [x, z] = DIR[side]; addExit(f.door && !f.door.pool ? f.door.name : TURNS[(SIDES.indexOf(side) - SIDES.indexOf(facing) + 4) % 4], V(c.x + x * 1.9, 1.05, c.z + z * 1.9), () => walk(side), 'way'); } return; }
    if (nook && id !== 'treasury') return; // the bar already says where these lead
    for (const [to, text, ...p] of EXITS[id] || []) addExit(text, V(...p), () => to[0] === '@' ? enter(to.slice(1)) : go(byId(to)));
  }
  function placeExits() {
    const w = innerWidth, h = innerHeight, bar = $('bar').offsetTop || h, used = [];
    for (const d of doors) {
      d.w ??= d.e.offsetWidth; const q = tmp.copy(d.p).project(camera), back = q.z > 1, local = d.p.clone().applyMatrix4(camera.matrixWorldInverse);
      let x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h, edge = '';
      if (back || x < d.w / 2 + 12 || x > w - d.w / 2 - 12) { const right = d.right = Math.abs(local.x) > .12 * Math.abs(local.z) ? local.x > 0 : d.right ?? used.filter(u => u.x < w / 2).length > used.length / 2; /* straight behind: the emptier side, and it stays there */ edge = right ? 'r' : 'l'; x = right ? w - d.w / 2 - 12 : d.w / 2 + 12; if (back || nook || camera.aspect < 1 && STOPS[here].id === 'burial') y = bar - 34; } // on a phone, clear of the coffin and its coins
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
    if (cross) { const c = crossing(cross), n = c.tablet ? c.tablet[1] : cross === 'pool' ? 2 : -1; $('plate').children[1].textContent = LINES[cross] || ASIDES[Math.abs(c.x * 7 + c.z * 3 | 0) % ASIDES.length]; if (n >= 0) b('Fun fact', () => act('fact', n), 'lead'); b('Get me out', () => go(byId('hall'))); }
    if (s.id === 'summit') b('Ask the stars', () => act('stars'));
    const last = n === list.length - 1; $('next').children[0].textContent = last ? 'Start over' : s.id === 'work' && !car ? 'Hop in' : car && car < 4 ? 'Ride on' : 'Next'; $('next').setAttribute('aria-label', last ? 'Back to the first room' : s.id === 'work' && !car ? 'Hop in the mine cart' : 'Next stop');
    $('progress').style.width = `${(n + car / 5) / (list.length - 1) * 100}%`;
    drawMap();
  }
  $('next').onclick = () => { if (riding()) { if (trip) { while (trip) trip.done(); return; } if (car < 4) return rideTo(car + 1); } const l = shown(), n = l.indexOf(STOPS[trip ? trip.to : here]); go(STOPS.indexOf(l[n === l.length - 1 ? 1 : n + 1])); };
  $('back').onclick = () => { if (riding()) { const k = trip ? trip.n : car; if (k) return rideTo(k - 1); } const l = shown(), n = l.indexOf(STOPS[trip ? trip.to : here]); go(STOPS.indexOf(l[Math.max(0, n - 1)])); };
  $('enter').onclick = () => go(1);

  // ---------- Map ----------
  const PLAIN = { hall: 'About me', projects: 'What I’ve built', work: 'Where I’ve worked', treasury: 'Math, music, books', burial: 'Contact', passages: 'Fun facts' };
  const LINE = `<path d="M${mine.path.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#7b4d28" stroke-width="1.3" stroke-dasharray="1.6 1.1"/>${mine.stops.slice(1).map(p => `<circle cx="${p[0]}" cy="${p[2]}" r="1.9" fill="#1f4f95"/>`).join('')}`;
  function drawMap() {
    const r = Object.entries(ROOMS).filter(([k]) => k !== 'pool' || [...walked].some(w => w.includes('pool'))).map(([k, { x, z }]) => `<rect class="room" x="${x[0]}" y="${z[0]}" width="${x[1] - x[0]}" height="${z[1] - z[0]}" fill="${{ hall: '#c0862f', well: '#1d8a86', stones: '#9c2a1b', sky: '#b8447f', tomb: '#173f86', treasury: '#8a3f7a', pool: '#1d6a8a', work: '#1f4f95', projects: '#c4553a' }[k] || '#8a6330'}"/>`).join('');
    const p = here && STOPS[here].id !== 'summit' ? pos : { x: 0, z: STOPS[here].id === 'summit' ? -42 : 1 };
    $('map').innerHTML = `<svg viewBox="-69 -70 119 76" role="img" aria-label="Floor plan of the pyramid">${r}${LINE}${[...walked].map(w => { const [a, b] = w.split('|').map(crossing); return `<path class="walked" d="M${a.x} ${a.z}L${b.x} ${b.z}"/>`; }).join('')}<circle cx="${p.x}" cy="${Math.min(p.z, 1)}" r="1.5" fill="#fff" stroke="#2a1709" stroke-width=".7"/></svg><ul>${shown().filter(s => !s.inside).map(s => `<li><button data-i="${STOPS.indexOf(s)}" ${STOPS[here] === s || STOPS[here].inside === s.id ? 'aria-current="true"' : ''}>${s.name}${PLAIN[s.id] ? `<small>${PLAIN[s.id]}</small>` : ''}</button></li>`).join('')}</ul>`;
  }
  $('map').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
  $('mapbtn').onclick = () => { const h = ($('map').hidden = !$('map').hidden); $('mapbtn').setAttribute('aria-expanded', !h); };
  $('sound').onclick = () => { const on = sound.toggle(); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); };

  // ---------- Things you can touch ----------
  let sayT; const hush = () => { $('say').hidden = true; };
  function say(t, ms = 5200) { delete $('say').dataset.label; $('say').textContent = t; $('say').hidden = false; clearTimeout(sayT); sayT = setTimeout(hush, ms); }
  function scroll(node, small) { $('paper').replaceChildren(node); $('scroll').classList.toggle('card', !!small); if (!$('scroll').open) $('scroll').showModal(); $('scroll').scrollTop = $('paper').scrollTop = 0; sound.stone(small ? .2 : .4); }
  $('shut').onclick = () => $('scroll').close();
  $('scroll').onclick = e => { if (e.target === $('scroll')) $('scroll').close(); };
  $('paper').addEventListener('click', e => { const a = e.target.closest('a[data-stop]'); if (a) { e.preventDefault(); $('scroll').close(); go(byId(a.dataset.stop)); } });
  let lidGo = 0, pets = 0, weighed = 0, knocks = 0, chats = 0;
  function act(a, i) {
    if (a === 'fact') { sound.chime(); say(FACTS[i].text, 8000); return void ($('say').dataset.label = `Fun fact ${i + 1} of ${FACTS.length}`); }
    if (a === 'under') { sound.purr(); return say('You looked. The cat respects that.'); }
    if (a === 'cat') { W.boss.userData.pet = 1; say(CAT[pets++ % CAT.length]); sound.purr(); return; }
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
    if (a === 'master') { W.work.master && (W.work.master.userData.pet = 1); sound.purr(); return say(MASTER[chats++ % MASTER.length]); }
    if (a === 'weigh') { const [side, t] = VERDICTS[weighed++ % VERDICTS.length]; W.work.weigh(side); sound.stone(.3); return say(t); }
    if (a === 'fractions') return scroll(fractions());
    if (a === 'stars') return W.summit.toggle() ? say('The ancients saw gods up here. I see other things.') : hush();
    if (a === 'topcat') return say('It walked. It will not be taking questions.');
    if (a === 'link') { const L = W.links.all[i].a; if (L.dataset.icon === 'email') say(L.href.replace('mailto:', '')); return L.click(); }
    if (a === 'write') return scroll(writer());
    if (a === 'contact') { if (!lidGo) { lidGo = 1; W.coffin.open(calm); sound.grind(3.2); hush(); setTimeout(() => { sound.chime(); if (STOPS[here].id === 'burial' && !trip) plate(); }, calm ? 0 : 2300); } return; }
    const src = $(a); if (src) { const n = src.cloneNode(true); n.removeAttribute('id'); scroll(n, n.classList.contains('bit')); }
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
  W.coffin.onStop = () => sound.slam();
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
    if (h && !cross !== (h.object.userData.act !== 'fact')) return { wall: wall || h }; // from the passages, a room beyond is a way to walk, and the other way round
    if (h && h.distance < lim && !(block && block.distance < h.distance)) return { ...h, thing: h.object.userData };
    if (block) return { ...block, block: true };
    return { wall };
  }
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); turn.vx = turn.vy = 0; down = { x: e.clientX, at: performance.now(), y: e.clientY, tx: turn.x, ty: turn.y, moved: 0 }; cast(e); });
  view.addEventListener('pointermove', e => {
    cast(e); seen = e.pointerType === 'mouse';
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.hypot(dx, dy));
    if (down.moved > 6) { const k = 1.5 / Math.min(innerWidth, 900), lim = here ? 9 : .5; const ox = turn.x, oy = turn.y, now = performance.now(), gap = Math.max(.008, (now - down.at) / 1000); down.at = now; turn.x = Math.max(-lim, Math.min(lim, down.tx + dx * k * 1.4)); turn.y = Math.max(-.75, Math.min(.85, down.ty + dy * k)); turn.vx += ((turn.x - ox) / gap - turn.vx) * .4; turn.vy += ((turn.y - oy) / gap - turn.vy) * .4; }
  });
  const up = e => {
    if (!down) return; const m = down.moved; if (performance.now() - down.at > 90 || m <= 6) turn.vx = turn.vy = 0; down = null; if (m > 6 || trip || !here) return;
    cast(e); const u = under();
    if (u.object && u.thing) { H.tap(u.object); for (const o of u.thing.of || []) if (o.userData.head) o.userData.pet = 1; }
    if (u.thing) act(u.thing.act, u.thing.i); else if (STOPS[here].id === 'physics' && stones && (u.block || !u.wall || !door(u.wall.point))) { const d = ray.ray.direction; if (u.block || u.wall?.point.y > .1) stones.throw(ray.ray.origin, d); }
    else if (u.wall && STOPS[here].id !== 'physics') door(u.wall.point);
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', () => { down = null; }); view.addEventListener('pointerleave', () => { seen = false; });
  // Tapping into a corridor walks you there
  const REGION = { well: 'wikipulse', wikiway: 'wikipulse', stones: 'physics', physway: 'physics', sky: 'flyover', flyway: 'flyover', projects: 'projects', east: 'projects', work: 'work', west: 'work', hall: 'hall', entry: 'hall', tomb: 'burial', north: 'burial', treasury: 'treasury', side: 'treasury' };
  const PAIR = { flyway: 'projects', wikiway: 'projects', physway: 'projects', east: 'hall', west: 'hall', north: 'hall', side: 'burial' };
  function door(p) {
    if (cross) { tmp.copy(p).sub(camera.position).setY(0).normalize(); const side = Object.keys(crossing(cross).ways).find(k => DIR[k][0] * tmp.x + DIR[k][1] * tmp.z > .72); if (side) walk(side); return !!side; }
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
  let fov = 60; const steer = { yaw: 0, tilt: 0, vy: 0, vt: 0 }, rest = new THREE.Quaternion(), straight = new THREE.Quaternion(), was = new THREE.Quaternion(); let landing = false, lean = 0, quake = 0;
  function size() {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); post.size(Math.floor(w * ratio), Math.floor(h * ratio)); camera.aspect = w / h; camera.fov = fov = w / h < .8 ? 78 : w / h < 1.3 ? 68 : 58; camera.updateProjectionMatrix();
    shaft.uniforms.px.value = W.flames.embers.material.uniforms.px.value = h * ratio;
  }
  addEventListener('resize', size); setTier(tier); size();
  // One kind of fog in both places, so walking in never needs new shaders: thick air inside, and below zero a haze that starts far out over the dunes
  THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('float fogFactor = 1.0 -', 'float fogFactor = fogDensity < 0. ? smoothstep( 70., 420., vFogDepth ) : 1.0 -');
  const fog = scene.fog = new THREE.FogExp2(0xc98a58, -1), look = V(), at2 = V();
  let faded = 0; const caveLight2 = (n, k) => n ? caveLight(n, k) : (setBeam('work'), beam.intensity *= k);
  const ease = x => Math.min(1, x * x * x * (x * (x * 6 - 15) + 10)); // starts and stops with no jolt
  const stroll = (x, a) => { a = Math.min(.4, a); const f = x => x < a ? x * x / (2 * a) : x > 1 - a ? 1 - a - (1 - x) ** 2 / (2 * a) : x - a / 2; return Math.min(1, f(x) / (1 - a)); }; // an even walk, for narrow places
  // Which room's air the camera is in
  const AIR = { entry: 'entry', hall: 'hall', east: 'projects', projects: 'projects', flyway: 'sky', sky: 'sky', physway: 'stones', stones: 'stones', wikiway: 'well', well: 'well', west: 'work', work: 'work', north: 'tomb', side: 'treasury', treasury: 'treasury', tomb: 'tomb', pool: 'pool' }; let air = 'gate', first = true;
  function breath(c, high) { if (high) return 'summit'; if (c.z > 1.6) return 'gate'; if (c.y < -1.6) return 'mine'; const k = Object.keys(ROOMS).find(k => { const r = ROOMS[k]; return c.x >= r.x[0] && c.x <= r.x[1] && c.z >= r.z[0] && c.z <= r.z[1]; }); return k ? AIR[k] : c.x < -26 ? 'mine' : 'passages'; }
  // Stones that slide out of the way: a shudder, a slow grind, a dead stop
  function shove(S, dt) {
    if (S.t < 0 || S.open === 1) return; S.t += dt; const u = Math.min(1, Math.max(0, (S.t - .35) / 1.7)), k = u ** 1.7, sh = u < 1 ? .012 : 0, far = S.up ? 3.02 : S.w; S.s.position.set((S.up ? 0 : k * far) + (Math.random() - .5) * sh, (S.up ? k * far : 0) + Math.random() * sh * .5, (Math.random() - .5) * sh); quake = Math.max(quake, u < 1 ? .35 : 0);
    if (u < 1 && Math.random() < dt * 26) { S.g.localToWorld(at2.set((Math.random() - .5) * 2.2, Math.random() < .5 ? 2.95 : .1, .25)); P.dust(at2, 1, { spread: .2, wild: .3, size: .5, life: 1.8, v: tmp.set(0, -.3, 0) }); }
    if (u === 1) { S.open = 1; quake = 1; sound.slam(); S.g.localToWorld(at2.set(0, S.up ? 2.9 : .3, .3)); P.dust(at2, 12, { spread: .8, wild: .8, size: .8, life: 2.2 }); }
  }

  function frame(dt) {
    time += dt; quake *= Math.exp(-5 * dt); was.copy(camera.quaternion); let still = true;
    if (trip) {
      const s = trip; still = false; s.age = (s.age || 0) + dt; if (s.hold > 0) s.hold -= dt; else s.t = Math.min(1, s.t + dt / s.dur); const k = s.narrow ? stroll(s.t, .9 / s.dur) : ease(s.t); let tip = 0;
      if (s.cut) { fade = s.t; look.copy(s.from); }
      else if (s.ride) {
        const q = s.t * s.t * (3 - 2 * s.t), d = s.a + (s.b - s.a) * q, v = s.t < 1 ? (s.b - s.a) * 6 * s.t * (1 - s.t) / s.dur : 0, a = S01(s.t * 4), b = S01((s.t - .6) / .4);
        mine.ride(dt, d, v, calm); mine.seat(d, pos); pos.y += mine.motion.bump * .5; tip = mine.motion.roll * .55; // the visitor feels about half of what the cart does
        face2(s, look.copy(mine.ahead(d)).sub(pos), a, b, dt, look);
        // The cart's lantern lights the way, then hands over to the cave
        if (s.t > .9) caveLight2(s.n, (s.t - .9) * 10); else { mine.lantern(d, beam.position); beam.target.position.copy(mine.ahead(d + 5)); beam.angle = .62; beam.color.set(0xffc27a); beam.intensity = 110 * Math.min(1, s.t * 8) * Math.min(1, (.9 - s.t) * 7) * (.92 + Math.sin(time * 9) * .05); shaft.cone.visible = false; shaft.beam.k.value = 0; }
      } else {
      s.curve.getPointAt(k, pos); if (!calm) pos.y += Math.sin(k * s.len * 2.1) * .035 * Math.min(1, (1 - Math.abs(k * 2 - 1)) * 6);
      s.curve.getPointAt(Math.min(1, k + 3.2 / s.len), look).sub(pos); look.y *= .5; if (look.lengthSq() < .3) look.copy(s.last || s.from); else s.last = look.clone().normalize(); look.normalize();
      if (s.steady || s.back) face2(s, null, s.steady ? k : S01(s.t * 1.15 - .05), 0, dt, look); else face2(s, look, S01(s.age / s.turnIn), S01(1 - (1 - s.t) * s.dur / s.turnOut), dt, look);
        lean += (Math.max(-.03, Math.min(.03, steer.vy * .02)) - lean) * damp(3.2, dt); tip = lean; // leans a little into each turn
      }
      camera.position.copy(pos); camera.lookAt(tmp.copy(pos).add(look)); if (tip) camera.rotateZ(tip);
      if (s.t >= 1) { landing = !s.cut; if (landing) reveal = Math.max(reveal, .8); s.done(); }
    } else {
      if (!down && !calm && (turn.vx || turn.vy)) { const lim = here ? 9 : .5; turn.x = Math.max(-lim, Math.min(lim, turn.x + turn.vx * dt)); turn.y = Math.max(-.75, Math.min(.85, turn.y + turn.vy * dt)); turn.vx *= Math.exp(-6 * dt); turn.vy *= Math.exp(-6 * dt); if (Math.hypot(turn.vx, turn.vy) < .004) turn.vx = turn.vy = 0; } // a flick carries on a little
      if (down || calm && swivel === null) swivel = null; else if (swivel !== null) { turn.x += (swivel - turn.x) * (calm ? 1 : damp(7, dt)); if (Math.abs(swivel - turn.x) < .01) swivel = null; }
      camera.position.copy(pos);
      if (!here) { camera.position.x += calm ? 0 : Math.sin(time * .11) * 2.6; camera.position.y += calm ? 0 : Math.sin(time * .17) * .3; aim.set(innerWidth < 720 ? 0 : -7, innerWidth < 720 ? 6 : 9.5, -6); }
      look.copy(aim).sub(camera.position); const yaw = Math.atan2(-look.x, -look.z) + turn.x, pitch = Math.atan2(look.y, Math.hypot(look.x, look.z)) + turn.y;
      camera.rotation.set(pitch + (calm ? 0 : Math.sin(time * .6) * .003), yaw + (calm ? 0 : Math.sin(time * .43) * .004), 0, 'YXZ'); lean = 0;
      // Arriving: whatever is left of the turn eases out instead of snapping
      if (landing) { rest.copy(camera.quaternion).invert().multiply(was); landing = false; } if (rest.w < .999999) { rest.slerp(straight, damp(4.5, dt)); camera.quaternion.multiply(rest); }
    }
    if (!still) rest.identity();
    if (reveal > 0) { reveal = Math.max(0, reveal - dt / 1.5); camera.fov = fov + (calm ? 0 : reveal * reveal * (3 - 2 * reveal) * 3.2); camera.updateProjectionMatrix(); }
    const jolt = calm ? 0 : Math.max(quake, W.coffin.shake * (here && STOPS[here].id === 'burial' ? 1 : 0)); if (jolt > .01) { camera.rotateX(Math.sin(time * 61) * jolt * .0028); camera.rotateZ(Math.sin(time * 47 + 1) * jolt * .0024); }
    camera.updateMatrixWorld();
    const z = camera.position.z, out = z > -14 && (z > 1 || !trip || STOPS[trip.to].id === 'gate' || z > -6);
    const facing = -camera.matrixWorld.elements[10];
    const c = camera.position, high = c.y > 7.9 && z < 20 && (spot === 'summit' || c.y > 9), out2 = high || z > 2.5;
    W.outside.visible = high || z > 3 || (z > -20 && facing > 0 && Math.abs(c.x) < 4); const under0 = c.y > -3.4; W.inside.visible = !high && under0 && (D.gateOpen > 0 || z < 1); W.far.visible = !high && z < -14 && c.x > .5; mine.group.visible = !high && z < -5 && c.x < 5 && (z > -34 || !!car || !!trip?.mine);
    // The passages are drawn only where one of their mouths could be in sight
    const M = W.maze; M.group.visible = W.inside.visible && (!!cross || (trip && trip.to === PASS) || (z > -20 && z < 5 && Math.abs(c.x) < 3) || c.x > 19.5 && z > -18 && c.x < 36 || c.x > 19.5 && z < -32.5 && c.x < 36 || z < -40.5 && c.x > -7 && c.x < 20 || (c.x > 1.7 && c.x < 20.5 && z > -15.5) || (c.x > 8 && c.x < 20.5 && z < -33));
    W.show(camera); // then only what the doorways let through
    // Climbing to the summit takes the sun with it
    D.setTime(calm ? +high : Math.min(1, Math.max(0, (c.y - 5) / 48)));
    // Each room has its own air, and the camera takes a moment to get used to it
    const next = car || trip?.mine ? (c.y < -1.2 || c.x < -26 ? 'mine' : 'work') : breath(c, high); if (next !== air || first) air = next; mix.toward(air, first || calm ? 1 : damp(out2 ? 2.4 : 2.9, dt)); first = false;
    const glum = air === 'hall' || air === 'entry' ? .22 + .78 * hallLit : 1;
    fog.color.copy(mood.fog); fog.density = out2 ? -1 : mood.thick; scene.background = null; renderer.setClearColor(mood.fog);
    hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.ground); hemi.intensity = mood.fill * glum; scene.environment = high ? airTop : out2 ? airGate : airIn; scene.environmentIntensity = mood.env * glum; renderer.toneMappingExposure = 1.15 * (1 - reveal * .3) * (tier === 'low' ? mood.bright : 1);
    if (!trip?.cut && fade) fade = Math.max(0, fade - dt * 2.2); if (fade !== faded) $('cut').style.opacity = faded = fade;
    if (trip && !trip.mine && !trip.cut) { beam.intensity *= 1 - damp(3, dt); shaft.beam.k.value *= 1 - damp(3, dt); const id = trip.to === PASS ? '' : STOPS[trip.to].id; if (trip.t > .6 && BEAMS[id]) setBeam(id, (trip.t - .6) / .4 * (id === 'hall' ? hallLit : 1)); }
    else if (!trip && here && STOPS[here].id === 'hall') setBeam('hall', hallLit);

    // A handful of real lights, always at the nearest flames
    kindle(dt); for (const S of W.maze.slabs) shove(S, dt);
    const near = W.torches.filter(t => t.k > .3 && t.lit > .02 && !(t.passage && (t.hid || !M.group.visible))).map(t => ({ t, d: t.p.distanceToSquared(c) + (tmp.copy(t.p).sub(c).dot(gazeV) < 0 ? 60 : 0) })).sort((a, b) => a.d - b.d).slice(0, lamps.length).map(n => n.t);
    const held = new Set(lamps.map(l => l.userData.t));
    for (const l of lamps) {
      const u = l.userData;
      if (!near.includes(u.t)) { u.on = Math.max(0, u.on - dt * 5); if (!u.on) { const n = near.find(t => !held.has(t)); held.delete(u.t); u.t = n; if (n) held.add(n); } } else u.on = Math.min(1, u.on + dt * 4);
      const t = u.t; if (!t) { l.intensity = 0; continue; } // the light sits just off the wall and swings with its flame
      l.position.copy(t.p); if (t.n) l.position.addScaledVector(t.n, .32); l.position.x += t.lean * .07; l.position.y += .12 + t.now * .06; l.position.z += t.lean * .05; l.intensity = u.on * t.now * t.k * (t.out ? 30 : 25) * mood.lamps; l.color.copy(mood.lamp);
    }
    camera.getWorldDirection(gazeV);
    // The pointer is a torch too
    const u = here && !trip && (seen || down) ? under() : null, hp = u?.point || u?.wall?.point;
    if (hp && camera.position.distanceTo(hp) < 22) { W.ink.torch.value.lerp(hp, damp(14, dt)); hand.position.copy(W.ink.torch.value).lerp(camera.position, .09); hand.intensity += (5 - hand.intensity) * damp(5, dt); } else if (cross || trip?.to === PASS && air === 'passages') { hand.position.copy(c).addScaledVector(gazeV, .5); hand.position.y -= .25; hand.intensity += (1.8 * (.93 + Math.sin(time * 9) * .04 + Math.sin(time * 5.3) * .04) - hand.intensity) * damp(4, dt); hand.color.copy(mood.lamp); } // in the passages the visitor carries a light
    else hand.intensity *= 1 - damp(4, dt);
    const t = u && !down && seen ? u.thing || (u.block && { label: 'Throw a stone' }) : null;
    if (t !== over) { over = t; view.classList.toggle('hot', !!t); $('tip').hidden = !t; if (t) $('tip').textContent = t.label; }
    H.over(t && u.thing ? u.object : null);
    if (t) $('tip').style.transform = `translate(${Math.min(innerWidth - 240, (mouse.x + 1) / 2 * innerWidth + 18)}px,${(1 - mouse.y) / 2 * innerHeight + 16}px)`;

    // Things that move by themselves
    W.flames.frame(time); W.water.material.uniforms.t.value = W.maze.water.material.uniforms.t.value = shaft.uniforms.t.value = time;
    shaft.dust.visible = z < 1 && !high && !calm; shaft.dust.material.uniforms.eye.value.copy(c); shaft.dust.material.uniforms.amb.value.copy(mood.lamp).multiplyScalar(.5);
    for (const b of W.cats) { b.getWorldPosition(at2); if (at2.distanceToSquared(c) < 900 && !calm) { let o = b; while (o && o.visible) o = o.parent; if (!o) moveCat(b, dt, time, c); } } // cats nobody can see hold still
    P.frame(dt); W.coffin.frame(dt, time, calm, P, camera); W.links.frame(dt, time, W.coffin.lift, camera, over, calm); setShine(calm ? -1 : time * .16 % 1.9 - .4);
    if (W.outside.visible) { D.frame(dt, time, c, calm); W.more.frame(dt, time, c, calm); } M.rooms.visible = true; if (M.group.visible) { M.frame(dt, calm ? 0 : time, c, air === 'passages' ? beam : null, gazeV); if (!calm && cross && Math.random() < dt * .12) sound.drip(); } sound.wind?.(out2 ? .6 : 0);
    if (!high && z < -5) { if (camera.position.x > 7 && z > -34) W.projects.frame(dt, time); if (c.x < 1 && z < -33) W.den.frame(dt, time); if (camera.position.x > 20 && W.far.visible) flyRoom.frame(dt, time); if (camera.position.x < -7 && (z > -34 || car || trip?.mine)) W.work.frame(dt, time, calm); } if (doors.length) placeExits();
    wellRoom.frame(dt, camera, time); stones?.frame(dt, camera); play?.frame(dt, camera, time);
    H.frame(dt, time);
    const pool = air === 'pool' || cross === 'pool' ? W.maze.water : air === 'well' ? W.water : null; for (const w of [W.water, W.maze.water]) if (w !== pool || tier !== 'high') w.material.uniforms.mirror.value = 0;
    if (tier === 'high' && pool) mirror.draw(scene, camera, pool);
    if (tier === 'low') { renderer.setRenderTarget(null); renderer.render(scene, camera); stats = { ...renderer.info.render }; } else stats = post.render(scene, camera, mood, time);
  }
  let stats = null;
  const gazeV = V(0, 0, -1);

  $('enter').disabled = false; $('enter').textContent = 'Enter the pyramid';
  drawMap();
  const jump = STOPS.findIndex(s => s.id === location.hash.slice(1));
  if (jump > 0) { $('gate').classList.add('gone'); $('bar').hidden = $('top').hidden = false; douse(); finish(jump); }

  // Get the rooms behind the first view ready in the background, with and without the sun, so nothing stutters on the way in.
  // First every shader, all at once. Then a few things a frame are drawn where nobody can see them, which is what makes the
  // graphics card load their pictures. A phone only does this for the way in, because it has less memory to fill early.
  const early = [W.outside, W.cell.entry, W.cell.hall, W.cell.north, W.cell.side, W.cell.east, W.cell.west], sunlit = [...early, W.cell.tomb, W.maze.group], unseen = [], WARM = 7;
  const eye = new THREE.PerspectiveCamera(1, 1, .1, 1); eye.layers.set(WARM); eye.position.set(0, -900, 0); eye.updateMatrixWorld();
  const ready = () => {
    const v = W.outside.visible, some = l => ({ traverse: f => l.forEach(o => o.traverse(f)), traverseVisible() {} }), rooms = scene.children.filter(o => o !== W.outside); // the sun only ever reaches what can be seen from outside
    for (const [sun, list] of [[true, sunlit], [false, rooms]]) { W.outside.visible = sun; renderer.setRenderTarget(tier === 'low' ? null : post.target); renderer.compile(some(list), camera, scene); }
    renderer.setRenderTarget(null); W.outside.visible = v; scene.traverse(o => { if (o.isLight) o.layers.enable(WARM); });
    for (const [sun, list] of [[true, sunlit.slice(0, 3)], [false, small ? early.slice(1) : rooms]]) { const met = new Set(); for (const top of list) top.traverse(o => { if ((o.isMesh || o.isPoints) && o.visible && ![o.material].flat().every(m => met.has(m) || m.visible === false)) { [o.material].flat().forEach(m => met.add(m)); unseen.push([o, sun]); } }); }
  };
  function warmUp() {
    const [, sun] = unseen[0], back = []; let k = 0;
    while (unseen.length && unseen[0][1] === sun && k++ < 3) { const [o] = unseen.shift(); back.push([o, 'frustumCulled', o.frustumCulled]); o.frustumCulled = false; o.layers.enable(WARM); for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) { back.push([q, 'visible', false]); q.visible = true; } back.push([o.layers, 'mask', 1]); }
    back.push([W.outside, 'visible', W.outside.visible], [renderer.shadowMap, 'autoUpdate', true]); W.outside.visible = sun; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(tier === 'low' ? null : post.target); renderer.render(scene, eye); renderer.setRenderTarget(null);
    for (const [o, key, was] of back.reverse()) o[key] = was;
  }
  let last = 0, slow = 0, n = 0, running = true, warm = 0;
  function loop(now) {
    if (!running) return; requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); 
    // If a device struggles, first drop the costly extras, then draw fewer pixels, and only then the glow. One long hitch does not count for much.
    if (now - last > 400 && !document.hasFocus()) last = n = slow = 0; // a window behind others is only drawn now and then
    if (!fixed && last && ++n > 30) { const ms = Math.min(50, now - last); slow = slow ? slow * .95 + ms * .05 : ms; if (n > 90 && slow > (tier === 'high' || !small ? 21 : 27)) { if (tier === 'high') setTier('medium'); else if (ratio > (tier === 'low' ? .75 : 1)) ratio = Math.max(tier === 'low' ? .75 : 1, ratio * .82); else if (tier === 'medium') setTier('low'); n = 0; slow = 0; size(); } }
    last = now; if (unseen.length) { warmUp(); n = 0; } frame(dt); if (++warm === 3) { ready(); last = 0; n = 0; }
  }
  document.addEventListener('visibilitychange', () => { last = n = slow = 0; }); // time away is not a slow frame
  requestAnimationFrame(loop);
  Object.assign(window, { tomb: { go, visit, frame, act, turn, walk, enter, stand, setTier, get tier() { return tier; }, get ratio() { return ratio; }, get stats() { return stats; }, get unseen() { return unseen.length; }, get cross() { return cross; }, get facing() { return facing; }, get air() { return air; }, renderer, W, wellRoom, flyRoom, finish, rideTo, STOPS, get car() { return car; }, camera, stop() { running = false; }, get stones() { return stones; }, get trip() { return trip; }, get play() { return play; }, byId } });
}

start().catch(e => { console.warn('3D view unavailable', e); plain(); });
