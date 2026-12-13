// Numeric and named entries for testing plus scene shortcuts.
// The visible script knows places, people and actions, never chapter numbers.
import { t } from './copy';
export const starts = [
  'summons',
  'gold',
  'gate',
  'bishop',
  'cloister',
  'isis',
  'gallery',
  'judgment',
] as const;
export function startFrom(params: URLSearchParams) {
  const key = params.get('chapter')?.toLowerCase().trim();
  if (key === 'dianare') return 'grove';
  if (key === 'roll' || key === 'baths' || key === 'theatre' || key === 'truce' || key === 'crown')
    return key;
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

export function tale(seen: ReadonlySet<string>): Record<string, Stop> {
  const duke = (en: string, it: string) => line(t('Duke Gisulf', 'Duca Gisulfo'), en, it, 'duke');
  const smith = (en: string, it: string) => line(t('The goldsmith', 'L’orafo'), en, it, 'smith');
  const guard = (en: string, it: string) => line('Ansprand', en, it, 'guard');
  const bishop = (en: string, it: string) => line(t('The bishop', 'Il vescovo'), en, it, 'bishop');
  const sister = (en: string, it: string) =>
    line(t('Abbess Rodelinda', 'Badessa Rodelinda'), en, it, 'sister');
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
    chapel = 'Nux Sacra',
    bridge = 'Pons Leprosus';
  const go = choice;
  const copy = seen.has('copy'),
    saved = seen.has('save');
  const signed = (family: Line, clerk: Line) => (kin ? [family] : wages ? [clerk] : []);
  const warrant = !seen.has('quiet');
  const witness = seen.has('witness');
  const early = seen.has('bishop') && !seen.has('church');
  const publicOath = seen.has('crown');
  const held = seen.has('stand');
  const rescued = saved || held;
  const aldo = (en: string, it: string) => line('Aldo', en, it);
  // The congregation disperses while the watch is being questioned.
  // Later, Aldo will only accept a signed order with the duke's authority.
  const route = [
    go('bishop', 'Catch the bishop before the vigil ends', 'Va’ dal vescovo prima che finisca la veglia'),
    go('gold', 'Trace the gold in the Forum first', 'Segui prima la pista dell’oro al Foro'),
  ];
  const toLeo = go('arch', 'Look for Leo at the arch', 'Cerca Leo all’Arco del Sacramento');
  const wido = (en: string, it: string) => line(t('Wido', 'Guido'), en, it);
  const leo = (en: string, it: string) => line('Leo', en, it);
  const monk = (en: string, it: string) => line(t('Brother Maurus', 'Frate Mauro'), en, it);

  return {
    summons: stop(
      court,
      scene(
        'The duke is reading a letter. He waits for the door to close.',
        'Il duca legge una lettera. Aspetta che si chiuda la porta.',
      ),
      duke(
        'They pulled my courier Martin out of the Sabato an hour ago. I sent word to his wife that he’d fallen in.',
        'Un’ora fa hanno ripescato Martino, il mio corriere, nel Sabato. Ho mandato a dire a sua moglie che era caduto in acqua.',
      ),
      duke(
        'She came with a dry shirt. I had to go down and tell her myself. Here. This was in his satchel, along with a purse of gold.',
        'È venuta con una camicia asciutta. Sono dovuto scendere io a dirglielo. Tieni. Era nella sua bisaccia, insieme a una borsa d’oro.',
      ),
      scene(
        'Under the bishop’s seal, an order to the watch. “At the second bell, surrender the west gate to the emperor’s men.”',
        'Un ordine alle guardie, col sigillo del vescovo. «Al secondo rintocco consegnate la porta occidentale agli uomini dell’imperatore».',
      ),
      duke(
        'Aldo’s calling up the horsemen. He says the Greeks have bought my gate. I’d like to know whose gold it is before I let him ride.',
        'Aldo sta radunando i cavalieri. Dice che i Greci si sono comprati la mia porta. Prima di lasciarlo partire vorrei sapere di chi è l’oro.',
      ),
      duke(
        'Cunincpert’s dead. They’ve put his little boy on the throne in Pavia. His men want my oath. Aldo wants to know how many horses the boy can send us.',
        'Cuniperto è morto. A Pavia hanno messo sul trono suo figlio, un bambino. I suoi vogliono il mio giuramento. Aldo chiede quanti cavalli può mandarci il bambino.',
      ),
      ask(
        duke(
          'Menas knows the coinage. The bishop’s still at church. If you want my seal, take it. Mind what you put it to.',
          'Menas se ne intende di monete. Il vescovo è ancora in chiesa. Se vuoi il mio sigillo, prendilo. Bada a dove lo metti.',
        ),
        choice('warrant', 'I’ll take the seal.', 'Prendo il sigillo.'),
        choice('quiet', 'I’ll leave it here.', 'Lo lascio qui.'),
      ),
    ),
    warrant: stop(
      court,
      ask(
        duke(
          'Here. If anyone asks, Martin was still alive when you left.',
          'Tieni. Se qualcuno te lo chiede, quando sei uscito Martino era ancora vivo.',
        ),
        ...route,
      ),
    ),
    quiet: stop(
      court,
      ask(
        duke(
          'Very well. Leave by the kitchen. They’re waiting to see who I send.',
          'Va bene. Esci dalla cucina. Vogliono vedere chi mando.',
        ),
        ...route,
      ),
    ),

    gold: stop(
      'Forum',
      warrant
        ? scene('A boy sees the seal and wakes Menas.', 'Un ragazzo vede il sigillo e sveglia Menas.')
        : scene(
            'The boy at the stall says Menas has gone home. Menas sneezes.',
            'Il ragazzo al banco dice che Menas è tornato a casa. Menas starnutisce.',
          ),
      line(
        'Menas',
        'Justinian. Well, they’ve left him his nose. They cut it off five years ago and I still get him in change.',
        'Giustiniano. Qui gli hanno lasciato il naso. Gliel’hanno tagliato cinque anni fa e ancora me lo danno di resto.',
      ),
      ask(
        line(
          'Menas',
          'Our goldsmith puts the same head on his. He’s still up, if you can get past those two.',
          'Anche il nostro orafo ci mette la stessa faccia. È ancora in bottega, se quei due ti fanno passare.',
        ),
        go('roll', 'See what’s holding them up', 'Senti che succede'),
      ),
    ),
    roll: stop(
      'Forum',
      natan('Take your thumb off the page, Paulus.', 'Togli il pollice dal foglio, Paolo.'),
      clerk(
        '“Sabbatius, slave of Aldo.” His brother gave me the names. Take it up with him.',
        '«Sabbazio, schiavo di Aldo». I nomi me li ha dati il fratello di Aldo. Va’ a parlare con lui.',
      ),
      natan(
        'I did. He says when the captives come home, he’ll be down at the bridge to collect my nephew.',
        'Ci sono andato. Dice che quando tornano i prigionieri viene al ponte a prendersi mio nipote.',
      ),
      clerk(
        'Natan, for God’s sake. I’ve got to give him this list tonight.',
        'Natan, per carità. Gli devo consegnare l’elenco stasera.',
      ),
      natan(
        'Every Saturday after sundown my sister sends the boy round to you for his wages. What do you put in your book then?',
        'Ogni sabato dopo il tramonto mia sorella ti manda il ragazzo a riscuotere la paga. Sul tuo libro allora cosa scrivi?',
      ),
      clerk(
        '“Sabbatius, mule driver. Three days.” Sometimes four.',
        '«Sabbazio, mulattiere. Tre giornate». Qualche volta quattro.',
      ),
      natan('That’ll do. Put that.', 'Va bene. Scrivi così.'),
      ask(
        clerk(
          'I can change the Latin. I’ll need a signature beside it. Aldo’s brother will want to know whose it is.',
          'Il latino lo posso cambiare. Ma accanto ci vuole una firma. E il fratello di Aldo vorrà sapere di chi è.',
        ),
        choice('kin', 'Natan, will you sign for him?', 'Natan, firmi tu per lui?'),
        choice('wages', 'Paulus, you paid him. You sign.', 'Paolo, lo pagavi tu. Firma tu.'),
      ),
    ),
    kin: stop(
      'Forum',
      ask(
        natan(
          'Give it here. Can I sign in Hebrew? Oh, turn it round. I’ll do it in Latin.',
          'Dammi qua. Posso firmare in ebraico? E va bene, gira il foglio. Firmo in latino.',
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
        'One of ours. I can show you, if you’ll hold these a moment. My hands shake a little at night.',
        'È una delle nostre. Te lo faccio vedere, se me le tieni un momento. La sera mi tremano un po’ le mani.',
      ),
      test(
        'coin',
        scene(
          'Turn both coins over. Look at the steps below each cross.',
          'Gira le due monete. Guarda i gradini sotto le croci.',
        ),
      ),
      ask(
        smith(
          'There. A little nick in the bottom step of each. What would do that?',
          'Ecco. Una tacca sull’ultimo gradino, su tutte e due. Secondo te come si è fatta?',
        ),
        choice('dieMatch', 'A crack in the die.', 'Una crepa nel conio.'),
        choice('dieBad', 'Someone clipped the gold.', 'Qualcuno ha limato via un po’ d’oro.'),
      ),
    ),
    dieBad: stop(
      'Aurifices',
      ask(
        smith(
          'Feel the edge. Quite smooth. The fault’s in the die.',
          'Passa il dito sull’orlo. È liscio. Il difetto è nel conio.',
        ),
        choice('dieMatch', 'Who cut it?', 'Chi l’ha inciso?'),
      ),
    ),
    dieMatch: stop(
      'Aurifices',
      smith(
        'My father cut that die for the duke. You can still see quite a few of his coins about.',
        'Quel conio lo incise mio padre per il duca. Ne girano ancora parecchie di monete sue.',
      ),
      ask(
        smith(
          'We paid the watch out of that batch yesterday. Ansprand came down from the arch for it. Why? Is any of it missing?',
          'Con quelle monete ieri abbiamo pagato le guardie. È sceso Ansprando dall’arco a ritirarle. Perché? Ne manca qualcuna?',
        ),
        go('gate', 'Speak to Ansprand at Trajan’s Arch', 'Parla con Ansprando all’Arco di Traiano'),
      ),
    ),

    gate: stop(
      arch,
      scene(
        'Ansprand sends his daughter across the road to the church. She goes as far as the door.',
        'Ansprando manda la figlia in chiesa, dall’altra parte della strada. Lei si ferma sulla soglia.',
      ),
      guard(
        'How much was in the purse? If it’s the whole month’s pay I can have my men here in a moment. They’ll be very glad to see you.',
        'Quanto c’era nella borsa? Se c’è tutta la paga del mese ti chiamo subito i miei uomini. Vedrai come sono contenti di vederti.',
      ),
      guard(
        'Wido took it. He keeps the duke’s seal. When he wants the pay chest opened, I open it.',
        'L’ha presa Guido. Il sigillo del duca ce l’ha lui. Quando mi chiede di aprire la cassa delle paghe, io la apro.',
      ),
      guard(
        'He went down to the river with Martin. I swore an hour ago that Martin went alone.',
        'È sceso al fiume con Martino. Un’ora fa ho giurato che Martino era solo.',
      ),
      ask(
        guard(
          'Do you know what they did to Sesuald when he broke his oath? My grandmother was here when it happened.',
          'Lo sai cos’hanno fatto a Sesualdo quando è venuto meno al suo giuramento? Mia nonna era qui.',
        ),
        choice('siege', 'What did she see?', 'Cos’ha visto?'),
      ),
    ),
    siege: stop(
      arch,
      line(
        t('Galla · Benevento, 663', 'Galla · Benevento, 663'),
        'We could hear them calling up to us in Latin. That was a surprise. I thought all the emperor’s men spoke Greek.',
        'Li sentivamo chiamarci in latino da sotto le mura. Mi fece strano. Credevo che i soldati dell’imperatore parlassero tutti greco.',
        'siege',
      ),
      scene(
        'The besiegers bring out Sesuald, the young duke’s tutor. He’s sworn to tell Romuald that his father has abandoned him.',
        'Gli assedianti fanno avanzare Sesualdo, il precettore del giovane duca. Ha giurato di dire a Romualdo che suo padre lo ha abbandonato.',
        'siege',
      ),
      line(
        'Sesuald',
        'Romuald! Your father’s on the road! Hold out a little longer!',
        'Romualdo! Tuo padre è in marcia! Resistete ancora un poco!',
        'siege',
      ),
      test(
        'run',
        scene(
          'Get the message to Romuald. Run when the crowd parts.',
          'Porta il messaggio a Romualdo. Corri appena si apre un varco.',
          'siege',
        ),
      ),
      line(
        'Galla',
        'They let me in to see him. I’d been running so hard I was sick on the floor. He waited till I could speak.',
        'Mi fecero entrare. Avevo corso tanto che vomitai per terra. Aspettò che mi tornasse il fiato.',
        'siege',
      ),
      line(
        'Galla',
        'When I told him, he asked if I was quite sure Sesuald had said “father”.',
        'Quando glielo dissi, mi chiese se ero proprio sicura che Sesualdo avesse detto «padre».',
        'siege',
      ),
      ask(
        guard(
          'They cut off Sesuald’s head. The priest across the way still says Mass for him. I’d be grateful if you’d let me speak to him first.',
          'A Sesualdo tagliarono la testa. Il prete qui di fronte gli dice ancora messa. Ti sarei grato se mi lasciassi parlare prima con lui.',
        ),
        choice(
          'witness',
          'Then come to court and tell them about Wido.',
          'Poi vieni a corte e racconta di Guido.',
        ),
        choice('spare', 'I’ll leave your name out.', 'Non farò il tuo nome.'),
      ),
    ),
    witness: stop(
      arch,
      ask(
        guard(
          'I’ll come. Would you go in and see if he’s free? I’d rather my little girl went home before I go in.',
          'Vengo. Entri tu a vedere se è libero? Vorrei che la piccola tornasse a casa prima di entrare.',
        ),
        go('church', 'Step inside Sant’Ilario', 'Entra a Sant’Ilario'),
      ),
    ),
    spare: stop(
      arch,
      ask(
        guard(
          'Thank you. Marcellus was asking after Martin earlier. He’s just across the way. Does he know yet?',
          'Grazie. Prima Marcello chiedeva di Martino. Sta qui di fronte. Lo sa già?',
        ),
        go('church', 'Go to Sant’Ilario', 'Vai a Sant’Ilario'),
      ),
    ),
    church: stop(
      'Sanctus Hilarius',
      line(
        'Marcellus',
        witness
          ? 'Of course I’ll hear him. Would you ask Martin to wait outside when he comes?'
          : 'Did you pass Martin on the way in? I’ve been expecting him since supper.',
        witness
          ? 'Certo che lo confesso. Quando arriva Martino gli dici di aspettarmi fuori?'
          : 'Hai incontrato Martino entrando? Lo aspetto dall’ora di cena.',
      ),
      scene(
        'You tell him about Martin. He adds the name to the list of the dead he’ll read at Mass. Then he asks you for Martin’s father’s name.',
        'Gli racconti di Martino. Aggiunge il nome all’elenco dei morti che ricorderà a messa. Poi ti chiede come si chiamava il padre di Martino.',
      ),
      line(
        'Marcellus',
        'I told the women he’d be here tonight. Some of them have walked all the way from the farms.',
        'Ho detto alle donne che stasera lo avrebbero trovato qui. Alcune si sono fatte tutta la strada a piedi dai poderi.',
      ),
      ask(
        line(
          'Marcellus',
          seen.has('bishop')
            ? 'Maurus wrote the bishop’s letter. His brother Leo is waiting for him at the arch.'
            : 'Their sons were taken in the raid. Martin went to arrange an exchange for the bishop. Will you tell His Grace? I’ll stay here.',
          seen.has('bishop')
            ? 'Mauro ha scritto la lettera del vescovo. Suo fratello Leo lo aspetta all’arco.'
            : 'I loro figli sono stati presi nella razzia. Martino era andato a trattare uno scambio per conto del vescovo. Lo avverti tu il vescovo? Io resto qui.',
        ),
        seen.has('bishop')
          ? toLeo
          : go('bishop', 'Take the letter to the bishop', 'Porta la lettera al vescovo'),
      ),
    ),

    crown: stop(
      altar,
      scene(
        'The bishop calls the women back under the iron crown. One of them still has her hand on the door.',
        'Il vescovo richiama le donne sotto la corona di ferro. Una ha ancora la mano sulla porta.',
      ),
      line(
        t('A mother', 'Una madre'),
        'I held the Gospel book. Gisulf put his hand on it and promised the escort would get home safe. Ask him who got lamp oil on his sleeve.',
        'Il Vangelo lo tenevo io. Gisulfo ci ha messo sopra la mano e ha promesso che la scorta sarebbe tornata a casa sana e salva. Chiedigli chi gli ha macchiato la manica d’olio.',
      ),
      ask(
        bishop(
          'I’ll take her to court myself. Go and see Menas. He was here when the duke came in.',
          'L’accompagno io a corte. Va’ da Menas. C’era anche lui quando è entrato il duca.',
        ),
        go('gold', 'Find Menas in the Forum', 'Cerca Menas al Foro'),
      ),
    ),
    bishop: stop(
      altar,
      scene(
        'The bishop is putting away the chalice. He has a finger in a small dent in the rim.',
        'Il vescovo sta riponendo il calice. Tiene un dito in un’incavatura sull’orlo.',
      ),
      ask(
        bishop(
          'Would you mind taking the lamp? I nearly dropped this when you came in.',
          'Mi reggi il lume? Quando sei entrato per poco non mi è caduto.',
        ),
        choice(
          'viper',
          'Is that the cup they made from the golden viper?',
          'È questo il calice che fecero con la vipera d’oro?',
        ),
        choice('letter', 'I’ve come about Martin.', 'Sono qui per Martino.'),
      ),
    ),
    viper: stop(
      altar,
      ask(
        bishop(
          'So they say. Barbatus had it melted down. There’s an old man who comes up to kiss the rim, just here. He says he remembers the eyes.',
          'Così dicono. La fece fondere Barbato. C’è un vecchio che viene a baciare l’orlo, proprio qui. Dice che si ricorda gli occhi.',
        ),
        choice('letter', 'Tell him about Martin', 'Raccontagli di Martino'),
      ),
    ),
    letter: stop(
      altar,
      bishop(
        'Let me read it again. Yes, that’s my seal. I gave Martin a letter for the Greek officer across the river.',
        'Fammela rileggere. Sì, è il mio sigillo. Ho dato a Martino una lettera per l’ufficiale greco di là dal fiume.',
      ),
      bishop(
        'I asked him to hand over twelve prisoners at the gate. I never gave an order to the watch.',
        'Gli ho chiesto di consegnare dodici prigionieri alla porta. Io alle guardie non ho dato nessun ordine.',
      ),
      ...signed(
        bishop(
          'Natan came to me about his nephew. I asked him to bring a Christian who knew the boy. He said, “You do.”',
          'Natan è venuto da me per suo nipote. Gli ho chiesto di portarmi un cristiano che conoscesse il ragazzo. Mi ha detto «Voi».',
        ),
        bishop(
          'Paulus has sent me a page from the pay book. He wants me to keep it here in case he loses his place.',
          'Paolo mi ha mandato una pagina del libro delle paghe. Vuole che la tenga qui nel caso lo mandino via.',
        ),
      ),
      bishop(
        'The sisters of San Pietro sold their wool to pay the ransom. Aldo’s son is among the twelve. Does Aldo know what’s in this letter?',
        'Le monache di San Pietro hanno venduto la lana per il riscatto. Fra i dodici c’è il figlio di Aldo. Aldo lo sa cosa c’è scritto qui?',
      ),
      bishop(
        'Gisulf stood under that iron crown of lamps this morning. He gave the Greeks safe conduct. Now he wants me to tell Rome I arranged it all myself.',
        'Stamattina Gisulfo era sotto quella corona di ferro, quella coi lumi. Ha dato un salvacondotto ai Greci. Ora vuole che scriva a Roma che ho fatto tutto io.',
      ),
      bishop(
        'Pope Sergius can get a letter through to Naples. If the escort comes to harm, what do I write to him?',
        'Papa Sergio può far arrivare una lettera a Napoli. Se succede qualcosa alla scorta, cosa gli scrivo?',
      ),
      ask(
        bishop(
          early
            ? 'The mothers heard him swear it. They’re leaving now. Shall I call them back?'
            : 'The mothers heard him swear it. They’ve gone down to the bridge. Maurus wrote the letter. His brother Leo’s waiting at the arch.',
          early
            ? 'Le madri l’hanno sentito giurare. Se ne stanno andando. Vuoi che le richiami?'
            : 'Le madri l’hanno sentito giurare. Sono scese al ponte. La lettera l’ha scritta Mauro. Suo fratello Leo aspetta all’arco.',
        ),
        ...(early
          ? [
              choice('crown', 'Ask them to repeat it in court.', 'Chiedete se lo ripeterebbero a corte.'),
              choice('gold', 'Let them go. I’ll speak to Menas.', 'Lasciatele andare. Parlo con Menas.'),
            ]
          : [toLeo]),
      ),
    ),
    arch: stop(
      'Arcus Sacramenti',
      leo('Is he dead?', 'È morto?'),
      leo(
        'I meant Martin. They were carrying somebody up from the river with his coat over his face.',
        'Dicevo Martino. Portavano su uno dal fiume con la veste sulla faccia.',
      ),
      ask(
        leo(
          'If you’re going to see my brother, tell him I’ll be at the old temple. Just him, mind.',
          'Se vai da mio fratello digli che lo aspetto al tempio vecchio. Solo a lui, mi raccomando.',
        ),
        go('cloister', 'Find Maurus at San Modesto', 'Cerca Mauro a San Modesto'),
      ),
    ),

    cloister: stop(
      'Sanctus Modestus',
      monk(
        'I can give you the bishop’s own words. I had to scrape the wax off this morning. Hold the lamp low and you’ll see where I pressed too hard.',
        'Ti posso dare le parole esatte del vescovo. Stamattina ho raschiato via la cera. Tieni il lume basso e vedrai dove ho calcato troppo.',
      ),
      test('wax', scene('Move the light across the wood.', 'Sposta il lume sul legno.')),
      scene(
        '“Hand over the twelve captives at the west gate.”',
        '«Consegnate i dodici prigionieri alla porta occidentale».',
      ),
      monk(
        'Wido came for the letter himself. Usually he sends a boy. He stood over me while I scraped the tablet clean.',
        'La lettera è venuto a prenderla Guido di persona. Di solito manda un ragazzo. Mi è rimasto alle spalle finché non ho finito di raschiare la tavoletta.',
      ),
      ask(
        monk(
          'I’ll make you a copy. If I put my name on it I’ll have to go before the duke tonight. I’d rather go and get my brother.',
          'Te ne faccio una copia. Se la firmo devo presentarmi al duca stasera. Preferirei andare a prendere mio fratello.',
        ),
        choice('copy', 'Sign it. I’ll go and get Leo.', 'Firma. Vado io a prendere Leo.'),
        choice('erase', 'Leave it. Go and find him.', 'Lascia stare. Va’ a cercarlo.'),
      ),
    ),
    copy: stop(
      'Sanctus Modestus',
      ask(
        monk(
          'There. Go round by the theatre. They’ve got the horses out in the street.',
          'Ecco. Passa per il teatro. Hanno portato i cavalli in mezzo alla strada.',
        ),
        go('theatre', 'Cut through the theatre', 'Taglia per il teatro'),
      ),
    ),
    erase: stop(
      'Sanctus Modestus',
      ask(
        monk(
          'I’ll go by the lower road. Would you look in at the theatre? If Aldo’s there I’d like him to know about his son.',
          'Io faccio la strada di sotto. Tu passi dal teatro? Se c’è Aldo vorrei che sapesse del figlio.',
        ),
        go('theatre', 'Look for Aldo at the theatre', 'Cerca Aldo al teatro'),
      ),
    ),
    theatre: stop(
      'Theatrum',
      scene(
        'Aldo and Wido are talking under an arch. Neither has seen you.',
        'Aldo parla con Guido sotto un arco. Nessuno dei due ti ha visto.',
      ),
      line(
        'Aldo',
        'My son knows to come across first? You spoke to him yourself?',
        'Mio figlio lo sa che deve passare per primo? Gli hai parlato tu?',
      ),
      ask(
        wido(
          'Yes, Aldo. I spoke to him myself. By the second bell he’ll be well clear of the bridge. Then you can ride.',
          'Sì, Aldo. Gli ho parlato io. Al secondo rintocco avrà già passato il ponte da un pezzo. Allora puoi partire.',
        ),
        ...(publicOath || (copy && seen.has('warrant'))
          ? [
              choice(
                'stand',
                publicOath
                  ? 'Stop Aldo. Tell him who heard Gisulf swear.'
                  : 'Stop Aldo. Seal the copy in Gisulf’s name.',
                publicOath
                  ? 'Ferma Aldo. Digli chi ha sentito giurare Gisulfo.'
                  : 'Ferma Aldo. Metti il sigillo di Gisulfo sulla copia.',
              ),
            ]
          : []),
        go('baths', 'Follow Wido into the baths', 'Segui Guido alle terme'),
      ),
    ),
    stand: stop(
      'Theatrum',
      scene(
        'Wido walks out into the open. Aldo lets him go.',
        'Guido si allontana dal teatro. Aldo lo lascia andare.',
      ),
      aldo(
        publicOath
          ? 'The woman who held the book. Was it the miller’s widow? She’d walk up to the duke and say it to his face.'
          : 'That’s his seal. The wax is still warm. You’ve got some nerve.',
        publicOath
          ? 'Quella che reggeva il libro. Era la vedova del mugnaio? Quella va dal duca e glielo dice in faccia.'
          : 'È il suo sigillo. La cera è ancora calda. Ne hai di coraggio.',
      ),
      aldo(
        'Gisulf told me to have the horses ready before they even found Martin. He said if the Greeks came over in arms, I’d know what to do.',
        'Gisulfo mi ha fatto preparare i cavalli prima ancora che trovassero Martino. Ha detto che se i Greci passavano in armi sapevo cosa fare.',
      ),
      ask(
        aldo(
          'I’ll hold my men here. Go and find the boy who was down by the river. My brother saw him run into the old temple.',
          'Tengo qui i miei uomini. Va’ a cercare il ragazzo che era al fiume. Mio fratello l’ha visto entrare nel tempio vecchio.',
        ),
        go('isis', 'Look for Leo at the Iseum', 'Cerca Leo all’Iseo'),
      ),
    ),
    baths: stop(
      'Thermae',
      scene(
        'Wido stops just inside the baths. He used to teach you Latin here in the summer, when it was too hot to work at court.',
        'Guido si ferma appena dentro le terme. D’estate ti insegnava il latino qui, quando a corte faceva troppo caldo per lavorare.',
      ),
      wido('You might have called out. I’d have waited for you.', 'Potevi chiamarmi. Ti avrei aspettato.'),
      ask(
        wido(
          'You’ll see Gisulf before I do. I’d sooner he heard it from you.',
          'Vedrai Gisulfo prima di me. Preferisco che glielo dica tu.',
        ),
        choice('courier', 'What happened to Martin?', 'Cos’è successo a Martino?'),
        choice(
          'motive',
          'Why did you change the bishop’s letter?',
          'Perché hai cambiato la lettera del vescovo?',
        ),
      ),
    ),
    courier: stop(
      'Thermae',
      wido(
        'He read the order I’d forged. I had no idea he could read. All those years he brought me letters and stood there waiting for me to read them to him.',
        'Ha letto l’ordine falso. Non sapevo che sapesse leggere. Per anni mi ha portato lettere ed è rimasto lì in piedi ad aspettare che gliele leggessi io.',
      ),
      wido(
        'I offered him the whole purse. He put it in his bag and said we’d better take it back to the duke.',
        'Gli ho offerto tutta la borsa. L’ha messa nella bisaccia e mi ha detto che era meglio riportarla al duca.',
      ),
      wido(
        'I only meant to frighten him. The moment he began to struggle I let him up.',
        'Volevo solo spaventarlo. Appena ha cominciato a dibattersi gli ho lasciato tirar fuori la testa.',
      ),
      ask(
        wido('Twice, in fact.', 'Due volte, a dire il vero.'),
        go('isis', 'Go to Leo at the Iseum', 'Raggiungi Leo all’Iseo'),
      ),
    ),
    motive: stop(
      'Thermae',
      wido(
        'Last spring I went down to the bridge and bought six of our people back. I even had a meal with the officer afterwards.',
        'La primavera scorsa sono sceso al ponte e ho riscattato sei dei nostri. Dopo, l’ufficiale mi ha persino invitato a mangiare con lui.',
      ),
      wido(
        'This time he’s taken twelve. When the bishop sent me the terms, there was a little note for me. He asked after my wife.',
        'Stavolta ne ha presi dodici. Insieme alle condizioni che ha mandato al vescovo c’era un biglietto per me. Mi chiedeva di mia moglie.',
      ),
      wido(
        'Gisulf would have let them go again. So I wrote an order in the bishop’s name and gave Martin the watch money to carry with it.',
        'Gisulfo li avrebbe lasciati andare di nuovo. Così ho scritto un ordine a nome del vescovo. A Martino ho dato anche i soldi delle paghe.',
      ),
      ask(
        wido(
          'It worked. Aldo’s going to catch them on the bridge. I’d keep away from there if I were you.',
          'Ha funzionato. Aldo li prenderà sul ponte. Io al posto tuo starei alla larga.',
        ),
        go('isis', 'Go to Leo at the Iseum', 'Raggiungi Leo all’Iseo'),
      ),
    ),

    isis: stop(
      'Iseum',
      scene(
        'Leo is crouched behind a fallen statue. His sleeves are wet to the elbows.',
        'Leo è accovacciato dietro una statua caduta. Ha le maniche bagnate fino ai gomiti.',
      ),
      leo(
        seen.has('courier')
          ? 'He said he let him up? He did. The second time Martin got a hand on the bank.'
          : 'I saw Wido push Martin’s head under. He let him up once, then again. That time Martin got a hand on the bank.',
        seen.has('courier')
          ? 'Ha detto che l’ha lasciato respirare? È vero. La seconda volta Martino è riuscito ad aggrapparsi alla riva.'
          : 'Ho visto Guido spingere la testa di Martino sott’acqua. Gli ha lasciato riprendere fiato una volta, poi un’altra. Allora Martino si è aggrappato alla riva.',
      ),
      leo(
        'I was lying in the reeds. I could have taken his hand. I thought if I kept very still Wido would go away.',
        'Ero disteso fra le canne. Avrei potuto prendergli la mano. Pensavo che se stavo fermo fermo Guido se ne sarebbe andato.',
      ),
      leo('I waited till he went away.', 'Ho aspettato che se ne andasse.'),
      ask(
        leo(
          copy
            ? 'Will you take me to Ermena’s chapel? I don’t want to go home by the river.'
            : 'If you see my brother, tell him I’m going to Ermena’s chapel. Will you walk with me?',
          copy
            ? 'Mi accompagni alla cappella di Ermena? Non voglio tornare a casa lungo il fiume.'
            : 'Se vedi mio fratello digli che vado alla cappella di Ermena. Mi accompagni?',
        ),
        go('walnut', 'Come on. We’ll take the high road.', 'Vieni. Facciamo la strada di sopra.'),
      ),
    ),
    walnut: stop(
      chapel,
      line(
        'Ermena',
        copy
          ? 'Come over by the fire, Leo. Let me get that wet thing off you.'
          : 'Your brother’s gone to fetch you a dry tunic. Come and sit by the fire.',
        copy
          ? 'Vieni vicino al fuoco, Leo. Lascia che ti tolga questa roba bagnata.'
          : 'Tuo fratello è andato a prenderti una tunica asciutta. Siediti vicino al fuoco.',
      ),
      ask(
        leo(
          'The abbess sent me to watch the river. She’s waiting at Santi Quaranta. Will you tell her why I didn’t come back?',
          'È stata la badessa a mandarmi a sorvegliare il fiume. Mi aspetta ai Santi Quaranta. Glielo dici tu perché non sono tornato?',
        ),
        go('gallery', 'I’ll tell her. You stay here.', 'Glielo dico io. Tu resta qui.'),
      ),
    ),

    truce: stop(
      bridge,
      scene(
        'A horse stamps in the dark. You hear the second bell. The riders stay where they are.',
        'Al buio un cavallo batte lo zoccolo. Senti il secondo rintocco. I cavalieri restano fermi.',
      ),
      aldo(
        'That one there. With his shoes round his neck. That’s my son.',
        'Quello là. Con le scarpe al collo. È mio figlio.',
      ),
      line(
        t('Aldo’s son', 'Il figlio di Aldo'),
        'Father, where’s Wido? He came over this morning to count us. He told the officer to bring all his men.',
        'Padre, dov’è Guido? Stamattina è venuto a contarci. Ha detto all’ufficiale di portare tutti i suoi uomini.',
      ),
      ask(
        aldo(
          'He wanted me to see them coming armed. Give me the lamp. I’ll walk them back myself.',
          'Voleva che li vedessi arrivare in armi. Dammi il lume. Li riaccompagno io.',
        ),
        go('refuge', 'Walk the boys to San Pietro', 'Accompagna i ragazzi a San Pietro'),
      ),
    ),
    gallery: stop(
      'Porticus Romanae',
      scene(
        'Two women kneel just inside the gallery. They stop praying to listen as you come in.',
        'Due donne sono in ginocchio all’ingresso della galleria. Smettono di pregare appena sentono i tuoi passi.',
      ),
      sister(
        'Good. He can stay with Ermena tonight. Here, take the lantern. I’ve paid the Greeks. They’ll bring the boys across the bridge tonight.',
        'Bene. Stanotte può restare da Ermena. Prendi la lanterna. Ho pagato i Greci. Stasera fanno passare i ragazzi sul ponte.',
      ),
      sister(
        'The duke’s mother founded our house. He still thinks the wool is his to sell. I’ve had his steward here twice today.',
        'La madre del duca fondò il nostro monastero. Lui crede ancora di poter vendere la nostra lana. Oggi il suo fattore è già venuto due volte.',
      ),
      sister(
        seen.has('motive')
          ? 'He means to catch them on the bridge? He came here this morning to ask which of the boys would come over first.'
          : 'Wido told Aldo his son would come over first? He came to ask me that very thing this morning.',
        seen.has('motive')
          ? 'Vuole prenderli sul ponte? Stamattina Guido è venuto qui a chiedermi chi dei ragazzi sarebbe passato per primo.'
          : 'Guido ha detto ad Aldo che suo figlio sarebbe passato per primo? Stamattina è venuto a chiedere proprio questo a me.',
      ),
      sister(
        'They’ll ring at San Pietro when the boys start across. You’ll hear a low bell, a high one, then the low one again when the last boy is safe.',
        'A San Pietro suoneranno appena i ragazzi mettono piede sul ponte. Prima la campana grave, poi quella acuta. Di nuovo la grave quando è in salvo anche l’ultimo.',
      ),
      test('bells', scene('Repeat the signal.', 'Ripeti il segnale.')),
      ask(
        sister(
          held
            ? 'You stopped him? Thank God. His boy’s seventeen. He’ll be the last one over.'
            : 'I told him the youngest go first. Aldo’s son is seventeen. If his father rides on the second bell he’ll meet him halfway.',
          held
            ? 'L’hai fermato? Grazie a Dio. Suo figlio ha diciassette anni. Passerà per ultimo.'
            : 'Gli ho detto che passano prima i piccoli. Il figlio di Aldo ha diciassette anni. Se il padre parte al secondo rintocco se lo trova davanti a metà ponte.',
        ),
        go(
          held ? 'truce' : 'crossing',
          'Take the lantern to Ponte Leproso',
          'Porta la lanterna a Ponte Leproso',
        ),
      ),
    ),
    crossing: stop(
      bridge,
      scene(
        'The first boy comes across on a man’s shoulders. He’s asleep.',
        'Il primo arriva sulle spalle di un uomo. Dorme.',
      ),
      scene(
        'At the second bell Aldo rides into the escort. The boys scatter. You hear somebody go into the water.',
        'Al secondo rintocco Aldo piomba sulla scorta. I ragazzi si disperdono. Senti qualcuno cadere in acqua.',
        'riders',
      ),
      ask(
        scene(
          'Aldo’s son is hanging by his hands from the parapet. Below him, Wido slips past the guards into the reeds.',
          'Il figlio di Aldo è appeso al parapetto. Sotto di lui Guido sfugge alle guardie e si infila fra le canne.',
          'riders',
        ),
        choice('save', 'Shine the light on the boy', 'Fa’ luce sul ragazzo'),
        choice('catch', 'Show the guards where Wido is', 'Indica Guido alle guardie'),
      ),
    ),
    save: stop(
      bridge,
      ask(
        scene(
          'Aldo gets hold of his son’s belt and heaves him over. The low bell sounds again. The guards have lost Wido.',
          'Aldo afferra il figlio per la cintura e lo tira su. Suona di nuovo la campana grave. Le guardie hanno perso di vista Guido.',
          'riders',
        ),
        go('refuge', 'Follow the boys to San Pietro', 'Segui i ragazzi a San Pietro'),
      ),
    ),
    catch: stop(
      bridge,
      ask(
        scene(
          'The guards drag Wido up the bank. When you turn back, Aldo is in the water, calling for his son.',
          'Le guardie trascinano Guido a riva. Quando ti volti, Aldo è in acqua e chiama il figlio.',
          'riders',
        ),
        go('refuge', 'Check the count at San Pietro', 'Va’ a vedere quanti sono arrivati a San Pietro'),
      ),
    ),
    refuge: stop(
      'Sanctus Petrus',
      scene(
        rescued
          ? 'The mothers have crowded into the cloister. The abbess is trying to count the boys.'
          : 'Eleven boys in the cloister. The bell rope is still in the sister’s hand.',
        rescued
          ? 'Le madri si accalcano nel chiostro. La badessa cerca di contare i ragazzi.'
          : 'Undici ragazzi nel chiostro. La monaca ha ancora in mano la corda della campana.',
      ),
      ...signed(
        nephew(
          'Aldo’s brother came for me. My uncle showed him the list and he let go of me. Is it true they closed the shop?',
          'Il fratello di Aldo è venuto a prendermi. Mio zio gli ha mostrato l’elenco e quello mi ha lasciato andare. È vero che hanno chiuso la bottega?',
        ),
        nephew(
          'They had me by the sleeves till the abbess showed them what Paulus wrote. Is he still here? I’d like to thank him.',
          'Mi tenevano per le maniche finché la badessa non gli ha fatto vedere cos’ha scritto Paolo. È ancora qui? Vorrei ringraziarlo.',
        ),
      ),
      sister(
        rescued
          ? 'All twelve. Will you please make that tall one sit down? I’ve counted him three times.'
          : 'Aldo says to send men downstream. He’s going back in as soon as he’s got his boots off.',
        rescued
          ? 'Tutti e dodici. Mi fai sedere quello alto, per piacere? L’ho contato tre volte.'
          : 'Aldo chiede di mandare degli uomini più a valle. Appena si toglie gli stivali torna in acqua.',
      ),
      ask(
        sister(
          'Gisulf wants you back at court. I’ll send word if we hear anything.',
          'Gisulfo ti vuole a corte. Se ci sono novità te lo faccio sapere.',
        ),
        go('judgment', 'Tell the duke what happened', 'Torna dal duca a riferire'),
      ),
    ),

    judgment: stop(
      court,
      !witness && !seen.has('spare')
        ? scene(
            'The duke has called the court together to hear your account of the fighting at the bridge.',
            'Il duca ha riunito la corte per sentire il tuo resoconto dello scontro al ponte.',
          )
        : scene(
            witness
              ? 'Ansprand is waiting at the door. He goes in with you.'
              : 'The clerk asks who was at the gate. You leave the line blank.',
            witness
              ? 'Ansprando ti aspetta alla porta. Entra con te.'
              : 'Lo scrivano chiede chi era di guardia alla porta. Lasci la riga in bianco.',
          ),
      ...signed(
        natan(
          'My lord, they’ve put a lock on my shop. My daughter can’t get in to put the fire out.',
          'Signore, hanno messo un lucchetto alla bottega. Mia figlia non riesce a entrare a spegnere il fuoco.',
        ),
        clerk(
          'They’ve given my desk to Aldo’s brother, my lord. He’s asked me to stay on until he finds somebody to do the writing.',
          'Signore, hanno dato il mio posto al fratello di Aldo. Mi ha chiesto di restare finché trova qualcuno che scriva.',
        ),
      ),
      duke(
        rescued
          ? held
            ? 'The Greeks are home. Wido went with them. Aldo would like me to explain why I had the horses out so early.'
            : 'I’ve got Aldo and his son here. Wido’s gone. Three of my men are hurt and the Greeks want to know who gave the order to attack.'
          : 'Wido’s under guard. Aldo’s still looking for his son. The Greeks want to know who gave the order to attack.',
        rescued
          ? held
            ? 'I Greci sono tornati a casa. Guido è andato con loro. Aldo vuole sapere perché ho fatto preparare i cavalli così presto.'
            : 'Ho qui Aldo e suo figlio. Guido è scappato. Ho tre feriti e i Greci vogliono sapere chi ha dato l’ordine di attaccare.'
          : 'Guido è sotto guardia. Aldo cerca ancora suo figlio. I Greci vogliono sapere chi ha dato l’ordine di attaccare.',
      ),
      duke(
        publicOath
          ? 'The miller’s widow’s here. She brought the very book I swore on. There’s still oil on the cover.'
          : held
            ? 'You used my seal. If I disown that order, you’ll hang. I haven’t decided yet.'
            : 'Yes, I promised them safe conduct under the iron crown. I also told Aldo to saddle up.',
        publicOath
          ? 'È qui la vedova del mugnaio. Ha portato il libro su cui ho giurato. Sulla coperta c’è ancora l’olio.'
          : held
            ? 'Hai usato il mio sigillo. Se rinnego quell’ordine, ti impiccano. Non ho ancora deciso.'
            : 'Sì, ho garantito il passaggio sotto la corona di ferro. E ho anche detto ad Aldo di sellare i cavalli.',
      ),
      duke(
        'Pavia wants me to send men north to keep a child on the throne. If I’m at war with Naples, I can keep every one of them here.',
        'Da Pavia mi chiedono uomini per tenere un bambino sul trono. Se sono in guerra con Napoli, posso tenermeli tutti qui.',
      ),
      duke(
        'The men in the yard think the bishop sold them to the emperor. They’ve sent for a priest to hear his last confession.',
        'Quelli in cortile credono che il vescovo li abbia venduti all’imperatore. Hanno mandato a chiamare un prete per l’ultima confessione.',
      ),
      ask(
        duke(
          'I’ll need a new keeper of the seal. If you want the place, tell me what you’d have me say to those men.',
          'Mi servirà un nuovo custode del sigillo. Se vuoi il posto, dimmi cosa devo dire a quelli là fuori.',
        ),
        choice(
          'iron',
          'Blame the emperor. I’ll take the seal.',
          'Date la colpa all’imperatore. Accetto il posto.',
        ),
        choice(
          'peace',
          held
            ? 'Send the riders home. I’ll tell you the rest in private.'
            : 'Call a truce. I’ll tell you the rest in private.',
          held
            ? 'Rimandate a casa i cavalieri. Il resto ve lo dico in privato.'
            : 'Chiedete una tregua. Il resto ve lo dico in privato.',
        ),
        ...(copy || witness || !rescued || publicOath
          ? [choice('truth', 'Let me speak to them myself.', 'Lasciate parlare me.')]
          : []),
      ),
    ),
    iron: stop(
      court,
      duke(
        'Very well. Leave out what I said in church. The emperor sent gold to buy the watch. Write that down and put my seal on it.',
        'E sia. Tralascia quello che ho detto in chiesa. L’imperatore ha mandato dell’oro per corrompere le guardie. Scrivilo e mettici il mio sigillo.',
      ),
      ...signed(
        duke(
          'Open Natan’s shop. We’ll need him to dye the cloaks. He can wait for his money till we get back.',
          'Riaprite la bottega di Natan. Ci servirà per tingere i mantelli. Per i soldi può aspettare che torniamo.',
        ),
        duke(
          'Give Paulus his desk back. Have him draw up the levy.',
          'Ridate a Paolo il suo posto. Che prepari l’elenco degli uomini da chiamare alle armi.',
        ),
      ),
      scene(
        publicOath
          ? 'The miller’s widow waits until the last rider is gone. Then she asks the priest to tell the men in the yard what she saw.'
          : 'By the time the order is read out in the yard, the first riders have already left for the coast.',
        publicOath
          ? 'La vedova del mugnaio aspetta che sia partito anche l’ultimo cavaliere. Poi chiede al prete di raccontare agli uomini in cortile quello che ha visto.'
          : 'Quando leggono l’ordine in cortile, i primi cavalieri sono già partiti per la costa.',
      ),
    ),
    peace: stop(
      court,
      duke(
        'I’ll tell them the bishop paid for the prisoners with my consent. They’ll believe that. Leave me the letter.',
        'Dirò che il vescovo ha pagato il riscatto col mio consenso. A questo crederanno. Lasciami la lettera.',
      ),
      ...signed(
        duke(
          'Take my cloak down to Natan. If the shop’s still locked, break it open.',
          'Porta il mio mantello a Natan. Se la bottega è ancora chiusa, forza la porta.',
        ),
        duke(
          'The bishop needs a copyist. There’s a place for Paulus if he wants it. He’ll earn less.',
          'Al vescovo serve un copista. Se Paolo vuole, un posto c’è. La paga è più bassa.',
        ),
      ),
      scene(
        'The riders go home. A letter leaves for Rome in the bishop’s hand. In the morning you’re asked to witness the payment of a pension to Martin’s wife. The cause of death is given as an accident.',
        'I cavalieri tornano a casa. Parte per Roma una lettera di pugno del vescovo. Al mattino ti chiamano a testimoniare il versamento di un sussidio alla vedova di Martino. Nell’atto si legge che è morto per disgrazia.',
      ),
    ),
    truth: stop(
      court,
      scene(
        publicOath
          ? 'The miller’s widow opens the Gospel book. She repeats the duke’s promise. He takes off his ring and asks her to start again, slowly.'
          : copy
            ? 'You read out both letters. The bishop passes the signed copy down to the men at the door.'
            : witness
              ? 'Ansprand admits he lied under oath. He tells the court who took the pay and who went down to the river with Martin.'
              : 'You tell the court what Leo saw. Wido asks if the boy is here.',
        publicOath
          ? 'La vedova del mugnaio apre il Vangelo. Ripete la promessa del duca. Lui si sfila l’anello e le chiede di ricominciare, piano.'
          : copy
            ? 'Leggi le due lettere. Il vescovo fa passare la copia firmata fino agli uomini sulla porta.'
            : witness
              ? 'Ansprando ammette di aver giurato il falso. Dice chi ha preso le paghe e chi è sceso al fiume con Martino.'
              : 'Racconti quello che Leo ha visto dalla riva. Guido chiede se il ragazzo è presente.',
      ),
      duke(
        'Write down that I gave my word under the iron crown. Send a copy to the pope. And one to Pavia. They’ll be wanting those men.',
        'Scrivi che ho dato la mia parola sotto la corona di ferro. Manda una copia al papa. E una a Pavia. Rivorranno quegli uomini.',
      ),
      ...signed(
        duke(
          'Give Natan the key. Bring me the man who locked that door.',
          'Da’ la chiave a Natan. Portami chi ha chiuso quella porta.',
        ),
        duke(
          'Paulus, sit down. I want you to take this down in Latin. You can read it back to them in Lombard.',
          'Paolo, siediti. Scrivi tutto in latino. Poi glielo rileggi in longobardo.',
        ),
      ),
      scene(
        rescued
          ? 'Gisulf sends men to bring Wido back. Martin’s wife asks to be present when they question him. The clerk writes down her request.'
          : 'The clerk asks Wido to give his name. Wido leans over to see what the man has written.',
        rescued
          ? 'Gisulfo manda a cercare Guido. La moglie di Martino chiede di assistere all’interrogatorio. Lo scrivano prende nota della richiesta.'
          : 'Lo scrivano chiede a Guido come si chiama. Guido si sporge per vedere cosa ha scritto.',
      ),
    ),
  };
}
