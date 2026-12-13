# The Appia in the walled town

[Compare the streets](https://gigagiova.github.io/medieval-wonder/map/#streets)
or [inspect the urban route](https://gigagiova.github.io/medieval-wonder/map/#id=platea).
Red marks the routes reconstructed in this pass. Blue dashes show selected
modern streets, including some stretches omitted from the game. The optional
purple line shows a published interpretation of the Roman route.

## Evidence and interpretation

* **Attested locally.** [Giampaola and Simon (1994)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Antica)/)
  discuss two decumani, crossing cardines and a rectangular module, particularly
  legible in the centre and east. Their examples of excavated paving include
  Corso Dante. There is no basis here for imposing one module across the hill.
* **Continuity inferred.** [Rotili (1992)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
  describes medieval retention of Roman routes alongside less regular additions.
  [Palomba (2023), §§ 4–5 and figure 1](https://journals.openedition.org/medievalista/6340?lang=en)
  identifies the Appia as the decumanus maximus between Porta San Lorenzo and
  Porta di Somma. See [Triggio](TRIGGIO.md) for the western evidence.
* **Hypothesis for AD 700.** Corso Dante, the road across Piazza Cardinale
  Bartolomeo Pacca and Corso Giuseppe Garibaldi provide the working centreline.
  The modern bends and junctions may preserve older plots. No uninterrupted
  excavated road is claimed. The comparative street names, today's piazza
  outlines, traffic arrangements and modern river crossing have no implied
  early medieval date. The reconstruction keeps the earlier town fabric,
  including the irregular court quarter and its workshops.

## How the lines fit

[The selected modern ways](../../tools/benevento/corso.json) contain the
OpenStreetMap identifiers and centrelines used for the comparison, ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
Coordinates are in the same local metres as the game. East is the longitude
difference from 14.7745° E times 111320 times the cosine of 41.1305°. South is
the latitude difference below 41.1305° N times 110574. Rounding to centimetres
is for reproducibility. It does not represent survey accuracy.

The model route measures 1,139 m from gate to gate. At one-metre intervals,
about 70% lies within 1 m of the modern reference and 92% within 7 m. The
median separation is 0.2 m and the mean is 2.7 m. Those figures measure how
closely we followed today's map. They cannot validate the road in antiquity.

* At San Lorenzo the model gate lies about 50 m from the modern line.
  The first stretch meets Corso Dante near Via Luca Mazzella. Moving the
  gate would also change the western approach and curtain, so the offset
  remains visible for review.
* At Piazza Pacca and the market the lane passes up to 6.5 m north of the
  modern reference to clear the oratory and stalls. Near Porta Summa it
  turns towards the existing gate. The official terrain is unchanged.
* The side streets inherit junctions and bearings from 21 selected ways.
  Their intermediate bends follow the earlier plan where possible. Eighteen
  end at traced lanes, three within the older open spaces. The short lane
  near Via Agilulfo stays straight. The alignment towards Trajan's arch
  follows Via Traiano. No modern street has been used as a dating criterion.
* The blue comparison includes longer stretches than the playable passages.
  At the Lombard court, churches and other protected sites, lanes end or
  join older paths. The blue comparison can therefore run over a building.
  Individual house boundaries, occupations and road widths are conjectural.
* South of Torre della Catena the former game path crossed the Sabato twice.
  Both crossings are gone. The Appia still crosses on Ponte Leproso and the
  road from Sacramenti still reaches its town-side ramp.

## Reproduction

From the project root, run `python tools/benevento/appian-blocks.py` with
Shapely 2.x and the project's npm dependencies. The script starts from the
seeded plan before these changes. It fits the Appia, clips side streets at
precincts and keeps their meeting points. It samples possible displacements
at approximately 11 m intervals. A path costs more when it cuts houses,
leaves existing lanes and yard boundaries, or makes a sudden turn. The
permitted lateral offsets are at most 6 m from the simplified guide. After
smoothing, the greatest sampled distance from the original modern side
streets is about 6.7 m. This is an artistic reconstruction choice.

Only parcels intersected by the rights of way are cut. Out of 88 affected
house plots, 72 usable building pieces remain. The script keeps oblique
party walls and excludes fragments too narrow to support rooms. The
affected garden plots retain their old clearance samples where possible.
[The baked geometry](../../src/benevento/blocks.json) feeds the renderer,
street masks, collision generation, navigation and both maps. The browser
does no polygon subtraction. Rebuild this file if the base parcels change.

The [independent figure trace](../../src/benevento/appia.json) comes from
[Palomba's figure 1](https://journals.openedition.org/medievalista/docannexe/image/6340/img-1.jpg)
at 1144 × 775 pixels. Following the registration approach in TRIGGIO.md, the
fit uses building edges, excluding the theatre. The fitted pixel coordinates
are u = 449.09249 + 0.5837215 x and v = 322.59828 + 0.5580158 z. Take the median
row of the blue stroke in alternate columns 162–886 above row 502 where
blue exceeds red by 115 and green by 90, then simplify at 1.25 pixels. The
stroke is approximately 20 m wide on the ground. Use it at neighbourhood
scale. It does not determine building lines.

Run `npx tsx tools/check-appia.ts` for route alignment, junctions, paving and
controller walks. The test covers the generated chunks, terrain and market
and aqueduct castle colliders. It walks the main route twice and each side
street outwards. It does not simulate dynamic crowds. The checks in
`check-plan-access.ts`, `check-travel-points.ts` and `check-west-roads.ts`
cover door and gate connectivity, arrivals and the Sabato crossing.
