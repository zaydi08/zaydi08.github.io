// All sound is synthesised. It stays off until someone turns it on.
let ac, master, on = false;
function noise(dur, freq, gain, when = 0, q = 1) {
  const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(master); s.start(ac.currentTime + when);
}
function tone(f, dur, gain, when = 0, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
export const sound = {
  get on() { return on; },
  swish() { if (on) noise(.3, 5200, .3); },
  toggle() {
    if (!ac) {
      ac = new AudioContext(); master = ac.createGain(); master.connect(ac.destination);
      const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .985 + (Math.random() * 2 - 1) * .015; d[i] = v * 3 * Math.min(1, i / 9000, (n - i) / 9000); }
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = .35; s.connect(g).connect(master); s.start();
    }
    on = !on; ac.resume(); master.gain.linearRampToValueAtTime(on ? .8 : 0, ac.currentTime + .1); return on;
  },
  steps(dur) { if (on) for (let t = .3; t < dur - .4; t += .46) noise(.13, 420, .3, t); },
  rails(dur) { if (on) { for (let t = 0; t < dur - .2; t += .2) noise(.34, 150, .4 * Math.sin(Math.PI * Math.min(1, t / dur + .06)), t); for (let t = .5; t < dur - .5; t += .34) { noise(.05, 1500, .13, t); noise(.05, 1100, .11, t + .09); } } },
  stone(d) { if (on) noise(d, 190, 1.1, 0, 3); },
  thud(g) { if (on) noise(.22, 260, Math.min(1, g), 0, 2); },
  chime() { if (on) [660, 880, 1320].forEach((f, i) => tone(f, 1.2, .14, i * .11)); },
  purr() { if (on) for (let i = 0; i < 26; i++) tone(52, .05, .3, i * .045, 'triangle'); },
  drop(f) { if (on) tone(f, .7, .035); },
  // A propeller plane going by: `f` is its pitch and `g` its loudness, both spread evenly over `dur` seconds
  plane(f, g, dur) {
    if (!on) return; const t = ac.currentTime + .02, l = ac.createGain(), k = ac.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = 900; l.gain.setValueCurveAtTime(g, t, dur); k.connect(l).connect(master);
    for (const [m, v] of [[1, .5], [2, .3], [.5, .35]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'sawtooth'; a.gain.value = v; o.frequency.setValueCurveAtTime(f.map(x => x * m), t, dur); o.connect(a).connect(k); o.start(t); o.stop(t + dur); }
  },
};
