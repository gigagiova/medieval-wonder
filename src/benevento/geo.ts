import { atPonticello } from './ponticello-plan';
import corso from './blocks.json';
import { CELLARULO_COURSE } from './cellarulo';
import { planPoint } from './plan-registration';
import RAW from './geo.json';
import { CORRECTED_WALL700 } from './aurea-perimeter';
export { RAW_WALL700 } from './aurea-perimeter';

// Regione Campania, CTR 2020 bare-earth DTM. Metric grid with 5 m spacing.
// The same source extends over the city, river valleys and Cellarulo. See
// docs/benevento/TERRAIN.md for the original coordinates and licence. Rivers come from
// OpenStreetMap, and the user's urban plan (docs/benevento) vectorised into
// building footprints, courtyards, open spaces and lanes, registered onto the real
// ground through control points (PLAN-TRACE.md and REGISTRATION.md). The circuit
// of 700 is the plan's drawn outer line minus the Civitas nova of Arechis II
// (the grey area 1): ~3.07 km (2750 m in Bertelli 1992, without the east annex
// the plan draws). See docs/benevento/PLAN-TRACE.md.
// Frame: metres, x east, z south; origin lat 41.1305 N, lon 14.7745 E.

export type P2 = [number, number];
export interface River { name: string; pts: P2[]; w: number; level: number[] }
/** A lane of the plan (skeleton of its street spaces): width as drawn, on the decumanus, inside the circuit of 700. */
export interface GeoStreet { w: number; main: boolean; in: boolean; pts: P2[];
  /** Part of the plan's one connected lane network (gates open on these). */
  net?: boolean }
/**
 * A cell of the plan, traced between its drawn lines (tools/benevento/plan_trace.py):
 * 'house' a drawn building footprint, 'court' a yard enclosed by buildings, 'open' a large
 * unbuilt space (garden, square). Rules and uncertainty: docs/benevento/PLAN-TRACE.md.
 * src: the traced region it came from (a ring round a court is cut into several pieces).
 */
export interface GeoParcel { k: 'house' | 'court' | 'open'; a: number; in: boolean; src: number; pts: P2[];
  /** An open cell that is a wide part of the plan's lane spaces (a square), not a closed yard. */
  sq?: boolean }
/** A wall tower traced from a projection drawn on the plan's outer line (docs/benevento/TOWERS.md). */
export interface GeoTower { id: string; name: string | null; x: number; z: number; wall: P2; offset: number; shape: 'square' | 'round'; osm: number | null }
export interface GeoArea { hole: boolean; pts: P2[] }
interface Raw {
  bounds: [number, number, number, number];
  terrain: { x0: number; z0: number; step: number; nx: number; nz: number; unitsPerMetre: number; dm: string };
  rivers: River[];
  wall: P2[];
  civitasNova: P2[];
  medievalOutline: P2[];
  streets: GeoStreet[];
  parcels: GeoParcel[];
  streetAreas: GeoArea[];
  decumanus: P2[];
  towers: GeoTower[];
}
const G = RAW as unknown as Raw;

/** Heights are stored above sea level; the game works DATUM metres lower (better float precision). */
export const DATUM = 100;
export const BOUNDS = { x0: G.bounds[0], z0: G.bounds[1], x1: 975 /* east bank of Ponticello, inside the CTR grid */, z1: G.bounds[3] };
// The northern extension owns this land at every streaming resolution.
// All sides fall on the four-metre stand-in grid.
export const FRATTO_GROUND = { x0: -1460, x1: -1240, z0: -1080, z1: BOUNDS.z0 };
export const WALL700 = CORRECTED_WALL700;
// Register the whole tracing as one sheet. Every copy of an edge gets
// exactly the same displacement, including the raster used for collision.
function register<T extends {pts:P2[]}>(f:T):T {
  return {...f,pts:f.pts.map(planPoint)};
}
export const CIVITAS_NOVA = G.civitasNova.map(planPoint);
export const MEDIEVAL_OUTLINE = G.medievalOutline.map(planPoint);
export const GEO_STREETS = G.streets.map(register);
export const GEO_PARCELS = G.parcels.map(register);
export const GEO_STREET_AREAS = G.streetAreas.map(register);
export const GEO_TOWERS = G.towers.map(t=>{
  const [x,z]=t.osm?[t.x,t.z]:planPoint([t.x,t.z]);
  return {...t,x,z,wall:planPoint(t.wall)};
});
export const TRACED_SPINE = G.decumanus.map(planPoint);
// Selected modern centre lines fitted to the earlier gates. See APPIA.md.
export const DECUMANUS = corso.spine as P2[];

const TT = G.terrain;
const H = (() => {
  const bin = atob(TT.dm);
  const a = new Float64Array(TT.nx * TT.nz);
  for (let i = 0; i < a.length; i++) {
    let v = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
    if (v & 0x8000) v -= 0x10000;
    a[i] = v / TT.unitsPerMetre - DATUM;
  }
  return a;
})();

const hAt = (i: number, j: number) => H[Math.min(TT.nz - 1, Math.max(0, j)) * TT.nx + Math.min(TT.nx - 1, Math.max(0, i))];
/** Bilinear interpolation has no overshoot between measured heights.
 * Rendering, collision and the map use this same interpolation. */
export function baseHeight(x: number, z: number) {
  const fx = (x - TT.x0) / TT.step, fz = (z - TT.z0) / TT.step;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  return (1-v)*((1-u)*hAt(i,j)+u*hAt(i+1,j)) + v*((1-u)*hAt(i,j+1)+u*hAt(i+1,j+1));
}

// The old raster joined the two off-map ends of the Calore across a ridge.
// Keep two reaches where it leaves and re-enters the surveyed play area.
// Use the same DTM for both rivers. Each transverse sounding represents
// the lower part of a channel, excluding a single anomalous minimum.
function winterReach(source: River, pts: P2[]): River {
  const samples = pts.map(([x,z],i) => {
    const a=pts[Math.max(i-1,0)], b=pts[Math.min(i+1,pts.length-1)];
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    const heights=[];
    for (let k=-4;k<=4;k++) {
      const offset=k*source.w/(8*len);
      heights.push(baseHeight(x-dz*offset,z+dx*offset));
    }
    return heights.sort((a,b)=>a-b)[1] + DATUM + 1.30;
  });
  // Pool adjacent uphill runs. This is a least-squares non-increasing
  // profile. Average the fitted waterline over a short reach to avoid
  // abrupt drops from one section to the next. The land stays untouched.
  const pools: {sum:number,count:number}[]=[];
  for (const h of samples) {
    const p={sum:h,count:1};
    while (pools.length) {
      const prev=pools[pools.length-1];
      if (prev.sum/prev.count>=p.sum/p.count) break;
      p.sum+=prev.sum; p.count+=prev.count; pools.pop();
    }
    pools.push(p);
  }
  const fit=pools.flatMap(p=>Array<number>(p.count).fill(p.sum/p.count));
  const level=fit.map((_,i)=>{
    let s=0;
    for(let k=-4;k<=4;k++) s+=fit[Math.max(0,Math.min(fit.length-1,i+k))];
    return s/9;
  });
  return {...source,pts,level};
}
export const RIVERS = (() => {
  const [cal,sab]=G.rivers;
  const upper=winterReach(cal,cal.pts.slice(0,236));
  const lower=winterReach(cal,[...CELLARULO_COURSE,...cal.pts.slice(287)]);
  const tributary=winterReach(sab,sab.pts);
  // Join the Sabato to the receiving stage without a step at the mouth.
  const [x,z]=sab.pts[sab.pts.length-1];
  const distances=lower.pts.map(([u,v])=>Math.hypot(x-u,z-v));
  const join=lower.level[distances.indexOf(Math.min(...distances))];
  // The channels already overlap for the last ~80 m of the meander.
  // Run the submerged end 6 cm below the receiving reach so the two
  // sheets meet without a raised lip or coplanar reflections.
  const n=tributary.level.length-1, end=n-7, start=end-8;
  const drop=tributary.level[start]-join+.06;
  for(let i=start+1;i<=n;i++) tributary.level[i]=join-.06+drop*Math.max(0,(end-i)/(end-start));
  // San Nicola. Cross-section lows of the CTR grid, upstream to mouth.
  // The high winter stage is inferred. Ease it below the Calore at the join.
  const brook: P2[] = [[1010,-279],[999,-293],[989,-304],[983,-314],[974,-325],
    [965,-334],[956,-342],[949,-352],[943,-363],[936,-376],[932,-388],
    [925,-397],[916,-406],[909,-416],
    ...[10,5,0,-5,-10].map(v=>atPonticello(0,v)),
    [881,-454],[874,-465],[868,-477],[868,-485],[868,-490],[868,-518]];
  const [mx,mz]=brook[brook.length-1];
  const mouth=upper.pts.map(([x,z])=>Math.hypot(mx-x,mz-z));
  const stage=upper.level[mouth.indexOf(Math.min(...mouth))];
  const nicola: River = {name:'San Nicola',pts:brook,w:4.1,
    level:brook.map(([,z])=>z<=-490 ? stage-.065 : z===-485 ? DATUM+13.56 :
      DATUM+(z>=-435 ? 16.85+(z+435)*.004 : 16.85+(z+435)*.053))};
  return [upper,tributary,lower,nicola];
})();

/** Point in polygon (even-odd). */
export function inPoly(x: number, z: number, poly: P2[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
/** Distance from a point to a polyline (open). */
export function distPolyline(x: number, z: number, pts: P2[], closed = false) {
  let best = Infinity;
  const n = pts.length;
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const a = pts[k], b = pts[(k + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) best = d;
  }
  return best;
}

// Inside-the-walls mask on a 4 m raster (1 inside, 0 outside, soft edge):
// used for ground roughness and many cheap queries.
const MS = 4;
const MNX = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / MS) + 1, MNZ = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / MS) + 1;
function wallMask(wall: P2[]) {
  const m = new Float32Array(MNX * MNZ);
  // Only rows/cols over the wall's bbox can be inside.
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of wall) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let j = 0; j < MNZ; j++) {
    const z = BOUNDS.z0 + j * MS;
    if (z < z0 - 8 || z > z1 + 8) continue;
    for (let i = 0; i < MNX; i++) {
      const x = BOUNDS.x0 + i * MS;
      if (x < x0 - 8 || x > x1 + 8) continue;
      const ins = inPoly(x, z, wall);
      const d = distPolyline(x, z, wall, true);
      m[j * MNX + i] = ins ? Math.min(1, 0.5 + d / 16) : Math.max(0, 0.5 - d / 16);
    }
  }
  return m;
}
const MASK = wallMask(WALL700);
/** ~1 well inside the circuit, ~0 well outside, 0.5 on the wall line. */
function sampleWallMask(mask: Float32Array, x: number, z: number) {
  const fx = (x - BOUNDS.x0) / MS, fz = (z - BOUNDS.z0) / MS;
  const i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= MNX - 1 || j >= MNZ - 1) return 0;
  const tx = fx - i, tz = fz - j;
  const a = mask[j * MNX + i], b = mask[j * MNX + i + 1], c = mask[(j + 1) * MNX + i], d = mask[(j + 1) * MNX + i + 1];
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
}
export const insideness = (x: number, z: number) => sampleWallMask(MASK, x, z);
/** Kept for tools: the traced circuit is now the only one. */
export const rawInsideness = insideness;
export const insideWalls = (x: number, z: number) => insideness(x, z) > 0.5;

/** Water level of a river near (x, z), and the distance to its centre line, or null if far. */
export function riverAt(x: number, z: number, maxD = 60, nearest?: P2): { level: number; d: number; w: number; river: River } | null {
  let best: { level: number; d: number; w: number; river: River } | null = null;
  for (const r of RIVERS) {
    const P = r.pts;
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1];
      if (Math.abs(a[0] - x) > maxD + 30 && Math.abs(b[0] - x) > maxD + 30) continue;
      if (Math.abs(a[1] - z) > maxD + 30 && Math.abs(b[1] - z) > maxD + 30) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < maxD && (!best || d < best.d)) {
        best = { level: r.level[k] + (r.level[k + 1] - r.level[k]) * t - DATUM, d, w: r.w, river: r };
        if (nearest) { nearest[0] = a[0] + dx * t; nearest[1] = a[1] + dz * t; }
      }
    }
  }
  return best;
}
