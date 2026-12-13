# Roman blocks in the town of AD 700

[Inspect the street pattern](https://gigagiova.github.io/medieval-wonder/map/#axes)
or [compare modern traces](https://gigagiova.github.io/medieval-wonder/map/#streets).
Red traces follow the decumanus and broadly parallel streets. Teal traces
pick out cross streets in the direction of the cardines. The two colours
describe orientation. They cannot date a lane.

## What survives in the evidence

* **Attested.** [Giampaola and Simon (1994)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Antica)/)
  describe two decumani and crossing cardines. An elongated rectangular
  pattern is particularly legible in the centre and east. Paving finds,
  including Corso Dante, support a Roman street network. The proportions
  of a whole block cannot give us the width of any one household.
* **Inferred continuity.** [Palomba (2023), §§4–5 and Fig. 1](https://journals.openedition.org/medievalista/6340?lang=en)
  identifies the Appia through town as the decumanus maximus.
  [Rotili (1992)](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
  describes the persistence of Roman routes, less regular additions and
  ruralisation in the west. [Rotili (2004)](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/)
  discusses the residential reuse of the theatre. The western quarter
  lay outside the smaller circuit before the Civitas Nova extension.
* **Hypothesis.** Similar property divisions survived on either side of
  that circuit. More roofs were kept up near the uphill markets and
  gates. In the west a roofed room might stand among several courts
  stripped down to their footings. Exact divisions, occupations, damage
  and household numbers are conjectural. We cannot confidently trace one
  principal cardo across the entire hill.

## Reading the model

The [Appia](APPIA.md) follows the Corso through the gates. The new rows
use a local bearing measured up to 70 m each way along that route. The
fitter first tries adjoining properties along and across this bearing.
It allows irregular edges at oblique junctions and fits shorter ranges
where monuments or existing houses interrupt the row. The ducal quarter
keeps its [own lanes](TRESCENE.md). In [Triggio](TRIGGIO.md), parallel
rows also face disused gaps, leaving the footprints of former streets
without painting new roads over the terraces. Modern comparison data
© OpenStreetMap contributors, ODbL 1.0, as described in the Appia notes.

The atlas classifies existing lane and track segments within 15 degrees
of the two local directions. It omits very short segments, the ducal
precinct and the western fan of paths by the arena. The overlay neither
connects missing pieces nor changes roads, landmarks, terrain or walls.

| Multi-property ranges | Rows | Mean length | Mean depth | Mean bay width |
|---|---:|---:|---:|---:|
| New inner ranges | 201 | 21.7 m | 7.3 m | 7.8 m |
| Western courtyard ranges | 207 | 25.4 m | 8.1 m | 8.0 m |

A row is one frontage within a larger insula. Means give each row equal
weight. There are also 165 individual infill sites in the inner town.
Of 304 new deep courtyard plots, 195 contain a repaired room. Of 701
western plots, 26 have one. The west has 368 lost street fronts,
including 217 plots reduced mostly to foundations. Both maps draw the
surviving walls in broken ink and give terracotta to the rooms in use.

## Reproducing the comparison

From the repository root with npm dependencies installed and Shapely 2
available, run the following commands. Only the first rewrites the
checked-in plan. No plot fitting runs on the phone.

```sh
python tools/benevento/bake-frontages.py
node --import tsx tools/check-frontages.ts
node --import tsx tools/check-inner-courts.ts
npm run build
python tools/benevento/measure-frontages.py dist/map/plan.json
```

At metre intervals, cast a 10 m segment out on each side of a street
and count samples intersecting at least one house or occupied room on
the atlas. Compared with revision 4c9da4a the share rose from 30.5% to
48.8% on the Appia and from 30.6% to 50.2% on 21 side routes. This
measures mapped roof proximity. A roof can lie behind an open plot,
landmark icons are excluded, and the older plan grouped some abandoned
houses with intact ones. These percentages cannot measure population.
