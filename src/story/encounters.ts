// Italian is the writing language. Captions, choices and the actor's Latin
// belong together so a change of language can never change the story graph.
import type { Part } from './blocking';
import { t } from './copy';

type Words = readonly [italiano: string, english: string];
export const read = ([it,en]: Words) => t(en,it);
export type Sound = 'audience' | 'tack' | 'vellum' | 'silver' | 'toll' | 'wick' | 'scratch' | 'oath';
export type Beat = { words: Words; actor?: number; latin?: string; sound?: Sound };
export type Person = { part: Part; name: Words; voice: string };
export type Episode = {
  place: string;
  cast: Person[];
  lines: Beat[];
  replies?: { label: Words; to: string }[];
};
export type Encounter = { id: string; title: Words; hook: Words; scenes: Record<string, Episode> };
const person = (part: Part, voice: string, it: string, en = it): Person => ({part,voice,name:[it,en]});
const n = (it: string, en: string, sound?: Sound): Beat => ({ words:[it,en], sound });
const v = (actor: number, it: string, en: string, latin: string, sound?: Sound): Beat =>
  ({actor, words:[it,en], latin, sound});
const reply = (to:string,it:string,en:string) => ({label:[it,en] as Words,to});
const at = (place:string,...cast:Person[]) => (lines: Beat[], ...replies: NonNullable<Episode['replies']>):Episode =>
  ({place,cast,lines,replies});

const field = at('Coemeterium Langobardorum', person('mother','f','Gundelinda','Gundelinda'));
const seats = at('Theatrum', person('spinner','s','Lucia'));
const wedding = at('Synagoga', person('bride','s','Sara','Sarah'),person('natan','b','Natan','Nathan'),person('wido','m','Lo sposo','The groom'));
const sickroom = at('Medicus', person('physician','d','Cosma','Cosmas'),person('kinswoman','f','Elena','Helena'));
const bridge = at('Pons Leprosus', person('leper','m','Orso','Ursus'));
const market = at('Forum', person('menas','d','Menas'),person('smith','b','L’orafo','The goldsmith'));
const library = at('Sanctus Modestus',person('maurus','b','Frate Teodoro','Brother Theodore'));
const gate = at('Porta Aurea',person('rider','m','Il mercante di cavalli','The horse dealer'),person('son','m','Il figlio','The dealer’s son'),
  person('baian','m','Baian'),person('martin','b','Martino','Martin'),person('severus','m','Severo','Severus'));
const cup = at('Sancta Maria',person('sesuald','m','Zio Agilulfo','Uncle Agilulf'),person('bishop','b','Il vescovo','The bishop'));
const quarry = at('Iseum',person('burner','d','Pietro','Peter'));
const chapel = at('Sanctus Hilarius',person('deusdedit','m','Frate Deusdedit','Brother Deusdedit'));
const wood = at('Tugurium',person('lamp','s','La donna col lume','The woman with the lamp'),
  person('spinner','s','La giovane','The young woman'),person('mother','f','L’anziana','The older woman'));

export const encounters: Encounter[] = [
  {
    id:'doves', title:['Le colombe di legno','The Wooden Doves'],
    hook:['Gundelinda ha cacciato dal campo gli uomini che tuo padre aveva mandato a piantare un palo per suo figlio.','Gundelinda has driven off the men your father sent to raise a pole for her son.'],
    scenes:{
      start:field([
        n('Per molti anni credetti che le colombe del nostro camposanto si voltassero col vento. Una sera di gran vento, appunto, mi avvidi che guardavano tutte in direzioni diverse.',
          'For years I supposed the doves in our burial ground to be weathercocks. It was on an evening of considerable wind that I first observed how variously they faced.'),
        n('Ognuna guarda il paese dove giace un longobardo che i suoi non poterono riportare a casa.',
          'Each looks toward the country where a Lombard lies whom his people could never bring home.'),
        v(0,'Ti manda tuo padre? Digli che il legno glielo pago. Il palo se lo riporti a casa.',
          'Has your father sent you? Tell him I’ll pay for the wood. He can have the pole back.',
          'Pater tuus te misit? Dic ei me lignum soluturam esse. Palum recipiat.'),
      ],reply('news','Chi vi ha portato la notizia?','Who brought you the news?'),reply('dream','Perché non volete la colomba?','Why won’t you have the dove?')),
      news:field([
        v(0,'Uno dei suoi. Dice che l’ha sepolto in Sicilia. Gli ho chiesto a quale piede gli mancava un dito.',
          'One of his own men. Says he buried him in Sicily. I asked him which foot my boy had a toe missing from.',
          'Unus ex suis. Ait se eum in Sicilia sepelivisse. Rogavi quo pede filio meo digitus deesset.'),
        v(0,'Lo sapeva. Ma senti cos’è successo stanotte.','He knew. But listen to what happened last night.',
          'Sciebat. Sed audi quid hac nocte acciderit.'),
      ],reply('dream','Vi ascolto.','Go on.')),
      dream:field([
        v(0,'Stanotte è venuto al mio letto e mi ha chiesto di fargli posto. Da piccolo faceva così quando tuonava.',
          'He came to my bed last night and asked me to move over. He used to do that as a child when it thundered.',
          'Hac nocte ad lectum meum venit et locum sibi petivit. Puer hoc faciebat cum tonabat.'),
        v(0,'Se gli mettete quella bestiola a guardare la Sicilia, come fa a tornare fin qui?',
          'If you set that little creature looking out towards Sicily, how ever will he find his way back here?',
          'Si avem illam ad Siciliam vertitis, quomodo huc redibit?'),
      ],reply('wait','Il palo può aspettare.','The pole can wait.'),reply('raise','Lasciate che gli facciano onore.','Let them honour him.')),
      wait:field([v(0,'Allora di’ ai tuoi di portarlo sotto la tettoia. A lasciarlo nell’erba si guasta.',
        'Then tell your men to put it under cover. It’ll spoil lying in the grass.',
        'Iube ergo tuos sub tecto eum ponere. In herba putrescet.')]),
      raise:field([n('Acconsentì purché la colomba la sistemassi io. Mi fece girare il becco un poco più a destra, poi ancora un poco. Dalla cima del palo vedevo il tetto di casa sua.',
        'She consented on condition that I set the bird myself. A little to the right, she said, and then a little more. From the top of the pole I could see the roof of her house.')]),
    },
  },
  {
    id:'theatre',title:['Gli abitanti del teatro','The Tenants of the Theatre'],
    hook:['Lucia non vuole più dormire sotto le gradinate. Ti prega di restare con lei pochi istanti.','Lucia will no longer sleep beneath the tiers. She wants you to stay with her a little while.'],
    scenes:{
      start:seats([
        n('Il canone che i conciatori pagavano a mio padre per la casa comprendeva, così diceva l’atto latino, l’uso di sei archi e di una scala. Dove andasse a finire la scala non lo sapeva più nessuno.',
          'The tanners’ rent included, according to the Latin deed, the use of six arches and a stair. Where the stair ended was a matter on which the deed was silent, and the tenants no better informed.'),
        v(0,'Li senti?','Can you hear them?','Audis eos?'),
      ],reply('listen','Chi?','Who?')),
      listen:seats([
        v(0,'Aspetta.','Wait.','Exspecta.'),
        n('','', 'audience'),
        v(0,'Tutte le sere. Da Pasqua.','Every evening. Since Easter.','Omni vespere. A Pascha.'),
      ],reply('more','E quando fanno silenzio?','And when they fall quiet?'),reply('again','Fammi sentire un’altra volta.','Let me listen again.')),
      again:seats([n('','','audience')],reply('more','E dopo?','What happens after that?')),
      more:seats([
        v(0,'Ieri il piccolo s’è messo a piangere. Qualcuno da lassù ha fatto «ssst», piano piano, finché non s’è riaddormentato.',
          'The little one cried last night. Somebody up there went ‘shhh’, ever so softly, till he fell asleep again.',
          'Heri parvulus flevit. Aliquis desuper ore silentium ei imperavit. Sic.'),
        v(0,'Ci lasci dormire al frantoio? Anche solo per stanotte.','May we sleep in the oil mill? Just for tonight.',
          'Licetne nobis in torculari dormire? Hac una nocte.'),
      ],reply('mill','Ecco la chiave. Tenetela finché vi serve.','Here’s the key. Keep it as long as you need it.'),reply('stay','Rimango qui con voi.','I’ll stay here with you.')),
      mill:seats([n('Mi sorpresi a camminare in punta di piedi quando già da un pezzo ero uscito dal teatro. Avevo i calzari in mano.',
        'I caught myself going on tiptoe on the way home. I was already in the street, and had taken off my shoes.')]),
      stay:seats([v(0,'Allora vieni a sederti qui, vicino a me. I gradini lasciali liberi.','Then sit here by me. Leave the steps clear.',
        'Hic ergo sede iuxta me. Gradus vacuos relinque.')]),
    },
  },
  {
    id:'sara', title:['Le nozze di Sara','The Wedding of Sarah'],
    hook:['Domani si sposa la figlia di Natan. Ha mandato a chiederti una cavalla sellata.','Nathan’s daughter is to be married tomorrow. She has sent to borrow a saddled mare.'],
    scenes:{
      start:wedding([
        n('Da bambini Sara mi batteva quasi sempre agli astragali. La rividi alla vigilia delle nozze, quando mi fece chiedere, per mezzo del fratellino, una cavalla che reggesse fino a Napoli.',
          'As children Sarah and I played at knucklebones, to my almost invariable loss. I next saw her on the eve of her wedding, when her little brother came asking for a mare that would hold out as far as Naples.'),
        v(1,'Lo sposo è venuto da Salerno coi due figli. È già qui anche il rabbino. Chiedile dov’è andata a finire la dote.',
          'The bridegroom’s come from Salerno with his two boys. The rabbi’s here already. Ask her where the dowry’s gone.',
          'Sponsus Salerno cum duobus filiis venit. Iam adest et rabbi. Roga eam ubi dos sit.'),
        v(0,'È tutta di sopra, papà. Conta pure le lenzuola.','It’s all upstairs, Father. Go on, count the sheets.',
          'Omnia sunt supra, pater. Numera linteamina.'),
        v(0,'Te ne ricordi di quel ragazzo che tingeva la lana con noi? Mi aspetta a Napoli. Ho qui le sue lettere.',
          'Do you remember the lad who dyed wool with us? He’s waiting for me in Naples. I have his letters here.',
          'Meministi pueri qui lanam nobiscum tingebat? Neapoli me exspectat. Epistulas eius habeo.'),
      ],reply('read','Le hai fatte leggere a tuo padre?','Has your father read them?'),reply('groom','L’hai detto allo sposo?','Have you told the bridegroom?')),
      read:wedding([v(1,'Le ho lette io per primo. A ogni lettera le promette che verrà dopo la Pasqua. E sono già passate tre Pasque.',
        'I read them first. Every letter says he’ll come after Passover. We’ve had three Passovers.',
        'Ego primus legi. Semper promittit se post Pascha venturum. Iam tria Paschata transierunt.')],
        reply('ask','Sara, cosa vuoi che faccia?','Sarah, what do you want me to do?')),
      groom:wedding([v(0,'Sì. Ha mandato i figli a sorvegliare la stalla. È per questo che mi serve la tua cavalla.',
        'Yes. He’s set his sons to watch the stable. That’s why I need your mare.',
        'Ita. Filios ad stabulum custodiendum misit. Ideo equa tua mihi opus est.')],
        reply('ask','E se il ragazzo non ci fosse?','What if the boy isn’t there?')),
      ask:wedding([v(0,'A Napoli ho una zia. Se anche dovessi restare da lei tutta la vita, domattina quell’uomo io non lo sposo.',
        'I have an aunt in Naples. Even if I stay with her the rest of my life, I won’t marry that man tomorrow.',
        'Amita mihi est Neapoli. Etiam si semper apud eam maneam, cras illi viro non nubam.')],
        reply('mare','La cavalla è tua. Ti do anche un uomo per la strada.','Take the mare. I’ll send a man with you.'),
        reply('tell','Natan, vengo con te a dirlo allo sposo.','Nathan, I’ll go with you to tell him.')),
      mare:wedding([v(1,'Aspetta, Sara. Tua madre ti ha cucito le monete nell’orlo. Se ti bagni, non dare il vestito a nessuno da asciugare.',
        'Wait, Sarah. Your mother sewed the coins into the hem. If you get wet, don’t let anyone take your dress to dry.',
        'Exspecta, Sara. Mater nummos in ora vestis consuit. Si madueris, nemini vestem siccandam da.')]),
      tell:wedding([
        v(2,'I ragazzi sono ancora alla stalla. Li mando a casa?','My boys are still at the stable. Shall I send them home?',
          'Pueri adhuc in stabulo sunt. Domum eos mittam?'),
        v(1,'Sì. E di’ a tua madre che vengo io a parlarle.','Yes. Tell your mother I’ll come and speak to her.',
          'Ita. Dic matri tuae me ad eam venturum esse.'),
        n('Per tutta la strada Natan s’era preparato un discorso. Ora si chinò a slacciarsi un sandalo. Dovetti dire io allo sposo che Sara non lo voleva.',
          'All the way there Nathan had been rehearsing a speech. Now he bent down to unfasten a sandal. It fell to me to tell the bridegroom that Sarah would not have him.'),
      ]),
    },
  },
  {
    id:'theodora',title:['Il male di Teodora','The Malady of Theodora'],
    hook:['Tua zia ha fatto venire da Napoli un medico greco. Ora ha paura di lasciarlo solo con tua cugina.','Your aunt sent to Naples for a Greek physician. Now she is frightened to leave him alone with your cousin.'],
    scenes:{
      start:sickroom([
        n('La prima volta che udii mia cugina parlare nel sonno mi parve che recitasse le litanie. Ebbi agio, durante l’accesso, di trascrivere su una tavoletta undici nomi.',
          'The first time I heard my cousin talk in her sleep I fancied she was saying the litany. The seizure allowed me leisure enough to set down eleven names on a tablet.'),
        v(1,'Erano tutti del nostro vicolo. Li abbiamo sepolti a San Pietro l’anno della febbre.',
          'They all lived in our lane. We buried them at San Pietro the year of the fever.',
          'Omnes in vico nostro habitabant. Ad sanctum Petrum eos sepelivimus anno febris.'),
        v(0,'A che ora comincia? Prima di cena o dopo?','When does it come on? Before supper or after?',
          'Qua hora incipit? Ante cenam an post?'),
        v(1,'Appena le sciolgo i capelli. Oggi non gliel’ho fatto.','As soon as I let down her hair. Today I left it up.',
          'Ut primum capillos eius solvo. Hodie non solvi.'),
      ],reply('lead','Cosma, che cos’avete trovato?','Cosmas, what did you find?')),
      lead:sickroom([
        v(0,'Ho trovato questa lamina di piombo cucita nel guanciale. Chi ti ha insegnato a leggere il greco?',
          'This bit of lead was sewn into the pillow. Who taught you to read Greek?',
          'Haec lamina plumbea in cervicali consuta erat. Quis te Graece legere docuit?'),
        n('Conoscevo appena le lettere. Eppure, spianato il piombo, vi lessi il nome di Teodora e il terzo della mia lista, scritto con lo stesso errore che avevo fatto io.',
          'I scarcely knew the letters. Yet in the thrice-folded lead I made out Theodora’s name and the third on my own list, with the very fault in spelling I had made myself.','vellum'),
        v(0,'Voglio vedere come le viene il male. Sua madre vuole che prima torni il prete.',
          'I want to see a seizure. Her mother wants the priest back first.',
          'Ipse morbum videre volo. Mater prius sacerdotem revocare vult.'),
      ],reply('wait','Aspettiamo il prete.','Wait for the priest.'),reply('loose','Zia, scioglile i capelli. Rimango anch’io.','Aunt, let her hair down. I’ll stay.')),
      wait:sickroom([v(0,'Allora manda a prendere anche il diacono. La notte scorsa il prete da solo non riusciva a tenerla.',
        'Then send for the deacon too. The priest couldn’t hold her by himself last night.',
        'Mitte ergo et pro diacono. Nocte praeterita sacerdos solus eam tenere non potuit.')]),
      loose:sickroom([n('Teodora dormì placidamente per tutto il tempo che sua madre impiegò a disfarle le trecce. Fu Cosma, con mio indicibile sollievo, a chiedere che si chiamasse il prete.',
        'Theodora slept quite peacefully all the while her mother was undoing the plaits. It was Cosmas, to my inexpressible relief, who asked us to send for the priest.')]),
    },
  },
  {
    id:'bridge',title:['La casa di là dal ponte','The House Beyond the Bridge'],
    hook:['Orso, che ti insegnò a cavalcare, vive ora fra i lebbrosi. Si sposa sua figlia e ha bisogno di te.','Ursus, who taught you to ride, lives among the lepers now. His daughter is getting married and he needs you.'],
    scenes:{
      start:bridge([
        n('Della gente che abitava di là dal ponte conoscevo assai bene la grafia. Per due anni, a San Modesto, avevo copiato le loro suppliche. Non ne avevo mai visto uno in faccia.',
          'I knew a good deal about the handwriting of the people beyond the bridge. At San Modesto I had spent two years copying their petitions. I had never seen a single one of their faces.'),
        v(0,'Non mi riconosci? Sei caduto da quella cavallina bianca e t’ho portato in spalla fin quasi a casa.',
          'Don’t you know me? You fell off that little white mare and I carried you on my shoulders nearly all the way home.',
          'Nonne me agnoscis? De parva equa alba cecidisti. Ego te umeris paene domum portavi.'),
        n('Era Orso. L’autunno prima avevo assistito alla divisione dei suoi beni. Mi avevano dato la sella.',
          'It was Ursus. The previous autumn I had been present at the division of his property. I had been given the saddle.'),
        v(0,'Si sposa mia figlia. Le ho fatto un pettine di bosso. Sua madre dice che se glielo mando lo brucia.',
          'My daughter’s getting married. I’ve made her a boxwood comb. Her mother says she’ll burn it if I send it.',
          'Filia mea nubit. Pectinem e buxo ei feci. Mater ait se eum crematuram si miserim.'),
      ],reply('wish','Vorresti che glielo portassi io?','Shall I take it to her?')),
      wish:bridge([v(0,'Vorrei vederla. Se prendono la strada del mulino, da qui la vedo benissimo.',
        'I’d like to see her. If they take the mill road I can see her quite well from here.',
        'Eam videre volo. Si via molendini eunt, hinc eam bene videbo.')],
        reply('mill','Farò passare il corteo per il mulino.','I’ll bring the wedding party past the mill.'),
        reply('alone','Le chiedo se vuole venire qui da sola.','I’ll ask if she wants to come here alone.')),
      mill:bridge([v(0,'Dille che sarò qui con la tunica buona. Quella gialla. Così mi distingue dagli altri.',
        'Tell her I’ll be here in my good tunic. The yellow one. She’ll know which of us I am.',
        'Dic ei me hic in optima tunica fore. In flava. Sic me inter ceteros agnoscet.')]),
      alone:bridge([n('Quando le dissi dove l’avrebbe aspettata, mi descrisse con grande esattezza il sentiero, il fico e la pietra sulla quale suo padre sedeva ogni pomeriggio.',
        'When I told her where he would wait, she described to me with great exactness the path, the fig tree, and the stone on which her father sat every afternoon.')]),
    },
  },
  {
    id:'gold',title:['Il naso dell’imperatore','The Emperor’s Nose'],
    hook:['Tua madre vuole la seta di un mercante greco. Il greco non vuole il vostro oro.','Your mother wants a Greek merchant’s silk. The Greek won’t take your gold.'],
    scenes:{
      start:market([
        n('Per comprare a mia madre due braccia di seta mi occorse l’intero pomeriggio. Parte della difficoltà dipendeva dall’aver noi longobardi conservato, sulla moneta, l’effigie dell’imperatore a cui avevamo tolto la città.',
          'The purchase of two lengths of silk for my mother occupied the greater part of an afternoon. We Lombards had retained upon our money the likeness of the emperor from whose people we had taken the city.'),
        v(0,'Giustiniano. Qui gli hanno lasciato il naso. Gliel’hanno tagliato cinque anni fa e ancora me lo danno di resto.',
          'Justinian. Well, they’ve left him his nose. They cut it off five years ago and I still get him in change.',
          'Iustinianus. Nasum adhuc habet! Quinque anni sunt ex quo amputaverunt ei nasum, et adhuc in nummis ad me venit.','silver'),
        v(0,'La moneta è leggera. Prova tu. Una per palmo.','It’s light. Try it yourself. One in each palm.',
          'Levis est nummus. Proba tu. Singulos in utraque manu tene.'),
        v(1,'E la seta? Hai guardato la seta contro luce?','And the silk? Have you held it up to the light?',
          'Et sericum? Contra lucem aspexisti?'),
      ],reply('silk','Menas, stendi il panno.','Menas, spread it out.')),
      silk:market([
        n('Dove la pezza era stata ripiegata con tanto garbo, vidi benissimo, attraverso la seta, le unghie nere dell’orafo.',
          'Along the very fold which Menas had arranged with such nicety I could distinguish through the silk the black of the goldsmith’s nails.'),
        v(0,'Tua madre quanta ne voleva? Se taglio via la parte lisa, ce n’è ancora per due maniche.',
          'How much did your mother want? If I cut away the worn bit, there’s enough for two sleeves.',
          'Quantum mater tua volebat? Si partem tritam abscido, duabus manicis sufficit.'),
      ],reply('deal','Per due maniche ti basta la moneta leggera.','For two sleeves you can take the light coin.'),
        reply('back','Torno con mia madre.','I’ll come back with my mother.')),
      deal:market([v(0,'Affare fatto. Tieni, portale anche il ritaglio. Ci fodera la borsetta.',
        'Done. Here, take her the offcut too. She can line her purse with it.',
        'Convenit. Tolle et quod restat. Inde sacculum suum vestiat.')]),
      back:market([n('Al ritorno trovammo la bottega chiusa. Mia madre, che conosceva Menas da vent’anni, si accomodò sul gradino e mi mandò a prendere del pane.',
        'We found the shop shut. My mother, who had known Menas for twenty years, settled herself on the step and sent me for bread.')]),
    },
  },
  {
    id:'book',title:['Il libro di frate Teodoro','Brother Theodore’s Book'],
    hook:['Il monaco che ti insegnò il latino ti chiede di nascondere un libro prima che venga l’abate.','The monk who taught you Latin wants you to hide a book before the abbot comes.'],
    scenes:{
      start:library([
        n('A San Modesto la pergamena costava cara. Sul foglio dove avevo imparato a scrivere il nome del Signore si poteva ancora leggere, in una certa luce, quanto rendesse una vigna di Caudium.',
          'Parchment was dear at San Modesto. In a certain light one could still read, under the name of Our Lord which I had learnt to write there, the yield of a vineyard at Caudium.','scratch'),
        v(0,'L’abate mi ha dato da raschiare questo libro greco. Ci vogliono fare un salterio.',
          'The abbot gave me this Greek book to scrape clean. They want a psalter out of it.',
          'Abbas mihi hunc librum Graecum radendum dedit. Ex eo psalterium facere volunt.'),
        v(0,'Guarda la pianta. Qui c’era il tempio. Qui adesso c’è Santa Maria. Questa scala l’ho trovata.',
          'Look at the plan. Here was the temple. Here’s Santa Maria now. I found this stair.',
          'Vide formam. Hic templum erat. Hic nunc est Sancta Maria. Hos gradus inveni.'),
      ],reply('down','Siete sceso?','Did you go down?')),
      down:library([
        v(0,'Per quindici notti. Ieri ho legato un capo della corda all’inferriata e ho portato il gomitolo con me.',
          'For fifteen nights. Yesterday I tied one end of the cord to the grating and took the ball down with me.',
          'Quindecim noctes. Heri funem cancellis ligavi et glomus mecum tuli.'),
        v(0,'Finita la corda, ho cominciato a riavvolgerla. Qualcuno dall’altra parte faceva lo stesso.',
          'When I ran out of cord I began to wind it up. Somebody at the other end was doing the same.',
          'Cum funis defecisset, eum colligere coepi. Aliquis ex altera parte idem faciebat.'),
        v(0,'Portalo a casa tua, ti prego. Domattina vengo a riprendermelo.',
          'Take the book home with you, please. I’ll come for it in the morning.',
          'Librum domum tuam porta, quaeso. Cras mane veniam et recipiam.'),
      ],reply('keep','Datemelo.','Give it to me.'),reply('abbot','Andiamo insieme dall’abate.','Come with me to the abbot.')),
      keep:library([n('Mi consegnò il libro e volle accompagnarmi fino alla porta. Per tutto il corridoio non fece che ripetermi, a voce insolitamente alta, che per Pentecoste l’abate avrebbe avuto il suo salterio.',
        'He gave me the book and saw me to the door. All that little way he kept assuring me in an unnecessarily loud voice that the abbot should have his psalter by Pentecost.')]),
      abbot:library([v(0,'Va’ avanti tu. Se vede te, mi lascia finire il discorso.','You go in first. If you’re there he’ll let me finish.',
        'Praecede me. Si te viderit, me finire sinet.')]),
    },
  },
  {
    id:'horses',title:['I cavalli di Sepino','The Horses of Sepino'],
    hook:['I mercanti bulgari di Sepino hanno lasciato i cavalli fuori dalla porta. Si rifiutano di metterli nella vostra stalla.',
      'The Bulgar dealers from Sepino have left the horses outside the gate. They refuse to use your stable.'],
    scenes:{
      start:gate([
        n('Da bambino avevo creduto che i Bulgari di Sepino parlassero la lingua dei cavalli. Rimasi assai deluso il giorno in cui uno di loro mi chiese, in un latino migliore del mio, quanto volevo per una sella.',
          'I believed as a child that the Bulgars of Sepino spoke the language of horses. It was a sad disillusionment when one of them asked me, in rather better Latin than my own, what I wanted for a saddle.','tack'),
        v(0,'La paglia la pago lo stesso. Li tengo fuori.','I’ll pay for the straw all the same. I’m keeping them out here.',
          'Pro stramine solvam. Foris eos tenebo.'),
        v(0,'L’ultima volta ne avevo sedici. Al mattino li ho trovati tutti col muso rivolto verso lo stesso angolo.',
          'I had sixteen last time. In the morning I found every one of them facing the same corner.',
          'Sedecim tum habebam. Mane omnes ad eundem angulum conversos inveni.'),
        v(0,'Per tirarli fuori abbiamo dovuto bendarli tutti.',
          'We had to blindfold them to get them out.','Oculos eorum tegere debuimus ut eos educeremus.'),
        v(0,'Vieni. Mio figlio è con Baian e gli altri, di là dall’arco.','Come on. My son’s with Baian and the others, just past the arch.',
          'Veni. Filius meus cum Baiano et ceteris trans arcum est.'),
      ],reply('wall','C’è ancora la pittura sul muro?','Is the painting still on the wall?')),
      wall:gate([
        v(2,'Quella con gli uomini a quattro zampe? C’era già ai tempi di Alzeco.',
          'The one with the men on all fours? It was there in Alzeco’s day.',
          'Illa ubi homines quadrupedes sunt? Iam tempore Alzeconis ibi erat.'),
        v(3,'È caduto un pezzo d’intonaco. Adesso si vede anche cosa hanno sulla schiena.',
          'Some plaster fell off. Now you can see what’s on their backs.',
          'Pars tectorii cecidit. Nunc videtur quid in tergo ferant.','tack'),
        v(4,'Baian, si fa buio. Dove li mettiamo stanotte?',
          'Baian, it’s getting dark. Where do we put them for the night?',
          'Baiane, advesperascit. Ubi equos hac nocte ponimus?'),
      ],reply('out','Restate qui. Vi mando un uomo per la notte.','Stay here. I’ll send a man to keep watch.'),
        reply('yard','Prendete il cortile. Pagate solo la paglia.','Use the yard. Just pay for the straw.'),
        reply('picture','Cos’hanno sulla schiena?','What’s on their backs?')),
      out:gate([v(2,'Mandalo a mezzanotte. Fino ad allora faccio io.',
        'Send him at midnight. I’ll take the first watch.',
        'Media nocte eum mitte. Ad id tempus ego vigilabo.')]),
      yard:gate([v(4,'Allora siamo pari. La paglia l’ho pagata a tuo padre stamattina.',
        'Then we’re square. I paid your father for the straw this morning.',
        'Ergo nihil debeo. Patri tuo mane pro stramine solvi.')]),
      picture:gate([v(3,'Hai mai visto una zecca gonfia di sangue, dalla parte del ventre?',
        'Ever seen the underside of a tick when it’s full of blood?',
        'Vidistine umquam ventrem ricini sanguine pleni?'),
        n('Gli diedi il pascolo fuori le mura.','I let them have the pasture outside the walls.')]),
    },
  },
  {
    id:'viper',title:['La vipera d’oro','The Golden Viper'],
    hook:['Tuo zio si è confessato tre volte. Quando il vescovo gli porge il calice, serra la bocca.',
      'Your uncle has confessed three times. When the bishop offers him the cup he shuts his mouth.'],
    scenes:{
      start:cup([
        n('Del calice di Santa Maria i vecchi di casa mia parlavano al femminile. Ne compresi la ragione soltanto durante l’ultima malattia di mio zio Agilulfo.',
          'The old people of our house, in speaking of the chalice of Santa Maria, invariably called it she. I learnt the reason only in the last illness of my uncle Agilulf.'),
        v(0,'Chiedigli di prenderne un altro. Anche di terracotta.','Ask him to get another. An earthen one will do.',
          'Roga eum ut alium sumat. Etiam fictilem.'),
        v(1,'Crede che sia la vipera d’oro. Quella che Barbato fece fondere quando tuo nonno era ancora vivo.',
          'He believes it’s the golden viper. The one Barbatus had melted down in your grandfather’s time.',
          'Credit eam esse viperam auream quam Barbatus avo tuo vivo conflari iussit.'),
        v(0,'Tuo nonno mandava me a darle da mangiare.',
          'Your grandfather used to send me in to feed her.','Avus tuus me mittebat ut cibum ei darem.'),
      ],reply('feed','Che cosa le davate?','What did you give her?')),
      feed:cup([
        v(0,'Latte, per lo più. In una scodella bassa.','Milk, mostly. In a shallow bowl.',
          'Lac plerumque. In patella.'),
      ],reply('milk','E chi lo portava via, il latte?','And who took the milk away?')),
      milk:cup([v(0,'Nessuno.','Nobody.','Nemo.')],
        reply('other','Padre, per questa volta usate un altro calice.','Father, use another cup just this once.'),
        reply('same','Zio, bevo io per primo.','Uncle, I’ll drink first.')),
      other:cup([v(1,'Va bene. Rimani con lui. Non voglio che muoia senza essersi comunicato.',
        'Very well. Stay with him. I won’t have him die without communion.',
        'Bene. Mane cum eo. Nolo eum sine communione mori.')]),
      same:cup([n('Mi lasciò bere. Poi, nell’accostare le labbra all’orlo, piegò appena il capo di lato. Avevo visto fare quel gesto a chi dà da bere agli uccellini e teme di spaventarli con la propria ombra.',
        'He let me drink. Then, as his lips touched the rim, he inclined his head a little to one side. I had seen men do that in watering small birds, lest their own shadow frighten them.')]),
    },
  },
  {
    id:'lime',title:['I fornaciai','The Lime Burners'],
    hook:['Manca la calce per il tetto. Al vecchio tempio degli Egizi gli uomini hanno smesso di cavare il marmo.',
      'The roofers are out of lime. At the old temple of the Egyptians the men have stopped quarrying marble.'],
    scenes:{
      start:quarry([
        n('Nella calcina di casa nostra affiorava qua e là qualche lettera latina. Una volta, caduto un pezzo d’intonaco nella mia camera, vi trovai l’unghia, di finissimo marmo, d’un pollice grande quanto il mio pugno.',
          'Here and there in the mortar of our house a Latin letter came to light. Once, when the plaster fell in my room, I found the exquisitely wrought marble nail of a thumb as big as my fist.'),
        v(0,'La testa l’ho lasciata dov’era. Ha una corona di serpi e il collo rotto di netto.',
          'I left the head where it lay. A crown of snakes on it, and the neck broken clean across.',
          'Caput ubi erat reliqui. Coronam serpentium habet et collum fractum.'),
        v(0,'Mio cognato s’è portato a casa un orecchio per far giocare la bambina. È tornato a rimetterlo a posto stanotte.',
          'My brother-in-law took an ear home for the baby to play with. He came back in the night to put it back.',
          'Sororius meus aurem domum tulit ut puella luderet. Noctu rediit ut eam reponeret.'),
      ],reply('why','Che cos’è successo in casa?','What happened at home?')),
      why:quarry([
        v(0,'La piccola s’era staccata dal seno. Mia sorella ha visto da che parte le colava il latte dalla bocca e s’è messa a urlare.',
          'The little one wouldn’t suck. My sister started screaming when she saw which way the milk was running out of her mouth.',
          'Infans sugere noluit. Soror mea clamavit ubi vidit qua parte lac ex ore flueret.'),
      ],reply('which','Da che parte?','Which way?')),
      which:quarry([v(0,'In su. Verso gli occhi.','Up. Towards her eyes.','Sursum. Ad oculos.')],
        reply('bury','Ricopritela di terra. Vi pago la giornata.','Cover it with earth. I’ll pay you for the day.'),
        reply('kiln','Gettatela nella fornace.','Put it in the kiln.')),
      bury:quarry([n('Nel conto di Pietro figuravano sei giornate di lavoro. Sul posto avevo veduto tre uomini. Agli altri tre, mi spiegò, toccava vegliare la terra smossa.',
        'Peter charged me for six men. I had seen three. The other three, he explained, were to keep watch over the disturbed earth.')]),
      kiln:quarry([v(0,'Allora venite anche voi. E restate finché non si sbriciola.',
        'Then come with us. And stay till it crumbles.','Venite ergo et vos. Manete donec in pulverem cadat.')]),
    },
  },
  {
    id:'dianare',title:['Le Dianare','The Dianare'],
    hook:['Frate Deusdedit cerca una donna che stamattina gli ha chiesto se si può ritirare una maledizione.',
      'Brother Deusdedit is looking for a woman who asked him this morning if a curse could be taken back.'],
    scenes:{
      start:chapel([
        n('Fra i monaci che da ragazzo m’insegnarono il latino, frate Deusdedit era il solo al quale avrei confidato un peccato grave. Lo trovai a Sant’Ilario, in attesa di una donna.',
          'Of the monks who taught me Latin as a boy, Brother Deusdedit was the only one to whom I would have confessed a grave sin. I found him at Sant’Ilario waiting for a woman.'),
        v(0,'Stamattina è venuta una donna. Mi ha chiesto se si può ritirare una maledizione.',
          'A woman came here this morning. She asked me if a curse could be taken back.',
          'Hodie mane venit ad me mulier. Quaesivit an maledictum revocari posset.'),
        v(0,'Sono andato a chiamare l’abate. Quando sono tornato se n’era già andata. Il marito è in fin di vita.',
          'I went to fetch the abbot. When I came back she’d gone. Her husband’s very ill.',
          'Abbatem vocare ivi. Cum redii, iam abierat. Maritus eius graviter aegrotat.'),
        v(0,'Sul far della sera un confratello l’ha vista prendere il sentiero del bosco con altre due donne. Andresti a cercarla?',
          'One of the brothers saw her take the path into the woods with two women at dusk. Will you go after her?',
          'Sub vesperum unus ex fratribus vidit eam cum duabus mulieribus in silvam ire. Vis eam quaerere?'),
      ],reply('rite','La cerco io.','I’ll look for her.')),
      rite:wood([
        v(1,'Ho detto il suo nome due volte.','I said his name twice.','Bis dixi nomen eius.'),
        v(2,'Allora dobbiamo dirlo due volte. Ripetimi le parole, proprio come le hai dette.',
          'Then we must say it twice. Tell me the words again, as you said them.',
          'Bis ergo dicendum est. Repete mihi verba ipsa quae dixisti.'),
        n('Fu l’odore dell’incenso, a me così familiare e in quel luogo così innaturale, a farmi intendere che cosa avveniva davanti al toro di granito. Dissi che mi mandava il monaco.',
          'It was the smell of incense, so familiar and in that place so singularly out of nature, that first gave me an inkling of what was done before the granite bull. I said the monk had sent me.','wick'),
        v(1,'Sei notti fa sono venuta qui a chiedere che mio marito morisse. Al mattino aveva già la febbre.',
          'Six nights ago I came here and asked for my husband to die. By morning he had the fever.',
          'Ante sex noctes huc veni et petivi ut maritus meus moreretur. Mane iam febrim habebat.'),
      ],reply('wife','Perché sei tornata?','Why did you come back?'),reply('elder','Potete sciogliere la maledizione?','Can you lift the curse?'),
        reply('report','Lasciale sole.','Leave them alone.')),
      wife:wood([
        v(1,'Mi aveva rotto due dita. Avevo paura di tornare a casa.',
          'He’d broken two of my fingers. I was afraid to go home.','Duos mihi digitos fregerat. Timebam domum redire.'),
        v(1,'Stanotte mi ha supplicata di stendermi accanto a lui. Aveva paura di restare solo. Sono rimasta fino all’alba.',
          'Last night he begged me to lie beside him. He was afraid to be alone. I stayed till morning.',
          'Hac nocte rogavit me ut iuxta eum iacerem. Timebat solus esse. Usque ad lucem mansi.'),
      ],reply('report','Torno da frate Deusdedit.','Return to Brother Deusdedit.')),
      elder:wood([
        v(2,'Una volta ci sono riuscita. Quell’uomo era più giovane. Riusciva ancora a mandar giù un po’ d’acqua.',
          'I’ve done it once. The man was younger. He could still swallow a little water.',
          'Semel hoc feci. Iunior erat ille. Adhuc poterat paululum aquae bibere.'),
        v(2,'Ti prego, lasciaci. Abbiamo già perso troppo tempo.','Please leave us. We’ve lost time enough.',
          'Quaeso, relinque nos. Iam diu moramur.'),
      ],reply('report','Torno da frate Deusdedit.','Return to Brother Deusdedit.')),
      report:chapel([v(0,'L’hai trovata?','Did you find her?','Invenisti eam?')],
        reply('hide','Non ho visto nessuno.','I saw no one.'),reply('help','L’ha maledetto. Ora vorrebbe rimediare.','She cursed him. She wants to undo it.'),
        reply('tell','Erano in tre. Bruciavano incenso davanti a un toro di pietra.','Three women were burning incense before a stone bull.')),
      hide:chapel([v(0,'Allora andrò a casa loro a vegliarlo.','Then I’ll go to the house and sit with him.',
        'Tunc ad domum eius ibo et cum eo vigilabo.')]),
      help:chapel([v(0,'Chiederò all’abate di confessarla stanotte. Può entrare dall’orto.',
        'I’ll ask the abbot to hear her tonight. She can come in by the garden.',
        'Rogabo abbatem ut hac nocte confessionem eius audiat. Per hortum intrare potest.')]),
      tell:chapel([v(0,'Un toro? Era in piedi o disteso? Devo riferire al vescovo esattamente ciò che hai visto.',
        'A bull? Was it standing or lying down? I must tell the bishop exactly what you saw.',
        'Taurus? Stabat an iacebat? Oportet me episcopo narrare omnia quae vidisti.')]),
    },
  },
];

export function entry(params: URLSearchParams) {
  const id = params.get('chapter')?.toLowerCase();
  if (id === 'grove') return id;
  return encounters.find(q => q.id === id)?.id;
}

// Short greetings when the player comes back, without replaying the choice.
export function returnLine(id:string,scene:string,index:number){
  switch(id){
    case 'sara':
      if(scene==='mare'){
        if(index===2)return t('Where’s Nathan?','Dov’è Natan?');
        return index===0?t('I’ll write to you from Naples.','Ti scrivo appena arrivo a Napoli.')
          :t('Her aunt lives by the harbour.','Sua zia abita vicino al porto.');
      }
      return index===2?t('I’ll fetch my sons.','Vado a prendere i ragazzi.')
        :index===1?t('I owe you an apology. I meant to tell him myself.','Scusami. Volevo dirglielo io.')
          :t('I heard what you told him. Thank you.','Ho sentito cosa gli hai detto. Grazie.');
    case 'horses':
      if(index===2)return scene==='out'?t('Tell your man I’ll be by the gate.','Di’ al tuo uomo che mi trova alla porta.')
        :t('We leave for Sepino at dawn.','All’alba ripartiamo per Sepino.');
      if(index===3)return scene==='picture'?t('You should see the size of it.','Dovresti vedere quanto è grossa.')
        :t('The grey’s finally settled.','La grigia finalmente s’è calmata.');
      if(index===4)return scene==='yard'?t('I’ll sweep the yard before we go.','Prima di partire spazzo il cortile.')
        :t('Could you send the straw out here?','Ci fai portare qui la paglia?');
      return index===1?t('I’ll fetch the water.','Vado a prendere l’acqua.')
      :t('Listen. They’re eating again.','Senti. Hanno ripreso a mangiare.');
    case 'bridge':return scene==='mill'?t('Will they come before noon?','Passano prima di mezzogiorno?')
      :t('Tell her she can bring the children.','Dille che può portare anche i bambini.');
    case 'doves':return scene==='wait'?t('I’ll wait here a little longer.','Resto qui ancora un po’.')
      :t('Leave her just as she is.','Lasciala così com’è.');
    case 'theatre':return t('Speak softly. The little one’s asleep.','Parla piano. Il piccolo dorme.');
    case 'theodora':return index?t('She’s asleep. Come back in the morning.','Dorme. Torna domattina.')
      :t('I’ll stay till dawn.','Resto fino all’alba.');
    case 'gold':return index?t('I’ll weigh the next one for you.','La prossima te la peso io.')
      :scene==='deal'?t('Give your mother my regards.','Salutami tua madre.')
        :t('I’ve put the silk aside.','Ti ho messo da parte la seta.');
    case 'book':return scene==='keep'?t('Keep it out of the damp.','Tienilo all’asciutto.')
      :t('Let me speak to the abbot first.','Lascia che parli io per primo con l’abate.');
    case 'viper':return index?t('Stay with your uncle.','Resta con tuo zio.'):t('Sit with me a while.','Siediti qui un po’.');
    case 'lime':return scene==='bury'?t('We’ll take turns tonight.','Stanotte facciamo a turno.')
      :t('It’ll take all night.','Ci vorrà tutta la notte.');
    default:return t('Pray for them both.','Prega per tutti e due.');
  }
}
