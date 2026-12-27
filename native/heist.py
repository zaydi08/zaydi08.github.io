"""Composes the tour's background music and writes audio/heist.mp3. Every sound is synthesised here, so there
is nothing to license. Needs numpy, and ffmpeg with libmp3lame. Usage: python3 native/heist.py

The scale is D Hijaz (D Eb F# G A Bb C) over a maqsum drum pattern. The tune is written on a circle: anything that rings
past the end wraps to the start, so it loops without a seam. js/sound.js holds the matching LOOP length.
"""
import pathlib
import subprocess
import numpy as np

SR, BPM, BARS, PAD = 44100, 108, 40, .5  # PAD seconds of the loop are repeated at each end of the file
STEP = 60 / BPM / 4                      # a sixteenth note
N = round(BARS * 16 * STEP * SR)
rng = np.random.default_rng(1922)
NOTE = {'C': 0, 'D': 2, 'Eb': 3, 'F#': 6, 'G': 7, 'A': 9, 'Bb': 10}


def hz(name):
    return 440 * 2 ** ((NOTE[name[:-1]] + 12 * int(name[-1]) - 57) / 12)


def seconds(d):
    return np.arange(round(d * SR)) / SR


def band(x, lo=0, hi=1e9, slope=4):
    """Smooth band-pass, done in the frequency domain with room for the tail."""
    n = len(x) + 4096
    f = np.fft.rfftfreq(n, 1 / SR)
    h = 1 / np.sqrt(1 + (f / hi) ** (2 * slope))
    if lo:
        h = h * (1 - 1 / np.sqrt(1 + (f / lo) ** (2 * slope)))
    return np.fft.irfft(np.fft.rfft(x, n) * h, n)[:len(x)]


class Track:
    """A stereo circle of audio, with a send level to the stone hall reverb."""
    def __init__(self, gain, hall):
        self.gain, self.hall, self.buf = gain, hall, np.zeros((2, N))

    def add(self, x, step, vel=1, pan=0, late=0):
        i = (round((step + (.12 if step % 2 == 1 else 0)) * STEP * SR + late * SR)) % N  # a touch of swing
        at = (i + np.arange(len(x))) % N
        a = (pan + 1) * np.pi / 4
        self.buf[0, at] += x * vel * np.cos(a)
        self.buf[1, at] += x * vel * np.sin(a)


# ---- instruments ----
def string(f, dur, bright, decay, pick):
    """Karplus-Strong plucked string, one period at a time, then resampled to the exact pitch."""
    p = int(SR / f)
    n = round(dur * SR) + 2 * p
    x = band(rng.uniform(-1, 1, p * 3), 0, bright, 1)[p:2 * p]
    x -= np.roll(x, int(p * pick))
    x -= x.mean()
    out = []
    for _ in range(n // p + 1):
        out.append(x)
        x = decay * (.5 * x + .5 * np.roll(x, 1))
    out = np.concatenate(out)
    y = np.interp(np.arange(round(dur * SR)) * f * (p + .5) / SR, np.arange(len(out)), out)
    return y / np.abs(y).max() * np.minimum(1, np.arange(len(y))[::-1] / 900)


def oud(name, dur=1.1):
    f, t = hz(name), seconds(dur)
    x = string(f * .9985, dur, 3800, .994, .17) + .8 * string(f * 1.0015, dur, 3400, .994, .21)
    body = sum(np.sin(2 * np.pi * b * t) * np.exp(-t * 30) * g for b, g in ((104, .5), (196, .35), (330, .2)))
    return band(x, 90, 4200, 2) * .6 + body * .35


def bass(name, dur=.62):
    f, t = hz(name), seconds(dur)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3.2 + 2.6 * k)) / k ** 1.15 for k in range(1, 9))
    thump = band(rng.normal(size=len(t)), 60, 700) * np.exp(-t * 90)
    return np.tanh((x + thump * .7) * np.minimum(1, t / .004) * np.minimum(1, (dur - t) / .06) * 1.1)


def ney(notes):
    """One breath through several (name, sixteenths) notes, sliding between them like a reed flute."""
    dur = sum(n for _, n in notes) * STEP
    t = seconds(dur + .25)
    pitch = np.empty(len(t))
    env = np.ones(len(t))
    i = 0
    for name, n in notes:
        j = i + round(n * STEP * SR)
        pitch[i:] = np.log2(hz(name))
        held = np.arange(len(t) - i) / SR
        pitch[i:] += .055 / 12 * 4 * np.sin(2 * np.pi * 5.3 * held) * np.clip((held - .28) * 2.2, 0, 1)
        env[i:] *= 1 - .3 * np.exp(-held * 45)
        i = j
    k = np.hanning(round(.055 * SR))
    pad = len(k)
    pitch = np.convolve(np.pad(pitch, pad, 'edge'), k / k.sum(), 'same')[pad:-pad]
    pitch -= .9 / 12 * np.exp(-t * 22)  # scoop up into the first note
    env *= np.minimum(1, t / .07) * np.clip((dur + .12 - t) / .16, 0, 1) * (1 + .07 * np.sin(2 * np.pi * 5.3 * t))
    ph = 2 * np.pi * np.cumsum(2 ** pitch) / SR
    x = np.sin(ph) + .42 * np.sin(2 * ph + .4) + .2 * np.sin(3 * ph) + .07 * np.sin(4 * ph) + .03 * np.sin(5 * ph)
    air = band(rng.normal(size=len(t)), 900, 5200, 2) * (.16 + .5 * np.exp(-t * 18)) * (1 + .5 * np.sin(ph))
    return (x * .5 + air * .32) * env


def strings(names, dur, attack, bright, trem=0):
    """A small section: each note is five players a little apart in tuning."""
    t = seconds(dur + .3)
    x = np.zeros(len(t))
    for name in names:
        for cents in (-9, -4, 0, 5, 10):
            f = hz(name) * 2 ** (cents / 1200)
            ph = 2 * np.pi * f * t + .0012 * f * np.sin(2 * np.pi * (4.7 + cents / 40) * t) + rng.uniform(0, 6.28)
            for k in range(1, min(24, int(7000 / f)) + 1):
                x += np.sin(k * ph) / k / np.sqrt(1 + (k * f / bright) ** 4)
    env = np.minimum(1, t / attack) * np.clip((dur + .25 - t) / .25, 0, 1)
    if trem:
        env *= .6 + .4 * np.abs(np.sin(np.pi * t / STEP))
    return x * env / len(names) / 5


def ring(partials, dur, noise=0, lo=0, hi=1e9, damp=60):
    t = seconds(dur)
    x = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t * d) * g for f, d, g in partials) if partials else 0
    return (x + band(rng.normal(size=len(t)), lo, hi) * np.exp(-t * damp) * noise) * np.minimum(1, t / .0008)


def dum(low=66, dur=.5):
    t = seconds(dur)
    ph = 2 * np.pi * np.cumsum(low * (1 + .9 * np.exp(-t * 55))) / SR
    return np.sin(ph) * np.exp(-t * 8.5) + band(rng.normal(size=len(t)), 200, 1800) * np.exp(-t * 110) * .5


TEK = [ring([(415, 42, .5), (870, 50, .55), (1390, 65, .3)], .16, .8, 1400, 7500, 75) for _ in range(4)]
KA = [ring([(520, 60, .4), (1010, 70, .35)], .1, .6, 1800, 8000, 110) for _ in range(4)]
RIQ = [ring([(f, 26, .12) for f in (5230, 6470, 7810, 9120)], .2, .5, 5200, 13000, 32) for _ in range(4)]
SNAP = [ring([(1720, 90, .5), (2480, 110, .35)], .14, 1, 1300, 5200, 60) for _ in range(3)]
TICK = [ring([(f, 150, .5), (f * 1.62, 180, .3)], .05, .3, 2500, 9000, 260) for f in (2350, 1760)]
DUM, FRAME = dum(), dum(43, 1.1)
SAGAT = ring([(3140, 5, .3), (4720, 6, .3), (6230, 8, .22), (8010, 10, .15)], 1.1, .3, 4000, 12000, 50)

# ---- score ----
T = {
    'bass': Track(.36, .05), 'oud': Track(.80, .22), 'ney': Track(.27, .5), 'pad': Track(.42, .4),
    'stab': Track(.72, .3), 'drum': Track(.50, .14), 'metal': Track(.24, .25), 'snap': Track(.42, .4), 'tick': Track(.32, .2),
}
SNEAK = [  # two bars at a time: (sixteenth, note)
    [(0, 'D2'), (6, 'D2'), (8, 'Eb2'), (10, 'D2'), (14, 'F#2'), (16, 'G2'), (20, 'F#2'), (22, 'Eb2'), (24, 'D2'), (28, 'C2'), (30, 'A1')],
    [(0, 'D2'), (6, 'D2'), (8, 'Eb2'), (10, 'D2'), (14, 'A2'), (16, 'Bb2'), (18, 'A2'), (20, 'G2'), (22, 'F#2'), (24, 'Eb2'), (28, 'D2')],
]
ROOTS = ['D', 'D', 'Eb', 'D', 'G', 'Eb', 'C', 'D']  # one bar each under the big tune
FIFTH = {'D': 'A2', 'Eb': 'Bb2', 'G': 'D2', 'C': 'G2'}
CHORD = {'D': ['D3', 'F#3', 'A3', 'D4'], 'Eb': ['Eb3', 'G3', 'Bb3', 'Eb4'], 'G': ['D3', 'G3', 'Bb3', 'D4'], 'C': ['C3', 'Eb3', 'G3', 'C4']}
RIFF = [
    [(0, 'D4'), (3, 'Eb4'), (4, 'F#4'), (6, 'G4'), (8, 'A4'), (10, 'Bb4'), (11, 'A4'), (12, 'G4'), (14, 'F#4'),
     (16, 'G4'), (18, 'F#4'), (19, 'Eb4'), (20, 'F#4'), (22, 'Eb4'), (24, 'D4')],
    [(0, 'A4'), (2, 'A4'), (3, 'Bb4'), (4, 'A4'), (6, 'G4'), (7, 'A4'), (8, 'G4'), (10, 'F#4'), (11, 'G4'), (12, 'F#4'), (14, 'Eb4'),
     (16, 'D4'), (18, 'Eb4'), (19, 'F#4'), (20, 'Eb4'), (22, 'C4'), (24, 'D4'), (30, 'A3')],
]
TUNE = [  # (bar, notes in one breath)
    (0, [('A4', 6), ('Bb4', 1), ('A4', 1), ('G4', 4), ('F#4', 12)]),
    (2, [('G4', 6), ('A4', 1), ('G4', 1), ('F#4', 4), ('Eb4', 4), ('D4', 10)]),
    (4, [('D5', 7), ('C5', 1), ('Bb4', 4), ('A4', 4), ('Bb4', 6), ('A4', 2), ('G4', 6)]),
    (6, [('G4', 4), ('F#4', 2), ('Eb4', 6), ('F#4', 2), ('Eb4', 2), ('D4', 13)]),
]


def plucks(seq, bar, vel=1, octave=False):
    for s, n in seq:
        T['oud'].add(oud(n), bar * 16 + s, vel * (1 if s % 4 == 0 else .8), -.32, rng.uniform(0, .006))
        if octave:
            T['oud'].add(oud(n[:-1] + str(int(n[-1]) - 1)), bar * 16 + s, vel * .55, -.05, .008)


def drums(bar, level, fill=False):
    """Maqsum: dum tek, tek dum, tek, with quiet ka notes between."""
    b = bar * 16
    for s, v in ((0, 1), (8, .9)):
        T['drum'].add(DUM, b + s, v * level)
    for s, v in ((2, .8), (6, .75), (12, .85)):
        T['drum'].add(TEK[rng.integers(4)], b + s, v * level * .8, .22)
    for s in (3, 5, 7, 10, 11, 14, 15):
        T['drum'].add(KA[rng.integers(4)], b + s, rng.uniform(.14, .3) * level, .3)
    if fill:
        for s in range(8, 16):
            T['drum'].add(TEK[rng.integers(4)], b + s, (.25 + .07 * (s - 8)) * level, .1)


def pulse(bar, tick=0., snap=0., riq=0.):
    b = bar * 16
    for s in range(0, 16, 2):
        if tick:
            T['tick'].add(TICK[s // 2 % 2], b + s, tick, .55)
    for s in (4, 12):
        if snap:
            T['snap'].add(SNAP[rng.integers(3)], b + s, snap, -.18)
    for s in range(16):
        if riq:
            T['metal'].add(RIQ[rng.integers(4)], b + s, riq * (1 if s % 4 == 2 else .35 + .15 * (s % 2 == 0)), .42)


def low(bar, root):
    for s, n in ((0, root + '2'), (3, root + '2'), (6, FIFTH[root]), (8, root + '2'), (11, FIFTH[root]), (14, root + '2')):
        T['bass'].add(bass(n), bar * 16 + s, .95 if s in (0, 8) else .75)


# 1. Creeping in: clock, finger snaps and the bass on tiptoe
for bar in range(0, 8):
    pulse(bar, tick=1, snap=.9 if bar >= 2 else 0, riq=.35 if bar >= 6 else 0)
    if bar % 2 == 0:
        for s, n in SNEAK[bar // 2 % 2]:
            T['bass'].add(bass(n), bar * 16 + s, .95)
T['pad'].add(strings(['D3', 'A3'], 16 * 8 * STEP, 4, 900), 0, .5)
plucks([(24, 'A3'), (26, 'Bb3'), (27, 'A3'), (28, 'F#3')], 2, .8)
plucks([(20, 'D4'), (22, 'Eb4'), (24, 'F#4'), (26, 'Eb4'), (27, 'D4'), (28, 'C4'), (30, 'A3')], 6, .85)

# 2. The plan: drums and the oud riff
for bar in range(8, 16):
    drums(bar, .85, fill=bar == 15)
    pulse(bar, tick=.5, snap=.8, riq=.55)
    if bar % 2 == 0:
        for s, n in SNEAK[bar // 2 % 2]:
            T['bass'].add(bass(n), bar * 16 + s, .95)
        plucks(RIFF[bar // 2 % 2], bar)
for bar in (11, 15):
    T['stab'].add(strings(CHORD['Eb'], .12, .012, 1900), bar * 16 + 11, .7, .2)
    T['stab'].add(strings(CHORD['D'], .16, .012, 1900), bar * 16 + 14, .8, .2)

# 3. Into the tomb: the ney takes the tune
for bar in range(16, 24):
    root = ROOTS[bar - 16]
    drums(bar, .9, fill=bar == 23)
    pulse(bar, snap=.6, riq=.6)
    low(bar, root)
    T['pad'].add(strings(CHORD[root][:3], 16 * STEP, .35, 1200), bar * 16, .55, .15)
    plucks([(s, CHORD[root][i]) for s, i in ((2, 1), (4, 2), (7, 3), (10, 2), (12, 1), (14, 2))], bar, .45)
for bar, notes in TUNE:
    T['ney'].add(ney(notes), (16 + bar) * 16, 1, .12)

# 4. Lasers: almost everything stops, and the strings wind up
for bar in range(24, 32):
    pulse(bar, tick=1.1, snap=.7 if bar % 2 else 0, riq=.12 * max(0, bar - 27))
    T['drum'].add(FRAME, bar * 16, .8)
    if bar >= 28:
        T['drum'].add(FRAME, bar * 16 + 8, .7)
        T['bass'].add(bass('D2'), bar * 16 + 0, .7)
        T['bass'].add(bass('Eb2'), bar * 16 + 6, .7)
T['pad'].add(strings(['D2', 'A2', 'D3'], 64 * STEP, 1.2, 700), 24 * 16, .75)
T['ney'].add(ney([('D4', 6), ('Eb4', 2), ('F#4', 6), ('Eb4', 2), ('D4', 12)]), 25 * 16, .8, .12)
T['ney'].add(ney([('A4', 5), ('G4', 1), ('F#4', 4), ('G4', 2), ('F#4', 2), ('Eb4', 10)]), 27 * 16 + 4, .8, .12)
for i, names in enumerate((['D3', 'A3'], ['Eb3', 'Bb3'], ['F#3', 'C4'], ['G3', 'Eb4'])):
    T['pad'].add(strings(names, 16 * STEP, .1, 1300 + 400 * i, trem=1), (28 + i) * 16, .5 + .13 * i, -.1)
for s in range(16):
    T['drum'].add(TEK[s % 4], 31 * 16 + s, .12 + .045 * s, .1)

# 5. The getaway: everything at once
for bar in range(32, 40):
    root = ROOTS[bar - 32]
    drums(bar, 1, fill=bar == 35)
    pulse(bar, snap=.9, riq=.9)
    low(bar, root)
    T['drum'].add(FRAME, bar * 16, .55)
    T['pad'].add(strings(CHORD[root][:3], 16 * STEP, .2, 1300), bar * 16, .45, .15)
    for s, v in ((3, .8), (6, .95), (11, .6)):
        T['stab'].add(strings(CHORD[root], .1, .01, 2200), bar * 16 + s, v, .25)
    T['metal'].add(SAGAT, bar * 16, 1.1, -.5)
    if bar % 2 == 0:
        plucks(RIFF[0 if bar in (32, 38) else 1] if root in 'D' else [(s, CHORD[root][i]) for s, i in ((0, 3), (3, 2), (6, 3), (8, 2), (11, 1), (14, 2))], bar, .7, octave=True)
for bar, notes in TUNE:
    T['ney'].add(ney(notes), (32 + bar) * 16, 1.05, .12)


# ---- mix ----
def hall():
    """Impulse response of a stone chamber: a few early echoes, then a dark tail."""
    t = seconds(2.6)
    out = []
    for side in range(2):
        x = band(rng.normal(size=len(t)), 180, 5200, 1) * np.exp(-t * 3.4) * .5 + band(rng.normal(size=len(t)), 180, 1500, 1) * np.exp(-t * 2.3) * .5
        x[:round(.018 * SR)] = 0
        for d, g in ((.019, 3), (.031, 2.2), (.047, 1.7), (.068, 1.2)):
            x[round((d + side * .0037) * SR)] += g
        out.append(x / np.sqrt((x ** 2).sum()))
    return np.array(out)


dry = sum(t.buf * t.gain for t in T.values())
send = sum(t.buf * t.gain * t.hall for t in T.values())
wet = np.fft.irfft(np.fft.rfft(send) * np.fft.rfft(hall(), N), N)
mix = dry + wet
spec, f = np.fft.rfft(mix), np.fft.rfftfreq(N, 1 / SR)
mix = np.fft.irfft(spec * (f / 32) ** 2 / (1 + (f / 32) ** 2), N)
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * .95) * .8

if __name__ == '__main__':
    for name, t in T.items():
        b = t.buf * t.gain
        print(f'{name:6} rms {np.sqrt((b ** 2).mean()):.4f}  peak {np.abs(b).max():.3f}')
    p = round(PAD * SR)
    out = np.concatenate([mix[:, -p:], mix, mix[:, :p]], axis=1)
    path = pathlib.Path(__file__).resolve().parent.parent / 'audio' / 'heist.mp3'
    path.parent.mkdir(exist_ok=True)
    pcm = (out.T * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k',
                    '-metadata', 'title=Tomb heist', str(path)], input=pcm, check=True)
    print(f'LOOP = {N / SR:.6f}  {path.stat().st_size / 1e6:.2f} MB')
