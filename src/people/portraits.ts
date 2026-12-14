import type { Look } from '../npc';
import type { Part } from '../story/blocking';

// Signed dimensions in the sculpt's millimetre frame. The same portrait
// follows an actor from a street conversation into a staged scene.
type Design = {
  face: [breadth: number, jaw: number, chinLength: number, cheek: number];
  features: [nose: number, tipRise: number, browSlope: number, mouthWidth: number];
  hair: [sweep: number, height: number, sideVolume: number, whiskerCurl: number];
  acting: [lid: number, smile: number, leadingBrow: number, emphasis: number];
  eye: number;
  streak?: number; // lock centred at x mm
  flush?: number;
  freckles?: boolean;
};

const amber = 0xa56835,
  hazel = 0x947444,
  umber = 0x714131,
  moss = 0x788159,
  slate = 0x648397;

// Leo and the mother share their turned-up nose.
const cast: Record<Exclude<Part, 'guard'>, Design> = {
  envoy: { face: [-2, 1, 4, 2], features: [3, -2, 1, -1], hair: [7, 5, 4, -2], acting: [0.19, 0.08, -0.18, 0.78], eye: umber, streak: 32 },
  midwife: { face: [3, 2, -2, 4], features: [-1, 0, 3, 1], hair: [-6, 3, 7, 0], acting: [0.24, 0.01, 0.2, 0.96], eye: hazel, flush: 0.42 },
  bride: { face: [2, -4, -3, 2], features: [-1, 3, 1, 3], hair: [6, 7, 4, 0], acting: [0.15, 0, -0.11, 0.89], eye: umber },
  physician: { face: [-1, -4, 5, 2], features: [4, -2, -4, 2], hair: [4, 6, 3, -1], acting: [0.23, 0, 0.12, 0.78], eye: hazel },
  kinswoman: { face: [4, 3, -1, 2], features: [4, -1, -1, 2], hair: [-6, 7, 5, 0], acting: [0.23, -0.11, -0.09, 0.87], eye: moss },
  leper: { face: [-2, -2, 4, -3], features: [2, -1, 2, -3], hair: [4, 2, 1, 0], acting: [0.31, 0.06, -0.05, 0.75], eye: amber },
  baian: { face: [4, 5, -1, 1], features: [5, -3, 1, 3], hair: [-6, 3, 2, -4], acting: [0.22, 0.07, -0.13, 0.81], eye: hazel, streak: 29 },
  martin: { face: [-3, -5, 3, 1], features: [-2, 2, -1, 4], hair: [8, 7, 3, 1], acting: [0.08, 0.25, 0.18, 1.1], eye: umber, flush: 0.5 },
  severus: { face: [-1, 1, 4, 3], features: [3, 0, -2, -2], hair: [-4, 4, 6, 3], acting: [0.3, -0.04, 0.21, 0.9], eye: amber },
  rider: { face: [3, 4, 0, 2], features: [-1, -1, -3, 1], hair: [-5, 4, 7, 0], acting: [0.16, -0.04, 0.1, 0.88], eye: umber },
  tanner: { face: [5, 4, 2, 2], features: [3, -2, -3, 1], hair: [-8, 5, 3, 2], acting: [0.22, 0.03, -0.19, 0.84], eye: hazel, streak: 32 },
  hideworker: { face: [2, -2, 3, 4], features: [2, 1, 2, 4], hair: [9, 7, 3, 0], acting: [0.18, 0.12, 0.07, 0.91], eye: umber },
  luca: { face: [3, -3, -7, -3], features: [-4, 4, -1, 3], hair: [12, 9, 6, 0], acting: [0.1, -0.09, -0.12, 0.94], eye: amber, freckles: true },
  burner: { face: [2, 2, -3, 3], features: [-3, 2, -2, 4], hair: [0, 4, 3, 0], acting: [0.22, -0.04, 0.05, 0.9], eye: slate, flush: 0.68 },
  lamp: { face: [-3, -7, 6, 4], features: [5, -3, 1, -2], hair: [-7, 7, 1, 0], acting: [0.18, 0.02, 0.01, 0.79], eye: slate, streak: -26 },
  spinner: { face: [4, 1, -5, -4], features: [-4, 4, -1, 5], hair: [16, 17, 9, 0], acting: [0.2, -0.08, -0.1, 0.86], eye: amber, flush: 0.75, freckles: true },
  mother: { face: [5, 7, -3, -3], features: [1, 4, -5, 1], hair: [-1, 2, 12, 0], acting: [0.28, -0.09, 0.11, 0.86], eye: hazel, flush: 0.32 },
  leo: { face: [2, 3, -7, -4], features: [-5, 4, -4, 2], hair: [-13, 13, 4, 0], acting: [0.06, -0.06, 0.09, 1.22], eye: hazel, freckles: true },
  ermena: { face: [-2, -2, 3, 2], features: [7, -3, 2, 4], hair: [13, 8, 1, 0], acting: [0.33, 0.26, -0.32, 1.08], eye: moss, streak: 37 },
  custodian: { face: [4, 2, 3, 1], features: [4, -2, -1, 3], hair: [-1, 2, 2, 0], acting: [.31, .19, .1, .73], eye: hazel },
  novice: { face: [-2, -3, -2, 3], features: [1, 3, 1, -2], hair: [5, 3, 2, 0], acting: [.11, .02, -.18, .89], eye: umber, freckles: true },
  // The abbess counts the boys with a slight smile. The bishop weighs
  // his words. Maurus peers up with one brow still lowered over his work.
  abbess: { face: [1, 4, 1, -1], features: [-1, 0, -2, 3], hair: [0, 4, 2, 0], acting: [0.22, 0.26, 0.06, 0.82], eye: umber },
  bishop: { face: [-4, -6, 5, 2], features: [0, -2, -3, -1], hair: [-2, 5, 5, -6], acting: [0.12, 0.06, -0.08, 0.67], eye: slate },
  priest: { face: [4, 1, -4, -3], features: [-6, 2, -2, 2], hair: [6, 3, 4, -4], acting: [0.2, 0.36, 0.16, 1.1], eye: moss, flush: 0.5 },
  custos: { face: [-2, 2, 5, -3], features: [4, -2, 1, 1], hair: [-4, 1, 1, 0], acting: [.29, -.04, .12, .76], eye: hazel },
  deusdedit: { face: [-3, 2, 4, 4], features: [5, -3, 2, -2], hair: [0, 0, 1, 0], acting: [0.27, -0.07, 0.06, 0.7], eye: slate },
  maurus: { face: [-3, -5, 5, 2], features: [3, -2, -1, -3], hair: [0, 0, 2, 0], acting: [0.18, 0.05, 0.31, 0.95], eye: hazel, flush: 0.28 },
  // Natan calls across the market. Paulus purses his mouth and Wido
  // gives very little away. His smile arrives mostly on one side.
  natan: { face: [4, 5, -4, -2], features: [-2, 2, -3, 6], hair: [-14, 15, 8, 0], acting: [0.12, 0.32, -0.17, 1.22], eye: umber, flush: 0.52 },
  paulus: { face: [-5, -3, 6, 1], features: [3, -3, 3, -4], hair: [10, 9, 0, -5], acting: [0.19, -0.05, -0.27, 0.85], eye: hazel, streak: 30 },
  wido: { face: [-5, -5, 6, 4], features: [7, -3, 3, -2], hair: [8, 3, -2, 0], acting: [0.25, 0.14, 0.35, 0.62], eye: moss, streak: -42 },
  menas: { face: [5, 7, -5, -3], features: [-6, 4, -2, 4], hair: [-9, 6, 9, 9], acting: [0.24, 0.42, 0.22, 1.14], eye: amber, flush: 0.3 },
  sabbatius: { face: [0, -4, 2, 2], features: [2, -1, 1, 3], hair: [15, 11, 0, 0], acting: [0.1, 0.31, -0.19, 1.1], eye: hazel },
  smith: { face: [6, 9, -5, -3], features: [-9, 3, 1, 3], hair: [-6, 3, 1, 3], acting: [0.24, 0.12, 0.2, 0.95], eye: umber, flush: 1 },
  duke: { face: [2, 4, 2, 2], features: [4, -2, 3, 0], hair: [-8, 11, 1, 4], acting: [0.13, 0.02, -0.09, 0.84], eye: hazel },
  aldo: { face: [6, -3, -3, -2], features: [-3, 1, -2, 5], hair: [11, 9, 5, 8], acting: [0.17, 0.27, 0.18, 1.22], eye: slate, streak: 33, flush: 0.64 },
  son: { face: [3, -3, -1, -1], features: [-2, 2, -3, 5], hair: [10, 14, 6, 0], acting: [0.08, 0.11, 0.16, 1.18], eye: slate, flush: 0.4 },
  escort: { face: [3, 5, 3, 3], features: [3, -3, 2, -1], hair: [0, 0, 0, -3], acting: [0.14, 0.03, -0.18, 0.93], eye: amber },
  attendant: { face: [-2, 2, -1, 0], features: [-3, 1, -4, -1], hair: [-8, 6, 1, 0], acting: [0.15, 0.18, 0.2, 0.85], eye: moss },
  sesuald: { face: [1, 2, 2, 3], features: [0, 1, 1, 1], hair: [2, 4, 6, -7], acting: [0.2, 0.01, 0.15, 0.76], eye: umber },
  child: { face: [4, -2, -7, -4], features: [-5, 3, -3, 2], hair: [9, 5, 8, 0], acting: [0.13, 0.06, -0.21, 1.2], eye: umber, flush: 0.8 },
  girl: { face: [3, 1, -6, -3], features: [-3, 3, -2, 2], hair: [-9, 7, 4, 0], acting: [0.09, 0.23, 0.11, 1.17], eye: hazel, flush: 0.57 },
  galla: { face: [-1, -3, -4, 0], features: [0, 2, 1, 4], hair: [10, 12, 4, 0], acting: [0.12, 0.42, -0.23, 1.25], eye: moss, freckles: true },
};

const streets: Record<string, Exclude<Part, 'guard'>> = {
  'gisulf.0': 'duke',
  'petrusAbbess.0': 'abbess',
  'modestoScribe.0': 'maurus',
  'hilariusPriest.0': 'priest',
  'forumTalk.0': 'natan',
  'nux.0': 'ermena',
  'aureaPilgrims.2': 'menas',
};

// Other recurring voices. The porter, cantor, gardener, scribe and
// cellarer share a tonsure, so distinguish them below the hairline.
const neighbours: Record<string, Design> = {
  'modestoPorter.0': { face: [4, 4, -4, -3], features: [-6, 1, -2, 3], hair: [0, 0, 3, 0], acting: [0.16, 0.37, -0.16, 1.1], eye: umber, flush: 0.3 },
  'modestoCantor.0': { face: [-1, 1, 6, 3], features: [-3, -1, -3, 6], hair: [0, 0, 7, 0], acting: [0.11, 0.1, -0.08, 0.82], eye: slate },
  'modestoGarden.0': {
    face: [-3, 2, -3, 1],
    features: [2, 3, 2, 0],
    hair: [0, 0, 0, 0],
    acting: [0.08, 0.4, 0.12, 1.22],
    eye: moss,
    flush: 0.7,
    freckles: true,
  },
  'modestoCellar.0': { face: [5, 7, 1, -2], features: [-2, 1, -1, 2], hair: [0, 0, 1, 0], acting: [0.21, 0.24, 0.21, 0.91], eye: hazel, flush: 0.5 },
  'petrusGuest.0': { face: [3, -1, -3, -3], features: [-3, 3, -2, 4], hair: [-6, 5, 1, 0], acting: [0.18, 0.39, -0.06, 1.1], eye: hazel, flush: 0.4 },
  'petrusWell.0': { face: [-3, 4, 2, 2], features: [3, -2, 2, 2], hair: [8, 5, 2, 0], acting: [0.25, 0.09, 0.23, 1.02], eye: umber },
  'petrusVigil.0': { face: [0, -4, 3, 3], features: [5, -2, -3, 0], hair: [1, 6, 5, 0], acting: [0.26, 0.28, 0.03, 0.7], eye: moss, streak: 32 },
  'triggioPot.0': { face: [-3, 0, 3, 2], features: [2, 0, -3, -1], hair: [13, 13, 5, 0], acting: [0.24, 0.06, -0.3, 0.92], eye: amber, streak: 27 },
  'triggioRoof.0': { face: [4, 6, 1, -2], features: [-3, 2, -3, 2], hair: [1, 4, 2, 6], acting: [0.16, 0.28, 0.14, 1.23], eye: umber, flush: 0.6 },
  'tresceneWell.0': { face: [5, -2, -1, -2], features: [-3, 0, 2, 1], hair: [-9, 10, 6, 0], acting: [0.24, 0.03, 0.18, 0.92], eye: slate, flush: 0.75 },
  'tresceneLoom.0': { face: [-1, -4, 3, 3], features: [1, 1, -1, 4], hair: [14, 8, 3, 0], acting: [0.08, 0.41, 0.2, 1.13], eye: hazel, freckles: true },
  'aquaePorter.0': { face: [6, 5, 2, -1], features: [-5, 3, 1, 3], hair: [6, 6, 5, 8], acting: [0.12, 0.38, 0.14, 1.12], eye: hazel, flush: 0.4 },
  'aquaeWatch.0': { face: [-3, -3, -2, 2], features: [3, -3, 3, -1], hair: [-6, 8, 0, -5], acting: [0.27, 0.04, -0.23, 0.74], eye: moss, streak: -29 },
  'orchardKeeper.0': { face: [-2, 4, 1, 3], features: [-1, 2, -1, 0], hair: [5, 6, 1, -3], acting: [0.19, 0.13, 0.05, 0.91], eye: umber, freckles: true },
  'votum.0': { face: [2, -1, -3, 1], features: [2, 0, 0, 2], hair: [6, 6, 3, 1], acting: [0.15, 0.28, 0.12, 1.19], eye: hazel },
  'caballumPriest.0': { face: [-2, 3, 4, 1], features: [-1, -2, -3, 1], hair: [-1, 9, 1, -4], acting: [0.17, 0.23, -0.1, 0.78], eye: amber },
  'textrinum.0': { face: [3, 2, -2, 1], features: [-4, 2, -2, 4], hair: [-15, 16, 4, 0], acting: [0.09, 0.33, 0.14, 1.14], eye: moss },
  'textrinum.1': {
    face: [-2, -4, 1, 2],
    features: [5, -1, 1, -2],
    hair: [0, 5, 5, 0],
    acting: [0.21, 0.14, -0.25, 0.97],
    eye: amber,
    flush: 0.5,
    freckles: true,
  },
  'fabrica.0': { face: [5, 7, -3, -2], features: [-4, -1, 2, 4], hair: [8, 7, 1, 4], acting: [0.17, 0.13, 0.12, 1.2], eye: hazel, flush: 0.57 },
  'hospitium.1': { face: [-2, -5, 3, 2], features: [2, 2, 0, 1], hair: [-7, 10, 2, -5], acting: [0.11, 0.27, -0.14, 1.2], eye: umber },
};

export function portraitFor(look: Look, seed: number): Design {
  const id = look.portrait;
  if (id && id in cast) return cast[id as keyof typeof cast];
  if (id && streets[id]) return cast[streets[id]];
  if (id && neighbours[id]) return neighbours[id];
  // Other residents have a seeded silhouette and a way of listening.
  // Use a private stream so adding a trait never changes the outfit or walk.
  let state = Math.floor(seed * 4294967296);
  const draw = (limit: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return limit * (state / 2147483648 - 1);
  };
  const [lid, smile, slope] = {
    bright: [0.11, 0.36, 1],
    dry: [0.26, 0.08, 2],
    warm: [0.2, 0.3, -2],
    measured: [0.21, 0.045, 0],
    plain: [0.17, 0.18, 0],
  }[look.manner ?? 'plain'];
  const young = !!look.headScale;
  return {
    face: [draw(5), draw(7), young ? -6 : draw(6), young ? -3 : draw(4)],
    features: [young ? -4 : draw(7), draw(3), slope + draw(3), draw(5)],
    hair: [draw(15), 7 + draw(7), 4 + draw(6), draw(8)],
    acting: [lid + draw(0.07), smile + draw(0.13), draw(0.32), 0.98 + draw(0.29)],
    eye: [umber, hazel, amber, moss, slate][Math.floor(draw(2.5) + 2.5)],
    streak: (look.grey ?? 0) > 0.28 && draw(1) > 0.35 ? draw(48) : undefined,
    flush: 0.4 + draw(0.4),
    freckles: draw(1) > 0.66,
  };
}
