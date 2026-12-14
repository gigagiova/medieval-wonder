import type { Look } from '../npc';

// Dramatised conversations, keyed to fixed station slots. A traveller's provenance
// belongs to their story, not to a lookup table of faces or gestures.
type Story = Required<Pick<Look, 'name' | 'title' | 'lines' | 'manner' | 'hair' | 'grey' | 'beard'>> & {
  body: number;
  dye: number;
  mantle?: number;
};
export const stories: Record<string, Story> = {
  'triggioPot.0': {
    name:'Livia', title:'mulier Beneventana', manner:'dry',
    body:1, hair:0x41241b, grey:.46, beard:0, dye:0x575443, mantle:0x814834,
    lines:[{la:'Audi. Etiam post imbrem stillat.',en:'Listen. The rain’s stopped and the roof’s still dripping.'}],
  },
  'triggioRoof.0': {
    name:'Felix', title:'figulus', manner:'warm',
    body:0, hair:0x291913, grey:.24, beard:.58, dye:0x794331, mantle:0x57483a,
    lines:[{la:'Livia me misit. Imbricem integrum quaero.',en:'Livia sent me. I need a curved roof tile that’s still in one piece.'}],
  },
  'tresceneWell.0': {
    name:'Gisa', title:'vidua', manner:'dry',
    body:1, hair:0x41231c, grey:.51, beard:0, dye:0x635541, mantle:0x804332,
    lines:[{la:'Aquae causa venisti? Tene funem. Manus mihi frigent.',en:'Have you come for water? Take the rope a moment. My hands are cold.'}],
  },
  'tresceneLoom.0': {
    name:'Vera', title:'textrix', manner:'bright',
    body:0, hair:0x281c15, grey:.06, beard:0, dye:0x884532, mantle:0x5c4737,
    lines:[{la:'Unum filum rupisti? Da mihi. Nondum opus perdidimus.',en:'Broke a thread? Let me have it. We can still save the piece.'}],
  },
  // Imagined members of the house at old San Modesto.
  'modestoPorter.0': {
    name: 'Frater Audo', title: 'ostiarius', manner: 'warm',
    body: 1, hair: 0x422e20, grey: .52, beard: .39, dye: 0x857059, mantle: 0x574237,
    lines: [{la: 'Intra. Si fratres legis causa quaeris, trans hortum sunt.', en: 'Come in. If you’ve come for a reading lesson, the brothers are across the garden.'}],
  },
  'modestoCantor.0': {
    name: 'Frater Petrus', title: 'cantor', manner: 'measured',
    body: 2, hair: 0x453225, grey: .75, beard: .63, dye: 0x635348, mantle: 0x49372d,
    lines: [{la: 'Dic mihi, hospes, quomodo apud vos hunc psalmum canunt?', en: 'Tell me, friend, how do they sing this psalm where you come from?'}],
  },
  'modestoGarden.0': {
    name: 'Frater Lupus', title: 'hortulanus', manner: 'bright',
    body: 0, hair: 0x2e211a, grey: .06, beard: .18, dye: 0x8b714b, mantle: 0x574c38,
    lines: [{la: 'Cave ubi pedem ponas. Sub lateribus cavum est.', en: 'Mind your step. It’s hollow under the bricks.'}],
  },
  'modestoScribe.0': {
    name: 'Frater Maurus', title: 'scriptor', manner: 'dry',
    body: 0, hair: 0x613e29, grey: .18, beard: .44, dye: 0x766459, mantle: 0x443831,
    lines: [{la: 'Paulum ad latus, quaeso. Lucem mihi aufers.', en: 'A little to one side, please. You’re in my light.'}],
  },
  'modestoCellar.0': {
    name: 'Frater Ursinus', title: 'cellararius', manner: 'warm',
    body: 1, hair: 0x302a22, grey: .31, beard: .72, dye: 0x79604c, mantle: 0x584337,
    lines: [{la: 'Quot estis? Panem iam divisi, sed meum adhuc habeo.', en: 'How many of you are there? I’ve shared out the bread, but I still have mine.'}],
  },
  'petrusGuest.0': {
    name: 'Soror Agata', title: 'hospitibus praeposita', manner: 'warm',
    body: 0, hair: 0x3e2519, grey: .23, beard: 0, dye: 0x796650, mantle: 0x574837,
    lines: [{la: 'Venisti per pontem? Da mihi pallium tuum, ut siccetur.', en: 'Did you come over the bridge? Give me your cloak to dry.'}],
  },
  'petrusAbbess.0': {
    name: 'Soror Rodelinda', title: 'abbatissa', manner: 'measured',
    body: 1, hair: 0x382b22, grey: .69, beard: 0, dye: 0x493a35, mantle: 0x564639,
    lines: [{la: 'Antequam loquaris, sede paulisper. Longa via est ab urbe.', en: 'Sit a little before you speak. It’s a long walk from town.'}],
  },
  'petrusWell.0': {
    name: 'Soror Lea', title: 'vestiaria', manner: 'dry',
    body: 0, hair: 0x543b27, grey: .12, beard: 0, dye: 0x887463, mantle: 0x4d4139,
    lines: [{la: 'Pannos hodie ter lavi. Aqua adhuc rubra est.', en: 'I’ve rinsed the cloth three times today. The water still runs red.'}],
  },
  'petrusVigil.0': {
    name: 'Soror Iusta', title: 'custos ecclesiae', manner: 'warm',
    body: 1, hair: 0x32271e, grey: .44, beard: 0, dye: 0x584939, mantle: 0x3f3932,
    lines: [{la: 'Unam lucernam usque ad matutinum servo.', en: 'I keep one lamp burning until morning prayers.'}],
  },
  'aquaePorter.0': {
    name: 'Walto', title: 'arimannus', manner: 'bright',
    body: 1, hair: 0x5e4026, grey: .08, beard: .49, dye: 0x764035, mantle: 0x604737,
    lines: [{la: 'Ad portam Summam? Vide prius unde aqua veniebat.', en: 'Going to Porta Summa? Come see where the water used to come in.'}],
  },
  'aquaeWatch.0': {
    name: 'Sigo', title: 'custos muri', manner: 'dry',
    body: 2, hair: 0x38241b, grey: .46, beard: .84, dye: 0x474b42, mantle: 0x703d31,
    lines: [{la: 'Hinc prius pulverem quam equos video.', en: 'From here I see the dust long before I see the horses.'}],
  },
  'orchardKeeper.0': {
    name: 'Leo', title: 'custos horti', manner: 'measured',
    body: 0, hair: 0x47321e, grey: .27, beard: .32, dye: 0x6c5540, mantle: 0x4a4532,
    lines: [{la: 'Lucernam habes? Descende lente. Gradus humidi sunt.', en: 'Have you a lamp? Go slowly. The steps are damp.'}],
  },
  // Gisulf I and his family are attested (Paul the Deacon, V.25 and
  // VI.1–2). His words, appearance and reception in the hall are imagined.
  'gisulf.0': {
    name: 'Gisulf',
    title: 'dux Beneventanorum',
    manner: 'measured',
    body: 1,
    hair: 0x4a2d1b,
    grey: 0.1,
    beard: 0.88,
    dye: 0x374566,
    mantle: 0x892f23,
    lines: [
      {
        la: 'Gisulfus sum, filius Romualdi. Accede. Hinc te melius audio.',
        en: 'I am Gisulf, son of Romuald. Come closer. I can hear you better here.',
      },
      {
        la: 'Winiperga et ego filio nostro nomen patris mei dedimus. Romualdum vocamus.',
        en: 'Winiperga and I gave our son my father’s name. We call him Romuald.',
      },
      {
        la: 'Mater mea Theuderada extra muros ecclesiam beati Petri aedificavit. Ibi ancillae Dei pro nobis orant.',
        en: 'My mother Theuderada built a church of Saint Peter outside the walls. The sisters there pray for us.',
      },
      {
        la: 'Videsne quanta sit aula? Cum duo fratres de uno sulco litigant, vix eos capit.',
        en: 'See how big this hall is? When two brothers quarrel over a single furrow, it barely holds them.',
      },
    ],
  },
  'nux.0': {
    name:'Ermena', title:'vidua', manner:'dry', body:0, hair:0x39251c, grey:.86, beard:0,
    dye:0x596351, mantle:0x763934,
    lines:[{la:'Parce radici. Videsne surculum?', en:'Mind the root. Do you see that little shoot?'}],
  },
  'votum.0': {
    name:'Faustinus', title:'presbyter', manner:'warm', body:0, hair:0x38231d, grey:.41, beard:.56,
    dye:0xc8b589, mantle:0x573643,
    lines:[{la:'Intra, amice. Ventus a flumine lucernas exstinguit.',
      en:'Come in out of the wind. The draught off the river puts the lamps out.'}],
  },
  // A fictional priest in the chapel on the Via Traiana.
  'hilariusPriest.0': {
    name: 'Marcellus',
    title: 'presbyter Sancti Hilarii',
    manner: 'measured',
    body: 1,
    hair: 0x39271c,
    grey: 0.33,
    beard: 0.46,
    dye: 0xe1cda9,
    mantle: 0x6b3626,
    lines: [
      {
        la: 'Pax tibi. Si ad portam festinas, paulisper hic quiesce. Adhuc aperta est.',
        en: 'Peace be with you. If you’re hurrying to the gate, rest here a moment. It’s still open.',
        bless: true,
      },
      {
        la: 'Duas lucernas post ecclesiam ante vesperas accendo. Una sorori meae est.',
        en: 'I light two lamps behind the church before vespers. One is for my sister.',
      },
    ],
  },
  // The church at the Horse is inferred for AD 700. This priest is fictional.
  'caballumPriest.0': {
    name: 'Vitalis',
    title: 'presbyter Sancti Petri ad Caballum',
    manner: 'warm',
    body: 2,
    hair: 0x342923,
    grey: 0.66,
    beard: 0,
    dye: 0xcbb994,
    mantle: 0x503c32,
    lines: [
      {
        la: 'Pax tibi. Sanctum Petrum quaeris? Hic ad Caballum es. Monasterium foris est.',
        en: 'Looking for Saint Peter’s? This is Saint Peter’s at the Horse. For the monastery, go outside the walls.',
        bless: true,
      },
      {
        la: 'Duae sunt hic testudines. Sub altera canto, ex altera vox mea redit.',
        en: 'There are two domes here. I sing under one and my voice comes back from the other.',
      },
      {
        la: 'Pueri interrogant cuius sit ille equus. Nomen equitis excidit. Nomen equi totus vicus tenet.',
        en: 'Children ask whose horse that is. We’ve forgotten the rider’s name. The whole quarter remembers the horse.',
      },
      {
        la: 'Si quis tibi carus obiit, dic mihi nomen eius. Hodie eius memor ero ad altare.',
        en: 'If you’ve lost someone dear to you, tell me their name. I’ll remember them at the altar today.',
      },
    ],
  },
  'textrinum.0': {
    name: 'Lucia',
    title: 'textrix Beneventana',
    manner: 'dry',
    body: 0,
    hair: 0x43271d,
    grey: 0.21,
    beard: 0,
    dye: 0x733532,
    lines: [
      {
        la: 'Hic nata sum. Prius sonum telae quam vocem patris cognovi.',
        en: 'I was born here. I knew the sound of the loom before I knew my father’s voice.',
      },
      {
        la: 'Unum filum deest. Videsne? Ne ego quidem. Sed digiti sciunt.',
        en: 'One thread is missing. Can you see it? Neither can I. My fingers know.',
      },
      {
        la: 'Soror mea cantat dum texit. Si tacet, errorem quaerit.',
        en: 'My sister sings as she weaves. When she falls silent, she’s looking for a mistake.',
      },
    ],
  },
  'textrinum.1': {
    name: 'Paula',
    title: 'textrix',
    manner: 'bright',
    body: 1,
    hair: 0x683820,
    grey: 0,
    beard: 0,
    dye: 0x355066,
    lines: [
      {
        la: 'Lucia soror mea est. Noli ei dicere me fila numerare cantando.',
        en: 'Lucia is my sister. Don’t tell her I sing to count the threads.',
      },
      {
        la: 'Hanc vittam mihi servavi. Cras eam in crinibus geram.',
        en: 'I saved this ribbon for myself. Tomorrow I’ll wear it in my hair.',
      },
    ],
  },
  'fabrica.0': {
    name: 'Radoald',
    title: 'faber Langobardus',
    manner: 'warm',
    body: 1,
    hair: 0x663c25,
    grey: 0.16,
    beard: 1,
    dye: 0x50372b,
    lines: [
      {
        la: 'Avus meus Langobardus erat. Ab eo nomen habeo. Artem a matre didici.',
        en: 'My grandfather was a Lombard. He gave me his name. My mother taught me the craft.',
      },
      {
        la: 'Puer hodie primum clavum fecit. Curvus est. Servabo eum.',
        en: 'The boy made his first nail today. It’s crooked. I’ll keep it.',
      },
      {
        la: 'Cardinem portae audis? Ter unxi. Cras iterum cantabit.',
        en: 'Hear that gate hinge? I’ve oiled it three times. Tomorrow it’ll sing again.',
      },
    ],
  },
  'forumTalk.0': {
    name: 'Natan',
    title: 'tinctor de Venusia',
    manner: 'bright',
    body: 0,
    hair: 0x39251c,
    grey: 0.08,
    beard: 0,
    dye: 0x353e62,
    lines: [
      {
        la: 'Pax tibi. Venusiae natus sum. Mater mea sabbato Graece cantat.',
        en: 'Peace to you. I was born in Venosa. My mother sings in Greek on the Sabbath.',
      },
      {
        la: 'Hanc lanam in sole vide. Sub tecto purpurea est, hic rubet.',
        en: 'Look at this wool in the sun. Indoors it’s purple. Out here it turns red.',
      },
      {
        la: 'Litteras Hebraicas filiae meae doceo. Iam melius quam ego scribit.',
        en: 'I teach my daughter the Hebrew letters. Her hand is already better than mine.',
      },
    ],
  },
  'aureaPilgrims.2': {
    name: 'Menas',
    title: 'negotiator Alexandrinus',
    manner: 'measured',
    body: 2,
    hair: 0x31221d,
    grey: 0.52,
    beard: 0.5,
    dye: 0x845032,
    lines: [
      {
        la: 'Alexandria Aegypti patria mea est. Ibi ventum sale cognosco. Hic fumo.',
        en: 'Alexandria in Egypt is my home. There I know the wind by the salt. Here, by the smoke.',
      },
      {
        la: 'Linum attuli. Unum pannum nondum vendidi. Soror mea eum texuit.',
        en: 'I brought linen. There’s one piece I still haven’t sold. My sister wove it.',
      },
      {
        la: 'In portu dormire possum. Hic una rota per totam noctem stridet.',
        en: 'I can sleep in a harbour. Here, one wheel squeaks all night.',
      },
    ],
  },
  'hospitium.1': {
    name: 'Sergius',
    title: 'peregrinus de Antiochia',
    manner: 'dry',
    body: 1,
    hair: 0x39281e,
    grey: 0.04,
    beard: 0.42,
    dye: 0x665340,
    lines: [
      {
        la: 'Antiochia Syriae veni. Cum oculos claudo, adhuc Orontem video.',
        en: 'I’ve come from Antioch in Syria. When I close my eyes I still see the river Orontes.',
      },
      {
        la: 'Romae calceos novos emi. Utinam veteres servavissem.',
        en: 'I bought new shoes in Rome. I wish I’d kept the old ones.',
      },
      {
        la: 'Ad montem Garganum eo. Si celerius ambulas, dic me venturum.',
        en: 'I’m going to Mount Gargano. If you walk faster, tell them I’m coming.',
      },
    ],
  },
};
