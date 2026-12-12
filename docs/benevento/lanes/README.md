# Benevento at dusk

These comparisons use the same cameras in bb1f4c7 and the revised city.
The detail views of the arch use fixed neutral light. The street views
use production materials in the evening. The animal comparison is between
the first and last sculpts in this change. The previous build had no roaming
cats or dogs. The profile studies use the same pose and lighting.

| View | Earlier | Current |
| --- | --- | --- |
| Winged figures | ![Earlier Winged figures](crown-old.webp) | ![Revised Winged figures](crown.webp) |
| Country face | ![Earlier Country face](north-old.webp) | ![Revised Country face](north.webp) |
| Vault | ![Earlier Vault](vault-old.webp) | ![Revised Vault](vault.webp) |
| Market | ![Earlier Market](Forum-old.webp) | ![Revised Market](Forum.webp) |
| Via Traiana | ![Earlier Via Traiana](approach-old.webp) | ![Revised Via Traiana](approach.webp) |
| Gate yard | ![Earlier Gate yard](yard-old.webp) | ![Revised Gate yard](yard.webp) |
| Doorway | ![Earlier Doorway](DomusFabri-old.webp) | ![Revised Doorway](DomusFabri.webp) |
| Workshop | ![Earlier Workshop](Fabrica-old.webp) | ![Revised Workshop](Fabrica.webp) |
| Palace | ![Earlier Palace](CurtisDucis-old.webp) | ![Revised Palace](CurtisDucis.webp) |
| Parchment | ![Earlier Parchment](parchment-old.webp) | ![Revised Parchment](parchment.webp) |
| Animal study | ![Earlier Animal study](coats-old.webp) | ![Revised Animal study](coats.webp) |
| Ansprand | ![Earlier Ansprand](resident-old.webp) | ![Revised Ansprand](resident.webp) |
| Dialogue | ![Earlier Dialogue](conversation-old.webp) | ![Revised Dialogue](conversation.webp) |
| Hairlines 1–4 | ![Earlier Hairlines 1–4](hair0-old.webp) | ![Revised Hairlines 1–4](hair0.webp) |
| Hairlines 5–7 | ![Earlier Hairlines 5–7](hair1-old.webp) | ![Revised Hairlines 5–7](hair1.webp) |

## Verification

Chromium with SwiftShader, touch input, one device pixel per CSS pixel.
The figures are from the game’s debug counters. GPU frame times on a
physical phone remain unmeasured. Scene streaming, visibility and NPC
animation can change counts between frames. The street captures used
the same camera locations and visited the workshop and market in different
orders. These are single frames.

| Camera | Earlier triangles | Earlier calls | Current triangles | Current calls |
| --- | ---: | ---: | ---: | ---: |
| Porta Aurea, 390 × 844 | 176,006 | 97 | 193,971 | 100 |
| Guard, 390 × 844 | 322,746 | 92 | 312,954 | 96 |
| Dialogue, 390 × 844 | 332,925 | 92 | 312,954 | 96 |
| Curtis Ducis, 390 × 844 | — | — | 261,966 | 108 |
| Approach, 800 × 500 | 284,423 | 99 | 303,198 | 100 |
| Yard, 800 × 500 | 514,567 | 111 | 304,418 | 113 |
| Forum, 800 × 500 | 340,033 | 55 | 188,265 | 58 |
| Curtis Ducis, 800 × 500 | 379,122 | 116 | 379,871 | 118 |
| Domus Fabri, 800 × 500 | 152,752 | 52 | 204,037 | 56 |
| Fabrica, 800 × 500 | 345,075 | 49 | 302,710 | 49 |

The wide palace view exceeds 350,000 triangles. The phone target applies
to 390 × 844. The check at the gate includes opening dialogue.
The standalone arch study reports zero centre-passage intersections from
a horizontal ray at 1.5 m above the road.

- `npx tsx tools/check-lanes.ts` tests the jamb and arch triangle counts,
  clearance of the new verge groups, animal poses and a one-minute walk
  within a bounded test area.
- `npx tsx tools/count-yards.ts` counts 1,348 wall sections, including
  424 openings, and 440 spoil groups. Four very narrow sites have no
  large feature. Those totals exclude the main landmarks.
- `npx tsx tools/check-plan-access.ts` checks 30 connections on the plan.
- `python tools/anso/check.py` checks the seven hair and facial meshes.
- `python tools/animals.py` rebuilds the rest meshes with NumPy and VTK.
- `node tools/bake-trajan-order.mjs city.jpg country.jpg` rebuilds
  the relief from the two full-size [source photographs](../../../public/models/trajan/CREDITS.md).
  The height field is inferred from the photographs. See [art notes](../../REALISM.md)
  and [historical qualifications](../HISTORY.md).
