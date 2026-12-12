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
- Run `npx tsx tools/check-tales.ts`. The question trees have 198 replies across 36 roles and five linked stories. Start at Porta Aurea and ask Ansprand about his predecessor, then about the hare. Open the Journal and check for a lead to Domus Audoini. Follow the marker to speak to Aio.
- See the [window and pointer checks](../viewport/README.md), [sources for the woods](../WOODLAND.md) and [historical notes](../HISTORY.md).

The integration sample looking towards Porta Aurea at 390 × 844 reported 128k triangles and 45 draw calls. The 680 × 425 view facing Ansprand at close range reached 524k triangles, and the cathedral view reached 181 calls. These are different views. Software rendering and the capture harness cannot predict iPhone frame rate.

## The winter canopy

The climbing ivy still uses folded geometry with five veins. The twig sprays
above it use the same approach to colour, a shaded fold and a fine lighter
edge. The oak outlines have rounded lobes on either side of a midrib.
The poplar sprays have bare ascending switches. Some oaks retain clusters
of dry leaves, with much sparser foliage on others. These are art choices
for a winter evening. Local evidence is summarised in [WOODLAND.md](../WOODLAND.md).

The earlier shader tried to remove leaves from photographs by comparing
red and blue. When the texture resolution changed, pixels at the ends
of branches sometimes disappeared with the leaves. The new images
contain complete sprays and have a separate silhouette for each winter
state. Two same-size textures serve the whole canopy. A change in
viewing distance does not trigger another texture download.

| Before | After |
|---|---|
| ![Earlier tree crowns](sprays-before.webp) | ![New tree crowns](sprays-after.webp) |
| ![Earlier branches over the ivy](bough-before.webp) | ![New branches over the ivy](bough-after.webp) |

## The arch, the bridge and the cathedral quarter

These views pair shots at identical horizontal coordinates, yaw and pitch.
The walking camera follows the ground, so its elevation changes on the new
slope. The pedestal pair uses the game meshes and lighting shader against
a neutral background to show the underside. The evidence and the
uncertainties are recorded in [HISTORY.md](../HISTORY.md).

### The drop beyond the arch

Looking out along Via Carlo Torre. The arch now follows the street, and the land starts falling just beyond the threshold.

| Before | After |
|---|---|
| ![Earlier view](axis-before.webp) | ![New view](axis-after.webp) |

### Looking back up to the gate

The turned opening and the stepped ground meet at the upper end of the lane.

| Before | After |
|---|---|
| ![Earlier view](climb-before.webp) | ![New view](climb-after.webp) |

### The way to San Modesto

One path runs towards the theatre. The other follows the shoulder of the hill to the chapel. The precise route is inferred.

| Before | After |
|---|---|
| ![Earlier view](fork-before.webp) | ![New view](fork-after.webp) |

### Pruned vines

Twisting trunks rise to the rails. Short spurs grow from the wrapped canes, and the grass follows the uneven soil below.

| Before | After |
|---|---|
| ![Earlier view](wintervines-before.webp) | ![New view](wintervines-after.webp) |

### The curtain wall

The rows of exposed timber plugs and the loose blocks above them are gone.

| Before | After |
|---|---|
| ![Earlier view](plugs-before.webp) | ![New view](plugs-after.webp) |

### The Calore at Sant’Onofrio

Six unequal vaults carry the road over the fuller river. The reconstructed winter waterline here is 1.3 metres higher.

| Before | After |
|---|---|
| ![Earlier view](river-before.webp) | ![New view](river-after.webp) |

### Sant’Ilario, looking up

The curved plaster of the apse meets the vaulted bay. Previously the underside of the roof tiles and a patch of sky were visible.

| Before | After |
|---|---|
| ![Earlier view](apse-before.webp) | ![New view](apse-after.webp) |

### Inside Sant’Ilario

A small chancel and a furnished altar occupy the east end. Ask Marcellus who is buried behind the church.

| Before | After |
|---|---|
| ![Earlier view](hilarius-before.webp) | ![New view](hilarius-after.webp) |

### Below the Iseum

The foundation follows the hillside and supports a level terrace. The dwelling occupies a ruined temple.

| Before | After |
|---|---|
| ![Earlier view](downhill-before.webp) | ![New view](downhill-after.webp) |

### The approach to the sanctuary

The stairs rise to the surviving corner of the portico. The scale of the ruin in AD 700 is conjectural.

| Before | After |
|---|---|
| ![Earlier view](portico-before.webp) | ![New view](portico-after.webp) |

### The underside of the fallen king

Missing surfaces in the scan once let you see into the statue. The new base joins the surviving stone at the rim.

| Before | After |
|---|---|
| ![Earlier view](king-before.webp) | ![New view](king-after.webp) |

### The cathedral aisle

Continuous paving crosses the seam between the nave and the library door.

| Before | After |
|---|---|
| ![Earlier view](pavement-before.webp) | ![New view](pavement-after.webp) |

### The stair at Pacca

The approach descends under the street into a room with four stone graves.

| Before | After |
|---|---|
| ![Earlier view](sancti-before.webp) | ![New view](sancti-after.webp) |

### The Triggio chamber

A blocked arch, clay lamps, and six graves occupy the older masonry.

| Before | After |
|---|---|
| ![Earlier view](triggio-before.webp) | ![New view](triggio-after.webp) |

### The open cemetery

Mounds, memorials and the carved doves recall a Lombard burial custom recorded at Pavia.

| Before | After |
|---|---|
| ![Earlier view](grove-before.webp) | ![New view](grove-after.webp) |

### The roofless cella

From the foot of the stairs the Roman doorway frames the later dwelling.

![The roofless cella](front.webp)

### The chamber beneath Pacca

A small light on the back wall reveals the outlines of earlier blocked openings.

![The chamber beneath Pacca](sanctiroom.webp)

### Marcellus inside the church

The priest remembers his sister Paulina. His story leads to a lamp behind the church.

![Marcellus inside the church](priest.webp)

### The burial ground at Sant’Ilario

Graves and clay lamps follow the curve of the apse.

![The burial ground at Sant’Ilario](rear.webp)
