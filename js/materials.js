// What everything is made of. The pictures come from textures.js; this file decides how each surface meets the light.
import * as THREE from '../lib/three.module.min.js';
import { wear } from './textures.js';

// Breaks up tiling with slow changes of colour across the whole building, drifts sand against the foot of
// walls, and polishes floors where three thousand years of feet have been. Works in world space, so no two
// stretches of wall look alike. `kind` is wall, floor or loose.
const GRIT = { wall: '5.3', floor: '5.3', loose: '2.3' }; // how many times the grain repeats in one tile of the stone
export function weather(mat, T, kind) {
  mat.onBeforeCompile = s => {
    s.uniforms.drifts = { value: T.drifts }; s.uniforms.gritC = { value: T.grit.map }; s.uniforms.gritN = { value: T.grit.normalMap };
    s.vertexShader = (kind === 'floor' ? 'attribute float worn;varying float vWorn;\n' : '') + 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 atW = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        atW = instanceMatrix * atW;
      #endif
      vAt = (modelMatrix * atW).xyz; ${kind === 'floor' ? 'vWorn = worn;' : ''}`);
    s.fragmentShader = (kind === 'floor' ? 'varying float vWorn;\n' : '') + 'uniform sampler2D drifts,gritC,gritN;varying vec3 vAt;float dSand,dNear;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 fl = vAt.xz + vAt.y * vec2(.37, .61); vec3 dA = texture2D(drifts, fl * .037).rgb, dB = texture2D(drifts, fl.yx * .19 + .3).rgb;
        diffuseColor.rgb *= mix(.72, 1.24, dA.r) * mix(.88, 1.1, dB.b) * mix(vec3(1.05, .99, .93), vec3(.94, .99, 1.05), smoothstep(.35, .65, dA.g));
        dNear = smoothstep(9., 1.5, length(vViewPosition)); diffuseColor.rgb *= mix(1., .55 + .9 * texture2D(gritC, vMapUv * ${GRIT[kind]}).r, .35 + .65 * dNear); // single grains only show from close by
        dSand = 0.;
        ${kind === 'wall' ? 'dSand = smoothstep(.62, 0., vAt.y - (dB.r - .45) * .9) * .85; if (vAt.y < -.5) dSand = 0.;' : ''}
        ${kind === 'floor' ? 'dSand = smoothstep(.56, .72, dB.g + (1. - vWorn) * .2) * (1. - vWorn) * .6; diffuseColor.rgb *= 1. + vWorn * .16;' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.44, .35, .235), dSand);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${kind === 'floor' ? 'roughnessFactor *= mix(1., .46 + dB.b * .24, vWorn);' : ''} roughnessFactor = mix(roughnessFactor, 1., dSand);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
        if (dNear > 0.) { vec2 gn = (texture2D(gritN, vMapUv * ${GRIT[kind]}).xy * 2. - 1.) * dNear * .75; normal = normalize(normal + tbn * vec3(gn, 0.)); }
        #endif`);
  };
  mat.customProgramCacheKey = () => 'weather-' + kind; return mat;
}

export function makeMaterials(T) {
  const std = o => new THREE.MeshStandardMaterial(o), n = v => new THREE.Vector2(v, v);
  return {
    wall: weather(std(wear(T.wall, { vertexColors: true, normalScale: n(1.15) })), T, 'wall'), floor: weather(std(wear(T.floor, { vertexColors: true })), T, 'floor'),
    ceil: weather(std(wear(T.wall, { color: 0xa58d72, vertexColors: true })), T, 'loose'), stars: std({ map: T.stars, roughness: .85, vertexColors: true }),
    frieze: std({ map: T.frieze, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }),
    stone: weather(std(wear(T.plain)), T, 'loose'), block: weather(std(wear(T.outer)), T, 'loose'), wallOut: weather(std(wear(T.wall, { flatShading: true })), T, 'loose'),
    basalt: std(wear(T.granite, { normalScale: n(.4) })), lapis: std(wear(T.blue, { normalScale: n(.4) })),
    gold: std(wear(T.gold, { metalness: 1, emissive: 0x3a2208, emissiveIntensity: .2, normalScale: n(.8) })), bronze: std(wear(T.bronze, { metalness: .72 })),
    red: std({ color: 0x8c3a28, roughness: .72, normalMap: T.plain.normalMap, normalScale: n(.5) }), column: std(wear(T.column)), wood: std(wear(T.wood)),
  };
}

// ---------- Light that comes from everywhere ----------
// Small panoramas drawn from the site's own sky and a make-believe torchlit room, blurred for every roughness.
export function makeSurroundings(renderer, sky) {
  const P = new THREE.PMREMGenerator(renderer), of = (scene, blur) => P.fromScene(scene, blur, .1, 1000).texture;
  const dome = new THREE.Scene(), ball = new THREE.Mesh(sky.geometry, sky.material), ground = new THREE.Mesh(new THREE.CircleGeometry(450, 32), new THREE.MeshBasicMaterial({ color: 0x8a5a30 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -3; dome.add(ball, ground);
  const outside = () => of(dome, 0);
  const room = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), put = (color, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.scale.set(w, h, d); m.position.set(x, y, z); room.add(m); };
  put(0x3a281a, .34, 16, 9, 16, 0, 2, 0); put(0x5a3c22, .5, 15.8, .1, 15.8, 0, -2.3, 0); put(0x1a2c4a, .7, 15.8, .1, 15.8, 0, 6.3, 0); // walls, warm floor, blue ceiling
  for (const [x, z] of [[-7, -4], [7, -5], [-6, 6], [6.5, 5], [0, -7.6]]) put(0xffb068, 28, .5, 1, .5, x, 1.6, z);
  put(0xffd9a0, 9, 1.8, .1, 1.8, 0, 6.2, 0); put(0x6fa8d8, 1.4, .1, 3, 6, 7.8, 3, 0);
  const inside = of(room, .02); room.traverse(o => o.material?.dispose());
  return { inside, outside };
}

// ---------- Rooms' moods ----------
// sky and ground: the cool light that fills the shadows. lamp: the colour of the flames. fog, thick: the air.
// shade: what the darkest parts lean toward. Every room keeps warm flames against cool shadow.
const M = o => ({ sky: 0x8fa9d8, ground: 0x4d3a2c, fill: .36, fog: 0x140c08, thick: .021, lamp: 0xffb878, lamps: 1, env: .5, shade: 0x0d1626, light: 0xfff6ea, lift: .07, bright: 1, bloom: 1, ...o });
export const MOODS = {
  gate: M({ sky: 0xa9c0e0, ground: 0x8a7256, fill: 1, fog: 0xc9bca6, env: .55, shade: 0x1b2636, light: 0xfff4e4, bright: 1.12, lift: .04 }),
  summit: M({ sky: 0x8d9cc0, ground: 0x6e5644, fill: .9, fog: 0xa88a70, env: .6, shade: 0x1c2233, light: 0xffeedb, bright: 1.12, lift: .03 }),
  entry: M({ fill: .3 }), hall: M({ fill: .36 }), projects: M({ fill: .36, sky: 0x86a0dc }),
  well: M({ sky: 0x4fc4d8, ground: 0x145a66, fill: .62, fog: 0x04161c, lamp: 0xffb074, lamps: .62, shade: 0x032a38, light: 0xe2f4f0, env: .45 }),
  stones: M({ sky: 0x9ab0d4, fill: .44, lamp: 0xffbb7e }), sky: M({ sky: 0x7f93d8, fill: .5, ground: 0x5e4630, fog: 0x100c14 }), rapid: M({ sky: 0x7fb0c8, fill: .46, ground: 0x4e4030, fog: 0x0a0c10, lamp: 0xffb274, lamps: .8 }),
  work: M({ sky: 0x8ea4c4, fill: .42, lamps: .95 }), mine: M({ sky: 0x5a7fa8, ground: 0x2c2620, fill: .34, fog: 0x080a0e, thick: .03, lamp: 0xffac66, shade: 0x0a1822, env: .4 }),
  treasury: M({ sky: 0xb08a58, ground: 0x7a4a18, fill: .5, fog: 0x1c0f04, lamp: 0xffc07c, lamps: 1.05, shade: 0x14141f, light: 0xfff2da, env: .8 }),
  tomb: M({ sky: 0x5a78c0, ground: 0x1c1a2a, fill: .24, fog: 0x050509, thick: .034, lamp: 0xffa866, lamps: .62, shade: 0x050e2a, env: .42 }),
  passages: M({ sky: 0x4c80c8, ground: 0x18222e, fill: .34, fog: 0x030609, thick: .07, lamp: 0xffc496, lamps: .23, shade: 0x06182e, env: .26 }),
  heights: M({ sky: 0x7fa4d8, ground: 0x4a3c2c, fill: .4, fog: 0x0c0a0a, thick: .042, lamp: 0xffc698, lamps: .3, shade: 0x0a1a34, env: .32 }), // the tunnels that climb: drier and clearer
  pool: M({ sky: 0x3c96d8, ground: 0x0e4a60, fill: .5, fog: 0x020b14, thick: .03, lamp: 0xffa055, lamps: .24, shade: 0x03243e, env: .5 }),
  music: M({ sky: 0x9088c4, ground: 0x4a2c24, fill: .38, fog: 0x120a0c, lamp: 0xff9c54, lamps: .62, shade: 0x1a1036, env: .5 }),
  math: M({ sky: 0x7f9fd0, ground: 0x443628, fill: .4, lamp: 0xffa662, lamps: .6, env: .5 }),
  library: M({ sky: 0x6a88cc, ground: 0x4a3220, fill: .36, fog: 0x0d090a, lamp: 0xff9c4e, lamps: .62, shade: 0x0a1840, env: .46 }),
  quotes: M({ sky: 0x6484c4, ground: 0x2a2422, fill: .3, fog: 0x07070c, thick: .026, lamp: 0xff9848, lamps: .62, shade: 0x07122e, env: .4 }),
  facts: M({ sky: 0x8aa6d6, ground: 0x4c3c2e, fill: .42, lamp: 0xffa864, lamps: .55, env: .46 }),
  court: M({ sky: 0x8caadc, ground: 0x4e4032, fill: .5, lamp: 0xffac6a, lamps: .8, light: 0xffeed4, env: .5 }),
};
const KEYS = { colors: ['sky', 'ground', 'fog', 'lamp', 'shade', 'light'], numbers: ['fill', 'thick', 'lamps', 'env', 'lift', 'bright', 'bloom'] };
export function moodMixer() {
  const now = {}, to = new THREE.Color(); for (const k of KEYS.colors) now[k] = new THREE.Color(MOODS.gate[k]); for (const k of KEYS.numbers) now[k] = MOODS.gate[k];
  return { now, toward(name, a) { const m = MOODS[name]; for (const k of KEYS.colors) now[k].lerp(to.set(m[k]), a); for (const k of KEYS.numbers) now[k] += (m[k] - now[k]) * a; } };
}
