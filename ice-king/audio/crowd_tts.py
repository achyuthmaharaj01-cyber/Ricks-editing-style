"""Crowd laugh / cheer / gasp beds from several Kokoro voices (pitch-shifted, layered)."""
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; k = Kokoro(M + '/kokoro-v1.0.onnx', M + '/voices-v1.0.bin')
SR = 48000
def say(txt, v, sp):
    s, sr = k.create(txt, voice=v, speed=sp, lang='en-us' if v[0] == 'a' else 'en-gb')
    return np.interp(np.arange(int(len(s) * SR / sr)) * sr / SR, np.arange(len(s)), s)
def shift(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x)
def layer(lines, dur, seed):
    r = np.random.default_rng(seed); out = np.zeros((int(dur * SR), 2))
    for txt, v, sp, pf, off, g in lines:
        x = shift(say(txt, v, sp), pf) * g; i = int(off * SR); n = min(len(x), len(out) - i); pan = r.uniform(-.7, .7)
        out[i:i + n, 0] += x[:n] * (1 - pan) * .7; out[i:i + n, 1] += x[:n] * (1 + pan) * .7
    return out / np.abs(out).max() * .9
laugh = layer([('Ha ha ha ha ha!', 'am_michael', 1.25, 1.05, 0, 1), ('Hahaha ha ha!', 'bm_george', 1.3, .92, .08, .9), ('Ho ho ho ho!', 'am_adam', 1.2, .85, .15, .8), ('Ha ha ha ha!', 'bm_lewis', 1.35, 1.1, .05, .8), ('Heh heh heh heh!', 'am_eric', 1.3, 1.0, .2, .7)], 2.2, 1)
cheer = layer([('Hooray!', 'af_heart', 1.1, 1.0, 0, 1), ('Yeah!', 'am_michael', 1.0, .95, .1, 1), ('Woo hoo!', 'af_bella', 1.2, 1.05, .25, .8), ('Hooray!', 'bm_george', 1.0, .9, .4, .8), ('Yeah! Yeah!', 'am_puck', 1.2, 1.1, .6, .8), ('Long live the king!', 'bm_fable', 1.15, 1.0, .9, .9), ('Wooo!', 'af_nicole', 1.0, 1.1, 1.2, .7)], 3.2, 2)
gasp = layer([('Huh?!', 'am_michael', 1.0, 1.0, 0, 1), ('What?!', 'bm_george', 1.1, .9, .05, 1), ('Oh!', 'am_adam', 1.0, .85, .1, .8), ('Whoa!', 'bm_lewis', 1.0, 1.05, .12, .8)], 1.4, 3)
ahh = layer([('Ahhh.', 'af_heart', .9, 1.0, 0, 1), ('Mmmm!', 'am_michael', .9, 1.0, .4, .9), ('Ahh!', 'af_bella', .9, 1.05, .9, .8)], 2.2, 4)
for n, x in [('laugh', laugh), ('cheer', cheer), ('gasp', gasp), ('ahh', ahh)]: sf.write(f'audio/fx_{n}.wav', x, SR, subtype='PCM_16'); print(n, len(x) / SR)
