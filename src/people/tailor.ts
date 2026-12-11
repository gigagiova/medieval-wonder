import * as T from 'three';
import { Drape, type Panel } from './drape';
import { sample, type Sample } from './pattern';
import { woven } from './pigment';
import { fabric, type FabricKind } from '../npc/fabric';
import { Rig, sideName, sides, clamp } from './rig';

const { sin, cos, PI, abs } = Math;
type Weights = Record<string, number>;
type Point = [number, number, number, Weights, number?, Sample?];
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
  private foldUV: number[] = [];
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
    let lastRow = 0;
    const simplify = panel === 1 || panel === 2 || panel === 4;
    for (let k = 0; k < rows; k++) {
      const keep = !simplify || k < 7 || k >= rows - 3 || k % 2 === 0;
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / (closed ? n : n - 1);
        const [x, y, z, weights, shade = 1, baked] = cut(k, a);
        this.foldUV.push(...(baked?.uv ?? [0, 1, 0]));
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
        // Keep the turned edges and drop alternate interior rows at
        // distance. Both levels use the same baked atlas and silhouette.
        const stride = n >= 24 ? 4 : n >= 12 ? 2 : 1;
        if (keep && i % stride === 0) {
          const next = i + stride < n ? i + stride : closed ? 0 : n - 1;
          const near = start + lastRow * n,
            far = start + k * n;
          this.distant.push(near + i, near + next, far + i, near + next, far + next, far + i);
        }
      }
      if (keep) lastRow = k;
    }
  }
  finish(kind: FabricKind) {
    const g = new T.BufferGeometry();
    g.setAttribute('foldUV', new T.Float32BufferAttribute(this.foldUV, 3));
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
  // Move the grain and the gathering points together for each wearer.
  const phase = (seed - 0.5) * 1.56;
  const draped = o.mantle || o.hood;
  const slope = (seed - 0.5) * 0.045;
  const clothShadow = (a: number, y: number) => {
    if (!draped) return 1;
    const edge = capeEdge(a);
    return 1 - 0.61 * ease((y - edge + 0.075) / 0.084);
  };
  // A mantle slants down from the shoulder. A cowl falls to a point.
  const capeEdge = (a: number) => Math.min(1.352, dropAt(a));
  const dropAt = (a: number) => {
    const side = sin(a),
      front = cos(a),
      bias = sin(2 * a + seed * 5) * 0.021;
    if (o.mantle) return 1.135 + 0.084 * front - 0.106 * side + 0.021 * cos(a * 2 + 0.8) + bias - 0.041 * seed;
    return 1.299 - 0.19 * Math.max(0, cos(a - 0.29)) ** 6 - 0.036 * side + 0.045 * front + bias * 0.43;
  };
  const hips = { Hips: 1 };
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
    [1.033, waistX - 0.009, waistZ - 0.006],
    [1.051, waistX + 0.005, waistZ + 0.006],
    [1.068, waistX + 0.015, waistZ + 0.011],
    [1.091, waistX + 0.017, waistZ + 0.014],
    [1.135, 0.165 * rig.width, 0.122],
    [1.181, 0.173 * rig.width, 0.126],
    [1.23, 0.181 * rig.width, 0.133],
    [1.28, 0.184 * rig.width, 0.134],
    [1.33, 0.191 * rig.width, 0.124],
    [1.374, rig.shoulder + 0.037, 0.112],
    [1.403, rig.shoulder + 0.024, 0.098],
    [1.431, 0.156, 0.085],
    [1.445, 0.107, 0.079],
    [1.458, 0.084, 0.073],
    [1.466, 0.066, 0.058],
    [1.468, 0.051, 0.044],
  ];
  // Sample along the warp more densely where fabric is compressed.
  const insert = (grid: number[][], limit: number) => {
    for (let j = grid.length - 1; j > 0; j--) {
      const a = grid[j - 1],
        b = grid[j],
        n = Math.ceil((b[0] - a[0]) / limit);
      for (let k = n - 1; k > 0; k--)
        grid.splice(
          j,
          0,
          a.map((v, i) => T.MathUtils.lerp(v, b[i], k / n)),
        );
    }
  };
  insert(torso, 0.013);
  insert(rows, 0.032);
  const cut = (i: number, a: number, guide = false): Point => {
    const sa = sin(a),
      ca = cos(a);
    if (i >= rows.length) {
      const [y, rx, rz] = torso[i - rows.length];
      const bake = sample('body', a, (y - 1.033) / 0.397, phase);
      const opening = 0.017 * ease((ca - 0.62) / 0.38);
      const fall = ease((y - 1.373) / 0.082);
      const front = female ? 0.009 * ease((y - 1.1) / 0.12) * ease((1.4 - y) / 0.1) : 0;
      return [
        rx * sa + bake.x,
        y + bake.y - (0.009 * ca + opening) * fall,
        rz * ca + front + bake.z,
        blend('Hips', 'Spine2', ease((y - 1.035) / 0.18)),
        (1 - 0.24 * fall - 0.46 * abs(sa) ** 6 * ease((1.41 - y) / 0.12)) *
          clothShadow(a, y) *
          (0.53 + 0.47 * ease((y - 1.04) / 0.042)),
        bake,
      ];
    }
    const [y, edge] = rows[i],
      v = clamp((1.005 - y) / (1.005 - hem), 0, 1);
    const t = ease((1.01 - y) / 0.17);
    const bake = sample('skirt', a, 1 - v, phase * 2.8);
    const depth = guide ? 0.35 : 1.47;
    const rx = waistX + 0.026 * t + v * (long ? 0.063 : 0.04) + edge;
    const rz = waistZ + 0.02 * t + v * (long ? 0.089 : 0.066) + edge;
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
      rx * sa + bake.x * depth,
      y + bake.y * (long ? 0.73 : 0.44) + v * (0.006 * ca + slope * sa),
      rz * ca - 0.008 * v + bake.z * depth,
      weights,
      (i < 2 ? 0.34 : i < 3 ? 0.63 : 1) *
        (1 - 0.16 * v - 0.32 * ease((y - 0.933) / 0.067)) *
        (o.apron !== undefined && y > 0.56 ? 1 - 0.38 * ease((ca - 0.56) / 0.16) : 1),
      bake,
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
    guide: (row, column) => cut(row, (column * TAU) / 52, true).slice(0, 3) as [number, number, number],
    columns: 52,
    heights: rows.map((r) => r[0]),
    samples: [2, ...rows.map((_, i) => i).filter((i) => i >= 7 && (i % 2 === 1 || i === rows.length - 1))],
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
        const [x, y, z, weights, light, baked] = cut(i + first, angle);
        const selvedge = a === 0 || a >= TAU - 0.001 || i === 0;
        const padding = 0.012 + 0.004 * ease((0.979 - y) / 0.29);
        return [
          x + padding * sin(angle),
          y,
          z + padding * cos(angle),
          weights,
          (light ?? 1) * (selvedge ? 0.87 : 1.53),
          baked,
        ];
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
      [0.885, cuff + 0.003],
      [0.936, 0.055],
      [1.012, 0.06],
      [1.103, 0.064],
      [1.194, 0.064],
      [1.286, 0.07],
      [1.346, 0.071],
      [1.389, 0.062],
      [1.403, 0.054],
      [1.416, 0.037],
      [1.426, 0.003],
    ];
    insert(sleeve, 0.014);
    g.ring(
      24,
      sleeve.length,
      (i, a) => {
        const [y, r] = sleeve[i];
        const bake = sample('sleeve', a, (y - 0.829) / 0.548, s * (phase + 0.49));
        const shadow = clothShadow((s * PI) / 2, y) * (0.9 + 0.1 * s * sin(a));
        const shoulder = ease((y - 1.313) / 0.12);
        const top = ease((y - 1.035) / 0.115);
        const w = 0.88 * shoulder * ease(0.65 - s * sin(a) * 0.75);
        return [
          X + r * sin(a) + bake.x - s * 0.033 * shoulder,
          y + bake.y + 0.01 * shoulder,
          cos(a) * r + bake.z,
          { [elbow]: 1 - top, [arm]: top - w, Spine2: w },
          i < 2 ? 0.24 : (1 + 0.18 * s * sin(a)) * shadow,
          bake,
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
      [0.109, 1.446],
      [0.108, 1.455],
      [0.098, 1.463],
      [0.083, 1.477],
      [0.077, 1.473],
      [0.07, 1.476],
      [0.062, 1.477],
      [0.045, 1.468],
    ];
    g.ring(
      44,
      facing.length,
      (i, a) => {
        const [r, y] = facing[i],
          u = cos(a),
          v = sin(a);
        const roll = 0.0017 * sin(a * 7 + seed);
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
      const top = 1.492 - 0.01 * ca;
      const y = top + (end - top) * t;
      const shoulder = 1 - (1 - clamp((1.492 - y) / 0.122, 0, 1)) ** 2.06;
      const front = 1 - (1 - clamp((1.49 - y) / 0.19, 0, 1)) ** 1.65;
      const bake = sample('mantle', a, 1 - t, phase * 0.59);
      const u = 1 - ease((t - 0.08) / 0.56);
      const toPin = 2 - 2 * cos(a - pinAngle) + 3 * (t - falls[pinRow]) ** 2;
      const fold = i === 0 ? -0.006 : 0;
      const spread = (rig.shoulder + 0.031) * shoulder + 0.009 * ease((1.31 - y) / 0.15);
      const width = 0.076 + spread + fold;
      const depth = 0.081 + 0.106 * front + fold + 0.011 * sin(PI * t) * ca;
      const side = sideName(sa) + 'Mantle';
      const shadow = o.brooch ? 1 - 0.75 * Math.exp(-toPin * 72) : 1;
      return [
        sa * width + bake.x * 0.84,
        y + bake.y * 0.7 - 0.017 * u * ca,
        depth * ca - 0.003 + bake.z * 0.84,
        blend('Spine2', side, 0.97 * abs(sa) ** (ca > 0 ? 1.52 : 3) * shoulder),
        (i === 0 ? 0.2 : i === 1 ? 0.6 : 1) * shadow,
        bake,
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
    // A continuous sheet across the nape. The opening narrows near the
    // throat and closes over the brow. A turned edge faces the skin.
    const head = dye(o.head),
      h = o.headScale;
    const veil = o.veil;
    const hem = veil ? 1.248 : 1.327;
    const crown = [
      [1.613, 0.115, 0.131, 0.93],
      [1.64, 0.112, 0.128, 0.87],
      [1.66, 0.108, 0.125, 0.78],
      [1.679, 0.102, 0.117, 0.62],
      [1.693, 0.095, 0.11, 0.45],
      [1.702, 0.089, 0.101, 0.31],
      [1.707, 0.082, 0.097, 0.17],
      [1.71, 0.079, 0.094, 0],
      [1.721, 0.065, 0.078, 0],
      [1.732, 0.046, 0.06, 0],
      [1.739, 0.023, 0.033, 0],
      [1.742, 0, 0, 0],
    ];
    const drop = 21;
    const arc = (i: number, u: number): Point => {
      const t = Math.min(i / drop, 1);
      const y = hem + (1.613 - hem) * t;
      const w = ease((y - 1.436) / 0.16);
      const shoulder = ease((1.536 - y) / (veil ? 0.146 : 0.154));
      const gather = ease((1.542 - y) / 0.12);
      const [high, rx, rz, gap] =
        i >= drop
          ? crown[i - drop]
          : [
              y,
              0.115 + 0.031 * (1 - t) + shoulder * (veil ? (o.mantle ? 0.173 : 0.141) : 0.055),
              0.131 + 0.034 * (1 - t) + shoulder * (veil ? 0.078 : -0.035),
              0.93 - gather * (veil ? 0.76 : 0.57),
            ];
      const angle = gap + u * (TAU - 2 * gap);
      const fold = sample('veil', angle, t, phase);
      const seat = 1 - ease((y - 1.43) / 0.074);
      const headScale = 1 + (h - 1) * w;
      const edge = Math.min(u, 1 - u);
      const rolled = 0.003 * (1 - ease(edge * 60)) * ease(gap * 3);
      const side = sin(angle);
      const arm = sideName(side) + 'Mantle';
      // Bias the crown towards the nape and pull one corner over
      // the brow. Keep the veil flat where the jar rests.
      const peak = veil ? 0 : ease((high - 1.647) / 0.099);
      const brow = ease((high - 1.6) / 0.082) * ease((1.733 - high) / 0.026) * ease((cos(angle) - 0.1) / 0.73);
      const armWeight = 0.93 * seat * abs(side) ** 2;
      return [
        (rx * headScale + rolled) * side + fold.x * 1.29 + peak * (seed - 0.61) * 0.037,
        1.54 +
          (high - 1.54) * headScale +
          fold.y * 0.61 +
          0.035 * peak -
          0.014 * brow * (0.6 + side) +
          (1 - t) ** 2 * (veil ? 0.047 * side + 0.009 * side * side : -0.022 * side * side),
        (rz * headScale + rolled) * cos(angle) + 0.014 * w + fold.z * 1.29 - peak * 0.066 + 0.024 * brow,
        { Spine2: (1 - w) * (1 - armWeight), Head: w, [arm]: (1 - w) * armWeight },
        (0.97 - 0.32 * (1 - ease(edge * 61)) - 0.11 * (1 - t)) * (i === 0 ? 0.51 : 1),
        fold,
      ];
    };
    g.ring(
      45,
      drop + crown.length,
      (i, a) => arc(i, a / TAU),
      () => head,
      false,
      4,
      (_, a) => Math.min(a, TAU - a) * 2.2,
    );
  }
  const { mesh, updateDetail, drape } = g.finish(o.kind);
  woven(mesh.material, { seed, over: o.over, trim: o.trim, finish: o.finish });
  return { mesh, updateDetail, drape, fastening, belt: { y: 1.022, cx: 0, cz: 0, r: (a: number) => R(a) + 0.012 } };
}
