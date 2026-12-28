// What can be seen from where. The view is followed through each doorway it reaches, and rooms it never gets to are
// not drawn. Still things in a room that share a material are melted into one mesh, so a room costs few draw calls.
import * as THREE from '../lib/three.module.min.js';
import { CROSS, DOORS } from './route.js';

const TAU = Math.PI * 2, FRAME = .42; // a door frame sticks out this far either side of its opening

export function makeSight({ rooms, inside, outside, far, maze, mine }) {
  // ---------- Rooms and the openings between them ----------
  const cell = {}, add = (id, x, z, h, parent, at = [0, 0, 0]) => { const group = new THREE.Group(); parent?.add(group); return (cell[id] = { id, x, z, h, at, group, gates: [], seen: false, busy: false }); };
  for (const [id, r] of Object.entries(rooms)) if (!r.deep) add(id, r.x, r.z, r.h, r.far ? far : inside, r.at);
  for (const id of ['outside', 'mine', 'maze']) add(id);
  const join = (a, b, p, q, door) => { cell[a].gates.push({ to: cell[b], p, q, door }); cell[b].gates.push({ to: cell[a], p, q, door }); };
  const list = Object.values(cell).filter(c => c.x), holds = (c, x, z, m) => x > c.x[0] - m && x < c.x[1] + m && z > c.z[0] - m && z < c.z[1] + m;
  for (const [id, r] of Object.entries(rooms)) if (!r.deep) for (const [side, mid, w, , t] of r.d || []) {
    const ns = side === 'n' || side === 's', at = side === 'n' ? r.z[0] : side === 's' ? r.z[1] : side === 'w' ? r.x[0] : r.x[1], out = side === 'n' || side === 'w' ? -.4 : .4, k = w / 2 + FRAME;
    if (t) { // a door into the tunnels, wherever its room was moved to
      const [a, , b] = r.at || [0, 0, 0], p = ns ? [mid + a, at + b] : [at + a, mid + b], door = DOORS.find(d => { const c = CROSS[d.cross], up = d.side === 'n' || d.side === 's'; return Math.hypot((up ? c.x : d.at) - p[0], (up ? d.at : c.z) - p[1]) < .6; });
      ns ? join(id, 'maze', [p[0] - k, p[1]], [p[0] + k, p[1]], door) : join(id, 'maze', [p[0], p[1] - k], [p[0], p[1] + k], door); continue;
    }
    const next = list.find(c => c.id !== id && (ns ? holds(c, mid, at + out, 0) : holds(c, at + out, mid, 0))), to = next?.id || 'mine';
    ns ? join(id, to, [mid - k, at], [mid + k, at]) : join(id, to, [at, mid - k], [at, mid + k]);
  }
  join('outside', 'entry', [-1.7 - FRAME, 3], [1.7 + FRAME, 3]);

  // ---------- Sorting what was built into its room ----------
  const box = new THREE.Box3(), mid = new THREE.Vector3(), rest = [];
  function sort(from) {
    for (const o of [...from.children]) {
      if (o === far || o === maze || list.some(c => c.group === o)) continue; box.setFromObject(o); if (box.isEmpty()) continue; box.getCenter(mid); let best = null, deep = -.35;
      for (const c of list) { if (box.min.x < c.x[0] - .95 || box.max.x > c.x[1] + .95 || box.min.z < c.z[0] - .95 || box.max.z > c.z[1] + .95) continue; const d = Math.min(mid.x - c.x[0], c.x[1] - mid.x, mid.z - c.z[0], c.z[1] - mid.z); if (d > deep) { deep = d; best = c; } }
      if (best) best.group.add(o); else rest.push(o);
    }
  }

  // Rooms are built and sorted at ground level. Then each one goes to where it stands.
  function settle() { for (const c of list) c.group.position.set(...c.at); inside.updateMatrixWorld(true); far.updateMatrixWorld(true); }
  const inRoom = (c, x, y, z, m) => holds(c, x - c.at[0], z - c.at[2], m) && y > c.at[1] - 1 && y < c.at[1] + c.h + 1;

  // ---------- One mesh for each material in a room ----------
  // Leaves alone anything in `moving`, anything a tap lights up, and what is inside those
  function melt(materials, moving, hits) {
    const keep = new Set(moving); for (const h of hits) { const of = h.userData.of; if (of) for (const o of [of].flat()) keep.add(o); else if (h.material?.visible === false) keep.add(h.parent); }
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), home = new THREE.Matrix4(); let gone = 0;
    for (const c of list) {
      const bins = new Map(); keep.delete(c.group); c.group.updateMatrixWorld(true); home.copy(c.group.matrixWorld).invert();
      (function walk(o) { for (const k of o.children) { if (keep.has(k)) continue; if (k.isMesh && !k.isInstancedMesh && !k.children.length && !k.userData.act && !k.userData.keep && materials.has(k.material) && k.geometry.attributes.uv && k.matrixWorld.determinant() > 0) { const key = [k.material.uuid, k.castShadow, k.receiveShadow, k.renderOrder].join(); (bins.get(key) || bins.set(key, []).get(key)).push(k); } else walk(k); } })(c.group);
      for (const set of bins.values()) {
        if (set.length < 2) continue; let n = 0, m = 0; for (const o of set) { const g = o.geometry, k = g.attributes.position.count; n += k; m += g.index ? g.index.count : k; }
        const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let a = 0, b = 0;
        for (const o of set) {
          const g = o.geometry, { position: p, normal: q, uv: u } = g.attributes, k = p.count; nm.getNormalMatrix(m4.multiplyMatrices(home, o.matrixWorld));
          if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i++) I[b++] = x[i] + a; } else for (let i = 0; i < k; i++) I[b++] = a + i;
          for (let i = 0; i < k; i++, a++) { v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray(P, a * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, a * 3); U[a * 2] = u.getX(i); U[a * 2 + 1] = u.getY(i); }
          o.removeFromParent(); gone++;
        }
        const g = new THREE.BufferGeometry(), f = set[0], o = new THREE.Mesh(g, f.material); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
        o.castShadow = f.castShadow; o.receiveShadow = f.receiveShadow; o.renderOrder = f.renderOrder; c.group.add(o);
      }
    }
    return gone;
  }

  // ---------- Every frame ----------
  let cx = 0, cz = 0, fx = 0, fz = -1; const angle = (x, z) => Math.atan2(fx * (z - cz) - fz * (x - cx), fx * (x - cx) + fz * (z - cz)); // how far round from straight ahead
  const near = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((cx - p[0]) * dx + (cz - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(cx - p[0] - dx * t, cz - p[1] - dz * t) < .7; };
  function look(c, lo, hi) { // into room `c` through the slice of view from `lo` to `hi`
    c.seen = c.busy = true;
    for (const g of c.gates) {
      if (g.to.busy || c === cell.maze && !maze.userData.open.has(g.door)) continue; // the tunnels turn and climb, so they say themselves which doors can be seen down them if (near(g.p, g.q)) { look(g.to, lo, hi); continue; }
      const a = angle(...g.p); let d = angle(...g.q) - a; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; const from = Math.min(a, a + d), to = Math.max(a, a + d);
      for (const k of [-TAU, 0, TAU]) { const l = Math.max(lo, from + k), h = Math.min(hi, to + k); if (l < h) look(g.to, l, h); }
    }
    c.busy = false;
  }
  return {
    cell: Object.fromEntries(list.map(c => [c.id, c.group])), rest, sort, settle, melt,
    seen: id => cell[id].seen,
    // `inMine` is for the cart, which goes down under other rooms. Fires in rooms out of sight give no light.
    show(camera, inMine, torches) {
      const e = camera.matrixWorld.elements, ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, y = e[13]; cx = e[12]; cz = e[14];
      // How wide the view is, seen from above. Looking steeply up or down can take in everything around.
      let lo = -Math.PI, hi = Math.PI; const f = Math.hypot(e[8], e[10]); if (f > .3) {
        fx = -e[8] / f; fz = -e[10] / f; let a = 0, b = 0; for (const i of [-tx, tx]) for (const j of [-ty, ty]) { const t = angle(cx - e[8] + i * e[0] + j * e[4], cz - e[10] + i * e[2] + j * e[6]); a = Math.min(a, t); b = Math.max(b, t); } if (a > -1.45 && b < 1.45) { lo = a - .04; hi = b + .04; }
      }
      for (const id in cell) cell[id].seen = false; let any = false;
      if (!inMine) for (const c of list) if (inRoom(c, cx, y, cz, .3)) { any = true; look(c, lo, hi); }
      if (!any) look(cell[inMine ? 'mine' : cz > 1.6 ? 'outside' : 'maze'], lo, hi);
      for (const c of list) c.group.visible = c.seen;
      maze.visible = inside.parent.visible && cell.maze.seen; mine.visible &&= cell.mine.seen || cell.work.seen; outside.visible &&= y > 13 || cz > 1.6 || cell.outside.seen;
      for (const t of torches) if (t.room) t.hid = cell[t.room] ? !cell[t.room].seen : false;
    },
  };
}
