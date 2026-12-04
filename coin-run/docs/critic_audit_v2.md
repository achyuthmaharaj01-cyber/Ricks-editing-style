# Strict Critic Audit v2 — rendered stills (pipeline frames, 1 s sweep)

| # | issue found on screen | severity | fix applied |
|---|---|---|---|
| 1 | Hook: coin lay flat, camera buried in cardboard; receipt out of frame | critical | coin now spins upright ×1.6 scale and wobbles flat at 1.35 s; box moved onto a porch side-table; camera raised; receipt raised beside the box label |
| 2 | Over-shoulder at teller window: Hero's head blocked Dana | high | camera moved higher/right over the shoulder |
| 3 | Repeat gag: box stack hid Dana | high | hand truck moved to Hero's right for the locked-off shots |
| 4 | Mint van read as a blank white block; camera behind it | high | root cause: rounded-box bevel grew every box ~2 cm per side, burying the livery → helper fixed; crane re-blocked from the side |
| 5 | Van still parked in front of the garage when the door rises | medium | van drives off 20.85–21.55 s |
| 6 | Teller-scatter wide lost two of three tellers | high | windows moved to x = −2.6 / 0 / +2.6; camera pulled back to the doors, 62° |
| 7 | Explainer: bill, coin, PAID slip, truck, card invisible | critical | they were positioned in world space inside a local group (teleported 40 m) → converted to table-local coordinates; props scaled up for phone legibility |
| 8 | "NO CREDIT CARDS" sign hanging over the table the whole explainer | high | hidden until 63.2 s, drops from above frame |
| 9 | MILES tokens too small to read | medium | tokens 1.6× bigger, camera 20 cm closer |
| 10 | Punch card invisible, then blown out | high | same bevel bug (buried in table top); albedo lowered so stamps read |
| 11 | Pruitt buried: only his mouth visible under the pour | high | sunk 0.55 m instead of 0.95, pour spread wider/slower, camera at eye level |
| 12 | Vault: door swung into Dana's path; Dana out of frame | high | door hinges on the far side; camera re-aimed between Dana and the vault |
| 13 | Final exterior washed out by haze and cloud sprites | medium | fog density −45 %, clouds below flight level at 55 % opacity, bloom 0.85→0.5, camera closer to the plane |
| 14 | Gold read greenish under sky reflections | low | warmer albedo, emissive 0.15, env 0.9 |

Re-score after fixes: Hook 8 · Mechanism clarity 8 · Comedy 8 · Rhythm 8 · Continuity 8 · Ending 7 (exterior plane is small; acceptable as the closing wide).
