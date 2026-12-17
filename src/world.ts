import { forumCuts, streetHeight } from './benevento/forum-levels';
import { home } from './home/site';
import { atCellarulo, cellarulo, cellaruloFinds } from './benevento/cellarulo-plan';
import {innerCourt} from './benevento/frontages';
import { courtPlan } from './benevento/triggio';
import { passages } from './benevento/trescene';
import { cutGround, repairGround } from './benevento/ground-cut';
import { PETRUS } from './benevento/sites';
import { apse, forumBounds } from './benevento/forum-plan';
import { buildForum } from './benevento/forum';
import { cisternPaving } from './benevento/stair-paving';
import { churchFooting } from './benevento/burial-aisle';
import { FARMS } from './benevento/farmsteads';
import { porticusRooms } from './benevento/sites';
import { quadragintaRuins } from './benevento/porticus';
export { quadragintaRuins };
import { iseumFind } from './benevento/iseum-find';
import { forumFind } from './benevento/forum-find';
import { viaBagni } from './benevento/via-bagni';
import { casaCampi } from './benevento/casa-campi';
import { bathFind } from './benevento/bath-find';
import { houseRow, traianaRooms, type Remnant, type Shell } from './benevento/remains';
import { collapse, fragment } from './arch/remains';
import { Acc, Frame } from './arch/kit';
import { cornice } from './arch/carve';
import { basilicaPaving, clerestory, basilicaApse, atriumReturn } from './benevento/episcopium';
import { sanctuary } from './benevento/furnishings';
import { monasteryPlan, nunnery } from './benevento/monastery';
import { buildSanModesto, MODESTO_LOT, MODESTO_FLOOR, modestoPoint } from './benevento/san-modesto';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, rng, type Cell } from './builder';
import type { MatName } from './materials';
import { mapRivers } from './cartography';
import { westSites, westClearance, westWear, westVerge, westUnderstory } from './benevento/west';
import { westPaths } from './benevento/west-plan';
import { arcadeGeo, arcade, ruin, column, fallenDrum, gable, leanTo, pyramidRoof, ringGeo, archRings, quoinBox } from './shapes';
import { torch, brazier, hangingLamp, lucerna, ironCrown, polykandelon, candle } from './lights';
import { buildForest, treeSpots } from './forest';
import { buildBaths, BATHS_SPOT } from './baths';
import { buildPalace, PALACE_SPOT } from './palace';
import { buildLibrary } from './library';
import { arenaGraves, bishopMemorial, marciano, pagana, ponticello } from './benevento/five-sites';
import { setSite, worldTerrain, fastTerrain, terrain, toLocalXZ } from './displace';
import { placeProp, commitProps, rand01, propSize, propsLoaded, type PropId } from './props';
import { BOUNDS, RIVERS, WALL700, CIVITAS_NOVA, MEDIEVAL_OUTLINE, insideWalls, insideness, riverAt, inPoly, type P2 } from './benevento/geo';
import { oxShelter, shelterClearance } from './benevento/ox-shelter';
import { OX_SITE, SITES, GATES, ROADS, siteToWorld, inModesto, DISTRICTS, onWall, type SiteDef } from './benevento/sites';
import { layoutTown, density, FREE, STREET, RESERVED, HOUSE, PLOT, type Layout } from './benevento/layout';
import { towerPost } from './benevento/wall-walk';
import { REGISTERED_WALL_TOWERS } from './benevento/tower-sites';
import { makeChunks, buildChunk, wallPlan, CHUNK, lotForm, type Hole, type ChunkItems } from './benevento/fabric';
import { reseedTown, townSeed } from './town';
import { reseedShapes, shapesSeed } from './shapes';
import { reseedKit, kitSeed } from './arch/kit';
import { compiled, type preloadWorld, type Streets } from './world-pack';
import { FabricStream } from './benevento/stream';
import { planPlot, plotSolids, PLANNED, ranges } from './benevento/plotfill';
import * as M from './benevento/monuments';
import { theatreFootprints } from './benevento/theatre-homes';
import { theatreView } from './benevento/theatrum';
import { ponsOnuphrii } from './benevento/onuphrii';
import { ponsLeprosus, PONS } from './benevento/pons';
import { buildRivers } from './benevento/rivers';
import { interiorAnchors } from './benevento/interiors';
import { PLACED, markReadable, markReadableWorld } from './benevento/readables';
import { LORE, explorableLore } from './benevento/lore';
import { bankPath, buildPonteFratto, ponsTeleport, inPons, PONS as PONS_FRATTO, PONS_LANDMARK } from './benevento/pontefratto';
import { buildSpolia } from './benevento/spolia';
import { addTrajanReliefs } from './benevento/trajan-reliefs';
import { planFront } from './arch/dress';
import { buildTriggioBurials, TRIGGIO_BURIALS, triggioBurialDatum } from './benevento/triggio-burials';
import { buildPaccaBurials, PACCA_SITE, PACCA, paccaDatum } from './benevento/pacca-burials';

// Benevento in AD 700, under Duke Gisulf I: the town of the first Lombard
// circuit on its ridge between the Calore and the Sabato, laid out on the
// user's plan (registered on real survey data), streamed around the player;
// the monuments where they stand; outside the walls the theatre, the baths,
// the amphitheatre and the Santi Quaranta in the ruralised west, the bridges,
// the nunnery of St Peter across the Sabato, the Lombard cemetery, S. Ilario
// on the Traiana, and the fields, scrub and woods along the rivers.

const rand = rng(1327);
const R = (a: number, b: number) => a + (b - a) * rand();

let lay: Layout;
/** For tools that call getTeleports() without building the world. */
export function setLayoutForTools(l: Layout) { lay = l; solidCache = null; }
let stream: FabricStream;

/** Rotation that turns local +z into world direction (dx, dz). */
const rotZTo = (dx: number, dz: number) => Math.atan2(dx, dz);

const AUREA_DIR: [number, number] = [0.8, -0.6]; // Via Traiana through the arch
export const SPAWN = (() => {
  const s = SITES.arcusTraiani, x = s.x + AUREA_DIR[0] * 22, z = s.z + AUREA_DIR[1] * 22;
  return new THREE.Vector3(x, worldTerrain(x, z) + 1.8, z);
})();
export const SPAWN_YAW = Math.atan2(AUREA_DIR[0], AUREA_DIR[1]);

/** Where the ground opens onto a stair down: both the town and the underworld are drawn here. */
export const STAIR_ZONES: { x: number; z: number; r: number }[] = [];

export interface Teleport { name: string; x: number; y: number; z: number; yaw: number }
const tp = (name: string, x0: number, z0: number, lookX: number, lookZ: number): Teleport => {
  const [x, z] = openSpot(x0, z0);
  return { name, x, z, y: streetHeight(x, z) + 2.2, yaw: Math.atan2(-(lookX - x), -(lookZ - z)) };
};
/**
 * A travel point never lands inside a building: a point the traced plan has put under a house
 * (or a shed, hut or ruin wall of the open ground) moves to the nearest open ground at least
 * a metre from any wall (tools/check-travel-points.ts).
 */
function openSpot(x: number, z: number): P2 {
  if (!lay) return [x, z];
  const r = lay.r;
  const solid = (px: number, pz: number) => r.at(px, pz) === HOUSE || plotSolid(px, pz);
  const free = (px: number, pz: number) => {
    const g = r.at(px, pz);
    if (g !== STREET && g !== PLOT) return false;
    for (let a = 0; a < 8; a++) for (const d of [0.5, 1.0]) if (solid(px + Math.cos(a * 0.785) * d, pz + Math.sin(a * 0.785) * d)) return false;
    return !solid(px, pz);
  };
  if (r.at(x, z) === OUTSIDE_CODE || free(x, z) || (!solid(x, z) && r.at(x, z) === RESERVED)) return [x, z];
  for (let d = 0.5; d < 30; d += 0.5) for (let a = 0; a < 32; a++) {
    const px = x + Math.cos((a / 32) * Math.PI * 2) * d, pz = z + Math.sin((a / 32) * Math.PI * 2) * d;
    if (free(px, pz)) return [px, pz];
  }
  return [x, z];
}
const OUTSIDE_CODE = 4;
let solidCache: { pts: P2[]; x0: number; z0: number; x1: number; z1: number }[] | null = null;
function plotSolid(x: number, z: number) {
  if (!solidCache) {
    solidCache = [];
    for (const p of lay.plots) if (PLANNED.has(p.kind)) for (const c of plotSolids(p)) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [px, pz] of c) { x0 = Math.min(x0, px); z0 = Math.min(z0, pz); x1 = Math.max(x1, px); z1 = Math.max(z1, pz); }
      solidCache.push({ pts: c, x0, z0, x1, z1 });
    }
  }
  return solidCache.some((c) => x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && inPoly(x, z, c.pts));
}
const sw = (s: SiteDef, lx: number, lz: number) => siteToWorld(s, lx, lz);

/** Places the map can send you to (y is eye height; the landing finds the floor). */
export function getTeleports(): Teleport[] {
  const S = SITES;
  const out: Teleport[] = [];
  const at = (name: string, s: SiteDef, lx: number, lz: number, llx: number, llz: number) => {
    const [x, z] = sw(s, lx, lz), [lx2, lz2] = sw(s, llx, llz);
    out.push(tp(name, x, z, lx2, lz2));
  };
  at('Porta Aurea', S.arcusTraiani, 0, 14, 0, 0);
  for (const tower of REGISTERED_WALL_TOWERS) {
    if (tower.name && tower.visit) out.push(tp(tower.name, ...tower.visit, tower.x, tower.z));
  }
  at('Arcus Sacramenti', S.arcusSacramenti, 0, -9.5, 0, 0);
  out.push(tp('Triggio',-138.92,12.8,-123.45,-2.91));
  out.push(tp('Vicus Thermarum',-463.72,-61.43,-451.36,-82.28));
  out.push(tp('Trescene',598.99,-127.8,passages[1].x,passages[1].z));
  out.push(tp('Textrina',561.06,-101.77,565.5,-102.2));
  out.push(tp(home.name,home.x+home.nx*2.5,home.z+home.nz*2.5,home.x,home.z));
  at('Curtis Ducis', S.curtis, 39.6, -4.5, 39.6, -16);
  at('Episcopium', S.episcopium, -15.5, -31, -17, -45);
  at('Sancta Maria', S.episcopium, -17.6, -45, -17, -62);
  at('Bibliotheca', S.episcopium, -12.6, -50, -7, -50);
  at('Forum', S.forum, 12, 10, -6, -5);
  // Stand back far enough to see both entrances and the tiled gable.
  at('Sanctus Modestus', S.sanctusModestus, ...modestoPoint(-12.8,1.8), ...interiorAnchors(MODESTO_LOT).door);
  {
    // On the lower walkway of the cavea, looking across the seats to the stage.
    const v = theatreView(), [x, z] = sw(S.theatrum, v.x, v.z), [lx, lz] = sw(S.theatrum, v.lx, v.lz);
    out.push({ ...tp('Theatrum', x, z, lx, lz), y: fastTerrain(x, z) + v.y + 2.0 });
  }
  at('Sepulcrum Radichis', S.casaCampi, -7, -8.7, -6.73, -2.2);
  out.push(tp('Balnea', -160, -275, -163, -287));
  at('Thermae', S.thermae, -20.6, 29.5, -30, 29.5);
  at('Amphitheatrum', S.amphitheatrum, -14, -8, 28, 22);
  at('Sepulcra Amphitheatri', S.amphitheatrum, -9, -6, -10, -12);
  at('Memoria Barbati', S.episcopium, -16.87, -59.5, -17, -62.4);
  at('Ponticello', S.pontesNicola, -16, 0, 5, 0);
  at('Sanctus Marcianus', S.sanctusMarcianus, .45, 11, 0, 0);
  at('Arcus Paganus', S.portaPagana, 1.4, 9, 0, 0);
  at('Porticus Romanae', S.quadraginta, 48, 0, 35, 0);
  // These landings are beside the stair mouths. The ordinary street
  // search would move the player out through a wall.
  for(const [name,site,plan,datum] of [
    ['Ad Sepulcra', S.triggioBurials, TRIGGIO_BURIALS, triggioBurialDatum()],
    ['Ad Sepulcra Sancti Petri', PACCA_SITE, PACCA, paccaDatum()],
  ] as const) {
    const [x,z]=sw(site,plan.entry.x,plan.entry.z);
    out.push({name,x,z,y:datum+1.8,yaw:site.rot+Math.PI});
  }
  {
    const [x,z]=sw(PACCA_SITE,PACCA.chamber.x,PACCA.chamber.z);
    out.push({name:'Sepulcra Sancti Petri',x,z,y:paccaDatum()+PACCA.floor+1.8,yaw:PACCA_SITE.rot});
  }
  {
    const [x, z] = sw(S.triggioBurials, TRIGGIO_BURIALS.chamber.x, TRIGGIO_BURIALS.chamber.z);
    out.push({ name: 'Sepulcra Langobardorum', x, z,
      y: triggioBurialDatum() + TRIGGIO_BURIALS.floor + 1.8, yaw: S.triggioBurials.rot });
  }
  at('Turris Catenae', S.turrisCatenae, -10, 0, 0, 0);
  {
    // In the meadow on the town bank upstream, 29 m off: the whole bridge, cutwaters, five arches, the Sabato under the last two.
    const [x, z] = PONS.at(19, 29), [lx, lz] = PONS.at(PONS.arch(2), 0);
    out.push(tp('Pons Leprosus', x, z, lx, lz));
  }
  at('Sanctus Petrus', S.sanctusPetrus, -15.5, -31, -17, -45);
  at('Sanctus Hilarius', S.sanctusHilarius, -13, 0, 0, 0);
  at('Iseum', S.iseum, -19, .4, -19, -14);
  at('Ad Caballum', S.caballus, -6.6, 3.45, 4, 2.9);
  at('Coemeterium Langobardorum', S.necropolis, 0, 11, 0, 0);
  at('Nux Sacra', S.nux, -9.4, 1.5, 2, -6.6);
  at(OX_SITE.name, OX_SITE, -.45, 7.5, -.61, 1.4);
  at('Molendinum', S.molendinum, 1, -11.5, 2.5, 0);
  out.push(tp('Gradus Muri',645.74,-157.09,660,-147));
  at('Hortus Curtis', S.hortusSophiae, 0, 8, 0, 0);
  at('Sancta Sophia', S.hortusSophiae, 5.5, 15, 9.5, 8.5);
  at('Castellum Aquae', S.castellumAquae, -5.4, 13.8, -5.3, 0);
  {
    const c = M.CISTERN;
    const [x, z] = sw(S.hortusSophiae, -1.63, c.bottom - 1.44);
    out.push({ name: 'Cisterna', x, z, y: M.cisternDatum() + c.depth + 1.7, yaw: S.hortusSophiae.rot-.105 });
  }
  // The gates: stand outside on the road that leaves each one (or straight out from the wall), a few
  // metres off, looking back at the gateway (inside, the houses of the plan come right up to them).
  for (const g of GATES) if (g.kind !== 'arch') {
    // Straight out from the wall...
    const w = onWall(g.at[0], g.at[1]), a = WALL700[w.k], c = WALL700[(w.k + 1) % WALL700.length];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    let dx = -(c[1] - a[1]) / L, dz = (c[0] - a[0]) / L;
    if (insideness(g.at[0] + dx * 10, g.at[1] + dz * 10) > insideness(g.at[0] - dx * 10, g.at[1] - dz * 10)) { dx = -dx; dz = -dz; }
    // ...or along the road that leaves the gate, when it does leave roughly straight out.
    for (const r of ROADS) {
      const [p0, p1] = [r.pts[0], r.pts[r.pts.length - 1]];
      const q = Math.hypot(p0[0] - g.at[0], p0[1] - g.at[1]) < 2 ? r.pts[1] : Math.hypot(p1[0] - g.at[0], p1[1] - g.at[1]) < 2 ? r.pts[r.pts.length - 2] : null;
      if (!q) continue;
      const Lq = Math.hypot(q[0] - g.at[0], q[1] - g.at[1]), rx = (q[0] - g.at[0]) / Lq, rz = (q[1] - g.at[1]) / Lq;
      if (rx * dx + rz * dz > 0.75) { dx = rx; dz = rz; }
      break;
    }
    out.push(tp(g.name, g.at[0] + dx * 9, g.at[1] + dz * 9, g.at[0], g.at[1]));
  }
  out.push(tp('Pons Sancti Onuphrii', -71, -319, -94, -404));
  for (const lot of lay?.lots ?? []) {
    if (!lot.front || !lot.explore) continue;
    const id = lot.explore.id;
    const name = LORE[explorableLore(id)]?.place ?? id;
    if (out.some(t=>t.name===name)) continue;
    const a = interiorAnchors({
      c: lot.c.map((p) => [p.x, p.y] as P2),
      front: { a: [lot.front.a.x, lot.front.a.y], b: [lot.front.b.x, lot.front.b.y], out: [lot.front.out.x, lot.front.out.y] },
      h: lot.h, street: lot.street ?? 2,
      seed: 1000 + lot.id * 7919, explore: lot.explore,
    });
    out.push(tp(name, a.outside[0], a.outside[1], a.door[0], a.door[1]));
  }
  out.push(ponsTeleport());
  out.push(tp(cellarulo.name,...atCellarulo(0,21),...atCellarulo(7.3,12.4)));
  // Approach along the farm track and face the person tending the yard.
  for (const farm of FARMS) {
    const [x,z] = farm.point(0,10.35);
    out.push(tp(farm.name, x, z, ...farm.yard));
  }
  return out;
}

// ---------------------------------------------------------------- the cathedral (the old abbey church, in the Episcopium frame)
/** A buttress as stepped masses with weathered offsets, not a cube. */
function buttress(b: Builder, m: MatName, w: number, h: number, d: number, x: number, y: number, z: number, ry: number) {
  const h1 = h * R(0.5, 0.62);
  b.box(m, w, h1, d, x, y, z, ry);
  const X = Math.sin(ry), Z = Math.cos(ry);
  b.box(m, w * 0.82, h - h1, d * 0.6, x - X * d * 0.2, y + h1, z - Z * d * 0.2, ry);
  // Sloping weatherings on each step.
  b.box('stone', w + 0.06, 0.12, d * 0.45, x + X * d * 0.3, y + h1 - 0.04, z + Z * d * 0.3, ry, false, -0.45);
  b.box('stone', w * 0.86, 0.12, d * 0.4, x + X * d * 0.0, y + h - 0.06, z + Z * d * 0.0, ry, false, -0.5);
  quoinBox(b, 'block', w, h1, d, x, y, z, ry);
}

/**
 * The abbey church: an early-Christian basilica as the Lombards had them,
 * built of spolia and never quite regular: one aisle only, the other side a
 * collapsed annex; columns of different stones and heights; apse askew.
 * Oriented north, with an atrium (quadriporticus) before it, half fallen.
 */
export function church(b: Builder, library = false) {
  const x0 = -21, x1 = -13.6, z0 = -64, z1 = -41, H = 10.5;
  const cx = (x0 + x1) / 2, L = z1 - z0, cz = (z0 + z1) / 2;
  // West wall: solid, buttressed, with a few small windows.
  b.box('rubble', 0.9, H, L, x0, -0.3, cz, 0.012);
  for (let z = z0 + 3; z < z1 - 2; z += R(4.5, 6.5)) buttress(b, 'rubble', 1.1, R(5, 7), 1.2, x0 - 0.95, -0.3, z, -Math.PI / 2 + 0.012);
  for (let z = z0 + 2.5; z < z1 - 2; z += R(3.5, 5)) b.box('iron', 1.0, 1.2, 0.45, x0, R(6.5, 7.6), z, 0, false);
  // East side: nave arcade on mismatched columns, aisle beyond.
  const n = 6, bay = L / n;
  // Spring the arches from the capitals. Full-height brick piers here
  // used to bury the carved shafts entirely.
  b.geo('brick', arcadeGeo(L, 2.42, .7, n, bay - .9, .21), x1, 3.72, cz, Math.PI / 2);
  for (const end of [z0, z1]) b.box('brick', .75, 4.2, .8, x1, -.3, end);
  for (let i = 1; i < n; i++) {
    const stoneMat: MatName = rand() < 0.35 ? 'stone' : 'marble';
    const plinth = R(0, 0.5);
    if (plinth > 0.1) b.box(stoneMat, 0.9, plinth, 0.9, x1, -0.3, z0 + bay * i, R(-0.2, 0.2));
    column(b, x1, -0.3 + plinth, z0 + bay * i, 4.15 - plinth, R(0.26, 0.34), 0, stoneMat);
  }
  clerestory(b, x1, cz, L, Array.from({length:n}, (_,i) => z0 + bay * (i + .5) + R(-.4,.4)));
  const ax1 = -9.85;
  // Aisle wall, with a doorway through to the library (z -51.3 .. -48.7).
  const az0w = cz - 1.5 - (L - 3) / 2, az1w = cz - 1.5 + (L - 3) / 2;
  b.box('rubble', .7, 5.6, -51.18 - az0w, ax1, -.3, (az0w - 51.18) / 2, .004);
  b.box('rubble', .7, 5.6, az1w + 48.82, ax1, -.3, (az1w - 48.82) / 2, -.006);
  b.geo('brick', arcadeGeo(2.6, 5.6, 0.85, 1, 1.5, 2.1), ax1, -0.3, -50, Math.PI / 2);
  leanTo(b, L - 2, 3.8, 6.5, 5.2, (x1 + ax1) / 2, cz - 1, Math.PI / 2);
  gable(b, L + 0.4, x1 - x0 + 1.2, 1.9, cx, H - 0.3, cz, Math.PI / 2, 'brick', 0.6);
  // Façade (south): portal off-centre, a small window, an older doorway bricked up.
  b.geo('rubble', arcadeGeo(x1 - x0 + 0.9, H, 0.9, 1, 2.0, 2.5), cx + 0.6, -0.3, z1, 0);
  b.geo('marble', arcadeGeo(3.1, 3.9, 0.3, 1, 2.0, 2.5), cx + 0.6, -0.3, z1 + 0.5, 0);
  archRings(b, 'marble', cx + 0.6, -0.3, z1 + 0.5, 0, 0.32, 2.0, 2.5, 0.3, 0.26);
  // Façade corners in reused squared blocks.
  quoinBox(b, 'block', x1 - x0 + 0.95, H - 0.2, 0.95, cx, -0.3, z1, 0);
  b.box('iron', 0.6, 0.9, 1.0, cx - 0.5, 7.2, z1, 0, false);
  // Return the aisle to the nave at the end of the lean-to.
  b.geo('brick', arcadeGeo(ax1-x1+.2, 5.35, .62, 1, 1.96, 2.52), (x1+ax1)/2, -.3, z1-3);
  const acx = cx + .3;
  basilicaApse(b, acx, z0);
  // The nave's east wall above the apse arch, up to the roof.
  b.box('rubble', x1 - x0 + 0.9, H - 6.4, 0.8, cx, 6.6, z0 - 0.1, 0.012);
  if (library) {
    // Two cells backed onto the west wall. Keep both doors towards the
    // atrium and let the church masonry serve as the eastern return.
    const annex = new Acc();
    const plan: {ruins: Remnant[]; shells: Shell[]} = {ruins:[], shells:[]};
    houseRow(plan,x0-4.65,z0+11.5,0,4.28,6.88,2,rng(435));
    for(const wall of plan.ruins) {
      if (wall.profile==='return' && wall.x>x0-1) continue;
      fragment(b,annex,wall,.63);
    }
    if(b.mode!=='collide') for(const room of plan.shells) collapse(annex,room);
    annex.flush(b);
  }
  // Interior: worn floor slabs, a chancel screen of carved plutei (one fallen),
  // the altar under its ciborium, polykandela.
  basilicaPaving(b, library);
  b.box('marble', 1.62, 0.95, 0.16, cx - 1.49, -0.3, z0 + 5.5, 0.03);
  b.box('marble', 1.6, 0.16, 0.75, cx + 1.32, -0.12, z0 + 5.9, 0.3, true, 0, 0.055);
  const alx = acx, alz = z0 + 1.6;
  b.box('marble', 1.6, 1.0, 0.95, alx, -0.3, alz, 0.05);
  // Seat the four shafts under the canopy with a clear passage on
  // both sides to the apse. Leave the altar and chalice on their axis.
  const cib: [number, number, number][] = [[-.96, -.83, .13], [.97, -.86, .12], [-1.01, 1, .14], [1, .97, .11]];
  for (const [dx, dz, r] of cib) column(b, alx + dx, -0.3, alz + dz, 3.4, r, 0);
  b.box('marble', 2.8, 0.42, 2.6, alx, 3.1, alz, 0.04);
  pyramidRoof(b, 3.0, 1.0, alx, 3.52, alz);
  sanctuary(b,cx,z0,alx,alz);
  if(library) bishopMemorial(b,alx,alz);
  // A small votive stand at the chancel, clear of the central aisle.
  const stand = cx - 2.35;
  b.box('marble', .88, .91, .6, stand, -.15, z0+7.2);
  b.box('slab', 1, .08, .7, stand, .76, z0+7.2);
  for(const [dx,dz,height] of [[-.28,0,.27],[.12,-.12,.36],[.3,.06,.25],[-.08,.15,.17]])
    candle(b,stand+dx,.84,z0+7.2+dz,height,false,dx===.12);
  candle(b, alx - 0.4, 0.755, alz, 0.42, false, true, 'marble');
  candle(b, alx + 0.54, 0.755, alz - 0.1, 0.36, false, true, 'marble');
  if (library) ironCrown(b, cx - .42, 2.49, z0 + 8.34, H + 1.54);
  else polykandelon(b, cx - 0.2, 4.3, z0 + 9, H, 9);
  polykandelon(b, cx + 0.3, 4.0, z0 + 17.5, H, 8);
  lucerna(b, ax1 - 0.6, 1.0, cz + 4, Math.PI / 2);
  torch(b, x0 + 0.5, 2.9, z1 - 2.5, Math.PI / 2);
  // Atrium: trapezoid court; portico survives on the east and part of the south.
  const az0 = z1, az1 = -29.5;
  b.box('rubble', 0.8, 4.2, az1 - az0, -9.2, -0.3, (az0 + az1) / 2, 0.05);
  for (let i = 0; i < 4; i++) column(b, -12, -0.3, az0 + 2 + i * 2.9, 3.4, R(0.2, 0.26), library && i === 2 ? 0.45 : 0, rand() < 0.5 ? 'marble' : 'stone');
  leanTo(b, az1 - az0, 2.9, 4.2, 3.2, -10.6, (az0 + az1) / 2, -Math.PI / 2);
  if (library) {
    atriumReturn(b);
    for (let i = 0; i < 2; i++) column(b, -10.6 - i * 2.4, -0.3, az1 - 0.8, 3.3, 0.22, i === 1 ? 0.6 : 0);
  } else b.box('wood',.34,.33,11.52,-12,2.99,-35.3,0,false);
  // The cantharus, the fountain of the atrium, long dry.
  b.geo('marble', ringGeo(1.0, 0.72, 0.72), -16.5, -0.05, -35.5);
  b.geo('marble', new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), -16.5, 0.12, -35.5, 0, false);
  brazier(b, -14.2, -32.5);
  b.box('wood', 3.04, .16, .14, -10.61, 3.09, -38.5, -.025, false);
  hangingLamp(b, -11.2, 2.4, -38.5);
}

/** The temple of the forum (old frame: centre 21, 6), its columns scavenged, houses grown against it. */
function temple(b: Builder) {
  const tx = 21, tz = 6, rot = 0.17;
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = (lx: number, lz: number): [number, number] => [tx + lx * cs + lz * sn, tz - lx * sn + lz * cs];
  b.box('marble', 11, 1.7, 16, tx, -0.3, tz, rot);
  const front = [0.0, 1, 0.45, 0, 1, 0.3];
  // The two surviving capitals carry both courses of the entablature.
  // Keep the same random draws for the broken shafts and the fallen drums.
  const bearings: number[] = [];
  front.forEach((f, i) => {
    if (f === 0) return;
    const u = -4.6 + i * 1.9 + R(-0.05, 0.05);
    const [x, z] = P(u, 7.3);
    const height = R(8.4, 9);
    if (f === 1) bearings.push(u);
    column(b, x, 1.4, z, f === 1 ? 8.56 : height, R(0.4, 0.47), f === 1 ? 0 : f);
  });
  const [left, right] = bearings;
  const [ax, az] = P((left + right) / 2, 7.3);
  const half = (right - left) / 2;
  const beam = new Acc();
  const f = Frame.facade(ax, az, cs, -sn, sn, cs);
  cornice(beam, f, 'marble', 10.06, 0, half + .48, .45, .55, 187);
  cornice(beam, f, 'marble', 10.49, 0, half + .61, .18, .638, 135);
  beam.flush(b,true);
  for (let i = 0; i < 3; i++) {
    const [x, z] = P(4.6, 4 - i * 4.2);
    if (i !== 1) column(b, x, 1.4, z, 8.8, 0.44, i === 2 ? 0.4 : 0);
  }
  const [wx, wz] = P(0, -6);
  ruin(b, 'brick', 9, 7.5, 0.9, wx, 1.4, wz, rot, 0.65);
  for (let i = 0; i < 5; i++) {
    const [x, z] = P(R(-5, 5), R(8.5, 10.5));
    fallenDrum(b, x, z, 0.42, R(0.8, 2), R(0, Math.PI));
  }
}

/** Everything the map and the townsfolk need. */
export function getMapData() {
  const S = SITES;
  const W = (s: SiteDef) => ({ x: s.x, z: s.z });
  const landmarks: { name: string; x: number; z: number; kind?: string }[] = [
    // Names the townsfolk module looks for (gate guards, palace guards, monks, a market crowd).
    { name: 'Porta', ...W(S.arcusTraiani), kind: 'gate' },
    { name: 'Palatium', ...(() => { const [x, z] = sw(S.curtis, 39.6, -9); return { x, z }; })(), kind: 'palace' },
    { name: 'Atrium', ...(() => { const [x, z] = sw(S.episcopium, -16, -35); return { x, z }; })(), kind: 'church' },
    { name: 'Basilica', ...(() => { const [x, z] = sw(S.episcopium, -17.3, -53); return { x, z }; })(), kind: 'church' },
    { name: 'Templum', ...W(S.forum), kind: 'market' },
  ];
  for (const s of Object.values(S)) landmarks.push({ name: s.name, x: s.x, z: s.z, kind: 'site' });
  const pietro = lay.lots.find((l) => l.explore?.id === 'sanctusPetrusForum');
  if (pietro) {
    const centre = pietro.c[0].clone().add(pietro.c[2]).multiplyScalar(0.5);
    landmarks.push({ name: 'Sanctus Petrus ad Forum', x: centre.x, z: centre.y, kind: 'church' });
  }
  landmarks.push({ name: PACCA_SITE.name, ...W(PACCA_SITE), kind: 'site' });
  for (const g of GATES) landmarks.push({ name: g.name, x: g.at[0], z: g.at[1], kind: 'gate' });
  landmarks.push(PONS_LANDMARK,cellarulo);
  return {
    bounds: BOUNDS,
    raster: lay.r,
    codes: { free: FREE, street: STREET, reserved: RESERVED, house: HOUSE, plot: PLOT, outside: 4 },
    towers: wallPlan().towers.map(t => ({ x: t.x + t.ox * 2.4, z: t.z + t.oz * 2.4, kind: t.kind, name: t.name, id: t.id, post: towerPost(t) })),
    wall: WALL700, civitasNova: CIVITAS_NOVA, medievalOutline: MEDIEVAL_OUTLINE,
    rivers: mapRivers(RIVERS),
    roads: ROADS,
    gates: GATES,
    streets: lay.streets.map((s) => ({ pts: s.pts, w: s.w, main: s.main, kind: s.kind, reference: s.reference })),
    westSites:[...westSites,...lay.plots.flatMap(p=>innerCourt(p.frontage,p.seed)??[])], westPaths:[...westPaths,bankPath], passages,
    gateRooms: (() => {
      const {ruins,shells}=traianaRooms();
      const site=S.arcusTraiani;
      const place=<T extends {x:number; z:number; ry:number}>(item:T)=>{
        const [x,z]=siteToWorld(site,item.x,item.z);
        return {...item,x,z,ry:item.ry+site.rot};
      };
      return {ruins:ruins.map(place),shells:shells.map(place)};
    })(),
    plots: lay.plots.map(p=>{
      const {ruins,shells,trees,huts,spoil,pens}=planPlot(p);
      return {pts:p.pts,kind:p.kind,farm:p.farm,seed:p.seed,frontage:!!p.frontage,ruins,shells,trees,huts,spoil,pens};
    }),
    /** The traced building footprints, as built (the parchment inks them one by one). */
    ruined: lay.lots.map(l=>!l.explore && lotForm(l.c.map(p=>[p.x,p.y]),!!l.front,1000+l.id*7919).form==='ruin'),
    houses: lay.lots.map((l) => l.c.map((p) => [p.x, p.y] as P2)).concat(
      [[[-5.5,-6.5],[5.5,-6.5],[5.5,5.75],[-5.5,5.75]].map(([x,z])=>sw(S.hortusSophiae,x,z))],
      monasteryPlan().map(plot=>plot.map(([x,z])=>sw(S.sanctusPetrus,x,z))),
      // Ink the church and ranges around the open cloister garden.
      [[-5,-3.8,13,6.05],[-5,6.05,-2.25,15.75],[10.5,6.05,17,15.75],[-5,15.75,17,22]]
        .map(([u,v,U,V])=>[[u,v],[U,v],[U,V],[u,V]].map(([a,b])=>sw(S.sanctusModestus,...modestoPoint(a,b)))),
      [apse],
      theatreFootprints,
    ),
    landmarks,
    /** Quarters of the town and its surroundings, for placing people (see sites.ts DISTRICTS). */
    districts: DISTRICTS,
    /** Houses and places with something to find (id, kind, door position). */
    explorables: lay.lots.filter((l) => l.explore).map((l) => {
      const a = interiorAnchors({ c: l.c.map((p) => [p.x, p.y] as P2), front: { a: [l.front!.a.x, l.front!.a.y], b: [l.front!.b.x, l.front!.b.y], out: [l.front!.out.x, l.front!.out.y] }, h: l.h, street: l.street ?? 2, seed: 1000 + l.id * 7919, explore: l.explore });
      return { reader: a.prayerRoom?.reader, id: l.explore!.id, kind: l.explore!.kind, x: a.door[0], z: a.door[1], name: LORE[explorableLore(l.explore!.id)]?.place ?? l.explore!.id };
    }),
    readables: PLACED.map((p) => ({ id: p.id, x: p.pos.x, z: p.pos.z, title: LORE[p.id]?.title ?? p.id })),
    trees: treeSpots, tombs: [] as THREE.Vector2[], aqueduct: [] as THREE.Vector2[],
    teleports: getTeleports(),
  };
}

export type Progress = (label: string, frac: number) => Promise<void>;
const noProgress: Progress = async () => {};

/** A group that carries a site's frame (for the objects modules add to the scene themselves). */
function siteGroup(scene: THREE.Scene, s: SiteDef) {
  const g = new THREE.Group();
  const c = Math.cos(s.rot), sn = Math.sin(s.rot), lx = s.lx ?? 0, lz = s.lz ?? 0;
  g.position.set(s.x - (lx * c + lz * sn), worldTerrain(s.x, s.z), s.z - (-lx * sn + lz * c));
  g.rotation.y = s.rot;
  scene.add(g);
  g.updateMatrixWorld(true);
  return g;
}
export const siteGroups: Record<string, THREE.Group> = {};

/** Stair openings and solid floor cuts in the ground, in world space. */
function holes(): Hole[] {
  const S = SITES;
  const c = M.CISTERN;
  const list = [...forumCuts,...porticusRooms,
    { pts: cisternPaving.footprint().map(([x,z])=>sw(S.hortusSophiae,x,z)) },
    { pts: churchFooting().map(([x, z]) => sw(S.triggioBurials, x, z)) },
    { pts: churchFooting().map(([x,z])=>sw(PACCA_SITE,x,z)) },
    { pts: MODESTO_FLOOR.map(([x,z])=>sw(S.sanctusModestus,x,z)) }];
  STAIR_ZONES.length = 0;
  STAIR_ZONES.push({ ...xz(sw(S.hortusSophiae, 0, (c.top + c.bottom) / 2)), r: 8 },
    { ...xz(sw(S.triggioBurials, TRIGGIO_BURIALS.stairX, -1)), r: 12 },
    { ...xz(sw(PACCA_SITE,PACCA.stairX,-1)), r:12 });
  return list;
}
const xz = ([x, z]: P2) => ({ x, z });

/** Lay out the town (once per page) and the stair openings in its ground; also used by the offline audits. */
export function initLayout() {
  lay = layoutTown();
  return { lay, holes: holes() };
}

export async function buildWorld(scene: THREE.Scene, progress: Progress = noProgress,
  options: { packs?: ReturnType<typeof preloadWorld>; compile?: (streets: Streets) => void } = {}) {
  const { packs, compile } = options;
  await progress('Surveying the Lombard walls', 0.02);
  const { holes: hl } = initLayout();
  const items = makeChunks(lay, hl);
  await progress('Pacing out the lanes', 0.08);
  // Collision of the whole town at once: cheap proxies only.
  const bc = new Builder();
  bc.mode = 'collide';
  const streets = await packs?.take('streets');
  if (streets) {
    const { positions, seeds } = streets;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    bc.colliders.push(geometry);
    // Continue the generators at exactly the same point as a live build.
    reseedTown(seeds[0]); reseedKit(seeds[1]); reseedShapes(seeds[2]);
    compiled.streets = true;
  } else {
    let n = 0;
    for (const it of items.values()) {
      buildChunk(bc, it);
      if (++n % 400 === 0) await progress('Pacing out the lanes', 0.08 + 0.1 * (n / items.size));
    }
    groundCollider(bc, items, hl);
    if (compile) compile({ positions: mergeGeometries(bc.colliders,false)!.attributes.position.array as Float32Array,
      seeds:[townSeed(),kitSeed(),shapesSeed()] });
  }

  // Landmarks, built in full in their own frames.
  const b = new Builder();
  b.bakedCells = await packs?.take('surfaces');
  if (b.bakedCells) compiled.surfaces = true;
  await buildLandmarks(scene, b, progress, { reliefs: !compile });
  buildRivers(scene, bc);
  await progress('The scrub grows dark', 0.78);
  buildForest(scene, bc, {
    inside: (x, z) => insideness(x, z) > 0.35,
    keepOut,
    reserve:(x,z,r)=>westClearance(x,z,r)||shelterClearance(x,z,r),
    // Coppice skirts the old walnut. The approach, lamp and west door stay open.
    grove: [[-11,-7],[-13,-3],[-9,-12],[-5,-15],[-4,-18],[1,-17],[9,-17],[12,-14],
      [13,-7],[9,-2],[6,1],[3,4],[-6,5],[-11,7],[16,2],[11,6],[17,-8],[-15,-12]]
      .map(([x,z])=>({x:SITES.nux.x+x,z:SITES.nux.z+z}))
      .concat([[-6,-2],[-9,2],[-3,-6],[1,-5],[6,-4],[5,1],[8,4],[2,6],[5,9],[-8,8],[0,11],[-6.7,5.2],[-1.5,8.6],[-10.5,5.7],[-11,11],[-4,13],[-8.5,14.7],[-2,15],[5.7,5.9],[8,-2]]
        .map(([x,z])=>({x:OX_SITE.x+x,z:OX_SITE.z+z}))),
    // A new generation of trees is taking root against the old houses.
    verge:westVerge,
    saplings:westSites.flatMap(p=>{
      if(p.inhabited)return [];
      const c=Math.cos(p.ry),s=Math.sin(p.ry);
      const at=(u:number,v:number)=>({x:p.x+s*v+c*u,z:p.z+c*v-s*u});
      const trees=[at((rand01(p.seed)-.5)*p.w,-p.d*.5-1.25)];
      if(p.seed%5!==0)trees.push(at((p.seed%2?-1:1)*(p.w*.5+1),p.d*(.39-rand01(p.seed*.69)*.46)));
      if(p.seed%3===0)trees.push(at(p.w*(p.seed%2?.39:-.39),p.d*.5+.97));
      return trees;
    }),
    groundKeepOut: (x,z) => {
      const rv=nearby(x,z).water ? riverAt(x,z,45) : null;
      return !!(rv && (rv.d < rv.w/2+1 || (rv.river.name === 'Calor' && fastTerrain(x,z)<rv.level+.08))) || keepOut(x,z,true) || westUnderstory(x,z) || shelterClearance(x,z,.25);
    },
    density: woodDensity,
    bounds: BOUNDS,
    cover: (x, z) => Math.abs(x - 50) < 760 && Math.abs(z + 80) < 480,
    // Fruit and nut trees in the town's gardens, orchards and yards (plotfill.ts).
    extra: [
      ...lay.plots.flatMap((p) => PLANNED.has(p.kind) ? planPlot(p).trees : []),
      ...westSites.flatMap(p=>{
        if(!p.lots)return [];
        const c=Math.cos(p.ry),s=Math.sin(p.ry);
        return courtPlan(p.w,p.d,p.lots,p.seed,!!p.inhabited)
          .filter(q=>q.tree)
          .map(q=>{
            const [u,v]=q.tree!;
            return {x:p.x+c*u+s*v,z:p.z-s*u+c*v,s:.74+(q.key%6)*.044};
          });
      }),
    ],
  });
  buildPonteFratto(scene, b);
  repairGround(b, 'landmarks');
  for(const [id,u,y,v] of cellaruloFinds){
    const [x,z]=atCellarulo(u,v);
    markReadableWorld(id,x,y,z);
  }
  await progress('Old stones in new walls', 0.79);
  await buildSpolia(scene, b, [b, bc], lay);
  townProps(scene);
  await progress('The fog gathers', 0.8);
  const { collider: landCol, cells } = b.build(scene);
  // One collider: the landmarks and the whole town's proxies.
  const colGeos = [landCol.geometry, ...bc.colliders];
  const collider = new THREE.Mesh(mergeGeometries(colGeos.filter((g) => g.attributes.position.count > 0), false)!);
  const lamps = b.lamps;
  stream = new FabricStream(scene, items, cells, lamps, hl);
  return { collider, cells, lamps, flames: b.flames, props: b.props, townTex: townTexture(lay), stream };
}

/**
 * The landmarks (built in full in their own frames), the bridges and the
 * readables of the explorable houses. Needs layoutTown() to have run (buildWorld
 * does it); exported for the offline geometry audits (tools/audit-holes.ts).
 */
export async function buildLandmarks(scene: THREE.Scene, b: Builder, progress: Progress = noProgress, opts: { reliefs?: boolean } = {}) {
  const S = SITES;
  const at = async (label: string, frac: number, s: SiteDef, fn: (g: THREE.Group) => void) => {
    await progress(label, frac);
    setSite(s);
    const g = siteGroup(scene, s);
    siteGroups[s.id] = g;
    try { fn(g); } finally { setSite(null); }
  };
  await at("At the dukes' curtis", 0.2, S.curtis, (g) => buildPalace(b, g as unknown as THREE.Scene));
  await at('In the bishop\'s church', 0.26, S.episcopium, (g) => { church(b,true); markReadable('calix', -17.0, 1.1, -62.4); buildLibrary(b, g as unknown as THREE.Scene, true); });
  await at('Among the Roman galleries of the Santi Quaranta', 0.32, S.quadraginta, () => quadragintaRuins(b));
  await at('Beneath the houses of Triggio', 0.36, S.triggioBurials, () => buildTriggioBurials(b));
  await at('Burials by Sanctus Petrus', 0.365, PACCA_SITE, () => buildPaccaBurials(b));
  await at('At Sanctus Modestus in Triggio', 0.37, S.sanctusModestus, () => buildSanModesto(b));
  await at('In the old baths', 0.4, S.thermae, (g) => { buildBaths(b, g as unknown as THREE.Scene); bathFind(b, g); });
  await at('Among the vaults of Via Bagni', 0.405, S.bagni, () => viaBagni(b));
  await at('At the burial court opposite the baths', 0.41, S.casaCampi, () => casaCampi(b));
  await at('At the nuns of St Peter', 0.45, S.sanctusPetrus, () => { church(b); nunnery(b); });
  await at('Under the Arch of Trajan', 0.5, S.arcusTraiani, () => M.arcusTraiani(b));
  if (opts.reliefs !== false) await addTrajanReliefs(siteGroups.arcusTraiani);
  await at('At the forum', 0.52, S.arcusSacramenti, () => M.arcusSacramenti(b));
  buildForum(b);
  await at('At the forum', 0.53, { ...S.forum, x: S.forum.x - 9, z: S.forum.z - 7, lx: 21, lz: 6 }, () => temple(b));
  await at('At the forum', 0.54, S.forum, () => { M.forumMarket(b); forumFind(b); });
  await at('In the theatre', 0.56, S.theatrum, () => M.theatrum(b));
  await at('Among the stones of the amphitheatre', 0.6, S.amphitheatrum, () => { M.amphitheatrum(b); arenaGraves(b); });
  await at('On the Via Traiana', .605, S.pontesNicola, () => ponticello(b));
  await at('At the old gate', .61, S.portaPagana, () => pagana(b));
  await at('Near the Calore', .62, S.sanctusMarcianus, () => marciano(b));
  await at('Under the Torre della Catena', 0.63, S.turrisCatenae, () => M.turrisCatenae(b));
  await at('At S. Ilario', 0.65, S.sanctusHilarius, () => M.sanctusHilarius(b));
  await at('Among the ruins of the Iseum', 0.67, S.iseum, () => { M.iseum(b); iseumFind(b); });
  await at('By the old horse', 0.675, S.caballus, () => M.adCaballum(b));
  await at('Among the Lombard graves', 0.69, S.necropolis, () => M.necropolis(b));
  await at('By the old walnut', 0.7, S.nux, () => M.nux(b));
  await at('Beneath the oaks', 0.705, OX_SITE, () => oxShelter(b));
  await at('At the mill', 0.71, S.molendinum, (g) => M.molendinum(b,g));
  await at("In the dukes' orchard", 0.72, S.hortusSophiae, () => M.cisterna(b));
  await at('At the water-castle', 0.73, S.castellumAquae, () => M.castellumAquae(b));
  await progress('Over the rivers', 0.74);
  ponsLeprosus(b);
  ponsOnuphrii(b);
  // Readables in the houses one can enter.
  for (const l of lay.lots) if (l.explore) {
    const a = interiorAnchors({ c: l.c.map((p) => [p.x, p.y] as P2), front: { a: [l.front!.a.x, l.front!.a.y], b: [l.front!.b.x, l.front!.b.y], out: [l.front!.out.x, l.front!.out.y] }, h: l.h, street: 2, seed: 1000 + l.id * 7919, explore: l.explore });
    markReadable(explorableLore(l.explore!.id), ...a.read, a.prayerRoom?.datum);
    for (const find of a.prayerRoom?.finds ?? []) {
      const [x,z] = a.prayerRoom!.at(find.u,find.w);
      markReadable(find.id,x,find.y,z,a.prayerRoom!.datum);
    }
  }
  await progress('Water in the valleys', 0.76);
}

// ---------------------------------------------------------------- ground collision
/** Walkable ground for the whole world: 4 m cells near the town, 8 m beyond; fine cells round the stair holes. */
export function groundCollider(b: Builder, items: Map<number, ChunkItems>, hl: Hole[]) {
  const pos: number[] = [];
  const gv = new THREE.Vector3();
  const Y = (x: number, z: number) => { field0(x, z, gv); return gv.y + fastTerrain(x, z); };

  for (const it of items.values()) {
    const x0 = it.i * CHUNK, z0 = it.j * CHUNK;
    const near = Math.abs(x0 + 16 - 60) < 900 && Math.abs(z0 + 16 + 90) < 560;
    const cut = it.holes.length > 0;
    const triangles = cut ? [] : pos;
    // A 4 m triangle spans almost the entire gateway. Sample its paved
    // threshold and approaches at one-metre intervals.
    const gate = SITES.arcusSacramenti;
    const byGate = Math.max(Math.abs(x0+16-gate.x), Math.abs(z0+16-gate.z)) < 30;
    const st = it.holes.length ? 0.5 : byGate ? 1 : near ? 4 : 8;
    const n = Math.round(CHUNK / st);
    const H: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H.push(Y(x0 + i * st, z0 + j * st));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + i * st, z = z0 + j * st;
      const a = H[j * (n + 1) + i], c = H[j * (n + 1) + i + 1], d = H[(j + 1) * (n + 1) + i], e = H[(j + 1) * (n + 1) + i + 1];
      triangles.push(x, a, z, x, d, z + st, x + st, c, z, x + st, c, z, x, d, z + st, x + st, e, z + st);
    }
    if (cut) {
      const patch = new THREE.BufferGeometry();
      patch.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
      cutGround(patch, it.holes);
      for (const value of patch.attributes.position.array) pos.push(value);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  b.collideWorld(g);
}
import { field } from './displace';
const field0 = (x: number, z: number, out: THREE.Vector3) => field(x, 0, z, 'ground', out);

// ---------------------------------------------------------------- the wood and the clearings
/** Where trees grow: thick along the rivers and on the bluffs, thin in the fields, none on the roads. */
function woodDensity(x: number, z: number) {
  const rv = riverAt(x, z, 90);
  let d = 0.08;
  if (rv) {
    if (rv.d < rv.w / 2 + 1.5) return 0;
    d = Math.max(d, 0.85 * Math.exp(-(((rv.d - rv.w / 2 - 6) / 30) ** 2)));
  }
  // Slopes: the bluffs under the town are scrub and wood.
  const sl = Math.hypot(fastTerrain(x + 3, z) - fastTerrain(x - 3, z), fastTerrain(x, z + 3) - fastTerrain(x, z - 3)) / 6;
  d = Math.max(d, Math.min(0.75, (sl - 0.08) * 3.5));
  // Far from the town the woods close in.
  const far = Math.hypot((x - 60) / 900, (z + 60) / 560);
  d = Math.max(d, Math.min(0.8, (far - 0.85) * 2.2));
  // Fields and gardens round the walls are kept open.
  const ins = insideness(x, z);
  if (ins > 0.05) d *= 0.2;
  return Math.max(0, Math.min(0.9, d * (0.65 + 0.7 * rand01(Math.floor(x / 23) * 31 + Math.floor(z / 23)))));
}
function distToPolyline(x: number, z: number, pts: P2[]) {
  let best = Infinity;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], c = pts[k + 1], dx = c[0] - a[0], dz = c[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
}
// Cache nearby obstacles, not the answer for the whole cell. Each grass
// root still gets the exact distance checks at its own final coordinates.
const clearances = new Map<number, ReturnType<typeof obstacles>>();
function obstacles(i:number,j:number) {
  const x=i*16+8, z=j*16+8;
  const roads=ROADS.filter(r=>distToPolyline(x,z,r.pts)<r.w*.5+3.5+12);
  const sites=Object.values(SITES).map(s=>({
    x:s.x,z:s.z,r:s.flat ? s.flat[1]+4 : s.clear ? s.clear+6 : 14
  })).filter(s=>Math.hypot(x-s.x,z-s.z)<s.r+12);
  const towers=REGISTERED_WALL_TOWERS.filter(t=>t.visit && Math.hypot(x-t.visit[0],z-t.visit[1])<21);
  return {roads,sites,towers,water:!!riverAt(x,z,57)};
}
function nearby(x:number,z:number){
  const i=Math.floor(x/16), j=Math.floor(z/16), key=i*4096+j;
  let result=clearances.get(key);
  if(!result)clearances.set(key,result=obstacles(i,j));
  return result;
}
function keepOut(x: number, z: number, low = false) {
  if (inModesto(x,z,low ? 1 : 4)) return true;
  for (const f of FARMS) if ((x-f.x)**2 + (z-f.z)**2 < 16*16) return true;
  // No trees against the outer face of the curtain (a defended wall keeps its foot clear),
  // nor on the view from a registered tower's visiting point.
  if (insideness(x, z) > 0.1) return true;
  const local=nearby(x,z);
  for (const t of local.towers) if (t.visit && Math.hypot(x - t.visit[0], z - t.visit[1]) < 9) return true;
  for (const r of local.roads) if (distToPolyline(x, z, r.pts) < r.w / 2 + (low ? 1.15 : 3.5)) return true;
  for (const s of local.sites) if (Math.hypot(x - s.x, z - s.z) < s.r) return true;
  // The Ponte Leproso, its ramps and the meadow on the town bank upstream of it (the view from the road).
  {
    const [s, w] = PONS.axis(x, z);
    if (s > PONS.rampNE - 8 && s < PONS.rampSW + 8 && Math.abs(w) < 13) return true;
    if (s > -20 && s < PONS.s1 + 10 && w > 0 && w < 40) return true;
  }
  if (distToPolyline(x, z, [[-73, -326], [-100, -424]]) < 9) return true;
  // The aqueduct's last arches outside Porta Summa.
  if (distToPolyline(x, z, [[630.3, 164.6], [662, 182]]) < 7) return true;
  return false;
}

// ---------------------------------------------------------------- props in lanes and gardens
function townProps(scene: THREE.Scene) {
  const P = (id: PropId, x: number, z: number, ry: number, s: number) => placeProp(scene, id, x, 0, z, ry, s);
  let k = 0;
  // Carts parked along the house fronts (planned with the rest of the street
  // things in arch/dress.ts, which also gives them collision): the scanned cart.
  const cartLen = propsLoaded('medieval_cart') ? Math.max(propSize('medieval_cart').x, propSize('medieval_cart').z) : 0;
  const plans = new Map<number, ReturnType<typeof planFront>>();
  for (const l of lay.lots) {
    if (!l.front || l.explore) continue;
    const seed = 1000 + l.id * 7919;
    const h = lotForm(l.c.map((p) => [p.x, p.y] as P2), true, seed).h ?? l.h;
    const fp = planFront(l.front, l.street ?? 2, h, seed);
    plans.set(l.id, fp);
    if (!cartLen) continue;
    const f = l.front, e = f.b.clone().sub(f.a).normalize();
    for (const it of fp.items) if (it.kind === 'cart') {
      const c = f.a.clone().addScaledVector(e, it.u + it.len / 2).addScaledVector(f.out, it.depth / 2 + 0.05);
      const flip = rand01(l.id * 2.3) < 0.5 ? 0 : Math.PI;
      P('medieval_cart', c.x, c.y, Math.atan2(-e.y, e.x) + flip, 2.1 / cartLen);
    }
  }
  for (const l of lay.lots) {
    if (!l.front || (k++ % 2) !== 0) continue;
    // The prayer house dresses its own frontage. Count the lot first so
    // removing its barrel doesn't reroll the rest of the town.
    if (l.explore?.kind === 'synagoga') continue;
    const f = l.front, t = rand01(l.id * 1.7);
    // Not where the house already has its stair, woodpile, bench or cart (arch/dress.ts).
    { const fp = plans.get(l.id); if (fp && (fp.stair || fp.items.length)) continue; }
    const x = f.a.x + (f.b.x - f.a.x) * t + f.out.x * 0.45, z = f.a.y + (f.b.y - f.a.y) * t + f.out.y * 0.45;
    const u = rand01(l.id * 3.1);
    if (u < 0.22) P('wine_barrel_01', x, z, u * 20, 0.85);
    else if (u < 0.4) P(u < 0.3 ? 'planter_pot_clay' : 'ceramic_pot', x, z, u * 9, 1.5);
    else if (u < 0.52) P('wicker_basket_02', x, z, u * 7, 1);
    else if (u < 0.6) P('wooden_bucket_01', x, z, u * 5, 1);
    else if (u < 0.7) P('wine_barrel_01', x, z, u * 17, 0.8);
    else if (u < 0.8) P('street_rat', x, z, u * 11, 1);
    else P(u < 0.9 ? 'weed_plant_02' : 'nettle_plant', x, z, u * 13, 3);
  }
  for (const p of lay.plots) {
    if (PLANNED.has(p.kind)) {
      // The open cells' crops, tools, vessels and weeds (plotfill.ts).
      for (const q of planPlot(p).props) if (propsLoaded(q.id as PropId)) P(q.id as PropId, q.x, q.z, q.ry, q.s);
      continue;
    }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const n = Math.min(40, Math.round(((x1 - x0) * (z1 - z0)) / (p.kind === 'pratum' ? 18 : p.kind === 'cortis' ? 7 : 30)));
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * rand01(p.seed % 9973 + i * 1.31), z = z0 + (z1 - z0) * rand01(p.seed % 7919 + i * 2.17);
      if (!inPoly(x, z, p.pts)) continue;
      const u = rand01(i * 5.3 + p.seed % 101);
      if (p.kind === 'hortulus') continue;
      const id: PropId = p.kind === 'cortis' ? (['wine_barrel_01', 'wicker_basket_02', 'wooden_bucket_01', 'planter_pot_clay', 'ceramic_pot', 'weed_plant_02'] as PropId[])[Math.floor(u * 6)] : p.kind === 'orto' ? (u < 0.5 ? 'weed_plant_02' : 'grass_medium_02') : p.kind === 'ruina' ? (u < 0.4 ? 'nettle_plant' : u < 0.7 ? 'rock_moss_set_02' : 'fern_02') : (u < 0.5 ? 'grass_medium_02' : u < 0.8 ? 'weed_plant_02' : 'shrub_02');
      if (p.kind === 'cortis') { P(id, x, z, u * 30, id === 'weed_plant_02' ? 3 : id === 'ceramic_pot' ? 1.5 : 1); continue; }
      P(id, x, z, u * 30, id === 'rock_moss_set_02' ? 0.6 : id === 'shrub_02' ? 0.7 : id.startsWith('grass') ? 0.9 : 3.2);
    }
  }
  commitProps(scene);
}

// ---------------------------------------------------------------- the town texture
/** RGBA over the whole world at 1 m: R Roman paving (main), G stone coverage, B gutter, A terrain height. */
export const TOWN_TEX = { x0: BOUNDS.x0, z0: BOUNDS.z0, w: Math.ceil(BOUNDS.x1 - BOUNDS.x0), h: Math.ceil(BOUNDS.z1 - BOUNDS.z0), hMin: -10, hMax: 110 };
export function townTexture(L: Layout): THREE.DataTexture {
  const T = TOWN_TEX, data = new Uint8Array(T.w * T.h * 4);
  const r = L.r;
  for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) {
    const x = T.x0 + i + 0.5, z = T.z0 + j + 0.5, o = (j * T.w + i) * 4;
    data[o + 3] = Math.round(THREE.MathUtils.clamp((fastTerrain(x, z) - T.hMin) / (T.hMax - T.hMin), 0, 1) * 255);
    const k = r.idx(x, z);
    if (k < 0 || r.grid[k] === 4) {
      data[o+2] = 193;
      continue;
    }
    if (r.grid[k]===STREET && !r.trod[k]) data[o+2] = 148;
    data[o] = r.main[k];
    // (yards walled off the street keep its trodden earth)
    data[o + 1] = r.grid[k] === STREET ? (r.trod[k] ? 255 : 40) : r.trod[k] ? 200 : 0;
  }
  // Sward (B, off the street): the turf of the open ground (plotfill.ts kinds).
  const SWARD: Partial<Record<string, number>> = { pratum: 230, pomarium: 210, area: 190, vinea: 150, coemeterium: 200, ruina: 140, casalinum: 90, stabulum: 60, calcaria: 70, orto: 40 };
  for (const p of L.plots) {
    const v = SWARD[p.kind];
    if (!v) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let z = Math.floor(z0); z <= z1; z++) for (let x = Math.floor(x0); x <= x1; x++) {
      const px = x + 0.5, pz = z + 0.5;
      if (!inPoly(px, pz, p.pts)) continue;
      // not on the trodden ways through the open ground
      const k = r.idx(px, pz);
      if (k >= 0 && (r.trod[k] || r.grid[k]===HOUSE || r.grid[k]===RESERVED)) continue;
      const i = Math.floor(px - T.x0), j = Math.floor(pz - T.z0);
      if (i < 0 || j < 0 || i >= T.w || j >= T.h) continue;
      data[(j * T.w + i) * 4 + 2] = v;
    }
  }
  westWear(data,T);
  // Mark whole Roman road beds. Missing paving exposes soil through the
  // coverage channel (G). Never switch individual metres to alley cobbles.
  for (const rd of ROADS) {
    const paved = rd.name === 'Via Appia' || rd.name === 'Via Traiana';
    for (let k = 0; k < rd.pts.length - 1; k++) {
      const a = rd.pts[k], c = rd.pts[k + 1], L2 = Math.hypot(c[0] - a[0], c[1] - a[1]);
      for (let s = 0; s <= L2; s += 0.5) {
        const px = a[0] + ((c[0] - a[0]) * s) / L2, pz = a[1] + ((c[1] - a[1]) * s) / L2;
        // The Via Latina takes the deck here. Its old painted line on
        // the ground went down the muddy bank and beneath the vaults.
        if (rd.name === 'Via Latina' && pz < -329 && pz > -421) continue;
        // Not on the ground under the Ponte Leproso: the road is up on the bridge there.
        { const [ps, pw] = PONS.axis(px, pz); if (ps > PONS.rampNE + 1 && ps < PONS.rampSW - 1 && Math.abs(pw) < 4) continue; }
        for (let dz = -rd.w / 2; dz <= rd.w / 2; dz += 0.7) for (let dx = -rd.w / 2; dx <= rd.w / 2; dx += 0.7) {
          if (dx * dx + dz * dz > (rd.w / 2) ** 2) continue;
          const i = Math.floor(px + dx - T.x0), j = Math.floor(pz + dz - T.z0);
          if (i < 0 || j < 0 || i >= T.w || j >= T.h) continue;
          const o = (j * T.w + i) * 4;
          data[o + 1] = 255; data[o + 2] = 0;
          if (paved) {
            data[o] = 255;
            // Worn stretches on the outer roads, continuous across raster cells.
            const wear = Math.sin(i * .27 + j * .12) + Math.sin(j * .35 - i * .17);
            data[o + 1] = Math.round(255 - 190 * THREE.MathUtils.smoothstep(wear, .46, 1.4));
          }
        }
      }
    }
  }
  // A foot-worn track from each door to the road. Fade at the edges.
  for (const f of FARMS) for (let v=2; v<15; v+=.4) {
    const [x,z]=f.point(.37*Math.sin(v*.42),v);
    const i=Math.floor(x-T.x0), j=Math.floor(z-T.z0);
    for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++) {
      const o=((j+dz)*T.w+i+dx)*4;
      const wear=Math.max(0,1-Math.hypot(T.x0+i+dx+.5-x,T.z0+j+dz+.5-z)/1.43);
      data[o+1]=Math.max(data[o+1],Math.round(245*wear));
      data[o+2]=Math.min(data[o+2],Math.round(193*(1-wear)));
    }
  }
  // Open ground on the traced plan also includes dedicated landmark
  // footprints. Suppress turf under their floors, including outside the walls.
  const clear = (site: Parameters<typeof siteToWorld>[0], u:number, v:number, w:number, h:number) => {
    for(let x=u-w/2;x<=u+w/2;x+=.5) for(let z=v-h/2;z<=v+h/2;z+=.5) {
      const [px,pz]=siteToWorld(site,x,z);
      const i=Math.floor(px-T.x0), j=Math.floor(pz-T.z0);
      if(i>=0 && j>=0 && i<T.w && j<T.h) data[(j*T.w+i)*4+2]=0;
    }
  };
  // The living grass layer is independent of the parcel's tufts. Keep
  // it clear of repaired rooms on former garden ground, including the
  // strip below the overhanging tiles outside each entrance.
  for (const plot of L.plots) {
    if (!plot.frontage && !ranges.some(([seed]) => plot.seed === seed)) continue;
    const block=innerCourt(plot.frontage,plot.seed);
    if(block){
      for(const q of courtPlan(block.w,block.d,block.lots!,block.seed,!!block.repairs,block.repairs)){
        if(q.home) clear({x:block.x,z:block.z,rot:block.ry},(q.x+q.rib)/2,(q.roomDepth-q.depth)/2+.28,q.rib-q.x+.9,q.roomDepth+1.52);
      }
    }
    for (const room of planPlot(plot).shells) {
      if (room.use) clear({x: room.x, z: room.z, rot: room.ry}, 0, .28, room.w + 1, room.d + 1.64);
    }
  }
  const yard = { x: cellarulo.x, z: cellarulo.z, rot: cellarulo.ry };
  clear(yard,-12.8,13.6,5.9,6.2); // salvaged roof and brazier
  clear(yard,-8.5,16.8,2.7,2.7);
  clear(yard,-5.6,-3.8,4,2.9);
  clear(yard,8,13,4.7,4.8); // kiln and flues
  for(const church of [SITES.episcopium,SITES.sanctusPetrus]) clear(church,-15,-47,32,42);
  clear(SITES.hortusSophiae,0,0,12,14);
  clear(SITES.sanctusPetrus,-36,-49,31,34);
  clear(SITES.forum,0,0,26,24);
  clear(SITES.curtis,40,-23,40,44);
  clear(SITES.arcusTraiani,0,0,14,18);
  // Continue the actual street earth up onto the exposed approach.
  // Clear procedural paving under the individual stones and taper it
  // back into the town lane beyond the last scattered slabs.
  const gate=SITES.arcusSacramenti;
  const c=Math.cos(gate.rot),s=Math.sin(gate.rot);
  for(let j=-4;j<26;j++)for(let i=-24;i<11;i++){
    const col=Math.floor(gate.x-T.x0)+i,row=Math.floor(gate.z-T.z0)+j;
    const x=T.x0+col+.5-gate.x,z=T.z0+row+.5-gate.z;
    const u=x*c-z*s,v=x*s+z*c;
    if(v<0 || v>24)continue;
    const edge=Math.abs(u-.51*Math.sin(v*.71))+.31*Math.cos(1.3*v+u);
    const fade=THREE.MathUtils.smoothstep(Math.max(edge-7,v-20),0,3);
    const k=4*(row*T.w+col);
    data[k+1]=Math.round(data[k+1]*fade);
    data[k+2]=Math.round(data[k+2]*THREE.MathUtils.smoothstep(edge,2.6,6.8));
  }
  clear({x:-79,z:-82,rot:Math.atan2(3,1)},19,12,67,18);
  clear(SITES.caballus,4,2,24,10);
  clear(OX_SITE,0,.18,6.3,5.4);
  clear(SITES.nux,4,-9,11.6,6.35);
  // Two treads in the wet grass meet below the chapel. Follow the
  // contour uphill, leaving the planting against the wall.
  for (const [x0,z0,x1,z1] of [[-9,1,-5,-2],[-5,-2,-2.5,-3.8],[-2.5,-3.8,-2.4,-8],
    [-2.4,-8,-1.5,-9],[-1.5,-9,0,-9],[-5,-2,-1,.9]]) {
    for(let t=0;t<=1;t+=.06) {
      const x=SITES.nux.x+x0+(x1-x0)*t, z=SITES.nux.z+z0+(z1-z0)*t;
      for(let i=Math.floor(x)-1;i<=x+1;i++)for(let j=Math.floor(z)-1;j<=z+1;j++){
        const o=((j-T.z0)*T.w+i-T.x0)*4;
        const wear=Math.max(0,1-Math.hypot(i+.5-x,j+.5-z)/1.38);
        data[o+1]=Math.max(data[o+1],Math.round(84*wear));
        data[o+2]=Math.min(data[o+2],Math.round(212*(1-wear)));
      }
    }
  }
  clear(SITES.sanctusMarcianus,0,1,7.6,12.4); // include the portico and its step
  clear(SITES.pontesNicola,0,0,35,7.2);
  clear(SITES.sanctusHilarius,0,0,20,11);
  clear(SITES.molendinum,0,0,10,10);
  clear(SITES.sanctusModestus,4,10,30,33);
  clear(SITES.quadraginta,8,0,174,6);
  clear(SITES.quadraginta,0,-10,62,20);
  clear(SITES.quadraginta,39,-4.8,18,4);
  clear(SITES.quadraginta,8,-10,5,17);
  clear(SITES.quadraginta,26,-7,5,12);
  clear({x:-160.5,z:-290.9,rot:-.76},0,0,20,13);
  clear(SITES.bagni,-154,-263,8,7);
  clear(SITES.bagni,-134,-259,11,8);
  clear(SITES.bagni,-143,-260,10,7);
  clear(SITES.thermae,-25,26,38,38);
  // A travelled lane is generally compacted earth. Keep B low there so
  // walking still suppresses turf. G now measures surviving stone, with
  // occasional coherent patches of small repairs rather than random cells.
  // R protects the mapped Roman beds, including their existing losses.
  for (let o = 0; o < data.length; o += 4) {
    if (!data[o+1] || data[o]) continue;
    const k = o / 4, x = T.x0 + k % T.w + .5, z = T.z0 + Math.floor(k / T.w) + .5;
    const patch = Math.sin(.33*x+.17*z) + .79*Math.cos(.47*z-.23*x)
      + .47*Math.sin(.74*x+.61*z) + .28*Math.cos(1.21*z-.96*x);
    data[o+1] = Math.round(data[o+1] * THREE.MathUtils.smoothstep(patch, .54, 1.84));
  }
  const tex = new THREE.DataTexture(data, T.w, T.h, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------- where am I
export function regionName(p: THREE.Vector3): string {
  const ly = p.y - fastTerrain(p.x, p.z);
  const near = (s: SiteDef, r: number) => Math.hypot(p.x - s.x, p.z - s.z) < r;
  const S = SITES;
  if (ly < -2.4 && near(S.hortusSophiae, 30)) return 'Cisterna';
  if (ly < -1.0 && near(S.triggioBurials, 16)) return 'Sepulcra Langobardorum';
  if (ly < -1.0 && near(PACCA_SITE, 12)) return 'Sepulcra Sancti Petri';
  if (Math.hypot(p.x-OX_SITE.x,p.z-OX_SITE.z)<6) return OX_SITE.name;
  if (p.x>S.nux.x && p.x<S.nux.x+9 && Math.abs(p.z-S.nux.z+9)<2.55) return 'Sancta Maria de Voto';
  if (Math.hypot(p.x+161,p.z+290)<12 || Math.hypot(p.x+155,p.z+262)<12 ||
      Math.hypot(p.x+134,p.z+259)<6 || Math.hypot(p.x+143,p.z+260)<5.7) return S.bagni.name;
  if (near(PACCA_SITE, 8)) return 'Ad Sepulcra Sancti Petri';
  if (Math.hypot(p.x-PETRUS.x,p.z-PETRUS.z)<14) return 'Sanctus Petrus ad Forum';
  if (inModesto(p.x,p.z,2)) return 'Sanctus Modestus';
  for (const g of GATES) if (Math.hypot(p.x - g.at[0], p.z - g.at[1]) < 8) return g.name;
  const named: [SiteDef, number][] = [[S.iseum, 13], [S.caballus, 15], [S.curtis, 26], [S.episcopium, 30], [S.forum, 18], [S.theatrum, 50], [S.thermae, 28], [S.amphitheatrum, 55], [S.quadraginta, 48],
    [S.turrisCatenae, 14], [S.sanctusHilarius, 16], [S.sanctusPetrus, 32], [S.necropolis, 28], [S.nux, 14], [S.molendinum, 14], [S.hortusSophiae, 16], [S.castellumAquae, 26], [S.pontesLeprosus, 50], [S.pontesOnuphrii, 45]];
  for (const [s, r] of named) if (near(s, r)) return s.name;
  if(Math.hypot(p.x-cellarulo.x,p.z-cellarulo.z)<42)return cellarulo.name;
  if (inPons(p.x, p.z)) return PONS_FRATTO.name;
  if (inPoly(p.x,p.z,forumBounds)) return S.forum.name;
  for (const d of DISTRICTS) if (d.poly && inPoly(p.x, p.z, d.poly)) return d.name;
  const rv = riverAt(p.x, p.z, 40);
  if (rv && rv.d < rv.w / 2 + 25) return rv.river.name === 'Calor' ? 'Ripa Caloris' : rv.river.name === 'San Nicola' ? 'San Nicola' : 'Ripa Sabbati';
  if (insideWalls(p.x, p.z)) return 'Beneventum';
  return 'Extra Muros';
}
void density; void toLocalXZ; void terrain; void rotZTo; void CIVITAS_NOVA;
