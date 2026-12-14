// Italian is the writing language. Captions, choices and the actor's Latin
// belong together so a change of language can never change the story graph.
import type { Part } from './blocking';
import { t } from './copy';

type Words = readonly [italiano: string, english: string];
export const read = ([it,en]: Words) => t(en,it);
export type Sound = 'audience' | 'tack' | 'vellum' | 'silver' | 'toll' | 'wick' | 'scratch' | 'oath' | 'knocks';
export type Beat = { words: Words; actor?: number; latin?: string; sound?: Sound };
export type Person = { part: Part; name: Words; voice: string };
export type Episode = {
  place: string;
  cast: Person[];
  lines: Beat[];
  revisit?: Words; // A remembered scene in place of a spoken greeting.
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
const seats = at('Theatrum', person('spinner','s','Lucia'),
  person('luca','m','Luca','Luke'), person('tanner','b','Fausto','Faustus'), person('hideworker','f','Marta','Martha'));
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

const relics = at('Porticus Romanae',person('custos','b','Il vecchio monaco','The old monk'));

const lodging = at('Domus Graeca',person('envoy','m','Leonzio','Leontios'));
const granary = at('Horreum',person('midwife','f','Agata','Agatha'));
const audienceHall = at('Curtis Ducis',person('duke','b','Duca Gisulfo','Duke Gisulf'));

const sisters = at('Sanctus Petrus ad Forum',
  person('custodian','f','Suor Berta','Sister Bertha'), person('novice','s','Suor Ada','Sister Ada'));

export const encounters: Encounter[] = [
  {
    id:'xli', title:['XLI · Il quarantunesimo','XLI · The Forty-First'],
    hook:['Nella chiesetta sopra i portici un monaco ti porge una scatola d’argento.',
      'In the little church above the galleries a monk hands you a silver box.'],
    scenes:{
      start:relics([
        v(0,'Tienila in piano. Basta un soffio e la cenere vola via.',
          'Keep it level. One breath and the ashes are gone.',
          'Rectam tene. Uno flatu cinis avolat.','silver'),
        v(0,'Sono i Quaranta di Sebaste. Li lasciarono nudi sul lago gelato.',
          'These are the Forty of Sebaste. They left them naked on the frozen lake.',
          'Hi sunt quadraginta Sebasteni. Nudos in lacu gelato reliquerunt.'),
        v(0,'Sulla riva c’era un bagno caldo. Bastava rinnegare Cristo.',
          'There was a hot bath on the shore. All you had to do was deny Christ.',
          'In ripa balneum calidum erat. Satis erat Christum negare.'),
        v(0,'Uno ci andò. Una guardia si spogliò e prese il suo posto. Di nuovo quaranta.',
          'One went in. A guard took off his clothes and took his place. Forty again.',
          'Unus intravit. Unus ex custodibus vestes deposuit et locum eius tenuit. Iterum quadraginta.'),
        n('Quaranta croci tutt’intorno. Sul fondo, un’altra. Graffiata a mano.',
          'Forty crosses around the rim. On the underside, another one, scratched by hand.'),
      ],reply('cross','E questa qui sotto?','And this one underneath?')),
      cross:relics([
        v(0,'Quella l’ho fatta io.','I put that one there.','Hanc ego feci.'),
      ],reply('cold','Per quello che se n’è andato?','For the one who walked away?')),
      cold:relics([
        v(0,'Qualcuno dovrà pur pregare per lui.','Someone ought to pray for him.','Oportet aliquem pro illo orare.'),
        v(0,'Tu l’hai mai passata una notte intera al freddo?',
          'Have you ever spent a whole night in the cold?',
          'Tu umquam totam noctem in frigore egisti?','wick'),
      ]),
    },
  },
  {
    id:'doves', title:['Le colombe di legno','The Wooden Doves'],
    hook:['Dicono che il figlio di Gundelinda sia morto in Sicilia. Tuo padre ha mandato a piantare un palo con la colomba. Lei ha cacciato tutti.','Gundelinda’s son is said to be dead in Sicily. She won’t let your father’s men put up his wooden dove.'],
    scenes:{
      start:field([
        n('Da bambino credevo che le colombe di legno del camposanto girassero col vento. Una notte di gran vento le guardai a lungo. Non se ne mosse una.',
          'As a boy I thought the wooden doves in our burial ground turned with the wind. One night a gale blew. I watched them for a long time. Not one moved.'),
        n('In cima a ogni palo c’è una colomba. Guarda verso il luogo dove è sepolto uno dei nostri. Per il figlio di Gundelinda, dicevano, bisognava voltarla verso la Sicilia.',
          'Each dove stands on a pole and faces a grave far from home. For Gundelinda’s son, they said, we must turn the bird towards Sicily.'),
        v(0,'Ti manda tuo padre? Digli che il legno glielo pago. Il palo se lo riporti a casa.',
          'Did your father send you? I’ll pay for the wood. Tell him to take the pole away.',
          'Pater tuus te misit? Dic ei me lignum soluturam esse. Palum recipiat.'),
      ],reply('news','Chi vi ha detto che vostro figlio è morto?','Who told you your son was dead?'),reply('dream','Perché non volete la colomba?','Why won’t you have the dove?')),
      news:field([
        v(0,'Uno che era in guerra con lui. Dice d’averlo sepolto con le sue mani. Gli ho chiesto a che piede mancava un dito al mio ragazzo.',
          'A man who served with him. Said he buried my boy himself. I asked him which foot was missing a toe.',
          'Unus qui cum eo militavit. Ait se filium meum suis manibus sepelivisse. Rogavi quo pede filio meo digitus deesset.'),
        v(0,'Lo sapeva. Adesso però senti cos’è successo stanotte.','He knew. But listen to what happened last night.',
          'Sciebat. Sed audi quid hac nocte acciderit.'),
      ],reply('dream','Vi ascolto.','Go on.')),
      dream:field([
        v(0,'Stanotte mio figlio è venuto al mio letto. Mi ha chiesto di fargli posto. Da piccolo faceva così quando tuonava.',
          'My boy came to my bed last night. Asked me to move over. He used to do that when it thundered.',
          'Hac nocte ad lectum meum venit et locum sibi petivit. Puer hoc faciebat cum tonabat.'),
        v(0,'Se mi voltate la colomba verso la Sicilia, lui le va dietro. E poi chi me lo riporta a casa?',
          'If we point that dove towards Sicily, he’ll follow it. How will he ever find his way home?',
          'Si columbam illam ad Siciliam vertitis, sequetur eam. Quomodo huc domum redibit?'),
      ],reply('wait','Il palo può aspettare.','We’ll put the pole away for now.'),reply('raise','Lasciate che la metta su io.','Let me put the dove up myself.')),
      wait:field([v(0,'Allora di’ ai tuoi di portarlo sotto la tettoia. A lasciarlo nell’erba si guasta.',
        'Then tell your men to put it under cover. It’ll spoil lying in the grass.',
        'Iube ergo tuos sub tecto eum ponere. In herba putrescet.')]),
      raise:field([n('Mi lasciò salire sul palo. «Un dito più a destra», disse. Poi un altro dito. Quando mi disse basta, il becco puntava dritto al tetto di casa sua.',
        'She let me climb the pole. “A little to the right,” she called. Twice more she said it. When she was satisfied, the beak pointed straight at her roof.')]),
    },
  },
  {
    id:'theatre',title:['Gli abitanti del teatro','The Tenants of the Theatre'],
    hook:['Lucia non se la sente più di dormire col bambino sotto le gradinate del teatro. Vuole farti sentire una cosa.','Lucia is afraid to put her child to bed under the theatre seats. She wants you to hear something.'],
    scenes:{
      start:seats([
        n('Lucia e il piccolo dormivano sotto le gradinate del teatro. Nell’atto d’affitto era compresa una scala. Dove portasse non lo sapeva nessuno.',
          'Lucia and her little boy slept under the seats of the old theatre. The lease gave the tenants the use of a stair. No one could tell me where it ended.'),
        v(0,'Vieni. Da casa mia si sente meglio.','Come with me. You can hear it better from my house.','Veni mecum. Domi melius audies.'),
      ],reply('listen','Ti seguo.','Lead the way.')),
      listen:seats([
        v(0,'Li senti?','Can you hear them?','Audis eos?'),
        n('','', 'audience'),
        v(0,'Da Pasqua, tutte le sere. Senti la gente che si siede, poi vai su a vedere e non c’è anima viva.','Every evening since Easter I’ve heard a crowd take their seats. Go up there and there’s nobody.','A Pascha omni vespere audio turbam sedere. Si ascendis ut videas, nemo ibi est.'),
      ],reply('more','E quando fanno silenzio?','What happens when the crowd goes quiet?'),reply('again','Fammi sentire un’altra volta.','Let me listen again.')),
      again:seats([n('','','audience')],reply('more','E dopo?','What happens after that?')),
      more:seats([
        v(0,'Ieri sera il piccolo s’è messo a piangere. Da lassù qualcuno ha fatto «ssst», piano piano, finché non s’è riaddormentato.',
          'The little one cried last night. Somebody up there went ‘shhh’, ever so softly, till he fell asleep again.',
          'Heri vespere parvulus flevit. Aliquis desuper fecit ssst, leniter, donec iterum dormivit.'),
        v(0,'Ci lasceresti dormire al frantoio? Io e il piccolo. Anche solo per stanotte.','Could the boy and I sleep at your oil mill? Just for tonight.',
          'Licetne mihi et puero in torculari tuo dormire? Hac una nocte.'),
      ],reply('mill','Ecco la chiave del frantoio. Tenetela finché vi serve.','Take the mill key. Keep it as long as you need.'),reply('stay','Stanotte resto qui con voi.','I’ll stay here with you both tonight.')),
      mill:seats([n('Diedi la chiave a Lucia. Ero già a metà strada quando mi accorsi che camminavo ancora in punta di piedi. Avevo i calzari in mano.',
        'I gave Lucia the key. Halfway home I caught myself walking on tiptoe. I had my shoes in my hand.')]),
      stay:seats([v(0,'Allora vieni a sederti qui, vicino a me. I gradini lasciali liberi.','Then sit here by me. Leave the steps clear.',
        'Hic ergo sede iuxta me. Gradus vacuos relinque.')]),
    },
  },
  {
    id:'sara', title:['Le nozze di Sara','The Wedding of Sarah'],
    hook:['Domani si sposa Sara, la figlia di Natan. Stasera le serve una cavalla per andare a Napoli.','Sarah is getting married tomorrow. Tonight she needs a horse that can get her to Naples.'],
    scenes:{
      start:wedding([
        n('Da bambini giocavamo agli astragali. Vinceva sempre Sara. La sera prima delle nozze mi mandò il fratellino a chiedere se avevo una cavalla che reggesse fino a Napoli.',
          'When we played knucklebones as children, Sarah always won. The night before her wedding she sent her little brother to my door. Had I a mare that could make it to Naples?'),
        v(1,'Lo sposo è venuto da Salerno coi due figli. Il rabbino è già qui. E lei mi chiede un cavallo. Domandale un po’ che fine ha fatto la dote.',
          'The groom’s come all the way from Salerno with his two boys. The rabbi’s here. Now my daughter wants a horse. Ask her what she’s done with her dowry.',
          'Sponsus Salerno cum duobus filiis venit. Iam adest et rabbi. Nunc filia mea equum vult. Roga eam quid de dote sua fecerit.'),
        v(0,'È di sopra, papà. Va’ pure a contare le lenzuola.','My dowry’s upstairs, Father. Go on, count the sheets.',
          'Dos mea supra est, pater. Age, numera linteamina.'),
        v(0,'Ti ricordi quel ragazzo che tingeva la lana con noi? Mi scrive che mi aspetta a Napoli. Voglio partire stanotte. Leggi, sono lettere sue.',
          'Remember the boy who dyed wool with us? I want to go to him tonight. He says he’s waiting in Naples. Here, read his letters.',
          'Meministi pueri qui lanam nobiscum tingebat? Hac nocte ad eum ire volo. Dicit se Neapoli me exspectare. Ecce, lege litteras eius.'),
      ],reply('read','Le hai fatte leggere a tuo padre?','Has your father read them?'),reply('groom','Lo sposo sa che vuoi partire?','Does the groom know you mean to leave?')),
      read:wedding([v(1,'Le ho lette prima io. «Vengo a prenderti dopo Pasqua.» Sempre così. E intanto sono passate tre Pasque.',
        'I read them first. He keeps promising to come for her after Passover. Three Passovers we’ve waited.',
        'Ego primus legi. Semper promittit se post Pascha venturum. Iam tria Paschata transierunt.')],
        reply('ask','Sara, e se lui avesse cambiato idea?','Sarah, what if he’s changed his mind?')),
      groom:wedding([v(0,'Sì. Ha mandato i figli a sorvegliare la nostra stalla. Per questo mi serve la tua cavalla.',
        'Yes. His sons are guarding our stable. That’s why I need your mare.',
        'Ita. Filios ad stabulum custodiendum misit. Ideo equa tua mihi opus est.')],
        reply('ask','E se il ragazzo non ci fosse?','What if the boy isn’t there?')),
      ask:wedding([v(0,'A Napoli ho una zia. Dovessi restare con lei tutta la vita, quello di Salerno domani non lo sposo.',
        'Then I’ll stay with my aunt in Naples. All my life if I have to. I won’t marry the man from Salerno.',
        'Tunc apud amitam meam Neapoli manebo. Si necesse est, tota vita. Illi viro de Salerno non nubam.')],
        reply('mare','Prendi la mia cavalla. Ti faccio accompagnare a Napoli.','Take my mare. I’ll send someone with you to Naples.'),
        reply('tell','Natan, andiamo a dire allo sposo che Sara non lo vuole.','Nathan, let’s tell the groom the wedding’s off.')),
      mare:wedding([v(1,'Aspetta, Sara. Tua madre ti ha cucito le monete nell’orlo. Se ti bagni, non dare il vestito a nessuno da asciugare.',
        'Wait, Sarah. Your mother sewed the coins into the hem. If you get wet, don’t let anyone take your dress to dry.',
        'Exspecta, Sara. Mater nummos in ora vestis consuit. Si madueris, nemini vestem siccandam da.')]),
      tell:wedding([
        v(2,'I miei figli sono ancora di guardia alla stalla. Li mando a casa?','My sons are still watching the stable. Shall I send them home?',
          'Pueri adhuc in stabulo sunt. Domum eos mittam?'),
        v(1,'Sì. A tua madre lo spiego io.','Yes. I’ll explain it to your mother.',
          'Ita. Ego matri tuae explicabo.'),
        n('Per strada Natan aveva provato e riprovato il discorso. Giunto il momento, si chinò a slacciarsi un sandalo. Toccò a me dire allo sposo che il giorno dopo non ci sarebbero state nozze.',
          'Nathan had rehearsed every word on the way. Now he bent to undo his sandal. It fell to me to tell the groom that Sarah had called off the wedding.'),
      ]),
    },
  },
  {
    id:'theodora',title:['Il male di Teodora','The Malady of Theodora'],
    hook:['Tua cugina Teodora pronuncia dei nomi nel sonno. Sua madre ti vuole accanto mentre il medico la visita.','Your cousin Theodora calls out names in her sleep. Her mother wants you there when the doctor examines her.'],
    scenes:{
      start:sickroom([
        n('Durante una delle sue crisi mia cugina Teodora si mise a parlare nel sonno. Credetti che recitasse le litanie. Feci in tempo a scrivere undici nomi.',
          'My cousin Theodora began talking in her sleep during one of her fits. I thought she was saying a prayer. I had time to write down eleven names.'),
        v(1,'Stavano tutti nel nostro vicolo. Li abbiamo sepolti a San Pietro l’anno della febbre.',
          'All eleven lived in our lane. We buried them at San Pietro the year of the fever.',
          'Omnes undecim in vico nostro habitabant. Ad sanctum Petrum eos sepelivimus anno febris.'),
        v(0,'Quando cominciano le crisi? Prima di cena o dopo?','When do these fits start? Before supper or after?',
          'Quando eam morbus corripit? Ante cenam an post?'),
        v(1,'Appena le sciolgo le trecce. Oggi gliele ho lasciate.','The moment I undo her braids. Today I left them in.',
          'Ut primum capillos eius solvo. Hodie non solvi.'),
      ],reply('lead','Cosma, che cos’avete trovato?','Cosmas, what did you find?')),
      lead:sickroom([
        v(0,'Guarda cos’era cucito nel guanciale di tua cugina. Una lamina di piombo. Sai leggere il greco?',
          'This strip of lead was sewn inside her pillow. Can you read the Greek on it?',
          'Haec lamina plumbea in cervicali consuta erat. Potesne haec Graece legere?'),
        n('Sul piombo lessi il nome di Teodora e, subito sotto, il terzo della mia lista. Io l’avevo scritto male. Anche sul piombo era sbagliato. Alla stessa lettera.',
          'I read Theodora’s name on the lead. Below it was the third name on my list. I’d spelt it wrong. So had the person who cut it into the lead. The very same letter.','vellum'),
        v(0,'Vorrei assistere a una crisi. Sua madre però non le tocca i capelli finché non torna il prete.',
          'I need to see a fit. Her mother won’t undo the braids until the priest gets here.',
          'Ipse eam in morbo videre volo. Mater crines eius non solvet donec sacerdos redierit.'),
      ],reply('wait','Aspettiamo il prete.','Leave the braids. We’ll wait for the priest.'),reply('loose','Zia, scioglile le trecce adesso. Resto con te.','Aunt, undo the braids now. I’ll stay with you.')),
      wait:sickroom([v(0,'Allora manda a prendere anche il diacono. La notte scorsa il prete da solo non riusciva a tenerla.',
        'Then send for the deacon too. The priest couldn’t hold her by himself last night.',
        'Mitte ergo et pro diacono. Nocte praeterita sacerdos solus eam tenere non potuit.')]),
      loose:sickroom([n('Sua madre sciolse l’ultima treccia. Teodora continuò a dormire. Stavolta fu il medico a chiedere del prete.',
        'Her mother undid the last braid. Theodora slept on. This time it was the doctor who asked for the priest.')]),
    },
  },
  {
    id:'bridge',title:['La casa di là dal ponte','The House Beyond the Bridge'],
    hook:['Orso, che ti insegnò a cavalcare, vive ora fra i lebbrosi. Si sposa sua figlia e ha bisogno di te.','Ursus, who taught you to ride, lives among the lepers now. His daughter is getting married and he needs you.'],
    scenes:{
      start:bridge([
        n('Per due anni, a San Modesto, copiai le suppliche dei lebbrosi che vivevano di là dal ponte. Alcuni li riconoscevo dalla scrittura. Di vista, credevo, nessuno.',
          'For two years at San Modesto I copied petitions from the people with leprosy who lived beyond the bridge. Some I knew by their handwriting. None, I thought, by sight.'),
        v(0,'Non mi riconosci? Sei caduto da quella cavallina bianca e t’ho portato in spalla fin quasi a casa.',
          'Don’t you know me? You fell off that little white mare and I carried you on my shoulders nearly all the way home.',
          'Nonne me agnoscis? De parva equa alba cecidisti. Ego te umeris paene domum portavi.'),
        n('Era Orso. Mi aveva insegnato lui a cavalcare. L’autunno prima, quando l’avevano mandato di là dal ponte, si erano divisi le sue cose. A me era toccata la sella.',
          'Ursus. The man who taught me to ride. Last autumn, when he was sent across the bridge, they divided up his belongings. I got his saddle.'),
        v(0,'Si sposa mia figlia. Le ho fatto un pettine di bosso. Sua madre ha paura che le passi la lebbra. Dice che se glielo mando lo brucia.',
          'My daughter’s getting married. I carved her this boxwood comb. Her mother’s afraid she’ll catch my leprosy. Says she’ll burn it if I send it.',
          'Filia mea nubit. Pectinem e buxo ei feci. Mater timet ne lepram ei dem. Ait se eum crematuram si miserim.'),
      ],reply('wish','Vuoi che le porti io il pettine?','Shall I take her the comb myself?')),
      wish:bridge([v(0,'A me basterebbe vederla. Guarda, se passano per la strada del mulino, da qui la vedo benissimo.',
        'I just want to see her. Come here. If the wedding party takes the mill road, I can watch her go by.',
        'Eam videre volo. Si via molendini eunt, hinc eam bene videbo.')],
        reply('mill','Farò passare il corteo per il mulino.','I’ll bring the wedding party past the mill.'),
        reply('alone','Le chiedo se vuole venire qui da sola.','I’ll ask if she wants to come here alone.')),
      mill:bridge([v(0,'Dille che sarò qui con la tunica buona. Quella gialla. Così mi distingue dagli altri.',
        'Tell her I’ll be here in my good tunic. The yellow one. She’ll know which of us I am.',
        'Dic ei me hic in optima tunica fore. In flava. Sic me inter ceteros agnoscet.')]),
      alone:bridge([n('Andai a dirle dove l’avrebbe aspettata suo padre. Fu lei a descrivermi il sentiero, il fico e la pietra su cui sedeva ogni pomeriggio.',
        'I went to tell her where to find him. Before I could finish, she described the path, the fig tree, even the stone where he sat each afternoon.')]),
    },
  },
  {
    id:'gold',title:['Il naso dell’imperatore','The Emperor’s Nose'],
    hook:['Tua madre ti manda a comprare della seta. Menas dice che la tua moneta pesa poco. L’orafo vuole vedere la pezza.','Menas says your gold coin weighs too little to pay for your mother’s silk. The goldsmith wants a look at the cloth.'],
    scenes:{
      start:market([
        n('Dovevo comprare due braccia di seta per mia madre. Menas mise accanto alla mia moneta una delle sue. Dal banco l’imperatore ci guardava con due facce identiche.',
          'Mother sent me to buy two lengths of silk. Menas laid one of his coins beside mine. The emperor looked up at us from the counter with two identical faces.'),
        v(0,'Giustiniano. A questo il naso gliel’hanno lasciato. Cinque anni che gliel’hanno tagliato e ancora me lo danno di resto.',
          'Justinian. Still got his nose, I see. They cut it off five years ago and I still get him in change.',
          'Iustinianus. Nasum adhuc habet! Quinque anni sunt ex quo amputaverunt ei nasum, et adhuc in nummis ad me venit.','silver'),
        v(0,'Tieni. Una per mano. Senti quanto è leggera la tua? Due braccia di seta per questa non te le do.','Your coin’s lighter than mine. Here, one in each hand. I can’t give you two lengths for that.',
          'Nummus tuus levior est meo. Ecce, singulos in utraque manu tene. Pro isto duas partes dare non possum.'),
        v(1,'E la seta, quanto vale? L’hai guardata in controluce?','And what’s his silk worth? Hold it up to the light.',
          'Et sericum eius quanti est? Contra lucem aspice.'),
      ],reply('silk','Menas, apri tutta la pezza.','Menas, unfold the silk.')),
      silk:market([
        n('Proprio lungo la piega che Menas aveva fatto con tanta cura, la seta era così lisa che ci vedevo attraverso le unghie nere dell’orafo.',
          'Menas had folded the silk to hide a worn strip. Through it I could see the dirt under the goldsmith’s nails.'),
        v(0,'Quanta ne voleva tua madre? Tolto il pezzo liso, ce n’è ancora per due maniche.',
          'How much did your mother want? Cut away the worn bit and there’s still enough for two sleeves.',
          'Quantum mater tua volebat? Si partem tritam abscido, duabus manicis sufficit.'),
      ],reply('deal','Due maniche per la mia moneta. Ci stai?','My light coin for two sleeves. Agreed?'),
        reply('back','Tieni la seta. Torno con mia madre.','Keep the silk. I’ll come back with my mother.')),
      deal:market([v(0,'Affare fatto. Tieni, portale anche il ritaglio. Ci fodera la borsetta.',
        'Done. Here, take her the offcut too. She can line her purse with it.',
        'Convenit. Tolle et quod restat. Inde sacculum suum vestiat.')]),
      back:market([n('Al ritorno trovammo la bottega chiusa. Mia madre conosceva Menas da vent’anni. Si sedette sulla soglia e mi mandò a prendere del pane.',
        'When we came back the shop was shut. Mother had known Menas for twenty years. She sat down on his doorstep and sent me for bread.')]),
    },
  },
  {
    id:'book',title:['Il libro di frate Teodoro','Brother Theodore’s Book'],
    hook:['Il monaco che ti insegnò il latino ti chiede di nascondere un libro prima che venga l’abate.','The monk who taught you Latin wants you to hide a book before the abbot comes.'],
    scenes:{
      start:library([
        n('A San Modesto la pergamena si usava due volte. Sotto la prima preghiera che scrissi di mio pugno si leggeva ancora, in controluce, quanto vino avesse reso una vigna di Caudium.',
          'At San Modesto we scraped the ink off old parchment to use it again. Hold my first prayer to the light and you could still read how much wine a vineyard at Caudium had yielded.','scratch'),
        v(0,'L’abate mi ha dato da raschiare questo libro greco. Vuole che ci ricopiamo sopra i salmi.',
          'The abbot wants me to scrape this Greek book clean so we can copy the psalms onto the pages.',
          'Abbas mihi hunc librum Graecum radendum dedit, ut in his foliis psalmos scribamus.'),
        v(0,'Ora guarda la pianta. Qui c’era il tempio. Oggi c’è Santa Maria. La vedi questa scala? L’ho trovata.',
          'But look at this plan. The old temple stood where Santa Maria stands today. See the stairs marked here? I found them.',
          'Sed vide formam. Hic templum vetus erat ubi nunc est Sancta Maria. Vides hos gradus signatos? Inveni eos.'),
      ],reply('down','Siete sceso?','Did you go down?')),
      down:library([
        v(0,'Per quindici notti di fila. Ieri ho legato un capo della corda alla grata, in cima. A mano a mano che scendevo, svolgevo il gomitolo.',
          'Fifteen nights running. Last night I tied a cord to the grating at the top. I let it out as I went down.',
          'Quindecim noctes continuas. Heri funem cancellis supra ligavi. Dum descendebam paulatim eum solvebam.'),
        v(0,'Finita la corda ho cominciato a riavvolgerla. Dall’altro capo qualcuno faceva lo stesso.',
          'When I ran out of cord I began to wind it up. Someone at the other end was winding it up too.',
          'Cum funis defecisset, eum colligere coepi. Aliquis ex altera parte idem faciebat.'),
        v(0,'Ti prego, tienimi nascosto il libro fino a domattina. Quella scala non ho il coraggio di cancellarla.',
          'Please hide the book at your house tonight. I can’t scrape that plan away. I’ll come for it in the morning.',
          'Librum hac nocte domi tuae absconde, quaeso. Hanc formam radere non possum. Cras mane veniam et recipiam.'),
      ],reply('keep','Lo nascondo io per stanotte.','I’ll hide the book tonight.'),reply('abbot','Mostriamo insieme la pianta all’abate.','Let’s show the abbot the plan together.')),
      keep:library([n('Mi diede il libro e mi accompagnò alla porta. Per tutto il corridoio andò ripetendo a gran voce che per Pentecoste l’abate avrebbe avuto il suo bel libro dei salmi.',
        'He gave me the book and saw me to the door. All the way down the passage he kept saying, very loudly, that the abbot would have his book of psalms by Pentecost.')]),
      abbot:library([v(0,'Entra prima tu. Se ci sei tu mi lascia finire il discorso.','You go in first. With you there, he’ll hear me out.',
        'Praecede me. Si te viderit, me finire sinet.')]),
    },
  },
  {
    id:'horses',title:['I cavalli di Sepino','The Horses of Sepino'],
    hook:['I mercanti bulgari di Sepino hanno lasciato i cavalli fuori dalla porta. Si rifiutano di metterli nella vostra stalla.',
      'The Bulgar dealers from Sepino have left the horses outside the gate. They refuse to use your stable.'],
    scenes:{
      start:gate([
        n('Da bambino credevo che i Bulgari di Sepino parlassero la lingua dei cavalli. Quella sera, sulla soglia della nostra stalla, il mercante e le sue bestie parevano d’accordo. Nessuno voleva entrare.',
          'As a boy I thought the Bulgars of Sepino spoke the language of horses. That evening, at our stable door, the dealer and his horses seemed to agree. None of them would go in.','tack'),
        v(0,'La paglia la pago. Ma in quella stalla i miei cavalli non ce li rimetto.','I’ll pay for the straw. But I won’t put my horses in that stable again.',
          'Pro stramine solvam. Sed equos meos in illo stabulo iterum non ponam.'),
        v(0,'L’ultima volta ne ho lasciati dentro sedici. Al mattino erano tutti e sedici col muso rivolto allo stesso angolo.',
          'Last time I left sixteen in there. Come morning, all sixteen had their noses to the same corner.',
          'Novissime sedecim ibi reliqui. Mane omnes sedecim eodem angulo naribus admotis inveni.'),
        v(0,'Per farli uscire abbiamo dovuto bendarli uno per uno.',
          'They wouldn’t budge till we covered their eyes.','Moveri noluerunt donec oculos eorum teximus.'),
        v(0,'Vieni con me oltre l’arco. Mio figlio è là con Baian e gli altri.','Come through the arch with me. My son’s there with Baian and the others.',
          'Veni. Filius meus cum Baiano et ceteris trans arcum est.'),
      ],reply('wall','In quell’angolo c’è ancora la pittura sul muro?','Is that old painting still in the corner of the stable?')),
      wall:gate([
        v(2,'Quella con gli uomini a quattro zampe? C’era già ai tempi di Alzeco.',
          'The one with the men crawling on all fours? It was there in Alzeco’s day.',
          'Illa ubi homines quadrupedes sunt? Iam tempore Alzeconis ibi erat.'),
        v(3,'È venuto giù un pezzo d’intonaco. Adesso si vede anche cosa hanno sulla schiena.',
          'Some plaster fell off. Now you can see what’s on the men’s backs.',
          'Pars tectorii cecidit. Nunc videtur quid in tergo ferant.','tack'),
        v(4,'Baian, si fa buio. Dove mettiamo i cavalli stanotte?',
          'It’s getting dark, Baian. Where do we keep the horses tonight?',
          'Baiane, advesperascit. Ubi equos hac nocte ponimus?'),
      ],reply('out','Restate alla porta. Vi mando un uomo di guardia.','Stay by the gate. I’ll send a night watchman.'),
        reply('yard','Usate il nostro cortile. Pagate solo la paglia.','Use our yard. You only owe us for straw.'),
        reply('picture','Vi do il pascolo. Ma cos’hanno sulla schiena?','Take the pasture. What’s on the men’s backs?')),
      out:gate([v(2,'Mandalo a mezzanotte. Fino ad allora faccio io.',
        'Send him at midnight. I’ll take the first watch.',
        'Media nocte eum mitte. Primam vigiliam ego agam.')]),
      yard:gate([v(4,'Allora siamo pari. La paglia l’ho pagata a tuo padre stamattina.',
        'Then we’re square. I paid your father for the straw this morning.',
        'Ergo nihil debeo. Patri tuo mane pro stramine solvi.')]),
      picture:gate([v(3,'Hai mai visto una zecca gonfia di sangue? Voltala dalla parte della pancia. Ecco, così.',
        'Ever seen a tick full of blood? Turn it belly up. Like that.',
        'Vidistine ricinum plenum sanguine? Verte eum ventre sursum. Sic.'),
        n('Diedi loro il pascolo fuori le mura. Quella notte mi fece piacere sapere che la nostra stalla era vuota.','I gave them the pasture outside the walls. By then I was glad they’d left our stable empty.')]),
    },
  },
  {
    id:'viper',title:['La vipera d’oro','The Golden Viper'],
    hook:['Tuo zio sta morendo. Vuole la comunione, ma ogni volta che il vescovo gli avvicina il calice serra le labbra.',
      'Your uncle is dying. He wants communion, but each time the bishop brings the cup to his lips, he shuts his mouth.'],
    scenes:{
      start:cup([
        n('Da noi i vecchi dicevano sempre «lei» quando parlavano del calice di Santa Maria. Capii perché la sera che il vescovo lo portò a mio zio Agilulfo, ormai in fin di vita.',
          'The old people in my family always called the gold cup at Santa Maria “she”. I found out why the night the bishop brought it to my dying uncle Agilulf.'),
        v(0,'Digli di prenderne un altro. Anche di terracotta.','Ask him for another cup. A clay one will do.',
          'Roga eum ut alium calicem sumat. Etiam fictilem.'),
        v(1,'Tuo zio crede che per fare questo calice abbiano usato l’oro della vipera. Quella che il vescovo Barbato fece fondere ai tempi di tuo nonno.',
          'He thinks this cup was made from the golden viper. Bishop Barbatus had the gold snake melted down when your grandfather was alive.',
          'Putat hunc calicem ex vipera aurea factum esse. Barbatus episcopus serpentem aureum avo tuo vivo conflari iussit.'),
        v(0,'Tuo nonno mandava me a darle da mangiare.',
          'Your grandfather used to send me in to feed her.','Avus tuus me mittebat ut cibum ei darem.'),
      ],reply('feed','Davate da mangiare a una vipera d’oro? E che cosa?','You fed the gold snake? What did you give her?')),
      feed:cup([
        v(0,'Latte, per lo più. In una scodella bassa.','Milk, mostly. In a shallow bowl.',
          'Lac plerumque. In patella.'),
      ],reply('milk','E chi svuotava la scodella?','Who emptied the bowl?')),
      milk:cup([v(0,'Nessuno.','Nobody.','Nemo.')],
        reply('other','Padre, per questa volta usate un altro calice.','Father, use another cup just this once.'),
        reply('same','Zio, bevo io per primo da quel calice.','Uncle, I’ll drink from it first.')),
      other:cup([v(1,'Va bene. Rimani con lui. Non voglio che muoia senza essersi comunicato.',
        'Very well. Stay with him. I won’t have him die without communion.',
        'Bene. Mane cum eo. Nolo eum sine communione mori.')]),
      same:cup([n('Bevvi. Nel posare le labbra sull’orlo, mio zio piegò appena il capo di lato. Gli avevo visto fare quel gesto per dar da bere a un uccellino senza spaventarlo con la propria ombra.',
        'I drank. My uncle put his lips to the gold and tilted his head to keep his shadow off the wine. I had seen him do the same when he gave water to a frightened bird.')]),
    },
  },
  {
    id:'lime',title:['I fornaciai','The Lime Burners'],
    hook:['Manca la calce per il tetto. Al tempio degli Egizi i fornaciai si rifiutano di cuocere altro marmo.',
      'The roofers need lime. The men who burn marble to make it have stopped work at the old Egyptian temple.'],
    scenes:{
      start:quarry([
        n('Per farne calce si cuoceva il marmo del vecchio tempio. Un giorno, accanto al mio letto, si staccò un pezzo d’intonaco. Dal muro spuntò un’unghia di marmo grande quanto il mio pugno.',
          'We burnt marble from the old temple to make lime for our walls. Once the plaster fell beside my bed. Under it was a marble thumbnail as big as my fist.'),
        v(0,'È venuta fuori la testa di una statua. Una corona di serpi e il collo spezzato di netto. Io l’ho lasciata dov’era.',
          'We dug up the head of a statue. Snakes for a crown, the neck broken clean across. I left it where it lay.',
          'Effodimus caput statuae. Coronam serpentium habet et collum fractum. Ubi erat reliqui.'),
        v(0,'Mio cognato s’è portato a casa un orecchio di marmo per far giocare la bambina. È tornato a rimetterlo a posto in piena notte.',
          'My brother-in-law took one marble ear home for the baby to play with. In the dead of night he came back to put it where he’d found it.',
          'Sororius meus aurem marmoream domum tulit ut infans luderet. Media nocte rediit ut eam reponeret.'),
      ],reply('why','Che cos’è successo in casa?','What happened at home?')),
      why:quarry([
        v(0,'La piccola s’era staccata dal seno. Le colava un filo di latte dalla bocca. Quando mia sorella ha visto da che parte le colava s’è messa a urlare.',
          'The baby stopped sucking. A little milk ran out of her mouth. My sister saw which way it ran and started screaming.',
          'Infans sugere desiit. Paulum lactis ex ore fluxit. Soror mea clamavit ubi vidit qua parte flueret.'),
      ],reply('which','Da che parte?','Which way?')),
      which:quarry([v(0,'In su. Verso gli occhi.','Up. Towards her eyes.','Sursum. Ad oculos.')],
        reply('bury','Seppellite la testa. Vi pago la giornata.','Bury the head. I’ll pay you for the day.'),
        reply('kiln','Mettete la testa nella fornace.','Burn the head in the lime kiln.')),
      bury:quarry([n('Pietro mi mise in conto sei uomini. Io ne avevo visti tre. Gli altri tre, mi spiegò, avrebbero passato la notte di guardia alla terra smossa.',
        'Peter charged me for six men. I’d seen only three. The other three, he said, would sit up all night to watch the spot where they’d buried the head.')]),
      kiln:quarry([v(0,'Allora venite alla fornace con noi. E restate finché la testa non si sbriciola.',
        'Then come to the kiln with us. Stay till the head crumbles.','Venite ergo ad fornacem nobiscum. Manete donec caput in pulverem cadat.')]),
    },
  },
  {
    id:'dianare',title:['Le Dianare','The Dianare'],
    hook:['Frate Deusdedit cerca una donna che stamattina gli ha chiesto se si può ritirare una maledizione.',
      'Brother Deusdedit is looking for a woman who asked him this morning if a curse could be taken back.'],
    scenes:{
      start:chapel([
        n('Fra i monaci che m’insegnarono il latino ce n’era uno solo a cui avrei osato confessare un peccato grave. Era frate Deusdedit. Lo trovai sulla soglia di Sant’Ilario, in attesa di una donna.',
          'There was only one monk I would have trusted with a grave sin. I found Brother Deusdedit at the door of Sant’Ilario, waiting for a woman.'),
        v(0,'Stamattina è venuta una donna. Mi ha chiesto se si può ritirare una maledizione.',
          'A woman came here this morning. She asked me if a curse could be taken back.',
          'Hodie mane venit ad me mulier. Quaesivit an maledictum revocari posset.'),
        v(0,'Sono andato a chiamare l’abate. Al ritorno non c’era più. Suo marito sta morendo.',
          'I went to fetch the abbot. When I came back she’d gone. Her husband is dying.',
          'Abbatem vocare ivi. Cum redii, iam abierat. Maritus eius moritur.'),
        v(0,'Sul far della sera un confratello l’ha vista prendere il sentiero del bosco con altre due donne. Andresti a cercarla?',
          'One of the brothers saw her take the path into the woods with two women at dusk. Will you go after her?',
          'Sub vesperum unus ex fratribus vidit eam cum duabus mulieribus in silvam ire. Vis eam quaerere?'),
      ],reply('rite','La cerco sul sentiero nel bosco.','I’ll follow the path into the woods.')),
      rite:wood([
        v(1,'Quando ho maledetto mio marito ho detto il suo nome due volte.','When I cursed my husband I said his name twice.','Quando viro meo maledixi, bis dixi nomen eius.'),
        v(2,'Allora per disfare il maleficio dobbiamo dirlo due volte. Ripetimi le parole, tali e quali.',
          'Then we must say it twice to undo the curse. Tell me the very words you used.',
          'Bis ergo dicendum est ut solvatur maledictum. Repete mihi verba ipsa quae dixisti.'),
        n('Per un istante, a occhi chiusi, mi credetti ancora in chiesa. Davanti a un toro di pietra, nel folto del bosco, le tre donne bruciavano incenso. Dissi che mi mandava frate Deusdedit.',
          'For an instant, with my eyes shut, I was back in church. Here in the deep woods three women were burning incense before a stone bull. I told them Brother Deusdedit had sent me.','wick'),
        v(1,'Sei notti fa sono venuta qui a chiedere che mio marito morisse. Al mattino aveva già la febbre.',
          'Six nights ago I came here and asked for my husband to die. By morning he had the fever.',
          'Ante sex noctes huc veni et petivi ut maritus meus moreretur. Mane iam febrim habebat.'),
      ],reply('wife','Perché l’hai maledetto? E perché sei tornata?','Why did you curse him? What changed?'),reply('elder','Potete sciogliere la maledizione?','Can you lift the curse?'),
        reply('report','Lasciale in pace e torna dal frate.','Leave them in peace and go back to the monk.')),
      wife:wood([
        v(1,'Mi aveva rotto due dita. Avevo paura di tornare a casa.',
          'He’d broken two of my fingers. I was afraid to go home.','Duos mihi digitos fregerat. Timebam domum redire.'),
        v(1,'Stanotte mi ha supplicata di stendermi accanto a lui. Aveva paura di morire solo. Sono rimasta fino all’alba. Vorrei potermi rimangiare quelle parole.',
          'Last night he was afraid to die alone. He begged me to lie beside him. I stayed till morning. I want to take back what I said.',
          'Hac nocte solus mori timebat. Rogavit me ut iuxta eum iacerem. Usque ad lucem mansi. Verba mea revocare volo.'),
      ],reply('report','Torno da frate Deusdedit.','Return to Brother Deusdedit.')),
      elder:wood([
        v(2,'Una volta ho sciolto una maledizione. Quell’uomo era più giovane. Riusciva ancora a mandar giù un po’ d’acqua.',
          'I’ve lifted a curse once before. That man was younger. He could still swallow a little water.',
          'Semel iam maledictum solvi. Iunior erat ille. Adhuc poterat paululum aquae bibere.'),
        v(2,'Ti prego, lasciaci. Abbiamo già perso troppo tempo.','Please leave us. We’ve lost time enough.',
          'Quaeso, relinque nos. Iam diu moramur.'),
      ],reply('report','Torno da frate Deusdedit.','Return to Brother Deusdedit.')),
      report:chapel([v(0,'Hai trovato la donna nel bosco?','Did you find the woman in the woods?','Invenisti mulierem in silva?')],
        reply('hide','Non ho visto nessuno.','I saw no one.'),reply('help','Vuole sciogliere la maledizione. Potete aiutarla?','She wants to undo the curse. Can you help her?'),
        reply('tell','Ho visto tre donne bruciare incenso davanti a un toro di pietra.','I saw three women burn incense before a stone bull.')),
      hide:chapel([v(0,'Allora andrò a casa loro a vegliare il marito.','Then I’ll go to their house and sit with her husband.',
        'Tunc ad domum eius ibo et cum eo vigilabo.')]),
      help:chapel([v(0,'Chiederò all’abate di confessarla stanotte. Dille che può entrare dall’orto.',
        'I’ll ask the abbot to hear her confession tonight. She can slip in through the garden.',
        'Rogabo abbatem ut hac nocte confessionem eius audiat. Dic ei per hortum intrare posse.')]),
      tell:chapel([v(0,'Un toro? Era in piedi o disteso? Devo riferire al vescovo esattamente ciò che hai visto.',
        'A bull? Was it standing or lying down? I must tell the bishop exactly what you saw.',
        'Taurus? Stabat an iacebat? Oportet me episcopo narrare omnia quae vidisti.')]),
    },
  },
  {
    id:'naples', title:['Tre per tre','Three for Three'],
    hook:['Un notaio greco venuto da Napoli ha preso alloggio alla Domus Graeca. Ha una lettera per Gisulfo e un regalo per te.',
      'A Greek notary from Naples has taken a room at the Domus Graeca. He has a letter for Gisulf and a present for you.'],
    scenes:{
      start:lodging([
        n('Leonzio scriveva per il duca di Napoli. Gli avevano prestato una stanza sopra il magazzino di un mercante greco. La prima sera cenò da noi.',
          'Leontios wrote letters for the duke of Naples. A Greek merchant had lent him a room above his storeroom. On his first evening he ate at our house.'),
        n('Per ringraziarmi del vino mi regalò un pendaglio di bronzo. Una colomba da una parte. Sull’altra mi fece seguire le lettere col dito.',
          'To thank me for the wine he gave me a bronze pendant. A dove on one side. He guided my finger over the letters on the other.','silver'),
        n('ΕΙΡΗΝΗ. In greco, pace. A tavola mio padre gli aveva chiesto se a Napoli quella parola si usava ancora.',
          'ΕΙΡΗΝΗ. Greek for peace. Over supper my father had asked him if they still used that word in Naples.'),
        n('Al porto arrivavano ancora famiglie da Cartagine, caduta in mano agli Arabi due anni prima. Un ufficiale della flotta mandata a salvarla ora sedeva sul trono a Costantinopoli.',
          'Families were still coming into port from Carthage. The Arabs had taken it two years ago. An officer from the fleet sent to save it now sat on the throne in Constantinople.'),
        n('Fino a due anni prima il notaio e l’imperatore si chiamavano tutti e due Leonzio. Mi mostrò il nome nuovo in testa alla lettera. Tiberio.',
          'Two years ago the notary and the emperor had both been called Leontios. He showed me the new name at the head of the letter. Tiberius.','vellum'),
        n('Mi pregò di riferire a Gisulfo la proposta di Napoli. All’alba, sul ponte, tre prigionieri nostri in cambio di tre dei loro. I nomi erano già scritti.',
          'He begged me to take Naples’ offer to Gisulf. At dawn on the bridge, three of our captives in exchange for three of theirs. The names were already written.'),
        n('Prima di andare a corte dovevo verificare che tutti e tre fossero in grado di camminare. Li tenevano accanto al granaio del duca.',
          'Before going to court I was to make sure all three could walk. They were being held beside the duke’s granary.'),
      ],reply('count','Va’ al granaio ducale.','Go to the ducal granary.')),
      count:granary([
        n('Alla porta trovai Agata, la levatrice. Dal mio elenco lesse prima i nomi dei due fratelli, poi quello della sorella, Maria. A ogni nome piegava un dito.',
          'I found Agatha the midwife at the door. From my list she read the names of two brothers and their sister Mary. For each name she folded down a finger.'),
        n('Dal granaio venne uno strillo. Agata piegò il quarto dito.',
          'A thin cry came from the granary. Agatha folded down a fourth finger.'),
        n('Maria aveva partorito nella notte. La guardia aveva ordine di lasciar passare solo chi figurava sulla lista. Agata mi chiese in prestito il pendaglio.',
          'Mary had given birth in the night. The guard had orders to let through only those on the list. Agatha asked to borrow my pendant.'),
        n('Tornò col bronzo ancora caldo. Maria sapeva leggere il greco. Aveva scelto il nome per la bambina.',
          'She brought it back warm. Mary could read Greek. She had chosen a name for her daughter.','silver'),
      ],reply('petition','Porta a Gisulfo la proposta di Napoli.','Take the offer from Naples to Gisulf.')),
      petition:audienceHall([
        n('Riferii al duca le parole di Leonzio. Tre per tre, sul ponte, all’alba. Poi gli dissi di Irene.',
          'I gave the duke Leontios’ message. Three for three, on the bridge at dawn. Then I told him about Irene.','vellum'),
        n('Gisulfo mi porse la penna. Se avessimo aggiunto un nome, i suoi uomini avrebbero preteso un quarto prigioniero da Napoli. Come volevo scrivere l’ordine?',
          'Gisulf handed me the pen. Add another name and his men would demand a fourth captive from Naples. How would I word the order?'),
      ],reply('arms','«Maria con la figlia in braccio».','“Mary with her daughter in her arms.”'),
        reply('pledge','Aggiungi Irene. Offriti come garante.','Add Irene. Stand surety for her.'),
        reply('delay','Chiedi un rinvio e due elenchi nuovi.','Ask for time to draw up two new lists.')),
      arms:audienceHall([
        n('Il duca contò le righe. Tre. Fece aggiungere che, se Maria era troppo debole, un fratello poteva portare la piccola per lei.',
          'The duke counted the lines. Three. He had the clerk add that if Mary was too weak, either brother could carry the baby for her.','scratch'),
      ],reply('cloak','Riporta l’ordine a Leonzio.','Take the order back to Leontios.')),
      pledge:audienceHall([
        n('Gisulfo fece scrivere Irene per esteso. Finché Napoli non avesse liberato un quarto dei nostri, avrei dormito a corte, sotto guardia. Mi lasciò la sera per avvertire mio padre.',
          'Gisulf had Irene’s name written out in full. Until Naples freed a fourth man I would sleep under guard at court. He gave me the evening to tell my father.','scratch'),
      ],reply('bond','Porta a Leonzio il tuo impegno.','Take your pledge to Leontios.')),
      delay:audienceHall([
        n('Gisulfo trattenne il sigillo. Fece mandare un letto a Maria e affidò a me il compito di avvertire le tre famiglie che aspettavano i nostri al ponte.',
          'Gisulf withheld his seal. He sent a bed to Mary and left it to me to tell the three families waiting for our people at the bridge.','toll'),
      ],reply('copy','Chiedi a Leonzio di scrivere a Napoli.','Ask Leontios to write to Naples.')),
      cloak:{...lodging([
        n('Leonzio copiò l’ordine in greco. A metà di una riga si fermò. Anche lui aveva scritto «in braccio» e gli era venuto da cullare la penna.',
          'Leontios copied the order into Greek. Halfway down a line he stopped. He too had written “in her arms” and caught himself rocking the pen.','scratch'),
        n('Gli lasciai il pendaglio da portare a Maria. Nel suo elenco, accanto al nome della madre, disegnò una colomba.',
          'I left him the pendant for Mary. On his list, beside her name, he drew a dove.'),
      ]),revisit:['Accanto a Maria c’è ancora la colomba. Tre righe, quattro persone.',
        'The dove is still there beside Mary’s name. Three lines, four people.']},
      bond:{...lodging([
        n('Leonzio lesse il mio nome sotto quello di Irene. Si sfilò l’anello d’oro e lo avvolse nella lettera per Napoli. Conosceva un uomo che avrebbe accettato l’oro per il riscatto.',
          'Leontios read my name beneath Irene’s. He slipped off his gold ring and wrapped it in the letter to Naples. He knew a man who would take gold for the ransom.','silver'),
        n('Gli offrii il pendaglio. Scosse il capo. Sul dito gli era rimasta una striscia bianca. Continuava a farci girare un anello che non c’era più.',
          'I offered him the pendant. He shook his head. There was a pale band on his finger. He kept turning the ring that was no longer there.'),
      ]),revisit:['Leonzio aspetta la risposta da Napoli. Il mio nome è ancora sotto quello di Irene.',
        'Leontios is waiting for word from Naples. My name is still beneath Irene’s.']},
      copy:{...lodging([
        n('Sul foglio nuovo Leonzio scrisse per prima Irene. Poi lasciò asciugare l’inchiostro e si mise il mantello.',
          'On the fresh sheet Leontios wrote Irene’s name first. Then he let the ink dry and put on his cloak.','scratch'),
        n('Conosceva il padre di uno dei nostri. A dare la notizia alle famiglie saremmo andati insieme.',
          'He knew the father of one of our men. We would break the news to the families together.'),
      ]),revisit:['Leonzio ha rifatto la lista tre volte. Irene è sempre in cima.',
        'Leontios has copied the list three times. Irene always comes first.']},
    },
  },
  {
    id:'benedettine', title:['Due colpi','Two Taps'],
    hook:['È la prima notte di Ada tra le benedettine di San Pietro. Nessuna le ha detto come si sveglia suor Berta.',
      'It’s Ada’s first night with the Benedictine sisters of San Pietro. Nobody has told her how to wake Sister Bertha.'],
    scenes:{
      start:sisters([
        n('Dopo compieta, a San Pietro, si taceva. Trovai suor Berta in chiesa, con la novizia. Avevano appena sepolto mia zia Agnese.',
          'After Compline the sisters kept silence at San Pietro. I found Sister Bertha in church with the novice. They had just buried my aunt Agnes.'),
        n('Berta mi tese la mano. Si diede due colpetti sul dorso e indicò Ada.',
          'Bertha held out her hand, tapped the back of it twice and pointed to Ada.'),
        n('Nella Regola di san Benedetto si legge che bisogna svegliarsi a vicenda. Berta non sentiva più la campana. Mia zia le dava due colpi sulla sponda del letto.',
          'The Rule of Saint Benedict says to help each other wake for prayer. Bertha could no longer hear the bell. My aunt would tap twice on her bed frame.','knocks'),
      ],reply('hand','Mostro ad Ada il gesto di mia zia.','Show Ada how my aunt did it.'),
        reply('ear','Accosto l’orecchio alla mano di Berta.','Put my ear to Bertha’s hand.')),
      hand:{...sisters([
        n('Battei due volte sul palmo di Ada. Lei fece altrettanto con Berta. La vecchia scosse il capo e mi prese il polso.',
          'I tapped twice on Ada’s palm. She did the same to Bertha. The old woman shook her head and took my wrist.'),
        n('Due colpi. Aspettò. Quando le risposi con altri due, mi lasciò andare.',
          'Two taps. She waited. When I tapped twice in reply, she let go.'),
        n('A vicenda. Ecco perché mia zia, quando mi leggeva la Regola, ci teneva tanto a quelle due parole. Era lei che si riaddormentava.',
          'Each other. Now I knew why my aunt always stressed those two words when she read me the Rule. She was the one who kept falling back asleep.'),
      ]),revisit:['Stavolta Ada aspetta la risposta, con le dita ancora sul polso di Berta.',
        'This time Ada waits for the answer, her fingers still on Bertha’s wrist.']},
      ear:{...sisters([
        n('Sentii una risata. Piano, a bocca chiusa. Berta si appoggiò la guancia al dorso della mano e finse di russare.',
          'I heard a muffled laugh. Bertha laid her cheek on the back of her hand and pretended to snore.'),
        n('Riconobbi subito mia zia. A Natale s’era addormentata in piedi, a metà di un salmo.',
          'I knew my aunt at once. One Christmas she’d fallen asleep on her feet halfway through a psalm.'),
        n('Ada capì prima di me. Due colpi per svegliare Berta. Altri due, di rimando, per tenere sveglia Agnese.',
          'Ada understood before I did. Two taps to wake Bertha. Two taps back to keep Agnes awake.','knocks'),
      ]),revisit:['Ada ha imparato a imitare mia zia. Berta si copre la bocca con tutte e due le mani.',
        'Ada has learned to do my aunt’s snore. Bertha covers her mouth with both hands.']},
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
    case 'xli':return t('Put your hands near the lamp.','Scaldati le mani alla lucerna.');
    case 'sara':
      if(scene==='mare'){
        if(index===2)return t('Where’s Nathan?','Dov’è Natan?');
        return index===0?t('I’ll write to you from Naples.','Ti scrivo appena arrivo a Napoli.')
          :t('Her aunt lives by the harbour in Naples.','A Napoli sua zia abita vicino al porto.');
      }
      return index===2?t('I’ll fetch my boys from the stable.','Vado a riprendere i miei figli alla stalla.')
        :index===1?t('Forgive me. I meant to tell him myself that Sarah wouldn’t marry him.','Perdonami. Volevo dirglielo io che Sara non lo sposava.')
          :t('I heard what you told the groom. Thank you.','Ho sentito cosa hai detto allo sposo. Grazie.');
    case 'horses':
      if(index===2)return scene==='out'?t('Tell your watchman I’ll meet him at the gate at midnight.','Di’ all’uomo di guardia che a mezzanotte mi trova alla porta.')
        :t('We leave for Sepino at dawn.','All’alba ripartiamo per Sepino.');
      if(index===3)return scene==='picture'?t('You should see the size of that thing on the wall.','Se vedessi com’è grossa quella bestia sul muro…')
        :t('The grey mare’s finally settled.','La cavalla grigia finalmente s’è calmata.');
      if(index===4)return scene==='yard'?t('I’ll sweep the yard before we go.','Prima di partire spazzo il cortile.')
        :t('Could you send the straw out here?','Ci fai portare qui la paglia?');
      return index===1?t('I’ll fetch water for the horses.','Vado a prendere l’acqua per i cavalli.')
      :t('Listen. The horses are eating again.','Senti. I cavalli hanno ripreso a mangiare.');
    case 'bridge':return scene==='mill'?t('Will the bride and groom pass the mill before noon?','Passeranno dal mulino prima di mezzogiorno, gli sposi?')
      :t('Tell my daughter she can bring the children if she likes.','Di’ a mia figlia che se vuole può portare anche i bambini.');
    case 'doves':return scene==='wait'?t('I’ll wait here a little longer. You put the pole under cover, didn’t you?','Aspetto ancora un po’ qui. Il palo è al riparo, vero?')
      :t('Leave the dove just as she is. She’s facing home now.','La colomba lasciala così. Adesso guarda verso casa.');
    case 'theatre':{
      const mill=scene==='mill';
      if(index===1)return mill
        ?t('Can I take my stone to the mill?','Posso portare il mio sasso al frantoio?')
        :t('Sit here. If you put your ear to the wall you can hear them better.','Siediti qui. Se metti l’orecchio contro il muro li senti meglio.');
      if(index===2)return mill
        ?t('I’ll see to the hides. Tell Lucia she can sleep in.','Alle pelli ci penso io. Di’ a Lucia che domani può alzarsi tardi.')
        :t('If you’re staying, mind the low beam by the bed.','Se resti, occhio alla trave bassa vicino al letto.');
      if(index===3)return mill
        ?t('I’ve left a lamp by the door for their walk to the mill.','Ho lasciato una lucerna alla porta per il viaggio al frantoio.')
        :t('I’ll leave my door open tonight. Call if you need me.','Stanotte lascio la porta aperta. Chiamami se hai bisogno.');
      return mill
        ?t('I’ve packed his blanket. We’ll take the key back in the morning.','Ho preso la sua coperta. Ti riportiamo la chiave domattina.')
        :t('Speak softly. He’s almost asleep.','Parla piano. Sta per addormentarsi.');
    }
    case 'theodora':return index?t('Theodora’s asleep. Come back in the morning.','Teodora dorme. Torna domattina.')
      :t('I’ll sit with Theodora till dawn.','Veglio io su Teodora fino all’alba.');
    case 'gold':return index?t('I’ll weigh the next coin for you.','La prossima moneta te la peso io.')
      :scene==='deal'?t('Give your mother my regards.','Salutami tua madre.')
        :t('I’ve put the silk aside.','Ti ho messo da parte la seta.');
    case 'book':return scene==='keep'?t('Keep the book out of the damp, please.','Tieni il libro all’asciutto, mi raccomando.')
      :t('Let me speak to the abbot first.','Con l’abate lascia che parli io per primo.');
    case 'viper':return index?t('Stay with your uncle.','Resta con tuo zio.'):t('Sit with me a while.','Siediti qui un po’.');
    case 'lime':return scene==='bury'?t('We’ll take turns watching the place where we buried the head tonight.','Stanotte facciamo i turni di guardia dove abbiamo sepolto la testa.')
      :t('It’ll take all night for that head to crumble in the kiln.','Prima che quella testa si sbricioli nella fornace ci vorrà tutta la notte.');
    default:return t('Pray for that woman and her husband.','Prega per quella donna e per suo marito.');
  }
}
