"""'The Coin Run' — original score + SFX (48 kHz stereo). Cue times = shots.js / vo_words.json.
Music: sneaky lounge-swing (upright pizz walking bass, brushes, vibes) → mystery minor → bright ticking explainer → Greek-flavoured button."""
import sys, os, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sndlib import *

B = 60 / 118; BAR = 4 * B
def grid(t0, t1, step): return np.arange(t0, t1 - 1e-6, step)
def vibes(f, d=1.2):  # vibraphone: sine + 4th partial, tremolo
    t = T(d); x = np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 4 * t) * env(len(t), .001, .1)
    return x * env(len(t), .002, d * .5) * (1 + .25 * np.sin(2 * np.pi * 5.5 * t))
def brush(d=.18): x = bp(noise(d), 2500, 9000); return x * env(len(x), .01, .06) * .5
def ride(d=.5): x = hp(noise(d), 6000) + .3 * np.sin(2 * np.pi * 5200 * T(d)); return x * env(len(x), .001, .15) * .35
def bouzouki(f, d=.35): a, b = pluck(f, d, .9), pluck(f * 2.005, d, .9); n = min(len(a), len(b)); return a[:n] + .5 * b[:n]
CHD = {'F6': ['F2', 'A3', 'C4', 'D4'], 'Dm7': ['D2', 'F3', 'A3', 'C4'], 'Gm7': ['G2', 'Bb3', 'D4', 'F4'], 'C7': ['C2', 'Bb3', 'E4', 'G4'], 'Bb6': ['Bb1', 'D3', 'F3', 'G3'],
       'Am': ['A1', 'C3', 'E3', 'A3'], 'E7': ['E2', 'G#3', 'D4', 'B3'], 'Dm': ['D2', 'F3', 'A3', 'D4'], 'Bbmaj7': ['Bb1', 'D3', 'F3', 'A3'], 'D': ['D2', 'F#3', 'A3', 'D4'], 'G': ['G2', 'B3', 'D4', 'G4'], 'A7': ['A1', 'C#3', 'G3', 'E4']}
mus = Track()

def swing(t0, t1, prog, g=1.0, vib=None, busy=1.0):
    for bi, bt in enumerate(grid(t0, t1, BAR)):
        ch = CHD[prog[bi % len(prog)]]; root = ch[0]
        walk = [root, up(root, 0), ch[1], ch[2]] if bi % 2 == 0 else [root, ch[2], ch[1], ch[3]]
        for k in range(4):
            tt = bt + k * B
            if tt < t1: mus.add(pizz(walk[k] if k else root, .5, .3), tt, .55 * g, -.15)
        for k in range(4):  # swung ride + brushes on 2 & 4
            tt = bt + k * B
            if tt < t1: mus.add(ride(), tt, .22 * g * busy, .4); mus.add(ride(.3), tt + B * .66, .14 * g * busy, .4)
            if k % 2 and tt < t1: mus.add(brush(), tt, .45 * g, -.3)
        if bt < t1:
            for i, n in enumerate(ch[1:]): mus.add(vibes(hz(n), BAR * .9), bt + B * (.66 if bi % 2 else 0), .05 * g, .3 - i * .15)
    if vib:
        for tt, n, d in vib:
            if t0 <= tt < t1: mus.add(vibes(hz(n), d + .5), tt, .22 * g, .15)

# A — porch + bank (sneaky swing in F)
mA = [(0, 'C5', .5), (.66, 'A4', .3), (1, 'C5', .5), (2, 'D5', .4), (2.66, 'C5', .3), (3, 'A4', 1.0), (4, 'F4', .5), (4.66, 'G4', .3), (5, 'A4', .5), (6, 'C5', 1.2), (8, 'D5', .5), (8.66, 'F5', .3), (9, 'E5', .5), (10, 'C5', .5), (11, 'A4', 1.2), (12, 'G4', .4), (12.66, 'A4', .3), (13, 'C5', .4), (14, 'Bb4', .4), (14.66, 'A4', .3), (15, 'G4', .9)]
vA = [(1.1 + r * 16 * B + b * B, n, d) for r in range(2) for b, n, d in mA]
swing(1.1, 14.5, ['F6', 'Dm7', 'Gm7', 'C7'], g=.9, vib=vA)
mus.add(cymbal(1.0, True), 3.0, .08)
# B — repeat gag + home (same groove, brighter)
swing(14.5, 25.6, ['F6', 'Bb6', 'Gm7', 'C7'], g=.95, vib=[(14.5 + r * 16 * B + b * B, up(n, 0), d) for r in range(2) for b, n, d in mA])
for i, n in enumerate(['C5', 'D5', 'F5', 'A5']): mus.add(vibes(hz(n), .6), 21.05 + i * .12, .14)
# C — tellers scatter: double-time comic chase
for tt in grid(25.8, 29.65, B / 2):
    mus.add(pizz(['F3', 'A3', 'C4', 'A3', 'G3', 'Bb3', 'D4', 'Bb3'][int((tt - 25.8) / (B / 2)) % 8], .25, .6), tt, .42, .2); mus.add(brush(.1), tt, .35, -.3)
for tt in grid(25.8, 29.65, B): mus.add(kick(), tt, .3)
for i, n in enumerate(['F5', 'E5', 'Eb5', 'D5', 'Db5', 'C5']): mus.add(brass(hz(n), hz(n), .2, 0), 27.0 + i * .2, .07)
# "But it gets weirder" — music drops, detuned low swell
mus.add(pad([hz('D2'), hz('Ab2')], 1.5, .1, .6, 500), 29.7, .14)
for f in (hz('D5'), hz('Ab5')): mus.add(vibes(f, 1.4) * np.linspace(0, 1, int(1.4 * SR)) ** 2, 29.7, .12)
# D — mystery in D minor 30.9-45.2 (convoy, wrapped deposits, hallway, mountain)
def mystery(t0, t1, g=1.0):
    for bi, bt in enumerate(grid(t0, t1, BAR)):
        ch = CHD[['Dm', 'Bbmaj7', 'Gm7', 'A7'][bi % 4]]
        for k, bb in enumerate([0, 1.5, 2, 3.5]):
            if bt + bb * B < t1: mus.add(pizz(ch[0] if k % 2 == 0 else up(ch[0], 1), .45, .25), bt + bb * B, .55 * g, -.1)
        for k in range(8):
            if bt + k * B / 2 < t1: mus.add(tick(), bt + k * B / 2, .25 * g, .5)
        if bt < t1:
            for i, n in enumerate(ch[1:]): mus.add(vibes(hz(n), BAR), bt, .045 * g, .2 - i * .2)
mystery(30.9, 43.4, 1.0)
for i, tt in enumerate(grid(31.0, 43.2, B * 2)): mus.add(vibes(hz(['A4', 'F4', 'D5', 'C#5', 'E5', 'D5', 'A4', 'Bb4'][i % 8]), 1.0), tt, .16, .1)
mus.add(cymbal(2.2, True), 41.2, .08); mus.add(pad([hz('D3'), hz('F3'), hz('A3')], 2.3, 1.2, .3, 1400), 41.2, .08)
for n in ['D3', 'Ab3', 'D4']: mus.add(brass(hz(n), hz(n), .5, 0), 43.45, .08)
mus.add(timp(hz('D2'), 1.0), 43.45, .35)
# E — explainer 45.3-59.6: bright, ticking, F major; accents on each step
swing(45.4, 59.5, ['F6', 'C7', 'Bb6', 'C7'], g=.85, busy=.7)
for tt in [46.0, 49.25, 50.35, 52.3, 54.4, 57.0, 58.6]: mus.add(vibes(hz('F5'), .8) + vibes(hz('A5'), .8) * .7 + vibes(hz('C6'), .8) * .5, tt, .1, .2)
mus.add(glock(hz('C6'), 1.2) + glock(hz('F6'), 1.2), 54.4, .12)
# F — Pruitt buried / Card Co stab 59.6-62.9
for n in ['F3', 'B3', 'F4']: mus.add(brass(hz(n), hz(n) * .94, .7, 5), 59.95, .07)
mus.add(timp(hz('F1'), .8), 59.95, .35)
for i, n in enumerate(['C6', 'A5', 'F5', 'D5', 'C5']): mus.add(vibes(hz(n), .5), 61.65 + i * .22, .12, .3)
# G — Mint stops / teller dragging: slower, lighter, a little sad-funny
swing(63.0, 69.3, ['Dm7', 'Gm7', 'C7', 'F6'], g=.7, busy=.4)
mus.add(brass(hz('Bb3'), hz('A3'), .5), 64.8, .09); mus.add(timp(hz('F2'), .7), 64.8, .3)
for i, tt in enumerate(grid(66.7, 69.3, B * 2)): mus.add(pizz(['D3', 'C3', 'Bb2', 'A2'][i % 4], .9, .2), tt, .5)
# H — the button: Greek-flavoured bouzouki over D, accelerating, resolve
mus.add(pad([hz('D3'), hz('A3'), hz('D4'), hz('F#4')], 5.4, 1.0, 1.2, 2400), 69.4, .1)
pat = ['D4', 'E4', 'F#4', 'G4', 'A4', 'G4', 'F#4', 'E4']; tt = 69.6; i = 0
while tt < 74.1: step = max(.12, .32 - (tt - 69.6) * .045); mus.add(bouzouki(hz(pat[i % 8]), .3), tt, .32, .15); mus.add(pizz('D2' if i % 4 == 0 else 'A2', .3, .3), tt, .35 if i % 2 == 0 else 0) if i % 2 == 0 else None; tt += step; i += 1
mus.add(cymbal(2.0, True), 72.6, .1)
for n in ['D4', 'F#4', 'A4', 'D5']: mus.add(bouzouki(hz(n), 1.2), 74.1, .3); mus.add(vibes(hz(n), 1.0), 74.1, .1)
mus.add(timp(hz('D2'), 1.2), 74.1, .45)
music = reverb(mus.b, 1.3, .2)
fe = int((DUR - .3) * SR); music[fe:] *= np.linspace(1, 0, len(music) - fe)[:, None] ** 2

# ======================= SFX =======================
fx = Track()
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def coin_spin(d=1.4):  # metallic whirr speeding up as it falls
    t = T(d); f = 9 + 30 * (t / d) ** 2; am = .5 + .5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)); x = (sum(np.sin(2 * np.pi * fr * t) for fr in (2900, 4400, 6100)) / 3) * am * np.minimum(1, t * 8)
    return x * .5 + hp(noise(d), 6000) * am * .1
def coin_drop(): return S(clink() * .7, ting(5400, .4) * .4)
def rattle(d): t = T(d); x = bp(noise(d), 200, 1800) * (.55 + .45 * np.sign(np.sin(2 * np.pi * 7 * t))); return x * .5
def steps(t0, t1, rate, g=.4, pan=0):
    for tt in np.arange(t0, t1, 1 / rate): fx.add(lp(noise(.08), 900) * env(3840, .002, .025), tt, g, pan)
def beep(f=1000, d=.25): t = T(d); return np.sign(np.sin(2 * np.pi * f * t)) * env(len(t), .005, d, .8, .02, hold=d - .03) * .25
def rumble(d): t = T(d); return lp(noise(d), 180) * (.6 + .4 * np.sin(2 * np.pi * 11 * t)) * np.minimum(1, t * 5) * np.minimum(1, (d - t) * 5)
def crinkle(d=.6): out = np.zeros(int(d * SR)); [out.__setitem__(slice(j, j + 400), out[j:j + 400] + hp(noise(400 / SR), 3000) * env(400, .0002, .002) * rng.uniform(.2, 1)) for j in (rng.integers(0, len(out) - 400, 60))]; return out
def page(d=.45): x = bp(pink(d), 1500, 7000); t = np.linspace(0, 1, len(x)); return x * np.sin(np.pi * t) * (.6 + .4 * np.sign(np.sin(t * 60)))
def swipe(): return S(whoosh(.18, 2000, 7000) * .6, beep(2200, .12))
def stamp(): return S(thud(.25) * .9, lp(noise(.05), 2000) * env(2400, .001, .01) * .4)
def slam(): return S(thud(.4), hp(noise(.2), 800) * env(9600, .001, .04) * .6)
def hum(d): t = T(d); return lp(noise(d), 300) * .4 + np.sin(2 * np.pi * 110 * t) * .05
def buzz(d): t = T(d); return np.sign(np.sin(2 * np.pi * 120 * t)) * .15 * (np.sin(t * 40) > 0)
def chaching(): return S(ting(3200, .5) * .6, ting(4600, .7) * .6, lp(noise(.05), 3000) * env(2400, .001, .01) * .5)
def plane_tok(): return S(whoosh(.25, 1500, 5000) * .3, ting(rng.uniform(5000, 7000), .2) * .3)

# porch hook
fx.add(coin_spin(1.4), 0.0, .55, .1); fx.add(coin_drop(), 1.35, .9, .1); fx.add(page(.3), 2.3, .5, .3); fx.add(whoosh(.35, 400, 4000), 3.5, .8, .5)
fx.add(lp(pink(3.7), 2000) * .15, 0, .3)  # outdoor air
# ramp + bank
fx.add(rattle(2.3), 3.7, .6, -.2); steps(3.8, 5.9, 3.8, .35, -.3)
fx.add(S(whoosh(.5, 300, 2500), page(.5) * .3), 5.85, .8); fx.add(murmur(8.7), 5.95, .35, .1)
fx.add(boing(), 11.88, .2, .2); fx.add(pop(800), 11.9, .3, .2)
steps(12.7, 14.6, 3.5, .3, .2); fx.add(rattle(1.9), 12.7, .4, .2)
fx.add(shimmer(.4), 14.35, .35)
# repeat gag
fx.add(murmur(3.1), 14.5, .25); fx.add(page(.35), 15.85, .6, .4); fx.add(shimmer(.4), 15.8, .3)
fx.add(page(.6) * 1.4, 17.15, .9)
# home: van, boxes, garage, coin flick
for i in range(4): fx.add(beep(1050, .28), 17.4 + i * .4, .45, .4)
fx.add(rumble(1.6), 17.3, .55, .3); fx.add(thud(.3), 18.95, .6, .3); fx.add(creak(.4), 19.0, .4, .3)
for i in range(12): fx.add(thud(.25) * .7, 19.35 + i * 1.6 / 12, .45, -.3 + (i % 3) * .2)
fx.add(rumble(.9), 20.85, .45, .5)
fx.add(S(rattle(.75) * 1.2, rumble(.75)), 21.05, .6, 0)
for i in range(14): fx.add(thud(.2) * .6, 21.3 + 1.6 * (1 - (1 - i / 14) ** 1.4), .4, (i % 3 - 1) * .4)
fx.add(ting(5600, .6), 24.0, .6, .1); fx.add(clink(), 24.5, .8, -.3)
# tellers scatter
fx.add(whoosh(.35, 300, 4000), 25.65, .8, -.5); fx.add(murmur(4.0), 25.7, .25); fx.add(rattle(1.7), 25.9, .35)
fx.add(thud(.3), 27.25, .6, -.4); fx.add(S(pop(1000), clink() * .4), 27.65, .6, .4); steps(28.2, 29.3, 9, .3, -.5)
fx.add(buzz(1.0), 29.75, .5); fx.add(whoosh(1.0, 100, 600) * 1.3, 29.65, .5)
fx.add(whoosh(.8, 300, 2500), 30.9, .7, .3); fx.add(lp(pink(3.8), 1200) * .4, 30.9, .35); fx.add(rattle(3.6) * .6, 31.0, .3, -.2)
# wrapped deposits, hallway, mountain
fx.add(crinkle(.8), 34.6, .8, .1); fx.add(crinkle(.5), 35.3, .6, .1); fx.add(shimmer(.5), 35.5, .4)
fx.add(whoosh(.7, 300, 2000), 37.55, .6); steps(38.0, 40.3, 2.2, .2)
for tt in np.arange(40.0, 45.3, .07): fx.add(clink() * rng.uniform(.15, .5), tt + rng.uniform(0, .05), .35, rng.uniform(-.6, .6))
fx.add(boing() * .6, 43.45, .3)
# explainer
fx.add(whoosh(.35, 400, 4000), 45.15, .8, .5); fx.add(lp(pink(14.4), 900) * .12, 45.3, .3)
fx.add(swipe(), 45.95, .7, -.2)
for i in range(18): fx.add(plane_tok(), 46.1 + i * 2.2 / 18, .5, -.3)
for a in (49.2, 50.3): fx.add(page(.3) * .6, a, .5); fx.add(chaching(), a + .35, .55, .1)
fx.add(lp(noise(.9), 1500) * .3 * (.5 + .5 * np.sin(2 * np.pi * 30 * T(.9))), 50.9, .45, .3)
fx.add(coin_drop(), 52.45, .7, .2); fx.add(page(.4) * .6, 53.2, .5, .3)
fx.add(creak(.6) * .7, 53.7, .5); fx.add(ting(3000, 1.0), 54.4, .6)
fx.add(lp(noise(.5), 1200) * .2, 55.4, .4)
fx.add(coin_drop(), 56.75, .5, -.2)
for a in (57.0, 58.6): fx.add(stamp(), a, .8, -.2)
# Pruitt buried / Card Co planes / NO CREDIT CARDS
fx.add(whoosh(.35, 400, 4000), 59.55, .8, -.5)
for tt in np.arange(59.85, 61.4, .03): fx.add(clink() * rng.uniform(.2, .6), tt + rng.uniform(0, .02), .35, rng.uniform(-.7, .7))
fx.add(whoosh(.35, 400, 4000), 61.25, .8, .5)
for i in range(16): fx.add(whoosh(.2, 1500, 6000) * .4, 61.6 + i * .075, .5, rng.uniform(-.5, .5))
fx.add(whoosh(.3, 200, 2000), 64.45, .6); fx.add(slam(), 64.8, .9); fx.add(tick() * 3, 65.5, .5, -.3); fx.add(clink() * .5, 65.55, .4)
# vault drag
fx.add(shimmer(.4), 66.5, .3)
fx.add(bp(noise(2.6), 150, 900) * .5 * (.6 + .4 * np.sin(2 * np.pi * 1.2 * T(2.6))), 66.6, .55, -.2)
steps(66.7, 69.2, 1.6, .35, -.2); fx.add(lp(noise(2.9), 120) * .5, 66.6, .3)
# sky
fx.add(whoosh(.6, 200, 2500), 69.3, .7); fx.add(hum(3.4), 69.4, .45)
fx.add(S(pop(1400) * .6, tick()), 70.22, .5, .3); fx.add(clink(), 72.45, .7, .3)
fx.add(S(whoosh(.5, 300, 3000), lp(pink(2.1), 600) * .6), 72.7, .7); fx.add(S(ting(7000, 1.0) * .6, shimmer(.6) * .4), 74.1, .5, .3)
sfx = reverb(fx.b, .8, .1, seed=5); sfx[int((DUR - .15) * SR):] *= 0

sf.write('audio/music.wav', np.nan_to_num(music).astype(np.float32), SR, subtype='FLOAT')
sf.write('audio/sfx.wav', np.nan_to_num(sfx).astype(np.float32), SR, subtype='FLOAT')
print('ok', np.abs(music).max(), np.abs(sfx).max())
