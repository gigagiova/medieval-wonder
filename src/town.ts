import { hippedRoof, fitsGable } from './arch/hips';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, rng, DETAIL } from './builder';
import type { MatName } from './materials';
import { fragment } from './arch/remains';
import { arcadeGeo } from './shapes';
import { brazier } from './lights';
import { Acc, Frame, box as kbox, voussoirs } from './arch/kit';
import { tiledGable, tiledLeanTo } from './arch/roof';
import { FARMS } from './benevento/farmsteads';
import { byCourt } from './benevento/trescene';
import { facade } from './arch/facade';
import { planFront, buildFront, sideFace, sideLine } from './arch/dress';
import { withStream } from './arch/kit';

// ART DIRECTION. Early-medieval Lombard Italy built from the bones of a
// Roman town: the alleys of Spello, Bevagna, Civita di Bagnoregio, Bobbio,
// Cividale. Heavy, rough, hand-made, asymmetric masonry; deep shadows in thick
// walls; few, small openings with deep reveals; arches of separate voussoirs;
// timber where stone ran out; everything patched, reused, sagging. Under a
// grey overcast dusk the eye reads silhouette and depth before texture, so
// every element must show THICKNESS and LAYERS: reveals, sills, lintels,
// quoins, jetties, tile courses, rafter ends. No two houses alike.
//
// The packed Lombard town: a few crooked lanes and many narrow alleys,
// houses wall to wall on every side, rooms bridging the alleys on arches.
// Everything is laid out on a 0.5 m occupancy raster so nothing intrudes
// into the streets and every scrap of land between them gets built on.

let rand = rng(777);
/** Restart this module's random sequence. */
export function reseedTown(seed: number) { rand = rng(seed); }
export const townSeed = () => rand.state();
const R = (a: number, b: number) => a + (b - a) * rand();

type V2 = THREE.Vector2;
const V = (x: number, z: number) => new THREE.Vector2(x, z);

/** A house plot: footprint quad (front edge c[0]→c[1] on the street when `front`), eaves height, street width in front. */
export interface Lot { party?: boolean[]; c: V2[]; front?: { a: V2; b: V2; out: V2 }; h: number; street?: number; seed?: number; form?: 'tower' | 'ruin'; side?: [number, number][] }

const ryOf = (e: V2) => Math.atan2(-e.y, e.x); // local +x → e

/** Mesh resolution of house walls in metres. */
const WALL_STEP = 0.8;

/**
 * Walls of a prism over polygon c, from y0 to y0 + h, as indexed grids (one per
 * side, so corners stay creased) that the displacement field can bend.
 */
export function prismWalls(c: V2[], y0: number, h: number, step = WALL_STEP, skip = -1, round = 0.14) {
  let cx = 0, cz = 0;
  for (const p of c) { cx += p.x / c.length; cz += p.y / c.length; }
  const n = c.length;
  // Rounded corners: for corner k, the arc centre, tangent distance and the
  // outward bisector. Both walls meeting there land on the same arc.
  const corner = c.map((P, k) => {
    const A = c[(k + 1) % n], B = c[(k + n - 1) % n];
    const eA = A.clone().sub(P).normalize(), eB = B.clone().sub(P).normalize();
    const phi = Math.acos(THREE.MathUtils.clamp(eA.dot(eB), -1, 1));
    const r = Math.min(round, 0.3 * Math.min(P.distanceTo(A), P.distanceTo(B)) * Math.tan(phi / 2));
    const bis = eA.clone().add(eB).normalize();
    const C = P.clone().addScaledVector(bis, r / Math.sin(phi / 2));
    return { P, eA, eB, r, dT: r / Math.tan(phi / 2), C, bo: bis.clone().negate() };
  });
  /** Point at distance t from corner k along the wall that leaves it in direction e. */
  const arc = (k: number, e: V2, t: number) => {
    const q = corner[k];
    if (q.r < 1e-3 || t >= q.dT) return q.P.clone().addScaledVector(e, t);
    const other = e === q.eA ? q.eB : q.eA;
    const nrm = other.clone().sub(e.clone().multiplyScalar(other.dot(e))).normalize().negate();
    // Spherical interpolation from the wall's normal (at the tangent point)
    // to the outward bisector (at the corner itself).
    const s = 1 - t / q.dT;
    const om = Math.acos(THREE.MathUtils.clamp(nrm.dot(q.bo), -1, 1));
    const ang = om * s;
    const w1 = om > 1e-4 ? Math.sin(om - ang) / Math.sin(om) : 1 - s, w2 = om > 1e-4 ? Math.sin(ang) / Math.sin(om) : s;
    return q.C.clone().add(new THREE.Vector2(nrm.x * w1 + q.bo.x * w2, nrm.y * w1 + q.bo.y * w2).multiplyScalar(q.r));
  };
  const pos: number[] = [], idx: number[] = [];
  const nv = Math.max(1, Math.ceil(h / step));
  // Winding from the polygon's signed area (right for concave footprints too).
  let area2 = 0;
  for (let k = 0; k < n; k++) { const a = c[k], b = c[(k + 1) % n]; area2 += a.x * b.y - b.x * a.y; }
  for (let k = 0; k < n; k++) {
    if (k === skip) continue;
    const a = c[k], b = c[(k + 1) % n];
    const L = a.distanceTo(b);
    if (L < 0.05) continue;
    const e = b.clone().sub(a).normalize();
    const ka = k, kb = (k + 1) % n;
    const dA = corner[ka].dT, dB = corner[kb].dT;
    // Columns: densely round each corner, ~step apart in between.
    const U: number[] = [0, dA * 0.4, dA * 0.75];
    const mid = Math.max(1, Math.ceil((L - dA - dB) / step));
    for (let i = 0; i <= mid; i++) U.push(dA + ((L - dA - dB) * i) / mid);
    U.push(L - dB * 0.75, L - dB * 0.4, L);
    const cols = U.filter((u, i) => i === 0 || u - U[i - 1] > 1e-3).map((u) =>
      u <= dA ? arc(ka, corner[ka].eA, u)
        : u >= L - dB ? arc(kb, corner[kb].eB, L - u)
          : a.clone().addScaledVector(e, u));
    const nu = cols.length - 1;
    const flip = area2 > 0;
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (const p of cols) pos.push(p.x, y0 + (h * j) / nv, p.y);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const p00 = base + j * (nu + 1) + i, p10 = p00 + 1, p01 = p00 + nu + 1, p11 = p01 + 1;
      if (flip) idx.push(p00, p11, p10, p00, p01, p11);
      else idx.push(p00, p10, p11, p00, p11, p01);
    }
  }
  const g0 = new THREE.BufferGeometry();
  g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g0.setIndex(idx);
  // Weld the walls at the corners so the shading flows round them.
  const g = mergeVertices(g0, 1e-3);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/** A packed town house built on a (possibly skewed) quad footprint. */
export function buildHouse(b: Builder, lot: Lot, draw: (...args: Parameters<typeof houseRoof>) => void = houseRoof) {
  const { h } = lot;
  let c = lot.c;
  const base = -0.3;
  if (lot.form === 'ruin') { ruinHouse(b, lot); return; }
  const tower = lot.form === 'tower';
  let lower: MatName = rand() < 0.7 ? 'rubble' : 'brick';
  let upper: MatName = rand() < 0.45 ? lower : (['rubble', 'brick', 'plaster', 'wood'] as MatName[])[Math.floor(rand() * 4)];
  // A tower house is one mass of stone from the footing to the eaves.
  if (tower) { if (lower === 'brick' && rand() < 0.5) lower = 'rubble'; upper = lower; }
  let h1 = Math.min(h, R(2.8, 3.6));
  const acc = new Acc();
  const front = lot.front;
  const seed = lot.seed ?? 1;
  // What stands in the street in front: an outside stair to the upper floor
  // (then the floor is at its landing), woodpiles, benches, jars, a cart.
  const fp = front ? planFront(front, lot.street ?? 2, h, seed) : null;
  if (fp?.stair) h1 = Math.min(h - 1.6, fp.stair.hL);
  // Too little height for a second wall course. Continue the ground
  // floor to the eaves so the sides and rear close against the roof.
  if (h <= h1 + .5) { h1 = h; upper = lower; }
  const centreFront = c[0].clone().lerp(c[1], .5);
  const lombard = !tower && byCourt(centreFront.x, centreFront.y);
  if (lombard && h-h1 > 1.24) upper = rng(seed*47+9)() < .29 ? 'wood' : 'plaster';
  // One plain prism is the whole house as far as collision goes. The street
  // front is a separate thick panel with real openings (see facade()).
  // Back buildings are seen across yards and over roofs, never at arm's length: a coarser grid.
  const step = DETAIL.mid ? 3.2 : front || lot.side ? WALL_STEP : 1.6;
  b.add(prismWalls(c, base, h1 - base, step, front ? 0 : -1), lower, undefined, true, true, false, prismWalls(c, base, h - base, 1e9));
  if (h > h1 + 0.5) b.add(prismWalls(c, h1, h - h1, step, front ? 0 : -1), upper, undefined, false, true);
  let jetty = 0;
  if (front) {
    const width = lot.street ?? 2;
    jetty = facade(b, acc, { a: front.a, b: front.b, out: front.out, base, h1, h: Math.max(h, h1 + 0.01), lower, upper, street: width, lamp: rand() < 0.28, stair: fp?.stair, seed, lombard });
    withStream(seed * 11 + 4, () => buildFront(b, acc, front, fp!, seed));
    if (jetty > 0) c = c.map((p, i) => (i < 2 ? p.clone().addScaledVector(front.out, jetty) : p));
  } else {
    backWindows(acc, c, base, h, lower);
  }
  // Side and back walls that stand on a lane: windows, doors and street things there too.
  for (const [k, w] of lot.side ?? []) {
    withStream(seed * 13 + k * 7 + 1, () => sideFace(b, acc, sideLine(lot.c, k), w, h, h1, lower, seed + k * 101, (p) => b.lamp('window', p), lombard));
  }
  // Bounds of a skew quad can extend metres through the next house.
  // Follow the traced perimeter and the short returns of the jetty.
  const hip = !fitsGable(lot.c) || tower || !!lot.party;
  const ring = hip && jetty ? [c[0],c[1],...lot.c.slice(1),lot.c[0]] : c;
  const party = jetty && lot.party
    ? [lot.party[0],lot.party[1],...lot.party.slice(1),lot.party.at(-1)!] : lot.party;
  draw(b,acc,ring,lot,upper,lombard,hip,party);
  acc.flush(b);
}

// The offline skeleton baker and roof checks need this same upper-storey
// outline, after the seeded facade has chosen its jetty.
export function houseRoof(b: Builder, acc: Acc, c: V2[], lot: Lot, upper: MatName,
                          lombard: boolean, hip: boolean, party?: boolean[]) {
  const { h, front } = lot;
  if (hip) {
    hippedRoof(acc, c, h, lombard ? .565 : front ? .42 : .5,
      R(.3,.45)+(lombard && front ? .105 : 0), !!front, party);
    return 'hip';
  }
  // Roof over the footprint's oriented bounds, ridge along or across the street.
  const e = c[1].clone().sub(c[0]).normalize();
  const n = V(-e.y, e.x);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const p of c) {
    const u = p.dot(e), w = p.dot(n);
    minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    minV = Math.min(minV, w); maxV = Math.max(maxV, w);
  }
  const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
  const centre = e.clone().multiplyScalar(cu).addScaledVector(n, cv);
  const lenU = maxU - minU, lenV = maxV - minV;
  const gm: MatName = upper === 'wood' ? 'plaster' : upper;
  // Sheds, stables and the poorer back houses are often shingled (scandulae);
  // old roofs sag more along the ridge.
  const shU = rand(), sagU = rand();
  const shingle = shU < (lombard ? .36 : front ? 0.06 : h < 6 ? 0.3 : 0.12);
  // Light roofs on cottages and farmsteads. Leave the shop streets,
  // towers, upper-storey houses and broad spans to tile and shingles.
  const farm = h < 3.5 && FARMS.some(f=>Math.hypot(centre.x-f.x,centre.y-f.z)<1);
  const thatch = farm || (h<4.5 && Math.min(lenU,lenV)<6.4 && (!front || (lot.street??2)<3.6) &&
    shU < (front ? .27 : .58));
  const opts = { thatch, pitch: front ? 0.37 : 0.55, course: front ? 0.52 : 1.0, smoke: rand() < 0.18, gableMat: gm, shingle, sag: .122 + sagU * .31, seg: front ? 3 : 2, street: front ? [front.out.x, front.out.y] as [number, number] : undefined };
  if (rand() < 0.16 && !thatch) {
    const ryL = ryOf(e) + (rand() < 0.5 ? 0 : Math.PI), run = lenV + 0.6, hLow = h + .045, hHigh = hLow + run * .28;
    tiledLeanTo(acc, lenU + 0.5, run, hHigh, hLow, centre.x, centre.y, ryL, opts.pitch);
    // The walls carried up under the slope to its boards (high side and the
    // two raking ends): without them the house stood open under its roof.
    const zx = Math.sin(ryL), zz = Math.cos(ryL), mid = new THREE.Vector3(centre.x, h + 0.5, centre.y);
    const under = (q: V2) => hHigh + (hLow - hHigh) * (((q.x - centre.x) * zx + (q.y - centre.y) * zz) + run / 2) / run - .056;
    for (let k = 0; k < c.length; k++) {
      const a = c[k], q = c[(k+1)%c.length];
      const n = Math.ceil(a.distanceTo(q)/1.25);
      const at = (j:number,top:boolean) => {
        const p = a.clone().lerp(q,j/n);
        return new THREE.Vector3(p.x,top ? under(p) : h-.05,p.y);
      };
      for(let j=0;j<n;j++)acc.quad(gm,at(j,false),at(j+1,false),at(j+1,true),at(j,true),mid);
    }
    return 'lean';
  } else if (lenU > lenV || (!thatch && rand() < 0.3)) {
    tiledGable(b, acc, lenU, lenV, lenV * (R(0.22, 0.326) + (lombard ? .085 : 0)), centre.x, h, centre.y, ryOf(e), R(0.42, 0.76), opts);
  } else {
    tiledGable(b, acc, lenV, lenU, lenU * (R(0.22, 0.326) + (lombard ? .085 : 0)), centre.x, h, centre.y, ryOf(n), R(0.42, 0.76), opts);
  }
  return thatch ? 'thatch' : shingle ? 'shingle' : 'gable';
}

/**
 * A house that has fallen in: its walls stand to a ragged height, the roof is
 * gone, rubble inside.
 */
function ruinHouse(b: Builder, lot: Lot) {
  const c = lot.c, n = c.length;
  let cx = 0, cz = 0;
  for (const p of c) { cx += p.x / n; cz += p.y / n; }
  const m: MatName = rand() < 0.65 ? 'rubble' : 'brick';
  const acc = new Acc();
  for (let k = 0; k < n; k++) {
    const a = c[k], q = c[(k + 1) % n];
    const L = a.distanceTo(q);
    if (L < 0.6) continue;
    const e = q.clone().sub(a).normalize();
    let inw = V(-e.y, e.x);
    if (inw.dot(V(cx - a.x, cz - a.y)) < 0) inw = inw.negate();
    const T = 0.55;
    const mid = a.clone().add(q).multiplyScalar(0.5).addScaledVector(inw, T / 2);
    // A doorway in one wall now and then; some walls almost gone.
    const hw = lot.h * R(0.45, 1.0) * (rand() < 0.2 ? 0.4 : 1);
    const door = L > 2.6 && rand() < 0.35;
    fragment(b,acc,{x:mid.x,z:mid.y,L:L+.16,h:hw,ry:ryOf(e),brick:m==='brick',
      open:door?R(1.18,1.62):0,lintel:door&&hw>2.45,window:!door&&hw>2.87&&L>2.6},T);
  }
  const f = Frame.facade(cx, cz, 1, 0, 0, 1);
  for (let i = 0; i < 4; i++) kbox(acc, m, f, R(-1.5, 1.5), 0.1, R(-1.5, 1.5), R(0.4, 1.0), R(0.2, 0.45), R(0.4, 0.9), 0.15);
  acc.flush(b);
}

/** Back buildings: a few small dark windows and putlog holes on their walls. */
function backWindows(acc: Acc, c: V2[], base: number, h: number, m: MatName) {
  let cx = 0, cz = 0;
  for (const p of c) { cx += p.x / c.length; cz += p.y / c.length; }
  for (let k = 0; k < c.length; k++) {
    if (rand() < 0.45) continue;
    const a = c[k], bb = c[(k + 1) % c.length];
    const L = a.distanceTo(bb);
    if (L < 1.5) continue;
    const e = bb.clone().sub(a).normalize();
    let out = V(-e.y, e.x);
    if (out.dot(V(a.x - cx, a.y - cz)) < 0) out = out.negate();
    const f = Frame.facade(a.x, a.y, e.x, e.y, out.x, out.y);
    for (let i = 0; i < Math.max(1, Math.floor(L / 3)); i++) {
      if (rand() < 0.4) continue;
      const u = R(0.5, L - 0.5), v = R(1.4, Math.max(1.5, h - 1.2));
      kbox(acc, 'iron', f, u, v, 0.02, R(0.18, 0.3), R(0.25, 0.4), 0.02);
      kbox(acc, m === 'brick' ? 'block' : 'wood', f, u, v + 0.3, 0.05, 0.4, 0.07, 0.05, 0.01);
    }
    void base;
  }
}

/**
 * Rooms bridging lanes on arches (pontili) and thin flying arches braced
 * between facing walls. The layout decides where (both sides built up).
 */
export interface BridgeSpec { x: number; z: number; dx: number; dz: number; w: number; pontile: boolean; main: boolean }
/** Where pontili stand (x, z, yaw looking along the lane), for debugging views. */
export const BRIDGE_SPOTS: { x: number; z: number; yaw: number; pontile: boolean }[] = [];

export function buildBridge(b: Builder, sp: BridgeSpec) {
  const a = { p: V(sp.x, sp.z), d: V(sp.dx, sp.dz).normalize() };
  const s = { w: sp.w, main: sp.main };
  const n = V(-a.d.y, a.d.x);
  const ry = ryOf(n);
  const span = s.w + 2.0;
  const acc = new Acc();
  // Frame on the bridge's face: u across the lane, w along the lane.
  const mk = (side: number, depth: number) => {
    const o = a.p.clone().addScaledVector(n, -span / 2).addScaledVector(a.d, side * depth / 2);
    const dz = a.d.clone().multiplyScalar(side);
    const ux = n.x, uz = n.y;
    const rh = (-uz) * dz.x + ux * dz.y; // (u × up)·w with up = y
    return rh >= 0 ? Frame.facade(o.x, o.y, ux, uz, dz.x, dz.y)
      : Frame.facade(o.x + n.x * span, o.y + n.y * span, -ux, -uz, dz.x, dz.y);
  };
  const stoneM: MatName = rand() < 0.5 ? 'block' : 'brick';
  const pont = sp.pontile;
  BRIDGE_SPOTS.push({ x: a.p.x, z: a.p.y, yaw: Math.atan2(-a.d.x, -a.d.y), pontile: pont });
  if (pont) {
    // Pontile: a room carried on a vaulted passage.
    const depth = R(2.2, 4.0), spring = R(2.4, 2.9), top = spring + s.w / 2 + R(2.6, 3.6);
    const m: MatName = rand() < 0.5 ? 'rubble' : 'brick';
    b.geo(m, arcadeGeo(span, top, depth, 1, s.w + 0.1, spring), a.p.x, -0.2, a.p.y, ry);
    for (const side of [-1, 1]) {
      const f = mk(side, depth);
      voussoirs(acc, m==='brick'?m:stoneM, f, span / 2, spring - 0.2 + 0.2, (s.w + 0.1) / 2, (s.w + 0.1) / 2 + R(0.32, 0.45), -0.08, 0.02, 0, Math.PI, stoneM === 'brick' ? 0.075 : 0.2);
      // Corbel course under the room, a window with shutters.
      const yb = spring + s.w / 2 + 0.55;
      for (let u = 0.25; u < span - 0.2; u += R(0.38, 0.5)) kbox(acc, stoneM, f, u, yb, 0.08, 0.08, 0.1, 0.1, 0.01);
      kbox(acc, 'block', f, span / 2, yb + 0.15, 0.06, span / 2, 0.06, 0.08, 0.01);
      if (rand() < 0.75) {
        const ww = R(0.45, 0.65), u0 = R(0.6, span - 0.6 - ww), v0 = yb + R(0.7, 1.1);
        kbox(acc, rand() < 0.35 ? 'window' : 'iron', f, u0 + ww / 2, v0 + 0.35, -0.12, ww / 2, 0.38, 0.01);
        voussoirs(acc, 'brick', f, u0 + ww / 2, v0 + 0.7, ww / 2, ww / 2 + 0.22, -0.05, 0.015, 0, Math.PI, 0.075);
        kbox(acc, 'block', f, u0 + ww / 2, v0 - 0.05, 0.02, ww / 2 + 0.1, 0.05, 0.12, 0.01);
        for (const half of [0, 1]) kbox(acc, 'wood', f, u0 + ww * (0.25 + half * 0.5), v0 + 0.35, -0.05, ww / 4 - 0.01, 0.36, 0.025, 0.004);
      }
    }
    tiledGable(b, acc, span, depth, 0.7, a.p.x, top - 0.2, a.p.y, ry, 0.35, { gableMat: m, pitch: 0.36 });
  } else {
    // Flying arch of voussoirs bracing the two walls apart, with a thin spandrel.
    const y0 = R(3.4, 5.8);
    const depth = R(0.45, 0.65);
    const f = mk(1, depth);
    const r0 = (s.w + 0.1) / 2;
    const f2 = new Frame(f.o.clone().setY(y0), f.x, f.y, f.z);
    voussoirs(acc, rand() < 0.6 ? 'brick' : 'block', f2, span / 2, 0, r0, r0 + 0.38, -depth, 0, 0, Math.PI, rand() < 0.6 ? 0.075 : 0.22);
    b.geo('rubble', arcadeGeo(span - 0.4, r0 + 0.7, depth * 0.85, 1, s.w + 0.86, 0.01), a.p.x, y0, a.p.y, ry, false);
  }
  acc.flush(b);
}
