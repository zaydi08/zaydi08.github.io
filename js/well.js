// WikiPulse's room. Lights rise from the well, one per Wikipedia edit. Where the site is allowed to
// reach Wikimedia the edits are live. Otherwise it replays edits recorded by WikiPulse.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, INK } from './textures.js';
import { calm } from './shapes.js';
import { damp } from './effects.js';

const LIVE = 'https://stream.wikimedia.org/v2/stream/recentchange';

export function startWell({ scene, W, small, say, sound }) {
  const N = 90, motes = [], label = [], C = W.well, on = { v: false };
  // Each light is a bright seed in a soft halo, with a tail that wavers as it climbs. One quad each, all in one call.
  const pts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 2.6).translate(0, -.8, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 p;varying vec3 c;varying float s;void main(){p=position.xy*2.;c=instanceColor;s=float(gl_InstanceID);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec2 p;varying vec3 c;varying float s;void main(){float d=length(p),down=max(0.,-p.y);float x=p.x-sin(down*2.1-t*2.4+s)*.13*down*.5;
      float tail=exp(-x*x*(90.-down*14.))*smoothstep(4.1,.0,down)*step(p.y,0.)*.55;float beads=.6+.4*sin(down*9.+t*3.+s*2.);
      float halo=exp(-d*d*5.)*.34*smoothstep(1.,.7,d),seed=exp(-d*d*130.)*3.4;gl_FragColor=vec4(c*(halo+tail*beads)+mix(c,vec3(1.),.55)*seed,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), N);
  pts.frustumCulled = false; W.cell.well.add(pts); const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { motes.push({ life: 0 }); o.scale.setScalar(0); o.updateMatrix(); pts.setMatrixAt(i, o.matrix); pts.setColorAt(i, col.set(0xffffff)); }
  // Titles that float up with some of the lights
  for (let i = 0; i < (small ? 4 : 6); i++) {
    const c = canvas(1024, 128), t = texture(c, { repeat: false }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(4.4, .55, 1); s.visible = false; W.cell.well.add(s); label.push({ s, c, t, m: null });
  }
  let next = 0, used = 0;
  const TOP = 6.7, at = new THREE.Vector3(), fall = new THREE.Vector3(0, -1.1, 0);
  function emit(title, delta, bot, hot) {
    const m = motes[next]; next = (next + 1) % N; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2;
    Object.assign(m, { a, r, y: .5, life: 1, v: .55 + Math.random() * .35, size: (bot ? .4 : .7) + Math.min(.5, Math.log10(1 + Math.abs(delta)) * .13), hot, i: motes.indexOf(m) });
    pts.setColorAt(m.i, col.set(hot ? 0xff6a2c : bot ? 0x9a8462 : delta < 0 ? 0xffb03c : 0x45efd9)); pts.instanceColor.needsUpdate = true;
    if (!bot || hot) {
      const l = label.find(l => !l.m); if (l) {
        const g = l.c.getContext('2d'); g.clearRect(0, 0, 1024, 128); g.shadowBlur = 0; const fog = (w, y) => { const r = g.createLinearGradient(512 - w, 0, 512 + w, 0); r.addColorStop(0, '#02101400'); r.addColorStop(.22, `rgba(2,16,20,${y})`); r.addColorStop(.78, `rgba(2,16,20,${y})`); r.addColorStop(1, '#02101400'); g.fillStyle = r; }; g.font = '600 50px Zilla, sans-serif'; g.textAlign = 'center'; g.fillStyle = hot ? '#ffc9a0' : '#e9fff9'; g.shadowColor = '#000'; g.shadowBlur = 14;
        const t = title.length > 34 ? title.slice(0, 33) + '…' : title, line = `\u2068${t}\u2069  \u2066${delta > 0 ? '+' : ''}${delta}\u2069`, ink = g.fillStyle, wide = Math.min(510, g.measureText(line).width * .62 + 50); for (const [h, y] of [[84, .16], [70, .18], [58, .2]]) { fog(wide, y); g.fillRect(512 - wide, 64 - h / 2, wide * 2, h); } g.fillStyle = ink; g.fillText(line, 512, 80); g.fillText(line, 512, 80); l.t.needsUpdate = true; l.m = m; m.r = 1.2 + (used++ % 4) * .5; m.a = used * 2.1;
      }
    }
    if (on.v) W.ripple?.(C.x + Math.cos(m.a) * m.r, C.z + Math.sin(m.a) * m.r, bot ? .35 : hot ? 1 : .7);
    if (!bot && on.v) sound.drop(hot ? 330 : 520 + Math.min(500, Math.abs(delta)));
  }

  // The eye on the far wall opens when a crowd shows up
  const ec = canvas(1024, 640), et = texture(ec, { repeat: false }), eye = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 3.92), new THREE.MeshStandardMaterial({ map: et, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: .25, transparent: true, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4 }));
  eye.position.set(C.x, 3.85, -5.04); eye.rotation.y = Math.PI; W.cell.well.add(eye);
  const REST = .3; let lid = REST, speed = 0, want = REST, drawn = -1, shed = 0;
  // Fibres in the iris, drawn once
  const iris = (() => { const c = canvas(240), g = c.getContext('2d'); g.translate(120, 120); const r = g.createRadialGradient(0, 0, 14, 0, 0, 116); r.addColorStop(0, '#fff3c0'); r.addColorStop(.32, '#ff8a2e'); r.addColorStop(.75, '#c23a16'); r.addColorStop(1, '#3c0b06'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.fill();
    for (let i = 0; i < 150; i++) { const a = i / 150 * 6.2832 + Math.random() * .03, r0 = 44 + Math.random() * 18, r1 = 74 + Math.random() * 38; g.strokeStyle = i % 3 ? 'rgba(255,205,110,.3)' : 'rgba(70,10,4,.4)'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + .03) * r1, Math.sin(a + .03) * r1); g.stroke(); }
    const p = g.createRadialGradient(0, 0, 38, 0, 0, 56); p.addColorStop(0, '#120603'); p.addColorStop(.7, '#120603'); p.addColorStop(1, '#12060300'); g.fillStyle = p; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); return c; })();
  // Every stroke is laid like inlay: a shadow in the stone, the dark paste, then a lit upper edge
  function inlay(g, path, w, body, edge) {
    g.save(); g.translate(5, 9); g.globalAlpha = .5; g.strokeStyle = '#0a0402'; g.lineWidth = w + 7; g.beginPath(); path(); g.stroke(); g.restore();
    g.lineWidth = w + 7; g.strokeStyle = '#b8792c'; g.beginPath(); path(); g.stroke(); g.lineWidth = w; g.strokeStyle = body; g.beginPath(); path(); g.stroke();
    g.save(); g.beginPath(); g.translate(-1.5, -w * .24); g.globalAlpha = .55; g.lineWidth = w * .2; g.strokeStyle = edge; path(); g.stroke(); g.restore();
  }
  function drawEye(k) {
    const g = ec.getContext('2d'); g.clearRect(0, 0, 1024, 640); g.lineCap = g.lineJoin = 'round'; k = Math.max(0, k);
    const top = 270 - 150 * k, bot = 270 + 105 * k, shape = () => { g.moveTo(170, 285); g.quadraticCurveTo(480, top - 70 * k, 850, 270); g.quadraticCurveTo(520, bot + 70 * k, 170, 285); };
    inlay(g, () => { g.moveTo(420, 380); g.lineTo(400, 590); g.lineTo(330, 540); }, 32, '#2f1a0b', '#e9b066'); inlay(g, () => { g.moveTo(530, 385); g.quadraticCurveTo(620, 590, 830, 570); g.quadraticCurveTo(930, 545, 890, 470); g.quadraticCurveTo(840, 430, 815, 490); }, 32, '#2f1a0b', '#e9b066');
    const lift = (k - REST) * 34; inlay(g, () => { g.moveTo(150, 170 - lift * .4); g.quadraticCurveTo(480, 10 - lift, 880, 150 - lift * .5); }, 34, INK.blue, '#9cc4ff');
    // The white is hollowed: darkest in the corners and under the lid
    g.save(); g.beginPath(); shape(); g.clip(); const w = g.createRadialGradient(505, 285, 60, 505, 285, 350); w.addColorStop(0, '#fff6da'); w.addColorStop(.5, '#e9cf9c'); w.addColorStop(1, '#7c4f28'); g.fillStyle = w; g.fillRect(140, 60, 740, 420);
    g.drawImage(iris, 395, 158, 220, 220); g.fillStyle = '#fffbe8'; g.beginPath(); g.ellipse(474, 232, 17, 12, -.5, 0, 7); g.fill(); g.globalAlpha = .5; g.beginPath(); g.arc(540, 302, 7, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#1a0803'; for (const [y, a] of [[44, .12], [30, .16], [17, .22]]) { g.globalAlpha = a; g.lineWidth = y * 2 + 30; g.beginPath(); g.moveTo(170, 285); g.quadraticCurveTo(480, top - 70 * k, 850, 270); g.stroke(); } g.restore();
    inlay(g, () => { shape(); g.moveTo(850, 270); g.lineTo(975, 262); }, 32, '#2f1a0b', '#e9b066');
    et.needsUpdate = true;
  }

  let rec = null, clock = 0, idx = 0, live = null, heard = 0, story = null, timers = [];
  fetch('data.json').then(r => r.json()).then(d => { rec = d; }).catch(() => {});
  function connect() {
    if (live || !window.EventSource) return;
    try { live = new EventSource(LIVE); } catch { return; }
    live.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } if (d.namespace !== 0 || !['edit', 'new'].includes(d.type) || !/wiki$/.test(d.wiki) || /commons|wikidata|meta|species/.test(d.wiki)) return; heard = performance.now(); if (on.v && !story) emit(d.title, (d.length?.new || 0) - (d.length?.old || 0), d.bot); };
    live.onerror = () => { if (live.readyState === 2) live = 'refused'; };
  }
  function disconnect() { if (live?.close) { live.close(); live = null; } }

  // Replays a real burst and applies WikiPulse's rule: 5+ edits, 3+ people, nobody over half,
  // and a Poisson score (edits - expected) / sqrt(expected) of at least 4.
  function burst() {
    if (!rec || story) return; story = true; timers.forEach(clearTimeout); timers = [];
    const { title, edits } = rec.burst, win = edits.filter(e => e[0] > 1200 && e[0] < 1900), expected = .5; let fired = false;
    say(`Replaying real edits to “${title}” from 15 December 2026, sped up.`, 3000);
    win.forEach((e, i) => timers.push(setTimeout(() => {
      emit(title, e[1], false, true);
      const k = win.slice(0, i + 1), who = {}; k.forEach(x => { who[x[2]] = (who[x[2]] || 0) + 1; }); const people = Object.keys(who).length, z = (k.length - expected) / Math.sqrt(expected);
      const hit = k.length >= 5 && people >= 3 && Math.max(...Object.values(who)) <= k.length / 2 && z >= 4;
      if (hit && !fired) { fired = true; want = 1; sound.stone(1.4); }
      say(`${k.length} edit${k.length > 1 ? 's' : ''} from ${people} ${people > 1 ? 'people' : 'person'}. ${fired ? 'That is a crowd. The eye is open.' : 'Not a crowd yet.'}`, 6000);
    }, 1600 + i * 900)));
    timers.push(setTimeout(() => { story = null; want = REST; }, 1600 + win.length * 900 + 6500));
  }

  drawEye(REST);
  return {
    burst, get live() { return live; },
    active(v) { if (v === on.v) return; on.v = v; if (v) { connect(); for (let i = 0; i < 14; i++) if (rec) { const e = rec.edits[(idx + i) % rec.edits.length]; emit(e[2], e[3], e[4]); motes[(next + N - 1) % N].y = .8 + (i % 14) * .48; } } else { disconnect(); timers.forEach(clearTimeout); story = null; want = REST; } },
    frame(dt, camera, time) {
      const near = camera.position.x > 12 && camera.position.z > -32; pts.visible = near; if (!near) { label.forEach(l => { l.s.visible = false; l.m = null; }); return; }
      if (!story && rec && performance.now() - heard > 4000) { clock += dt; const last = rec.edits.at(-1)[0]; if (clock > last) { clock = 0; idx = 0; } while (idx < rec.edits.length && rec.edits[idx][0] < clock) { const e = rec.edits[idx++]; emit(e[2], e[3], e[4]); } }
      // The lid is stone: it strains, gives way, then rocks to a stop, and grit falls from it while it moves
      if (calm) lid = want; else for (let left = dt; left > 0; left -= 1 / 120) { const h = Math.min(left, 1 / 120), stuck = want > lid + .3 ? Math.min(1, .16 + Math.abs(speed) * 2.4) : 1; speed += ((want - lid) * 15 * stuck - speed * 4.6) * h; lid += speed * h; }
      shed += Math.abs(speed) * dt; if (want > REST && shed > .05) { shed = 0; W.puffs?.dust(at.set(C.x + (Math.random() - .5) * 3.4, 4.6, -5.2), 2, { spread: .3, wild: .25, size: .3, life: 1.5, v: fall }); }
      if (Math.abs(lid - drawn) > .004) { drawEye(lid); drawn = lid; } eye.material.emissiveIntensity = .3 + lid * .55 + Math.max(0, lid - .6) * Math.sin(time * 2.2) * .12; pts.material.uniforms.t.value = calm ? 0 : time; W.water.material.uniforms.heat.value = Math.max(0, lid - REST);
      for (let i = 0; i < N; i++) { const m = motes[i]; if (m.life <= 0) continue; m.y += m.v * dt * (.55 + Math.min(1, (m.y - .5) * .5) * .45); m.a += dt * .16; m.life = m.y > TOP ? 0 : 1; const f = Math.min(1, (m.y - .5) * 2.5, TOP - m.y); m.f = f;
        o.position.set(C.x + Math.cos(m.a) * m.r, m.y, C.z + Math.sin(m.a) * m.r); o.quaternion.copy(camera.quaternion); o.scale.setScalar(m.life ? m.size * Math.max(0, f) * 1.15 * (1 + Math.sin(time * 3 + i) * .12) : 0); o.updateMatrix(); pts.setMatrixAt(i, o.matrix); m.p = (m.p || new THREE.Vector3()).copy(o.position); }
      pts.instanceMatrix.needsUpdate = true;
      for (const l of label) { if (!l.m) continue; const m = l.m; if (m.life <= 0) { l.m = null; l.s.visible = false; continue; } l.s.visible = !!m.p; if (m.p) l.s.position.copy(m.p).y -= .32; l.s.material.opacity = Math.max(0, Math.min(1, m.f)); const grow = (small ? .7 : 1) * (.8 + .2 * Math.min(1, Math.max(0, m.f))); l.s.scale.set(4.4 * grow, .55 * grow, 1); }
    },
  };
}
