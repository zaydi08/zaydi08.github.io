// WikiPulse's room. Lights rise from the well, one per Wikipedia edit. Where the site is allowed to
// reach Wikimedia the edits are live. Otherwise it replays edits recorded by WikiPulse.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, INK } from './textures.js';

const LIVE = 'https://stream.wikimedia.org/v2/stream/recentchange';

export function startWell({ scene, W, small, say, sound }) {
  const N = 90, motes = [], label = [], C = W.well, on = { v: false };
  const pts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: W.T.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), N);
  pts.frustumCulled = false; W.inside.add(pts); const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { motes.push({ life: 0 }); o.scale.setScalar(0); o.updateMatrix(); pts.setMatrixAt(i, o.matrix); pts.setColorAt(i, col.set(0xffffff)); }
  // Titles that float up with some of the lights
  for (let i = 0; i < (small ? 4 : 6); i++) {
    const c = canvas(1024, 128), t = texture(c, { repeat: false }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(4.4, .55, 1); s.visible = false; W.inside.add(s); label.push({ s, c, t, m: null });
  }
  let next = 0, used = 0;
  const TOP = 6.7;
  function emit(title, delta, bot, hot) {
    const m = motes[next]; next = (next + 1) % N; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2;
    Object.assign(m, { a, r, y: .5, life: 1, v: .55 + Math.random() * .35, size: (bot ? .4 : .7) + Math.min(.5, Math.log10(1 + Math.abs(delta)) * .13), hot, i: motes.indexOf(m) });
    pts.setColorAt(m.i, col.set(hot ? 0xff6a2c : bot ? 0x9a8462 : delta < 0 ? 0xffb03c : 0x45efd9)); pts.instanceColor.needsUpdate = true;
    if (!bot || hot) {
      const l = label.find(l => !l.m); if (l) {
        const g = l.c.getContext('2d'); g.clearRect(0, 0, 1024, 128); g.font = '600 50px Zilla, sans-serif'; g.textAlign = 'center'; g.fillStyle = hot ? '#ffc9a0' : '#e9fff9'; g.shadowColor = '#000'; g.shadowBlur = 14;
        const t = title.length > 34 ? title.slice(0, 33) + '…' : title; g.fillText(`\u2068${t}\u2069  \u2066${delta > 0 ? '+' : ''}${delta}\u2069`, 512, 80); l.t.needsUpdate = true; l.m = m; m.r = 1.2 + (used++ % 4) * .5; m.a = used * 2.1;
      }
    }
    if (!bot && on.v) sound.drop(hot ? 330 : 520 + Math.min(500, Math.abs(delta)));
  }

  // The eye on the far wall opens when a crowd shows up
  const ec = canvas(1024, 640), et = texture(ec, { repeat: false }), eye = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 3.92), new THREE.MeshStandardMaterial({ map: et, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: .25, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }));
  eye.position.set(C.x, 3.85, -5.04); eye.rotation.y = Math.PI; W.inside.add(eye);
  const REST = .3; let lid = REST, want = REST, drawn = -1;
  function drawEye(k) {
    const g = ec.getContext('2d'); g.clearRect(0, 0, 1024, 640); g.lineCap = g.lineJoin = 'round';
    const top = 270 - 150 * k, bot = 270 + 105 * k, shape = () => { g.beginPath(); g.moveTo(170, 285); g.quadraticCurveTo(480, top - 70 * k, 850, 270); g.quadraticCurveTo(520, bot + 70 * k, 170, 285); };
    g.lineWidth = 46; g.strokeStyle = INK.dark; g.beginPath(); g.moveTo(150, 170); g.quadraticCurveTo(480, 10, 880, 150); g.stroke(); g.lineWidth = 26; g.strokeStyle = INK.blue; g.stroke();
    g.fillStyle = '#fff0c8'; shape(); g.fill(); g.save(); shape(); g.clip();
    const r = g.createRadialGradient(505, 268, 14, 505, 268, 100); r.addColorStop(0, '#fff3c0'); r.addColorStop(.3, '#ff7a2a'); r.addColorStop(1, '#8f1d10'); g.fillStyle = r; g.beginPath(); g.arc(505, 268, 98, 0, 7); g.fill(); g.fillStyle = '#160a05'; g.beginPath(); g.arc(505, 268, 42, 0, 7); g.fill(); g.restore();
    g.lineWidth = 34; g.strokeStyle = INK.dark; shape(); g.stroke();
    g.beginPath(); g.moveTo(850, 270); g.lineTo(975, 262); g.stroke(); g.beginPath(); g.moveTo(420, 380); g.lineTo(400, 590); g.lineTo(330, 540); g.stroke();
    g.beginPath(); g.moveTo(530, 385); g.quadraticCurveTo(620, 590, 830, 570); g.quadraticCurveTo(930, 545, 890, 470); g.quadraticCurveTo(840, 430, 815, 490); g.stroke();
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
      lid += (want - lid) * Math.min(1, dt * 3); if (Math.abs(lid - drawn) > .004) { drawEye(lid); drawn = lid; } eye.material.emissiveIntensity = .35 + lid * .6; W.water.material.uniforms.heat.value = Math.max(0, lid - REST);
      for (let i = 0; i < N; i++) { const m = motes[i]; if (m.life <= 0) continue; m.y += m.v * dt; m.a += dt * .16; m.life = m.y > TOP ? 0 : 1; const f = Math.min(1, (m.y - .5) * 2.5, TOP - m.y); m.f = f;
        o.position.set(C.x + Math.cos(m.a) * m.r, m.y, C.z + Math.sin(m.a) * m.r); o.quaternion.copy(camera.quaternion); o.scale.setScalar(m.life ? m.size * Math.max(0, f) * (1 + Math.sin(time * 3 + i) * .12) : 0); o.updateMatrix(); pts.setMatrixAt(i, o.matrix); m.p = (m.p || new THREE.Vector3()).copy(o.position); }
      pts.instanceMatrix.needsUpdate = true;
      for (const l of label) { if (!l.m) continue; const m = l.m; if (m.life <= 0) { l.m = null; l.s.visible = false; continue; } l.s.visible = !!m.p; if (m.p) l.s.position.copy(m.p).y -= .32; l.s.material.opacity = Math.max(0, Math.min(1, m.f)); }
    },
  };
}
