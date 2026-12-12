# Beneventum in winter

These pairs use the same camera within each study. The plant viewer uses a test stand and brighter light to expose the foliage. Geometry studies omit final textures. The in-game views were captured during integration. The debug overlay in the dialogue screens is optional.

## Common ivy at eye level

The revised climbing leaves have rounded shoulders, a recessed base and a fan of veins. This pair shows the two leaf studies on the same tree.

| Before | After |
|---|---|
| ![Before](ivy-before.webp) | ![After](ivy-after.webp) |

## A few paces back

The lower detail mesh keeps the lobes and follows the same shoots.

| Before | After |
|---|---|
| ![Before](climber-before.webp) | ![After](climber-after.webp) |

## The woodland edge

A controlled woodland plot in the forest viewer. Oaks, ivy and overlapping thickets share the hillside. The central track stays open.

| Before | After |
|---|---|
| ![Before](wood-before.webp) | ![After](wood-after.webp) |

## On the road from Porta San Lorenzo

The fictional household of Felix on the Appian road. The shed faces the cart track.

| Before | After |
|---|---|
| ![Before](farm-before.webp) | ![After](farm-after.webp) |

## Pons Leprosus

Reworked arches and masonry along the Roman crossing.

| Before | After |
|---|---|
| ![Before](bridge-before.webp) | ![After](bridge-after.webp) |

## Porta Sancti Laurentii

The gate from inside the town. Watch the worn masonry around the opening.

| Before | After |
|---|---|
| ![Before](gate-before.webp) | ![After](gate-after.webp) |

## The Forum

The stalls and pottery in the evening light.

| Before | After |
|---|---|
| ![Before](market-before.webp) | ![After](market-after.webp) |

## Sancta Maria

Openings, wall surfaces and candlelight in the episcopal quarter.

| Before | After |
|---|---|
| ![Before](church-before.webp) | ![After](church-after.webp) |

## Winter mist

The mist follows depth through the scene.

| Before | After |
|---|---|
| ![Before](mist-before.webp) | ![After](mist-after.webp) |

## The Roman theatre

A geometry study of the arcades with material colours only.

| Before | After |
|---|---|
| ![Before](arch-before.webp) | ![After](arch-after.webp) |

## A roofless room

Continuous edges around the collapsed roof and doorway.

| Before | After |
|---|---|
| ![Before](house-before.webp) | ![After](house-after.webp) |

## Broken masonry

The same crown profile viewed without texture.

| Before | After |
|---|---|
| ![Before](crest-before.webp) | ![After](crest-after.webp) |

## The stall canopy

The underside and the scalloped edge of the cloth in the geometry viewer.

| Before | After |
|---|---|
| ![Before](awning-before.webp) | ![After](awning-after.webp) |

## The gatekeeper’s story

![Ask Ansprand](ansprand.webp) ![Follow the clue](journal.webp)

## The climbing leaves

![Veins and folds](veins.webp) ![The ground layer](understorey.webp)

## Repeating the checks

- Run `npx tsx tools/trees/check-woodland.ts`. The 131 meshes include ten profiles for climbing ivy, each with three detail levels. The dense test grid held 4,946 bushes, ferns and grass clumps in the cached area, including the plots outside the visible frustum. It also checks exclusions and repeatability after leaving and returning.
- The first frame matters. Populate the foliage batches in the scene's pre-render callback before Three collects visible objects. Check the first view after travelling across town. The previous helper mesh could only run after that collection.
- Run `npx tsx tools/check-crowns.ts`, `tools/check-rooms.ts`, `tools/check-gate-connections.ts`, `tools/check-farmsteads.ts` and `tools/check-travel-points.ts` in turn. These check 239 crown meshes, 782 open rooms, the registered gate line, the three farm approaches and the 66 arrival positions. The gate audit follows the registered v2 outline and its 2.1 m Porta Aurea setback.
- Run `npx tsx tools/check-walkers.ts`. In the 75 second sample of 100 starts, the median path covered 50.3 m. Ordinary walkers cannot pick the 77 exterior test points as routes.
- Run `npx tsx tools/check-tales.ts`. The question trees have 194 replies across 36 roles and five linked stories. Start at Porta Aurea and ask Ansprand about his predecessor, then about the hare. Open the Journal and check for a lead to Domus Audoini. Follow the marker to speak to Aio.
- See the [window and pointer checks](../viewport/README.md), [sources for the woods](../WOODLAND.md) and [historical notes](../HISTORY.md).

The integration sample looking towards Porta Aurea at 390 × 844 reported 128k triangles and 45 draw calls. The 680 × 425 view facing Ansprand at close range reached 524k triangles, and the cathedral view reached 181 calls. These are different views. Software rendering and the capture harness cannot predict iPhone frame rate.
