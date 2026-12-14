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
export interface Plateau { x: number; z: number; r0: number; r1: number; h: number; ex?: number; ez?: number; ca: number; sa: number }

/** The Roman grid of the eastern town (decumanus along the later Via Magistrale, ~21.5° south of east). */
export const GRID_ROT = -0.375;

const pl: Plateau[] = [];
/** Level a terrace: circular (r0 flat, r1 blended) or rectangular (half-extents ex, ez, turned by rot). */
function plateau(x: number, z: number, r0: number, r1: number, dh = 0, rect?: { ex: number; ez: number; rot: number }) {
  const p: Plateau = { x, z, r0, r1, h: baseHeight(x, z) + dh, ca: 1, sa: 0 };
  if (rect) { p.ex = rect.ex; p.ez = rect.ez; p.ca = Math.cos(rect.rot); p.sa = Math.sin(rect.rot); p.r0 = 1; p.r1 = r1 / Math.max(rect.ex, rect.ez) + 1; }
  pl.push(p);
  return p;
}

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
  thermae: { id: 'thermae', name: 'Thermae', x: -419, z: -140, rot: 0.38, lx: -33, lz: 24, flat: [24, 42] },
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

// Only occupied foundations need a level floor. The old vegetation
// clearance radii spanned whole hillsides (70 m at the galleries).
// Ruins, roads, the theatre and open ground follow the DTM directly.
for (const [site, radius, edge] of [
  [SITES.curtis,18,24], [SITES.episcopium,22,27], [SITES.sanctusPetrus,25,31],
  [SITES.thermae,23,28], [SITES.sanctusHilarius,8,11], [SITES.caballus,10,13],
  [SITES.hortusSophiae,8,11], [SITES.castellumAquae,12,16],
] as const) plateau(site.x,site.z,radius,edge);
// The prayer room sits on a single bed, level through the reveal. These
// are the measured centre and bearing of the fitted Vico Santo Stefano lot.
// Blend outside the walls. check-synagoga samples the actual chosen room.
plateau(370.18,-64.97,1,3.5,0,{ex:3.12,ez:2.82,rot:2.70944});
// Sabato town bank. Level only the occupied footprint and sill, fading
// back into the natural slope before the paddles at local x = 6.2.
const mill = SITES.molendinum;
plateau(mill.x,mill.z,1,1.7,0,{ex:3.66,ez:3.56,rot:-mill.rot});
// The small chapel alone has a level bed. Keep the descent to the walnut.
plateau(SITES.nux.x+4,SITES.nux.z-9,1,5,-.38,{ex:5.3,ez:3.24,rot:0});
// The built threshold sits at the DTM height of the footprint centre.
// The 5 m grid smears the adjacent retaining walls through the opening.
// Include the paving just outside the 4.44 m deep arch in the level bed.
const arch = SITES.arcusSacramenti;
plateau(arch.x,arch.z,1,8,0,{ex:5.2,ez:3.8,rot:-arch.rot});
// The passage fixes the start of the long axis. Anchor the opposite
// end to the market rather than reconstructing a second square there.
export const forumAxis:P2[]=[[arch.x,arch.z],siteToWorld(arch,0,-13),
  [-63,-92],[-53,-119],[-44,-149],[SITES.forum.x,SITES.forum.z]];
const sill=baseHeight(arch.x,arch.z);
const north=baseHeight(-53,-119);
const inward=[-Math.sin(arch.rot),-Math.cos(arch.rot)];
function ease(t:number) {
  const x=Math.min(1,Math.max(0,t));
  return x*x*(3-2*x);
}
// The modern survey cuts diagonally through the old square. Model a
// narrow graded bed between its two measured ends. The hill below the
// arch, the Iseum and the cathedral remain on their original surfaces.
export function forumTerrace(x:number,z:number,h:number) {
  if(x < -92 || x > -30 || z < -146 || z > -54)return h;
  const depth=(x-arch.x)*inward[0]+(z-arch.z)*inward[1];
  if(depth<=1.6)return h;
  let d=Infinity;
  for(let i=1;i<forumAxis.length;i++){
    const [u,v]=forumAxis[i-1],[a,b]=forumAxis[i];
    const dx=a-u,dz=b-v,t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
    d=Math.min(d,Math.hypot(x-u-dx*t,z-v-dz*t));
  }
  const bed=sill+(north-sill)*ease((-z-64)/55);
  const w=4.4+3.6*ease((depth-8)/19);
  const blend=ease((depth-1.6)/2.5)*ease((z+146)/27)*ease((w+10-d)/10);
  return h+(bed-h)*blend;
}
// Urban San Pietro and its separate Pacca enclosure. Axes follow the
// surviving hall and Corso Dante respectively. See PIAZZA-PACCA.md.
export const PETRUS = {x:-142.3,z:-137.6,rot:-.593};
export const PACCA_COURT = {x:-171,z:-195,rot:-.49};
plateau(PETRUS.x,PETRUS.z,1,6,0,{ex:13.8,ez:5.8,rot:-PETRUS.rot});
plateau(PACCA_COURT.x,PACCA_COURT.z,1,4,0,{ex:7.6,ez:5.5,rot:-PACCA_COURT.rot});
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
const [doorX,doorZ] = siteToWorld(modestoFrame,-5,3.2);
plateau(doorX,doorZ,1,4,0,{ex:2.3,ez:4.6,rot:angle}).h = baseHeight(modesto.x,modesto.z);
export function inModesto(x:number,z:number,margin=0) {
  const dx=x-mx, dz=z-mz, c=Math.cos(angle), s=Math.sin(angle);
  return Math.abs(dx*c+dz*s)<11+margin && Math.abs(dz*c-dx*s)<13+margin;
}
// Spatial hash so the terrain does not scan every terrace per vertex.
const HC = 64;
const hash = new Map<number, Plateau[]>();
for (const p of pl) {
  const r = p.ex ? Math.hypot(p.ex, p.ez!) * p.r1 / p.r0 : p.r1;
  for (let i = Math.floor((p.x - r) / HC); i <= Math.floor((p.x + r) / HC); i++)
    for (let j = Math.floor((p.z - r) / HC); j <= Math.floor((p.z + r) / HC); j++) {
      const k = i * 4096 + j;
      if (!hash.has(k)) hash.set(k, []);
      hash.get(k)!.push(p);
    }
}
const none: Plateau[] = [];
export function plateausNear(x: number, z: number): Plateau[] {
  return hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)) ?? none;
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
  { name: 'Via Traiana', w: 3.2, pts: [[AUREA_CENTER[0] + 3.2, AUREA_CENTER[1] - 2.4], [AUREA_CENTER[0] + 19.2, AUREA_CENTER[1] - 14.4], [452, -268], [500, -300], [560, -342], [622, -390], [679, -429], [714, -449], [752, -459], [793, -460], [835, -450], [869, -431], [900, -411]] },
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
