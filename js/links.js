// The contact links: gold medallions that rise out of the sarcophagus when it opens.
// Names, addresses and icons come from the links in the #contact article in index.html.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture } from './textures.js';

function face(icon) {
  const N = 640, c = canvas(N), g = c.getContext('2d'), o = N / 2, ring = (r, w, f) => { g.beginPath(); g.arc(o, o, r, 0, 7); g.lineWidth = w; g.strokeStyle = f; g.stroke(); };
  const gold = g.createLinearGradient(N * .2, 0, N * .8, N); [[0, '#ffe39a'], [.35, '#eeb443'], [.6, '#c17d1a'], [1, '#f2c662']].forEach(s => gold.addColorStop(...s));
  const night = g.createRadialGradient(o * .8, o * .6, 20, o, o, o); night.addColorStop(0, '#24406f'); night.addColorStop(1, '#0a1428');
  g.fillStyle = gold; g.fillRect(0, 0, N, N); g.fillStyle = night; g.beginPath(); g.arc(o, o, 276, 0, 7); g.fill(); ring(276, 5, '#5d3a0c'); ring(250, 4, gold);
  const s = 17.5; g.translate(o - 8 * s, o - 8 * s); g.scale(s, s); g.fillStyle = '#050b18'; g.save(); g.translate(.18, .28); g.fill(icon); g.restore(); g.fillStyle = gold; g.fill(icon);
  return texture(c, { repeat: false });
}
function label(text) {
  const c = canvas(512, 96), g = c.getContext('2d'); g.font = '54px Bevan'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 14; g.fillStyle = '#ffe2ae'; g.fillText(text, 256, 66); g.fillText(text, 256, 66); return texture(c, { repeat: false });
}

export function buildLinks({ T, M, inside, touch }) {
  const root = new THREE.Group(); root.position.set(0, 0, -45.7); root.visible = false; inside.add(root);
  const rim = new THREE.CylinderGeometry(.5, .5, .09, 72, 1, true), disc = new THREE.CircleGeometry(.5, 72), edge = new THREE.TorusGeometry(.5, .028, 10, 72);
  const all = [...document.querySelectorAll('#contact [data-icon]')].map((a, i) => {
    const map = face(new Path2D(document.querySelector(`#i-${a.dataset.icon} path`).getAttribute('d'))), g = new THREE.Group(), coin = new THREE.Group(); root.add(g); g.add(coin);
    const m = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3, metalness: .3, roughness: .42 });
    const side = new THREE.Mesh(rim, M.gold); side.rotation.x = Math.PI / 2; coin.add(side);
    for (const s of [1, -1]) { const d = new THREE.Mesh(disc, m), e = new THREE.Mesh(edge, M.gold); d.position.z = e.position.z = s * .045; if (s < 0) d.rotation.y = Math.PI; coin.add(d, e); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffa83c, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(2.1); halo.position.z = -.25; g.add(halo);
    const name = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(a.getAttribute('aria-label')), transparent: true, depthWrite: false })); name.scale.set(1.3, .244, 1); name.position.set(0, -.72, .1); g.add(name);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(.58, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit); touch(hit, a.getAttribute('aria-label'), 'link').userData.i = i;
    return { a, g, coin, name, halo, hit, k: 0, grow: 1 };
  });
  return {
    all, root,
    // `lift` runs from 0, shut, to 1, open. `over` is what the pointer is on.
    frame(dt, time, lift, camera, over, calm) {
      root.visible = lift > .12; if (!root.visible) return;
      const tall = camera.aspect < 1, n = all.length;
      all.forEach((L, i) => {
        const want = lift > .3 + i * .1 ? 1 : 0; L.k += (want - L.k) * (calm ? 1 : Math.min(1, dt * 2.4)); const k = L.k, bob = calm ? 0 : Math.sin(time * 1.3 + i * 1.1) * .045;
        const x = tall ? (i % 2 - .5) * 1.42 : (i - (n - 1) / 2) * 1.42, y = tall ? 3.3 - (i >> 1) * 1.6 : 3 - Math.abs(i - (n - 1) / 2) * .1;
        L.g.position.set(x * k, 1.3 + (y - 1.3) * k + bob, tall ? .3 : Math.abs(i - (n - 1) / 2) * .12); const hot = over === L.hit.userData; L.grow += ((hot ? 1.13 : 1) - L.grow) * Math.min(1, dt * 10); L.g.scale.setScalar(Math.max(.001, k * L.grow * (tall ? .95 : 1)));
        L.coin.rotation.y = (1 - k) * 9 + (calm ? 0 : Math.sin(time * .8 + i) * .16); L.coin.rotation.x = -.04; L.halo.material.opacity = (hot ? .85 : .42) * k; L.name.visible = tall; L.name.material.opacity = Math.max(0, k * 2 - 1); // on a computer the pointer shows the name
      });
    },
  };
}
