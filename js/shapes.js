// Shapes the rooms share: blocks with worn edges, picture-frame mouldings, and a way to weld many parts into one draw call.
import * as THREE from '../lib/three.module.min.js';

export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// A box whose edges are rounded off by `b` metres, with its texture at true scale
export function bevel(w = 1, h = 1, d = 1, b = .02) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); f.fromBufferAttribute(n, i);
    for (let a = 0; a < 3; a++) { const s = Math.sign(v.getComponent(a)), edge = Math.abs(v.getComponent(a)) > half[a] - 1e-5; v.setComponent(a, s * (half[a] - (edge ? 0 : b))); c.setComponent(a, s * (half[a] - b)); }
    // Points on an edge slide in along the round; the middle of each face stays flat
    v.sub(c); if (v.lengthSq() > 1e-12) v.normalize(); else v.copy(f); p.setXYZ(i, c.x + v.x * b, c.y + v.y * b, c.z + v.z * b); n.setXYZ(i, v.x, v.y, v.z);
    const x = c.x + v.x * b, y = c.y + v.y * b, z = c.z + v.z * b; Math.abs(f.x) > .5 ? u.setXY(i, z * -f.x, y) : Math.abs(f.y) > .5 ? u.setXY(i, x, z * -f.y) : u.setXY(i, x * f.z, y);
  }
  return g;
}

// Moves a shape into place and hands it back, ready to weld
const o = new THREE.Object3D();
export function put(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return g.applyMatrix4(o.matrix); }
export function tinted(g, color) { const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

// Welds shapes into one, so they cost one draw call between them
export function weld(list) {
  list = list.flat(9); const keys = ['position', 'normal', 'uv', ...(list[0].attributes.color ? ['color'] : [])], out = new THREE.BufferGeometry(), index = []; let base = 0;
  for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) index.push(i + base); else for (let i = 0; i < n; i++) index.push(i + base); base += n; }
  for (const k of keys) { const s = k === 'uv' ? 2 : 3, a = new Float32Array(base * s); let at = 0; for (const g of list) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  out.setIndex(index); return out;
}

// A frame round a `w` by `h` opening, mitred at the corners. `profile` runs from the outside in as [distance out, height].
export const PICTURE = [[.17, 0], [.17, .05], [.155, .065], [.135, .065], [.12, .05], [.095, .055], [.065, .1], [.045, .108], [.03, .1], [.02, .075], [.012, .075], [0, .045], [0, .01]];
export function moulding(w, h, profile = PICTURE) {
  const P = [], N = [], U = [], I = [], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), at = (c, [e, z]) => [c[0] * (w / 2 + e), c[1] * (h / 2 + e), z];
  for (let s = 0; s < 4; s++) { let run = 0; for (let j = 0; j < profile.length - 1; j++) {
    const q = [at(C[s], profile[j]), at(C[(s + 1) % 4], profile[j]), at(C[(s + 1) % 4], profile[j + 1]), at(C[s], profile[j + 1])], k = P.length / 3; A.set(...q[0]); B.set(...q[1]).sub(A); D.set(...q[3]).sub(A).cross(B).negate().normalize();
    const step = Math.hypot(profile[j + 1][0] - profile[j][0], profile[j + 1][1] - profile[j][1]), along = p => s % 2 ? p[1] : p[0]; q.forEach((p, i) => { P.push(...p); N.push(D.x, D.y, D.z); U.push(along(p), run + (i > 1 ? step : 0)); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); run += step;
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// Adds code to a standard material. `vert` can move `transformed`; `frag` runs just before the surface is lit.
export function patch(mat, key, uniforms, { head = '', vert = '', norm = '', frag = '', color = '', vhead = '' }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = head + vhead + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + norm).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    s.fragmentShader = head + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + frag);
  };
  mat.customProgramCacheKey = () => 'rooms-' + key; return mat;
}

// Cloth hung from its top edge. `uv.y` is 1 at the rod. It bells out and ripples more toward the hem.
export const hang = (mat, t, deep = .07) => patch(mat, 'cloth', { t, deep: { value: deep } }, {
  head: 'uniform float t,deep;\n', vhead: 'vec3 sway(vec2 p,float k){float a=p.x*2.6+t*1.1+p.y*1.3,b=p.x*5.7-t*.8+p.y*2.1;return vec3(sin(a)+sin(b)*.35,cos(a)*2.6+cos(b)*2.,cos(a)*1.3+cos(b)*.73)*k*deep;}\n',
  norm: 'float hem=1.-uv.y;vec3 sw=sway(position.xy,hem);objectNormal=normalize(vec3(-sw.y,-sw.z,1.));', vert: 'transformed.z+=deep*1.4*hem+sw.x;',
});
