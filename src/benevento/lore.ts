// Things to read in Benevento, AD 700. Each says where it comes from:
// 'attested' = a real text, quoted; 'paraphrase' = a real source retold;
// 'style' = invented, in the formulas of the period; 'legend' = later
// tradition shown as tradition. The trail of the golden viper (VIPER_TRAIL)
// links five of them across the town. See docs/benevento/SECRETS.md.

export type LoreStatus = 'attested' | 'paraphrase' | 'style' | 'legend';
export interface Lore {
  id: string;
  /** Short title (shown on the button and the map). */
  title: string;
  /** The place it belongs to (for explorable houses). */
  place?: string;
  kind: 'inscription' | 'codex' | 'graffito' | 'charter' | 'label' | 'note' | 'relic';
  latin: string;
  greek?: boolean;
  /** Language of the original text; provenance stays in development metadata. */
  language?: 'la' | 'el' | 'he';
  english: string;
  source: string;
  status: LoreStatus;
  /** Readable from far off (monumental inscriptions), in metres. */
  range?: number;
  /** Part of the trail of the golden viper (step 1..5). */
  trail?: number;
}

const L: Lore[] = [
  {
    id:'clayTwins', title:'The inseparable jars', place:'Cellarulo', kind:'relic', status:'style', range:3.1,
    latin:'Duae ollae, unum corpus.',
    english:'“Two pots, one body.” Where their shoulders touch, a blister of glassy clay has welded them together. The potter never sold this pair. Across the path, someone kept a much smaller piece of fired clay beside the hearth.',
    source:'Modern Latin caption. Kilns and workshop rooms at Cellarulo in Giampaola and Simon (1994). The failed firing and find spot are imagined.',
  },
  {
    id:'spindleStone', title:'A thread through the ashes', place:'Cellarulo', kind:'relic', status:'style', range:2.65,
    latin:'Quis hic filum duxit?',
    english:'“Who drew out thread here?” A clay whorl once kept a spindle turning. The shaft has rotted away. By the fire a traveller has put the whorl on a stone to dry. Follow the path towards the bridge and look at the great pale blocks on your left.',
    source:'Modern Latin caption. A conjectural object of domestic work, without a date or ethnic attribution.',
  },
  {
    id:'gateStone', title:'Whose wall?', place:'Cellarulo', kind:'relic', status:'style', range:3.5,
    latin:'Saxa manent. Nomina perierunt.',
    english:'“The stones remain. The names are lost.” Great blocks of limestone turn back around a hollow room. Did the Samnites set them here, or did later builders use their stone again? Inside the tower, something green glints on the low ledge beside the fire.',
    source:'Modern Latin caption. A reported gate and tower at Cellarulo informed this conjecture. The limestone and Samnite connection are unverified.',
  },
  {
    id:'malies', title:'The bull with a man’s face', place:'Cellarulo', kind:'relic', status:'paraphrase', range:2.55,
    latin:'MALIES',
    english:'A tiny bronze, green at the edges. A man’s face looks out from the body of a bull. The letters may preserve a name for this place before the Romans called it Beneventum. A coin travels easily. How far did this one come?',
    source:'Normalised legend. Early bronze type associated with Maleventum, Giampaola and Simon (1994). The illustration is an interpretation and the discovery here is fictional.',
  },
  {
    id: 'porticusOil', place:'Porticus Romanae', title:'The last of the oil',
    kind:'relic', status:'attested', range:3.1,
    latin:'Date nobis de oleo vestro, quia lampades nostrae exstinguuntur.',
    english:'“Give us some of your oil, for our lamps are going out.” In the parable, five bridesmaids have forgotten their flasks. Here, deep in the gallery, someone has remembered. A little clay lamp burns beside a jug on an old brick ledge.',
    source:'Matthew 25:8, Vulgate. The ledge was described by Meomartini. The light, vessels and allusion to the parable are imagined.',
  },
  {
    id: 'horusFalcon',
    place: 'Iseum',
    kind: 'relic',
    status: 'paraphrase',
    range: 3.1,
    title: 'The stone falcon',
    latin: 'HORVS · ISIDIS FILIVS',
    english:
      '“Horus, son of Isis.” See the long mark beneath the eye? A carver in Egypt cut the dark streak of a living falcon into the stone. The bird was already centuries old when Domitian built his sanctuary here.',
    source:
      'H. W. Müller, Il culto di Iside nell’antica Benevento (1971), nos. 253–254, pp. 47–48. A modern Latin caption. The lamp, location and damage are conjectural.',
  },

  {
    id: 'forumTabula',
    place: 'Forum',
    title: 'A game of sixes',
    kind: 'inscription',
    status: 'attested',
    range: 2.85,
    latin: 'VENARI · LAVARI\nLVDERE · RIDERE\nOCC EST · VIVERE',
    english:
      '“Hunt, bathe, play, laugh. That’s living!” Count the letters on either side of each flower. Six each time. The words double as spaces on a Roman gaming board. This very joke survives in the forum of Timgad in North Africa. Imagine a player here borrowing it.',
    source:
      'Thamugadi, CIL VIII 17938 = ILS 8626f. The Oxford Handbook of Roman Epigraphy, p. 505. Rome, Ostia, Pompeii: Movement and Space, p. 315. Staging in Benevento is conjectural.',
  },

  {
    id: 'bathOctopus',
    place: 'Thermae',
    title: 'The thief with eight arms',
    kind: 'relic',
    status: 'attested',
    range: 3.65,
    latin: 'Saepes erant obiectae, sed has transcendebat per arborem.',
    english:
      '“They put up fences, but it climbed over them by way of a tree.” The creature on the bath floor has a famous cousin. Pliny tells how an octopus came ashore at Carteia in Spain to raid the vats of salted fish. For all their fencing, the watchmen needed dogs to catch the thief.',
    source:
      'Pliny, Natural History IX.92. The quotation belongs to the book. The mosaic is an imagined Campanian marine panel.',
  },

  {
    id: 'sanctusModestus', place: 'Sanctus Modestus', title: 'A prayer in the Triggio', kind: 'codex', status: 'attested',
    latin: 'DOMINE DILEXI DECOREM DOMVS TVAE',
    english: '“Lord, I have loved the beauty of your house.” A brother sounds out the verse. Across the cloister another mouths the same words as he draws his pen along the ruled skin.',
    source: 'Psalm 25:8 in the Vulgate numbering. The psalm is attested. The monks at work are an imagined scene. The old Triggio complex appears in 774, with a male community recorded by 852. The AD 700 setting follows the disputed earlier foundation tradition. See SAN-MODESTO.md.',
  },
  {
    id:'paccaBurials',place:'Sepulcra Sancti Petri',title:'Beneath the old walls',kind:'inscription',status:'style',
    latin:'IN PACE REQVIESCAT',
    english:'“May they rest in peace.” Stone slabs close the graves beneath the old masonry. An oil lamp burns beside the narrow passage.',
    source:'Invented early Christian formula. Piazza Cardinal Pacca excavations reported urban tombs in May2023; their AD700 use, this reused chamber and access are authorized reconstruction, not a surveyed excavated plan. See docs/benevento/PIAZZA-PACCA.md.',
  },
  {
    id: 'triggioOratory', place: 'Oratorium ad Sepulcra', title: 'A light for the dead', kind: 'codex', status: 'attested',
    latin: 'LVCERNA PEDIBVS MEIS VERBVM TVVM',
    english: '“Your word is a lamp to my feet.” The last line trails off into a list of names. A lamp beside the low wall marks the way down to their graves.',
    source: 'Psalm 118:105 in the Vulgate numbering. The book, the names and this funerary oratory above the Triggio graves are conjectural.',
  },
  {
    id: 'sanctusPetrusForum', place: 'Sanctus Petrus ad Forum', title: 'The apostle’s keys', kind: 'codex', status: 'attested',
    latin: 'ET TIBI DABO CLAVES REGNI CAELORVM',
    english: '“And I will give you the keys of the kingdom of heaven.” A small lamp burns beside the book on the stone altar. The steps behind the low stone wall descend to the graves.',
    source: 'Matthew 16:19, Vulgate phrase. Church placement uses the San Pietro delle Monache/Piazza Cardinal Pacca area; AD 700 predecessor, ad Forum identification and this compact plan are reconstruction hypotheses, not a measured excavated basilica. See MISSING-CHURCHES.md.',
  },
  {
    id: 'synagoga', place: 'Synagoga', title: 'The words on the scroll', kind: 'codex', status: 'attested', language: 'he',
    latin: 'שמע ישראל יהוה אלהינו יהוה אחד',
    english: '“Hear, O Israel: the Lord our God, the Lord is one.” The scroll lies open on its wooden rollers. The benches are worn smooth where the congregation gathers to listen.',
    source: 'Deuteronomy 6:4, Hebrew consonantal text. The small prayer room and its AD 700 placement are an authorized reconstruction, not a discovered synagogue plan; see docs/benevento/JEWISH-PRESENCE.md.',
  },
  {
    id: 'triggioBurials', place: 'Sepulcra', title: 'A name worn away', kind: 'inscription', status: 'style',
    latin: 'HIC REQVIESCIT IN PACE\nORATE PRO EO',
    english: '“Here he rests in peace. Pray for him.” The name above has worn away. A small lamp rests beside the stone; the neighbouring graves are closed with heavy slabs.',
    source: 'Invented epitaph using early Christian funerary formulas. Local inspiration: the lower Lombard necropolis described by Benevento Longobarda, Via Bosco Lucarelli. Chamber layout, date and access are reconstruction assumptions recorded in HISTORY.md.',
  },
  // ------------------------------------------------------------ monuments
  {
    id: 'arcusInscriptio', title: 'The attic of the arch', kind: 'inscription', status: 'attested', range: 30,
    latin: 'IMP · CAESARI · DIVI · NERVAE · FILIO\nNERVAE · TRAIANO · OPTIMO · AVG\nGERMANICO · DACICO · PONTIF · MAX · TRIBVNIC\nPOTEST · XVIII · IMP · VII · COS · VI · P · P\nFORTISSIMO · PRINCIPI · SENATVS · P · Q · R',
    english: 'To the Emperor Caesar Nerva Trajan, son of the deified Nerva, Best, Augustus, conqueror of the Germans and the Dacians, high priest, in the eighteenth year of his tribunician power, seven times acclaimed imperator, six times consul, father of his country, the bravest of princes: the Senate and People of Rome (AD 114). Six centuries on, the arch is the Golden Gate of a Lombard duke.',
    source: 'CIL IX 1558, the attic inscription of the Arch of Trajan, Benevento.',
  },
  {
    id: 'sesualdus', title: 'A head scratched on the pier', kind: 'graffito', status: 'paraphrase',
    latin: 'SESVALDVS',
    english: 'Someone has scratched a bearded head and a name into the marble. Old men tell why: in the siege of 663 the emperor Constans caught Sesuald, tutor of the young duke Romuald, and bade him tell the town that no help was coming. Under the walls Sesuald shouted that King Grimoald was near. The emperor had his head cut off and hurled into the town from a siege engine; Romuald kissed it, and had it buried.',
    source: 'After Paul the Deacon, Historia Langobardorum V 7-8 (late 8th c.).',
  },
  {
    id: 'sacramentum', title: 'Clamp holes', kind: 'note', status: 'style',
    latin: 'Hic marmora fuerunt.',
    english: '"There was marble here." The arch at the old forum has been stripped to its brick: the cladding went into lime and into the bishop\'s church. The arch is now a gate of the walls raised about the year 600, which leave the theatre and the baths outside.',
    source: 'Gate use and the circuit: Bertelli Buquicchio, EAM (1992); Rotili (2004).',
  },
  {
    id: 'theatrum', title: 'A name on the stage wall', kind: 'graffito', status: 'style',
    latin: 'HIC HABITAT IOHANNES CVM FILIIS · NOLI FVRARI',
    english: '"John lives here with his sons. Do not steal." Families live in the arches of Hadrian\'s theatre, outside the walls since the year 600; the reuse of the theatre for houses is certain from the archaeology.',
    source: 'Reuse: Rotili, Benevento romana e longobarda (1986). Text invented.',
  },
  {
    id: 'calcaria', title: "The lime-burner's tally", kind: 'note', status: 'style',
    latin: 'III carra marmoris · II statuae · I titulus · in calcem',
    english: '"Three cartloads of marble, two statues, one inscribed stone: for lime." The amphitheatre, abandoned, is a quarry. Its blocks are in the footings of the town walls, and what is not good for building burns in the kiln. The place will be called the Gate of the Lime-Kilns, Porta delle Calcare.',
    source: 'Spoil in the walls: Bertelli Buquicchio (1992). Toponym: Meomartini (1889).',
  },
  {
    id: 'catena', title: 'The watch roll', kind: 'note', status: 'style',
    latin: 'Vigiliae: Ratchis · Aldo · Gaido · Theodo · Ursus',
    english: 'Names of the men who keep the tower this week, Lombard and Roman mixed. The tower was raised in the 7th century to watch the theatre, the amphitheatre and the Appia coming up from the Ponte Leproso.',
    source: 'Tower: Bertelli Buquicchio (1992). Names invented.',
  },
  {
    id: 'hilarius', title: 'The altar of St Hilary', kind: 'inscription', status: 'style',
    latin: '+ IN HONOREM SCI HILARII · QVI LEGERIT ORET PRO ME PECCATORE',
    english: '"In honour of St Hilary. Whoever reads this, pray for me, a sinner." The little church with two domes in a row is new; its walls are built just like the town\'s walls of the last century.',
    source: 'Dating by masonry to the late 7th/early 8th c.: Bertelli Buquicchio (1992). Text invented.',
  },
  {
    id: 'caballus', title: 'The old horse', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: '… · EQVO · PVBLICO · … · ORDO · BENEVENTANORVM · …',
    english: 'A horse of marble, bigger than life, still walks east on its pedestal before the dukes\' gate; its rider has lost everything above the waist, and the letters on the base are worn past reading but for a few words of the town council of the Roman colony. Everyone calls the place by the horse: ad Caballum. The little church on the square is St Peter\'s "at the Horse"; later charters will name a St Benedict "at the Horse" with a hostel for travellers (742) and a St Michael "of the Horse" too.',
    source: 'Churches "ad Caballum"/"de Caballo" near the palatium: S. Benedetto ad Caballum with its xenodochium first documented Sept. 742, S. Angelo de Caballo, S. Pietro ad Caballum (Bertelli Buquicchio, Enciclopedia dell\'Arte Medievale, "Benevento", 1992; M. Rotili). Two fragments of an equestrian monument found in Piazza Piano di Corte in 1920 (Museo del Sannio). The words on the base are reconstruction.',
  },
  {
    id: 'petrusCaballi', title: 'The altar of St Peter at the Horse', kind: 'inscription', status: 'style',
    latin: '+ HIC REQVIESCVNT RELIQVIAE BEATI PETRI APOSTOLI · ORATE PRO FVNDATORE',
    english: '"Here rest relics of the blessed Peter the Apostle. Pray for the founder." A household church of the kind the Lombard families of the curtis quarter are building: one hall, one apse, two little domes in a row, like St Hilary\'s by the Golden Gate. One day it will be a house again.',
    source: 'S. Pietro ad Caballum, a hall with one apse later turned into a dwelling, with S. Ilario one of the southern prototypes of the church with domes in a row (Bertelli Buquicchio 1992). Its date is not documented; shown as standing in 700 by its type (S. Ilario: late 7th/early 8th c.). Text invented.',
  },
  {
    id: 'obeliscus', title: 'Signs of Egypt', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: '[ a falcon · a reed · the throne-sign of Isis · a seated woman · an eye · the sun · … ]',
    english: 'The same signs run down both red stones. They call Isis the Great, Lady of Beneventum, mistress of the stars. A patron, perhaps Rutilius Lupus, raised the pair for the safety and homecoming of Domitian. Look between them to see the goddess in the ruined hall.',
    source: 'Benevento obelisks, AD 88–89. Paraphrase after Erman (1893), faces II–IV. The signs are abbreviated. The placing of the pair and the surviving hall are conjectural.',
  },
  {
    id: 'apis', title: 'The bull with the sun between its horns', kind: 'note', status: 'style',
    latin: 'APIS',
    english: 'A granite bull, couchant, sunk to its belly: Apis, the living image of the god Ptah, brought here with the cult of Isis. People call it the cow and touch its nose for luck.',
    source: 'An imagined furnishing of the Iseum, distinct from the standing bull outside Porta San Lorenzo.',
  },
  {
    id: 'isisVipera', title: 'The serpent-crowned Lady', kind: 'inscription', status: 'attested', trail: 3,
    latin: 'TE TIBI · VNA QVAE ES OMNIA · DEA ISIS',
    english: '"To you, goddess Isis, who being one are all things." On the relief the goddess wears a serpent at her brow, the uraeus. Scratched below, newer: "the gold one sleeps under the dukes\' apples."',
    source: 'Formula of a dedication from Capua (CIL X 3800), standing in for the lost texts of the Iseum. The scratched line is fiction.',
  },
  {
    id: 'pontisTitulus', title: 'Three emperors on the parapet', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: 'DDD · NNN · VALENTINIANVS · VALENS · ET · GRATIANVS · PERPETVI · AVGGG …',
    english: '"Our lords Valentinian, Valens and Gratian, ever Augusti…" The rest is broken away. Three hundred years ago the emperors had this bridge of the Appia repaired; their names run along the parapet. The townsfolk call it the marble bridge.',
    source: 'Two fragments naming the three emperors (AD 367-375), from the parapet, now reused in a pier: Notizie degli Scavi 1891; Meomartini (1889). "Pontem marmoreum quod dicitur de Leprosis": charter of 1077 (Chronicon S. Sophiae). The wording after the names is reconstruction.',
  },
  {
    id: 'castellum', title: 'Three mouths for the city', kind: 'note', status: 'attested',
    latin: 'Cumque venerit ad moenia, efficiatur castellum …',
    english: '“When it reaches the walls, let a reservoir be built.” Vitruvius gives the public fountains first claim on the water. Separate pipes serve the baths and private houses. Here among the empty jars the last sound of water comes from the rain dripping through the seams.',
    source: 'Vitruvius, De architectura VIII.6.1–2. His description inspired the three pipes in this reconstruction. The actual division of Benevento’s water is unknown.',
  },
  {
    id: 'rocca', title: 'The height above Porta Summa', kind: 'note', status: 'paraphrase',
    latin: 'castrum vetus',
    english: 'Below the fire lie the vaults of a Roman reservoir. Deeper still, the Samnites banked up the hill above their graves. The Lombards raised the eastern wall and joined it to the city defences. In another lifetime the sisters of Santa Maria will live here. A fortified house will grow beside them. The papal fortress follows in 1321.',
    source: 'Excavations at the Rocca dei Rettori completed in 1998. The exact layout and date of the fortification are uncertain. The later castrum vetus is associated with Arechis II from 771. See CASTELLUM-AQUAE.md.',
  },
  {
    id: 'aquaeWatch', title: 'The third watch', kind: 'graffito', status: 'style',
    latin: 'VIGILIA III',
    english: '“Third watch.” The last stroke cuts deep into the lime. From this landing turn left and keep the town on your left. Follow the bend in the wall until you can hear the gate below your feet.',
    source: 'Imagined watch mark on the inner parapet. The route from the reservoir to Porta Summa follows the traced circuit.',
  },
  {
    id: 'sophia', title: 'Six columns in the orchard', kind: 'note', status: 'paraphrase',
    latin: 'columnae sex',
    english: 'The duke\'s men have carted six Roman columns here, granite and marble, and propped a vine on two of them. Some sixty years on, Arechis II will build on this ground the church of Holy Wisdom, Sancta Sophia, for the whole Lombard people: a star of walls round a ring of eight pillars and, at its heart, six Roman columns like these.',
    source: 'S. Sofia, founded c. 760 by Gisulf II / Arechis II (Chronicon Sanctae Sophiae); centrally planned, its inner hexagon of six reused Roman columns. The orchard and the stacked columns are reconstruction.',
  },
  {
    id: 'perticae', title: 'Why the poles', kind: 'note', status: 'attested',
    latin: 'Si quis enim aliquando Langobardorum in aliqua parte aut bello aut quolibet modo extinctus fuisset, consanguinei eius intra sepulchra sua perticam figebant, in cuius summitate columbam ex ligno factam ponebant, quae illuc versa esset, ubi illorum dilectus obisset.',
    english: '"If ever a Lombard had been killed somewhere, in war or in any other way, his kinsmen set up a pole among their tombs, with a dove made of wood on its top, turned towards the place where their loved one had died."',
    source: 'Paul the Deacon, Historia Langobardorum V 34 (of the perticae at Pavia).',
  },
  {
    id: 'nux', title: 'The stump by the Sabato', kind: 'relic', status: 'legend', trail: 1, range: 2.9,
    latin: 'Ab actione nomen loci illius … Votum imposuerunt.',
    english: '“From the deed they named the place Votum.” The riders once hung a hide on the tree to fulfil their vows. They say Barbatus buried every trace of its roots. Yet a fresh strip of hide hangs here. And what became of the golden viper? Ask an old man of the duke’s people.',
    source: 'Vita Barbati, MGH SS rer. Lang., pp. 557 and 560. The remnant and renewed offering are imagined.',
  },
  {
    id:'oxVow', title:'The two bowls', kind:'relic', status:'legend', range:2.65,
    latin:'Bos lapideus.',
    english:'“A stone ox.” Red crystals show through the dirt. The belly and the slab between the legs are one stone. The hollow where the ear broke off is polished smooth. Two clay bowls sit at its feet. The right one is heaped with barley. In the left, a few husks cling to a damp finger mark. Leo at Casa Leonis grows barley.',
    source:'Modelled after the standing bull outside Porta San Lorenzo, known as the Bue Apis. Identification, placement and offerings are uncertain.',
  },
  {
    id:'votum', title:'The open psalter', kind:'codex', status:'style', range:2.35,
    latin:'De profundis clamavi ad te, Domine. Domine, exaudi vocem meam.',
    english:'“Out of the depths I cried to you, Lord. Lord, hear my voice.” The page is dark at the lower corner. Beside the first verse, in a different hand, someone has drawn a little fish.',
    source:'Psalm 129 (130), 1–2, Latin Psalter. The book, fish and chapel furnishings are imagined.',
  },
  {
    id: 'molendinum', title: "The miller's breve", kind: 'charter', status: 'style',
    latin: 'Breve de molino in fluvio Sabbato: reddit per annum modia XL de grano.',
    english: '"Note of the mill on the river Sabato: it renders forty measures of grain a year." Mills and baths on the rivers by the roads are in the charters of Benevento from the early 8th century.',
    source: 'Cf. the gift to S. Sofia a Ponticello under Romuald II (Bertelli Buquicchio 1992). Text invented.',
  },
  {
    id: 'genius', title: 'An old dedication', kind: 'inscription', status: 'style', range: 4,
    latin: 'GENIO · COLONIAE · BENEVENTANAE · SACRVM',
    english: '"Sacred to the Genius of the colony of Beneventum." The base has lost its statue; market women set their baskets on it.',
    source: 'Illustrative, on the pattern of Roman dedications.',
  },
  {
    id: 'cisterna', title: 'The serpent hollow', kind: 'note', status: 'legend', trail: 4,
    latin: 'Hic latuit.',
    english: '"Here it was hidden." In the plaster of the niche there is the print of a coiled snake, a hand long, and nothing in it. Romuald\'s wife Theuderada was a Christian; while the duke was away she gave the golden viper to the bishop. What did Barbatus make of it? Look at his altar.',
    source: 'Legend after the Vita Barbati. The cistern and its fortified court on the future S. Sofia site are imagined. The Roman waterworks by Porta Summa are a separate site.',
  },
  {
    id: 'calix', title: 'The chalice of Barbatus', kind: 'relic', status: 'legend', trail: 5,
    latin: 'De vipera aurea calicem et patenam fecit.',
    english: '"Of the golden viper he made a chalice and a paten." The cup on the altar is plain gold, heavy, and a little crooked. The trail ends here: an idol turned into the vessel of the mass, the old faith of the Lombards melted down as their dukes became Catholic.',
    source: 'Vita Barbati (9th c.): legend. The first cathedral of S. Maria was consecrated on 15 December 600.',
  },
  // ------------------------------------------------------------ houses
  {
    id: 'domusAudoini', place: 'Domus Audoini', title: 'An old soldier\'s keepsake', kind: 'note', status: 'style', trail: 2,
    latin: 'Viperam auream adoravimus. Nunc dormit ubi domina Aegyptiorum in luto iacet.',
    english: '"We worshipped the golden viper. Now it sleeps where the Lady of the Egyptians lies in the mud." Scratched on a board under the bed of Audoin, who rode with Romuald against the emperor.',
    source: 'Fiction built on the Vita Barbati.',
  },
  {
    id: 'fabricaAurea', place: 'Fabrica', title: 'Marks on the forge', kind: 'graffito', status: 'style',
    latin: 'GAIDVALD FECIT',
    english: '"Gaidwald made (this)." A smith\'s name over tallies of spearheads and horseshoes for the duke\'s men.',
    source: 'Invented.',
  },
  {
    id: 'hospitiumSummae', place: 'Hospitium', title: 'Verses on the inn wall', kind: 'graffito', status: 'attested',
    latin: 'TENDIMVS HINC RECTA BENEVENTVM VBI SEDVLVS HOSPES\nPAENE MACROS ARSIT DVM TVRDOS VERSAT IN IGNI',
    english: '"From there we go straight to Beneventum, where our busy host nearly burned down (his house) while turning lean thrushes over the fire." Some lettered guest has written Horace on the wall of the inn, seven hundred years on.',
    source: 'Horace, Satires I 5, 71-72.',
  },
  {
    id: 'domusNotarii', place: 'Domus Notarii', title: 'A deed of sale', kind: 'charter', status: 'style',
    latin: 'In nomine Domini. Temporibus domni nostri Gisulfi summi ducis gentis Langobardorum, anno ducatus eius duodecimo, mense Martio, indictione tertiadecima. Ego Ursus filius quondam Iohanni vindedi tibi Lupo casam meam solariatam infra civitatem Beneventanam ...',
    english: '"In the name of the Lord. In the time of our lord Gisulf, highest duke of the people of the Lombards, in the twelfth year of his dukedom, in March, in the thirteenth indiction. I, Ursus, son of the late John, have sold to you, Lupus, my house with an upper storey within the city of Benevento ..."',
    source: 'In the formulas of Beneventan charters; Gisulf I ruled 689-706.',
  },
  {
    id: 'horreumCurtis', place: 'Horreum', title: 'The tally sticks', kind: 'note', status: 'style',
    latin: 'De curte Ducis: modia CCC frumenti, C ordei, LX fabae.',
    english: '"For the duke\'s court: three hundred measures of wheat, a hundred of barley, sixty of beans." Notched sticks hang by the door, one for each farm that owes.',
    source: 'Invented.',
  },
  {
    id: 'aurifices', place: 'Aurifices', title: 'A gold coin of Benevento', kind: 'label', status: 'paraphrase',
    latin: 'D N IVSTINIANVS P P AVG',
    english: 'On the bench, a small gold tremissis struck in Benevento: it copies the coin of the emperor in Constantinople, name and all, but it is the duke\'s gold. Beside it, a cross of gold foil for a grave, stamped with interlace.',
    source: 'Beneventan imitative gold coinage of the later 7th-8th c.; gold-foil crosses from Lombard graves. Details of this piece illustrative.',
  },
  {
    id: 'figulina', place: 'Figulina', title: 'A brick with a stamp', kind: 'inscription', status: 'style',
    latin: 'EX · FIGLINIS · CAESARIS · N',
    english: '"From the brickworks of our Caesar." Old bricks are dug from the ruins and used again; the potter keeps the best-stamped one on a shelf.',
    source: 'Roman brick stamps; this one illustrative.',
  },
  {
    id: 'textrinum', place: 'Textrinum', title: 'A spindle whorl', kind: 'label', status: 'style',
    latin: 'GISA',
    english: 'A woman\'s name cut in a bone spindle whorl: Gisa. Wool and linen are spun and woven in nearly every house; the loom stands by the light of the door.',
    source: 'Invented.',
  },
  {
    id: 'domusGraeca', place: 'Domus Graeca', title: 'A small icon', kind: 'inscription', status: 'attested', greek: true,
    latin: 'ΚΥΡΙΕ ΒΟΗΘΕΙ ΤΩ ΔΟΥΛΩ ΣΟΥ',
    english: '"Lord, help your servant." A painted wooden panel of the Mother of God, from the East. A Greek merchant on the road to Apulia keeps a room here.',
    source: 'Standard Byzantine invocation. Eastern communities in Benevento are attested only later (churches "de Grecis").',
  },
  {
    id: 'cellaVinaria', place: 'Cella Vinaria', title: 'Chalk on the trapdoor', kind: 'graffito', status: 'style',
    latin: 'SVB POMIS DVCIS AQVA ANTIQVA',
    english: '"Under the duke\'s apple trees, old water." The cellar runs into a Roman drain. Someone has marked where it leads.',
    source: 'Fiction.',
  },
  {
    id: 'medicus', place: 'Medicus', title: 'A page of Isidore', kind: 'codex', status: 'attested',
    latin: 'Medicina est quae corporis vel tuetur vel restaurat salutem: cuius materia versatur in morbis et vulneribus.',
    english: '"Medicine is what protects or restores the health of the body; its matter is diseases and wounds." The physician\'s few leaves of the Etymologies, copied in Italy.',
    source: 'Isidore of Seville, Etymologiae IV 1, 1 (c. 630).',
  },
  {
    id: 'pistrinum', place: 'Pistrinum', title: 'The baker\'s marks', kind: 'note', status: 'style',
    latin: 'XII panes pro ecclesia · VI pro pauperibus',
    english: '"Twelve loaves for the church, six for the poor."',
    source: 'Invented.',
  },
  {
    id: 'oratoriumDomus', place: 'Oratorium', title: 'A relic label', kind: 'relic', status: 'style',
    latin: '+ DE PVLVERE SEPVLCRI SCI BARBATI EPISCOPI',
    english: '"Of the dust of the tomb of St Barbatus, bishop." Barbatus died in 682; his household-saint\'s cult is just beginning.',
    source: 'Barbatus, bishop 663-682. Label invented.',
  },
  {
    id: 'domusSculdahis', place: 'Domus Sculdahis', title: 'A law of King Rothari', kind: 'codex', status: 'attested',
    latin: 'Nullus praesumat haldiam alienam aut ancillam quasi strigam, quae dicitur masca, occidere; quod christianis mentibus nullatenus est credendum, nec possibilem est, ut mulier hominem vivum intrinsecus possit comedere.',
    english: '"Let no one presume to kill another man\'s half-free woman or slave woman as a witch, which is called masca: for it is in no way to be believed by Christian minds, nor is it possible, that a woman can eat a living man from within." The local judge keeps the Edict of 643.',
    source: 'Edictum Rothari 376 (643).',
  },
  {
    id: 'domusVidua', place: 'Domus Viduae', title: 'A psalm line', kind: 'codex', status: 'attested',
    latin: 'Dominus custodit advenas, pupillum et viduam suscipiet.',
    english: '"The Lord keeps the strangers; he will uphold the fatherless and the widow." Written on a scrap and pinned over the door.',
    source: 'Psalm 145 (146), 9, Vulgate (Gallican psalter).',
  },
  {
    id: 'domusFabri', place: 'Domus Fabri', title: 'A pilgrim\'s scratch', kind: 'graffito', status: 'style',
    latin: '+ EGO LEO FUI AD SCM MICHAELEM',
    english: '"I, Leo, was at St Michael\'s." The joiner has been to the cave of the archangel on Monte Gargano, the great shrine of the Lombards of Benevento.',
    source: 'Lombard pilgrims\' graffiti at Monte Sant\'Angelo are real; this one is invented.',
  },
];

export const LORE: Record<string, Lore> = Object.fromEntries(L.map((l) => [l.id, l]));
/** Lore id for an explorable house (by its id). */
export const explorableLore = (id: string) => id;
export const VIPER_TRAIL = L.filter((l) => l.trail).sort((a, b) => a.trail! - b.trail!).map((l) => l.id);
