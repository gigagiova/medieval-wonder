import { Vector3 } from 'three';
import { DETAIL, rng } from '../builder';
import type { MatName } from '../materials';
import { Acc, Frame, withStream } from './kit';
import { stroke } from './workshop';

const tau = 2 * Math.PI;
const { cos, sin } = Math;

// Follow the outside from the bottom up, over the lip and down the inside.
// Adjacent bands share the same slightly out-of-round edge, even across metals.
type Band = [radius: number, y: number, finish?: MatName, level?: boolean];
function turn(a: Acc, f: Frame, mat: MatName, profile: Band[], n: number, scale = 1) {
  let prev: Vector3[] = [];
  for (const [r, h, finish, level] of profile) {
    const ring = Array.from({ length: n }, (_, i) => {
      const t = (tau * i) / n;
      const radius = r * scale * (1 + 0.012 * sin(3 * t) + 0.007 * cos(5 * t + 7 * h));
      return f.p(radius * sin(t), scale * (level ? h : h + 0.012 * r * sin(2 * t + 0.4)), radius * cos(t));
    });
    if (prev.length)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        a.quad(finish ?? mat, prev[i], prev[j], ring[j], ring[i]);
      }
    prev = ring;
  }
}

// One continuous textured surface. The lower edge disappears behind the stones
// or the inner wall of the brazier. Break up the skyline without loose chunks.
function fuel(a: Acc, f: Frame, radius: number, y: number, aspect = 1) {
  const n = DETAIL.mid ? 12 : 24;
  const point = (i: number, r: number, h: number) => {
    const t = (i * tau) / n;
    return f.p(radius * r * sin(t), y + h, radius * aspect * r * cos(t));
  };
  let prev = Array.from({ length: n }, (_, i) => point(i, 0.8, -0.083));
  for (const r of [1, 0.73, 0.41, 0]) {
    const ring = prev.map((_, i) =>
      point(i, r, 0.013 - 0.03 * r * r + r * (0.009 * sin(4 * i + r) + 0.008 * cos(11 * i - 7 * r))),
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      a.quad('charcoal', prev[i], prev[j], ring[j], ring[i]);
    }
    prev = ring;
  }
}

// In the hall the long, low oval leaves room for a second pair of billets.
function firePit(a: Acc, f: Frame, hall: boolean, seed: number) {
  const r = rng(seed);
  const size = hall ? 1.56 : 1;
  const count = hall ? 15 : 11;
  const aspect = hall ? 0.82 : 0.87;
  const edge = Array.from({ length: count }, (_, i) => (tau * (i + 0.28 * r())) / count);
  const at = (t: number, radius: number, y: number) =>
    f.p(size * radius * sin(t), y, size * radius * aspect * cos(t));
  withStream(seed, () => {
    for (let i = 0; i < count; i++) {
      const l = edge[i],
        u = edge[(i + 1) % count] - 0.011;
      const h = (hall ? 0.154 : 0.136) + 0.063 * r();
      const outer = 0.56 + 0.077 * r(),
        inner = 0.381 + 0.048 * r();
      const corners = [-0.087, h].flatMap((y) => [
        at(l, inner, y),
        at(l, outer, y + 0.013),
        at(u, outer + 0.032 * r(), y - 0.022),
        at(u, inner - 0.026 * r(), y + 0.012),
      ]);
      a.hexa(i % 5 === 2 ? 'block' : 'limestone', corners, true);
    }
  });
  fuel(a, f, size * 0.45, 0.127, aspect);
  if (DETAIL.mid) return;
  // Darkened heartwood, with a few hot split ends above the ash.
  for (let i = 0; i < (hall ? 7 : 4); i++) {
    const t = (tau * i) / (hall ? 7 : 4) + 0.32 * r();
    stroke(
      a,
      'charcoal',
      [at(t, 0.365, 0.148), at(t + 0.42, 0.244, 0.153), at(t + 0.68, 0.103, 0.174 + 0.047 * r())],
      0.039 * size,
      0.026 * size,
      6,
      i % 3 ? 'ember' : 'charcoal',
    );
  }
}

function cauldron(a: Acc, f: Frame, hall: boolean) {
  const s = hall ? 1.44 : 1;
  const metal = hall ? 'bronze' : 'iron';
  const p = (x: number, y: number, z = 0) => f.p(x * s, y * s, z * s);
  const body: Band[] = DETAIL.mid
    ? [
        [0, 0],
        [0.161, 0.036],
        [0.213, 0.124],
        [0.184, 0.234],
        [0.2, 0.26],
        [0.17, 0.26],
        [0.177, 0.118],
        [0, 0.021],
      ]
    : [
        [0, 0],
        [0.087, 0.008],
        [0.149, 0.033],
        [0.191, 0.074],
        [0.211, 0.126],
        [0.213, 0.163],
        [0.206, 0.192, metal],
        [0.192, 0.219, metal],
        [0.183, 0.227, metal],
        [0.185, 0.247, metal],
        [0.199, 0.25, 'bronze'],
        [0.202, 0.26, 'bronze'],
        [0.196, 0.269, 'bronze'],
        [0.178, 0.269, 'bronze'],
        [0.172, 0.261, metal],
        [0.171, 0.222],
        [0.196, 0.164],
        [0.192, 0.118],
        [0.16, 0.068],
        [0.092, 0.029],
        [0, 0.018],
      ];
  turn(a, f, 'iron', body, DETAIL.mid ? 12 : 24, s);
  // A shallow meniscus and a few pieces of leek break the reflection.
  // The horizontal surface also hides the firelit interior below the liquid.
  turn(
    a,
    f,
    'clay',
    [
      [0.185, 0.216, 'clay', true],
      [0.163, 0.211, 'clay', true],
      [0.093, 0.212, 'clay', true],
      [0, 0.211],
    ],
    DETAIL.mid ? 12 : 24,
    s,
  );
  if (!DETAIL.mid) {
    for (let i = 0; i < 11; i++) {
      const t = 2.4 * i,
        r = 0.043 * Math.sqrt(i);
      const x = r * cos(t),
        z = r * sin(t);
      stroke(
        a,
        i % 3 ? 'leek' : 'bone',
        [p(x, 0.208, z), p(x + 0.024 * cos(t * 4), 0.212, z + 0.024 * sin(t * 4))],
        0.009 * s,
        0.006 * s,
        4,
      );
    }
  }
  // Riveted ears carry the bail clear of the rim. The hook crosses its crown.
  for (const side of [-1, 1]) {
    stroke(
      a,
      metal,
      [p(side * 0.196, 0.154), p(side * 0.223, 0.205), p(side * 0.223, 0.255), p(side * 0.18, 0.235)],
      0.018 * s,
      0.014 * s,
    );
    if (!DETAIL.mid)
      stroke(a, 'bronze', [p(side * 0.207, 0.221), p(side * 0.245, 0.221)], 0.014 * s, 0.012 * s, 7);
  }
  const steps = DETAIL.mid ? 6 : 14;
  const bail = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (Math.PI * i) / steps;
    return p(0.232 * cos(t), 0.221 + 0.236 * sin(t), 0.019 * sin(t));
  });
  stroke(a, 'iron', bail, 0.011 * s, 0.011 * s, DETAIL.mid ? 4 : 6);
}

// Right-handed local axes keep the inside of the pot visible even in rooms
// whose facade frame faces into the house.
export function cookingHearth(a: Acc, f: Frame, hall: boolean, seed: number) {
  firePit(a, f, hall, seed);
  const p = f.p.bind(f);
  const bottom = hall ? 0.467 : 0.408;
  cauldron(a, new Frame(p(0, bottom, 0), f.x, f.y, f.z), hall);
  const top = hall ? 1.49 : 1.33;
  const eye = bottom + (hall ? 1.44 : 1) * 0.457;
  // A return bend over the pole and a smaller one beneath the carrying bail.
  stroke(
    a,
    'iron',
    [
      p(0, top - 0.076, -0.031),
      p(0, top + 0.012, -0.05),
      p(0, top + 0.041, 0),
      p(0, top + 0.02, 0.046),
      p(0, eye + 0.082, 0.066),
      p(0, eye - 0.01, 0.057),
      p(0, eye - 0.018, 0.023),
      p(0, eye, -0.015),
      p(0, eye + 0.041, -0.018),
    ],
    0.014,
    0.01,
  );
  if (hall) {
    for (const side of [-1, 1]) {
      const q = (r: number, y: number, z = 0) => p(side * r, y, z);
      stroke(
        a,
        'iron',
        [q(0.81, -0.087), q(0.782, 0.34), q(0.746, 1.32), q(0.74, top - 0.045), q(0.74, top + 0.078, 0.062)],
        0.039,
        0.024,
        7,
      );
      stroke(a, 'iron', [q(0.745, 1.29), q(0.74, top - 0.05, -0.059), q(0.74, top + 0.094, -0.071)], 0.025, 0.017);
      stroke(a, 'bronze', [q(0.747, 1.303), q(0.745, 1.36)], 0.042, 0.039, 8);
    }
    stroke(a, 'iron', [p(-0.879, top, 0), p(0, top - 0.004, 0), p(0.88, top, 0)], 0.032, 0.029, 8);
  } else {
    for (let i = 0; i < 3; i++) {
      const t = (tau * i) / 3 + 0.32;
      const q = (r: number, h: number) => p(r * cos(t), h, 0.87 * r * sin(t));
      stroke(
        a,
        'wood',
        [q(0.709, -0.03), q(0.326, 0.784), q(0.033, 1.317), q(-0.072, 1.49 + 0.03 * i)],
        0.037,
        0.019,
        6,
      );
    }
    if (!DETAIL.mid)
      for (let i = 0; i < 3; i++) {
        const h = 1.305 + 0.021 * i;
        stroke(
          a,
          'straw',
          Array.from({ length: 10 }, (_, j) =>
            p(0.065 * cos((tau * j) / 9), h + 0.007 * sin(j), 0.057 * sin((tau * j) / 9)),
          ),
          0.012,
          0.011,
          4,
        );
      }
  }
}

// Freestanding watch fire. All dimensions share the lamp's rigid base.
// The hoop ties the legs together, three straps continue up the bowl wall.
export function watchFire(a: Acc, f: Frame) {
  const n = DETAIL.mid ? 14 : 28;
  turn(
    a,
    f,
    'iron',
    [
      [0, 0.912],
      [0.127, 0.915],
      [0.209, 0.939],
      [0.253, 0.966],
      [0.313, 1.022],
      [0.37, 1.107],
      [0.415, 1.216],
      [0.441, 1.229, 'bronze'],
      [0.446, 1.25, 'bronze'],
      [0.434, 1.269, 'bronze'],
      [0.408, 1.268, 'bronze'],
      [0.396, 1.251],
      [0.385, 1.211],
      // The charcoal rests on the false bottom of the bowl.
      [0.347, 1.132],
      [0.297, 1.115, 'iron', true],
      [0, 1.115],
    ],
    n,
  );
  turn(
    a,
    f,
    'iron',
    [
      [0.237, 0.328],
      [0.262, 0.328],
      [0.262, 0.369],
      [0.237, 0.369],
      [0.237, 0.328],
    ],
    n,
  );
  fuel(a, f, 0.334, 1.198);
  for (let i = 0; i < 3; i++) {
    const t = (i * tau) / 3;
    const q = (r: number, h: number) => f.p(r * sin(t), h, r * cos(t));
    stroke(
      a,
      'iron',
      [
        q(0.374, 0.035),
        q(0.326, 0.048),
        q(0.285, 0.146),
        q(0.24, 0.354),
        q(0.193, 0.774),
        q(0.204, 0.945),
        q(0.307, 1.006),
        q(0.38, 1.108),
        q(0.423, 1.227),
      ],
      0.036,
      0.023,
      6,
    );
    if (DETAIL.mid) continue;
    stroke(
      a,
      'iron',
      [q(0.195, 0.68), q(0.234, 0.792), q(0.325, 0.898), q(0.347, 0.967), q(0.325, 1.035)],
      0.015,
      0.02,
    );
    stroke(a, 'bronze', [q(0.228, 0.35), q(0.289, 0.35)], 0.023, 0.017, 7);
    stroke(a, 'bronze', [q(0.382, 1.128), q(0.424, 1.113)], 0.021, 0.015, 7);
    stroke(a, 'bronze', [q(0.193, 0.777), q(0.196, 0.816)], 0.036, 0.032, 7);
  }
  // Two turned-out lifting loops with thickened terminals.
  for (const side of [-1, 1]) {
    const q = (r: number, h: number, z: number) => f.p(side * r, h, z);
    stroke(
      a,
      'iron',
      [
        q(0.372, 1.17, -0.089),
        q(0.45, 1.183, -0.11),
        q(0.514, 1.228, -0.081),
        q(0.534, 1.246, 0),
        q(0.51, 1.228, 0.081),
        q(0.45, 1.183, 0.11),
        q(0.372, 1.17, 0.089),
      ],
      0.018,
      0.018,
      6,
    );
  }
}
