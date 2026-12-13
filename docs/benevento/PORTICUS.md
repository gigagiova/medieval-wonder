# Porticus Romanae at the Santi Quaranta

The covered route follows the Roman terrace outside the early medieval circuit. In the
game, leave **Porta Sancti Laurentii** on the Appia and take the right fork downhill.
The longitudinal gallery has two short branches on the right as you walk in from town.
The second contains a lamp and a little jug. The daylight at the far end of the main
vault leads out toward Cellarulo.

## Location and the gate

* **Recorded.** The [site description and coordinates](https://it.wikipedia.org/w/index.php?title=Santi_Quaranta_(Benevento)&oldid=147593028)
  give 41°08′02.55″ N, 14°46′03.8″ E. In the game's projection this is approximately
  (−568, −394). The existing anchor (−548, −392) was retained. This places
  the pin opposite the west stretch, about 20 m along the alignment and 6 m
  to its south. A site pin does not locate the centre of a 60 m building.
  The long axis runs WNW–ESE. Both smaller galleries go into the terrace to the north.
* **Measured in the nineteenth century.** A. Meomartini, *I monumenti e le opere
  d’arte della città di Benevento*, [p. 309](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/339)
  describes traces going under the ramp of the Cupa dei Santi Quaranta toward
  Palazzo Pacca. His first four lengths total 145.95 m between the palazzo and
  the entrance of his day. He recorded 60 m of standing gallery including its two
  end walls. He gives 546.05 m overall, including roads and gaps between surviving
  traces. On [p. 310](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/340)
  he identifies both end walls as modern and infers a much longer original passage.
  The older site name refers to a later church.
* **Reconstructed.** In the game the gallery's east mouth is about 160 m in a
  straight line from the plan's gate. The palazzo and gate are different points.
  The earth track branches from the existing Appia and bends toward the eastern
  opening. The archaeological alignment makes an approach here plausible.
  We have no proof of its precise course in 700, of a continuous vault all the
  way to the gate then, or of a door into the gate. The player walks above ground
  between them. No secret underground link is modelled.

## Fabric and interpretation

* **Measured.** Meomartini [pp. 313](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/343)
  [and 314](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/344)
  distinguishes three phases. Six western openings have a 1.26 m straight lower
  part and 0.66 m radius heads. The central three are semicircles of the same radius
  separated by 3.75 m piers. The surviving eastern opening is 1.47 m wide with
  1 m straight sides, with a higher springing. He describes brick bands alternating
  with quasi-reticulate facing around a concrete core. The [facing](MASONRY.md) follows
  the brick belts and toothings around the diamond-set tuff. The eastern springing is
  lowered 18 cm to fit under the common barrel on level terrain. Meomartini suggests
  the floor originally rose toward town.
* **Measured and inferred.** On [p. 319](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/349)
  he records a brick ledge 30 cm across and 1.30 m above what he takes to be the
  old floor, a 1.50 m vault radius and a reconstructed height of 3.55 m at the back.
  He also describes two small lights in the vault, omitted here. The original
  commercial, storage or circulation function remains debated. The often cited
  [FAI schools report](https://www.ntr24.tv/2015/11/13/mattinate-fai-anche-a-benevento-studenti-ciceroni-guideranno-coetanei-alla-scoperta-dei-santi-quaranta/)
  presents public circulation as a possibility.
* **Secondary evidence.** The Italian site description linked above, sections
  *Descrizione*, *Corridoio principale* and *Livello superiore*, synthesizes
  Meomartini and C. Ebanista, *Il complesso dei Santi Quaranta. Archeologia e
  storia* (2006), pp. 179–210. It supplies the approximately 3.25 m span of the
  main barrel, springing at about 3.30 m, the longer return's approximately 17 m
  length, the two blind arch bays of the eastern corridor, and upper rooms with
  traces of two column bases. It also records severe wartime damage in 1943.
  The present roofless state cannot be projected directly back to 700.
* **Artistic hypotheses.** The orientation of 21.8° south of east, heights left
  standing, open ends, side passage terminations, cross-sections, visible backs of
  the retaining walls, irregular skyline, column stumps, lights and precise room
  positions are choices for the game. The eight eroded neighbouring rooms and
  three open rooms against the gallery piers suggest
  the formerly urban district outside the contracted circuit. Their plans and roof
  survivals are invented. The existing terrain terrace abstracts the original
  difference in ground levels. The lit shelf evokes [Matthew 25:8](https://www.biblegateway.com/passage/?search=Matthew%2025%3A8&version=VULGATE).
  The verse is a reading prompted by the vessels, not a local inscription.

## Checking the walk

Run `npx tsx tools/check-porticus.ts`. The local test sends 36 clearance rays through the galleries and three additional doorways,
checks flanks and roofs, and walks the production capsule across a one-metre
terrain grid following the same height function. It checks the approach from the
gate coordinates down the surface track, entry, both blind branches, a west exit
and return to the teleport. It excludes other world assets, NPCs and the actual
gate meshes. A passing run reached all 13 waypoints in about 367 m. The earlier
two-passage validation uses superseded geometry.
