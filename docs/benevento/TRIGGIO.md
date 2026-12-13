# Triggio before the Civitas Nova

The most defensible image is a few groups of households on well-used
routes among the empty shells of a much larger town. We can be more
confident about the contrast between a reused room and an abandoned
neighbour than about the date of any individual lane.

## Reading the evidence

* M. Rotili, “Urbanistica e architettura” in [Benevento, Enciclopedia
  dell’Arte Medievale, 1992](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/),
  writes “Nel Medioevo la viabilità urbana rimase sostanzialmente quella di
  età romana, integrata da nuovi percorsi privi della regolarità propria
  delle strade antiche.” In other words, much of the Roman street network
  persisted alongside new, less regular ways. This is a citywide statement
  about the medieval period. The same section describes ruralisation in
  the west, the incorporation of the theatre and nearby baths under Arechis
  II and a marked increase in the occupation of abandoned land after 1000.
  It would be risky to project the continuous façades of the later town back
  to 700. The historical maps Rotili mentions were not used as survey data.
* [M. Rotili, Benevento, Il Mondo dell’Archeologia, 2004](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/)
  calls residential reuse “sicuro nel caso del teatro” and extends this
  interpretation to surviving Roman apartment blocks and other buildings.
  This supports domestic reuse in the vicinity. It gives no occupancy
  fraction for the year 700. The two accounts are by the same scholar.
  The new enclosure was undertaken by 774. This build retains the earlier
  uphill circuit. Rotili also dates the church of San Modesto to 758–774
  and its male community to no later than 852. The existing [monastery](SAN-MODESTO.md)
  anticipates that history. It cannot establish the density of AD 700.
* [D. Giampaola and E. Simon, Benevento, Enciclopedia dell’Arte Antica, 1994](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Antica)/)
  describe two decumani crossed by cardines. The grid is especially clear
  in the east-central sector. “Nelle insulae rettangolari è possibile
  riconoscere un modulo di 1:3.” They also report excavated paving
  along Corso Dante, Via San Filippo and Piazza
  Manfredi di Svevia. Those are concrete examples elsewhere in town.
  No continuous excavated pavement tying the proposed Triggio lanes together
  was identified in these accounts.
* [Italian Ministry of Culture, Teatro romano di Benevento](https://cultura.gov.it/luogo/teatro-romano-di-benevento)
  describes limestone and brick facing and a cavea about 98 m in diameter.
  We retain the previously registered monument and leave a radius of at
  least 54 m clear of all new building envelopes. The ashlar, lime render,
  brick patches, salvaged tiles and stripped rooms are an interpretation.
* The [Living Museum report](https://www.ntr24.tv/2021/05/18/triggio-pronto-il-living-museum-ntr24-alla-scoperta-della-benevento-sotterranea-dei-longobardi/)
  records rooms at several levels on Via Bosco Lucarelli. See the
  [source review](UNDERGROUND-RESEARCH.md) for the dating limits. Modern
  basements supply no direct count of households above ground in 700.

## Which streets survived?

The specific question remains open. A testable hypothesis in the game
follows selected modern routes as earthen and intermittently stony lanes.
The two through routes have broader worn beds than the footpaths. We
retain the descent through the arch, the earlier wall, monument controls,
surveyed elevations and established approach to San Modesto. There are
no new gates. Modern names below identify evidence only.

Coordinates in [triggio.ts](../../src/benevento/triggio.ts) are local metres
from [the registration](REGISTRATION.md). Modern linework © OpenStreetMap
contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright).
[Central extract](https://api.openstreetmap.org/api/0.6/map?bbox=14.765,41.128,14.775,41.136).
For longitude and latitude in degrees use
`x = (lon − 14.7745) × 111320 × cos(41.1305°)` and
`z = (41.1305 − lat) × 110574`. Round to centimetres to reproduce
the data. Precision here is entirely computational.

| Modern reference | OSM ways | Treatment |
|---|---|---|
| Via Carlo Torre | 107378309 | From the existing Sacramento fork downhill |
| Via Port’Arsa, Largo Carlo Torre, Via G. B. Bosco Lucarelli | 107372776, 160151425, 423501739, 160151521 | Lower crossing, ending at the bend (37.78, 55) before the early wall |
| Vico I Triggio | 192771176 | Theatre approach |
| Calata Olivella | 423501736, 192771153, 423501735 | Start moved 17 cm to the existing path |
| Via Angelo Catone, Vico Felice Fimbrio | 192771164, 192771175 | Short loop below the slope |
| Unnamed link | 192771161 | Joins the loop to the descent |
| Vico Terzo Triggio, Via Porta Nuova | 160151619, 107378307 | Least certain, treated as a garden track |
| Vico Porta Nuova | 192771181 | Narrow return from the garden loop |
| Via Bosco Lucarelli, continuation | 107378308 | Southward bend |
| Unnamed spur off Carlo Torre | 423501762 | Dead end towards the theatre |
| Unnamed side lane | 423501764 | Short return off the crossing |

These eleven alignments draw on 951 m of selected modern linework.
Two further connections around the theatre are inferred. The first bend
of the western connection simplifies part of Via Port’Arsa (100445645).
Both return to the road to the bridge. The remainder of the modern network
and the later gates have deliberately been left out.

## Reconstructing the Roman blocks

The previous model placed individual houses and footings along the lanes.
Small changes in orientation and wide setbacks left too little trace of
a Roman town. The new plan lays out the streets first. Each substantial
straight run between bends gives both sides a common building line.
The two through roads take priority at junctions. A row occupies up to
36 m of frontage, divided into one to four equal plots. The longest
rectangles recall the 1∶3 module described above. Bends, surviving
monuments, route clearance and changes in grade constrain the dimensions.
There is no evidence that every block here followed a fixed ratio.
The dimensions of individual properties and all party walls are inferred.

A total of 180 courtyard plots in 69 rows share 111 partitions. Four
more isolated conjectural remains were removed, leaving 219 sites from
the earlier western reconstruction. The terrain, city walls, theatre
and San Modesto retain their registered positions. The ink map, worn
thresholds and street façades all use the same plot divisions.

### Measuring the change

The weighted length of streets with a nearby plot can be compared
between builds. Take the first seven routes in both versions. Split
each segment into equal intervals no longer than 50 cm. At each
midpoint cast a perpendicular 5 m to each side from the centreline.
For every hit, count one interval on that side. Use the nominal plot
rectangles in triggio-sites.json, including uncovered courts. Exclude
the clearance margin per side (1.38 m for old houses, 1.17 m across
and 1.12 m deep for footings, 1.04 m for the new rows).

| In-game measure | ad3cc30 | Courtyard blocks |
|---|---:|---:|
| Plot area including open yards | 4,527 m² | 12,777 m² |
| Two through routes, 893.6 m counting both sides | 300.8 m | 550.4 m |
| Seven routes, 1,637.1 m counting both sides | 440.6 m | 966.3 m |
| Share of the seven routes | 26.9% | 59.0% |

These figures measure the proximity of plots in the game. They include
gaps such as doors and give no estimate of Roman population or roof cover.

## Living in one room

The early medieval scenario retains sixteen households in these blocks.
Each repairs one room, using salvaged tiles, a shuttered opening and a
hearth. The rest of the block can still stand empty. Older inhabited
sites elsewhere are outside this count. Livia and Felix, their leaking
roof and their conversations in Latin and English are imagined.

The procedure extends [the western reconstruction](WEST.md) in untraced
ground outside the old circuit. Baking uses oriented clearance tests and
rejects steep plots. Existing streamed batches, winter planting and low
detail geometry carry the work. Rebuild and check from the project root.

```sh
npx tsx tools/bake-west.ts
npx tsx tools/bake-triggio.ts
npx tsx tools/check-west.ts
npx tsx tools/check-triggio.ts
python tools/capture-masonry.py http://localhost:4173 /tmp/triggio --triggio
```

The controller test walks all thirteen paths (1,188 m), including bends
and junctions, then crosses all 180 thresholds. It uses the game ground,
streamed building collision geometry and San Modesto. Vegetation and
crowd movement are evaluated separately in game. The western geometry
test covers 15,840 centreline samples and 288 building envelopes.

### Street-level cost

Four paired views from the production builds at 390 × 844 in Chromium
with software rendering. Counts from the debug HUD include the entire
visible scene after streaming. They vary as nearby people enter view.
These tests do not measure frame rate on an iPhone.

| View in capture-masonry.py | Calls before → after | Triangles before → after |
|---|---:|---:|
| street | 50 → 48 | 66k → 72k |
| vico | 74 → 59 | 141k → 102k |
| market | 41 → 40 | 62k → 63k |
| lower | 39 → 38 | 61k → 57k |
