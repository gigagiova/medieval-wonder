import type { Tales } from './types';

// A fictional errand told entirely by word of mouth. The family ties,
// lost strip and loom mark belong to these speakers, not to the finds.
export const forum: Tales = {
  negotiator: [
    {
      ask: 'What travels badly?',
      la: 'Sal Neapolitanum. Rota in lutum cecidit. Dum bovem traho, pluvia lucrum meum lavit.',
      en: 'Salt from Naples. A wheel sank in the mud. While I pulled at the ox, the rain washed away my profit.',
      next: [{
        ask: 'Did you save any?',
        la: 'Unum saccum. Super eum sedebam.',
        en: 'One sack. I was sitting on it.',
      }],
    },
    {
      ask: 'Which road pays best?',
      la: 'Traiana. Qui ad montem sancti Michaelis vadunt, hic iam corrigias calceorum rumpunt.',
      en: 'The Traiana. People bound for Saint Michael’s mountain are already breaking their sandal straps by the time they get here.',
    },
  ],
  notarius: [
    {
      ask: 'Why leave that space?',
      la: 'Ibi finis vineae scribendus est. Duo fratres eandem ficum nominant.',
      en: 'The vineyard boundary goes there. Both brothers name the very same fig tree.',
      next: [{
        ask: 'Then what’s the difficulty?',
        la: 'Ficus ante decem annos arsit. Nunc duos mihi locos monstrant, uno sulco interposito.',
        en: 'The tree burnt down ten years ago. Now they show me two spots, a furrow apart.',
      }],
    },
    {
      ask: 'Can everyone sign?',
      la: 'Alius nomen scribit, alius crucem facit. Utrique chartam clara voce lego.',
      en: 'One writes his name, another makes a cross. I read the deed aloud to both.',
    },
  ],
  medicus: [
    {
      ask: 'Who reads Galen to you?',
      la: 'Tinctor de foro. Graece legit, ego Latine scribo. Nuper atramentum eius manibus adhaesit.',
      en: 'A dyer from the Forum. He reads the Greek, I write it down in Latin. Last time the ink stuck to his hands.',
      next: [{
        ask: 'Did the dyer mind the ink stains?',
        la: 'Risum tenere non potuit. Dixit se tandem colorem invenisse qui lavari non posset.',
        en: 'He laughed till he shook. Said he’d finally found a colour that wouldn’t wash out.',
      }],
    },
    {
      ask: 'Whom have you seen today?',
      la: 'Puerum qui tota nocte tussivit. Mater eius me rogavit ut librum clauderem et auscultarem. Bene dixit.',
      en: 'A boy who coughed all night. His mother asked me to close my book and listen. She was right.',
    },
  ],
  graecus: [
    {
      ask: 'How do you know this coin?',
      la: 'Iustinianum lego. Tarenti iam de Tiberio loquuntur. Hic adhuc vetus nomen in auro est.',
      en: 'I can read Justinian’s name. In Taranto everyone’s talking about Tiberius already. Here the old name is still on the gold.',
      next: [{
        ask: 'Will you take it?',
        la: 'Da stateram. Imperatores mutantur. Pondus videamus.',
        en: 'Pass the scales. Emperors change. Let’s see what it weighs.',
      }],
    },
    {
      ask: 'What do you miss about Taranto?',
      la: 'Mare inter duas domos. Puer per illam rimam naves numerabam.',
      en: 'A strip of sea between two houses. As a boy I counted ships through that gap.',
    },
  ],
  graeca: [
    {
      ask: 'Whose ship are you waiting for?',
      la: 'Filius meus in mari est. Singulis diebus ad Sanctum Hilarium eo.',
      en: 'My son is at sea. Every day I walk to Saint Hilary’s.',
      next: [{
        ask: 'Shall I walk with you?',
        la: 'Ita. Lente, quaeso. Latine parum intellego, sed libenter audio.',
        en: 'Yes. Slowly, please. I understand little Latin, but I like the sound of it.',
      }],
    },
    {
      ask: 'How will you hear he’s safe?',
      la: 'Si quis de Tarento venit, unam rem rogo. Vidistine puerum qui semper cantat?',
      en: 'Whenever someone comes from Taranto I ask one thing. Have you seen a boy who sings all the time?',
    },
  ],
  iudaeus: [
    {
      ask: 'Which colour lasts longest?',
      la: 'Vide intus, ubi pannus sutus est. Ibi invenies colorem quem emisti.',
      en: 'Look inside the seam. That’s where you’ll find the colour you paid for.',
      next: [{
        ask: 'And if the colours match?',
        la: 'Aut bonus tinctor fui, aut numquam in solem exiisti.',
        en: 'Either I did good work or you’ve never been out in the sun.',
      }],
    },
    {
      ask: 'What do you remember of Venosa?',
      la: 'Pater meus litteras Graecas in lapide mihi ostendebat. Nomen aviae meae primum legi.',
      en: 'My father showed me Greek letters cut into stone. The first word I read was my grandmother’s name.',
    },
  ],
  afer: [
    {
      ask: 'What stayed with you from Carthage?',
      la: 'Vox sororis meae. De fenestra me ad cenam vocabat. Hic interdum in via me verto.',
      en: 'My sister’s voice. She used to call me in to supper from a window. Sometimes I still turn round in the street here.',
      next: [{
        ask: 'Has word come from her?',
        la: 'Nondum. Duobus annis omnes qui de Sicilia veniunt interrogo.',
        en: 'No word yet. For two years I’ve been asking everyone who comes from Sicily.',
      }],
    },
    {
      ask: 'Have you found work?',
      la: 'Apud figulum. Dum lutum calco, Africae carmina canto. Puer eius iam alterum versum novit.',
      en: 'At the potter’s. I sing songs from Africa while I tread the clay. His boy already knows the second verse.',
    },
  ],

  'aureaPilgrims.2': [
    {
      ask: 'Why keep that piece of linen?',
      la: 'Soror mea Alexandriae texuit. Duo fila caerulea in ora vides? Ita opus suum signat.',
      en: 'My sister wove it in Alexandria. See the two blue threads along the edge? That’s how she marks her work.',
      next: [{
        ask: 'Does she weave your name too?',
        la: 'Nomen meum? Illa texuit, ego tantum portavi.',
        en: 'My name? My sister made the cloth. All I did was carry it.',
      }],
    },
    {
      ask: 'Have you lost something?',
      la: 'Fasciam lineam duobus filis caeruleis signatam. Ad mensam mercatoris in foro sarcinam solvi. Roga eum.',
      en: 'A linen strip with two blue threads. I undid my bundle at the merchant’s stall in the Forum. Ask him for me.',
      gives: 'forum.blueThreads',
    },
    {
      ask: 'Natan’s daughter has your strip of linen. She wants to know who wove it.',
      needs: 'forum.savedStrip',
      la: 'Ad synagogam ibo. Dicam puellae sororem meam Theclam vocari. Scribat illud in cera.',
      en: 'I’ll go to the synagogue. I’ll tell the girl my sister’s name, Thecla. Let her write it in the wax.',
      next: [{
        ask: 'Will you take the strip back?',
        la: 'Habeat. Sic duae manus in uno opere erunt, altera Alexandriae, altera Beneventi.',
        en: 'Let her keep it. Then two hands will have made one thing, one in Alexandria, one in Benevento.',
      }],
    },
  ],
  'forumStall.0': [
    {
      ask: 'Why are the weights warm?',
      la: 'Sub tunica mea dormierunt. Heri unum in luto perdidi.',
      en: 'They slept under my tunic. Yesterday I lost one in the mud.',
      next: [{
        ask: 'Who found it?',
        la: 'Porcus. Rostro eruit. Ego porcum per totum forum secutus sum.',
        en: 'A pig rooted it up. I followed that pig all the way across the Forum.',
      }],
    },
    {
      ask: 'What’s left at this hour?',
      la: 'Oleum de Apulia. Si lucernam habes, inclina eam. Una gutta adhuc in fundo est.',
      en: 'Oil from Apulia. If you’ve a lamp, tip it this way. There’s still a drop in the bottom.',
    },
    {
      ask: 'Did Menas leave a strip of linen?',
      needs: 'forum.blueThreads', gives: 'forum.dyer',
      la: 'Duo fila caerulea? Natan tinctor eam sustulit antequam rota transiret. Quaere eum hic in foro.',
      en: 'Two blue threads? Natan the dyer picked it up just before a wheel went over it. Look for him here in the Forum.',
    },
  ],
  'forumTalk.0': [
    {
      ask: 'Who taught you to dye wool?',
      la: 'Mater. Dum lana in cortina erat, Graece cantabat. Ultimo versu lanam trahebamus.',
      en: 'My mother. She sang in Greek while the wool was in the vat. At the last verse we drew it out.',
      next: [{
        ask: 'Do you still sing it?',
        la: 'Filia mea cantat. Cum festinat, unum versum omittit. Tunc lana pallida est.',
        en: 'My daughter does. When she’s in a hurry she skips a verse. Then the wool comes out pale.',
      }],
    },
    {
      ask: 'What is your daughter writing?',
      la: 'Nomina eorum qui nobis lanam afferunt. Plerosque ex signis in saccis agnoscit.',
      en: 'The names of the people who bring us wool. She knows most of them by their marks on the sacks.',
    },
    {
      ask: 'The merchant saw you save Menas’s strip of linen.',
      needs: 'forum.dyer', gives: 'forum.tablet',
      la: 'Filia mea ea fascia tabulas suas ligavit. Ad synagogam abiit. Roga eum qui ad ostium stat.',
      en: 'My daughter tied her writing tablets with that strip. She went to the synagogue. Ask the man by the door.',
    },
  ],
  'synagoga.0': [
    {
      ask: 'May I listen by the door?',
      la: 'Pax tibi. Sta hic prope me. Senex qui legit vocem tenuem habet.',
      en: 'Peace to you. Stand here beside me. The old man who reads has a very soft voice.',
      next: [{
        ask: 'How does everyone hear?',
        la: 'Cum tacet, pueri verba quae sequuntur submissa voce dicunt. Ita scio eos audire.',
        en: 'When he pauses the children whisper the next words. That’s how I know they hear him.',
      }],
    },
    {
      ask: 'Why is the lamp so low?',
      la: 'Heri puer oleum infundere voluit. Hodie lucernam deposui ut ipse possit.',
      en: 'Yesterday a boy wanted to pour in the oil. Today I lowered the lamp so he could do it himself.',
    },
    {
      ask: 'Has Natan’s daughter been here?',
      needs: 'forum.tablet', gives: 'forum.savedStrip',
      la: 'Ecce fascia circa tabulas. Puella nomen eius quae linum texuit scribere vult. Dic hoc Menae ad Portam Auream.',
      en: 'See the strip round her tablets? She wants to write the weaver’s name. Tell Menas at the Golden Gate.',
    },
  ],
};
