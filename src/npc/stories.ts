import type { Look } from '../npc';

// Dramatised conversations, keyed to fixed station slots. A traveller's provenance
// belongs to their story, not to a lookup table of faces or gestures.
type Story = Required<Pick<Look, 'name' | 'title' | 'lines' | 'manner' | 'hair' | 'grey' | 'beard'>> & {
  body: number;
  dye: number;
  mantle?: number;
};
export const stories: Record<string, Story> = {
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
        en: 'Peace be with you. Looking for Saint Peter’s? This is the one at the Horse. The monastery is outside the walls.',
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
        en: 'I’ve come from Antioch in Syria. When I close my eyes I still see the Orontes.',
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
