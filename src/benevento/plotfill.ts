import {courtPlan, courtLines} from './triggio';
import {innerCourt,type Frontage} from './frontages';
import { farmPlan, type FarmId } from './farmsteads';
import { rng } from '../builder';
import {houseRow, type Remnant, type Shell} from './remains';
import type { P2 } from './geo';

// What stood in the open cells of the plan c. AD 700 (docs/benevento/HISTORY.md, "The open
// ground inside the walls"): the plan's large undivided cells and the drawn cells that open on
// the lanes were not empty. Written and excavated evidence from Benevento and the towns
// compared with it (Rome, Naples, Brescia, Rimini) has kitchen gardens, small vineyards, fruit
// and nut trees, pens and sheds for sheep, goats and pigs, timber and sunken-floored huts built
// among and against Roman ruins, roofless Roman walls reused as enclosures, yards where
// spolia were broken up and burned for lime, threshing floors, middens, wells, and
// burials near the churches. This module decides, from a plot's outline and the free ground
// in it, where each of those things stands. It is a pure function of the plot's data (its
// own random stream), so the render worker, the collision pass, the props and the tools all
// see the same plan.

export type PlotKind =
  | 'verge' | 'orto' | 'vinea' | 'pratum' | 'ruina' | 'stabulum' | 'cortis' | 'hortulus'
  | 'pomarium' | 'casalinum' | 'calcaria' | 'coemeterium' | 'area';

export interface PlotInput {
  frontage?: Frontage;
  farm?: FarmId;
  pts: P2[]; kind: PlotKind; seed: number;
  /** Unwalled: a drawn cell or wide part of the lane spaces that the lanes run through; things keep clear of the way. */
  open?: boolean;
  /** Free ground: x, z, clearance (m to the edge, a lane's way or a house door), on a 1 m grid. */
  free?: number[];
  /** A well of the layout (its ground hole is cut by the chunk) standing in this plot. */
  well?: P2;
  /** For a burial ground: the church it lies beside (graves are laid out from that side). */
  church?: P2;
}

export interface Hut { x: number; z: number; w: number; d: number; ry: number;
  /** 'hut' a timber house with a shingled gable roof; 'sunken' a sunken-floored hut, low walls under a steep roof; 'shed' an open-fronted lean-to. */
  kind: 'hut' | 'sunken' | 'shed'; h: number; seed: number }
export interface Row { a: P2; b: P2 }
export interface PlotPlan {
  huts: Hut[];
  /** Dug beds (ridges of turned earth) along rows. */
  beds: Row[];
  /** Vine rows: stakes along the row and a pole tied across them. */
  vines: Row[];
  /** Fruit and nut trees (drawn by the tree field). */
  trees: { x: number; z: number; s: number }[];
  /** Wattle pens: closed rings with a gap. */
  pens: P2[][];
  graves: { x: number; z: number; ry: number; slab: boolean; marker: boolean }[];
  /** Roofless Roman walls: centre, length, height, rotation; open = a doorway or breach in the middle. */
  ruins: Remnant[];
  shells: Shell[];
  kiln?: { x: number; z: number; ry: number };
  floor?: { x: number; z: number; r: number };
  middens: { x: number; z: number; r: number }[];
  carts: { x:number; z:number; ry:number }[];
  woodpiles: { x: number; z: number; ry: number }[];
  /** Spoil: blocks and broken marble stacked for reuse or the kiln. */
  spoil: { x: number; z: number; ry: number }[];
  /** Scanned props (props.ts ids): tools, vessels, a few weeds. */
  props: { id: string; x: number; z: number; ry: number; s: number }[];
  /** Tussocks of grass and weeds on the unworked ground: x, z, size triples. */
  tufts: number[];
}

const empty = (): PlotPlan => ({ huts: [], beds: [], vines: [], trees: [], pens: [], graves: [], ruins: [], shells: [], middens: [], carts: [], woodpiles: [], spoil: [], props: [], tufts: [] });

/** The kinds that are given a plan here (courtyards and the small street gardens keep their own fill). */
export const PLANNED: ReadonlySet<PlotKind> = new Set<PlotKind>(['verge', 'orto', 'vinea', 'pratum', 'ruina', 'stabulum', 'pomarium', 'casalinum', 'calcaria', 'coemeterium', 'area']);

const cache = new Map<number, PlotPlan>();
export function planPlot(p: PlotInput): PlotPlan {
  const key = p.seed * 31 + p.pts.length;
  const hit = cache.get(key);
  if (hit) return hit;
  const plan = makePlan(p);
  reclaimRanges(plan,p.seed);
  if (cache.size > 4000) cache.clear();
  cache.set(key, plan);
  return plan;
}

function makePlan(p: PlotInput): PlotPlan {
  const out = empty();
  if (innerCourt(p.frontage)) return out;
  if (p.frontage) {
    const [x,z,ry,bay,d,n,repairs,district]=p.frontage;
    const rand=rng(p.seed);
    houseRow(out,x,z,ry,bay,d,n,rand);
    if(repairs) {
      repairRange(out,p.seed,repairs<0?n+repairs:0,Math.abs(repairs),'stores');
      for(const h of out.shells) if(h.use) {
        const choice=rand();
        h.use=choice<.27?'wool':choice<(district==='corso'||district==='forum'?.72:.43)?'stores':'household';
      }
    }
    return out;
  }
  if (p.farm) return farmPlan(p.farm, out);
  if (p.kind==='verge' && p.free) {
    const [x,z,r]=p.free;
    const rand=rng(p.seed), ry=-.375+(rand()<.5?Math.PI/2:0)+.14*(rand()-.5);
    if(r>=2.62) {
      houseRow(out,x,z,ry,(r-.48)*1.49,(r-.48)*1.26,1,rand);
    } else if(rand()<.37) out.trees.push({x,z,s:.89+rand()*.28});
    else if(rand()<.57) out.spoil.push({x,z,ry});
    else out.woodpiles.push({x,z,ry});
    for(let i=0;i<9;i++) out.tufts.push(x+(rand()-.5)*r,z+(rand()-.5)*r,1+rand());
    return out;
  }
  if (!PLANNED.has(p.kind) || !p.free || p.free.length < 9) return out;
  const rand = rng(p.seed * 13 + 7);
  const R = (a: number, b: number) => a + (b - a) * rand();
  const F = p.free;
  // Grid lookup of the free points (1 m cells).
  const grid = new Map<number, number>();
  const gk = (x: number, z: number) => (Math.round(x) + 4096) * 8192 + (Math.round(z) + 4096);
  for (let i = 0; i < F.length; i += 3) grid.set(gk(F[i], F[i + 1]), F[i + 2]);
  const taken: { x: number; z: number; r: number }[] = [];
  const ranges: {x:number;z:number;c:number;s:number;w:number;d:number}[] = [];
  const clearAt = (x: number, z: number) => {
    const c = grid.get(gk(x, z));
    if (c === undefined) return -1;
    let m = c;
    for (const t of taken) m = Math.min(m, Math.hypot(t.x - x, t.z - z) - t.r);
    for (const q of ranges) {
      const dx=x-q.x, dz=z-q.z;
      const u=Math.abs(dx*q.c-dz*q.s)-q.w, v=Math.abs(dx*q.s+dz*q.c)-q.d;
      m=Math.min(m,Math.max(u,v)-.89);
    }
    return m;
  };
  const area = F.length / 3;
  // The plot's long axis (rows of beds and vines follow it).
  let lx = 0, lz = 0, ll = 0;
  for (let k = 0; k < p.pts.length; k++) {
    const a = p.pts[k], b = p.pts[(k + 1) % p.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > ll) { ll = L; lx = (b[0] - a[0]) / L; lz = (b[1] - a[1]) / L; }
  }
  /** Nearest edge of the outline: its point, and the inward direction. */
  const edge = (x: number, z: number) => {
    let best = { d: Infinity, ex: 1, ez: 0, ix: 0, iz: 1 };
    let cx = 0, cz = 0;
    for (const q of p.pts) { cx += q[0] / p.pts.length; cz += q[1] / p.pts.length; }
    for (let k = 0; k < p.pts.length; k++) {
      const a = p.pts[k], b = p.pts[(k + 1) % p.pts.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < best.d) {
        const L = Math.sqrt(L2);
        let ix = -dz / L, iz = dx / L;
        if (ix * (cx - (a[0] + b[0]) / 2) + iz * (cz - (a[1] + b[1]) / 2) < 0) { ix = -ix; iz = -iz; }
        best = { d, ex: dx / L, ez: dz / L, ix, iz };
      }
    }
    return best;
  };
  /**
   * A free spot for something of radius r. `wall`: against the plot's edge (sheds and huts
   * stood against the yard wall), `centre`: well inside; otherwise anywhere.
   */
  const pick = (r: number, where: 'wall' | 'centre' | 'any' = 'any', tries = 60): { x: number; z: number } | null => {
    const n = F.length / 3;
    let best: { x: number; z: number; s: number } | null = null;
    for (let t = 0; t < tries; t++) {
      const i = Math.floor(rand() * n) * 3, x = F[i], z = F[i + 1];
      const c = clearAt(x, z);
      if (c < r + 0.3) continue;
      const s = where === 'wall' ? -(c - r) + rand() * 0.8 : where === 'centre' ? c + rand() * 2 : rand();
      if (!best || s > best.s) best = { x, z, s };
    }
    if (best) return { x: best.x, z: best.z };
    return null;
  };
  const take = (x: number, z: number, r: number) => taken.push({ x, z, r });

  // ---- a building against the edge
  const hut = (kind: Hut['kind'], w: number, d: number) => {
    const r = Math.hypot(w, d) / 2;
    const s = pick(r, p.open ? 'centre' : 'wall', 90);
    if (!s) return null;
    const e = edge(s.x, s.z);
    // Long side along the edge; the door (local +z) faces into the plot.
    const ry = Math.atan2(e.ix, e.iz);
    const h: Hut = { x: s.x, z: s.z, w, d, ry, kind, h: kind === 'sunken' ? R(0.8, 1.1) : kind === 'shed' ? R(2.1, 2.5) : R(2.2, 2.8), seed: Math.floor(rand() * 1e9) };
    out.huts.push(h);
    take(s.x, s.z, r + 0.6);
    return h;
  };
  const midden = () => { const s = pick(1.4, 'wall'); if (!s) return; const r = R(0.9, 1.4); out.middens.push({ x: s.x, z: s.z, r }); take(s.x, s.z, r + 0.2); };
  const woodpile = (near?: Hut | null) => {
    let s: { x: number; z: number } | null = null;
    if (near) {
      const c = Math.cos(near.ry), sn = Math.sin(near.ry);
      // beside the hut's end wall
      const ox = c * (near.w / 2 + 0.9), oz = -sn * (near.w / 2 + 0.9);
      if (clearAt(near.x + ox, near.z + oz) > 0.6) s = { x: near.x + ox, z: near.z + oz };
    }
    s ??= pick(0.9, 'wall');
    if (!s) return;
    out.woodpiles.push({ x: s.x, z: s.z, ry: near ? near.ry : R(0, 3.14) }); take(s.x, s.z, 0.9);
  };
  const prop = (id: string, x: number, z: number, s: number) => out.props.push({ id, x, z, ry: R(0, 6.28), s });
  const near = (h: Hut | null, ids: string[], n: number) => {
    if (!h) return;
    const c = Math.cos(h.ry), sn = Math.sin(h.ry);
    for (let i = 0; i < n; i++) {
      // in front of the door (local +z), a little to either side
      const u = R(-h.w / 2, h.w / 2), v = h.d / 2 + R(0.5, 1.3);
      const x = h.x + c * u + sn * v, z = h.z - sn * u + c * v;
      if (clearAt(x, z) > 0.2) prop(ids[Math.floor(rand() * ids.length)], x, z, 1);
    }
  };
  const trees = (n: number, room: number, where: 'wall' | 'any' = 'wall') => {
    for (let i = 0; i < n; i++) {
      const s = pick(room, where, 40);
      if (!s) return;
      out.trees.push({ x: s.x, z: s.z, s: R(0.8, 1.15) });
      take(s.x, s.z, room);
    }
  };
  /** Parallel rows across the plot's free ground, `gap` apart, kept `margin` from everything. */
  const rows = (gap: number, margin: number, minLen: number, maxRows = 99): Row[] => {
    const res: Row[] = [];
    const ux = lx, uz = lz, vx = -lz, vz = lx;
    let cx = 0, cz = 0;
    for (let i = 0; i < F.length; i += 3) { cx += F[i]; cz += F[i + 1]; }
    cx /= area; cz /= area;
    const off = rand() * gap;
    for (let v = -80 + off; v < 80 && res.length < maxRows; v += gap) {
      let run: number | null = null, last = 0;
      for (let u = -80; u <= 80.5; u += 0.5) {
        const x = cx + ux * u + vx * v, z = cz + uz * u + vz * v;
        const ok = u <= 80 && clearAt(x, z) >= margin;
        if (ok) { if (run === null) run = u; last = u; }
        else if (run !== null) {
          if (last - run >= minLen) res.push({ a: [cx + ux * run + vx * v, cz + uz * run + vz * v], b: [cx + ux * last + vx * v, cz + uz * last + vz * v] });
          run = null;
        }
      }
    }
    return res;
  };
  const weeds = (n: number, ids = ['weed_plant_02', 'nettle_plant', 'grass_medium_02']) => {
    for (let i = 0; i < n; i++) {
      const s = pick(0.4, 'wall', 12);
      if (s) prop(ids[Math.floor(rand() * ids.length)], s.x, s.z, ids[0].startsWith('grass') ? 0.9 : 2.6);
    }
  };
  /** Tussocks over the free ground not taken by anything, `dens` per m². */
  const tufts = (dens: number) => {
    for (let i = 0; i < F.length; i += 3) {
      if (rand() > dens) continue;
      const x = F[i] + R(-0.5, 0.5), z = F[i + 1] + R(-0.5, 0.5);
      if (clearAt(x, z) < 0.5) continue;
      if (out.beds.length && onRow(x, z)) continue;
      out.tufts.push(Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.round(R(0.9, 2.0) * 100) / 100);
    }
  };
  const onRow = (x: number, z: number) => out.beds.some((r) => {
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - r.a[0]) * dx + (z - r.a[1]) * dz) / L2));
    return Math.hypot(r.a[0] + dx * t - x, r.a[1] + dz * t - z) < 0.7;
  });
  if (p.well) take(p.well[0], p.well[1], 1.6);

  const big = area > 900, mid = area > 380;
  const working = p.kind !== 'coemeterium' && p.kind !== 'ruina' && p.kind !== 'calcaria';
  // Test complete tilted plans against the free raster, including interiors
  // (a diagonal road or well could cut right through a clear perimeter).
  // Prefer ranges with shared walls, then fit smaller single houses.
  function rangesInParcel() {
    const cells = [];
    for(let k=0;k<F.length;k+=3) if(F[k+2]>=1.55) cells.push(k);
    cells.sort((a,b)=>F[b+2]-F[a+2]);
    const axis = -Math.atan2(lz,lx) + R(-.046,.046);
    const cap = Math.ceil(area/31);
    for (const [n,bay,d] of [[3,R(4.1,5),R(4.5,6)], [2,R(3.8,4.8),R(3.6,4.9)],
                               [1,R(4.25,5.6),R(3.44,4.69)], [1,R(3.16,3.76),R(2.75,3.12)]]) {
      const w=bay*n, nu=Math.ceil(w/.83), nv=Math.ceil(d/.83);
      for(const k of cells) {
        if(out.shells.length>=cap) return;
        const x=F[k],z=F[k+1];
        if(clearAt(x,z)<Math.min(w,d)/2) continue;
        turn: for(const ry of [axis,axis+Math.PI/2]) {
          const c=Math.cos(ry),s=Math.sin(ry);
          for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
            const u=w*(i/nu-.5),v=d*(j/nv-.5);
            if(clearAt(x+c*u+s*v,z-s*u+c*v)<.68) continue turn;
          }
          // Put the doors on the side with the more open approach.
          const dx=s*(d/2+1.4),dz=c*(d/2+1.4);
          const flip=clearAt(x-dx,z-dz)>clearAt(x+dx,z+dz);
          houseRow(out,x,z,ry+(flip?Math.PI:0),bay,d,n,rand);
          ranges.push({x,z,c,s,w:w/2,d:d/2});
          break;
        }
      }
    }
  }
  if(p.open && working) rangesInParcel();
  switch (p.kind) {
    case 'orto': {
      // A kitchen garden: dug beds of winter greens (cabbage, leeks, beet), a tool shed
      // against the wall, fruit trees along the edges, a midden for the beds.
      const h = mid && !p.open ? hut('shed', R(3.2, 4.2), R(2.4, 2.9)) : null;
      woodpile(h);
      near(h, ['wooden_bucket_01', 'wicker_basket_02', 'wooden_bucket_02'], 2);
      trees(Math.min(8, Math.floor(area / 180)), 2.6);
      midden();
      out.beds = rows(1.6, 1.0, 2.5, 60);
      tufts(0.08);
      break;
    }
    case 'vinea': {
      // Vines trained on stakes in rows, with a pole tied along each row; a watchman's hut.
      const h = mid ? hut('hut', R(2.6, 3.2), R(2.4, 2.8)) : null;
      near(h, ['wicker_basket_02', 'wine_barrel_01'], 2);
      trees(Math.min(3, Math.floor(area / 500)), 2.4);
      out.vines = rows(2.0, 0.9, 3, 45);
      weeds(4);
      tufts(0.12);
      break;
    }
    case 'pomarium': {
      // An orchard of fruit and nut trees (walnut, fig, plum, apple: the seeds of Naples' dark
      // earth), grass under them, a shed.
      const h = mid && !p.open ? hut('shed', R(3, 3.8), R(2.2, 2.7)) : null;
      woodpile(h);
      trees(Math.min(18, Math.max(1, Math.floor(area / 55))), p.open ? 1.9 : 3.2, 'any');
      weeds(Math.min(6, Math.floor(area / 160)), ['grass_medium_02', 'weed_plant_02']);
      tufts(0.4);
      break;
    }
    case 'casalinum': {
      // A cluster of timber huts on open ground (the casalini and casaleni of the charters;
      // sunken-floored huts in Brescia and Rome), each with its yard: hearth, woodpile, a
      // wattle-fenced patch of greens, a midden.
      const n = area > 1400 ? 3 : area > 600 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const sunk = rand() < 0.45;
        const h = hut(sunk ? 'sunken' : 'hut', sunk ? R(3.6, 4.6) : R(4.2, 5.6), sunk ? R(3.0, 3.6) : R(3.4, 4.2));
        woodpile(h);
        near(h, ['stone_fire_pit', 'wooden_bucket_01', 'ceramic_pot', 'wicker_basket_02', 'folding_wooden_stool'], 3);
      }
      const g = pick(3.4, 'any');
      if (g) {
        const w = R(4, 6), d = R(3.5, 5), c = Math.cos(R(0, 3.14)), s = Math.sin(Math.acos(c));
        const ring: P2[] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [g.x + c * u - s * v, g.z + s * u + c * v]);
        out.pens.push(ring);
        take(g.x, g.z, Math.hypot(w, d) / 2 + 0.3);
        for (let v = -d / 2 + 0.8; v < d / 2 - 0.5; v += 1.1) out.beds.push({ a: [g.x + c * (-w / 2 + 0.6) - s * v, g.z + s * (-w / 2 + 0.6) + c * v], b: [g.x + c * (w / 2 - 0.6) - s * v, g.z + s * (w / 2 - 0.6) + c * v] });
      }
      if (!p.open) rangesInParcel();
      midden();
      trees(Math.min(3, Math.floor(area / 400)), 2.6);
      weeds(4);
      tufts(0.15);
      break;
    }
    case 'stabulum': {
      // Pens for sheep and goats (which outnumber pigs in Naples' bones of the 6th-8th
      // centuries), an open shed with a manger, the dung heap.
      const h = hut('shed', R(4.5, 6), R(2.8, 3.4));
      near(h, ['wooden_bucket_01', 'wooden_bucket_02', 'wicker_basket_02'], 2);
      const npen = big ? 2 : 1;
      for (let i = 0; i < npen; i++) {
        const w = R(7, Math.min(12, Math.sqrt(area) * 0.6)), d = R(5.5, Math.min(9, Math.sqrt(area) * 0.45));
        const g = pick(Math.hypot(w, d) / 2, 'any', 80);
        if (!g) break;
        const a = Math.atan2(lz, lx), c = Math.cos(a), s = Math.sin(a);
        out.pens.push([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [g.x + c * u - s * v, g.z + s * u + c * v] as P2));
        take(g.x, g.z, Math.hypot(w, d) / 2 + 0.3);
      }
      if (!p.open) rangesInParcel();
      midden();
      trees(Math.min(2, Math.floor(area / 600)), 2.6);
      weeds(3);
      tufts(0.12);
      break;
    }
    case 'pratum':
    case 'area': {
      // Meadow; on many, a threshing floor of beaten earth and stones.
      if (p.kind === 'area' || (mid && rand() < 0.5)) {
        const s = pick(5, 'centre', 80);
        if (s) { out.floor = { x: s.x, z: s.z, r: R(3.8, 4.8) }; take(s.x, s.z, out.floor.r + 1.2); }
      }
      // A loading place on the meadow edge, where a cart can be
      // turned clear of the threshing floor. Never build over the grass.
      if (!p.open && area>160) {
        // The north meadow has a level pull-in between its floor and
        // the curtain. Keep the shared approach on the south clear.
        const pullIn = p.seed===118330732 && clearAt(-102,-290)>2.15;
        const q=pullIn ? {x:-102,z:-290} : pick(1.9,'wall',80);
        if(q){
          const e=edge(q.x,q.z);
          const ry=pullIn ? .41 : -Math.atan2(e.ez,e.ex)+R(-.32,.32);
          out.carts.push({...q,ry});
          take(q.x,q.z,1.96);
        }
      }
      if (mid && !p.open) { const h = hut('shed', R(3.4, 4.2), R(2.4, 2.8)); woodpile(h); }
      trees(Math.min(8, Math.max(1, Math.floor(area / 160))), p.open ? 1.9 : 2.8, 'any');
      // Fit a hurdle fold to spare grass after reserving the shed, cart,
      // threshing floor and fruit trees. Leave common ways unfenced.
      if (p.kind === 'pratum' && !p.open && area >= 190) {
        const q = pick(4.1, 'wall', 200);
        if (q) {
          out.pens.push([[-3.2,-2.5],[3.2,-2.5],[3.2,2.5],[-3.2,2.5]].map(
            ([u,v]): P2 => [q.x+lx*u-lz*v, q.z+lz*u+lx*v]));
          take(q.x,q.z,4.1);
        }
      }
      weeds(Math.min(6, Math.floor(area / 150)), ['grass_medium_02', 'weed_plant_02', 'nettle_plant']);
      tufts(0.5);
      break;
    }
    case 'ruina':
    case 'calcaria': {
      // Reserve the kiln before subdividing the usable ground.
      if (p.kind === 'calcaria') {
        const k = pick(2.6, 'any', 80);
        if (k) { out.kiln = { x: k.x, z: k.z, ry: R(0, 6.28) }; take(k.x, k.z, 2.6); }
        rangesInParcel();
        for (let i = 0; i < 3; i++) { const q = pick(1.2, 'any'); if (q) { out.spoil.push({ x: q.x, z: q.z, ry: R(0, 3.14) }); take(q.x, q.z, 1.2); } }
        woodpile(null); woodpile(null);
      } else {
        rangesInParcel();
        for (let i = 0; i < 2; i++) { const q = pick(1.2, 'any'); if (q) { out.spoil.push({ x: q.x, z: q.z, ry: R(0, 3.14) }); take(q.x, q.z, 1.2); } }
      }
      midden();
      trees(Math.min(2, Math.floor(area / 500)), 2.4);
      for (let i = 0; i < Math.min(5, area / 150); i++) {
        const q = pick(0.5, 'any', 10);
        if (q) prop(rand() < 0.55 ? 'nettle_plant' : 'fern_02', q.x, q.z, 2.8);
      }
      tufts(0.4);
      break;
    }
    case 'coemeterium': {
      // Graves near the church: rows west-east, heads to the west; slab-covered cists and earth
      // mounds, a few marked by a small stone. The rest of the cell is the church's garden.
      const ch = p.church;
      const ry0 = Math.PI / 2; // graves lie along x (west-east)
      let n = 0;
      const pts: { x: number; z: number; d: number }[] = [];
      for (let i = 0; i < F.length; i += 3) if (F[i + 2] >= 1.6) pts.push({ x: F[i], z: F[i + 1], d: ch ? Math.hypot(F[i] - ch[0], F[i + 1] - ch[1]) : 0 });
      pts.sort((a, b) => a.d - b.d);
      const maxG = Math.min(28, Math.floor(area / 14));
      for (const q of pts) {
        if (n >= maxG) break;
        // on a 1.4 (across) x 2.8 (along) lattice
        if (Math.round(q.x) % 3 !== 0 || Math.round(q.z) % 2 !== 0) continue;
        if (clearAt(q.x, q.z) < 1.3) continue;
        const slab = rand() < 0.45;
        out.graves.push({ x: q.x + R(-0.15, 0.15), z: q.z + R(-0.15, 0.15), ry: ry0 + R(-0.06, 0.06), slab, marker: rand() < 0.3 });
        take(q.x, q.z, 1.05);
        n++;
      }
      trees(1, 2.6);
      const rest = rows(1.5, 1.2, 2.5, 14);
      out.beds = rest;
      weeds(3, ['grass_medium_02', 'weed_plant_02']);
      tufts(0.2);
      break;
    }
  }
  // Use the largest surviving gaps first. Breaking a tall Roman wall down
  // leaves stubs, column drums and work piles even in narrow parcels.
  if (working && !out.beds.length && !out.vines.length) {
    for (let i=0;i<Math.ceil(area/74);i++) {
      const q=pick(1.32,'centre',55);
      if(!q) break;
      const {x,z}=q;
      const a=Math.min(3.1,clearAt(x,z)-.18), ry=-Math.atan2(lz,lx)+(rand()<.5?Math.PI/2:0);
      if(rand()<.51) out.trees.push({x,z,s:R(.7,1.05)});
      else out.spoil.push({x,z,ry});
      take(x,z,a);
    }
    if(!taken.length && !ranges.length) {
      let k=0;
      for(let i=3;i<F.length;i+=3) if(F[i+2]>F[k+2]) k=i;
      if(F[k+2]>=.78) {
        out.woodpiles.push({x:F[k],z:F[k+1],ry:-Math.atan2(lz,lx)});
        take(F[k],F[k+1],.86);
      }
    }
  }
  // Remaining pockets take sorted stone, split fuel and small groups
  // of domestic objects. Keep the churchyards and planted rows intact.
  if (working && !out.beds.length && !out.vines.length) {
    for (let i = 0; i < Math.min(16, Math.ceil(area / 63)); i++) {
      const q = pick(1.05, 'wall', 48);
      if (!q) break;
      const e = edge(q.x, q.z);
      const ry = -Math.atan2(e.ez, e.ex);
      if (rand() < .45) out.woodpiles.push({ x:q.x, z:q.z, ry });
      else out.spoil.push({ x:q.x, z:q.z, ry });
      take(q.x, q.z, 1.11);
    }
    for (let i = 0; i < Math.min(5, Math.ceil(area / 165)); i++) {
      const q = pick(.47, 'wall', 40);
      if (!q) break;
      const e = edge(q.x,q.z);
      prop(rand() < .45 ? 'wicker_basket_02' : 'wooden_bucket_01', q.x,q.z,R(.82,1.08));
      prop('nettle_plant',q.x+.42*e.ex,q.z+.42*e.ez,R(1.3,2.4));
      take(q.x,q.z,.6);
    }
  }
  return out;
}

// Only the high pieces are solid. Low chips stay walkable.
export function yardStacks(plan: PlotPlan) {
  const solids = plan.woodpiles.map(q=>({...q,w:.9,d:.81,h:.7}));
  for(const q of plan.carts) solids.push({...q,w:1.32,d:1.06,h:.84});
  if (plan.kiln) for (const q of plan.spoil) {
    if (Math.sin(q.x*3.2+q.z*1.3)>-.28) solids.push({...q,w:.56,d:.56,h:1.2});
  }
  return solids;
}

/** Footprints of the solid things in a plot (huts, ruin walls, kiln): for tools that check where a person can stand. */
export function plotSolids(p: PlotInput): P2[][] {
  const plan = planPlot(p), out: P2[][] = [];
  const rect = (x: number, z: number, w: number, d: number, ry: number): P2[] => {
    const c = Math.cos(ry), s = Math.sin(ry);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v] as P2);
  };
  const block=innerCourt(p.frontage,p.seed);
  if(block) {
    const {w,d,x,z,ry,seed,repairs}=block;
    const c=Math.cos(ry),s=Math.sin(ry);
    const plots=courtPlan(w,d,block.lots!,seed,!!repairs,repairs);
    for(const i of plots.keys()) for(const [[a,b],[u,v]] of courtLines(plots,i)){
      const m=(a+u)/2,t=(b+v)/2;
      out.push(rect(x+c*m+s*t,z-s*m+c*t,Math.hypot(u-a,v-b),.71,ry-Math.atan2(v-b,u-a)));
    }
    return out;
  }
  const disc = (x: number, z: number, r: number): P2[] => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * r, z + Math.sin(i * 0.628) * r] as P2);
  for (const h of plan.huts) out.push(rect(h.x, h.z, h.w, h.d, h.ry));
  for (const r of plan.ruins) {
    if(!r.open) out.push(rect(r.x, r.z, r.L, .7, r.ry));
    else for (const sign of [-1,1]) {
      const offset=sign*(r.L+r.open)/4;
      out.push(rect(r.x+Math.cos(r.ry)*offset, r.z-Math.sin(r.ry)*offset, (r.L-r.open)/2,.7,r.ry));
    }
  }
  for (const q of yardStacks(plan)) out.push(rect(q.x,q.z,q.w,q.d,q.ry));
  if (plan.kiln) out.push(disc(plan.kiln.x, plan.kiln.z, 1.9));
  return out;
}


// The eastern yards supply the court. Restore complete runs of adjacent
// rooms on the old footings. Never split or double their shared walls.
// The numbers index contiguous bays of the registered plot's seeded plan.
export const ranges: [number,number,number,NonNullable<Shell['use']>][] = [
  [538456819,3,3,'tack'], [499892867,6,3,'tack'], [499892867,9,3,'stores'],
  [2887670,3,3,'stores'], [19097863,2,1,'wool'], [19240405,0,2,'stores'],
  [19311676,0,3,'wool'], [19485894,0,2,'wool'], [1000930692,0,1,'stores'],
];
function reclaimRanges(plan:PlotPlan,seed:number){
  for(const [id,start,count,use] of ranges){
    if(id!==seed)continue;
    repairRange(plan,seed,start,count,use);
  }
}
function repairRange(plan:PlotPlan,seed:number,start:number,count:number,use:NonNullable<Shell['use']>) {
  const homes=plan.shells.slice(start,start+count);
  if(homes.length!==count)return;
  const front=2.73+(seed%8)*.047;
  for(const home of homes){
    const {x,z,ry,w,d}=home,c=Math.cos(ry),s=Math.sin(ry);
    const onLeft=(room:Shell)=>(room.x-x)*c-(room.z-z)*s;
    home.outerLeft=!homes.some(room=>onLeft(room)<-.01);
    home.outerRight=!homes.some(room=>onLeft(room)>.01);
    home.use=use; home.roof=1; home.h=front+.31*d;
    for(const wall of plan.ruins){
      const u=(wall.x-x)*c-(wall.z-z)*s,v=(wall.x-x)*s+(wall.z-z)*c;
      if(wall.profile==='return' && Math.abs(v)<.001 && Math.abs(Math.abs(u)-w/2)<.001){
        wall.rebuilt=true;wall.h=home.h;wall.end=front;
      }
      if(Math.abs(u)>.001 || Math.abs(Math.abs(v)-d/2)>.001)continue;
      if(wall.profile==='gable'){wall.rebuilt=true;wall.h=home.h;wall.window=true;}
      if(wall.profile==='front'){wall.rebuilt=true;wall.h=front;wall.lintel=true;}
    }
  }
}
