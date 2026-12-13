# The Roman town beyond the western gates

From Porta San Lorenzo, follow the Appia to the fork for the Santi Quaranta.
On the way back, look for the path that skirts the amphitheatre. It runs
among the remains of shops. Eastward the paths lead past the baths and
back to the theatre below the walled town.

The [street reconstruction](TRIGGIO.md#streets-across-the-western-town)
now covers the western approaches as well as the lower town. It replaces
the first scattered placement with continuous rows and keeps 32 specialist
sites. Use that document for the current generator, counts and tests.

## Between Santi Quaranta and Cellarulo

Take the potters’ track west at the Appian fork. Short groups of roofless
courts face the track, with gaps where the woodland has closed over it.
Away from the road, masonry often survives only at the corners of a room.
The atlas marks the surviving runs in broken ink. Selecting them explains
which remains are conjectural.

[Inspect the terrace](https://gigagiova.github.io/medieval-wonder/map/#view=-907,-487,1.19)
or [walk from the old gate](https://gigagiova.github.io/medieval-wonder/?at=Cellarulo).

The [Cellarulo evidence](CELLARULO.md) supports occupation and industrial
activity on this terrace over several periods. Giampaola and Simon describe
kilns and workshops near Ponte Fratto. There is no surveyed plan here of
what stood above ground in AD 700. The model keeps the 139 earlier yard
locations and adds 146. All 285 locations are conjectural. This count
excludes the old gate and its workshops, the labelled finds, and the
street rows of the western town.

| Remains | Sites | What survives in the reconstruction |
|---|---:|---|
| Roofless house | 52 | A high rear bay and open court |
| Workshop | 63 | Worn perimeter with one or two partitions, sometimes a returning front wall |
| Room footings | 170 | One or both low corners among tile and stone fragments |

Some neighbours face a shared yard and others turn across its end. The
longer ranges cluster near the old approaches. Towards the outer terrace
the ground claims more of each low wall. A separate seed for salvage
keeps the breaks in the same places at both drawing distances and for
collision. The two maps follow the surviving runs, leaving robbed sections
blank, with a wash of earth under broken ink. Taller surviving sections
remain legible among the woods. The local bearings, rate of loss and use
of each plot are illustrative. No new streets or permanent residents are
implied.

`tools/bake-fringe.ts` fits groups offline, checks the ground at nine
points per parcel on the [regional DTM](TERRAIN.md), and excludes the
river margins, routes, adjacent buildings and protected yards. Rebuild
with `node --import tsx tools/bake-fringe.ts > /tmp/fringe.json` and compare
with `src/benevento/fringe.json`. Run `tools/check-cartography.ts` and
`tools/check-west.ts` with the same Node loader to check placement and
clearance. The first check samples 225 plots more than 45 metres from
the potters’ track. Mean high corners on low foundations are 1.11 m
within 245 m of the reference point (−555, −303) and 0.75 m beyond 565 m.
These are design measurements, not archaeological heights.

## First western build

The following sections record the first western build.

## What survived in Benevento?

[G. Bertelli Buquicchio, *Benevento* (1992)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
and [M. Rotili, *I Longobardi. Benevento* (2004)](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/)
place the abandoned western districts of the Roman city outside the
early Lombard circuit. The authors differ over the age of the enclosure.
Both describe a return to rural land use. Bertelli specifically names
the amphitheatre and the complex later called Santi Quaranta. The Appia
still connected the bridge and the gate through this ground.

People took building stone from the amphitheatre. They also lived among
the theatre ruins. Reuse of surviving Roman housing elsewhere is less
certain. Arechis II brought the theatre and nearby baths into the enlarged
city by 774, later than the game's date. The [registered circuit](REGISTRATION.md)
therefore stays uphill. See [the gallery survey](PORTICUS.md) for the
evidence for the standing vaults and [History](HISTORY.md) for the
uncertain footprint of the baths.

## What did the outskirts of Rome look like?

Procopius describes places he knew during the siege of Rome in 537–538.
In the Plain of Nero, buildings around the old stadium still made
“narrow passages all about this place” ([*Wars* VI.1.5](https://www.gutenberg.org/files/20298/20298-h/20298-h.htm#VI_i_5),
translated by H. B. Dewing). A colonnade led out to St Paul by the Tiber,
where buildings crowded the approach ([VI.4.9](https://www.gutenberg.org/files/20298/20298-h/20298-h.htm#VI_iv_9)).
Yet grain grew close to town, and he remarks on abundant herbs on both
sides of the walls even in winter ([VI.3.8–11](https://www.gutenberg.org/files/20298/20298-h/20298-h.htm#VI_iii_8)).
At Naples he describes a particularly small scene. A woman lived alone in
a neglected building beside a roofless stretch of aqueduct. An olive tree
grew out over the channel ([V.10.13](https://www.gutenberg.org/files/20298/20298-h/20298-h.htm#V_x_13)).

Later in the sixth century Gregory the Great describes aged buildings
falling in Rome ([*Dialogues* II.15](https://www.tertullian.org/fathers/gregory_02_dialogues_book2.htm#C15)).
He imagines the countryside's desolation through the animals occupying
places where people once lived ([III.38](https://www.tertullian.org/fathers/gregory_03_dialogues_book3.htm#C38)).
Gregory was making a religious argument. Neither author measures how
much of Benevento stood in 700. Their accounts suggest how quickly the
scene could change on foot, from an enclosed lane to a field, or from
an abandoned court to a single room still in use.

## How the reconstruction interprets those accounts

* **Gallery terrace.** Roofless work courts borrow the brick openings and
  exposed masonry cores of the [gallery](MASONRY.md). The activities on
  the terrace remain uncertain.
* **Arena.** Rows of former shops have lost most of their vaults. A jar
  set into a counter recalls a much earlier Campanian shop fitting at
  [Pompeii](https://pompeiisites.org/en/archaeological-site/thermopolium-of-asellina/).
  The counter suggests what the room once held.
* **Baths.** Broken curved rooms, furnace openings and fragments of
  heating supports suggest the service spaces behind a public bath.
  Compare the [heated floor at San Modesto](MODESTUS.md), also an
  interpretation.
* **Theatre and nearby houses.** The inhabited arcade is the local
  precedent. A patched roof over one room and an occasional hearth
  suggest that people recovered shelter from a much larger courtyard
  house.
* **Between the buildings.** Low foundations and broken roof tiles
  preserve the outline of rooms robbed almost to the ground. Worn tracks
  thread between them. Ivy follows surviving wall faces, with low growth
  and trees in the gaps. The [winter planting notes](WOODLAND.md) explain
  the modern habitat evidence and its limits.

All additional buildings, their numbers, the distribution of trades and
the paths linking them are **conjectural**. The [placement tool](../../tools/bake-west.ts)
uses the survey relief, roads, watercourses and reserved monument areas
to select plausible ground. Its output records game locations only.

## Reproducing the western quarter

Run `npx tsx tools/bake-west.ts` at the project root. It packs oriented
rectangles against the old roads and hypothetical frontages, discarding
lots that would overlap, straddle steep ground or trespass into the
protected areas. The 233 envelopes comprise 76 houses, 32 shop ranges,
30 work courts, 11 bath service wings and 84 rooms surviving chiefly at
foundation level. The counts include entire groups of rooms. Each entry
in `west-sites.json` holds kind, east and south coordinates, rotation,
width, depth and seed. The same record drives the near and middle meshes,
the collision shell, the reserves for trees and the broken outlines on
the paper map. Dashed tracks in this quarter are interpretations.

The workers merge faces with the surrounding ground and buildings in
32 m chunks. They draw sprigs and hanging shoots only near the observer.
At middle distance a simpler mesh retains the arch openings, roof pitches
and a little greenery. At the fog limit the larger buildings keep only
their skyline and the lowest footings disappear. The new plants and
walls reuse the loaded materials. No additional texture, model or
network fetch is needed. Only eight hearths have flames. The nearest
loaded chunks register these with the existing light and flame pools.

Run `npx tsx tools/check-west.ts` to sample lanes against the reserves
and build every site in all three passes. The closest pair of envelope
edges has 1.81 m of air between them. Collision surfaces stand at least
0.46 m inside the envelopes. The heaviest individual site contributes
6,751 triangles at close range, 710 at middle distance and 132 to the
collision mesh (maxima measured separately). Use
`npx tsx tools/check-travel-points.ts` to include the new buildings in
the arrival checks.

A coordinate comparison with the live tree placements found 321 young
oaks at the new planting points. No tree trunk centre fell within the
233 reserved plots. This is a count of new plantings. The net change is
smaller because the game also excludes existing trees from the rooms
and tracks.

## Street views and rendering cost

Captured at 390 × 844 in headless Chromium using SwiftShader. The harness skipped eager compilation, let the player settle and rendered the sampled frames on demand. These are rounded debug HUD counts including nearby vegetation and residents. Streaming and occlusion can vary between runs. Sustained phone frame rate remains untested.

| View | ef6fa75 calls | Triangles | Western quarter calls | Triangles |
|---|---:|---:|---:|---:|
| The work courts | 29 | 41k | 33 | 49k |
| The old road into town | 24 | 45k | 33 | 66k |
| At the edge of the arena | 26 | 42k | 34 | 53k |
| A street of salvaged rooms | 24 | 36k | 35 | 54k |
| Behind the galleries | 29 | 40k | 35 | 47k |
| The old shopfronts | 29 | 40k | 37 | 49k |
| At the foot of the baths | 46 | 65k | 50 | 91k |
| Around the theatre | 32 | 40k | 43 | 54k |
| A courtyard in winter | 25 | 39k | 33 | 40k |
| Inside a stripped house | 36 | 53k | 40 | 57k |
| Past the farm | 31 | 50k | 36 | 50k |
| Beside the mill channel | 36 | 54k | 43 | 52k |
| The service lane | 40 | 61k | 40 | 66k |

To revisit these views on a local build, run
`python tools/capture-masonry.py http://127.0.0.1:4173 /tmp/west --west`.
