import { Acc, Frame } from '../arch/kit';
import { sweep } from '../arch/carve';

const { sin, cos, PI, hypot } = Math;
const marble = 'reliefMarble';

// The stone core alone goes into the collision mesh. Keep its long faces
// planar where the carving is bedded, letting the arrises wear independently.
export const lidHeight = (w: number) => 1.318 - 0.65 * Math.abs(w);
export function chest(core: Acc, f: Frame) {
  function course(y: number, outset: number) {
    const l = 1.018 + outset,
      d = 0.426 + outset;
    return [
      [-l + 0.049, -d],
      [l - 0.053, -d],
      [l, -d + 0.044],
      [l, d - 0.058],
      [l - 0.016, d - 0.019],
      [l - 0.066, d],
      [-l + 0.05, d],
      [-l + 0.014, d - 0.013],
      [-l, d - 0.052],
      [-l, -d + 0.059],
    ].map(([x, w]) => f.p(x, y, w));
  }
  sweep(core, 'limestone', [course(-0.26, 0.012), course(0.084, 0.012), course(0.122, -0.015)]);
  sweep(core, 'limestone', [
    course(0.11, 0.024),
    course(0.13, 0.048),
    course(0.187, 0.048),
    course(0.206, 0.024),
    course(0.224, 0.018),
    course(0.234, 0.025),
    course(0.249, 0.019),
    course(0.26, 0),
    course(0.765, 0),
    course(0.776, 0.014),
    course(0.793, 0.017),
    course(0.806, 0.007),
    course(0.832, 0.042),
    course(0.868, 0.042),
    course(0.888, 0.012),
  ]);
  const end = (x: number, wear: number) => {
    const d = 0.494 - wear;
    const p = (w: number, y: number) => f.p(x, y, w);
    const slope = (w: number) => p(w, lidHeight(w) - wear);
    return [
      p(-d, 0.915),
      p(-d + 0.042, 0.879),
      p(d - 0.028, 0.879),
      p(d, 0.9),
      p(d, 0.96 - wear),
      slope(d - 0.024),
      slope(0.034),
      slope(-0.034),
      slope(-d + 0.024),
      p(-d, 0.95 - wear),
    ];
  };
  sweep(core, marble, [end(-1.11, 0.048), end(-1.066, 0), end(1.05, 0), end(1.1, 0.036)]);
}

type Knot = [number, number, number]; // x, height and half width
// A low, convex cut. Each stroke has an open back sunk into the stone.
// Varying the width along the cut gives a feather, leaf or turned neck
// a different silhouette from a tube with a constant section.
function chisel(f: Frame, a: Acc) {
  function stroke(points: Knot[], relief: number, bed = 0) {
    // Cut back the bends of short freehand strokes, preserving their
    // endpoints. The rings and the long running border are already sampled.
    if (points.length >= 3 && points.length <= 10 && relief >= 0.015) {
      const curve: Knot[] = [points[0]];
      for (let i = 1; i < points.length - 1; i++) {
        const [x, y, r] = points[i];
        for (const [u, v, w] of [points[i - 1], points[i + 1]])
          curve.push([0.72 * x + 0.28 * u, 0.72 * y + 0.28 * v, 0.72 * r + 0.28 * w]);
      }
      curve.push(points[points.length - 1]);
      points = curve;
    }
    const sections = points.map(([x, y, r], i) => {
      const p = points[Math.max(0, i - 1)],
        q = points[Math.min(points.length - 1, i + 1)];
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        k = r / hypot(dx, dy);
      return [-1, -0.66, 0, 0.66, 1].map((t) =>
        f.p(
          x - t * dy * k,
          y + t * dx * k,
          Math.abs(t) === 1 ? -0.003 : bed + relief * (1 - 0.82 * t * t) * Math.min(1, r / 0.009),
        ),
      );
    });
    const last = points.length - 1;
    if (hypot(points[0][0] - points[last][0], points[0][1] - points[last][1]) < 0.00001) {
      sections[last] = sections[0];
    } else {
      for (const k of [0, last]) {
        const end = sections[k],
          [x, y] = points[k ? last - 1 : 1];
        const inside = f.p(x, y, 0);
        for (let j = 1; j < 4; j++) a.tri(marble, end[0], end[j], end[j + 1], inside);
      }
    }
    for (let i = 1; i < sections.length; i++) {
      const p = sections[i - 1],
        q = sections[i];
      const inside = f.p(points[i][0], points[i][1], -0.2);
      for (let j = 0; j < 4; j++) a.quad(marble, p[j], q[j], q[j + 1], p[j + 1], inside);
    }
  }
  function ring(x: number, y: number, r: number, w: number, h: number, n = 18) {
    stroke(
      Array.from({ length: n + 1 }, (_, i): Knot => {
        const t = (2 * PI * i) / n;
        return [x + r * cos(t), y + r * sin(t), w];
      }),
      h,
    );
  }
  function flower(x: number, y: number, r: number, n: number) {
    for (let j = 0; j < n; j++) {
      const t = (j * 2 * PI) / n;
      const petal = (l: number, w: number): Knot => [x + l * r * cos(t), y + l * r * sin(t), w * r];
      stroke([petal(0.13, 0.038), petal(0.58, 0.21), petal(0.8, 0.17), petal(1, 0.018)], 0.023);
    }
    ring(x, y, r * 0.115, r * 0.12, 0.028, 8);
  }
  return { stroke, ring, flower };
}

// Facing peacocks and a footed cup, after the early eighth-century
// Pavia screen. The primaries turn over the longer incised tail feathers.
function peacock(f: Frame, a: Acc) {
  const { stroke, ring, flower } = chisel(f, a);
  for (const x of [0.343, 0.449]) {
    const heel = x + 0.032;
    stroke(
      [
        [x, 0.485, 0.021],
        [heel, 0.389, 0.012],
        [heel - 0.044, 0.303, 0.009],
        [x - 0.06, 0.289, 0.004],
      ],
      0.024,
    );
    stroke(
      [
        [heel - 0.047, 0.307, 0.009],
        [heel - 0.008, 0.29, 0.003],
      ],
      0.021,
    );
  }
  stroke(
    [
      [0.21, 0.663, 0.023],
      [0.229, 0.636, 0.032],
      [0.245, 0.592, 0.031],
      [0.245, 0.539, 0.044],
      [0.296, 0.47, 0.079],
      [0.373, 0.478, 0.099],
      [0.48, 0.5, 0.083],
      [0.565, 0.517, 0.059],
      [0.636, 0.508, 0.033],
      [0.677, 0.501, 0.002],
    ],
    0.061,
  );
  stroke(
    [
      [0.125, 0.625, 0.002],
      [0.146, 0.655, 0.015],
      [0.17, 0.661, 0.016],
      [0.199, 0.669, 0.019],
    ],
    0.033,
  );
  stroke(
    [
      [0.165, 0.662, 0.009],
      [0.187, 0.67, 0.04],
      [0.218, 0.671, 0.045],
      [0.249, 0.664, 0.027],
      [0.253, 0.66, 0.004],
    ],
    0.054,
  );
  ring(0.197, 0.678, 0.011, 0.009, 0.071, 12);
  for (let i = 0; i < 3; i++)
    stroke(
      [
        [0.221, 0.699, 0.004],
        [0.229 + i * 0.022, 0.743 - i * 0.005, 0.009],
      ],
      0.021,
    );
  for (let i = 0; i < 4; i++) {
    const y = 0.576 - i * 0.035;
    stroke(
      [
        [0.362, y - 0.031, 0.004],
        [0.416, y - 0.03, 0.017],
        [0.476, y - 0.019, 0.021],
        [0.56, y + 0.029, 0.017],
        [0.616, y + 0.065, 0.011],
        [0.663, y + 0.071, 0.002],
      ],
      0.02,
      0.049 - i * 0.002,
    );
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.305 + i * 0.039;
    stroke(
      [
        [x, 0.477, 0.004],
        [x + 0.018, 0.46, 0.017],
        [x + 0.044, 0.474, 0.003],
      ],
      0.015,
      0.049,
    );
  }
  for (let i = 0; i < 3; i++) {
    const d = i * 0.039;
    stroke(
      [
        [0.506, 0.508 - d * 0.48, 0.006],
        [0.63, 0.479 - d, 0.023],
        [0.755, 0.472 - d, 0.022],
        [0.837, 0.5 - d, 0.008],
      ],
      0.032,
    );
    for (let j = 0; j < 6; j++) {
      const x = 0.592 + j * 0.033;
      stroke(
        [
          [x, 0.498 - d, 0.003],
          [x + 0.042, 0.46 - d, 0.005],
        ],
        0.005,
        0.031,
      );
    }
  }
  flower(0.778, 0.642, 0.096, 9);
  // A curling tendril in the angle left by the legs.
  stroke(
    [
      [0.484, 0.297, 0.004],
      [0.524, 0.316, 0.012],
      [0.591, 0.321, 0.011],
      [0.674, 0.289, 0.009],
      [0.721, 0.299, 0.009],
      [0.738, 0.328, 0.011],
      [0.719, 0.351, 0.012],
      [0.687, 0.345, 0.013],
      [0.683, 0.323, 0.004],
    ],
    0.018,
  );
  stroke(
    [
      [0.575, 0.32, 0.01],
      [0.55, 0.354, 0.013],
      [0.518, 0.35, 0.01],
      [0.516, 0.328, 0.005],
    ],
    0.019,
  );
}

// Scallop-shaped corner blocks grow out of the pitched lid. The broken
// arrises are on the outside, leaving a continuous bed for the fan ribs.
function shell(f: Frame, a: Acc, s: number) {
  const x = s * 0.915;
  const arc = (z: number, r: number) =>
    Array.from({ length: 15 }, (_, i) => {
      const t = (i * PI) / 14;
      return f.p(x + r * cos(t), 0.947 + r * sin(t), z);
    });
  sweep(a, marble, [arc(0.154, 0.136), arc(0.474, 0.158), arc(0.5, 0.142)]);
  const { stroke } = chisel(new Frame(f.p(x, 0.947, 0.5), f.x, f.y, f.z), a);
  for (let j = 0; j < 9; j++) {
    const t = ((j + 0.5) * PI) / 9;
    const p = (l: number, w: number): Knot => [l * cos(t), l * sin(t), w];
    stroke([p(0.018, 0.004), p(0.097, 0.016), p(0.122, 0.013), p(0.135, 0.002)], 0.016);
  }
}

export function relief(a: Acc, f: Frame) {
  const front = new Frame(f.p(0, 0, 0.426), f.x, f.y, f.z);
  const { stroke } = chisel(front, a);
  for (const s of [-1, 1]) {
    peacock(new Frame(front.o, f.x.clone().multiplyScalar(s), f.y, f.z), a);
    shell(f, a, s);
    // Fluted end posts and a little palmette at the capital.
    for (let j = -1; j <= 1; j++) {
      const x = s * (0.909 + j * 0.027);
      stroke(
        [
          [x, 0.283, 0.012],
          [x, 0.661, 0.013],
          [x + j * 0.017 * s, 0.719, 0.023],
          [x + j * 0.019 * s, 0.752, 0.006],
        ],
        0.028,
      );
    }
    stroke(
      [
        [s * 0.013, 0.29, 0.003],
        [s * 0.079, 0.3, 0.012],
        [s * 0.092, 0.326, 0.013],
        [s * 0.085, 0.353, 0.012],
        [s * 0.059, 0.358, 0.009],
        [s * 0.054, 0.34, 0.004],
      ],
      0.023,
    );
    // The short ends bear a cross inside two concentric bands.
    const side = new Frame(f.p(s * 1.018, 0.512, 0), f.z, f.y, f.x.clone().multiplyScalar(s));
    const cut = chisel(side, a);
    cut.ring(0, 0, 0.207, 0.013, 0.024, 30);
    cut.ring(0, 0, 0.182, 0.008, 0.016, 30);
    for (const sign of [-1, 1]) {
      cut.stroke(
        [
          [0, 0, 0.015],
          [0, 0.12 * sign, 0.025],
          [0, 0.16 * sign, 0.059],
        ],
        0.032,
      );
      cut.stroke(
        [
          [0, 0, 0.015],
          [0.12 * sign, 0, 0.025],
          [0.16 * sign, 0, 0.059],
        ],
        0.032,
      );
      cut.flower(sign * 0.304, 0, 0.072, 8);
    }
  }
  stroke(
    [
      [0, 0.294, 0.076],
      [0, 0.329, 0.046],
      [0, 0.41, 0.018],
      [0, 0.492, 0.031],
      [0, 0.542, 0.094],
      [0, 0.584, 0.122],
    ],
    0.041,
  );
  stroke(
    [
      [-0.135, 0.585, 0.011],
      [0, 0.579, 0.014],
      [0.135, 0.585, 0.011],
    ],
    0.047,
  );
  stroke(
    [
      [0, 0.59, 0.033],
      [0, 0.653, 0.012],
      [0, 0.749, 0.029],
    ],
    0.032,
  );
  stroke(
    [
      [-0.073, 0.68, 0.024],
      [0, 0.68, 0.011],
      [0.073, 0.68, 0.024],
    ],
    0.034,
  );
  // Frame the lettering with a double fillet and small palm leaves
  // cut directly into the inclined cover. The y axis runs up the pitch.
  const incline = f.y.clone().multiplyScalar(0.65).sub(f.z).normalize();
  const lid = chisel(new Frame(f.p(0, lidHeight(0.235), 0.235), f.x, incline, f.x.clone().cross(incline)), a);
  for (const s of [-1, 1]) {
    for (const d of [0.139, 0.164]) {
      const w = d + 0.516;
      lid.stroke(
        [
          [-w, s * d, 0.007],
          [0, s * d, 0.008],
          [w, s * d, 0.007],
        ],
        0.01,
      );
      lid.stroke(
        [
          [s * w, -d, 0.007],
          [s * w, d, 0.007],
        ],
        0.01,
      );
    }
    lid.ring(s * 0.87, 0.035, 0.126, 0.009, 0.014, 24);
    lid.flower(s * 0.87, 0.035, 0.106, 10);
  }
  // Two crossing strands follow the lower moulding.
  const edge = chisel(new Frame(f.p(0, 0, 0.474), f.x, f.y, f.z), a);
  for (const s of [-1, 1]) {
    const strand: Knot[] = [];
    for (let i = 0; i <= 120; i++)
      strand.push([-0.995 + (1.99 * i) / 120, 0.159 + s * 0.017 * sin((i * PI) / 4), 0.008]);
    edge.stroke(strand, 0.012);
  }
}
