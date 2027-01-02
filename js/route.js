// Where everything is: the rooms, the camera's points in each one, and the tunnels between them.
// Units are metres. -z is deeper into the pyramid, +y is up.

// ---------- Rooms ----------
// d: doorways as [side, centre, width, height]. An `open` side has no wall (corridor ends). `t` marks a doorway into the tunnels.
// at: the room is built as if it stood at x, z on the ground floor, then its whole group is moved by this much.
// far: reaches past the pyramid's slope, so it is only drawn while someone is near it.
export const ROOMS = {
  entry:  { x: [-1.7, 1.7], z: [-16, 3], h: 3.7, open: 'ns', d: [['e', -7.4, 2.2, 3, 't']] },
  hall:   { x: [-8, 8], z: [-34, -16], h: 8, d: [['s', 0, 3.4, 3.7], ['n', 0, 3, 3.6], ['w', -25, 3, 3.6], ['e', -25, 3, 3.6]], fancy: 1 },
  east:   { x: [8, 13], z: [-26.5, -23.5], h: 3.6, open: 'ew' },
  projects: { x: [13, 33], z: [-31.5, -18.5], h: 7, d: [['w', -25, 3, 3.6], ['n', 28, 2.2, 3, 't'], ['s', 28, 2.2, 3, 't'], ['e', -25, 2.2, 3, 't']], fancy: 1 },
  sky:    { x: [35, 48], z: [-32, -18], h: 8.6, d: [['w', -25, 2.2, 3, 't']], fancy: 1, far: 1, at: [19.7, 6.4, 0] },       // Flyover, up high
  rapid:  { x: [45.6, 57], z: [-50.7, -39.2], h: 6.6, d: [['s', 51.3, 2.2, 3, 't']], fancy: 1, far: 1, at: [0, 6.4, 0] },     // Rapid, up high too
  stones: { x: [20, 36], z: [-50, -33], h: 8.5, d: [['s', 28, 2.2, 3, 't']], fancy: 1, at: [9.3, -6.4, -14.9] },             // the physics engine, further down
  well:   { x: [21, 35], z: [-17, -5], h: 7.2, d: [['w', -14.2, 2.2, 3, 't']], fancy: 1, at: [27.5, -9.6, 0] },              // WikiPulse, at the bottom
  west:   { x: [-13, -8], z: [-26.5, -23.5], h: 3.6, open: 'ew' },
  work:   { x: [-26, -13], z: [-31.5, -18.5], h: 6, d: [['e', -25, 3, 3.6], ['w', -25, 3, 3.6]], fancy: 1 },
  north:  { x: [-1.5, 1.5], z: [-40, -34], h: 3.6, open: 'ns', d: [['w', -37.1, 2.4, 3]] },
  side:   { x: [-8, -1.5], z: [-38.3, -35.9], h: 3.2, open: 'ew' },
  tomb:   { x: [-6.5, 6.5], z: [-52, -40], h: 5.6, d: [['s', 0, 3, 3.6], ['e', -46, 2.2, 3, 't']], fancy: 1 },
  pool:   { x: [-19, -7], z: [-66, -55], h: 5.6, d: [['e', -59.6, 2.2, 3, 't']], fancy: 1, deep: 1 },
  // The treasury, and the rooms its tunnels lead to
  treasury: { x: [-20, -8], z: [-46, -34.6], h: 7, d: [['e', -37.1, 2.4, 3], ['w', -40.6, 2.2, 3, 't'], ['n', -14, 2.2, 3, 't']], fancy: 1 },
  music:   { x: [-47.5, -35.5], z: [-46.4, -34.6], h: 6, d: [['e', -40.6, 2.2, 3, 't']], fancy: 1, at: [0, 3.2, 0] },
  math:    { x: [-46.5, -35.5], z: [-57.4, -46.8], h: 6.4, d: [['e', -48.4, 2.2, 3, 't']], fancy: 1, at: [0, 3.2, 0] },
  library: { x: [-30.8, -19.2], z: [-68.6, -59.6], h: 6, d: [['s', -24.3, 2.2, 3, 't']], fancy: 1, at: [0, 6.4, 0] },
  quotes:  { x: [-45, -33], z: [-74, -65], h: 5.6, d: [['e', -69.9, 2.2, 3, 't']], fancy: 1, at: [0, -3.2, 0] },
  facts:   { x: [-10.6, .4], z: [-77, -67.9], h: 5, d: [['w', -69.9, 2.2, 3, 't']], fancy: 1, at: [0, -6.4, 0] },
  court:   { x: [-21, -7], z: [-94.1, -81.1], h: 8, d: [['s', -14, 2.2, 3, 't']], fancy: 1, at: [0, -9.6, 0] },
};
// From where a room was built to where it stands
export const place = (room, [x, y, z]) => { const [a, b, c] = ROOMS[room].at || [0, 0, 0]; return [x + a, y + b, z + c]; };

// Where the visitor stands in each of the treasury's rooms and what they look at, in the room's own building coordinates.
// `tall` and `back` are for phones: where to look and where to stand instead.
export const CHAMBERS = {
  music:   { stand: [-38.5, 2.25, -40.5], look: [-47.5, 2.5, -40.5], back: [-36, 2.4, -40.5] },
  math:    { stand: [-37.6, 2.3, -51.9], look: [-46.5, 2.45, -52.1], back: [-35.95, 2.4, -52.1] },
  library: { stand: [-25.4, 2.35, -61], look: [-25.4, 2.45, -68.6], tall: [-26.05, 2.4, -68.6], back: [-26, 2.4, -60.3] },
  quotes:  { stand: [-35.2, 2.1, -69.5], look: [-45, 2.45, -69.5], back: [-33.8, 2.2, -69.5] },
  facts:   { stand: [-9.5, 2, -72.25], look: [.4, 2.05, -72.45], back: [-10.1, 2.1, -72.4] },
  court:   { stand: [-14, 2.1, -83.7], look: [-14, 2.7, -94.1], back: [-14, 2.2, -83] },
};

// ---------- The camera's points ----------
export const NODE = {
  start: [17, 3.4, 47], path: [1.5, 1.9, 20], gate: [0, 1.75, 5], sideDoor: [0, 1.7, -7.4], entry: [0, 1.7, -13], climb1: [9, 9, 17], climb2: [8, 34, -8], climb3: [9, 55, -25], summit: [7.5, 58.6, -35],
  hall: [0, 1.85, -17.4], hw: [-2, 1.7, -23.4], he: [2, 1.7, -23.4], hn: [-2.3, 1.7, -28], doorW: [-7, 1.7, -25], doorE: [7, 1.7, -25], doorN: [0, 1.7, -32.5], portrait: [-1, 2.15, -30.1],
  projects: [13.9, 2.2, -25], turnLeft: [23.8, 2.3, -21.4], turnRight: [23.8, 2.3, -28.6], fork: [27.6, 1.9, -25], doorP: [28, 1.7, -31.2], doorQ: [28, 1.7, -18.8], straight: [23.4, 2.3, -25.9], farRight: [23.4, 2.3, -24.1], doorF: [32.6, 1.8, -25],
  stones: place('stones', [28, 2.3, -34]), well: place('well', [28, 2.1, -16.4]), wellSide: place('well', [22.6, 1.8, -14.6]), flyover: place('sky', [35.6, 3.6, -25]), flyFind: place('sky', [43.4, 3.3, -25.2]), rapid: place('rapid', [51.3, 2.2, -40.3]),
  work: [-13.9, 2.05, -25], bend: [-.3, 1.7, -36.4], side: [-5, 1.7, -37.1], north: [0, 1.7, -38], tomb: [0, 3.1, -41.3], crack: [4.9, 1.75, -45.8],
  treasury: [-9.2, 2.2, -38], goldW: [-18.4, 1.7, -40.6], goldN: [-14, 1.7, -44.4], pool: [-7.8, 2.6, -60.4],
};
for (const [k, c] of Object.entries(CHAMBERS)) { NODE[k] = place(k, c.stand); const [side, along] = ROOMS[k].d[0], r = ROOMS[k]; NODE[k + 'In'] = place(k, side === 'e' ? [r.x[1] - .5, 1.7, along] : side === 'w' ? [r.x[0] + .5, 1.7, along] : [along, 1.7, r.z[1] - .5]); }
export const LINKS = `start-path path-gate gate-entry gate-sideDoor sideDoor-entry entry-hall path-climb1 climb1-climb2 climb2-climb3 climb3-summit
  hall-hw hall-he hw-doorW he-doorE hw-hn he-doorN hn-doorN doorW-hn doorE-doorN hw-portrait hn-portrait
  doorE-projects projects-turnLeft projects-turnRight turnLeft-turnRight turnLeft-fork turnRight-fork fork-doorP fork-doorQ fork-doorF
  projects-straight straight-doorF straight-turnLeft straight-turnRight straight-fork projects-farRight farRight-doorF farRight-turnLeft farRight-turnRight farRight-fork straight-farRight flyover-flyFind well-wellSide
  doorW-work doorN-bend bend-north bend-side side-treasury north-tomb tomb-crack treasury-goldW treasury-goldN goldW-goldN
  music-musicIn math-mathIn library-libraryIn quotes-quotesIn facts-factsIn court-courtIn`.split(/\s+/).map(l => l.split('-'));

// ---------- The tunnels ----------
// Each "o" is a crossing, joined by the lines between them. North (-z) is down in both plans, east (+x) is right.
export const PITCH = 3.4, HALF = 1.1, HIGH = 3.1; // metres between crossings, half a passage's width, its height
const PLANS = {
  // From the way in to the project tunnels. The first row is the most northern one here, so `down` is +z.
  a: { x: 4.6, z: -14.2, down: 1, rows: [
    'o-o-o o-o',
    '|   | |  ',
    'o o-o-o-o',
    '| |     |',
    'o-o o-o-o'] },
  // From the burial chamber to the project tunnels, and round the back to the sunken chamber
  b: { x: -4.2, z: -35.8, down: -1, rows: [
    '        o-o-o  ',
    '        |   |  ',
    '        o o-o  ',
    '        | |    ',
    '        o-o-o  ',
    '            |  ',
    '        o-o-o  ',
    '        |      ',
    '        o-o o  ',
    '          | |  ',
    '        o-o-o  ',
    '        |   |  ',
    'o-o-o o-o o-o-o',
    '|   | | | |   |',
    'o o-o-o o-o o-o',
    '| |       | |  ',
    'o-o o-o-o-o o-o',
    '    |   |     |',
    'o-o-o o-o-o-o-o'] },
};
export const DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, OPPOSITE = { n: 's', s: 'n', e: 'w', w: 'e' };
export const CROSS = {}; // id -> { id, net, x, y, z, stop, ways: { n|e|s|w: id of the next crossing, or an entry of DOORS } }
for (const [k, P] of Object.entries(PLANS)) P.rows.forEach((row, r) => [...row].forEach((c, i) => {
  if (c !== 'o') return; const at = (R, I) => `${k}${I / 2}_${R / 2}`, get = (R, I) => P.rows[R]?.[I], ways = {}, down = P.down > 0 ? 's' : 'n';
  if (get(r, i + 1) === '-') ways.e = at(r, i + 2); if (get(r, i - 1) === '-') ways.w = at(r, i - 2);
  if (get(r + 1, i) === '|') ways[down] = at(r + 2, i); if (get(r - 1, i) === '|') ways[OPPOSITE[down]] = at(r - 2, i);
  CROSS[at(r, i)] = { id: at(r, i), net: k, x: P.x + i / 2 * PITCH, y: 0, z: P.z + P.down * r / 2 * PITCH, ways };
}));
// The tunnels that climb and fall. A crossing is [x, height of its floor, z], and joined ones must lie straight along x or z.
const SPOTS = {
  // Project hall: south door to WikiPulse at the bottom, north door to the physics engine, east door up the great gallery to Flyover and Rapid
  c: { s0: [28, 0, -14.2], s1: [37.3, 0, -14.2], s2: [28, -3.2, -6.4], s3: [37.3, -3.2, -6.4], s4: [21, -3.2, -6.4], s5: [45.1, -6.4, -6.4], s6: [45.1, -9.6, -14.2],
    n0: [28, 0, -35.8], n1: [28, 3.2, -43.6], n2: [37.3, -3.2, -35.8], n4: [37.3, -6.4, -43.6], n5: [45.1, -3.2, -35.8], n6: [45.1, -6.4, -28], n7: [37.3, 3.2, -43.6], n8: [23, 3.2, -43.6], n9: [37.3, 6.4, -35.8], n10: [51.3, 6.4, -35.8],
    e0: [37.3, 0, -25], e1: [51.3, 6.4, -25] },
  // Treasury: west door up to music, math and books, north door down to quotes, facts and the court
  d: { t0: [-24.3, 0, -40.6], t1: [-24.3, 3.2, -48.4], t2: [-32.1, 3.2, -40.6], t3: [-32.1, 3.2, -48.4], t4: [-24.3, 6.4, -56.2], t5: [-32.1, 6.4, -56.2],
    u0: [-14, 0, -50.3], u1: [-14, -3.2, -58.1], u2: [-21.8, 0, -50.3], u3: [-14, -6.4, -69.9], u4: [-14, -9.6, -77.7], u6: [-21.8, -3.2, -58.1], u7: [-29.6, -3.2, -58.1], u8: [-29.6, -3.2, -50.3], u9: [-29.6, -3.2, -69.9] },
};
const JOINS = `a4_0-s0 b6_0-n0
  s0-s1 s0-s2 s1-s3 s1-e0 s2-s3 s2-s4 s3-s5 s5-s6 s6-n6 n6-n5 n5-n2 n2-n0 n2-n4 n2-e0 n0-n1 n1-n8 n1-n7 n7-n9 n9-n10 n10-e1 e0-e1
  t0-t1 t0-t2 t1-t3 t2-t3 t1-t4 t3-t5 t4-t5 u0-u1 u0-u2 u2-u8 u8-u7 u7-u6 u6-u1 u7-u9 u1-u3 u9-u3 u3-u4`.split(/\s+/).map(l => l.split('-'));
for (const [net, spots] of Object.entries(SPOTS)) for (const [id, [x, y, z]] of Object.entries(spots)) CROSS[id] = { id, net, x, y, z, ways: {} };
const sideOf = (a, b) => Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? (b.x > a.x ? 'e' : 'w') : b.z > a.z ? 's' : 'n';
for (const [a, b] of JOINS) { CROSS[a].ways[sideOf(CROSS[a], CROSS[b])] = b; CROSS[b].ways[sideOf(CROSS[b], CROSS[a])] = a; }
// The stretch between two crossings, as seen from `a`. `run` is the length of the slope or level part between their squares.
const KIND = { 'e0|e1': 'gallery', 'n6|s6': 'ramp', 'u3|u9': 'ramp' };
export function stretch(a, b) { const p = CROSS[a], q = CROSS[b], len = Math.abs(p.x - q.x) + Math.abs(p.z - q.z), rise = q.y - p.y; return { side: sideOf(p, q), len, run: len - HALF * 2, rise, kind: rise ? KIND[[a, b].sort().join('|')] || 'stairs' : 'level' }; }

// Where the tunnels come out. `at` is the wall the door is in, `stop` the room it opens into, `node` the camera's point there.
export const DOORS = [
  { cross: 'a0_2', side: 'w', at: 1.7, stop: 'hall', name: 'Hall of Zayd', node: 'sideDoor' },
  { cross: 'b4_3', side: 'w', at: 6.5, stop: 'burial', name: 'Burial chamber', node: 'crack' },
  { cross: 'b0_7', side: 'w', at: -7, stop: 'passages', name: 'The sunken chamber', node: 'pool' },
  { cross: 's0', side: 'n', at: -18.5, stop: 'projects', name: 'Project hall', node: 'doorQ' }, { cross: 'n0', side: 's', at: -31.5, stop: 'projects', name: 'Project hall', node: 'doorP' }, { cross: 'e0', side: 'w', at: 33, stop: 'projects', name: 'Project hall', node: 'doorF' },
  { cross: 's6', side: 'e', at: 48.5, stop: 'wikipulse', name: 'WikiPulse', node: 'wellSide' }, { cross: 'n4', side: 'n', at: -47.9, stop: 'physics', name: 'Physics engine', node: 'stones' }, { cross: 'e1', side: 'e', at: 54.7, stop: 'flyover', name: 'Flyover', node: 'flyover' }, { cross: 'n10', side: 'n', at: -39.2, stop: 'rapid', name: 'Rapid', node: 'rapid' },
  { cross: 't0', side: 'e', at: -20, stop: 'treasury', name: 'The treasury', node: 'goldW' }, { cross: 'u0', side: 's', at: -46, stop: 'treasury', name: 'The treasury', node: 'goldN' },
  { cross: 't2', side: 'w', at: -35.5, stop: 'music', name: 'Music', node: 'musicIn' }, { cross: 't3', side: 'w', at: -35.5, stop: 'math', name: 'Math', node: 'mathIn' }, { cross: 't4', side: 'n', at: -59.6, stop: 'library', name: 'Books', node: 'libraryIn' },
  { cross: 'u9', side: 'w', at: -33, stop: 'quotes', name: 'Quotes', node: 'quotesIn' }, { cross: 'u3', side: 'e', at: -10.6, stop: 'facts', name: 'Fun facts', node: 'factsIn' }, { cross: 'u4', side: 'n', at: -81.1, stop: 'court', name: 'The court', node: 'courtIn' },
];
for (const d of DOORS) { CROSS[d.cross].ways[d.side] = d; LINKS.push([d.cross, d.node]); }
for (const c of Object.values(CROSS)) {
  c.stop = Object.keys(c.ways).length !== 2 || c.id === 'b4_3'; NODE[c.id] = [c.x, c.y + 1.7, c.z];
  for (const w of Object.values(c.ways)) if (typeof w === 'string' && w > c.id) {
    const e = stretch(c.id, w); if (e.kind === 'level') { LINKS.push([c.id, w]); continue; }
    // The foot and the head of every slope are points too, named like `s0>s2`, so the camera follows the steps
    const [dx, dz] = DIR[e.side], q = CROSS[w], a = `${c.id}>${w}`, b = `${w}>${c.id}`; NODE[a] = [c.x + dx * HALF, c.y + 1.7, c.z + dz * HALF]; NODE[b] = [q.x - dx * HALF, q.y + 1.7, q.z - dz * HALF]; LINKS.push([c.id, a], [a, b], [b, w]);
  }
}
export const isPassage = n => n in CROSS || n.includes('>');

// The shortest way from one point to another, as a list of points. The old side passages count double: they are for wandering.
const NEAR = {}; for (const [a, b] of LINKS) { const p = NODE[a], q = NODE[b], d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * (/^[ab]\d/.test(a) && /^[ab]\d/.test(b) ? 2 : 1); (NEAR[a] ??= []).push([b, d]); (NEAR[b] ??= []).push([a, d]); }
export function measure(from) { const far = { [from]: 0 }, prev = { [from]: null }, open = new Set([from]); while (open.size) { let n = null; for (const k of open) if (n === null || far[k] < far[n]) n = k; open.delete(n); for (const [m, d] of NEAR[n]) if (!(m in far) || far[n] + d < far[m] - 1e-9) { far[m] = far[n] + d; prev[m] = n; open.add(m); } } return { far, prev }; }
export function route(a, b) { const { prev } = measure(b), out = [a]; for (let n = prev[a]; n; n = prev[n]) out.push(n); return out; }

// Walks from a crossing until there is a choice to make. Returns the points passed and where it ends.
export function follow(id, side) {
  const path = [id]; let c = CROSS[id], s = side;
  for (;;) {
    const w = c.ways[s]; if (typeof w !== 'string') { path.push(w.node); return { path, door: w, side: s }; }
    if (stretch(c.id, w).rise) path.push(`${c.id}>${w}`, `${w}>${c.id}`);
    c = CROSS[w]; path.push(w); if (c.stop) return { path, end: w, side: s };
    s = Object.keys(c.ways).find(k => k !== OPPOSITE[s]);
  }
}

// ---------- Clues ----------
// Every hidden room has a sign of its own. It is painted by each way that leads there, so the tunnels can be read.
export const SIGNS = { physics: '𓉴', wikipulse: '𓈖', flyover: '𓅃', rapid: '𓃹', music: '𓏣', math: '𓂀', library: '𓏞', quotes: '𓂋', facts: '𓀁', court: '𓇳' };
const HOME = { c: ['physics', 'wikipulse', 'flyover', 'rapid'], d: ['music', 'math', 'library', 'quotes', 'facts', 'court'] };
// What each door into the tunnels is there for: its lintel and its button carry these signs
export const BEHIND = { n0: ['physics'], s0: ['wikipulse'], e0: ['flyover', 'rapid'], t0: ['music', 'math', 'library'], u0: ['quotes', 'facts', 'court'] };
export const CLUES = {}; // crossing -> side -> the rooms that way, nearest first
for (const [net, goals] of Object.entries(HOME)) for (const goal of goals) {
  const door = DOORS.find(d => d.stop === goal), { far, prev } = measure(door.cross);
  for (const c of Object.values(CROSS)) if (c.net === net) { const side = c === CROSS[door.cross] ? door.side : Object.keys(c.ways).find(s => { const w = c.ways[s]; return typeof w === 'string' && (prev[c.id] === w || prev[c.id] === `${c.id}>${w}`); }); if (side) ((CLUES[c.id] ??= {})[side] ??= []).push(goal); c.far = { ...c.far, [goal]: far[c.id] }; }
}
for (const id in CLUES) for (const l of Object.values(CLUES[id])) l.sort((a, b) => CROSS[id].far[a] - CROSS[id].far[b]);
