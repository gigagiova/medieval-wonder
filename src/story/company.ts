import type { Scene } from 'three';
import { performer, type Look } from '../npc';
import { stories } from '../npc/stories';
import type { Part } from './blocking';

type Costume = [outfit: string, body: number, tunic: number, mantle: number, look: Look, station?: string];
const costumes: Record<Part, Costume> = {
  envoy: ['robeCloak', 2, 0xb79463, 0x284453, { hair: 0x33231c, grey: .32, beard: .52, manner: 'measured', brooch: 'right', belt: 'leather' }],
  midwife: ['womanShawl', 1, 0x51403a, 0x9a6642, { grey: .71, gown: 'work', manner: 'warm' }],
  bride: ['womanShawl', 1, 0x5d3547, 0xb58759, { gown: 'work', hair: 0x35251f, manner: 'measured' }],
  physician: ['robeCloak', 0, 0x433d48, 0x78594b, { grey: 0.43, beard: 0.64, manner: 'measured' }],
  kinswoman: ['womanShawl', 2, 0x534632, 0x394d4a, { grey: 0.35, gown: 'work' }],
  leper: ['peasantHood', 2, 0x9a7437, 0x5d4c3d, { grey: 0.52, beard: 0.83, manner: 'warm' }],
  baian: ['peasantHood', 2, 0x903e31, 0x553223, { coatFacing: 0xc59455, grey: .76, beard: .82, scale: 1.015, manner: 'measured', gown: 'braid' }],
  martin: ['peasantHood', 0, 0x396369, 0x3c342a, { coatFacing: 0xb98956, hair: 0x362320, beard: .32, scale: .966, manner: 'bright', gown: 'work' }],
  severus: ['peasantCloak', 1, 0xb08041, 0x49344b, { coatFacing: 0x623327, grey: .19, beard: .57, scale: 1.03, brooch: 'right', manner: 'dry', gown: 'braid' }],
  rider: ['robeCloak', 1, 0x47432f, 0x644234, { grey: 0.68, beard: 0.8, belt: 'leather' }],
  luca: ['peasantHood', 1, 0x8c4e31, 0x614439, { scale: .66, headScale: 1.2, hair: 0x34231c, beard: 0 }],
  tanner: ['peasantHood', 1, 0x754c32, 0x645342, { apron: 0x412c21, grey: .48, beard: .64, manner: 'dry' }],
  hideworker: ['womanShawl', 2, 0x834d39, 0x9c865e, { gown: 'work', grey: .36, hair: 0x382823, manner: 'warm' }],
  burner: ['peasantHood', 0, 0x80705a, 0x67533d, { apron: 0x48382c, beard: 0.39 }],
  duke: ['soldierCloak', 1, 0, 0, { brooch: 'right', belt: 'leather', scale: 1.04 }, 'gisulf.0'],
  attendant: ['peasantHood', 0, 0x825f48, 0x592a23, { beard: 0.16, scale: 0.96 }],
  natan: ['robe', 0, 0, 0x573346, { belt: 'leather' }, 'forumTalk.0'],
  paulus: ['robeCloak', 2, 0x997447, 0x4e3730, { grey: 0.65, beard: 0.32, manner: 'dry', brooch: 'throat' }],
  sabbatius: ['peasantHood', 0, 0x535573, 0x553820, { hair: 0x39251c, beard: 0, scale: 0.94, manner: 'bright' }],
  menas: ['robeCloak', 2, 0x386363, 0xa16b36, { manner: 'bright' }, 'aureaPilgrims.2'],
  child: ['peasantHood', 0, 0x88472e, 0x4d3b27, { scale: 0.69, headScale: 1.18 }],
  smith: ['peasantHood', 2, 0x99533c, 0x3c2422, { apron: 0x48291a, manner: 'dry', grey: 0.52 }],
  guard: ['soldierCloak', 1, 0x935336, 0x304a64, { ansprand: true, brooch: 'right', beard: 0.57 }],
  girl: ['woman', 1, 0x396864, 0x3d463c, { scale: 0.67, headScale: 1.2 }],
  galla: ['woman', 1, 0x80542d, 0x6d4531, { scale: 0.81, headScale: 1.12, manner: 'bright' }],
  sesuald: ['robe', 2, 0xa99977, 0x483428, { grey: 0.71, manner: 'measured' }],
  escort: ['soldier', 0, 0x70392a, 0x796248, { beard: 0.38, scale: 1.04 }],
  priest: ['robeCloak', 1, 0, 0, { belt: 'cord' }, 'hilariusPriest.0'],
  bishop: ['robeCloak', 2, 0xd9c7a3, 0x623039, { grey: 0.93, brooch: 'throat', beard: 0.79, manner: 'measured' }],
  custos: ['monk', 1, 0x57453a, 0x302726, { grey:.98, beard:.82, belt:'cord', manner:'measured' }],
  deusdedit: ['monk', 2, 0x4c4037, 0x302b27, { grey: 0.94, beard: 0.57, belt: 'cord', manner: 'measured' }],
  maurus: ['monk', 0, 0x705644, 0x534739, { belt: 'cord', grey: .57, beard: .61 }],
  aldo: ['soldierCloak', 1, 0x763a30, 0x91643d, { grey: 0.48, beard: 0.91, manner: 'bright', brooch: 'right' }],
  wido: ['robeCloak', 0, 0x54313a, 0x293637, { hair: 0x2a1916, grey: 0.23, beard: 0.18, manner: 'dry' }],
  leo: ['peasantHood', 0, 0x47646b, 0x624837, { scale: 0.8, headScale: 1.12, hair: 0x5a301a, manner: 'bright' }],
  ermena: ['womanShawl', 0, 0, 0, { gown: 'work' }, 'nux.0'],
  lamp: ['womanShawl', 0, 0x602426, 0x30242b, { hair: 0x311f1c, grey: 0.46, scale: 1.02, manner: 'measured' }],
  spinner: ['woman', 1, 0x465554, 0x423a35, { hair: 0x2e1912, manner: 'warm', gown: 'work' }],
  mother: ['womanShawl', 0, 0x393642, 0x88765b, { gown: 'work', grey: 0.87, scale: 0.98, manner: 'dry' }],
  custodian: ['womanShawl', 0, 0x493d33, 0x302a27, { gown: 'plain', grey: .96, belt: 'cord', manner: 'warm' }],
  novice: ['womanShawl', 1, 0x655541, 0x433933, { gown: 'plain', hair: 0x392718, belt: 'cord', manner: 'measured', scale: .96 }],
  abbess: ['womanShawl', 1, 0, 0, { belt: 'cord' }, 'petrusAbbess.0'],
  son: ['peasantHood', 0, 0x8b7654, 0x553424, { scale: 0.94, beard: 0, manner: 'warm' }],
};
export function castPart(scene: Scene, part: Part) {
  const [outfit, body, dye, over, look, key] = costumes[part];
  const identity = key ? stories[key] : undefined;
  const seed = [...part].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 31);
  const actor = performer(
    scene,
    outfit,
    identity?.body ?? body,
    seed,
    {
      lantern: part === 'lamp' || part === 'attendant' || part === 'priest' || part === 'abbess',
      helmet: part === 'escort',
      cap: part === 'martin',
      veil: part === 'custodian' ? 0x493e35 : part === 'novice' ? 0xa5977c : undefined,
    },
    {
      name: part,
      portrait: part,
      parted: part === 'duke' || part === 'aldo' || part === 'sesuald' || part === 'guard',
      ...identity,
      ...look,
      colors: { tunic: identity?.dye ?? dye, over: identity?.mantle ?? over, head: 0x503731 },
    },
  );
  actor.group.userData.station = key ?? (part === 'guard' ? 'aureaGuard.1' : undefined);
  actor.group.name = 'Iron Crown · ' + part;
  return actor;
}
