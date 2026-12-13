import type { P2 } from './geo';
import { cellarulo, pottersWay as way } from './cellarulo-plan';

// Hypothesis in metres. Run two sets of long parcels off the existing
// route. Its change of bearing at the gate is a hinge, not a reason
// to push the uphill decumani through the whole floodplain.
function frame([x, z]: P2, [a, b]: P2) {
  const l = Math.hypot(a - x, b - z),
    c = (a - x) / l,
    s = (b - z) / l;
  return (u: number, v: number): P2 => [+(x + u * c - v * s).toFixed(2), +(z + u * s + v * c).toFixed(2)];
}
const t = frame(way[2], way[9]);
const g = frame([cellarulo.x, cellarulo.z], way[17]);

// Each row of junctions follows one terrace. Preserve short offsets
// at the turns. Cross streets climb the scarp only at a few points.
const s0 = t(3, -49),
  s1 = t(124, -48),
  s2 = t(227, -53),
  s3 = t(348, -50);
const r0 = t(12, -97),
  r1 = t(123, -98),
  r2 = t(229, -104),
  r3 = t(350, -102);
const a0 = t(-3, 48),
  a1 = t(121, 48),
  a2 = t(224, 45),
  a3 = t(344, 46);
const b0 = t(-7, 98),
  b1 = t(119, 98),
  b2 = t(221, 96),
  b3 = t(342, 97);
const c0 = t(-12, 145),
  c1 = t(118, 145),
  c2 = t(222, 150),
  c3 = t(338, 151);
const d0 = t(-13, 215),
  d1 = t(110, 211),
  d2 = t(226, 208),
  d3 = t(334, 205);
const e0 = t(-10, 265),
  e1 = t(108, 263),
  e2 = t(228, 259),
  e3 = t(333, 258);
const f1 = t(105, 314),
  f2 = t(229, 309),
  f3 = t(329, 307);
const k0 = g(68, -74),
  k1 = g(190, -73),
  k2 = g(250, -58);
const l0 = g(65, 28),
  l1 = g(191, 28),
  l2 = g(255, 30);
const m0 = g(63, 78),
  m1 = g(189, 79),
  m2 = g(252, 77);
const n0 = g(64, 133),
  n1 = g(188, 134);
const o0 = g(61, 185),
  o1 = g(187, 186);
const p0 = g(59, 237),
  p1 = g(184, 239);

// End fragments stop where the river, workshops or gradient interrupt
// the line. These are abandoned street beds, never new working roads.
export const longBeds: P2[][] = [
  [r0, r1, r2, r3, t(414, -102)],
  [s0, s1, s2, s3, t(420, -53), k0],
  [a0, a1, a2, a3, t(405, 47), l0],
  [b0, b1, b2, b3, m0],
  [c0, c1, c2, c3, n0],
  [d0, d1, d2, d3, o0],
  [t(-77, 267), e0, e1, e2, e3, p0],
  [t(27, 316), f1, f2, f3],
  [k0, k1, k2],
  [l0, l1, l2],
  [m0, m1, m2],
  [n0, n1],
  [o0, o1],
  [p0, p1],
];
export const crossBeds: P2[][] = [
  [r0, s0, way[2], a0, b0, c0],
  [r1, s1, way[4], a1, b1, c1, t(110, 175), d1, e1, f1],
  [r2, s2, way[6], a2, b2, c2, d2, e2, f2],
  [r3, s3, way[8], a3, b3, c3, d3, e3, f3],
  [d0, e0],
  [k0, way[14], l0, m0, n0, o0, p0],
  [k1, way[16], l1, m1, n1, o1, p1],
  [k2, way[17], l2, m2],
];
export const cellaruloBeds = [...longBeds, ...crossBeds];
