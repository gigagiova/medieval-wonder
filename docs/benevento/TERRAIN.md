# Benevento terrain

The game uses the **Regione Campania 5 m digital terrain model**, surveyed
in 2020 and published in 2024 as part of the regional technical map.
One sheet covers the city, the ground beyond its walls, Cellarulo and both
mapped rivers. The entire elevation grid comes from that sheet.

## Source and registration

Regione Campania, Ufficio SIT, *Carta Tecnica Regionale 1:5000, Modello
Digitale del Terreno*, sheet **432064**, 2020 survey, 2024 edition.
[Official catalogue](https://sit.regione.campania.it/carta-tecnica-regionale),
[public repository](https://regionecampania.sharepoint.com/:f:/s/50-09-92-CTR2020/EvRHI9pVLaFBqv5dCdU5En4BFow1F0zwnogr-RabrKTlsA?e=AmNjE3),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- The download is `PRODOTTI_CARTOGRAFICI/DTM_ASC_5K/432064.asc`. SHA-256
  `af151aa83c757144659f5f17ed83bfe01efdae1e33d8f3192c369e870094c5ab`.
- The complete [native sheet](terrain-audit/ridge/campania.tif) preserves
  the original 721 columns, 577 rows, 5 m spacing and lower left corner
  (478894.346 E, 4552490.096 N). The ASCII grid has no embedded CRS.
  The [regional map index](https://geomaps.regione.campania.it/federated/rest/services/Amministrativo/Mappa_CTR2020___Link_Download_Comuni_MIL1/MapServer/0?f=pjson)
  specifies RDN2008 / UTM zone 33N, EPSG:7792, easting first. Assigning
  that CRS in GDAL places the tile on the centre of Benevento.
- The game frame is centred on 41.1305° N, 14.7745° E. X runs east,
  Z south, with one metre per game unit. For every 5 m node, the script
  converts local coordinates to longitude and latitude in that order,
  projects into RDN2008, and uses the inverse tile transform. Subtracting
  half a pixel converts GDAL corner coordinates to sample centres.
- Bilinear interpolation uses the four surrounding measurements. The
  script checks for missing data and rejects any extrapolation. All
  205,039 nodes, from (−1620,−1120) through (1080,770), lie within the
  measured sheet. Heights range from 104.58 to 254.10 m.
- Heights retain the published vertical reference. The legacy JSON field
  `dm` now stores little-endian signed 16-bit integers in **centimetres**,
  with `unitsPerMetre: 100`. Rounding adds at most 5 mm of storage error.
  This describes encoding precision only. No elevations are smoothed,
  blended, offset, carved or otherwise adjusted in the bake.

## Evidence and interpretation

The older INGV terrain had the broad ridge too low. At local point
(648,117), close to Porta Summa, it read 145.0 m. The new regional
grid reads 160.9 m. Looking left beyond the gate, the northbound
section following modern Viale dei Rettori descends about 6 m in
the first 132 m and about 11.6 m across 248 m. The road is a modern
reference for testing relief. The historical plan determines the layout.

Independent checks use [inclines.json](terrain-audit/ridge/inclines.json),
lower and upper ends (x, z) of modern stairs tagged with direction
and spanning at least 10 m horizontally in the
[east](https://api.openstreetmap.org/api/0.6/map?bbox=14.775,41.128,14.785,41.136)
and [west](https://api.openstreetmap.org/api/0.6/map?bbox=14.765,41.128,14.775,41.136)
extracts. The road section follows ways 59430415 and 160382293.
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL. These points play no part in the bake.

Bilinear sampling of the game grid agrees with 11 of 13 stair directions.
Ways 189132685 and 423814468 show small reversals of about 0.3 and 0.4 m.
Five-metre samples cannot resolve every narrow staircase or retaining wall.
The survey records **modern terrain**. Street levels, riverbeds, modern
excavations and accumulated fill remain sources of uncertainty for AD 700.

The archived section uses the previous gate centre before the footprint survey.

![Earlier alignment through Sacramenti and the road north of Porta Summa](terrain-audit/ridge/section.svg)

## How the player meets the terrain

The game uses a single bilinear interpolation of the stored 5 m grid
for terrain, map and building placement. The controller and renderer
sample it at their mesh vertices. Triangles approximate the surface
between those vertices. The 100 m rendering datum is added back in
the chart. No procedural displacement, local flattening or secondary
height cache changes a terrain sample.

Run `tools/check-ridge.ts` to compare both runtime samplers with all
205,039 stored heights and the average of the four surrounding samples
at each of 204,120 cell centres. Under the [mapped arch](REGISTRATION.md)
and the Forum approach this grid records the hillside. Its elevation
at the gate centre is 131.52 m. It reads 133.07 m 10 m inside,
128.28 m 10 m outside and 127.12 m 30 m outside.

The gate is a useful check on spatial resolution. At the middle of
the passage, local X = −2.2 and +2.2 give 130.33 and 132.61 m.
That 2.28 m difference is interpolated from the regional grid. It
does not establish the true cross section of a 4.4 m opening.
The game masks ground triangles within the footprint of the street
and uses a structural floor for rendering and collision. At the threshold
the floor retains the centre height across the width of the opening.
The mortar bed climbs 0.76 m over 6 m through the gate. The inner walls
retain the cut and support the western edge of the upper rooms.
Downhill, a single surface joins the road to the surrounding ground
on either side. Its western shoulder spreads over a wider area to
take up the drop below the pier. The outer trace of each bank returns
to surveyed height, as does the toe 21 m outside the arch.
Each consecutive pair of cross sections defines a convex cut in the
rendered terrain. The floor and collision mesh share the same vertices
and the same shallow settlement away from the piers. The remains of the
paving follow a winding track over exposed earth. A 42 cm rise over
12 m links the landings before the street meets the surveyed surface at
the northern colonnade. The central 3.6 m of the upper route is checked
for clearance in both visual detail levels and the collision model.

These dimensions are design estimates. Regional road edge 9247753 rises
from 127.17 m to 130.47 m in about 40 m alongside Via Carlo Torre. The
two heights are offset from the passage and cannot fix its exact grade.
Run `tools/check-sacramenti.ts` to probe both rendered detail levels and
collision. Run `tools/check-forum.ts` for the stair and market walks.

Structures carry their own level surfaces where needed. Examples include
the mill footing and its four steps, the prayer room's mortar bed and
the west landing at San Modesto. These details are reconstructions.
At the [Porticus](PORTICUS.md) the gallery stands on its own paving
and buried rooms mask terrain inside their walls. See
[registration](REGISTRATION.md) for the wall line and distance checks.

## Reproduction

The checked-in GeoTIFF allows a fully offline rebuild with GDAL and
NumPy. To regenerate the GeoTIFF from the regional repository first,
use the following lossless compression command.

```sh
gdal_translate -a_srs EPSG:7792 -co COMPRESS=DEFLATE -co PREDICTOR=3 432064.asc docs/benevento/terrain-audit/ridge/campania.tif
```

Verify the working grid with the first command. The second command
replaces only `geo.json.terrain`.

```sh
python3 tools/benevento/bake_ridge.py
python3 tools/benevento/bake_ridge.py --apply
npx tsx tools/check-ridge.ts
```

The decoded centimetre payload has SHA-256
`e14f7197cdfa40db087ac5abfd811dccb106acccbe305acbbdaab5e7f3a4afba`.

---

# Archived TINITALY-only reconstruction — 28 October 2026

The following describes the earlier release. Running the old bake with
`--apply` would restore its terrain.

The landscape now uses **TINITALY 1.1**, the INGV bare-ground digital terrain
model at10m cell spacing. The prior model used EU-DEM25m, resampled to10m and
smoothed. A finer output grid did not add source detail. The new source is a
measured-data terrain product, not manually invented hills or a Google Maps
rendering. Its documented bare-ground character is important in the city.

## Source and coordinates

Tarquini S., Isola I., Favalli M., Battistini A., Dotta G. (2023).
*TINITALY, a digital elevation model of Italy with a10 meters cell size
(Version1.1).* INGV. https://doi.org/10.13127/tinitaly/1.1.
[Publisher](https://tinitaly.pi.ingv.it/),
[WCS documentation](https://tinitaly.pi.ingv.it/wcs_service.html),
[CC BY4.0](https://creativecommons.org/licenses/by/4.0/).
Attribution and adaptations are also shipped in `public/licenses/tinitaly.txt`.

The downloaded WCS coverage is `TINItaly_1_1__tinitaly_dem`, EPSG:32632,
with10m east/north cells. Its crop, DescribeCoverage response and exact request
are preserved in `terrain-audit/tinitaly/`. The crop contains no missing samples.
Latitude/longitude are transformed with PROJ to the source CRS before sampling;
UTM east/north must not be mistaken for the game's local east/south axes.
The game retains its origin41.1305N,14.7745E, and heights stored above sea level,
with a100m offset only for runtime game units. No unverified vertical-datum
conversion is applied; dataset disagreement is not treated as an exact survey
of individual archaeological thresholds.

## Adaptations

`tools/benevento/bake_tinitaly.py` samples the source onto the existing10m game
grid without the former broad smoothing. It preserves the river levels,
channel carving and bank constraints used by the existing bridges. A60m blend
at the data boundary preserves continuity with the regional terrain extension.
The archived version also applied landmark terraces at runtime. The current
regional grid supersedes those adaptations.

Modern terrain is not identical to AD700 street or river levels. Changes caused
by accumulated occupation, modern embankments and archaeological excavation
still need site-specific interpretation. These caveats belong in research
notes, not intrusive in-game labels.

## Separation from the historical plan

Only `geo.json.terrain` changes. Street, parcel, river and wall data remain
identical. The supplied historical plan remains the horizontal-layout authority;
Civitas Nova is to be excluded as requested. This terrain update does not claim
the unfinished one-by-one footprint tracing or coordinate registration is solved.
In particular the recent Porta Aurea plan-relative adjustment remains documented
in `AUREA-ALIGNMENT.md`.

The old procedural density raster is preserved in `layout-density.json`, so
terrain replacement cannot randomly regenerate house IDs, heights or room
assignments. This is an interim authoring-stability measure, not a historical
population survey or a reason to retain footprints that disagree with the plan.
`freeze_layout_density.ts` serializes that density field; the checked-in snapshot
was generated before replacing the elevation source.

## Validation and reproduction

- The initial99-point live EU-DEM audit and source response are in `terrain-audit/`.
  Mean difference from the previous baked base was0.405m; the two are based on
  the same source and are not independent validation of actual ground accuracy.
- The TINITALY crop has253×161 cells at10m. Reprojection produces the unchanged
  236×137 game grid. Maximum change from the old terrain is26.03m; mean change
  is−1.314m. Edge samples remain exactly equal before decimetre quantization.
- Source-derived hills are compared in
  [before/after](terrain-audit/tinitaly/before-after.png). Large differences in
  the urban ridge are source disagreement, not a claim of26m historical change.
- All6,019 existing lot footprints remain identical. Gate passage and pier
  barriers, Pacca chamber floors, stair access and bridge clearances are checked
  against the new terrain. Phone captures are saved in `terrain-audit/world/`.

Run with Python dependencies numpy, scipy, matplotlib, rasterio and pyproj:

```sh
python tools/benevento/audit_terrain.py
python tools/benevento/bake_tinitaly.py          # candidate and comparison
python tools/benevento/bake_tinitaly.py --apply  # replace only terrain
npm run build
npx tsx tools/check-gate-connections.ts
npx tsx tools/check-pacca-burials.ts
```

Regional Campania catalog links returned404 and the national portal returned403
in this session. No5m/LiDAR data was retrieved or claimed. TINITALY's documented
10m product and working WCS provide the reproducible upgrade used here.

The final390×844 production captures draw129,948 triangles/71 calls at Porta
Aurea and86,773 triangles/65 calls at Ponte Leproso, with no browser errors.
Both are below the350k/130 rendering budget. Software-rendered capture times
are not measurements of phone FPS. The gate footing and bridge approach were
also inspected visually after the terrain change.

## Atlas margins and the eastern road

Both maps use the same inner rectangle of sheet 432064, from −1560 to
1000 m east and −1080 to 710 m south in game coordinates. The view is
constrained by its four edges. The Sabato enters through the south frame
and joins the lower Calore near Cellarulo. Where the upper Calore trace
stops short of the north frame, the pen follows the channel lows in the
regional grid at approximately 20 m intervals. The large intervening bend
lies off the map. These strokes affect the maps alone. River levels and
the terrain grid are unchanged.

The Via Traiana retains the approach from Porta Aurea past Sant’Ilario.
Beyond x = 622 m we infer an eastward bend along the terrace south of the
Calore. The DTM constrains the terrain available for a route, without
establishing the ancient centreline. The simulation and both maps use
that same road. The cartography test samples it at intervals of at most
one metre against the mapped banks, allowing for the full road width.

### Checking map gestures at the frame

At minimum zoom in the northwest corner of the inspection map, drag two
contacts 40 pixels right in four equal steps, keeping them 100 pixels apart.
In a 390 × 844 Chromium viewport the former handler changed the scale from
0.44134 to 0.49038 pixels per metre. The current handler keeps it at 0.44134.
Both maps now measure each frame against the gesture's initial centre and
finger spacing. Adding or lifting a finger establishes a new reference.
Run `npx tsx tools/check-cartography.ts` for the boundary and gesture checks.

| Before the fix | After the same drag |
|---|---|
| ![Atlas zoomed during pan](atlas-pan-before.jpg) | ![Atlas retained its scale](atlas-pan-after.jpg) |

## Checking the two southern approaches

The geo-referenced [regional technical map](https://geomaps.regione.campania.it/federated/rest/services/Amministrativo/CTR2020/MapServer)
shows a masonry retaining wall (line 9251203) beside the Arco del
Sacramento. In a section about 2 m south of the centre, the 130 and
135 m contours are only about 2 m apart, on the east side of the street.
These contours are classified as hidden. Neither is a measured point
on the pavement. A 5 m grid can spread such a break across the street.

Centred on 41.13103846 N, 14.77360731 E, across 4.4 m of the opening,
the original TIFF interpolates from 130.33 to 132.81 m. Sampling the
resampled game grid gives 130.33 to 132.61 m. The 2.28 m difference
is still unrealistic for the street in the photographs. Neither the
passage nor the gate has been shifted to compensate.

For Porta Rufina, the lane-end search puts the game gate at (154.30,
65.54). The start of today's [Via Porta Rufina](https://www.openstreetmap.org/way/59467243)
is about 38.4 m southeast at (178.13, 95.70). Over the first 20 m towards
(172, 140), the raw raster drops 3.26 m, the game grid 3.25 m and the
4 m ground collider at commit 60b5f62 about 3.21 m. These values describe
the modelled road. The starting position of the ancient gate remains
uncertain. The present road's first 20 m lose about 1.86 m in the raster.
