import { distantHip, fitsGable } from '../arch/hips';
import { buildCellarulo } from './cellarulo-build';
import { cellarulo } from './cellarulo-plan';
import {innerCourt} from './frontages';
import {courtPlan} from './triggio';
import { passages, pontile, byCourt, windlass } from './trescene';
import { westSites } from './west';
import { westBuilding } from './west-build';
import type { WestSite } from './west-plan';
import { registerWalk, walkCuts, wallWalk, watchRoom, type Walk, type Gallery } from './wall-walk';
import { cutGround, repairGround } from './ground-cut';
import { removeCollapsedFaces } from './face-cleanup';
import { gardenBeds } from '../arch/garden';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, rng, DETAIL, type Lamp } from '../builder';
import { MAT, SMALL, townUV, type MatName } from '../materials';
import type { FireSource } from '../fire';
import { buildHouse, buildBridge, reseedTown, type BridgeSpec, type Lot } from '../town';
import { rufinaHouse, distantRufina, distantOpening } from './rufina';
import { dressGate, gateSkin, gateSize } from '../arch/city-gate';
import { curtainRepairs } from '../arch/patina';
import { Acc, reseedKit, withStream } from '../arch/kit';
import { planFront, frontColliders, sideLine } from '../arch/dress';
import { reseedShapes, arcadeGeo, wellHead } from '../shapes';
import { fastTerrain, GROUND_STEP } from '../displace';
import { torch, brazier } from '../lights';
import { WALL700, BOUNDS, insideness, GEO_TOWERS, type P2 } from './geo';
import { GATES, SITES, siteToWorld } from './sites';
import { REGISTERED_WALL_TOWERS } from './tower-sites';
import { panaroRelief } from './panaro';
import type { Layout } from './layout';
import { planPlot, PLANNED, type PlotInput } from './plotfill';
import { buildPlan } from './plotbuild';
import { buildInterior, interiorCollider } from './interiors';
import { sortByCluster } from '../clusters';

// The streamed fabric of the town: houses, lanes' bridges, garden plots,
// the curtain wall with its towers and gates, and the ground itself, cut
// into CHUNK-metre squares. Each chunk is built from plain data, so it can be
// built in a worker (render geometry) or on the main thread (collision only)
// with identical results: every piece reseeds the random streams from its own
// seed before it is built.

export const CHUNK = 32;
const V = (x: number, z: number) => new THREE.Vector2(x, z);

export interface LotData { party?: boolean[]; c: P2[]; front?: { a: P2; b: P2; out: P2 }; h: number; street: number; seed: number; explore?: { id: string; kind: string };
  /** A tower house (taller, few openings, low hipped roof) or a roofless ruin; see lotForm(). */
  form?: 'tower' | 'ruin';
  /** Walls other than the front that stand on a lane (edge index, width of the lane): they get windows, doors and things against them. */
  side?: [number, number][] }

/**
 * The walls of a lot (other than its front) that stand on a lane: sampled
 * a metre out from three points along each, with the lane's width there.
 */
function streetSides(lay: Layout, c: THREE.Vector2[], front: boolean): [number, number][] | undefined {
  const r = lay.r, out: [number, number][] = [];
  let cx = 0, cz = 0;
  for (const p of c) { cx += p.x / c.length; cz += p.y / c.length; }
  for (let k = front ? 1 : 0; k < c.length; k++) {
    const a = c[k], b = c[(k + 1) % c.length], L = a.distanceTo(b);
    if (L < 2.4) continue;
    const ex = (b.x - a.x) / L, ez = (b.y - a.y) / L;
    let ox = -ez, oz = ex;
    if (ox * ((a.x + b.x) / 2 - cx) + oz * ((a.y + b.y) / 2 - cz) < 0) { ox = -ox; oz = -oz; }
    let hits = 0, w = 99;
    for (const t of [0.2, 0.5, 0.8]) {
      const px = a.x + (b.x - a.x) * t, pz = a.y + (b.y - a.y) * t;
      if (r.at(px + ox * 1.0, pz + oz * 1.0) !== STREET_CODE) continue;
      hits++;
      let d = 1.0;
      while (d < 9 && r.at(px + ox * (d + 0.25), pz + oz * (d + 0.25)) === STREET_CODE) d += 0.25;
      w = Math.min(w, d);
    }
    if (hits >= 2) out.push([k, Math.round(w * 4) / 4]);
  }
  return out.length ? out : undefined;
}
const STREET_CODE = 1; // layout.ts STREET

/**
 * Some houses are not like the rest: here and there a back building has
 * fallen in (roofless walls, weeds; a town of 700 was full of them), and
 * near the duke's curtis and along the main street a few of the households
 * that mattered built high (a tower house: an inference, see
 * docs/benevento/ARCHITECTURE.md). Pure function of the lot.
 */
export function lotForm(c: P2[], front: boolean, seed: number): { form?: 'tower' | 'ruin'; h?: number } {
  const r = rng(seed * 3 + 17);
  const u = r(), v = r();
  let area = 0, cx = 0, cz = 0;
  for (let k = 0; k < c.length; k++) { const a = c[k], q = c[(k + 1) % c.length]; area += a[0] * q[1] - q[0] * a[1]; cx += a[0] / c.length; cz += a[1] / c.length; }
  area = Math.abs(area) / 2;
  const nearCurtis = Math.hypot(cx - SITES.curtis.x, cz - SITES.curtis.z) < 170;
  if (area > 14 && area < 60 && c.length === 4 && u < (nearCurtis ? 0.07 : 0.012)) return { form: 'tower', h: 12.5 + v * 4.5 };
  if (!front && area > 12 && u > 0.965) return { form: 'ruin', h: 1.8 + v * 2.6 };
  return {};
}
export interface WallPiece { walk?:Walk; a: P2; b: P2; out: P2; h: number; seed: number }
export interface TowerSpec { gallery?:Gallery; id?: string; name?: string; radius?: number; visit?: P2; x: number; z: number; ox: number; oz: number; kind: 0 | 1 | 2; h: number; seed: number; roof: boolean; torch: boolean }
export interface GateSpec { id: string; x: number; z: number; dx: number; dz: number; main: boolean; seed: number }
export type PlotData = PlotInput;
export interface Hole { pts: P2[] }
export interface WellSpec { x: number; z: number; seed: number }
export interface ChunkItems {
  crossings?: number[];
  cellarulo?: boolean;
  west?: WestSite[];
  key: number; i: number; j: number;
  lots: LotData[]; bridges: (BridgeSpec & { seed: number })[]; plots: PlotData[]; wells: WellSpec[];
  walls: WallPiece[]; towers: TowerSpec[]; gates: GateSpec[];
  holes: Hole[];
  /** House footprint mask for the ground (CHUNK/0.5 square, 1 = under a house). */
  mask?: Uint8Array;
  /** (while building the masks) landmark floors over this chunk. */
  floors?: P2[][]; floorMask?: Uint8Array;
}
export const chunkKey = (i: number, j: number) => (i + 2048) * 4096 + (j + 2048);

// ---------------------------------------------------------------- the curtain
const GATE_GAP: Record<string, number> = { aurea: 4.8, sacramenti: 3.8, rufina: 3.01 };
export function wallPlan() {
  const pieces: WallPiece[] = [], towers: TowerSpec[] = [], gates: GateSpec[] = [];
  const W = WALL700, n = W.length;
  const rand = rng(6060);
  const R = (a: number, b: number) => a + (b - a) * rand();
  const cum: number[] = [0];
  for (let k = 0; k < n; k++) cum.push(cum[k] + Math.hypot(W[(k + 1) % n][0] - W[k][0], W[(k + 1) % n][1] - W[k][1]));
  const perim = cum[n];
  const at = (s: number): { p: P2; d: P2 } => {
    s = ((s % perim) + perim) % perim;
    let k = 0;
    while (k < n - 1 && cum[k + 1] < s) k++;
    const a = W[k], b = W[(k + 1) % n], L = cum[k + 1] - cum[k] || 1, t = (s - cum[k]) / L;
    return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] };
  };
  const outward = (p: P2, d: P2): P2 => {
    const nrm: P2 = [-d[1], d[0]];
    return insideness(p[0] + nrm[0] * 6, p[1] + nrm[1] * 6) < 0.5 ? nrm : [-nrm[0], -nrm[1]];
  };
  const nearestS = (x: number, z: number) => {
    let best = { s: 0, d: Infinity };
    for (let k = 0; k < n; k++) {
      const a = W[k], b = W[(k + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < best.d) best = { s: cum[k] + t * (cum[k + 1] - cum[k]), d };
    }
    return best;
  };
  // Gate gaps along the traced curtain. An arch gate's gap spans its piers: the curtain meets
  // the solid pier faces, whatever angle it comes in at.
  const gaps: { s: number; half: number; id: string }[] = [];
  for (const g of GATES) {
    const best = nearestS(g.at[0], g.at[1]);
    const half = GATE_GAP[g.id] ?? (g.kind === 'postern' ? 1.2 : g.main ? 2.9 : 2.0);
    if (g.kind === 'arch') {
      const site = g.id === 'aurea' ? SITES.arcusTraiani : SITES.arcusSacramenti;
      const ex = Math.cos(site.rot), ez = -Math.sin(site.rot);
      const s0 = nearestS(g.at[0] - ex * half, g.at[1] - ez * half).s, s1 = nearestS(g.at[0] + ex * half, g.at[1] + ez * half).s;
      gaps.push({ s: (s0 + s1) / 2, half: Math.max(1.5, Math.abs(s1 - s0) / 2), id: g.id });
      continue;
    }
    gaps.push({ s: best.s, half, id: g.id });
    const q = at(best.s);
    gates.push({ id: g.id, x: q.p[0], z: q.p[1], dx: q.d[0], dz: q.d[1], main: g.main, seed: Math.floor(rand() * 1e9) });
  }
  const inGap = (s: number, m = 0) => gaps.some((g) => Math.abs(((s - g.s + perim / 2) % perim + perim) % perim - perim / 2) < g.half + m);
  // Towers: only those traced from the plan's projections (docs/benevento/TOWERS.md). Each
  // stands where its projection is drawn (or where the mapped surviving tower stands), its
  // body set into the curtain: never detached from it, never moved along it.
  for (const g of GEO_TOWERS) {
    const reg = REGISTERED_WALL_TOWERS.find((t) => t.id === g.id);
    if (reg) { towers.push({ ...reg }); continue; }
    const best = nearestS(g.x, g.z);
    if (inGap(best.s, 4)) continue;
    const q = at(best.s), o = outward(q.p, q.d);
    const trnd = rng(Math.round(Math.abs(g.x * 131 + g.z * 17)) + 7);
    const round = g.shape === 'round';
    // tower() puts the body 2.4 m out from (x, z) along (ox, oz): (x, z) is chosen so the body's
    // centre lands on the drawn/mapped centre's offset from the curtain line (0-3.5 m out).
    const off = Math.max(0, Math.min(3.5, (g.x - q.p[0]) * o[0] + (g.z - q.p[1]) * o[1]));
    towers.push({ id: g.id, name: g.name ?? undefined, x: q.p[0] + o[0] * (off - 2.4), z: q.p[1] + o[1] * (off - 2.4), ox: o[0], oz: o[1],
      kind: round ? 1 : 0, h: 12 + trnd() * 3, seed: Math.floor(trnd() * 1e9), roof: trnd() < 0.45, torch: trnd() < 0.3, radius: round ? 3.6 : undefined });
  }
  const stations:P2[]=[];
  const walk=walkCuts(nearestS,towers,at,gaps);
  // The curtain in pieces of up to ten metres, split at the traced vertices so it follows
  // every turn of the drawn outer line.
  // Preserve the spacing of joints and stair platforms around the rest
  // of the circuit. Split the two runs from their unchanged ends, so
  // registration at the arch only absorbs length on that local stretch.
  const STEP = 10;
  const tie = gaps.find(g=>g.id==='sacramenti')!;
  const startTurn = STEP*Math.floor((tie.s-45)/STEP);
  const endTurn = STEP*Math.ceil((tie.s+45)/STEP);
  const previousLength = 3065.573858401148; // registration 202429b
  const station=(distance:number)=>distance+(perim-previousLength)*
    Math.max(0,Math.min(1,(distance-startTurn)/(endTurn-startTurn)));
  for (let run = 0; run < previousLength; run += STEP) {
    const s=station(run), end=station(Math.min(run + STEP, previousLength));
    const h = R(8.6, 11.2);
    const seed = Math.floor(rand() * 1e9);
    let ranges: [number, number][] = [[s, end]];
    for (const g of gaps) for (const wrap of [-perim, 0, perim]) {
      const a = g.s - g.half + wrap, b = g.s + g.half + wrap;
      ranges = ranges.flatMap(([lo, hi]): [number, number][] => hi <= a || lo >= b ? [[lo, hi]] :
        [...(lo < a ? [[lo, a] as [number, number]] : []), ...(hi > b ? [[b, hi] as [number, number]] : [])]);
    }
    ranges = ranges.flatMap(([lo, hi]) => {
      const cuts = [lo, ...cum.filter(v => v > lo && v < hi), ...walk.openings.filter(v => v > lo+.05 && v < hi-.05), hi].sort((a,b)=>a-b);
      return cuts.slice(0, -1).map((v, i): [number, number] => [v, cuts[i + 1]]);
    });
    for (const [s0, s1] of ranges) {
      if (s1 - s0 < .0001) continue;
      const A = at(s0), B = at(s1);
      stations.push([s0,s1]);
      pieces.push({ a: A.p, b: B.p, out: outward(A.p, at((s0+s1)/2).d), h, seed });
    }
  }
  registerWalk(pieces,stations,towers,gaps,gates,at,nearestS,perim,walk);
  return { pieces, towers, gates, perim };
}

function curtain(b: Builder, w: WallPiece, joined?: Acc) {
  reseedShapes(w.seed); reseedKit(w.seed + 1);
  wallWalk(b,w,joined);
  if (b.mode !== 'collide') curtainRepairs(b,w.a,w.b,w.seed);
}

function tower(b: Builder, t: TowerSpec) {
  reseedShapes(t.seed); reseedKit(t.seed + 1);
  const rand = rng(t.seed + 2);
  const cx = t.x + t.ox * 2.4, cz = t.z + t.oz * 2.4;
  const w=5.6+rand(), d=5.6+rand();
  watchRoom(b,t,w,d);
  if (t.id === 'panaro' && b.mode!=='collide') panaroRelief(b, t);
  if (t.torch && b.mode !== 'collide') {
    const inset=t.radius ? t.radius*1.04-.085 : d/2-.07;
    torch(b,cx-t.ox*inset,3,cz-t.oz*inset,Math.atan2(-t.ox,-t.oz));
  }
}

function gateway(b: Builder, g: GateSpec) {
  reseedShapes(g.seed); reseedKit(g.seed + 1);
  const { half, top, radius, spring } = gateSize(g);
  if (b.mode !== 'render') {
    const shape = arcadeGeo(2*half, top+.8, 3, 1, 2*radius, spring+.8);
    b.collideShape(shape.rotateY(Math.atan2(-g.dz, g.dx)).translate(g.x,-.8,g.z),'rubble');
  }
  if (g.id === 'rufina') withStream(g.seed+17, () => rufinaHouse(b,g));
  if (b.mode === 'collide') return;
  dressGate(b, g);
  const nx = -g.dz, nz = g.dx;
  const lamp = g.id === 'rufina' ? -2.53 : half - .8;
  const arm = g.id === 'rufina' ? 1.58 : 1.9;
  torch(b, g.x + nx * arm + g.dx * lamp, 3.0, g.z + nz * arm + g.dz * lamp, Math.atan2(nx, nz));
  if (g.main) brazier(b, g.x - nx * 4.5 + g.dx * 2.2, g.z - nz * 4.5 + g.dz * 2.2);
}

// ---------------------------------------------------------------- gardens, vines, pens, ruins
function plot(b: Builder, p: PlotData) {
  reseedShapes(p.seed); reseedKit(p.seed + 1);
  // The plan records land use, not an intervening wall. Only model
  // buildings, pens and yard fixtures with their own footprints.
  // The open cells: what the period kept in them (plotfill.ts, docs/benevento/OPEN-GROUND.md).
  if (PLANNED.has(p.kind)) {
    buildPlan(b, planPlot(p), p.seed);
    return;
  }
  if (p.kind === 'cortis') yardThings(b, p);
  if (p.kind === 'hortulus' && b.mode !== 'collide') hortulus(b, p);
}

/** A plain box (12 triangles, not tessellated): beds, troughs and woodwork. */
function flat(b: Builder, m: MatName, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, collide = true, rx = 0, rz = 0) {
  b.geo(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry, collide, rx, rz, true);
}
/**
 * Inside a little garden taken out of a wide street (layout.ts §7b): beds of greens, or a
 * pen's trodden floor with a manger.
 */
function hortulus(b: Builder, p: PlotData) {
  const r = rng(p.seed * 3 + 11);
  const [a, c, , d] = p.pts;
  const ex = [c[0] - a[0], c[1] - a[1]], ez = [d[0] - a[0], d[1] - a[1]];
  const L = Math.hypot(ex[0], ex[1]), W = Math.hypot(ez[0], ez[1]);
  const ry = Math.atan2(ex[0], ex[1]) - Math.PI / 2;
  const at = (u: number, w: number): P2 => [a[0] + (ex[0] * u) / L + (ez[0] * w) / W, a[1] + (ex[1] * u) / L + (ez[1] * w) / W];
  if (r() < 0.65) {
    const rows = [];
    for (let w = 1.2; w < W - 0.8; w += 1.1) rows.push({ a: at(0.8, w), b: at(L - 0.8, w) });
    gardenBeds(b, rows, p.seed);
  } else {
    const [x, z] = at(L * 0.3, W - 0.9);
    flat(b, 'wood', 1.6, 0.5, 0.5, x, 0.1, z, ry, false);
    flat(b, 'wood', 0.08, 0.6, 0.08, x - 0.7, -0.1, z, ry, false);
  }
}

/**
 * In a garden or a pen, now and then a bread oven (a dome of rubble on a
 * square base, its mouth black with soot) and a woodpile beside it: the
 * household ovens of the excavated early-medieval yards. Own random stream.
 */
function yardThings(b: Builder, p: PlotData) {
  const r = rng(p.seed * 5 + 31);
  if (r() > 0.4) return;
  const P = p.pts;
  let cx = 0, cz = 0;
  for (const [x, z] of P) { cx += x / P.length; cz += z / P.length; }
  const inPoly = (x: number, z: number) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  };
  // Towards an edge (ovens stood against a yard wall), but well inside.
  const k = Math.floor(r() * P.length), a = P[k], c = P[(k + 1) % P.length];
  const t = 0.3 + r() * 0.4;
  const ex = a[0] + (c[0] - a[0]) * t, ez = a[1] + (c[1] - a[1]) * t;
  const dx = cx - ex, dz = cz - ez, dl = Math.hypot(dx, dz) || 1;
  const x = ex + (dx / dl) * 2.2, z = ez + (dz / dl) * 2.2;
  const ok = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([ox, oz]) => inPoly(x + ox, z + oz));
  if (!ok) return;
  const ry = Math.atan2(dx, dz); // mouth towards the middle of the yard
  const w = 1.5 + r() * 0.4;
  b.box('rubble', w, 0.75, w, x, -0.2, z, ry);
  if (b.mode === 'collide') return;
  const dome = new THREE.SphereGeometry(w * 0.48, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 0.8, 1);
  b.geo('rubble', dome, x, 0.5, z, ry, false);
  // The mouth: a soot-black arch on the front, a slab before it.
  const fx = Math.sin(ry), fz = Math.cos(ry);
  b.box('iron', 0.42, 0.42, 0.06, x + fx * (w * 0.47), 0.48, z + fz * (w * 0.47), ry, false);
  b.box('limestone', 0.7, 0.06, 0.4, x + fx * (w * 0.5 + 0.15), 0.5, z + fz * (w * 0.5 + 0.15), ry, false);
  // Woodpile beside it.
  const sx = Math.cos(ry), sz = -Math.sin(ry);
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3), col = i % 3;
    b.box('wood', 0.9 + r() * 0.2, 0.13, 0.13, x + sx * (w * 0.5 + 0.7) + fx * (col * 0.15 - 0.15), -0.15 + row * 0.13, z + sz * (w * 0.5 + 0.7) + fz * (col * 0.15 - 0.15), ry + Math.PI / 2 + (r() - 0.5) * 0.1, false);
  }
}

// ---------------------------------------------------------------- the ground
export function ground(b: Builder, it: ChunkItems) {
  const x0 = it.i * CHUNK, z0 = it.j * CHUNK, n = Math.round(CHUNK / (DETAIL.mid ? 2 : GROUND_STEP));
  const st = CHUNK / n;
  const pos = new Float32Array((n + 1) * (n + 1) * 3), nor = new Float32Array((n + 1) * (n + 1) * 3);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const k = (j * (n + 1) + i) * 3;
    pos[k] = x0 + i * st; pos[k + 1] = 0; pos[k + 2] = z0 + j * st; nor[k + 1] = 1;
  }
  const inHole = (x: number, z: number) => it.holes.some((h) => {
    let c = false;
    const P = h.pts;
    for (let a = 0, q = P.length - 1; a < P.length; q = a++) if ((P[a][1] > z) !== (P[q][1] > z) && x < ((P[q][0] - P[a][0]) * (z - P[a][1])) / (P[q][1] - P[a][1]) + P[a][0]) c = !c;
    return c;
  });
  const MR = CHUNK / 0.5;
  // A quad is hidden only if it is well inside a house: every mask cell its
  // corners (and a quarter metre round them) fall in is under the house. (The
  // test reaches as far as the quad does: the 2 m quads of the middle detail
  // used to be judged by the central metre only and left holes by the walls.)
  const reach = Math.ceil((st / 2 + 0.25) / 0.5);
  const masked = (x: number, z: number) => {
    if (!it.mask) return false;
    const i = Math.floor((x - x0) / 0.5), j = Math.floor((z - z0) / 0.5);
    const m = (a: number, c: number) => a >= 0 && c >= 0 && a < MR && c < MR && it.mask![c * MR + a] === 1;
    for (let dj = -reach; dj <= reach; dj++) for (let di = -reach; di <= reach; di++) if (!m(i + di, j + dj)) return false;
    return true;
  };
  const idx: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * st, cz = z0 + (j + 0.5) * st;
    if (masked(cx, cz)) continue;
    const a = j * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1;
    idx.push(a, d, c, c, d, e);
  }
  if (!idx.length) return;
  // Skirts (Ulrich, "Rendering massive terrains using chunked level of detail
  // control", SIGGRAPH 2002): a strip hanging 0.8 m down from each border of
  // the chunk, facing out. A neighbour drawn at another detail (full 0.64 m,
  // middle 2 m, the 4 m stand-in) bends its border differently, up to ~0.75 m on
  // the steepest slopes (tools/audit-holes.ts, seams): the skirt of the farther
  // chunk fills the slit, facing the eye.
  const skirt: number[] = [], kept = new Set<number>();
  for (let k = 0; k < idx.length; k += 6) kept.add(idx[k]);
  const quadAt = (i: number, j: number) => kept.has(j * (n + 1) + i);
  // The raster of abutting houses can leave an isolated pair of
  // triangles. Carry the ground under the nearest wall to meet the
  // rest of the sheet. Keep deliberate stair openings and wells clear.
  if (it.mask) for (const a of kept) {
    const i = a % (n + 1), j = (a-i)/(n+1);
    if (quadAt(i-1,j) || quadAt(i+1,j) || quadAt(i,j-1) || quadAt(i,j+1)) continue;
    let distance=n, stride=0;
    for (const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      for(let r=1; r<distance; r++) {
        const u=i+r*di, v=j+r*dj;
        if(u<0 || v<0 || u>=n || v>=n) break;
        if(quadAt(u,v)) {distance=r;stride=dj*(n+1)+di;break;}
        const x=x0+(u+.5)*st, z=z0+(v+.5)*st;
        if(inHole(x,z)) break;
      }
    }
    if(stride) for(let r=1;r<distance;r++) {
      const q=a+stride*r;
      kept.add(q);
      idx.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2);
    }
  }
  const nv = (n + 1) * (n + 1);
  const extra: number[] = [];
  const vert = (i: number, j: number, y: number) => { extra.push(x0 + i * st, y, z0 + j * st); return nv + extra.length / 3 - 1; };
  for (let k = 0; k < n; k++) for (const [i0, j0, i1, j1, qi, qj, outFirst] of [
    [k, 0, k + 1, 0, k, 0, true], [k + 1, n, k, n, k, n - 1, true], [0, k + 1, 0, k, 0, k, true], [n, k, n, k + 1, n - 1, k, true],
  ] as [number, number, number, number, number, number, boolean][]) {
    if (!quadAt(qi, qj) || !outFirst) continue;
    const a = vert(i0, j0, 0), b = vert(i1, j1, 0), c = vert(i1, j1, -0.8), d = vert(i0, j0, -0.8);
    skirt.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  const first = b.parts.get('ground')?.length ?? 0;
  b.add(g, 'ground', undefined, false, true);
  if (skirt.length) {
    const sg = new THREE.BufferGeometry();
    const sp = new Float32Array(nv * 3 + extra.length);
    sp.set(extra, nv * 3);
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(sp.length), 3));
    sg.setIndex(skirt);
    b.add(sg, 'ground', undefined, false, true);
  }
  // The horizontal displacement is large enough to push even a cut
  // vertex back through a stair wall. Cut last, including the seams.
  if (it.holes.length) for (const mesh of b.parts.get('ground')!.slice(first)) cutGround(mesh, it.holes);
}

/** Sides of a prism over a polygon as a bare triangle soup (collision proxies). */
export function prismSoup(c: P2[], y0: number, y1: number) {
  const pos: number[] = [];
  for (let k = 0; k < c.length; k++) {
    const [ax, az] = c[k], [bx, bz] = c[(k + 1) % c.length];
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// ---------------------------------------------------------------- one chunk
export const toLot = (l: LotData): Lot => ({
  c: l.c.map(([x, z]) => V(x, z)), h: l.h, street: l.street, seed: l.seed, form: l.form, side: l.side, party: l.party,
  front: l.front ? { a: V(...l.front.a), b: V(...l.front.b), out: V(...l.front.out) } : undefined,
});
/** Build a chunk's content. In 'collide' mode only the cheap collision proxies are made. */
export function buildChunk(b: Builder, it: ChunkItems) {
  buildContents(b,it);
  if (b.mode !== 'collide') {
    ground(b,it);
    repairGround(b, repairKey(it));
  }
}

export const repairKey = (it: ChunkItems) => (DETAIL.mid ? 'mid:' : 'near:') + it.i + ',' + it.j;

// The offline surface audit indexes structures across chunk boundaries
// before testing their intersections with the terrain.
export function buildContents(b: Builder, it: ChunkItems) {
  const coll = b.mode === 'collide';
  for (const l of it.lots) {
    reseedTown(l.seed); reseedKit(l.seed + 1); reseedShapes(l.seed + 2);
    if (l.explore) { if (coll) interiorCollider(b, l); else buildInterior(b, l); continue; }
    if (coll) {
      b.collideShape(prismSoup(l.c, -0.3, l.h), 'rubble');
      // Outside stairs (walkable), woodpiles and benches in the street.
      if (l.front) {
        const fr = { a: V(...l.front.a), b: V(...l.front.b), out: V(...l.front.out) };
        const g = frontColliders(fr, planFront(fr, l.street, l.h, l.seed));
        if (g) b.collideShape(g, 'rubble');
      }
      for (const [k, w] of l.side ?? []) {
        const fr = sideLine(l.c, k);
        const g = frontColliders(fr, planFront(fr, w, l.h, l.seed + k * 101, true));
        if (g) b.collideShape(g, 'rubble');
      }
      continue;
    }
    buildHouse(b, toLot(l));
  }
  if (!coll) for (const br of it.bridges) { reseedTown(br.seed); reseedKit(br.seed + 1); reseedShapes(br.seed + 2); buildBridge(b, br); }
  for (const i of it.crossings ?? []) withStream(passages[i].seed,()=>pontile(b,passages[i]));
  for (const p of it.plots) plot(b, p);
  if(it.cellarulo) buildCellarulo(b);
  for (const p of it.west ?? []) westBuilding(b,p);
  // Shade the opening and its two adjoining spans as a single surface.
  // Creased normals computed per span left a straight line in lamplight.
  const gateWall = !coll && it.walls.find(w => w.walk?.over?.rufina);
  const joined = gateWall ? new Acc() : undefined;
  for (const w of it.walls) {
    const adjacent = gateWall && (w===gateWall || w.b===gateWall.walk!.over!.a);
    curtain(b,w,adjacent ? joined : undefined);
  }
  if (joined) {
    const old = b.absY;
    b.absY = 0;
    try { joined.flush(b,false,true); } finally { b.absY = old; }
  }
  for (const t of it.towers) tower(b, t);
  for (const g of it.gates) gateway(b, g);
  for (const w of it.wells) {
    reseedShapes(w.seed);
    wellHead(b, 'rubble', w.x, 0, w.z, 0.95, 0.85, 'limestone');
    if(!coll && byCourt(w.x,w.z)) windlass(b,w.x,w.z,w.seed);
  }
}

/** Merge a render-mode Builder into one interleaved array per material (for transfer). */
export interface Baked { refs?: import('../vertex-index').Indices; m: MatName; pos: Float32Array; nor: Int8Array;
  /** For 'misc': each vertex's own material (see SMALL in materials.ts). */
  ids?: Uint8Array;
  /** Authored surface charts for thatch, paintings, joinery and basalt. */
  uv?: Float32Array;
  /** Triangles sorted by cluster of the chunk (see clusters.ts): each cluster's first vertex, vertex count and box. */
  start: Uint32Array; count: Uint32Array; box: Float32Array }
export function bake(b: Builder, it: { i: number; j: number }): Baked[] {
  removeCollapsedFaces(b);
  const out: Baked[] = [];
  const small: { pos: Float32Array; nor: Int8Array; id: number }[] = [];
  for (const [m, geos] of b.parts) {
    if (!geos.length) continue;
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos.map((x) => { for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal' && !(townUV(m)&&k==='uv')) x.deleteAttribute(k); return x; }), false)!;
    const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array;
    const nor = new Int8Array(N.length);
    for (let i = 0; i < N.length; i++) nor[i] = Math.max(-127, Math.min(127, Math.round(N[i] * 127)));
    const pos = P instanceof Float32Array ? P : new Float32Array(P);
    // The small untextured materials share one draw.
    if (SMALL[m]) { small.push({ pos, nor, id: MAT[m] }); continue; }
    const uv = townUV(m) ? g.attributes.uv.array as Float32Array : undefined;
    const s = sortByCluster(pos, nor, it.i * CHUNK, it.j * CHUNK, CHUNK, undefined, uv);
    out.push({ m, uv:s.uv, pos: s.pos, nor: s.nor as Int8Array, start: s.start, count: s.count, box: s.box });
  }
  if (small.length) {
    const n = small.reduce((a, q) => a + q.pos.length, 0);
    const pos = new Float32Array(n), nor = new Int8Array(n), ids = new Uint8Array(n / 3);
    let o = 0;
    for (const q of small) { pos.set(q.pos, o); nor.set(q.nor, o); ids.fill(q.id, o / 3, (o + q.pos.length) / 3); o += q.pos.length; }
    const s = sortByCluster(pos, nor, it.i * CHUNK, it.j * CHUNK, CHUNK, ids);
    out.push({ m: 'misc', pos: s.pos, nor: s.nor as Int8Array, ids: s.ids, start: s.start, count: s.count, box: s.box });
  }
  return out;
}
export interface ChunkResult { key: number; baked: Baked[]; lamps: { p: number[]; c: number[]; i: number; under: boolean }[]; flames: { p: number[]; kind: string; scale: number; under: boolean }[]; ms: number }
export function packLights(lamps: Lamp[], flames: FireSource[]) {
  return {
    lamps: lamps.map((l) => ({ p: [l.pos.x, l.pos.y, l.pos.z], c: [l.color.r, l.color.g, l.color.b], i: l.intensity, under: l.under })),
    flames: flames.map((f) => ({ p: [f.pos.x, f.pos.y, f.pos.z], kind: f.kind as string, scale: f.scale ?? 1, under: !!f.under })),
  };
}

// ---------------------------------------------------------------- distributing the layout over chunks
// Find party walls once, before dividing the city into streamed chunks.
// Test a narrow strip just outside each wall. A shared corner alone
// should not suppress the overhang along an entire street frontage.
function partyWalls(lots: Layout['lots']) {
  const flags = new Map<Layout['lots'][number], boolean[]>();
  const boxes = lots.map(l => new THREE.Box2().setFromPoints(l.c));
  for (const [index, lot] of lots.entries()) {
    const {c} = lot, sign = Math.sign(THREE.ShapeUtils.area(c));
    const bounds = boxes[index].clone().expandByScalar(.9);
    const near = lots.filter((l,j) => l !== lot && bounds.intersectsBox(boxes[j]));
    if (!near.length) continue;
    const mask = c.map((a,i) => {
      const q = c[(i+1)%c.length], L = a.distanceTo(q);
      const e = q.clone().sub(a).normalize(), out = V(e.y*sign,-e.x*sign);
      const pad = Math.min(.6,L*.2);
      // The traced party walls deliberately lap to close the masonry.
      // Include neighbours slightly *inside* this house's nominal line.
      // Project each neighbouring wall into the strip's frame and
      // clip its endpoints to the length of the strip.
      return near.some(({c: ring}) => ring.some((p,j) => {
        const r = ring[(j+1)%ring.length];
        let u = e.dot(p)-e.dot(a), v = e.dot(r)-e.dot(a);
        let d = out.dot(p)-out.dot(a), f = out.dot(r)-out.dot(a);
        if (u>v) { [u,v]=[v,u]; [d,f]=[f,d]; }
        if (v<pad || u>L-pad) return false;
        const lo = u<pad ? d+(f-d)*(pad-u)/(v-u) : d;
        const hi = v>L-pad ? d+(f-d)*(L-pad-u)/(v-u) : f;
        return Math.min(lo,hi)<.82 && Math.max(lo,hi)>-.92;
      }));
    });
    // At a point contact, clip the mitre by ending the shorter of
    // the two adjoining eaves at the wall. Keep the street canopy.
    for (let i=0;i<c.length;i++) {
      const prev=(i+c.length-1)%c.length;
      if (mask[i] || mask[prev]) continue;
      if (!near.some(l=>l.c.some(p=>p.distanceToSquared(c[i])<.7**2))) continue;
      const shorter=c[prev].distanceToSquared(c[i])<c[i].distanceToSquared(c[(i+1)%c.length]);
      mask[lot.front && i===0 ? prev : lot.front && prev===0 ? i : shorter ? prev : i]=true;
    }
    if (mask.some(Boolean)) flags.set(lot,mask);
  }
  return flags;
}

export function makeChunks(lay: Layout, holes: Hole[]): Map<number, ChunkItems> {
  const map = new Map<number, ChunkItems>();
  const get = (x: number, z: number) => {
    const i = Math.floor(x / CHUNK), j = Math.floor(z / CHUNK), k = chunkKey(i, j);
    let c = map.get(k);
    if (!c) map.set(k, (c = { key: k, i, j, lots: [], bridges: [], plots: [], wells: [], walls: [], towers: [], gates: [], holes: [] }));
    return c;
  };
  // Every chunk of the world exists (for its ground), content or not.
  for (let i = Math.floor(BOUNDS.x0 / CHUNK); i < Math.ceil(BOUNDS.x1 / CHUNK); i++)
    for (let j = Math.floor(BOUNDS.z0 / CHUNK); j < Math.ceil(BOUNDS.z1 / CHUNK); j++) get(i * CHUNK + 1, j * CHUNK + 1);
  let seed = 1;
  const party = partyWalls(lay.lots);
  for (const l of lay.lots) {
    const cx = (l.c[0].x + l.c[2].x) / 2, cz = (l.c[0].y + l.c[2].y) / 2;
    get(cx, cz).lots.push({
      c: l.c.map((p) => [p.x, p.y] as P2), h: l.h, street: l.street ?? 2, seed: 1000 + l.id * 7919,
      front: l.front ? { a: [l.front.a.x, l.front.a.y], b: [l.front.b.x, l.front.b.y], out: [l.front.out.x, l.front.out.y] } : undefined,
      explore: l.explore, party: party.get(l),
      side: l.explore ? undefined : streetSides(lay, l.c, !!l.front),
      ...(l.explore ? {} : lotForm(l.c.map((p) => [p.x, p.y] as P2), !!l.front, 1000 + l.id * 7919)),
    });
  }
  for (const br of lay.bridges) get(br.x, br.z).bridges.push({ ...br, seed: 50000 + seed++ * 104729 });
  for (const p of lay.plots) {
    const court=innerCourt(p.frontage,p.seed);
    if(court) (get(p.cx,p.cz).west ??= []).push(court);
    else get(p.cx, p.cz).plots.push({ frontage: p.frontage, farm: p.farm, pts: p.pts, kind: p.kind, seed: p.seed, open: p.open, free: p.free, well: p.well, church: p.church });
  }
  for (const w of lay.wells) get(w.x, w.z).wells.push({ x: w.x, z: w.z, seed: 70000 + seed++ * 31 });
  passages.forEach((p,i)=>(get(p.x,p.z).crossings ??= []).push(i));
  get(cellarulo.x+4,cellarulo.z+2).cellarulo=true;
  for(const p of westSites)(get(p.x,p.z).west ??= []).push(p);
  const wp = wallPlan();
  for (const p of wp.pieces) get((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2).walls.push(p);
  for (const t of wp.towers) get(t.x, t.z).towers.push(t);
  for (const g of wp.gates) get(g.x, g.z).gates.push(g);
  // Holes reach every chunk they overlap.
  // Cut the displaced surface through the thickness of the curb. Removing
  // entire cells exposed the sky, particularly at the two-metre LOD and
  // at chunk seams. Distribute the cut to both neighbours across a seam.
  const shafts:Hole[]=lay.wells.map(w=>({pts:Array.from({length:12},(_,i)=>
    [w.x+.744*Math.cos(i*Math.PI/6),w.z+.744*Math.sin(i*Math.PI/6)] as P2)}));
  for (const h of [...holes,...shafts]) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of h.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++) for (let j = Math.floor(z0 / CHUNK); j <= Math.floor(z1 / CHUNK); j++) map.get(chunkKey(i, j))?.holes.push(h);
  }
  // Ground mask under houses (wells and holes stay open).
  const r = lay.r;
  // Landmarks with their own floors (a church's slabs lie a little below grade): no town ground over them.
  const floors: P2[][] = [];
  for (const s of Object.values(SITES)) for (const f of s.floors ?? []) floors.push(f.map(([lx, lz]) => siteToWorld(s, lx, lz)));
  for (const P of floors) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++) for (let j = Math.floor(z0 / CHUNK); j <= Math.floor(z1 / CHUNK); j++) {
      const c = map.get(chunkKey(i, j));
      if (!c) continue;
      (c.floors ??= []).push(P);
    }
  }
  for (const c of map.values()) {
    if (c.floors) {
      const MR = CHUNK / 0.5, m = new Uint8Array(MR * MR);
      for (let j = 0; j < MR; j++) for (let i = 0; i < MR; i++) {
        const x = c.i * CHUNK + (i + 0.5) * 0.5, z = c.j * CHUNK + (j + 0.5) * 0.5;
        // A margin of a cell round the floor, so the ground's quads clear it.
        for (const P of c.floors) for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) {
          let ins = false;
          for (let a = 0, q = P.length - 1; a < P.length; q = a++) if ((P[a][1] > z + dz) !== (P[q][1] > z + dz) && x + dx < ((P[q][0] - P[a][0]) * (z + dz - P[a][1])) / (P[q][1] - P[a][1]) + P[a][0]) ins = !ins;
          if (ins) { m[j * MR + i] = 1; break; }
        }
      }
      c.floorMask = m;
    }
  }
  // The ground is left out only under the houses actually built: each closed
  // house's own footprint (its walls stand on that polygon and go 0.3 m below
  // grade), wherever its chunk is. The layout raster's HOUSE code is not the
  // same thing: it also covers the slivers and back yards between the lots of
  // a block, and leaving the ground out there opened holes one could see from
  // the lanes, through the gaps between houses and from any height
  // (docs/HOLES-AUDIT.md). Explorable houses and ruins keep their floors.
  {
    const MR = CHUNK / 0.5;
    for (const c0 of map.values()) for (const l of c0.lots) {
      if (l.explore || l.form === 'ruin') continue;
      const P = l.c;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let ci = Math.floor(x0 / CHUNK); ci <= Math.floor(x1 / CHUNK); ci++) for (let cj = Math.floor(z0 / CHUNK); cj <= Math.floor(z1 / CHUNK); cj++) {
        const c = map.get(chunkKey(ci, cj));
        if (!c) continue;
        const m = (c.mask ??= new Uint8Array(MR * MR));
        const i0 = Math.max(0, Math.floor((x0 - ci * CHUNK) / 0.5)), i1 = Math.min(MR - 1, Math.floor((x1 - ci * CHUNK) / 0.5));
        const j0 = Math.max(0, Math.floor((z0 - cj * CHUNK) / 0.5)), j1 = Math.min(MR - 1, Math.floor((z1 - cj * CHUNK) / 0.5));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = ci * CHUNK + (i + 0.5) * 0.5, z = cj * CHUNK + (j + 0.5) * 0.5;
          let ins = false;
          for (let a = 0, q = P.length - 1; a < P.length; q = a++) if ((P[a][1] > z) !== (P[q][1] > z) && x < ((P[q][0] - P[a][0]) * (z - P[a][1])) / (P[q][1] - P[a][1]) + P[a][0]) ins = !ins;
          if (ins) m[j * MR + i] = 1;
        }
      }
    }
  }
  void r;
  for (const c of map.values()) if (c.floorMask) {
    if (!c.mask) c.mask = c.floorMask;
    else for (let k = 0; k < c.mask.length; k++) c.mask[k] |= c.floorMask[k];
    delete c.floorMask; delete c.floors;
  }
  void WALL700;
  return map;
}

// ---------------------------------------------------------------- far LOD
/** Coarse broken silhouettes and pitched roofs for the houses of a chunk, lifted onto the terrain. */
export function lodChunk(it: ChunkItems): { walls: number[]; roofs: number[] } {
  const walls: number[] = [], roofs: number[] = [];
  /** A triangle, wound so that it faces away from `inside` (x, y, z). */
  let inside = [0, 0, 0];
  const tri = (arr: number[], a: number[], b: number[], c: number[]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (a[0] + b[0] + c[0]) / 3 - inside[0], my = (a[1] + b[1] + c[1]) / 3 - inside[1], mz = (a[2] + b[2] + c[2]) / 3 - inside[2];
    if (nx * mx + ny * my + nz * mz < 0) arr.push(...a, ...c, ...b); else arr.push(...a, ...b, ...c);
  };
  const Y = (x: number, z: number, y: number) => [x, y + fastTerrain(x, z), z];
  for (const l of it.lots) {
    const c = l.c, h = l.h, n = c.length;
    let lx = 0, lz = 0;
    for (const [x, z] of c) { lx += x / n; lz += z / n; }
    inside = [lx, fastTerrain(lx, lz) + h * 0.5 - 2, lz];
    for (let k = 0; k < n; k++) {
      const [ax, az] = c[k], [bx, bz] = c[(k + 1) % n];
      const A0 = Y(ax, az, -.6), B0 = Y(bx, bz, -.6);
      const crest=(x:number,z:number)=>Y(x,z,h*(.68+.24*Math.sin(2*x+z)));
      if(l.form==='ruin') {
        const m=crest((ax+bx)*.5,(az+bz)*.5);
        tri(walls,A0,B0,m);tri(walls,A0,m,crest(ax,az));tri(walls,m,B0,crest(bx,bz));
      } else {
        const A1=Y(ax,az,h), B1=Y(bx,bz,h);
        tri(walls,A0,B0,B1);tri(walls,A0,B1,A1);

      }
    }
    if (l.form === 'ruin') continue;
    const ring=c.map(([x,z])=>V(x,z));
    if (!fitsGable(ring) || l.form==='tower' || (l.party && !l.explore)) {
      const pitch=l.form!=='tower' && byCourt(lx,lz) ? .565 : l.front ? .42 : .5;
      const lift=(p: THREE.Vector3)=>Y(p.x,p.z,p.y);
      distantHip(ring,h,pitch,(p,q,r)=>roofs.push(...lift(p),...lift(q),...lift(r)));
      continue;
    }
    // Ridge along the longer side.
    const e01 = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), e12 = Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]);
    const q = e01 >= e12 ? [0, 1, 2, 3] : [1, 2, 3, 0];
    const p = q.map((i) => c[i]);
    const short = Math.min(e01, e12), rh = h + short * 0.22;
    const m03: P2 = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], m12: P2 = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2];
    const P0 = Y(p[0][0], p[0][1], h), P1 = Y(p[1][0], p[1][1], h), P2_ = Y(p[2][0], p[2][1], h), P3 = Y(p[3][0], p[3][1], h);
    const R0 = Y(m03[0], m03[1], rh), R1 = Y(m12[0], m12[1], rh);
    tri(roofs, P0, P1, R1); tri(roofs, P0, R1, R0);
    tri(roofs, P2_, P3, R0); tri(roofs, P2_, R0, R1);
    tri(walls, P1, P2_, R1); tri(walls, P3, P0, R0);
  }
  for (const w of it.walls) {
    const opening = w.walk?.over;
    if (opening?.rufina) distantOpening(opening.rufina,opening.a,opening.b,walls);
    const [ax, az] = w.a, [bx, bz] = w.b, T = 1.25;
    inside = [(ax + bx) / 2, fastTerrain((ax + bx) / 2, (az + bz) / 2) + w.h * 0.4, (az + bz) / 2];
    const nx = w.out[0] * T, nz = w.out[1] * T;
    const crest = w.h * .965 - 1.2;
    const q = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    for (let k = 0; k < 4; k++) {
      const [x0, z0] = q[k], [x1, z1] = q[(k + 1) % 4];
      const A0 = Y(x0, z0, -1), B0 = Y(x1, z1, -1), A1 = Y(x0, z0, crest), B1 = Y(x1, z1, crest);
      tri(walls, A0, B0, B1); tri(walls, A0, B1, A1);
    }
    tri(walls, Y(q[0][0], q[0][1], crest), Y(q[1][0], q[1][1], crest), Y(q[2][0], q[2][1], crest));
    tri(walls, Y(q[0][0], q[0][1], crest), Y(q[2][0], q[2][1], crest), Y(q[3][0], q[3][1], crest));
  }
  for (const g of it.gates) {
    if (g.id === 'rufina') { distantRufina(g,walls,roofs); continue; }
    const lift = (p:THREE.Vector3)=>Y(p.x,p.z,p.y);
    gateSkin(g,true,(_m,a,b,c,d)=>{
      const A=lift(a), B=lift(b), C=lift(c), D=lift(d);
      walls.push(...A,...B,...C,...A,...C,...D);
    });
  }
  for (const t of it.towers) {
    const cx = t.x + t.ox * 2.4, cz = t.z + t.oz * 2.4, r = t.radius ?? 3.2, n = 8, h = t.kind === 2 ? 2.3 : t.h - 1.2;
    inside = [cx, fastTerrain(cx, cz) + h * 0.3, cz];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      const A0 = Y(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, -1), B0 = Y(cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, -1);
      const A1 = Y(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, h), B1 = Y(cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, h);
      tri(walls, A0, B1, B0); tri(walls, A0, A1, B1);
      tri(walls, A1, Y(cx, cz, h), B1);
    }
  }
  // At the fog limit only the rear skyline and its two returns survive.
  for(const p of it.west ?? []){
    if(p.kind==='trace'||p.kind==='range'||p.kind==='villa')continue;
    const c=Math.cos(p.ry),s=Math.sin(p.ry);
    const at=(u:number,v:number,y:number)=>Y(p.x+c*u+s*v,p.z-s*u+c*v,y);
    const w=p.w*.5-1.4,d=p.d*.5-1.4;
    const h=2.76+(p.seed%23)*.055;
    inside=at(0,0,1);
    if(p.lots) {
      // A stripped plot must not grow a solid facade at the fog limit.
      for(const q of courtPlan(p.w,p.d,p.lots,p.seed,!!p.inhabited,p.repairs)){
        if(q.robbed)continue;
        const high=q.home?3.94:h, rear=-q.depth/2;
        const a=at(q.x,rear,-.4),b=at(q.x+q.width,rear,-.4);
        const A=at(q.x,rear,high),B=at(q.x+q.width,rear,high*.9);
        tri(walls,a,b,B);tri(walls,a,A,B);
        tri(walls,a,A,at(q.x,rear+q.side,-.38));
      }
      continue;
    }
    const peak=at(-w*.6,-d,h),foot=at(-w*.6,-d,-.32);
    for(const sign of [-1,1]){
      const base=at(sign*w,-d,-.34),edge=at(sign*w,-d,h*(sign===1?.51:.91));
      tri(walls,foot,base,edge);tri(walls,foot,peak,edge);
      const toe=at(sign*w,d*.4,-.33);
      tri(walls,base,edge,toe);tri(walls,toe,edge,at(sign*w,d*.4,h*.35));
    }
  }
  // Keep the broken silhouettes when the streamed interiors disappear.
  // One gable and two sloping sides, open at the street end.
  for (const p of it.plots) for (const room of planPlot(p).shells) {
    const {x,z,w,d,h,ry,roof}=room;
    if (h < 3) continue;
    const c=Math.cos(ry), s=Math.sin(ry);
    const at=(u:number,v:number,y:number)=>Y(x+c*w*u+s*d*v,z-s*w*u+c*d*v,y);
    inside=at(0,0,1);
    if(room.use) {
      const top=[at(-.5,-.5,h),at(.5,-.5,h),at(.5,.5,h-.31*d),at(-.5,.5,h-.31*d)];
      tri(roofs,top[0],top[1],top[2]);tri(roofs,top[0],top[2],top[3]);
      for(const sign of [-1,1]) {
        const j=sign>0?2:0, a=at(-.5*sign,.5*sign,-.4),b=at(.5*sign,.5*sign,-.4);
        tri(walls,a,b,top[j]);tri(walls,a,top[j],top[j+1]);
      }
      continue;
    }
    const ridge=at(0,-.5,h+w*.21);
    const foot=at(-.5,-.5,-.4), last=at(.5,-.5,-.4);
    tri(walls,foot,last,ridge);
    for (const sign of [-1,1]){
      const u=.5*sign, a=sign<0?foot:last, b=at(u,-.5,h);
      const low=at(u,.5,-.4), high=at(u,.5,sign*roof>0?h*.76:1.1);
      tri(walls,a,b,ridge);
      tri(walls,a,b,low);
      tri(walls,b,low,high);
      if(sign*roof>0)tri(roofs,ridge,b,at(u,-.5+.65*Math.abs(roof),h-.65));
    }
  }
  return { walls, roofs };
}
/** Flat-shaded geometry from a triangle soup (normals per face, facing out of the winding). */
export function soup(pos: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
