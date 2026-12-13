// Numeric and named entries for testing plus scene shortcuts.
// The visible script knows places, people and actions, never chapter numbers.
import { t } from './copy';
export const starts = ['summons', 'gold', 'gate', 'bishop', 'cloister', 'isis', 'gallery', 'judgment'] as const;
export function startFrom(params: URLSearchParams) {
  const key = params.get('chapter')?.toLowerCase().trim();
  if (key === 'dianare') return 'water';
  if (key === 'roll' || key === 'baths') return key;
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
        'The servant brings the lamp over. There’s still blood under the duke’s nails.',
        'Il servo avvicina il lume. Il duca ha ancora del sangue sotto le unghie.',
      ),
      duke(
        'You still write left-handed? Good. Everyone here knows my clerk’s writing. Tonight I want the report in yours.',
        'Scrivi ancora con la sinistra? Bene. Qui la grafia del mio scrivano la conoscono tutti. Stasera voglio che sia tu a scrivere cosa è successo.',
      ),
      duke(
        'They found Martin down by the river. My courier. Someone sewed this letter into his coat and put twelve gold coins in his mouth.',
        'Hanno trovato Martino in riva al fiume. Il mio corriere. Qualcuno gli ha cucito questa lettera nella veste e gli ha messo in bocca dodici monete d’oro.',
      ),
      scene(
        'Under the bishop’s seal you read a line in Greek. “For the twelve. At the second bell, hand over the west gate.”',
        'Sotto il sigillo del vescovo leggi una riga in greco. «Per i dodici. Al secondo rintocco consegnate la porta occidentale».',
      ),
      duke(
        'My father held that gate against an emperor. Now I’m supposed to believe our bishop sold it for twelve coins?',
        'Mio padre ha tenuto testa a un imperatore per difendere quella porta. E adesso dovrei credere che il vescovo l’abbia venduta per dodici monete?',
      ),
      ask(
        duke(
          'My Lombards will be here at dawn asking when we ride. Find out where that gold came from. Who’ll open up for you this late?',
          'All’alba avrò i miei longobardi qui a chiedermi quando si parte. Scopri da dove viene quell’oro. Come pensi di farti aprire le botteghe a quest’ora?',
        ),
        choice('warrant', 'Lend me your seal. They’ll talk.', 'Datemi il vostro sigillo. Parleranno.'),
        choice(
          'quiet',
          'Give me a loaf. I’ll say the baker sent me.',
          'Datemi una pagnotta. Dirò che mi manda il fornaio.',
        ),
      ),
    ),
    warrant: stop(
      court,
      ask(
        duke(
          'Here. Keep it in sight. If anyone slips out the back, I want a name.',
          'Tieni. Fa’ che si veda. Se qualcuno esce dal retro, voglio sapere chi è.',
        ),
        go('gold', 'Take the coins to the Forum', 'Porta le monete al Foro'),
      ),
    ),
    quiet: stop(
      court,
      ask(
        duke(
          'Take two. Martin’s boy waits for him by the stalls. His father usually brings him supper.',
          'Prendine due. Il figlio di Martino lo aspetta al mercato. Di solito è suo padre a portargli la cena.',
        ),
        go('gold', 'Carry the bread to the Forum', 'Porta il pane al Foro'),
      ),
    ),

    gold: stop(
      'Forum',
      !warrant
        ? scene(
            'Martin’s boy takes the smaller loaf. He breaks it in two and saves half for his father.',
            'Il figlio di Martino prende la pagnotta più piccola. La spezza in due e ne mette via metà per suo padre.',
          )
        : scene(
            'A boy ducks behind a barrel when he sees the seal. Between the stalls you catch a glimpse of a man from court hurrying away.',
            'Al vedere il sigillo un bambino si nasconde dietro una botte. Fra i banchi intravedi un uomo di corte che si allontana in fretta.',
          ),
      line(
        'Menas',
        'Justinian. See the nose? He lost it five years ago. We’ve had two emperors since. The sailors picked the last one on their way back from Carthage.',
        'Giustiniano. Vedi il naso? Gliel’hanno tagliato cinque anni fa. Da allora abbiamo cambiato due imperatori. L’ultimo l’hanno scelto i marinai di ritorno da Cartagine.',
      ),
      ask(
        line(
          'Menas',
          'Funny, though. The edge still catches on my sleeve. Ask the goldsmith. Wait, is that Natan? I’ve only heard him that loud when he sings.',
          'Strano però. Il bordo mi si impiglia ancora nella manica. Chiedi all’orafo. Aspetta, ma quello è Natan? Una voce così gli esce solo quando canta.',
        ),
        go('roll', 'Step between the two men', 'Mettiti fra i due uomini'),
      ),
    ),
    roll: stop(
      'Forum',
      natan(
        'Go on, Paulus. Read me the next name on the list. The one under your thumb.',
        'Avanti, Paolo. Leggimi il nome che viene dopo. Quello che copri col pollice.',
      ),
      clerk(
        '“Sabbatius, slave of Aldo.” That’s what Aldo’s brother told me to put. I just wrote it in Latin.',
        '«Sabbazio, schiavo di Aldo». Così mi ha detto di scrivere il fratello di Aldo. Io l’ho solo messo in latino.',
      ),
      natan(
        'I know what servus means. My nephew got paid by the day to drive those mules. Who paid him, Paulus?',
        'Lo so cosa vuol dire servus. Mio nipote portava quei muli a giornata. Chi lo pagava, Paolo?',
      ),
      clerk(
        'I did. My family was writing deeds here before the Lombards came. And now I have to ask a man who can’t read what I’m allowed to write.',
        'Io. In casa mia si scrivevano atti già prima che arrivassero i longobardi. E adesso per scrivere due righe devo chiedere il permesso a uno che non sa leggere.',
      ),
      natan(
        'Last Sabbath he read in our synagogue. His mother stood on a bench to see him. What do I tell her if Aldo comes for him with that paper?',
        'Sabato scorso ha letto nella nostra sinagoga. Sua madre è salita su una panca per vederlo. Se Aldo viene a prenderselo con quel foglio in mano, che le dico?',
      ),
      ask(
        clerk(
          'All right. I’ll cross it out. Who signs? Aldo’s brother can shut Natan’s shop. If I sign, I’ll be out of work by morning.',
          'Va bene, lo cancello. Chi firma? Il fratello di Aldo può far chiudere la bottega a Natan. Se firmo io, domattina sono senza lavoro.',
        ),
        choice('kin', 'Natan, will you sign for your nephew?', 'Natan, te la senti di firmare per tuo nipote?'),
        choice('wages', 'You paid him, Paulus. You sign.', 'Lo pagavi tu, Paolo. Firma tu.'),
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
          'There. I’d better go and tell my wife before somebody else does.',
          'Ecco fatto. Meglio che vada a dirlo a mia moglie prima che glielo dica qualcun altro.',
        ),
        go('die', 'Find the goldsmith', 'Cerca l’orafo'),
      ),
    ),
    die: stop(
      'Aurifices',
      smith(
        'A bit closer. That’s it. My daughter can spot a bad coin from the doorway. I need it under my nose.',
        'Un po’ più vicino. Ecco. Mia figlia le monete false le riconosce dalla porta. A me le devi mettere sotto il naso.',
      ),
      test(
        'coin',
        scene(
          'He sets one of his coins beside Martin’s. Turn them both over and look at the steps under the crosses.',
          'Mette una sua moneta accanto a quella di Martino. Girale tutte e due e guarda i gradini sotto le croci.',
        ),
      ),
      ask(
        smith(
          'See that crack in the bottom step? How did it get on both coins?',
          'Vedi quella crepa sull’ultimo gradino? Come mai c’è su tutte e due?',
        ),
        choice('dieMatch', 'You used the same die for both.', 'Le avete battute con lo stesso conio.'),
        choice('dieBad', 'Someone shaved a bit off each one.', 'Qualcuno ha limato via un po’ d’oro.'),
      ),
    ),
    dieBad: stop(
      'Aurifices',
      ask(
        smith(
          'That would leave a mark on the edge. Look again. It’s the die that’s cracked.',
          'Allora vedresti il segno sul bordo. Guarda bene. È il conio che si è spaccato.',
        ),
        choice('dieMatch', 'Who made the die?', 'Chi ha fatto il conio?'),
      ),
    ),
    dieMatch: stop(
      'Aurifices',
      smith(
        'My father cut it. We put the emperor’s face on the duke’s gold. Always have. These were struck here in Benevento.',
        'Lo incise mio padre. Sull’oro del duca ci mettiamo la faccia dell’imperatore. Si è sempre fatto così. Queste le abbiamo battute qui a Benevento.',
      ),
      ask(
        smith(
          'Martin spent one here yesterday. Had me fix his wife’s comb. He was heading for the arch. Ask Ansprand who went with him.',
          'Ieri Martino mi ha pagato con una di queste. Gli ho aggiustato il pettine della moglie. Andava verso l’arco. Chiedi ad Ansprando chi c’era con lui.',
        ),
        go('gate', 'Find Ansprand at Trajan’s Arch', 'Cerca Ansprando all’Arco di Traiano'),
      ),
    ),

    gate: stop(
      arch,
      scene(
        'Ansprand’s daughter is counting the figures on the arch. He sees the purse and sends her inside.',
        'La figlia di Ansprando conta le figure sull’arco. Appena vede la borsa, lui la manda dentro.',
      ),
      guard(
        'Aldo went with him. Look, an hour ago I swore Martin was alone. I’ve been standing here trying to think how to take it back.',
        'Con lui c’era Aldo. Solo che un’ora fa ho giurato che Martino era solo. È da allora che sto qui a pensare a come rimangiarmi la parola.',
      ),
      guard(
        'When my father took his oath in Lombard, my grandmother made him say it again in Latin over supper. She wanted to know what he’d agreed to.',
        'Mio padre giurò in longobardo. A cena mia nonna glielo fece ripetere in latino. Voleva sapere in che guaio s’era cacciato.',
      ),
      guard(
        'Aldo said it’d keep the peace if I left his name out. I can just hear my grandmother asking me to say that again.',
        'Aldo mi ha detto che se tenevo fuori il suo nome evitavamo una guerra. Me la sento già, mia nonna, che mi chiede di ripeterlo.',
      ),
      ask(
        guard(
          'See that face scratched into the stone? She used to put her thumb over it. I was about my girl’s age when she told me why.',
          'Vedi quella faccia incisa nella pietra? La copriva col pollice. Avevo più o meno l’età di mia figlia quando mi ha detto perché.',
        ),
        choice('siege', 'What did she tell you?', 'Che ti ha raccontato?'),
      ),
    ),
    siege: stop(
      arch,
      line(
        t('Galla · Benevento, 663', 'Galla · Benevento, 663'),
        'I was twelve. We’d just put the bread in when the house next door caught fire. I ran outside with flour up to my elbows.',
        'Avevo dodici anni. Avevamo appena infornato il pane quando la casa accanto ha preso fuoco. Sono corsa fuori con la farina fino ai gomiti.',
        'siege',
      ),
      scene(
        'The emperor’s men bring Sesuald, the young duke’s tutor, up to the walls. They’ve made him promise to tell the town that no help is coming.',
        'I soldati dell’imperatore portano sotto le mura Sesualdo, il maestro del giovane duca. Gli hanno fatto promettere di dire a tutti che nessuno verrà in aiuto.',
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
          'Get Sesuald’s message to Romuald. Run when the crowd parts.',
          'Porta il messaggio di Sesualdo a Romualdo. Corri quando si apre un varco.',
          'siege',
        ),
      ),
      line(
        'Galla',
        '“Say it again,” Romuald said. I shouted it the second time. He’d heard me fine. He just wanted to hear that his father was coming.',
        '«Dimmelo un’altra volta», ha detto Romualdo. La seconda volta ho urlato. Mi aveva sentito benissimo. Voleva solo sentirsi dire ancora che suo padre stava arrivando.',
        'siege',
      ),
      ask(
        guard(
          'That’s Sesuald up there. They killed him for saying that. Gran said she could still hear him whenever she went out this gate.',
          'Quello lassù è Sesualdo. L’hanno ammazzato per quelle parole. La nonna diceva che ogni volta che passava di qui lo sentiva ancora.',
        ),
        choice('witness', 'Will you tell the duke it was Aldo?', 'Te la senti di dire al duca che era Aldo?'),
        choice('spare', 'I’ll leave you out of it.', 'Terrò fuori il tuo nome.'),
      ),
    ),
    witness: stop(
      arch,
      ask(
        guard(
          'I’ll come. If I lose this post, you get to explain it to my daughter. She’s at Saint Hilary’s, feeding my supper to the dog.',
          'Vengo. Se perdo il posto, a mia figlia lo spieghi tu. È a Sant’Ilario che dà la mia cena al cane.',
        ),
        go('church', 'Step inside Sant’Ilario', 'Entra a Sant’Ilario'),
      ),
    ),
    spare: stop(
      arch,
      ask(
        guard(
          'Thank you. Try Marcellus at Saint Hilary’s. Ask him why the women keep bringing lamps to empty graves.',
          'Grazie. Prova a parlare con Marcello a Sant’Ilario. Chiedigli perché le donne continuano a portare le lampade a delle tombe vuote.',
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
          '“It’s dark on the way home,” she said. “I’m waiting for my friends.” The bishop knows the boys are alive. How much longer am I supposed to pray for the dead?',
          '«Per strada è buio», mi ha detto. «Aspetto le mie amiche». Il vescovo lo sa che i ragazzi sono vivi. Per quanto devo ancora dire le preghiere per i morti?',
        ),
        go('bishop', 'Ask the bishop about the boys', 'Chiedi al vescovo dei ragazzi'),
      ),
    ),

    bishop: stop(
      'Sancta Maria',
      scene(
        'The bishop turns a gold cup in his hands. There’s a dent in the rim.',
        'Il vescovo gira fra le mani un calice d’oro. Ha un’ammaccatura sul bordo.',
      ),
      ask(
        bishop(
          'See that dent? They say Barbatus had this cup made from the duke’s golden viper when he cut down the tree. The old men always drink from that side.',
          'Vedi qui? Dicono che quando Barbato tagliò il noce fece fondere la vipera d’oro del duca per farne questo calice. I vecchi bevono sempre da questa parte.',
        ),
        choice('viper', 'Why that side?', 'Perché proprio da lì?'),
        choice('letter', 'Is this your seal?', 'È vostro questo sigillo?'),
      ),
    ),
    viper: stop(
      altar,
      ask(
        bishop(
          'That’s where they think the head was. They give it a little kiss. I used to turn the cup round. They’d turn it right back.',
          'Pensano che lì ci fosse la testa. Le danno un bacio. Una volta giravo il calice. Loro lo rigiravano subito.',
        ),
        choice('letter', 'Show him the letter', 'Mostragli la lettera'),
      ),
    ),
    letter: stop(
      altar,
      bishop(
        'The seal’s mine. Let me see the rest. I sent Martin to arrange a ransom for twelve boys taken in a raid. The sisters at San Pietro sold their winter wool to pay it.',
        'Il sigillo è mio. Fammi vedere il resto. Ho mandato Martino a trattare il riscatto di dodici ragazzi presi in una razzia. Per pagarlo le monache di San Pietro hanno venduto la lana per l’inverno.',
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
        'One of them is Aldo’s son. His uncle’s been running the mill for him. And collecting the rents. He’ll have to give all that back.',
        'Fra loro c’è il figlio di Aldo. In sua assenza lo zio tiene il mulino e incassa gli affitti. Se il ragazzo torna, gli tocca restituire tutto.',
      ),
      ask(
        bishop(
          'Wait. I never told them to hand over the gate. See the two rows of holes? Someone’s sewn it up again. Find Leo down by the arch. His brother Maurus wrote the draft.',
          'Aspetta. Io non ho mai detto di consegnare la porta. Vedi le due file di buchi? Qualcuno l’ha ricucita. Cerca Leo giù all’arco. La prima copia l’ha scritta suo fratello Mauro.',
        ),
        go('arch', 'Look for Leo at the arch', 'Cerca Leo all’Arco del Sacramento'),
      ),
    ),
    arch: stop(
      'Arcus Sacramenti',
      ask(
        scene(
          'A boy in blue sees you and bolts. He drops a wax tablet wrapped in linen. The wax is smooth, but there’s an M cut into the frame.',
          'Un ragazzino in azzurro ti vede e scappa. Gli cade una tavoletta avvolta in un panno di lino. La cera è liscia. Sul bordo di legno c’è incisa una M.',
        ),
        go('cloister', 'Find Maurus at San Modesto', 'Cerca Mauro a San Modesto'),
      ),
    ),

    cloister: stop(
      'Sanctus Modestus',
      line(
        t('Brother Maurus', 'Frate Mauro'),
        'Yes, it’s mine. I wrote out the bishop’s letter on it. They told me to smooth the wax over. Lucky for you I press too hard.',
        'Sì, è mia. Ci ho scritto la lettera del vescovo. Mi hanno detto di spianare la cera. Per fortuna tua, quando scrivo calco troppo.',
      ),
      test(
        'wax',
        scene(
          'Move the lamp until you can read the scratches in the wood.',
          'Sposta il lume finché riesci a leggere i segni sul legno.',
        ),
      ),
      scene(
        '“At the second bell, hand over the twelve captives at the west gate.” In Martin’s letter, they’re handing over the gate instead of the boys.',
        '«Al secondo rintocco consegnate i dodici prigionieri alla porta occidentale». Nella lettera di Martino al posto dei ragazzi si consegna la porta.',
      ),
      ask(
        line(
          t('Brother Maurus', 'Frate Mauro'),
          'I’ll copy it for you. But if I sign it, Aldo will know who brought you the tablet. My little brother sleeps under his roof.',
          'Te la ricopio. Ma se la firmo, Aldo capirà chi ti ha portato la tavoletta. Mio fratello dorme in casa sua.',
        ),
        choice('copy', 'I need your signature, Maurus.', 'Mi serve la tua firma, Mauro.'),
        choice('erase', 'Keep it. I’ll leave Leo out of this.', 'Tienila. Lasciamo fuori Leo.'),
      ),
    ),
    copy: stop(
      'Sanctus Modestus',
      ask(
        scene(
          'Maurus signs, then presses a sooty thumb beside his name. A horn sounds from the theatre.',
          'Mauro firma e accanto al nome lascia l’impronta del pollice sporco di fuliggine. Dal teatro arriva il suono di un corno.',
        ),
        go('theatre', 'See who’s at the theatre', 'Vai a vedere chi c’è al teatro'),
      ),
    ),
    erase: stop(
      'Sanctus Modestus',
      ask(
        scene(
          'He drops the tablet on the coals. As the wax melts, he asks you to look for Leo at the theatre.',
          'Getta la tavoletta sulle braci. Mentre la cera si scioglie ti chiede di cercare Leo al teatro.',
        ),
        go('theatre', 'Look for Leo at the theatre', 'Cerca Leo al teatro'),
      ),
    ),
    theatre: stop(
      'Theatrum',
      scene(
        'Two men are arguing down by the stage. Up here in the seats, you can hear every word. You recognise Aldo’s cough.',
        'Due uomini litigano vicino al palco. Fin quassù sulle gradinate si sente ogni parola. Riconosci la tosse di Aldo.',
      ),
      line(
        'Aldo',
        'Let my brother keep the mill. Where’s my boy? You said the Greeks would bring him to the bridge.',
        'Mio fratello può tenersi il mulino. Dov’è mio figlio? Avevi detto che i Greci l’avrebbero portato al ponte.',
      ),
      ask(
        line(
          t('A familiar voice', 'Una voce familiare'),
          'They will. Ride on the second bell. Once Gisulf thinks the Greeks are buying his gate, he’ll send every rider he’s got.',
          'Ce lo porteranno. Parti al secondo rintocco. Se Gisulfo crede che i Greci vogliano comprarsi la porta, manderà tutti i cavalieri che ha.',
        ),
        go('baths', 'Follow the other man into the baths', 'Segui l’altro uomo alle terme'),
      ),
    ),
    baths: stop(
      'Thermae',
      scene(
        'Your foot slips on a wet brick. The man turns. It’s Wido, keeper of the duke’s seal. He taught you to write.',
        'Ti scivola un piede su un mattone bagnato. L’uomo si volta. È Guido, il custode del sigillo ducale. Ti ha insegnato lui a scrivere.',
      ),
      ask(
        line(
          t('Wido', 'Guido'),
          'You’ve still got ink on that left cuff. How much of the letter did you work out?',
          'Ti sporchi ancora il polsino sinistro d’inchiostro. Allora, quanto hai capito della lettera?',
        ),
        choice('courier', 'Did Martin know you’d changed it?', 'Martino sapeva che l’avevi cambiata?'),
        choice('motive', 'Why send Aldo to the bridge?', 'Perché mandare Aldo al ponte?'),
      ),
    ),
    courier: stop(
      'Thermae',
      line(
        t('Wido', 'Guido'),
        'He saw me thread the needle. Asked what I was doing sewing up a coat his wife had mended that morning.',
        'Mi ha visto infilare l’ago. Mi ha chiesto perché ricucivo una veste che sua moglie gli aveva già rammendato quella mattina.',
      ),
      ask(
        line(
          t('Wido', 'Guido'),
          'I told him to go home to his boy. He wouldn’t leave without the letter. Ask Leo if you don’t believe me. He ran off towards the old temple.',
          'Gli ho detto di tornare a casa da suo figlio. Senza la lettera non se ne voleva andare. Chiedilo a Leo se non mi credi. È scappato verso il tempio.',
        ),
        go('isis', 'Find Leo at the old temple', 'Cerca Leo al vecchio tempio'),
      ),
    ),
    motive: stop(
      'Thermae',
      line(
        t('Wido', 'Guido'),
        'Last spring we paid for six boys. This time it’s twelve. I know because I wrote down every name. How many do you think they’ll take next year?',
        'La primavera scorsa abbiamo pagato per sei ragazzi. Stavolta sono dodici. I nomi li ho scritti tutti io. Quanti pensi che se ne prenderanno l’anno prossimo?',
      ),
      ask(
        line(
          t('Wido', 'Guido'),
          'We pay them, they come back for more. I want Gisulf to fight for once. Ask Leo what happened to Martin. You’ll find him at the old temple.',
          'Noi paghiamo e loro tornano a prendersene altri. Voglio che per una volta Gisulfo combatta. Chiedi a Leo cos’è successo a Martino. Lo trovi al vecchio tempio.',
        ),
        go('isis', 'Hear Leo’s side of it', 'Senti cosa dice Leo'),
      ),
    ),

    isis: stop(
      'Iseum',
      scene(
        'Behind a fallen statue, a boy is whispering a prayer. He starts the same line three times.',
        'Dietro una statua caduta un ragazzino prega sottovoce. Ricomincia tre volte dallo stesso punto.',
      ),
      line(
        'Leo',
        seen.has('courier')
          ? 'Wido said that? I was there. Martin begged to go home. Wido said, “On your knees first.”'
          : 'I was hiding by the river. Wido told Martin to get down on his knees and kiss the duke’s seal. Martin did as he was told.',
        seen.has('courier')
          ? 'Guido ti ha detto così? C’ero anch’io. Martino gli ha chiesto se poteva tornare a casa. Guido gli ha detto «Prima in ginocchio».'
          : 'Ero nascosto vicino al fiume. Guido ha detto a Martino di mettersi in ginocchio e baciare il sigillo del duca. Martino gli ha dato retta.',
      ),
      line(
        'Leo',
        'When Martin fell, Wido put the coins in his mouth. I heard them knock against his teeth. I ran all the way here.',
        'Quando Martino è caduto, Guido gli ha messo le monete in bocca. Le ho sentite battere contro i denti. Sono corso fin qui.',
      ),
      ask(
        line(
          'Leo',
          'Martin gave me this cord earlier. I promised I’d take it to Ermena. She looks after the chapel by the walnut stump. Will you come with me?',
          'Prima Martino mi aveva dato questa corda. Gli ho promesso di portarla a Ermena. È lei che tiene in ordine la cappella al noce. Vieni con me?',
        ),
        go('walnut', 'Go with Leo', 'Vai con Leo'),
      ),
    ),
    walnut: stop(
      river,
      line(
        'Ermena',
        'Oh, good. I tied a knot for each boy. When they cross, slide one through your fingers each time. In the dark it’s easy to count the same boy twice.',
        'Meno male. Ho fatto un nodo per ogni ragazzo. Mentre passano, fatti scorrere un nodo tra le dita per ciascuno. Al buio è facile contare due volte lo stesso ragazzo.',
      ),
      ...(late
        ? [
            ask(
              scene(
                'Halfway up the bank, Leo realises he’s left his sandals by the stump. He’d rather go barefoot than fetch them.',
                'A metà della salita Leo si accorge di aver lasciato i sandali accanto al ceppo. Preferisce andare scalzo piuttosto che tornare a prenderli.',
              ),
              go('gallery', 'Take Leo to Santi Quaranta', 'Porta Leo ai Santi Quaranta'),
            ),
          ]
        : [
            scene(
              'The priest stops halfway through a blessing. Water is trickling up the slope of the chapel floor, towards the cross.',
              'Il prete si ferma a metà della benedizione. Un rivolo d’acqua scorre in salita sul pavimento della cappella, verso la croce.',
            ),
            ask(
              scene(
                'The little lamp under the cross is still burning. It’s under water. Leo turns away and starts naming the apostles. He keeps missing Thomas.',
                'La lucerna sotto la croce è sommersa eppure la fiamma è accesa. Leo si volta e comincia a elencare gli apostoli. Salta sempre Tommaso.',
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
          'Leo’s sandals are here by the bridge. A woman sings half a psalm across the water. From the bank beside you, a boy sings the rest. Leo’s mouth is shut.',
          'I sandali di Leo sono qui, accanto al ponte. Una donna intona un salmo sull’altra riva. Al tuo fianco risponde la voce di un bambino. Leo ha la bocca chiusa.',
        ),
        choice('water', 'Listen a little longer', 'Resta ad ascoltare'),
        onward,
      ),
    ),
    water: stop(
      bank,
      scene(
        'Three women pass a strand of red wool between them. The water comes up to their knees. Their skirts are dry.',
        'Tre donne si passano un filo di lana rossa. L’acqua arriva alle ginocchia. Le gonne sono asciutte.',
        'river',
      ),
      line(
        'Leo',
        'Dianare. That’s what Gran calls them. Father gets angry if I say it. Can you see the one on the left? I think that’s my mother.',
        'Dianare. La nonna le chiama così. Se lo dico io, mio padre si arrabbia. La vedi quella a sinistra? Mi sa che è mia madre.',
        'river',
      ),
      ask(
        line(
          t('The woman with the lamp', 'La donna col lume'),
          'You’ve got a knot for each boy. Where’s the one for the man who brought you the cord?',
          'Hai un nodo per ogni ragazzo. E quello per chi vi ha portato la corda dov’è?',
          'river',
        ),
        choice(
          'thread',
          'Martin. His boy’s still waiting for him.',
          'Martino. Suo figlio lo sta ancora aspettando.',
        ),
        choice('silence', 'Say nothing', 'Non dire niente'),
      ),
    ),
    thread: stop(
      bank,
      ask(
        scene(
          'You feel a thirteenth knot. The woman hums three notes, low, high, low. You catch yourself humming along. Leo asks who you’re talking to.',
          'Senti un tredicesimo nodo. La donna canticchia tre note. Grave, acuta, grave. Senza accorgertene canti anche tu. Leo ti chiede con chi stai parlando.',
          'river',
        ),
        onward,
      ),
    ),
    silence: stop(
      bank,
      ask(
        scene(
          'You look down at the cord. When you look up, the women are gone. Leo is holding on to your sleeve with both hands.',
          'Abbassi gli occhi sulla corda. Quando li rialzi, le donne sono sparite. Leo ti stringe la manica con tutte e due le mani.',
        ),
        onward,
      ),
    ),

    gallery: stop(
      'Porticus Romanae',
      scene(
        'Two mothers kneel at the entrance. Ten more wait inside. The abbess hands you a lantern.',
        'Due madri sono in ginocchio all’ingresso. Altre dieci aspettano dentro. La badessa ti porge una lanterna.',
      ),
      sister(
        'The coins in his mouth? Wido put them there to make it look like Martin took a bribe. Martin brought me the ransom himself. I paid it this afternoon.',
        'Le monete in bocca? Guido voleva far credere che Martino si fosse fatto comprare. I soldi del riscatto me li ha portati Martino in persona. Ho pagato oggi pomeriggio.',
      ),
      sister(
        seen.has('motive')
          ? 'Six last spring, yes. Four of them came back to help us shear the sheep this year. Did Wido put that on his list?'
          : 'If Gisulf asks about the wool, remind him his mother gave us San Pietro. The sheep came with it.',
        seen.has('motive')
          ? 'Sei la primavera scorsa, sì. Quest’anno quattro di loro sono venuti a darci una mano a tosare le pecore. Guido l’ha scritto sul suo elenco?'
          : 'Se Gisulfo chiede della lana, ricordagli che sua madre ci ha dato il convento. Pecore comprese.',
      ),
      sister(
        'Flash once for this bank, twice for the other. When the boys are safe you’ll hear three bells from San Pietro. Low, high, low. Try it.',
        'Un lampo per questa riva, due per l’altra. Quando i ragazzi saranno al sicuro sentirai tre note da San Pietro. Grave, acuta, grave. Prova.',
      ),
      test(
        'bells',
        scene(
          thread
            ? 'Your thumb finds the extra knot. It’s the tune the woman hummed. Play it back.'
            : 'Play the signal back to the abbess.',
          thread
            ? 'Sotto il pollice senti il nodo in più. È il motivo che canticchiava la donna. Prova a suonarlo.'
            : 'Ripeti il segnale per la badessa.',
        ),
      ),
      ask(
        sister(
          'Aldo’s been told to ride on the second bell. By the time he sees his son in the crowd it’ll be too late. Go!',
          'Hanno detto ad Aldo di partire al secondo rintocco. Quando vedrà suo figlio in mezzo alla calca sarà troppo tardi. Corri!',
        ),
        go(late ? 'song' : 'crossing', 'Carry the lantern to Ponte Leproso', 'Porta la lanterna a Ponte Leproso'),
      ),
    ),
    crossing: stop(
      bridge,
      scene(
        'Two flashes across the Sabato. The boys file onto the bridge. Behind you, horses are coming up the Appian Way.',
        'Due lampi dall’altra parte del Sabato. I ragazzi imboccano il ponte in fila. Alle tue spalle arrivano i cavalli lungo l’Appia.',
      ),
      scene(
        'The low bell sounds, then the high one. Aldo rides straight into the escort. Someone shouts for the boys to get down.',
        'Un rintocco grave, poi quello acuto. Aldo piomba sulla scorta. Qualcuno grida ai ragazzi di buttarsi a terra.',
        'riders',
      ),
      ask(
        scene(
          'Aldo’s son is hanging on to the parapet. Down below, Wido is getting away through the reeds. Where do you point the lantern?',
          'Il figlio di Aldo è aggrappato al parapetto. Sotto il ponte Guido sta scappando fra le canne. Dove punti la lanterna?',
          'riders',
        ),
        choice('save', 'Light up the boy so Aldo can see him', 'Illumina il ragazzo per farlo vedere ad Aldo'),
        choice('catch', 'Show the guards where Wido is', 'Indica Guido alle guardie'),
      ),
    ),
    save: stop(
      bridge,
      ask(
        scene(
          'Aldo spots his son and pulls him up. The riders turn into the shallows. By the third bell, Wido’s gone.',
          'Aldo vede il figlio e lo tira su. I cavalieri deviano verso il guado. Al terzo rintocco Guido è sparito.',
          'riders',
        ),
        go('refuge', 'Check who made it to San Pietro', 'Vedi chi è arrivato a San Pietro'),
      ),
    ),
    catch: stop(
      bridge,
      ask(
        scene(
          'The guards haul Wido up the bank. You count eleven boys. The third bell never sounds. Aldo is still out in the water calling his son’s name.',
          'Le guardie trascinano Guido a riva. Conti undici ragazzi. Il terzo rintocco non arriva. Aldo è ancora in acqua che chiama suo figlio.',
          'riders',
        ),
        go('refuge', 'Bring the prisoner to San Pietro', 'Conduci il prigioniero a San Pietro'),
      ),
    ),
    refuge: stop(
      'Sanctus Petrus',
      scene(
        'In the cloister, the abbess calls out the boys’ names. At each one, a mother answers.',
        'Nel chiostro la badessa chiama i ragazzi per nome. A ogni nome risponde una madre.',
      ),
      ...(kin || wages
        ? [
            nephew(
              kin
                ? 'They kept shouting for Aldo’s slave. Then I heard my uncle yell “Sabbatius!” You can hear Natan from the other side of town.'
                : 'Aldo’s men had me by the sleeves. The abbess read them my whole pay list. Right down to what I still owe her for the mule.',
              kin
                ? 'Continuavano a chiamare lo schiavo di Aldo. Poi ho sentito mio zio urlare «Sabbazio!». Quando grida Natan si sente dall’altra parte della città.'
                : 'Quelli di Aldo mi tenevano per le maniche. La badessa gli ha letto tutto il conto delle mie paghe. Anche quanto le devo ancora per il mulo.',
            ),
          ]
        : []),
      sister(
        saved
          ? 'All twelve. One of them just asked for a second bowl. He’s the one who swore he’d never eat my soup again.'
          : 'Eleven. I’ll keep this bowl warm. Has anyone managed to get Aldo out of the river yet?',
        saved
          ? 'Tutti e dodici. Uno ha già chiesto un’altra scodella. Proprio quello che aveva giurato di non toccare mai più la mia minestra.'
          : 'Undici. Questa la tengo in caldo. Qualcuno è riuscito a tirare Aldo fuori dal fiume?',
      ),
      ask(
        sister(
          'A man from court came by. He wanted to know how much it would cost to keep you quiet. I told him to ask you himself.',
          'È passato uno della corte. Voleva sapere quanto ci voleva per farti stare zitto. Gli ho detto di chiederlo a te.',
        ),
        go('judgment', 'Return to Gisulf before dawn', 'Torna da Gisulfo prima dell’alba'),
      ),
    ),

    judgment: stop(
      court,
      ...(thread
        ? [
            scene(
              'The cord slips out of your sleeve. You count twelve knots. You say Martin’s name and try again. Thirteen.',
              'La corda ti scivola dalla manica. Conti dodici nodi. Dici «Martino» e riconti. Tredici.',
            ),
          ]
        : []),
      scene(
        seen.has('witness')
          ? 'Ansprand waits by the door, picking at a loose stitch on his cloak. When the doors open, he goes in with you.'
          : 'A clerk asks for the name of the guard on duty. You leave the line blank.',
        seen.has('Uno scrivano ti chiede il nome della guardia di turno. Lasci la riga in bianco.')
          ? 'Ansprando aspetta fuori dalla sala. Sua figlia ha cucito una lepre sul suo mantello blu. Avanza al tuo fianco.'
          : 'Alla porta uno scrivano chiede il nome del guardiano. Lasci lo spazio vuoto. Alle tue spalle le porte si chiudono.',
      ),
      ...signed(
        natan(
          'They’ve locked up my shop, my lord. My daughter’s still inside. She says if we’re going to be much longer, could somebody at least let her put the fire out?',
          'Signore, hanno chiuso la bottega con mia figlia dentro. Dice che se qui si va per le lunghe vorrebbe almeno spegnere il fuoco.',
        ),
        clerk(
          'There’s a stranger at my desk already. He asked me how to spell Sabbatius. I made him write it twice.',
          'C’è già un altro al mio banco. Mi ha chiesto come si scrive Sabbazio. Gliel’ho fatto scrivere due volte.',
        ),
      ),
      duke(
        saved
          ? 'Aldo brought his boy in here soaking wet. Wido’s gone. Now I’ve got a courtyard full of men asking why we got them out of bed.'
          : 'Wido’s under guard. Aldo wants me to send every man I have across that bridge. Has anybody seen his boy?',
        saved
          ? 'Aldo mi ha portato qui il figlio, fradicio. Guido è sparito. Ho il cortile pieno di gente che mi chiede perché li abbiamo tirati giù dal letto.'
          : 'Guido è sotto guardia. Aldo vuole che mandi tutti i miei uomini di là dal ponte. Qualcuno ha visto suo figlio?',
      ),
      duke(
        warrant
          ? 'You had my seal. Before I go out there, is there anything I ought to know about what I’ve promised?'
          : 'Martin’s wife came to thank me for the bread. She stood right there for ages before she could bring herself to ask about him.',
        warrant
          ? 'Avevi il mio sigillo. Prima che esca, c’è qualcosa che dovrei sapere su quello che ho promesso in giro?'
          : 'La moglie di Martino è venuta a ringraziarmi per il pane. È rimasta lì in piedi un bel pezzo prima di trovare il coraggio di chiedermi di lui.',
      ),
      ask(
        duke(
          'Sit down. Your father used to call that stool the iron crown. I asked him why once. He said, “Well, who writes the orders?”',
          'Siediti. Tuo padre quello sgabello lo chiamava la corona di ferro. Una volta gli ho chiesto perché. «E gli ordini chi li scrive?», mi ha detto.',
        ),
        choice('iron', 'Blame the emperor. Take Wido’s place.', 'Accusa l’imperatore. Prendi il posto di Guido.'),
        choice(
          'peace',
          'Tell Gisulf in private. Keep the peace.',
          'Racconta tutto a Gisulfo in privato. Evita la guerra.',
        ),
        ...(copy || seen.has('witness') || !saved
          ? [choice('truth', 'Tell the whole court what happened.', 'Di’ a tutti cos’è successo.')]
          : []),
      ),
    ),
    iron: stop(
      court,
      duke(
        'Write that the emperor tried to buy the gate. Leave his name blank for now. I’d like to know who’s on the throne this week.',
        'Scrivi che l’imperatore ha provato a comprare la porta. Per il nome aspetta. Vorrei sapere chi c’è sul trono questa settimana.',
      ),
      ...signed(
        duke(
          'Open the shop. I want all my riders in that red by spring. Tell Natan I’ll pay him when we get back.',
          'Fate riaprire la bottega. Per primavera voglio tutti i cavalieri vestiti di quel rosso. A Natan digli che pago al ritorno.',
        ),
        duke(
          'Give Paulus his desk back. He can start with a list of the men who didn’t turn up tonight.',
          'Ridate a Paolo il suo posto. Può cominciare con l’elenco di quelli che stanotte sono rimasti a casa.',
        ),
      ),
      scene(
        'Gisulf hands you the key to the seal chest. Outside, they’re reading out your first order. At the door, one of the sisters asks who’s paying for twelve fleeces.',
        'Gisulfo ti dà la chiave del cofano dei sigilli. Fuori leggono il tuo primo ordine. Alla porta una monaca chiede chi paga i dodici velli.',
      ),
    ),
    peace: stop(
      court,
      duke(
        'Leave the letter with me. I’ll tell them we’ve got a truce. And tomorrow, before the abbess comes knocking, we’ll pay her back.',
        'Lasciami la lettera. Dirò che abbiamo una tregua. E domani, prima che la badessa venga a bussare, le ridiamo i suoi soldi.',
      ),
      ...signed(
        duke(
          'Send my own cloak to the dyer. See how quickly they find the key when they see my clasp.',
          'Porta il mio mantello al tintore. Vedrai come salta fuori la chiave alla vista della mia fibbia.',
        ),
        duke(
          'The bishop needs a copyist. There’s a room for Paulus if he wants it. He’ll earn less.',
          'Al vescovo serve un copista. Se Paolo vuole, una stanza c’è. La paga è più bassa.',
        ),
      ),
      scene(
        'The riders go home. Martin’s widow opens the purse Gisulf sent her. She counts out twelve coins, ties it up again and sends it back.',
        'I cavalieri tornano a casa. La vedova di Martino apre la borsa che le ha mandato Gisulfo. Conta dodici monete, richiude la borsa e la rimanda indietro.',
      ),
    ),
    truth: stop(
      court,
      scene(
        copy
          ? 'You pass round the copy Maurus signed. The bishop reads the missing words aloud. One of the mothers asks him to read them again.'
          : seen.has('witness')
            ? 'Ansprand tells everyone who rode out with Martin. Before the clerk can ask for his belt, Ansprand unbuckles it and lays it on the table.'
            : 'You read the letter aloud and change one word. “I didn’t write that,” Wido says. The clerk looks up from his page.',
        copy
          ? 'Fai girare la copia firmata da Mauro. Il vescovo legge ad alta voce le parole che mancavano. Una delle madri gli chiede di rileggerle.'
          : seen.has('witness')
            ? 'Ansprando racconta a tutti chi è uscito con Martino. Prima che lo scrivano gli chieda il cinturone, se lo slaccia e lo posa sul tavolo.'
            : 'Leggi la lettera ad alta voce e cambi una parola. «Non ho scritto così», dice Guido. Lo scrivano alza gli occhi dal foglio.',
      ),
      ...signed(
        duke(
          'Give Natan the key. And bring me the man who locked that door. Let him explain himself while the mothers are still here.',
          'Da’ la chiave a Natan. E portami chi ha chiuso quella porta. Che si spieghi finché ci sono ancora le madri.',
        ),
        duke(
          'Paulus, sit down. Read out the correction. Make sure Aldo’s brother can hear you back there.',
          'Paolo, siediti. Leggi la correzione ad alta voce. Fatti sentire dal fratello di Aldo, là in fondo.',
        ),
      ),
      scene(
        'The mothers start calling out names. The riders look to Gisulf. He pulls up a stool and listens.',
        'Le madri cominciano a fare i nomi. I cavalieri aspettano un ordine da Gisulfo. Lui si tira vicino uno sgabello e ascolta.',
      ),
    ),
  };
}
