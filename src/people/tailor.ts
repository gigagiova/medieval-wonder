import * as T from 'three';
import { Drape, type Panel } from './drape';
import { woven } from './pigment';
import { fabric, type FabricKind } from '../npc/fabric';
import { Rig, sideName, sides, clamp } from './rig';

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
  panels: Panel[] = [];
  get next() {
    return this.p.length / 3;
  }
  private tailorMarks: number[] = [];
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
    panel = 0,
    edge: (i: number, a: number) => number = () => 0,
  ) {
    const start = this.p.length / 3;
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / (closed ? n : n - 1);
        const [x, y, z, weights, shade = 1] = cut(k, a);
        const d = color(k, a);
        this.p.push(x, y, z);
        // Periodic parameterisation keeps the stitching continuous across the seam.
        this.tailorMarks.push(sin(a), cos(a), edge(k, a), panel);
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
    g.setAttribute('tailor', new T.Float32BufferAttribute(this.tailorMarks, 4));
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
    return { mesh, updateDetail, drape: new Drape(this.rig, g, this.panels) };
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
  brooch?: 'right' | 'throat';
  finish: 'plain' | 'work' | 'braid' | 'court';
  beltStyle: 'cord' | 'leather' | 'sash';
  apron?: number;
  kind: FabricKind;
  seed: number;
  headScale: number;
}

export function tailor(rig: Rig, o: Pattern) {
  const g = new Cloth(rig);
  const { seed, long, female, monk } = o;
  let fastening: T.Vector3 | undefined;
  const tunic = dye(o.tunic),
    over = dye(o.over),
    belt = dye(o.belt);
  const wraps = dye(0x70604c),
    boot = dye(0x442c20),
    sole = dye(0x271e19),
    hose = dye(seed > 0.5 ? 0x5a5347 : 0x463f36);

  const hem = long ? 0.128 : 0.523 + seed * 0.044;
  const waistX = (female ? 0.141 : 0.16) * rig.width,
    waistZ = female ? 0.108 : 0.116;
  const R = (a: number) => 1 / Math.hypot(sin(a) / waistX, cos(a) / waistZ);
  // Box pleats have broad faces and a much narrower return into shadow.
  // Drift the gathers towards one hip as they run down from the belt.
  const ripple = (a: number, v: number) => {
    const w = a + 0.049 * sin(5 * a + seed * 6) + 0.062 * v * sin(3 * a + seed) - 0.035 * sin(v * 4 + seed);
    const lane = sin(10 * w + seed * 17 + v * 0.48);
    return 0.41 * lane - 0.43 * (1 - Math.abs(lane)) + 0.36 * sin(7 * w - 0.68 * v) + 0.26 * sin(17 * a + v + seed);
  };
  const draped = o.mantle || o.hood;
  const slope = (seed - 0.5) * 0.045;
  const clothShadow = (a: number, y: number) => {
    if (!draped) return 1;
    const edge = capeEdge(a);
    return 1 - 0.61 * ease((y - edge + 0.075) / 0.084);
  };
  // Each edge hangs from a different point. A mantle slants down from a
  // shoulder, a veil wraps the throat, a cowl falls to a point at the front.
  const capeEdge = (a: number) => Math.min(1.352, dropAt(a));
  const dropAt = (a: number) => {
    const side = sin(a),
      front = cos(a),
      bias = sin(2 * a + seed * 5) * 0.021;
    if (o.mantle) return 1.135 + 0.084 * front - 0.071 * side + 0.021 * cos(a * 2 + 0.8) + bias - 0.041 * seed;
    return 1.317 - 0.151 * Math.max(0, cos(a - 0.14)) ** 4 - 0.017 * side + 0.045 * front + bias * 0.43;
  };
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
    [1.089, waistX + 0.018, waistZ + 0.016, 0.015],
    [1.102, waistX + 0.011, waistZ + 0.01, 0.01],
    [1.113, waistX + 0.012, waistZ + 0.013, 0.015],
    [1.14, waistX + 0.004, 0.118, 0.013],
    [1.164, 0.166 * rig.width, 0.126, 0.008],
    [1.19, 0.17 * rig.width, 0.127, 0.011],
    [1.212, 0.174 * rig.width, 0.128, 0.009],
    [1.238, 0.182 * rig.width, 0.139, 0.008],
    [1.26, 0.181 * rig.width, 0.135, 0.009],
    [1.286, 0.185 * rig.width, 0.136, 0.008],
    [1.312, 0.188 * rig.width, 0.126, 0.009],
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
      const [y, rx, rz, f] = torso[i - rows.length];
      const pull = y + 0.035 * sin(2 * a + seed * 7) + 0.056 * sa + 0.017 * sin(5 * a + 0.4);
      const gather = sin(84 * pull + 1.44 * sin(a * 3 + y * 11)) * ease((1.35 - y) / 0.17) * ease((y - 1.045) / 0.074);
      const r = ripple(a + 0.09 * sin(y * 8), y * 4) * f * 0.79 + gather * 0.004;
      const rolls = 0.023 * sin(2 * a + y * 3 + seed * 8) - 0.019 * cos(a - 0.5) + slope * sa;
      const opening = 0.017 * ease((ca - 0.62) / 0.38);
      const fall = ease((y - 1.373) / 0.082);
      const pleat = rolls * 0.66 * ease((y - 1.036) / 0.067) * ease((1.35 - y) / 0.22);
      const front = female ? 0.009 * ease((y - 1.1) / 0.12) * ease((1.4 - y) / 0.1) : 0;
      return [
        (rx + r) * sa,
        y + pleat - (0.011 * ca + opening) * fall,
        (rz + r) * ca + front,
        blend('Hips', 'Spine2', ease((y - 1.035) / 0.18)),
        clamp(0.98 + r * 14 + 0.061 * gather - 0.24 * fall - 0.43 * abs(sa) ** 6, 0.26, 1.44) *
          clothShadow(a, y) *
          (0.53 + 0.47 * ease((y - 1.04) / 0.042)),
      ];
    }
    const [y, edge] = rows[i],
      v = clamp((1.005 - y) / (1.005 - hem), 0, 1);
    const t = ease((1.01 - y) / 0.17);
    const p = ripple(a, v),
      f = p * (0.005 + 0.014 * v + 0.01 * t) + 0.006 * v * sin(a * 4 + seed * 5);
    const rx = waistX + 0.026 * t + v * (long ? 0.063 : 0.04) + f + edge;
    const rz = waistZ + 0.02 * t + v * (long ? 0.089 : 0.066) + f + edge;
    const l = ease(0.5 + sa * (long ? 0.79 : 1.42)),
      q = ease((0.958 - y) / 0.464),
      h = clamp((0.49 - y) / 0.365, 0, 1);
    const weights = {
      Hips: 1 - q,
      LeftPleat: q * l * (1 - h),
      RightPleat: q * (1 - l) * (1 - h),
      LeftHem: q * l * h,
      RightHem: q * (1 - l) * h,
    };
    return [
      rx * sa,
      y + v * (0.015 * sin(3 * a + seed * 4) + 0.005 * sin(7 * a + 1) + slope * sa + 0.013 * ca),
      rz * ca - 0.012 * v,
      weights,
      (0.97 + 0.32 * p) *
        (i < 2 ? 0.34 : i < 3 ? 0.63 : 1) *
        (1 - 0.16 * v - 0.32 * ease((y - 0.933) / 0.067)) *
        (o.apron !== undefined && y > 0.56 ? 1 - 0.38 * ease((ca - 0.56) / 0.16) : 1),
    ];
  };
  g.ring(
    52,
    rows.length + torso.length,
    cut,
    (i) => (i >= rows.length + torso.length - 3 ? over : tunic),
    true,
    1,
    (i) => (i < rows.length ? (rows[i][0] - hem) / 0.053 : 20),
  );

  const skirt: Panel = {
    start: 0,
    columns: 52,
    heights: rows.map((r) => r[0]),
    samples: [2, ...rows.map((_, i) => i).filter((i) => i >= (long ? 7 : 6))],
    shoulder: false,
  };
  g.panels.push(skirt);
  // Cut the apron on the very same grid and copy the skirt influences.
  // Matching diagonals keep the two surfaces nested even during a long step.
  if (o.apron !== undefined) {
    const first = rows.findIndex(([y]) => y > 0.586),
      apron = dye(o.apron);
    skirt.apron = { start: g.next, first, width: 15 };
    g.ring(
      15,
      rows.length - first,
      (i, a) => {
        const angle = (((a / TAU) * 14 - 7) * TAU) / 52;
        const [x, y, z, weights, light] = cut(i + first, angle);
        const selvedge = a === 0 || a >= TAU - 0.001 || i === 0;
        const padding = 0.012 + 0.004 * ease((0.979 - y) / 0.29);
        return [x + padding * sin(angle), y, z + padding * cos(angle), weights, (light ?? 1) * (selvedge ? 0.87 : 1.53)];
      },
      () => apron,
      false,
      6,
      (i) => (rows[first + i][0] - rows[first][0]) / 0.037,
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
    true,
    5,
    (i) => (beltRows[i][0] + 0.023) / 0.046,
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
          const d = R(th) + 0.017 + 0.037 * ease(v * 1.1) + 0.009 * sin(v * 7);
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
    const cuff = monk ? 0.064 : 0.047;
    const sleeve = [
      [0.859, 0.017],
      [0.827, cuff - 0.008],
      [0.829, cuff],
      [0.838, cuff + 0.001],
      [0.862, cuff + 0.002],
      [0.866, cuff],
      [0.885, cuff + 0.004],
      [0.903, cuff + 0.006],
      [0.921, 0.055],
      [0.937, 0.062],
      [0.947, 0.059],
      [0.957, 0.061],
      [0.976, 0.062],
      [0.996, 0.067],
      [1.022, 0.065],
      [1.033, 0.065],
      [1.05, 0.068],
      [1.074, 0.068],
      [1.095, 0.07],
      [1.118, 0.07],
      [1.144, 0.072],
      [1.16, 0.071],
      [1.173, 0.069],
      [1.188, 0.073],
      [1.21, 0.069],
      [1.235, 0.073],
      [1.265, 0.074],
      [1.288, 0.073],
      [1.307, 0.077],
      [1.332, 0.078],
      [1.353, 0.072],
      [1.389, 0.062],
      [1.403, 0.054],
      [1.416, 0.037],
      [1.426, 0.003],
    ];
    g.ring(
      24,
      sleeve.length,
      (i, a) => {
        const [y, r] = sleeve[i];
        const pressure = ease((y - 0.854) / 0.053) * ease((1.411 - y) / 0.15);
        const grain = 0.28 * sin(6 * a + y * 12 + seed * 4) + 0.16 * sin(11 * a + seed);
        const crease = sin(y * 93 + a * 2 * s + seed * 30 + 2.05 * sin(a * 2 + y * 17));
        const crumple = pressure * (0.67 * crease + 0.33 * cos(y * 121 + s * a)) * (0.55 + 0.61 * ease((1.28 - y) / 0.18));
        const underarm = ease((y - 1.21) / 0.13) * ease((1.394 - y) / 0.066);
        const elbowFold = ease((y - 0.944) / 0.12) * ease((1.195 - y) / 0.115);
        const f = grain * 0.007 + crumple * (0.002 + 0.003 * elbowFold) - 0.006 * pressure - 0.004 * underarm;
        const fold = 0.66 * pressure * (0.012 * sin(2 * a + s * y * 8) + 0.009 * cos(a * 3 + y * 16));
        const shadow = clothShadow((s * PI) / 2, y) * (0.9 + 0.1 * s * sin(a));
        const shoulder = ease((y - 1.313) / 0.12);
        const top = ease((y - 1.035) / 0.115);
        const w = 0.69 * shoulder * ease(0.65 - s * sin(a) * 0.75);
        return [
          X + (r + f) * sin(a) - s * 0.029 * shoulder,
          y + fold,
          cos(a) * (r + f),
          { [elbow]: 1 - top, [arm]: top - w, Spine2: w },
          i < 2 ? 0.24 : clamp(0.93 + f * 13 + 0.068 * crumple + 0.21 * s * sin(a), 0.31, 1.35) * shadow,
        ];
      },
      () => tunic,
      true,
      2,
      (i) => (sleeve[i][0] - 0.829) / 0.052,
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

  // Fold a narrow facing back across the raw neck opening. Its low point
  // joins the vertical opening of the tunic.
  if (!draped) {
    const facing = [
      [0.112, 1.451],
      [0.108, 1.455],
      [0.098, 1.463],
      [0.083, 1.477],
      [0.08, 1.485],
      [0.069, 1.493],
      [0.065, 1.493],
      [0.046, 1.473],
    ];
    g.ring(
      44,
      facing.length,
      (i, a) => {
        const [r, y] = facing[i],
          u = cos(a),
          v = sin(a);
        const roll = 0.003 * sin(a * 7 + seed);
        return [
          v * (r + roll),
          y - 0.022 * u - 0.011 * ease((u - 0.74) / 0.26) + roll,
          (r * 0.87 + roll) * u + 0.003,
          blend('Spine2', 'Neck', 0.32),
          i === 7 ? 0.31 : 0.89 + 0.14 * sin(i * 2),
        ];
      },
      () => tunic,
      true,
      7,
      (i) => [0, 0.07, 0.27, 0.5, 0.71, 0.95, 1, 1.1][i],
    );
  }
  if (draped) {
    // Length along each meridian varies. Keep a full shoulder before
    // falling almost vertically down the arm, then turn the hem inward.
    const outer = over;
    const falls = [
      1.008, 1, 0.984, 0.96, 0.92, 0.86, 0.8, 0.74, 0.68, 0.62, 0.56, 0.5, 0.44, 0.38, 0.32, 0.26, 0.21, 0.17, 0.12, 0.08,
      0.05, 0.02, 0,
    ];
    // The turn at the neckline and the shoulder are one surface. The
    // front is pulled up to the fastening, with longer folds on the free side.
    const pinAngle = o.brooch === 'throat' ? 0 : (-4 * TAU) / 52;
    const pinRow = 13;
    const drape = (i: number, a: number): Point => {
      const t = falls[i],
        sa = sin(a),
        ca = cos(a),
        end = capeEdge(a);
      const top = 1.51 - 0.008 * ca;
      const y = top + (end - top) * t;
      const shoulder = 1 - (1 - clamp((1.51 - y) / 0.18, 0, 1)) ** 1.83;
      const front = 1 - (1 - clamp((1.505 - y) / 0.201, 0, 1)) ** 1.65;
      const sag = 0.021 * sin(3 * a + seed * 5 + 1.7 * t) + 0.024 * sa * ca + 0.008 * sin(5 * a - 2 * t);
      const tension = sin(51 * (y - sag) + 0.78 * sin(2 * a - 3 * t)) * 0.63 + 0.48 * sin(91 * (y - 0.56 * sag) - sa * 7);
      const flutes = ripple(a + 0.13 * (1 - t), t);
      const bunch = front * (0.64 * flutes + 0.28 * tension) + 0.25 * flutes;
      const u = 1 - ease((t - 0.08) / 0.56);
      const roll = sin(24 * t + sa * 2.65 + seed) * u;
      const pull = 0.006 * ca * ca * roll + 0.007 * ca * sa * u;
      const toPin = 2 - 2 * cos(a - pinAngle) + 3 * (t - falls[pinRow]) ** 2;
      const tuck = o.brooch ? 0.008 * Math.exp(-toPin * 14) * sin(52 * t + sa * 3) : 0;
      const fold = 0.015 * bunch - (i === 0 ? 0.006 : 0) + pull + tuck;
      const spread = (rig.shoulder + 0.006) * shoulder + 0.009 * ease((1.31 - y) / 0.15);
      const width = 0.077 + spread + fold;
      const depth = 0.086 + 0.081 * front + fold + 0.011 * sin(PI * t) * ca;
      const side = sideName(sa) + 'Arm';
      const gather = (0.012 * sa + 0.006 * sin(6 * a + t * 3)) * sin(t * PI);
      const light = clamp(0.96 + 0.24 * bunch - 0.09 * t + 0.11 * roll, 0.27, 1.44);
      const shadow = o.brooch ? 1 - 0.75 * Math.exp(-toPin * 72) : 1;
      return [
        sa * width,
        y + gather - 0.017 * u * ca,
        depth * ca - 0.006,
        blend('Spine2', side, 0.81 * abs(sa) ** 5 * shoulder),
        (i === 0 ? 0.2 : i === 1 ? 0.6 : 1) * light * shadow,
      ];
    };
    if (o.brooch) {
      const [x, y, z] = drape(pinRow, pinAngle);
      fastening = new T.Vector3(x - 0.002, y + 0.003, z + 0.007);
    }
    g.panels.push({
      start: g.next,
      columns: 52,
      heights: falls,
      samples: [1, 5, 7, 9, 11, 13, 15, 17, 19, 22],
      shoulder: true,
    });
    g.ring(
      52,
      falls.length,
      drape,
      () => outer,
      true,
      3,
      (i, a) => ((1 - falls[i]) * (1.5 - capeEdge(a))) / 0.044,
    );
    // Roll the lip inward to meet the neck, using the last shoulder
    // ring again so there is no floating edge between two layers.
    g.ring(
      52,
      5,
      (i, a) => {
        const [x, y, z, w, shade] = drape(falls.length - 1, a);
        const k = [1, 1.026, 0.99, 0.84, 0.54][i];
        return [x * k, y + [0, 0.006, 0.011, 0.008, -0.009][i], z * k, w, (shade ?? 1) * [1, 1.25, 1.1, 0.56, 0.26][i]];
      },
      () => outer,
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
          (o.veil ? 0.27 : 0.212) * fall +
          0.025 * fall * sin(z * 30 + seed) +
          Math.sign(u) * fall * 0.019;
        const shoulder = ease((fall - 0.52) / 0.46) * (o.veil ? 1 : 0);
        const w = 1 - 0.74 * fall;
        return [
          sin(th) * (radius - 0.048 * shoulder) * h,
          1.54 + (y - 0.031 * shoulder) * h,
          0.018 + (z - 0.016 * fall + shoulder * (z + 0.046) * 0.57) * h,
          blend('Spine2', 'Head', w),
          0.92 + folds * 23 - 0.21 * fall,
        ];
      },
      () => head,
      false,
      4,
      (i) => (0.085 - arc[i][0]) / 0.028,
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
  const { mesh, updateDetail, drape } = g.finish(o.kind);
  woven(mesh.material, { seed, over: o.over, trim: o.trim, finish: o.finish });
  return { mesh, updateDetail, drape, fastening, belt: { y: 1.022, cx: 0, cz: 0, r: (a: number) => R(a) + 0.012 } };
}
