"""Forced-align docs/script.txt to the user VO with pocketsphinx; writes audio/vo_words.json (words with original spelling)."""
import re, json, wave
from pocketsphinx import Decoder
raw = open('docs/script.txt').read()
orig = raw.split()
d = Decoder(samprate=16000, bestpath=False)
def norm(w):
    w = re.sub(r"[^a-z']", '', w.lower().replace('’', "'"))
    w = w.strip("'")
    for cand in (w, w.replace("'", ''), w.split("'")[0]):
        if cand and d.lookup_word(cand) is not None: return cand
    return w
toks = [norm(w) for w in orig]
d.set_align_text(' '.join(toks))
with wave.open('audio/vo16.wav') as f: audio = f.readframes(f.getnframes())
d.start_utt(); d.process_raw(audio, full_utt=True); d.end_utt()
seg = [(s.word, s.start_frame / 100, s.end_frame / 100) for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '[NOISE]')]
print('aligned', len(seg), 'of', len(orig))
out = []; j = 0
for w, a, b in seg:
    w0 = re.sub(r'\(\d+\)$', '', w)
    while j < len(toks) and toks[j] != w0: j += 1
    if j < len(toks): out.append({'w': orig[j], 't0': round(a, 3), 't1': round(b, 3)}); j += 1
json.dump({'duration': 73.968, 'words': out}, open('audio/vo_words.json', 'w'), indent=0)
print(len(out)); print(out[:6]); print(out[-4:])
