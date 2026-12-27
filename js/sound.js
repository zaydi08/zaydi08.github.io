// All sound is synthesised. It stays off until someone turns it on. The music is composed by native/heist.py.
const MUSIC = .5, LOOP = 88.888889, LEAD = .5; // loudness; seconds in one loop; seconds of lead-in before it, both set by native/heist.py
let ac, master, music, hiss, air, gust = 0, on = false, dipped = 0;
// Brings the music, and the rumble of the tomb under it, in or out: low while a plane goes by, otherwise full
function level(speed) {
  if (!music) return; const t = ac.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(t < dipped ? MUSIC * .3 : MUSIC, t, speed);
}
async function startMusic() {
  try {
    const r = await fetch('audio/heist.mp3'); if (!r.ok) throw Error(r.status);
    const s = ac.createBufferSource(); s.buffer = await ac.decodeAudioData(await r.arrayBuffer());
    s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + LOOP; s.connect(music); s.start(0, LEAD);
  } catch (e) { console.warn('Music unavailable', e); }
}
// Nothing plays in a tab nobody is looking at
document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
function noise(dur, freq, gain, when = 0, q = 1) {
  const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(master); s.start(ac.currentTime + when);
}
function tone(f, dur, gain, when = 0, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
// Plays part of one long stretch of noise through a filter. `shape` and `sweep` are its loudness and pitch over `dur` seconds.
function rush(dur, type, sweep, q, shape, when = 0) {
  if (!hiss) { const n = ac.sampleRate * 3, d = (hiss = ac.createBuffer(1, n, ac.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + .01 + when; s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueCurveAtTime(Float32Array.from(sweep), t, dur); g.gain.value = 0; g.gain.setValueCurveAtTime(Float32Array.from(shape), t, dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 2); s.stop(t + dur);
}
// The desert wind. It keeps blowing until its level is set back to 0.
function blow() {
  if (!ac || (!air && !gust)) return;
  if (!air) {
    const n = ac.sampleRate * 7, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { const p = i / n * 6.2832, w = .55 + .28 * Math.sin(p) + .17 * Math.sin(p * 3 + 1); v = v * .93 + (Math.random() * 2 - 1) * .07; d[i] = v * w * 3 * Math.min(1, i / 9000, (n - i) / 9000); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); air = ac.createGain(); air.gain.value = 0; s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; s.connect(f).connect(air).connect(master); s.start();
  }
  air.gain.setTargetAtTime(gust * .3, ac.currentTime, .8);
}
export const sound = {
  get on() { return on; },
  swish() { if (on) noise(.3, 5200, .3); },
  toggle() {
    if (!ac) {
      ac = new AudioContext(); master = ac.createGain(); master.connect(ac.destination); music = ac.createGain(); music.gain.value = 0; music.connect(master); level(.6);
      const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .985 + (Math.random() * 2 - 1) * .015; d[i] = v * 3 * Math.min(1, i / 9000, (n - i) / 9000); }
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = .35; s.connect(g).connect(music); s.start(); startMusic(); blow();
    }
    on = !on; ac.resume(); master.gain.linearRampToValueAtTime(on ? .8 : 0, ac.currentTime + .1); return on;
  },
  steps(dur) { if (on) for (let t = .3; t < dur - .4; t += .46) noise(.13, 420, .3, t); },
  rails(dur) { if (on) { for (let t = 0; t < dur - .2; t += .2) noise(.34, 150, .4 * Math.sin(Math.PI * Math.min(1, t / dur + .06)), t); for (let t = .5; t < dur - .5; t += .34) { noise(.05, 1500, .13, t); noise(.05, 1100, .11, t + .09); } } },
  stone(d) { if (on) noise(d, 190, 1.1, 0, 3); },
  thud(g) { if (on) noise(.22, 260, Math.min(1, g), 0, 2); },
  chime() { if (on) [660, 880, 1320].forEach((f, i) => tone(f, 1.2, .14, i * .11)); },
  purr() { if (on) for (let i = 0; i < 26; i++) tone(52, .05, .3, i * .045, 'triangle'); },
  // A torch catching: a soft rush of air, then a few crackles
  ignite() { if (on) { rush(.7, 'bandpass', [240, 900, 620, 380], .7, [0, .3, .13, .05, 0]); for (let i = 0; i < 3; i++) noise(.03, 2600, .07, .16 + Math.random() * .4); } },
  // Heavy stone dragged over stone: a low rumble that catches and slips
  grind(dur) {
    if (!on || !(dur > .1)) return; const n = Math.max(6, Math.ceil(dur * 11)), rub = Array.from({ length: n }, (_, i) => i && i < n - 1 ? (.45 + Math.random() * .55) * Math.min(1, i / 3, (n - 1 - i) / 2) : 0);
    rush(dur, 'lowpass', rub.map(v => 110 + v * 110), 2, rub.map(v => v * .75)); rush(dur, 'bandpass', rub.map(() => 380 + Math.random() * 420), 1.6, rub.map(v => v ** 3 * .2));
  },
  // The same stone coming to a dead stop
  slam() {
    if (!on) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(34, t + .3); g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(master); o.start(t); o.stop(t + .5);
    noise(.3, 240, .9, 0, 2); noise(.06, 1300, .16); for (let i = 0; i < 4; i++) noise(.05, 900, .06, .15 + Math.random() * .5); // grit settling
  },
  // A drop landing in a cave pool, and the cave answering
  drip() {
    if (!on) return; const f = 850 + Math.random() * 500; [[0, .06], [.19, .022], [.41, .009]].forEach(([w, v]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + w; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(master); o.start(t); o.stop(t + .17); });
  },
  // Wind outdoors, from 0 to 1. Safe to call every frame.
  wind(level) { level = Math.max(0, Math.min(1, level)); if (level === gust || (Math.abs(level - gust) < .02 && level > 0 && level < 1)) return; gust = level; blow(); },
  drop(f) { if (on) tone(f, .7, .035); },
  // A propeller plane going by: `f` is its pitch and `g` its loudness, both spread evenly over `dur` seconds
  plane(f, g, dur) {
    if (!on) return; const t = ac.currentTime + .02, l = ac.createGain(), k = ac.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = 900; l.gain.setValueCurveAtTime(g, t, dur); k.connect(l).connect(master);
    dipped = ac.currentTime + dur; level(.2); setTimeout(level, dur * 1000 + 60, .8);
    for (const [m, v] of [[1, .5], [2, .3], [.5, .35]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'sawtooth'; a.gain.value = v; o.frequency.setValueCurveAtTime(f.map(x => x * m), t, dur); o.connect(a).connect(k); o.start(t); o.stop(t + dur); }
  },
};
