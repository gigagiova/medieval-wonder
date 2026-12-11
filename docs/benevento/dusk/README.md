# Beneventum at dusk • 11 December 2026

[Start screen](journey-title.webp) · [First steps](journey-start.webp) · [Phone map](journey-plan.webp) · [Desktop map](journey-desktop-map.webp) · [First journal entry](journey-clue.webp)

## View comparisons

The links below show the original build at e437a69 and the new pass from the same named camera positions and directions. Counts are triangles and draw calls from the renderer’s `?debug` statistics in Chromium with SwiftShader, touch enabled, device scale 1. All street views are 390 × 844 unless marked wide. The wide view is 1280 × 760. The performance text was hidden for the new captures. These are individual frames. Stream timing, simulation steps after landing and visible characters can differ. The counts describe the work submitted to WebGL. No device frame rate or peak memory result can be inferred from them.

| View | Original triangles / calls | Revised triangles / calls |
| --- | ---: | ---: |
| Porta Aurea | [160,694 / 131](arch-before.webp) | [195,407 / 121](arch.webp) |
| Curtis Ducis | [291,376 / 145](court-before.webp) | [271,395 / 105](court.webp) |
| Episcopium | [212,946 / 67](precinct-before.webp) | [203,469 / 59](precinct.webp) |
| Ad Caballum | [188,346 / 78](chapel-before.webp) | [219,306 / 66](chapel.webp) |
| Forum | [190,327 / 55](market-before.webp) | [235,880 / 47](market.webp) |
| Orchard of the future Santa Sofia | [49,855 / 45](orchard-before.webp) | [47,771 / 33](orchard.webp) |
| Pons Leprosus | [73,710 / 66](bridge-before.webp) | [92,286 / 53](bridge.webp) |
| Porta Aurea, wide | [193,167 / 90](wide-before.webp) | [241,814 / 79](wide.webp) |
| Map at Porta Aurea | [Original](map-before.webp) | [Paper plan](map.webp) |
| Entry | [Original](title-before.webp) | [New illustration](title.webp) |

The [earlier paper layout](map-with-search.webp) and [current sheet](map.webp) show the same 390 × 844 viewport. Removing the search field increased the height of the paper from 428 to 479 pixels. Select a destination directly on the sheet or in the list of nearby places.

The matched paper map uses the isolated map test scene at the original Porta Aurea coordinates. It draws the registered plan without loading the forest population. The [phone](journey-plan.webp) and [desktop](journey-desktop-map.webp) captures at the top come from the running game and include the trees.

The seven matched phone views are within the project's target of about 350,000 triangles and 130 calls. Added details cost triangles in several views. Fewer separate fire draws, distance culling, selective character loading and a smaller light filter chain help contain the cost. The title and map use ordinary browser UI. World rendering pauses when browsing the sheet or reading.

## Additional views

| Place | Triangles / calls | Detail |
| --- | ---: | --- |
| [Nux Sacra](stump.webp) | 129,158 / 56 | Stump, votives and reaching roots |
| [Domus Audoini](house.webp) | 122,900 / 38 | Hearth, chain, cooking pot and timber chest |
| [Sancta Maria](cathedral.webp) | 207,949 / 81 | Altar, cross, beams and chandelier |
| [Fabrica](workshop.webp) | 215,706 / 37 | Workshop seen through the doorway |
| [Ad Caballum](door.webp) | 179,066 / 55 | Revised arrival point facing the entrance |

A further pass on the mill replaced the light escaping onto the ground with supported lanterns, added carved beams and a patched plinth, and shaped the grain sacks.

| View | Earlier pass | Finished pass |
| --- | ---: | ---: |
| Molendinum | [110,574 / 50](mill-before.webp) | [117,252 / 52](mill.webp) |

## Checks and limits

A fresh browser session exercised the normal entry, touch buttons and keyboard, lantern, map, place selection, bearing, travel, reading the first clue, rereading it in the journal, walking and desktop resizing. The separate map test covered 320 × 568, 390 × 844, 844 × 390 and 1366 × 768 layouts. It checked zoom, drag, recentring and the completed journal with five supplied save entries. The full trail was not walked end to end.

The paper is rasterized once and masked at the end. A sample of the isolated map test measured 598 ms for the first open handler and 6 ms to reopen after caching, compared with 723 ms and 14 ms before that change. These are single host timings for synchronous JavaScript, excluding the eventual screen presentation.


The production build and TypeScript checks passed. The main JavaScript bundle still triggers the Vite size warning. A physical phone needs separate measurement, especially for first load, texture memory, thermal throttling and sustained frame rate.

The travel audit lists 56 destinations, the spawn and six test cameras. Three underground destinations use their own room geometry. The old east-street test camera is deliberately inside a footprint. The plan access audit checked 30 approaches and reported zero failures. The Pacca and Triggio burial, missing church, porticus, Panaro, brazier and current Aurea curtain audits passed. The curtain check reported 35 pieces, zero gaps and zero samples inside houses.

The older `check-gate-connections.ts` still exits with an error. Its report was byte-identical when run against the untouched e437a69 source. The historical snapshot comparison for distant towers and walls and the old perimeter alignment assertions fail. It reported no failed passages or barriers at either gate and no new lot overlaps. The baseline and its thresholds have been left intact.
