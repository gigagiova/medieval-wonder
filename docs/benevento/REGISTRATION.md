# Is Benevento the right size?

[Compare the circuits and elevations on the interactive map](https://gigagiova.github.io/medieval-wonder/survey.html). Tap a point to read the heights or choose a landmark to centre on it.

The early town occupies a bounding box **1,113.52 m east to west and 608.63 m north to south**. Its irregular wall line is 3,066.60 m long and encloses 32.46 hectares. These numbers describe the game. They give the dimensions of one interpretation of the early circuit.

## Scale and evidence

Use the same origin at 41.1305° N, 14.7745° E for the [height grid](TERRAIN.md), the archaeological plan and the mapped controls. One scene unit represents a metre. East is +x, south is +z. The original local projection uses 111320 cos(41.1305°) metres per degree of longitude and 110574 metres per degree of latitude. This small-area approximation introduces a few metres per kilometre. The scale test calculates an independent straight-line distance on the WGS84 ellipsoid from the original longitude and latitude of each pair of controls. The difference between chord and surface distance is below 1 mm here.

* Fourteen reference positions produce 84 baselines at least 200 m long. The through-origin least-squares ratio of game distance to ellipsoid distance is **0.99849**. Mean absolute difference is **3.60 m**, maximum **12.69 m**. The longest pair, Santo Panaro to Ponte Leproso, spans 1,440.27 m in the game and 1,441.00 m by the reference coordinates. A general shrink of the city would worsen the fit.
* The [audit](registration-audit.json) gives every measured site offset in metres and base grid elevation before terraces. Points are vertex means of the mapped ways, excluding duplicate closing vertices. They provide reproducible comparisons even for buildings with irregular plans. A mean of boundary vertices can be several metres from the centre of a sanctuary or gallery. Some mapped positions also informed the original registration, so this tests scale and transfer, and cannot establish archaeological accuracy.
* Fit the orchestra of [the Roman theatre](https://www.openstreetmap.org/way/373842941) to the inner seating arc, way vertices 30–45 in zero-based order. Its radius is 11.25 m and centre (−234.92, −26.18). An independent fit to the first twelve outer vertices gives 43.65 m and (−233.77, −26.90). The model radii of 11 and 44 m already match. Move the former origin (−229, −8) by 19.12 m, rotate local +x onto the bisector of the inner arc and update the inhabited district and bypass.
* The bridge crossing at Vanvitelli, the Santa Sofia area, San Modesto site, the Rocca and the burials are location proxies. Their later structures do not establish the AD 700 buildings. The Santi Quaranta reference is a whole archaeological parcel, 11.31 m from the model's gallery origin. See [Porticus](PORTICUS.md).
* There is no defensible modern building centre for every location. The ducal court follows the Piano di Corte quarter. The baths follow the San Lorenzo–Port’Arsa area. The forum, Iseum, extramural nunnery, mill, burial stairs and tree of legend have varying degrees of conjecture. See [History](HISTORY.md). Aligning a medieval feature with every similarly named modern feature would misplace several sites.

## Wall evidence

The owner's [plan](PLAN-TRACE.md) gives the residential fabric and the missing edges of the circuit. Preserve its eleven-point spline registration and refine it against surviving linework. A consistent compact radial displacement moves the curtain, towers drawn on the sheet, parcels, courts, street polygons, lane centrelines and main road together. Surveyed site frames, rivers and terrain samples stay in geographic coordinates. The footprint of the burial church at Pacca is held rigid because its aisle and stair are a single architectural unit. Each wall control projects onto the nearest segment. The 91 m support, regularisation and fixed architectural controls limit distortion. Use a centimetre-quantised 10 m bilinear grid, with zero displacement at its outer boundary. The minimum Jacobian determinant across every cell corner is 0.53. There are no folds in that grid.

The [twelve mapped stretches](../../tools/benevento/curtain-survey.json) have 722.81 m of linework, including returns around towers. The distance from 137 samples spaced up to 6 m apart to the closest point on the closed wall centreline gives the following results.

| Circuit | Mean gap | 90th percentile | Largest |
|---|---:|---:|---:|
| Original registration | 5.58 m | 12.61 m | 23.12 m |
| Revised in-game line | 1.99 m | 4.30 m | 13.73 m |

These are fit residuals for comparable surviving sections. In the original broad fit, with alternate samples withheld from fitting, the mean gap on those samples is 2.31 m before rasterisation. Neighbouring samples share the same underlying evidence. Unmeasured stretches have no equivalent error bound. OSM can trace the face of a wall, the outside of a tower or the crest.

Keep the later Civitas Nova expansion out of the early circuit. Ways 249341726, 249341729, 249341732, 423501737, 423504367 and 249341730 trace later outer lines. The public gardens east of the Rocca (249341748) and disconnected fragments 592014321 and 373759255 are excluded too. The line by Porta Summa and Castellum Aquae follows the eastern tip on the source plan. This part is uncertain for AD 700. The model includes an eastern enclosure, whereas the shorter 2,750.5 m figure attributed to Bertelli in the project concerns a different reconstruction. A uniform scale change would move the two Roman arches and other known sites out of alignment.

## The gateway at the edge of Triggio

The old arch at (−76, −61) used a rounded reference close to the vertex mean. Several nodes of the [mapped polygon](https://www.openstreetmap.org/way/228486757) mark junctions on one pier. Averaging the four outside corners instead gives (−74.85, −59.54) and a roughly 10.15 × 4.44 m rectangle. The [mapped passage](https://www.openstreetmap.org/way/423710863) runs from (−72.95, −61.86) to (−76.22, −57.41). Both ends are within 20 cm of the new axis in this projection. The offset in the general audit still compares the site to the vertex mean for continuity. Use [the arch test](../../tools/check-sacramenti.ts) for the passage itself.

The original protected region around the marker suppressed the [surviving wall](https://www.openstreetmap.org/way/423710852) correction. Fit the three traced vertices west of the arch to the measured ends and an intermediate point at 60% of that line. Tie the paper gate to the footprint centre. A second compact radial fit (36 m support, regularisation 0.04) evaluates the bilinear weights of the 10 m grid. Apply it to all paper features in that area. Check both ends and the [short western return](https://www.openstreetmap.org/way/423814347) at the pier. The absence of folds is checked on the final quantised grid. Keep the original wall station spacing outside this region so a local change cannot move the stair landings in another district.

At six equally spaced points including the ends of way 423710852, the mean distance to the game wall fell from 3.72 m in 202429b to 0.19 m. This measures agreement with the mapped line used for the fit. The position of the seventh-century face remains uncertain.

The junction at (−82.87, −47.36) follows [Via Carlo Torre](https://www.openstreetmap.org/way/423710862) and [Via Episcopio](https://www.openstreetmap.org/way/59652961). The pentagonal ruin follows [way 423814415](https://www.openstreetmap.org/way/423814415). The upper courses, height, interpretation as an early defensive entrance, masonry adjoining the surviving fragments and reconstructed doorway level in 700 remain inferences. The [terrain notes](TERRAIN.md) distinguish the paved threshold from the survey.

## Reproduction

The two JSON control files are derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Each numeric way identifier links to https://www.openstreetmap.org/way/ followed by that number. The December 2026 extract used the [eastern](https://api.openstreetmap.org/api/0.6/map?bbox=14.775,41.128,14.785,41.136), [central](https://api.openstreetmap.org/api/0.6/map?bbox=14.765,41.128,14.775,41.136) and [western](https://api.openstreetmap.org/api/0.6/map?bbox=14.755,41.128,14.765,41.136) tiles and the existing tower extract. Live ways can change. Check the vertex order before using a new version.

Run from the repository root with NumPy and tsx. Start with the second line to use the frozen controls.

```sh
python tools/benevento/extract_controls.py east.osm central.osm west.osm
python tools/benevento/register_curtain.py
npx tsx tools/check-geography.ts public/survey.html > docs/benevento/registration-audit.json
npx tsx tools/check-ridge.ts
npx tsx tools/check-wall-walk.ts --city
npx tsx tools/check-plan-access.ts
npx tsx tools/check-travel-points.ts
npx tsx tools/benevento/anchor_burials.ts
npx tsx tools/check-burial-route.ts
npx tsx tools/scan-ground.ts --cuts
```
