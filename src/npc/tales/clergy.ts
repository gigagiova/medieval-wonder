import type { Tales } from './types';

// The red thread is a fictional errand. The lamp and jug can be found in
// the second side gallery. See PORTICUS.md and PEOPLE.md for the setting.
export const clergy: Tales = {
  presbyter: [
    {
      ask: 'Who taught you to sing?',
      la: 'Mater mea, dum panem faciebat. Si verbum omittebam, cessabant manus eius.',
      en: 'My mother, as she made bread. If I missed a word, her hands stopped.',
      next: [{
        ask: 'Do you still miss a word?',
        la: 'Hodie duo. Sedebat ante me puer sine dentibus et mecum cantabat.',
        en: 'Two today. A little boy with no teeth sat in front of me, singing along.',
      }],
    },
    {
      ask: 'Will you bless my journey?',
      la: 'Dominus custodiat introitum tuum et exitum tuum. In pace vade.',
      en: 'May the Lord keep your coming in and your going out. Go in peace.',
      bless: true,
    },
  ],

  diaconus: [
    {
      ask: 'Why sing in Greek?',
      la: 'Kyrie eleison. Domine, miserere. Paucis verbis multa petimus.',
      en: 'Kyrie eleison. Lord, have mercy. We ask a great deal in very few words.',
      next: [{
        ask: 'May I answer you?',
        la: 'Christe eleison. Dic lente. Etiam qui ad ostium stant respondere volunt.',
        en: 'Christe eleison. Take it slowly. Even the people at the door want to answer.',
      }],
    },
    {
      ask: 'What was your first duty?',
      la: 'Linteamina lavare. Semel vinum aqua calida eluere conatus sum. Adhuc macula manet.',
      en: 'Washing the linens. Once I tried to get wine out with hot water. The stain is still there.',
    },
  ],

  monachus: [
    {
      ask: 'What keeps you awake at night?',
      la: 'Fratrem aegrotum noctu custodio. Hac nocte voce abbatis nostri prioris me allocutus est.',
      en: 'I sit up with a sick brother. Last night he spoke to me in the voice of our old abbot.',
      next: [{
        ask: 'Where is the old abbot now?',
        la: 'Mortuus est antequam hic frater ad nos veniret. Prior iubet alium fratrem hac nocte mecum vigilare.',
        en: 'He died before this brother came to us. The prior says I must have another man with me tonight.',
      }],
    },
    {
      ask: 'How do you learn a whole book by heart?',
      la: 'Unum versum mane disco. Per diem eum rumino, sicut bos fenum.',
      en: 'I learn one verse in the morning. All day I chew it over like an ox with its hay.',
    },
  ],

  sanctimonialis: [
    {
      ask: 'Did you know Theuderada?',
      la: 'Soror maior meminit dominae Theuderadae. Ego in domo quam illa nobis dedit consenescam.',
      en: 'Our elder sister remembers Lady Theuderada. I shall grow old in the house she gave us.',
      next: [{
        ask: 'What does your sister remember?',
        la: 'Manus eius semper frigidas. De auro multa narrant. Soror de manibus loquitur.',
        en: 'How cold her hands always were. People tell all sorts of tales about the gold. Our sister talks about her hands.',
      }],
    },
    {
      ask: 'How do I find the convent in the fog?',
      la: 'Audi campanam. Hic extra muros sumus. Ad Caballum alteram ecclesiam Petri invenies.',
      en: 'Listen for the bell outside the walls. Saint Peter’s at the Horse is the other church.',
    },
  ],

  peregrinus: [
    {
      ask: 'Which road takes you east?',
      la: 'Sub arcu Portae Aureae transibo. Inde per viam Traianam ad montem Garganum pergo.',
      en: 'I’ll go under the arch of the Golden Gate. From there I take the Via Traiana towards Mount Gargano.',
      next: [{
        ask: 'What will you ask of Michael?',
        la: 'Ut soror mea iterum audiat. Iam duos annos filium suum loquentem non audivit.',
        en: 'That my sister may hear again. It’s been two years since she heard her little boy speak.',
      }],
    },
    {
      ask: 'How far is a day’s walk?',
      la: 'Interroga me mane et dicam tibi viginti milia. Interroga me vespere et dicam decem.',
      en: 'Ask me in the morning and I’ll tell you twenty miles. Ask me in the evening and I’ll say ten.',
    },
  ],

  mendicus: [
    {
      ask: 'Where can I sleep dry?',
      la: 'Exi per portam Sancti Laurentii. Ad dexteram descende ad porticus. Longe ab ostio dormi.',
      en: 'Leave by Saint Lawrence’s gate. Go downhill to the right to the galleries. Sleep well back from the entrance.',
      next: [{
        ask: 'Where do you sleep?',
        la: 'Ubi canis meus iacet. Ante me sentit unde ventus venturus sit.',
        en: 'Where my dog lies down. He knows which way the wind will blow long before I do.',
      }],
    },
    {
      ask: 'What do you need tonight?',
      la: 'Paulum olei ad pedes. Vides has rimas? Cum gelat, sanguis exit.',
      en: 'A little oil for my feet. See those cracks? They bleed when it freezes.',
    },
  ],

  'hospitium.1': [
    {
      ask: 'Who mended your shoe?',
      la: 'Mulier corrigiam meam filo rubro refecit. Pro mercede unam orationem petivit.',
      en: 'A woman mended my sandal strap with red thread. She asked for one prayer in payment.',
      next: [{
        ask: 'Who should you pray for?',
        la: 'Hoc nescio! Dum calceum induo, abiit. Quaere diaconum in atrio Sanctae Mariae. Is eam vidit.',
        en: 'I wish I knew! She vanished while I put my shoe on. Ask the deacon in the atrium of Saint Mary’s. He saw her.',
        gives: 'clergy-thread',
      }],
    },
    {
      ask: 'What’s written on the wall?',
      la: 'Versus antiqui de hospite Beneventano. Dum turdos assat, paene domum incendit.',
      en: 'Old verses about an innkeeper here in Benevento. He nearly burnt the house down roasting thrushes.',
    },
    {
      ask: 'I found the name you need. Her father was Paulus.',
      needs: 'clergy-paulus',
      la: 'Paulus. Nunc scio. Quotiens corrigiam hanc ligo, pro Paulo orabo. Usque ad Garganum.',
      en: 'Paulus. Now I know. Every time I tie this strap I’ll pray for Paulus, all the way to Gargano.',
    },
  ],

  'atrium.1': [
    {
      ask: 'Why count the loaves twice?',
      la: 'Semel pro his qui hic sunt. Iterum pro his qui de lecto surgere non possunt.',
      en: 'Once for those who came. A second time for those who can’t get out of bed.',
      next: [{
        ask: 'Who takes bread to the sick?',
        la: 'Ille qui stipem petit. Omnia ostia novit. Ego semper in vico eodem erro.',
        en: 'That fellow asking for alms. He knows every door. I always get lost in the same lane.',
      }],
    },
    {
      ask: 'Why such different columns?',
      la: 'Ex aliis aedificiis sunt. «Ad brevem columnam», pueris dico. Ibi me semper inveniunt.',
      en: 'They came from other buildings. “By the short one,” I tell the children. They always find me there.',
    },
    {
      ask: 'Who mended Sergius’s shoe?',
      needs: 'clergy-thread',
      la: 'Filum rubrum? Filia sutoris. Oleum fert ad porticus extra portam Sancti Laurentii. Ibi fratrem interroga.',
      en: 'Red thread? The cobbler’s daughter. She takes oil to the galleries outside Saint Lawrence’s gate. Ask the monk there.',
      gives: 'clergy-oil',
      next: [{
        ask: 'Which way beyond the gate?',
        la: 'Per Appiam ambula. Ubi via dividitur, ad dexteram descende.',
        en: 'Take the Appia. Where it forks, go downhill to the right.',
      }],
    },
  ],

  'quadraginta.0': [
    {
      ask: 'Who lit that lamp?',
      la: 'Ego. A porta veniens, intra secundum meatum ad dexteram. Ibi iuxta lucernam urceolum invenies.',
      en: 'I did. Coming from the gate, take the second passage on your right. You’ll find a little jug beside the lamp.',
      next: [{
        ask: 'Why leave the jug?',
        la: 'Date nobis de oleo vestro. Si quis nocte venerit, habebit unde lucernam impleat.',
        en: '“Give us some of your oil.” Whoever comes here in the night will have enough to fill the lamp.',
      }],
    },
    {
      ask: 'Does this lead into town?',
      la: 'Si ad portam redire vis, sub caelo eundum est. Hic sub terra semel iam erravi.',
      en: 'Go back above ground if you want the gate. I’ve lost my way down here once already.',
    },
    {
      ask: 'The cobbler’s daughter brings oil?',
      needs: 'clergy-oil',
      la: 'Ita, pro patre suo, qui mortuus est. Roga Vitalem ad Sanctum Petrum ad Caballum. Nomen sutoris in missa recitat.',
      en: 'Yes, in memory of her father. Ask Vitalis at Saint Peter’s at the Horse. He reads the cobbler’s name at Mass.',
      gives: 'clergy-memory',
    },
  ],

  'modestoPorter.0': [
    { ask: 'Who comes here to learn?', la: 'Filia figuli ante lucem venit. Hodie tabulam ceratam apud fratrem Maurum reliquit. Quaere eum ad mensas scribentium.',
      en: 'The potter’s daughter comes before dawn. She left her wax tablet with Brother Maurus today. Look for him at the writing desks.', gives: 'wax-tablet' },
    { ask: 'May I come in with muddy shoes?', la: 'Vide vestigia mea. Ego quoque modo ex horto veni.',
      en: 'Look at my footprints. I’ve just come in from the garden myself.' },
    { ask: 'Where do those stairs lead?', la: 'Inter duas lucernas descende. Ibi balnea fuisse dicunt. Nunc Ursinus in porticu oleum servat.',
      en: 'Go down between the two lamps. They say the baths were down there. Ursinus keeps the oil under the colonnade now.' },
    { ask: 'The potter’s daughter wants to sing with her father.', needs: 'wax-song', la: 'Ergo cras ambos admittam. Pater adhuc foris exspectat dum puella legit.',
      en: 'Then tomorrow I’ll let them both in. Until now her father has waited outside while she reads.' },
  ],
  'modestoScribe.0': [
    { ask: 'What do you practise writing on?', la: 'In cera scribo. Si erro, stilum verto. In membrana cultello opus est.',
      en: 'Wax. If I slip, I smooth it with the back of my pen. To scrape ink off parchment I need a knife.' },
    { ask: 'Why sit here in winter?', la: 'Hic sol hieme usque ad mensam venit. Ecce ubi cera mollis est.',
      en: 'The winter sun reaches all the way to the desk here. Feel where the wax is soft.' },
    { ask: 'Audo mentioned the little girl’s tablet.', needs: 'wax-tablet', gives: 'wax-verse',
      la: 'Ecce. Scripsit «Cantate» et sub litteris puncta posuit. Roga fratrem Petrum in ecclesia cur hoc fecerit.',
      en: 'Here. She wrote “Sing” and made dots under the letters. Ask Brother Petrus in the church why.' },
  ],
  'modestoCantor.0': [
    { ask: 'How do you teach a psalm?', la: 'Ego unum versum canto, tu repetis. Si vocem amittis, audi vicinum.',
      en: 'I sing a verse, you sing it back. If you lose your place, listen to your neighbour.' },
    { ask: 'May I sit and listen?', la: 'Sede. Ubi spiritum traho, tu pro me cane.',
      en: 'Sit down. When I draw breath, sing for me.', bless: true },
    { ask: 'Why the dots under “Sing”?', needs: 'wax-verse', gives: 'wax-song',
      la: 'Patri suo puella cantum docet. Digito puncta tangit et ille cum ea canit. Dic hoc Audoni ad ostium.',
      en: 'She’s teaching her father the tune. She taps the dots with one finger and he sings along. Tell Audo at the door.' },
  ],
  'modestoGarden.0': [
    { ask: 'What held this floor up?', la: 'Pilae ex lateribus. Aiunt hic olim balnea fuisse. Nunc inter pilas lacertae dormiunt.',
      en: 'Little stacks of tiles. They say there were baths here once. Now lizards sleep between the stacks.',
      next: [{ ask: 'Why leave the gaps?', la: 'Inde calor sub pavimento ibat, ut mihi dixit faber.',
        en: 'The mason tells me hot air passed under the floor that way.' }] },
    { ask: 'What grows here in winter?', la: 'Brassica. Frigus eam dulciorem facit. Ursinus autem diu coquit.',
      en: 'Cabbage. The cold makes it sweeter. Then Ursinus boils it for hours.' },
  ],
  'modestoCellar.0': [
    { ask: 'Who reads at supper?', la: 'Hodie Lupus. Heri cum legeret, in ipsa lectione obdormivit.',
      en: 'Lupus today. Yesterday he fell asleep in the middle of the reading.' },
    { ask: 'How long do you cook the cabbage?', la: 'Dum fratres psalmos canunt. Si dura est, culpa cantoris est.',
      en: 'As long as the brothers take to sing the psalms. If it’s tough, blame the cantor.' },
  ],

  'petrusGuest.0': [
    { ask:'Who founded the convent?',la:'Theuderada ducissa. Rodelinda abbatissa eam vidit. Ad finem porticus eam quaere. Roga quid ducissa in manibus teneret.',
      en:'Duchess Theuderada. Abbess Rodelinda saw her. Find her at the far end of the cloister and ask what the duchess carried.',gives:'red-cloth' },
    { ask:'Is there a place for travellers?',la:'Ad mensam nostram saepe duo loca vacua sunt. Hodie unum.',
      en:'We usually keep two places free at table. Today there’s one.' },
  ],
  'petrusAbbess.0': [
    { ask:'Why settle outside the walls?',la:'Hic sorores cantantes audio. In urbe rotas tantum audiebam.',
      en:'Here I can hear the sisters singing. In town all I could hear were wheels.' },
    { ask:'Who watches the church?',la:'Iusta. Etiam nocte pedes eius super lapides audio.',en:'Iusta. Even at night I hear her footsteps on the stone floor.' },
    { ask:'What did Theuderada bring?',la:'Linum rubrum puellae aegrae attulit. Lea nunc eundem colorem quaerit. Roga eam ad puteum quomodo procedat.',
      en:'Red linen for a sick girl. Lea’s been trying to match that red. Ask her at the well how it’s going.',needs:'red-cloth',gives:'red-linen' },
  ],
  'petrusWell.0': [
    { ask:'How do you get the red?',la:'Radicem rubiae tero. Vide ungues meos.',en:'I pound madder root. Look at my fingernails.' },
    { ask:'May I draw water?',la:'Funem ambabus manibus tene. Urceus plenus gravis est.',en:'Hold the rope with both hands. The full jar is heavy.' },
    { ask:'Did you match the red of the old linen?',la:'Paene. Scis quae fuerit illa puella aegra? Rodelinda, abbatissa nostra. Cras ei pannum dabo.',
      en:'Almost. Do you know who that sick little girl was? Rodelinda, our abbess. Tomorrow I’ll give her the cloth.',needs:'red-linen' },
  ],
  'petrusVigil.0': [
    { ask:'Why keep a lamp lit?',la:'Soror nostra oculis male videt. Ad lucem tamen viam invenit.',en:'One of our sisters is losing her sight. She can still find her way by the light.' },
    { ask:'Will you remember me?',la:'Cum pro peregrinis oramus, te quoque nominabo.',en:'When we pray for travellers, I’ll remember you too.',bless:true },
  ],

  'nux.0': [
    {
      ask:'Who lights the lamp by the walnut stump?',
      la:'Ego. Mater mea oleum huc ferebat, et mater eius ante eam. Faustinus dicit unam lucernam in oratorio deesse. Quaere cui.',
      en:'I do. Mother brought oil here, and her mother before her. Faustinus says there’s a lamp missing in the chapel. Go ask him who it’s for.',
      gives:'votum-oil',
      next:[{ask:'Why leave the oil outside?',
        la:'Prima gutta radici, dicebat mater. Deinde lucernam implebat. Ita et ego facio.',
        en:'“The first drop for the root,” Mother used to say. Then she’d fill the lamp. I still do it that way.'}],
    },
    {
      ask:'Did you see Barbatus cut the tree?',
      la:'Sonum audivi. Soror mea et ego ad ripam lavabamus. Domum rediimus. Nemo illo die cantavit.',
      en:'I heard the blows. My sister and I were washing down by the river. We went home. Nobody sang that day.',
      next:[{ask:'What song?',
        la:'Una nomen canit, ceterae respondent. Nunc, ubi nomen sororis cano, sola respondeo.',
        en:'One woman sings a name. The others answer. Now when I sing my sister’s name, I answer myself.'}],
    },
    {
      ask:'Faustinus needs your sister’s name.',
      needs:'votum-name',
      la:'Bona. Dic ei, Bona, filia Agnetis. Ego hic nomen eius cantabo. Roga eum ut de oratorio respondeat. Audiam.',
      en:'Bona. Tell him, “Bona, daughter of Agnes.” I’ll sing her name out here. Ask him to answer from the chapel. I’ll hear him.',
      gives:'votum-bona',
    },
  ],
  'votum.0': [
    {
      ask:'Why is this place called Votum?',
      la:'Vota hic solvebant patres nostri. Nunc ad sanctam Mariam veniunt. Nonnulli prius ad radicem eunt.',
      en:'Our fathers came here to keep their vows. Now we come to Saint Mary. Some still stop at the root first.',
      next:[{ask:'Did Barbatus build this chapel?',
        la:'Ita senes dicunt. Ego tectum cum duobus fratribus meis refeci. Has tegulas e balneo tulimus.',
        en:'So the old people say. My two brothers and I mended the roof. We carried those tiles up from the baths.'}],
    },
    {
      ask:'Who comes all the way out here?',
      la:'Tres familiae e molendino. Ubi pluit, calceos ad ostium relinquunt. Vide lutum sub sedili.',
      en:'Three families from the mill. When it rains they leave their shoes by the door. There’s mud under the bench even now.',
    },
    {
      ask:'Ermena says a lamp is missing. Who is it for?',
      needs:'votum-oil', gives:'votum-name',
      la:'Soror Ermenae in flumine Sabato periit. Lucernam illi servavi. Rogabis Ermenam ad truncum nomen sororis, ut pro ea orem?',
      en:'Ermena’s sister drowned in the Sabato. I kept a lamp for her. Will you ask Ermena by the stump for her sister’s name so I can pray for her?',
    },
    {
      ask:'Her name was Bona, daughter of Agnes. Will you answer Ermena’s song?',
      needs:'votum-bona', bless:true,
      la:'Bona, filia Agnetis, requiescat in pace. Ostium apertum relinque, quaeso. Ut audiat.',
      en:'May Bona, daughter of Agnes, rest in peace. Leave the door open, please. I want Ermena to hear.',
    },
  ],
  'hilariusPriest.0': [
    {
      ask: 'Who’s buried behind the church?',
      la: 'Soror mea Paulina sub tribus lapidibus iacet. Ad sinistram, si ab ecclesia venis. Ibi lucernam videbis.',
      en: 'My sister Paulina lies under three stones. On your left as you come from the church. You’ll see the lamp.',
      next: [{
        ask: 'And the other lamp?',
        la: 'Peregrino est. Hic in via mortuus est. Nomen eius nemo scit.',
        en: 'It’s for a traveller who died here on the road. Nobody knows his name.',
      }],
    },
    {
      ask: 'May I say a prayer here?',
      la: 'Lege quod in altari scriptum est. Quicumque haec verba scripsit, iam te rogavit.',
      en: 'Read the words on the altar. Whoever had them cut has already asked you to.',
      bless: true,
    },
    {
      ask: 'Who brings all this oil?',
      la: 'Olim Paulina ipsa afferebat. Nunc filius eius urceum implet. Ecce in angulo.',
      en: 'Paulina used to bring it herself. Now her son fills the jar. There, in the corner.',
    },
  ],

  'caballumPriest.0': [
    {
      ask: 'May I try the echo?',
      la: 'Dic «Pax» sub prima testudine. Deinde tace. Audi quid altera respondeat.',
      en: 'Say “Peace” under the first dome. Then listen for the answer from the other.',
      next: [{
        ask: 'And if I hear nothing?',
        la: 'Pax tibi. Ecce, hodie ego respondeo.',
        en: 'Peace be with you. There, today I’ll answer you myself.',
        bless: true,
      }],
    },
    {
      ask: 'What became of the rider on that statue?',
      la: 'Pueri noctu equum eius ad aquam descendere audiverunt. Rogaverunt me ut domum iuxta statuam benedicerem.',
      en: 'The children heard his horse go down to the water at night. I’ve been asked to bless the house beside the statue.',
    },
    {
      ask: 'The cobbler’s name, Father?',
      needs: 'clergy-memory',
      la: 'Paulus. Olim calceos meos ipse reficiebat. Cur interrogas?',
      en: 'Paulus. He used to mend my own shoes. Why do you ask?',
      next: [{
        ask: 'A pilgrim owes him a prayer.',
        la: 'Tunc redi ad Sergium in hospitio. Dic ei nomen. Hic ego pro Paulo orabo, ille in via.',
        en: 'Then go back to Sergius at the inn. Tell him the name. I’ll pray for Paulus here and he shall pray on the road.',
        gives: 'clergy-paulus',
        bless: true,
      }],
    },
  ],
};
