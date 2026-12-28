// Everything under the open sky: the gate at sunset, the pyramid, the dunes, and the river you can only see from the top.
import * as THREE from '../lib/three.module.min.js';
import { glyph, sign, rnd, pick, INK, GLYPHS, texture, canvas, fbm } from './textures.js';
import { makeSandWind } from './effects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;

// ---------- One sky for everything ----------
// These are shared by the sky, the haze, the sand, the river and the leaves, so they can never disagree about where the sun is.
const U = { t: { value: 0 }, hour: { value: 0 }, sunDir: { value: V(-.8, .3, .52).normalize() }, sunTint: { value: new THREE.Color() }, night: { value: 0 } };
const NOISE = 'float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n';
// skyBase: the clear sky in one direction. air: what distance does to a colour, ending exactly at the sky behind it.
const AIR = `uniform float hour,night;uniform vec3 sunDir;
  vec3 skyBase(vec3 n){float y=max(n.y,0.),side=dot(normalize(n.xz+1e-4),normalize(sunDir.xz))*.5+.5,sd=max(dot(n,sunDir),0.);side*=side;
    vec3 low=mix(mix(vec3(.47,.50,.53),vec3(.92,.74,.52),side),mix(vec3(.255,.215,.24),vec3(.76,.30,.085),side*side),hour);
    vec3 mid=mix(mix(vec3(.155,.27,.45),vec3(.42,.47,.50),side),mix(vec3(.088,.118,.205),vec3(.33,.235,.185),side),hour);
    vec3 top=mix(vec3(.036,.10,.255),vec3(.022,.045,.112),hour);
    vec3 c=mix(low,mid,smoothstep(0.,mix(.24,.27,hour),y));c=mix(c,top,smoothstep(.08,mix(.8,.7,hour),y));
    c+=mix(vec3(1.,.80,.55),vec3(1.,.42,.12),hour)*(pow(sd,mix(5.,9.,hour))*mix(.16,.14,hour)+pow(sd,60.)*mix(.4,.34,hour));return mix(c,vec3(.010,.016,.036)+c*.07,night);}
  vec3 air(vec3 c,vec3 w){vec3 r=w-cameraPosition;float d=length(r);r/=d;float f=1.-exp(-max(0.,d-34.)*mix(.0024,.0013,hour)*exp(-max(w.y,0.)*.011)*mix(1.,mix(1.25,.7,smoothstep(1.,17.,w.y)),hour));return mix(c,skyBase(normalize(vec3(r.x,max(r.y,.012),r.z))),f);}\n`;
const share = (s, more) => Object.assign(s.uniforms, U, more);
// Gives a standard material our own distance haze instead of the flat fog. `edit(s)` may change the shader further.
function hazy(mat, key, edit) {
  const old = mat.onBeforeCompile; mat.fog = false;
  mat.onBeforeCompile = s => {
    old.call(mat, s); share(s); edit?.(s);
    s.vertexShader = 'varying vec3 vHw;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        hw = instanceMatrix * hw;
      #endif
      vHw = (modelMatrix * hw).xyz;`);
    s.fragmentShader = 'varying vec3 vHw;uniform float t;uniform vec3 sunTint;\n' + NOISE + AIR + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = air(gl_FragColor.rgb, vHw);\n#include <tonemapping_fragment>');
  };
  mat.customProgramCacheKey = () => 'hazy-' + key; return mat;
}
function makeSky(low) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, defines: { OCT: low ? 3 : 5 },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}', // always as far away as anything can be
    fragmentShader: `uniform float t;varying vec3 d;${NOISE}${AIR}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n1(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
      float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.),sd=max(dot(n,sunDir),0.);vec3 c=skyBase(n);
        // Stars: one round point somewhere in each small patch of sky. The sun drowns them until somebody asks.
        if(night>.01){vec3 q=n*84.,i=floor(q);float s=h3(i);if(s>.9){vec3 o=vec3(h3(i+7.1),h3(i+19.3),h3(i+31.7));vec3 e=normalize(i+.25+.5*o);float r=length(n-e),b=(s-.9)/.1;b*=b;
          c+=mix(vec3(1.,.86,.7),vec3(.75,.88,1.),o.x)*smoothstep(.0011+.0011*b,.0003,r)*(.35+2.2*b*b)*(.75+.25*sin(t*(1.+o.y*2.)+s*900.))*smoothstep(.08,.5,y)*1.4*night;}}
        // Ice cloud, very high and very thin: long fibres combed out by the wind, in a few loose sheets
        vec2 p=n.xz/(y+.14),w=normalize(vec2(.83,.40)),k=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));k.x+=t*.0025;vec2 bend=vec2(n1(k*.8+4.),n1(k*.8+17.))-.5;k+=bend*.5;
        float sheet=smoothstep(.42,.74,fb(k*vec2(.42,.75)+7.)),fibre=fb(vec2(k.x*.8+bend.y,k.y*6.5))*.62+fb(vec2(k.x*2.6,k.y*15.)+bend*3.)*.38;
        float m=sheet*smoothstep(.27,.72,fibre)*smoothstep(.015,.16,y)*smoothstep(1.2,.5,y),toward=smoothstep(-.3,1.,dot(n,sunDir));
        vec3 pale=mix(mix(vec3(.60,.63,.68),vec3(1.12,.98,.80),toward),mix(vec3(.38,.29,.29),vec3(.98,.42,.20),toward),hour);
        c=mix(c,pale,m*mix(.38,.5,hour)*(1.-night*.93));
        // Thin flat bars a long way off, where the sun goes down: dark against the glow, bright along the underside
        float az=atan(sunDir.x*n.z-sunDir.z*n.x,dot(sunDir.xz,n.xz)),bar=smoothstep(.50,.74,fb(vec2(az*2.1+t*.0015,y*30.+n1(vec2(az*3.,2.))*1.2))+.04)*smoothstep(.02,.05,y)*smoothstep(.24,.10,y)*smoothstep(3.,1.6,abs(az));
        c=mix(c,c*mix(vec3(.86,.84,.86),vec3(.60,.52,.54),hour)+pale*.16*pow(sd,8.),bar*mix(.35,.62,hour)*(1.-night*.9));
        // The sun, and the glare of it in the lens
        float r=acos(min(1.,dot(n,sunDir))),disc=smoothstep(.0145,.0125,r)*(1.-bar*.4);vec3 hot=mix(vec3(12.,9.6,6.6),vec3(11.,5.4,1.9),hour);
        c+=hot*(disc+exp(-r*42.)*.16+exp(-r*11.)*.028)*(1.-night*.985);
        gl_FragColor=vec4(c,1.);${OUT}}` }));
  m.frustumCulled = false; m.renderOrder = 1; return m;
}

// ---------- Rock and sand, as height fields ----------
// Red and green hold the slope, blue the height, alpha a stain that has nothing to do with the shape.
function relief(n, strength, paint) {
  const H = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const [h, a] = paint(x / n, y / n); H[i] = h; d[i * 4 + 2] = clamp(h) * 255; d[i * 4 + 3] = clamp(a) * 255; }
  for (let y = 0, i = 0; y < n; y++) { const up = ((y || n) - 1) * n, dn = (y + 1) % n * n; for (let x = 0; x < n; x++, i++) { const a = (H[y * n + (x || n) - 1] - H[y * n + (x + 1) % n]) * strength, b = (H[up + x] - H[dn + x]) * strength, l = 127 / Math.sqrt(a * a + b * b + 1); d[i * 4] = 128 + a * l; d[i * 4 + 1] = 128 + b * l; } }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// Broad noise is worked out on a coarse sheet and read back smoothly, which is several times quicker
function broad(p) { const n = 128, d = new Float32Array(n * n); for (let i = 0; i < n * n; i++) d[i] = fbm(i % n / n, (i / n | 0) / n, p); return (u, v) => { const x = u * n, y = v * n, i = x | 0, j = y | 0, f = x - i, a = (j & 127) * n, b = (j + 1 & 127) * n, l = i & 127, r = i + 1 & 127, t = d[a + l] + (d[a + r] - d[a + l]) * f; return t + (d[b + l] + (d[b + r] - d[b + l]) * f - t) * (y - j); }; }
const PICS = {};
function paintReliefs(low) {
  const n = low ? 256 : 512, [n3, n4, n5, n6, n9, n17] = [3, 4, 5, 6, 9, 17].map(broad);
  // Limestone after four and a half thousand years of blown sand: soft beds scooped out, hard ones left standing, pits and cracks
  PICS.rock = { value: relief(n, n / 34, (u, v) => { const a = n4(u, v), b = n17(u, v), c = n5(v, u), bed = Math.sin((v * 9 + a * 2.6) * 6.283) * .5 + .5, pit = smooth(.62, .8, fbm(u, v, 31) + (c - .5) * .4), crack = smooth(.028, 0, Math.abs(c - .5 + (b - .5) * .1)); return [.12 + a * .4 + b * .34 + bed * .13 - pit * .3 - crack * .11, c * .7 + b * .3]; }) };
  // Ripples run up gently on the windward side and drop off on the other. They fork, and die out.
  PICS.ripple = { value: relief(n, n / 60, (u, v) => { const a = n3(u, v), b = n9(u, v), p = v * 14 + (a - .5) * 1.9 + (b - .5) * .5, f = p - Math.floor(p), w = f < .66 ? smooth(0, .66, f) : smooth(1, .66, f); return [.1 + w * (.12 + smooth(.3, .66, n6(v, u)) * .55) + b * .16, rnd()]; }) };
}
// Stone lit in our own air. Every face takes its grain from where it stands, so no two blocks match.
// `worn` blocks have had their corners knocked in, each differently; `laid` walls get courses and joints; `seed` tells instances apart.
const WORN = `vec3 wc = sign(position), wi = instanceMatrix[3].xyz + wc * 2.7, wh = fract(sin(vec3(dot(wi, vec3(127.1, 311.7, 74.7)), dot(wi, vec3(269.5, 183.3, 246.1)), dot(wi, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  transformed -= wc * wh * wh * wh * vec3(.22, .24, .34) / max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), 1.);`;
function stoneMat(key, T, { worn, laid, seed, ledges = 1, sand = 1, bump = 1, size = 1, ...o } = {}) {
  return hazy(new THREE.MeshStandardMaterial({ roughness: .96, ...o }), 'stone-' + key, s => {
    share(s, { rock: PICS.rock, drifts: { value: T.drifts } });
    s.vertexShader = 'varying vec3 vLp,vLoc;varying float vSeed;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLoc = position / vec3(1.35, .75, 1.3); vSeed = 0.; ${worn ? WORN : ''}`).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        lp = instanceMatrix * lp; ${seed ? 'vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.7))) * 4375.85);' : ''}
      #endif
      vLp = lp.xyz;`);
    s.fragmentShader = 'uniform sampler2D rock,drifts;varying vec3 vLp,vLoc;varying float vSeed;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gw = inverseTransformDirection(normalize(vNormal), viewMatrix), ga = abs(gw), T1, T2; vec2 q, qx, qy; vec3 px = dFdx(vLp), py = dFdy(vLp);
      if (ga.y > .7) { q = vLp.xz; qx = px.xz; qy = py.xz; T1 = vec3(1., 0., 0.); T2 = vec3(0., 0., 1.); } else if (ga.x > ga.z) { q = vLp.zy; qx = px.zy; qy = py.zy; T1 = vec3(0., 0., 1.); T2 = vec3(0., 1., 0.); } else { q = vLp.xy; qx = px.xy; qy = py.xy; T1 = vec3(1., 0., 0.); T2 = vec3(0., 1., 0.); }
      float kA = ${(.46 / size).toFixed(3)}, kB = ${(.105 / size).toFixed(3)}; vec2 off = vec2(vSeed * 7.3, vSeed * 3.1);
      vec4 rA = textureGrad(rock, q * kA + off, qx * kA, qy * kA), rB = textureGrad(rock, q.yx * kB + off.yx, qx.yx * kB, qy.yx * kB); vec3 big = texture2D(drifts, vec2(vLp.x + vLp.z, vLp.y * .7) * .017).rgb;
      vec2 slope = ((rA.xy - .5) * 2.2 + (rB.yx - .5) * 1.5) * ${bump.toFixed(2)}; float cave = smoothstep(.12, .5, rA.b) * .5 + .5;
      diffuseColor.rgb *= (.74 + .5 * rA.a) * (.66 + .62 * rB.b) * cave * mix(vec3(1.05, 1., .92), vec3(.93, 1., 1.1), smoothstep(.35, .65, rB.a)) * mix(.80, 1.16, big.r);
      ${laid ? `// Courses, with every joint worn wide in places
      if (ga.y < .7) { float row = floor(q.y / .59 + .2), wide = 1.02 + .4 * h1(vec2(row, 3.)), cx = q.x / wide + h1(vec2(row, 8.)), id = h1(vec2(floor(cx), row)); vec2 e = vec2(fract(cx), fract(q.y / .59 + .2)); e = min(e, 1. - e) * vec2(wide, .59); float near = min(e.x, e.y) - (.55 - rB.b) * .03 - max(0., .4 - rA.b) * .06, soft = fwidth(q.x) + fwidth(q.y);
        diffuseColor.rgb *= mix(.46, 1., smoothstep(.0, .012 + soft, near)) * mix(.86, 1., smoothstep(.0, .09, near)) * (.80 + .36 * id); slope += (.5 - vec2(id, fract(id * 7.))) * .12; }` : ''}
      ${seed ? `// The dark between stones, under each step, and at the back of every ledge
      float ledge = (1. - vLoc.z) * 1.3; diffuseColor.rgb *= ga.y > .7 ? mix(.5, 1., smoothstep(.66, .3, ledge)) : mix(.58, 1., smoothstep(1., .9, abs(vLoc.x))) * mix(.56, 1., smoothstep(-1., -.62, vLoc.y));` : ''}
      ${ledges < 1 ? `diffuseColor.rgb *= mix(1., ${ledges.toFixed(2)}, smoothstep(.5, .9, gw.y));` : ''}
      float dusty = (smoothstep(.55, .92, gw.y) * smoothstep(.30, .62, big.g + rA.b * .3) * .8 + smoothstep(2.6, 0., vHw.y - big.g * 1.8) * .42) * ${sand.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .405, .255), dusty); slope *= 1. - dusty * .6;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(T1 * slope.x + T2 * slope.y, 0.)).xyz);');
  });
}
// Limestone as the eye meets it: pale where it broke lately, grey-tan where it has stood in the wind, now and then a bed of ochre
const lime = (age, warm, k = 1) => new THREE.Color().setRGB(lerp(.66, .345, age) * k, lerp(lerp(.55, .29, age), lerp(.50, .235, age), warm) * k, lerp(lerp(.405, .205, age), lerp(.285, .125, age), warm) * k, THREE.LinearSRGBColorSpace);

// ---------- The ground ----------
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + hash(i + 1, j + 1)) * u * v; };
const HALF = 44, H = 1.5, IN = 1.19, CZ = 1.8 - HALF, WIND = [.83, .56], TOP = 36 * H;
// The river runs across the view from the summit. a is how far out along that view, b how far to the side.
const riverAt = b => 292 + Math.sin(b * .011 + .6) * 34 + Math.sin(b * .027) * 9, RIVER = 21;
const toRiver = (x, z) => { const a = -x * .8 - z * .6, b = -x * .6 + z * .8; return [a, b, a - riverAt(b)]; };
let crest = 0; // how close the last point asked about is to a sharp dune edge
// A dune is blown gently up one side and slides steeply down the other
function dune(x, z, L, seed, c, s) { const p = (x * c + z * s) / L + noise(x / L * .55 + seed, z / L * .55) * 1.7, f = p - Math.floor(p), u = f < .7 ? f / .7 : (1 - f) / .3; crest = smooth(.9, 1, u); return u * u * (1.5 - .5 * u); }
const away = (x, z, x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
export function height(x, z) {
  const dx = Math.max(Math.abs(x) - HALF, 0), dz = Math.max(Math.abs(z - CZ) - HALF, 0), wall = Math.hypot(dx, dz), path = Math.min(away(x, z, 0, 4, 0, 70), away(x, z, 17, 47, 1.5, 20)), out = Math.hypot(x, z + 10);
  const open = smooth(6, 34, path) * smooth(-6, 40, wall), far = smooth(70, 330, out);
  const small = dune(x, z, 30, 3.1, .72, .69) * (.35 + .65 * noise(x / 40 + 8, z / 40)); const big = dune(x, z, 104, 11.7, ...WIND), k = noise(x / 150 + 2, z / 150 + 5); crest *= open;
  let h = -.06 + open * (big * lerp(6.5, 15, far) * (.3 + k) + small * lerp(2.2, 3.4, far) + (k - .5) * 9 * far - .7) + small * .55 * smooth(5, 15, path) * (1 - open) * smooth(0, 9, wall);
  const [a, , q] = toRiver(x, z), near = smooth(120, 34, Math.abs(q)); if (near > 0) { h = lerp(h, .3 + small * .5, near); h -= 4.6 * smooth(RIVER + 9, RIVER - 3, Math.abs(q)); crest *= 1 - near; }
  h += smooth(440, 540, a + noise(x / 70, z / 70) * 60) * (15 + noise(x / 90 + 4, z / 90) * 24); // desert cliffs on the far side
  // Sand piles against the foot of the pyramid, but the way in is kept swept
  if (wall < 14) { const clear = z > -2 ? smooth(6.5, 13, Math.abs(x)) : 1, pile = (.12 + 1.75 * noise(x / 9 + 3, z / 9) ** 1.6) * Math.exp(-wall / 2.6); h += pile * clear; if (!wall) { const deep = Math.min(HALF - Math.abs(x), HALF - Math.abs(z - CZ)); h = lerp(h, -.7, smooth(1.2, 2.4, deep)); } }
  if (Math.abs(x) < 7 && z < 6.5) h = Math.min(h, -.09); return h;
}
const PYRAMIDS = [[0, CZ, HALF + IN, TOP + 1.5], [-150, -172, 41, 62], [-203, -112, 25, 36], [158, -196, 34, 48], [-104, -214, 13, 17], [-84, -226, 11, 14], [-420, -388, 58, 84], [-512, -262, 44, 62]];
function makeSand(T, low) {
  const n = low ? 124 : 216, cx = -4, cz = 12, warp = u => 95 * u + 800 * u * u * u, xs = Float32Array.from({ length: n + 1 }, (_, i) => warp(i / n * 2 - 1));
  const g = new THREE.BufferGeometry(), N = (n + 1) ** 2, p = new Float32Array(N * 3), shade = new Float32Array(N * 2), green = new Float32Array(N), idx = new Uint32Array(n * n * 6);
  for (let j = 0, i = 0; j <= n; j++) for (let k = 0; k <= n; k++, i++) { const x = xs[k] + cx, z = xs[j] + cz, q = toRiver(x, z)[2]; p[i * 3] = x; p[i * 3 + 1] = height(x, z); p[i * 3 + 2] = z; green[i] = smooth(66 + noise(x / 30, z / 30) * 34, RIVER + 8, Math.abs(q)) * smooth(RIVER - 4, RIVER + 3, Math.abs(q)); }
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++) { const a = j * (n + 1) + k, b = a + n + 1; idx.set((j + k) % 2 ? [a, b, a + 1, a + 1, b, b + 1] : [a, b, b + 1, a, b + 1, a + 1], i); i += 6; }
  // Dunes throw long shadows. For the first and the last hour, note how high the sun must be to clear whatever stands in the way.
  const table = new Float32Array(1025); for (let i = 0, k = 0; i <= 1024; i++) { const x = (i / 512 - 1) * 895; while (k < n - 1 && xs[k + 1] < x) k++; table[i] = k + clamp((x - xs[k]) / (xs[k + 1] - xs[k])); }
  const look = v => { const f = (v / 895 + 1) * 512; return f < 0 || f >= 1024 ? -1 : table[f | 0] + (table[(f | 0) + 1] - table[f | 0]) * (f % 1); };
  const at = (x, z) => { const u = look(x - cx), v = look(z - cz); if (u < 0 || v < 0) return -99; const a = Math.min(n - 1, u | 0), b = Math.min(n - 1, v | 0), i = b * (n + 1) + a, fx = u - a, fz = v - b, y = k => p[k * 3 + 1]; return (y(i) * (1 - fx) + y(i + 1) * fx) * (1 - fz) + (y(i + n + 1) * (1 - fx) + y(i + n + 2) * fx) * fz; };
  [0, 1].forEach(e => { const s = sunAt(e), l = Math.hypot(s.x, s.z), dx = s.x / l, dz = s.z / l; for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let m = -1; for (let d = 4 + Math.abs(x) * .015; d < 260; d *= 1.36) m = Math.max(m, (at(x + dx * d, z + dz * d) - y - .12) / d); shade[i * 2 + e] = m; } });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('shade', new THREE.BufferAttribute(shade, 2)); g.setAttribute('green', new THREE.BufferAttribute(green, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const mat = hazy(new THREE.MeshStandardMaterial({ roughness: 1 }), 'sand' + low, s => {
    share(s, { ripple: PICS.ripple, drifts: { value: T.drifts }, stone: { value: PYRAMIDS.map(q => new THREE.Vector4(...q)) } });
    s.vertexShader = 'attribute vec2 shade;attribute float green;varying vec2 vShade;varying float vGreen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vGreen = green;');
    s.fragmentShader = `uniform sampler2D ripple,drifts;uniform vec4 stone[${PYRAMIDS.length}];varying vec2 vShade;varying float vGreen;
      // One walker's trail from a to b: how deep the sand is pressed here, with a little rim pushed up round each foot
      float trail(vec2 p,vec2 a,vec2 b,float gait,vec2 foot){vec2 d=b-a,q=p-a;float L=length(d);d/=L;float s=dot(q,d),l=dot(q,vec2(-d.y,d.x))+sin(s*.31+gait*9.)*.45;if(s<0.||s>L||abs(l)>.6)return 0.;
        float id=floor(s/gait),k=mod(id,2.)*2.-1.,r=length(vec2((fract(s/gait)-.5)*gait+(h1(vec2(id,gait))-.5)*.12,l-k*foot.y*2.1)/foot);r+=(n1(p*17.)-.5)*.55;return (smoothstep(1.3,.45,r)-.16*smoothstep(.5,0.,abs(r-1.5)))*(.55+.45*h1(vec2(id,gait*7.)));}
      float press(vec2 p){return trail(p,vec2(18.2,50.),vec2(1.2,19.),.74,vec2(.15,.056))+trail(p,vec2(15.2,46.),vec2(-1.4,21.),.67,vec2(.14,.052))+trail(p,vec2(33.,40.),vec2(9.6,13.4),.86,vec2(.13,.115))+trail(p,vec2(1.7,16.),vec2(8.,9.6),.7,vec2(.15,.056));}
      // Shadow of a pyramid: is the way from here to the sun blocked by those four sloping faces?
      float behind(vec3 p,vec4 q){vec2 c=p.xz-q.xy,s=sunDir.xz;vec4 k=vec4(-c.x/s.x,-c.y/s.y,-(c.x-c.y)/(s.x-s.y),-(c.x+c.y)/(s.x+s.y));float b=1e3,l=0.;
        for(int i=0;i<4;i++){if(k[i]<0.)continue;vec2 r=abs(c+s*k[i]);float g=max(r.x,r.y)+q.z*(p.y+sunDir.y*k[i])/q.w-q.z;if(g<b){b=g;l=k[i];}}return smoothstep(-.4,.5+l*.022,b);}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec3 bl = texture2D(drifts, vHw.xz * .0065).rgb, bs = texture2D(drifts, vHw.zx * .047 + .3).rgb; float dist = length(vHw - cameraPosition);
        vec2 w0 = vHw.xz + (bs.rg - .5) * 2.6, ruv = vec2(dot(w0, vec2(-${WIND[1]}, ${WIND[0]})), dot(w0, vec2(${WIND[0]}, ${WIND[1]}))); vec3 gw = inverseTransformDirection(normalize(vNormal), viewMatrix);
        // Ripples keep to patches, give out where it is steep, and are trodden flat along the way in
        float trod = smoothstep(5.5, 1.8, abs(vHw.x)) * smoothstep(46., 38., vHw.z), patchy = smoothstep(.36, .62, bl.g + (bs.r - .5) * .7) * smoothstep(.82, .965, gw.y) * (1. - trod * .85);
        vec4 r1 = texture2D(ripple, ruv * .41), r2 = texture2D(ripple, mat2(.93, .36, -.36, .93) * ruv * .135 + .4); float close = smoothstep(26., 2., dist), foot = dist < 30. ? press(vHw.xz) : 0.;
        vec3 gc = mix(vec3(.47, .345, .20), vec3(.60, .46, .285), clamp(bl.r * .75 + r2.b * .4, 0., 1.)) * (.90 + bs.b * .2);
        gc *= mix(1., .80 + .5 * r1.b, patchy * smoothstep(60., 10., dist)) * (1. + (r1.a - .5) * .34 * close + (texture2D(ripple, vHw.zx * 1.9).a - .5) * .3 * close) * (1. - max(foot, 0.) * .2);
        diffuseColor.rgb = gc;
        vec3 field = mix(vec3(.060, .080, .032), vec3(.13, .125, .055), step(.5, fract(bs.g * 7.))); diffuseColor.rgb = mix(diffuseColor.rgb, field, smoothstep(.3, .75, vGreen));`)
      .replace('#include <normal_fragment_maps>', `vec2 rr = ((r1.xy * 2. - 1.) * smoothstep(55., 6., dist) * (.1 + patchy) * .6 + (r2.xy * 2. - 1.) * smoothstep(210., 25., dist) * (.08 + bl.g * .26)) * (1. - vGreen); vec2 fg = vec2(0.);
        if (dist < 30.) fg = (vec2(press(vHw.xz + vec2(.02, 0.)), press(vHw.xz + vec2(0., .02))) - foot) * .8 * smoothstep(30., 16., dist);
        normal = normalize(normal + (viewMatrix * vec4(vec3(-${WIND[1]}, 0., ${WIND[0]}) * rr.x + vec3(${WIND[0]}, 0., ${WIND[1]}) * rr.y + vec3(fg.x, 0., fg.y), 0.)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float up = sunDir.y / length(sunDir.xz), open = smoothstep(-.05, .03, up - mix(vShade.x, vShade.y, hour)); for (int i = 0; i < ${PYRAMIDS.length}; i++) open = min(open, behind(vHw, stone[i]));
        reflectedLight.directDiffuse *= open; reflectedLight.directSpecular *= open;
        // Against the light, the grains along an edge glow
        vec3 look = normalize(vHw - cameraPosition); reflectedLight.directDiffuse += diffuseColor.rgb * sunTint * pow(max(dot(look, sunDir), 0.), 5.) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * open * .12;
        // Here and there one grain is turned just right
        float gl = h1(floor(vHw.xz * 190.)); reflectedLight.directSpecular += reflectedLight.directDiffuse * step(.991, gl) * step(.62, fract(gl * 613. + dot(cameraPosition + vHw, vec3(1.7, 2.3, 1.3)))) * open * smoothstep(8., 2., dist) * 1.6;`);
  });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

// ---------- Shapes ----------
// Joins every plain mesh in a group that shares a material, so a hundred stones cost one draw
export function bake(group) {
  group.updateMatrixWorld(true); const back = group.matrixWorld.clone().invert(), sets = new Map(), m4 = new THREE.Matrix4(), v = V(0, 0, 0), n3 = new THREE.Matrix3(), gone = [];
  group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.material.transparent || o.material.visible === false || o.userData.act) return; const k = o.material.uuid + o.castShadow; (sets.get(k) ?? sets.set(k, []).get(k)).push(o); gone.push(o); });
  for (const o of gone) o.updateWorldMatrix(true, false);
  for (const list of sets.values()) {
    const p = [], n = [], u = [], idx = [];
    for (const o of list) {
      const g = o.geometry, a = g.attributes, s = p.length / 3; m4.multiplyMatrices(back, o.matrixWorld); n3.getNormalMatrix(m4);
      for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m4); p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize(); n.push(v.x, v.y, v.z); a.uv ? u.push(a.uv.getX(i), a.uv.getY(i)) : u.push(0, 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(s + g.index.getX(i)); else for (let i = 0; i < a.position.count; i++) idx.push(s + i);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; group.add(m);
  }
  for (const o of gone) o.removeFromParent(); return group;
}
// A square-sided shape built up from rings: [height, how far out from the base size]
export function loft(rings, hx, hz, tile = 1) {
  const p = [], u = [], idx = []; let run = 0; const S = [[1, 1, -1, 1], [1, -1, 1, 1], [-1, -1, 1, -1], [-1, 1, -1, -1]];
  for (let r = 1; r < rings.length; r++) { const [y0, a] = rings[r - 1], [y1, b] = rings[r], l = Math.hypot(y1 - y0, b - a); if (l < 1e-5) continue;
    for (const [x1, z1, x0, z0] of S) { const s = p.length / 3, w = z0 === z1 ? hx : hz; p.push(x0 * (hx + a), y0, z0 * (hz + a), x1 * (hx + a), y0, z1 * (hz + a), x1 * (hx + b), y1, z1 * (hz + b), x0 * (hx + b), y1, z0 * (hz + b)); u.push(-w - a, run, w + a, run, w + b, run + l, -w - b, run + l); idx.push(s, s + 1, s + 2, s, s + 2, s + 3); } run += l; }
  const [y, a] = rings.at(-1), s = p.length / 3; p.push(-hx - a, y, hz + a, hx + a, y, hz + a, hx + a, y, -hz - a, -hx - a, y, -hz - a); u.push(-hx, -hz, hx, -hz, hx, hz, -hx, hz); idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u.map(q => q * tile), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; // corners are not shared, so faces stay flat
}
// A block with worn edges in only 24 corners: neighbouring faces share their normals across the bevel
// `open` leaves off the back and the underside, which a stone built into a wall never shows.
function block(w, h, d, b, open) {
  const half = [w / 2, h / 2, d / 2], p = [], n = [], u = [], idx = [], id = (a, s) => a * 8 + (s[0] > 0) + (s[1] > 0) * 2 + (s[2] > 0) * 4, at = i => V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  const tri = (i, j, k) => { if (open && (n[i * 3 + 2] + n[j * 3 + 2] + n[k * 3 + 2] < -.6 || n[i * 3 + 1] + n[j * 3 + 1] + n[k * 3 + 1] < -1.8)) return; const A = at(i), c = at(j).sub(A).cross(at(k).sub(A)); c.dot(A.add(at(j)).add(at(k))) > 0 ? idx.push(i, j, k) : idx.push(i, k, j); };
  for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], q = s.map((k, i) => k * (half[i] - (i === a ? 0 : b))); p.push(...q); n.push(...s.map((k, i) => i === a ? k : 0)); const [i, j] = [[2, 1], [0, 2], [0, 1]][a]; u.push(q[i] / half[i] / 2 + .5, q[j] / half[j] / 2 + .5); }
  for (let a = 0; a < 3; a++) { const B = (a + 1) % 3, C = (a + 2) % 3, at = (x, y, z) => { const s = []; s[a] = x; s[B] = y; s[C] = z; return s; };
    for (const s of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => id(a, at(s, y, z))); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
      for (const k of [-1, 1]) { const e = [id(a, at(s, k, -1)), id(a, at(s, k, 1)), id(B, at(s, k, 1)), id(B, at(s, k, -1))]; tri(e[0], e[1], e[2]); tri(e[0], e[2], e[3]); } } }
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; tri(id(0, s), id(1, s), id(2, s)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); return g;
}
const O = new THREE.Object3D(), C = new THREE.Color();
// Cut into the stone and painted: a dark upper edge, a lit lower one, and flakes missing from the paint
function carved(w, h, draw, worn = 1) {
  const a = canvas(w, h), g = a.getContext('2d'), o = canvas(w, h), q = o.getContext('2d'); draw(g); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h / 1900 * worn; i++) { g.globalAlpha = .25 + rnd() * .65; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() ** 4 * 17, 1 + rnd() ** 4 * 9, rnd() * 3, 0, 7); g.fill(); }
  const tint = (c, d, k) => { const e = canvas(w, h), f = e.getContext('2d'); f.drawImage(a, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = c; f.fillRect(0, 0, w, h); q.globalAlpha = k; q.drawImage(e, d, d); }; tint('#fff0d2', 3, .6); tint('#120b06', -3, .75); q.globalAlpha = .88; q.drawImage(a, 0, 0); return texture(o, { repeat: false });
}
function many(geo, mat, list, shadow = true) { // list of [x, y, z, sx, sy, sz, rx, ry, rz, colour]
  const m = new THREE.InstancedMesh(geo, mat, list.length); O.rotation.order = 'YXZ';
  list.forEach(([x, y, z, sx, sy, sz, rx, ry, rz, c], i) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, ry, rz); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (c) m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = shadow; return m;
}
const tone = (h, s, l) => new THREE.Color().setHSL(h, s, l);

// ---------- The pyramid, block by block ----------
// A lump of broken stone: a cube cut finer and pushed about
function lump() {
  const g = new THREE.BoxGeometry(2.7, H, 2.6, 2, 2, 2), p = g.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)], q = Math.hypot(k[0] / 1.35, k[1] / .75, k[2] / 1.3), f = seen.get(k.join()) ?? (.72 + rnd() * .34) * (q > 1.6 ? .74 : q > 1.2 ? .86 : 1); seen.set(k.join(), f); p.setXYZ(i, k[0] * f, k[1] * f, k[2] * f); }
  g.computeVertexNormals(); return g;
}
function makePyramid(T, low) {
  const list = [], loose = [], w0 = 2.7, wide = low ? 1.5 : 1, turn = [0, -Math.PI / 2, Math.PI / 2, Math.PI], spot = (face, c, r) => face === 0 ? [c, CZ + r] : face === 3 ? [c, CZ - r] : [(face === 1 ? -1 : 1) * r, CZ - c];
  for (let k = 0; k < 36; k++) {
    // The courses are of every height, two to a step or one tall one, and each came from its own bed in the quarry
    const cut = rnd() < .16 || k > 34 ? [0, 1] : [0, .36 + rnd() * .3, 1];
    for (let n = 1; n < cut.length; n++) { const lo = cut[n - 1], tall = (cut[n] - lo) * H, half = HALF - (k + lo) * IN, y0 = (k + lo) * H, age = .3 + rnd() * .4, warm = rnd() * .75;
      for (const face of k > 21 ? [0, 1, 2, 3] : [0, 1, 2]) for (let a = -half; a < half - .3;) { // the back can only be seen from the top
        const w = Math.min(half - a, (.85 + rnd() ** 1.5 * 1.35) * wide * (.7 + tall * .4)), c = a + w / 2, edge = half - Math.abs(c) < 2.6, door = face === 0 && k < 5 && Math.abs(c) < 7; a += w;
        if (face === 0 && Math.abs(c) < 1.9 + w / 2 && k < 3) continue;
        // Weather goes over a wall in patches: here nearly whole, there half eaten away
        const bite = noise(c / 7 + face * 31, y0 / 5 + face * 7), r = rnd(), worn = !door && r < (edge ? .34 : .05 + Math.max(0, bite - .55) * .75), j = rnd() * .09 + (worn ? .12 + rnd() * .42 : 0), h = tall * (worn ? .62 + rnd() * .34 : .955 + rnd() * .04), tip = worn ? .05 : .007;
        const old = clamp(age + (bite - .5) * .55 + (rnd() - .5) * .42), col = lime(old, clamp(warm + (rnd() - .5) * .5), rnd() < .05 ? .62 : .92 + rnd() * .16), at = spot(face, c, half - 1.3 - j);
        list.push([at[0], y0 + h / 2, at[1], (w - (worn ? .05 : .008)) / w0, h / H, 1, (rnd() - .5) * tip, turn[face] + (rnd() - .5) * tip, (rnd() - .5) * tip, col]);
        if (rnd() < (low ? .012 : worn ? .3 : .035)) { const at = spot(face, c + (rnd() - .5) * w, half - j - rnd() * .3), q = .05 + rnd() ** 2 * .13; loose.push([at[0], y0 + h + (worn ? -.03 : .02), at[1], q, q * (1 + rnd()), q * (.7 + rnd() * .5), rnd(), rnd() * 6, rnd(), col]); }
      }
    }
  }
  // What fell off, and the chips and pebbles the wind has left lying about
  for (let i = 0; i < (low ? 34 : 96); i++) { const s = i % 3, u = rnd() * 2 - 1, x = s === 1 ? -HALF - .8 - rnd() ** 2 * 9 : u * 40, z = s === 1 ? CZ + u * 40 : 2.6 + rnd() ** 2 * 8; if (s !== 1 && Math.abs(x) < 8.5) continue; const q = .12 + rnd() ** 3 * .62; loose.push([x, height(x, z) + q * .3, z, q, q * (.7 + rnd() * .5), q * (.7 + rnd() * .5), rnd() - .5, rnd() * 6, rnd() - .5, lime(.25 + rnd() * .5, rnd() * .6)]); }
  for (let i = 0; i < (low ? 130 : 620); i++) { const u = rnd(), x = lerp(19, -4, u) + (rnd() - .5) * 26, z = lerp(46, 6, u) + (rnd() - .5) * 18, q = .008 + rnd() ** 4 * .055; if (Math.abs(x) < 1.8 || noise(x / 3, z / 3 + 40) < .42) continue; loose.push([x, height(x, z) + q * .2, z, q, q * (1 + rnd() * .5), q * (.7 + rnd() * .5), rnd() * .6, rnd() * 6, rnd() * .6, lime(.35 + rnd() * .6, rnd(), .55 + rnd() * .5)]); }
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WORN); }; depth.customProgramCacheKey = () => 'worn';
  let geo = block(w0, H, 2.6, .12, true); if (low) { geo = new THREE.BoxGeometry(w0, H, 2.6); geo.setIndex([...geo.index.array].filter((_, i) => i < 18 || (i > 23 && i < 30))); }
  const blocks = many(geo, stoneMat('blocks', T, { worn: true, seed: true, bump: 1.15 }), list), rubble = many(lump(), stoneMat('rubble', T, { size: .5, sand: .5 }), loose); blocks.customDepthMaterial = depth;
  // Near the top, some of the smooth white skin it was built with has survived
  const p = [], c = []; const tri = (...q) => { for (const v of q) p.push(...v); };
  for (let k = 23; k < 36; k++) { const half = HALF - k * IN; for (let f = 0; f < 4; f++) for (let a = -1; a < .999;) {
    const b = Math.min(1, a + (1.1 + rnd() * 1.1) / half * (half < 8 ? .8 : 1)), m = (a + b) / 2, keep = (k - 26.5) / 5.5 + (noise(m * half / 5 + f * 9, k / 2.6) - .5) * 2.1 + (rnd() - .5) * .3, e = rnd() * .05 + (rnd() < .1 ? -.12 : 0), a0 = a + .003, b0 = b - .003; a = b; if (keep < .5 || (k === 23 && rnd() < .6)) continue;
    const at = (q, r, y) => { const s = q * r, d = r + e; return f === 0 ? [s, y, CZ + d] : f === 1 ? [d, y, CZ - s] : f === 2 ? [-s, y, CZ - d] : [-d, y, CZ + s]; }, lo = half + IN, y0 = k * H, y1 = y0 + H, A = at(a0, lo, y0), B = at(b0, lo, y0), D = at(b0, half, y1), E = at(a0, half, y1), F = at(a0, half - .3, y0), G = at(b0, half - .3, y0), t = lime(rnd() * .28, .2 + rnd() * .35, 1.04);
    tri(A, B, D, A, D, E, F, A, E, B, G, D, F, G, B, F, B, A); for (let i = 0; i < 18; i++) c.push(t.r, t.g, t.b);
  } }
  // Behind the blocks, a plain dark core, so that a gap between two stones is a shadow and not a hole
  { const r = y => HALF - y / H * IN - .4, on = (f, u, y) => { const d = r(y); return f === 0 ? [u, y, CZ + d] : f === 1 ? [d, y, CZ - u] : f === 2 ? [-u, y, CZ - d] : [-d, y, CZ + u]; }, four = (f, a0, b0, y0, a1, b1, y1) => { const A = on(f, a0, y0), D = on(f, b1, y1); tri(A, on(f, b0, y0), D, A, D, on(f, a1, y1)); for (let i = 0; i < 6; i++) c.push(.07, .055, .04); }, h = H * 3, t = TOP - .2;
    for (const f of [0, 1, 2, 3]) { four(f, -r(h), r(h), h, -r(t), r(t), t); if (f) four(f, -r(-1), r(-1), -1, -r(h), r(h), h); else for (const s of [-1, 1]) { const q = [s * 2.3, s * r(-1), s * 2.3, s * r(h)]; s > 0 ? four(0, q[0], q[1], -1, q[2], q[3], h) : four(0, q[1], q[0], -1, q[3], q[2], h); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const skin = new THREE.Mesh(g, stoneMat('skin', T, { vertexColors: true, roughness: .8, bump: .4, sand: .4, size: .55 })); skin.castShadow = skin.receiveShadow = true;
  return [blocks, rubble, skin];
}

// ---------- Palms ----------
function frondShape(low) { // lies along +z, arching up and over
  const p = [], idx = [], L = 3.7, spine = s => V(0, 1.25 * s - 2.1 * s * s, L * (s - .14 * s * s)), put = (...v) => { for (const q of v) { p.push(q.x, q.y, q.z); } return p.length / 3 - v.length; };
  const seg = low ? 4 : 7; for (let i = 0; i < seg; i++) { const a = spine(i / seg), b = spine((i + 1) / seg), w = .045 * (1 - i / seg) + .008, s = put(V(-w, a.y, a.z), V(w, a.y, a.z), V(w * .8, b.y, b.z), V(-w * .8, b.y, b.z)); idx.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  // Narrow leaflets set at every angle along the rib, the older ones snapped or hanging
  const n = low ? 13 : 30; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const s = .13 + (i + rnd() * .7) / n * .86, o = spine(s), l = .74 * Math.sin(Math.PI * (.2 + .72 * s)) ** .7 * (.75 + rnd() * .4), w = low ? .055 : .021, lift = (rnd() - .32) * .75, on = .5 + s * .5 + rnd() * .3, sag = .06 + rnd() * .3, mid = V(e * l * .52, o.y + lift * l * .55, o.z + l * on * .5), end = V(e * l * .9, o.y + lift * l * .7 - l * sag, o.z + l * on), t = V(0, w * .55, w);
    const q = put(o.clone().sub(t), o.clone().add(t), mid.clone().add(t), mid.clone().sub(t), end); idx.push(q, q + 1, q + 2, q, q + 2, q + 3, q + 3, q + 2, q + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function makePalms(T, M, low, spots) {
  const group = new THREE.Group(), fronds = [], trunk = { p: [], u: [], i: [] };
  for (const [x, z, h] of spots) {
    const y = height(x, z) - .25, turn = rnd() * 6, lean = .5 + rnd() * 1.1, bend = s => V(x + Math.cos(turn) * lean * s * s, y + h * s, z + Math.sin(turn) * lean * s * s), rings = low ? 12 : Math.round(h * 9), sides = low ? 6 : 10, s0 = trunk.p.length / 3;
    // Every ring is the stub of a leaf that was cut or fell: it stands out at the top and is thin below
    for (let r = 0; r <= rings; r++) { const s = r / rings, c = bend(s), q = (.17 - .04 * s + .13 * Math.exp(-s * 13)) * (low ? 1.05 : r % 2 ? 1.13 : .95) + smooth(.86, .97, s) * .09; for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, f = q * (1 + (hash(r * 3.1, (i % sides) + x) - .5) * .16); trunk.p.push(c.x + Math.cos(a) * f, c.y, c.z + Math.sin(a) * f); trunk.u.push(s * h, i / sides); if (r < rings && i < sides) { const k = s0 + r * (sides + 1) + i; trunk.i.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2); } } }
    // Young leaves stand up in the middle, old ones arch over, and the dead hang in a dry skirt against the trunk
    const top = bend(1), n = low ? 17 : 30, dead = low ? 7 : 15; for (let i = 0; i < n + dead; i++) { const a = i / n, old = i >= n, big = (.78 + rnd() * .3 + h * .02) * (old ? .74 : 1); fronds.push([top.x, top.y + (old ? -.1 - rnd() * .3 : .05 - a * .15), top.z, big * (old ? .55 : 1), big, big, old ? 1.12 + rnd() * .42 : -1.08 + a * 1.75 + rnd() * .26, i * 2.399 + rnd() * .4, (rnd() - .5) * (old ? 1.2 : .7), old ? tone(.09 + rnd() * .025, .22 + rnd() * .12, .22 + rnd() * .12) : a > .82 && rnd() < .5 ? tone(.15, .26, .24) : tone(.225 + rnd() * .05, .2 + rnd() * .13, .15 + rnd() * .1)]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(trunk.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(trunk.u, 2)); g.setIndex(trunk.i); g.computeVertexNormals();
  const bark = new THREE.Mesh(g, hazy(new THREE.MeshStandardMaterial({ roughness: 1 }), 'bark', s => {
    s.vertexShader = 'varying vec2 vBk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk = vec2(uv.y * 8., uv.x);');
    s.fragmentShader = 'varying vec2 vBk;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // Scars of old leaves in a spiral lattice, each a shield with a dark lip under it and dry fibre between
      float bu = vBk.x + n1(vBk * vec2(1., 5.)) * .3, bv = vBk.y * 6.5, ro = floor(bv), sx = fract(bu + mod(ro, 2.) * .5) - .5, sy = fract(bv + abs(sx) * .8), fib = n1(vec2(vBk.x * 26., vBk.y * 9.)), fine = n1(vec2(vBk.x * 9. + vBk.y * 40., vBk.y * 90.));
      float scar = smoothstep(.0, .30, sy) * smoothstep(1., .82, sy) * smoothstep(.5, .40, abs(sx)); diffuseColor.rgb = mix(vec3(.085, .064, .046), mix(vec3(.25, .20, .15), vec3(.34, .295, .235), h1(vec2(ro, floor(bu + mod(ro, 2.) * .5)))), scar) * (.55 + .55 * fib + .25 * fine);`);
  })); bark.castShadow = bark.receiveShadow = true;
  const leaf = hazy(new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide }), 'leaf', s => {
    s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float along = clamp(position.z / 3.4, 0., 1.), own = instanceMatrix[3].x * 1.7 + instanceMatrix[0].x * 9., gust = sin(t * .5 + instanceMatrix[3].x * .11) * .5 + .5;
      transformed.y += along * along * (sin(t * 1.25 + own) * .11 + gust * .1); transformed.x += along * along * sin(t * .9 + own * 1.3) * .16 + abs(position.x) * sin(t * 5.5 + own + position.z * 3.) * .03 * (.4 + gust);`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      // Leaves are thin: what lands on the far side comes through greener
      float through = max(0., -dot(normal, normalize((viewMatrix * vec4(sunDir, 0.)).xyz))); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.12, .45) * sunTint * through * (.22 + .4 * pow(max(dot(normalize(vHw - cameraPosition), sunDir), 0.), 4.));`);
  });
  group.add(bark, many(frondShape(low), leaf, fronds)); return group;
}

// ---------- What the top of the pyramid looks out on ----------
function makeFar(T, low) {
  const g = new THREE.Group(), stoneM = stoneMat('far', T, { size: 16, sand: .2, ledges: .55, bump: .5, color: lime(.42, .4) }), stoneCut = stoneM.onBeforeCompile;
  // These are past the reach of the shadow map, so each side is told which way it faces and goes dark when the sun is behind it
  stoneM.onBeforeCompile = s => { stoneCut(s); s.vertexShader = 'varying vec2 vSide;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSide = uv;'); s.fragmentShader = 'varying vec2 vSide;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat sunny = smoothstep(-.12, .2, dot(vSide, normalize(sunDir.xz))); reflectedLight.directDiffuse *= sunny; reflectedLight.directSpecular *= sunny;'); };
  PYRAMIDS.slice(1).forEach(([x, z, half, high], i) => {
    const n = Math.round(high / (low ? 1.8 : .95)), dy = high / n, dx = half / n, r = [[-6, 0]]; for (let k = 0; k < n; k++) { const smoothTop = i === 0 && k > n * .7; if (smoothTop) { r.push([k * dy, -(k - 1.3) * dx], [high + 1, -half + .05]); break; } const e = (noise(k / 5, i * 9) - .5) * .9 + (rnd() - .5) * .25; r.push([k * dy, -k * dx + e], [(k + 1) * dy, -k * dx + e]); if (k === n - 1) r.push([(k + 1) * dy, -half + .05]); }
    const cut = loft(r, half, half), at = cut.attributes.position, uv = cut.attributes.uv; for (let q = 0; q < at.count; q += 4) { let x = 0, z = 0; for (let e = 0; e < 4; e++) { x += at.getX(q + e); z += at.getZ(q + e); } const l = Math.hypot(x, z) + 1e-3; for (let e = 0; e < 4; e++) uv.setXY(q + e, x / l, z / l); }
    const m = new THREE.Mesh(cut, stoneM); m.position.set(x, 0, z); g.add(m); });
  bake(g);
  // The Nile. It shows the sky upside down, broken up by the current, with the sun laid across it.
  const p = [], uv = [], idx = [], n = 90; for (let i = 0; i <= n; i++) { const b = (i / n - .5) * 1700; for (const e of [-1, 1]) { const a = riverAt(b) + e * (RIVER + 7); p.push(-a * .8 - b * .6, -2.1, -a * .6 + b * .8); uv.push(e, b); } if (i < n) { const s = i * 2; idx.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx);
  const river = new THREE.Mesh(rg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 w;varying vec2 u;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float t;varying vec3 w;varying vec2 u;${NOISE}${AIR}void main(){vec3 v=normalize(w-cameraPosition);vec2 q=vec2(u.x*7.,u.y*.09);float a=n1(q+vec2(0.,t*.12))-.5,b=n1(q*vec2(2.3,3.1)-vec2(t*.1,t*.2))-.5;vec3 n=normalize(vec3((a+b)*.055,1.,(b-a*.5)*.05)),r=reflect(v,n);r.y=abs(r.y);
      vec3 c=skyBase(normalize(r+vec3(0.,.02,0.)))*mix(1.05,.8,smoothstep(.4,1.,abs(u.x)));vec2 f=normalize(r.xz),s=normalize(sunDir.xz);c+=mix(vec3(3.,2.2,1.4),vec3(5.,2.5,.95),hour)*(1.-night*.95)*(pow(max(dot(f,s),0.),260.)*(.35+smoothstep(.0,.4,b+a*.5)*1.6)+pow(max(dot(f,s),0.),30.)*.1);
      gl_FragColor=vec4(air(c,w),1.);${OUT}}` })); river.frustumCulled = false; g.add(river);
  // Palms along both banks, and three boats
  const bp = [], put = (...q) => bp.push(...q.flat()); for (const a of [0, 1.57]) { const c = Math.cos(a) * .22, s = Math.sin(a) * .22; put([-c, 0, -s], [c, 0, s], [c * .6, 6.4, s * .6], [-c, 0, -s], [c * .6, 6.4, s * .6], [-c * .6, 6.4, -s * .6]); }
  for (let i = 0; i < 8; i++) { const a = i * .785, c = Math.cos(a), s = Math.sin(a), y = i % 2 ? 7.5 : 6.9; put([0, 6.3, 0], [c * 1.7 - s * .5, y, s * 1.7 + c * .5], [c * 1.7 + s * .5, y, s * 1.7 - c * .5], [c * 1.7 - s * .5, y, s * 1.7 + c * .5], [c * 3.1, y - 1.6, s * 3.1], [c * 1.7 + s * .5, y, s * 1.7 - c * .5]); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.computeVertexNormals();
  const grove = []; for (let i = 0; i < 2600 && grove.length < (low ? 130 : 330); i++) { const b = (rnd() - .5) * 760, e = rnd() < .5 ? -1 : 1, a = riverAt(b) + e * (RIVER + 8 + rnd() ** 2 * 44); if (noise(b / 34 + e * 5, a / 60) < .5) continue; const x = -a * .8 - b * .6, z = -a * .6 + b * .8, s = .8 + rnd() * .75; grove.push([x, height(x, z) - .4, z, s, s * (.8 + rnd() * .4), s, (rnd() - .5) * .16, rnd() * 6, 0, tone(.22 + rnd() * .05, .22, .13 + rnd() * .07)]); }
  g.add(many(bg, hazy(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), 'grove'), grove, false));
  const sails = []; const boat = (b, off, s, dir) => { const a = riverAt(b) + off, at = (q, y) => { const e = b + q * dir * s; return [-a * .8 - e * .6, -2 + y * s, -a * .6 + e * .8]; }; sails.push(...at(-3, .8), ...at(3.2, 1.1), ...at(2.2, 0), ...at(-3, .8), ...at(2.2, 0), ...at(-2.2, 0), ...at(-2.4, 1.6), ...at(1.6, 1.3), ...at(.9, 8.6)); }; boat(-38, -4, 1.15, 1); boat(26, 6, 1, 1); boat(74, -8, .9, -1);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sails, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 3 }, () => [...Array(6).fill([.12, .07, .05]), ...Array(3).fill([.95, .82, .66])]).flat(2), 3)); sg.computeVertexNormals(); g.add(new THREE.Mesh(sg, hazy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), 'sail')));
  // Somebody is cooking dinner down there
  const lp = [], ls = []; for (let i = 0; i < 34; i++) { const b = -70 + (i % 3) * 64 + (rnd() - .5) * 26, a = riverAt(b) - RIVER - 16 - rnd() * 26, x = -a * .8 - b * .6, z = -a * .6 + b * .8; lp.push(x, height(x, z) + 1.6 + rnd() * 1.4, z); ls.push(rnd()); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('sd', new THREE.Float32BufferAttribute(ls, 1));
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'attribute float sd;uniform float t,hour;varying float k;void main(){k=smoothstep(.45,1.,hour)*(.7+.3*sin(t*(2.+sd*4.)+sd*40.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.5+sd*3.;}', fragmentShader: `varying float k;void main(){gl_FragColor=vec4(vec3(3.2,1.3,.35)*smoothstep(.5,.0,length(gl_PointCoord-.5))*k,1.);${OUT}}` })); g.add(lights);
  return g;
}

// A small flock, far off, drifting home
function makeBirds() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .5, 1, 0, 0, 0, 0, -.35, 1, 0, 0, 2.1, 0, -.5, 0, 0, -.35, 0, 0, .5, 0, 0, -.35, -1, 0, 0, -1, 0, 0, 0, 0, -.35, -2.1, 0, -.5], 3));
  const a = []; for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); a.push(s * k * 3 + rnd() * 1.4, rnd() * 2.6, -k * 2.7 - rnd() * 1.5, rnd()); } g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = 15;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, home: { value: V(0, 0, 0) }, way: { value: V(1, 0, 0) } }, vertexShader: `attribute vec4 at;uniform float t;uniform vec3 home,way;varying vec3 w;void main(){float glide=smoothstep(-.2,.5,sin(t*.6+at.w*3.)),f=sin(t*(6.5+at.w)+at.w*20.)*glide+.18;vec3 p=position;p.y+=abs(p.x)*f*.5-step(1.5,abs(p.x))*f*.35;p+=at.xyz+vec3(sin(t*.4+at.w*9.)*.5,sin(t*.5+at.w*7.)*.6,0.);
      vec3 z=way,x=normalize(cross(vec3(0.,1.,0.),z));w=home+way*(mod(t*3.4+70.,190.)-95.)+x*p.x+vec3(0.,p.y,0.)+z*p.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: `varying vec3 w;${AIR}void main(){gl_FragColor=vec4(air(vec3(.035,.025,.03),w),1.);${OUT}}` })); m.frustumCulled = false; return m;
}
// Sand smoking off the sharp edges of dunes
function makeSpindrift(count) {
  const a = []; for (let i = 0; i < 9000 && a.length < count * 4; i++) { const r = 24 + rnd() * 150, k = rnd() * 6.283, x = Math.cos(k) * r, z = 14 + Math.sin(k) * r, y = height(x, z); if (crest > .55 && y > 1.4) a.push(x, y, z, rnd()); }
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = a.length / 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 at;uniform float t;varying vec2 u;varying float k;varying vec3 w;void main(){u=uv;float l=fract(t*.16+at.w);vec3 d=normalize(vec3(${WIND[0]},.02,${WIND[1]}));w=at.xyz+d*(uv.x*7.+l*5.-.6)+vec3(0.,(uv.y-.18)*(.5+uv.x*1.5)+l*.35,0.);k=sin(l*3.1416)*smoothstep(.1,.7,sin(t*.33+at.x*.05+at.z*.03)*.5+.5);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform float t;varying vec2 u;varying float k;varying vec3 w;uniform vec3 sunTint;${NOISE}${AIR}void main(){float a=smoothstep(0.,.12,u.x)*smoothstep(1.,.25,u.x)*smoothstep(0.,.25,u.y)*smoothstep(1.,.3,u.y)*(.25+n1(vec2(u.x*5.-t*1.6,u.y*3.+w.z))*.9);vec3 v=normalize(w-cameraPosition);gl_FragColor=vec4(air(vec3(.60,.47,.31)*(.75+pow(max(dot(v,sunDir),0.),6.)*2.),w),a*k*.42);${OUT}}` })); m.frustumCulled = false; return m;
}

// ---------- The sun's day ----------
// k = 0 is golden hour at the gate, k = 1 the last light at the summit
function sunAt(k) { const a = lerp(Math.atan2(-.8, .52), Math.atan2(-.85, -.42), k), e = lerp(.262, .088, k); return V(Math.sin(a), Math.tan(e), Math.cos(a)).normalize(); }

export function buildOutdoors({ T, M, outside, mesh, box, cat, torches, decal, low }) {
  U.night = outside.userData.night ??= { value: 0 }; // more.js darkens the sky when the stars are asked to talk
  const add = (g, m, x = 0, y = 0, z = 0, into = outside) => mesh(g, m, x, y, z, into);
  paintReliefs(low); const sky = makeSky(low), sand = makeSand(T, low), far = makeFar(T, low), birds = makeBirds(), smoke = makeSpindrift(low ? 26 : 70), wind = makeSandWind(low ? 90 : 260);
  outside.add(sky, sand, far, ...makePyramid(T, low), birds, smoke, wind);
  // The capstone is plated, not solid: enough of the light scatters for it to shine from any side
  const crownG = loft([[-1.3, 0], [-1.18, .05], [-1.06, 0], [1.4, -1.72]], 1.74, 1.74), crownM = new THREE.MeshStandardMaterial({ map: T.gold.map, normalMap: T.gold.normalMap, roughnessMap: T.gold.armMap, color: new THREE.Color(.95, 1, 1.6), normalScale: new THREE.Vector2(.35, .35), metalness: 1, roughness: 1.05, envMapIntensity: 2.3 });
  const crown = add(crownG, crownM, 0, TOP + 1.2, CZ);

  // ---------- Gatehouse ----------
  const set = new THREE.Group(), cats = [], S = { wall: stoneMat('laid', T, { laid: true, color: lime(.16, .55), bump: .42, sand: .8 }), plain: stoneMat('dressed', T, { color: lime(.12, .5), bump: .34, sand: .8 }) }; outside.add(set);
  const curl = (y, o) => [[y, o], [y + .28, o + .03], [y + .5, o + .15], [y + .68, o + .36], [y + .74, o + .42], [y + .98, o + .42]]; // the hollow Egyptian cornice
  for (const s of [-1, 1]) {
    add(loft([[-.4, .16], [.5, .16], [.58, 0], [7.2, -.33]], 1.75, 1.6), S.wall, s * 3.95, 0, 3.2, set); add(loft([[7.18, -.24], [7.2, -.2], [7.27, -.15], [7.36, -.15], [7.43, -.2], [7.45, -.24]], 1.75, 1.6), M.gold, s * 3.95, 0, 3.2, set); add(loft(curl(7.44, -.33), 1.75, 1.6), S.plain, s * 3.95, 0, 3.2, set);
    decal(carved(500, 1000, g => { g.drawImage(glyph(s < 0 ? '𓁢' : '𓅃', s < 0 ? '#3d5f86' : '#8e4030', '#33241a', 512), 50, 300, 400, 560); for (let i = 0; i < 3; i++) g.drawImage(glyph(pick(GLYPHS), '#4d7d74', '#33241a'), 70 + i * 120, 90, 120, 120); g.lineWidth = 9; g.strokeStyle = '#4a3626'; g.strokeRect(22, 22, 456, 956); }), 1.9, 3.8, s * 3.95, 3.5, 4.68, 0, outside).rotation.x = -.05;
    const c = cat(1.5, { stone: true }); c.position.set(s * 4.4, .9, 9.5); c.rotation.y = -s * .35; outside.add(c); cats.push(c);
    add(loft([[-.4, .08], [.16, .08], [.2, 0], [.66, -.02], [.7, .02], [.78, .08], [.9, .08]], .9, 1.1), S.plain, s * 4.4, 0, 9.5, set);
    for (const z of [6.4, 15]) { add(new THREE.LatheGeometry([[.02, .78], [.16, .78], [.2, .84], [.36, .96], [.43, 1.12], [.45, 1.12], [.45, 1.16], [.4, 1.16], [.33, 1.04], [.02, .98]].map(p => new THREE.Vector2(...p)), low ? 12 : 24), M.bronze, s * 2.7, 0, z, set); add(new THREE.LatheGeometry([[.26, -.1], [.24, .06], [.1, .14], [.06, .3], [.075, .42], [.055, .55], [.08, .78]].map(p => new THREE.Vector2(...p)), low ? 8 : 16), M.bronze, s * 2.7, 0, z, set); torches.push({ p: V(s * 2.7, 1.4, z), s: rnd() * 50, k: 1.9, out: 1 }); }
    box(.66, 4, 2.1, S.plain, s * 2.04, 1.9, 2.95, set);
    // Flagpoles, as every proper temple had
    add(new THREE.CylinderGeometry(.045, .08, 11.4, 8), M.wood, s * 5.05, 5.6, 5.12, set); add(new THREE.ConeGeometry(.09, .5, 8), M.gold, s * 5.05, 11.5, 5.12, set); for (const y of [2.4, 6.2]) box(.3, .14, .5, M.bronze, s * 5.05, y, 4.95, set);
  }
  box(4.8, 1.5, 2.2, S.plain, 0, 4.6, 2.9, set); add(loft([[5.32, .04], [5.4, .08], [5.48, .04]], 2.4, 1.1), M.gold, 0, 0, 2.9, set); add(loft(curl(5.46, 0), 2.35, 1.1), S.plain, 0, 0, 2.9, set);
  const disc = add(new THREE.SphereGeometry(.36, 24, 16), M.gold, 0, 5.94, 4.2, set); disc.scale.z = .34; disc.rotation.x = .42;
  decal(carved(1024, 220, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a10'; g.font = '118px Bevan, serif'; g.fillText('ZAYD IBRAHIM', 512, 114, 962); }, .4), 4.3, .92, 0, 4.6, 4.02, 0, outside);
  box(.12, 1.9, .12, M.wood, 7.6, .9, 13, set); const post = new THREE.Group(); post.position.set(7.6, 1.75, 13.08); post.rotation.y = -.25; set.add(post); box(2.1, .85, .07, M.wood, 0, 0, 0, post);
  const notice = new THREE.Group(); notice.position.copy(post.position); notice.rotation.y = -.25; outside.add(notice); decal(sign('Camel parking', { w: 800, h: 300, size: 100, color: '#2a1709', bg: '#e6c988', sub: '2 hour limit' }), 2, .75, 0, 0, .045, 0, notice);
  bake(set);
  // Paving, half lost under the sand
  const paves = []; for (let i = 0; i < 27; i++) for (const s of [-1, 0, 1]) paves.push([s * 1.1 + (rnd() - .5) * .07, -.045 + rnd() * .035 - smooth(6, 27, i) * rnd() * .05, 3.9 + i * 1.42, 1.05, 1, 1.35, (rnd() - .5) * .02, (rnd() - .5) * .05, (rnd() - .5) * .025, lime(.35 + rnd() * .5, rnd() * .6)]);
  const pave = many(block(1, .16, 1, .022), stoneMat('pave', T, { sand: 1.5, bump: .8, size: .8 }), paves); pave.castShadow = false; outside.add(pave);
  // Pennants
  // Linen: it hangs from the pole in gathers, and each fold runs out along it and grows
  const flagG = new THREE.PlaneGeometry(1, 1, low ? 14 : 34, low ? 2 : 6); flagG.translate(.5, 0, 0); { const p = flagG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - .62 * p.getX(i))); }
  const FOLD = 'float fold(vec2 p, float o) { float a = p.x * 8.6 + p.y * 2.4 - t * 4.6 + o, b = p.x * 15. - p.y * 5. - t * 6.8 + o * 1.7; return (sin(a) * .15 + sin(b) * .05 + sin(a * .37 + 1.) * .16) * smoothstep(0., .55, p.x) + sin(p.y * 17. + o) * .02 * (1. - p.x); }\n';
  const flags = many(flagG, hazy(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .94 }), 'flag', s => {
    s.vertexShader = 'uniform float t;varying vec2 vFl;\n' + FOLD + s.vertexShader.replace('#include <beginnormal_vertex>', 'float fo = instanceMatrix[3].x + instanceMatrix[3].y, f0 = fold(position.xy, fo); vec3 objectNormal = normalize(vec3((f0 - fold(position.xy + vec2(.02, 0.), fo)) * 17., (f0 - fold(position.xy + vec2(0., .02), fo)) * 12., 1.));').replace('#include <begin_vertex>', 'vFl = uv; vec3 transformed = position + vec3(-position.x * position.x * .1, -position.x * position.x * .55 - sin(fo - t * 2.) * position.x * .1, f0);');
    s.fragmentShader = 'varying vec2 vFl;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 th = vFl * vec2(620., 150.); float far = smoothstep(.9, .2, fwidth(th.x) / 3.); diffuseColor.rgb *= (.82 + .2 * n1(vFl * vec2(9., 3.))) * (1. + (sin(th.x) * sin(th.y) * .22 + (n1(vec2(vFl.x * 300., floor(th.y / 3.14))) - .5) * .16) * far) * mix(.68, 1., smoothstep(.0, .05, min(min(vFl.y, 1. - vFl.y), 1. - vFl.x)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .37, .29), smoothstep(.6, .95, n1(vFl * vec2(5., 2.) + 3.) * .7 + vFl.x * .35) * .45);`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += diffuseColor.rgb * sunTint * max(0., -dot(normal, normalize((viewMatrix * vec4(sunDir, 0.)).xyz))) * .12;');
  }), [-1, 1].flatMap(s => [[s * 5.05, 10.7, 5.12, 2.7, .82, 1, 0, -.25, 0, tone(.012, .62, .2)], [s * 5.05, 9.7, 5.12, 2.1, .66, 1, 0, -.18, 0, tone(.6, .48, .17)]])); flags.castShadow = false; flags.frustumCulled = false; outside.add(flags);
  outside.add(makePalms(T, M, low, [ // the last three stand behind the visitor, and lay their shadows across the opening view
    [-13, 12, 6.4], [-15.4, 9.5, 5], [14.5, 14, 7], [17.5, 9, 5.4], [-20, 24, 6], [24.4, 25, 8.4], [-31, 17, 5.6], [-34, 13, 7], [-29, 11.5, 4.6], [27, 12, 6.2], [-7, 50, 6.8], [-11, 45, 5.2], [-1, 57, 7.4]]));

  // ---------- The door ----------
  const door = new THREE.Group(); door.position.set(0, 0, 2.6); outside.add(door);
  box(3.58, 3.94, .46, S.plain, 0, 1.92, 0, door); for (const s of [-1, 1]) { box(.2, 3.5, .1, S.plain, s * 1.48, 1.95, .25, door); box(.05, 3.1, .06, M.gold, s * 1.3, 1.95, .235, door); } for (const y of [.28, 3.6]) box(3.16, .22, .1, S.plain, 0, y, .25, door); for (const y of [.46, 3.42]) box(2.6, .05, .06, M.gold, 0, y, .235, door);
  bake(door); decal(texture(glyph('𓂀', INK.gold, INK.dark, 400), { repeat: false }), 2.1, 2.1, 0, 2.15, .245, 0, door); [...'𓋹𓊽𓋹𓊽𓋹'].forEach((c, i) => decal(texture(glyph(c, i % 2 ? INK.blue : INK.red), { repeat: false }), .46, .46, (i - 2) * .5, .86, .245, 0, door));

  // ---------- Sunlight ----------
  const sun = new THREE.DirectionalLight(0xffffff, 4); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 58, bottom: -40, near: 1, far: 230 }); sun.shadow.mapSize.setScalar(low ? 1536 : 2560); sun.shadow.bias = -.0008; sun.shadow.normalBias = .1; sun.shadow.autoUpdate = false; outside.add(sun, sun.target);
  let daylight = 5, dusk = -1, shown = -1, fresh = 4, opening = null, last = 0;
  const TRAVEL = 3.52, edge = V(0, 0, 0), puff = (n, o) => out.puffs?.dust(edge, n, o);
  const out = {
    sky, sun, crown, cats, height, skySource: sky, door, puffs: null, gateOpen: 0,
    setTime(k) {
      k = clamp(k); U.hour.value = k; const d = U.sunDir.value.copy(sunAt(k)); daylight = lerp(5, 4.2, k); sun.color.setRGB(1, lerp(.69, .52, k), lerp(.41, .235, k)); dusk = -1;
      sun.target.position.set(0, lerp(10, 26, k), lerp(-4, -30, k)); sun.position.copy(sun.target.position).addScaledVector(d, 112); sun.target.updateMatrixWorld();
      if (Math.abs(k - shown) > .035 || (k !== shown && (k === 0 || k === 1))) { shown = k; fresh = Math.max(fresh, 1); }
      birds.material.uniforms.home.value.set(lerp(-58, -150, k), lerp(50, 74, k), lerp(-62, -96, k)); birds.material.uniforms.way.value.set(lerp(.86, .35, k), .04, lerp(-.5, -.94, k)).normalize();
    },
    openGate(calm) { if (opening || out.gateOpen === 1) return; if (calm) { out.gateOpen = 1; door.position.x = TRAVEL; fresh = 1; return; } opening = { t: 0, dust: 0 }; },
    shutGate() { opening = null; out.gateOpen = 0; door.position.set(0, 0, 2.6); door.rotation.z = 0; fresh = 1; },
    frame(dt, time, eye, calm) {
      if (!calm) U.t.value = time; if (fresh > 0) { sun.shadow.needsUpdate = true; fresh--; }
      if (dusk !== U.night.value) { dusk = U.night.value; sun.intensity = daylight * (1 - dusk * .88); U.sunTint.value.copy(sun.color).multiplyScalar(sun.intensity); } // asking for the stars puts the sun out
      const top = eye.y > 24; wind.visible = !top && !calm; smoke.visible = !calm; birds.visible = eye.z > 3 || top; if (wind.visible) { const w = wind.material.uniforms; w.t.value = time; w.eye.value.copy(eye); w.base.value = height(eye.x - 6, eye.z - 12); }
      if (!opening) return; const o = opening; o.t += dt;
      // It shivers, breaks free, grinds along gathering speed, and stops dead against the stone
      const s = clamp((o.t - .42) / 1.88), x = s < 1 ? s * s * (1.55 - .55 * s) : 1, moving = s > 0 && s < 1, shake = o.t < .42 ? .008 + o.t * .02 : moving ? .006 + .008 * s : 0, after = Math.max(0, o.t - 2.3), back = after ? Math.exp(-after * 13) * Math.sin(after * 48) * .018 : 0;
      out.gateOpen = x; door.position.set(x * TRAVEL + back + (Math.random() - .5) * shake, moving || o.t < .42 ? Math.random() * shake * .7 : 0, 2.6 + (Math.random() - .5) * shake * .6); door.rotation.z = moving ? (Math.random() - .5) * .0016 : back * .1;
      o.dust += dt; if (s < 1 && o.dust > .07) { o.dust = 0; edge.set(-1.7 + Math.random() * 3.4, 3.8, 2.95); puff(1, { spread: .16, wild: .12, size: .35, life: 1.5, v: V(0, -.9, .12) }); if (moving) { edge.set(Math.min(1.7, x * TRAVEL - 1.8 + Math.random() * 1.4), .08, 3); puff(2, { spread: .3, wild: .45, size: .6, life: 1.6, v: V(.5, .3, .5) }); } }
      if (last < 1 && s >= 1) { edge.set(1.75, 1.2, 3); puff(9, { spread: .5, wild: .9, size: .8, life: 2, v: V(-.7, .2, .5) }); edge.set(1.2, 3.8, 3.1); puff(7, { spread: .7, wild: .2, size: .5, life: 1.7, v: V(0, -1, .2) }); } last = s;
      if (o.t > 2.9) { opening = null; last = 0; door.position.set(TRAVEL, 0, 2.6); door.rotation.z = 0; fresh = 1; }
    },
  };
  out.setTime(0); return out;
}
