// The carpentry of the court lanes. Shape each timber along its grain, with
// a broad, adzed face and small flats where the axe has taken off an edge.
import { DETAIL, rng } from '../builder';
import { Acc, Frame } from './kit';
import { sweep } from './carve';
import { stroke } from './workshop';

type Knot = [number, number, number, number]; // horizontal, height, projection, half width
function timber(a: Acc, f: Frame, knots: Knot[], depth: number) {
  const profile = DETAIL.mid
    ? [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]
    : [
        [-1, -1],
        [1, -1],
        [1, 0.6],
        [0.72, 1],
        [-0.69, 1],
        [-1, 0.75],
      ];
  sweep(
    a,
    'wood',
    knots.map(([x, y, z, r], i) => {
      const l = knots[Math.max(0, i - 1)],
        h = knots[Math.min(knots.length - 1, i + 1)];
      const t = Math.atan2(h[1] - l[1], h[0] - l[0]);
      return profile.map(([u, v]) =>
        f.p(x - Math.sin(t) * r * u, y + Math.cos(t) * r * u, z + depth * (v + u * 0.055 * Math.sin(i * 2.7 + x))),
      );
    }),
  );
}

// A braid cut into the flat of a beam, with iron surrounds and small
// copper-alloy pins. The rhythm crosses over and under at alternate knots.
function braid(a: Acc, f: Frame, x: number, y: number, z: number, w: number) {
  if (DETAIL.mid) return;
  const count = Math.max(2, Math.round(w * 3));
  for (const s of [-1, 1]) {
    const point = (i: number, d: number) => {
      const t = i / (count * 6),
        phase = t * Math.PI * count;
      return f.p(x + w * (t - 0.5), y + s * 0.059 * Math.cos(phase) + d, z + 0.009 * s * Math.sin(phase));
    };
    for (let i = 0; i < count * 6; i++)
      a.quad(
        s < 0 ? 'clay' : 'straw',
        point(i, -0.018),
        point(i, 0.018),
        point(i + 1, 0.018),
        point(i + 1, -0.018),
        f.p(x, y, z - 0.5),
      );
  }
  for (const u of [x - w * 0.5, x + w * 0.5]) {
    stroke(a, 'iron', [f.p(u, y, z - 0.052), f.p(u, y, z + 0.02)], 0.103, 0.088, 9);
    stroke(a, 'bronze', [f.p(u, y, z + 0.01), f.p(u, y, z + 0.05)], 0.067, 0.044, 8);
  }
}

type Hole = { u0: number; u1: number; v0: number; v1: number; arch?: boolean };
/** Frame only the blind bays. A bay may contain several tiers of windows,
 * and an exterior stair ends in a full height doorway at sill level. */
export function upperFrame(
  a: Acc,
  f: Frame,
  L: number,
  bottom: number,
  top: number,
  w: number,
  holes: Hole[],
  seed: number,
  bridge = false,
) {
  if (top - bottom < 1.24 || L < 1.65) return;
  const random = rng(seed * 73 + 4);
  const z = w + 0.047,
    sill = bottom + 0.04,
    head = top - 0.19;
  const rail = (x0: number, x1: number, y: number, r: number) => {
    if (x1 - x0 < 0.21) return;
    const n = Math.ceil((x1 - x0) / (DETAIL.mid ? 3 : 1.55));
    timber(
      a,
      f,
      Array.from({ length: n + 1 }, (_, i) => [
        x0 + ((x1 - x0) * i) / n,
        y - 0.045 * Math.sin((Math.PI * i) / n),
        z + 0.014 * Math.cos(i),
        r * (0.97 + random() * 0.08),
      ]),
      0.135,
    );
  };
  const cuts = holes.filter((o) => o.v1 > bottom - 0.08).sort((l, r) => l.u0 - r.u0);
  if (!bridge) {
    let x = 0;
    for (const o of cuts)
      if (o.v0 < sill + 0.18) {
        rail(x, o.u0 - 0.03, sill, 0.139);
        x = Math.max(x, o.u1 + 0.03);
      }
    rail(x, L, sill, 0.139);
  }
  rail(0, L, head, 0.115);
  // Start at corners and piers between apertures. Forked knees follow the
  // available width, rather than drawing a repeated diagonal over a window.
  const bay = (l: number, r: number) => {
    if (r - l < 0.31) return;
    const width = r - l;
    const n = Math.max(1, Math.ceil(width / 2.74));
    for (let k = 0; k < n; k++) {
      const lo = l + (k * width) / n,
        hi = lo + width / n;
      const x = lo === 0 ? 0.154 : hi === L ? L - 0.154 : (lo + hi) / 2 + (random() - 0.5) * 0.09;
      const lean = (random() - 0.5) * 0.103;
      const foot = sill - 0.04,
        rise = head - foot;
      timber(
        a,
        f,
        [
          [x, foot, z, 0.16],
          [x - lean * 0.5, foot + 0.39 * rise, z + 0.02, 0.105],
          [x + lean, head - 0.33, z, 0.135],
          [x + lean, head + 0.067, z, 0.18],
        ],
        0.143,
      );
      for (const hand of [-1, 1]) {
        const run = Math.min(hand < 0 ? x - lo : hi - x, 1.24, rise * 0.78) - 0.085;
        if (run < 0.415) continue;
        const drop = Math.min(rise * 0.89, run * (0.98 + random() * 0.35));
        timber(
          a,
          f,
          [
            [x, head - drop, z, 0.112],
            [x + hand * run * 0.24, head - drop * 0.54, z + 0.012, 0.084],
            [x + hand * run * 0.56, head - drop * 0.21, z + 0.018, 0.092],
            [x + hand * run, head - 0.016, z, 0.147],
          ],
          0.105,
        );
      }
      if (!DETAIL.mid) {
        for (const y of [head - 0.09, sill + 0.12])
          stroke(a, 'iron', [f.p(x, y, z + 0.097), f.p(x, y, z + 0.172)], 0.043, 0.033, 6);
      }
    }
  };
  let start = 0;
  for (const o of cuts) {
    bay(start, o.u0 - (bridge ? 0.165 : 0.31));
    start = Math.max(start, o.u1 + (bridge ? 0.165 : 0.43));
  }
  bay(start, L);
  if (bridge) braid(a, f, L * 0.5, bottom - 0.012, 0.166, Math.min(2.34, L * 0.45));
}

// A low tie under split, slightly cupped boards. The two sloping bargeboards
// and king post carry the silhouette. A compact tie fits below jetties.
export function porch(a: Acc, f: Frame, u: number, half: number, y: number, depth: number, seed: number) {
  const peaked = depth > 0.42;
  const v = depth - 0.075;
  const radius = half + 0.21;
  const ridge = y + 0.67 + (seed % 7) * 0.023;
  const tie = (x: number) => f.p(u + x, y, v);
  timber(
    a,
    f,
    [
      [u - radius - 0.07, y + 0.035, v, 0.158],
      [u, y, v, 0.143],
      [u + radius + 0.05, y + 0.021, v, 0.156],
    ],
    0.143,
  );
  braid(a, f, u, y + 0.014, v + 0.157, radius * 1.64);
  for (const side of [-1, 1]) {
    const x = u + side * radius;
    timber(
      a,
      f,
      [
        [x + side * 0.027, y - 0.754, 0.025, 0.105],
        [x, y - 0.25, 0.047, 0.114],
        [x, y + 0.072, 0.065, 0.14],
      ],
      0.118,
    );
    if (!peaked) continue;
    stroke(
      a,
      'wood',
      [f.p(x, y - 0.643, 0.056), f.p(x - side * 0.039, y - 0.334, v * 0.39), tie(side * radius)],
      0.103,
      0.115,
      7,
    );
    const width = radius + 0.25;
    const at = (t: number, z: number, dy: number) =>
      f.p(
        u + side * width * t,
        ridge - (ridge - y - 0.077) * t - 0.076 * Math.sin(Math.PI * t) + dy + 0.039 * (1 - z / depth),
        z,
      );
    const n = DETAIL.mid ? 2 : 5;
    for (let j = 0; j < n; j++) {
      const t = j / n,
        l = (j + 1) / n,
        lip = depth + 0.076 + 0.025 * Math.sin(j * 3.8 + side);
      const face = (dy: number) => [at(t, -0.08, dy), at(l, -0.08, dy), at(l, lip, dy), at(t, lip, dy)];
      a.hexa('wood', [...face(-0.052), ...face(0.046)], true, true);
    }
    timber(
      a,
      f,
      [
        [u, ridge - 0.064, depth, 0.096],
        [u + side * width * 0.48, y + 0.285, depth, 0.093],
        [u + side * width, y + 0.009, depth, 0.121],
      ],
      0.079,
    );
  }
  if (peaked) {
    timber(
      a,
      f,
      [
        [u, y + 0.06, v, 0.126],
        [u + 0.018, ridge - 0.09, v, 0.082],
        [u, ridge + 0.164, v, 0.122],
      ],
      0.113,
    );
    stroke(a, 'wood', [f.p(u, ridge - 0.065, -0.11), f.p(u, ridge - 0.09, depth + 0.09)], 0.112, 0.125, 7, 'straw');
  }
}

/** Open-front stores share a bearing line between the party walls. */
export function storeFrame(a: Acc, f: Frame, W: number, D: number, lip: number) {
  const z = D + 0.097,
    top = lip - 0.28;
  for (const s of [-1, 1]) {
    const x = s * (W - 0.235);
    timber(
      a,
      f,
      [
        [x, -0.13, z, 0.151],
        [x + 0.027, 0.55, z, 0.145],
        [x - 0.018, top - 0.61, z, 0.114],
        [x, top, z, 0.177],
      ],
      0.149,
    );
    timber(
      a,
      f,
      [
        [x, top - 0.85, z, 0.123],
        [x - s * 0.194, top - 0.417, z + 0.082, 0.089],
        [x - s * 0.46, top - 0.175, z + 0.13, 0.106],
        [x - s * 0.838, top, z + 0.2, 0.155],
      ],
      0.114,
    );
  }
  if (W > 1.25) {
    timber(
      a,
      f,
      [
        [-0.981, top, D + 0.335, 0.141],
        [0, top - 0.018, D + 0.347, 0.145],
        [0.987, top, D + 0.335, 0.135],
      ],
      0.119,
    );
    braid(a, f, 0, top - 0.011, D + 0.485, 1.7);
  }
}
