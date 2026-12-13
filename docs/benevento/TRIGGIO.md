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
The previous layout toggle shows game revision edf7f8e. The two GeoJSON downloads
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

The area between the two lines gives a limit for studying the density of
the lower quarter. Neither the aerial base nor the coloured strokes can
date the street below San Modesto. In particular the game no longer draws
a lane around the future enclosure. The atlas starts with the game alone.
Use **Previous layout** to compare revisions and **Streets today** for the
separate modern reference, including its pedestrian paths and squares.

## Which streets survived?

The evidence supports persistence of parts of a grid and selective reuse.
We have no inventory of roads open in 700. Our working assumption is that
longer routes between occupied places were more likely to see continued
traffic. We use the paving finds, the space occupied by the theatre and
baths, and the descent from Sacramenti to propose the principal bearings.
Individual turns and connections are conjectural. The main descent past the
theatre and baths has a single line all the way to the Appia. It no longer
shares a stretch with a second set of local paths. Four broader local
lanes lead past the occupied courts, along the low terrace, past the
northern blocks and towards the baths. Ten smaller links serve the rows.

Coordinates in [triggio.ts](../../src/benevento/triggio.ts) are local metres
from [the registration](REGISTRATION.md). Some control points and bearings
come from modern geography © OpenStreetMap contributors,
[ODbL 1.0](https://www.openstreetmap.org/copyright).
[Central extract](https://api.openstreetmap.org/api/0.6/map?bbox=14.765,41.128,14.775,41.136).
For longitude and latitude in degrees use
`x = (lon − 14.7745) × 111320 × cos(41.1305°)` and
`z = (41.1305 − lat) × 110574`. Centimetre precision is computational.
The following names identify reference locations only.

| Modern reference | Example OSM ways |
|---|---|
| Via Carlo Torre | 107378309 |
| Via Port’Arsa, Largo Carlo Torre, Via G. B. Bosco Lucarelli | 100445645, 107372776, 160151425, 423501739, 160151521 |
| Via San Filippo | 1253375672, 160151581 |
| Via San Cristiano and Via Bambino Gesù di Praga | 107372762, 107372771 |
| Via Teatro Romano and Via degli Orti | 107372779, 1254590331, 1254590330, 192771166, 1254590329 |

## Streets across the western town

Choose **Vicus Thermarum** on the game map to face the route by the baths.
This name is a navigation aid invented for the game. The earlier wall,
registered monuments, elevations and traced uphill plan remain in place.
The 774 extension appears on the atlas only.

The last layout treated too many present-day paths as routes in use.
It also superimposed parts of the local and through networks. To reproduce
the diagnostic, take the polylines from `westPaths` and `ROADS` in edf7f8e.
Subtract the length of their geometric union from the sum of their lengths.
Polygonise the union and count enclosed areas below 750 m². This limit
flags tight loops for review and has no archaeological significance.

| Western route check | edf7f8e | Revised |
|---|---:|---:|
| Lower local lanes | 45 | 14 |
| Outer paths around the arena and galleries | 10 | 4 |
| Length of these local and outer paths | 6,125.8 m | 2,676.0 m |
| Duplicate centreline length including through roads | 359.8 m | 0 m |
| Loops below 750 m² including through roads | 10 | 0 |
| Rows wholly inside the study area | 192 | 161 |
| Courts in those rows | 494 | 473 |
| Of these, courts in rows wholly west of the theatre centre | 234 | 221 |

A lane is one continuous authored path, which can cross several junctions.
The area comparison uses the registered Figure 3 trace and a dividing
line at x = −234.92 m. We no longer use agreement with modern side streets
as a test for accepting or rejecting an ancient plot.

### How the rows follow the road

The generator groups short segments while each intermediate vertex stays
within 65 cm of the line through the endpoints. A new building line starts
at a bend. Both sides can take rows of up to four courts sharing partitions.
The threshold, ground wear, building and map use the same door coordinates.
There are also 13 gaps between groups of ruins in the lower town and six on
the outer approaches. These suggest former frontages through the spacing
of the walls. Grass and scrub can grow across them. They receive no road
wear or map stroke. The middle remains free of tree trunks for passage.

There are **701 courts in 254 rows**, with 447 shared divisions, 26 repaired
rooms and 32 additional sites at the arena, thermal ruins and galleries.
Sixteen households cluster in lower Triggio and ten farther west.
Occupancy, abandoned frontages and individual households are fictional.

### Verification

Run from the repository root.

```sh
npx tsx tools/bake-triggio.ts
npx tsx tools/check-west-roads.ts
npx tsx tools/check-civitas-nova.ts
npx tsx tools/check-west.ts
npx tsx tools/check-triggio.ts
npx tsx tools/check-travel-points.ts
python tools/capture-masonry.py http://localhost:4173 /tmp/triggio --triggio
```

The road check tests duplicate edges, unsplit crossings, near misses,
crowded junctions, narrow forks and small loops. The smallest enclosed
area is 1,586 m² on active routes and 1,094.5 m² including overgrown gaps.
The frontage check casts a normal from each threshold and near both ends
of each row. All samples for a row reach the same alignment within 6.45 m.
The player test covers 5,466.6 m across paths, gaps and the full 832.3 m
route from Sacramenti to the Appia. It crosses all 701 thresholds with
terrain, streamed collision proxies and the major monuments active.
Vegetation and moving crowds are excluded from that test.

Of 23 pairs of Chromium views, 22 had identical settled camera positions.
The off-street bridge camera shifted by about 15 cm and was excluded.
The matched views at 390 × 844 show 28–55 calls and 35k–123k visible
triangles after streaming. These are HUD scene counts. Physical phone
frame rate and memory remain unmeasured.

| View in capture-masonry.py | Calls before → after | Triangles before → after |
|---|---:|---:|
| bathlane | 57 → 55 | 137k → 123k |
| theatre | 43 → 43 | 58k → 55k |
| filippo | 38 → 38 | 60k → 51k |
| modesto | 38 → 35 | 63k → 48k |
| arena | 35 → 35 | 40k → 41k |
