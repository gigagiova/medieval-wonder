// Shape first. Loft the *entire* outline through successive sections. Both
// sides of a change in radius share the same loop so the highlights turn
// around the edge, even in the low resolution distance mesh.
import * as T from 'three';
import { Acc, Frame } from './kit';
import { DETAIL, rng } from '../builder';
import type { MatName } from '../materials';

type V = T.Vector3;
const { sin, cos, PI } = Math;
const tau = 2 * PI;

export function sweep(a: Acc, m: MatName, rings: V[][], seal = true, sideMaterial?: (index: number) => MatName) {
  const n = rings[0].length;
  for (let i = 1; i < rings.length; i++) {
    const l = rings[i - 1],
      r = rings[i];
    const inside = new T.Vector3();
    for (let j = 0; j < n; j++) inside.add(l[j]).add(r[j]);
    inside.multiplyScalar(0.5 / n);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      a.quad(sideMaterial?.(j) ?? m, l[j], l[k], r[k], r[j], inside);
      if (!seal || j === 0 || k === 0) continue;
      if (i === 1) a.tri(m, l[0], l[j], l[k], inside);
      if (i === rings.length - 1) a.tri(m, r[0], r[j], r[k], inside);
    }
  }
}

// A pared branch with swellings at the crotch and foot. The grain twists
// along the neutral axis of the bent wood. No mitred corners at the bends.
export function bough(a: Acc, f: Frame, knots: number[][], n = 6, m: MatName = 'wood') {
  const points = knots.map(([u, v, w]) => f.p(u, v, w));
  let up = f.z.clone();
  sweep(
    a,
    m,
    points.map((p, i) => {
      const d = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      if (Math.abs(d.dot(up)) > 0.97) up = f.x.clone();
      const side = new T.Vector3().crossVectors(up, d).normalize();
      up.crossVectors(d, side).normalize();
      return Array.from({ length: n }, (_, j) => {
        const t = (tau * j) / n + 0.114 * i;
        const r = knots[i][3] * (1 + 0.079 * cos(3 * t + i * 0.27));
        return p
          .clone()
          .addScaledVector(up, cos(t) * r)
          .addScaledVector(side, sin(t) * r);
      });
    }),
  );
}

// One moulded member. It rises over the posts, drops under its own weight,
// then kicks up at the splintered ends. Different top and bottom profiles.
export function cornice(
  a: Acc,
  f: Frame,
  m: MatName,
  y: number,
  w: number,
  half: number,
  h: number,
  d: number,
  seed: number,
) {
  const rand = rng(seed);
  const section = [
    [-0.52, -0.68],
    [-0.23, -1],
    [0.57, -1],
    [1, -0.64],
    [1, 0.74],
    [0.76, 1],
    [-0.24, 1],
    [-0.56, 0.73],
  ];
  const steps = DETAIL.mid ? 5 : 12;
  const lean = (rand() - 0.5) * 0.23;
  sweep(
    a,
    m,
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (i * 2) / steps - 1,
        r = 0.85 + 0.21 * t * t + 0.09 * sin(7 * t + seed);
      const mid = y + lean * t + 0.095 * (t * t - 0.52) + 0.04 * sin(6 * t);
      return section.map(([v, z]) =>
        f.p(
          t * half + (i === 0 || i === steps ? (rand() - 0.5) * 0.15 : 0),
          mid + h * r * v + (rand() - 0.5) * 0.026,
          w + z * d * r + 0.045 * cos(3.9 * t),
        ),
      );
    }),
  );
}

// Column with hollow flutes, a swelling belly and a carved bell. A broken
// shaft ends in an oblique fracture. Capital leaves curl away from the bell.
export function shaft(
  a: Acc,
  f: Frame,
  u: number,
  w: number,
  h: number,
  r: number,
  seed: number,
  broken = false,
  m: MatName = 'marble',
) {
  const rand = rng(seed),
    ph = rand() * tau;
  const lean = (rand() - 0.5) * r * 0.72;
  const n = DETAIL.mid ? 8 : broken ? 12 : 16;
  const body = broken ? h : h - 1.41 * r;
  const course = [
    [-0.26, 1.76],
    [0.12 * r, 1.87],
    [0.51 * r, 1.76],
    [0.68 * r, 1.38],
    [0.87 * r, 1.51],
    [1.08 * r, 1.48],
    [1.26 * r, 1.11],
    [1.39 * r, 1.17],
    [1.52 * r, 1.03],
    [1.52 * r + (body - 1.52 * r) * 0.28, 1.015],
    [1.52 * r + (body - 1.52 * r) * 0.69, 0.928],
    [body, 0.849],
  ];
  if (!broken)
    course.push(
      [body + 0.103 * r, 1.11],
      [body + 0.29 * r, 1.02],
      [body + 0.46 * r, 0.96],
      [h - 0.51 * r, 1.33],
      [h - 0.39 * r, 1.64],
      [h - 0.21 * r, 1.47],
      [h, 1.72],
    );
  const rings = course.map(([y, k], i) =>
    Array.from({ length: n }, (_, j) => {
      const t = (tau * j) / n + ph;
      const fluted = i >= 8 && i <= 11;
      const wear = 0.037 * sin(3 * t + y) + 0.032 * cos(7 * t + 2 * y);
      // Shallow worn flutes keep the narrow ridges from reading as fins.
      const R = r * k * (1 + wear - (fluted && j % 2 ? 0.058 : 0));
      const dy =
        broken && i === course.length - 1
          ? r * (0.46 * cos(t + ph) + rand() * 0.41 - 0.24)
          : 0.022 * sin(t * 4 + ph + 0.5 * i);
      return f.p(u + R * cos(t) + (lean * y) / h, y + dy, w + R * sin(t) + r * 0.145 * sin(y * 1.6));
    }),
  );
  sweep(a, m, rings);
  if (broken || DETAIL.mid) return;
  for (let i = 0; i < 8; i++) {
    const t = (tau * i) / 8 + ph;
    const centre = u + lean;
    const leaf = [
      [0.87, 0.9, 0.11],
      [1.08, 0.66, 0.28],
      [1.41, 0.51, 0.33],
      [1.58, 0.61, 0.23],
      [1.59, 0.78, 0.036],
    ];
    const loops = leaf.map(([l, v, b]) =>
      [-1, 0, 1].map((j) => {
        const angle = t + j * b;
        const R = r * (l + (j === 0 ? 0.105 : -0.05));
        return f.p(centre + R * cos(angle), h - v * r, w + R * sin(angle));
      }),
    );
    for (let j = 1; j < loops.length; j++)
      for (let k = 0; k < 2; k++) {
        const l = loops[j - 1],
          q = loops[j];
        a.quad(m, l[k], l[k + 1], q[k + 1], q[k], f.p(centre, h - r, w));
      }
  }
}

// The intrados runs without a join from one foundation up over the arch
// to the other. Independent outer edges follow the pattern of a collapse.
// The deep bevels at the breaks catch the last light from the side.
export function breachedBay(
  a: Acc,
  f: Frame,
  m: MatName,
  L: number,
  H: number,
  D: number,
  spring: number,
  r: number,
  seed: number,
  collision = false,
) {
  const rand = rng(seed),
    sign = rand() > 0.5 ? 1 : -1;
  const slices: V[][] = [];
  const half = L / 2;
  const section = (x: number, y: number, X: number, Y: number, t: number) => {
    const z = 0.105 * Math.sin(t * 5.32 + seed) + 0.04 * Math.sin(t * 12);
    const depth = D * (0.49 + 0.071 * cos(t * 7) + 0.06 * rand());
    const width = Math.hypot(X - x, Y - y);
    const lip = Math.min(0.23, 0.112 / width);
    const chip = Math.min(0.32, (0.13 + 0.12 * rand()) / width);
    const shape =
      DETAIL.mid || collision
        ? [
            [0, -1],
            [1, -1],
            [1, 1],
            [0, 1],
          ]
        : [
            [0, -0.71],
            [lip, -1],
            [1 - chip, -1],
            [1, -0.52],
            [1, 0.54],
            [1 - chip, 1],
            [lip, 1],
            [0, 0.69],
          ];
    slices.push(
      shape.map(([s, d]) =>
        f.p(x + (X - x) * s, y + (Y - y) * s, z + depth * d * (1 + 0.088 * sin(7 * t + d + 3 * s))),
      ),
    );
  };
  const height = Math.max(spring + r + 0.45, H);
  const pier = (s: number, start: boolean) => {
    const rows = DETAIL.mid ? 2 : 5;
    for (let k = 0; k <= rows; k++) {
      const t = start ? k / rows : 1 - k / rows;
      const toe = 0.125 * Math.cos(t * 5 + seed) * t - 0.03;
      const side = half - (half - r - 0.32) * (0.1 + 0.39 * t + 0.095 * sin(t * 4.1 + seed + s) + rand() * 0.128);
      section(
        s * (r + toe),
        spring * t,
        s * side,
        spring * t + (k === 0 || k === rows ? 0 : rand() * 0.19 - 0.09),
        s * (1.6 - t * 0.6),
      );
    }
  };
  pier(-1, true);
  const n = DETAIL.mid ? 8 : 14;
  const peak = sign * 0.36;
  for (let i = 1; i < n; i++) {
    const t = i / n,
      angle = Math.PI * t,
      x = -cos(angle),
      y = sin(angle);
    const extra = height - spring - r - 0.41;
    const crest = Math.exp(-((x - peak) ** 2) * 4.4);
    const radial = r + 0.42 + extra * (0.58 * crest + 0.3 * rand() + 0.12);
    const shoulder = (half - r - 0.32) * 0.44 * (1 - y) ** 2;
    const outerX = Math.min(half - 0.05, radial + shoulder) * x;
    const outerY = Math.max((r + 0.39) * y, radial * y);
    const radius = r + 0.052 * sin(5 * angle + seed) + 0.038 * rand();
    section(x * radius + 0.1 * y * sign, spring + y * radius, outerX, spring + outerY, t * 2 - 1);
  }
  pier(1, false);
  sweep(a, m, slices);
  if (!DETAIL.mid && !collision) {
    // Crumbling rubble at the feet and broken tendrils growing from
    // exposed joints. Keep both clear of the intrados.
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const x = sign * (r + 0.21 + rand() * (half - r - 0.37)),
          z = D * (rand() - 0.5) * 1.91;
        const h = 0.34 + rand() * 0.31,
          angle = rand() * tau,
          rad = 0.125 + rand() * 0.192;
        sweep(
          a,
          j % 4 ? m : 'block',
          [0.11, h * 0.85, h].map((y, k) =>
            Array.from({ length: 5 }, (_, l) => {
              const t = angle + (tau * l) / 5,
                R = rad * [1, 0.82, 0.49][k];
              return f.p(x + R * cos(t), y + 0.052 * sin(t * 2 + angle), z + R * 0.82 * sin(t));
            }),
          ),
        );
      }
      const start = spring + r * 0.73;
      const x = sign * (r + 0.26);
      for (const face of [-1, 1]) {
        const z = face * D * 0.53;
        let tip = f.p(x, start, z);
        for (let j = 1; j <= 8; j++) {
          const next = f.p(x + 0.079 * sin(j * 0.87), start - j * 0.164, z + 0.074 * cos(j * 0.526));
          const p = next
            .clone()
            .addScaledVector(f.x, 0.16 * sign * (j % 2 ? 1 : -1))
            .addScaledVector(f.y, -0.098);
          const q = tip.clone().lerp(next, 0.4).addScaledVector(f.z, 0.067);
          a.tri('leaf', tip, q, p);
          a.tri('leaf', q, next, p);
          tip = next;
        }
      }
    }
  }
  // Roll of wedge bricks. Run a thin open-backed strip over each face
  // of the barrel, sinking the joints into the parent wall.
  if (!DETAIL.mid && !collision)
    for (const side of [-1, 1]) {
      let prev: V[] = [];
      const pass = (t: number, rise: number, span: number) => {
        const angle = t * PI;
        const z = 0.105 * sin((2 * t - 1) * 5.32 + seed) + 0.04 * sin((2 * t - 1) * 12);
        const q = r + 0.05 * sin(5 * angle + seed);
        const p = (v: number, d: number) =>
          f.p(
            -(q + v) * cos(angle) + 0.1 * sin(angle) * sign,
            spring + (q + v) * sin(angle),
            z + side * (D * 0.54 + d),
          );
        const row = [p(0.006, -0.14), p(0.026, rise - 0.02), p(span * 0.78, rise), p(span, -0.112)];
        if (prev.length)
          for (let j = 1; j < row.length; j++) {
            const inside = p(0.15, -0.31);
            a.quad(m, prev[j - 1], prev[j], row[j], row[j - 1], inside);
          }
        prev = row;
      };
      for (let i = 0; i < n; i++) {
        const rise = rand() < 0.095 ? -0.026 : 0.084 + 0.053 * rand(),
          span = 0.213 + 0.095 * rand();
        pass(i / n, -0.001, 0.226);
        pass((i + 0.17) / n, rise, span);
        pass((i + 0.87) / n, rise - 0.009, span + 0.026);
      }
      pass(1, -0.045, 0.208);
    }
}

// Forks support a bent trestle. A raised corner on one side lifts the
// cloth diagonally. The cloth continues over the rail into a hanging hem.
export function marketFrame(a: Acc, f: Frame, seed: number) {
  const phase = seed * 2.31,
    lean = sin(phase) * 0.17 + 0.054;
  const post = (s: number) => s * 1.087;
  const peak = (s: number) => 2.61 + s * lean;
  for (const s of [-1, 1]) {
    const x = post(s);
    bough(
      a,
      f,
      [
        [x * 1.09, -0.22, 0.28, 0.118],
        [x * 1.05, 0.24, 0.26, 0.094],
        [x, 0.71, 0.28, 0.063],
        [x * 0.94, 1.49, 0.29, 0.055],
        [x, 1.99, 0.246, 0.085],
        [x * 1.04, peak(s) - 0.22, 0.23, 0.061],
        [x * 1.075, peak(s) + 0.023, 0.21, 0.029],
      ],
      7,
    );
    bough(a, f, [
      [x, 1.81, 0.25, 0.072],
      [x * 1.045, 2.03, 0.05, 0.058],
      [x * 1.07, 2.08 + s * lean * 0.68, -0.39, 0.044],
      [x * 1.18, peak(s) - 0.465, -0.928, 0.031],
    ]);
    bough(a, f, [
      [x, 1.95, 0.25, 0.073],
      [x * 0.9, 2.18, 0.259, 0.055],
      [x * 0.7, peak(s) - 0.25, 0.26, 0.037],
      [x * 0.38, 2.36, 0.27, 0.03],
    ]);
    bough(a, f, [
      [x * 1.18, peak(s) - 0.465, -0.928, 0.042],
      [x * 1.095, peak(s) - 0.155, -0.19, 0.058],
      [x * 1.03, peak(s), 0.26, 0.054],
      [x * 1.127, peak(s) - 0.114, 0.67, 0.043],
      [x * 1.18, peak(s) - 0.196, 0.97, 0.021],
    ]);
    for (const v of [-1, 1]) {
      bough(a, f, [
        [s * 1.01, -0.18, v * 0.416, 0.094],
        [s * 0.96, 0.132, v * 0.375, 0.076],
        [s * 0.912, 0.51, v * 0.272, 0.051],
        [s * 0.886, 0.71, v * 0.251, 0.071],
        [s * 0.83, 0.826, v * 0.31, 0.06],
      ]);
      bough(a, f, [
        [s * 0.917, 0.38, v * 0.29, 0.061],
        [s * 0.807, 0.593, v * 0.286, 0.05],
        [s * 0.588, 0.727, v * 0.275, 0.061],
        [s * 0.36, 0.783, v * 0.278, 0.045],
      ]);
    }
    // Binding slipping down the fork.
    for (let j = 0; j < 3; j++) {
      const h = 2 + j * 0.031;
      bough(
        a,
        f,
        [
          [x - 0.068, h + 0.02, 0.25, 0.018],
          [x - 0.045, h, 0.32, 0.019],
          [x + 0.04, h, 0.33, 0.021],
          [x + 0.084, h, 0.245, 0.019],
        ],
        4,
        'straw',
      );
    }
  }
  // The roof, cords and beam use the same ridge line, even on the low side.
  const ridge = (u: number) => 2.365 + lean * u + 0.245 * u * u;
  bough(a, f, Array.from({ length: 9 }, (_, i) => {
    const u = (i - 4) * 0.249;
    return [u * 1.12, ridge(u), 0.26, 0.057 + 0.006 * sin(i)];
  }));
  // Two bearers under the boards. A cornice here used to poke up through the goods.
  for (const side of [-1, 1]) {
    bough(a, f, [-1, -0.86, -0.21, 0.3, 0.86, 1].map(u =>
      [u * 1.125, 0.763 + 0.01 * cos(4 * u + phase), side * 0.29, 0.077]));
  }
  // Live-edged boards. Tops remain level under the pottery.
  for (let j = -2; j <= 2; j++) {
    const w = j * 0.179;
    const rings = Array.from({ length: 6 }, (_, i) => {
      const x = (i * 0.4 - 1) * (1.093 + 0.037 * cos(j + phase)),
        z = w + 0.023 * cos(i + j + phase);
      const y = 0.89 - 0.003 * sin(i * 1.9 + j + phase);
      return [
        [-0.097, -0.068],
        [-0.112, -0.021],
        [-0.095, 0],
        [0.085, 0],
        [0.106, -0.031],
        [0.094, -0.077],
      ].map(([dz, dy]) => f.p(x + 0.018 * sin(66 * dy + i), y + dy, z + dz));
    });
    sweep(a, 'wood', rings);
  }
  // The market faces inward (-w). Cloth sits on the forks, sags along
  // the ridge and rolls over the lower, customer-facing edge.
  const depths = [0.99, 0.67, 0.43, 0.26, 0.04, -0.19, -0.43, -0.71, -0.94, -0.985, -0.97];
  const cloth = (i: number, j: number) => {
    const u = i / 12 - 1, w = depths[j];
    const hem = Math.max(0, j - 8) / 2;
    const t = Math.min(1, Math.abs(w - 0.26) / (w > 0.26 ? 0.73 : 1.2));
    const breadth = 1.12 + t * 0.185;
    const x = u * (breadth + 0.056);
    const v = x / breadth, pull = Math.max(0, 1 - v * v);
    const fold = sin(u * 11 + w * 1.8 + phase) + 0.26 * cos(u * 18 - w * 2);
    const fall = w > 0.26 ? 0.18 * t : 0.27 * t + 0.17 * t * t;
    const h = ridge(v) + 0.068 - fall - 0.078 * pull * sin(t * PI);
    const edge = 0.177 + 0.035 * cos(phase + u * 10) + 0.021 * fold;
    return f.p(x + 0.015 * fold * t, h + 0.031 * t * pull * fold - edge * hem,
      w + 0.035 * t * fold * (0.25 + hem));
  };
  const fabric = (p: V, q: V, r: V, s: V, m: MatName = 'cloth') => {
    a.quad(m, p, q, r, s);
    // Both sides must use the same diagonal on a twisted patch.
    a.quad(m, p, s, r, q);
  };
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < depths.length - 1; j++)
      fabric(cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1),
        j === 8 && seed % 2 === 0 ? 'straw' : 'cloth');
  // The seller's cloth is tucked onto the counter and held by the wares.
  const fold = (i: number, k: number) => {
    const u = i / 10 - 1, t = Math.max(0, k - 2) / 4;
    const billow = sin(u * 12 + 0.8 * t + phase) * 0.03 + 0.008 * cos(18 * u - t);
    const drop = 0.28 + 0.206 * (1 - u * u) + 0.074 * sin(phase + 3.44 * u) + 0.024 * cos(u * 15);
    return f.p(
      0.745 * u + 0.044 * t * t * sin(phase),
      (k === 0 ? 0.886 : k === 1 ? 0.899 : 0.894) - t * drop,
      k === 0 ? -0.245 : k === 1 ? -0.435 : -0.505 - 0.064 * sin(PI * t) + billow * (0.4 + t),
    );
  };
  if (seed % 3 !== 1)
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 6; j++)
        fabric(fold(i, j), fold(i + 1, j), fold(i + 1, j + 1), fold(i, j + 1), j === 5 ? 'straw' : 'cloth');
  return (x: number) => f.p(x, ridge(x / 1.12), 0.26);
}

// Moulded inscription base, battered at the foot, chipped where the
// missing statue was prised out. The courses share one continuous skin.
export function dedication(a: Acc, f: Frame) {
  const profile = [
    [-0.19, 0.57],
    [0.06, 0.6],
    [0.127, 0.59],
    [0.171, 0.54],
    [0.255, 0.498],
    [0.3, 0.481],
    [0.38, 0.433],
    [0.74, 0.426],
    [0.886, 0.418],
    [0.957, 0.483],
    [0.99, 0.457],
    [1.027, 0.518],
    [1.114, 0.537],
    [1.182, 0.489],
    [1.144, 0.346],
    [1.09, 0.193],
  ];
  const curve = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.52);
  sweep(
    a,
    'marble',
    profile.map(([y, r], i) =>
      Array.from({ length: 24 }, (_, j) => {
        const t = (j * tau) / 24,
          fault = Math.max(0, cos(t - 2.32)) ** 12;
        const s = r * (1 + 0.016 * sin(5 * t + y * 1.6) - 0.16 * fault * (y > 0.87 ? 1 : 0.18));
        return f.p(
          s * curve(cos(t)) + 0.023 * y,
          y + 0.018 * sin(3 * t + y * 3) - fault * (i > 10 ? 0.114 : 0),
          s * curve(sin(t)),
        );
      }),
    ),
  );
}
