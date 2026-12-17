import { brickOpening, brickRemnant } from '../arch/brickwork';
import { sweep } from '../arch/carve';
import { Acc, box, Frame, R, withStream } from '../arch/kit';
import { standingOil, suspendedOil } from '../arch/oil-lamp';
import { tiledLeanTo } from '../arch/roof';
import { jar, stroke } from '../arch/workshop';
import type { Builder } from '../builder';
import { fastTerrain } from '../displace';
import { registerBasin } from '../waterline';
import { overgrow } from './west-growth';

const { cos, sin, PI } = Math;
const frame = (x: number, z: number, a = 0) => Frame.facade(x, z, cos(a), sin(a), -sin(a), cos(a));
const river = frame(-160.5, -290.9, 0.76);
const courtAngle = 0.12;
const court = frame(-154, -263, courtAngle);
const hearth = frame(-133.6, -259, 0.058);
// The heated room backs onto the tiled bay. Both rooms use the same
// party wall at u=-4.54. The broken floor faces west towards the bath.
const floor = offset(hearth, -6.47, 0, PI / 2);

function offset(f: Frame, x: number, z: number, turn = 0) {
  const p = f.p(x, 0, z);
  return frame(p.x, p.z, Math.atan2(f.x.z, f.x.x) + turn);
}

function lamp(b: Builder, f: Frame, x: number, z: number, y: number) {
  const p = f.p(x, 0, z);
  suspendedOil(b, p.x, y, p.z, Math.atan2(f.z.x, f.z.z), true, false, true);
}

// The two springs share a pier. On the east the roof has unzipped from
// the front wall, leaving a tapering tongue on each side of the breach.
function vault(a: Acc, u: number, broken: boolean) {
  const rings = Array.from({ length: 29 }, (_, i) => {
    const t = (i * PI) / 28;
    const edge = broken ? 5.94 - sin(t) ** 2 * (7.5 + 0.52 * sin(9 * t) + 0.18 * cos(21 * t)) : 5.95;
    const p = (z: number, r: number) => river.p(u + r * cos(t), 2.23 + r * sin(t), z);
    const inner = 2.76 + 0.025 * cos(6 * t);
    const outer = 3.35 + 0.073 * sin(11 * t) + 0.057 * cos(5 * t);
    const run = Array.from({ length: 7 }, (_, k) => -5.67 + ((edge + 5.51) * k) / 6);
    return [
      p(-5.83, inner + 0.13),
      ...run.map((z) => p(z, inner)),
      p(edge, inner + 0.16),
      p(edge - 0.03, outer - 0.16),
      ...run.reverse().map((z) => p(z, outer)),
      p(-5.83, outer - 0.11),
    ];
  });
  sweep(a, 'rubble', rings);
}

// Short wall fragments have a buried foot even on the steep river bank.
function fragment(b: Builder, a: Acc, f: Frame, x: number, z: number, X: number, Z: number, h: number[], w = 0.78) {
  // The renderer sorts faces by centroid into surface and underground
  // cells. Bury each course just below the hillside so even a short
  // surviving brick face stays in a surface cell.
  const along = offset(f, x, z, Math.atan2(Z - z, X - x));
  const length = Math.hypot(X - x, Z - z);
  const base = (u: number) => {
    const p = along.p(u, 0, 0);
    return fastTerrain(p.x, p.z) - b.absY! - 0.78;
  };
  brickRemnant(a, along, length, h, w, base, true);
}

function shelter(b: Builder, a: Acc, d: Acc, f: Frame, width: number, run: number, high: number, low: number) {
  tiledLeanTo(d, width + 0.88, run + 0.86, high, low, f.o.x, f.o.z, -Math.atan2(f.x.z, f.x.x), 0.39);
  const height = (z: number) => high + (low - high) * (0.5 + z / (run + 0.86)) - 0.14;
  box(a, 'wood', f, 0, height(run / 2) - 0.08, run / 2, width / 2 + 0.24, 0.12, 0.13, 0.012);
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 0.36),
      h = height(run / 2);
    stroke(a, 'wood', [f.p(x, -1, run / 2), f.p(x + 0.04 * s, h - 0.16, run / 2)], 0.145, 0.118, 8);
    stroke(d, 'wood', [f.p(x, h - 1, run / 2), f.p(x - 0.9 * s, h - 0.1, run / 2)], 0.089, 0.075);
  }
  for (let i = 0; i < 6; i++) {
    const x = width * (i / 5 - 0.5);
    stroke(
      d,
      'wood',
      [f.p(x, height(-run / 2), -run / 2), f.p(x, height(run / 2 + 0.36), run / 2 + 0.36)],
      0.104,
      0.094,
      6,
    );
  }
  // Life in a dry corner. Storage jars and a stack of split wood.
  for (const [x, z, r] of [
    [-1.6, -0.93, 0.34],
    [-0.96, -1.08, 0.246],
    [-1.28, -0.48, 0.18],
  ]) {
    const p = f.p(x, 0, z);
    jar(d, f, x, z, r * 2.7, r, () => R(0, 1), fastTerrain(p.x, p.z) - b.absY! - 0.067);
  }
  const foot = f.p(1.48, 0, -1);
  const bed = fastTerrain(foot.x, foot.z) - b.absY! - 0.085;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5 - i; j++) {
      const z = -1.38 + j * 0.198 + i * 0.099;
      stroke(
        d,
        'wood',
        [f.p(R(0.39, 0.57), bed + i * 0.16, z), f.p(R(2.07, 2.38), bed + i * 0.16 + 0.03, z + 0.02)],
        0.11,
        0.095,
        7,
        'straw',
      );
    }
}

function chambers(b: Builder, a: Acc, d: Acc) {
  b.absY = 31.82;
  for (const s of [-1, 1]) {
    const x = 3.32 * s;
    vault(a, x, s > 0);
    brickOpening(
      a,
      d,
      offset(river, x, 5.86),
      3.35,
      1.96,
      1.68,
      1.04,
      (u) => 5.6 + 0.23 * sin(1.7 * u + s) + 0.084 * cos(5 * u) - 0.122 * u * u,
      -1.78,
    );
    fragment(b, a, river, x - 3.32, -5.94, x + 3.32, -5.94, [3.32, 4.54, 5.24, 5.36, 5.21, 4.68, 3.55], 1.13);
    fragment(b, a, river, s * 6.64, -6.14, s * 6.64, 6.17, [2.95, 2.79, 2.68, 2.85, 2.71, 2.99, 3.1], 1.29);
  }
  brickOpening(a, d, offset(river, 0, 0, PI / 2), 5.87, 1.26, 0.68, 1.29, (u) => 3.16 + 0.085 * cos(u * 3), -3.13);
  lamp(b, river, -0.22, 6.34, 1.94);
  lamp(b, river, -3.82, -5.39, 0.33);
  lamp(b, offset(river, 0, 0, -PI / 2), -3.18, 0.625, 1.43);
  // A low tiled shed shares the outside of the intact barrel.
  const west = offset(river, -8.25, 2.37, PI / 2);
  fragment(b, a, west, -2.86, -1.7, 2.86, -1.7, [3.98, 4.14, 4.26, 4.08, 4.36, 4.11]);
  shelter(b, a, d, west, 5.59, 3.47, 3.93, 2.62);
  fragment(b, a, river, -9.8, -5.7, -6.6, -5.7, [0.56, 1.69, 1.8, 1.72, 2.65]);
  fragment(b, a, river, -9.8, -5.7, -9.86, -2.62, [1.36, 1.64, 0.8, 0.39]);
  fragment(b, a, river, 6.56, -5.92, 9.4, -5.86, [2.96, 2.82, 1.59, 1.42]);
  fragment(b, a, river, 9.34, -5.95, 9.52, 5.51, [1.34, 0.83, 0.68, 0.44, 0.53, 1.2, 1.55, 1.46, 2.09, 2.54]);
  fragment(b, a, river, 9.5, 5.34, 6.62, 5.33, [2.46, 1.92, 1.48, 1.55]);
  const world = frame(0, 0);
  fragment(b, a, world, -175.7, -281.4, -172.4, -287.1, [0.43, 0.57, 0.99, 1.37, 1.42, 2.2, 2.32]);
  fragment(b, a, world, -172.5, -287.1, -164, -279.5, [2.33, 2.25, 1.68, 1.37, 1.28, 0.62, 0.44, 0.48, 0.69, 0.38]);
  fragment(b, a, world, -164, -277.4, -167, -274, [0.64, 0.91, 1.45, 1.38, 1.8]);
  fragment(b, a, world, -167, -274, -170.2, -275, [1.82, 1.76, 1.61, 0.91, 0.39]);
  fragment(b, a, world, -151.4, -284.7, -148.8, -284.8, [0.48, 0.94, 1.31, 1.46]);
  fragment(b, a, world, -148.8, -284.8, -148.55, -280.4, [1.52, 1.37, 1.75, 1.29, 0.87, 0.56]);
}

// A buried plunge bath. The retaining ring is continuous underneath the
// remaining coping. Its missing stones expose the thin brick beds.
function basin(b: Builder, a: Acc) {
  function slice(i: number, inset: number, y: number) {
    const t = (i * PI) / 16,
      r = 1 + 0.016 * sin(7 * t) + 0.009 * cos(3 * t);
    return court.p((3.76 * r - inset) * cos(t), y, (2.86 * r - inset) * sin(t));
  }
  sweep(
    a,
    'brick',
    Array.from({ length: 33 }, (_, i) => {
      const h = 0.375 + 0.025 * sin(i * 0.98175);
      return [
        slice(i, 0, -1),
        slice(i, 0, h - 0.063),
        slice(i, 0.06, h),
        slice(i, 0.54, h),
        slice(i, 0.61, h - 0.055),
        slice(i, 0.61, -1),
      ];
    }),
    false,
  );
  for (let i = 0; i < 32; i++) {
    if ([3, 4, 12, 13, 14, 15, 25].includes(i)) continue;
    const h = 0.54 + R(-0.034, 0.063);
    sweep(
      a,
      'limestone',
      [i + 0.012, i + 0.43, i + 0.987].map((t) => [
        slice(t, -0.024, 0.31),
        slice(t, -0.04, h - 0.074),
        slice(t, 0.034, h),
        slice(t, 0.579, h + 0.008),
        slice(t, 0.66, h - 0.084),
        slice(t, 0.637, 0.31),
      ]),
    );
  }
  // The water is level, unlike the worn masonry. Tuck it into the
  // retaining ring to meet even the sections that lean away from it.
  // Leave the ground below as the bed, with no solid surface on top.
  const level = 0.145;
  registerBasin('bagni', court.o.x, court.o.z, b.absY! + level, 3.15, 2.25, -courtAngle);
  const water = new Acc();
  const centre = court.p(0, level, 0);
  for (let i = 0; i < 32; i++) water.tri('pool', centre, slice(i + 1, 0.32, level), slice(i, 0.32, level));
  water.flush(b, false, true);
}

// Robbed colonnade. Turn the mouldings and carry the fracture across
// the shaft, so that the cut face can be seen from above.
function stump(a: Acc, x: number, z: number, h: number) {
  const f = frame(x, z, 0.13);
  box(a, 'limestone', f, 0, -0.42, 0, 0.616, 0.674, 0.61, 0.033);
  const levels = [
    [0.21, 0.48],
    [0.29, 0.521],
    [0.365, 0.47],
    [0.41, 0.4],
    [0.49, 0.46],
    [0.55, 0.37],
    [0.61, 0.354],
    [h - 0.09, 0.325],
    [h, 0.278],
  ];
  sweep(
    a,
    'marble',
    levels.map(([y, r], i) =>
      Array.from({ length: 14 }, (_, j) => {
        const t = (j * PI) / 7;
        return f.p(cos(t) * r, y + (i >= 7 ? 0.119 * sin(t) + 0.044 * cos(5 * t) : 0), sin(t) * r);
      }),
    ),
  );
}

function yard(b: Builder, a: Acc, d: Acc) {
  b.absY = 30.78;
  const w = frame(0, 0);
  fragment(b, a, w, -168, -254, -168.1, -262, [0.38, 0.73, 0.68, 1.56, 1.77, 2.1, 2.36, 2.29]);
  fragment(b, a, w, -168.1, -262, -165.7, -265, [2.36, 2.24, 2.61, 1.89, 1.74]);
  fragment(b, a, w, -163.1, -268.6, -161, -271.2, [1.22, 1.59, 2.9, 3.54]);
  const back = frame(-156.42, -270.98, 0.049);
  brickOpening(
    a,
    d,
    back,
    4.76,
    1.63,
    1.78,
    1.16,
    (u) => 4.31 + 0.46 * sin(u * 0.94) + 0.16 * cos(u * 3.48) - 0.032 * u * u,
  );
  lamp(b, back, 2.25, 0.55, 2.01);
  fragment(b, a, w, -151.82, -270.8, -147, -265, [3.49, 3.33, 2.49, 2.16, 2.14, 1.13, 0.97]);
  // The opening follows the east edge of the pool court, with both
  // ends buried in the existing returns. The lane enters from the south.
  const entry = frame(-147.5, -260.93, Math.atan2(8.15, -1));
  brickOpening(
    a,
    d,
    entry,
    4.14,
    1.56,
    1.51,
    0.91,
    (u) => 4.15 - 0.098 * u * u + 0.13 * sin(3.21 * u) + 0.18 * cos(u * 1.83),
    -1.26,
  );
  lamp(b, entry, -2.16, 0.41, 1.82);
  fragment(b, a, w, -148, -256.85, -155, -255.6, [2.58, 2.45, 2.61, 2.2, 1.51, 1.39, 0.68, 0.39, 0.31]);
  fragment(b, a, w, -159.1, -254.87, -162.9, -254.36, [0.62, 0.39, 0.65, 0.78, 0.34]);
  const north = hearth.p(-4.54, 0, -3.04),
    south = hearth.p(-4.54, 0, 2.97);
  fragment(b, a, w, -147, -265, -144.08, -263.24, [2.72, 2.48, 2.6, 1.98, 1.64, 1.73]);
  fragment(
    b,
    a,
    w,
    -144.08,
    -263.24,
    north.x,
    north.z,
    [1.76, 1.59, 1.23, 1.43, 1.53, 1.93, 2.05, 2.59, 2.96, 3.04, 3.57, 3.69],
  );
  fragment(b, a, w, -148, -256.85, -145.16, -257.12, [2.61, 2.45, 2.32, 1.35, 1.18, 0.85]);
  fragment(b, a, w, -142.86, -257.42, south.x, south.z, [0.52, 0.83, 0.77, 1.13, 1.58, 1.71, 2.22, 2.35]);
  basin(b, a);
  const lip = court.p(-3.48, 0.54, 0);
  standingOil(b, lip.x, lip.y, lip.z, -0.6, 2.7);
  stump(a, -159, -268, 3.12);
  stump(a, -159.7, -263.98, 1.42);
  stump(a, -160.48, -259.88, 2.83);
  stump(a, -161, -255.76, 1.05);
  // A reused work bay at the east edge of the court.
  a.flush(b, true);
  d.flush(b);
  b.absY = 31.37;
  fragment(b, a, hearth, -4.71, -3.04, 4.72, -3.04, [4.89, 4.65, 4.58, 4.64, 4.73, 4.56, 4.62, 4.8, 4.75]);
  for (const s of [-1, 1]) fragment(b, a, hearth, s * 4.54, -3, s * 4.54, 2.97, [4.13, 3.76, 3.48, 3.25, 2.96, 2.72]);
  shelter(b, a, d, hearth, 9.37, 6.1, 4.41, 2.83);
  lamp(b, hearth, -0.5, -2.67, 1.41);
}

// Take sections across the broken floor. Each carries the lime bed, the
// exposed aggregate and the thin bedding tile underneath around both breaks.
type Section = [x: number, back: number, lip: number, level: number];
function floorPiece(a: Acc, sections: Section[]) {
  // Cut back the tips of the fracture, retaining the larger bites.
  const softened: Section[] = [sections[0]];
  for (let i = 1; i < sections.length - 1; i++) {
    const current = sections[i];
    for (const neighbor of [sections[i - 1], sections[i + 1]]) {
      const blend = (j: number) => current[j] * 0.76 + neighbor[j] * 0.24;
      softened.push([blend(0), blend(1), blend(2), blend(3)]);
    }
  }
  softened.push(sections[sections.length - 1]);
  const rings = softened.map(([x, back, lip, level]) => {
    const point = (z: number, h: number) => floor.p(x, level + h, z);
    const chip = R(0.028, 0.058);
    const split = R(-0.024, 0.028);
    return [
      point(back + 0.063, -0.265),
      point(lip - 0.086, -0.265 + split),
      point(lip - 0.042, -0.205 + split),
      point(lip, -0.15 + split),
      point(lip - chip, -0.063),
      point(lip - chip - 0.064, 0),
      point(back + 0.093, 0),
      point(back + 0.014, -0.058),
      point(back, -0.187),
    ];
  });
  sweep(a, 'rubble', rings, true, (j) => (j < 2 ? 'weatheredBrick' : j === 5 ? 'plaster' : 'rubble'));
}

// Worn square bessales. Clip the corners independently so the stacks
// keep a bond while losing the crisp edges of the individual tiles.
function pilaTile(a: Acc, f: Frame, y: number, r: number, wear: number) {
  const cut = () => R(0.014, 0.032) + R(0, wear);
  const corners = [
    [-r + cut(), -r],
    [r - cut(), -r],
    [r, -r + cut()],
    [r, r - cut()],
    [r - cut(), r],
    [-r + cut(), r],
    [-r, r - cut()],
    [-r, -r + cut()],
  ];
  sweep(
    a,
    'firedBlock',
    [
      [0, 0.96],
      [0.059, 1],
      [0.09, 0.91],
    ].map(([h, k]) => corners.map(([u, v]) => f.p(u * k, y + h + R(-0.004, 0.004), v * k))),
  );
}

function heatingFloor(b: Builder, a: Acc, d: Acc) {
  // The surviving corner is bonded to two returns. The long crack runs
  // diagonally between piers and cuts back into the border at the far end.
  const edge: Section[] = [
    [-2.69, -1.8, 0.53, 1.263],
    [-2.64, -1.79, 0.93, 1.274],
    [-2.52, -1.78, 1.14, 1.29],
    [-2.37, -1.78, 1.08, 1.288],
    [-2.18, -1.8, 1.17, 1.265],
    [-1.95, -1.79, 0.86, 1.29],
    [-1.79, -1.79, 0.78, 1.285],
    [-1.64, -1.8, 0.29, 1.299],
    [-1.5, -1.78, 0.41, 1.29],
    [-1.24, -1.8, 0.34, 1.294],
    [-1.02, -1.8, 0.43, 1.291],
    [-0.89, -1.8, 0.17, 1.29],
    [-0.74, -1.8, 0.22, 1.288],
    [-0.43, -1.79, -0.08, 1.29],
    [-0.22, -1.79, -0.116, 1.288],
    [-0.09, -1.8, -0.52, 1.28],
    [0.16, -1.8, -0.71, 1.27],
    [0.29, -1.8, -0.64, 1.276],
    [0.54, -1.8, -0.77, 1.26],
    [0.76, -1.8, -1.13, 1.245],
    [0.91, -1.8, -1.18, 1.232],
    [1.04, -1.82, -1.52, 1.21],
  ];
  floorPiece(a, edge);
  const ledge = floor.p(-1.19, 1.293, 0.035);
  standingOil(b, ledge.x, ledge.y, ledge.z, 0.85, 2.3);

  // The east bay has slid off the wall and come to rest on a broken
  // pier. Its lower edge disappears under the bank of brick and silt.
  floorPiece(a, [
    [0.88, -1.06, -0.73, 0.946],
    [1.06, -1.37, -0.36, 0.91],
    [1.31, -1.51, -0.19, 0.758],
    [1.5, -1.39, -0.27, 0.72],
    [1.76, -1.42, 0.01, 0.58],
    [2.12, -1.16, 0.19, 0.4],
    [2.28, -0.85, 0.16, 0.29],
    [2.53, -0.79, -0.03, 0.185],
    [2.67, -0.54, -0.22, 0.118],
  ]);
  floorPiece(a, [
    [-0.22, 1.11, 1.46, 0.125],
    [0.02, 0.92, 1.62, 0.22],
    [0.36, 0.99, 1.77, 0.33],
    [0.59, 0.81, 1.68, 0.37],
    [0.86, 1.07, 1.57, 0.428],
    [0.98, 1.23, 1.51, 0.403],
  ]);
  // The unloaded piers were robbed down to different courses. Several
  // bases have been removed entirely or lie beneath the fall.
  const courses = [
    [10, 10, 10, 10, 5, 0],
    [10, 10, 10, 7, 0, 0],
    [10, 3, 0, 4, 0, 0],
    [0, 0, 0, 1, 0, 0],
  ];
  for (const [j, row] of courses.entries())
    for (const [i, n] of row.entries()) {
      if (!n) continue;
      const x = (i - 2.5) * 0.864,
        z = -1.24 + j * 0.827;
      const f = offset(floor, x, z, R(-0.039, 0.039));
      box(a, 'weatheredBrick', f, 0, -0.139, 0, 0.224, 0.223, 0.23, 0.012);
      for (let k = 0; k < n; k++) {
        const drift = n === 10 ? 0.014 : 0.076;
        const t = k / n;
        const tile = offset(f, drift * t * cos(i + 2 * j), drift * t * sin(i + 2 * j), R(-0.046, 0.046) + drift * t);
        pilaTile(a, tile, 0.077 + k * 0.086, R(0.162, 0.181), n === 10 ? 0.021 : 0.073);
      }
      if (n === 10) box(a, 'weatheredBrick', f, 0, 0.995, 0, 0.261, 0.073, 0.254, 0.008);
    }
  // Terminate the surviving tesserae inside the fracture on both sides
  // of each cube. Even the last row needs a solid bed underneath it.
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 4; j++) {
      const x = -2.44 + i * 0.131,
        z = -1.5 + j * 0.132;
      const k = edge.findIndex(([u]) => u >= x);
      const lip = Math.min(edge[k - 1][2], edge[k][2]);
      if (z > lip - 0.22 || (i > 9 && i < 15 && j >= 2) || R(0, 1) < 0.09) continue;
      box(
        d,
        j === 0 || j === 3 || (i + j) % 4 < 2 ? 'marble' : 'granite',
        floor,
        x,
        edge[k][3] + 0.009,
        z,
        0.064,
        0.029,
        0.063,
        0.005,
        true,
      );
    }

  // Low fans of wash and tile fragments at the foot of the breaks.
  for (const [x, z, w, depth, h] of [
    [-2.39, 1.13, 1.13, 0.86, 0.339],
    [-1.5, 1.52, 0.83, 0.44, 0.17],
    [2.14, -0.28, 1.47, 1.52, 0.365],
    [1.47, 1.08, 1.12, 0.91, 0.363],
    [0.03, 1.61, 0.91, 0.56, 0.157],
    [-0.46, 0.31, 0.52, 0.45, 0.135],
  ]) {
    const p = floor.p(x, 0, z);
    const y = fastTerrain(p.x, p.z) - b.absY!;
    const slopes = Array.from({ length: 13 }, (_, i) => {
      const t = (i * 2 * PI) / 13,
        r = R(0.79, 1.14);
      return [cos(t) * w * r, sin(t) * depth * r];
    });
    sweep(
      a,
      'soil',
      [
        [1, -0.21],
        [0.85, 0.055 * h],
        [0.54, 0.56 * h],
        [0.17, h],
      ].map(([scale, rise]) =>
        slopes.map(([u, v]) => floor.p(x + scale * u, y + rise + R(-0.039, 0.035), z + scale * v)),
      ),
    );
    for (let i = 0; i < 17; i++) {
      const t = R(0, 2 * PI),
        r = R(0.15, 1.08);
      const f = offset(floor, x + w * cos(t) * r, z + depth * sin(t) * r, R(-PI, PI));
      const size = R(0.057, 0.215);
      const bed = y + h * Math.max(0, 1 - r * 1.09) - 0.057;
      sweep(
        d,
        i % 4 === 0 ? 'limestone' : i % 3 === 0 ? 'weatheredBrick' : 'firedBlock',
        [
          [-0.11, 1],
          [0.084, 0.92],
          [0.13, 0.63],
        ].map(([v, k]) =>
          Array.from({ length: 6 }, (_, j) => {
            const phi = (2 * PI * j) / 6;
            return f.p(size * k * cos(phi), bed + v + R(-0.024, 0.034), size * 0.69 * k * sin(phi));
          }),
        ),
      );
    }
  }
}

// Short stretches of surviving flagstones. Set each stone in the terrain
// individually so their broken edges follow the falling level of the lane.
function debris(b: Builder) {
  const d = new Acc();
  for (const [f, width, n] of [
    [offset(river, 2.1, 7.81), 2.73, 7],
    [offset(river, -4.55, 7.64), 2.67, 4],
    [frame(-163.58, -257.1, 0.16), 2.15, 17],
    [frame(-157.45, -268.08, 0.04), 2.2, 8],
    [frame(-149.54, -259.78, -1.47), 2.02, 8],
  ] as const) {
    for (let i = 0; i < n; i++) {
      let x = 0;
      while (x < width - 0.17) {
        const w = Math.min(R(0.54, 1.14), width - x);
        if (w > 0.34 && R(0, 1) > 0.25) {
          const p = offset(f, x + w / 2, -i * 0.61, R(-0.039, 0.039));
          const flags = Array.from({ length: 8 }, (_, k) => {
            const t = (k * PI) / 4 + PI / 8;
            return [
              Math.sign(cos(t)) * Math.abs(cos(t)) ** 0.35 * w * 0.482,
              Math.sign(sin(t)) * Math.abs(sin(t)) ** 0.35 * 0.3,
            ];
          });
          sweep(
            d,
            'limestone',
            [
              [-0.18, 1],
              [0.036, 1],
              [R(0.057, 0.092), 0.87],
            ].map(([h, r]) => flags.map(([u, v]) => p.p(r * u, h + R(-0.012, 0.012), r * v))),
          );
        }
        x += w;
      }
    }
  }
  for (const [x, z, r] of [
    [-165.8, -264.7, 1.22],
    [-147.7, -257.52, 1.66],
    [-158.76, -268, 0.82],
    [-151.8, -260.66, 0.68],
    [-161.76, -255.15, 0.85],
    [-139.81, -262.12, 0.8],
    [-142.88, -257.89, 0.61],
    [-146.67, -263.19, 0.71],
    [-148.48, -281.58, 0.95],
    [-164.31, -279.84, 0.85],
    [-160.05, -281.43, 1.08],
    [-168.44, -285.14, 0.91],
    [-157.86, -286.94, 1.53],
    [-162.8, -273.33, 0.68],
    [-156.9, -291.81, 1.09],
  ])
    for (let i = 0; i < 14; i++) {
      const t = R(0, PI * 2),
        l = R(0.02, r);
      const f = frame(x + l * cos(t), z + l * sin(t), t * 0.72);
      const w = R(0.075, 0.263) * (1 - (0.41 * l) / r);
      box(d, i % 3 ? 'firedBlock' : 'limestone', f, 0, -0.013, 0, w, 0.04 + w * R(0.12, 0.69), w * 0.63, 0.029);
    }
  d.flush(b);
}

export function viaBagni(b: Builder) {
  const datum = b.absY;
  withStream(373866356, () => {
    const a = new Acc(),
      d = new Acc();
    const flush = () => {
      a.flush(b, true);
      d.flush(b);
    };
    try {
      chambers(b, a, d);
      flush();
      yard(b, a, d);
      // The shed and court sit at different ground levels.
      flush();
      b.absY = 30.98;
      withStream(3704555488, () => heatingFloor(b, a, d));
      flush();
      b.absY = null;
      // Preserve the paving and spoil in the rest of the quarter.
      withStream(3889976137, () => debris(b));
    } finally {
      b.absY = datum;
    }
    for (const [seed, x, z, nx, nz, h, width] of [
      [611, -160.05, -270.55, -0.05, 1, 3.25, 2.4],
      [612, -148.58, -257.44, -0.16, -1, 2.35, 1.65],
      [613, -167.67, -260.5, 1, 0, 1.85, 2.6],
      [614, -142.81, -262.64, -0.15, 0.989, 1.51, 1.6],
    ])
      overgrow(b, { x, z, ry: 0, w: 1, d: 1, seed, ivy: [{ u: 0, v: 0, nx, nz, h, width }] });
    overgrow(b, {
      x: river.o.x,
      z: river.o.z,
      ry: -0.76,
      w: 14,
      d: 12,
      seed: 615,
      ivy: [-6.26, 6.21].map((u) => ({ u, v: 6.37, nx: 0, nz: 1, h: 3.47, width: 2.1 })),
    });
  });
}
