// Numeric and named entries for testing plus scene shortcuts.
// The visible script knows places, people and actions, never chapter numbers.
import { t } from './copy';
export const starts = ['summons', 'gold', 'gate', 'bishop', 'cloister', 'isis', 'gallery', 'judgment'] as const;
export function startFrom(params: URLSearchParams) {
  const key = params.get('chapter')?.toLowerCase().trim();
  if (key === 'dianare') return 'water';
  if (key === 'roll') return 'roll';
  if (key === 'siege') return 'siege';
  if (key === 'bridge') return 'crossing';
  return starts.find((s, i) => key === s || key === String(i + 1));
}
export type Cue =
  | 'natan'
  | 'paulus'
  | 'sabbatius'
  | 'duke'
  | 'smith'
  | 'guard'
  | 'bishop'
  | 'sister'
  | 'siege'
  | 'river'
  | 'riders';
export type Task = 'coin' | 'wax' | 'bells' | 'run';
export type Choice = { label: string; to: string };
export type Line = { who: string; text: string; cue?: Cue; choices?: Choice[]; task?: Task };
type Stop = { place: string; lines: Line[] };
const choice = (to: string, en: string, it: string): Choice => ({ label: t(en, it), to });
const line = (who: string, en: string, it: string, cue?: Cue): Line => ({ who, text: t(en, it), cue });
const scene = (en: string, it: string, cue?: Cue) => line('', en, it, cue);
const ask = (l: Line, ...choices: Choice[]): Line => ({ ...l, choices });
const test = (task: Task, l: Line): Line => ({ ...l, task });
const stop = (place: string, ...lines: Line[]): Stop => ({ place, lines });

export function tale(seen: ReadonlySet<string>, chance: number): Record<string, Stop> {
  const duke = (en: string, it: string) => line(t('Duke Gisulf', 'Duca Gisulfo'), en, it, 'duke');
  const smith = (en: string, it: string) => line(t('The goldsmith', 'L’orafo'), en, it, 'smith');
  const guard = (en: string, it: string) => line('Ansprand', en, it, 'guard');
  const bishop = (en: string, it: string) => line(t('The bishop', 'Il vescovo'), en, it, 'bishop');
  const sister = (en: string, it: string) => line(t('Abbess Rodelinda', 'Badessa Rodelinda'), en, it, 'sister');
  const natan = (en: string, it: string) => line('Natan', en, it, 'natan');
  const clerk = (en: string, it: string) =>
    line(t('Paulus · ducal clerk', 'Paolo · scrivano del duca'), en, it, 'paulus');
  const nephew = (en: string, it: string) => line(t('Sabbatius', 'Sabbazio'), en, it, 'sabbatius');
  // Later direct entries have no Forum decision. Never invent one for them.
  const kin = seen.has('kin'),
    wages = seen.has('wages');
  const court = 'Curtis Ducis',
    arch = 'Porta Aurea',
    altar = 'Sancta Maria',
    river = 'Nux Sacra',
    bridge = 'Pons Leprosus';
  const go = choice;
  const thread = seen.has('thread'),
    copy = seen.has('copy'),
    saved = seen.has('save');
  const signed = (family: Line, clerk: Line) => (kin ? [family] : wages ? [clerk] : []);
  // A direct entry at the Forum shows the seal unless the player chose bread.
  const warrant = !seen.has('quiet');
  // Roll only once per playthrough. The women can interrupt either the
  // oratory visit or the trip to the bridge. A direct QA visit starts at Nux.
  const late = chance >= 0.5 && seen.has('walnut');
  const bank = late ? bridge : river;
  const onward = late
    ? choice('crossing', 'Hurry onto the bridge', 'Corri al ponte')
    : choice('gallery', 'Lead Leo to the galleries', 'Accompagna Leo alle gallerie');
  return {
    summons: stop(
      court,
      scene(
        'The last petitioners have gone. The servant brings his lamp closer. In the light you see why the duke has been washing his hands.',
        'Gli ultimi supplici sono usciti. Il servo avvicina la lanterna. Alla luce capisci perché il duca continuava a lavarsi le mani.',
      ),
      duke(
        'You still write with your left hand? Good. I knew your father’s hand anywhere. Tonight I need a page nobody at this table will recognise.',
        'Scrivi ancora con la sinistra? Bene. Avrei riconosciuto ovunque la mano di tuo padre. Stanotte mi serve una pagina che nessuno a questa tavola sappia riconoscere.',
      ),
      duke(
        'They found my courier Martin in the reeds. A letter sewn into his coat. Twelve gold pieces in his mouth. I made them wash the coins.',
        'Hanno trovato il mio corriere Martino fra le canne. Una lettera cucita nella veste. Dodici monete d’oro in bocca. Ho fatto lavare le monete.',
      ),
      scene(
        'The wax smells of incense. A line in Greek beneath the bishop’s mark reads, “For the twelve. At the second bell give up the western gate.”',
        'La cera sa d’incenso. Sotto il segno del vescovo una riga in greco dice «Per i dodici. Alla seconda campana cedete la porta occidentale».',
      ),
      duke(
        'Thirty-seven winters ago an emperor came here to take my father’s city. Tonight, it seems, one means to buy it.',
        'Trentasette inverni fa un imperatore venne a prendersi la città di mio padre. Stanotte, a quanto pare, un altro vuole comprarla.',
      ),
      ask(
        duke(
          'At dawn my Lombards will want to ride. Your father could hold them here with one line of Latin. What do you need?',
          'All’alba i miei longobardi vorranno partire a cavallo. A tuo padre bastava una riga di latino per tenerli qui. A te cosa serve?',
        ),
        choice('warrant', 'Your seal. I speak with your authority.', 'Il vostro sigillo. Parlerò in vostro nome.'),
        choice('quiet', 'A loaf. Let them think I deliver bread.', 'Una pagnotta. Crederanno che porti il pane.'),
      ),
    ),
    warrant: stop(
      court,
      ask(
        duke(
          'Wear it where they can see it. Count the men who bow. Remember the ones who leave before you speak.',
          'Portalo bene in vista. Conta quelli che si inchinano. Ricordati di chi se ne va prima che tu apra bocca.',
        ),
        go('gold', 'Take the purse to the Forum', 'Porta la borsa al Foro'),
      ),
    ),
    quiet: stop(
      court,
      ask(
        duke(
          'Take two. Martin has a little boy in the market. The child will be waiting for his father to come home with supper.',
          'Prendine due. Martino ha un bambino al mercato. Aspetterà che il padre torni con la cena.',
        ),
        go('gold', 'Carry the bread to the Forum', 'Porta il pane al Foro'),
      ),
    ),

    gold: stop(
      'Forum',
      !warrant
        ? scene(
            'You give the smaller loaf to a boy under the awning. He divides it carefully and puts half away for his father.',
            'Dai il pane più piccolo al bambino sotto la tenda. Lo divide con cura e ne mette via metà per il padre.',
          )
        : scene(
            'A boy under an awning sees the ducal seal and hides behind a barrel. A man from the court slips away between the stalls.',
            'Un bambino sotto la tenda vede il sigillo ducale e si nasconde dietro una botte. Un uomo di corte sguscia via tra i banchi.',
          ),
      line(
        'Menas',
        'Let me see. Justinian. They cut off his nose five years ago. Then the fleet lost Carthage, and the men who sailed home made another emperor. Try keeping accounts in my trade.',
        'Fa’ vedere. Giustiniano. Gli tagliarono il naso cinque anni fa. Poi la flotta perse Cartagine e gli uomini di ritorno elessero un altro imperatore. Prova tu a tenere i conti nel mio mestiere.',
      ),
      ask(
        line(
          'Menas',
          'Old face, fresh gold. Take it to the smith. Wait. That’s Natan shouting. He only ever raises his voice to sing.',
          'Volto antico, oro appena battuto. Portalo all’orafo. Aspetta. È Natan che grida. Di solito alza la voce solo per cantare.',
        ),
        go('roll', 'Step between the two men', 'Mettiti fra i due uomini'),
      ),
    ),
    roll: stop(
      'Forum',
      natan(
        'Read it out, Paulus. The name on your list of missing men. There, under your thumb.',
        'Leggilo ad alta voce, Paolo. Il nome nell’elenco degli scomparsi. Lì, sotto il pollice.',
      ),
      clerk(
        '“Sabbatius, slave of Aldo.” Aldo’s brother dictated it. I put it into Latin.',
        '«Sabbazio, schiavo di Aldo». Me l’ha dettato il fratello di Aldo. Io l’ho messo in latino.',
      ),
      natan(
        'I know what servus means. My nephew drove those mules for wages. Who paid him, Paulus?',
        'So cosa vuol dire servus. Mio nipote conduceva quei muli a giornata. Chi gli dava la paga, Paolo?',
      ),
      clerk(
        'I did. My family drew up deeds here before the Lombards came. Now I take orders from a man who can’t read his own name.',
        'Io. In casa mia si scrivevano atti già prima che arrivassero i longobardi. Ora prendo ordini da uno che non sa leggere il proprio nome.',
      ),
      natan(
        'Last Sabbath he read in our synagogue. His mother stood on a bench to see him. If he comes home, who can claim him with that scrap of parchment?',
        'Sabato scorso ha letto nella nostra sinagoga. Sua madre è salita su una panca per vederlo. Se torna, chi potrà portarselo via con quel pezzo di pergamena?',
      ),
      ask(
        clerk(
          'I’ll strike out the word. Whose name goes beside the correction? Aldo’s brother can close Natan’s dye shop. He can put another man at my desk by morning.',
          'Cancello la parola. Chi firma la correzione? Il fratello di Aldo può far chiudere la tintoria di Natan. E domattina al mio posto può esserci un altro.',
        ),
        choice('kin', 'Let Natan sign for his family.', 'Facciamo firmare Natan per la famiglia.'),
        choice('wages', 'Sign for the wages you paid.', 'Firma tu per la paga che gli hai dato.'),
      ),
    ),
    kin: stop(
      'Forum',
      ask(
        natan(
          'Give me the pen. My daughter will mind the shop. She’s been mixing my reds since she was nine.',
          'Dammi la penna. Alla bottega ci pensa mia figlia. Mi prepara i rossi da quando aveva nove anni.',
        ),
        go('die', 'Find the goldsmith', 'Cerca l’orafo'),
      ),
    ),
    wages: stop(
      'Forum',
      ask(
        clerk(
          'There. My father always said I’d write myself out of a living. He thought it would be my spelling.',
          'Ecco. Mio padre diceva sempre che con questa penna avrei perso il pane. Pensava agli errori di ortografia.',
        ),
        go('die', 'Find the goldsmith', 'Cerca l’orafo'),
      ),
    ),
    die: stop(
      'Aurifices',
      smith(
        'Hold it closer. My daughter spots the flaws before I do. Two good eyes to my one and a half.',
        'Avvicinala. Mia figlia vede i difetti prima di me. Ha due occhi buoni contro il mio occhio e mezzo.',
      ),
      test(
        'coin',
        scene(
          'The goldsmith lends you a coin from his bench. Turn both pieces over. Look at the foot of each cross.',
          'L’orafo ti presta una moneta dal banco. Volta entrambe le monete. Guarda il piede di ciascuna croce.',
        ),
      ),
      ask(
        smith(
          'That little split in the bottom step. What does it tell you?',
          'Quella piccola crepa nel gradino in basso. Che cosa ti dice?',
        ),
        choice('dieMatch', 'Both came from the same die.', 'Vengono dallo stesso conio.'),
        choice('dieBad', 'Someone clipped the gold.', 'Qualcuno ha tosato le monete.'),
      ),
    ),
    dieBad: stop(
      'Aurifices',
      ask(
        smith(
          'On twelve coins, at exactly the same place? Even my daughter couldn’t do that. The fault is in the iron.',
          'Su dodici monete, nello stesso identico punto? Neppure mia figlia ci riuscirebbe. Il difetto è nel ferro.',
        ),
        choice('dieMatch', 'Whose iron?', 'Di chi è il ferro?'),
      ),
    ),
    dieMatch: stop(
      'Aurifices',
      smith(
        'My father cut that die. We’ve made emperors in this street for as long as I can remember. Your gold was struck for the duke, here in Benevento.',
        'Quel conio lo incise mio padre. In questa strada facciamo imperatori da che ho memoria. Il tuo oro è stato battuto per il duca, qui a Benevento.',
      ),
      ask(
        smith(
          'Martin paid me with one yesterday. He wanted a silver tooth for a comb. A present for his wife. Ask Ansprand who rode out with him.',
          'Ieri Martino me ne ha data una. Voleva un dente d’argento per un pettine. Un dono per sua moglie. Chiedi ad Ansprando chi è uscito a cavallo con lui.',
        ),
        go('gate', 'Question the watch at Trajan’s arch', 'Interroga la guardia all’arco di Traiano'),
      ),
    ),

    gate: stop(
      arch,
      scene(
        'Beneath the marble emperor, a guard is teaching a little girl to count the carved figures. When he sees the purse he sends her inside.',
        'Sotto l’imperatore di marmo una guardia insegna a una bambina a contare le figure scolpite. Quando vede la borsa la manda dentro.',
      ),
      guard(
        'Aldo rode beside him. I’d swear to it. Except that I already swore, an hour ago, that Martin rode alone.',
        'Aldo cavalcava al suo fianco. Lo giurerei. Se non avessi già giurato, un’ora fa, che Martino era solo.',
      ),
      guard(
        'My father swore his oath in Lombard. His mother made him repeat it in Latin at supper. She wanted to know what he’d promised away.',
        'Mio padre giurò in longobardo. A cena sua madre gli fece ripetere il giuramento in latino. Voleva sapere a cosa avesse rinunciato.',
      ),
      guard(
        'Aldo says one false oath can save a city. See that head scratched into the marble? My grandmother Galla always covered it with her thumb.',
        'Aldo dice che un giuramento falso può salvare una città. Vedi quella testa graffita nel marmo? Mia nonna Galla la copriva col pollice ogni volta che mi portava qui.',
      ),
      ask(
        guard(
          'When I was little I thought she was keeping him from seeing me. Then I grew tall enough to read his name.',
          'Da piccolo credevo che volesse impedire a quell’uomo di vedermi. Poi diventai abbastanza alto da leggere il suo nome.',
        ),
        choice('siege', 'Trace the letters in the marble', 'Segui le lettere sul marmo'),
      ),
    ),
    siege: stop(
      arch,
      line(
        t('Galla · Benevento, 663', 'Galla · Benevento, 663'),
        'The flour on my arms turned to paste in the heat. I was twelve. I had never seen a house burn from the inside.',
        'Per il calore la farina sulle mie braccia diventò colla. Avevo dodici anni. Non avevo mai visto una casa bruciare da dentro.',
        'siege',
      ),
      scene(
        'The emperor’s men have brought a prisoner under the walls. Sesuald, tutor to the young duke. He has promised to tell the city that no help is coming.',
        'Gli uomini dell’imperatore hanno condotto un prigioniero sotto le mura. Sesualdo, precettore del giovane duca. Ha promesso di dire alla città che nessuno verrà in soccorso.',
        'siege',
      ),
      line(
        'Sesuald',
        'Romuald! Can you hear me? Your father is near! Hold out till morning!',
        'Romualdo! Mi senti? Tuo padre è vicino! Resistete fino al mattino!',
        'siege',
      ),
      test(
        'run',
        scene(
          'You are Galla. Carry his words through the crush. Run when a gap opens in the crowd.',
          'Sei Galla. Porta le sue parole oltre la calca. Corri quando si apre un varco nella folla.',
          'siege',
        ),
      ),
      line(
        'Galla',
        'Romuald asked me to say it again. I thought he hadn’t heard. Then I saw his face. He wanted to be told twice that his father was coming.',
        'Romualdo mi chiese di ripeterlo. Pensavo che non avesse sentito. Poi gli vidi il viso. Voleva sentirsi dire due volte che suo padre stava arrivando.',
        'siege',
      ),
      ask(
        guard(
          'They killed Sesuald for those words. My grandmother lived long enough to bury three husbands. She never would let anybody call her brave.',
          'Per quelle parole uccisero Sesualdo. Mia nonna visse tanto da seppellire tre mariti. Non volle mai che la chiamassero coraggiosa.',
        ),
        choice('witness', 'Will you say Aldo’s name before the Duke?', 'Dirai il nome di Aldo davanti al duca?'),
        choice(
          'spare',
          'Keep your oath. I’ll find another witness.',
          'Mantieni il giuramento. Troverò un altro testimone.',
        ),
      ),
    ),
    witness: stop(
      arch,
      ask(
        guard(
          'I’ll come. If I lose my post, tell my little girl why. You’ll find her at Saint Hilary’s, feeding my supper to the dog.',
          'Verrò. Se perdo il posto, spiega a mia figlia il perché. La troverai a Sant’Ilario che dà la mia cena al cane.',
        ),
        go('church', 'Step inside Sant’Ilario', 'Entra a Sant’Ilario'),
      ),
    ),
    spare: stop(
      arch,
      ask(
        guard(
          'At Saint Hilary’s there is a priest who heard Martin’s last confession. Ask him about the empty graves.',
          'A Sant’Ilario c’è un prete che ha ascoltato l’ultima confessione di Martino. Chiedigli delle tombe vuote.',
        ),
        go('church', 'Visit Sant’Ilario', 'Vai a Sant’Ilario'),
      ),
    ),
    church: stop(
      'Sanctus Hilarius',
      line(
        'Marcellus',
        'Twelve mothers leave lamps at the empty graves. The dyer’s sister waits at the gate while the others pray. Yesterday I asked her why.',
        'Dodici madri lasciano le lampade sulle tombe vuote. La sorella del tintore aspetta al cancello mentre le altre pregano. Ieri le ho chiesto perché.',
      ),
      ask(
        line(
          'Marcellus',
          '“The walk home is dark. I wait for my friends.” The bishop knows their sons are alive. Tell him I can’t keep singing for the dead.',
          '«È buio per tornare a casa. Aspetto le mie amiche». Il vescovo sa che i figli sono vivi. Digli che non posso più cantare per i morti.',
        ),
        go('bishop', 'Seek an audience at the cathedral', 'Chiedi udienza in cattedrale'),
      ),
    ),

    bishop: stop(
      'Sancta Maria',
      scene(
        'The bishop raises a plain gold chalice to the light. A kink in the rim catches your eye.',
        'Il vescovo alza verso la luce un calice d’oro liscio. Noti una piccola piega sull’orlo.',
      ),
      ask(
        bishop(
          'When the holy Barbatus cut down the tree, they say he had the duke’s golden viper melted into this cup. Some old men still turn it round before they drink.',
          'Quando il santo Barbato abbatté l’albero, dicono che fece fondere la vipera d’oro del duca in questa coppa. Certi vecchi la girano ancora prima di bere.',
        ),
        choice('viper', 'What are they afraid of?', 'Che cosa temono?'),
        choice('letter', 'Lay the letter beside the chalice', 'Posa la lettera accanto al calice'),
      ),
    ),
    viper: stop(
      altar,
      ask(
        bishop(
          'Afraid? They want to kiss the head. I used to turn it back. These days I let them.',
          'Temono? Vogliono baciare la testa. Una volta rimettevo il calice al suo posto. Ora li lascio fare.',
        ),
        choice('letter', 'Show him the mark in the wax', 'Mostragli il segno nella cera'),
      ),
    ),
    letter: stop(
      altar,
      bishop(
        'Yes, I sealed a letter. Twelve of our boys were taken in a raid. I entrusted Martin with the terms of their release. The sisters of Saint Peter sold their winter wool to pay for it.',
        'Sì, ho sigillato una lettera. Dodici dei nostri ragazzi furono presi in una razzia. Affidai a Martino le condizioni del riscatto. Le sorelle di San Pietro vendettero la lana per l’inverno per pagarla.',
      ),
      ...(kin || wages
        ? [
            bishop(
              kin
                ? 'Natan came to me first. I told him to bring a Christian who knew the boy. He said, “You do.” I’ve known him since he was small.'
                : 'Paulus wants me to keep his pay list with the deeds of the church. I used to teach him Latin. He’s taken to correcting mine.',
              kin
                ? 'Natan è venuto prima da me. Gli ho chiesto un cristiano che conoscesse il ragazzo. Mi ha detto «Voi». Lo conosco da quando era piccolo.'
                : 'Paolo vuole che conservi il conto delle paghe fra gli atti della chiesa. Gli ho insegnato io il latino. Ora corregge il mio.',
            ),
          ]
        : []),
      bishop(
        'Aldo’s heir is among them. His brother has taken charge of the boy’s fields, his mill, his tenants. A son who comes home is an expensive surprise.',
        'Tra loro c’è l’erede di Aldo. Il fratello di Aldo amministra i campi del ragazzo, il mulino, i coloni. Un figlio che torna a casa è una sorpresa costosa.',
      ),
      ask(
        bishop(
          'Look along the fold. The thread went through twice. Somebody opened it. At the stripped arch below us a man waits for the price of his silence.',
          'Guarda lungo la piega. Il filo è passato due volte. Qualcuno l’ha aperta. All’arco spoglio qui sotto un uomo aspetta il prezzo del suo silenzio.',
        ),
        go('arch', 'Descend to the Arch of the Sacrament', 'Scendi all’Arco del Sacramento'),
      ),
    ),
    arch: stop(
      'Arcus Sacramenti',
      ask(
        scene(
          'A boy in a blue tunic darts between the brick piers. He drops a wax tablet wrapped in a strip of altar linen. The wax is freshly smoothed. A tiny M has been cut into the wooden frame.',
          'Un ragazzo in tunica azzurra guizza fra i piloni di mattoni. Lascia cadere una tavoletta cerata avvolta in un lembo di tovaglia d’altare. La cera è appena lisciata. Nel legno è incisa una piccola M.',
        ),
        go('cloister', 'Find Maurus at San Modesto', 'Cerca Mauro a San Modesto'),
      ),
    ),

    cloister: stop(
      'Sanctus Modestus',
      line(
        t('Brother Maurus', 'Frate Mauro'),
        'I wrote the bishop’s letter. I warmed the tablet to wipe the draft away, as I was told. But these old fingers went deep enough to score the wood.',
        'Ho scritto io la lettera del vescovo. Come mi era stato ordinato ho scaldato la tavoletta per cancellare la minuta. Ma queste vecchie dita hanno inciso persino il legno.',
      ),
      test(
        'wax',
        scene(
          'Tilt the lamp along the grain. Find the angle where the cuts cast shadows.',
          'Inclina il lume lungo le venature. Cerca l’angolo in cui i solchi fanno ombra.',
        ),
      ),
      scene(
        '“For the twelve. At the second bell give up the twelve captives before the western gate.” A few strokes of the pen turned a prisoner exchange into a surrender.',
        '«Per i dodici. Alla seconda campana consegnate i dodici alla porta occidentale». Pochi tratti di penna hanno trasformato uno scambio di prigionieri in una resa.',
      ),
      ask(
        line(
          t('Brother Maurus', 'Frate Mauro'),
          'I can make a fair copy, but I must sign it. My brother serves in Aldo’s household. I wish I had never taught the boy to carry my things.',
          'Posso farne una copia in bella, ma dovrò firmarla. Mio fratello serve in casa di Aldo. Se solo non avessi mai insegnato al ragazzo a portarmi le cose.',
        ),
        choice('copy', 'Have Maurus sign a copy', 'Chiedi una copia firmata a Mauro'),
        choice('erase', 'Return the tablet and protect him', 'Restituisci la tavoletta e proteggilo'),
      ),
    ),
    copy: stop(
      'Sanctus Modestus',
      ask(
        scene(
          'He signs twice. Once in ink, once with a thumb dipped in soot. From the theatre comes the broken sound of a horn.',
          'Firma due volte. Prima con l’inchiostro, poi col pollice intinto nella fuliggine. Dal teatro giunge il suono spezzato di un corno.',
        ),
        go('theatre', 'Follow the horn', 'Segui il corno'),
      ),
    ),
    erase: stop(
      'Sanctus Modestus',
      ask(
        scene(
          'He kisses the wood, then drops it on the coals. Before you leave he begs you to look for his brother among the arches of the theatre.',
          'Bacia il legno e lo getta sulle braci. Prima di lasciarti andare ti implora di cercare suo fratello fra gli archi del teatro.',
        ),
        go('theatre', 'Look for the boy in blue', 'Cerca il ragazzo in azzurro'),
      ),
    ),
    theatre: stop(
      'Theatrum',
      scene(
        'The old seats carry a whisper all the way across the theatre. Two men are arguing where the stage once stood. You recognise Aldo by his cough.',
        'I vecchi gradini portano un sussurro da un capo all’altro del teatro. Due uomini litigano dove sorgeva la scena. Riconosci Aldo dalla tosse.',
      ),
      line(
        'Aldo',
        'My brother can keep the mill. I want my boy back. You promised me the Greeks would bring him to the bridge.',
        'Mio fratello può tenersi il mulino. Rivoglio mio figlio. Mi avevi promesso che i Greci lo avrebbero portato al ponte.',
      ),
      ask(
        line(
          t('A familiar voice', 'Una voce familiare'),
          'They will. When you hear the bells, ride. The duke will give you every horse in Benevento once he reads what I wrote.',
          'Lo faranno. Quando senti le campane, parti. Il duca ti darà tutti i cavalli di Benevento quando leggerà ciò che ho scritto.',
        ),
        go('baths', 'Follow the second man into the baths', 'Segui il secondo uomo alle terme'),
      ),
    ),
    baths: stop(
      'Thermae',
      scene(
        'A sandal slips on wet brick. The stranger turns and calls you by the pet name your father used. It is Wido, the keeper of the duke’s seal. The man who taught you to write.',
        'Un sandalo scivola sul mattone bagnato. Lo sconosciuto si volta e ti chiama col nomignolo che usava tuo padre. È Guido, custode del sigillo ducale. L’uomo che ti insegnò a scrivere.',
      ),
      line(
        t('Wido', 'Guido'),
        'Every spring they take a few more of us. Every winter we buy them back. How long before the price of a child is written on a board in the Forum?',
        'Ogni primavera ce ne portano via qualcuno. Ogni inverno li ricompriamo. Quanto manca prima che il prezzo di un bambino sia scritto su una tavola al Foro?',
      ),
      ask(
        line(
          t('Wido', 'Guido'),
          'I gave the duke a reason to fight. He gave me your father’s place for less. Go on. Ask the boy what happened to Martin. He hides among the Egyptian stones.',
          'Ho dato al duca un motivo per combattere. Per molto meno diede a me il posto di tuo padre. Su, chiedi al ragazzo che cosa è successo a Martino. Si nasconde tra le pietre egizie.',
        ),
        go('isis', 'Search the ruined sanctuary', 'Cerca nel santuario in rovina'),
      ),
    ),

    isis: stop(
      'Iseum',
      scene(
        'Someone has rubbed lampblack into the eyes of a fallen statue. Under its chin a pair of bare heels sticks out. The boy is praying very quickly.',
        'Qualcuno ha strofinato nerofumo negli occhi di una statua caduta. Sotto il mento spuntano due talloni nudi. Il ragazzo prega a gran voce.',
      ),
      line(
        'Leo',
        'Wido made Martin kneel to kiss the seal. When Martin fell I ran. I heard the coins against his teeth. I can still hear them when I swallow.',
        'Guido fece inginocchiare Martino per baciare il sigillo. Quando Martino è caduto sono scappato. Ho sentito le monete contro i suoi denti. Le sento ancora quando ingoio.',
      ),
      ask(
        line(
          'Leo',
          'He gave me a cord with twelve knots. I was to take it to the woman who keeps the lamps by the walnut. Please, will you come? She knows when I lie.',
          'Mi ha dato un cordone con dodici nodi. Dovevo portarlo alla donna che cura le lampade al noce. Ti prego, vieni con me? Lei sa quando dico le bugie.',
        ),
        go('walnut', 'Accompany Leo to the chapel', 'Accompagna Leo alla cappella'),
      ),
    ),
    walnut: stop(
      river,
      line(
        'Ermena',
        'Twelve knots. I tied those myself for the mothers. Give one tug for each son when he crosses. That way I can count without seeing their faces in the dark.',
        'Dodici nodi. Li ho fatti io per le madri. Uno strappo per ogni figlio che passa. Così posso contarli senza vederli in faccia al buio.',
      ),
      ...(late
        ? [
            ask(
              scene(
                'Leo is halfway up the bank before you notice that he has left his sandals by the stump. He refuses to go back for them.',
                'Leo è già a metà della salita quando ti accorgi che ha lasciato i sandali al ceppo. Non vuole tornare a prenderli.',
              ),
              go('gallery', 'Take Leo to Santi Quaranta', 'Porta Leo ai Santi Quaranta'),
            ),
          ]
        : [
            scene(
              'Leo steps into the oratory. The priest stops midway through a blessing. Water is running uphill across the floor, towards the little lamp under the cross.',
              'Leo entra nell’oratorio. Il prete si interrompe a metà della benedizione. L’acqua risale il pavimento in pendenza verso la lucerna sotto la croce.',
            ),
            ask(
              scene(
                'A lamp burns under the water. Leo turns his back on it and starts reciting the names of the apostles. He keeps missing Thomas.',
                'Una lampada arde sott’acqua. Leo le volta le spalle e comincia a recitare i nomi degli apostoli. Si scorda sempre di Tommaso.',
              ),
              choice('water', 'Shade the lamp with your hand', 'Fai ombra al lume con la mano'),
              go('gallery', 'Take Leo straight to the galleries', 'Porta subito Leo alle gallerie'),
            ),
          ]),
    ),
    song: stop(
      bridge,
      ask(
        scene(
          'There are two little sandals on the bank, still warm. A woman sings the first half of a psalm. The answer comes out of the leather. Leo crosses himself with both hands.',
          'Sulla riva ci sono due piccoli sandali ancora caldi. Una donna canta la prima parte di un salmo. La risposta viene dal cuoio. Leo si fa il segno della croce con entrambe le mani.',
        ),
        choice('water', 'Listen for the next verse', 'Ascolta il versetto successivo'),
        onward,
      ),
    ),
    water: stop(
      bank,
      scene(
        'Three women stand in the shallows, winding red wool from hand to hand. Their hems are dry. The water has stopped moving around their legs.',
        'Tre donne stanno nella corrente e si passano di mano in mano un filo di lana rossa. Hanno gli orli asciutti. L’acqua si è fermata intorno alle loro gambe.',
        'river',
      ),
      line(
        'Leo',
        'Dianare. That’s what the old woman calls them in her sleep. Father says there’s no such word. Why is the one on the left wearing my mother’s face?',
        'Dianare. Così le chiama la vecchia nel sonno. Mio padre dice che la parola non esiste. Perché quella a sinistra ha la faccia di mia madre?',
        'river',
      ),
      ask(
        line(
          t('The woman with the lamp', 'La donna col lume'),
          'Twelve to cross. One to carry the word. Whose name did you leave out of the prayer?',
          'Dodici per passare. Uno per portare la parola. Di chi hai scordato il nome nella preghiera?',
          'river',
        ),
        choice('thread', 'Martin. He had a son.', 'Martino. Aveva un figlio.'),
        choice('silence', 'Keep your lips shut', 'Tieni le labbra serrate'),
      ),
    ),
    thread: stop(
      bank,
      ask(
        scene(
          'A thirteenth knot tightens against your palm. In your own voice, a woman whispers the bells of Saint Peter. Low, high, low. Leo insists you have been standing here alone.',
          'Un tredicesimo nodo si stringe contro il palmo. Con la tua voce una donna sussurra le campane di San Pietro. Grave, acuta, grave. Leo giura che qui non c’era nessun altro.',
          'river',
        ),
        onward,
      ),
    ),
    silence: stop(
      bank,
      ask(
        scene(
          'Your teeth ache with the cold. A blink later the bank is empty. Leo says he has never seen a woman stand in running water without leaving a wake.',
          'Il freddo ti fa dolere i denti. Un battito di ciglia e la riva è deserta. Leo dice di non aver mai visto una donna nella corrente senza lasciare una scia.',
        ),
        onward,
      ),
    ),

    gallery: stop(
      'Porticus Romanae',
      scene(
        'At the mouth of the galleries two mothers kneel. Ten more wait inside. The abbess has brought a lantern with two shutters.',
        'Due madri sono in ginocchio all’imbocco delle gallerie. Altre dieci aspettano dentro. La badessa ha portato una lanterna con due sportelli.',
      ),
      sister(
        'Wido planted that gold. Martin brought us the ransom. I paid it this afternoon. The duke’s mother founded our house. He still thinks the wool is his.',
        'Quell’oro era l’esca di Guido. Martino ci portò il riscatto. L’ho pagato oggi. La madre del duca fondò la nostra casa. Lui crede ancora che la lana sia sua.',
      ),
      sister(
        'One light for the town. Two for the far bank. The bells at Saint Peter’s will tell us when the boys are clear. Listen. Low, high, low. Practise it on the hand bells.',
        'Una luce per la città. Due per l’altra riva. Le campane di San Pietro ci diranno quando i ragazzi saranno in salvo. Ascolta. Grave, acuta, grave. Prova sui campanelli.',
      ),
      test(
        'bells',
        scene(
          thread
            ? 'Your hand closes around the extra knot. You heard these notes before the abbess opened her mouth.'
            : 'Repeat the three notes so the mothers know you can recognise the signal.',
          thread
            ? 'Stringi il nodo in più. Hai sentito queste note prima che la badessa aprisse bocca.'
            : 'Ripeti le tre note perché le madri sappiano che riconosci il segnale.',
        ),
      ),
      ask(
        sister(
          'Aldo thinks the second bell is the order to ride. He’ll hear the first two notes and charge straight into his own son. Get to the bridge.',
          'Aldo pensa che la seconda campana sia l’ordine di partire. Sentirà le prime due note e si lancerà dritto contro suo figlio. Corri al ponte.',
        ),
        go(late ? 'song' : 'crossing', 'Carry the lantern to Ponte Leproso', 'Porta la lanterna a Ponte Leproso'),
      ),
    ),
    crossing: stop(
      bridge,
      scene(
        'Across the Sabato, a lamp winks twice. A file of men steps onto the bridge. You hear the first horse before you see it.',
        'Sull’altra riva del Sabato un lume brilla due volte. Una fila di uomini avanza sul ponte. Senti il primo cavallo ancor prima di vederlo.',
      ),
      scene(
        'A low bell. A high bell. Hooves striking the pavement of the Appian Way. On the bridge, a fight breaks out between the escort and the first riders.',
        'Una campana grave. Una acuta. Zoccoli sul selciato dell’Appia. Sul ponte scoppia una mischia fra la scorta e i primi cavalieri.',
        'riders',
      ),
      ask(
        scene(
          'Aldo’s son clings to the parapet. Below, Wido is slipping away through the reeds. You have time to throw the light one way.',
          'Il figlio di Aldo si aggrappa al parapetto. Sotto, Guido scivola via tra le canne. Hai tempo di puntare la luce da una parte sola.',
          'riders',
        ),
        choice('save', 'Show Aldo his son', 'Mostra ad Aldo suo figlio'),
        choice('catch', 'Expose Wido in the reeds', 'Illumina Guido fra le canne'),
      ),
    ),
    save: stop(
      bridge,
      ask(
        scene(
          'Aldo sees the boy. His cry cuts through the shouting. The riders break away into the shallows. By the last bell Wido has vanished, leaving only his empty seal case.',
          'Aldo vede il ragazzo. Il suo grido copre le urla. I cavalieri deviano nell’acqua bassa. All’ultima campana Guido è sparito. Resta solo l’astuccio vuoto del sigillo.',
          'riders',
        ),
        go('refuge', 'Count the living at San Pietro', 'Conta i vivi a San Pietro'),
      ),
    ),
    catch: stop(
      bridge,
      ask(
        scene(
          'The watch drags Wido up the bank. When the last bell sounds, eleven men have crossed. Aldo rides in circles in the river calling for his son.',
          'Le guardie trascinano Guido sulla riva. All’ultima campana sono passati in undici. Aldo gira in tondo nel fiume gridando il nome di suo figlio.',
          'riders',
        ),
        go('refuge', 'Bring the prisoner to San Pietro', 'Conduci il prigioniero a San Pietro'),
      ),
    ),
    refuge: stop(
      'Sanctus Petrus',
      scene(
        'In the cloister the abbess calls each man’s name into the dark. From behind a shutter, a woman answers.',
        'Nel chiostro la badessa chiama nel buio il nome di ogni uomo. Da dietro un’imposta risponde una donna.',
      ),
      ...(kin || wages
        ? [
            nephew(
              kin
                ? 'They called for Aldo’s slave at the bridge. Uncle Natan shouted my name over them. I’d forgotten how loud he sings.'
                : 'Aldo’s men had me by the sleeves. Then the abbess read out my wages. In front of everybody. Even the bit I owe her for the mule.',
              kin
                ? 'Al ponte chiamavano lo schiavo di Aldo. Zio Natan ha gridato il mio nome più forte di loro. Non ricordavo che voce avesse quando canta.'
                : 'Gli uomini di Aldo mi tenevano per le maniche. Poi la badessa ha letto il conto delle mie paghe. Davanti a tutti. Persino quello che le devo per il mulo.',
            ),
          ]
        : []),
      sister(
        saved
          ? 'Twelve bowls. I’ve filled them all. One boy tried to pay me with a pebble. He thought he was still dreaming.'
          : 'Eleven bowls. I’ve left the twelfth by the door. His father is out there in water up to his chest.',
        saved
          ? 'Dodici scodelle. Le ho riempite tutte. Un ragazzo ha cercato di pagarmi con un sassolino. Pensava ancora di sognare.'
          : 'Undici scodelle. Ho lasciato la dodicesima alla porta. Suo padre è ancora là fuori con l’acqua al petto.',
      ),
      ask(
        sister(
          'A man from the court came before you. He asked what reward would buy your silence. I said I didn’t know. Do you?',
          'Un uomo di corte ti ha preceduto. Mi ha chiesto quale ricompensa comprerebbe il tuo silenzio. Ho detto che non lo sapevo. Tu lo sai?',
        ),
        go('judgment', 'Return to Gisulf before dawn', 'Torna da Gisulfo prima dell’alba'),
      ),
    ),

    judgment: stop(
      court,
      ...(thread
        ? [
            scene(
              'As you reach for the door, the red cord slips out of your sleeve. Twelve knots. When you say Martin’s name aloud, the clerk beside you begins to count again.',
              'Quando alzi la mano verso la porta ti scivola dalla manica il cordone rosso. Dodici nodi. Dici il nome di Martino e lo scrivano al tuo fianco ricomincia a contarli.',
            ),
          ]
        : []),
      scene(
        seen.has('witness')
          ? 'Ansprand is waiting outside the hall. His daughter has sewn a hare on his blue cloak. He steps forward beside you.'
          : 'At the door a clerk asks for the gatekeeper’s name. You leave the space empty. Behind you the doors close.',
        seen.has('witness')
          ? 'Ansprando aspetta fuori dalla sala. Sua figlia ha cucito una lepre sul suo mantello blu. Avanza al tuo fianco.'
          : 'Alla porta uno scrivano chiede il nome del guardiano. Lasci lo spazio vuoto. Alle tue spalle le porte si chiudono.',
      ),
      ...signed(
        natan(
          'They’ve put a lock on my door, my lord. My daughter’s inside. She says the wool will spoil if we talk much longer.',
          'Hanno messo un lucchetto alla mia porta, signore. Mia figlia è dentro. Dice che se parliamo ancora a lungo la lana è da buttare.',
        ),
        clerk(
          'There’s a stranger at my desk already. He asked me how to spell Sabbatius. I made him write it twice.',
          'C’è già un altro al mio banco. Mi ha chiesto come si scrive Sabbazio. Gliel’ho fatto scrivere due volte.',
        ),
      ),
      duke(
        saved
          ? 'Aldo brought me his boy, still dripping. Wido has gone. And the men in the courtyard want to know why they were called out of their beds.'
          : 'I have Wido under guard and a father begging me for war. What do I tell him when he asks where his boy is?',
        saved
          ? 'Aldo mi ha portato suo figlio ancora fradicio. Guido è sparito. E gli uomini nel cortile vogliono sapere perché li abbiamo tirati giù dal letto.'
          : 'Ho Guido sotto guardia e un padre che mi implora di fare guerra. Che cosa gli rispondo quando mi chiede dov’è suo figlio?',
      ),
      duke(
        warrant
          ? 'You wore my seal. Each word you spoke tonight is already mine. I wish I knew whether I could afford it.'
          : 'You fed Martin’s little boy. His mother came asking for the other half of the loaf. It was the only way she could think to ask me if her husband was dead.',
        warrant
          ? 'Portavi il mio sigillo. Ogni parola che hai detto stanotte è già mia. Vorrei sapere se posso permettermela.'
          : 'Hai sfamato il piccolo di Martino. Sua madre è venuta a chiedermi l’altra metà del pane. Era l’unico modo che aveva trovato per chiedermi se suo marito fosse morto.',
      ),
      ask(
        duke(
          'Your father sat on that stool. He called it the iron crown. The man who writes what happened decides what the next duke remembers. Sit down.',
          'Tuo padre sedeva su quello sgabello. Lo chiamava la corona di ferro. Chi scrive ciò che è accaduto decide cosa ricorderà il duca che verrà. Siediti.',
        ),
        choice('iron', 'Record treason. Take Wido’s office.', 'Scrivi «tradimento». Prendi il posto di Guido.'),
        choice('peace', 'Tell Gisulf alone. Protect the exchange.', 'Parla solo a Gisulfo. Proteggi lo scambio.'),
        ...(copy || seen.has('witness') || !saved
          ? [choice('truth', 'Read the evidence to the assembly', 'Leggi le prove davanti all’assemblea')]
          : []),
      ),
    ),
    iron: stop(
      court,
      duke(
        'Write that an emperor offered gold for my city. Leave the name of the emperor blank. By the time the ink dries he may have changed again.',
        'Scrivi che un imperatore ha offerto oro per la mia città. Lascia in bianco il nome dell’imperatore. Quando l’inchiostro sarà asciutto potrebbe essercene un altro.',
      ),
      ...signed(
        duke(
          'Open the dye house. I want every rider in that red by spring. Tell Natan we shall settle after the campaign.',
          'Riapri la tintoria. A primavera voglio tutti i cavalieri vestiti di quel rosso. Di’ a Natan che pagheremo al ritorno.',
        ),
        duke(
          'Paulus can earn his bread again. Set him to writing the names of the men who fail to ride.',
          'Paolo può tornare a guadagnarsi il pane. Mettilo a scrivere i nomi di quelli che non partono.',
        ),
      ),
      scene(
        'The iron key to the seal chest is warm from the duke’s hand. In the yard the men cheer as your first order is read aloud. Before the riders leave, a woman comes to you for the price of twelve fleeces.',
        'La chiave di ferro del cofano dei sigilli è calda della mano del duca. Nel cortile gli uomini acclamano il tuo primo ordine. Prima che partano i cavalieri una donna viene a chiederti il prezzo di dodici velli.',
      ),
    ),
    peace: stop(
      court,
      duke(
        'Give me the false letter. My son will learn what was done here when he is old enough to keep his mouth shut. Tomorrow we pay the sisters back.',
        'Dammi la lettera falsa. Mio figlio saprà che cosa è successo qui quando sarà abbastanza grande da tenere chiusa la bocca. Domani ripagheremo le sorelle.',
      ),
      ...signed(
        duke(
          'Send my own cloak to the dyer. See how quickly they find the key when they see my clasp.',
          'Porta il mio mantello al tintore. Vedrai come salta fuori la chiave alla vista della mia fibbia.',
        ),
        duke(
          'The bishop needs a copyist. Paulus will have a roof there. He’ll miss the pay.',
          'Al vescovo serve un copista. Paolo avrà un tetto. Gli mancherà la paga.',
        ),
      ),
      scene(
        'The assembly hears that the bishop has secured a truce. Martin’s widow receives a purse in plain wool. For the rest of her life she refuses to spend a single coin.',
        'L’assemblea apprende che il vescovo ha ottenuto una tregua. La vedova di Martino riceve una borsa di lana grezza. Per il resto della vita rifiuterà di spendere anche una sola moneta.',
      ),
    ),
    truth: stop(
      court,
      scene(
        copy
          ? 'Maurus’s signature passes from hand to hand. The bishop reads the missing line twice. The second time the mothers in the doorway say it with him.'
          : seen.has('witness')
            ? 'Ansprand tells the hall exactly who rode out with Martin. When the clerk demands his belt of office, he puts it on the table himself.'
            : 'Wido is brought before the assembly. When you read the false letter, he corrects your Greek before he can stop himself.',
        copy
          ? 'La firma di Mauro passa di mano in mano. Il vescovo legge due volte la riga mancante. La seconda volta le madri sulla soglia la recitano con lui.'
          : seen.has('witness')
            ? 'Ansprando racconta chi uscì con Martino. Quando lo scrivano reclama il cinturone della guardia lo posa lui stesso sul tavolo.'
            : 'Guido viene condotto davanti all’assemblea. Quando leggi la lettera falsa non riesce a trattenersi dal correggere il tuo greco.',
      ),
      ...signed(
        duke(
          'Give Natan the key. And bring me the man who locked that door. Let him explain himself while the mothers are still here.',
          'Da’ la chiave a Natan. E portami chi ha chiuso quella porta. Che si spieghi finché ci sono ancora le madri.',
        ),
        duke(
          'Paulus, take back your stool. Read the correction aloud. I want Aldo’s brother to hear the price of a day’s work.',
          'Paolo, riprenditi il tuo posto. Leggi la correzione a voce alta. Voglio che il fratello di Aldo senta quanto vale una giornata di lavoro.',
        ),
      ),
      scene(
        'Outside, the mothers take up the names. In the hall the riders wait for an order. Gisulf lets the women finish.',
        'Fuori le madri ripetono i nomi. Nella sala i cavalieri attendono un ordine. Gisulfo lascia che le donne finiscano.',
      ),
    ),
  };
}
