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
// Leave the kiln brick ends proud by a few centimetres on the exposed side.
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
  const n = Math.ceil((PI * r) / 0.117);
  for (let i = 0; i < n; i++) {
    const angle = ((i + 0.5) * PI) / n,
      span = (0.465 * PI) / n;
    const end = r + R(0.238, 0.315),
      front = d + R(0.047, 0.079);
    const p = (a: number, s: number, z: number) => f.p(-cos(a) * s, rise + sin(a) * s, z);
    const strip = (a: number) => [
      p(a, r + 0.035, d - 0.16),
      p(a, end, d - 0.16),
      p(a, end, front),
      p(a, r + 0.035, front),
    ];
    detail.hexa('firedBlock', [...strip(angle - span), ...strip(angle + span)]);
  }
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
  // A low masonry chest inset into the earth. Some of the mortar bed
  // shows in the gaps between the reused stones.
  box(tablet, 'rubble', face, 0, 0.075, 0, 1.01, 0.34, 0.386, 0.006);
  const joints = [-1.03, -0.65, -0.17, 0.11, 0.63, 1.02];
  for (let i = 1; i < joints.length; i++) {
    const l = joints[i - 1],
      r = joints[i];
    box(tablet, 'limestone', face, (l + r) / 2, 0.078, 0.392, (r - l) / 2 - 0.01, 0.3, R(0.047, 0.075), 0.012);
  }
  // The slight pitch recalls the Cividale lid. Keep the two writing
  // surfaces planar even where the arrises have been worn away.
  const height = (w: number) => 0.793 - 0.48 * Math.abs(w);
  const end = (x: number, bevel: number) => {
    const p = (w: number, y: number) => face.p(x, y, w);
    const back = -0.47 + bevel,
      front = 0.47 - bevel;
    const slope = (w: number) => p(w, height(w) - bevel);
    return [
      p(back, 0.432),
      p(back + 0.044, 0.392),
      p(front - 0.038, 0.392),
      p(front, 0.425),
      p(front, 0.534 - bevel),
      slope(front - 0.026),
      slope(0.026),
      slope(-0.026),
      slope(back + 0.03),
      p(back, 0.528 - bevel),
    ];
  };
  sweep(tablet, 'carvedMarble', [end(-1.087, 0.038), end(-1.043, 0), end(1.02, 0), end(1.08, 0.053)]);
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
  let pen = -0.49;
  for (const letter of 'RADICHIS') {
    const width = 0.029,
      scale = R(0.033, 0.036);
    for (const line of strokes[letter])
      for (let j = 2; j < line.length; j += 2) {
        const x = pen + line[j - 2] * width,
          y = (line[j - 1] - 3) * scale;
        const dx = (line[j] - line[j - 2]) * width,
          dy = (line[j + 1] - line[j - 1]) * scale;
        const t = (dy === 0 ? 0.0045 : 0.0065) / Math.hypot(dx, dy);
        const p = (a: number, s: number) => paint(x + a * dx - s * t * dy, y + a * dy + s * t * dx);
        tablet.quad('iron', p(-0.02, 1), p(1.02, 1), p(1.02, -1), p(-0.02, -1), face.o);
      }
    pen += letter === 'I' ? 0.092 : 0.136;
  }
  for (const x of [-0.71, 0.71]) {
    const p = (u: number, v: number) => paint(x + u, v);
    tablet.quad('iron', p(-0.01, -0.01), p(0.01, -0.01), p(0.01, 0.01), p(-0.01, 0.01), face.o);
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const arm = (a: number, w: number) => p(a * u - w * v, a * v + w * u);
      tablet.quad('iron', arm(0.01, 0.01), arm(0.101, 0.028), arm(0.101, -0.028), arm(0.01, -0.01), face.o);
    }
  }
  // Seat the base in the slope, keeping lid, pigment and flame on one datum.
  const [x, z] = toWorldXZ(tombX, centre, [0, 0]);
  const prev = b.absY;
  b.absY = prev ?? fastTerrain(x, z);
  try {
    // A broken shaft carries the lamp. Use the same offset as its foot.
    const lampX = tombX - 0.79,
      lampZ = centre - 1.24,
      level = 1.02;
    const foot = field(lampX, level, lampZ, 'stone', new Vector3()).add(new Vector3(lampX, 0, lampZ));
    const drum = (y: number, r: number) =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i * PI) / 8;
        const radius = r + 0.006 * sin(5 * a) - 0.011 * cos(3 * a);
        return new Vector3(radius * cos(a), y, radius * sin(a)).add(foot);
      });
    sweep(tablet, 'limestone', [
      drum(-0.25, 0.234),
      drum(0.86, 0.204),
      drum(0.93, 0.216),
      drum(0.993, 0.214),
      drum(level, 0.181),
    ]);
    tablet.flush(b, true, true);
    if (b.mode !== 'collide') {
      standingOil(b, lampX, level, lampZ, 0.52, 1.75);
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
