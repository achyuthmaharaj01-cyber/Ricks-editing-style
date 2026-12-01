"""Build caption clips (1-2 words, punctuation-aware) from vo_words.json and inject into index.html."""
import json, re, html
d = json.load(open('audio/vo_words.json')); W = d['words']
chunks, cur = [], []
for i, w in enumerate(W):
    cur.append(w)
    txt = ' '.join(x['w'] for x in cur)
    nxt = W[i + 1] if i + 1 < len(W) else None
    end_punct = re.search(r'[,.?!:]$|\.\.\.$', w['w'])
    gap = (nxt['t0'] - w['t1']) if nxt else 1
    if end_punct or len(cur) == 2 or len(txt) > 9 or gap > .25 or (nxt and len(txt + nxt['w']) > 13):
        chunks.append(cur); cur = []
if cur: chunks.append(cur)
out = []
for i, c in enumerate(chunks):
    t0 = c[0]['t0']; t1 = c[-1]['t1']
    nt = chunks[i + 1][0]['t0'] if i + 1 < len(chunks) else t1 + .4
    end = nt if nt - t1 < .45 else t1 + .3
    text = ' '.join(x['w'] for x in c).replace('...', '…')
    out.append(f'  <div id="cap-{i:03d}" class="cap clip" data-start="{t0:.3f}" data-duration="{end - t0:.3f}" data-track-index="1">{html.escape(text)}</div>')
blk = '\n'.join(out)
s = open('index.html').read()
s = re.sub(r'  <!-- CAPTIONS -->.*?<!-- /CAPTIONS -->\n', '', s, flags=re.S)
s = s.replace('</div>\n<script>window.__timelines', '  <!-- CAPTIONS -->\n' + blk + '\n  <!-- /CAPTIONS -->\n</div>\n<script>window.__timelines', 1)
open('index.html', 'w').write(s); print(len(chunks), 'caption chunks')
