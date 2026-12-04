"""Level-match stems to targets, duck music under VO, sum, safety-limit. Prints ffmpeg-compatible measurements."""
import numpy as np, soundfile as sf
SR = 48000
db = lambda x: 20 * np.log10(max(x, 1e-12))
def mean_db(x): return 10 * np.log10((x.astype(np.float64) ** 2).mean() + 1e-20)   # ffmpeg volumedetect convention
def peak_db(x): return db(np.abs(x).max())
vo, _ = sf.read('audio/vo.wav'); vo = np.stack([vo, vo], 1) if vo.ndim == 1 else vo
mu, _ = sf.read('audio/music.wav'); fx, _ = sf.read('audio/sfx.wav')
N = min(len(mu), len(fx)); N = max(N, len(vo)); pad = lambda x: np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N]
vo, mu, fx = pad(vo), pad(mu), pad(fx)
# VO: broadcast-style compression (thr -14 dBFS rel, 4:1, 5 ms / 90 ms), then mean -17 dB, then peak-safe
def compress(x, thr_db, ratio, att=.005, rel=.09):
    lv = np.abs(x).max(1); e = np.zeros_like(lv); c = 0.; aa, rr = np.exp(-1 / (SR * att)), np.exp(-1 / (SR * rel))
    for i in range(len(lv)): v = lv[i]; c = v + (c - v) * (aa if v > c else rr); e[i] = c
    over = np.maximum(0, 20 * np.log10(e + 1e-9) - thr_db); g = 10 ** (-over * (1 - 1 / ratio) / 20); return x * g[:, None]
def limit(x, ceil_db, look=.004, rel=.06):
    lim = 10 ** (ceil_db / 20); a = np.abs(x).max(1); gr = np.minimum(1, lim / np.maximum(a, 1e-9)); L = int(look * SR)
    from numpy.lib.stride_tricks import sliding_window_view as sw
    gm = np.concatenate([np.ones(L), gr, np.ones(L)]); gm = sw(gm, 2 * L + 1).min(1)
    out = np.empty_like(gm); c = 1.; r = np.exp(-1 / (SR * rel))
    for i in range(len(gm)): v = gm[i]; c = v if v < c else v + (c - v) * r; out[i] = c
    return x * out[:, None]
vo *= 10 ** ((-18.0 - mean_db(vo)) / 20)
vo = compress(vo, -14, 3, .002, .08)
for _ in range(3): vo *= 10 ** ((-18.0 - mean_db(vo)) / 20); vo = limit(vo, -2.0)
# duck envelope from VO (attack 60 ms, release 300 ms), depth 3 dB
lev = np.abs(vo).max(1); blk = 480; nb = len(lev) // blk + 1
act = np.array([lev[i * blk:(i + 1) * blk].max() if i * blk < len(lev) else 0 for i in range(nb)]) > 10 ** (-38 / 20)
g = np.ones(nb); cur = 1.0; tgt_lo = 10 ** (-3 / 20)
a_c, r_c = np.exp(-blk / SR / .06), np.exp(-blk / SR / .3)
for i in range(nb): tgt = tgt_lo if act[i] else 1.0; c = a_c if tgt < cur else r_c; cur = tgt + (cur - tgt) * c; g[i] = cur
duck = np.interp(np.arange(N), np.arange(nb) * blk, g)[:, None]
mu = mu * duck
for _ in range(6): mu *= 10 ** ((-22.0 - mean_db(mu)) / 20)
for _ in range(3): fx *= 10 ** ((-15.0 - peak_db(fx)) / 20)
mix = vo + mu + fx
pk = peak_db(mix)
# safety: soft-knee limiter at -1 dBFS only where needed
mix = limit(mix, -1.0)
sf.write('audio/music_mixed.wav', mu.astype(np.float32), SR, subtype='FLOAT'); sf.write('audio/sfx_mixed.wav', fx.astype(np.float32), SR, subtype='FLOAT'); sf.write('audio/vo_mixed.wav', vo.astype(np.float32), SR, subtype='FLOAT')
sf.write('audio/mix.wav', mix, SR, subtype='PCM_24')
for n, x in [('voice', vo), ('music', mu), ('sfx', fx), ('mix', mix)]: print(f'{n:6s} mean {mean_db(x):6.1f} dB   peak {peak_db(x):6.1f} dB')
print('pre-limit sum peak', round(pk, 1))
