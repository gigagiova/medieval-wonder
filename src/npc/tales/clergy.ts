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
      la: 'Frater qui iuxta me dormit. Cum ille stertit, ego psalmos repeto.',
      en: 'The brother who sleeps beside me. When he snores I go over my psalms.',
      next: [{
        ask: 'How far do you get?',
        la: 'Beatus vir. Deinde, ut frater dicit, ambo stertimus.',
        en: '“Blessed is the man.” After that, my brother tells me, we both snore.',
      }],
    },
    {
      ask: 'How do you carry a whole book?',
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
      ask: 'How do I find you in the fog?',
      la: 'Audi campanam. Hic extra muros sumus. Ad Caballum alteram ecclesiam Petri invenies.',
      en: 'Listen for the bell. We’re outside the walls. At the Horse you’ll find the other church of Peter.',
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
        ask: 'For whom?',
        la: 'Hoc nescio! Dum calceum induo, abiit. Quaere diaconum in atrio Sanctae Mariae. Is eam vidit.',
        en: 'I wish I knew! She vanished while I put my shoe on. Ask the deacon in the atrium of Saint Mary’s. He saw her.',
        gives: 'clergy-thread',
      }],
    },
    {
      ask: 'What’s written on the wall?',
      la: 'Hospes turdos assat et paene domum incendit. Versus veteres sunt. De cena hodierna timeo.',
      en: 'An innkeeper roasts thrushes and nearly burns his house down. The verses are old. I fear for tonight’s supper.',
    },
    {
      ask: 'Her father’s name was Paulus.',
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
        ask: 'Who takes their share?',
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
      en: 'You’ll need the open sky to get back to the gate. I’ve lost my way under here once already.',
    },
    {
      ask: 'The cobbler’s daughter brings oil?',
      needs: 'clergy-oil',
      la: 'Pro patre suo, qui mortuus est. Vitalis presbyter ad Caballum nomen eius in missa recitat.',
      en: 'In memory of her dead father. Vitalis, the priest at the Horse, reads his name at Mass.',
      gives: 'clergy-memory',
    },
  ],

  'hilariusPriest.0': [
    {
      ask: 'Who lies behind the church?',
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
      ask: 'What happened to the rider?',
      la: 'Pueri dicunt eum noctu descendere ut equum ad aquam ducat. Ego petram fractam video.',
      en: 'The children say he climbs down at night to lead his horse to water. All I see is broken stone.',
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
