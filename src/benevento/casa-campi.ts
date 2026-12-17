import { chest, relief, lidHeight as height } from './radichis';
import { Vector3 } from 'three';
import { sweep } from '../arch/carve';
import { Acc, box, Frame, R, withStream } from '../arch/kit';
import type { Builder } from '../builder';
import { standingOil } from '../arch/oil-lamp';
import { fastTerrain, field, toWorldXZ } from '../displace';
import { overgrow } from './west-growth';
import { markReadable } from './readables';

const { sin, cos, PI } = Math;

const centre = -2.2;
const spring = 3.32;

// The wall section travels from the buried foot, around the opening and
// down the other jamb. The arch is part of the wall, including the soffit.
// Retain the continuous wall as the collider below the fired brickwork.
function opening(
  wall: Acc,
  detail: Acc,
  f: Frame,
  half: number,
  r: number,
  rise: number,
  depth: number,
  top: (x: number) => number,
) {
  const d = depth / 2;
  function section(x: number, y: number, X: number, Y: number) {
    const p = (t: number, z: number) => f.p(x + (X - x) * t, y + (Y - y) * t, z);
    const lip = 0.074 / Math.hypot(X - x, Y - y);
    return [
      p(0, -d + 0.105),
      p(lip, -d),
      p(0.5, -d),
      p(1 - lip, -d),
      p(1, -d + 0.11),
      p(1, d - 0.11),
      p(1 - lip, d),
      p(0.5, d),
      p(lip, d),
      p(0, d - 0.105),
    ];
  }
  const rings: Vector3[][] = [];
  const jamb = (sign: number, i: number) => {
    const y = -0.45 + ((rise + 0.45) * i) / 4;
    return section(sign * (r - 0.08 * (1 - i / 4) ** 2), y, sign * half, y);
  };
  for (let i = 0; i <= 4; i++) rings.push(jamb(-1, i));
  for (let i = 1; i < 24; i++) {
    const a = (PI * i) / 24,
      x = -cos(a),
      y = sin(a);
    // Run the outside of the arch to the sides, then along the wall head.
    const u = half * Math.max(-1, Math.min(1, (i - 12) / 7));
    const h = rise + (top(u) - rise) * Math.min(1, i / 5, (24 - i) / 5);
    rings.push(section(x * r, rise + y * r, u, h));
  }
  for (let i = 4; i >= 0; i--) rings.push(jamb(1, i));
  sweep(wall, 'brick', rings);

  // The bed joints run radially down the face, round the worn arris and
  // all the way underneath. Adjacent wedges share the recessed joint itself.
  // Keep the original two random draws per brick for the surrounding ruins.
  const n = Math.ceil((PI * r) / 0.117);
  const mirrored = f.x.clone().cross(f.y).dot(f.z) < 0;
  let previous: Vector3[] | undefined;
  function course(t: number, outer: number, proud: number, inset: number) {
    const a = (PI * t) / n;
    const point = (radius: number, z: number) => f.p(-cos(a) * radius, rise + sin(a) * radius, z);
    const inner = r - inset;
    const front = d + proud;
    const back = d + proud * 0.86 + 0.006 * cos(a * 16);
    const wear = 0.025 + 0.034 * sin(a * 13 + r) ** 6 + 0.006 * cos(a * 23);
    const bed = 0.028 * sin(5 * a + r);
    const profile = [
      point(outer, front - 0.029),
      point(outer - 0.023, front),
      point(inner + wear, front),
      point(inner, front - wear),
      point(inner, bed + 0.019),
      point(inner + 0.014, bed),
      point(inner, bed - 0.019),
      point(inner, -back + 0.034),
      point(inner + 0.031, -back),
      point(outer - 0.036, -back),
      point(outer, -back + 0.031),
    ];
    // Wind by traversal, including steep sides of the grooves. Both
    // mirrored and ordinary frames occur in this court.
    if (mirrored) profile.reverse();
    const cap = t === 0 || t === n ? point(r + 0.12, 0) : undefined;
    for (let j = 0; j < profile.length; j++) {
      const k = (j + 1) % profile.length;
      if (previous) detail.quad('weatheredBrick', previous[j], previous[k], profile[k], profile[j]);
      if (cap) {
        if (t === 0) detail.tri('weatheredBrick', cap, profile[k], profile[j]);
        else detail.tri('weatheredBrick', cap, profile[j], profile[k]);
      }
    }
    previous = profile;
  }
  for (let i = 0; i < n; i++) {
    const outer = r + R(0.245, 0.312);
    const proud = R(0.027, 0.049);
    const inset = 0.045 + 0.006 * sin(i * 5 + r);
    const joint = i + 0.094 * sin(7 * i);
    course(joint, r + 0.224, 0.019, 0.029);
    course(joint + 0.12, outer, proud, inset);
    course(i + 0.88 + 0.094 * sin(7 * (i + 1)), outer + 0.008 * cos(i * 3), proud - 0.004, inset + 0.004 * cos(i));
  }
  course(n, r + 0.224, 0.019, 0.029);
}

// A barrel of mortared stone with the west end fallen in. Sample across the
// curve so the fracture retreats farther at the crown than at the haunches.
function barrel(wall: Acc) {
  const rings: Vector3[][] = [];
  for (let i = 0; i <= 28; i++) {
    const a = (PI * i) / 28;
    const end = -4.05 + sin(a) ** 2 * (2.48 + 0.38 * sin(7 * a) + 0.17 * cos(19 * a));
    const p = (x: number, r: number) => new Vector3(x, spring - 0.19 + sin(a) * r, centre + cos(a) * r);
    const outer = 3.54 + 0.074 * sin(5 * a) + 0.035 * cos(15 * a);
    const inner = 2.84 + 0.04 * cos(4 * a);
    const xs = Array.from({ length: 9 }, (_, j) => end + 0.14 + ((3.42 - end) * j) / 8);
    rings.push([
      p(end, inner + 0.13),
      ...xs.map((x) => p(x, inner)),
      p(3.64, inner + 0.09),
      p(3.64, outer - 0.09),
      ...xs.reverse().map((x) => p(x, outer)),
      p(end + 0.024, outer - 0.15),
    ]);
  }
  sweep(wall, 'rubble', rings);
}

// Low, robbed returns. Varying crest and shoulder positions share the
// same section on both faces, including the rounded beds at the breaks.
function remnant(wall: Acc, f: Frame, length: number, heights: number[], width = 0.74) {
  const rings = heights.map((h, i) => {
    const x = (i * length) / (heights.length - 1),
      w = width / 2 + R(-0.045, 0.04);
    const p = (y: number, z: number) => f.p(x, y, z);
    return [
      p(-0.36, -w),
      p(h - 0.17, -w),
      p(h - 0.046, -w + 0.07),
      p(h, 0.04),
      p(h - 0.065, w - 0.09),
      p(h - 0.2, w),
      p(-0.36, w),
    ];
  });
  sweep(wall, 'brick', rings);
}

// The cemetery by Santa Sofia has masonry cists packed with fragments of
// tile and stone. Leave the west–east passage through the group open.
function graves(wall: Acc) {
  for (const [u, v, len, theta] of [
    [-8.8, 0.06, 2.1, -0.55],
    [-11.6, -0.2, 1.82, -0.67],
    [-14.45, -0.08, 2.17, -0.74],
    [-15.1, -3.13, 1.95, -0.64],
    [-12.25, -3.83, 1.46, -0.57],
  ]) {
    const f = Frame.facade(u, v, cos(theta), -sin(theta), sin(theta), cos(theta));
    const bed = R(0.055, 0.145);
    box(wall, 'rubble', f, 0, bed - 0.16, 0, len / 2, 0.16, 0.38, 0.015);
    const n = Math.round(len / 0.43);
    for (let i = 0; i < n; i++) {
      const x = len * ((i + 0.5) / n - 0.5),
        w = len / (2 * n) - 0.007;
      const z = R(-0.027, 0.027),
        half = R(0.39, 0.435) - i * 0.009;
      if ((i === 0 && len > 2) || (i === 2 && len < 1.8)) {
        box(wall, 'limestone', f, x, bed + 0.026, z, w, 0.056, half, 0.015);
        continue;
      }
      // A tegula and its two shallow, worn flanges share a single section.
      const end = (d: number) => {
        const h = bed + R(0.035, 0.069);
        const point = (a: number, y: number) => f.p(x + a, y, z + d);
        return [
          point(-w, bed - 0.035),
          point(w, bed - 0.035),
          point(w, h + 0.034),
          point(w - 0.026, h + 0.04),
          point(w - 0.042, h),
          point(-w + 0.044, h),
          point(-w + 0.027, h + 0.046),
          point(-w, h + 0.032),
        ];
      };
      // Split the concave end into the flat tile and two rims.
      const a = end(-half),
        b = end(half);
      // The lip turns back on itself. Follow the ring winding rather
      // than testing its inner faces against the tile centre.
      for (let k = 0; k < a.length; k++) {
        const j = (k + 1) % a.length;
        wall.quad('firedBlock', a[k], a[j], b[j], b[k]);
      }
      for (const e of [a, b]) {
        const inside = f.p(x, bed, z);
        for (const [l, r, t, q] of [
          [0, 1, 4, 5],
          [1, 2, 3, 4],
          [5, 6, 7, 0],
        ]) {
          wall.quad('firedBlock', e[l], e[r], e[t], e[q], inside);
        }
      }
    }
  }
}

const tombX = 2.49;
function memorial(b: Builder) {
  const tablet = new Acc();
  const face = Frame.facade(tombX, centre, 0, 1, -1, 0);
  chest(tablet, face);
  // The iron shader gives a matte near-black without the embers of charcoal.
  // Painted capitals inspired by Cunipert's epitaph. Only the name is
  // reproduced. The crosses and placement are interpretive.
  const strokes: Record<string, number[][]> = {
    R: [
      [0, 0, 0, 6, 2, 6, 3, 5, 3, 4, 2, 3, 0, 3],
      [1, 3, 3, 0],
    ],
    A: [
      [0, 0, 1.5, 6, 3, 0],
      [0.5, 2, 2.5, 2],
    ],
    D: [[0, 0, 0, 6, 1.6, 6, 3, 5, 3, 1, 1.6, 0, 0, 0]],
    I: [
      [0, 6, 2, 6],
      [1, 6, 1, 0],
      [0, 0, 2, 0],
    ],
    C: [[3, 5, 2, 6, 1, 6, 0, 5, 0, 1, 1, 0, 2, 0, 3, 1]],
    H: [
      [0, 0, 0, 6],
      [3, 0, 3, 6],
      [0, 3, 3, 3],
    ],
    S: [[3, 5, 2, 6, 1, 6, 0, 5, 0, 4, 3, 2, 3, 1, 2, 0, 1, 0, 0, 1]],
  };
  const paint = (x: number, y: number) => {
    const w = 0.235 - y;
    return face.p(x, height(w) + 0.003, w);
  };
  let pen = -0.395;
  for (const letter of 'RADICHIS') {
    const width = 0.026,
      scale = R(0.025, 0.028);
    for (const line of strokes[letter])
      for (let j = 2; j < line.length; j += 2) {
        const x = pen + line[j - 2] * width,
          y = (line[j - 1] - 3) * scale;
        const dx = (line[j] - line[j - 2]) * width,
          dy = (line[j + 1] - line[j - 1]) * scale;
        const t = (dy === 0 ? 0.0035 : 0.0055) / Math.hypot(dx, dy);
        const p = (a: number, s: number) => paint(x + a * dx - s * t * dy, y + a * dy + s * t * dx);
        tablet.quad('iron', p(-0.02, 1), p(1.02, 1), p(1.02, -1), p(-0.02, -1), face.o);
      }
    pen += letter === 'I' ? 0.066 : 0.11;
  }
  for (const x of [-0.543, 0.543]) {
    const p = (u: number, v: number) => paint(x + u, v);
    tablet.quad('iron', p(-0.01, -0.01), p(0.01, -0.01), p(0.01, 0.01), p(-0.01, 0.01), face.o);
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const arm = (a: number, w: number) => p(a * u - w * v, a * v + w * u);
      tablet.quad('iron', arm(0.01, 0.01), arm(0.081, 0.022), arm(0.081, -0.022), arm(0.01, -0.01), face.o);
    }
  }
  // Seat the base in the slope, keeping lid, pigment and flame on one datum.
  const [x, z] = toWorldXZ(tombX, centre, [0, 0]);
  const prev = b.absY;
  b.absY = prev ?? fastTerrain(x, z);
  try {
    // A broken shaft carries the lamp. Use the same offset as its foot.
    const lampX = tombX - 1.014,
      lampZ = centre - 1.38,
      level = 1.18;
    const foot = field(lampX, level, lampZ, 'stone', new Vector3()).add(new Vector3(lampX, 0, lampZ));
    const drum = (y: number, r: number) =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i * PI) / 8;
        const radius = r + 0.006 * sin(5 * a) - 0.011 * cos(3 * a);
        return new Vector3(radius * cos(a), y, radius * sin(a)).add(foot);
      });
    sweep(tablet, 'limestone', [
      drum(-0.25, 0.234),
      drum(level - 0.16, 0.204),
      drum(level - 0.09, 0.216),
      drum(level - 0.027, 0.214),
      drum(level, 0.181),
    ]);
    // Seat the foot light on a broken paving stone. The lamp applies
    // the local displacement field to its origin, so match that datum.
    const oilX = tombX - 1,
      oilZ = centre + 0.89,
      base = 0.07;
    const support = field(oilX, base, oilZ, 'stone', new Vector3()).add(new Vector3(oilX, base, oilZ));
    const chip = (h: number, k: number) =>
      [
        [-0.15, -0.13],
        [0.16, -0.16],
        [0.208, 0.024],
        [0.137, 0.148],
        [-0.027, 0.158],
        [-0.185, 0.08],
      ].map(([u, w]) => new Vector3(u * k, h, w * k).add(support));
    sweep(tablet, 'limestone', [chip(-0.25, 1), chip(-0.024, 1.05), chip(0, 0.94)]);
    tablet.flush(b, true, true);
    if (b.mode !== 'collide') {
      if (!b.bakedCells) {
        const carving = new Acc();
        relief(carving, face);
        carving.flush(b, false, true);
      }
      standingOil(b, lampX, level, lampZ, 0.52, 1.48);
      standingOil(b, oilX, base, oilZ, -0.92, 0.57);
      markReadable('radichis', tombX - 0.235, height(0.235), centre, b.absY, 0.38);
    }
  } finally {
    b.absY = prev;
  }
}

// The road separates the standing vaults from the burial plot. Keep the
// existing Triggio passage and let its earth continue into the stripped bays.
export function casaCampi(b: Builder) {
  withStream(2007135, () => {
    const wall = new Acc(),
      detail = new Acc();
    const along = (x: number, z: number, sign = 1) => Frame.facade(x, z, 1, 0, 0, sign);
    const across = (x: number, z: number) => Frame.facade(x, z, 0, 1, -1, 0);
    // Through arches towards the baths and the burial court.
    opening(
      wall,
      detail,
      along(-0.48, -5.45, -1),
      3.7,
      1.42,
      1.66,
      1.01,
      (x) => 3.65 + 0.13 * cos(2 * x) + 0.09 * sin(3 * x) + 0.38 * sin(x * 0.82),
    );
    opening(
      wall,
      detail,
      across(-3.71, centre),
      3.46,
      1.55,
      1.86,
      0.94,
      (z) => 4.54 - 0.079 * z * z + 0.14 * cos(z * 3),
    );
    // The pair of blind arches retain a deep reveal in the rear wall.
    for (const x of [-2.18, 1.17]) {
      opening(wall, detail, along(x, 1.05, -1), 1.71, 1.07, 1.28, 1.12, (x) => 3.55 + 0.04 * x);
    }
    b.box('rubble', 7.13, 3.8, 0.47, -0.5, -0.35, 1.72);
    opening(
      wall,
      detail,
      across(3.21, centre),
      3.54,
      1.22,
      1.53,
      1.03,
      (z) => 3.27 + Math.sqrt(Math.max(0.12, 3.24 ** 2 - z * z)),
    );
    // Back of the arched recess. Deep enough to return the vault into it.
    b.box('brick', 0.66, 3.85, 7.14, 3.88, -0.39, centre);
    barrel(wall);
    // One bay to the west is roofless. The next is down to its footing.
    opening(
      wall,
      detail,
      along(-6.86, -5.46, -1),
      2.85,
      1.1,
      1.24,
      0.94,
      (x) => 2.96 - 0.19 * Math.abs(x) + 0.33 * sin(x * 1.13) + 0.085 * cos(4 * x),
    );
    remnant(wall, along(-17.8, -5.42), 8.36, [0.34, 0.5, 0.75, 0.49, 0.32, 0.6, 0.87, 1.4, 1.31, 1.85, 2.38]);
    remnant(
      wall,
      along(-15.84, 1.32),
      12.31,
      [0.55, 0.88, 0.43, 0.28, 0.68, 0.59, 0.9, 1.35, 1.28, 1.77, 2.52, 2.38, 3.06],
    );
    remnant(wall, across(-17.61, -5.41), 4.3, [0.58, 0.85, 1.18, 0.97, 0.49, 0.26]);
    remnant(wall, across(-9.45, -5.32), 2.37, [2.06, 1.23, 0.87, 0.96, 0.4]);
    graves(wall);
    memorial(b);
    wall.flush(b, true);
    if (b.mode === 'collide') return;
    // Dropped brick fragments.
    for (const [x, z] of [
      [-5.06, -4.58],
      [-8.37, -4.31],
      [-6.3, 0.24],
      [-10.4, -4.35],
      [-16.63, -1.7],
      [2.3, -4.32],
    ]) {
      for (let i = 0; i < 9; i++) {
        const w = R(0.075, 0.275),
          d = R(0.07, 0.17);
        const f = Frame.facade(x + R(-0.68, 0.68), z + R(-0.36, 0.36), cos(i), sin(i), -sin(i), cos(i));
        box(detail, i % 3 ? 'clay' : 'rubble', f, 0, 0.01, 0, w, R(0.048, 0.116), d, 0.023);
      }
    }
    detail.flush(b);
    // Hedera roots only on solid returns. Leave the two walking lines
    // and the recess with the inscription clear.
    for (const [seed, u, v, nx, nz, h, width] of [
      [407, -3.48, -5.95, 0, -1, 3.55, 2.4],
      [413, -4.21, 0.36, -1, 0, 3.34, 1.3],
      [429, -9.37, -5.92, 0, -1, 1.96, 1.4],
      [430, -8.84, -4.96, 0, 1, 1.97, 1.56],
      [445, -5.7, 0.95, 0, -1, 1.95, 1.68],
      [451, 2.35, -5.96, 0, -1, 3.14, 1.53],
    ])
      overgrow(b, { x: 0, z: 0, ry: 0, w: 1, d: 1, seed, ivy: [{ u, v, nx, nz, h, width }] });
  });
}
