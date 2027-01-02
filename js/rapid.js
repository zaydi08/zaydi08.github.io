// Rapid's room. You type on a stone keyboard, and the answer is cut behind a stone shutter before you press send.
// This is a small copy of Rapid's idea: wait until the question sounds finished, answer it out of sight, and keep that
// answer only if the meaning is still the same at the end. The real app uses a trained model and Gemma 4. This uses
// a few plain rules and a handful of answers, all taken from elsewhere on this site.
import * as THREE from '../lib/three.module.min.js';
import { canvas, texture, mural, glyph, INK } from './textures.js';
import { bevel, put, weld, moulding, patch } from './shapes.js';
import { damp } from './effects.js';

const X = 51.3, NORTH = -50.7, WIDE = 6.6, ASK = { y: 4.42, h: 1.25 }, ANSWER = { y: 2.3, h: 2.1 }; // the two slabs on the far wall
const DARK = '#0c131b', CREAM = '#f6e2b4', ICE = '#9fc3cf', TEAL = '#5ff0dc', GOLD = '#ffcf6a';
const THINK = 1.2, PACE = 42, QUIET = .28, SURE = .7; // s before the first word, letters a second, s without a key before it looks, how finished a question has to sound
const clean = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9+*/.' -]/g, ' ').replace(/\.(?!\d)/g, ' ').trim().split(/\s+/).filter(Boolean);

// ---------- The rules ----------
const POLITE = new Set('please pls kindly thanks thank you hi hey hello ok okay just so um well'.split(' '));
const DANGLING = new Set('a an the of to in on at is are was does do did has have can could would will what which who whose where when why how and or but not with for from about my your his their tell me times plus minus'.split(' '));
// What a question comes down to. Two questions with the same meaning share an answer; a new number, a new name or a "not" makes a new one.
export const meaning = s => clean(s).filter(w => !POLITE.has(w)).join(' ');
// How finished a question sounds, from 0 to 1
export function finished(s) {
  const w = clean(s), last = w.at(-1); if (!w.length) return 0; if (/[?!.]\s*$/.test(s)) return .96; if (/,\s*$/.test(s) || DANGLING.has(last)) return .12;
  return Math.min(.86, .3 + w.length * .14);
}
const KNOWN = [
  [/\brapid\b/, 'Rapid is an AI chat that starts answering before you press send. You are using a small copy of it right now.'],
  [/\b(wiki\w*|news)\b/, 'WikiPulse spots breaking news from Wikipedia edits as they happen.'],
  [/\b(flyover|planes?|recording)\b/, 'Flyover is a Mac app that works out where a recording was made from the planes in its background.'],
  [/\b(physics|engine|collisions?)\b/, 'The physics engine is a real-time 3D rigid-body engine, written from scratch in C++23.'],
  [/\b(built?|builds|building|projects?|made|makes?)\b/, 'Four projects are buried in here: a physics engine, WikiPulse, Flyover and Rapid.'],
  [/\b(speaks?|spoken)\b/, 'Zayd speaks English, Arabic and Spanish.'],
  [/\b(languages?|codes?|program\w*|c\+\+)\b/, 'Zayd’s favorite programming language is C++.'],
  [/\b(stud(y|ies|ying)|school|college|university|major|uiuc|illinois|degree)\b/, 'Zayd studies Computer Science at the University of Illinois Urbana-Champaign, with minors in Math and Physics.'],
  [/\b(born|from|cairo|egypt)\b/, 'Zayd was born in Cairo, Egypt.'],
  [/\b(works?|worked|jobs?|intern\w*|experience|freelance)\b/, 'Zayd has freelanced as Stray Studios, interned at Pulsar Microelectronics, and is a teaching assistant for CS 128.'],
  [/\b(contact|email|mail|hire|reach|linkedin)\b/, 'Write to zaydmi2@illinois.edu, or open the sarcophagus in the burial chamber.'],
  [/\b(music|artist|albums?|songs?|kanye|listens?)\b/, 'Zayd’s favorite artist is Kanye West. Eight favorite albums are in the treasury.'],
  [/\b(soccer|football|salah|sports?|basketball)\b/, 'Zayd has played soccer since age 3. The idol is Mohamed Salah.'],
  [/\b(books?|reads?|reading|potter)\b/, 'Zayd’s books are in the treasury. Harry Potter is one of them, and the house is Ravenclaw.'],
  [/\b(math|maths|usamo|aime|olympiad)\b/, 'Zayd is a USAMO qualifier and bronze medalist, and qualified for the AIME three times.'],
  [/\bcats?\b/, 'The cat is not taking questions.'],
  [/\b(zayd|he|they)\b/, 'Zayd is a CS student at UIUC with side interests in math and physics.'],
];
export function answer(s) {
  const q = meaning(s), N = '(?<![\\d.])(\\d{1,6}(?:\\.\\d{1,4})?)', E = '(\\d{1,6}(?:\\.\\d{1,4})?)(?![\\d.])', sum = q.replace(/(\d)\s*[x*]\s*(?=\d)/g, '$1 times ').match(RegExp(`${N} (times|plus|minus) ${E}`)) || q.match(RegExp(`${N}\\s*([+-])\\s*${E}`));
  if (sum) { const a = +sum[1], b = +sum[3], [sign, v] = { times: ['×', a * b], plus: ['+', a + b], minus: ['−', a - b] }[{ '+': 'plus', '-': 'minus' }[sum[2]] || sum[2]]; return `${a} ${sign} ${b} = ${v.toLocaleString('en-US', { maximumFractionDigits: 8 }).replace('-', '−')}`; }
  if (/\b(not|never|no)\b|n't\b/.test(q)) return /\b(built?|projects?|made?)\b/.test(q) ? 'Plenty. A real pyramid, for one.' : 'This oracle only knows what is so, not what isn’t.';
  return KNOWN.find(([r]) => r.test(q))?.[1] || 'This oracle only knows about Zayd, and some arithmetic.';
}

// What the keyboard types by itself. `twist` changes the meaning.
const ASKS = [
  { q: 'What has Zayd built', please: 'What has Zayd built, please?', twist: ['Add “not”', 'What has Zayd not built?'] },
  { q: 'What is 48 times 12', please: 'What is 48 times 12, please?', twist: ['Change a number', 'What is 48 times 13?'] },
  { q: 'What is WikiPulse', please: 'What is WikiPulse, please?', twist: ['Change the name', 'What is Flyover?'] },
];

// ---------- Pictures ----------
const sheet = (w, h) => { const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = DARK; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; return [c, g]; };
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function wrap(g, text, max) { const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (g.measureText(t).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = t; } return out; }

// Its picture in the project hall: a question still being typed, and the answer already there behind it
export function rapidPoster() {
  const [c, g] = sheet(1200, 800);
  g.fillStyle = '#1d3a63'; round(g, 250, 90, 880, 190, 44); g.fill(); g.fillStyle = CREAM; g.font = '76px Bevan'; g.fillText('What has Zayd bu', 300, 188); const x = 312 + g.measureText('What has Zayd bu').width; g.fillStyle = GOLD; g.fillRect(x, 140, 8, 92);
  g.setLineDash([20, 15]); g.lineWidth = 6; g.strokeStyle = TEAL; g.fillStyle = '#0f2f35'; round(g, 70, 350, 880, 330, 44); g.fill(); g.stroke(); g.setLineDash([]);
  g.fillStyle = TEAL; g.font = '60px Bevan'; g.fillText('Already answering', 125, 430); g.fillStyle = '#5ff0dc55'; [[690, 510], [740, 565], [470, 620]].forEach(([w, y]) => { round(g, 125, y - 13, w, 26, 13); g.fill(); });
  g.save(); g.translate(1040, 540); g.rotate(-.06); g.drawImage(glyph('𓃹', GOLD, DARK, 512), -95, -110, 200, 220); g.restore();
  return texture(c, { repeat: false });
}
const race = () => mural(1500, 780, (g, w) => {
  g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '66px Bevan'; g.fillText('First words after a long paste', w / 2, 145);
  const k = 1000 / 5.17; [['Without', 5.17, INK.red, '𓆉', 270], ['Rapid', .26, INK.teal, '𓃹', 460]].forEach(([name, s, ink, sign, y]) => {
    g.drawImage(glyph(sign, ink, INK.dark, 512), 85, y - 42, 150, 150); g.textAlign = 'left'; g.fillStyle = INK.dark; g.font = '46px Bevan'; g.fillText(name, 270, y + 8);
    g.fillStyle = ink; g.fillRect(270, y + 32, s * k, 62); g.fillStyle = s > 1 ? INK.cream : INK.dark; g.font = '50px Bevan'; g.textAlign = s > 1 ? 'right' : 'left'; g.fillText(`${s} s`, 270 + s * k + (s > 1 ? -22 : 22), y + 81); });
  g.textAlign = 'center'; g.fillStyle = INK.dark; g.font = '600 46px Zilla'; g.fillText('20× faster. Measured on a laptop, with a 2,490-token paste.', w / 2, 672);
}, .1);
const rule = () => mural(1500, 780, (g, w) => {
  g.fillStyle = INK.dark; g.textAlign = 'center'; g.font = '66px Bevan'; g.fillText('You changed the question', w / 2, 145);
  [['It keeps the answer', INK.teal, ['“please”'], 400, '𓋹'], ['It starts again', INK.red, ['a new number', 'a new name', '“not”'], 1100, '𓂻']].forEach(([head, ink, list, x, sign]) => {
    g.fillStyle = ink; g.font = '50px Bevan'; g.fillText(head, x, 265); g.fillStyle = INK.dark; g.font = '600 54px Zilla'; list.forEach((t, i) => g.fillText(t, x, 360 + i * 68)); g.drawImage(glyph(sign, ink, INK.dark, 512), x - 80, list.length > 1 ? 535 : 440, 160, 160); });
  g.fillStyle = INK.dark; g.fillRect(w / 2 - 3, 220, 6, 460);
}, .1);

// ---------- The room ----------
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL?', 'ZXCVBNM123'], LIST = KEYS.flatMap((r, j) => [...r].map((ch, i) => ({ ch, x: (i - 4.5) * .37, z: (j - 1) * .37 })));
export function buildRapid({ M, far, mesh, box, decal, touch, torch, cat }) {
  const g = new THREE.Group(); far.add(g); const lit = (map, k = .85) => ({ transparent: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k });
  // The question, in a gold frame, and under it the answer in a frame of stone that the shutter runs in
  const ask = canvas(1320, 250), askMap = texture(ask, { repeat: false }), reply = canvas(1320, 420), replyMap = texture(reply, { repeat: false }), front = canvas(1320, 420), frontMap = texture(front, { repeat: false });
  const frame = mesh(moulding(WIDE, ASK.h), M.gold, X, ASK.y, NORTH + .01, far); const slab = touch(decal(askMap, WIDE, ASK.h, X, ASK.y, NORTH + .03, 'n', far, lit(askMap)), 'Ask something', 'oracle'); slab.userData.of = [frame];
  decal(replyMap, WIDE, ANSWER.h, X, ANSWER.y, NORTH + .03, 'n', far, lit(replyMap));
  for (const s of [-1, 1]) { box(.3, 3.38, .46, M.stone, X + s * (WIDE / 2 + .15), 1.69, NORTH + .23, far); box(.38, .2, .54, M.stone, X + s * (WIDE / 2 + .15), .1, NORTH + .26, far); } box(WIDE + .9, .22, .5, M.stone, X, 3.46, NORTH + .25, far); box(WIDE, .07, .5, M.stone, X, .035, NORTH + .26, far);
  const shutter = new THREE.Group(); shutter.position.set(X, ANSWER.y, NORTH + .2); far.add(shutter); const stone = mesh(bevel(WIDE - .04, ANSWER.h, .16, .02), M.stone, 0, 0, 0, shutter);
  const words = touch(decal(frontMap, WIDE - .5, (WIDE - .5) * 420 / 1320, 0, 0, .085, 0, shutter, { emissive: 0xffffff, emissiveMap: frontMap, emissiveIntensity: .7 }), 'Ask something', 'oracle'); words.userData.of = [stone];
  // Light from the work going on behind it, leaking round the edges
  const leak = new THREE.Mesh(new THREE.PlaneGeometry(WIDE + 1.1, ANSWER.h + 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, tint: { value: new THREE.Color(TEAL) } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float k;uniform vec3 tint;varying vec2 p;void main(){vec2 d=abs(p)-vec2(${(WIDE / 2 - .03).toFixed(3)},${(ANSWER.h / 2 - .02).toFixed(3)});float o=length(max(d,0.))+min(max(d.x,d.y),0.);gl_FragColor=vec4(tint*k*(exp(-abs(o)*26.)*.9+exp(-abs(o)*7.)*.16)*smoothstep(.55,.3,o),1.);}` })); leak.position.set(X, ANSWER.y, NORTH + .31); far.add(leak);

  // The keyboard, tipped toward whoever is standing there
  const board = new THREE.Group(); board.position.set(X, .84, -48.5); board.rotation.x = .5; far.add(board);
  mesh(weld([put(bevel(4.1, .5, 1.3, .03), 0, .25, 0), put(bevel(4.3, .12, 1.5, .03), 0, .06, 0), put(bevel(3.9, .5, .7, .03), 0, .62, -.28)]), M.stone, X, 0, -48.5, far);
  const base = mesh(weld([put(bevel(4.3, .2, 1.95, .04), 0, .02, .12), put(bevel(4.5, .08, 2.15, .03), 0, -.1, .12)]), M.stone, 0, 0, 0, board); mesh(weld([put(bevel(4.1, .03, .03, .008), 0, .125, -.76), put(bevel(4.1, .03, .03, .008), 0, .125, 1.0)]), M.gold, 0, 0, 0, board);
  const keys = new THREE.InstancedMesh(bevel(.33, .13, .33, .03), M.lapis, LIST.length + 1); keys.castShadow = keys.receiveShadow = true; board.add(keys);
  const faces = canvas(1280, 384), f = faces.getContext('2d'); f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillStyle = CREAM; f.font = '78px Bevan'; LIST.forEach((k, i) => f.fillText(k.ch, i % 10 * 128 + 64, (i / 10 | 0) * 128 + 68));
  const top = new THREE.PlaneGeometry(.27, .27).rotateX(-Math.PI / 2); top.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(LIST.flatMap((_, i) => [i % 10, 2 - (i / 10 | 0)])), 2)); const faceMap = texture(faces, { repeat: false });
  const letters = new THREE.InstancedMesh(top, patch(new THREE.MeshStandardMaterial({ map: faceMap, emissive: 0xffffff, emissiveMap: faceMap, emissiveIntensity: .4, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3 }), 'keys', {}, { vhead: 'attribute vec2 cell;\n', vert: 'vMapUv=vEmissiveMapUv=(uv+cell)/vec2(10.,3.);' }), LIST.length); letters.receiveShadow = true; board.add(letters); keys.frustumCulled = letters.frustumCulled = false;
  const enter = mesh(bevel(1.05, .13, .3, .03), M.red, 1.3, .17, .78, board);
  const hit = touch(mesh(new THREE.BoxGeometry(4.3, .5, 1.95), new THREE.MeshBasicMaterial({ visible: false }), 0, .15, .12, board), 'Ask something', 'oracle'); hit.castShadow = false; hit.userData.of = [base];
  const kit = cat(.72); kit.position.set(X - 2.75, 0, -47.9); kit.rotation.y = .45; far.add(kit);

  touch(decal(race(), 5.4, 2.81, 45.63, 2.95, -47.8, 'w', far), 'Read about Rapid', 'rapid'); touch(decal(rule(), 5.4, 2.81, 56.97, 2.95, -47.8, 'e', far), 'Read about Rapid', 'rapid');
  for (const [x, s] of [[45.6, 'w'], [57, 'e']]) torch(x, 3, -42.2, s, 1, far); for (const s of [-1, 1]) torch(X + s * 4.6, 3.1, NORTH, 'n', .8, far);
  return { cats: [kit], moving: [shutter, board], ask, askMap, reply, replyMap, front, frontMap, shutter, words, leak, keys, letters, enter, zones: [slab, words, hit] };
}

// ---------- Running it ----------
export function startRapid({ W, sound, calm, update }) {
  const F = W.rapid; let text = '', quiet = 0, judged = true, score = 0, draft = null, sent = null, note = '', plan = null, n = -1, caret = 0, gap = 0, open = 0, glow = 0, kick = 0, last = '', drawn = ['', '', ''], live = false, paper = null, blink = 0;
  const begin = () => { draft = { key: meaning(text), words: answer(text), t: 0 }; };
  const written = () => draft ? Math.max(0, Math.min(draft.words.length, Math.floor((draft.t - THINK) * PACE))) : 0, ready = () => !!draft && written() === draft.words.length;

  // Someone typed. Nothing is decided until they pause for a moment.
  function write(t) { if (sent) { sent = null; draft = null; } text = t; quiet = 0; judged = false; note = ''; }
  function judge() {
    judged = true; score = finished(text); const key = meaning(text);
    if (draft && draft.key === key) { if (draft.seen !== text && draft.seen) note = 'kept'; draft.seen = text; return; }
    if (draft) { draft = null; note = 'changed'; kick = 1; sound.thud(.5); }
    if (key && score >= SURE) { begin(); draft.seen = text; }
  }
  function send() {
    if (sent || !meaning(text)) return; if (plan) { text = plan.to.at(-1); plan = null; } judge(); const lead = draft ? draft.t : 0; if (!draft) begin();
    sent = { lead }; sound.grind(.7); F.enter.position.y = .11; tell();
  }
  function type(...to) { plan = { to, i: 0, hold: 0 }; if (sent || !text) write(''); if (calm) { text = to.at(-1); write(text); judge(); plan = null; } tell(); }
  const ask = () => { n = (n + 1) % ASKS.length; sent = draft = null; text = ''; note = ''; caret = 0; type(ASKS[n].q, ASKS[n].q + '?'); };
  const again = k => { const A = ASKS[n]; type(k === 'please' ? A.please : A.twist[1]); };
  // One letter closer to the sentence it is typing, changing only the part that differs
  function step() {
    const to = plan.to[plan.i]; if (text === to) { if (++plan.i >= plan.to.length) { plan = null; tell(); } else plan.hold = THINK * .5; return; }
    let p = 0, s = 0; const m = Math.min(text.length, to.length); while (p < m && text[p] === to[p]) p++; while (s < m - p && text.at(-1 - s) === to.at(-1 - s)) s++;
    if (text.length - p - s > 0) { caret = text.length - s - 1; write(text.slice(0, caret) + text.slice(caret + 1)); } else { write(text.slice(0, p) + to[p] + text.slice(p)); caret = p + 1; press(to[p]); }
  }
  const down = new Float32Array(LIST.length + 1), o = new THREE.Object3D(); let moved = true;
  function press(ch) { const i = ch === ' ' ? LIST.length : LIST.findIndex(k => k.ch === ch.toUpperCase()); if (i >= 0) { down[i] = 1; moved = true; } sound.drop?.(190 + Math.random() * 40); }

  const state = () => sent ? (written() ? 'sent' : 'late') : plan ? 'typing' : !text ? 'idle' : ready() ? 'ready' : draft ? 'drafting' : judged ? 'waiting' : 'typing';
  function line() {
    const s = state(), kept = note === 'kept' ? 'Same meaning, so it kept the answer. ' : note === 'changed' ? 'The meaning changed, so it threw that answer away. ' : '';
    return s === 'idle' ? 'Ask something. The answer starts before you press send.' : sent ? sent.lead > .05 ? `Sent. The answer had a ${sent.lead.toFixed(1)} second head start.` : 'Sent before it had started, so this one begins from nothing.'
      : s === 'ready' ? kept + 'The answer is ready behind the stone.' : s === 'drafting' ? (kept || 'That sounds finished. ') + 'It is answering behind the stone.' : s === 'waiting' ? kept + 'That doesn’t sound finished, so it waits.' : 'It is listening while you type.';
  }
  function tell() { const key = state() + note + !!sent + n; if (key === last) return; last = key; const label = primary()[0]; for (const z of F.zones) z.userData.label = label; update(); }
  const primary = () => !text && !plan || sent ? [n < 0 ? 'Ask something' : 'Ask another', ask] : ['Press send', send];

  // ---------- Drawing ----------
  function paint() {
    const w = written(), s = state(), done = draft ? Math.min(1, draft.t / (THINK + draft.words.length / PACE)) : 0, on = blink % 1 < .55 && !sent && text, now = [[text, caret, on, judged && score].join('\n'), sent ? [s, w, draft.words].join('\n') : drawn[1], sent ? drawn[2] : [s, note, Math.round(done * 60)].join('\n')], fresh = now.map((k, i) => k !== drawn[i]); drawn = now; // each slab is only drawn again when what it says has changed
    if (fresh[0]) { const g = F.ask.getContext('2d'); g.fillStyle = DARK; g.fillRect(0, 0, 1320, 250); g.textBaseline = 'middle'; g.textAlign = 'left';
      let size = 84; do { size -= 4; g.font = `${size}px Bevan`; } while (size > 30 && g.measureText(text).width > 1200); g.fillStyle = text ? CREAM : '#8d9ba3'; g.fillText(text || 'Type a question', 50, 98, 1220); if (on) { g.fillStyle = GOLD; g.fillRect(52 + Math.min(1220, g.measureText(text.slice(0, plan ? caret : undefined)).width), 54, 6, 84); }
      const k = text ? judged ? score : Math.min(score, .3) : 0; g.fillStyle = ICE; g.font = '600 36px Zilla'; g.fillText('Sounds finished?', 50, 200); g.fillStyle = '#21323d'; round(g, 330, 186, 940, 28, 14); g.fill(); if (k) { g.fillStyle = k >= SURE ? TEAL : GOLD; round(g, 330, 186, 940 * k, 28, 14); g.fill(); } g.fillStyle = CREAM; g.fillRect(330 + 940 * SURE, 176, 5, 48); F.askMap.needsUpdate = true; }
    if (fresh[1]) { const g = F.reply.getContext('2d'); g.fillStyle = DARK; g.fillRect(0, 0, 1320, 420); g.textBaseline = 'middle'; g.textAlign = 'left'; { let size = 80, rows; do { size -= 4; g.font = `${size}px Bevan`; rows = wrap(g, draft.words, 1200); } while (rows.length * size * 1.3 > 360); g.fillStyle = CREAM; let left = w; rows.forEach((r, i) => { if (left > 0) g.fillText(r.slice(0, left), 60, 210 + (i - (rows.length - 1) / 2) * size * 1.3); left -= r.length + 1; }); } F.replyMap.needsUpdate = true; }
    if (fresh[2]) { const g = F.front.getContext('2d'), [a, b] = { idle: ['The answer comes up here', 'A small copy of Rapid, with a few answers of its own'], typing: ['Listening', 'It waits for a whole question'], waiting: ['Not finished yet', 'So nothing has started'], drafting: [note === 'changed' ? 'Starting again' : note === 'kept' ? 'Still good' : 'Answering', 'Out of sight, before you press send'], ready: ['The answer is ready', 'It shows when you press send'] }[s];
      g.clearRect(0, 0, 1320, 420); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, font] of [[a, 140, '88px Bevan'], [b, 250, '600 50px Zilla']]) { g.font = font; g.fillStyle = '#1b0f07'; g.fillText(t, 660, y, 1240); g.fillStyle = '#ffe9bd'; g.fillText(t, 657, y - 4, 1240); }
      if (draft) { g.fillStyle = '#1b0f07'; round(g, 260, 322, 800, 34, 17); g.fill(); g.fillStyle = note === 'changed' && done < 1 ? GOLD : TEAL; round(g, 265, 327, Math.max(24, 790 * done), 24, 12); g.fill(); } F.frontMap.needsUpdate = true; }
  }

  // ---------- Your own question ----------
  function card() {
    const d = document.createElement('div'); d.className = 'write rapid';
    d.innerHTML = '<article><h2>Ask the oracle</h2><p>Ask about Zayd, or try a sum like 48 times 12. Then stop for a moment before you press send.</p><form><label for="rq"><b>Your question</b></label><input id="rq" maxlength="80" autocomplete="off" enterkeyhint="send"><button class="main">Send</button></form><p class="now" role="status"></p><p class="said" aria-live="polite"></p><p class="fine">This is a small copy of the idea. It uses simple rules and a few answers of its own. Rapid itself uses a trained model and Gemma 4, on a laptop.</p></article>';
    plan = null; sent = draft = null; text = note = ''; n = -1; tell(); const i = d.querySelector('input'); paper = { d, now: d.querySelector('.now'), said: d.querySelector('.said') };
    i.oninput = e => { write(i.value); caret = i.value.length; if (e.data) press(e.data.at(-1)); }; d.querySelector('form').onsubmit = e => { e.preventDefault(); if (sent) return; send(); }; setTimeout(() => i.focus(), 60); return d;
  }

  // Keys and letters go where `down` says
  function place() { for (let i = 0; i <= LIST.length; i++) { const k = LIST[i]; o.position.set(k ? k.x : -.35, .17 - down[i] * .065, k ? k.z - .08 : .78); o.scale.set(k ? 1 : 5.4, 1, k ? 1 : .9); o.updateMatrix(); F.keys.setMatrixAt(i, o.matrix); if (k) { o.position.y += .0665; o.updateMatrix(); F.letters.setMatrixAt(i, o.matrix); } } F.keys.instanceMatrix.needsUpdate = F.letters.instanceMatrix.needsUpdate = true; }
  place(); paint();
  return {
    ask, again, send, card, act() { primary()[1](); }, get text() { return line(); }, get asks() { return ASKS[n]; }, get primary() { return primary()[0]; }, get state() { return { text, phase: state(), note, score, draft, sent, open, typing: !!plan }; },
    active(v) { live = v; if (!v && plan) { text = plan.to.at(-1); plan = null; judged = false; } for (const z of F.zones) z.userData.label = v ? primary()[0] : 'Walk in'; },
    frame(dt) {
      blink = calm ? 0 : blink + dt; if (plan && live) { if (plan.hold > 0) plan.hold -= dt; else if ((gap -= dt) <= 0) { gap = .045 + Math.random() * .04; step(); } }
      if (draft) draft.t += dt; if (!sent && !judged && (quiet += dt) > QUIET) judge(); tell(); paint();
      if (paper) { if (!paper.d.isConnected) paper = null; else { const a = text ? line() : '', b = sent ? draft.words.slice(0, written()) : ''; if (paper.now.textContent !== a) paper.now.textContent = a; if (paper.said.textContent !== b) paper.said.textContent = b; } }
      // The shutter drops as soon as there is something to read
      const want = sent && written() ? 1 : 0, was = open; open = calm ? want : Math.abs(want - open) < .002 ? want : open + (want - open) * damp(want ? 9 : 5, dt); if (was < .97 && open >= .97) sound.thud(.9); kick *= Math.exp(-5 * dt);
      F.shutter.position.y = ANSWER.y - open * ANSWER.h; F.words.material.opacity = Math.max(0, 1 - open * 1.6); F.shutter.position.x = X + (calm ? 0 : Math.sin(blink * 70) * kick * .014);
      glow += ((draft && !sent ? ready() ? 1 : .55 + (calm ? 0 : Math.sin(blink * 7) * .2) : 0) - glow) * (calm ? 1 : damp(5, dt)); F.leak.material.uniforms.k.value = glow; F.leak.material.uniforms.tint.value.set(note === 'changed' && !ready() ? GOLD : TEAL); F.leak.visible = glow > .01;
      F.enter.position.y += (.17 - F.enter.position.y) * damp(9, dt); if (moved) { moved = false; for (let i = 0; i < down.length; i++) if (down[i]) { down[i] = down[i] < .01 ? 0 : down[i] * Math.exp(-11 * dt); moved = true; } place(); }
    },
  };
}
