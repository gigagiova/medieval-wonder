# Trescene, the streets around the court

Imagine arriving with a loaded mule. An arch joins two households above you, a flight of steps hugs one wall and a woman is drawing water in the open yard. Who can stop you using the lane? That question connects the architecture to the story.

## What belongs in AD 700?

- Marcello Rotili describes the ducal residence in the Roman *praetorium* at the present Piano di Corte. Gisulf I rules here in the game. The *Sacrum Palatium* of Arechis II and his foundation of Santa Sofia belong to a later generation. See [Rotili, Benevento, Il Mondo dell’Archeologia (2004)](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/).
- The same account describes reused Roman housing, ground-floor and upper-storey houses in masonry and wood, outside stairs, *cellarii* and small irregular public ways called *trasendae* and *strictolae*. A family might repair a few adjoining rooms while the next range remained roofless. The number of occupied houses in 700 is unknown. The much broader recovery of abandoned land after 1000 would overstate the density here.
- In [“Urbanistica e architettura”, signed M. Rotili, Enciclopedia dell’Arte Medievale (1992)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/), the *pontili* link properties on opposite sides of a public street. A ruler could grant permission to build above it on condition that people could still pass below. Rotili describes the surviving examples at San Gennaro and Via Francesco Pacca, including brick-faced concrete and arches in brick and small tuff blocks. Both cited accounts are by the same scholar. The evidence spans centuries. The two low, round-headed brick passages in the game borrow the building practice. Their sites, elevations and grants are speculative. We have avoided the pointed arches associated with later rebuilding.
- [Benevento, description of the historic centre](https://it.wikipedia.org/wiki/Benevento) places the traditional rione **Trescene** in the northeast and Triggio in the southwest. We use the former name to help players locate the district. Its precise extent, contemporary name in 700 and household composition remain uncertain. The game’s treatment area is an art direction boundary around the court. It implies no ethnic boundary.

## What to visit

**Trescene.** Face the eastern passage, then turn left for Gisa at the well. Ask who owns the room above the lane. The answer opens *The cut line* in the Journal. Follow it to **Textrina**, speak to Vera about the line, then come back to Gisa. Both families, the mishap and the duke’s permission in this particular case are fictional. Textrina is a small working yard distinct from the older weaving house, Textrinum.

**The workshops.** Nine ranges on eight existing plots share their original party walls. Six rooms have looms, six hold tack and nine store vessels. Look for the bands of cloth under the eaves, clay weights below the woven web, bridles on pegs and jars inside the back walls. These uses and the windlasses on ten existing wells are interpretations of ordinary domestic work. The loom follows the analogy used in [People](PEOPLE.md). We have no excavated inventory for these addresses.

**The two lanes.** East of the court at (600, −139) and west at (414, −98), the street is open beneath an upper room. The rooms overhead are exteriors only. They are drawn on the parchment along with the repaired roofs. The city wall, contours, surveyed landmarks, streets and existing building footprints are unchanged. Small furnishings are visual details without individual collision. Roof tiles, warp threads, bucket hoops and harnesses drop out at distance. All meshes reuse existing materials.

## Checks

Run `npx tsx tools/check-trescene.ts`. It casts 81 upward rays per room against the visible underside of each roof to catch missing or reversed faces. It checks masonry support along both ends of each vault, threshold widths, resident positions, and clearance above the lane and stair using the rendered bridge meshes. Over the central two metres, the smallest heights in the two lanes are 3.79 m and 4.04 m. The eastern stair has at least 2.19 m under the passage in both detail levels. A 20 cm grid over the yards tests connectivity between the new arrivals and both residents using a 32 cm player radius against building and plot footprints and well curbs. The test also samples the ground inside and outside all ten well shafts. A convex cut now runs through the thickness of each curb across terrain chunks, including wells elsewhere in the city.

## Street views and rendering cost

Captured at 390 × 844 in headless Chromium using SwiftShader. The harness skipped eager compilation, let the player settle and rendered the sampled frames on demand. These are rounded debug HUD counts including nearby vegetation and residents. Streaming and occlusion can vary between runs. In the revised build the two loom views and Gisa’s well were allowed 22 simulation frames for the actors to load. Other views used four. The two loom views were repeated after a final indoor grass exclusion. The other six samples predate that minor vegetation change. Sustained phone frame rate remains untested.

| View | 1ff6ae7 calls | Triangles | Trescene calls | Triangles |
|---|---:|---:|---:|---:|
| A room above the street | 35 | 84k | 53 | 109k |
| Drawing water | 37 | 89k | 46 | 130k |
| The weaver’s door | 33 | 64k | 37 | 92k |
| Thread by thread | 38 | 68k | 42 | 107k |
| A place for harness | 44 | 76k | 40 | 103k |
| The worn curb | 39 | 42k | 42 | 52k |
| A winter store | 53 | 96k | 36 | 68k |
| The western crossing | 37 | 149k | 37 | 150k |

To revisit these views on a local build, run
`python tools/capture-masonry.py http://127.0.0.1:4173 /tmp/trescene --trescene`.
