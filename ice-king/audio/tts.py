"""Phrase-by-phrase Kokoro TTS -> vo.wav (48k mono) + vo_words.json (word timings: exact phrase bounds, words spread by syllables)."""
import re, json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; OUT = sys.argv[2]
k = Kokoro(M + '/kokoro-v1.0.onnx', M + '/voices-v1.0.bin')
script = open('docs/script.txt').read()
say = {'1806': 'eighteen oh six', "debtors'": 'debtors', 'Frederic': 'Frederick'}
lines = [l.strip() for l in script.splitlines() if l.strip()]
SR_OUT = 48000
def syl(w):
    w = re.sub(r'[^a-z]', '', w.lower())
    if w.isdigit() or not w: return 4
    n = len(re.findall(r'[aeiouy]+', w)); n -= w.endswith('e') and n > 1 and not w.endswith(('le','ee'))
    return max(1, n)
audio = [np.zeros(int(.25 * SR_OUT))]; t = .25; words = []; phrases = []
for li, line in enumerate(lines):
    # split into phrases at , : ... . ?
    parts = [p for p in re.split(r'(?<=[,:.?!])\s+|(?<=\.\.\.)\s*', line) if p.strip()]
    for pi, p in enumerate(parts):
        spoken = ' '.join(say.get(w.strip('.,:'), w) if w.strip('.,:') in say else w for w in p.split())
        s, sr = k.create(spoken, voice='am_michael', speed=1.12, lang='en-us')
        # trim silence
        a = np.abs(s); thr = a.max() * .02; nz = np.where(a > thr)[0]; s = s[max(0, nz[0] - 300): nz[-1] + 900]
        x = np.interp(np.arange(int(len(s) * SR_OUT / sr)) * sr / SR_OUT, np.arange(len(s)), s)
        d = len(x) / SR_OUT; ws = p.split(); sy = np.array([syl(w) for w in ws], float); cum = np.concatenate([[0], np.cumsum(sy)]) / sy.sum()
        for i, w in enumerate(ws): words.append({'w': w, 't0': round(t + cum[i] * d, 3), 't1': round(t + cum[i + 1] * d, 3)})
        phrases.append({'text': p, 't0': round(t, 3), 't1': round(t + d, 3), 'line': li})
        audio.append(x); t += d
        gap = .5 if pi == len(parts) - 1 else (.32 if p.endswith('...') else .16 if p.endswith(',') else .26)
        audio.append(np.zeros(int(gap * SR_OUT))); t += gap
y = np.concatenate(audio + [np.zeros(int(.6 * SR_OUT))]); y = y / np.abs(y).max() * 0.89
sf.write(OUT + '/vo.wav', y, SR_OUT, subtype='PCM_16')
json.dump({'duration': round(len(y) / SR_OUT, 3), 'words': words, 'phrases': phrases}, open(OUT + '/vo_words.json', 'w'), indent=1)
print('duration', len(y) / SR_OUT, 'words', len(words))
