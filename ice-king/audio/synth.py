"""Original score + SFX for 'The Ice King', synthesized in code (48 kHz stereo).
Cue times come from the same shot timeline as the visuals (shots.js / vo_words.json).
Outputs: audio/music.wav, audio/sfx.wav (unmixed stems, levels set later by mix.py)."""
import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
DUR = 55.53
N = int(DUR * SR) + SR
rng = np.random.default_rng(1806)
BPM = 112; B = 60 / BPM

def T(d): return np.arange(int(d * SR)) / SR
def env(n, a=.005, d=.3, s=0., r=.05, hold=None):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4))
    e = e * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4)))
    if hold is not None: rel = np.clip((t - hold) / r, 0, 1); e *= 1 - rel
    return e
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, f0, f1, o=2): return sosfilt(butter(o, [f0 / (SR / 2), min(f1, SR / 2 - 100) / (SR / 2)], 'band', output='sos'), x)
def sweep_bp(x, f0, f1, q=.35):  # time-varying band-pass via blockwise filtering
    out = np.zeros_like(x); blk = 1024; n = len(x)
    for i in range(0, n, blk):
        u = i / max(1, n - 1); f = f0 * (f1 / f0) ** u; lo, hi = f * (1 - q), f * (1 + q)
        sos = butter(2, [max(20, lo) / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], 'band', output='sos'); out[i:i + blk] = sosfilt(sos, x[i:i + blk])
    return out
def noise(d): return rng.standard_normal(int(d * SR))
def pink(d):
    w = rng.standard_normal(int(d * SR)); f = np.fft.rfft(w); k = np.arange(len(f)); k[0] = 1; return np.fft.irfft(f / np.sqrt(k), len(w)) * 12
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def hz(n):
    name, octv = (n[:-1], int(n[-1])); return 440 * 2 ** ((NOTE[name] + 12 * (octv + 1) - 69) / 12)

class Track:
    def __init__(s): s.b = np.zeros((N, 2))
    def add(s, x, t, g=1., pan=0.):
        i = int(t * SR)
        if i >= N or i + len(x) <= 0: return
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), N - i); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        if x.ndim == 2: s.b[i:i + n] += x[:n] * g
        else: s.b[i:i + n, 0] += x[:n] * g * l * 1.414; s.b[i:i + n, 1] += x[:n] * g * r * 1.414

# ---------------- instruments ----------------
def pluck(f, d=.7, bright=.5):  # Karplus-Strong pizzicato
    n = int(d * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p) * 1.0; buf = lp(buf, 1500 + bright * 5000, 1); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * .996
    return out * env(n, .002, d * .5)
_pl = {}
def pizz(n, d=.6, b=.4):
    k = (n, round(d, 2), b)
    if k not in _pl: _pl[k] = pluck(hz(n), d, b)
    return _pl[k]
def marimba(f, d=.6):
    t = T(d); return (np.sin(2 * np.pi * f * t) * env(len(t), .002, d * .35) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * env(len(t), .001, .05) + .1 * np.sin(2 * np.pi * f * 9.2 * t) * env(len(t), .0005, .015))
def steelpan(f, d=1.0):
    t = T(d); m = np.sin(2 * np.pi * f * 2.0 * t) * 1.6 * env(len(t), .001, .25)
    return (np.sin(2 * np.pi * f * t + m) * .8 + .25 * np.sin(2 * np.pi * f * 2.01 * t) * env(len(t), .001, .2) + .15 * np.sin(2 * np.pi * f * 3.03 * t) * env(len(t), .001, .1)) * env(len(t), .003, d * .45)
def glock(f, d=1.2):
    t = T(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * env(len(t), .001, .15) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * env(len(t), .001, .06)) * env(len(t), .001, d * .4)
def bass(f, d=.4):
    t = T(d); x = np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t) + .1 * np.sign(np.sin(2 * np.pi * f * t)); return lp(x, 900) * env(len(t), .004, d * .45)
def pad(freqs, d, a=.4, r=.6, cut=1800):
    t = T(d); x = np.zeros(len(t))
    for f in freqs:
        for dt in (-.006, 0, .007): x += ((2 * ((f * (1 + dt) * t) % 1) - 1)) / 3
    x = lp(x, cut, 2) / len(freqs)
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / r); return x * np.clip(e, 0, 1)
def brass(f0, f1, d, vib=6):
    t = T(d); f = f0 + (f1 - f0) * np.clip(t / (d * .7), 0, 1); ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * vib * t))) / SR
    x = 2 * ((ph / (2 * np.pi)) % 1) - 1; return lp(x, 1400) * env(len(t), .03, d, .7, .08, hold=d - .08)
def kick(d=.35):
    t = T(d); f = 45 + 110 * np.exp(-t / .03); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .001, .12)
def shaker(d=.08): x = hp(noise(d), 5000) * env(int(d * SR), .002, .025); return x * .6
def clave(d=.12): t = T(d); return np.sin(2 * np.pi * 2500 * t) * env(len(t), .0005, .02)
def timp(f, d=1.4): t = T(d); ff = f * (1 + .06 * np.exp(-t / .05)); return (np.sin(2 * np.pi * np.cumsum(ff) / SR) + .3 * lp(noise(d), 300) * env(len(t), .001, .05)) * env(len(t), .003, .5)
def cymbal(d=2.5, swell=False):
    x = hp(noise(d), 3500); n = len(x); t = np.arange(n) / SR
    e = (t / d) ** 2 if swell else env(n, .002, d * .35); return x * e * .5
def reverb(x, sec=1.6, mix=.25, seed=3):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    ir = np.stack([r.standard_normal(n) * np.exp(-t / (sec / 6.9)) for _ in range(2)], 1); ir[:, 0] = lp(ir[:, 0], 6000); ir[:, 1] = lp(ir[:, 1], 6000); ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1); return x * (1 - mix) + wet * mix * 1.6

# ======================= MUSIC =======================
mus = Track()
def bars(t0, t1): b = t0; out = []
def grid(t0, t1, step): return np.arange(t0, t1 - 1e-6, step)
CH = {
    'Dm7': ['D3', 'F3', 'A3', 'C4'], 'G7': ['G2', 'B2', 'D3', 'F3'], 'Am7': ['A2', 'C3', 'E3', 'G3'], 'Bbmaj7': ['Bb2', 'D3', 'F3', 'A3'],
    'G': ['G2', 'B2', 'D3', 'G3'], 'C': ['C3', 'E3', 'G3', 'C4'], 'D7': ['D3', 'F#3', 'A3', 'C4'], 'D': ['D3', 'F#3', 'A3', 'D4'], 'A': ['A2', 'C#3', 'E3', 'A3'], 'Gm': ['G2', 'Bb2', 'D3', 'G3'], 'Dm': ['D3', 'F3', 'A3', 'D4'], 'Bb': ['Bb2', 'D3', 'F3', 'Bb3'], 'A7': ['A2', 'C#3', 'E3', 'G3'], 'Em': ['E3', 'G3', 'B3', 'E4'],
}
up = lambda n, k=1: n[:-1] + str(int(n[-1]) + k)
BAR = 4 * B

def sneaky(t0, t1, prog, g=1.0, mar=True, pads=False):  # A: Boston dorian, pizz walking bass + marimba 8ths
    for bi, bt in enumerate(grid(t0, t1, BAR)):
        ch = CH[prog[bi % len(prog)]]
        for k, bb in enumerate([0, 1, 2, 3]):
            if bt + bb * B < t1: mus.add(pizz(ch[[0, 2, 1, 2][k]] if k % 2 == 0 else up(ch[0], 0), .5, .35), bt + bb * B, .55 * g, -.2)
        if mar:
            pat = [2, 3, 1, 3, 2, 3, 0, 3]
            for k in range(8):
                tt = bt + k * B / 2 + (.035 if k % 2 else 0)
                if tt < t1 and (k not in (5,) or bi % 2): mus.add(marimba(hz(up(ch[pat[k]])), .35), tt, .22 * g, .35)
        for k in range(8):
            tt = bt + k * B / 2
            if tt < t1: mus.add(shaker(), tt + (.03 if k % 2 else 0), (.05 if k % 2 else .08) * g, .5)
        if bt < t1: mus.add(kick(), bt, .35 * g); mus.add(kick(), bt + 2 * B, .25 * g) if bt + 2 * B < t1 else None
        if pads and bt < t1: mus.add(pad([hz(n) for n in ch[1:]], min(BAR, t1 - bt) + .3, .3, .4, 1400), bt, .07 * g)

def calypso(t0, t1, prog, g=1.0, mel=None, full=False):
    for bi, bt in enumerate(grid(t0, t1, BAR)):
        ch = CH[prog[bi % len(prog)]]
        for k, (bb, n) in enumerate([(0, ch[0]), (1.5, ch[2]), (2, ch[0]), (3, up(ch[0], 0)), (3.5, ch[2])]):
            if bt + bb * B < t1: mus.add(bass(hz(n) / 2 if k != 3 else hz(n) / 2, .32), bt + bb * B, .45 * g)
        for bb in [0, .75, 1.5, 2.5, 3]:  # steel pan comp (off-beat chords)
            tt = bt + bb * B
            if tt < t1:
                for i, n in enumerate(ch[1:]): mus.add(steelpan(hz(up(n)), .45), tt + i * .008, .09 * g, .2 - i * .2)
        for bb in [0, 1.5, 3, 5, 6]:  # clave 3-2 over two beats-bars
            tt = bt + bb * B / 2
            if tt < t1: mus.add(clave(), tt, .12 * g, .6)
        for k in range(16):
            tt = bt + k * B / 4
            if tt < t1: mus.add(shaker(.06), tt, (.07 if k % 4 == 2 else .035) * g, -.4)
        if bt < t1: mus.add(kick(), bt, .35 * g); mus.add(kick(), bt + 2 * B, .3 * g) if bt + 2 * B < t1 else None
        if full and bt < t1: mus.add(pad([hz(n) for n in ch[1:]], min(BAR, t1 - bt) + .3, .4, .5, 2200), bt, .08 * g)
    if mel:
        for (tt, n, d) in mel:
            if t0 <= tt < t1: mus.add(steelpan(hz(n), d + .4), tt, .3 * g, .1)

# --- A: Boston 0 - 14.2  (Dm7 G7 Dm7 Am7), enters softly after the hook word
sneaky(0.25, 14.2, ['Dm7', 'G7', 'Dm7', 'Am7'], g=.85)
# sneaky melody (pizz, upper)
melA = [(0, 'A4'), (.5, 'C5'), (1, 'D5'), (1.5, 'A4'), (2.5, 'G4'), (3, 'F4'), (3.5, 'E4'), (4, 'D4'), (6, 'F4'), (6.5, 'G4'), (7, 'A4'), (8, 'C5'), (9, 'B4'), (10, 'A4'), (11, 'G4')]
for rep in range(3):
    for bt, n in melA:
        tt = .25 + rep * 4 * BAR + bt * B
        if tt < 13.9: mus.add(pizz(n, .45, .6), tt, .3, .1)
# --- B: Boston wharf 14.2 - 18.2: same groove + pads (stubborn build)
sneaky(14.2, 17.4, ['Dm7', 'Bbmaj7', 'G7', 'A7'], g=.9, pads=True)
# riser + glock run up the mast 17.3 -> 18.9
mus.add(pad([hz('D3'), hz('A3'), hz('D4')], 1.7, 1.2, .4, 3000), 17.3, .08)
for i, n in enumerate(['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']): mus.add(glock(hz(n), .9), 17.6 + i * .13, .18, -.3 + i * .07)
# --- C: Martinique calypso 18.9 - 21.6
melC = [(18.95, 'B4', .3), (19.22, 'D5', .3), (19.49, 'G5', .5), (20.03, 'F#5', .25), (20.3, 'E5', .25), (20.57, 'D5', .5), (21.1, 'E5', .25), (21.37, 'D5', .25)]
calypso(18.9, 21.62, ['G', 'C', 'D7', 'G'], mel=melC)
# deflating "wah-wah" at "nobody wanted it" 21.65
for i, (a, b) in enumerate([('Bb3', 'A3'), ('A3', 'Ab3'), ('Ab3', 'G3')]): mus.add(brass(hz(a), hz(b), .42), 21.68 + i * .42, .16)
mus.add(brass(hz('G3'), hz('F#3'), 1.1, 7), 22.94, .16)
# --- D: kid + melt 23.3 - 27.4: sparse pizz, then time-lapse whirl
for i, n in enumerate(['D4', 'F4', 'A4', 'D5']): mus.add(pizz(n, .5, .5), 23.4 + i * .27, .3, .2)
mus.add(glock(hz('A5'), 1.0), 23.95, .25)
for i in range(28):  # accelerating descending arpeggio during time-lapse 25.0-26.6
    u = i / 27; tt = 25.0 + 1.6 * (1 - (1 - u) ** 1.6)
    n = ['D5', 'A4', 'F4', 'D4', 'C5', 'A4', 'E4', 'C4', 'Bb4', 'F4', 'D4', 'Bb3', 'A4', 'E4', 'C#4', 'A3'][i % 16]
    mus.add(marimba(hz(n), .3), tt, .2 * (1 - u * .4), (i % 2) * .4 - .2)
mus.add(pad([hz('D3'), hz('F3'), hz('A3')], 2.4, .3, 1.0, 900), 26.6, .09)
# --- E: jail 27.4 - 31.0 sad pizz in Dm, low drone
mus.add(pad([hz('D2'), hz('A2')], 3.9, .5, .8, 500), 27.4, .12)
for tt, n in [(27.7, 'D4'), (28.25, 'F4'), (28.8, 'E4'), (29.35, 'D4'), (29.9, 'C#4'), (30.45, 'D4')]: mus.add(pizz(n, .9, .25), tt, .38, 0)
for tt, n in [(27.7, 'D3'), (28.8, 'Bb2'), (29.9, 'A2')]: mus.add(pizz(n, 1.2, .2), tt, .35, -.2)
# --- F: experiment 31.0 - 34.0 ticking ostinato building
for i, tt in enumerate(grid(31.05, 34.0, B / 2)):
    n = ['D4', 'A4', 'D5', 'A4', 'E4', 'A4', 'E5', 'A4'][i % 8]; mus.add(pizz(n, .3, .5), tt, .18 + .2 * (tt - 31) / 3, .3 if i % 2 else -.3)
mus.add(cymbal(1.2, True), 32.85, .12)
mus.add(pad([hz('A2'), hz('E3'), hz('A3'), hz('C#4')], 1.3, 1.0, .2, 2500), 32.8, .08)
# eureka 34.05
mus.add(cymbal(3.0), 34.05, .14); mus.add(timp(hz('D2'), 1.5), 34.05, .4)
for i, n in enumerate(['D5', 'F#5', 'A5', 'D6']): mus.add(glock(hz(n), 1.8), 34.05 + i * .05, .22, -.3 + i * .2)
# --- G: bright D major 34.6 - 40.6 (sawdust is free!)
sneaky(34.6, 40.55, ['D', 'G', 'A7', 'D'], g=.95, pads=True)
melG = [(0, 'F#5'), (.5, 'A5'), (1, 'D6'), (2, 'B5'), (2.5, 'A5'), (3, 'G5'), (4, 'E5'), (5, 'F#5'), (6, 'A5'), (7, 'C#6'), (8, 'D6')]
for rep in range(2):
    for bt, n in melG:
        tt = 34.6 + rep * 4 * BAR + bt * B
        if tt < 40.4: mus.add(glock(hz(n), .8), tt, .14, .2)
# --- H: calypso full 40.9 - 47.5
melH = []
seq = ['B4', 'D5', 'G5', 'F#5', 'E5', 'D5', 'E5', 'G5', 'A5', 'G5', 'F#5', 'D5', 'E5', 'C5', 'B4', 'A4']
for i, n in enumerate(seq * 2): melH.append((40.95 + i * B * .75 + (i // 4) * B, n, .3))
calypso(40.9, 47.45, ['G', 'Em', 'C', 'D7'], mel=melH, full=True)
# --- I: globe triumphant build 47.5 - 51.0
mus.add(pad([hz('D3'), hz('F#3'), hz('A3'), hz('D4')], 3.6, 1.2, .4, 2600), 47.5, .12)
for i in range(20): mus.add(timp(hz('D2') if i % 2 == 0 else hz('A1'), .6), 47.6 + i * B / 2 * (1 - i / 40), .18 + i * .012)
for i, n in enumerate(['D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6']): mus.add(steelpan(hz(n), .7), 48.2 + i * .22, .16, -.4 + i * .07)
mus.add(cymbal(1.6, True), 49.4, .12)
# arrival at India 50.8: hit
mus.add(cymbal(2.0), 50.85, .12); mus.add(timp(hz('D2'), 1.0), 50.85, .4)
# --- J: stop-time sting for "Boston called him crazy" 51.55
for n in ['D3', 'Ab3', 'D4']: mus.add(brass(hz(n), hz(n), .35, 0), 51.55, .1)
mus.add(timp(hz('Ab1'), .8), 51.55, .35)
# --- K: finale 52.7 - end: D major, full calypso cadence and ring-out
calypso(52.75, 54.9, ['D', 'G', 'A7', 'D'], full=True, g=1.05, mel=[(52.8, 'A5', .3), (53.07, 'F#5', .3), (53.34, 'D6', .6), (53.88, 'B5', .3), (54.15, 'A5', .3), (54.42, 'C#6', .3)])
mus.add(pad([hz('D3'), hz('F#3'), hz('A3'), hz('D4'), hz('F#4')], 1.8, .05, 1.5, 3000), 54.65, .14)
for n in ['D5', 'F#5', 'A5', 'D6']: mus.add(glock(hz(n), 2.0), 54.66, .14)
mus.add(cymbal(2.5), 54.66, .12); mus.add(timp(hz('D2'), 1.6), 54.66, .5)
music = reverb(mus.b, 1.4, .22)
# end fade so the master ends clean
fe = int((DUR - .25) * SR); music[fe:] *= np.linspace(1, 0, len(music) - fe)[:, None] ** 2
music[:, :] = np.nan_to_num(music)

# ======================= SFX =======================
fx = Track()
def whoosh(d=.5, f0=300, f1=3000, g=1):
    x = sweep_bp(pink(d), f0, f1, .5); n = len(x); t = np.arange(n) / n; return x * np.sin(np.pi * t) ** 1.5 * g
def riser(d=1.2, f0=200, f1=5000): x = sweep_bp(noise(d), f0, f1, .3); t = np.linspace(0, 1, len(x)); return x * t ** 2
def pop(f=600, d=.12): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * np.exp(-t / .03) + 120) / SR) * env(len(t), .001, .03)
def thud(d=.3): t = T(d); return np.sin(2 * np.pi * np.cumsum(90 + 120 * np.exp(-t / .02)) / SR) * env(len(t), .001, .08) + lp(noise(d), 700) * env(len(t), .001, .02) * .5
def ting(f=2800, d=1.0): return glock(f, d) * .7
def tick(): t = T(.03); return np.sin(2 * np.pi * 3200 * t) * env(len(t), .0003, .005)
def ice_crack(d=.6):
    n = int(d * SR); out = np.zeros(n)
    for k in range(9):
        i = int(rng.uniform(0, .25) * SR) + k * 300; m = int(.04 * SR); seg = hp(noise(.04), 1800) * env(m, .0003, .006 + rng.uniform(0, .01)); out[i:i + m] += seg[:max(0, min(m, n - i))] * rng.uniform(.4, 1)
    t = np.arange(n) / SR; out += np.sin(2 * np.pi * 180 * t) * env(n, .001, .06) * .5; return out
def rasp(d=.28, f=1800):  # saw stroke on ice
    x = bp(noise(d), f * .5, f * 2.2); n = len(x); t = np.arange(n) / SR; am = .6 + .4 * np.sign(np.sin(2 * np.pi * 70 * t)); return x * am * np.sin(np.pi * t / d) ** .7
def scrape(d=2.5):  # block gliding across ice
    x = bp(pink(d), 400, 3500) * .6 + bp(noise(d), 2500, 7000) * .15; t = np.linspace(0, 1, len(x)); return x * (1 - t) ** 1.2 * np.minimum(1, t * 20)
def shimmer(d=.8):
    out = np.zeros(int(d * SR))
    for i in range(14): f = rng.uniform(2500, 7000); s = glock(f, .5) * .2; j = int(rng.uniform(0, d - .5) * SR); out[j:j + len(s)] += s[:len(out) - j]
    return out + whoosh(d, 2000, 8000, .5)
def gull(): t = T(.5); f = 1400 + 500 * np.sin(np.pi * t / .5) - 600 * t; return np.sin(2 * np.pi * np.cumsum(f) / SR + 2 * np.sin(2 * np.pi * 8 * t)) * env(len(t), .02, .25) * .4
def waves(d):
    x = lp(pink(d), 900); t = np.arange(len(x)) / SR; m = .35 + .65 * (np.sin(2 * np.pi * t / 5.5) * .5 + .5) ** 2; return x * m * .5
def wind(d): x = sweep_bp(pink(d), 300, 700, .6); t = np.arange(len(x)) / SR; return x * (.6 + .4 * np.sin(t * .9) ** 2)
def drip(f=None): f = f or rng.uniform(900, 1700); t = T(.15); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * np.exp(-t / .01))) / SR) * env(len(t), .001, .03)
def jingle(d=.6):
    out = np.zeros(int(d * SR))
    for i in range(10): s = glock(rng.uniform(3000, 6000), .3) * .3; j = int(rng.uniform(0, d - .3) * SR); out[j:j + len(s)] += s
    return out
def flutter(d=1.3): t = T(d); x = bp(noise(d), 200, 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 26 * t))); return x * np.sin(np.pi * t / d) * .7
def sizzle(d=.5): x = hp(noise(d), 4000); return x * env(len(x), .002, .15) * .6
def swish(d=.6): return whoosh(d, 800, 5000)
def squeak(): t = T(.25); f = 1800 + 400 * np.sin(2 * np.pi * 3 * t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .02, .1) * .3
def clink(): t = T(.4); return (np.sin(2 * np.pi * 3900 * t) + .6 * np.sin(2 * np.pi * 6150 * t) + .3 * np.sin(2 * np.pi * 9100 * t)) * env(len(t), .0005, .07)
def spit(): x = bp(noise(.35), 600, 4000); t = np.linspace(0, 1, len(x)); return x * (1 - t) ** 2 * (.5 + .5 * np.sign(np.sin(t * 90)))
def whir(d=2.5): t = T(d); f = 60 + 40 * t / d; return bp(noise(d), 150, 1200) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, t * 3) * np.minimum(1, (d - t) * 3)
def boing(): t = T(.5); f = 200 + 150 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / .15); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, .2)
def murmur(d):
    x = sum(bp(pink(d), f, f * 1.4) * (.5 + .5 * np.sin(2 * np.pi * rng.uniform(1.5, 4) * np.arange(int(d * SR)) / SR + rng.uniform(0, 6))) for f in (250, 450, 800, 1400)); return x * .25
def crackle(d):
    out = np.zeros(int(d * SR))
    for i in range(int(d * 25)): j = int(rng.uniform(0, d - .01) * SR); out[j:j + 200] += hp(noise(.01), 2000)[:200] * rng.uniform(.1, .6) * env(200, .0002, .001)
    return out
def creak(d=.8): t = T(d); f = 90 + 30 * np.sin(2 * np.pi * 1.3 * t); x = (np.sin(2 * np.pi * np.cumsum(f) / SR) > .7).astype(float) * 2 - 1; return bp(x, 300, 2500) * np.sin(np.pi * t / d) * .4
load = lambda n: sf.read(f'audio/fx_{n}.wav')[0]

# --- winter
fx.add(wind(14.6) * np.minimum(1, np.arange(int(14.6 * SR)) / SR / .8)[:] * np.clip((14.6 - np.arange(int(14.6 * SR)) / SR) / .5, 0, 1), 0, .35)
fx.add(creak(1.0), .6, .4, -.3); fx.add(ice_crack(.5), 2.2, .3, .4)
fx.add(whoosh(.45, 400, 3000), 3.6, .5, .3); fx.add(pop(900), 3.88, .5, .3)
fx.add(whoosh(.5, 300, 4000), 5.0, .8, -.5); fx.add(load('laugh'), 5.3, .55, -.3)
fx.add(whoosh(.45, 300, 3500), 6.68, .75, .5)
for i, tt in enumerate(np.arange(8.45, 11.5, 1 / 3.4)): fx.add(rasp(.26, 1500 + (i % 2) * 400), tt, .45, .2)
for tt in np.arange(8.5, 11.4, .33): fx.add(hp(noise(.02), 3000) * env(960, .001, .004), tt + .1, .15, .3)
fx.add(ice_crack(.7), 11.5, .9, .1); fx.add(thud(), 11.55, .5)
fx.add(scrape(3.0), 11.65, .7, .1)
fx.add(shimmer(.9), 14.0, .7, 0)
# --- boston
fx.add(waves(4.9), 14.3, .3, -.2); fx.add(wind(4.8), 14.3, .2)
for tt, p in [(14.9, -.6), (16.1, .5)]: fx.add(gull(), tt, .35, p)
fx.add(creak(1.2), 15.2, .25, .6)
fx.add(whoosh(.3, 500, 3000), 16.3, .4, .3); fx.add(thud(), 16.56, .7, .2); fx.add(jingle(.6), 16.57, .5, .2)
fx.add(pop(700), 17.06, .6, .3); fx.add(boing(), 17.06, .25, .3); fx.add(pop(1100), 17.27, .5, -.2)
fx.add(riser(1.6, 300, 6000), 17.3, .6); fx.add(whoosh(1.0, 300, 2500), 18.1, .5)
# --- martinique noon
fx.add(waves(9.4), 18.4, .45, .3); fx.add(murmur(3.3), 19.0, .4, -.2)
for tt, p in [(19.3, .6), (20.8, -.5), (24.6, .4), (26.2, -.3)]: fx.add(gull(), tt, .3, p)
for i in range(4): fx.add(lp(noise(.12), 600) * env(5760, .002, .04), 21.95 + i * .32, .3, (i % 2) * .6 - .3)  # footsteps walking away
fx.add(whoosh(.3, 600, 2500), 23.5, .3); fx.add(sizzle(.4), 23.95, .7, -.2); fx.add(ting(3400, .8), 23.96, .5, -.2)
fx.add(whoosh(1.7, 200, 1800), 24.95, .5)
for tt in np.arange(25.1, 26.8, .09): fx.add(drip(), tt + rng.uniform(0, .05), .25, rng.uniform(-.6, .6))
fx.add(drip(1100), 27.3, .8); fx.add(drip(900), 27.55, .6)
# --- jail
fx.add(lp(noise(3.9), 300) * .3, 27.45, .25)
fx.add(whoosh(.25, 900, 3000), 28.12, .35); fx.add(pop(500), 28.16, .55, -.2); fx.add(pop(450), 28.2, .5, .2)
fx.add(flutter(1.3), 28.3, .5, .3)
for tt in [29.0, 30.1]: fx.add(drip(800), tt, .4, -.4)
fx.add(riser(.8, 400, 7000), 30.5, .5); fx.add(shimmer(.6), 31.0, .45)
# --- icehouse
fx.add(crackle(4.6), 30.9, .35, .5)
for tt in np.arange(31.0, 34.0, B): fx.add(tick(), tt, .45, -.5)
for k, (a, b2) in enumerate([(31.2, 32.4), (31.8, 33.1), (32.5, 33.7)]):
    for tt in np.arange(a, b2, .18): fx.add(drip(), tt + rng.uniform(0, .06), .18, -.6 + k * .4)
fx.add(whoosh(.35, 500, 5000), 33.9, .5); fx.add(shimmer(1.2), 34.05, .9, .1)
# --- winter day: cutaway + sawmill
fx.add(swish(.7), 34.95, .7); fx.add(wind(5.6), 35.1, .22)
fx.add(lp(noise(5.6), 500) * (.6 + .4 * np.sin(2 * np.pi * .8 * np.arange(int(5.6 * SR)) / SR)), 35.1, .2, .5)  # water wheel
for tt in np.arange(35.0 + .3, 40.6, .8): fx.add(swish(.35) * .6 + bp(noise(.35), 300, 1500) * env(16800, .01, .1) * .5, tt, .5, .4)
for tt in np.arange(38.5, 40.5, .45): fx.add(squeak(), tt, .5, -.3)
fx.add(whoosh(.8, 200, 3000) + bp(pink(.8), 2000, 8000) * .3, 40.35, .8)
# --- beach bar golden
fx.add(waves(7.0), 40.7, .5, -.3); fx.add(murmur(6.8), 40.8, .3, .2); fx.add(gull(), 41.4, .3, .6)
for tt in [42.4, 42.85, 43.3, 43.75]: fx.add(scrape(.5) * .5, tt, .35, .2); fx.add(clink(), tt + .45, .5, .1)
for tt in [43.0, 43.9, 44.3]: fx.add(ting(4200, .6), tt + .45, .25, .3)
fx.add(load('ahh'), 43.4, .45, .1)
fx.add(spit(), 45.3, .75, .3); fx.add(boing(), 45.32, .2, .3)
fx.add(clink(), 46.5, .5, .4)
fx.add(shimmer(.8), 47.3, .7)
# --- study / globe
fx.add(crackle(3.6), 47.6, .15, -.5)
fx.add(whir(2.7), 48.2, .4, .2)
for tt in np.arange(48.3, 50.8, .25): fx.add(tick(), tt, .2, .3)
fx.add(pop(800), 50.82, .6); fx.add(ting(2600, 1.0), 50.85, .4)
fx.add(whoosh(.4, 400, 4000), 50.92, .8, .5)
# --- merchants
fx.add(load('gasp'), 51.5, .65, -.2); fx.add(pop(1000), 51.6, .5, -.5)
fx.add(whoosh(.45, 300, 3500), 52.55, .8, -.3)
# --- finale
fx.add(waves(2.8), 52.75, .35); fx.add(load('cheer'), 52.9, .6, 0); fx.add(murmur(2.6), 52.9, .4)
fx.add(ting(5200, 1.4), 54.0, .5, .3); fx.add(shimmer(1.0), 54.0, .5, .3)
sfx = reverb(fx.b, .9, .12, seed=5)
sfx[int((DUR - .2) * SR):] *= 0

sf.write('audio/music.wav', music.astype(np.float32), SR, subtype='FLOAT')
sf.write('audio/sfx.wav', sfx.astype(np.float32), SR, subtype='FLOAT')
print('ok', music.shape, np.abs(music).max(), np.abs(sfx).max())
