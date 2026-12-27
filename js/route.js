// Where a visitor can go: the camera's points in each room, and the winding passages between them.

// The route the camera follows between rooms
export const NODE = {
  start: [17, 3.4, 47], path: [1.5, 1.9, 20], gate: [0, 1.75, 5], sideDoor: [0, 1.7, -7.4], entry: [0, 1.7, -13], climb1: [9, 9, 17], climb2: [8, 34, -8], climb3: [9, 55, -25], summit: [7.5, 58.6, -35],
  hall: [0, 1.85, -17.4], hw: [-2, 1.7, -23.4], he: [2, 1.7, -23.4], hn: [-2.3, 1.7, -28], doorW: [-7, 1.7, -25], doorE: [7, 1.7, -25], doorN: [0, 1.7, -32.5], portrait: [-1, 2.15, -30.1],
  projects: [13.9, 2.2, -25], turnLeft: [23.8, 2.3, -21.4], turnRight: [23.8, 2.3, -28.6], fork: [27.6, 1.9, -25], doorP: [28, 1.7, -31.2], stones: [28, 2.3, -34], doorQ: [28, 1.7, -18.8], well: [28, 2.1, -16.4], straight: [23.4, 2.3, -25], doorF: [33.2, 1.9, -25], flyover: [35.6, 3.6, -25],
  work: [-13.9, 2.05, -25], bend: [-.3, 1.7, -36.4], side: [-5, 1.7, -37.1], north: [0, 1.7, -38], tomb: [0, 3.1, -41.3], crack: [4.9, 1.75, -45.8],
  treasury: [-9.2, 2.3, -38], flyFind: [43.4, 3.3, -25.2], denMath: [-17.6, 2.35, -37.4], denMusic: [-17.6, 2.6, -41.8], denBooks: [-18.6, 2.75, -45.6],
  wellSide: [23.4, 1.8, -14.6], stonesSide: [22, 1.8, -35.7],
};
export const LINKS = `start-path path-gate gate-entry gate-sideDoor sideDoor-entry entry-hall path-climb1 climb1-climb2 climb2-climb3 climb3-summit
  hall-hw hall-he hw-doorW he-doorE hw-hn he-doorN hn-doorN doorW-hn doorE-doorN hw-portrait hn-portrait
  doorE-projects projects-turnLeft projects-turnRight turnLeft-turnRight turnLeft-fork turnRight-fork fork-doorP doorP-stones fork-doorQ doorQ-well
  projects-straight straight-doorF fork-doorF doorF-flyover flyover-flyFind straight-turnLeft straight-turnRight straight-fork
  doorW-work doorN-bend bend-north bend-side side-treasury north-tomb tomb-crack well-wellSide stones-stonesSide
  treasury-denMath treasury-denMusic treasury-denBooks denMath-denMusic denMusic-denBooks denMath-denBooks`.split(/\s+/).map(l => l.split('-'));

// ---------- The winding passages ----------
// Each "o" is a crossing, joined by the lines between them. North (-z) is down in both plans, east (+x) is right.
export const PITCH = 3.4, HALF = 1.1, HIGH = 3.1; // metres between crossings, half a passage's width, its height
const PLANS = {
  // From the way in to WikiPulse. The first row is the most northern one here, so `down` is +z.
  a: { x: 4.6, z: -14.2, down: 1, rows: [
    'o-o-o o-o',
    '|   | |  ',
    'o o-o-o-o',
    '| |     |',
    'o-o o-o-o'] },
  // From the burial chamber to the physics engine, and round the back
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
export const CROSS = {}; // id -> { id, x, z, ways: { n|e|s|w: id of the next crossing, or { to, node, at } for a door } }
for (const [k, P] of Object.entries(PLANS)) P.rows.forEach((row, r) => [...row].forEach((c, i) => {
  if (c !== 'o') return; const at = (R, I) => `${k}${I / 2}_${R / 2}`, get = (R, I) => P.rows[R]?.[I], ways = {}, down = P.down > 0 ? 's' : 'n';
  if (get(r, i + 1) === '-') ways.e = at(r, i + 2); if (get(r, i - 1) === '-') ways.w = at(r, i - 2);
  if (get(r + 1, i) === '|') ways[down] = at(r + 2, i); if (get(r - 1, i) === '|') ways[OPPOSITE[down]] = at(r - 2, i);
  CROSS[at(r, i)] = { id: at(r, i), x: P.x + i / 2 * PITCH, z: P.z + P.down * r / 2 * PITCH, ways };
}));
// Where the passages come out. `at` is the wall the door is in, `stop` the room it opens into, `node` the camera's point there.
export const DOORS = [
  { cross: 'a0_2', side: 'w', at: 1.7, stop: 'hall', name: 'Hall of Zayd', node: 'sideDoor' }, { cross: 'a4_0', side: 'e', at: 21, stop: 'wikipulse', name: 'WikiPulse', node: 'wellSide' },
  { cross: 'b4_3', side: 'w', at: 6.5, stop: 'burial', name: 'Burial chamber', node: 'crack' }, { cross: 'b6_0', side: 'e', at: 20, stop: 'physics', name: 'Physics engine', node: 'stonesSide' },
  { cross: 'b0_7', side: 'w', at: -7, pool: true, name: 'The sunken chamber', node: 'pool' },
];
NODE.pool = [-7.8, 2.6, -60.4];
for (const d of DOORS) { CROSS[d.cross].ways[d.side] = d; LINKS.push([d.cross, d.node]); }
// A fact is painted at the end of these. It hangs on `side`, so the visitor stops a little short of it.
export const TABLETS = { a2_2: ['w', 0], b6_4: ['s', 1], b0_9: ['w', 3], b3_9: ['w', 4], b4_0: ['w', 5] };
for (const c of Object.values(CROSS)) {
  const t = TABLETS[c.id], n = Object.keys(c.ways).length, [dx, dz] = t ? DIR[t[0]] : [0, 0];
  c.stop = n !== 2 || !!t || c.id === 'b4_3'; NODE[c.id] = [c.x - dx * 1.7, 1.7, c.z - dz * 1.7]; c.tablet = t;
  for (const w of Object.values(c.ways)) if (typeof w === 'string' && w > c.id) LINKS.push([c.id, w]);
}
export const POOL = { id: 'pool', x: NODE.pool[0], z: NODE.pool[2], ways: { e: 'b0_7' }, stop: true };
export const isPassage = n => n in CROSS || n === 'pool';
// Walks from a crossing until there is a choice to make. Returns the points passed and where it ends.
export function follow(id, side) {
  const path = [id]; let c = CROSS[id] || POOL, s = side;
  for (;;) {
    const w = c.ways[s]; if (typeof w !== 'string') { path.push(w.node); return { path, door: w, side: s }; }
    c = CROSS[w]; path.push(w); if (c.stop) return { path, end: w, side: s };
    s = Object.keys(c.ways).find(k => k !== OPPOSITE[s]);
  }
}
