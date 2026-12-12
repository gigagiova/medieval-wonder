# A winter walk through Benevento

Production comparisons against d9bd91b. The game views use the same target coordinates, with the camera settling on the floor. Actors, lighting, streamed objects and idle poses vary. The montage uses individual frames captured after streaming. The map and mantle are isolated comparisons. New views of the ranges show the finished scene only.

The spaces between existing buildings now contain 782 ruined rooms with 273 shared walls. The room plans cover about 14,399 m² measured between wall centres. The previous generator made 285 rooms with fronts and 568 partial corners. These are procedural counts. See the [historical evidence](../HISTORY.md) and the [Porticus survey](../PORTICUS.md) for the limits of the reconstruction.

Run `npx tsx tools/check-rooms.ts` to sample wall spans and entrances, `npx tsx tools/check-households.ts` for access to the indoor readings, and `npx tsx tools/check-porticus.ts` for the gallery and approach. Run `npx tsx tools/player-motion.ts` for movement on inclines and `npx tsx tools/check-walkers.ts` for town routes. The hundred-start route test uses the street raster. It reached a median of 50.9 m from spawn in 75 s. The separate two-way obstacle case uses a collision mesh.

## The old hay yard

The former straw cone and the property wall are gone. A cart stands ready near the threshing floor. The tall curtain in the distance belongs to the city defences.

![The old hay yard, Earlier](stacks-earlier.webp)
![The old hay yard, Revised](stacks-revised.webp)

## Adjoining rooms

One partition serves the houses on either side. Gables, doorways and broken roof pitches follow the same plan.

![Adjoining rooms, In the game](range-revised.webp)

## At the edge of the lane

The surviving tile courses stop where the rafters have given way.

![At the edge of the lane, In the game](row-revised.webp)

## Curtis Ducis

Gisulf I receives visitors beside the ivory-faced seat. A pair of peacocks flanks a vessel on the hanging.

![Curtis Ducis, Earlier](court-earlier.webp)
![Curtis Ducis, Revised](court-revised.webp)

## St Peter ad Caballum

An oil chandelier lights the chancel screen. The priest stands to the left of the altar.

![St Peter ad Caballum, Earlier](nave-earlier.webp)
![St Peter ad Caballum, Revised](nave-revised.webp)

## The terrace at Santi Quaranta

The sixty-metre gallery has high openings along the south side. Smaller rooms lean against the terrace.

![The terrace at Santi Quaranta, Earlier](ruin-earlier.webp)
![The terrace at Santi Quaranta, Revised](ruin-revised.webp)

## Inside the gallery

Two side passages open to the north. Follow the lamps to the far end.

![Inside the gallery, Earlier](gallery-earlier.webp)
![Inside the gallery, Revised](gallery-revised.webp)

## Kitchen garden

Cabbages, leeks and chard grow on irregular ridges of earth.

![Kitchen garden, Earlier](garden-earlier.webp)
![Kitchen garden, Revised](garden-revised.webp)

## Six letters to a side

The playing spaces spell out a joke from a Roman board in Timgad. This copy in the Forum is imagined.

![Six letters to a side, Earlier](board-earlier.webp)
![Six letters to a side, Revised](board-revised.webp)

## The thief with eight arms

A new marine mosaic in the baths recalls the octopus in Pliny’s story.

![The thief with eight arms, Earlier](bath-earlier.webp)
![The thief with eight arms, Revised](bath-revised.webp)

## At the Iseum

The broken figure is a study of the stone falcons in Benevento’s Egyptian collection.

![At the Iseum, Earlier](falcon-earlier.webp)
![At the Iseum, Revised](falcon-revised.webp)

## The weaver’s room

A weighted warp, bowed timbers and a worn earthen floor.

![The weaver’s room, Earlier](loom-earlier.webp)
![The weaver’s room, Revised](loom-revised.webp)

## The forge

A working hearth and fittings within the old house footprint.

![The forge, Earlier](smith-earlier.webp)
![The forge, Revised](smith-revised.webp)

## The Greek household

Repaired plaster wraps the room. Domestic objects give the space its scale.

![The Greek household, Earlier](home-earlier.webp)
![The Greek household, Revised](home-revised.webp)

## The bakery

The oven has a hollow mouth, and there is room to work in front of it.

![The bakery, Earlier](bakery-earlier.webp)
![The bakery, Revised](bakery-revised.webp)

## Porta Aurea

The Arch of Trajan in its full setting with the reliefs, the architectural order and the adjacent houses.

![Porta Aurea, Earlier](arch-earlier.webp)
![Porta Aurea, Revised](arch-revised.webp)

## At the shoulder

Matched wardrobe test after reshaping and rebaking the mantle.

![At the shoulder, Earlier](mantle-earlier.webp)
![At the shoulder, Revised](mantle-revised.webp)

## The parchment

The sheet occupies the full width. Tap a name or diamond for directions or travel.

![The parchment, Earlier](atlas-earlier.webp)
![The parchment, Revised](atlas-revised.webp)

## The approach

From the player’s eye at 390 × 844.

![The approach, In the game](phone-revised.webp)

## The gatekeeper

A conversation distance from the inner post.

![The gatekeeper, Earlier](gatekeeper-earlier.webp)
![The gatekeeper, Revised](gatekeeper-revised.webp)

## Render checks

| 390 × 844 camera | Previous calls | Current calls | Previous triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Inner gatekeeper | 64 | 94 | 234k | 292k |

The gatekeeper check uses (387.13, 39.24, −224.05) facing back along
the gate. The close actor population varies with streaming. The new
390 × 844 approach at (378.08, 39.54, −217.2) reported 66 calls and 152k
triangles. An isolated weather comparison at the arch kept 26 calls and
73,751 triangles with the old 580 dust points replaced by 1,320 snow
points. A roof-height mask and an underground test both removed every
visible flake. The wardrobe test still uses 9 calls and 92,688 triangles for
the pair. The room check counts 290,390 source triangles across 16 interiors,
down from 344,440 before batching.

Captures used Chromium with software WebGL. The capture harness settled
the stream and character poses with rendering paused between snapshots,
then submitted a complete frame. These are frame geometry counts, independent
of frame rate. No physical iPhone was tested.
