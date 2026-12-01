# The Ice King — three.js + HyperFrames short (9:16, 30 fps, 55.5 s)

Built from the reference set analysed in `../docs/style-bible.md` (5 videos → Style DNA: flat 2D cutout cast with thick ink outlines living as lit cards inside a realistic-stylised 3D world).

## Layout
```
index.html              HyperFrames composition: WebGL canvas + 87 word-synced caption clips + mixed audio clip
src/engine.js           render pipeline: HDR MSAA x4 -> depth-of-field -> transition compositor -> 5-level bloom -> ACES grade
src/kit.js              Style DNA in code: easing, PRNG, procedural textures, materials, sky, lights, beams, particles
src/cast.js             2D character system (construction rules, 19 expressions, IK stick limbs, props, pose-to-pose easing)
src/props.js            procedural props built for this script (pond ice, pines, birches, brig FAVORITE, wharf, ice house cutaway...)
src/sets/*.js           winter pond+ice house+sawmill, Boston wharf, Martinique wharf+beach bar+throne, jail, icehouse lab, globe study
src/shots.js            the edit: 10 continuous camera shots + 9 motivated transitions (zero hard cuts)
src/main.js             director: picks shot(s) for time t, renders on HyperFrames `hf-seek`
audio/tts.py            phrase-by-phrase Kokoro voiceover + word timings (placeholder voice)
audio/synth.py          original score + all SFX synthesised in numpy/scipy
audio/mix.py            ducking, level targets, limiter
audio/captions.py       1-2-word caption chunks -> index.html
docs/                   script, visual bible, direction doc
```

## Run
```bash
npm install
npx hyperframes preview          # studio
npx hyperframes render -o out/ice_king.mp4 -q high -w 4
```
Dev stills through the same pipeline: `node dev/still.mjs /tmp/st 3.4 20.5 54.8`.

## Swap in your own voiceover
Replace `audio/vo.wav`, regenerate `audio/vo_words.json` (word timings), then `python3 audio/captions.py && python3 audio/mix.py`. Shot timings live in `src/shots.js`.
