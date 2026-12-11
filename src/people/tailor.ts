import * as T from 'three';
import { fabric, type FabricKind } from '../npc/fabric';
import { Rig, sideName, sides, vec, clamp } from './rig';

const { sin, cos, PI, abs } = Math;
type Weights = Record<string, number>;
type Point = [number, number, number, Weights, number?];
type Tint = T.Color;
const dye = (color: T.ColorRepresentation) => new T.Color(color);
const blend = (a: string, b: string, v: number): Weights => ({ [a]: 1 - v, [b]: v });
const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 1);
const TAU = 2 * PI;

// Continuous strips that share vertices along the circumference, with
// independent normals at woven borders. Coordinates in the standing bind pose.
class Cloth {
  private p: number[] = [];
  private c: number[] = [];
  private ix: number[] = [];
  private distant: number[] = [];
  private j: number[] = [];
  private w: number[] = [];
  private ids: Record<string, number>;
  constructor(private rig: Rig) {
    this.ids = Object.fromEntries(rig.joints.map((b, i) => [b.name, i]));
  }
  ring(
    n: number,
    rows: number,
    cut: (i: number, a: number) => Point,
    color: (i: number, a: number) => Tint,
    closed = true,
  ) {
    const start = this.p.length / 3;
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / (closed ? n : n - 1);
        const [x, y, z, weights, shade = 1] = cut(k, a);
        const d = color(k, a);
        this.p.push(x, y, z);
        this.c.push(d.r * shade, d.g * shade, d.b * shade);
        const keys = Object.keys(weights).filter((k) => weights[k] > 0);
        if (keys.length > 4) throw Error('Too many joints on a garment vertex');
        for (let u = 0; u < 4; u++) {
          this.j.push(u < keys.length ? this.ids[keys[u]] : 0);
          this.w.push(u < keys.length ? weights[keys[u]] : 0);
        }
        if (k === 0 || (!closed && i === n - 1)) continue;
        const l = start + (k - 1) * n + i,
          r = l + (i + 1 === n ? 1 - n : 1);
        this.ix.push(l, r, l + n, r, r + n, l + n);
        // Thin the circumference at distance while retaining every row,
        // so the borders, collars, hems and cuffs keep their colours.
        const stride = n >= 24 ? 4 : n >= 12 ? 2 : 1;
        if (i % stride === 0) {
          const next = i + stride < n ? i + stride : closed ? 0 : n - 1;
          const far = l + next - i;
          this.distant.push(l, far, l + n, far, far + n, l + n);
        }
      }
  }
  finish(kind: FabricKind) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.j, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.w, 4));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    // Use one index allocation and one set of normals for both distances.
    const boundary = this.ix.length;
    g.setIndex(this.ix.concat(this.distant));
    g.setDrawRange(0, boundary);
    const m = fabric(kind, 0xffffff, { attr: 'position', vertexColors: true, side: T.DoubleSide });
    m.forceSinglePass = true;
    const mesh = new T.SkinnedMesh(g, m);
    mesh.frustumCulled = false;
    this.rig.root.add(mesh);
    mesh.bind(this.rig.skeleton, new T.Matrix4());
    const count = this.distant.length;
    let coarse = false;
    const updateDetail = (distance: number) => {
      const next = distance > (coarse ? 8 : 9);
      if (next === coarse) return;
      coarse = next;
      g.setDrawRange(coarse ? boundary : 0, coarse ? count : boundary);
    };
    return { mesh, updateDetail };
  }
}

export interface Pattern {
  female: boolean;
  monk: boolean;
  long: boolean;
  mantle: boolean;
  veil: boolean;
  hood: boolean;
  tunic: number;
  over: number;
  belt: number;
  head: number;
  trim: number;
  beltStyle: 'cord' | 'leather' | 'sash';
  apron?: number;
  kind: FabricKind;
  seed: number;
  headScale: number;
}

export function tailor(rig: Rig, o: Pattern) {
  const g = new Cloth(rig);
  const { seed, long, female, monk } = o;
  const tunic = dye(o.tunic),
    over = dye(o.over),
    band = dye(o.trim),
    belt = dye(o.belt);
  const wraps = dye(0x70604c),
    boot = dye(0x442c20),
    sole = dye(0x271e19),
    hose = dye(seed > 0.5 ? 0x5a5347 : 0x463f36);
  const braid = band.clone().lerp(tunic, 0.42 + seed * 0.39);
  const hem = long ? 0.128 : 0.523 + seed * 0.044;
  const waistX = (female ? 0.141 : 0.16) * rig.width,
    waistZ = female ? 0.108 : 0.116;
  const R = (a: number) => 1 / Math.hypot(sin(a) / waistX, cos(a) / waistZ);
  const ripple = (a: number, v: number) =>
    0.52 * sin(12 * a + 1.8 * v + seed * 5) + 0.33 * sin(17 * a - 2 * v) + 0.23 * sin(7 * a + 2 * v + seed);
  const hips = { Hips: 1 },
    chest = { Spine2: 1 };
  // Hem, knee, seat, belted waist, bloused chest, shoulder and neck form
  // one uninterrupted pattern. No underlying thighs inside the moving skirt.
  const rows = [
    [hem + 0.015, -0.012],
    [hem, -0.007],
    [hem + 0.002, 0],
    [hem + 0.009, 0],
    [hem + 0.012, 0],
    [hem + 0.033, 0],
    [hem + 0.037, 0],
    ...(long
      ? [
          [0.19, 0],
          [0.24, 0],
          [0.305, 0],
          [0.38, 0],
          [0.46, 0],
          [0.54, 0],
          [0.612, 0],
        ]
      : [[hem + 0.063, 0]]),
    [0.673, 0],
    [0.735, 0],
    [0.79, 0],
    [0.842, 0],
    [0.889, 0],
    [0.94, 0],
    [0.979, 0],
    [1.005, 0],
  ];
  const torso = [
    [1.033, waistX - 0.01, waistZ - 0.008, 0.003],
    [1.054, waistX + 0.004, waistZ + 0.008, 0.012],
    [1.072, waistX + 0.015, waistZ + 0.018, 0.014],
    [1.093, waistX + 0.012, waistZ + 0.013, 0.014],
    [1.14, waistX + 0.004, 0.118, 0.013],
    [1.19, 0.17 * rig.width, 0.127, 0.011],
    [1.238, 0.182 * rig.width, 0.139, 0.008],
    [1.286, 0.185 * rig.width, 0.136, 0.008],
    [1.333, 0.194 * rig.width, 0.122, 0.008],
    [1.377, rig.shoulder + 0.029, 0.11, 0.006],
    [1.408, rig.shoulder + 0.012, 0.093, 0.006],
    [1.44, 0.131, 0.083, 0.004],
    [1.452, 0.097, 0.079, 0.003],
    [1.465, 0.085, 0.074, 0.002],
    [1.48, 0.073, 0.066, 0.002],
    [1.479, 0.053, 0.046, 0],
  ];
  const cut = (i: number, a: number): Point => {
    const sa = sin(a),
      ca = cos(a);
    if (i >= rows.length) {
      const [y, rx, rz, f] = torso[i - rows.length],
        r = ripple(a, y * 3) * f;
      const fall = ease((y - 1.373) / 0.082);
      const pleat = 0.008 * sin(3 * a + y * 67) * ease((1.23 - y) / 0.18);
      const front = female ? 0.009 * ease((y - 1.1) / 0.12) * ease((1.4 - y) / 0.1) : 0;
      return [
        (rx + r) * sa,
        y + pleat - 0.016 * fall * ca,
        (rz + r) * ca + front,
        blend('Hips', 'Spine2', ease((y - 1.035) / 0.18)),
        0.93 + r * 14 - 0.15 * fall - 0.18 * abs(sa) ** 8,
      ];
    }
    const [y, edge] = rows[i],
      v = clamp((1.005 - y) / (1.005 - hem), 0, 1);
    const t = ease((1.01 - y) / 0.17);
    const p = ripple(a, v),
      f = p * (0.005 + 0.017 * v + 0.008 * t) + 0.006 * v * sin(a * 4 + seed * 5);
    const rx = waistX + 0.032 * t + v * (long ? 0.09 : 0.044) + f + edge;
    const rz = waistZ + 0.02 * t + v * (long ? 0.089 : 0.066) + f + edge;
    const l = ease(0.5 + sa * 1.42),
      q = ease((0.958 - y) / 0.464),
      h = ease((0.489 - y) / 0.367);
    const weights = {
      Hips: 1 - q,
      LeftPleat: q * l * (1 - h),
      RightPleat: q * (1 - l) * (1 - h),
      LeftHem: q * l * h,
      RightHem: q * (1 - l) * h,
    };
    return [
      rx * sa,
      y + v * (0.01 * sin(3 * a + seed * 4) + 0.004 * sin(7 * a + 1)),
      rz * ca - 0.012 * v,
      weights,
      (0.89 + 0.205 * p) * (i < 2 ? 0.38 : i < 3 ? 0.64 : 1) - 0.08 * v,
    ];
  };
  g.ring(52, rows.length + torso.length, cut, (i) =>
    i === 3 || i === 6 ? braid : i === 4 || i === 5 ? over : i >= rows.length + 12 ? braid : tunic,
  );

  // Cut the apron on the very same grid and copy the skirt influences.
  // Matching diagonals keep the two surfaces nested even during a long step.
  if (o.apron !== undefined) {
    const first = rows.findIndex(([y]) => y > 0.586),
      apron = dye(o.apron);
    g.ring(
      15,
      rows.length - first,
      (i, a) => {
        const angle = (((a / TAU) * 14 - 7) * TAU) / 52;
        const [x, y, z, weights, light] = cut(i + first, angle);
        const selvedge = a === 0 || a >= TAU - 0.001 || i === 0;
        const padding = 0.01 + 0.004 * ease((0.979 - y) / 0.29);
        return [x + padding * sin(angle), y, z + padding * cos(angle), weights, (light ?? 1) * (selvedge ? 0.64 : 1.04)];
      },
      () => apron,
      false,
    );
  }

  // The belt has a rolled edge and a dip where it bears the pouch.
  const beltRows = [
    [-0.024, -0.012],
    [-0.023, 0.007],
    [-0.019, 0.011],
    [-0.016, 0.01],
    [0.015, 0.01],
    [0.02, 0.011],
    [0.022, 0.006],
    [0.022, -0.012],
  ];
  g.ring(
    o.beltStyle === 'cord' ? 112 : 44,
    beltRows.length,
    (i, a) => {
      const cord = o.beltStyle === 'cord',
        sash = o.beltStyle === 'sash';
      const [y, r] = beltRows[i];
      const cordTwist = sin(37 * a + i * 0.75);
      const d = R(a) + r + (cord ? 0.0025 * cordTwist : sash ? 0.003 * sin(i * 3 + a * 2) : 0);
      return [
        sin(a) * d,
        1.023 + y * (cord ? 0.62 : sash ? 1.32 : 1) - 0.007 * cos(a - 0.6),
        cos(a) * d,
        hips,
        cord ? 0.89 + 0.23 * cordTwist : i === 2 || i === 5 ? 1.35 : 0.86,
      ];
    },
    () => belt,
  );

  if (o.beltStyle === 'cord') {
    // Tied ends sit against the front right fold and follow its knee weights.
    for (const end of sides)
      g.ring(
        8,
        15,
        (i, a) => {
          const v = 1 - i / 14,
            th = -0.46 + end * v * 0.165;
          const y = 1.032 - v * (end > 0 ? 0.182 : 0.238);
          const radius = 0.006 + 0.007 * ease((i - 11) / 3) + 0.003 * ease((2 - i) / 2);
          const d = R(th) + 0.024 + 0.064 * ease(v * 1.1) + 0.009 * sin(v * 7);
          return [
            sin(th) * d + radius * sin(a),
            y,
            d * cos(th) + radius * cos(a),
            blend('Hips', 'RightPleat', ease((0.958 - y) / 0.464)),
            0.85 + 0.17 * sin(2 * a + i * 1.8),
          ];
        },
        () => belt,
      );
  }

  for (const s of sides) {
    const side = sideName(s),
      arm = side + 'Arm',
      elbow = side + 'ForeArm';
    const X = rig.shoulder * s;
    const cuff = monk ? 0.081 : 0.046;
    const sleeve = [
      [0.859, 0.017],
      [0.827, cuff - 0.008],
      [0.829, cuff],
      [0.838, cuff + 0.001],
      [0.862, cuff + 0.002],
      [0.866, cuff],
      [0.885, cuff + 0.004],
      [0.903, cuff + 0.006],
      [0.946, 0.063],
      [0.996, 0.067],
      [1.022, 0.07],
      [1.033, 0.065],
      [1.05, 0.072],
      [1.074, 0.068],
      [1.095, 0.07],
      [1.118, 0.074],
      [1.144, 0.072],
      [1.21, 0.074],
      [1.265, 0.081],
      [1.307, 0.085],
      [1.353, 0.082],
      [1.389, 0.078],
      [1.416, 0.064],
      [1.438, 0.038],
      [1.444, 0.001],
    ];
    g.ring(
      24,
      sleeve.length,
      (i, a) => {
        const [y, r] = sleeve[i],
          f = 0.0035 * sin(7 * a + seed * 3 + y * 12) + 0.002 * sin(y * 84 + a * 3);
        const fold = 0.006 * sin(2 * a + y * 10) * ease((1.27 - y) / 0.14);
        const shoulder = ease((y - 1.313) / 0.12);
        const top = ease((y - 1.035) / 0.115);
        const w = 0.69 * shoulder * ease(0.65 - s * sin(a) * 0.75);
        return [
          X + (r + f) * sin(a) - s * 0.018 * shoulder,
          y + fold,
          cos(a) * (r + f),
          { [elbow]: 1 - top, [arm]: top - w, Spine2: w },
          i < 2 ? 0.34 : 0.9 + f * 29 + 0.06 * s * sin(a),
        ];
      },
      (i) => (i === 3 || i === 4 ? braid : i === 5 ? over : tunic),
    );
    const x = 0.091 * s,
      thigh = side + 'UpLeg',
      calf = side + 'Leg',
      foot = side + 'Foot';
    const leggings = [
      [0.081, 0.043],
      [0.105, 0.046],
      [0.125, 0.042],
      [0.198, 0.047],
      [0.242, 0.052],
      [0.29, 0.066],
      [0.346, 0.068],
      [0.399, 0.061],
      [0.418, 0.062],
      [0.443, 0.057],
      [0.473, 0.059],
      [0.49, 0.061],
      [0.507, 0.065],
      [0.566, 0.07],
      [0.607, 0.063],
      [0.63, 0.043],
    ];
    g.ring(
      16,
      long ? 4 : leggings.length,
      (i, a) => {
        const [y, r] = leggings[i];
        return [
          x + r * sin(a),
          y + 0.004 * sin(2 * a + i),
          r * cos(a) * 1.09,
          blend(calf, thigh, ease((y - 0.44) / 0.112)),
          0.83 + 0.12 * sin(a * 5 + y * 32),
        ];
      },
      (i) => (i < 3 ? boot : hose),
    );
    if (!long) {
      // Wound bands in an actual helix, shaped on the calf.
      g.ring(
        15,
        25,
        (i, a) => {
          const y = 0.129 + i * 0.011 + (a / TAU) * 0.034;
          const r = 0.049 + 0.025 * ease((y - 0.19) / 0.107) - 0.009 * ease((y - 0.343) / 0.07) + 0.003 * (i % 3);
          return [x + r * sin(a), y, r * cos(a) * 1.08, { [calf]: 1 }, i % 3 === 0 ? 0.62 : 1.03];
        },
        () => wraps,
        false,
      );
    }
    const shoe = [
      [0.002, 0.001, 0, 0.06],
      [0.003, 0.055, 0.13, 0.056],
      [0.017, 0.058, 0.134, 0.057],
      [0.024, 0.057, 0.131, 0.057],
      [0.05, 0.057, 0.13, 0.055],
      [0.069, 0.053, 0.112, 0.045],
      [0.091, 0.051, 0.087, 0.023],
      [0.118, 0.05, 0.061, 0.002],
      [0.145, 0.054, 0.056, 0],
      [0.15, 0.055, 0.055, 0],
      [0.154, 0.046, 0.052, 0],
    ];
    g.ring(
      20,
      shoe.length,
      (i, a) => {
        const [y, w, r, z] = shoe[i],
          toe = Math.max(0, cos(a));
        return [
          x + w * sin(a) * (1 + 0.135 * cos(a)),
          y + 0.016 * toe ** 5,
          z + r * cos(a),
          blend(foot, calf, 0.69 * ease((y - 0.07) / 0.084)),
          0.87 + 0.12 * cos(a),
        ];
      },
      (i) => (i < 3 ? sole : boot),
    );
  }

  if (o.mantle || o.hood || o.veil) {
    const layers = [
      [-0.008, 0.7],
      [0, 1],
      [0.014, 1],
      [0.021, 0.99],
      [0.049, 0.97],
      [0.08, 0.9],
      [0.135, 0.84],
      [0.167, 0.74],
      [0.183, 0.56],
      [0.207, 0.38],
      [0.222, 0.265],
    ];
    g.ring(
      52,
      layers.length,
      (i, a) => {
        const [rise, q] = layers[i],
          drop = 1 - rise / 0.222,
          sa = sin(a),
          ca = cos(a);
        const fold = 0.012 * sin(9 * a + q * 3) + 0.006 * sin(15 * a + q * 1.5);
        const width = (0.298 + seed * 0.026) * q + fold,
          depth = 0.185 * Math.sqrt(q) + fold;
        const throat = ease((rise - 0.16) / 0.062);
        const hang = o.mantle ? 0.144 + seed * 0.119 : 0.067;
        const y =
          1.493 -
          (0.192 + hang * (0.56 - 0.46 * ca) + 0.038 * sin(2 * a + 0.9)) * drop +
          0.009 * sin(5 * a + 0.7 + rise * 23);
        const side = sideName(sa) + 'Arm';
        return [
          sa * width,
          y - 0.04 * ca * throat - 0.034 * drop * sin(a + seed * 5),
          depth * ca - 0.009,
          blend('Spine2', side, 0.58 * abs(sa) ** 6 * drop),
          0.88 + fold * 11 - 0.23 * drop,
        ];
      },
      (i) => (i === 2 ? braid : over),
    );
  }
  if (o.veil || o.hood) {
    // Open arch of linen or wool, with a folded selvage following the face.
    const head = dye(o.head),
      h = o.headScale;
    const arc = [
      [-0.118, 0.012],
      [-0.102, 0.061],
      [-0.082, 0.088],
      [-0.043, 0.103],
      [0.004, 0.109],
      [0.052, 0.108],
      [0.081, 0.102],
      [0.085, 0.101],
      [0.081, 0.096],
    ];
    g.ring(
      37,
      arc.length,
      (i, a) => {
        const [z, r] = arc[i],
          u = (a / TAU) * 2 - 1,
          th = clamp(u * 2.51, -PI / 2, PI / 2);
        const fall = Math.max(0, abs(u) - 0.626) / 0.374;
        const folds = fall * (0.009 * cos(z * 134 + a) + 0.006 * sin(z * 69 + a));
        const radius = r * (o.veil ? 1.1 : 1.04) + 0.04 * fall + folds;
        const y =
          0.073 +
          Math.sqrt(Math.max(0, 1 - (z / 0.138) ** 2)) * cos(th) * r * 1.18 -
          0.236 * fall +
          0.012 * fall * sin(z * 30 + seed);
        const w = 1 - 0.63 * fall;
        return [
          sin(th) * radius * h,
          1.54 + y * h,
          0.018 + (z - 0.016 * fall) * h,
          blend('Neck', 'Head', w),
          0.87 + folds * 13,
        ];
      },
      (i) => (i === 7 ? braid : head),
      false,
    );
    // Drape at the nape.
    g.ring(
      28,
      9,
      (i, a) => {
        const u = i / 8,
          q = (a / TAU - 0.5) * PI;
        return [
          sin(q) * (0.15 - 0.041 * u) * h,
          1.306 + 0.335 * u + 0.019 * (1 - u) * sin(5 * q + seed * 6),
          0.018 - (0.202 - 0.071 * u) * cos(q) * h - 0.027,
          blend('Spine2', 'Head', u),
          0.8 + 0.1 * sin(12 * q + u),
        ];
      },
      () => head,
      false,
    );
  }
  const { mesh, updateDetail } = g.finish(o.kind);
  return { mesh, updateDetail, belt: { y: 1.022, cx: 0, cz: 0, r: (a: number) => R(a) + 0.012 } };
}
