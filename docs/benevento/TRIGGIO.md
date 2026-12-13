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

## The western enclosure

[Compare the streets, the mapped circuits and the game plots](https://gigagiova.github.io/medieval-wonder/triggio.html).
The previous layout toggle shows game revision 7ed1174. The two GeoJSON downloads
on it separate the interpretation of the wall circuits from the modern
geographic reference layer.

[Miriam Palomba, Medievalista 33 (2023), §§ 5–7](https://doi.org/10.4000/medievalista.6340)
places the western extension in 774 and explicitly describes the reuse
of stretches of Roman cardines and decumani. [Figure 2](https://journals.openedition.org/medievalista/docannexe/image/6340/img-2.jpg)
identifies the earlier circuit. [Figure 3](https://journals.openedition.org/medievalista/docannexe/image/6340/img-3.jpg)
shows the added line in green on a modern aerial base.
[Figure 6](https://journals.openedition.org/medievalista/docannexe/image/6340/img-6.jpg)
places San Modesto near the old line and assigns the male community
to the ninth century. See § 14. The two lines enclose approximately
12.5 ha, spanning about 650 m east to west and 396 m north to south.
This is a useful study area for the western Roman quarter. The Roman
city extended farther west. The game predates the enlargement by 74 years.

### Registering the figure

The [trace](../../tools/benevento/civitas-nova.json) records pixel positions
from the upper left of the 1156 × 744 Figure 3. Follow the green stroke
from its northwestern junction to its eastern junction, then return along
the orange stroke. For each line, sample across the stroke every two pixels,
take the median position of its colour and simplify to a one-pixel tolerance.
The two junctions share endpoints. The line widths alone represent several
metres on the ground. The atlas uses a new vector drawing and links to
the original illustrations.

Align mapped building outlines in the central and eastern OSM extracts
listed in [Registration](REGISTRATION.md) to edges on the aerial base.
Use the western extract as well. In the local rectangle x = −560 to 180 m,
z = −270 to 205 m, select buildings by mean vertex position and hold
out the theatre. Sample sides at least 3 m long every 1.5 m, starting
1 m from a corner. For greyscale intensity averaged over RGB and
smoothed with a 0.8 px Gaussian, let g be the pixel gradient and n the
unit normal to the mapped side. Maximise mean (g · n)² / (g · g + 180)
by fitting two offsets and independent horizontal and vertical scales.
The horizontal scale agrees with the printed 200 m bar. Using the same
scale vertically would shorten the registered north–south span.

For local metres in the game frame, u = 434.397 + 0.589683x and
v = 287.850 + 0.536586z. Invert each axis to reproduce the trace.
Compare the six later wall ways listed in Registration, sampled at 1 m
intervals along each section, with the nearest green segment. The
mean separation is 5.1 m, the 90th percentile 8.0 m and the maximum
11.0 m. This is an agreement check over 680 m of mapped fragments.
It gives no dating for the masonry and no error bound for missing sections.
The northwestern junction on Palomba’s orange line is about 61 m from
the nearest game wall. Preserve both interpretations for review.

### Implications for Triggio

Run `npx tsx tools/check-civitas-nova.ts` to compare the trace with the
current game. At 7ed1174 all 69 courtyard rows and all 13 paths fit.
Seven rows approach within 10 m of the green stroke. The southward
Bosco Lucarelli spur nearly touches it. Figure 3 cannot date the road
below San Modesto or its proposed property boundaries.

The previous layout on the sheet highlights intersections of present street
centrelines with nominal rectangular plots including yards. Ways
100445645, 107372762, 107372771 and 107372779 intersect 15 older
western plots. Ways 192771157 and 423501766 meet three newer rows.
These six ways are a selected comparison. A crossing gives a reason
to examine continuity, without establishing that the street existed
in 700. It says nothing about walkability in the game.

## Which streets survived?

The specific question remains open. A testable hypothesis in the game
follows selected modern routes as earthen and intermittently stony lanes.
Five through routes have broader worn beds than the footpaths. We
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
| Via Port’Arsa, Largo Carlo Torre, Via G. B. Bosco Lucarelli | 107372776, 160151425, 423501739, 160151521 | Lower crossing, continuing around the eastern bend |
| Vico I Triggio | 192771176 | Theatre approach |
| Calata Olivella | 423501736, 192771153, 423501735 | Start moved 17 cm to the existing path |
| Via Angelo Catone, Vico Felice Fimbrio | 192771164, 192771175 | Short loop below the slope |
| Unnamed link | 192771161 | Joins the loop to the descent |
| Vico Terzo Triggio, Via Porta Nuova | 160151619, 107378307 | Least certain, treated as a garden track |
| Vico Porta Nuova | 192771181 | Narrow return from the garden loop |
| Via Bosco Lucarelli, continuation | 107378308 | Southward bend |
| Unnamed spur off Carlo Torre | 423501762 | Dead end towards the theatre |
| Unnamed side lane | 423501764 | Short return off the crossing |

## Streets across the western town

The registered lower quarter now has street frontages on both sides of the
theatre. Follow **Vicus Thermarum** on the map for the view up a street to
the baths. This Latin name is a navigation aid invented for the game.
The surviving circuit, sites, elevation samples and owner’s traced uphill
plan keep their positions. The later extension appears only on the atlas.

| Modern reference for the expansion | OSM ways | Use |
|---|---|---|
| Via Port’Arsa and its side streets | 100445645, 1571357339, 1571357340, 192771157, 178643637, 178643640 | Both flanks of the lower route towards the baths |
| Via San Filippo and Piazza Manfredi di Svevia | 1253375672, 160151581, 160151544 | Northern edge, with a deviation to clear the early curtain at the arch |
| Via San Cristiano and Via Bambino Gesù di Praga | 107372762, 107372771 | Around the baths and north to San Filippo. Omit the modern continuation through the modelled wall |
| Via Teatro Romano, Via degli Orti, Piazza dei Morticelli | 107372779, 1254590331, 1254590330, 192771166, 1254590329, 360695732 | From the outer curve of the theatre towards the western streets, turning clear of the arcades |
| Via Manfredi di Svevia and nearby paths | 160151545, 1502136734, 1308028389, 249399050 | Northern links between the descending streets |
| Via Parrocchia Nuova, Bosco Lucarelli and unnamed link | 100445640, 160151521, 423501766 | Southern crossing and eastward return |
| Via Torre della Catena and Discesa Mercato | 59337602, 249341741 | Parts of the low margin and the bearing of the southeastern connection |

The southern edge of Palomba’s later enclosure guides the limit of dense
rows. Beyond its western side the Appia and the approaches to the arena
and Santi Quaranta continue the reconstruction. The positions of ruins
and the extra lanes in these deep blocks are hypotheses. The western
stretch of the route to Ponte Leproso now follows the theatre street,
the cross street and Port’Arsa. The wide shared sections carry the same
gameplay route, ground wear and street layout. Dating the street under
San Modesto is still an open question. Modern pedestrian squares, paths
through the excavations and recent access walks are particularly poor
evidence for ancient circulation. Some cross modelled plots.

### How the rows follow the road

The offline generator reads the same polylines as the map. Group short
segments while every intermediate vertex stays within 65 cm of the line
through the endpoints. Start a fresh building line at the next bend.
Lay out the five primary streets first and fit the remaining frontages
against both sides of the other lanes. A row can be up to 36 m long, with
one to four courts facing that street. The threshold, worn ground, plan
and walls share the same door position. Roads, building clearances,
slope within each room, the river and monument precincts constrain the
fit. Inside corners may leave small yards. Surviving walls still lean,
lose masonry and change height independently of the street bearing.

The game now has **715 courts in 283 rows**, with 432 shared divisions,
26 reused rooms and 32 separate specialist sites at the arena, thermal
ruins and galleries. Sixteen households are concentrated in lower Triggio
and ten farther west. Livia and Felix and the occupancy pattern are
fictional. All counts describe the reconstruction.

| Complete rows measured against Figure 3 | Previous layout | Current |
|---|---:|---:|
| Rows inside both lines | 69 | 192 |
| Courts in those rows | 180 | 494 |
| Courts in rows wholly west of the theatre centre within that area | 1 | 234 |
| Plots crossed by the selected six modern centrelines | 18 | 0 |

For the west comparison, the dividing line is x = −234.92 m.
The old layout also had isolated ruins. Including those, the rectangular
plot area within that western portion rose from about 7,356 to 15,513 m².
Across the entire 12.47 ha study area it rose from 19,764 to 31,598 m².
These figures include uncovered yards. Each rectangle is clipped at
the survey boundary. Exclude margins of 1.04 m for the previous rows
and 1.21 m for this version, and use each older site's own mesh inset.
One single-court plot straddles the earlier line on the aerial
interpretation, clear of the actual game wall. The remaining 90 rows are
outside the study area. The six-way check uses the clipped centrelines
listed above. The previous layout toggle shows the old intersections.

### Verification

Run from the repository root. The old bake-west entry point calls the
same generator. The 32 specialist sites are retained as fixed inputs.

```sh
npx tsx tools/bake-triggio.ts
npx tsx tools/check-civitas-nova.ts
npx tsx tools/check-west.ts
npx tsx tools/check-triggio.ts
npx tsx tools/check-travel-points.ts
python tools/capture-masonry.py http://localhost:4173 /tmp/triggio --triggio
```

Check-west casts a normal out from each threshold and 20 cm inside each
end of each frontage. All samples on each row meet one common street
within 5.71 m, with less than 1.4 m variation along a row. The check also
tests 24,739 samples along routes, plot separation and the actual geometry.
The player traversed 45 lower streets and 10 outer routes totalling
6,125.8 m, then crossed every court threshold. This uses streamed
collision proxies, ground, the theatre, San Modesto, baths, amphitheatre
and Santi Quaranta. It excludes moving crowds and vegetation.

The same near and middle distance batches carry the new rows. There are
no extra textures. Of 23 paired Chromium views, 22 have identical settled
camera positions. The old off-street bridge camera moved against a wall
and was excluded. The 22 views at 390 × 844 show 27–57 calls and 36k–137k
visible triangles after streaming. These are debug HUD scene counts.
Physical phone frame rate and memory remain unmeasured.

| View in capture-masonry.py | Calls before → after | Triangles before → after |
|---|---:|---:|
| bathlane | 62 → 57 | 159k → 137k |
| theatre | 46 → 43 | 75k → 58k |
| filippo | 41 → 38 | 69k → 60k |
| modesto | 38 → 38 | 56k → 63k |
| arena | 34 → 35 | 31k → 40k |
