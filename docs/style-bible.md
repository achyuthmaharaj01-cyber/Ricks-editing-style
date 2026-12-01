# Style Bible: "2D cutout cast in a lit 3D world" history/mechanism shorts

**Sources (5):** Why Samurai Feared The Flying Thunder (1080x1920, 59.2 s) · The Instinct That Makes You Crash (720x1280, 59.5 s) · How Mine Salting Worked (720x1280, 61.2 s) · How One Cart Stopped an Entire Army (720x1280, 67.0 s) · The Prisoner Who Tunneled Into a Bank (1080x1920, 55.4 s). All 9:16, 30 fps, AAC 44.1 kHz stereo **[measured]**.
**Artifacts:** `analysis/<name>/` (contact_sheet.png, frames/ every 3 s, cuts/, audio_stats.txt, audio_per_second.csv), `analysis/all_strips.jpg` (10 fps strips around every soft scene change), `analysis/palette.py`.

---------------------------------------------------------------------
# SECTION A: STYLE DNA (preserve exactly)

## A1 Art style
- **Core contrast:** flat, hand-drawn **2D cutout characters** (thick ink outline, flat fill + one soft gradient) standing inside a **realistic-stylized 3D game-engine world** (PBR, global-illumination look, volumetric light, DOF). The clash is the look. Characters never become 3D-modelled; the world never becomes flat **[measured, all 5]**.
- **Character planes are lit by the world**: they receive key-light warmth on one side, colored environment rim on the other, cast shadows of world objects (window-light stripes cross their bodies) and **cast soft shadows onto the ground** **[measured: prisoner 24 s, mine 39 s]**.
- **World realism 6/10:** real proportions, real materials (wood grain, stone, brick, grass blades, metal), but slightly toy-clean, saturated, no grime overload. Characters 2/10.
- **Character construction rules** (role-based, not specific people):
  - Head: large near-circle (w:h ≈ 1 : 1.05), ~38-45 % of total character height, off-white **#f7f1e6 – #fcf8ee**, ink outline. Head is ~1.25x torso width.
  - Torso: a rounded "bean/capsule" (superellipse, slightly wider at bottom), clothing-colored, ~30 % of height. Clothing detail painted inside the shape (buttons, belts, stripes, armor dots, collars) with a 1-step darker band at the hem.
  - Limbs: single **stick lines**, ink color, constant width ≈ 1.8 % of frame width at MCU (≈ 4-5 % of head diameter), round caps. Legs very long and thin (≈ 35-40 % of height), straight or with one bend. Hands = small filled ink circles/mittens (Ø ≈ 2.4x limb width); feet = short angled stub or slight foot shape.
  - Face: black dot/oval eyes (often with tiny white specular dot), heavy simple eyebrows (thick tapered strokes), mouth from a small vocabulary: dash, smirk, open grin with teeth row, "O", gritted teeth grid, laugh. Expression swaps on beats. Optional mustache/beard as solid ink shapes. Hair = flat dark-brown cap shape with a glossy white highlight streak.
  - Props/hats/glasses drawn in the same 2D style when worn; handheld objects may be 3D.
  - Personality reads through **eyebrow angle + mouth + head tilt**, deadpan is the default (half-lidded smug/unimpressed), with sharp swings to wide-eyed shock or toothy grin.
- No outlines on the 3D world. Bloom only on emissive sources.

## A2 Color
- **Ink (outline, limbs):** #1a0a05 – #2b1a12 (near-black warm brown) **[measured]**.
- **Skin/face:** #f7f1e6 / #fcf8ee, lit to #fffaf3 on key side, cooled by environment on shadow side **[measured]**.
- **Per-video world palettes [measured]:**
  - Night camp: deep blue-slate #202943 #2a324b #38435f sky + warm firelight earth #593122 #7b5848; key accents (fire, lanterns) orange-yellow.
  - Underground/mine: warm ochre/tan #a78d62 #9a612b #734625 #51311f with darks #301a15.
  - Daylight countryside: grass greens #99b279 #739270, sky blues, white cumulus.
  - Interiors: cool blue walls #8ea2bc #9ec0e2 + warm floor #bb8676, or night blue #061659 #020a3a with magenta-maroon #471926.
- **Rule:** each scene = one dominant temperature (warm OR cool) + one opposite-temperature accent light. Saturation of world mid (S 0.25-0.55); characters' clothing more saturated (teal #449180, orange #e98a2b, red #c8352b, purple #6b3a6e, mustard #d6a23a).
- Gold/emissive story objects pop: #ffd76a → bloom.
- Contrast: mid-high, blacks lifted slightly (darkest values ≈ L 0.12), highlights roll off softly (filmic).

## A3 Materials & textures (procedural recipes)
| family | roughness | metal | notes |
|---|---|---|---|
| wood (planks, crates, barrels) | 0.65-0.8 | 0 | canvas grain texture, plank seams, warm #9a6a3c-#c8945a |
| stone / brick / plaster | 0.85-0.95 | 0 | noise + mortar lines, normal-like shading via bump |
| grass/foliage | 0.8 | 0 | thousands of instanced blades, color variation ±10 % |
| metal (iron, steel) | 0.35-0.5 | 0.8-1.0 | dark #3a3c40, specular highlights |
| gold/brass | 0.25-0.35 | 1.0 | #d8a640, strong env reflection |
| water/ice | 0.05-0.15 | 0 | transmission look via env reflection + Fresnel |
| fabric/rope | 0.9 | 0 | striped canvas textures |
| character cards | 0.85 | 0 | painted canvas texture, alpha-tested, emissive 0.12 so they never go muddy |

## A4 Lighting & atmosphere
- **Key:** strong directional "sun/moon" from a high side (~40-55° elevation), warm (#ffe2b8, ~3.0) by day, cool (#9fb4ff, ~1.2) by night; soft shadows (PCF, radius 3-5).
- **Fill:** hemisphere sky/ground (#bcd4ff / #6b5440, 0.6-1.0).
- **Practicals:** point lights for fires/lanterns/lamps (#ffb060, distance-decay 2) — always at least one in night/interior shots.
- **Atmosphere:** height/distance fog toward horizon color, volumetric god-rays/light shafts in interiors (window beams) **[measured: prisoner, mine, crash]**; floating dust motes/embers.
- **Post:** ACES filmic tone mapping, exposure ~1.0; bloom (threshold 0.85, strength 0.6) on emissives/sky; **shallow DOF** on close shots (background soft, ~f/2.8 feel); slight vignette (0.25); no visible film grain (very fine, 2 %).

## A5 Camera
- Vertical 9:16, **FOV ≈ 40-55° vertical** (24-35 mm feel) for most shots, wide-angle close-ups with mild perspective stretch; ultra-wide for crowds/landscapes [estimated].
- **Low camera** (waist/knee height of characters, 0.6-1.2 m) looking slightly up; ground/grass fills lower third; frequent foreground elements (grass, poles, objects) for depth.
- Always moving: slow push-in or lateral drift (≈ 3-8 % frame scale change per 3 s); occasional orbit; quick **whip/arc moves** on action, short **zoom punch** on punchlines.
- Easing: ease-in-out (cubic-bezier(.45,0,.2,1)) for drifts; ease-out (cubic-bezier(.16,1,.3,1)) for whips/punches.
- Shot sizes: MCU on characters (head fills ~35-45 % width), MS two-shots, wide establishing, extreme macro on mechanisms (hole board, coins, fuse, gold nugget).

## A6 Environment & staging
- Rich set dressing, period-correct props, background extras (small 2D characters) for life.
- Subject centered or slightly off; captions sit over the lower-middle so subject heads sit in the top 55 %.
- Scale: characters ~1.6-1.8 m in world; head readable at all sizes.

## A7 Typography / captions
- **One to two words at a time**, word-synced to VO, center-aligned at **x = 50 %, y ≈ 70 %** of frame height **[measured]**.
- Font: heavy geometric sans (Poppins ExtraBold / Montserrat Black equivalent), **lowercase as spoken with original punctuation**, white #ffffff, black stroke ≈ 0.09 em, soft drop shadow. Cap height ≈ 3.2 % of frame height (≈ 62-70 px at 1080 w).
- No entrance animation (hard swap per word group). No other on-screen text except diegetic signs drawn in the world (signs, labels, dates painted on objects).

## A8 Motion feel
- Characters: **pose-to-pose with snappy holds** — gesture changes in 3-5 frames, ease-out with tiny overshoot; idle breathing bob; blinks every 2-4 s; head tilts on emphasis; stick limbs swing as smooth arcs. Walks are bouncy straight-leg scissor steps.
- Props move physically (rolling, falling, bouncing with squash).
- Rhythm: action punctuates each sentence; between, slow camera drift holds.

## A9 Mood & pacing
- Wry, deadpan, conspiratorial historical comedy; narrator tells a "trick" story with a twist.
- **Shot change ≈ every 2.5-3.5 s (~18-22 per minute) [estimated from contact sheets; detector misses same-palette cuts]**; 55-67 s total; VO dense (~165-175 wpm).

## A10 Sound character
- Loudness of final mix: **mean -17.1 dB (±0.2), max -0.0 to -1.8 dB, -14.1 to -14.3 LUFS, LRA 1.6-2.8 LU** — consistent across all 5 **[measured]**.
- Spectral centroid median 2.2 kHz (p10 1.4 kHz, p90 2.8 kHz) → voice-dominant mix [measured]; music is a low, light bed (pizzicato/plucked, light percussion — **timbre family estimated, please confirm**); frequent soft SFX (whooshes on camera moves, pops/thuds on actions, ambience: wind, crickets, fire, crowd).
- VO: male, energetic, slightly sardonic storyteller, fast.

---------------------------------------------------------------------
# SECTION B: EDITING PATTERNS (observed; do NOT repeat)

## B1 Shot log (abbreviated, representative)
| video | t | size | move | content |
|---|---|---|---|---|
| samurai | 0-3 | wide low | push | iron ball on dark road, camp behind |
| samurai | 3-9 | wide | crane down | camp, campfire, 3 soldiers |
| samurai | 9-21 | MCU / MS | push, orbit | general in red tent, carpet floor |
| samurai | 21-33 | MS | drift | soldiers at night by bench & barrels, bomb dud |
| samurai | 45-54 | macro | rise | fuse coil tube |
| samurai | 57-59 | wide | static | mushroom fireball behind two characters |
| crash | 0-9 | wide | push | lone tree by straight road |
| crash | 12-24 | MS | drift | flashing arrow sign, tow truck, sheriff car |
| crash | 42-57 | POV | push | windshield POV in rain, dashboard |
| mine | 0-12 | MCU | push | rifle, miner on crate in tunnel |
| mine | 18-24 | wide | track | vintage car, pine valley |
| mine | 33-60 | MCU | push | top-hat boss grinning, shotgun of gold, vein reveal |
| cart | 0-21 | macro | rack | hole-board fire cart, arrows |
| cart | 24-45 | MS | push | soldiers at castle wall, rain rampart |
| cart | 45-67 | aerial | crane | army field, arrows fan, explosion |
| prisoner | 0-15 | MS | push | digging with shovel in cell, vault door |
| prisoner | 15-42 | MS/MCU | drift | cafeteria, corridor, cellmate, guards |
| prisoner | 45-55 | MS | track | CCTV monitor, staff screening lane |

## B2 Transition inventory
Hard cuts on phrase boundaries (dominant), whip-pan blur, quick 4-6 frame cross-dissolve, push-through-object, light-flash.

## B3 Camera-move inventory
Slow push-in on character MCU (dominant), lateral drift, crane down onto establishing, macro rise along an object, POV dolly, punch-zoom on punchline.

## B4 Signature compositions (off-limits as hero/open/close)
Lone object on road at night with camp behind; character centered MCU with full moon behind; windshield POV; macro of perforated board firing; vault door with character popping from floor hole; mushroom fireball behind two deadpan characters.

## B5 Gags & metaphors used (off-limits)
Coin-flip/dud bomb bet; flashing "don't hit this tree" arrow sign; sheriff speed sign; magnifying glass on gold; shotgun of gold dust; donut-eating guards; CCTV reveal; X-ray staff lane.

## B6 Intro/outro
Intro: cold-open on the central object + one-line hook question. Outro: twist/reveal line, then abrupt end on a reaction (no CTA card).

## B7 Narrative framework (flexible)
Hook (0-5 s, paradox or bold claim) → context (who/where) → the problem → the clever trick explained mechanically (macro shots) → escalation/consequence → twist or ironic payoff (last 5 s). Retention: a new visual every ~3 s, question lines ("why?"), numbers.

## B8 Content inventory (off-limits by default)
Characters: samurai general w/ red hat & goatee, teal-robed servant, armored soldiers, prisoner with headlamp, sunglasses inmate, guards w/ peaked caps & aviators, sheriff w/ mustache & cowboy hat, tow-truck guy in cap, miner in beanie, top-hat white-suit mine boss w/ rose, bowler-hat inspector with glasses, Chinese soldiers w/ round helmets.
Props: iron bomb ball, fuse coil, cauldron, betting pot, hole-board arrow cart, arrows, rope coil, vault door, shovel, dime/cards, x-ray machine, CCTV, flashing arrow sign, sheriff car, tow truck, speed sign, rifle/shotgun, gold pan, magnifier, mine cart, money briefcase.
Environments: night samurai camp, red war tent, castle wall/gatehouse, rice field battle, prison cell/corridor/cafeteria, bank vault, rural highway with lone tree, gold mine tunnel, frontier assay office.
Metaphors: mushroom-cloud punchline, cross-section of earth tunnel, target-fixation vignette.
