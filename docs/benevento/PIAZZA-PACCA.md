# Piazza Cardinal Pacca: burial evidence and map reconstruction

Research checked 28 October 2026. This addresses the owner's recollection of
burials discovered a few years ago beneath modern Piazza Cardinal Pacca
(also called Piazza Santa Maria), in the city centre. The recollection of
burials at this location is supported by the 2023 excavation reporting.

## What the retrieved reports establish

| Source | Retrieved evidence | Limits |
|---|---|---|
| [NTR24, 24 May 2023](https://www.ntr24.tv/2023/05/24/scavi-in-piazza-cardinal-pacca-corona-rinvenute-due-tombe-e-strutture-in-tufo/) | Quotes Gabriele Corona reporting “a circa due metri di profondità, due tombe” and damaged tuff structures; says earlier tombs had also been found in this square. | A political movement's statement, not the archaeologists' stratigraphic report. Its comparison to third-century-BC tuff structures does not date the graves. |
| [NTR24, 30 May 2023](https://www.ntr24.tv/2023/05/30/nuovi-ritrovamenti-in-piazza-cardinal-pacca-tra-gli-scavi-anche-tombe-e-uno-scheletro/) | Reports Soprintendenza experts exposing a human skeleton; funerary urns and tombs of different kinds were emerging in the same area. | No numerical date assigned to these graves. No connected catacomb gallery described. |
| [Il Mattino, Anna Liberatore, 30 May 2023](https://www.ilmattino.it/benevento/scavi_piazza_cardinal_pacca_ritrovato_un_teschio_umano-7432861.html) | Independently reports the skeleton, funerary urns and varied tombs during works for the PICS project. | Says finds are from various periods; does not establish AD 700 for a specific burial. |
| [AppiaPolis, 10 May 2023](https://www.appiapolis.it/2023/05/10/benevento-indagini-archeologiche-in-piazza-cardinal-pacca/) | Reproduces the excavation announcement: work began April 2023 under the Caserta/Benevento Soprintendenza; square is immediately north of the Roman theatre and west of the cathedral. Roman walls/pavements dated first–second centuries AD survive in the area. | The announcement predates the late-May burial reports. |
| [Altra Benevento, 21 May 2023](https://www.altrabeneventopossibile.it/articoli/cultura-turismo/domenica-tra-le-preesistenze-storiche-in-piazza-cardinal-pacca-piazza-santa-maria/) | Discusses cadastral/plan images, the Roman baths, San Pietro church/convent, Santo Spirito, San Giacomo and Santo Stefano; describes San Pietro as built in a large Roman bath basin. | A local political/cultural account. Its Isis temple location is a proposed identification, not an established discovery. |

The [Ministry excavation notice](https://cultura.gov.it/evento/indagini-archeologiche-della-soprintendenza-archeologia-belle-arti-e-paesaggio-in-piazza-cardinal-pacca-benevento)
is indexed and quoted in search results, but direct retrieval returned HTTP503
in this pass. Do not present that endpoint as directly read. The accessible
AppiaPolis account carries the same notice wording. Google returned an
interstitial and Bing unrelated results; Brave and the named local publications
were usable. Saved readable retrievals: `/workspace/npc-audit/research/pacca/`.

## San Pietro and the other churches

The accessible excavation notice identifies **San Pietro delle Monache**, a
female Benedictine monastery with a church inserted into a Roman thermal hall.
It says the monastery is known from the eleventh century. It also names
**S. Jacobi a Foro** and **S. Stephani de monialibus de Foro**. The latter was
in the centre of today's square and was demolished in modern times to improve
access to the monastery. The modern open square results substantially from
1943 bombing; it must not automatically be copied as an empty AD700 plaza.

The companion church research records San Pietro delle Monache at approximately
**41.1317444 N, 14.7728028 E**, from the Wikipedia site entry, with its former
front toward Via San Gennaro. This is a church anchor, **not a surveyed 2023
grave-trench coordinate**. The owner calls the missing church “San Pietro ad
forum”; the exact equivalence of that wording to this convent has not been
established. Avoid creating two large San Pietro complexes in the same area
simply to satisfy both labels. Also do not confuse this urban site with the
existing San Pietro extra muros site across the Sabato.

## AD700 reconstruction decision

- **Attested at the stated location:** Roman thermal fabric and later churches;
  buried human remains/tombs found in 2023 inside the modern city centre.
- **Not established by these retrieved reports:** the date of each discovered
  grave, frescoed Lombard family catacombs, a traversable ancient gallery
  network, or the 2023 trench's exact geographic polygon and ancient level.
- **Authorized reconstruction hypothesis:** a compact burial group in/along
  reused Roman fabric in the Pacca/forum quarter, with modest slab/cist graves
  and a limited access space. A small early place of worship may be represented
  as a predecessor of later San Pietro, but the complete medieval convent plan
  must not be called documented for700.

For map integration, use the Pacca quarter north of the theatre and west of
the cathedral, coordinate the small church and burial space as one precinct,
and fit authored construction to existing registered lots. Do not move the
Triggio chamber here and call it the exact2023 discovery; they are distinct
locations. Do not place the Pacca burials outside the urban circuit merely
because earlier Roman cemeteries were often extramural.

The reported2m depth is below the **modern** surface and does not establish a
2m-deep chamber relative to the street in700. Burial depth, access, dimensions,
furnishings and painted decoration require reconstruction decisions. Keep
certainty labels and source limitations in development documentation; the
owner has asked for an uninterrupted in-game experience without hypothesis
badges.

## Implemented registration · 14 December 2026

The [Ministry notice](https://cultura.gov.it/evento/indagini-archeologiche-della-soprintendenza-archeologia-belle-arti-e-paesaggio-in-piazza-cardinal-pacca-benevento)
was accessible on this pass. It confirms the bath hall and the later
monastery and explicitly leaves the Forum location uncertain.
The [July account of the Corso Dante trench](https://www.ntr24.tv/2023/07/10/corona-contraddizioni-della-soprintendenza-su-sondaggi-in-piazza-cardinal-pacca/)
is a local report quoting a campaigner. It provides a side of the square,
without individual grave coordinates.

The owner's aerial study replaces the placeholder parcel. Using the
game's east/south metre grid, the church reference point is
(-142.3, -137.6) and the burial court centre is (-171, -195).
Modern reference areas are [the bath remains](https://www.openstreetmap.org/way/480187862),
[the square](https://www.openstreetmap.org/way/107424993) and
[the archaeological area](https://www.openstreetmap.org/way/423814407)
(© OpenStreetMap contributors, ODbL). These are modern comparison features.

The nave is 22 × 10.8 m with a 3.5 m radius apse. An exterior path bends
through the existing lane to a 14 × 10 m enclosure. The offset gate gives
a person room to turn before descending. The family chamber at −3.3 m,
six slab covers above ground, its administration by San Pietro and this
route are fictional. No church is built over the trench. The wider modern
square remains occupied in the reconstruction.

Run the forum, burial-route, pacca-burials, stair-ground, sacramenti,
house-gaps and petrus-roof checks in tools with node --import tsx.

## Benedictine community in the reconstruction

The game interprets the precursor as a small Benedictine house for women.
In the Roman hall, four rows of benches face the altar. A central aisle
divides each row. The existing four corners of lot 20499 define the shared
sleeping room beside the burial lane. The door faces the lane and the
four pallets leave a passage to the lamp and book.
The [historical notes](HISTORY.md#the-benedictine-sisters-of-urban-san-pietro)
distinguish the monastic customs from the conjectural date and plan.

Use `?chapter=benedettine&lang=it` for *Due colpi*. Enter the west door
and approach Berta and Ada. The two responses have different return
memories. Use `?at=Dormitorium` for the dormitory entrance. The separate
extra-mural San Pietro and its abbess retain their original story.
