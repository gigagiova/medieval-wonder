// Things to read in Benevento, AD 700. Each says where it comes from:
// 'attested' = a real text, quoted; 'paraphrase' = a real source retold;
// 'style' = invented, in the formulas of the period; 'legend' = later
// tradition shown as tradition. The trail of the golden viper (VIPER_TRAIL)
// links five of them across the town. See docs/benevento/SECRETS.md.

export type LoreStatus = 'attested' | 'paraphrase' | 'style' | 'legend';
export interface Lore {
  id: string;
  /** Italian title for the reading prompt and the map. */
  title: string;
  /** The place it belongs to (for explorable houses). */
  place?: string;
  kind: 'inscription' | 'codex' | 'scroll' | 'graffito' | 'charter' | 'label' | 'note' | 'relic';
  latin: string;
  greek?: boolean;
  /** Language of the original text; provenance stays in development metadata. */
  language?: 'la' | 'el' | 'he';
  italian: string;
  source: string;
  status: LoreStatus;
  /** Readable from far off (monumental inscriptions), in metres. */
  range?: number;
  /** Part of the trail of the golden viper (step 1..5). */
  trail?: number;
}

const L: Lore[] = [
  {
    id:'clayTwins', title: 'I vasi inseparabili', place:'Cellarulo', kind:'relic', status:'style', range:3.1,
    latin:'Duae ollae, unum corpus.',
    italian: '«Due pentole, un solo corpo». Nel punto in cui le spalle dei vasi si toccano, una bolla d’argilla vetrificata li ha saldati insieme. Il vasaio non li ha mai venduti. Dall’altra parte del sentiero, accanto al focolare, qualcuno ha conservato un oggetto di terracotta molto più piccolo.',
    source:'Modern Latin caption. Kilns and workshop rooms at Cellarulo in Giampaola and Simon (1994). The failed firing and find spot are imagined.',
  },
  {
    id:'spindleStone', title: 'Un filo tra le ceneri', place:'Cellarulo', kind:'relic', status:'style', range:2.65,
    latin:'Quis hic filum duxit?',
    italian: '«Chi ha filato qui?» Questa fuseruola d’argilla teneva in rotazione il fuso. Del legno non resta più nulla. Un viandante l’ha messa ad asciugare su una pietra accanto al fuoco. Segui il sentiero verso il ponte e guarda i grandi blocchi chiari alla tua sinistra.',
    source:'Modern Latin caption. A conjectural object of domestic work, without a date or ethnic attribution.',
  },
  {
    id:'gateStone', title: 'Di chi erano le mura?', place:'Cellarulo', kind:'relic', status:'style', range:3.5,
    latin:'Saxa manent. Nomina perierunt.',
    italian: '«Le pietre restano. I nomi sono andati perduti». Grandi blocchi di calcare cingono un vano vuoto. Li posarono i Sanniti o qualcuno riutilizzò le loro pietre secoli dopo? Dentro la torre, sul ripiano basso accanto al fuoco, luccica qualcosa di verde.',
    source:'Modern Latin caption. A reported gate and tower at Cellarulo informed this conjecture. The limestone and Samnite connection are unverified.',
  },
  {
    id:'malies', title: 'Il toro dal volto umano', place:'Cellarulo', kind:'relic', status:'paraphrase', range:2.55,
    latin:'MALIES',
    italian: 'Una piccola moneta di bronzo, verde lungo il bordo. Sul corpo di un toro spicca un volto umano. Forse queste lettere conservano il nome del luogo prima che i Romani lo chiamassero Beneventum. Una moneta passa di mano in mano. Quanta strada avrà fatto questa?',
    source:'Normalised legend. Early bronze type associated with Maleventum, Giampaola and Simon (1994). The illustration is an interpretation and the discovery here is fictional.',
  },
  {
    id: 'porticusOil', place:'Porticus Romanae', title: 'Le ultime gocce d’olio',
    kind:'relic', status:'attested', range:3.1,
    latin:'Date nobis de oleo vestro, quia lampades nostrae exstinguuntur.',
    italian: '«Dateci un po’ del vostro olio, perché le nostre lampade si spengono». Nella parabola, cinque vergini hanno dimenticato di portare l’olio. Qui, in fondo alla galleria, qualcuno se n’è ricordato. Su un vecchio ripiano di mattoni arde una lucerna di terracotta accanto a una brocca.',
    source:'Matthew 25:8, Vulgate. The ledge was described by Meomartini. The light, vessels and allusion to the parable are imagined.',
  },
  {
    id: 'horusFalcon',
    place: 'Iseum',
    kind: 'relic',
    status: 'paraphrase',
    range: 3.1,
    title: 'Il falco di pietra',
    latin: 'HORVS · ISIDIS FILIVS',
    italian: '«Horus, figlio di Iside». Vedi il lungo segno sotto l’occhio? Uno scultore egizio ha inciso nella pietra la striscia scura che si vede sul muso del falco. Quando Domiziano fece costruire qui il santuario, la statua aveva già diversi secoli.',
    source:
      'H. W. Müller, Il culto di Iside nell’antica Benevento (1971), nos. 253–254, pp. 47–48. A modern Latin caption. The lamp, location and damage are conjectural.',
  },

  {
    id: 'forumTabula',
    place: 'Forum',
    title: 'Sei lettere per parte',
    kind: 'inscription',
    status: 'attested',
    range: 2.85,
    latin: 'VENARI · LAVARI\nLVDERE · RIDERE\nOCC EST · VIVERE',
    italian: '«Cacciare, fare il bagno, giocare, ridere. Questa è vita!» Conta le lettere ai lati di ciascun fiore. Sono sempre sei. Servono anche da caselle per un gioco romano. La stessa battuta si legge nel foro di Timgad, in Africa. Immagina che un giocatore l’abbia copiata qui.',
    source:
      'Thamugadi, CIL VIII 17938 = ILS 8626f. The Oxford Handbook of Roman Epigraphy, p. 505. Rome, Ostia, Pompeii: Movement and Space, p. 315. Staging in Benevento is conjectural.',
  },

  {
    id: 'radichis', place: 'Sepulcrum Radichis', title: 'Il figlio del gastaldo', kind: 'inscription',
    status: 'paraphrase', range: 2.85,
    latin: 'RADICHIS',
    italian: 'Radichis, figlio di Ansfret. Suo padre era gastaldo, un uomo che amministrava le terre per conto del duca. Lo hanno sepolto tra i ruderi di fronte alle terme.',
    source: 'L. Tomay (2009), p. 135 and fig. 17. The name and kinship are reported. This stone, lettering and precise grave are imagined.',
  },

  {
    id: 'bathOctopus',
    place: 'Thermae',
    title: 'Il ladro dalle otto braccia',
    kind: 'relic',
    status: 'attested',
    range: 3.65,
    latin: 'Saepes erant obiectae, sed has transcendebat per arborem.',
    italian: '«Avevano eretto steccati, ma li scavalcava arrampicandosi su un albero». Il polpo del mosaico ha un parente celebre. Plinio racconta che a Carteia, in Spagna, un polpo usciva dal mare per saccheggiare le vasche del pesce sotto sale. Per acciuffarlo i guardiani dovettero ricorrere ai cani.',
    source:
      'Pliny, Natural History IX.92. The quotation belongs to the book. The mosaic is an imagined Campanian marine panel.',
  },

  {
    id: 'sanctusModestus', place: 'Sanctus Modestus', title: 'Una preghiera nel Triggio', kind: 'codex', status: 'attested',
    latin: 'DOMINE DILEXI DECOREM DOMVS TVAE',
    italian: '«Signore, ho amato la bellezza della tua casa». Un monaco scandisce il versetto. Dall’altra parte del chiostro un confratello muove le labbra sulle stesse parole mentre la penna scorre sulla pergamena rigata.',
    source: 'Psalm 25:8 in the Vulgate numbering. The psalm is attested. The monks at work are an imagined scene. The old Triggio complex appears in 774, with a male community recorded by 852. The AD 700 setting follows the disputed earlier foundation tradition. See SAN-MODESTO.md.',
  },
  {
    id:'paccaBurials',place:'Sepulcra Sancti Petri',title: 'Sotto le antiche mura',kind:'inscription',status:'style',
    latin:'IN PACE REQVIESCAT',
    italian: '«Riposi in pace». Lastre di pietra chiudono le tombe sotto la vecchia muratura. Accanto allo stretto passaggio arde una lucerna.',
    source:'Invented early Christian formula. Piazza Cardinal Pacca excavations reported urban tombs in May2023; their AD700 use, this reused chamber and access are authorized reconstruction, not a surveyed excavated plan. See docs/benevento/PIAZZA-PACCA.md.',
  },
  {
    id: 'triggioOratory', place: 'Oratorium ad Sepulcra', title: 'Una luce per i morti', kind: 'codex', status: 'attested',
    latin: 'LVCERNA PEDIBVS MEIS VERBVM TVVM',
    italian: '«Lampada per i miei passi è la tua parola». L’ultima riga si perde in un elenco di nomi. Una lucerna accanto al muretto indica la via che scende alle loro tombe.',
    source: 'Psalm 118:105 in the Vulgate numbering. The book, the names and this funerary oratory above the Triggio graves are conjectural.',
  },
  {
    id: 'dormitoriumPetri', place: 'Dormitorium Sancti Petri', title: 'Fino al mattino', kind: 'codex', status: 'attested',
    latin: 'CANDELA IVGITER IN EADEM CELLA ARDEAT VSQVE MANE',
    italian: '«Nella stessa stanza arda sempre un lume fino al mattino». La Regola di san Benedetto è aperta al capitolo sul sonno. I letti delle più giovani sono intercalati a quelli delle anziane.',
    source: 'Regula Benedicti 22. A lamp through the night and the mixing of ages are prescribed. The room, beds and local copy are conjectural.',
  },
  {
    id: 'sanctusPetrusForum', place: 'Sanctus Petrus ad Forum', title: 'Le chiavi dell’apostolo', kind: 'codex', status: 'attested',
    latin: 'ET TIBI DABO CLAVES REGNI CAELORVM',
    italian: '«A te darò le chiavi del regno dei cieli». Le benedettine di San Pietro cantano i salmi a cori alterni. Dal sagrato, sulla via dei sepolcri, si passa davanti alla porta del dormitorio.',
    source: 'Matthew 16:19, Vulgate phrase. Church placement uses the San Pietro delle Monache/Piazza Cardinal Pacca area; AD 700 predecessor, ad Forum identification and the form of the converted bath hall are reconstruction hypotheses, not a measured excavated basilica. See MISSING-CHURCHES.md.',
  },
  {
    id: 'synagogaWax', title: 'Il nome sotto la fascia', kind: 'note', status: 'style', range: 1.95,
    latin: 'ΘΕΚΛΑ · THECLA',
    italian: 'Due alfabeti, lo stesso nome. Sotto la fascia tinta di rosso, la bambina ha rifatto tre volte la prima lettera greca. L’ultima è incisa tanto a fondo che si sente il legno sotto la cera.',
    source: 'Fictional exercise. Thecla is the weaver named in the Forum conversations. See JEWISH-PRESENCE.md and HISTORY.md.',
  },
  {
    id: 'synagogaLetter', title: 'La prima panca di Benevento', kind: 'note', status: 'style', range: 1.95,
    latin: 'Iosef fratri suo salutem.\nCum Venusia Beneventum venimus, sabbato apud matrem legebamus. Unum subsellium erat. Qui postremus veniebat, suum ferebat. Nunc pueri nostri filios suos hic legere docent.',
    italian: '«Iosef saluta suo fratello. Quando da Venosa arrivammo a Benevento, il sabato leggevamo a casa di nostra madre. C’era una panca sola. Chi arrivava per ultimo si portava la sua. Ora i nostri figli insegnano qui a leggere ai loro bambini.»',
    source: 'Invented family letter, inspired by the Jewish inscriptions of Venosa. No migration or date of foundation is attested here. See JEWISH-PRESENCE.md.',
  },
  {
    id: 'synagoga', place: 'Synagoga', title: 'Le parole sulla pergamena', kind: 'scroll', status: 'attested', language: 'he',
    latin: 'שמע ישראל יהוה אלהינו יהוה אחד',
    italian: '«Ascolta, Israele: il Signore è il nostro Dio, il Signore è uno solo.» La pergamena è distesa fra due rulli di legno. L’uso ha levigato le panche dove la comunità si raccoglie per ascoltare.',
    source: 'Deuteronomy 6:4, Hebrew consonantal text. The small prayer room and its AD 700 placement are an authorized reconstruction, not a discovered synagogue plan; see docs/benevento/JEWISH-PRESENCE.md.',
  },
  {
    id: 'triggioBurials', place: 'Sepulcra', title: 'Un nome cancellato', kind: 'inscription', status: 'style',
    latin: 'HIC REQVIESCIT IN PACE\nORATE PRO EO',
    italian: '«Qui riposa in pace. Pregate per lui». Il tempo ha cancellato il nome inciso più in alto. Accanto alla pietra posa una lucerna. Pesanti lastre chiudono le tombe vicine.',
    source: 'Invented epitaph using early Christian funerary formulas. Local inspiration: the lower Lombard necropolis described by Benevento Longobarda, Via Bosco Lucarelli. Chamber layout, date and access are reconstruction assumptions recorded in HISTORY.md.',
  },
  // ------------------------------------------------------------ monuments
  {
    id: 'arcusInscriptio', title: 'L’attico dell’arco', kind: 'inscription', status: 'attested', range: 30,
    latin: 'IMP · CAESARI · DIVI · NERVAE · FILIO\nNERVAE · TRAIANO · OPTIMO · AVG\nGERMANICO · DACICO · PONTIF · MAX · TRIBVNIC\nPOTEST · XVIII · IMP · VII · COS · VI · P · P\nFORTISSIMO · PRINCIPI · SENATVS · P · Q · R',
    italian: '«All’imperatore Cesare Nerva Traiano Ottimo Augusto, figlio del divo Nerva, Germanico, Dacico, pontefice massimo, investito per la diciottesima volta della potestà tribunizia, acclamato imperatore sette volte, console sei volte, padre della patria, valorosissimo principe. Il Senato e il popolo romano». È il 114 d.C. Sei secoli dopo, l’arco è la Porta Aurea di un duca longobardo.',
    source: 'CIL IX 1558, the attic inscription of the Arch of Trajan, Benevento.',
  },
  {
    id: 'sesualdus', title: 'Una testa graffita sul pilone', kind: 'graffito', status: 'paraphrase',
    latin: 'SESVALDVS',
    italian: 'Qualcuno ha inciso nel marmo una testa barbuta e un nome. Gli anziani ne raccontano il motivo. Durante l’assedio del 663 l’imperatore Costante catturò Sesualdo, precettore del giovane duca Romualdo, e gli ordinò di annunciare alla città che nessun aiuto sarebbe giunto. Sotto le mura Sesualdo gridò che re Grimoaldo era vicino. L’imperatore lo fece decapitare e fece scagliare la sua testa in città. Romualdo la baciò e la fece seppellire.',
    source: 'After Paul the Deacon, Historia Langobardorum V 7-8 (late 8th c.).',
  },
  {
    id: 'sacramentum', title: 'Fori delle grappe', kind: 'note', status: 'style',
    latin: 'Hic marmora fuerunt.',
    italian: '«Qui c’erano i marmi». Il rivestimento dell’arco presso il foro antico è finito nelle fornaci da calce e nella chiesa del vescovo. Restano i mattoni. L’arco è ora una porta delle mura erette intorno al 600, che lasciano fuori il teatro e le terme.',
    source: 'Gate use and the circuit: Bertelli Buquicchio, EAM (1992); Rotili (2004).',
  },
  {
    id: 'theatrum', title: 'Un nome sul muro della scena', kind: 'graffito', status: 'style',
    latin: 'HIC HABITAT IOHANNES CVM FILIIS · NOLI FVRARI',
    italian: '«Qui abita Giovanni con i figli. Non rubare». Sotto le arcate del teatro di Adriano abitano intere famiglie. Dal 600 circa il teatro è fuori dalle mura. Gli scavi hanno riportato alla luce le tracce delle abitazioni.',
    source: 'Reuse: Rotili, Benevento romana e longobarda (1986). Text invented.',
  },
  {
    id: 'calcaria', title: 'I conti della fornace', kind: 'note', status: 'style',
    latin: 'III carra marmoris · II statuae · I titulus · in calcem',
    italian: '«Tre carri di marmo, due statue, una lapide. Tutto da ridurre in calce». L’anfiteatro abbandonato è diventato una cava. I blocchi sono finiti nelle fondamenta delle mura. Quel che non serve a costruire brucia nella fornace. Da queste fornaci prenderà nome la Porta delle Calcare.',
    source: 'Spoil in the walls: Bertelli Buquicchio (1992). Toponym: Meomartini (1889).',
  },
  {
    id: 'catena', title: 'I turni di guardia', kind: 'note', status: 'style',
    latin: 'Vigiliae: Ratchis · Aldo · Gaido · Theodo · Ursus',
    italian: 'Sono i nomi degli uomini di guardia alla torre questa settimana. Longobardi e Romani fanno i turni insieme. La torre fu eretta nel VII secolo per sorvegliare il teatro, l’anfiteatro e la via Appia che sale dal Ponte Leproso.',
    source: 'Tower: Bertelli Buquicchio (1992). Names invented.',
  },
  {
    id: 'hilarius', title: 'L’altare di Sant’Ilario', kind: 'inscription', status: 'style',
    latin: '+ IN HONOREM SCI HILARII · QVI LEGERIT ORET PRO ME PECCATORE',
    italian: '«In onore di sant’Ilario. Chi legge preghi per me, peccatore». La chiesetta con le due cupole in fila è nuova. I muratori hanno posato le pietre come si faceva un secolo fa per le mura della città.',
    source: 'Dating by masonry to the late 7th/early 8th c.: Bertelli Buquicchio (1992). Text invented.',
  },
  {
    id: 'caballus', title: 'Il vecchio cavallo', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: '… · EQVO · PVBLICO · … · ORDO · BENEVENTANORVM · …',
    italian: 'Davanti alla porta dei duchi, un cavallo di marmo più grande del vero muove ancora il passo verso oriente. Del cavaliere resta solo la parte inferiore. Sulla base si leggono appena poche parole del consiglio della colonia romana. Tutti chiamano la piazza ad Caballum. Qui sorge San Pietro al Cavallo. Più tardi le carte ricorderanno anche San Benedetto al Cavallo, con un ospizio per i viandanti, e San Michele del Cavallo.',
    source: 'Churches "ad Caballum"/"de Caballo" near the palatium: S. Benedetto ad Caballum with its xenodochium first documented Sept. 742, S. Angelo de Caballo, S. Pietro ad Caballum (Bertelli Buquicchio, Enciclopedia dell\'Arte Medievale, "Benevento", 1992; M. Rotili). Two fragments of an equestrian monument found in Piazza Piano di Corte in 1920 (Museo del Sannio). The words on the base are reconstruction.',
  },
  {
    id: 'petrusCaballi', title: 'L’altare di San Pietro al Cavallo', kind: 'inscription', status: 'style',
    latin: '+ HIC REQVIESCVNT RELIQVIAE BEATI PETRI APOSTOLI · ORATE PRO FVNDATORE',
    italian: '«Qui riposano le reliquie del beato Pietro apostolo. Pregate per il fondatore». Le famiglie longobarde della corte costruiscono chiese di famiglia come questa, con un’aula, un’abside e due cupolette in fila, come a Sant’Ilario presso Porta Aurea. Un giorno tornerà a essere una casa.',
    source: 'S. Pietro ad Caballum, a hall with one apse later turned into a dwelling, with S. Ilario one of the southern prototypes of the church with domes in a row (Bertelli Buquicchio 1992). Its date is not documented; shown as standing in 700 by its type (S. Ilario: late 7th/early 8th c.). Text invented.',
  },
  {
    id: 'obeliscus', title: 'Segni d’Egitto', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: '[ falco · calamus · solium Isidis · mulier sedens · oculus · sol · … ]',
    italian: 'Gli stessi segni scendono lungo entrambe le pietre rosse. Invocano Iside la Grande, signora di Benevento e sovrana delle stelle. Forse fu Rutilio Lupo a far erigere i due obelischi per la salvezza e il ritorno di Domiziano. Guarda tra le due pietre. Nella sala in rovina si scorge la dea.',
    source: 'Benevento obelisks, AD 88–89. Paraphrase after Erman (1893), faces II–IV. The signs are abbreviated. The placing of the pair and the surviving hall are conjectural.',
  },
  {
    id: 'apis', title: 'Il toro con il sole tra le corna', kind: 'note', status: 'style',
    latin: 'APIS',
    italian: 'Un toro di granito accovacciato, interrato fino al ventre. È Api, immagine vivente del dio Ptah, giunto qui con il culto di Iside. La gente lo chiama la vacca e gli tocca il muso per buon augurio.',
    source: 'An imagined furnishing of the Iseum, distinct from the standing bull outside Porta San Lorenzo.',
  },
  {
    id: 'isisVipera', title: 'La dea col serpente', kind: 'inscription', status: 'attested', trail: 3,
    latin: 'TE TIBI · VNA QVAE ES OMNIA · DEA ISIS',
    italian: '«A te, dea Iside, che sei una e sei tutte le cose». Sul rilievo la dea porta sulla fronte un serpente, l’ureo. Più in basso una mano recente ha graffito queste parole. «Quella d’oro dorme sotto i meli dei duchi».',
    source: 'Formula of a dedication from Capua (CIL X 3800), standing in for the lost texts of the Iseum. The scratched line is fiction.',
  },
  {
    id: 'pontisTitulus', title: 'Tre imperatori sul parapetto', kind: 'inscription', status: 'paraphrase', range: 6,
    latin: 'DDD · NNN · VALENTINIANVS · VALENS · ET · GRATIANVS · PERPETVI · AVGGG …',
    italian: '«I nostri signori Valentiniano, Valente e Graziano, perpetui Augusti…» Il resto si è spezzato. Trecento anni fa gli imperatori fecero riparare questo ponte della via Appia. I loro nomi corrono lungo il parapetto. In città lo chiamano il ponte di marmo.',
    source: 'Two fragments naming the three emperors (AD 367-375), from the parapet, now reused in a pier: Notizie degli Scavi 1891; Meomartini (1889). "Pontem marmoreum quod dicitur de Leprosis": charter of 1077 (Chronicon S. Sophiae). The wording after the names is reconstruction.',
  },
  {
    id: 'castellum', title: 'Tre bocche per la città', kind: 'note', status: 'attested',
    latin: 'Cumque venerit ad moenia, efficiatur castellum …',
    italian: '«Quando l’acqua giunge alle mura, si costruisca un serbatoio». Vitruvio riserva l’acqua anzitutto alle fontane pubbliche. Condotte separate servono le terme e le case private. Qui, fra le giare vuote, si sente soltanto la pioggia che filtra dalle giunture.',
    source: 'Vitruvius, De architectura VIII.6.1–2. His description inspired the three pipes in this reconstruction. The actual division of Benevento’s water is unknown.',
  },
  {
    id: 'rocca', title: 'L’altura sopra Porta Somma', kind: 'note', status: 'paraphrase',
    latin: 'castrum vetus',
    italian: 'Sotto il fuoco si aprono le volte di una cisterna romana. Più in basso ancora, i Sanniti innalzarono un terrapieno sopra le loro tombe. I Longobardi alzarono il muro orientale e lo unirono alle difese della città. Un giorno qui abiteranno le monache di Santa Maria. Accanto sorgerà una casa fortificata e nel 1321 la rocca pontificia.',
    source: 'Excavations at the Rocca dei Rettori completed in 1998. The exact layout and date of the fortification are uncertain. The later castrum vetus is associated with Arechis II from 771. See CASTELLUM-AQUAE.md.',
  },
  {
    id: 'aquaeWatch', title: 'Il terzo turno di guardia', kind: 'graffito', status: 'style',
    latin: 'VIGILIA III',
    italian: '«Terza vigilia». L’ultimo tratto affonda nella calce. Da questo ripiano svolta a sinistra e tieni la città alla tua sinistra. Segui la curva delle mura finché non sentirai sotto i piedi i rumori della porta.',
    source: 'Imagined watch mark on the inner parapet. The route from the reservoir to Porta Summa follows the traced circuit.',
  },
  {
    id: 'sophia', title: 'Sei colonne nel frutteto', kind: 'note', status: 'paraphrase',
    latin: 'columnae sex',
    italian: 'Gli uomini del duca hanno trasportato qui sei colonne romane di granito e marmo. Due sostengono una vite. Fra una sessantina d’anni Arechi II costruirà su questo terreno Santa Sofia per il popolo longobardo. Le mura disegneranno una stella intorno a un anello di otto pilastri e a sei colonne romane come queste.',
    source: 'S. Sofia, founded c. 760 by Gisulf II / Arechis II (Chronicon Sanctae Sophiae); centrally planned, its inner hexagon of six reused Roman columns. The orchard and the stacked columns are reconstruction.',
  },
  {
    id: 'perticae', title: 'A che servono le pertiche?', kind: 'note', status: 'attested',
    latin: 'Si quis enim aliquando Langobardorum in aliqua parte aut bello aut quolibet modo extinctus fuisset, consanguinei eius intra sepulchra sua perticam figebant, in cuius summitate columbam ex ligno factam ponebant, quae illuc versa esset, ubi illorum dilectus obisset.',
    italian: '«Quando un Longobardo moriva lontano, in guerra o in altro modo, i parenti piantavano fra le loro tombe una pertica. In cima vi ponevano una colomba di legno rivolta verso il luogo dove il loro caro era morto».',
    source: 'Paul the Deacon, Historia Langobardorum V 34 (of the perticae at Pavia).',
  },
  {
    id: 'nux', title: 'Il ceppo sul Sabato', kind: 'relic', status: 'legend', trail: 1, range: 2.9,
    latin: 'Ab actione nomen loci illius … Votum imposuerunt.',
    italian: '«Dal gesto chiamarono quel luogo Votum». Un tempo i cavalieri appendevano una pelle all’albero per sciogliere un voto. Dicono che Barbato seppellì ogni traccia delle radici. Eppure qui pende una striscia di pelle fresca. E la vipera d’oro? Chiedi a un anziano del seguito ducale.',
    source: 'Vita Barbati, MGH SS rer. Lang., pp. 557 and 560. The remnant and renewed offering are imagined.',
  },
  {
    id:'votum', title: 'Il Salterio aperto', kind:'codex', status:'style', range:2.35,
    latin:'De profundis clamavi ad te, Domine. Domine, exaudi vocem meam.',
    italian: '«Dal profondo a te grido, o Signore. Signore, ascolta la mia voce». La pagina è scura nell’angolo inferiore. Accanto al primo versetto un’altra mano ha tracciato un pesciolino.',
    source:'Psalm 129 (130), 1–2, Latin Psalter. The book, fish and chapel furnishings are imagined.',
  },
  {
    id: 'molendinum', title: 'Il breve del mugnaio', kind: 'charter', status: 'style',
    latin: 'Breve de molino in fluvio Sabbato: reddit per annum modia XL de grano.',
    italian: '«Memoria del mulino sul fiume Sabato. Rende ogni anno quaranta moggi di grano». Fin dai primi anni dell’VIII secolo le carte beneventane menzionano mulini e bagni lungo i fiumi, in prossimità delle strade.',
    source: 'Cf. the gift to S. Sofia a Ponticello under Romuald II (Bertelli Buquicchio 1992). Text invented.',
  },
  {
    id: 'genius', title: 'Un’antica dedica', kind: 'inscription', status: 'style', range: 4,
    latin: 'GENIO · COLONIAE · BENEVENTANAE · SACRVM',
    italian: '«Sacro al Genio della colonia di Benevento». La statua è scomparsa. Sul basamento le donne del mercato posano le ceste.',
    source: 'Illustrative, on the pattern of Roman dedications.',
  },
  {
    id: 'cisterna', title: 'L’impronta del serpente', kind: 'note', status: 'legend', trail: 4,
    latin: 'Hic latuit.',
    italian: '«Qui era nascosta». Nell’intonaco della nicchia resta l’impronta vuota di un serpente attorcigliato, lungo una spanna. Teoderada, moglie di Romualdo, era cristiana. In assenza del duca consegnò la vipera d’oro al vescovo. Che cosa ne fece Barbato? Guarda sul suo altare.',
    source: 'Legend after the Vita Barbati. The cistern and its fortified court on the future S. Sofia site are imagined. The Roman waterworks by Porta Summa are a separate site.',
  },
  {
    id: 'calix', title: 'Il calice di Barbato', kind: 'relic', status: 'legend', trail: 5,
    latin: 'De vipera aurea calicem et patenam fecit.',
    italian: '«Dalla vipera d’oro ricavò un calice e una patena». Il calice sull’altare è d’oro semplice, pesante e un po’ storto. La pista finisce qui. Un idolo è diventato un vaso sacro per la messa, mentre i duchi longobardi abbracciavano la fede cattolica.',
    source: 'Vita Barbati (9th c.): legend. The first cathedral of S. Maria was consecrated on 15 December 600.',
  },
  // ------------------------------------------------------------ houses
  {
    id: 'domusAudoini', place: 'Domus Audoini', title: 'Il ricordo di un vecchio soldato', kind: 'note', status: 'style', trail: 2,
    latin: 'Viperam auream adoravimus. Nunc dormit ubi domina Aegyptiorum in luto iacet.',
    italian: '«Adoravamo la vipera d’oro. Ora dorme dove la Signora degli Egizi giace nel fango». Inciso su un’asse sotto il letto di Audoin, che cavalcò con Romualdo contro l’imperatore.',
    source: 'Fiction built on the Vita Barbati.',
  },
  {
    id: 'fabricaAurea', place: 'Fabrica', title: 'I segni della forgia', kind: 'graffito', status: 'style',
    latin: 'GAIDVALD FECIT',
    italian: '«Lo fece Gaidualdo». Sotto il nome del fabbro, una serie di tacche tiene il conto delle punte di lancia e dei ferri di cavallo destinati agli uomini del duca.',
    source: 'Invented.',
  },
  {
    id: 'hospitiumSummae', place: 'Hospitium', title: 'Versi sulla parete della locanda', kind: 'graffito', status: 'attested',
    latin: 'TENDIMVS HINC RECTA BENEVENTVM VBI SEDVLVS HOSPES\nPAENE MACROS ARSIT DVM TVRDOS VERSAT IN IGNI',
    italian: '«Di là puntiamo dritti a Benevento, dove il nostro solerte oste per poco non mandò a fuoco la casa girando sul fuoco dei magri tordi». Sette secoli dopo Orazio, un viaggiatore che conosceva i suoi versi li ha scritti sul muro della locanda.',
    source: 'Horace, Satires I 5, 71-72.',
  },
  {
    id: 'domusNotarii', place: 'Domus Notarii', title: 'Atto di vendita', kind: 'charter', status: 'style',
    latin: 'In nomine Domini. Temporibus domni nostri Gisulfi summi ducis gentis Langobardorum, anno ducatus eius duodecimo, mense Martio, indictione tertiadecima. Ego Ursus filius quondam Iohanni vindedi tibi Lupo casam meam solariatam infra civitatem Beneventanam ...',
    italian: '«Nel nome del Signore. Al tempo del nostro signore Gisulfo, sommo duca della gente dei Longobardi, nell’anno dodicesimo del suo ducato, nel mese di marzo, nella tredicesima indizione. Io Orso, figlio del fu Giovanni, ho venduto a te, Lupo, la mia casa a due piani entro la città di Benevento…»',
    source: 'In the formulas of Beneventan charters; Gisulf I ruled 689-706.',
  },
  {
    id: 'curtisRolls', place: 'Curtis Ducis', title: 'I conti del granaio', kind: 'scroll', status: 'style', range: 1.8,
    latin: 'De curte Ducis: modia CCC frumenti, C ordei, LX fabae.',
    italian: '«Per la corte del duca, trecento moggi di grano, cento d’orzo e sessanta di fave.» Le cifre corrispondono alle tacche incise sui bastoni del granaio.',
    source: 'An imagined copy of the account at the ducal granary (horreumCurtis).',
  },
  {
    id: 'horreumCurtis', place: 'Horreum', title: 'I bastoni da conto', kind: 'note', status: 'style',
    latin: 'De curte Ducis: modia CCC frumenti, C ordei, LX fabae.',
    italian: '«Per la corte del duca, trecento moggi di grano, cento d’orzo e sessanta di fave». Accanto alla porta sono appesi i bastoni da conto, uno per ogni podere che deve consegnare la sua parte.',
    source: 'Invented.',
  },
  {
    id: 'aurifices', place: 'Aurifices', title: 'Una moneta d’oro di Benevento', kind: 'label', status: 'paraphrase',
    latin: 'D N IVSTINIANVS P P AVG',
    italian: 'Sul banco, un piccolo tremisse d’oro coniato a Benevento. Riproduce la moneta dell’imperatore di Costantinopoli, nome compreso, ma l’oro è del duca. Accanto, una croce funeraria in lamina d’oro ornata da un intreccio impresso.',
    source: 'Beneventan imitative gold coinage of the later 7th-8th c.; gold-foil crosses from Lombard graves. Details of this piece illustrative.',
  },
  {
    id: 'figulina', place: 'Figulina', title: 'Un mattone col bollo', kind: 'inscription', status: 'style',
    latin: 'EX · FIGLINIS · CAESARIS · N',
    italian: '«Dalle fornaci del nostro Cesare». Tra le rovine si recuperano vecchi mattoni da usare di nuovo. Il vasaio ha tenuto su uno scaffale quello con il bollo più nitido.',
    source: 'Roman brick stamps; this one illustrative.',
  },
  {
    id: 'textrinum', place: 'Textrinum', title: 'La fuseruola di Gisa', kind: 'label', status: 'style',
    latin: 'GISA',
    italian: 'Sull’osso della fuseruola è inciso un nome di donna, Gisa. In quasi tutte le case si filano e si tessono la lana e il lino. Il telaio sta accanto alla porta, dove c’è più luce.',
    source: 'Invented.',
  },
  {
    id: 'domusGraeca', place: 'Domus Graeca', title: 'Una piccola icona', kind: 'inscription', status: 'attested', greek: true,
    latin: 'ΚΥΡΙΕ ΒΟΗΘΕΙ ΤΩ ΔΟΥΛΩ ΣΟΥ',
    italian: '«Signore, soccorri il tuo servo». Su una tavola di legno giunta dall’Oriente è dipinta la Madre di Dio. Un mercante greco che percorre la strada per la Puglia tiene qui una stanza.',
    source: 'Standard Byzantine invocation. Eastern communities in Benevento are attested only later (churches "de Grecis").',
  },
  {
    id: 'cellaVinaria', place: 'Cella Vinaria', title: 'Segni di gesso sulla botola', kind: 'graffito', status: 'style',
    latin: 'SVB POMIS DVCIS AQVA ANTIQVA',
    italian: '«Sotto i meli del duca, l’acqua antica». La cantina si apre su un canale di scolo romano. Qualcuno ha indicato dove conduce.',
    source: 'Fiction.',
  },
  {
    id: 'medicus', place: 'Medicus', title: 'Una pagina di Isidoro', kind: 'codex', status: 'attested',
    latin: 'Medicina est quae corporis vel tuetur vel restaurat salutem: cuius materia versatur in morbis et vulneribus.',
    italian: '«La medicina è ciò che preserva o restituisce la salute del corpo. Si occupa delle malattie e delle ferite». Il medico possiede pochi fogli delle Etimologie di Isidoro, copiati in Italia.',
    source: 'Isidore of Seville, Etymologiae IV 1, 1 (c. 630).',
  },
  {
    id: 'pistrinum', place: 'Pistrinum', title: 'I segni del fornaio', kind: 'note', status: 'style',
    latin: 'XII panes pro ecclesia · VI pro pauperibus',
    italian: '«Dodici pani per la chiesa, sei per i poveri».',
    source: 'Invented.',
  },
  {
    id: 'oratoriumDomus', place: 'Oratorium', title: 'Un’etichetta di reliquia', kind: 'relic', status: 'style',
    latin: '+ DE PVLVERE SEPVLCRI SCI BARBATI EPISCOPI',
    italian: '«Polvere della tomba di san Barbato, vescovo». Barbato morì nel 682. Il suo culto domestico è appena agli inizi.',
    source: 'Barbatus, bishop 663-682. Label invented.',
  },
  {
    id: 'domusSculdahis', place: 'Domus Sculdahis', title: 'Una legge di re Rotari', kind: 'codex', status: 'attested',
    latin: 'Nullus praesumat haldiam alienam aut ancillam quasi strigam, quae dicitur masca, occidere; quod christianis mentibus nullatenus est credendum, nec possibilem est, ut mulier hominem vivum intrinsecus possit comedere.',
    italian: '«Nessuno osi uccidere un’aldia o una schiava altrui credendola una strega, detta masca. Un cristiano non può credere che una donna divori dall’interno un uomo vivo, né ciò è possibile». Il giudice del luogo conserva l’Editto del 643.',
    source: 'Edictum Rothari 376 (643).',
  },
  {
    id: 'domusVidua', place: 'Domus Viduae', title: 'Un versetto del salmo', kind: 'codex', status: 'attested',
    latin: 'Dominus custodit advenas, pupillum et viduam suscipiet.',
    italian: '«Il Signore protegge i forestieri, sostiene l’orfano e la vedova». Qualcuno ha scritto il versetto su un ritaglio di pergamena e l’ha fissato sopra la porta.',
    source: 'Psalm 145 (146), 9, Vulgate (Gallican psalter).',
  },
  {
    id: 'domusFabri', place: 'Domus Fabri', title: 'Il graffito di un pellegrino', kind: 'graffito', status: 'style',
    latin: '+ EGO LEO FUI AD SCM MICHAELEM',
    italian: '«Io, Leone, fui a San Michele». Il falegname è stato alla grotta dell’arcangelo sul Gargano, il grande santuario dei Longobardi di Benevento.',
    source: 'Lombard pilgrims\' graffiti at Monte Sant\'Angelo are real; this one is invented.',
  },
  {
    id: 'frattoTitulus', title: 'Un blocco nel fiume', kind: 'inscription', status: 'style', range: 5,
    latin: '[...] VIAM · ET · PONTEM\nVETVSTATE · CONLAPSVM\nPECVNIA · SVA · RESTITVIT',
    italian: '«[…] restaurò a proprie spese la strada e il ponte, crollato per vetustà». Parte dell’iscrizione è precipitata con l’arcata centrale e giace nell’acqua bassa. Il ponte è caduto di nuovo. Gli uomini del duca hanno gettato travi di legno sul varco.',
    source: 'Formula of Roman road and bridge restorations ("vetustate conlapsum restituit"); this text is illustrative. The bridge: Meomartini (1889), Treccani EAA "Benevento".',
  },
  {
    id: 'pontisNomen', title: 'Sul cavalletto di legno', kind: 'graffito', status: 'style', range: 3,
    latin: '+ PONS MAIOR · FRACTVS EST · REFECIT AUDO GASTALDIVS',
    italian: '«Il Ponte Maggiore si è spezzato. Lo ha riparato Audo, uomo del gastaldo». Qualcuno ha inciso queste parole sul montante del cavalletto. Nove secoli dopo, il rudere porterà ancora il nome di Ponte Fratto.',
    source: '"Pons maior" for Ponte Fratto in the old texts (Archeomedia, Cellarulo); name and repair invented.',
  },
  {
    id: 'spoliaTitulus', title: 'Una lapide nelle mura', kind: 'inscription', status: 'style', range: 5,
    latin: 'D · M\n[...]AE · CONIVGI\nB · M · F',
    italian: '«Agli dèi Mani. […] fece erigere per la moglie benemerita». Una lapide romana, presa da una delle necropoli lungo le strade, è finita capovolta nelle mura tra i ciottoli di fiume. A Benevento se ne vedono molte.',
    source: 'Formula of Roman epitaphs (Dis Manibus, bene merenti fecit); this text is illustrative. Spolia in the walls: Bertelli Buquicchio (1992), Rotili (1986).',
  },
  {
    id: 'spoliaImperator', title: 'L’uomo di ferro', kind: 'note', status: 'style', range: 4,
    latin: 'ferreus homo',
    italian: 'Ai margini del mercato un imperatore in corazza, senza testa, è ancora in piedi sul suo basamento. Nessuno ricorda chi fosse. I bambini lo chiamano l’uomo di ferro. Dicono che di notte vada al fiume a cercare la testa.',
    source: 'Invented. Cuirassed statues of emperors stood in every Roman forum; their heads were often taken away or reused first.',
  },
  {
    id: 'spoliaSphinx', title: 'Il leone dal volto umano', kind: 'note', status: 'style', range: 5,
    latin: 'leo cum facie hominis',
    italian: 'Un leone dal volto umano, di pietra scura d’Egitto, è murato come un blocco qualsiasi. Domiziano fece venire dall’Egitto creature come questa per il tempio di Iside. Secoli dopo, dalle mura di Benevento riemergeranno sfingi e un toro Api dell’Iseo.',
    source: 'Egyptian sculpture of the Iseum found reused in Benevento (Museo del Sannio): Treccani EAA "Benevento"; H. W. Müller, Il culto di Iside nell\'antica Benevento (1971).',
  },
];

export const LORE: Record<string, Lore> = Object.fromEntries(L.map((l) => [l.id, l]));
/** Lore id for an explorable house (by its id). */
export const explorableLore = (id: string) => id;
export const VIPER_TRAIL = L.filter((l) => l.trail).sort((a, b) => a.trail! - b.trail!).map((l) => l.id);
