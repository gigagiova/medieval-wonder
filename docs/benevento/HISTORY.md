# Benevento, AD 700: historical reconstruction notes

The game's town is Benevento (Beneventum) in **AD 700**, under **Duke Gisulf I** (689–706), a generation
after Bishop **Barbatus** (bishop 663–682) and Duke **Romuald I** (662–687) and his Catholic wife
**Theodorada**. Everything below is checked against that date: what existed, what was ruined, what was
not yet built. Scratch map: `scratch-map.svg` / `scratch-map.png` (the reconstruction drawn over the
user's plan, in plan pixels). Mysteries and readable texts: `SECRETS.md`.

See [Worn stone and single blocks](MASONRY.md#worn-stone-and-single-blocks) for the inferred stone finishes, construction details and limits of the visual reconstruction.

**Basalt paving (visual hypothesis).** The surviving [Via Appia Antica near Rome](https://www.parcoarcheologicoappiaantica.it/luoghi/via-appia-antica/) provides a comparison for the fitted, irregular volcanic stones used in the game. The size, source of the stone and its reuse on individual floors in Benevento in AD 700 remain uncertain.

## 1. Sources

Primary and scholarly (consulted directly or through the encyclopaedic syntheses that quote them):

- G. Bertelli Buquicchio, "Benevento", *Enciclopedia dell'Arte Medievale* III (Treccani, 1992):
  https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell'-Arte-Medievale)/ — walls, gates,
  circuit lengths, the Civitas nova, churches and their dates, cathedral of 600, houses and pontili.
- M. Rotili, "L'Europa tardoantica e medievale. I Longobardi: Benevento", *Il Mondo dell'Archeologia*
  (Treccani, 2004): https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell'Archeologia)/ ;
  M. Rotili, *Benevento romana e longobarda. L'immagine urbana* (Napoli 1986); *La necropoli longobarda di Benevento* (1977).
- A. Meomartini, *I monumenti e le opere d'arte della città di Benevento* (1889), pp. 244–254 (Wikisource):
  https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/270
  — position of Porta S. Lorenzo (between palazzi Pacca and Pedicini), baths between Porta S. Lorenzo
  and Port'Arsa, the theatre (long mistaken for the amphitheatre), "Porta delle Calcare", bridges.
- Paul the Deacon, *Historia Langobardorum* (late 8th c.), IV–VI (siege of 663, Sesuald, perticae V 34).
- *Vita Barbati* (9th c.): the tree and the golden viper (legend).
- *Edictum Rothari* (643), c. 376 (*masca*).
- Wikipedia (it): "Storia di Benevento", "Ducato di Benevento", "Teatro romano di Benevento",
  "Centro storico di Benevento", "Arco di Traiano (Benevento)", "Rocca dei Rettori" (starting points).
- Geometry: OpenStreetMap (© OSM contributors, ODbL) for monuments, walls, rivers; EU-DEM 25 m via
  OpenTopoData for the ground; the user's plan `urban-plan-reference.webp` for the town's internal layout.

## 2. The date and its consequences

| Thing | Date | In AD 700? |
|---|---|---|
| Lombard circuit restoring the late-antique wall (excludes the ruralised west) | late 6th–early 7th c. | **yes** |
| Torre della Catena (fort guarding theatre, amphitheatre, Appia) | 7th c. | **yes** |
| First cathedral of S. Maria, on the forum | consecrated 15 Dec 600 | **yes** |
| Nunnery of S. Pietro *extra muros* (Theodorada) | before 687 | **yes** |
| S. Ilario a Port'Aurea (two domes in line) | late 7th/early 8th c. (masonry) | **yes (new)** |
| Curtis ducis in the Roman praetorium (*planum curiae*, Piano di Corte) | since 6th c. | **yes** |
| S. Marciano on the Calore (reused temple) | attested 724 | no (excluded; may already exist) |
| S. Sofia a Ponticello (Romuald II) | 706–731 | **no** |
| Roman equestrian statue at the later Piazza Piano di Corte (*Caballus*) | Roman | **yes** (§5 "Ad Caballum") |
| S. Pietro ad Caballum (hall, one apse, two domes in a row) | undated; its type is S. Ilario's (late 7th/early 8th c.) | **yes (inferred)** |
| S. Benedetto ad Caballum with xenodochium | first documented Sept. 742 | **no** (named in a readable) |
| S. Angelo de Caballo | undated | no |
| S. Sofia (Arechis II, 758–760) and its nunnery | 758–768 | **no** — its site is the dukes' orchard |
| Civitas nova of Arechis II (theatre, baths recovered) | after 758, by 774 | **no** — theatre and baths outside |
| Sacrum Palatium of Arechis II | 758–787 | **no** — the older curtis stands |
| S. Modesto (old Via Episcopio site) | conflicting c.649 tradition / 758–774 parish history | AD 700 monastic precinct extrapolated from later evidence, see [SAN-MODESTO.md](SAN-MODESTO.md) |
| Ss. Lupolo e Zosimo, other churches of the Civitas nova | 758+ | **no** |
| Porta Somma at the Rocca (east annex) | by 926 | **no** — the old gate is ~150 m further west |
| Cathedral rebuilt by Bishop David / Sico; its crypt frescoes | 782–832 | **no** |
| S. Bartolomeo (relics of 838) | 838+ | **no** |
| Rocca dei Rettori | from 1321 | **no** |
| Cloister of S. Sofia, Romanesque cathedral façade, campanile | 12th–13th c. | **no** |
| Jews documented | 9th c. | not shown as a quarter (noted only) |

## 3. Scale and registration

The current [registration and measurements](REGISTRATION.md) supersede the early estimates below.
The origin is 41.1305° N, 14.7745° E. X increases east, Z south. Heights use [the 5 m regional terrain model](TERRAIN.md) with 100 m subtracted for rendering. The historical plan is registered by an eleven-point spline followed by a fit to mapped wall remains.
- **Is the plan's internal geometry exact?** No. A test that fitted modern OSM street centrelines to the
  plan's corridors (see `tools/benevento/streetfit.py`, `brute.py`) found no transformation that puts
  them in the plan's streets better than chance (line-overlap 0.23 vs 0.27 random). The plan is
  schematic in detail, so it is treated as **the authority for the town's internal layout** (streets,
  blocks and open spaces), placed on the real ground through the spline; OSM/DEM provide scale,
  orientation, the wall circuit, rivers, heights and landmark positions. With the spline the cathedral
  falls on the plan's long block and S. Sofia beside the plan's square cloister.
- The reconstructed circuit is 3.066 km long and encloses 32.44 ha. Its overall span is 1,114 × 609 m.

## 4. The walls and gates in 700

The late-antique circuit, rebuilt by the Lombards around 600 with stones from the amphitheatre and
Roman tombs (opus incertum with spoil, ~12 m high, square and round towers), drawn as the plan's outline
minus the Civitas nova (the plan's shaded area 1) with the uncertain eastern enclosure retained. Its
inner west line runs from the NW corner past the remains still standing (OSM ways 373786220,
373759266) to the Arch of Sacramento and on to Porta Rufina.

**Curtain and galleries, artistic reconstruction.** The [masonry evidence](MASONRY.md)
describes large reused blocks below mortared river stone, with occasional tile
and squared Roman stone above. The walk retains short courses of salvaged tile.
Recessed lime bedding at the coping, tower sills and brick arches is inferred from the mortared masonry.
The irregular coping, chipped returns and gallery sills suggest different
episodes of repair. Their profiles and degree of wear in 700 are conjectural.
The tower positions have [different levels of certainty](TOWERS.md).

**Tower watch (hypothesis).** Paul the Deacon, *Historia Langobardorum* V.7–9,
describes the siege of Benevento in 663. A watch on the walls is inferred.
One sentinel in each of the eight reconstructed galleries is a staging choice.
The sources give no roster or post locations for 700.

Gates: **Porta Aurea** (the Arch of Trajan, on the Via Traiana), **Arcus Sacramenti** (the arch at
the forum, reused as a gate), **Porta Sancti Laurentii** (NW, where the decumanus leaves for the
Appia and the Calore), **Porta Gloriosa** (north, at the bridge of S. Onofrio), **Porta Rectoris**
and a **postern** on the north side, **Porta Rufina** (south; the older one, displaced later), and the
east gate at the end of the decumanus (**Porta Summa**, in its older position). Uncertain: the exact
line of the east side before the 926 annex, and the old
position of Porta Rufina.

### Porta Rufina · what the images show

**Attested in later sources.** [Treccani, *Benevento*, Urbanistica e architettura](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
describes the early circuit reaching Rufina from the Arch of Sacramento and
the subsequent displacement of the gate. Liborio Pizzella's [plan drawn in 1763,
published in Stefano Borgia, *Memorie istoriche*, II, 1764, p. xxvi](https://commons.wikimedia.org/wiki/File:Mappa_di_Benevento,_Pizzella_1764.jpg)
labels **Porta Rufina antica** separately from the more southerly, ornamented
gate. In the older gate vignette a single round arch abuts a taller, roofed
building on the viewer's right. The lower building beyond it blends into
the street. Compare [Piperno's 1717 view](https://commons.wikimedia.org/wiki/File:Mappa_di_Benevento,_Piperno_1717.jpg),
which labels only one Rufina. Neither image establishes the date of the buildings
in Pizzella's vignette or identifies the exact site of the seventh-century gate.

**Reconstruction for AD 700.** Retain the registered lane end and the southern
curtain. Borrow the asymmetric silhouette and paired openings from the old
gate vignette. Interpreting the adjoining building as a covered watch station
is conjectural. Its lower shutters, through passage on the wall walk, tile roof,
lamp and door hardware are artistic choices. The 3.12 m opening, 4.60 m nominal
crown and 10.65 m eaves are game dimensions. The engraving supplies no scale for these elevations. The rounded
corners, uneven beds, settled jambs and worn openings are inferred details. The arch uses the local [masonry comparisons](MASONRY.md).
The jambs continue the courses of the southern curtain. The wall above
the arch runs up to the parapet without a separate projecting front.
The profile and wear of the stones are inferred. The end of the house on
traced parcel 1809 is set back 5.4 m from the gate axis, with its rear face
3.35 m from the wall centreline. This local adjustment keeps the passage
and the turn into the lane open. The distances are design choices.

**Port’Arsa is a separate question.** The [photograph by Decan](https://commons.wikimedia.org/wiki/File:Benevento-Port%27Arsa.jpg)
shows the pale dressed arch and adjoining rubble. The [overview of the walls](https://it.wikipedia.org/wiki/Mura_di_Benevento)
suggests a late Roman origin for this entrance. Treccani associates it with
Porta de Hiscardi of the Civitas Nova and suggests the present gate is modern.
The game retains the [Triggio routes](TRIGGIO.md) outside the early circuit.
The photograph provides a local comparison for the stonework only.

Run `node --import tsx tools/check-rufina.ts` to probe the passage, both piers
and the asymmetric skyline in collision and at three viewing distances.
`node --import tsx tools/check-wall-walk.ts` traverses the walkway overhead.

## 5. Places (position; what survives; how it is shown in 700)

World coordinates in metres (x, z).

- **Curtis Ducis** (506, −140) — Piano di Corte, the plan's shaded circle 5. Nothing of the Lombard
  residence survives. Shown with the old gastald's-palace module (a walled court, hall with hearth,
  frescoes, stables), as the dukes' residence before Arechis' Sacrum Palatium.
- **Reading at the writing desks** (hypothesis). The scribe’s rolls repeat
  the fictional granary tally in `horreumCurtis`. The household accounts
  follow the marks on the wax tablet. The home psalter quotes Psalm 1:1,
  and the San Modesto copies follow Psalm 25:8 in the Vulgate numbering.
  The placement of these texts and the library rolls is conjectural.
  The synagogue scroll quotes Deuteronomy 6:4 in Hebrew.
- **Hearths and watch fires** (inferred use, hypothetical fittings). Brogiolo's
  Brescia comparison below attests hearths in an early medieval Italian house.
  A parallel for metal cauldrons and suspension hardware is R. Bruce-Mitford,
  *The Sutton Hoo Ship-Burial*, vol. 3 (British Museum, 1983). That seventh-century
  English burial provides no evidence for the furnishings of Benevento itself.
  The oval stone settings, the domestic pole tripod, the larger pot on an iron
  crossbar in the ducal hall and the braced fire bowls at the gates are artistic
  reconstructions. Their dimensions and metal finishes are conjectural.
- **[Trescene](TRESCENE.md)** around the ducal court uses the traditional northeastern district
  name as a locator. The two vaulted street crossings and the distribution of weaving, stores and
  tack rooms on reused Roman footings are conjectural. Local sources attest the building types
  across a much longer period than the game's date. Rotili describes the use of masonry and timber
  and records seventh-century personal ornaments in the Benevento area. The forked braces and
  decorated ties on upper rooms and shopfronts are an artistic reconstruction. See
  [Carpentry in the court lanes](TRESCENE.md#carpentry-in-the-court-lanes) for the distinction.
- **Episcopium**: cathedral of **S. Maria** (−14, −98), consecrated 600: a modest basilica with atrium
  (the 8th-c. atrium is attested by tomb slabs), built with the old abbey-church module, the bishop's
  books in the library module beside it (its "secret cabinet" of Hermetic texts stays as fiction).
  Today's cathedral is a 1950s rebuild over the 12th-c. one; the first church survives as the crypt.
- **Forum** (−40, −168): a market among the remains of a temple; a statue base (illustrative).
- **Arch of Trajan / Porta Aurea** (389, −224): complete then as now (AD 114); part of the walls.
- **Arch of Sacramento** (−76, −61) with the late-antique pentagonal tower beside it (OSM "Torre
  tardoantica"): stripped of marble, a gate.
- **Roman theatre** (−234.92, −26.18): Hadrianic, ~90 m across, cavea on vaulted substructures behind an
  outer arcade of 25 arches per order; outside the walls in 700; houses in its arches (reuse certain
  from archaeology), rooms beneath the seats, the stage wall broken. The cavea is built block by block
  (`theatrum.ts`): 12 rows of the ima cavea, a walkway (praecinctio) and a parapet wall (balteus), 10
  rows of the media cavea, a second walkway and balteus, 6–7 rows of the summa; 5 radial stairs below and
  11 above, two steps to every row of seats; every seat block with tread, riser and worn nose. Ruined
  for 700: the orchestra silted over the first row and a half, the top rows robbed for lime (unevenly
  round the curve), two sectors slumped where the vaults beneath fell in (rubble slopes, fallen blocks,
  the upper arcade gone over them), single blocks missing, shifted and tipped, earth and weeds in the
  joints.
- **Thermae** (−419, −140): the baths between Porta S. Lorenzo and Port'Arsa (Meomartini), outside the
  circuit. The broad location is historical. The extent, surviving height and
  arrangement in 700 are **hypothetical**. The reconstruction uses a Roman
  public bath plan with a vaulted cold hall, large tripartite windows, a
  swimming basin and a round hot room. Compare the [Baths of Caracalla](https://soprintendenzaspecialeroma.it/luoghi/terme-di-caracalla/)
  in Rome for the architectural type and Vitruvius, *De architectura* V.10
  for the suspended heated floor. The octopus panel is an invented marine
  mosaic. Its story comes from Pliny, *Natural History* IX.92.
- **Sepulcrum Radichis, Via San Cristiano** (modern Casa Campi) (−416, −104). **Attested.** L. Tomay,
  [*Benevento longobarda*](https://www.academia.edu/8586409/Benevento_longobarda_dinamiche_insediative_e_processi_di_trasformazione)
  (2009), fig. 17 no. 10, p. 135 and n. 57, reports a Lombard cemetery
  inside a large imperial brick building and an epitaph for Radichis, son of
  the gastald Ansfret. The 2007 excavation was unpublished when she wrote.
  [The excavation](https://commons.wikimedia.org/wiki/File:Casa_Campi,_Benevento_04.jpg),
  [the vaulted room](https://commons.wikimedia.org/wiki/File:Casa_Campi,_Benevento_06.jpg)
  and [the brick arch](https://commons.wikimedia.org/wiki/File:Casa_Campi,_Benevento_09.jpg)
  appear in Antonio De Capua's 2016 photographs. These show multiple periods.
  The later farmhouse is absent in AD 700. The exposed arch guides the
  radial brick courses. Continuing those joints around the edges and
  across the soffits of all six openings is a reconstruction. The photograph
  does not establish the original bond through the wall.
  **Inferred.** The remains may belong to the same baths as the vaults
  across Via San Cristiano. The room and burial court follow the modern
  [house](https://www.openstreetmap.org/way/373782888) and
  [excavation](https://www.openstreetmap.org/way/381974236) respectively
  (© OpenStreetMap contributors). They replace a two-lot speculative ruin.
  **Burial parallels.** Tomay p. 132 records a reused marble cover with the
  painted name *Munoaldus Saxsus* at the cathedral. At the Museo del Sannio
  cemetery, closely spaced graves included masonry chests packed with reused
  stone, pebbles and brick, with tile covers (p. 137, figs. 20–21).
  The [Fiesole grave](https://commons.wikimedia.org/wiki/File:Tomba_longobarda_01.JPG)
  illustrates the low stone surround. The pitched lid borrows its profile
  from the [sarcophagus attributed to Gisulf at Cividale](https://commons.wikimedia.org/wiki/File:Tomba_del_duca_Gisulfo.jpg).
  The narrow capitals and crosses draw on [Cunipert’s slab at Pavia](https://commons.wikimedia.org/wiki/File:Lastra_tombale_del_re_longobardo_Cuniperto_%28ca._660-700%29_-_Musei_Civici_di_Pavia.jpg).
  **Carving parallels.** The moulded chest, flanking animals and scalloped
  corner blocks draw on a [Christian sarcophagus at San Vitale, Ravenna](https://commons.wikimedia.org/wiki/File:Italie,_Ravenne,_basilique_San_Vitale,_sarcophage_dans_la_cour_%2848087059608%29.jpg).
  The confronting peacocks, cup and cross adapt the [Teodote screens at
  Pavia](https://it.wikipedia.org/wiki/Plutei_di_Teodote). Those marble
  screens are church furnishings from the first half of the eighth century,
  a slightly later comparison for Lombard carving.
  **Hypothesis.** The lane, connected bays, broken vault, number of graves,
  arrangement, lamps, marble chest, reliefs and inscribed lid are illustrative. The game uses the
  reported name alone. The epitaph does not establish a sarcophagus here,
  the location of Radichis’s individual grave or a burial date by AD 700.
- **Amphitheatre** (−593, −214). **Attested context** — the western district
  lay outside the early Lombard circuit and returned to rural use. Stone
  from the arena was reused in the walls. See [the western survey](WEST.md#what-survived-in-benevento)
  and Bertelli Buquicchio, *Benevento* (1992). **Inferred form** — an oval
  cavea divided by stairs and a circulation walk above the arena podium.
  Compare the [amphitheatre at Pompeii](https://pompeiisites.org/en/archaeological-site/amphitheater/)
  for the seating divisions. **Reconstruction hypothesis** — by 700
  quarrying has opened wide breaches, exposing radial walls and leaving
  about half the seating structure and arcades in place. The two banks
  of nine and ten rows, four vaulted passages, eight surviving stair
  runs, brick-faced outer arcade with 32 lower and 16 upper arches, and
  continuous four-metre flagstone walk with a limestone kerb are artistic
  choices. The extent of stone removal in 700 is unknown.
- **[Santi Quaranta](PORTICUS.md)** (gallery centre −562.80, −373.30). One Roman gallery and side rooms
  below a colonnaded terrace. Two brick columns and herringbone brick paving
  are recorded on the upper level. The small church above the eastern return
  in AD 700, the 6.5 m marble colonnade and the lower mosaic are
  conjectural. The church is first securely documented on 31 May 1180.
  The monk, the silver box and its contents in *XLI* are fictional. The
  story of the guard replacing one of the Forty comes from the tradition
  of Sebaste. No local martyrdom or burial labyrinth is implied.
- **Torre della Catena** (−517, −27): the 7th-c. fort (today isolated by 1943 bombing); enterable.
- **S. Ilario a Port'Aurea** (429, −285): the little church with two domes in line on the Via Traiana.
- **Ponte Leproso** (axis from (−736.8, −143.4) to (−788.5, −61.4), OSM way 59431406, 97 m: the whole
  modern bridge with its 18th-c. additions and approaches): the Appia over the Sabato, "pons marmoreus quod
  dicitur de Leprosis" in a charter of 1077, named Leproso first in 830. **Size, re-checked (2026)** against
  the only survey, A. Meomartini, *I monumenti…* (1889), pp. 277–283 and Tav. XL–XLI (Wikisource, pages
  djvu/303–308), and it.wikipedia "Ponte Leproso" (which summarises him and notes that Galliazzo's entry has
  "svariate imprecisioni"):

  | | Meomartini (measured) | game before | game now |
  |---|---|---|---|
  | arches | 5 equal, radius 4.35 (span 8.70) | 5 × 8.70 | 5 × 8.70 |
  | arch centre | on the **lower** line of the impost band | on its upper line (+0.60 m) | lower line |
  | impost band | 0.60 high, standing out 0.32 | 0.60 / 0.25 | 0.60 / 0.32 |
  | piers | 5.00 thick, 7.50 long (= width of the bridge) | 5.00 × 7.50 | same |
  | cutwater | triangular, upstream only, stands out 2.50 | 2.90 | 2.50 |
  | voussoirs of the face rings | 1.20 long | 0.95 | 1.20 |
  | pier above the footing (platea) | 4 courses, 2.58 m visible (more buried) | 4.4 m, but buried by the silt | ~0.25 m above the gravel bed + band |
  | bridge between abutments | 5 × 8.70 + 4 × 5.00 = **63.5 m** | 63.5 m | 63.5 m |
  | roadway | level over the bridge | 7.0 m above the water | **6.4 m** above the water (crown extrados + 0.35 m of fill and paving) |
  | approach, town side | walls of bossed blocks ~62 m long, the road falling steeply, then gently, then level | 45 m at 9–10 % | 62 m, 55 % of the fall in the first 22 m, the rest by 50 m, level after |
  | approach, far side | not known | 51 m walled ramp at 10 % | the same fall; bossed walls only to 12 m past the abutment, then an earth bank (agger) |
  | ground under the bridge | (1889: the river pushed to the left bank by the mills, three arches silted) | the 1889 state: three arches silted to 0.4–0.6 m *above* their springing | the unmodified regional 5 m terrain grid below the spans |

  So the arch module was right (and the world scale is: equirectangular metres from OSM, checked); what made
  the bridge read as "way too big" was the way it sat in the land: the modern (DEM) ground, raised by the
  silt the mills caused after 1077, buried the three northern arches above their springing, so from the
  meadow one saw a solid wall ~5.5 m high and ~170 m long (ramp foot to ramp foot) with only the tops of
  the openings showing; the deck was 0.6 m too high (arch centre on the wrong line of the band); the far
  ramp was walled in bossed blocks for its whole invented length. The December revision retires the artificial
  gravel shelf. The regional survey now supplies the ground across all five openings and a winter
  stage estimate determines how far water covers the bars. Only the town approach has its attested walls.
  Why the real bridge looks smaller
  today: only one Roman pier and parts of two Roman arches survive, both narrowed (to ~8 m and 4.55 m) and
  hidden by the mills; the other three openings are Nauclerio's lower segmental brick arches of 8.30–8.36 m
  (1712); the platea and the banks have risen. Other features after Meomartini: the arches spring from the
  band, all in pseudisodomic work of big, roughly bossed limestone blocks (whence "marmoreus"), the rings of
  great wedge-shaped voussoirs; tuff footings. Restored under Valentinian, Valens and Gratian (367–375),
  whose names were on the parapet (a readable; the wording after the names is reconstruction). Left out as
  later: Nauclerio's four southern arches (1712), the widened mill pier and the mills (after 1077), the
  hospice (830). One downstream ring relaid in brick stands for the late-antique repair. The Appia and the
  lane from the town run to the ramp feet; trees are kept off the bridge, the ramps and the meadow upstream
  on the town bank (the view from the lane). **Pons S. Onuphrii** (−86, −372) over the
  Calore at Porta Gloriosa (today's Ponte Vanvitelli, medieval core).
- **S. Pietro extra muros** (−858, −6). [Paul the Deacon, *Historia Langobardorum* VI.1](https://www.thelatinlibrary.com/pauldeacon.html)
  records Theuderada's foundation outside Benevento and a community of women there.
  The game places the house across the Sabato on the Appia. Its precise footprint and the
  state of the church in AD 700 remain uncertain. The four covered walks around a cistern,
  sleeping cells, common table, burial ground and gate are a **hypothetical** reconstruction
  of the community's daily life. The sisters and the madder-dyed linen story are fictional.
  See [People](PEOPLE.md) for the historical sources and [Piazza Pacca](PIAZZA-PACCA.md)
  for the separate in-town church.
- **Iseum** (−33, −73): Domitian's temple of Isis (AD 88/89), its remains in the square before the
  bishop's church. The temple itself has never been found; the evidence: (1) one obelisk was standing
  in front of the cathedral by 1597 (now Piazza Papiniano; its twin is in the Museo del Sannio; both name
  Domitian and a patron often identified as Rutilius Lupus); (2) H. W. Müller (*Der Isiskult im antiken Benevent*, 1969;
  Ital. tr. 1971) put the temple near the cathedral; (3) a red-granite sphinx was found in the
  Superintendency's excavations in the cathedral area in 2009 (Pirelli, "The Imperial Iseum in Benevento
  and its Zoomorphic Gods", 2023, n. 42); (4) most of the ~50 Isiac pieces came out in 1903 (Meomartini,
  Marucchi, Savignoni, *NSc* 1904) from the foundations of the late-antique/Lombard town walls, i.e. as
  spolia, so their findspot does not give the temple's site — Meomartini himself preferred the
  north-east near the Arch of Trajan, others the theatre. Since the temple stood inside the Roman town
  and its spolia are in the walls of the 4th–7th c. circuit, the most defensible place is the centre,
  by the cathedral. **Hypothesis.** The location remains disputed. The [pair of red granite
  obelisks](https://it.wikipedia.org/wiki/Obelischi_egizi_di_Benevento) was just over three
  metres tall, with a thicker foot and a single column of signs on each of four faces.
  The same four texts occur on both monuments. See Müller (1971), pp. 14–15, 76–78,
  [plate II](https://commons.wikimedia.org/wiki/File:Muller_-_Il_culto_di_Iside_-_Tav_II.jpg)
  and Erman, *Obelisken roemischer Zeit* (1893), pp. 210–218. The signs here are a
  hand-drawn abbreviation. The surviving second obelisk is incomplete. The date of
  the break is unknown, so both still rise over the stair in this interpretation.
  Their later Christian fittings are absent.

  A four-column porch, sphinxes on the approach and a hall of columns beyond
  take their cues from [proposed reconstructions of the complex](https://it.wikipedia.org/wiki/Tempio_di_Iside_(Benevento))
  (Pirelli, *Il culto di Iside a Benevento*, 2006, pp. 131–133 and fig. 8).
  The new roofless hall retains one high corner, with the east side quarried down.
  Its elevation, papyrus capitals, winged disks, the exact pedestals, oil lamps and
  distribution of statuary in 700 are artistic choices. No surviving plan fixes them. The scans listed in the [sculpture credits](../../public/models/spolia/CREDITS.md)
  provide analogues. The seated king, for example, is based on an Oxford object. The new
  backs and undersides fill unrecorded areas of the digital models.
- **Ad Caballum** (499, −108; teleport "Ad Caballum"): the little square before the curtis gate.
  Treccani's *Enciclopedia dell'Arte Medievale* ("Benevento", G. Bertelli Buquicchio 1992): "near the
  palatium stood churches with a singular dedication: S. Angelo de Caballo, S. Benedetto ad Caballum,
  documented for the first time with an annexed xenodochium in September 742, and S. Pietro ad Caballum, a
  hall with one apse later turned into a dwelling"; with S. Ilario a Port'Aurea it is "one of the southern
  prototypes of the church with domes in a row". Rotili's topography puts S. Benedetto ad Caballum and its
  xenodochium by the *platea loco Caballi nomine* ("the square of the place called the Horse"); later
  sources place S. Pietro ad Caballum in the *area caballi* where an equestrian statue stood; the parish of
  S. Pietro a Caballo, by then gone, was joined to SS. Salvatore in 1661 (it.wikipedia "Chiesa del
  Santissimo Salvatore (Benevento)"). Two fragments of an equestrian monument were found **in Piazza Piano
  di Corte in 1920** (Museo del Sannio, kept in the depot yard; *Il Mattino* and the Province's museum
  project, 2023–24), i.e. on the *planum curiae*, the old praetorium where the dukes' curtis stood. So the
  "Horse" was a Roman equestrian statue by the ducal residence, and the churches took their name from it.
  The user remembered a "chiesa ad Caballum in the city centre": that is right in substance (Piano di Corte
  is in the middle of the town of 700), but there were three, and none is dated before 700. **Shown**:
  the statue still on its pedestal (marble, over life size, the rider broken off at the waist; the
  material of the 1920 fragments was not checked; the pose, walking with a foreleg raised, is the type's;
  readable `caballus`, the base's words reconstruction), in a small square of old paving, and on its east
  side **S. Petrus ad Caballum** as a household church of the curtis quarter: rubble and brick, one apse,
  two little domes on square drums in a row, a Roman lintel and column drums at the door, a churchyard
  with graves and a reused sarcophagus (readable `petrusCaballi`, text invented). Its existence in 700 is
  an **inference** from its type (S. Ilario's date); S. Benedetto ad Caballum (742) and S. Angelo de Caballo
  (undated) are left out and named in the readable. Positions: the square is placed in front of the curtis
  gate where the OSM Piazza Piano di Corte lies; exact sites of the churches are not known.

  **Artistic reconstruction.** The swept mane, traces of a bridle and the folds
  of the rider’s mantle are conjectural, as are the breaks at the waist, shins,
  raised knee and tail. The [carving](../../tools/bake-caballus.py) is an original
  model. The two finds mentioned above establish no such details of its appearance in 700.
- **Churches standing in 700, checked (2026).** Documented by 700 and built: the cathedral of S. Maria (600),
  S. Pietro extra muros (before 687), S. Ilario a Port'Aurea (by its masonry), the chapel in the Santi
  Quaranta. Undated churches of the early town that may already have stood (not built, for lack of any
  date or site): S. Cosma by the Ponte Leproso on the town bank, S. Lorenzo on the Appia (the gate's name),
  S. Benedetto a Pantano on the Calore, S. Pietro *de monachabus* in the forum area, S. Angelo de Caballo.
  The earliest dated after 700: S. Sofia a Ponticello (706–731), S. Marciano on the Calore (existing in 724;
  the most likely of all to have stood already), S. Benedetto ad Caballum (742), S. Sofia (758–760). This earlier inventory was incomplete; the San Modesto chronology conflict and the San Pietro/Pacca precursor are revisited in MISSING-CHURCHES.md.
- **Lombard cemetery** (238, 286): the necropolis excavated south of the town (Rotili 1977); poles with
  wooden doves (perticae, Paul the Deacon HL V 34).
- **The walnut** (−330, 478): legend only. The *Vita Barbati* tells of the sacred tree; the later
  witches' walnut was "by the Sabato". Placed by the Sabato south of the town.
  [Votum](VOTUM.md) reviews the sources for the chapel of Santa Maria del Voto, the conflicting
  Bue Apis findspots and the later Janare tradition. The chapel in 700, the surviving stump
  and the family vigil are conjectural.
- **The woodland shed** (25, 454) imagines a clandestine offering beside the granite bull.
  The [findspot accounts](VOTUM.md#which-bull-and-where) disagree. The game places it
  well away from the walnut and leaves the god unnamed.
- **Mill** (−692, 2) on a leat of the Sabato: mills and baths on the rivers appear in charters of the
  early 8th c. (inferred).
- **Hortus Curtis / site of S. Sofia** (566, −16): S. Sofia was founded c. 760 by Gisulf II and
  Arechis II (Chronicon S. Sophiae), the Lombards' national church: a star-shaped wall round a ring of
  eight pillars and a central hexagon of six Roman columns. No earlier church is attested on the site,
  so the game imagines a ducal orchard, a fortified court and an underground cistern here. Both the court and cistern are conjectural, distinct from Castellum Aquae (see [CISTERNA.md](CISTERNA.md)). As a
  foreshadowing, six Roman columns are stacked in a rough ring, two carrying a vine (reconstruction; a
  readable tells what will rise here). Teleports "Hortus Curtis" and "Sancta Sophia".
- **Castellum Aquae** (622, 160). At the later Rocca dei Rettori site, the
  Roman waterworks join the fortified circuit by Porta Summa. The two guards,
  wall walk and arrangement of the reservoir in AD 700 are interpretations.
  See [CASTELLUM-AQUAE.md](CASTELLUM-AQUAE.md) for the archaeology and dates
  of the later fortifications.

## 6. The town in 700

- **Streets and blocks are the plan's, exactly** (see `layout-vs-plan.png`: A the plan as vectorised and
  registered, B the generated town, C the plan's block outlines over it). The plan's white spaces were
  split into blocks and lanes by shape (narrow and long = lane); where a block's outline has a gap in the
  drawing and it leaked into the lane network, the parts wider than 9.2 m were cut back out as blocks
  (morphological opening, `plan_classify.py`). Result: 679 blocks/open spaces inside the circuit, lanes
  as drawn (median width ~5 m). The ink line between a block and a lane is shared half and half; a line
  between two blocks is their party wall. The plan's blocks are built as drawn; its **street spaces are
  narrowed** the way the Roman streets were by 700 (next point).
- **The street spaces narrowed (2026).** *Diagnosis* of "the town inside the walls looks too empty": of the
  30.6 ha inside the circuit, 8.4 ha was open street space (1.6 ha of it more than 3 m from any lane's
  centre line: plazas of bare ground 10–25 m across), and a bug made every house front measure its lane
  as 1.5 m wide (the count started inside the block's strip of the plan's ink line), so no front ever got
  an outside stair, a woodpile, a bench, jars or a cart; from the middle of those spaces the nearest
  fronts stood 10–15 m off, the farther ones were grey stand-in prisms in the fog. *History*: in the
  excavated towns of the period the Roman street survives as a right of way but not at its width:
  porticoes are walled up into shops and rooms, fronts come forward, lean-tos, stalls, sheds and yard walls
  are set into the roadway, so that a street of 6–10 m becomes a lane of 2–4 m (Naples: P. Arthur, *Naples,
  from Roman town to city-state*, 2002, on the decumani surviving as lines while the insulae and porticoes
  were built over; Rome: R. Santangeli Valenzani on the *domus terrinee/solarate* with their courts and
  gardens set among ruins and in the old roadways; northern Italy: G. P. Brogiolo and S. Gelichi, *La città
  nell'alto medioevo italiano*, 1998; Lombard Benevento: Bertelli 1992 on *casae fabritae solariatae* with
  outside masonry stairs, *terraneae*, wooden houses also with an upper floor, *cellarii* and *casaleni*, and
  pontili allowed over the lanes only "with the obligation to keep the street public space"; Rotili 1986 on
  the gradual occupation of ground freed by collapse). Gardens and *curtes* lie behind and between the houses, not in
  the streets. *What the game does* (`layout.ts` §7b): every lane of the plan keeps a clear way down its
  middle (the decumanus 5.6 m, the plan's lanes their drawn width up to 3.5 m, the arch-gate ways 4.8 m), and
  the gates (14 m), the wells, the forum, the square Ad Caballum, the landmarks' frontages (6 m) and a 1.5 m
  passage before every street door are kept; the rest of the street space is taken, as found per house:
  where the room in front is shallow the front is brought forward (the house grows into the street);
  where it is deeper, a one-storey shop or workshop is built against the front (a walled-up portico, a
  *bottega*) or a walled yard (*curtis*, plot kind `cortis`: rubble walls with a coping, a gate with its leaf,
  bread oven, woodpile, barrels and baskets) is set before the house; the pockets of street space left
  between become little walled gardens and pens (plot kind `hortulus`: four walls a little over head
  height, a gate on the lane, beds or a manger inside). Street space falls from 8.4 to 7.6 ha (25% of the
  walled area); ~100 walled yards and ~290 walled gardens; the houses grow by ~60 shops and many fronts
  brought forward, the lot count staying ~6,000. *Phone budget*: a first version also built islands of
  small houses and sheds into the wide spaces (~1,200 more lots): +35% triangles in the near chunks, so
  they are off (`ENCROACH.islands`); the yard and garden walls are plain untessellated boxes and cost almost
  nothing. Near chunks now cost ~7% more triangles than before the pass (56k vs 52k per chunk, measured on
  27 chunks round three street views with `buildChunk`). The fronts now measure their lanes (median 5 m, which gives
  the stairs, woodpiles, benches, jars, carts, ladders and scaffolds of `arch/dress.ts` their room), and the
  houses on the decumanus rise to two or three storeys (7.2–10.5 m).
- **Why the outline differs from the plan's**: the plan draws the later medieval town. The circuit
  standing in 700 (red on the maps) leaves out the Civitas nova of Arechis II (SW, after 758) and the
  annex towards the later Porta Somma (SE, 10th c.). Those parts of the plan exist in the game as ground,
  ruins and roads outside the wall, not as town.
- The decumanus (*platea publica maior*) cannot be traced as one corridor in the plan; it is the cheapest
  path through the plan's lane graph that stays near the line of the later Via Magistrale (Dijkstra in
  `gen_geo.py`), paved at 3.3 m with the old Roman slabs.
- **Built and open: the plan decides.** The user's plan is the authority for what was built and what
  was open in 700, and it draws the buildings themselves: inside the blocks its lines divide the cells
  that are houses. **Every drawn cell of a block is one building with the drawn footprint** (irregular
  outlines kept, simplified to at most ~10 corners, roofs hipped to follow them; the front is the side
  on a lane). Where the plan draws a cell inside another: if what is left of the outer cell is a thin
  band (under 9 m), the outer cell is a ring of buildings (a cloister, a courtyard house) and the inner
  one its courtyard, left open; otherwise the outer cell is a yard with the inner buildings standing in
  it. Cells too big for one house (blocks drawn without inner lines, over ~420 m²) are built up wall to
  wall: houses along every lane edge, back ranges behind them, then the rest tiled with buildings on the
  block's grain. Only the plan's green open spaces are gardens (*orti*), vines, pens (*stabula*),
  meadows and ruins; its street spaces are lanes, narrowed as above (with pontili and arches over them). The
  exceptions are blocks taken by a landmark the game builds (the curtis, the episcopium and the Iseum
  before it, the forum's precinct) and the 3–4 m band kept clear inside the curtain. An earlier version
  thinned the plan's blocks into gardens by a "density" field following the *città ad isole* model
  (islands of houses among fields and ruins, as Brogiolo and Gelichi describe for many north-Italian
  towns, and the "strong penetration of the countryside inside" Bertelli notes for Benevento); that
  contradicted the plan and was dropped. A ducal capital and bishop's see c. 700 can carry a dense core (on
  Lombard cities staying the political and social centres of their territories: Wickham, *Framing the
  Early Middle Ages*, 2005; on the continuity of urban living under the Lombards: C. La Rocca's work on
  Lombard towns; the *isole* model itself is argued case by case, not as a rule), and the plan's
  own open spaces keep the countryside inside the walls. `tools/benevento/test_layout.ts` reports the
  match: about 80% of the plan's block area lies under house walls (about 90% under their roofs, eaves
  included; the rest is the drawn courtyards, joints under 1 m and small yards) and over 99% of the
  plan's open ground is left open; `layout_vs_plan.py` writes zoomed overlays of the plan's cell
  outlines on the generated footprints. Houses of stone (*casae fabritae*, single or with an upper storey, outside stair) and of
  wood; pontili bridge some lanes (attested later, e.g. *pontile de aurificibus*, and surviving
  examples). The density field now only sets how tall the houses are and where wells and arches go.
- Quarters exposed to the game (`getMapData().districts`) with certainty flags: curtis and Lombard
  quarter (attested), episcopium (attested), forum market (inferred), Latin quarters along the decumanus
  and in the west (inferred), an eastern/Greek household by Porta Aurea (**hypothesis**: churches "de
  Grecis" are attested later), the theatre settlement (attested), mills on the Sabato, lime-burners at
  the amphitheatre, the nunnery, the cemetery.

## 7. Uncertainties

- The plan is schematic: houses are placed in its blocks, not on surveyed 8th-century plots.
- East end of the circuit and Porta Summa's old position; the old Porta Rufina.
- The Iseum's exact site (placed by the cathedral, see §5); the walnut (legend); the cistern (invented); the surviving extent and elevation of the Santi Quaranta Roman galleries
  (the former speculative catacomb network has been removed).
- The 700 ground level was several metres below today's in places; the DEM is modern.

## 8. How it is built (for whoever continues)

- Data: `src/benevento/geo.json` (terrain, rivers, circuit, plan blocks and lanes), made by
  `tools/benevento/*.py` (see each script's header); `sites.ts` (landmark frames, gates, roads,
  districts, explorable targets); `layout.ts` (the 0.5 m town raster: blocks, lanes, lots, plots,
  pontili); `fabric.ts` + `fabric.worker.ts` + `stream.ts` (32 m chunks built in workers, 128 m LOD
  super-chunks of plain prisms beyond 40–56 m (middle detail between, to 80–96 m)); `monuments.ts`, `interiors.ts`, `lore.ts`, `secrets.ts`.
- `theatrum.ts` builds the theatre's cavea block by block (seat blocks are 12–14-triangle shells
  showing tread, riser, worn nose, ends and, where the row behind is gone, the back; a stepped core
  shows where blocks are missing; collision is a smooth ramp through the treads). `pons.ts` builds the
  Ponte Leproso in world coordinates from its OSM axis (bossed ashlar faces in uneven courses with the
  arch openings cut out, voussoir rings, barrels, cutwaters, cornice, basoli, kerbs, parapets; collision
  is the roadway, the side walls and the piers). Masonry is emitted through the arch kit (`Acc`).
- Check the town against the plan: `tools/benevento/test_layout.ts` (writes the raster), then
  `tools/benevento/layout_vs_plan.py` (writes `layout-vs-plan.png`).
- Measured in headless Chromium (SwiftShader, CPU rendering), phone viewport 390×844: world build
  16–23 s, title to *Enter* 40–75 s; at the busiest places 220k–640k triangles and 100–190 draw calls
  per frame; JS heap ~340–365 MB after GC (it was ~900 MB before the CPU copies of the meshes were
  freed). Collision is one merged proxy mesh (boxes and prisms) with a BVH.
- Performance (phone first): `?debug` shows a HUD (`src/perf.ts`) with fps, frame time, CPU ms per
  system, draw calls, triangles, GPU textures / geometries, resolution scale and JS heap. Culling in
  `main.ts` `cull()`: zones, draw distance, cells wholly inside the fog (`src/fogcull.ts`, a CPU twin of
  the shader's height fog: keep its constants in step), and above ground a conservative software
  occlusion buffer of the nearby houses (`src/occlusion.ts`). The stream keeps three details: full
  chunks within 40–56 m, middle chunks within 80–96 m (the same houses built with `DETAIL.mid`
  in `builder.ts`: no small pieces, tiles or bevels, coarse tessellation, about a fifth of the
  triangles), plain blocks beyond. Props are one InstancedMesh per kind and part, refilled per
  instance by range and frustum (`commitProps`). World textures ship as KTX2 (`*.ktx2.wasm`,
  because the host refuses `.ktx2`; `tools/encode-ktx2.mjs`), with the WebP as fallback (`?noktx2`).
- Secrets, explorables and easter eggs: `SECRETS.md`.

## 9. Ponte Fratto (Pons Maior)

**What is known.** The ruins of a Roman bridge over the **Calore at Cellarulo**, the plain north-west of
the town where the Calore turns south to meet the Sabato. Meomartini (1889, *I monumenti*, pp. 250-251,
on the Via Latina) puts it upstream of the confluence, "at the end of the contrada Cellarulo, where one
still sees the ruins of a bridge, which is therefore called *Ponte Fratto*, that is broken bridge", and
notes the Roman road still under the fields from the bridge to S. Maria delle Grazie; he thought the
visible ruins later than the first Roman bridge, but the crossing itself certain
(https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/276).
The Treccani *Enciclopedia dell'Arte Antica*, "Benevento"
(https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell'-Arte-Antica)/) gives it to the
second Roman artery, the branch of the **Via Latina** from Teanum by Allifae and Telesia: "the remains
of the piers of a bridge, the so-called Ponte Fratto, which crossed the Calore in contrada Cellarulo",
next to Republican-to-Imperial kilns and workshops. Local archaeology calls it the **Pons Maior** of the
texts and says it fell after the Middle Ages and was not rebuilt (Archeomedia, "Salviamo e valorizziamo
il Parco archeologico di Cellarulo"; Anteprima24 on the LIPU paths); today only pier stumps show, worn by
floods (Meer, "I ponti della provincia di Benevento"). It is often confused with Ponte Leproso (the Appia
over the Sabato). Torelli brings the Via Latina in by this bridge, Rotili by the bridge of S. Onofrio.
Position: OpenStreetMap node 3734199956 "Ponte Fratto" (41.13920 N, 14.75850 E), on the Calore's real
course (OSM way 838750109). No survey of its spans or masonry was found.

**What the game shows (a reconstruction).** Five round arches of 8.8 m clear span on piers 3.2 m thick,
with pointed cutwaters upstream (the Calore runs south here) and blunter ones downstream; a deck 6.4 m
wide about 7.4 m over the water; abutments into the banks and low embankments (*aggeres*) carrying the
road down to the plain; faced with large limestone blocks over a rubble core (the "massi lapidei a bozze"
reported for the ruins), voussoir rings of dressed stone. In AD 700 it is drawn **damaged but in use**: a
flood has carried off the middle arch (its blocks lie in the river, one with the end of the building
inscription), the gap is spanned with timber on a trestle in the stream, the next arch has lost its
upstream half, the parapets are broken, the road's paving robbed for building, weeds and shrubs grow on
the piers. "Fratto" is the later name; the game calls it Pons Maior, with the modern name in the
teleport. Dimensions, damage and repair are inferences; the two readables there are invented.

**How it is built.** The Regione Campania sheet covers the bridge and the
whole Cellarulo extension. The northern approach uses the same elevation
sampler as the main city. The reconstructed bridge, remnants of the road,
river and woods are visible from the Pons Maior travel point.

## 10. Spolia: Roman sculpture in the walls and the ruins

Benevento's late-antique and Lombard walls are known for the Roman material built into them: funerary
portraits and reliefs, inscriptions, altars, heads and column pieces, and Egyptian sculpture of the
Iseum (sphinxes, an Apis bull and other pieces in the Museo del Sannio came out of walls and later
buildings: Treccani EAA "Benevento"; Bertelli Buquicchio 1992; Rotili 1986; H. W. Müller, *Il culto di
Iside nell'antica Benevento*, 1971). The game places 23 scanned pieces (photogrammetry of real Roman and
Egyptian sculpture in museums, CC BY / CC0, credited in `public/models/spolia/CREDITS.md`; none is from
Benevento, so which scan stands for which kind of piece is illustrative):

- **in the outer face of the curtain** all round, thickest by Porta Rufina, the Arcus Sacramenti and Porta
  Summa (where a sphinx and a ram of Amun lie in the footing as building blocks); stelae sometimes upside
  down, torsos laid on their sides as blocks; an epitaph to read by Porta Rufina;
- **in gate jambs** (low, on the gates' outer faces) and **in house fronts** (small heads and a stele, at
  the ends of a front where no opening is cut);
- **lying broken**, half sunk, in the theatre, amphitheatre, baths, Santi Quaranta, by the Arcus
  Sacramenti and S. Ilario, and along the Appia by Ponte Leproso (the roads' tombs);
- **reused**: a headless cuirassed emperor still on a base at the forum (readable "The iron man"), a
  Roman sarcophagus for a burial in the bishop's atrium and another for a Lombard grave (both practices
  attested), a sarcophagus as the mill's trough, a lion and a capital by the church, an altar set up as a
  milestone at Ponte Fratto, a torso as a mounting block inside Porta Summa;
- **Egyptian pieces round the Iseum** (sphinx, seated king, Isis, Apis, ram, a dark sarcophagus lid),
  placed relative to `SITES.iseum`, so they follow the site if it moves.

Placement (`src/benevento/spolia.ts`) is computed at load from the wall plan, the gates, the lots and the
sites, and every spot is tested against the collision already built (1 m occupancy cells), so the pieces
follow the layout when it changes. The scans are packed by `tools/fetch-spolia.ts` (decimated to 5-12k
triangles with ~1-2k far versions, scaled to real sizes, colour greyed); a shader adds grime in the
hollows, rain streaks, lichen, moss on the tops and soil at the foot, and the common fog.


## Character clothing reconstruction limits

The NPC rebuild compares semicircular and rectangular cloak constructions.
Their precise cuts, hem lengths and fold arrangements are **H — hypotheses**,
not documented finds from Benevento in AD 700. A cloak fastened at the right
shoulder with a disc brooch is **I — a regional inference** from seventh-century
Lombard grave assemblages, as discussed in [PEOPLE.md](PEOPLE.md#the-dukes-people-lombard).
Paul the Deacon, *Historia Langobardorum* IV 22 describes earlier Lombard dress
and hair from paintings; it does not supply a sewing pattern for these assets.
Physics-based draping establishes mechanical plausibility, not historical proof.
The construction research that kept those claims separate (`docs/npc-audit/CLOAKS.md`) was lost with an uncommitted workspace and is not in this repository; see [../npc/WARDROBE.md](../npc/WARDROBE.md#lost-work).
The later C-IPC mechanics fixture uses a 270-degree circular cut and four
front attachment points. That cut and front fastening are also **H — hypotheses**;
they are not evidence for a period clasp spanning its roughly 14 cm front gap.
It remains a fit/motion experiment until fastening and garment finish are
resolved. Its modern measured wool preset calibrates mechanics, not the exact
composition or weave of a seventh-century textile.

The rebuilt low rounded tunic neckline, its narrow turned facing and explicit
textile thickness are also **H — reconstruction/engineering hypotheses**. The
complete connected opening is authored deliberately; its shape is not claimed
as a documented seventh-century Beneventan sewing pattern. Geometric and motion
checks establish fit, not the historical attribution of that particular cut.


## Burial-location review: Santi Quaranta and Sabariani

The existing external Santi Quaranta catacombs are a gameplay reconstruction, not
a verified AD 700 burial site. Do not infer funerary use from the word
cryptoporticus or relocate the same gallery network into the city without evidence.
Intramural burials and church-associated funerary chambers are possible in early
medieval urban contexts, but each Benevento location needs local dating.

San Marco dei Sabariani supplies a concrete urban crypt comparison. NTR24's
[29 January 2016 report](https://www.ntr24.tv/2016/01/29/la-petizione-dei-cittadini-salviamo-gli-affreschi-longobardi-della-cripta-di-san-marco-dei-sabariani/)
reports excavation in 2007 and dates the paintings to the ninth century. This is
a local press account of a conservation appeal, not a stratigraphic publication;
it does not establish the chamber's foundation date or a private family function.
The [23 February 2017 report](https://www.ntr24.tv/2017/02/23/sabariani-larcheologo-marazzi-in-citta-tutelare-la-cripta-da-umidita-e-infiltrazioni/)
quotes archaeologist Federico Marazzi identifying it as important Lombard-period
evidence. Neither report establishes that this crypt or its decoration existed
in 700. The church crypt must not be conflated with an extensive catacomb system.

Pending: archaeological publication for Sabariani's structural phases and local
evidence for intramural funerary spaces already in use around 700. No map relocation
has been made on the strength of these reports alone.


### Underground passages: direct online source check

The [Benevento Longobarda Living Museum operator](https://beneventolongobarda.it/il-living-museum/)
describes surviving underground rooms at Via Bosco Lucarelli 13, mostly attributed
to the Lombard period, including a well attributed to the eighth century and a
lower-level Lombard necropolis. These are concrete research leads inside today's
historic centre, not proof of a continuous AD 700 tunnel network. The operator's
account needs archaeological corroboration for precise phases, original ground
levels and relation to the AD 700 wall circuit. Reenactment installations must not
be mistaken for original furnishings or original room functions.

The same page identifies a traversable corridor as originally a road/passage
associated with fortifications beside a defensive tower. Its association with an
escape route of Pope Benedict XIII (Orsini) is explicitly called a legend, linked
to rebuilding after the 1688 and 1702 earthquakes. Do not import that later story
into 700. NTR24's [18 May 2021 visit](https://www.ntr24.tv/2021/05/18/triggio-pronto-il-living-museum-ntr24-alla-scoperta-della-benevento-sotterranea-dei-longobardi/)
likewise describes three levels/seven rooms and explicitly calls the secret
passage later-period. Different room counts reflect the announced visitor route,
not a measured ancient plan.

A [2015 NTR24 report of the FAI schools programme](https://www.ntr24.tv/2015/11/13/mattinate-fai-anche-a-benevento-studenti-ciceroni-guideranno-coetanei-alla-scoperta-dei-santi-quaranta/)
describes Santi Quaranta as vaulted Roman galleries, dated there to the second–first
centuries BC, interpreted as probably public pedestrian circulation. It supports
covered passageways at that site, not the game's invented funerary galleries.

The cathedral also has a real excavated underground archaeological route, confirmed
by a [2013 diocesan announcement carried by NTR24](https://www.ntr24.tv/2013/01/07/duomo-di-benevento-dall8-gennaio-le-visite-guidate-al-percorso-ipogeo/).
A modern archaeological visitor route is not evidence of an ancient connecting
tunnel. No connection among cathedral, Sabariani, Triggio and Santi Quaranta was
established by these sources.


### Implemented map correction

At the existing Santi Quaranta anchor, the game now retains Roman ruins and
accessible vaulted passages rather than an invented cemetery labyrinth. The
funerary chambers, bone shelves, martyr chapel, their two terrain holes and
Catacumbae/Crypta teleports have been removed from the live world. NPC dialogue
no longer directs players to those nonexistent crypts. Legacy isolated catacomb
test geometry is not part of the historical map. Town footprints are unchanged.
See [UNDERGROUND-RESEARCH.md](UNDERGROUND-RESEARCH.md) for why the modern Triggio,
Sabariani and cathedral underground itineraries were not copied into AD 700.


### Jewish quarter and synagogue: dating discipline

The municipality's historical account places the later Jewish quarter between
Piano di Corte and Porta Somma. This does not date the quarter to AD 700. The
reported identification of Santo Stefano de Neophitis as a former synagogue is
explicitly **presumed** in the retrieved local account; do not render it as an
archaeologically verified AD 700 synagogue. The Chronicle of Ahimaaz (written
1054) retrospectively describes a Benevento community in a story assigned by its
modern editor to the ninth century; it is not a contemporary ninth-century deed.
See [JEWISH-PRESENCE.md](JEWISH-PRESENCE.md) for the exact retrieved sources,
locations and their limits. No Jewish-quarter polygon or synagogue footprint was
added to the AD 700 map on the strength of these later records.



## Authorized inhabited reconstruction: prayer room and burial chambers

The owner subsequently authorized plausible additions where precise evidence is
missing, explicitly requesting that assumptions stay out of the player-facing
experience. This supersedes the earlier decision to omit every undated local
interior; it does not turn the resulting architecture into archaeological fact.

- **Synagoga (hypothesis):** a modest prayer room selected within an existing built
  lot near Vico Santo Stefano, using a [later proposed site](JEWISH-PRESENCE.md)
  as a location guide. Furnishings draw on the late-antique Ostia synagogue's documented reading
  space, scroll storage and benches, scaled to a small congregation. The room uses
  a fixed target after the established households have been assigned.
- **Sepulcra Langobardorum (hypothesis):** a small reused vaulted burial chamber
  with individual slab graves, inspired by the lower necropolis described at the
  Living Museum. The modern museum pin lies outside the game's AD 700 wall mask
  and on no built parcel. Access instead adjoins the west facade of existing
  lot 965, at world (55.211, −5.624), about 100 m northeast of the modern pin.
  This offset is a deliberate adaptation to the registered urban plan, not a
  newly discovered ancient entrance. A compact stair descends beside the house;
  the chambers lie beneath it, leaving the above-ground footprint unchanged.
  Depth, vault profile, dates of reuse, grave positions and accessible staircase
  are authored. No connection to Sabariani, the cathedral or Santi Quaranta is
  implied. No stacked loculi or theatrical skull displays are included.

Both are ordinary named places in the game, with readable texts and functional
access. Source and certainty metadata remains in this repository. The source
badges and research commentary are no longer displayed on in-game reading cards.
See [INTERIOR-ANALOGUES.md](INTERIOR-ANALOGUES.md),
[JEWISH-PRESENCE.md](JEWISH-PRESENCE.md), and
[UNDERGROUND-RESEARCH.md](UNDERGROUND-RESEARCH.md).


## Experimental tunic construction analogues

**Attested elsewhere:** the [Met's fourth–seventh-century Kharga tunic](https://www.metmuseum.org/art/collection/search/475116) documents cross-shaped, folded and sewn construction; the [V&A's Egyptian tunic dated 670–870](https://collections.vam.ac.uk/item/O119593/tunic-unknown/) describes almost straight shirt-like tunics and belts gathering their folds. These are Egyptian sources, not direct Benevento finds.

**Reconstruction hypothesis, not yet a production garment:** the NPC experiment uses separate flat front/back T panels, a straight torso, tapered sleeves and complete curved neck notches sized to the unchanged native body. Exact panel layout, neckline, sleeve slope and ease are authored choices. Its source assessment (`docs/npc-audit/TUNIC-CUT-CONSTRUCTION.md`) was lost with an uncommitted workspace, and that experimental garment never reached the game; see [../npc/WARDROBE.md](../npc/WARDROBE.md#lost-work).

## Porta Aurea: architectural and circuit correction

The Arch of Trajan remains at its registered anchor (389, −224). Its passage
now follows the existing Via Traiana approach rather than the former unrelated
north–south model axis. The nearby wall projection was about22.65m from the
arch; a gap in that projected curtain alone could not make the arch a functioning
gate. Local curtain returns now join its side piers to the circuit, with the
intervening curtain opening aligned to the actual road. Existing lot footprints
and registered streets remain in place. The precise return-wall arrangement is
a reconstruction choice, not an excavated AD700 plan.

The curtain ends meet the centres of the narrow sides, leaving both relief
façades and the roof clear. A passage through the attic at 10.65 m keeps
the in-game wall walk continuous. Its position, dimensions and use by guards
are conjectural.

The real monument's recognisable architectural order informs its replacement:
broad relief piers, flat Corinthian pilasters, narrative registers, moulded
archivolt, coffered intrados, entablature and attic dedication. The Ministry of
Culture's [description and photograph](https://cultura.gov.it/luogo/arco-di-traiano)
and an inspected relief close-up are documented in
[TRAJAN-ARCH.md](TRAJAN-ARCH.md). Decorative scenes are simplified geometry,
not copies of every surviving sculpture. The model retains the published15.6m
height; its broader facade is proportioned from photographs. Repeated textual
references to8.6m do not resolve cleanly against those photographs, and no
measured elevation was retrieved, so width/depth subdivisions remain explicit
modelling estimates. Do not present this as a metric archaeological survey.

The modern freestanding presentation should not be transplanted into the
Lombard city: the arch's medieval use as Porta Aurea requires a connected
fortification. The modern photograph supplies architectural detail, not the
surrounding AD700 streetscape. No source/uncertainty labels are added in game.

The same investigation checked Porta Sancti Laurentii. In the current build its
masonry gateway overlaps both curtain ends by0.6m; full-world near,38m road
approach and oblique captures also show continuous joins. A separate San Lorenzo
disconnection was not reproduced. General curtain interval subtraction was
corrected because the old10m segmentation could discard a surviving piece after
a gate opening, but that algorithmic defect is not falsely assigned as the cause
of the reported San Lorenzo view. See `gate-validation/` for passage/barrier
checks and the full-world capture notes for the observed limits.

## Pacca and the missing churches — 28 October 2026

The user identified old San Modesto near Via Episcopio, San Pietro ad Forum,
and the Piazza Cardinal Pacca urban burial discovery. See
[MISSING-CHURCHES.md](MISSING-CHURCHES.md) and [PIAZZA-PACCA.md](PIAZZA-PACCA.md)
for retrieved sources, identification limits and conflicting dates. The old
San Modesto site must not be confused with the modern Rione Libertà parish.
Its c.649 foundation tradition conflicts with the parish's 758–774 dating;
the AD700 chapel is an authorized precursor hypothesis. San Pietro delle
Monache in the Pacca quarter is securely documented later; its identification
with the user's ad Forum name remains unverified. A single precursor is
represented, avoiding a duplicate monastery or confusion with extra-muros
San Pietro.

Pacca's reported tombs were discovered in 2023 inside the city. Their exact
date remains uncertain. The four cists, reused room and rear aisle stair
at San Pietro are reconstructed. The 3.3 m floor depth serves gameplay. The
reported discovery lay about 2 m below the modern street. At Triggio a separate
oratory occupies the front of a traced building parcel. The two indoor
stairs are interpretive choices. The finds establish neither the shape of
these churches nor such entrances in AD 700. Each chamber is independent.

## Porta Aurea and the continuous curtain — 28 October 2026

The former narrow inward return walls were an implementation workaround,
not a supported historical feature. The original source registration placed
the arch at a large triangular annotation's centroid, while the automated
wall contour also included annotation ink. The repair places the gate directly
on the local perimeter and straightens the contaminated samples between their
neighbors, following the owner's requested relative plan geometry. Its new
(389,-256.218) anchor is a schematic-registration reconstruction, approximately
32m north of the previous modern-footprint anchor; it is not a surveyed real
world coordinate correction. The façade direction remains consistent with the
mapped arch. See [AUREA-ALIGNMENT.md](AUREA-ALIGNMENT.md) for source evidence,
alternatives and the explicit tradeoff. No recessed gate pocket is retained.

## Terrain source revision — 28 October 2026

The October build used INGV TINITALY 1.1 (2023), a10m bare-ground DTM,
retrieved as a georeferenced WCS crop and reprojected from EPSG:32632 into
our geographic frame. This supersedes the EU-DEM25m primary-terrain description
in §3. Existing river levels/channel carving and landmark terraces remain
reconstruction adaptations; the outer60m blends into the former terrain for
continuity. Modern topography is evidence for the landscape, not proof of
AD700 street levels. See [TERRAIN.md](TERRAIN.md) and the source citation
https://doi.org/10.13127/tinitaly/1.1 (CC BY4.0).

This changes elevation only. It does not substitute modern streets for the
owner's plan or complete its outstanding footprint tracing and registration.

## Urban ridge — 12 December 2026

**Attested modern evidence.** The Regione Campania 2020 survey records
a descent of about 11.6 m over 248 m northward from the turn outside
Porta Summa. Sheet 432064 of the regional 5 m DTM supplies the entire
elevation grid. **Inferred for AD 700.** The broad ridge and descent
likely predate the medieval city. Individual street elevations remain
uncertain. See the [terrain audit](TERRAIN.md) for data and slope checks.

## Wall tower inventory — 28 October 2026

The owner's perimeter projections are tower candidates to trace individually,
not justification for towers at arbitrary fixed intervals. The first OSM
inventory identifies14 defensive-tower ways in the historical-center bounds;
this is neither a700 population count nor an exhaustive source-plan trace.
Panaro's mapped round footprint is adopted at the northeast corner. Its13m
height and top/masonry are reconstructed; a modern mapped footprint alone does
not establish the survival of every elevation in700. Other projections still
need registration against the curtain. See [TOWERS.md](TOWERS.md) for completed
and outstanding work, Civitas Nova exclusions and source attribution.

### The Panaro stone (reported motif, conjectural setting)

[The Italian description of the walls](https://it.wikipedia.org/wiki/Mura_di_Benevento)
identifies the namesake relief on the circular Torre del Santo Panaro as
a man holding a basket. This is a secondary description of the motif.
[Benevento Turismo](https://beneventoturismo.it/mura-benevento/) describes
the reuse of stone from public buildings in the circuit. We lack a measured
record of this carving or a date of insertion in the tower. The arched niche,
drapery, fruit, Roman treatment and outward placement are artistic choices
for AD 700. The sitter remains unidentified. The relief is one carved surface
bedded in the drum. Run `npx tsx tools/check-panaro-relief.ts` after changes
to the tower or ground displacement.

## The plan traced cell by cell — 28 October 2026

Supersedes the parts of §3, §4 and §6 that describe the registration, the circuit
and the generated houses; details and rules in [PLAN-TRACE.md](PLAN-TRACE.md).

- **Footprints (attested by the owner's plan; their AD 700 use is inferred).** Every
  building outline drawn on the plan is one house on that footprint (672 traced; 653
  stand, the rest lie under landmark precincts). The 6,019 procedural lots, the street
  encroachment of §6 and the procedural fill of large blocks are gone. The plan is a
  survey of the later town: reading its outlines as AD 700 houses is the owner's rule
  for the game, not a claim that these buildings stood in 700.
- **Open ground (hypothesis).** Large undivided cells (> ~520 m²) are read as open:
  gardens, vineyards, meadows, pens and ruins, walled where they face a lane. This fits
  the "città ad isole" of the period (Brogiolo and Gelichi 1998), but the drawing itself
  does not say what stood there. Wide parts of the lane spaces are open lane ground.
- **Circuit (inferred).** The drawn outer line less Civitas Nova (3.05 km, 32.4 ha),
  including the east end and the Rocca drawing that the earlier circuit cut off. The
  opening drawn in the east line by the Rocca is taken as Porta Summa (hypothesis: it
  replaces the earlier "150 m further west" position, for which the drawing has no wall).
  The reservoir fort joins the circuit beside Porta Summa.
- **Registration v2 (inferred).** Porta Aurea and the Arch of Sacramento are matched where
  the plan's edges pass under their marker triangles, and four surviving towers mapped in
  OSM (Biffa, ways 1016982302, 480303640, 1015674809) to the projections drawn on the outer
  line. Porta Aurea is back at its mapped footprint, 2 m from the curtain.
- **Towers (plan-traced; heights and tops are reconstruction).** Only eight: the
  projections drawn on the outer line (TOWERS.md). The 40-55 m procedural towers are gone.

## The open ground inside the walls — 29 October 2026

The traced plan leaves about a fifth of the walled town in large undivided cells and wide
lane spaces. Reconstruction choices and their implementation are in
[OPEN-GROUND.md](OPEN-GROUND.md); the evidence they rest on is here. Flags: **attested**
(a source says it of the place and time), **inferred** (attested nearby or a little later,
carried over), **hypothesis** (our reconstruction choice).

What the sources say open ground inside an early medieval Italian town held:

- **Benevento: the countryside inside the walls (attested, secondary).** G. Bertelli
  Buquicchio, "Benevento", *Enciclopedia dell'Arte Medievale* (Treccani 1992): early
  medieval Benevento was "characterised by a strong penetration of the countryside into
  it, partly as a result of the abandonment of some parts"; the town took shape "through
  the reuse and transformation of classical buildings and the gradual occupation of areas
  left free by abandonment and collapse"; building "both in masonry and in wood,
  corresponding — the second above all — to the modest economic level of the time";
  wooden houses (also with an upper floor), *cellarii* and *casaleni*. The late 6th-early
  7th-c. circuit left the western Roman town outside, to be ruralised.
- **Benevento: houses with yards and gardens (attested, just outside the walls, early 8th
  c.).** The same entry: S. Sofia *a Ponticello* was founded under duke Romuald II
  (706-731) on the land of one Wandulf, owner of "houses with *corti* and *orti*, a mill,
  a bath, a plot of land and a *statio*" on the Via Traiana.
- **Benevento: vineyards and empty plots inside the city (attested for 881, inferred for
  700).** Two diplomas of prince Radelchis for S. Sofia, copied in the *Chronicon
  Sanctae Sophiae* (Vat. lat. 4939, 12th c.; ed. J.-M. Martin 2000), as transcribed in the
  Fiscus database (Univ. of Bologna, records by P. Massa): June 881, "*infra hanc nostram
  Beneventanam civitatem, integram modicam terricellam cum integra vineola*" in the place
  called *Fabrica*, from the heirless freeman Alahis
  ([doc 1375](https://fiscus.unibo.it/en/documents/doc1375.html)); July 881, "*integram
  casa cum terra bacua ... intus hanc Beneventanam civitatem, propinco ecclesia Sancti
  Benedicti*" ([doc 1399](https://fiscus.unibo.it/en/documents/doc1399.html)). A small
  vineyard and a house with *terra vacua* (open land) inside the walls, next to a church.
- **Benevento: burials among Roman ruins in the centre (attested; date not published).**
  Piazza Sabariani, 2025: walls and mosaic floors of a Roman *domus*, medieval burials
  (skeletons in their pits) and sherds with the red-band painting read as Lombard, near
  the church of S. Marco (P. Bocchino, *Il Mattino*, 4 April 2025). With the Triggio and
  Pacca burials already in the game, burials in town are attested for Lombard Benevento;
  their exact date and relation to a church are not.
- **Naples: dark earth, fruit, greens, sheep (attested).** M. Rotili, "Archeologia e
  storia dell'insediamento fra tarda antichità e alto medioevo" (summarising P. Arthur,
  *Naples, from Roman Town to City-State*, 2002, pp. 40-56): dark earths over Roman levels
  (formed as the drains failed and organic refuse was dumped) mark "vast cultivated
  areas"; seeds of grape, plum, walnut and hazelnut in the dark earth of vico della Serpe
  and via S. Paolo; cabbage and spinach in 8th-9th-c. layers at S. Patrizia; vegetables
  "in all likelihood grown in urban *orti*"; from the 5th to the late 8th century sheep
  and goats replace the pig as the animal most slaughtered — read as impoverishment and
  ruralisation. At Carminiello ai Mannesi, rooms of a Roman bath were turned into a lime
  kiln in the 5th century and the area was a dump from the 6th until the 8th, when rooms
  were reused for crafts (summary of Arthur's excavation, *Kulturjam*).
- **Rome: ruins, fields, quarries and tombs side by side (attested).** R. Meneghini and
  R. Santangeli Valenzani (1993, p. 109, quoted by A. Costantini, *Anales de Arqueología
  Cordobesa* 21-22, 2010-11): inhabited areas "alternated without a break with others,
  uninhabited, used as quarries for materials or occupied by groups of tombs, throughout
  the area within the Aurelian wall". A. Augenti, "Roma tra la tarda Antichità e l'alto
  Medioevo", *Reti Medievali Rivista* 11 (2010): a town whose mesh loosens, "fields of
  ruins or cultivated, or simply abandoned"; at Piazza Venezia a 6th-c. metalworking
  site, then houses with burials, then in the 8th century a lime kiln (*calcara*), in the
  quarter later called *Calcarario* after its kilns burning the spoils of the monuments;
  another 8th-c. *calcara* in the exedra of the Crypta Balbi; from the 8th century burials
  gather round the churches.
- **Brescia: huts in the domus, kilns in the forum (attested).** G. P. Brogiolo, "Brescia
  altomedievale alla luce dell'archeologia" (Ateneo di Brescia): in Lombard Brescia "the
  many *domus* of the town are replaced by huts, by which burials and production are
  found" (the servants of the royal curtis); two pottery kilns on the Capitolium's floor
  and a house of post-holes and hearths; in the theatre a rubble dump, a brick kiln, then
  inhumations; a lime kiln burning the ancient marbles; the basilica's marble floors under
  "blackish organic earth" and burials; about a hundred burials of the late 6th-7th/8th c.
  by poor houses and huts. Sunken-floored timber huts are taken by Brogiolo to belong to
  the 6th-7th centuries (reported in the literature on *fondi di capanna*; the paper itself
  could not be read).
- **Rimini and the Adriatic towns (attested).** S. Gelichi, "From the Late Antique City to
  the Early Medieval Town in Central and Northern Italy" (2021): at the *domus del
  chirurgo* in Rimini a cemetery in the 6th century, then in the 7th houses again "with a
  focus on the road, with outbuildings built behind". Gelichi in *A Companion to
  Byzantine Italy* (Brill 2021): in Lombard and Byzantine towns alike, wood as building
  material, beaten-earth floors, "the concentration of inhabited zones along the roadways
  and the rare use of the internal areas of the old islets"; burials inside the city
  (Rimini, Ravenna, Verona, Bologna); ruins used as burial grounds.
- **Cultivation as a choice (attested, secondary).** C. Goodson, *Cultivating the City in
  Early Medieval Italy* (Cambridge 2021), as reported by its reviewers (A. Dowling, H-Net
  2022; Y. Marano, *Medieval Archaeology* 66, 2022): cultivation in towns was common from
  the 5th/6th to the 10th/11th century, open agricultural spaces interspersed with houses,
  and dark earth may reflect organised effort rather than neglect. The book itself could
  not be read here.

What the game puts in the open cells, and how sure it is:

- That the plan's large open cells held gardens, small vineyards, fruit and nut trees,
  pens, timber huts, roofless Roman walls, stone-robbing and lime-burning, middens, wells
  and some burials: **inferred** (Benevento's own sources name *orti*, *corti*, a
  *vineola*, *terra vacua*, wooden houses and *casaleni*; Naples, Rome and Brescia supply
  the rest).
- What each cell holds: **hypothesis**, cell by cell, ruled as follows. A burial ground
  beside each church inside the walls (the cathedral, S. Pietro ad Forum, S. Petrus ad
  Caballum): the nearest walled cell within 45 m (inferred from the shift of burials to
  churches by the 8th c.; the Triggio and Pacca burials). Lime-burners' yards by the
  forum and the Castellum Aquae, ruins by the Roman monuments (Rome, Naples, Brescia).
  Pens and orchards round the dukes' curtis (the servants and stock of a curtis in
  Brescia). Vines on the steep cells (hypothesis: the hillside). The rest: kitchen
  gardens, orchards, groups of timber and sunken-floored huts (*casaleni*), pens,
  meadows with hay and threshing floors.
- Sheep and pigs occupy selected stock pens. Goats and hens are omitted.
  The pens, sheds, mangers, hay and dung heaps are reconstructed.
- Garden walls: dry-stone walls a little under eye height for gardens, vines and
  orchards; taller walls round yards and pens. Beds edged with boards (the beds of the
  St Gall plan, c. 820: inferred for the type, not for Benevento).
- Trees: the tree models are deciduous oaks; in the town they stand in for walnut, plum,
  apple and fig (Naples' seeds). A known inaccuracy of the model set, not a claim.

## Belts and girdles by role (NPC wardrobe, 29 October 2026)

Every townsperson now wears a belt suited to who they are; requirements,
sources and certainty per group are in `tools/npc3/wardrobe.json` and
[../npc/WARDROBE.md](../npc/WARDROBE.md).

- **A — monks:** the Rule of Benedict (ch. 22) has monks sleep "clothed and
  girded with belts or cords"; the game gives them a hemp cord.
- **A — clergy:** the girdle (*cingulum*) over the linen alb is among the
  vestments brought to the pope in *Ordo Romanus I*; priests and deacons wear
  a white linen cord. Its exact form in Benevento is not documented (**I**).
- **A — Lombard men:** belts with buckle, plate and strap end (the five-piece
  set of the early 7th century, later multi-part sets) are common in Lombard
  graves, including Benevento's; the seax hung from them. Bronze buckles and
  the multi-part set are props; the seax is kept for armed men without a cloak.
- **I — Latin townsmen:** a plain leather strap with an iron buckle; slaves and
  beggars a hemp cord (**H**).
- **I — women:** belts are attested for Lombard women in graves; a woven sash
  (girdle) tied at the front is the inference for women whose fittings were
  not metal and for Latin townswomen. The tied ends and their lengths are **H**.
- **A — the words:** Isidore of Seville, *Etymologiae* XIX 33 "De cingulis"
  (c. 625), distinguishes the wide *cinctus*, the *semicinctium* and the
  narrowest *cingulum*, and gives *zona* as its Greek name: belts of several
  widths were ordinary wear in the 7th-century Latin West.
- **I — analogues for Latin and Greek townsfolk:** the Ravenna mosaics (6th c.)
  and the paintings of Santa Maria Antiqua in Rome (7th–early 8th c.) show
  laymen in belted knee tunics and clergy in long girdled tunics; they are
  Italian but not Beneventan.

How the belts are fitted is an engineering choice, not evidence: the belt
draws the tunic in by a physical solve that keeps every panel's dimensions
(the cloth gathers); the gown's bodice is already fitted at the waist.

## Notes on the December reconstruction

**Attested.** Trajan’s arch, the Roman remains and the church of Sant’Ilario have physical evidence. The double domes at Sant’Ilario follow its surviving plan. Its date straddles the target year. See the monument entries above, Bertelli Buquicchio and Rotili in §1. The location marked Sancta Sophia still shows the orchard in this reconstruction. The foundation associated with Arechis II lies decades in the future.

**Inferred.** The two successive vaulted bays at San Pietro ad Caballum take Sant’Ilario as an analogue. Reused stone, incremental masonry repairs and small shutters illustrate plausible building practice. These details vary within the registered blocks and leave streets and open areas in place.

**Hypothesis and storytelling.** The locations of particular households and trades, arrangement of stalls, vessels and food, working mill mechanism, doors, fire baskets, fabrics and liturgical furnishings form a conjectural scene. The model does not date a surviving watermill to AD 700. The stump, roots and votives by the Sabato illustrate the later *Vita Barbati* tradition. The trail joins this legend to invented witnesses and older material. Its five stops have no claim to constitute a historical itinerary.

**Graphic conventions.** The title illustration and seal are imaginative. The folded, ink-washed sheet, compass, Latin labels, scale, coloured pins and journal serve navigation. They are modern graphic choices inspired by old paper maps. The hatching follows the game terrain. The Sabato stroke continues to the page edge past the surveyed line. This decorative extension affects only the sheet.

## Clothing in the resident rebuild

**Attested in a wider context.** Paul the Deacon, *Historia Langobardorum* IV.22, describes Lombard clothing from the older paintings at Monza. The discussion and comparative evidence in [People](PEOPLE.md) distinguish period sources from later evidence.

**Inferred for Benevento around 700.** Wool and linen tunics, belts, leg bindings, covered heads and occupational differences in dress follow those references. The game retains the district populations and occupations listed in People.

**Hypothesis.** Individual faces, the precise cuts of mantles, apron lengths, colours, trim, gestures and walking styles are artistic choices. The modern scans supply anatomy. They do not document the appearance of any named historical person.

## Painted garment details

**Attested in the wider Lombard context.** Paul the Deacon, *Historia Langobardorum* IV.22, describes loose linen clothing with broad, coloured borders in his account of older Lombard dress. The sources for clothing, belt fittings and fasteners are collected in [People](PEOPLE.md) and in the section on belts above.

**Inferred.** Varying the amount of decorative work and the condition of a garment by occupation and resources is a way to suggest differences within the population.

**Artistic interpretation.** The lozenges, chevrons, running stitches, visible repairs, cut of the shoulder wraps, brooch locations and exact colours in this version are design choices. The painted finish has no claim to reproduce a particular textile or fresco from Benevento.

## Baked garments and portrait lighting

The clothing evidence and limits in [People](PEOPLE.md) also apply to this version. The particular folds, the way the head covering joins at the nape and the tension at the cuff are **artistic hypotheses**. The simulation illustrates a possible drape of cloth on a moving body. It does not establish the cut, weave or material properties of a surviving Beneventan garment. The modern portrait scans and adjustments to the light on them are also interpretive.


### Movement and painted portraits

The recorded stride is a modern performance from [the CMU Graphics Lab](../../public/models/npc/CMU-WALK-CREDITS.md). The gestures, facial expressions, silhouettes and lighting are artistic choices for the game. They provide no evidence for the gait, appearance or mannerisms of specific people in AD 700. The clothing and social roles retain the evidence levels in [the population notes](PEOPLE.md).

### Conversation and hair

**Attested for an earlier generation.** Paul the Deacon, *Historia Langobardorum* IV.22, describes Lombard dress and hair in an earlier period. See the [population notes](PEOPLE.md) for the limits of applying that testimony to Benevento in 700.

**Artistic hypotheses.** The volume, cuts and partings of the scanned hair and painted beards distinguish residents in low light. The gestures of speakers and listeners come from a [modern paired performance](../../public/models/npc/CMU-WALK-CREDITS.md#speaking-and-listening). Neither the gestures nor the individual hairstyles establish local custom.

### Portraits and outer clothing

**Evidence and limits.** The [population notes](PEOPLE.md) distinguish period sources from inferred clothing. Paul the Deacon, *Historia Langobardorum* IV.22, concerns an earlier generation. The shape of the wool mantle, its seam, the embroidery and the manner in which it hangs are artistic hypotheses. Simulating a sewn garment provides no archaeological evidence for its cut. The sloping opening at the throat and the turned edge of the felt cap are artistic interpretations. The modern anatomical model used for the neck does not establish historical stature or appearance.

**A deliberate omission.** The current residents wear their hair uncovered unless wearing a cap or helmet. This omits the proposed veils, including those of religious women, and the raised hoods. It makes no claim about how typical bare heads were in Benevento. The ring under a carried vessel is a load pad. The twelve painted faces and the photographed forms depict imagined residents.

### Ansprand at the gate

**Artistic hypothesis.** This guard is fictional. His features, uncovered head, close beard and dress illustrate one interpretation of the [clothing and population notes](PEOPLE.md). The rough paper effect is a presentation choice. It does not imply paper was a local painting support in AD 700.

### Working yards and the Via Traiana

**Attested in Benevento.** The account of the early medieval town in
[Treccani, *Benevento*](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
describes both the encroachment of the countryside and the reuse of classical structures.
[Rotili, *I Longobardi, Benevento*](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/)
discusses dwellings amongst the remains of the theatre and surviving Roman insulae,
masonry stairs and timber houses. The theatre lay outside the circuit shown in this game.

**Later evidence.** Two charters in the *Chronicon Sanctae Sophiae* describe
[a small vineyard](https://fiscus.unibo.it/en/documents/doc1375.html) and
[a house with open ground](https://fiscus.unibo.it/en/documents/doc1399.html)
inside Benevento in 881. They help explain the mixture of urban and rural land uses.
They cannot locate individual gardens or walls in 700.

**Reconstruction hypothesis.** Many yards now contain a length of earlier masonry
or the corner of a roofless room. The gaps between gardens and houses hold sorted
building stone, broken shafts, fuel and vessels. The ruined bays, pollards, handcart
and supplies beside Porta Aurea are invented arrangements on the road margins.
Their locations and quantities express an interpretation of daily life. Archaeology does
not establish this level of detail. The registered urban footprint and the arch itself retain their positions.

## Painted shields and leg wraps of the arimanni

The [population notes](PEOPLE.md) describe the round painted shields. The six ochre leaves, paired bands and variations in colour are **artistic hypotheses** for the guards in the game. The design echoes the painted shield in the house collection. The same population notes describe leg wraps over hose. The wool colours, thickness and direction of winding on each leg are also artistic choices.

## The people at the loom, forge, gate and hostelry

**Attested context.** The inhabitants of the duchy included people of Lombard and Roman background.
See [the population sources](PEOPLE.md) for Paul the Deacon and the Lombard laws.
The multilingual Jewish inscriptions of Venosa predate the scene. The [Benevento evidence](JEWISH-PRESENCE.md)
is later. The account of [Sergius I](https://www.newadvent.org/cathen/13728b.htm), pope from 687 to 701,
connects Antioch, Sicily and Rome within the period.

**Inference.** A visitor from another southern Italian town and pilgrims travelling through the region
fit the road network. None of these sources supplies a census for Benevento in 700.

**Fiction.** The [six named encounters](PEOPLE.md#six-fictional-encounters), their occupations, relationships,
dress details, speech and facial appearance are inventions. Natan visits from Venosa. Menas from Alexandria
and Sergius from Antioch are speculative travellers. Their presence establishes no permanent Egyptian or
Syrian community in Benevento. The pilgrim shares a name with the pope and is a separate fictional character.

## Street margins, market and sculpture

**Attested.** The two sides of Trajan’s Arch have distinct spandrel figures.
The [city view by Bernard Gagnon](https://commons.wikimedia.org/wiki/File:Arch_of_Trajan_(Benevento)_02.jpg)
shows winged figures. The [country view by Phil Tizzani](https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg)
shows reclining figures. The game uses these views separately for the capitals,
procession, keystone and spandrels. The original inscription and opening remain.
The model interprets the carving depth, colours and wear in 700.

**Inferred.** The local and comparative evidence above for courtyards, urban
cultivation, building on Roman remains and stone recovery motivated the new
roadside groups. The 881 documents describe a vineyard and a house with an
open plot. They show why some spaces within the walls should remain open.
Gardens, working yards, church precincts and passageways retain distinct uses.

**Hypothesis.** The distribution of rubble and domestic activity, including
the 237 verge groups, is a visual reconstruction. A count of generated wall
sections cannot be used to estimate the number of Roman buildings. We have
no source for the precise layout of the eight market stands, the wares on
their counters or the shape of each supporting branch.

**Animals.** Free-ranging cats and dogs are plausible in this setting.
See Ottoni and colleagues, [The palaeogenetics of cat dispersal in the ancient world](https://doi.org/10.1038/s41559-017-0139),
and Bergström and colleagues, [Origins and genetic legacy of prehistoric dogs](https://doi.org/10.1126/science.aba9572).
These studies give broad geographical and chronological context. Coats,
numbers, individual habits and routes around Benevento are artistic choices.

**Working animals and woodland margins.** Regional evidence for sheep and pigs
comes from the Naples assemblages described above (Arthur 2002, pp. 40–56).
Rothari’s Edict (643), translated in K. Fischer Drew, *The Lombard Laws*
(1973), discusses domestic livestock, horses and hunting. These are regional
and legal comparisons. Keeping animals in some of Benevento’s enclosed
yards and bringing horses to a gate are inferences. The distribution of
flocks, the location of individual horses and encounters with wild boar
beyond the houses are hypotheses. The reconstruction makes no claim about
a particular breed, coat, herd size or encounter in AD 700.

### Roofless houses in the working yards

**Evidence.** See “The open ground inside the walls” and “Working yards and the
Via Traiana” above for the Benevento sources. Bertelli Buquicchio describes
reoccupation of ancient buildings in masonry and wood and the survival of
cultivation. The evidence for dwellings on the Via Traiana early in the
eighth century supports keeping yards, garden plots and houses together.
The two ninth-century charters are later parallels.

**Inference.** A partly dismantled building can still give shelter to
work or form the corner of a garden. The game concentrates high masonry and
roof remnants on the larger unworked plots. Small plots and most cultivated
ground retain low foundations. Salvaged drums are concentrated at lime works,
and standing orders survive in identifiable structures such as the portico.

**Hypothesis.** The number, age and positions of the abandoned rooms,
roof pitches, timber repairs and reuse of the gate frontage are artistic
choices. The surviving fabric could include several phases of occupation.
The parchment shows this reconstruction. The nine small corner setbacks on
four passages and the closure of hairline seams are gameplay adjustments
to independently traced outlines. They carry no archaeological claim.

## Winter walk, the court and the Roman terrace

### Porticus Romanae

See [the measured gallery, its neighbours and the gate](PORTICUS.md). This
supersedes the earlier two parallel bays. Meomartini reports surviving traces
toward Palazzo Pacca and measures a standing length of 60 metres. The model
uses a single gallery at the foot of the bank with two transverse rooms.
The approach on foot from the
Via Appia outside Porta Sancti Laurentii is a hypothesis. A continuous roof
to the gate in AD 700 is unproved. The lamp on the shelf evokes the parable
in Matthew 25:8. The quoted words are from the Vulgate.

### Two households of power

* **Attested.** Paul the Deacon, *Historia Langobardorum* VI.1–2 and VI.27,
  places Gisulf I in the ducal succession. See [people](PEOPLE.md).
  Benevento in AD 700 was a duchy. The princely title belongs to Arechis II
  after the fall of the northern kingdom in 774.
* **Inferred.** The ivory-faced seat and textile use late antique models still
  visible in Ravenna. See the [chair of Maximian and the mosaics in the
  archiepiscopal chapel](https://www.ravennamosaici.it/en/st-andrew-chapel-and-archiepiscopal-museum/)
  and [San Vitale](https://www.ravennamosaici.it/en/basilica-of-san-vitale/).
  The dais, a pair of peacocks at a vessel, the wax tablets and the
  imagined conversation are scene design. No furniture is claimed as an
  excavated ducal possession.
* **Church.** St Peter ad Caballum is the dedication in Bertelli Buquicchio,
  *Benevento*, cited above. Its reconstruction uses S. Ilario as a local
  architectural comparison. The hanging light, chalice, paten and cross use
  [polycandelon](https://www.metmuseum.org/art/collection/search/472745),
  [chalice](https://www.metmuseum.org/art/collection/search/466129),
  [paten](https://www.metmuseum.org/art/collection/search/466152) and
  [cross](https://www.metmuseum.org/art/collection/search/468349) analogues
  in the Metropolitan Museum's eastern Mediterranean collections. The
  starry dome recalls Galla Placidia at Ravenna. The mural programme,
  furnishings, priest Vitalis and his words are invented.

### Things found in passing

* **Local evidence.** H. W. Müller, *Il culto di Iside nell’antica Benevento*
  (1971), pp. 47–48, cats. 253–254, records stone falcons. See the
  [collection photograph](https://commons.wikimedia.org/wiki/File:Reperti_del_Tempio_di_Iside_di_Benevento_22.jpg).
  The falcon at the Iseum is an interpretation, including its condition,
  caption, light and position.
* **Comparisons from other towns.** A six-letter board inscription from
  Thamugadi (Timgad), CIL VIII 17938 = ILS 8626f, supplies the Forum's
  joke. See [*The Oxford Handbook of Roman Epigraphy*, p. 505](https://books.google.com/books?id=Z2bDBAAAQBAJ&pg=PA505).
  Its copy here and the gaming position are fictional. The bath panel
  combines the marine tradition of [Ostia](https://www.ostia-antica.org/regio2/4/4-2.htm)
  and Pompeii (House of the Faun, Naples MANN 9997) with
  [Pliny's story about a thieving octopus](https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Pliny_the_Elder/9*.html#92).
  Pliny locates his hungry animal at Carteia, Spain. The invented bath
  mosaic is a visual clue to that story.
* **Lived ground.** Piazza Sabariani, Naples and Brescia, discussed above,
  inform the mixture of settlements over older fabric, workshops, planted
  yards and materials for reuse. The reconstructed ranges of rooms express
  that pattern. Their count, party walls and roof survivals are an artistic
  density choice. Neither universal ruin coverage nor a census of houses
  in 700 can be inferred. The rebuilt workshop tools, plaster repairs,
  hearths, weaving and food stores are likewise conjectural. Cabbages,
  leeks and beets are plausible crops by comparison with Diocletian's
  *Edict on Maximum Prices* VI (301) and the later *Capitulare de villis*
  70 (ca. 800). The weather evokes a winter evening and makes no claim
  about a recorded snowfall.

### Farmsteads beside the roads

**Hypothesis.** Five fictional households work small plots along the Appia,
Latina, Rufina, Traiana and the road from Porta Summa. The last two
are a kitchen garden with fruit trees and a small sheepfold. The orchard
on the Latina sits on the flatter shelf about 40 m farther along the road
than in the earlier layout. The early eighth-century settlement along the
Via Traiana discussed above offers a local parallel for houses beside roads.
The garden produce follows the comparisons in the winter reconstruction.
The orchard, sheds, cart tracks and the households themselves are imagined.
The locations follow low-gradient ground in the model, beyond the city
plan and clear of mapped monuments, riverbanks and the roads themselves.

### The winter woods and the five stories

**Inference.** [Local habitat records](WOODLAND.md) guide the river trees,
slope woods, evergreen climbers and thorn scrub. These are modern analogues.
The precise extent of woodland, the plants around each farm and the weather
on this winter evening are hypothetical.

**Attested setting.** Paul the Deacon, *Historia Langobardorum* V.7–8,
recounts the siege of 663 and the fate of the messenger Sesuald. Gisulf I
ruled as duke in the game's year. See the sources above for the Roman
bridge, the reuse of the theatre and the episcopal complex.

**Fiction.** The girl at the gate, the strip of dyed linen, the song at
the forge, the widow’s pear and the pilgrim's shoes are original stories.
The characters' memories, spoken Latin and English translations are game
dialogue. The names of the five farmsteads on the map refer to their
invented occupants. Exact damage to the gates and walls, the distribution
of mud and rubble, the carved layout of the names on the bridge, and the
market stalls and their wares are also reconstructions.

### The Calore at Porta Gloriosa

**Evidence.** The [Ponte Vanvitelli account](https://it.wikipedia.org/wiki/Ponte_Vanvitelli#Storia)
summarises Eugenio Greco's prewar study of the earlier Sant'Onofrio
crossing. It reports six openings, repairs using reused stone and brick,
and a wider floodplain before modern embankments. Greco proposed a late
imperial or early post-Roman origin. The Roman or Lombard date of each
pier and the extent of later repair are uncertain. The current three
arches belong to the twentieth-century replacement.

**Reconstruction.** The game uses six unequal round vaults on the existing
axis with a crowned road, dressed stone rings, brick intrados and tapered
cutwaters. The dimensions and masonry details are interpretive. The
Calore and Sabato use the same [regional DTM](TERRAIN.md) as the
adjacent land. Nine samples across the mapped width locate the lower
part of each channel. We take the second lowest to limit the effect of
isolated pits and add 1.30 m for the winter scene. A non-increasing
least-squares fit and a nine-section mean keep the water falling
downstream. The modelled winter water surface is approximately 111.55 m
above sea level at Sant’Onofrio and 111.57 m near Ponte Leproso. These
are scene estimates. No AD 700 gauge readings are known.

The river mesh reaches into each bank independently until the surveyed
ground emerges. At the confluence the last part of the Sabato overlaps
the Calore just below its surface. The two visible Calore reaches follow
the mapped courses either side of the off-map bend. The northern reach
uses OSM way 838750109 at Ponte Fratto. The riverbed elevations in the
DTM remain unchanged.

## Churches and burial grounds in the winter scene

**Sant’Ilario a Port’Aurea.** The surviving paired domes and semicircular
apse inform the reconstruction. Bertelli Buquicchio (1992, cited above)
dates the masonry around the turn of the eighth century. Worship in this
particular year is inferred. The church furnishings follow the regional
analogies discussed for San Pietro ad Caballum. The arrangement of fourteen
graves behind the church, the commemorative inscription and the people in
the dialogue are fictional. Pacca and Triggio supply local examples of
burial in an inhabited area.

**Sepulchres.** The sites discussed above inspire separate rooms at Pacca
and Triggio. Both vaults, the six cists at Triggio, the lamps, painted
crosses and individual texts are interpretive. Their placement helps
visitors read how each room was entered, lit and reused. The open burial
ground borrows its dove poles from Paul the Deacon, *Historia Langobardorum*
V.34. His account concerns Pavia. Using the custom at Benevento is
conjectural, as are the individual markers and the number of graves.

## The descent through the Arco del Sacramento towards Triggio

**Modern anchors.** The horizontal check used the project's local metre
projection and an OpenStreetMap extract (© OpenStreetMap contributors,
ODbL, consulted 12 December 2026). The arch centre is within 0.5 m of the
[registration control](../../tools/benevento/registration.json) and the
San Modesto parcel centre is 2.5 m from the vertex mean of the
[old cloister ruins](https://www.openstreetmap.org/way/423501738). The two
in-game centres are 86 m apart. These checks support retaining the overall
scale and both positions. The schematic plan has larger uncertainties
between the registration controls.

The [arch footprint](https://www.openstreetmap.org/way/228486757) and
[passage](https://www.openstreetmap.org/way/423710863) give a different
bearing from the former north–south opening. The axis runs about 37°
west of south towards [Via Carlo Torre](https://www.openstreetmap.org/way/423710862).
The [pentagonal tower](https://www.openstreetmap.org/way/423814415)
stays east of the exit. [Via Episcopio](https://www.openstreetmap.org/way/59652961)
turns southeast below the tower. [Calata Olivella](https://www.openstreetmap.org/way/192771153)
descends farther south by steps. The [parish history](https://sanmodestobn.wixsite.com/ilmiosito/storia)
places the former church on Via Episcopio. See [the conflicting dates](MISSING-CHURCHES.md)
for the uncertainty over its status in 700.

**Surveyed terrain.** The former gate foundation and the Forum approach
in #51 imposed a level cross section on a hillside. In a 10 m section
at Z = −90 from X = −80 to −70, the resulting rise was 5.02 m. The
regional grid rises 1.37 m along that section. The grid and bilinear interpolation are
preserved. The game cuts the rendered ground inside the masonry and
supplies a distinct paved surface and staircases there. The two aerial
views help locate the archaeological fabric but cannot determine
seventh-century elevations. See [Terrain](TERRAIN.md).

**Reconstructed street.** The modern retaining wall beside the arch
and its exposed stone bases in the frontal views support separating
the grade of the road from the adjacent hillside. The bedding rises
through the opening without a crossfall. Two landings behind
the gate serve rooms above the surviving baths. A row of stone
bays supports the lower landing beside the hall. Outside the arch,
the flanks of the street fall away into the lower field on the west
and meet the higher ground around the tower on the east. The taper
of the earth banks and the surviving patches of limestone paving on
the approach from Triggio are interpretations.
The extent and levels of the terrace, the five bays, the side stairs,
the condition of the paving and the alignment of the retaining walls
are hypotheses for AD 700. The mapped positions of both piers are fixed.

**Triggio footway (hypothesis).** The [description of the southern Forum
entrance](https://www.ntr24.tv/2023/03/28/restauro-reperti-totem-digitali-nuove-luci-e-telecamere-ecco-come-sara-riqualificato-larco-del-sacramento/)
connects the theatre district and the Forum and identifies the street axis
of Via Carlo Torre. Neither the account nor the photographs below establish
the surface at the gate in 700. The mapped steps on Calata Olivella are
farther downhill. The model keeps a continuous track through the opening
and imagines two short remnants of worn limestone steps on the tower side
of the steepest stretch. Their position, form and material are conjectural.

### Arco del Sacramento • the two elevations

**Visible fabric.** The [older downhill view](https://commons.wikimedia.org/wiki/File:Benevento-Arco_Sacramento.jpg)
and the [frontal photograph](https://commons.wikimedia.org/wiki/File:Arco_del_Sacramento_03.JPG)
show a single barrel-vaulted street passage, tall pale stone bases, flanking
niches and a second, blind arch above the passage. The [oblique view](https://commons.wikimedia.org/wiki/File:Arco_del_Sacramento,_Benevento.jpg)
shows its depth. [Looking from the forum](https://commons.wikimedia.org/wiki/File:Arco_del_Sacramento_da_nord,_Benevento.jpg)
the upper wall is solid and the side recesses are partly filled. Brick
repairs and replacement stone in the modern views obscure earlier surfaces.

**Inferred proportions.** Scaling the south elevation to the existing
10.15 × 4.44 m plan gives an opening about 4.5 m wide. The model places
the stone cap at 2.72 m, the spring at 5 m and the upper sill at 7.88 m.
The worn crown below 11.36 m, the depths and the rounding of the niches are
visual estimates. These are not survey elevations.

**Hypothesis for 700.** The model carries the surviving asymmetry back
to the gate phase, with empty niches and weathered limestone courses.
The extent of stripping and the blocked northern niches are conjectural
for this date. Modern patching and adjacent
buildings are omitted. The southern face is local +Z.

**Gate doors (hypothesis).** The two photographs of the passage above
establish the shape of the opening. They do not establish the timberwork
in 700. The reconstruction assumes a pair of iron-strapped plank leaves,
a timber lintel and a fixed grille above. The pivots sit on the Forum
side of the barrel so the leaves can swing downhill over the sloping road.

**Reconstructed wall junctions.** The low western curtain rises about a
metre before meeting the pier. Both walks end against the sides of the arch,
leaving its brick crown exposed. East of the gate, the five mapped
corners of the surviving tower guide its outline. Reused blocks,
tile levelling beds and filled or open scaffold sockets suggest
successive building campaigns.

**Tower hypothesis.** The upper room is conjectural. The mapped
remains establish a projecting footprint. They provide no elevation
or evidence for a particular roof in 700. The model assumes a tower
in use, with a timber gallery, a low stone sill and a pitched tile
roof. A 1.82 m break in the outer parapet leads from the eastern walk
at 8.92 m above the threshold into the room. The roof, boards, joinery,
masonry repairs and opening dimensions are visual estimates.

## The walk above the Lombard curtain

The game connects the registered towers by a raised walk along the
[traced perimeter](PLAN-TRACE.md). Inside the walls the garrison can
climb stone stairs, cross the gateways and enter upper watch rooms.
The stair locations, height profile and crossing at Porta Aurea are
interpretive. The walk stops at each pier of the Arco del Sacramento. The surviving tower footprints alone
cannot establish this degree of continuity. See [TOWERS.md](TOWERS.md)
for the inventory and tests.

## Masonry, doorways and the lower Triggio rooms

[Construction evidence and interpretation](MASONRY.md) records the brick and
limestone of the theatre, the quasi-reticulate panels of Santi Quaranta, the
large stones of the circuit and the reused lifting bosses of Torre della Catena.
The arch and surviving western wall use [mapped controls](REGISTRATION.md).
The level threshold and upper lookouts are architectural inferences.

The [lower storey at San Modesto](MODESTUS.md) draws on local recollection
of a colonnade, Roman baths and two levels. The six bays, connecting stair,
dry basin, brick supports under the heated floor and use in 700 are hypotheses.

### Streets outside the western wall

**Attested context.** The theatre accommodated residents, the amphitheatre
was quarried and the Appia still connected the bridge and the gate.
The reversion of much of the western town to rural use left a very
different landscape from the occupied ridge. See [the western districts](WEST.md)
for Bertelli and Rotili and the comparisons with Procopius and Gregory.

**Conjecture.** The game infers clusters of shops, courts and partially
occupied houses around the known monuments, with a few remnants of
heating installations near the baths. These conjectural footprints and
the footpaths between them are a visual interpretation of abandonment
and reuse. They carry no implication of an excavated street or an
attested number of buildings. The survey and the early circuit are unchanged.

## Lower Triggio before the Civitas Nova

**Attested in broad outline.** Medieval Benevento inherited much of the Roman
street network. People reused parts of the theatre as housing. Arechis II
enclosed the theatre and nearby baths later in the eighth century.
The sequence matters. Neither the later circuit nor settlement after 1000
describes the lower town in 700.

**Inference.** Walkable routes through broken courtyard houses link the
Sacramento fork, the theatre and the ground below the San Modesto site.
Today's streets provide possible lines of continuity. Individual lanes
and plots cannot be dated to 700 from their modern shape.

**Roman fabric.** Giampaola and Simon report an orthogonal street system
and a rectangular 1∶3 module in Benevento. The pattern is clearest in
the east-central sector. Applying the principle of long, regularly divided
frontages to lower Triggio is an inference.

**Scenario.** The 180 courtyard plots share 111 partitions. Sixteen plots
retain one repaired room apiece. The other rooms lie open to the sky.
These counts describe the reconstruction. No count of inhabitants or
occupied properties in 700 was found. Livia and Felix are fictional.
See [Triggio](TRIGGIO.md) for the evidence, street sources and checks.

**Civitas Nova.** [Palomba (2023), §§ 5–7, figures 2–3](https://doi.org/10.4000/medievalista.6340)
describes the reuse of earlier Roman street segments in the enlargement
of 774. The [registered study](TRIGGIO.md#the-western-enclosure) uses
the space between the circuits to locate the lower quarter. The western
extension is only shown on the companion sheet. The date of present-day
Via Bosco Lucarelli and the limits of individual insulae remain open.

### Western Roman streets and the theatre approaches

**Evidence.** Palomba’s Figure 3 locates the later enlargement. Rotili
describes continuity in the medieval street network and domestic reuse
at the theatre. The [street study](TRIGGIO.md#streets-across-the-western-town)
records sources, registration, OpenStreetMap way IDs and the comparison
with the older layout.

**Inference.** Use the bearings of selected modern streets to guide rows
through the lower town. Carry the route towards the bridge along the
theatre street, the cross street and Port’Arsa. Use road bends to change
the bearing of the buildings. The 774 wall remains absent in AD 700.

**Scenario.** This supersedes the earlier 180-court scenario.
The revised 715 courts include 494 in complete rows within the study
outline. The exterior approaches continue towards the amphitheatre
and the galleries. Plot widths, individual entrances, connecting lanes,
26 repaired rooms and the label Vicus Thermarum are conjectural.

### Abandoned frontages in the west

**Attested.** Giampaola and Simon report Roman paving at Via San Filippo
and Piazza Manfredi di Svevia. Rotili describes both persistence of the
Roman network and ruralisation in the west. Palomba’s aerial illustration
shows the circuit of 774 over a modern base. See the [sources and
comparison](TRIGGIO.md#reading-the-evidence).

**Inferred.** The route from Sacramenti past the theatre to the baths
and on to the Appia connects places that could have sustained foot traffic.
The spacing of ruined buildings could preserve an earlier street even
where the surface had gone back to grass.

**Scenario.** This replaces the previous 715-court scheme. Fourteen
lower lanes and four outer paths remain in use alongside the main roads.
Nineteen further alignments guide the placement of ruined walls only.
The 701 courts, their access, occupancy and the status of individual
lanes in 700 are conjectural. Modern access roads provide no independent
dating for the route below San Modesto.

### Earthen lanes and surviving road beds

**Visual hypothesis.** The [western finds](TRIGGIO.md#reading-the-evidence)
and [excavated paving on Corso Dante](APPIA.md) support the presence of
stone on particular Roman alignments. They leave the extent of visible
paving in AD 700 uncertain. The game shows mostly compacted earth on minor
lanes and in the burial court at Piazza Pacca, with scattered pockets of
cobbles. The mapped main roads retain longer stretches of stone. Both the
locations of individual patches and the proportion of earth are conjectural.

### The Appia inside the earlier walls

[The street comparison and its limits](APPIA.md) distinguish excavated
paving on Corso Dante from the inferred continuation of the Roman street
network. The reconstructed route uses today's Corso Dante, Piazza Pacca
and Corso Garibaldi with local adjustments. The 21 adjoining ways,
their widths and the surviving boundaries of particular houses in AD 700
are hypotheses. This supersedes the former main route through the traced
lanes. The game keeps the earlier curtain and the measured ground. It
omits the path crossing the Sabato south of Torre della Catena.

## Roman street directions and the inhabited town

[Courtyard blocks](FABRIC.md) documents the street comparison and working dimensions.
Giampaola and Simon (1994) attest decumani and crossing cardines. Palomba (2023)
identifies the urban Appia with the principal decumanus. Continuity of several
street directions into AD 700 is inferred from the evidence assembled by Rotili
(1992, 2004). The parcel divisions, survival of particular walls and greater
concentration of repaired roofs inside the circuit are hypotheses.

## Cellarulo and pre-colonial Maleventum

[Between the rivers](CELLARULO.md) distinguishes the evidence for pre-Roman
occupation on the hill from excavated Roman workshops on the western plain.
Giampaola and Simon (1994) review the earlier western hypothesis. The gate
and rectangular tower follow a later site account (ArcheoMedia, 2025).
Their placement and appearance are conjectural. A reported local limestone
find inspired the blocks. Their attribution to Samnite builders remains
open. Pliny, *Natural History* III.105, attests the old name.

**The western terrace in AD 700 is a hypothesis.** The reported
longitudinal approach to the gate sets the direction of the
[abandoned streets and courtyard blocks](WEST.md#between-santi-quaranta-and-cellarulo).
The Roman pottery industry informs the workshop ranges. The larger
courtyard farms draw on a Campanian comparison at Boscoreale. Individual
streets, plot boundaries and the degree of salvage are conjectural.
The proposed Roman layout cannot establish the plan of Samnite Maleventum.

## Storie della città

The eleven visits in `src/story/encounters.ts` imagine the responsibilities of the
younger son of a Lombard nobleman educated by Latin monks. The household, dialogues,
medical histories, rituals and supernatural events are fiction. The locations on
the map are dramatic settings. They do not locate documented individuals.

- Paul the Deacon, *Historia Langobardorum* V.29, records Alzeco’s Bulgars at
  Sepino, Boiano and Isernia. V.34 describes wooden doves for those who died
  abroad at Pavia. The dealers and the transfer of that custom to Benevento are
  inventions. See [PEOPLE](PEOPLE.md).
- The Jewish wedding and its location are conjectural. Our evidence for a
  community in the city is later. See [Jewish presence](JEWISH-PRESENCE.md).
  Likewise the later bridge name discussed above does not establish a house
  for people with leprosy there in 700.
- The chalice belongs to the later Barbatus tradition. The women at the bull,
  the curse and the request to a monk at Sant’Ilario are fictional. See
  [VOTUM](VOTUM.md). The tales take the characters’ beliefs seriously without
  presenting them as a record of local practice.

## The Iron Crown (previous campaign)

The story takes place in winter around AD 700. Paul the Deacon, *Historia Langobardorum* V.7–8, supplies the episode of Sesuald under siege in 663, as told decades after the event. The game retells it through the fictional baker’s daughter Galla. The ducal family and the monastery associated with Theuderada draw on V.25, V.29 and VI.1–2. See also [the population notes](PEOPLE.md). The loss of Carthage and the changes of emperor in the late 690s surface as a trader’s news. The imperial types of Beneventan gold coinage make a portrait ambiguous evidence of origin. The particular damaged die and its ownership are inventions.

[Paul the Deacon, VI.17](https://www.thelatinlibrary.com/pauldeacon/hist6.shtml) records Cunincpert's death and the succession of his young son Liutpert with Ansprand as guardian. The guard of the same name in this story is a fictional local man. The requests for troops from Pavia, dealings with imperial Naples, proposed appeal to Sergius I and Gisulf's private calculations are invented. The murdered courier, letters, ransom, Wido’s plot, vigil, oath, exchange at the bridge, verdicts and spoken words are historical fiction.

The title refers to an iron ring of oil lamps in Sancta Maria. The [Met's Polycandelon with Crosses, 500–700](https://www.metmuseum.org/art/collection/search/473292) provides a comparison for a suspended, pierced lamp holder. The museum object is copper alloy and measures 26.5 cm across. The game's larger iron hoop, its place in the nave and the miller's widow holding the Gospel book are inventions. No royal regalia appear in Benevento.

The [Votum source review](VOTUM.md) distinguishes the ninth-century *Vita Barbati* narrative from later local folklore. The viper appears in a story told about a chalice. The meeting of the Dianare in the woods at the bull shelter brings much later folklore into the setting. The optional errand from San Modesto, Brother Deusdedit, the couple, the spoken curse and its attempted withdrawal are fictional. The cathedral exorcism, the stories of possession and the accounts of voices by the river are also fictional. The characters believe in the curse. The story leaves the cause of the fever unresolved. There is no claim of a documented seventh-century congregation.

The player’s Latin lessons with a priest at Sant’Ilario and summer copying deeds and petitions under Wido are fictional. The surviving Latin text of Rothari’s Edict (643) attests to the use of written Latin in Lombard government. It tells us little about how a clerk in Benevento would have learned the work.

### A disputed word in the Forum

The Latin *servus* in the story means an enslaved man. The danger comes from the attempt by Aldo’s brother to claim a free worker. The surviving Latin text of Rothari’s Edict (643) distinguishes several statuses and preserves Lombard terms. It gives the scene its vocabulary. The missing persons list, the signatures, the clerk’s family business, the bishop’s request for a Christian witness and the reprisals are inventions. No particular Beneventan rule about proof, enslavement, religious testimony or employment follows from the scene.

The story lets kinship, language and authority overlap. Ansprand’s family remembers an oath in two languages. The ducal household depends on Latin writing. The bishop teaches a clerk, while Rodelinda invokes the foundation of San Pietro by Gisulf’s mother Theuderada to defend her own decisions. For the foundation see Paul the Deacon, *Historia Langobardorum* VI.1–2 and the [sources for the population](PEOPLE.md). The words of the characters and the abbess’s dispute over the wool are fictional.

Natan’s family draws on the Jewish inscriptions of Venosa, where Greek and Latin appear alongside Hebrew. See [Lacerenza on their languages](https://unora.unior.it/handle/11574/187698). The [local evidence review](JEWISH-PRESENCE.md) distinguishes the regional analogy from the *Chronicle of Ahimaaz*, composed in 1054, which recalls communal life in Benevento around the mid-ninth century. Natan, his nephew Sabbatius and a Sabbath gathering in Benevento around AD 700 remain conjectural. The story assumes neither a compulsory Jewish quarter nor a separate language for each community.

### Hair and speech in the portrait studies

**Evidence for an earlier fashion.** In [Historia Langobardorum IV.22](https://www.thelatinlibrary.com/pauldeacon/hist4.shtml), Paul the Deacon describes the paintings in Theodelinda's palace at Monza. He describes a shaven nape up to the occiput and long hair divided at the forehead, reaching the mouth on either side. The account concerns older images in another city. It does not establish how common the style was at Benevento around 700.

**Artistic inference.** The duke and some of his retainers have a higher nape and parted front locks. The side hair stays shorter than Paul's description. The women wear the hair drawn back into a low coil. Neither this arrangement nor an individual's cut, facial movement or dentition is documented for the people depicted. Religious head coverings remain omitted as discussed above.

## Women's garments and leather shoes in the resident cast

**Attested locally.** The [Museo del Sannio](https://longobardinitalia.it/museo-del-sannio/) in Benevento exhibits Lombard funerary assemblages of women and men, including jewelry. Its collection summary gives no pattern for an everyday dress.

**Comparative evidence.** Associazione Italia Langobardorum's [overview of women's clothing](https://longobardinitalia.it/approfondimento/labbigliamento-femminile/) emphasises the bias towards wealthy burials of the sixth and seventh centuries. It describes brocade, necklaces and metal pins, including the adoption of disc brooches in contact with Roman and Byzantine fashions. The earlier [grave 100 at Nocera Umbra](https://longobardinitalia.it/approfondimento/storia-di-un-corredo-femminile-longobardo/) is a comparison from central Italy. Spoleto's [Trame longobarde exhibition](https://longobardinitalia.it/mostre-2-0/trame-longobarde/) distinguishes the surviving evidence for weaving from the inferred shapes of sixth- to eighth-century clothing. [Paul the Deacon, IV.22](https://longobardinitalia.it/approfondimento/labbigliamento-maschile/) describes earlier Lombard footwear opening towards the large toe with interlaced leather thongs. His description concerns an earlier generation and cannot establish what every resident wore in 700.

**Inferred.** Long layered garments, gathered belts and a range of finishes allow for shared Italian fashions and differences in work and resources. Some prosperous women in the Lombard quarter and Greek trading households wear figured cloth. Plainer working clothes, children's garments and the sisters' dark layers carry much less ornament.

**Artistic hypotheses.** The undyed shift, lengths of exposed sleeves and hems, folds of a shawl, girdle ends, bead colours, precise woven designs and assignments to individuals are interpretive. Hair remains visible. The shoe uses a closed leather upper with either crossed thongs or simple transverse ties. Its dimensions, stitching, heel profile, closure and distribution are model choices. Neither these shoes nor the dresses claim to replicate a complete local find.

## Molendinum on the Sabato

The mill building, its wheel and the last stretch of its approach lane are
hypothetical. Their placement follows the dry town bank in the
[Campania terrain model](TERRAIN.md) and the game's winter river surface.
Neither the exact site of a mill in AD 700 nor the water height for that
year is established by these modern data. Only the house and sill receive
a level foundation. The watercourse and the survey grid remain unchanged.

### The objects in the short encounters

The gold piece in the silk merchant's hand is an artistic reconstruction. Its
frontal, crowned bust and cross on steps borrow the conventions of Byzantine
gold and Lombard imitations. The lettering, wear and weight dispute are
invented. It cannot be used to identify a die, mint or specific issue.
The Greek names and prayer on the folded lead, the stair drawn on the monk's
leaf, Orso's decorated boxwood comb, the dove carving and the chalice profile
were designed for these fictional conversations. They do not reproduce finds
from the sites. The dealer's son, the meeting with the groom and the routes
walked by these households are fictional too.

## Domus mea · a younger son's home

**Local evidence.** For built and timber houses, upper storeys and cellars see
Bertelli (1992) in the street discussion above. The property of Wandulf in the
early eighth century gives a sense of what a household might oversee. For
pottery with painted bands compare the report on Piazza Sabariani above.
For the cemetery and the limits of reading status from burial goods see
Rotili (1977) and [People](PEOPLE.md). A grave assemblage cannot tell us
where the living kept their belongings.

**Analogies and inference.** Timber joists, plastered masonry, small shuttered
openings and a partition behind the receiving room are an interpretation of
a prosperous household. The textile colours draw on Paul the Deacon IV.22
and the comparisons under clothing above. Isidore, *Etymologiae* VI.8–9,
discusses writing surfaces, including wax. The school exercise follows
Psalm 1 in Latin. The gold piece repeats the fictional die in the market
story. Neither script nor die is a facsimile. The meal uses broad beans.

**Fiction.** Lot 59 is an existing street front. Its assignment to this family,
the two-room plan behind it, views, furniture, painted birds, individual
objects and recollections are artistic choices. The knucklebones,
merchant and schooling refer to the narrator's other stories.

**The tusks.** [Procopius, *Wars* V.15.8](https://www.gutenberg.org/ebooks/20298)
describes the crescent-shaped tusks of the Calydonian boar, left to Benevento
by Diomedes and still preserved there in the sixth century. This attests the
local tradition and the display of relics. Their later whereabouts, a damaged
roof, Gisulf's decision to entrust them to the narrator's father, the mounts
and the child's memory of their arrival are fictional.

**Isis.** The figure reuses the [Minneapolis Institute of Art scan](https://sketchfab.com/3d-models/goddess-isis-c-664-bce-30-ce-8cd1f63c87a143c7b6c8cda8cf6b644f)
of *Goddess Isis* (c. 664 BCE to 30 CE, CC0), rescaled for the bedside shelf.
The cult in Roman Benevento provides the local connection. The find, its
connection to the Iseum and its presence in this family are fictional.

### The tenants of the theatre

**Attested.** [Rotili, *I Longobardi, Benevento*](https://www.treccani.it/enciclopedia/l-europa-tardoantica-e-medievale-i-longobardi-benevento_(Il-Mondo-dell%27Archeologia)/)
describes residential reuse of the Roman theatre. The monument and its
position in the Triggio district retain their registered footprint.

**Reconstruction hypothesis.** The three furnished households enter from the outer
arcade. Each uses an existing vault and an inner room beneath the tiers.
The location of each household, the openings in the retaining ring, the
partitions, beaten earth floors, reused limestone sills, doorway torches,
shelf lamps and suspended lamps are interpretive choices. The worn returns,
low timber beds, straw ticks, linen covers, madder blankets, earthenware, hanging hides and
stored firewood are furnishings for the story. Their distribution is
hypothetical and does not document a specific excavated room. Lucia, her son Luca, their neighbours Fausto and Marta, the leather trade in these bays,
their lease, the mill key and the sounds
from the empty seats belong to the fictional encounter.

### Tre per tre · an errand for Naples (winter around 700)

**Attested setting.** Gisulf I ruled Benevento. Naples still belonged to the
Eastern Roman Empire. For the Italian setting see Paul the Deacon,
*Historia Langobardorum* VI.1–2 and VI.27, and Paul Arthur, *Naples, from
Roman Town to City-State* (2002). Paul VI.27 describes John VI sending priests with
gifts to ransom Gisulf’s captives during his pontificate (701–705). That
later event provides a parallel for this invented negotiation.
Theophanes, *Chronographia*, on the closing years of Leontios (trans.
Cyril Mango and Roger Scott, 1997), links the fall of Carthage in 698
and the fleet’s revolt to the accession of Apsimar, Tiberius III.
The Greek word εἰρήνη means peace and also serves as a personal name.

**Inferred.** A Greek-speaking notary might carry terms from the duke of
Naples, use Latin at the Lombard court and stay with a merchant. The
Domus Graeca is the game's conjectural household. No permanent diplomatic
residence or documented Greek quarter in Benevento in 700 is implied.

**Fiction.** The notary and his namesake joke, the families arriving in
Naples, the midwife, the mother and child, both lists, the proposed
exchange, the guard’s instructions and all three decisions are inventions.
The dove pendant, its inscription, costume and letter are artistic designs.
The lettering on the prop is an abbreviated reading aid. None of these
objects purports to reproduce an excavated local find.

## Lupa and the weeping wall painting

**Textual evidence.** The closing inscription takes the last three words
of *Dixit insipiens in corde suo, non est Deus* from the Latin Psalter
(Vulgate, Psalm 13:1, numbered 14:1 in the Hebrew tradition). Erasing
the attribution changes the sense of the verse.

**Visual parallels.** The early layers of wall painting at Santa Maria
Antiqua in Rome offer a comparison for the frontal painted figure. The
design follows the simplified palette of the game's Votum chapel.
The Greek alchemical tradition associated with Zosimos of Panopolis
provides a precedent for the vessels. See M. Mertens, *Zosime de Panopolis,
Mémoires authentiques* (1995), on the apparatus described in those texts.

**Fiction.** The workshop behind the press, the painting of Pia, Lupa,
the burial, the fraudulent gift, the painter's intervention and the
behaviour of the tears are inventions. They make no historical claim
about the Beneventan clergy, the cathedral or a local cult.

### Synagoga, the reader and the first bench

**Regional evidence.** The Jewish funerary inscriptions at Venosa use Greek,
Latin and Hebrew. See [Lacerenza](https://unora.unior.it/handle/11574/187698).
The seven-branched lamp is a regional late antique motif. For an Italian
synagogue parallel see the [carved support at Ostia](https://ostiaantica.cultura.gov.it/pannelli-didattici-e-mappe/larea-centrale-e-i-complessi-di-rappresentanza/mensola-della-sinagoga/).
Deuteronomy 6:4 supplies the scroll text and 6:9 inspires the doorpost case.

**Reconstruction.** The [review of local evidence](JEWISH-PRESENCE.md)
dates the Benevento episode in the eleventh-century Chronicle of Ahimaaz
to a remembered ninth-century community. For the game’s earlier setting,
Iosef, his family’s journey, their Sabbath gathering and the teaching bench
are fiction. The child’s tablet recalls the existing Forum errand. The
cupboard, painted arch, table cloth and lamps are artistic choices
within the existing lot. No room plan or foundation date is claimed.

## San Pietro, the Pacca graves and the Forum approach · 14 December 2026

**Attested.** The [Ministry’s account of the Pacca investigations](https://cultura.gov.it/evento/indagini-archeologiche-della-soprintendenza-archeologia-belle-arti-e-paesaggio-in-piazza-cardinal-pacca-benevento)
places the monastic church in an imperial bath hall. It dates written
knowledge of the community to the eleventh century. The 2023 excavations
revealed burials within the present square. See the [evidence and limits](PIAZZA-PACCA.md).
The Benedictine foundation beyond the Sabato remains a different place.

**Inferred.** The [description of the archaeological area](https://www.ntr24.tv/2023/03/28/restauro-reperti-totem-digitali-nuove-luci-e-telecamere-ecco-come-sara-riqualificato-larco-del-sacramento/)
interprets the honorific arch as the southern approach from the theatre.
It describes a rectangular hall, engaged piers and brick construction.
The broad location between Pacca and Orsini remains a hypothesis in the
Ministry notice. The [photograph of the brickwork](https://www.ntr24.tv/wp-content/uploads/2016/08/arco_sacramento.jpg)
informs the appearance of the ruins. Their precise seventh-century heights
and functions are unknown.

**Reconstruction for 700.** This supersedes the small chapel and indoor
descent described above. The bath hall becomes a three-aisled church with
seven pairs of reused Roman columns. Their number, dimensions, materials,
capitals, timber bearings, western door, curved sanctuary and church use
at this date are interpretive. The worn basalt paving in the nave and apse is a conjectural reuse
of Roman stone. The game preserves the journal entry
Sanctus Petrus ad Forum. That title is a convention for this urban site.

**Reconstructed extent of the Forum.** Following the owner's account,
the public space runs from the registered Arco del Sacramento through
the crossing lanes to the existing market. The exposed baths form only
one part of its western margin. The extent of surviving limestone
paving, the spacing and survival of the western colonnade and the reuse
of two bays by vendors are hypotheses for AD 700. Successive spans
stand on separate footings. The broken brick walls, column bases and
gaps leave routes into the former halls and across the square. The
reconstructed boundary includes occupied space and represents no
excavated property line.

### Bath remains west of the Arco del Sacramento

**Reported features.** The [account of the works and excavations](https://www.ntr24.tv/2023/03/28/restauro-reperti-totem-digitali-nuove-luci-e-telecamere-ecco-come-sara-riqualificato-larco-del-sacramento/)
describes brick halls with attached piers, raised floors, traces of
suspensurae and a polygonal room with a marble-lined basin. It also
reports a 1633–35 alteration of the arch's crown and substantial
twentieth-century repairs. The fragmentary brick edge in the model
is an interpretation of the stripped gate before those campaigns.
See also the [photograph of the ruins](https://commons.wikimedia.org/wiki/File:Area_Archeologica_Arco_Del_Sacramento,_Benevento,_Italy_(PPL2-Enhanced)_julesvernex2.jpg).

**Visible fabric.** The [courtyard photograph](https://www.ntr24.tv/wp-content/uploads/2016/08/arco_sacramento.jpg)
and [view from the opposite side of the court](https://www.ntr24.tv/wp-content/uploads/2015/09/news_foto_55770_arco_del_sacramento_02.jpg)
show a deep vault, a lower blind recess, short piers and a ragged
rubble core. The [inner court](https://www.ntr24.tv/wp-content/uploads/2017/12/arco_sacramento.jpg)
shows a blocked opening with a brick surround. The model uses those
features at the transverse passage. The [vault photograph](https://commons.wikimedia.org/wiki/File:Area_Archeologica_Arco_Del_Sacramento,_Benevento,_Italy_(PPL1-Corrected)_julesvernex2.jpg)
also shows stone in the reveals. In the model, most exposed walls have
lost their facing. Rough aggregate, a scattering of larger pale stones
and broken wall heads predominate. Brick survives in selected vaults,
the blocked opening, levelling courses and the small hypocaust piers.
Neither the extent of facing loss in 700 nor the dressed surround
of the passage can be established from the modern photographs.
Modern railings, ramps, event
seating and recent supports are excluded.

**Hypothesis for 700.** The two aerial views supplied by the owner show
the extent of the exposed fabric and its orientation relative to the
gateway. The new remains run about 83 m along their long axis, with a gap
for the cross-lane. Their individual outlines, breaches, heights,
partly exposed floor supports, surviving basin and the visible state of
the complex in 700 are conjectural. The modern excavation cuts, steel
walkways and visitor buildings are omitted. The two earlier conjectural
rows of houses here are replaced by these rooms.

**Ruin state in the game.** A common gallery wall carries the upper
rooms over the southern range of the baths. The lower hall, hypocaust
and stair share returns at different heights. The west wing retains
the ends of two barrel vaults. Much of the crown has fallen between
them. The opposite side preserves short jambs and piled fragments.
The heap locations, courses of tile and mortar, eroded outlines and
degree of vault survival are visual hypotheses. The modern street and
excavation images do not establish when the masonry collapsed. The
winding route represents reuse and loss of paving in the model. The
Roman construction lines remain visible beneath that damage.

**Northern extent.** Regione Campania’s [CTR 2020 polygon
2248137](https://geomaps.regione.campania.it/federated/rest/services/Amministrativo/CTR2020/MapServer/4/2248137)
records a ruined building. Its northern corner lies 14.79 m east
and 87.22 m north of the arch centre. In the coordinate frame of
the aula this is approximately (67.4, −2.5) m. The model places
the return behind the shops here and follows the oblique eastern
edge in fragments, leaving a breach for the market street. The western
rooms stop short of the occupied houses. The mapped polygon records
surviving fabric today. It cannot establish the function of every room
or the ancient Forum boundary. The upper doorways, room divisions,
landings and the reuse of the northern range are hypotheses.

### The Benedictine sisters of urban San Pietro

**Textual evidence.** [The Rule of Benedict, chapters 22 and 42](https://www.ora-et-labora.net/RSB_itlat.html)
describes separate beds in a common sleeping room, older and younger
members interspersed, a light kept burning until morning, and gentle
encouragement when rising for the night office. The community normally
keeps silence after Compline. The Latin on the dormitory book quotes 22.4.
These are prescriptions for community life. They cannot date a local house.

**Hypothesis for 700.** The reconstruction places a small group of
Benedictine women in the urban precinct of San Pietro delle Monache.
The converted hall serves as their oratory. They sleep in an existing
building along the path to the burial court. The community's early date,
observance, benches, sleeping arrangements and responsibility for the
graves are conjectural. See [the site history](PIAZZA-PACCA.md) and
[Rotili, *Spazi monastici a Benevento*](https://doi.org/10.1484/J.HAM.5.113717).
The later convent plan has not been projected back into the seventh century.

**Fiction.** In *Due colpi*, Berta can no longer hear the bell. Ada
inherits a small duty from Agnese. The women's two taps are their own
signal, invented for this story. Neither the signal nor the family
connection is recorded in the Rule or the Pacca excavations.

## Five places on the approaches and at the cathedral

- **Ponticello.** Compare [Meomartini, p. 281 of the scan](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/281)
  with the [surviving faces and the Labruzzi view](https://commons.wikimedia.org/wiki/Category:Ponticello_(Benevento)).
  The single arch spans 5.05 m. The game uses the older survey’s 4.85 m tuff barrel plus a 1.25 m addition,
  omitting later brick work. The [summary of Ferrari’s survey](https://it.wikipedia.org/wiki/Ponticello_(Benevento))
  gives 5.10 m for the earlier width. The crown, parapets, season and state of repair in 700 are interpretations.
  The published point (41°08′03.92″ N, 14°47′06.82″ E) falls about 2.8 m east along the road from
  the centre of the wet section of the 5 m terrain grid. The arch, road and brook share a local frame at
  (897.19, −432.12) m, normal to the channel, without editing elevations. This is a fit within one
  terrain cell. Neither the exact historic stream course nor its winter stage is known.
  Run `node --import tsx tools/check-ponticello.ts` to check channel alignment, paving and walking.
- **Amphitheatre.** [Giampaola and Simon, 1994](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Antica)/)
  describe groups of late Roman and early medieval burials in the area. The mounds, pitched tiles,
  position relative to the steps and individual mourners are interpretations.
- **Torre Pagana.** [Bertelli Buquicchio, 1992](https://www.treccani.it/enciclopedia/benevento_(Enciclopedia-dell%27-Arte-Medievale)/)
  describes a brick arch on stone corbels enclosed by the tower. The game shows the earlier opening near
  [the tower footprint](https://www.openstreetmap.org/way/272307489), about 53 m from Torre della Catena.
  The opening's use and the extent of surviving masonry in 700 are uncertain.
- **San Marciano.** The same entry reports a church by 724 reusing a possible temple of Hercules.
  The river is documented. The exact plot, conversion by 700, extent of surviving Roman fabric,
  painted sanctuary and attending priest are conjectural. No elevation of the lost church was located for this reconstruction.
  The design uses the [pronaos at Cori](https://commons.wikimedia.org/wiki/File:Tempio_Ercole_Cori_4.jpg)
  as an architectural parallel. [Piranesi’s view of Cori](https://commons.wikimedia.org/wiki/File:Piranesi-16067.jpg)
  shows the portico beside the later church. [San Pietro occupied its cella](https://it.wikipedia.org/wiki/Templi_romani_di_Cori).
  The four Doric columns, plain lower drums, fluting, stone cornice and
  [lintelled cella doorway](https://commons.wikimedia.org/wiki/File:Tempio_Ercole_Cori_2.jpg) follow that example.
  The shallower porch, two side returns, brick infill, cross and threshold of salvaged blocks adapt it
  to the existing small hillside chapel. The attribution to Hercules remains uncertain.
  Run `node --import tsx tools/check-marciano.ts` for the portico and entrance.
- **Barbatus.** [Dizionario Biografico degli Italiani](https://www.treccani.it/enciclopedia/santo-barbato_(Dizionario-Biografico)/)
  records the bishop’s death in 682 and Falcone's account of the discovery in 1124 under an altar.
  The inscribed stone, flask and lamp imagine how someone might have kept his memory at the cathedral.

## Balnea · Via Bagni

**Evidence.** The [Soprintendenza’s report on Piazza Cardinal Pacca](https://cultura.gov.it/evento/indagini-archeologiche-della-soprintendenza-archeologia-belle-arti-e-paesaggio-in-piazza-cardinal-pacca-benevento)
records Roman brickwork and paving in the district and the reuse of an imperial
bath hall at San Pietro. A [local account](https://www.altrabeneventopossibile.it/articoli/cultura-turismo/domenica-tra-le-preesistenze-storiche-in-piazza-cardinal-pacca-piazza-santa-maria/)
places the baths as far as Vico Bagni. The [mapped remains](https://www.openstreetmap.org/way/373866356),
[hotel footprint](https://www.openstreetmap.org/way/373866359) and
[lane](https://www.openstreetmap.org/way/373866357) provide modern location and orientation.
Photographs of [Hotel Antiche Terme](https://www.google.com/travel/hotels/entity/ChcI6tfHjaLNi4dRGgsvZy8xdGhscTZwZBAB/photos)
and [La Bodeguita](https://restaurantguru.it/La-Bodeguita-Braceria-Benevento)
show deep openings and low vaults. Their present finishes obscure the dates of individual walls.

**Reconstruction.** The northern pair of brick chambers follows the diagonal
of the mapped remains. The three replacement plots and shortened neighbouring
ranges leave the lane and terrain in place. The exposed hypocaust belongs
to the east room of the basin court. Its floor survives against the shared
wall of the roofed bay. A breach opens to the lane on the south. The basin
retains shallow standing water inside a broken limestone rim. Its condition,
the extent of collapse in 700, household shelters, colonnade and location of
the heated room are conjectural. We lack a surveyed plan connecting these
rooms across the Appia to San Pietro. Balnea is a descriptive map label. The western baths
near San Lorenzo and the burial court of Radichis are separate sites.
