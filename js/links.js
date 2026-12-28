// The contact links: struck gold coins that rise out of the sarcophagus when it opens.
// Names, addresses and icons come from the links in the #contact article in index.html.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture } from './textures.js';
import { damp } from './effects.js';
import { inlay, fuse } from './coffin.js';

const V2 = (x, y) => new THREE.Vector2(x, y), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// The coin's face, in units of its own width. The icon and a ring of beads were struck up from a field that has since gone dark;
// hands keep the high parts bright.
function face(icon, k) {
  const P = inlay(1, 1, k).frame(.5, .5), ring = r => { const p = new Path2D(); p.arc(0, 0, r, 0, 7); return p; }, big = new Path2D(); big.addPath(icon, new DOMMatrix([.0355, 0, 0, .0355, -.284, -.284]));
  P.rect('gold', -.5, -.5, 1, 1); P.line('dull', ring(.447), .034); for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2, p = new Path2D(); p.arc(Math.cos(a) * .447, Math.sin(a) * .447, .0135, 0, 7); P.fill('wire', p); }
  P.fill('gold', ring(.427)); P.fill('dull', ring(.408)); P.line('black', big, .012); P.fill('skin', big); return P.done(2.2, undefined, .3, 2);
}
function label(text) {
  const c = canvas(512, 96), g = c.getContext('2d'); g.font = '54px Bevan'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 14; g.fillStyle = '#ffe2ae'; g.fillText(text, 256, 66); g.fillText(text, 256, 66); return texture(c, { repeat: false });
}
// A rounded lip on both sides, and an edge cut with fine grooves
function blank() {
  const lip = s => { const pts = [[.462, .03], [.468, .046], [.482, .055], [.497, .051], [.505, .038]].map(p => V2(p[0], p[1])); const g = new THREE.LatheGeometry(pts.reverse(), 72); g.rotateX(s * Math.PI / 2); return g; };
  const n = 220, p = [], u = [], x = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = i % 2 ? .505 : .498; for (const z of [-.04, .04]) { p.push(Math.cos(a) * r, Math.sin(a) * r, z); u.push(a, z); } } for (let i = 0; i < n; i++) { const q = i * 2; x.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); const e = g.toNonIndexed(); e.computeVertexNormals(); return fuse([lip(1), lip(-1), e]);
}
// Up quickly, a little too far, and back
const over1 = k => { const q = k - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; }, FROM = [-.35, 1.25, -1.5];

export function buildLinks({ T, M, inside, touch, low }) {
  const root = new THREE.Group(); root.position.set(0, 0, -45.7); root.visible = false; inside.add(root);
  const metal = blank(), disc = new THREE.CircleGeometry(.47, 64);
  const all = [...document.querySelectorAll('#contact [data-icon]')].map((a, i) => {
    const g = new THREE.Group(), coin = new THREE.Group(); root.add(g); g.add(coin); coin.add(new THREE.Mesh(metal, M.gold));
    const m = face(new Path2D(document.querySelector(`#i-${a.dataset.icon} path`).getAttribute('d')), low ? 320 : 512); for (const s of [1, -1]) { const d = new THREE.Mesh(disc, m); d.position.z = s * .036; if (s < 0) d.rotation.y = Math.PI; coin.add(d); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffa83c, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.9); halo.position.z = -.25; g.add(halo);
    const name = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(a.getAttribute('aria-label')), transparent: true, depthWrite: false })); name.scale.set(1.3, .244, 1); name.position.set(0, -.72, .1); g.add(name);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(.58, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit); touch(hit, a.getAttribute('aria-label'), 'link').userData.i = i; hit.userData.of = [coin];
    return { a, g, coin, name, halo, hit, k: 0, grow: 1, age: 0, to: new THREE.Vector4() };
  });
  // Gold dust shaken loose on the way up. Each speck follows its coin's path a moment behind.
  const per = low ? 16 : 34, dust = new THREE.BufferGeometry(), sd = new Float32Array(all.length * per * 3).map(() => Math.random()), who = new Float32Array(all.length * per).map((_, i) => i / per | 0); dust.setAttribute('position', new THREE.BufferAttribute(sd, 3)); dust.setAttribute('who', new THREE.BufferAttribute(who, 1));
  const trail = new THREE.Points(dust, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { to: { value: all.map(L => L.to) }, age: { value: all.map(() => 0) }, z: { value: 0 } },
    vertexShader: `attribute float who;uniform vec4 to[${all.length}];uniform float age[${all.length}];varying float k;void main(){int i=int(who+.5);vec4 e=to[i];float T=age[i],late=position.x*.55,b=T-late,q=clamp(b/1.25,0.,1.),u=q-1.,o=1.+2.4*u*u*u+1.4*u*u,left=max(0.,T-b);
      vec3 f=vec3(${FROM.join()}),p=mix(f,e.xyz,vec3(q*q*(3.-2.*q),o,q*q*(3.-2.*q)));p.xy+=(position.yz-.5)*(.25+late*.9);p.y-=late*late*1.6;k=step(.02,b)*smoothstep(1.25+position.y*.9,.7,b)*(1.-position.x*.6);vec4 c=modelViewMatrix*vec4(p,1.);gl_Position=k>.001?projectionMatrix*c:vec4(9.,9.,9.,1.);gl_PointSize=clamp((9.+position.z*15.)/-c.z*1.6,1.5,8.);}`,
    fragmentShader: `varying float k;void main(){gl_FragColor=vec4(vec3(5.,2.6,.8)*smoothstep(.5,.05,length(gl_PointCoord-.5))*k,1.);${OUT}}` })); trail.frustumCulled = false; root.add(trail);
  return {
    all, root,
    // `lift` runs from 0, shut, to 1, open. `over` is what the pointer is on.
    frame(dt, time, lift, camera, over, calm) {
      root.visible = lift > .12; if (!root.visible) return;
      const tall = camera.aspect < 1, n = all.length; let busy = false;
      all.forEach((L, i) => {
        if (lift > .3 + i * .15) L.age += dt; else L.age = 0; if (calm && L.age) L.age = 9; L.k = Math.min(1, L.age / 1.25); trail.material.uniforms.age.value[i] = L.age; busy ||= L.age > 0 && L.age < 3;
        const k = L.k, slide = k * k * (3 - 2 * k), up = over1(k), rest = Math.min(1, Math.max(0, L.age - 1) / 1.2), bob = calm ? 0 : Math.sin(time * 1.3 + i * 1.1) * .045 * rest;
        L.to.set(tall ? (i % 2 - .5) * 1.42 : (i - (n - 1) / 2) * 1.42, tall ? 3.3 - (i >> 1) * 1.6 : 3.3 - Math.abs(i - (n - 1) / 2) * .1, tall ? .3 : Math.abs(i - (n - 1) / 2) * .12, 0);
        L.g.position.set(FROM[0] + (L.to.x - FROM[0]) * slide, FROM[1] + (L.to.y - FROM[1]) * up + bob, FROM[2] + (L.to.z - FROM[2]) * slide); const hot = over === L.hit.userData; L.grow += ((hot ? 1.13 : 1) - L.grow) * damp(10, dt); L.g.scale.setScalar(Math.max(.001, Math.min(1, k * 2.6) * L.grow * (tall ? .95 : 1)));
        // It comes up spinning like a tossed coin and turns ever slower until it faces you
        const spin = calm ? 0 : Math.exp(-L.age * 1.9) * 15 * (i % 2 ? 1 : -1); L.coin.rotation.set(-.04 + (calm ? 0 : Math.sin(L.age * 5) * .22 * Math.exp(-L.age * 1.6)), spin + (calm ? 0 : Math.sin(time * .8 + i) * .16 * rest), 0);
        L.halo.material.opacity = (hot ? .75 : .4) * k; L.name.visible = tall; L.name.material.opacity = Math.max(0, k * 2 - 1); // on a computer the pointer shows the name
      }); trail.visible = busy && !calm;
    },
  };
}
