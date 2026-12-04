"""Original score + SFX for 'The Ice King', synthesized in code (48 kHz stereo).
Cue times come from the same shot timeline as the visuals (shots.js / vo_words.json).
Outputs: audio/music.wav, audio/sfx.wav (unmixed stems, levels set later by mix.py)."""
import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
DUR = 74.8
N = int(DUR * SR) + SR
rng = np.random.default_rng(2024)
BPM = 118; B = 60 / BPM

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


CH = {}
up = lambda n, k=1: n[:-1] + str(int(n[-1]) + k)
# ======================= SFX =======================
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
    for i in range(14): f = rng.uniform(2500, 7000); s = glock(f, .5) * .2; j = int(rng.uniform(0, max(.01, d - .5)) * SR); n_ = max(0, min(len(s), len(out) - j)); out[j:j + n_] += s[:n_]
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


