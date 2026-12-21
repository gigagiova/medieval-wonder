import { atPonticello, PONTICELLO } from './ponticello-plan';
import { bridgeApproach, fork as triggioFork } from './triggio';
import { baseHeight, WALL700, GEO_STREETS, type P2 } from './geo';
import { AUREA_CENTER } from './aurea-perimeter';

// Places in Benevento, AD 700, registered to real ground (metres, x east,
// z south; see geo.ts). Porta Aurea uses the plan-relative perimeter repair
// documented in AUREA-ALIGNMENT.md. Other positions come from OSM features of the
// surviving monuments and excavations; see docs/benevento/HISTORY.md for the
// sources and what is attested, inferred or legendary.

/** A landmark's frame: module code authored at (lx, lz) in its own coordinates lands at (x, z), turned by rot. */
export interface Frame2 { x: number; z: number; rot: number; lx?: number; lz?: number }
/** The Roman grid of the eastern town (decumanus along the later Via Magistrale, ~21.5° south of east). */
export const GRID_ROT = -0.375;

export interface SiteDef extends Frame2 {
  id: string;
  name: string;
  /** Building and outer precinct radii for vegetation clearance. */
  flat?: [number, number];
  /** Clear radius in the town raster (no houses / alleys). */
  clear?: number;
  /** Polygon in the site's local frame to keep free of houses (default: clear radius). */
  reserve?: P2[];
  /** The cleared ground is an open square (paved, trodden) rather than a precinct. */
  square?: boolean;
  /** Polygons in the site's local frame where the module lays its own floor: the town's ground is not drawn there. */
  floors?: P2[][];
}

// Unmarked until discovered. Keep the hut out of the public landmark list.
export const OX_SITE: SiteDef = { id:'tugurium', name:'Tugurium', x:25, z:454, rot:0 };
export const OX_LOCAL = { x:.3, z:-1.1 };

// ---------------------------------------------------------------- the sites
// Module-authored sites carry their old local origin (lx, lz).
export const SITES: Record<string, SiteDef> = {
  pontesNicola: { id:'pontesNicola', name:'Ponticello', ...PONTICELLO, clear:13 },
  portaPagana: { id:'portaPagana', name:'Arcus Paganus', x:-467.75, z:-6.94, rot:-.525, clear:6 },
  sanctusMarcianus: { id:'sanctusMarcianus', name:'Sanctus Marcianus', x:-43, z:-344, rot:-1.53, clear:8 },
  // Old Triggio San Modesto parcel, not the modern Rione Libertà church.
  sanctusModestus: { id: 'sanctusModestus', name: 'Sanctus Modestus', x: -22.98, z: 6.81, rot: 0 },
  // Back aisle of the reconstructed oratory within the traced Triggio
  // parcel. Local +z follows the descent, +x points into the nave.
  triggioBurials: { id: 'triggioBurials', name: 'Sepulcra Langobardorum', x: 82.45252, z: 4.84749, rot: -1.902698 },
  // The dukes' residence in the old praetorium: planum curiae, today Piazza Piano di Corte.
  curtis: { id: 'curtis', name: 'Curtis Ducis', x: 506, z: -140, rot: GRID_ROT, lx: 40, lz: -23, flat: [24, 40], clear: 22 },
  // The cathedral of S. Maria (consecrated 15 Dec 600) with its atrium; the bishop's house and books.
  episcopium: { id: 'episcopium', name: 'Episcopium', x: -14, z: -98, rot: -0.618, lx: -14, lz: -48, flat: [26, 44], clear: 24,
    // Keep the ground intact under the nave, side aisle and library.
    reserve: [[-24, -70], [-3, -70], [-3, -27], [-24, -27]] },
  // Santi Quaranta. The single gallery runs NW–SE with two uphill rooms.
  // The surviving 60 m, date and use are discussed in docs/benevento/PORTICUS.md.
  quadraginta: { id: 'quadraginta', name: 'Porticus Romanae', x: -548, z: -383, lx: 6.48709, lz: -16.45962, rot: -0.615, flat: [44, 70] },
  // Baths between the later Porta S. Lorenzo and Port'Arsa, outside the circuit of 700.
  // The Via Bagni plots have distinct axes. Use survey metres throughout.
  bagni: { id: 'bagni', name: 'Balnea', x: -160, z: -275, rot: 0, lx: -160, lz: -275 },
  thermae: { id: 'thermae', name: 'Thermae', x: -419, z: -140, rot: 0.38, lx: -33, lz: 24, flat: [24, 42] },
  // The footprint of Casa Campi (OSM 373782888) and the adjoining dig (381974236).
  // Local x follows the existing lane, negative towards the burial court.
  casaCampi: { id: 'casaCampi', name: 'Sepulcrum Radichis', x: -416, z: -104, rot: .65881 },
  // Nunnery of St Peter outside the walls, founded by Theuderada (wife of Romuald I) beyond the Sabato on the Appia.
  sanctusPetrus: { id: 'sanctusPetrus', name: 'Sanctus Petrus extra muros', x: -858, z: -6, rot: -0.9, lx: -16, lz: -50, flat: [30, 50] },
  theatrum: { id: 'theatrum', name: 'Theatrum', x: -234.92, z: -26.18, rot: -.563, flat: [52, 74] },
  amphitheatrum: { id: 'amphitheatrum', name: 'Amphitheatrum', x: -593, z: -214, rot: 0.5, flat: [56, 80] },
  arcusTraiani: { id: 'arcusTraiani', name: 'Porta Aurea', x: AUREA_CENTER[0], z: AUREA_CENTER[1], rot: -Math.atan2(24, 18), flat: [9, 22] },
  // OSM 228486757 long side runs 4 east, 3 south. Outbound is local +z.
  arcusSacramenti: { id: 'arcusSacramenti', name: 'Arcus Sacramenti', x: -74.85, z: -59.54, rot: -Math.atan2(3.27,4.45) },
  pontesLeprosus: { id: 'pontesLeprosus', name: 'Pons Leprosus', x: -764, z: -99, rot: 0 },
  pontesOnuphrii: { id: 'pontesOnuphrii', name: 'Pons Sancti Onuphrii', x: -86, z: -372, rot: 0 },
  turrisCatenae: { id: 'turrisCatenae', name: 'Turris Catenae', x: -517, z: -27, rot: 0, flat: [14, 26] },
  sanctusHilarius: { id: 'sanctusHilarius', name: 'Sanctus Hilarius ad Portam Auream', x: 429, z: -285, rot: 0, flat: [14, 26] },
  // Domitian's temple of Isis: its remains in the square before the bishop's church (authored in the
  // Episcopium's frame; HISTORY.md §5 for the evidence).
  iseum: { id: 'iseum', name: 'Iseum', x: -32.8, z: -73.3, rot: -0.618, lx: -15, lz: -17,
    reserve: [[-28, -28.6], [-2.5, -28.6], [-2.5, -6.5], [-28, -6.5]] },
  necropolis: { id: 'necropolis', name: 'Coemeterium Langobardorum', x: 238, z: 286, rot: 0 },
  nux: { id: 'nux', name: 'Nux Sacra', x: -330, z: 478, rot: 0, flat: [12, 24] },
  molendinum: { id: 'molendinum', name: 'Molendinum', x: -679.5, z: -3, rot: -2.63, flat: [5, 9], clear: 8 },
  forum: { id: 'forum', name: 'Forum', x: -40, z: -168, rot: GRID_ROT, flat: [16, 30], clear: 18 },
  // The Roman castellum aquae adjoining the curtain by Porta Summa, where the Rocca dei Rettori will stand
  // (OSM: the Rocca at 41.1290 N, 14.7820 E); the aqueduct comes in from the east-south-east.
  castellumAquae: { id: 'castellumAquae', name: 'Castellum Aquae', x: 622, z: 160, rot: 2.64, flat: [14, 30], clear: 17 },
  hortusSophiae: { id: 'hortusSophiae', name: 'Hortus Curtis', x: 566, z: -16, rot: GRID_ROT, flat: [10,18], clear: 20 },
  // The little square before the curtis gate named after a Roman equestrian statue (Piazza Piano di
  // Corte: two fragments of an equestrian monument found there in 1920), with the church of
  // S. Petrus ad Caballum on its east side (HISTORY.md §5 "Ad Caballum"). Kept open as a square.
  caballus: { id: 'caballus', name: 'Ad Caballum', x: 499, z: -108, rot: 0, flat: [10, 19], clear: 13, square: true,
    reserve: [[-12, -10], [16.5, -10], [16.5, 10], [-12, 10]] },
};

// The road and gate follow the survey directly. Level masonry uses
// its own datum and buried feet without lifting the surrounding ground.
const mill = SITES.molendinum;
const arch = SITES.arcusSacramenti;
// The passage fixes the start of the long axis. Anchor the opposite
// end to the market rather than reconstructing a second square there.
export const forumAxis:P2[]=[[arch.x,arch.z],siteToWorld(arch,0,-13),
  [-63,-92],[-53,-119],[-44,-149],[SITES.forum.x,SITES.forum.z]];
// Urban San Pietro and its separate Pacca enclosure. Axes follow the
// surviving hall and Corso Dante respectively. See PIAZZA-PACCA.md.
export const PETRUS = {x:-142.3,z:-137.6,rot:-.593};
export const PACCA_COURT = {x:-171,z:-195,rot:-.49};
// The marble inlay at the foot of the dais follows the terrain under the
// hall. The centre of the curtis is over a metre uphill from the duke.
export const COURT_INLAY = 0.052;
export const GISULF = {
  at: siteToWorld(SITES.curtis, 44.06, -32.38),
  face: siteToWorld(SITES.curtis, 42.06, -32.38),
  floor: (x: number, z: number) => baseHeight(x, z) + COURT_INLAY,
};
// The gallery and its side rooms sit on the unmodified survey.
export const PORTICUS_FLOOR = 18.55, PORTICUS_DECK = 5.92;
// Hide the ground only inside the walls, as for other buried interiors.
// The main gallery and both mouths stand entirely above the survey.
export const porticusRooms = [
  [5.93,-12.7,10.07,-2.23], [23.84,-13.69,28.16,-2.23],
].map(([x0,z0,x1,z1])=>({pts:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(
  ([x,z])=>siteToWorld(SITES.quadraginta,x,z))}));
// Keep both west door thresholds level with the cloister. The downhill
// ranges rest on a masonry substructure above the surveyed slope.
const modesto = SITES.sanctusModestus;
const angle = Math.atan2(.206705,.978402);
export const modestoFrame = { x:modesto.x, z:modesto.z, rot:-angle };
const [mx,mz] = siteToWorld(modestoFrame,6,9);
export function inModesto(x:number,z:number,margin=0) {
  const dx=x-mx, dz=z-mz, c=Math.cos(angle), s=Math.sin(angle);
  return Math.abs(dx*c+dz*s)<11+margin && Math.abs(dz*c-dx*s)<13+margin;
}
/** Local site point to world. */
export function siteToWorld(s: Frame2, lx: number, lz: number): P2 {
  const dx = lx - (s.lx ?? 0), dz = lz - (s.lz ?? 0), c = Math.cos(s.rot), sn = Math.sin(s.rot);
  return [s.x + dx * c + dz * sn, s.z - dx * sn + dz * c];
}

// ---------------------------------------------------------------- the circuit
/** Nearest point on the wall polygon to (x, z): segment index and parameter. */
export function onWall(x: number, z: number) {
  let best = { k: 0, u: 0, d: Infinity, p: [0, 0] as P2 };
  const n = WALL700.length;
  for (let k = 0; k < n; k++) {
    const a = WALL700[k], b = WALL700[(k + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const p: P2 = [a[0] + dx * u, a[1] + dz * u];
    const d = Math.hypot(x - p[0], z - p[1]);
    if (d < best.d) best = { k, u, d, p };
  }
  return best;
}

export interface Gate { id: string; name: string; at: P2; main: boolean; kind: 'arch' | 'gate' | 'postern' }
/**
 * Gates of the circuit of c. 600 (Rotili 2004; Bertelli 1992): the Arch of
 * Trajan as Porta Aurea, the Arch "del Sacramento" reused as a gate, Porta
 * Rufina (the older, displaced one), Porta S. Lorenzo, the Porta Gloriosa at
 * the S. Onofrio bridge, Porta Rettore, a postern; Porta Summa at the east end
 * of the decumanus, 150 m short of its 10th-century successor.
 */
const GATE_SPEC: { id: string; name: string; near: P2; main: boolean; kind: Gate['kind'] }[] = [
  { id: 'aurea', name: 'Porta Aurea', near: AUREA_CENTER, main: true, kind: 'arch' },
  { id: 'summa', name: 'Porta Summa', near: [647.7, 116.7], main: true, kind: 'gate' }, // the opening drawn in the east line by the Rocca
  { id: 'rufina', name: 'Porta Rufina', near: [168, 96], main: false, kind: 'gate' },
  { id: 'sacramenti', name: 'Arcus Sacramenti', near: [SITES.arcusSacramenti.x, SITES.arcusSacramenti.z], main: false, kind: 'arch' },
  { id: 'laurentii', name: 'Porta Sancti Laurentii', near: [-392, -332], main: true, kind: 'gate' },
  { id: 'gloriosa', name: 'Porta Gloriosa', near: [-82, -312], main: false, kind: 'gate' },
  { id: 'rectoris', name: 'Porta Rectoris', near: [196, -292], main: false, kind: 'gate' },
  { id: 'posterula', name: 'Posterula', near: [283, -287], main: false, kind: 'postern' },
];
/** A gate opens where one of the plan's lanes reaches the traced curtain: the lane end nearest
 * the gate's recorded position (within 60 m) of the connected lane network, else the nearest point of the curtain. */
function gateAt(near: P2): P2 {
  let best: P2 | null = null, bd = 60;
  for (const s of GEO_STREETS) if (s.net) for (const e of [s.pts[0], s.pts[s.pts.length - 1]]) {
    const w = onWall(e[0], e[1]);
    if (w.d > 3.5) continue;
    const d = Math.hypot(w.p[0] - near[0], w.p[1] - near[1]);
    if (d < bd) { bd = d; best = w.p; }
  }
  return best ?? onWall(near[0], near[1]).p;
}
export const GATES: Gate[] = GATE_SPEC.map((g) => ({ id: g.id, name: g.name, main: g.main, kind: g.kind, at: g.kind === 'arch' ? g.near : g.id === 'summa' ? onWall(g.near[0], g.near[1]).p : gateAt(g.near) }));

// ---------------------------------------------------------------- roads outside the walls
export interface Road { name: string; pts: P2[]; w: number }

const g = (id: string) => GATES.find((x) => x.id === id)!.at;
export const porticusFork = siteToWorld(SITES.quadraginta, 48, 0);
export const ROADS: Road[] = [
  // The Appia: Ponte Leproso, north past the amphitheatre and the Santi Quaranta, to Porta S. Lorenzo.
  // Over the bridge it runs from ramp foot to ramp foot (pons.ts: the bridge's axis is OSM's).
  { name: 'Via Appia', w: 3.4, pts: [[-1120, 40], [-990, 18], [-900, -10], [-845, -30], [-808.0, -30.5], [-714.4, -178.9], [-700, -184], [-664, -246], [-630, -294], [-590, -326], [-520, -347], [-460, -345], g('laurentii')] },
  // From the Arcus Sacramenti down past the theatre and Torre della Catena to the Sabato, along its
  // bank upstream of the bridge, and up to the bridge's town-side ramp.
  { name: 'Via ad Pontem Leprosum', w: 2.8, pts: [g('sacramenti'), ...bridgeApproach, [-570, -30], [-600, -48], [-640, -70], [-690, -98], [-705, -134], [-700, -184]] },
  // Outside the older curtain, below the pentagonal tower. Inferred
  // approach to the old San Modesto parcel along the Via Episcopio side.
  { name: 'Ad Sanctum Modestum', w: 2.2, pts: [triggioFork, [-78.1,-46.1], [-63.5,-36.3],
    [-44.3,-21.9], [-36.8,-16.4], [-33.1,-10.2], [-31.9,1.7], [-29.49,5.21]] },
  // The Traiana: through the Arch of Trajan, past S. Ilario, on the town-side terrace above the Calore.
  // Inferred eastern bend, above the steep bank on the regional DTM.
  { name: 'Via Traiana', w: 3.2, pts: [[AUREA_CENTER[0] + 3.2, AUREA_CENTER[1] - 2.4], [AUREA_CENTER[0] + 19.2, AUREA_CENTER[1] - 14.4], [452, -268], [500, -300], [560, -342], [622, -390], [679, -429], [714, -449], [752, -459], [790, -455], [821, -442], [845, -426], [861, -419], [872, -418], atPonticello(-17,0), atPonticello(0,0), atPonticello(17,0), [941, -458], [975, -469]] },
  // Porta Gloriosa down to the bridge of S. Onofrio and the road north (the old Latina).
  { name: 'Via Latina', w: 3.0, pts: [g('gloriosa'), [-80, -330], [-84, -350], [-90, -398], [-98, -428], [-118, -480], [-150, -560], [-200, -680], [-240, -800]] },
  // South from Porta Rufina past the Lombard cemetery to the Sabato ford.
  { name: 'Via Rufina', w: 2.6, pts: [g('rufina'), [172, 140], [184, 200], [214, 252], [236, 320], [222, 420], [200, 520], [178, 610]] },
  // East from Porta Summa.
  { name: 'Via Summa', w: 2.8, pts: [g('summa'), [672, 106], [700, 128], [740, 168], [790, 200], [900, 236]] },
  // The mill lane off the Leproso road.
  { name: 'Semita Molendini', w: 1.8, pts: [[-600, -48], [-640, -20], [-660, -10], [-669, -3], [-674, 2.2], siteToWorld(mill,0,-4.8), siteToWorld(mill,0,-3)] },
  // Reconstructed surface track from the descending side lane to the Appia.
  // It is not evidence for a buried connection to Porta S. Lorenzo.
  { name: 'Semita Porticus', w: 2.65, pts: [
    siteToWorld(SITES.quadraginta, 41, 0), porticusFork, [-520,-347], [-460, -345],
  ] },
  // A track from Porta Rectoris down the bluff to the Calore meadows.
  { name: 'Semita Caloris', w: 1.6, pts: [g('rectoris'), [192, -320], [170, -380], [150, -440], [140, -520]] },
];

// ---------------------------------------------------------------- quarters (for placing people)
/**
 * Named quarters of the town and its surroundings c. 700, with who would be
 * found there. Attested: the dukes' curtis in the old praetorium with the
 * Lombard nobles (adalingi) and freemen (arimanni) round it; the bishop's
 * church on the forum; the theatre lived in; the nunnery across the Sabato.
 * Inferred: Latin (Roman-descended) households in the old insulae along the
 * decumanus; market on the forum; mills on the Sabato. Hypothetical: an
 * eastern (Greek) household or two by Porta Aurea, on the road to Apulia
 * (churches "de Grecis" are attested only later).
 */
export interface District { id: string; name: string; kind: string; people: string[]; center: P2; poly: P2[]; certainty: 'attested' | 'inferred' | 'hypothesis' }
const circle = (x: number, z: number, r: number, n = 14): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r * 0.85] as P2);
export const DISTRICTS: District[] = [
  { id: 'curtis', name: 'Curtis Ducis', kind: 'lombard', certainty: 'attested', people: ['duke', 'gastald', 'Lombard nobles (adalingi)', 'arimanni (armed freemen)', 'servants', 'guards'], center: [506, -128], poly: circle(500, -120, 95) },
  { id: 'vicusLangobardorum', name: 'Vicus Langobardorum', kind: 'lombard', certainty: 'inferred', people: ['arimanni and their households', 'smiths', 'horsemen'], center: [420, -60], poly: circle(420, -40, 70) },
  { id: 'episcopium', name: 'Episcopium', kind: 'ecclesiastical', certainty: 'attested', people: ['bishop', 'priests', 'deacons', 'clerics', 'scribes', 'beggars', 'pilgrims'], center: [-14, -98], poly: circle(-20, -100, 48) },
  { id: 'forum', name: 'Forum (mercatum)', kind: 'market', certainty: 'inferred', people: ['traders', 'peasants selling produce', 'Latin townsfolk', 'Jewish or eastern merchants (rare)'], center: [-40, -168], poly: circle(-40, -168, 30) },
  { id: 'platea', name: 'Platea Publica Maior', kind: 'latin', certainty: 'attested', people: ['Latin townsfolk', 'craftsmen', 'goldsmiths', 'carters'], center: [200, -70], poly: [[-120, -230], [80, -160], [360, -60], [560, 40], [580, 100], [350, 10], [70, -100], [-140, -180]] },
  { id: 'insulaeOccidentales', name: 'Insulae Occidentales', kind: 'latin', certainty: 'inferred', people: ['Latin households', 'potters', 'weavers', 'the poor'], center: [-250, -220], poly: [[-430, -260], [-330, -350], [-150, -320], [-120, -190], [-200, -170], [-330, -200]] },
  { id: 'graeci', name: 'Domus Graecorum', kind: 'eastern', certainty: 'hypothesis', people: ['a Greek merchant family', 'eastern monks passing', 'travellers on the Traiana'], center: [335, -228], poly: circle(335, -225, 40) },
  { id: 'hortiSeptentrionales', name: 'Horti Septentrionales', kind: 'gardens', certainty: 'inferred', people: ['gardeners', 'goatherds', 'children'], center: [60, -290], poly: [[-120, -330], [380, -280], [380, -250], [-120, -300]] },
  { id: 'theatrum', name: 'Theatrum habitatum', kind: 'latin', certainty: 'attested', people: ['poor Latin families living in the arches', 'lime burners'], center: [-234.92, -26.18], poly: circle(-234.92, -26.18, 55) },
  { id: 'ripaSabbati', name: 'Ripa Sabbati (molendina)', kind: 'river', certainty: 'inferred', people: ['millers', 'fishermen', 'washerwomen', 'carters on the Appia'], center: [-700, -40], poly: circle(-700, -40, 90) },
  { id: 'calcariae', name: 'Calcariae', kind: 'industry', certainty: 'inferred', people: ['lime burners', 'stone robbers', 'carters'], center: [-593, -214], poly: circle(-593, -214, 60) },
  { id: 'sanctusPetrus', name: 'Sanctus Petrus extra muros', kind: 'ecclesiastical', certainty: 'attested', people: ['abbess', 'nuns', 'lay servants', 'pilgrims'], center: [-858, -6], poly: circle(-858, -6, 45) },
  { id: 'coemeterium', name: 'Coemeterium Langobardorum', kind: 'burial', certainty: 'attested', people: ['mourners', 'gravediggers'], center: [238, 286], poly: circle(238, 286, 40) },
  { id: 'viaTraiana', name: 'Via Traiana', kind: 'road', certainty: 'attested', people: ['travellers', 'pilgrims to Monte Gargano', 'drovers'], center: [470, -290], poly: circle(470, -290, 50) },
  { id: 'nux', name: 'Nux Sacra', kind: 'legend', certainty: 'hypothesis', people: ['chapel priest', 'keeper of the lamps'], center: [-330, 478], poly: circle(-330, 478, 24) },
];

// ---------------------------------------------------------------- explorable houses
/**
 * Town houses you can enter, each with something to find. The layout gives
 * each the frontage plot nearest its target; see lore.ts for what is inside.
 */
export type ExploreKind = 'dormitorium' | 'domus' | 'fabrica' | 'hospitium' | 'horreum' | 'officina' | 'figulina' | 'textrinum' | 'cella' | 'medicus' | 'pistrinum' | 'oratorium' | 'scola' | 'synagoga' | 'ecclesia';
export interface ExploreTarget { id: string; kind: ExploreKind; near: P2 }
export const EXPLORE_TARGETS: ExploreTarget[] = [
  { id: 'domusAudoini', kind: 'domus', near: [452, -70] },        // an old Lombard's house by the curtis (the viper)
  { id: 'fabricaAurea', kind: 'fabrica', near: [352, -198] },     // smithy by Porta Aurea
  { id: 'hospitiumSummae', kind: 'hospitium', near: [520, 30] },  // travellers' inn at the east end of the decumanus
  { id: 'domusNotarii', kind: 'scola', near: [70, -150] },        // a notary's house near the forum
  { id: 'horreumCurtis', kind: 'horreum', near: [430, -175] },    // the duke's granary
  { id: 'aurifices', kind: 'officina', near: [222, -86] },        // goldsmiths on the decumanus
  { id: 'figulina', kind: 'figulina', near: [150, 50] },          // potter by Porta Rufina
  { id: 'textrinum', kind: 'textrinum', near: [292, -10] },       // weavers
  { id: 'domusGraeca', kind: 'domus', near: [330, -236] },        // a Greek merchant's house
  { id: 'cellaVinaria', kind: 'cella', near: [104, -206] },       // a wine cellar with a way down
  { id: 'medicus', kind: 'medicus', near: [-4, -30] },            // physician-herbalist
  { id: 'pistrinum', kind: 'pistrinum', near: [182, -142] },      // bakery
  { id: 'oratoriumDomus', kind: 'oratorium', near: [-150, -205] },// a house-chapel with relics
  { id: 'domusSculdahis', kind: 'domus', near: [-262, -276] },    // the sculdahis (local judge)
  { id: 'domusVidua', kind: 'domus', near: [262, -150] },         // a widow's house
  { id: 'domusFabri', kind: 'fabrica', near: [-60, -230] },       // a joiner
];

/** Worship rooms placed in the drawn footprint nearest a chosen point (after the
 * houses above): San Pietro ad Forum by the former delle Monache site in Piazza
 * Cardinal Pacca (docs/benevento/MISSING-CHURCHES.md, PIAZZA-PACCA.md). */
export const FIXED_EXPLORE_LOTS: { near: P2; id: string; kind: ExploreKind }[] = [
  // Later Santo Stefano dei Neofiti, a hypothesis for the earlier prayer room.
  { id: 'synagoga', kind: 'synagoga', near: [378, -63] },
  { near: [-134.9, -149.5], id: 'sanctusPetrusForum', kind: 'ecclesia' },
];
