import type { Look } from '../npc';

// Fictional people, keyed to fixed station slots. A traveller's provenance
// belongs to their story, not to a lookup table of faces or gestures.
type Story = Required<Pick<Look, 'name' | 'title' | 'lines' | 'manner' | 'hair' | 'grey' | 'beard'>> & {
  body: number;
  dye: number;
};
export const stories: Record<string, Story> = {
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
