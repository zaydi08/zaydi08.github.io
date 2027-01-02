// The winding passages: narrow ways between the rooms, up and down through the rock, with something at the end of most of them.
// Their plan is in route.js. This file builds the walls, steps and ramps, and what hangs on them.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, fit, glyph, sign, mural, wear, rnd, pick, INK, GLYPHS } from './textures.js';
import { CROSS, DIR, OPPOSITE, DOORS, ROOMS, CLUES, SIGNS, HALF, HIGH, PITCH, stretch } from './route.js';
import { Rock, courses } from './masonry.js';
import { damp, waterMaterial } from './effects.js';
import { weather } from './materials.js';

// ---------- Fun facts ----------
// They hang in a room of their own. The one with `boat` is also told by the boat in the sunken chamber.
export const FACTS = [
  { text: 'My favorite programming language is C++.', sign: '𓏞' },
  { text: 'My favorite artist is Kanye West.', sign: '𓏣' },
  { text: 'I was born in Cairo, Egypt.', sign: '𓊝', boat: true },
  { text: 'I speak English, Arabic and Spanish.', sign: '𓀁' },
  { text: 'I’ve been playing soccer since I was 3 years old, and my idol is Mohamed Salah.', sign: '𓀗' },
  { text: 'You can catch me at the Cat Hollow Tuesday basketball runs.', sign: '𓀙' },
];
// One of them as a painted board, 4 wide by 3 high
export const factTablet = f => mural(1200, 900, (q, w, h) => {
  q.drawImage(glyph(f.sign, INK.blue, INK.dark, 512), w / 2 - 150, 70, 300, 300); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.drawImage(glyph(pick([...'𓅃𓃠𓂀𓇳𓋹𓆓']), pick([INK.red, INK.teal, INK.gold])), w / 2 + s * (245 + i * 105) - 48, 175, 96, 96);
  const wrap = (text, max) => { const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (q.measureText(t).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = t; } return out; };
  q.fillStyle = INK.dark; q.textAlign = 'center'; let size = 104, lines; do { size -= 4; q.font = `${size}px Bevan`; lines = wrap(f.text, w - 190); } while (lines.length * size * 1.22 > 420); lines.forEach((l, i) => q.fillText(l, w / 2, 400 + (420 - lines.length * size * 1.22) / 2 + size * (.9 + i * 1.22)));
}, .12);
// What the plate says at a crossing. Anywhere not named here gets a line from ASIDES.
export const LINES = {
  b4_3: 'Every way out of here goes somewhere. Pick one.', a0_2: 'A side passage. It comes out at the project tunnels, eventually.', b6_4: 'A dead end, but a good one.', b0_9: 'You came a long way for this one.', b3_9: 'Nobody has been down here in a while.', a2_2: 'Most people miss this one.', b4_0: 'Not far from the project tunnels now.', b0_7: 'Deep under everything, and still floating.',
  b5_5: 'Small paw prints. They seem to know where they are going.', b2_7: 'The paw prints did not stop here.',
  s0: 'Down to the water, or up to the sky. The painted signs know which.', n0: 'Cut blocks and sledge tracks. Somebody was building something.', e0: 'The great gallery. It only goes up.', e1: 'The air is better up here.', s2: 'It is colder down here. Something is dripping.', s3: 'The steps are wet from here on.', s4: 'A dead end. The cat got here first.', s6: 'Listen. That is the well.',
  n1: 'Chisel marks, still sharp.', n2: 'Down for the falling stones, up for the birds.', n4: 'Something heavy just landed next door.', n8: 'A dead end with a view, if the falcon turns round.', n9: 'Dust from outside. You are getting high up.', n10: 'Nearly at the top. Somebody up here types very fast.',
  t0: 'Up here it is warm and dry, which is how paint lasts.', t1: 'Three ways, and no wrong one.', t2: 'Somebody is humming.', t3: 'The walls have been used for working out.', t4: 'It smells of old paper.', u0: 'Older stairs, rougher walls. Down it goes.', u1: 'Halfway down. Mind the edges.', u3: 'The oldest part. The tools were worse then.', u4: 'Is that a ball bouncing?', u7: 'Three ways on, all of them low.', u9: 'Voices, but only other people’s.',
};
export const ASIDES = ['The cat went one way. The dust went the other.', 'You have been here before. Probably.', 'The scratched arrows are honest. The statues are not.', 'The builders got lost in here too. They called it design.', 'Listen. No? Good.', 'This one feels right. They all do.', 'The map draws the ways you have walked.', 'That statue was facing the other way.'];

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), nZ = V(0, 0, -1), Z = V(0, 0, 1), nX = V(-1, 0, 0), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const ALONG = { n: X, s: nX, w: nZ, e: Z }, SIDES = Object.keys(DIR); // which way a wall runs, seen from inside. It is also the right-hand side of someone facing that wall.
const dir = s => V(DIR[s][0], 0, DIR[s][1]), next = (c, s) => typeof c.ways[s] === 'string' ? CROSS[c.ways[s]] : null, cells = Object.values(CROSS), side3 = D => V(D.z, 0, -D.x); // the left-hand side of someone walking along D
const slopeOf = (a, b) => [a, b].sort().join('>'), old = c => c.net === 'a' || c.net === 'b';

// ---------- The plan's moods ----------
const LOW = 2.5, TALL = 4, SKY = 8.4, HOLE = .5;
const MOON = ['b5_3', 'a1_2', 'a3_1', 'b4_1', 'b5_5', 'b2_7', 'b4_8', 'b7_7', 'b0_8', 'e1']; // a crack in the roof lets the cold in here
const STOOP = ['a0_0', 'a1_0', 'b5_1', 'b4_4', 'b1_6', 'b2_6', 'b1_9', 'b2_8', 'b5_9', 'b6_7', 'b7_8']; // mind your head
const EYES = ['b2_8', 'a4_1', 'b6_9', 'b4_5', 'b2_9', 'u7']; // somebody is watching from the dark here. They are gone when you get there.
// What hangs at the end of a view, by hand where it matters most. Everywhere else takes the next one from its part of the tunnels.
const ENDS = { b6_3: 'cat', a1_2: 'eye', b4_9: 'cat', b0_6: 'scales', b7_9: 'cat', b5_5: 'dark', s4: 'cat', n8: 'falcon', n10: 'falcon', n9: 'falcon', u9: 'jar' };
const USUAL = { old: ['boat', 'cat', 'eye', 'script', 'cats', 'dark', 'falcon', 'jar', 'lion', 'cat', 'scribe', 'claws', 'scales'], s: ['boat', 'eye', 'jar', 'cats'], n: ['jar', 'tally', 'script', 'dark'], e: ['falcon'], t: ['scribe', 'lion', 'cats', 'scales'], u: ['script', 'dark', 'eye', 'jar'] }, turnOf = {};
const high = c => old(c) && MOON.includes(c.id) ? TALL : STOOP.includes(c.id) ? LOW : HIGH;
// Every part of the tunnels has its own stone: [red, green, blue], how wet, how much sand, how rough
const GRID = { tint: [.4, .44, .5], wet: 0, sand: .3, rough: 1 }, UP = { tint: [.66, .6, .5], wet: 0, sand: 1, rough: 1.1 };
function zone(c) {
  if (old(c)) return GRID; const k = c.id[0], deep = Math.max(0, -c.y) / 9.6; if (['e1', 'n1', 'n7', 'n8', 'n9', 'n10'].includes(c.id)) return UP;
  if (k === 's') return { tint: [.5 - deep * .24, .5 - deep * .14, .48 - deep * .06], wet: deep, sand: deep ? 0 : .4, rough: 1 };
  if (k === 't') return { tint: [.64, .54, .42], wet: 0, sand: .5, rough: .7 }; if (k === 'u') return { tint: [.46 - deep * .08, .39 - deep * .06, .32 - deep * .03], wet: 0, sand: .4, rough: 1.9 };
  return { tint: [.58, .54, .48], wet: c.id === 'n6' ? .4 : 0, sand: .3, rough: .9 };
}
const SAND = [.5, .36, .2], CLAY = [[.36, .11, .05], [.44, .17, .08], [.3, .13, .07]], ROPE = [.3, .2, .1], LIME = [.72, .65, .54];

// The shortest way from every crossing to the nearest of `goals`: which side to leave by
function lead(goals) { const to = {}, q = [...goals]; for (const g of goals) to[g] = null; while (q.length) { const c = CROSS[q.shift()]; for (const s of SIDES) { const n = next(c, s); if (n && !(n.id in to)) { to[n.id] = OPPOSITE[s]; q.push(n.id); } } } return to; }

// ---------- One sheet for everything painted, scratched or spun ----------
// Sixteen squares, so a whole stretch of passage needs only one draw call for all of it
const SHEET = { eye: 0, scales: 1, falcon: 2, cats: 3, boat: 4, lion: 5, scribe: 6, script: 7, claws: 8, arrow: 9, tally: 10, web: 11, crack: 12, strip: 13, blob: 14, paw: 15 };
function drawSheet() {
  const c = canvas(2048, 2048), g = c.getContext('2d'), S = 512, at = (n, f) => { const k = SHEET[n]; g.save(); g.beginPath(); g.rect(k % 4 * S, (k >> 2) * S, S, S); g.clip(); g.translate(k % 4 * S, (k >> 2) * S); f(); g.restore(); };
  const big = (ch, ink, x, y, w, h = w) => g.drawImage(glyph(ch, ink, INK.dark, 512), x, y, w, h), base = () => { g.fillStyle = INK.red; g.fillRect(30, 462, 452, 9); g.fillStyle = INK.blue; g.fillRect(30, 478, 452, 5); };
  // Paint that has been flaking for a very long time
  const worn = n => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .25 + rnd() * .75; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 1 + rnd() ** 4 * 26, 1 + rnd() ** 4 * 16, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  at('eye', () => { big('𓂀', INK.teal, 26, 26, 460); worn(260); });
  at('scales', () => { big('𓁢', INK.blue, 20, 60, 330, 400); big('𓍝', INK.gold, 270, 190, 230, 270); base(); worn(300); });
  at('falcon', () => { big('𓅃', INK.red, 60, 50, 400, 410); big('𓇳', INK.gold, 30, 40, 110); base(); worn(300); });
  at('cats', () => { [INK.dark, INK.red, INK.teal].forEach((k, i) => big('𓃠', k, 14 + i * 160, 250 - i * 20, 175, 210 + i * 20)); big('𓆟', INK.blue, 330, 90, 130, 90); base(); worn(280); });
  at('boat', () => { big('𓊝', INK.teal, 40, 70, 430, 390); big('𓇳', INK.gold, 40, 40, 100); base(); worn(300); });
  at('lion', () => { big('𓃭', INK.gold, 20, 130, 470, 330); base(); worn(280); });
  at('scribe', () => { big('𓁟', INK.teal, 90, 40, 340, 420); base(); worn(300); });
  at('script', () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) g.drawImage(glyph(pick(GLYPHS), pick([INK.red, INK.blue, INK.teal, INK.dark])), 34 + i * 116, 16 + j * 97, 92, 92); g.fillStyle = INK.dark; for (let i = 0; i < 5; i++) g.fillRect(22 + i * 116, 10, 4, 490); worn(380); });
  const scratch = (pts, w) => { for (const [ink, o, k] of [['#120a05', 0, 1], ['#e8cfa0', w * .55, .35]]) { g.strokeStyle = ink; g.globalAlpha = k * .9; g.lineCap = 'round'; for (let n = 0; n < pts.length - 1; n++) { const [x, y] = pts[n], [X, Y] = pts[n + 1], m = 14; let a = x, b = y; for (let i = 1; i <= m; i++) { const t = i / m, u = x + (X - x) * t + (rnd() - .5) * 4, v = y + (Y - y) * t + (rnd() - .5) * 4; g.lineWidth = w * (.5 + Math.sin(t * 3) * .5) * (.7 + rnd() * .5) + 1; g.beginPath(); g.moveTo(a + o, b + o); g.lineTo(u + o, v + o); g.stroke(); a = u; b = v; } } } g.globalAlpha = 1; };
  at('claws', () => { for (let i = 0; i < 4; i++) scratch([[120 + i * 78, 60 + i * 14], [90 + i * 74, 250], [40 + i * 66, 450 - i * 22]], 15); });
  at('arrow', () => { scratch([[60, 262], [440, 250]], 17); scratch([[320, 140], [446, 250]], 17); scratch([[446, 250], [330, 372]], 17); });
  at('tally', () => { for (let j = 0; j < 3; j++) for (let i = 0; i < (j < 2 ? 2 : 1); i++) { const x = 60 + i * 210, y = 60 + j * 140; for (let k = 0; k < (j < 2 ? 4 : 3); k++) scratch([[x + k * 36, y], [x + k * 36 + 6, y + 92]], 10); if (j < 2) scratch([[x - 24, y + 74], [x + 134, y + 14]], 10); } });
  at('web', () => { const A = Array.from({ length: 9 }, (_, i) => i / 8 * Math.PI), from = [256, 6], R = i => (i % 8 ? 330 + (i * 97 % 60) + (Math.sin(A[i]) ** 2) * 110 : 252), P = (i, k) => [from[0] + Math.cos(A[i]) * R(i) * k, from[1] + Math.sin(A[i]) * R(i) * k]; g.strokeStyle = '#d8dce0'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { g.globalAlpha = .8; g.beginPath(); g.moveTo(...from); g.lineTo(...P(i, 1)); g.stroke(); } for (let r = 1; r < 9; r++) { g.globalAlpha = .75 - r * .05; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 8; i++) { if (rnd() < .1) continue; const a = P(i, r / 9), b = P(i + 1, r / 9), m = [(a[0] + b[0]) / 2 * .93 + from[0] * .07, (a[1] + b[1]) / 2 * .93 + from[1] * .07]; g.moveTo(...a); g.quadraticCurveTo(...m, ...b); } g.stroke(); } g.globalAlpha = 1; });
  at('crack', () => { const go = (x, y, a, w, n) => { for (let i = 0; i < n && w > 1; i++) { const X = x + Math.cos(a) * 26, Y = y + Math.sin(a) * 26; g.strokeStyle = '#080503'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += (rnd() - .5) * 1.1; w *= .93; if (rnd() < .24) go(x, y, a + (rnd() < .5 ? -1 : 1), w * .6, 7); } }; go(20, 250, .05, 15, 19); });
  at('strip', () => { g.fillStyle = INK.blue; g.fillRect(0, 0, S, 128); g.fillStyle = INK.gold; g.fillRect(0, 0, S, 10); g.fillRect(0, 118, S, 10); for (let i = 0; i < 6; i++) g.drawImage(glyph(['𓂀', '𓋹', '𓇳', '𓋹', '𓂀', '𓆓'][i], [INK.cream, INK.gold, INK.red][i % 3]), 8 + i * 84, 24, 80, 80); worn(90); });
  at('blob', () => { g.fillStyle = '#fff'; const pool = (x, y, R, p) => { for (let n = 0; n < 7; n++) { g.globalAlpha = .3 + n * .05; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = (R - n * 2.5) * (1 + .22 * Math.sin(a * 2 + p) + .13 * Math.sin(a * 3 + p * 2.3) + .06 * Math.sin(a * 7 + p * 4)); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); } g.fill(); } }; pool(240, 262, 150, 1.1); pool(420, 110, 42, 2.6); pool(90, 440, 30, .4); g.globalAlpha = 1; });
  at('paw', () => { g.fillStyle = '#e9d3a8'; g.beginPath(); g.ellipse(256, 330, 105, 82, 0, 0, 7); g.fill(); for (const [x, y, a] of [[110, 210, -.5], [205, 120, -.15], [307, 120, .15], [402, 210, .5]]) { g.beginPath(); g.ellipse(x, y, 42, 60, a, 0, 7); g.fill(); } });
  return texture(fit(c, 1.3e6), { repeat: false });
}
// The second sheet: each hidden room's sign on a patch of plaster, tool marks, damp, a painted band
const COLOUR = { physics: INK.red, wikipulse: INK.teal, flyover: INK.gold, rapid: INK.green, music: INK.red, math: INK.blue, library: INK.teal, quotes: INK.gold, facts: INK.blue, court: INK.red };
const MARKS = Object.fromEntries([...Object.keys(COLOUR), 'chisel', 'streak', 'band', 'dado', 'glow', 'hand', 'ring'].map((k, i) => [k, i]));
const MARK_ROWS = Math.ceil(Object.keys(MARKS).length / 4);
function drawMarks() {
  const S = 256, c = canvas(S * 4, S * MARK_ROWS), g = c.getContext('2d'), at = (n, f) => { const k = MARKS[n]; g.save(); g.beginPath(); g.rect(k % 4 * S, (k >> 2) * S, S, S); g.clip(); g.translate(k % 4 * S, (k >> 2) * S); f(); g.restore(); };
  for (const [room, ink] of Object.entries(COLOUR)) at(room, () => {
    g.fillStyle = '#e9d2a2'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 118 + Math.sin(a * 5 + ink.length + MARKS[room]) * 3 + rnd() * 5, k = 1 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** .2; g.lineTo(128 + Math.cos(a) * r * Math.min(k, 1.13), 128 + Math.sin(a) * r * Math.min(k, 1.13)); } g.fill();
    g.strokeStyle = ink; g.lineWidth = 7; g.globalAlpha = .85; g.strokeRect(25, 25, 206, 206); g.globalAlpha = 1; g.drawImage(glyph(SIGNS[room], ink === INK.gold ? '#c97a10' : ink, INK.dark, 512), 36, 36, 184, 184);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { g.globalAlpha = .2 + rnd() * .6; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, .5 + rnd() ** 5 * 9, .5 + rnd() ** 5 * 7, rnd() * 3, 0, 7); g.fill(); } });
  at('chisel', () => { g.lineCap = 'round'; for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) { if (rnd() < .22) continue; const x = 14 + i * 16 + rnd() * 7, y = 16 + j * 27 + rnd() * 6, l = 13 + rnd() * 9; for (const [ink, d, o] of [['#1a0f06', 0, .6], ['#f4dcb0', 2.4, .4]]) { g.globalAlpha = o; g.strokeStyle = ink; g.lineWidth = 2 + rnd(); g.beginPath(); g.moveTo(x + d, y + d); g.lineTo(x + l * .55 + d, y + l + d); g.stroke(); } } g.globalAlpha = 1; });
  at('streak', () => { for (let i = 0; i < 34; i++) { const x = 20 + rnd() * 216, w = 4 + rnd() ** 2 * 26, l = 90 + rnd() * 160, f = g.createLinearGradient(0, 0, 0, l); f.addColorStop(0, '#0b1214aa'); f.addColorStop(.5, '#0b141666'); f.addColorStop(1, '#0b141600'); g.fillStyle = f; g.beginPath(); g.ellipse(x, 0, w / 2, l, 0, 0, 7); g.fill(); } for (let i = 0; i < 9; i++) { g.strokeStyle = '#cfe0d8'; g.globalAlpha = .16; g.lineWidth = 1 + rnd() * 3; const x = 30 + rnd() * 200; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd() * 5, 70 + rnd() * 140); g.stroke(); } g.globalAlpha = 1; });
  const worn = n => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .3 + rnd() * .7; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 1 + rnd() ** 4 * 15, 1 + rnd() ** 4 * 9, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  at('band', () => { g.fillStyle = INK.gold; g.fillRect(0, 60, S, 5); g.fillRect(0, 190, S, 5); g.fillStyle = INK.red; g.fillRect(0, 70, S, 8); g.fillRect(0, 177, S, 8); for (let i = 0; i < 3; i++) g.drawImage(glyph(['𓅃', '𓋹', '𓆓'][i], [INK.teal, INK.gold, INK.blue][i]), 4 + i * 85, 86, 80, 84); worn(120); });
  at('dado', () => { g.fillStyle = '#6d2a18'; g.fillRect(0, 84, S, S); g.fillStyle = INK.gold; g.fillRect(0, 72, S, 6); g.fillStyle = INK.dark; g.fillRect(0, 62, S, 5); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? INK.blue : INK.teal; g.fillRect(i * 32 + 3, 92, 26, 22); } worn(170); });
  at('glow', () => { const f = g.createRadialGradient(128, 128, 0, 128, 128, 126); f.addColorStop(0, '#ffff'); f.addColorStop(.4, '#fff6'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, S, S); });
  at('hand', () => { g.fillStyle = INK.red; g.beginPath(); g.ellipse(128, 165, 42, 48, 0, 0, 7); g.fill(); for (const [x, y, a, l] of [[72, 150, -.9, 34], [92, 88, -.25, 42], [120, 72, -.04, 46], [147, 78, .14, 43], [172, 98, .34, 34]]) { g.beginPath(); g.ellipse(x, y, 11, l, a, 0, 7); g.fill(); } worn(90); });
  at('ring', () => { g.strokeStyle = '#dfeee8'; g.lineWidth = 3; for (const r of [30, 62, 98]) { g.globalAlpha = .7 - r / 160; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.globalAlpha = 1; });
  return texture(c, { repeat: false });
}
// Collects flat rectangles cut from a sheet, and turns them into one mesh
class Decals {
  constructor(sheet = SHEET) { this.at = sheet; this.rows = sheet === MARKS ? MARK_ROWS : 4; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(tile, o, U, W, w, h, { flip = false, ink = [1, 1, 1, 1], v = [0, 1] } = {}) { // `o` is the middle
    const k = this.at[tile], n = U.clone().cross(W).normalize(), s = this.p.length / 3, e = .004; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.p.push(o.x + U.x * (a - .5) * w + W.x * (b - .5) * h, o.y + U.y * (a - .5) * w + W.y * (b - .5) * h, o.z + U.z * (a - .5) * w + W.z * (b - .5) * h); this.n.push(n.x, n.y, n.z); const x = flip ? 1 - a : a, y = v[0] + (v[1] - v[0]) * b; this.u.push((k % 4 + e + x * (1 - 2 * e)) / 4, 1 - ((k >> 2) + 1 - e - y * (1 - 2 * e)) / this.rows); this.c.push(...ink); }
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  mesh(mat, parent) { if (!this.i.length) return; const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m); return m; }
}
// Melts the meshes in a group into one per material. `deep` takes the groups inside it too.
function melt(root, deep = true) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = V(0, 0, 0), feet = [], bb = new THREE.Box3(), list = [];
  (deep ? f => root.traverse(f) : f => root.children.forEach(f))(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.act && !o.userData.loose && !o.geometry.attributes.color && !o.material.transparent && o.material.visible !== false) list.push(o); });
  for (const o of list) {
    if (!by.has(o.material)) by.set(o.material, { p: [], n: [], u: [], i: [] }); const b = by.get(o.material), g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, s = b.p.length / 3; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
    if (g.index) for (const i of g.index.array) b.i.push(s + i); else for (let i = 0; i < P.count; i++) b.i.push(s + i);
    g.computeBoundingBox(); bb.copy(g.boundingBox).applyMatrix4(m); if (deep && bb.min.y < .09 && bb.max.y > .06) feet.push([bb.min.x, bb.min.z, bb.max.x, bb.max.z]); o.removeFromParent();
  }
  let first = true; for (const [mat, b] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.userData.feet = first ? feet : []; first = false; root.add(o); }
}


export function buildMaze({ T, M, inside, torches, flush, mesh, box, decal, touch, torch, cat, doorway, doorSlab, columnGeo }) {
  const g = new THREE.Group(), pool = new THREE.Group(); inside.add(g); g.add(pool);
  // Colder, wetter stone than upstairs, so the shadows go blue and only the flames are warm
  const own = M, chill = (k, color, kind, rough) => { const m = M[k].clone(); m.color.set(color); m.roughness = rough; return weather(m, T, kind); }; M = { ...M, stone: chill('stone', 0xa9b4c0, 'loose', .8), block: chill('block', 0x8f9aa6, 'loose', .8), wood: chill('wood', 0x7d7f80, 'loose', .9) }; own.damp = chill('wall', 0x8b98a8, 'wall', .74);
  flush(pool); for (const m of pool.children) if (m.material === M.wall) m.material = own.damp;
  const cut = (kind, rough, bumps) => weather(new THREE.MeshStandardMaterial(wear(T.plain, { vertexColors: true, roughness: rough, normalScale: new THREE.Vector2(bumps, bumps) })), T, kind), STUFF = { rock: cut('loose', .95, 1.1), rockWet: cut('loose', .62, .9), slab: cut('floor', .95, 1), slabWet: cut('floor', .5, .7), wood: M.wood, bronze: M.bronze };
  const slabs = [], eyes = [], heads = [], moons = [], G = {}, near = d => .4 + .6 * Math.min(1, d / .75);
  const sheet = drawSheet(), marks = drawMarks(), onTop = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, paintM = new THREE.MeshStandardMaterial({ map: sheet, vertexColors: true, roughness: 1, side: THREE.DoubleSide, ...onTop }), markM = new THREE.MeshStandardMaterial({ map: marks, vertexColors: true, roughness: .9, emissive: 0xffffff, emissiveMap: marks, emissiveIntensity: .035, ...onTop }), wetM = new THREE.MeshStandardMaterial({ map: sheet, opacity: .86, color: 0x0a0d10, roughness: .04, envMapIntensity: 5, ...onTop });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 3, 2.6) }), ball = new THREE.SphereGeometry(.035, 10, 8), pair = (r = 1) => { const e = new THREE.Group(); for (const k of [-1, 1]) { const m = new THREE.Mesh(ball, eyeM); m.position.x = k * .075; m.scale.set(1.2, .75, 1); m.userData.loose = true; e.add(m); } e.scale.setScalar(r); return e; };
  // A cat of stone. Its head is left loose, so it can keep an eye on people.
  function statue(k, x, y, z, side, parent) { const s = cat(k, { stone: true }), { head } = s.userData; s.position.set(x, y, z); s.rotation.y = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side]; parent.add(s); head.removeFromParent(); const body = [...s.children]; melt(s); body.forEach(b => b.isGroup && !b.children.length && b.removeFromParent()); s.add(head); melt(head); for (const e of [...head.children]) if (e.isGroup && !e.children.length) e.removeFromParent(); s.children.forEach(o => { o.userData.feet = []; }); head.children.forEach(o => { o.userData.feet = []; o.userData.loose = true; }); heads.push({ s, head, turn: 0 }); return s; }

  // ---------- One piece of the tunnels: a crossing with what belongs to it, or a slope ----------
  const chunk = (id, y) => { const P = new THREE.Group(); P.position.y = y; g.add(P); return (G[id] = { id, y, P, R: new Rock(y), D: new Decals(), K: new Decals(MARKS), wet: new Decals(), on: false }); };
  const done = k => { k.R.meshes(STUFF, k.P); melt(k.P); k.D.mesh(paintM, k.P); k.K.mesh(markM, k.P); k.wet.mesh(wetM, k.P); };
  const nowhere = new THREE.Group(), sideName = d => Math.abs(d.x) > .5 ? (d.x > 0 ? 'e' : 'w') : d.z > 0 ? 's' : 'n';
  function lamp(k, x, y, z, side, s = .8, reach = 90) { // heights here are above the piece's own floor
    const i = torches.length; torch(x, y + k.y, z, side, s, nowhere); const o = nowhere.children[0]; o.updateMatrixWorld(true); for (const m of o.children) k.R.add('bronze', m.geometry.clone().applyMatrix4(m.matrixWorld), 0, -k.y, 0); o.removeFromParent(); Object.assign(torches[i], { cell: k.id, passage: true, reach });
  }
  // A stone or timber across the way. `e` is the middle of the way at floor height, `D` the way it runs, `lat` how far to the left.
  const across = (k, key, w, h, d, e, D, lat, y, out = 0, more = {}) => { const L = side3(D); k.R.stone(key, w, h, d, e.x + L.x * lat + D.x * out, e.y + y, e.z + L.z * lat + D.z * out, { ry: D.x ? Math.PI / 2 : 0, rough: .035, ...more }); };
  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), corner = (a, b) => a.clone().add(b).multiplyScalar(Math.SQRT1_2);

  // Walls, floor and ceiling along D from `from`, `len` long and rising `rise`. c0 and c1: whether people turn left or right at either end.
  function tube(k, from, D, len, { rise = 0, top = HIGH, tints, wet = 0, rough = 1, floor = true, c0 = [], c1 = [] }) {
    const L = side3(D), R = side3(D).negate(), U = D.clone().setY(rise / len), back = U.clone().negate(), end = from.clone().addScaledVector(D, len).setY(from.y + rise), rows = courses(top), flip = [tints[1], tints[0]], w = HALF * 2 + .2, rock = wet > .15 ? 'rockWet' : 'rock', B = D.clone().negate(), shade = (a, y) => near(y + .1) * near(top - y + .1) * (1 - wet * .3 * (y < 1 ? 1 : .5));
    const o = { shade, tints, out: .016 * rough, groove: .02 * Math.min(1.4, rough) };
    k.R.panel(rock, from.clone().addScaledVector(L, HALF), U, Y, len, rows, { ...o, c0: c0[0] && corner(L, D), c1: c1[0] && corner(L, B) });
    k.R.panel(rock, end.clone().addScaledVector(R, HALF), back, Y, len, rows, { ...o, tints: flip, c0: c1[1] && corner(R, B), c1: c0[1] && corner(R, D) });
    const lap = .05, start = from.clone().addScaledVector(U, -lap), over = len + lap * 2;
    k.R.panel(rock, start.clone().addScaledVector(L, HALF + .1).setY(start.y + top), U, R, over, [0, w], { ...o, cut: .95, out: .03 * rough, groove: .035, shade: (a, b) => .5 * near(Math.min(b, w - b)) });
    if (floor) k.R.panel(wet > .15 ? 'slabWet' : 'slab', start.clone().addScaledVector(R, HALF + .1), U, L, over, [0, .62 + rnd() * .3, 1.5 + rnd() * .3, w], { ...o, cut: .95, out: .012 * rough, groove: .016, shade: (a, b) => near(Math.min(b, w - b) + .05), worn: (a, b) => Math.exp(-(((b - w / 2) / .55) ** 2)) });
  }
  // What the walls have been through, by part of the tunnels. S is how steeply the way climbs.
  function dress(k, c, from, D, len, S = 0, dry = false) {
    const z = zone(c), L = side3(D), U = D.clone().setY(S), n = Math.floor(len / 1.5); if (n < 1) return;
    for (const q of [1, -1]) {
      const u = q > 0 ? U : U.clone().negate(), on = (a, y, out = .035) => from.clone().addScaledVector(U, a).addScaledVector(L, q * (HALF - out)).setY(from.y + a * S + y), step = len / n;
      for (let i = 0; i < n; i++) {
        const a = (i + .5) * step; if (z.wet > .1) { if (rnd() < .3 + z.wet * .7) k.K.add('streak', on(a + (rnd() - .5) * .5, HIGH - .95), u, Y, 1.1 + rnd() * .6, 1.9, { ink: [1, 1, 1, .45 + z.wet * .5] }); }
        else if (z === UP) { if (i % 2 === (q > 0 ? 0 : 1)) k.K.add('band', on(a, 1.75), u, Y, Math.min(1.5, step), Math.min(1.5, step), { ink: [1, .95, .85, .8] }); }
        else if (c.id[0] === 'n') { if (rnd() < .6) k.K.add('chisel', on(a, .9 + rnd() * 1.1), u, Y, 1.3, 1.1, { ink: [1, 1, 1, .7] }); }
        else if (c.id[0] === 't') k.K.add('dado', on(a, .62, .034), u, Y, step + .01, step * .85, { ink: [1, .95, .9, .85] });
        else if (c.id[0] === 'u' && rnd() < .4) rnd() < .5 ? k.K.add('chisel', on(a, 1 + rnd()), u, Y, 1.4, 1.2, { ink: [.8, .7, .6, .9] }) : k.K.add('hand', on(a, 1.2 + rnd() * .5), u, Y, .24, .24, { ink: [1, 1, 1, .8] });
      }
      if (!S && !dry && rnd() < z.sand) k.R.drift(on(q > 0 ? len : 0, 0, 0), q > 0 ? D.clone().negate() : D, L.clone().multiplyScalar(-q), len, blend(SAND, z.tint, .3)); else if (rnd() < .4) { const a = .5 + rnd() * (len - 1), p = on(a, 0, .12); k.R.rubble(p.x, p.y, p.z, 4 + rnd() * 4 | 0, .3, z.tint); }
    }
    if (!S && z.wet > .1) for (let i = 0; i < 1 + len * z.wet * .6; i++) { const a = .3 + rnd() * Math.max(0, len - 1.5), p = from.clone().addScaledVector(D, a).addScaledVector(L, (rnd() - .5) * 1.5); k.wet.add('blob', p.setY(.026), X, nZ, .7 + rnd() * 1.1, .6 + rnd() * .9); if (rnd() < .5) k.K.add('ring', p.clone().setY(.034), X, nZ, .35, .35, { ink: [1, 1, 1, .5] }); }
  }
  // A stone doorway across a way, with the signs of the rooms beyond it. Climbing ways carry them on the posts, where they are at eye level.
  function portal(k, s, e, D, goals, S = 0, tint = LIME, base = 0, low = false) {
    const U = ALONG[s], put = (goal, lat, y, size) => k.K.add(goal, e.clone().addScaledVector(U, lat).addScaledVector(D, -.215).setY(e.y + y), U, Y, size, size), t = { tint };
    if (S > .1) { for (const q of [-1, 1]) across(k, 'rock', .52, 2.75, .4, e, D, q * .87, 1.3, 0, t); across(k, 'rock', 2.35, .5, .44, e, D, 0, 2.88, 0, t); const y = 1.72 - base; goals.forEach((q, i) => put(q, [.87, -.87, .87][i], [y, y, y - .52][i], [.47, .42, .36][i])); }
    else if (low) { for (const q of [-1, 1]) across(k, 'rock', .3, 2.2, .38, e, D, q * .98, .95, 0, t); across(k, 'rock', 2.4, .66, .42, e, D, 0, 2.36, 0, t); goals.forEach((q, i) => put(q, [0, .6, -.6][i], 2.33, [.54, .46, .4][i])); }
    else { for (const q of [-1, 1]) across(k, 'rock', .3, 2.5, .38, e, D, q * .98, 1.1, 0, t); across(k, 'rock', 2.4, .86, .42, e, D, 0, 2.72, 0, t); goals.forEach((q, i) => put(q, [0, .68, -.68][i], 2.7, [.72, .54, .46][i])); }
  }
  const clue = (c, s) => (CLUES[c.id]?.[s] || []).slice(0, 3);
  // Signs for one way out of a crossing. `S` is how steeply it climbs from here.
  function signs(k, c, s, reach, S = 0, y0 = 0, low = false) {
    const goals = clue(c, s); if (!goals.length) return false; const D = dir(s), z = zone(c), far = Math.min(S > .1 ? 2.9 : 2.7, reach - .3), rise = S * (far - HALF), e = V(c.x + D.x * far, y0 + rise, c.z + D.z * far);
    if (c.stop) { portal(k, s, e, D, goals, S, blend(z.tint, LIME, .55), rise, low); return true; }
    goals.forEach((q, i) => { const L = side3(D), a = 1.75 + (i >> 1) * .7, lat = i % 2 ? -1 : 1; k.K.add(q, V(c.x + D.x * a + L.x * lat * (HALF - .036), y0 + S * (a - HALF) + 1.62, c.z + D.z * a + L.z * lat * (HALF - .036)), lat > 0 ? D : D.clone().negate(), Y, .5, .5); }); return false;
  }
  const link = new THREE.TorusGeometry(.045, .012, 5, 10); link.scale(1, 1.5, 1);
  const chain = (k, x, top, z, n) => { for (let i = 0; i < n; i++) k.R.add('bronze', link, x + Math.sin(i * .4) * .006, top - i * .112, z, { ry: i % 2 * Math.PI / 2 }); };
  const root = (k, x, y, z, len) => { const pts = [], a = rnd() * 7; for (let i = 0; i < 6; i++) pts.push(V(x + Math.cos(a + i * .7) * .05 * i * rnd(), y - len * i / 5, z + Math.sin(a + i * .7) * .05 * i * rnd())); k.R.add('wood', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .01 + rnd() * .012, 5), 0, 0, 0); };
  const dark = (k, x, y, z, w, d = w) => k.K.add('glow', V(x, y + .03, z), X, nZ, w * 1.25, d * 1.25, { ink: [0, 0, 0, .85] }), pot = (k, x, y, z, s) => { k.R.add('rock', potGeo, x, y, z, { s, tint: pick(CLAY), ry: rnd() * 6 }); if (y < .1) dark(k, x, y, z, s * 1.3); };
  const rope = (k, pts, r = .022) => k.R.add('rock', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 4, r, 6), 0, 0, 0, { tint: ROPE });
  // A block on its sledge, left where the hauling stopped
  function sledge(k, x, z, D, y = 0) { const L = side3(D), at = (a, l) => [x + D.x * a + L.x * l, z + D.z * a + L.z * l], ry = D.x ? Math.PI / 2 : 0, put = (key, w, h, d, a, l, h0, more) => { const [X, Z] = at(a, l); k.R.stone(key, w, h, d, X, y + h0, Z, { ry, ...more }); }; for (const q of [-1, 1]) put('wood', .07, .09, 1.35, 0, q * .17, .05); for (const a of [-.45, 0, .45]) put('wood', .44, .05, .08, a, 0, .11); put('rock', .4, .38, .82, -.05, 0, .33, { tint: LIME, rough: .06 }); rope(k, [-.35, -.1, .15, .4].map((a, i) => { const [X, Z] = at(.4 + i * .16, a * .3); return V(X, y + .16 - i * .045, Z); }), .014); dark(k, x, y, z, D.x ? 1.7 : .8, D.x ? .8 : 1.7); }

  // Where the scratched arrows point: out, one way or another
  const outward = lead(['b0_7', 'a4_0', 'b6_0']), paws = lead(['b0_7']);

  // The great gallery. Seven courses, each leaning a hand's width further in than the one below, up to a narrow roof far overhead.
  function gallery(k, from, D, run, rise) {
    const { R } = k, S = rise / run, L = side3(D), U = D.clone().setY(S), B = U.clone().negate(), W0 = 1.3, W1 = .74, FIRST = 2.1, STEP = .72, IN = .1, tints = [[.62, .55, .45], [.72, .68, .6]], polished = { tints, out: .007, groove: .012, tone: .16 };
    const mid = (d, lat, y) => from.clone().addScaledVector(D, d).addScaledVector(L, lat).setY(d * S + y);
    for (const q of [1, -1]) { // each side, walking up on the left and back down on the right
      const u = q > 0 ? U : B, In = L.clone().multiplyScalar(-q), Out = In.clone().negate(), at = (d, lat, y) => mid(q > 0 ? d : run - d, q * lat, y), t = q > 0 ? tints : [tints[1], tints[0]], o = { ...polished, tints: t };
      R.panel('rock', at(0, W0, 0), u, Y, run, [-.1, .5, 1.25, FIRST + .04], { ...o, cut: 1.5, shade: (a, y) => .5 + .5 * Math.min(1, y / .9) });
      for (let i = 0; i < 7; i++) { const lat = W0 - IN * (i + 1), y = FIRST + STEP * i; R.panel('rock', at(0, lat, 0), u, Y, run, [y - .012, y + STEP + .03], { ...o, cut: 1.7, out: .012, shade: (a, h) => .74 + .26 * Math.min(1, (h - y) / .3) - i * .03 }); R.panel('rock', at(0, lat + IN + .04, y + .02), u, In, run, [0, IN + .055], { ...o, cut: 3, out: .002, groove: 0, shade: () => .6 }); }
      // The low ramp along the wall, with a slot every so often for the beams that once held the blocks back
      const a0 = .4, long = run - .8, top = .5, gap = 1.32, n = Math.floor(long / gap), first = a0 + (long - n * gap) / 2;
      R.panel('rock', at(a0, W1, 0), u, Y, long, [-.06, top], { ...o, cut: 1.6 }); R.panel('slab', at(a0, W1, top), u, Out, long, [0, .32], { ...o, cut: 1.6, worn: () => .5 });
      for (let i = 0; i <= n; i++) { const from = i ? first + (i - 1) * gap + .5 * gap + .24 : a0, to = i < n ? first + i * gap + .5 * gap - .24 : a0 + long; R.panel('slab', at(from, W1 + .3, top), u, Out, to - from, [0, W0 - W1 - .26], { ...o, cut: 1.6, worn: () => .2 }); if (i < n) { R.panel('rock', at(to - .02, W1 + .3, top - .3), u, Out, .52, [0, .3], { ...o, shade: () => .22 }); const end = (d, f) => R.panel('rock', at(d, f > 0 ? W0 + .02 : W1 + .3, top - .3), f > 0 ? In : Out, Y, .28, [0, .3], { ...o, out: .002, shade: () => .4 }); end(to + .48, q); end(to, -q); } }
      for (const [d, f] of [[a0, -q], [a0 + long, q]]) R.panel('rock', at(d, f > 0 ? W1 : W0 + .02, 0), f > 0 ? Out : In, Y, W0 - W1 + .02, [-.3, top], { ...o, out: .004 });
    }
    // The way up the middle, with laths nailed across it for the feet. The roof is laid like tiles, so no stone rests its weight on the next.
    R.panel('slab', mid(-.05, -W0 - .1, -.004), U, L, run + .1, [0, W0 + .1 - W1, W0 + .1, W0 + .1 + W1, W0 * 2 + .2], { ...polished, cut: 1.5, worn: (a, b) => Math.exp(-(((b - W0 - .1) / .5) ** 2)) });
    for (let d = .5; d < run - .2; d += .62) { const p = mid(d, 0, .015); across(k, 'wood', 1, .045, .08, p, D, 0, 0, 0, { rough: .02 }); }
    const roof = FIRST + STEP * 7, W2 = W0 - IN * 7 + .05; for (let i = 0, n = 12; i < n; i++) { const a = run / n * i, p = mid(a - .04, W2, roof - .03); R.tint = tints[1]; R.panel('rock', p, D.clone().setY(S * .82), L.clone().negate(), run / n + .08, [0, W2 * 2], { cut: 3, out: .012, shade: () => .62 }); }
    R.tint = tints[0]; R.panel('rock', mid(-.05, W2, roof + .02), U, L.clone().negate(), run + .1, [0, W2 * 2], { cut: 3, shade: () => .3 });
    // Both ends, from above the doorways to the roof
    for (const [d, f] of [[0, 1], [run, -1]]) { R.tint = f > 0 ? tints[0] : tints[1]; const y = d * S; R.panel('rock', from.clone().addScaledVector(D, d).addScaledVector(L, -f * 1.45).setY(y), L.clone().multiplyScalar(f), Y, 2.9, [2.98, 3.6, 4.3, 5, 5.75, 6.5, roof + .3], { cut: 1.3, out: .012, shade: () => .8 }); const m = from.clone().addScaledVector(D, d + f * .16).setY(y); for (const i of [-1, 1]) across(k, 'rock', .4, 3.3, .42, m, D, i * 1.16, 1.5, 0, { tint: LIME }); across(k, 'rock', 2.8, .5, .46, m, D, 0, 3.2, 0, { tint: LIME }); }
    for (let i = 0; i < 6; i++) { const q = i % 2 ? -1 : 1, p = mid(1.25 + i * 1.86, q * W0, 1.02); lamp(k, p.x, p.y, p.z, sideName(L.clone().multiplyScalar(q)), .95, 420); }
  }

  // ---------- The crossings ----------
  for (const c of cells) {
    const k = chunk(c.id, c.y), { P, R, D, wet } = k, z = zone(c), top = high(c), moon = MOON.includes(c.id), t0 = torches.length, open = SIDES.filter(s => c.ways[s]), blank = SIDES.filter(s => !c.ways[s]), is = s => +!!c.ways[s], wetly = z.wet > .15, rock = wetly ? 'rockWet' : 'rock'; R.tint = z.tint;
    const x0 = -HALF - (is('w') ? 0 : .1), x1 = HALF + (is('e') ? 0 : .1), z0 = -HALF - (is('n') ? 0 : .1), z1 = HALF + (is('s') ? 0 : .1), out = { out: .016 * z.rough, groove: .02 * Math.min(1.4, z.rough) };
    const lane = (x, y) => { let d = Math.hypot(x, y); for (const s of open) { const [dx, dz] = DIR[s]; if (x * dx + y * dz > 0) d = Math.min(d, Math.abs(x * dz) + Math.abs(y * dx)); } return Math.exp(-((d / .55) ** 2)); };
    R.panel(wetly ? 'slabWet' : 'slab', V(c.x + x0, 0, c.z + z1), X, nZ, x1 - x0, [0, (z1 - z0) * .35, (z1 - z0) * .7, z1 - z0], { cut: .9, out: .012 * z.rough, groove: .016, worn: (a, b) => lane(x0 + a, z1 - b), shade: (a, b) => { let d = 9; for (const s of blank) d = Math.min(d, s === 'w' ? a : s === 'e' ? x1 - x0 - a : s === 'n' ? z1 - z0 - b : b); return near(d); } });
    const ceil = (X0, Z0, w, d) => R.panel(rock, V(c.x + X0, top, c.z + Z0), X, Z, w, d > 1.6 ? [0, d / 2, d] : [0, d], { cut: 1.1, out: .03 * z.rough, groove: .035, shade: () => .5 });
    if (moon) { // a square chimney, with the night at the top of it
      ceil(x0, z0, x1 - x0, -HOLE - z0); ceil(x0, HOLE, x1 - x0, z1 - HOLE); ceil(x0, -HOLE, -HOLE - x0, HOLE * 2); ceil(HOLE, -HOLE, x1 - HOLE, HOLE * 2);
      for (const s of SIDES) R.panel(rock, V(c.x, 0, c.z).addScaledVector(dir(s), HOLE).addScaledVector(ALONG[s], -HOLE), ALONG[s], Y, HOLE * 2, Array.from({ length: 9 }, (_, i) => top - .02 + (SKY - top) * i / 8), { cut: .7, shade: (a, y) => .5 + (y - top) * .25 });
      for (let i = 0; i < 7; i++) { const a = rnd() * 7, s = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); root(k, c.x + Math.cos(a) / s * .46, top + .5, c.z + Math.sin(a) / s * .46, .7 + rnd() * .9); } // roots come in with the light
      moons.push({ id: c.id, p: V(c.x, c.y + SKY - .4, c.z) }); if (old(c)) wet.add('blob', V(c.x + .1, .03, c.z - .1), X, nZ, 1.7, 1.5);
    } else ceil(x0, z0, x1 - x0, z1 - z0);
    const at = (s, along = 0, out = .035, y = 0) => V(c.x, y, c.z).addScaledVector(dir(s), HALF - out).addScaledVector(ALONG[s], along), light = (s, along, k2 = .8) => { const p = at(s, along, 0); lamp(k, p.x, 2, p.z, s, k2, old(c) ? 58 : 110); }, rows = courses(top), shade = (a, y) => near(y + .1) * (moon && old(c) ? 1 : near(top - y + .1));

    // What each blank wall gets. One at the end of a long view gets something worth walking to.
    const part = old(c) ? 'old' : z === UP ? 'e' : c.id[0], list = USUAL[part], ends = blank.filter(s => c.ways[OPPOSITE[s]]), main = ends.find(s => { const n = next(c, OPPOSITE[s]); return n && n.ways[OPPOSITE[s]]; }) || ends[0] || blank[0], want = !main ? null : ENDS[c.id] || list[(turnOf[part] = (turnOf[part] ?? -1) + 1) % list.length], niche = ['cat', 'jar', 'dark'].includes(want);
    for (const s of blank) {
      const U = ALONG[s], from = is(sideName(U.clone().negate())) ? 0 : .08, to = is(sideName(U)) ? 0 : .08, face = at(s, -HALF - from, 0), wide = HALF * 2 + from + to, o = { ...out, shade }; if (s !== main || !niche) { R.panel(rock, face, U, Y, wide, rows, o); continue; }
      const a = .62 + from, w = .96, y0 = .92, y1 = 2.02, d = .5, into = dir(s), back = into.clone().negate(), p = (along, y, deep = 0) => face.clone().addScaledVector(U, along).addScaledVector(into, deep).setY(y), dim = { ...out, shade: () => .42 }, mid = [y0, 1.46, y1];
      R.panel(rock, p(0, 0), U, Y, a, rows, o); R.panel(rock, p(a + w, 0), U, Y, wide - a - w, rows, o); R.panel(rock, p(a, 0), U, Y, w, rows.filter(y => y < y0 + .01), o); R.panel(rock, p(a, 0), U, Y, w, rows.filter(y => y > y1 - .01), o);
      R.panel(rock, p(a, 0, d), U, Y, w, mid, dim); R.panel(rock, p(a, 0), into, Y, d, mid, dim); R.panel(rock, p(a + w, 0, d), back, Y, d, mid, dim); R.panel(rock, p(a, y0), U, into, w, [0, d], { ...out, shade: () => .7 }); R.panel(rock, p(a, y1, d), U, back, w, [0, d], { ...out, shade: () => .25 });
      const m = p(a + w / 2, 0, d * .5), e = p(a + w / 2, 0, -.02); across(k, 'rock', 1.16, .1, .3, e, into, 0, y0 - .04, 0, { tint: LIME }); across(k, 'rock', 1.2, .17, .3, e, into, 0, y1 + .07, 0, { tint: LIME });
      if (want === 'cat') statue(.42, m.x, y0, m.z, s, P); else if (want === 'jar') { pot(k, m.x, y0, m.z, .62); pot(k, m.x + U.x * .28, y0, m.z + U.z * .28, .36); } else { const e = pair(1.25); e.position.copy(m).setY(y0 + .42); P.add(e); eyes.push({ e, t: rnd() * 5, min: 1.9, max: 9 }); }
    }
    if (want && !niche) D.add(want, at(main, .12, .036, 1.52), ALONG[main], Y, want === 'eye' ? 1.75 : 1.6, want === 'eye' ? 1.75 : 1.6, { ink: [.95, .92, .88, .88] });
    if (top > LOW && blank.length && (c.stop || !old(c) || rnd() < .22)) { const s = blank.find(q => q !== main); if (s) light(s, 0); else light(main, -.86); }
    if (old(c)) for (const s of blank) if (s !== main && torches.length === t0) { // scratches, where there's no torch to spoil the dark
      const way = outward[c.id], r = way && dir(way).dot(ALONG[s]); if (r && rnd() < .75) D.add('arrow', at(s, 0, .034, 1.5), ALONG[s], Y, .62, .62, { flip: r < 0, ink: [1, 1, 1, .95] }); else D.add(rnd() < .45 ? 'claws' : rnd() < .6 ? 'tally' : 'script', at(s, .1, .034, 1.45), ALONG[s], Y, .95, .95);
    }

    // Halfway to each neighbour, or all the way to a door. Slopes are built further down.
    for (const s of open) {
      const way = c.ways[s], B = dir(s), L = side3(B), [dx] = DIR[s], face = at(s, 0, 0), door = typeof way === 'object', n = door ? null : CROSS[way], e = n && stretch(c.id, way); if (e?.rise) continue;
      const len = door ? Math.abs(dx ? way.at - face.x : way.at - face.z) : e.len / 2 - HALF, there = n ? zone(n) : z, both = [is(sideName(L)), is(sideName(L.clone().negate()))];
      tube(k, face, B, len, { top, tints: [z.tint, blend(z.tint, there.tint, n ? .5 : 0)], wet: z.wet, rough: z.rough, c0: both });
      if (!old(c)) dress(k, c, face, B, len, 0, door);
      if (door) { // the frame on this side of the room's wall
        const goal = SIGNS[way.stop] && way.stop, q = face.clone().addScaledVector(B, len - .42), t = { tint: blend(z.tint, LIME, .6) }; for (const i of [-1, 1]) { across(k, 'rock', .36, 2.55, .5, q, B, i * 1.02, 1.2, 0, t); across(k, 'rock', .44, .2, .58, q, B, i * 1.01, .08, 0, t); } across(k, 'rock', 2.5, .84, .54, q, B, 0, 2.8, 0, t);
        const f = q.clone().addScaledVector(B, -.3); if (goal) k.K.add(goal, f.setY(2.76), ALONG[s], Y, .74, .74); else decal(sign(way.name, { h: 160, size: 84, bg: '#2a1709' }), 2.25, .35, f.x, 2.72, f.z, s, P, { transparent: false });
        if (!old(c) && !blank.length && torches.length === t0) { const p = face.clone().addScaledVector(B, .7).addScaledVector(L, HALF); lamp(k, p.x, 2, p.z, sideName(L), .8, 110); } continue;
      }
      const framed = signs(k, c, s, e.len / 2); if (!blank.length && !old(c) && torches.length === t0 && len > 2) { const p = face.clone().addScaledVector(B, .55).addScaledVector(L, HALF); lamp(k, p.x, 2, p.z, sideName(L), .8, 110); }
      if (n.id < c.id || c.id === 'b5_7' && n.id === 'b5_8') continue; // each gap once, and not where the slab is
      const lo = Math.min(top, high(n)), hi = Math.max(top, high(n)), m = face.clone().addScaledVector(B, len), t = { tint: blend(blend(z.tint, there.tint, .5), LIME, .25) }; if (hi > lo) across(k, 'rock', HALF * 2 + .16, hi - lo + .3, .36, m, B, 0, (hi + lo) / 2 - .1, 0, t);
      const r = hi > lo ? 0 : !old(c) || e.len > 6 ? (e.len > 8.5 || !framed ? .3 + rnd() * .7 : 9) : rnd();
      if (r < .5) { for (const q of [-1, 1]) { across(k, 'rock', .28, lo - .28, .46, m, B, q * (HALF - .1), (lo - .3) / 2, 0, t); across(k, 'rock', .36, .18, .56, m, B, q * (HALF - .1), .07, 0, t); } across(k, 'rock', HALF * 2 + .16, .36, .52, m, B, 0, lo - .16, 0, t); for (const q of [-1, 1]) D.add('strip', m.clone().addScaledVector(B, q * .276).setY(lo - .16), ALONG[q > 0 ? OPPOSITE[s] : s], Y, 1.86, .27, { v: [.75, 1] }); }
      else if (r < .72) { for (const q of [-1, 1]) across(k, 'wood', .15, lo - .14, .15, m, B, q * (HALF - .13), (lo - .16) / 2, 0, { rz: q * .035 * (dx ? 1 : -1), rough: .02 }); across(k, 'wood', HALF * 2 + .1, .17, .18, m, B, 0, lo - .13, 0, { rz: (rnd() - .5) * .05 }); } // somebody is holding the ceiling up
      else if (r < .86) across(k, 'wood', .12, 2.35, .2, m, B, (rnd() < .5 ? -1 : 1) * (HALF - .3), 1.12, 0, { rz: .2 * (rnd() < .5 ? 1 : -1) });
      else if (r < 2 && e.len > 6) { const q = rnd() < .5 ? -1 : 1; across(k, 'rock', .46, .42, .74, m, B, q * .84, .18, 0, { tint: there.tint, rough: .1, rx: .06, ry: rnd() * .5 }); across(k, 'rock', .36, .3, .5, m, B, q * .86, .5, .1, { tint: there.tint, rough: .12, rz: .22, ry: 1 + rnd() }); const p = m.clone().addScaledVector(L, q * .75); R.rubble(p.x, 0, p.z, 12, .55, there.tint); dark(k, p.x, 0, p.z, 1.2); } // some of the roof came down here
    }
    // The corners the route doesn't cut
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const A = a < 0 ? 'w' : 'e', B = b < 0 ? 'n' : 's', walls = !is(A) + !is(B); if (!walls) { if (old(c) && rnd() < .22 && top > LOW) chain(k, c.x + a * .86, top, c.z + b * .86, 6 + (rnd() * 7 | 0)); continue; }
      const r = rnd(), x = c.x + a * .8, y = c.z + b * .8; if (r < .3) { R.rubble(x, 0, y, 5 + (rnd() * 4 | 0), .3, z.tint); dark(k, x, 0, y, .7); } else if (r < .46) { pot(k, x, 0, y, .42 + rnd() * .3); if (rnd() < .5) pot(k, x - a * (is(B) ? .02 : .42), 0, y - b * (is(B) ? .42 : .02), .3 + rnd() * .12); } else if (r < .54 && top > LOW && z !== UP) chain(k, x, top, y, 6 + (rnd() * 8 | 0));
      if (walls === 2 && rnd() < .8 && z.wet < .3) { const n = V(-a, 0, -b).normalize(), U = Y.clone().cross(n); D.add('web', V(c.x + a * (HALF - .3), top - .43, c.z + b * (HALF - .3)), U, Y, .86, .86, { ink: [.8, .85, .95, .5] }); }
    }
    if (rnd() < .3) D.add('crack', V(c.x, .032, c.z), rnd() < .5 ? X : Z, rnd() < .5 ? nZ : nX, 1.9, 1.9, { ink: [1, 1, 1, .8] });
    if (!moon && (old(c) ? rnd() < .34 : z.wet > .1)) wet.add('blob', V(c.x + (rnd() - .5) * .8, .028, c.z + (rnd() - .5) * .8), X, nZ, .8 + rnd() * .9, .7 + rnd() * .7);

    // Paw prints, all the way from the first crossing to somebody bigger
    for (let q = 'b4_3', from = null; q; ) { const s = q === 'b0_7' ? 'w' : paws[q], n = q === 'b0_7' ? null : CROSS[q].ways[s]; if (q === c.id) { const walk = (a, sign) => { const u = dir(a).multiplyScalar(sign), r = u.clone().cross(Y), start = sign < 0 ? 1.7 : .3; for (let i = 0; i < 4; i++) { const k = sign < 0 ? start - i * .42 : start + i * .42, o = V(c.x, .036, c.z).addScaledVector(dir(a), k).addScaledVector(r, (i % 2 ? .085 : -.085) + .2); D.add('paw', o, r, u, .13, .13, { ink: [1, .9, .75, .6] }); } }; if (from) walk(from, -1); if (s) walk(s, 1); } from = s && OPPOSITE[s]; q = n; }
    if (EYES.includes(c.id)) { const e = pair(), s = open[0], o = V(c.x, .6, c.z).addScaledVector(dir(s), -.6).addScaledVector(ALONG[s], .5); e.position.copy(o); P.add(e); eyes.push({ e, t: rnd() * 5, min: 4.2, max: 11 }); }
    if (c.id === 'n8') sledge(k, c.x + .2, c.z + .74, nX); if (c.id === 'n2') sledge(k, c.x + 2.2, c.z - .8, X); if (c.id === 'n4') { R.stone('rock', .5, .46, .7, c.x - .8, .2, c.z + .75, { tint: LIME }); R.stone('rock', .44, .4, .6, c.x - .82, .63, c.z + .78, { tint: LIME, ry: .2 }); dark(k, c.x - .8, 0, c.z + .75, 1, 1.2); }
  }

  // ---------- The slopes ----------
  for (const c of cells) for (const s of SIDES) {
    const q = next(c, s), e = q && stretch(c.id, q.id); if (!e || e.rise <= 0) continue; // from the lower end only
    const D = dir(s), L = side3(D), R = L.clone().negate(), k = chunk(slopeOf(c.id, q.id), c.y), from = V(c.x + D.x * HALF, 0, c.z + D.z * HALF), S = e.rise / e.run, a = zone(c), b = zone(q), tints = [a.tint, b.tint], wet = (a.wet + b.wet) / 2, rough = (a.rough + b.rough) / 2, mid = (d, lat, y) => from.clone().addScaledVector(D, d).addScaledVector(L, lat).setY(d * S + y), turns = x => [!!x.ways[sideName(L)], !!x.ways[sideName(R)]], T0 = { rise: e.rise, tints, wet, rough, c0: turns(c), c1: turns(q), floor: false }, slab = wet > .15 ? 'slabWet' : 'slab';
    k.slope = { a: c, b: q, side: s, D, run: e.run, rise: e.rise, high: e.kind === 'gallery' ? 7.6 : 3.4, wide: e.kind === 'gallery' ? 1.45 : 1.25 };
    if (e.kind === 'gallery') { gallery(k, from, D, e.run, e.rise); done(k); continue; }
    if (e.kind === 'stairs') {
      k.R.steps(slab, from, D, R, e.run, e.rise, HALF + .08, tints); tube(k, from, D, e.run, T0); for (const d of [0, e.run]) across(k, 'rock', HALF * 2 + .16, .34, .3, mid(d, 0, 0), D, 0, HIGH + .05, 0, { tint: blend(d ? b.tint : a.tint, LIME, .2) }); // a lintel at either end
      // A rope to hold on to, down one side, and a flame halfway on the other
      const n = Math.max(3, Math.round(e.run / 1.6)), pts = []; for (let i = 0; i <= n; i++) { const d = .25 + (e.run - .5) * i / n, p = mid(d, -.99, .95); pts.push(p); if (i < n) pts.push(mid(d + (e.run - .5) / n / 2, -.985, .875)); across(k, 'bronze', .16, .035, .035, p, D, -.05, -.02); across(k, 'bronze', .03, .1, .09, p, D, -.11, -.02); } rope(k, pts);
      const p = mid(e.run / 2, HALF, 2.05); lamp(k, p.x, p.y, p.z, sideName(L), .85, 110); if (e.run > 7.5) for (const d of [.5]) { const m = mid(e.run * d + .9, 0, 0), t = { tint: blend(blend(a.tint, b.tint, .5), LIME, .3) }; for (const i of [-1, 1]) across(k, 'rock', .22, 2.9, .4, m, D, i * 1.02, 1.3, 0, t); across(k, 'rock', 2.35, .4, .44, m, D, 0, 2.86, 0, t); }
    } else { // polished granite for sledges, with a gutter down each side and something for the feet to push against
      const low = 2.6, grey = [.4, .35, .34], U = D.clone().setY(S), lane = (lat0, lat1, y, more) => k.R.panel('slabWet', from.clone().addScaledVector(R, lat0).setY(y), U, L, e.run, [0, lat1 + lat0], { tints: [grey, grey], cut: 1.5, out: .008, groove: .01, ...more }); tube(k, from, D, e.run, { ...T0, top: low });
      lane(.76, .76, 0, { worn: (d, w) => Math.exp(-(((w - .76) / .5) ** 2)) }); lane(HALF + .1, HALF + .1, -.12, { shade: () => .4 }); for (const i of [-1, 1]) k.R.panel('slabWet', i > 0 ? mid(e.run, .76, -.12) : from.clone().addScaledVector(R, .76).setY(-.12), i > 0 ? U.clone().negate() : U, Y, e.run, [0, .12], { tints: [grey, grey], cut: 1.5, out: .004, groove: .004, shade: () => .5 });
      for (const d of [.03, e.run - .03]) across(k, 'rock', HALF * 2 + .2, .2, .12, mid(d, 0, 0), D, 0, -.105, 0, { tint: grey }); // the gutters stop short of the ends
      for (let d = .4; d < e.run - .2; d += .72) { const p = mid(d, 0, .02); across(k, 'wood', .92, .05, .09, p, D, 0, 0, 0, { rough: .02 }); }
      for (const [d, y] of [[.14, 0], [e.run - .14, e.rise]]) { const m = from.clone().addScaledVector(D, d).setY(y), t = { tint: blend(a.tint, LIME, .4) }; across(k, 'rock', 2.4, .72, .36, m, D, 0, 2.86, 0, t); for (const i of [-1, 1]) across(k, 'rock', .22, 2.75, .34, m, D, i * 1.04, 1.25, 0, t); }
      for (const f of e.run > 11 ? [.3, .72] : [.5]) { const p = mid(e.run * f, f > .5 ? -HALF : HALF, 1.85); lamp(k, p.x, p.y, p.z, sideName(f > .5 ? R : L), .75, 110); }
    }
    dress(k, a.wet > b.wet ? c : q, from, D, e.run, S); signs(k, c, s, e.len / 2 + 1, S, 0); signs(k, q, OPPOSITE[s], e.len / 2 + 1, -S, e.rise, e.kind === 'ramp'); done(k);
  }
  for (const c of cells) done(G[c.id]);

  // Stone slabs close two of the ways, and grind aside for whoever walks up
  slabs.push(doorSlab(6.72, -46, 'e', 2.5, 3.05, G.b4_3.P, ['crack', 'b4_3'])); { const a = CROSS.b5_7; slabs.push(doorSlab(a.x, a.z - PITCH / 2, 'n', 2.3, HIGH, G.b5_7.P, ['b5_7', 'b5_8'], true)); }

  // Cold light down the chimneys
  const air = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: .3 } }, vertexShader: 'varying float y;varying vec3 n,v,w;void main(){y=uv.y;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 q=viewMatrix*a;n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `uniform float t,k;varying float y;varying vec3 n,v,w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2),s=N(w.xz*2.3+vec2(t*.1,w.y*.5-t*.07))*.6+N(w.xy*3.1+vec2(-t*.06,t*.05)+w.z)*.4;gl_FragColor=vec4(vec3(.42,.68,1.)*f*(.12+.88*y)*smoothstep(0.,.1,y)*(.25+s)*k,1.);${OUT}}` }), beamGeo = new THREE.CylinderGeometry(.42, .86, SKY - .1, 28, 1, true), lidM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, 1.5, 2.4) });
  for (const m of moons) { const b = new THREE.Mesh(beamGeo, air), lid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lidM), { x, z } = CROSS[m.id]; b.position.set(x, SKY / 2, z); lid.position.set(x, SKY - .05, z); lid.rotation.x = Math.PI / 2; G[m.id].P.add(b, lid); }
  const pale = air.clone(); pale.uniforms.t = air.uniforms.t; pale.uniforms.k.value = .17;
  { // Daylight finds one hole at the top of the gallery, and falls the length of it
    const k = G['e0>e1'], { a, run, rise } = k.slope, x1 = a.x + HALF + run, hole = V(x1 - .06, rise + 5.35, a.z), foot = V(x1 - run * .62, rise * .38 + .1, a.z), long = hole.distanceTo(foot), b = new THREE.Mesh(new THREE.CylinderGeometry(.24, .85, long, 28, 1, true), pale), lid = new THREE.Mesh(new THREE.PlaneGeometry(.5, .62), lidM);
    b.position.copy(hole).add(foot).multiplyScalar(.5); b.quaternion.setFromUnitVectors(Y, hole.clone().sub(foot).normalize()); lid.position.copy(hole); lid.rotation.y = -Math.PI / 2; k.P.add(b, lid); }
  { // The last corner before the well is lit by the water itself
    const k = G.s6, glow = new Decals(MARKS), m = new THREE.MeshBasicMaterial({ map: marks, vertexColors: true, blending: THREE.AdditiveBlending, ...onTop }), { x, z } = CROSS.s6, add = (o, U, W, w, h, a) => glow.add('glow', o, U, W, w, h, { ink: [.04, .62 * a, .56 * a, 1] }); m.depthTest = true;
    for (const q of [-1, 1]) add(V(x + 2.3, 1.2, z + q * (HALF - .05)), q > 0 ? nX : X, Y, 4.4, 3.6, .3); add(V(x + 2.2, HIGH - .08, z), X, Z, 3, 2.2, .3); add(V(x + 2.4, .05, z), X, nZ, 3, 2.1, .5); glow.mesh(m, k.P); }

  const sunk = buildPool({ T, M: { ...M, wood: own.wood }, pool, mesh, box, decal, touch, torch, cat, doorway, columnGeo }); for (const t of torches) if (!t.cell && t.p.z < -54.5 && t.p.x < -6.9 && t.p.x > -19.2 && t.p.z > -66.2 && t.p.y > 0 && t.p.y < 5) Object.assign(t, { cell: 'pool', passage: true, reach: 200 });
  G.pool = { id: 'pool', P: pool, on: false };

  // ---------- What can be seen from where ----------
  // From a crossing, every way is followed as far as it runs straight. It may bend up or down once on the way, and that is as far as the eye gets.
  // One step into the side ways too, and the corner beyond when that is close.
  const chunks = Object.values(G), slopes = chunks.filter(k => k.slope).map(k => k.slope), fresh = () => ({ chunks: new Set(), doors: new Map() });
  const aside = (S, q, x, s) => { const w = q.ways[x]; if (!w) return; if (typeof w === 'object') { if (!S.doors.has(w)) S.doors.set(w, 4); if (w.cross === 'b0_7') S.chunks.add('pool'); return; } const e = stretch(q.id, w); if (e.rise) { S.chunks.add(slopeOf(q.id, w)); return; } S.chunks.add(w); const n = CROSS[w].ways[s]; if (e.len < 5 && typeof n === 'string' && !stretch(w, n).rise) S.chunks.add(n); };
  function look(S, c, s) {
    S.chunks.add(c.id); let q = c, grade = null, bends = 0;
    for (;;) {
      const w = q.ways[s]; if (!w) return S; if (typeof w === 'object') { S.doors.set(w, 99); if (w.cross === 'b0_7') S.chunks.add('pool'); return S; }
      const e = stretch(q.id, w), now = e.rise / e.run; if (grade !== null && Math.abs(now - grade) > .01 && ++bends > 2) { if (e.rise) S.chunks.add(slopeOf(q.id, w)); return S; } grade = now;
      if (e.rise) S.chunks.add(slopeOf(q.id, w)); q = CROSS[w]; S.chunks.add(q.id); for (const x of SIDES) if (x !== s && x !== OPPOSITE[s]) aside(S, q, x, s);
    }
  }
  const seen = {}; for (const c of cells) { const S = seen[c.id] = fresh(); for (const s of SIDES) look(S, c, s); }
  { // The old side passages are close-set enough to look through on the slant, so there the lines of sight are walked one by one, over a plan drawn in squares of 20 cm
    const flatOnes = cells.filter(c => c.y === 0 && c.x > -8), W = 260, H = 330, X0 = -8, Z0 = -70, plan = new Uint8Array(W * H), fill = (x0, x1, z0, z1, n) => { for (let j = Math.max(0, Math.round((z0 - Z0) * 5)); j < Math.round((z1 - Z0) * 5); j++) plan.fill(n, j * W + Math.max(0, Math.round((x0 - X0) * 5)), j * W + Math.round((x1 - X0) * 5)); };
    flatOnes.forEach((c, i) => { fill(c.x - HALF, c.x + HALF, c.z - HALF, c.z + HALF, i + 1); for (const s of SIDES) { const n = next(c, s); if (!n || n.y) continue; const [dx, dz] = DIR[s], l = stretch(c.id, n.id).len / 2, a = c.x + dx * l, b = c.z + dz * l; fill(Math.min(c.x, a) - Math.abs(dz) * HALF, Math.max(c.x, a) + Math.abs(dz) * HALF, Math.min(c.z, b) - Math.abs(dx) * HALF, Math.max(c.z, b) + Math.abs(dx) * HALF, i + 1); } });
    flatOnes.forEach(c => { if (!old(c)) return; const S = seen[c.id].chunks; if (Math.hypot(c.x - CROSS.b0_7.x, c.z - CROSS.b0_7.z) < 5) S.add('pool'); const from = [[0, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]; for (const s of SIDES) if (next(c, s)) for (const d of [1.1, 1.7]) for (const l of [-.4, .4]) from.push([DIR[s][0] * d + DIR[s][1] * l, DIR[s][1] * d + DIR[s][0] * l]);
      for (const [ox, oz] of from) for (let r = 0; r < 220; r++) { const a = r / 220 * Math.PI * 2, dx = Math.cos(a) * .18, dz = Math.sin(a) * .18; let x = c.x + ox, z = c.z + oz, last = 0; for (;;) { const i = (x - X0) * 5 | 0, j = (z - Z0) * 5 | 0; if (i < 0 || j < 0 || i >= W || j >= H) break; const n = plan[j * W + i]; if (!n) break; if (n !== last) { S.add(flatOnes[n - 1].id); last = n; } x += dx; z += dz; } } });
  }
  for (const { a, b, side } of slopes) { const S = seen[slopeOf(a.id, b.id)] = fresh(); S.chunks.add(slopeOf(a.id, b.id)); look(S, b, side); look(S, a, OPPOSITE[side]); for (const [q, s] of [[a, OPPOSITE[side]], [b, side]]) for (const x of SIDES) if (DIR[x][0] !== DIR[side][0] && DIR[x][0] !== -DIR[side][0]) aside(S, q, x, s); }
  const mouth = new Map(DOORS.map(d => { const S = look(fresh(), CROSS[d.cross], OPPOSITE[d.side]); for (const x of SIDES) if (x !== d.side && x !== OPPOSITE[d.side]) aside(S, CROSS[d.cross], x, OPPOSITE[d.side]); if (d.cross === 'b0_7') S.chunks.add('pool'); return [d, S]; }));
  const boxes = Object.entries(ROOMS).map(([id, r]) => { const [a, b, c] = r.at || [0, 0, 0]; return { id, x0: r.x[0] + a, x1: r.x[1] + a, z0: r.z[0] + c, z1: r.z[1] + c, y0: b, y1: b + r.h }; }), roomAt = p => { for (const r of boxes) if (p.x > r.x0 - .3 && p.x < r.x1 + .3 && p.z > r.z0 - .3 && p.z < r.z1 + .3 && p.y > r.y0 - 1 && p.y < r.y1 + 1) return r.id; return null; };
  const wallOf = d => { const [dx] = DIR[d.side], c = CROSS[d.cross]; return dx ? V(d.at, c.y, c.z) : V(c.x, c.y, d.at); }, outs = DOORS.filter(d => d.stop !== 'passages').map(d => ({ d, S: mouth.get(d), p: wallOf(d), out: dir(d.side), room: roomAt(wallOf(d).addScaledVector(dir(d.side), .5)) }));
  const shut = d => d.cross === 'b4_3' && slabs[0].t < 0;
  // The piece of the tunnels a point is in, or null
  function piece(p) {
    for (const c of cells) { const y = p.y - c.y; if (y < -.6 || y > 4.4) continue; const x = p.x - c.x, z = p.z - c.z, ax = Math.abs(x), az = Math.abs(z); if (ax < 1.25 && az < 1.25) return c; if (ax > 7.2 && az > 7.2) continue;
      for (const s of SIDES) { const w = c.ways[s]; if (!w) continue; const [dx, dz] = DIR[s], along = x * dx + z * dz; if (along < 0 || Math.abs(dx ? z : x) > 1.25) continue; if (typeof w === 'object') { if (along < Math.abs(dx ? w.at - c.x : w.at - c.z)) return c; } else { const n = CROSS[w]; if (n.y === c.y && along <= (Math.abs(n.x - c.x) + Math.abs(n.z - c.z)) / 2) return c; } } }
    for (const k of slopes) { const x = p.x - k.a.x, z = p.z - k.a.z, along = x * k.D.x + z * k.D.z - HALF; if (along < -.2 || along > k.run + .2 || Math.abs(x * k.D.z) + Math.abs(z * k.D.x) > k.wide) continue; const y = p.y - k.a.y - along * k.rise / k.run; if (y > -.6 && y < k.high) return k; }
    return null;
  }
  const flat = Math.hypot, mine = torches.filter(t => t.cell), looking = V(0, 0, 0), at3 = V(0, 0, 0), views = [], open = g.userData.open = new Set(); let cold = null, k = 0;
  const view = S => { if (!views.includes(S)) views.push(S); };
  return {
    group: g, slabs, cats: [sunk.queen], ...sunk,
    // The crossing whose piece of the tunnels a point is in, or null in a room
    where(eye) { const p = piece(eye); if (!p) return null; if (p.id) return p.id; return (eye.x - p.a.x) ** 2 + (eye.z - p.a.z) ** 2 < (eye.x - p.b.x) ** 2 + (eye.z - p.b.z) ** 2 ? p.a.id : p.b.id; },
    // The doors (entries of DOORS) somebody in the tunnels could be looking through right now
    open,
    // `beam` is the one light with a shadow. Nobody else needs it down here, so it shines down the nearest chimney.
    frame(dt, time, eye, beam, gaze) {
      views.length = 0; open.clear(); const p = piece(eye), inPool = !p && eye.x < -6.9 && eye.x > -19.2 && eye.z < -54.5 && eye.z > -66.2 && eye.y > -1;
      if (inPool) view(mouth.get(CROSS.b0_7.ways.w));
      else if (p?.id) { view(seen[p.id]); for (const s of SIDES) { const n = next(p, s); if (n && n.y === p.y && flat(n.x - eye.x, n.z - eye.z) < (old(p) ? 2.2 : 3.6)) view(seen[n.id]); } for (const s of slopes) if ((s.a === p || s.b === p) && Math.abs((eye.x - p.x) * s.D.x + (eye.z - p.z) * s.D.z) > .7) view(seen[slopeOf(s.a.id, s.b.id)]); }
      else if (p) { view(seen[slopeOf(p.a.id, p.b.id)]); for (const q of [p.a, p.b]) if (flat(q.x - eye.x, q.z - eye.z) < 3.4) view(seen[q.id]); }
      else { // from a room, whatever its own doors let in, and the doors of other rooms that face this way across them
        const room = roomAt(eye); for (const o of outs) { if (o.room === room) { view(o.S); continue; } const off = (eye.x - o.p.x) * -o.out.x + (eye.z - o.p.z) * -o.out.z, wide = Math.abs(o.out.x ? eye.z - o.p.z : eye.x - o.p.x); if (Math.abs(eye.y - o.p.y) < 3 && off < -1 && off > -52 && wide < 1.5 - off * .35 && gaze.x * o.out.x + gaze.z * o.out.z < -.2) view(o.S); }
      }
      for (const S of views) for (const [d, far] of S.doors) { if (d.stop === 'passages' || shut(d)) continue; const [dx, dz] = DIR[d.side], c = CROSS[d.cross], away = flat(c.x - eye.x, c.z - eye.z), ahead = gaze.x * dx + gaze.z * dz; if (away < far && ahead > (away < 4 ? -.25 : .3)) open.add(d); }
      if (p) for (const d of open) for (const o of outs) if (o.d !== d && o.d.stop === d.stop) view(o.S); // straight through a room and into the tunnels on its far side
      for (const c of chunks) { c.on = false; for (const S of views) if (S.chunks.has(c.id)) { c.on = true; break; } if (c.id === 'pool' && inPool) c.on = true; c.P.visible = c.on; }
      for (const t of mine) t.hid = !G[t.cell].on; // no light through walls
      this.rooms.visible = !p && !inPool || open.size > 0; // deep in here, nothing else is in sight
      air.uniforms.t.value = time;
      if (beam) { let best = null; for (const m of moons) if (G[m.id].on) { m.d = flat(m.p.x - eye.x, m.p.z - eye.z); if (!best || m.d < best.d) best = m; } if (best !== cold) { k *= 1 - damp(9, dt); if (k < .03) { cold = best; k = 0; } } else if (cold) k += (1 - k) * damp(4, dt); if (cold) { beam.position.copy(cold.p); beam.target.position.set(cold.p.x + .02, CROSS[cold.id].y, cold.p.z); beam.angle = .17; beam.color.setRGB(.5, .74, 1); } beam.intensity = 110 * k; } else k = 0;
      // The statues do not move. They would like that to be clear.
      for (const h of heads) { const p = h.s.parent; if (p && !p.visible) continue; looking.copy(eye); h.s.worldToLocal(looking); const want = Math.max(-1.25, Math.min(1.25, Math.atan2(looking.x, looking.z))); h.turn += (want - h.turn) * damp(.9, dt); h.head.rotation.set(Math.max(-.35, Math.min(.2, -Math.atan2(looking.y - 1.6, flat(looking.x, looking.z)))), h.turn, 0); }
      for (const q of eyes) { if (!q.e.parent.visible) { q.e.visible = false; continue; } const d = q.e.getWorldPosition(at3).distanceTo(eye), on = d < q.max && d > q.min && Math.sin(time * .9 + q.t) > -.6 && (time * 1.3 + q.t) % 3.1 > .16; q.e.visible = on; if (on) q.e.lookAt(eye); }
      if (pool.visible) sunk.sail(dt, time);
    },
  };
}
const potGeo = new THREE.LatheGeometry([[0, 0], [.2, 0], [.34, .3], [.36, .55], [.22, .85], [.16, .95], [.24, 1.05], [.22, 1.06]].map(p => new THREE.Vector2(...p)), 18);

// ---------- The sunken chamber ----------
function buildPool({ T, M, pool, mesh, box, decal, touch, torch, cat, doorway, columnGeo }) {
  const shore = -9.4, mid = -60.4, still = new THREE.Group(); pool.add(still);
  // Black depth instead of a floor
  for (const m of pool.children) if (m.material === M.floor) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < shore + .3) p.setY(i, -5); p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
  box(2.4, .34, 11, M.stone, shore + 1.2, .17, -60.5, still); box(.14, .1, 11, M.gold, shore + .02, .33, -60.5, still); for (let i = 0; i < 2; i++) box(.5, .2 - i * .1, 2.6, M.stone, shore - .22 - i * .45, .1 - i * .05, mid, still);
  for (const x of [-11.3, -14.5, -17.7]) for (const s of [-1, 1]) mesh(columnGeo, M.column, x, -.3, mid + s * 3.65, still).scale.set(.66, .75, .66);
  for (const [z, s] of [[-65.2, .9], [-64.6, .6], [-56, .75]]) mesh(potGeo, pick([M.gold, M.lapis, M.red]), -7.6, .34, z, still).scale.setScalar(s);
  for (const [x, z, s] of [[-13, -66, 'n'], [-13, -55, 's'], [-19, mid - 2.35, 'w'], [-19, mid + 2.35, 'w'], [-8.3, -55, 's']]) torch(x, 2.7, z, s, 1, pool);
  doorway(-7, -59.6, 'e', 2.2, 3, 'Way back', pool);
  // Her Majesty, three metres tall
  box(2.9, 1, 3.1, M.lapis, -17.3, 0, mid, still); box(3, .1, 3.2, M.gold, -17.3, .5, mid, still); box(2.4, .22, 2.6, M.basalt, -17.3, .64, mid, still);
  const queen = cat(1.8, { stone: true }); queen.position.set(-17.45, .74, mid); queen.rotation.y = Math.PI / 2; pool.add(queen); const { head, torso, tip } = queen.userData; for (const q of [queen, torso, tip]) melt(q, false); { const eyes = queen.userData.eyes; eyes.forEach(e => e.removeFromParent()); melt(head, false); const bright = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 3.4, 2.9) }); eyes.forEach(e => { e.material = bright; head.add(e); }); }
  const glowM = c => new THREE.SpriteMaterial({ map: T.glow, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); for (const s of [-1, 1]) { const h = new THREE.Sprite(glowM(new THREE.Color(.1, .75, .62))); h.position.set(s * .115, .035, .3); h.scale.setScalar(.46); head.add(h); }

  // The boat that carries the sun through the night. The cats do the sailing.
  const boat = new THREE.Group(), L = 2.15, skin = M.wood.clone(); skin.side = THREE.DoubleSide; pool.add(boat);
  const rim = u => .5 + .78 * Math.abs(u) ** 3.4, keel = u => -.12 + 1.26 * Math.abs(u) ** 4.2, wide = u => .56 * Math.max(0, 1 - Math.abs(u) ** 2.7) ** .75 + .035;
  const loft = (nu, nv, f) => { const g = new THREE.BufferGeometry(), p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, q = f(u, j / nv); p.push(...q); uv.push(q[0] * .8, j / nv * 1.3); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  mesh(loft(44, 14, (u, v) => { const a = v * Math.PI, y0 = rim(u), y1 = keel(u); return [u * L, y0 - (y0 - y1) * Math.sin(a) ** .75, Math.cos(a) * wide(u)]; }), skin, 0, 0, 0, boat); mesh(loft(30, 1, (u, v) => [u * L * .8, .4 + .1 * Math.abs(u) ** 3, (v * 2 - 1) * wide(u * .8) * .96]), skin, 0, 0, 0, boat);
  const tube = (pts, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8), m, 0, 0, 0, boat), run = k => Array.from({ length: 23 }, (_, i) => { const u = i / 11 - 1; return [u * L, rim(u) + .01, k * (wide(u) + .012)]; });
  for (const k of [-1, 1]) { tube(run(k), .032, M.gold, 60); tube(run(k).map(([x, y, z]) => [x, y - .11, z * 1.005]), .014, M.red, 60); }
  for (const s of [-1, 1]) { tube([[s * 2.02, 1.02, 0], [s * 2.24, 1.45, 0], [s * 2.3, 1.9, 0], [s * 2.12, 2.2, 0], [s * 1.84, 2.18, 0]], .06, M.gold, 26); const b = mesh(new THREE.ConeGeometry(.17, .3, 14, 1, true), M.gold, s * 1.74, 2.12, 0, boat); b.material = M.gold; b.rotation.z = s * -1.15 + (s > 0 ? Math.PI * 0 : 0); mesh(new THREE.SphereGeometry(.09, 14, 10), M.lapis, s * 1.8, 2.15, 0, boat); for (const y of [1.3, 1.62]) mesh(new THREE.TorusGeometry(.068, .02, 6, 16), M.lapis, s * (y < 1.5 ? 2.17 : 2.275), y, 0, boat).rotation.x = Math.PI / 2; }
  // The shrine, and the sun it carries
  for (const x of [-.42, .42]) for (const z of [-.26, .26]) mesh(new THREE.CylinderGeometry(.028, .036, .62, 10), M.gold, x, .72, z, boat); box(1.04, .1, .74, M.lapis, 0, .46, 0, boat); box(1.02, .07, .7, M.lapis, 0, 1.05, 0, boat); box(1.14, .055, .8, M.gold, 0, 1.11, 0, boat); box(.6, .1, .4, M.gold, 0, 1.18, 0, boat);
  for (const s of [-1, 1]) tube([[s * .12, 1.2, 0], [s * .4, 1.34, 0], [s * .5, 1.68, 0], [s * .38, 2.02, 0]], .036, M.gold, 20);
  const sunM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 2.5, .62) }), sun = new THREE.Mesh(new THREE.SphereGeometry(.31, 32, 24), sunM); sun.position.set(0, 1.6, 0); const halo = new THREE.Sprite(glowM(new THREE.Color(.95, .38, .08))); halo.position.copy(sun.position); halo.scale.setScalar(2.6);
  for (const [z, k] of [[-.62, 1], [.62, -1]]) { const o = new THREE.Group(); o.position.set(-1.35, .95, z); o.rotation.set(k * .22, 0, -.7); boat.add(o); mesh(new THREE.CylinderGeometry(.022, .022, 2, 8), M.wood, 0, 0, 0, o); box(.17, .55, .03, M.red, 0, -1.05, 0, o); }
  const crew = (x, k, r) => { const s = cat(k, { stone: true }); s.position.set(x, .42, 0); s.rotation.y = r; boat.add(s); }; crew(1.2, .3, Math.PI / 2); crew(-1.22, .27, Math.PI / 2);
  boat.position.set(-13.4, .16, mid); boat.rotation.y = Math.PI / 2; melt(boat); for (const o of [...boat.children]) o.isGroup && o.removeFromParent(); boat.add(sun, halo);
  const hit = mesh(new THREE.BoxGeometry(4.4, 2, 1.2), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.1, 0, boat); hit.castShadow = false; touch(hit, 'Fun fact', 'fact').userData.i = 2;
  const card = factTablet(FACTS[2]); box(.12, 1.72, 2.24, M.gold, -7.06, 2, -63.2, still); // on the wall by the door, for the way out
  touch(decal(card, 2.1, 1.575, -7.13, 2, -63.2, 'e', pool, { transparent: false, emissive: 0xffffff, emissiveMap: card, emissiveIntensity: .25 }), 'Fun fact', 'fact').userData.i = 2;
  melt(still); pool.traverse(o => { if (o.isMesh && !o.userData.act) o.userData.feet = []; });

  // Black water. Without a true mirror it still finds the flames, the sun and her eyes by following each reflected ray.
  const lights = [[-13, 2.95, -65.6, 0], [-13, 2.95, -55.4, 0], [-18.6, 2.95, mid - 2.35, 0], [-18.6, 2.95, mid + 2.35, 0], [-13.4, 1.76, mid, 1], [-17, 3.75, mid - .2, 2], [-17, 3.75, mid + .2, 2]];
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 11), waterMaterial({ deep: 0x00060a, shallow: 0x01202a, roof: 0x04101e, flame: 0x3a1c0a, wave: .07 }, '', `vec3 c=mix(shallow,deep,smoothstep(0.,1.6,4.8-l.x));float edge=1.;
      float k=mirror>.5?.45:1.;vec3 q=reflect(-v,n);${lights.map(([x, y, z, k]) => `{vec3 d=vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})-w;float s=length(cross(d,q)*vec3(1.,.55,1.));c+=k*${k === 1 ? 'vec3(1.7,.72,.16)*(exp(-s*s*9.)+.16*exp(-s*1.7))' : k ? 'vec3(.1,1.,.85)*exp(-s*s*70.)' : 'vec3(1.5,.6,.16)*(exp(-s*s*12.)+.1*exp(-s*2.))'};}`).join('')}
      if(mirror>.5)c+=texture2D(seen,m.xy/m.w+n.xz*.05).rgb*.5;`)); water.rotation.x = -Math.PI / 2; water.position.set(shore - 4.8, .16, -60.5); pool.add(water);
  // Light thrown back up by the water, crawling over the walls
  const shimmer = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;varying vec2 u;void main(){u=uv;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader: `uniform float t;varying vec3 w;varying vec2 u;void main(){vec2 p=vec2(w.x+w.z,w.y*.8)*1.9,q=p;float c=0.;for(int i=0;i<3;i++){float k=float(i)+1.;q=p+vec2(cos(t*.5/k-q.x)+sin(t*.4+q.y),sin(t*.45-q.y)+cos(t*.35/k+q.x));c+=1./length(vec2(p.x/(sin(q.x+t*.3)/.09),p.y/(cos(q.y+t*.3)/.09))+1e-3);}c=pow(clamp(c*.11,0.,1.),1.6);gl_FragColor=vec4(vec3(.08,.42,.5)*c*smoothstep(4.4,.2,w.y)*smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*1.5,1.);${OUT}}` });
  for (const [w, x, z, r] of [[11, -18.97, -60.5, Math.PI / 2], [9.6, -14.2, -65.97, 0], [9.6, -14.2, -55.03, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.3), shimmer); m.position.set(x, 2.3, z); m.rotation.y = r; pool.add(m); }
  return { water, boat, queen, sail(dt, time) { boat.position.y = .13 + Math.sin(time * .9) * .03; boat.rotation.set(Math.sin(time * .7) * .025, Math.PI / 2 + .2 + Math.sin(time * .13) * .07, Math.sin(time * .83 + 1) * .022); boat.position.z = mid + Math.sin(time * .11) * .22; halo.material.rotation = time * .03; halo.scale.setScalar(2.6 + Math.sin(time * 1.7) * .08); shimmer.uniforms.t.value = time; } };
}
