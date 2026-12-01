# Direction Doc — "The Ice King" (Frederic Tudor)

- **Format:** 1080x1920, 30 fps, 55.53 s (1666 frames) — length from the generated voiceover (Kokoro TTS `am_michael`, placeholder voice; drop in your own VO and timings regenerate).
- **Stack:** three.js scene graph rendered per frame on HyperFrames `hf-seek`; captions & audio are HyperFrames clips (GSAP timeline). Render: `npx hyperframes render`.
- **Hard rule from the brief:** *zero hard cuts.* Every scene change is a motivated in-camera transition: whip-pan with motion blur, pass-through-object, sky crane, match-dissolve on shape/colour, particle wipe. A transition compositor renders both scenes and blends over 8-20 frames even when the swap is hidden.

## Beats & timing
| # | sec | line | emotion |
|---|---|---|---|
| 1 | 0.0-5.3 | In 1806 … to the Caribbean. | curiosity, absurd |
| 2 | 5.3-6.8 | Everyone laughed. | ridicule |
| 3 | 6.8-14.6 | plan … into the tropics | determination |
| 4 | 14.6-18.0 | No captain … own ship. | stubborn |
| 5 | 18.0-23.2 | reached Martinique … nobody wanted it. | deflation |
| 6 | 23.2-27.4 | never seen ice … melted on the dock | disaster |
| 7 | 27.4-31.0 | went broke … debtors' prison | rock bottom |
| 8 | 31.0-35.1 | kept experimenting … sawdust | eureka |
| 9 | 35.1-40.7 | packed in sawdust … for free | clever |
| 10 | 40.7-47.6 | made the tropics want it … warm ones | cheeky |
| 11 | 47.6-51.1 | decades later … India | scale, triumph |
| 12 | 51.1-52.7 | Boston called him crazy | irony |
| 13 | 52.7-55.5 | Ice King | payoff |

## Shot list with transitions (all continuous)
| shot | frames | set / light | camera | action | transition OUT (motivation) |
|---|---|---|---|---|---|
| S1 hook | 0-158 | WINTER pond, sunrise | macro on frosted ice with "1806" scratched → rise + arc up to low MS of Tudor | Tudor turns, lifts palm trade card on "Caribbean" (110) | whip-pan right (his glance at the laughing bank) |
| S2 laugh | 150-205 | WINTER bank | low group shot, slight push | 4 merchants laugh, point, slap knees | whip-pan back to Tudor |
| S3 saw | 200-440 | WINTER pond | MS → push to block; block slides at 350 and fills the lens | saws (strokes 273-330), block cracks free (345), glides | **pass-through the ice block** (refraction blur dissolve) |
| S4 wharf | 432-540 | HARBOR Boston, overcast snow | low two-shot push | captain refuses (arms crossed, head shake 450-480); purse slap 495; cap jumps to Tudor 510 | **crane up the mast into the sky** |
| S5 arrive | 528-700 | sky → HARBOR Martinique, noon | sky → crane down to dock, settle MS | locals inspect ice, shrug, turn away (650) | continuous (same set) |
| S6 melt | 690-822 | HARBOR Martinique | MCU kid → wide time-lapse → tilt down into puddle | kid pokes ice, shakes hand (705); melt time-lapse 745-805; Tudor sweats | **puddle match-dissolve** (reflection → jail floor puddle) |
| S7 jail | 815-930 | JAIL night | rise from floor puddle to MS, push to barred window | pockets out (835), moth flutters (845); sits head in hands | **through the window** (moonlit snow bloom) |
| S8 test | 922-1056 | ICEHOUSE interior, candle | lateral slide along 4 crates → punch to sawdust crate | cubes melt in sequence; sawdust cube sparkles on "sawdust" (1023), Tudor's eyes sparkle | **push into the crate wall → cutaway** |
| S9a cutaway | 1050-1145 | ICEHOUSE cutaway | dolly through cross-section, crane out | blocks in sawdust, frost glints, sunbeams | continuous pull-out to exterior |
| S9b sawmill | 1140-1222 | WINTER sawmill, day | arc to the sawmill | worker shovels sawdust onto FREE pile; Tudor wheels barrow | **dive into the sawdust pile → sand** (colour/particle match) |
| S10 bar | 1215-1430 | HARBOR beach bar, golden | rise from sand, low MS → macro of iced glass | glasses slide & clink (1290), bliss faces (1320), warm drink spit (1370) | **push into the ice cube → globe** |
| S11 globe | 1422-1534 | STUDY, lamp | pull back from frosted globe | route line Boston→Calcutta draws, toy ship sails, India pin (1515) | whip-pan |
| S12 crazy | 1528-1582 | WINTER bank | group shot | merchants jaws drop, a hat falls (1560) | **snow-flurry whip** to tropics |
| S13 king | 1576-1666 | HARBOR Martinique, blazing | slow push to MCU, slight orbit | Tudor on ice throne, crown glint (1640), crowd cheers | end on hold (final 6 frames ease to black) |

## Creative review + novelty check
| scene | key elements | script line served | camera | transition | metaphor | only because ref had it (B8)? | matches ref pattern (B1-B6)? | ledger? | repeats earlier in this video? | action |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | pond, 1806 etched ice, palm card | "In 1806…Caribbean" | macro rise→arc | whip | ice vs palm | no | no (ref opens on object at night road — ours: daylight macro rise) | empty | — | keep |
| S2 | merchants | "Everyone laughed" | whip, push | whip | ridicule | no (no ref merchants) | no | — | no | keep |
| S3 | ice saw, block | "cut … sail" | push into block | pass-through ice | product hero | no | no | — | no | keep |
| S4 | brig FAVORITE, captain, purse, cap gag | "No captain… own ship" | low two-shot | mast crane | money talks | no | no | — | no | keep |
| S5 | tropical wharf, locals | "nobody wanted it" | sky crane down | continuous | flop | no | crane-down exists in ref (samurai 3-9) as establishing; ours descends from sky out of a transition → different use | — | no | keep, start from sky |
| S6 | melt time-lapse, puddle | "melted on the dock" | tilt into puddle | puddle match | time-lapse | no | no | — | no | keep |
| S7 | jail, empty pockets, moth | "broke… prison" | rise from puddle | window | broke | prison is in B8 (prisoner video) — but script requires debtors' prison; redesigned: 1810s stone cell, no bunks, no modern bars, moonlit snow window | ref cell is modern breeze-block MS push; ours rises from a puddle | — | no | keep, redesigned |
| S8 | test crates | "kept experimenting… sawdust" | lateral slide + punch | push into crate | experiment | no | no | — | no | keep |
| S9 | cutaway, sawmill | "barely melted… free" | dolly through cutaway | sawdust→sand | cross-section | earth cross-section in B8 (prisoner) — ours is a building wall insulation cutaway; different subject & framing | no | — | no | keep |
| S10 | beach bar, iced drinks | "free drinks… warm ones" | rise from sand, macro | ice→globe | first one's free | no | no | — | no | keep |
| S11 | frosted globe, route | "sailing to India" | pull back | whip | trade route | no | no | — | no | keep |
| S12 | merchants callback | "Boston called him crazy" | whip | snow flurry | callback | no | ref outro = reaction to explosion; ours callback | — | callback of S2 by design | keep |
| S13 | ice throne, crown | "Ice King" | push MCU | end | failure place becomes throne | no | no | — | — | keep |

## Audio plan
- **Music:** original, 112 BPM, plucked/pizzicato + marimba + soft kick/shaker (estimated reference timbre family). Section A (Boston, D Dorian, bars 1-14), B (Martinique, steel-pan-style FM bell, G major calypso pattern, bars 15-23), C (melt + jail, music drops to sparse low pizz, D minor, bars 24-30), D (eureka riser → bright, bars 31-37), E (tropics/bar, calypso returns, bars 38-44), F (finale, full, resolve on D major, bars 45-52).
- **SFX:** ice creak, saw rasp strokes, block crack + slide, whooshes on every whip/crane, coin purse thud, cap pop, gulls/harbour ambience, crowd murmur, drips/melt sizzle, cell door/echo, moth flutter, candle, sparkle on discovery, shovel/sawdust swish, sand swirl, glass clinks, spit, globe spin, crowd cheer, crown ting. Laughs built from TTS "ha ha" voices pitch-shifted.
- **Levels:** VO loudest; music stem mean -22 dB with 3 dB duck under speech; SFX peaks -15 dB; final master ≈ -14 LUFS like refs.

## Risks
Software-GL render speed (mitigated: modest poly counts, 2048 shadow map, preview stills); TTS prosody (placeholder voice); 2D-card edges (MSAA + high-res canvases).
