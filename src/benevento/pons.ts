import * as THREE from 'three';
import { Builder, rng } from '../builder';
import type { MatName } from '../materials';
import { Acc, reseedKit } from '../arch/kit';
import { fastTerrain } from '../displace';
import { placeProp, type PropId } from '../props';
import { markReadable } from './readables';
import type { P2 } from './geo';

// The Ponte Leproso (pons marmoreus "de Leprosis"), the Appia's bridge over
// the Sabato south-west of the town, as it stood c. 700.
//
// Its classical form after Meomartini's survey (1889; summarised in the
// it.wikipedia article "Ponte Leproso"): five equal semicircular arches of
// 8.70 m on four piers 5 m thick along the bridge and 7.50 m through, with a
// triangular cutwater upstream and none downstream; the arches spring from a
// projecting cornice 60 cm high; everything in "pseudisodomic" work of big,
// roughly bossed limestone blocks (hence "marmoreus"), the arch rings of
// great wedge-shaped voussoirs; a horizontal roadway reached by ramps on
// embankment walls of the same bossed blocks; foundations of tuff blocks.
// Restored under Valentinian, Valens and Gratian (367-375): their names were
// on the parapet. The four southern arches are Nauclerio's rebuild of 1712,
// and the mills and the widened pier date from after 1077, so none of that is
// here. Before the mills of 1077 the Sabato probably spread farther
// across the gravel bed during floods. The winter surface intersects
// the regional DTM directly. Dimensions are Meomartini's own measurements
// (pp. 277-283); the in-game sizes are checked against them in
// docs/benevento/HISTORY.md §5.
//
// Position from OpenStreetMap (way 59431406, "Via Ponte Leproso"): from
// (-736.8, -143.4) at the town (north-east) end to (-788.5, -61.4).
// Everything is built in world coordinates at absolute heights.

let rand = rng(1712);
const R = (a: number, b: number) => a + (b - a) * rand();
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The bridge's axis: s along it (0 at the OSM north-east end, growing to the south-west), w across (+ upstream). */
const A: P2 = [-736.8, -143.4], B: P2 = [-788.5, -61.4];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const D: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
/** Across, towards the upstream (south-east) side: the Sabato flows north-west here. */
const N: P2 = [-D[1], D[0]].map((v) => -v) as P2;
const at = (s: number, w: number, y: number) => v3(A[0] + D[0] * s + N[0] * w, y, A[1] + D[1] * s + N[1] * w);
const xz = (s: number, w: number): P2 => [A[0] + D[0] * s + N[0] * w, A[1] + D[1] * s + N[1] * w];

// Meomartini's survey (pp. 278-281, Tav. XL-XLI): arches of radius 4.35 centred on the LOWER
// line of the impost band; band 0.60 high, standing out 0.32; voussoirs 1.20 long on the face;
// piers 5.00 thick and 7.50 long, the cutwater standing out 2.50 (half the pier).
const SPAN = 8.7, PIER = 5.0, RAD = SPAN / 2, RING = 1.2, BAND = 0.32, CUT = 2.5;
const HW = 3.75;
const S0 = 20, S1 = S0 + 5 * SPAN + 4 * PIER;
/**
 * Arch centre = springing = bottom of the impost band; roadway (extrados of the crown plus the
 * road's fill and paving) and foundations in absolute game metres.
 */
const YS = 13.0, YD = YS + RAD + RING + 0.35, YF = 8.6, CORN = 0.6;
/**
 * The approaches. Town side: Meomartini dug out the bossed walls of the approach for about 62 m
 * from the abutment, the road falling steeply at first, then more gently, then level. The far
 * side is not known: the same fall, and beyond its walled head an earth bank (agger).
 */
const RAMP_NE = S0 - 62, RAMP_SW = S1 + 50, WALL_SW = S1 + 12;
const arcCentre = (i: number) => S0 + RAD + i * (SPAN + PIER);

/** Height of the roadway at s: level over the bridge, falling to the banks in two slopes, then level. */
export function ponsDeckY(s: number) {
  const gNE = fastTerrain(...xz(RAMP_NE, 0)) + 0.15, gSW = fastTerrain(...xz(RAMP_SW, 0)) + 0.15;
  const fall = (d: number, g: number) => {
    // d metres from the abutment: 55% of the drop in the first 22 m, the rest by 50 m, then level.
    const k = YD - g;
    if (d <= 22) return YD - k * 0.55 * (d / 22);
    if (d <= 50) return YD - k * (0.55 + 0.45 * ((d - 22) / 28));
    return g;
  };
  if (s < S0) return fall(S0 - s, gNE);
  if (s > S1) return fall(s - S1, gSW);
  return YD;
}
/** The road over the bridge, ramp foot to ramp foot (for roads, forest mask and teleports). */
/** Axis coordinates (s along, w across towards upstream) of a world point. */
const axis = (x: number, z: number): P2 => [(x - A[0]) * D[0] + (z - A[1]) * D[1], (x - A[0]) * N[0] + (z - A[1]) * N[1]];
export const PONS = { ne: xz(RAMP_NE, 0), sw: xz(RAMP_SW, 0), rampNE: RAMP_NE, rampSW: RAMP_SW, s0: S0, s1: S1, at: xz, axis, deckY: ponsDeckY, arch: arcCentre };

// ---------------------------------------------------------------- masonry helpers
/**
 * A bossed ashlar face: the rim (shared with the neighbours, so no cracks)
 * at the wall plane, a drafted margin, the rough boss standing out in the
 * middle. 12 triangles. Corners bottom-left, bottom-right, top-right, top-left.
 */
function bossed(acc: Acc, m: MatName, c: THREE.Vector3[], nrm: THREE.Vector3, boss = R(0.04, 0.13)) {
  const ctr = v3(0, 0, 0);
  for (const p of c) ctr.add(p);
  ctr.multiplyScalar(0.25);
  const inside = ctr.clone().addScaledVector(nrm, -1);
  const mg = R(.055, .105);
  // Keep the centre and drafted edge inside the stone, even for thin
  // closing courses over the haunch. A fixed inset folded small faces.
  const depth = Math.min(boss, .24 * Math.min(c[0].distanceTo(c[1]), c[1].distanceTo(c[2])));
  // Slightly erode each corner of the dressed margin. Leave the broad
  // centre nearly level so that grazing light reads stone, not a pyramid.
  const I = c.map((p) => {
    const wear = rand();
    return p.clone().lerp(ctr, Math.min(.43, mg * (1.08 + wear) / p.distanceTo(ctr)))
      .addScaledVector(nrm, depth * (.63 + wear * .22));
  });
  const C = ctr.clone().lerp(c[0], R(-.12, .12)).lerp(c[1], R(-.1, .1)).addScaledVector(nrm, depth);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    acc.quad(m, c[i], c[j], I[j], I[i], inside);
    acc.tri(m, I[i], I[j], C, inside);
  }
}

/**
 * A wall face of bossed blocks in courses of uneven height (opus
 * pseudisodomum): along u from 0 to len on the plane through o with
 * horizontal direction U and outward normal Nr, from yBot up to top(u),
 * leaving out holes(y) (u-intervals, with the arch edges following their
 * curves), and blocks wholly under the ground.
 */
function face(acc: Acc, m: MatName, o: P2, U: P2, Nr: P2, len: number, yBot: number, top: (u: number) => number,
  holes: (y: number) => { a: number; b: number }[] = () => [], ground?: (u: number) => number) {
  const nrm = v3(Nr[0], 0, Nr[1]);
  const p = (u: number, y: number) => v3(o[0] + U[0] * u, y, o[1] + U[1] * u);
  let maxTop = -Infinity;
  for (let u = 0; u <= len; u += 1) maxTop = Math.max(maxTop, top(u));
  maxTop = Math.max(maxTop, top(len));
  let k = 0;
  for (let y0 = yBot; y0 < maxTop - 0.05; k++) {
    // No course can straddle the ledge where the springers widen.
    let y1 = y0 + (k % 2 ? R(0.48, 0.58) : R(0.62, 0.78));
    if (y0 < YS && y1 > YS - .2) y1 = YS;
    else if (y0 < YS + CORN && y1 > YS + CORN - .2) y1 = YS + CORN;
    if (y1 > maxTop - .18) y1 = maxTop;
    // Solid runs of this course between the holes (holes taken at the course's middle).
    const hm = holes((y0 + y1) / 2).sort((q, r2) => q.a - r2.a);
    const runs: { a: number; b: number; ea?: { a: number; b: number }; eb?: { a: number; b: number } }[] = [];
    let a = 0, ea: { a: number; b: number } | undefined;
    for (const h of hm) {
      if (h.b <= a) continue;
      if (h.a > a) runs.push({ a, b: Math.min(h.a, len), ea, eb: h });
      a = Math.max(a, h.b); ea = h;
    }
    if (a < len) runs.push({ a, b: len, ea });
    for (const run of runs) {
      // Where a run meets a hole, its edge follows the hole at each course line.
      const edgeL = (y: number) => run.ea ? holeEdge(holes, y, run.ea, 'b') : run.a;
      const edgeR = (y: number) => run.eb ? holeEdge(holes, y, run.eb, 'a') : run.b;
      const cuts = [0];
      const width = run.b - run.a;
      let t = R(0.3, 1.2);
      while (t < width - 0.6) { cuts.push(t); t += R(0.95, 1.9); }
      cuts.push(width);
      // Interpolate all joints to the two actual course widths. Holding
      // the internal cuts fixed made the last stone flip over at the crown.
      const a0 = edgeL(y0), b0 = edgeR(y0);
      const a1 = edgeL(y1 - 1e-6), b1 = edgeR(y1 - 1e-6);
      for (let i = 0; i < cuts.length - 1; i++) {
        const f = cuts[i] / width, g = cuts[i + 1] / width;
        const ua0 = a0 + f * (b0 - a0), ub0 = a0 + g * (b0 - a0);
        const ua1 = a1 + f * (b1 - a1), ub1 = a1 + g * (b1 - a1);
        const ta = Math.min(y1, top(ua1)), tb = Math.min(y1, top(ub1));
        if (ta <= y0 + 0.04 && tb <= y0 + 0.04) continue;
        if (ground && y1 < Math.min(ground(ua0), ground(ub0)) - 0.35) continue;
        bossed(acc, m, [p(ua0, y0), p(ub0, y0), p(ub1, Math.max(y0 + 0.04, tb)), p(ua1, Math.max(y0 + 0.04, ta))], nrm);
      }
    }
    y0 = y1;
  }
}
/** The u of a hole's edge at height y (the same hole as `h`, looked up again at y). */
function holeEdge(holes: (y: number) => { a: number; b: number }[], y: number, h: { a: number; b: number }, side: 'a' | 'b') {
  const mid = (h.a + h.b) / 2;
  const hs = holes(y);
  let best: { a: number; b: number } | null = null;
  for (const q of hs) if (q.a - 0.01 <= mid && q.b + 0.01 >= mid) best = q;
  return best ? best[side] : mid;
}

/** Weathered cap of a triangular cutwater. The foot follows the actual
 * sides of the pier. Only the crown softens and rolls over towards the
 * river. The back buries into the wall, leaving no hidden base or back. */
export function cutwaterCap(acc: Acc, point: (x: number, out: number, up: number) => THREE.Vector3,
    radius: number, height: number, lean: number) {
  const section = (t: number) => {
    const width = radius * (1 - Math.abs(t));
    const h = height * (1 - t) * (1 + .21 * t);
    return [[-1,-.032],[-.93,.19],[-.35,.855],[lean,1],[.28,.912],[.91,.215],[1,-.032]]
      .map(([x,y]) => point(x * width, t * radius, h * y));
  };
  let prev = section(-.04);
  const inside = point(0, radius * .18, -height * .35);
  for (const t of [0, .16, .51, .84]) {
    const row = section(t);
    for (let i = 1; i < row.length; i++)
      acc.quad('limestone', prev[i-1], prev[i], row[i], row[i-1], inside);
    prev = row;
  }
  const tip = point(0, radius, 0);
  for (let i = 1; i < prev.length; i++) acc.tri('limestone', prev[i-1], prev[i], tip, inside);
}

// ---------------------------------------------------------------- the bridge
export function ponsLeprosus(b: Builder) {
  rand = rng(1712);
  reseedKit(1713);
  b.absY = 0;
  const acc = new Acc();
  const gr = (s: number, w: number) => fastTerrain(...xz(s, w));
  const deck = ponsDeckY;
  const top = (s: number) => deck(s) - 0.12;

  // Openings in the long faces: between the piers below the springing, the
  // arch and its ring above it.
  const holes = (y: number) => {
    const out: { a: number; b: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const c = arcCentre(i);
      let h = 0;
      if (y < YS) h = RAD;
      // Seat the cut ends under the ring so the curved joints are closed.
      else if (y < YS + RAD + RING - .23) h = Math.sqrt(Math.max(0, (RAD + RING - .23) ** 2 - (y - YS) ** 2));
      if (h > 0.02) out.push({ a: c - h - (RAMP_NE), b: c + h - (RAMP_NE) });
    }
    return out;
  };
  // The two long faces, from the town ramp's foot to the head of the far ramp (u = s - RAMP_NE).
  for (const side of [1, -1]) {
    const o = xz(RAMP_NE, side * HW), nr: P2 = [N[0] * side, N[1] * side];
    const len = WALL_SW - RAMP_NE;
    face(acc, 'limestone', o, D, nr, len, YF, (u) => top(u + RAMP_NE), (y) => {
      const hs = holes(y);
      // Upstream, the cutwaters hide the piers' faces below the cornice.
      if (side > 0 && y < YS) for (let i = 0; i < 4; i++) hs.push({ a: arcCentre(i) + RAD - RAMP_NE, b: arcCentre(i) + RAD + PIER - RAMP_NE });
      return hs;
    }, (u) => gr(u + RAMP_NE, side * HW));
  }
  // Damp silt gathered against the ramp toes. Keep clear of the arches.
  for (const side of [-1, 1]) for (const [start, end] of [[RAMP_NE, S0], [S1, WALL_SW]]) {
    let prev: THREE.Vector3[] | undefined;
    for (let s = start; s <= end; s += 1) {
      const bank = (w: number, h: number) => at(s, side * w, Math.min(top(s) - .04, gr(s, side * w) + h));
      const row = [bank(HW - .13, R(.15, .37)), bank(HW + R(.14, .36), R(.08, .19)), bank(HW + R(.49, .96), -.19)];
      if (prev) for (let j = 1; j < row.length; j++)
        acc.quad('soil', prev[j-1], prev[j], row[j], row[j-1], at(s, side * HW, YF - 2));
      prev = row;
    }
  }
  // Pier and abutment faces looking into the arches, below the cornice.
  for (let i = 0; i <= 5; i++) {
    for (const dir of [-1, 1]) {
      // dir -1: the face at the start of arch i (looking +s); +1: the face at the end of arch i-1 (looking -s).
      const s = dir < 0 ? arcCentre(i) - RAD : arcCentre(i - 1) + RAD;
      if ((dir < 0 && i === 5) || (dir > 0 && i === 0)) continue;
      const nr: P2 = dir < 0 ? D : [-D[0], -D[1]];
      const U: P2 = [N[0] * -dir, N[1] * -dir];
      const o = xz(s, dir * HW);
      face(acc, 'limestone', o, U, nr, 2 * HW, YF, () => YS, () => [], (u) => gr(s, dir * HW - dir * u));
      // The impost band the arches spring from, standing out into the opening (it carried the centring).
      for (let w0 = -HW; w0 < HW - 0.01; ) {
        const w1 = Math.min(HW, w0 + R(1.2, 2.0));
        const sIn = s + (dir < 0 ? 1 : -1) * BAND;
        acc.hexa('limestone', [at(s, w0, YS), at(s, w1, YS), at(sIn, w1, YS), at(sIn, w0, YS),
          at(s, w0, YS + CORN), at(s, w1, YS + CORN), at(sIn, w1, YS + CORN), at(sIn, w0, YS + CORN)]);
        w0 = w1;
      }
    }
  }
  // The cornice on the long faces of the piers and abutments.
  for (const side of [1, -1]) for (let i = 0; i <= 5; i++) {
    const s0 = i === 0 ? S0 - 6 : arcCentre(i - 1) + RAD - 0.05, s1 = i === 5 ? S1 + 6 : arcCentre(i) - RAD + 0.05;
    for (let s = s0; s < s1 - 0.01; ) {
      const e = Math.min(s1, s + R(1.3, 2.2));
      const y0 = YS, y1 = YS + CORN, wo = side * (HW + BAND);
      acc.hexa('limestone', [at(s, side * HW, y0), at(e, side * HW, y0), at(e, wo, y0), at(s, wo, y0),
        at(s, side * HW, y1), at(e, side * HW, y1), at(e, wo, y1), at(s, wo, y1)]);
      s = e;
    }
  }
  // The barrel and both arch rings grow from the same springers.
  // Keep each joint continuous from the intrados to the weathered lip.
  // The former independent facade ornaments sagged differently from the
  // actual opening, exposing sky between arch and spandrel.
  for (let i = 0; i < 5; i++) {
    const c = arcCentre(i), n = 21, shoulder = HW - .46;
    const q = (step: number, r: number, w: number) => {
      const angle = Math.PI * step / n;
      const sag = (.025 + .02 * i) * Math.sin(angle) ** 3;
      return at(c + r * Math.cos(angle), w, YS + r * Math.sin(angle) - sag);
    };
    for (const side of [1, -1]) {
      const brick = i === 1 && side < 0;
      const count = brick ? n * 3 : n;
      let last: THREE.Vector3[] | undefined;
      const section = (k: number, depth: number, wear: number, outer: number) => {
        const step = k * n / count;
        const pt = (r: number, w: number) => q(step, r, side * w);
        const lip = HW + depth;
        const row = [pt(RAD + .01, shoulder - .07), pt(RAD + wear, lip - .075),
          pt(RAD + wear + .068, lip), pt(outer - .078, lip + .012),
          pt(outer, lip - .056), pt(outer - .045, HW - .24)];
        if (last) {
          const inside = pt(RAD + RING / 2, HW - .33);
          for (let a = 1; a < row.length; a++)
            acc.quad(brick ? 'brick' : 'limestone', last[a-1], last[a], row[a], row[a-1], inside);
        }
        last = row;
      };
      for (let k = 0; k < count; k++) {
        const outer = RAD + RING + (k === (count >> 1) ? .08 : R(-.035, .039));
        const depth = R(.16, .206), wear = R(-.034, .012);
        section(k, .116, .018, RAD + RING - .061);
        section(k + .115, depth, wear, outer);
        section(k + .88, depth + R(-.021, .018), wear + .008, outer + .013);
      }
      section(count, .116, .018, RAD + RING - .061);
    }
    for (let k = 0; k < n; k++) {
      const ws = k % 2 ? [-shoulder, R(-.8, .8), shoulder] :
        [-shoulder, R(-1.5, -.8), R(.8, 1.5), shoulder];
      for (let j = 1; j < ws.length; j++) {
        const am = (k + .5) * Math.PI / n;
        const nr = v3(-Math.cos(am) * D[0], -Math.sin(am), -Math.cos(am) * D[1]);
        bossed(acc, 'limestone', [q(k, RAD, ws[j-1]), q(k, RAD, ws[j]),
          q(k+1, RAD, ws[j]), q(k+1, RAD, ws[j-1])], nr, R(.015, .046));
      }
    }
  }
  // Cutwaters on the upstream side: triangular, as high as the cornice, with a sloping cap.
  for (let i = 0; i < 4; i++) {
    const p0 = arcCentre(i) + RAD, p1 = p0 + PIER, pm = (p0 + p1) / 2, tip = HW + CUT;
    const P = (s: number, w: number): P2 => xz(s, w);
    const ct = YS;
    for (const [a, c2] of [[[p0, HW], [pm, tip]], [[pm, tip], [p1, HW]]] as [number[], number[]][]) {
      const o = P(a[0], a[1]), e = P(c2[0], c2[1]);
      const len = Math.hypot(e[0] - o[0], e[1] - o[1]);
      const U: P2 = [(e[0] - o[0]) / len, (e[1] - o[1]) / len];
      // Outward: away from the pier's middle.
      const mid = P(pm, HW + 0.8);
      let nr: P2 = [-U[1], U[0]];
      if ((o[0] + U[0] * len / 2 - mid[0]) * nr[0] + (o[1] + U[1] * len / 2 - mid[1]) * nr[1] < 0) nr = [-nr[0], -nr[1]];
      face(acc, 'limestone', o, U, nr, len, YF, () => ct, () => [], (u) => fastTerrain(o[0] + U[0] * u, o[1] + U[1] * u));
    }
    cutwaterCap(acc, (x, out, up) => at(pm + x, HW + out, ct + up), CUT, 1.47, .06 * Math.sin(pm));
  }
  // The platea: a footing of tuff blocks round the piers, showing at low water.
  for (let i = 0; i < 4; i++) {
    const p0 = arcCentre(i) + RAD - 0.5, p1 = p0 + PIER + 1.0;
    for (const [w0, w1] of [[-HW - 0.5, 0], [0, HW + 0.5]]) {
      acc.hexa('bigstone', [at(p0, w0, YF - 0.6), at(p1, w0, YF - 0.6), at(p1, w1, YF - 0.6), at(p0, w1, YF - 0.6),
        at(p0, w0, YF + 0.3), at(p1, w0, YF + 0.3), at(p1, w1, YF + 0.3), at(p0, w1, YF + 0.3)]);
    }
  }

  // ---- the roadway: earth and gravel, the Appia's basalt slabs, kerbs, the parapets
  const SW = HW - 1.0; // half-width between the kerbs
  // The ground shader samples the meadow at the same x,z, even above
  // the river. Use compacted earth on the deck, turf only on the banks.
  const bed = (s: number, w: number) => at(s, w, deck(s) - .031);
  const below = at(0, 0, -100);
  // End a strip at each change of grade, or the bed cuts across the
  // crest and leaves a hollow below the first stones of the level span.
  const grades = [S0 - 50, S0 - 22, S0, S1, S1 + 22, RAMP_SW];
  for (let s = RAMP_NE; s < RAMP_SW; ) {
    const e = Math.min(grades.find(stop => stop > s)!, s + 2.5);
    // Carry the parapet bed right out to the dressed wall, including
    // the gaps left by robbed stones. The old bed stopped 40 cm short.
    for (const side of [-1, 1]) if (s < WALL_SW) {
      const edge = (u: number, w: number) => at(u, side * w, top(u) + .023);
      acc.quad('limestone', edge(s, HW-.55), edge(e, HW-.55), edge(e, HW+.035), edge(s, HW+.035), at(s, 0, 0));
    }
    const width = HW - .4;
    acc.quad('soil', bed(s, -width), bed(e, -width), bed(e, width), bed(s, width), below);
    s = e;
  }
  // These basoli are individual stones. Use plain dark grain, since the
  // slab texture would draw a second pavement across their bevels.
  const chip = rng(1889);
  const inset = () => .012 + .045 * chip() ** 2;
  // Adjacent courses share the same wandering joint. The feet of the
  // bevels sit below the bedding even on the sloping approaches.
  const joint = (s: number, w: number) => s + .049 * Math.sin(3.7 * s + 1.75 * w);
  const stone = (u: number, w: number, rise: number) => {
    const a = joint(u, w);
    return at(a, w, deck(a) + rise);
  };
  for (let s = RAMP_NE + 0.4; s < RAMP_SW - 0.6; ) {
    const e = s + R(0.55, 0.85);
    const onBridge = s > S0 - 6 && s < S1 + 6;
    const ws = [-SW];
    while (ws[ws.length - 1] < SW - 0.5) ws.push(Math.min(SW, ws[ws.length - 1] + R(0.55, 1.0)));
    ws[ws.length - 1] = SW;
    for (let j = 0; j < ws.length - 1; j++) {
      if (rand() < (onBridge ? 0.04 : 0.4)) continue;
      const s0 = s + R(.005, .012), s1 = e - R(.005, .012);
      const w0 = ws[j] + .008, w1 = ws[j + 1] - .008;
      const y0 = R(-.014, .006), y1 = R(-.014, .006);
      const t = [stone(s0 + inset(), w0 + inset(), y0), stone(s0 + inset(), w1 - inset(), y0 + R(-.005, .005)),
        stone(s1 - inset(), w1 - inset(), y1), stone(s1 - inset(), w0 + inset(), y1 + R(-.005, .005))];
      const lo = [stone(s0, w0, -.05), stone(s0, w1, -.05), stone(s1, w1, -.05), stone(s1, w0, -.05)];
      const mid = (s0 + s1) / 2;
      const ins = stone(mid, (w0 + w1) / 2, -.025);
      acc.quad('block', t[0], t[1], t[2], t[3], ins);
      for (let q = 0; q < 4; q++) acc.quad('block', lo[q], lo[(q + 1) % 4], t[(q + 1) % 4], t[q], ins);
    }
    s = e;
  }
  const ts = arcCentre(2);
  // Crepidines and parapet. One continuous moulded surface along each
  // side. Short lowered courses leave the worn bed of robbed blocks.
  // Rolling each crown into its neighbour removes all internal end faces.
  for (const side of [1, -1]) {
    const course = (start: number, end: number, kerb: boolean) => {
      const inner = kerb ? SW : HW - .46, outer = kerb ? HW - .43 : HW;
      const centre = (inner + outer) / 2;
      let previous: THREE.Vector3[] | undefined;
      const profile = (s: number, h: number, inset: number) => {
        const y = deck(s);
        const p = (w: number, rise: number) => at(s, side * w, y + rise);
        const fall = .016 * Math.sin(s * 2.2 + side);
        const bow = .028 * Math.sin(s * .83 + side) + fall;
        const a = inner + bow + inset, c = outer + bow - inset;
        const row = [p(inner, -.17), p(a, h - .085), p(a + .054, h - .018),
          p(centre + bow, h + fall), p(c - .058, h - .028), p(c, h - .093), p(outer, -.17)];
        if (previous) {
          const inside = p(centre, -.12);
          for (let j = 1; j < row.length; j++)
            acc.quad('limestone', previous[j-1], previous[j], row[j], row[j-1], inside);
        }
        if (s === start || s === end) {
          const inside = at(s + (s === start ? .5 : -.5), side * centre, y);
          for (let j = 1; j + 1 < row.length; j++) acc.tri('limestone', row[0], row[j], row[j+1], inside);
        }
        previous = row;
      };
      let h = kerb ? .2 : .25;
      for (let s = start; s < end;) {
        const step = R(1.58, 2.65);
        const e = end - s < step + .78 ? end : s + step;
        const next = kerb ? R(.168, .208) : rand() < .21 ? R(.23, .63) : R(.78, .995);
        profile(s, Math.min(h, next) - .03, .038);
        profile(s + R(.075, .16), next - R(.012, .044), .001);
        if (!kerb) profile((s + e) / 2, next + .019 * Math.sin(s) + .012, -.008);
        profile(e - R(.11, .24), next + R(-.024, .014), R(-.014, .019));
        h = next;
        s = e;
      }
      profile(end, h - .064, .021);
    };
    course(RAMP_NE, RAMP_SW, true);
    if (side > 0) {
      course(RAMP_NE + 1, ts - 1.292, false);
      course(ts + 1.292, WALL_SW - .3, false);
    } else course(RAMP_NE + 1, WALL_SW - .3, false);
  }
  // Beyond the walled head of the far ramp the road runs on an earth bank (agger), its sides
  // sloping to the meadow, grassed over: the walls are attested only on the town side.
  {
    const slope = 1.5, below2 = v3(0, -100, 0);
    for (let s = WALL_SW - 0.3; s < RAMP_SW - 0.01; ) {
      const e = Math.min(RAMP_SW, s + 2.5);
      for (const side of [1, -1]) {
        const w = (q: number) => HW - 0.4 + Math.max(0.2, (deck(q) - gr(q, side * HW)) * slope);
        const ga = gr(s, side * w(s)) - 0.3, gb = gr(e, side * w(e)) - 0.3;
        const a = bed(s, side * (HW - .4)), c = bed(e, side * (HW - .4));
        const a1 = at(s, side * w(s), ga), c1 = at(e, side * w(e), gb);
        acc.quad('ground', a, c, c1, a1, below2.clone().set(at(s, 0, 0).x, deck(s) - 30, at(s, 0, 0).z));
      }
      s = e;
    }
  }
  // The emperors' names on the parapet over the middle arch (upstream side).
  // A worn seat with clipped corners. The names follow pontisTitulus
  // (Meomartini, Notizie degli Scavi 1891). Line breaks are conjectural.
  const panel = (x: number, y: number, d = 0) => at(ts + x, HW - .5 - d, YD + y);
  const centre = panel(0, .49, -.22);
  const rim = [[-1.23,-.126], [1.22,-.126], [1.31,-.045], [1.31,.876],
    [1.24,.981], [.72,1.016], [.38,.99], [-.86,1.024], [-1.2,1.002], [-1.31,.92], [-1.31,-.04]];
  let prev: THREE.Vector3[] = [];
  for (const [d, scale] of [[0, .948], [-.056, 1], [-.45, 1], [-.516, .94]]) {
    const row = rim.map(([x,y]) => panel(x * scale, .49 + (y - .49) * scale, d));
    for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length;
      if (prev.length) acc.quad('marble', prev[i], prev[j], row[j], row[i], centre);
      if (scale < 1) acc.tri('marble', row[i], row[j], panel(0, .49, d), centre);
    }
    prev = row;
  }
  // Soot in the cutter's strokes. The split near the east corner took
  // the last part of the dedication, so show only the surviving names.
  const letters: Record<string, number[][]> = {
    A: [[0,0, 3,8, 6,0], [1,3, 5,3]], E: [[6,8, 0,8, 0,0, 6,0], [0,4, 4,4]],
    G: [[6,7, 4,8, 2,8, 0,6, 0,2, 2,0, 5,0, 6,1, 6,4, 4,4]],
    I: [[1,8, 5,8], [3,8, 3,0], [1,0, 5,0]], L: [[0,8, 0,0, 6,0]],
    N: [[0,0, 0,8, 6,0, 6,8]], R: [[0,0, 0,8, 4,8, 6,7, 6,5, 4,4, 0,4], [2,4, 6,0]],
    S: [[6,7, 4,8, 2,8, 0,7, 0,5, 6,3, 6,1, 4,0, 2,0, 0,1]],
    T: [[0,8, 6,8], [3,8, 3,0]], V: [[0,8, 3,0, 6,8]], '·': [[2,4, 4,4]],
  };
  for (const [row, word] of ['VALENTINIANVS', 'VALENS·ET·GRATIANVS'].entries()) {
    const pitch = row ? .118 : .151;
    for (let k = 0; k < word.length; k++) {
      const x = (k - word.length * .5 + .5) * pitch, y = .682 - row * .262 + R(-.009,.009);
      for (const path of letters[word[k]]) for (let i = 2; i < path.length; i += 2) {
        const dx = path[i] - path[i-2], dy = path[i+1] - path[i-1];
        const width = R(.006,.011) / Math.hypot(dx, dy);
        const point = (j: number, sign: number) => panel(x + (path[j]-3)*pitch*.109 + sign*dy*width,
          y + path[j+1]*.019 - sign*dx*width, .003 + sign*.001);
        acc.quad('iron', point(i-2,-1), point(i,-1), point(i,1), point(i-2,1), centre);
      }
    }
  }
  // These coordinates are already absolute. The general wall warp would
  // read the river elevation as 13 extra metres of wall height and pull
  // the joints off the collision deck. Wear is built into the profiles.
  acc.flush(b, false, true);
  {
    const p = at(ts, HW - 0.7, 0);
    markReadable('pontisTitulus', p.x, YD + 0.8, p.z, 0);
  }

  // ---- collision: the roadway, the parapets and ramp walls, the piers
  {
    const pos: number[] = [];
    const push = (...ps: THREE.Vector3[]) => { for (const q of ps) pos.push(q.x, q.y, q.z); };
    // Breakpoints every 2 m and at every arch's edges.
    const br: number[] = [];
    for (let s = RAMP_NE; s < RAMP_SW; s += 2) br.push(s);
    for (let i = 0; i < 5; i++) br.push(arcCentre(i) - RAD, arcCentre(i) + RAD);
    br.push(RAMP_SW);
    br.sort((a, c) => a - c);
    const inArch = (s: number) => { for (let i = 0; i < 5; i++) if (Math.abs(s - arcCentre(i)) < RAD - 0.01) return i; return -1; };
    for (let k = 0; k < br.length - 1; k++) {
      const s = br[k], e = br[k + 1];
      if (e - s < 0.01) continue;
      const a0 = at(s, -HW, deck(s)), a1 = at(e, -HW, deck(e)), b1 = at(e, HW, deck(e)), b0 = at(s, HW, deck(s));
      push(a0, a1, b1, a0, b1, b0);
      // Side walls from the ground (or the foundations) to the parapet's top; over the arches only
      // from the crown of the opening up, so one can walk under them.
      const ai = inArch((s + e) / 2);
      if ((s + e) / 2 > WALL_SW) {
        // The earth bank: its sloping sides.
        for (const side of [-1, 1]) {
          const w = (q: number) => HW + Math.max(0.2, (deck(q) - gr(q, side * HW)) * 1.5);
          push(at(s, side * HW, deck(s)), at(e, side * HW, deck(e)), at(e, side * w(e), gr(e, side * w(e)) - 0.4),
            at(s, side * HW, deck(s)), at(e, side * w(e), gr(e, side * w(e)) - 0.4), at(s, side * w(s), gr(s, side * w(s)) - 0.4));
        }
        continue;
      }
      for (const side of [-1, 1]) {
        const lo = (q: number) => ai < 0 ? Math.min(gr(q, side * HW), YF) - 0.5 : YS + Math.sqrt(Math.max(0, RAD * RAD - (q - arcCentre(ai)) ** 2)) - 0.2;
        const p0 = at(s, side * (HW - 0.3), lo(s)), p1 = at(e, side * (HW - 0.3), lo(e)), q1 = at(e, side * (HW - 0.3), deck(e) + 1.0), q0 = at(s, side * (HW - 0.3), deck(s) + 1.0);
        push(p0, p1, q1, p0, q1, q0);
      }
    }
    // The piers' and abutments' faces into the arches (walls across the bridge under the cornice).
    for (let i = 0; i < 5; i++) for (const s of [arcCentre(i) - RAD, arcCentre(i) + RAD]) {
      const lo = Math.min(gr(s, 0), YF) - 0.5;
      const p0 = at(s, -HW, lo), p1 = at(s, HW, lo), q1 = at(s, HW, YS + 0.3), q0 = at(s, -HW, YS + 0.3);
      push(p0, p1, q1, p0, q1, q0);
    }
    // The cutwaters.
    for (let i = 0; i < 4; i++) {
      const p0 = arcCentre(i) + RAD, p1 = p0 + PIER, pm = (p0 + p1) / 2, lo = YF - 0.5, hi = YS + 0.6;
      for (const [sa, wa, sb, wb] of [[p0, HW, pm, HW + CUT], [pm, HW + CUT, p1, HW]]) {
        const P0 = at(sa, wa, lo), P1 = at(sb, wb, lo), Q1 = at(sb, wb, hi), Q0 = at(sa, wa, hi);
        push(P0, P1, Q1, P0, Q1, Q0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    b.collide(g);
  }
  b.absY = null;

  // Reeds and scrub on the banks, never on the road.
  const kinds: [PropId, number][] = [['weed_plant_02', 3], ['grass_medium_02', 1], ['fern_02', 2.6], ['shrub_02', 0.8]];
  for (let k = 0; k < 40; k++) {
    const s = R(S0 - 4, S1 + 4), w = (rand() < 0.5 ? -1 : 1) * R(HW + 1.5, HW + 14);
    const [x, z] = xz(s, w);
    const [id, sc] = kinds[Math.floor(rand() * kinds.length)];
    placeProp(null, id, x, 0, z, R(0, 6), sc * R(0.7, 1.2));
  }
}
