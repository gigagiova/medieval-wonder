import mantle from './mantle.json';
import * as T from 'three';
import { type Panel, sleeveFit } from './drape';
import { sample, type Sample } from './pattern';
import { makeShoe } from './shoe';
import type { FabricKind } from '../npc/fabric';
import { Rig, sideName, sides, clamp } from './rig';

const { sin, cos, PI, abs } = Math;
type Weights = Record<string, number>;
type Point = [number, number, number, Weights, number?, Sample?];
type Tint = T.Color;
const dye = (color: T.ColorRepresentation) => new T.Color(color);
const blend = (a: string, b: string, v: number): Weights => ({ [a]: 1 - v, [b]: v });
const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 1);
const TAU = 2 * PI;
// Preserve both ends and every fourth stitch of the sleeve openings
// (7–19 and 33–45) when simplifying the 52-column torso.
const coarseBody = new Map(
  [0, 4, 7, 11, 15, 19, 22, 26, 30, 33, 37, 41, 45, 48].map((c, i, cols) => [c, cols[i + 1] ?? 0]),
);

// Continuous strips that share vertices along the circumference, with
// independent normals at woven borders. Coordinates in the standing bind pose.
export class Cloth {
  panels: Panel[] = [];
  // Separate UV islands share the same seam positions and skin influences.
  private stitches = new Map<string, number[]>();
  private stitch(i: number) {
    const key = this.p
      .slice(i * 3, i * 3 + 3)
      .map(Math.fround)
      .join(',');
    if (!this.stitches.has(key)) this.stitches.set(key, []);
    this.stitches.get(key)!.push(i);
  }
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
    split = -1,
  ) {
    const start = this.p.length / 3;
    let lastRow = 0;
    const stride = n >= 24 ? 4 : n >= 12 ? 2 : 1;
    // 7 is shaped leather, 8 is close-only trim (laces and beads).
    const simplify = panel === 1 || panel === 2 || panel === 3 || panel === 7;
    for (let k = 0; k < rows; k++) {
      const atSeam = k === split || k + 1 === split || (panel === 2 && k === rows - 1);
      const keep = atSeam || !simplify || k < 7 || k >= rows - 3 || k % 2 === 0;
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
        if (atSeam) this.stitch(this.next - 1);
        if (k === 0 || k === split || (!closed && i === n - 1)) continue;
        const l = start + (k - 1) * n + i,
          r = l + (i + 1 === n ? 1 - n : 1);
        this.ix.push(l, r, l + n, r, r + n, l + n);
        // Keep the turned edges and drop alternate interior rows at
        // distance. Both levels use the same baked atlas and silhouette.
        if (panel === 8 || !keep || (panel !== 1 && i % stride !== 0)) continue;
        const next = panel === 1 ? coarseBody.get(i) : i + stride < n ? i + stride : closed ? 0 : n - 1;
        if (next !== undefined) {
          const near = start + lastRow * n,
            far = start + k * n;
          this.distant.push(near + i, near + next, far + i, near + next, far + next, far + i);
        }
      }
      if (keep) lastRow = k;
    }
  }
  // Join the medial and lateral edges in pairs, including the underside
  // exposed while kneeling. Use the same sampled outline at both distances.
  closeSole(start: number, n: number) {
    for (const [step, indices] of [
      [1, this.ix],
      [4, this.distant],
    ] as const) {
      for (let j = 0; j < n / 2; j += step) {
        const a = start + j,
          b = start + n - j;
        if (j > 0) indices.push(a, b, b - step);
        if (j + step < n / 2) indices.push(a, b - step, a + step);
      }
    }
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('foldUV', new T.Float32BufferAttribute(this.foldUV, 3));
    g.setAttribute('tailor', new T.Float32BufferAttribute(this.tailorMarks, 4));
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const jointIndices = this.rig.joints.length <= 256 ? T.Uint8BufferAttribute : T.Uint16BufferAttribute;
    g.setAttribute('skinIndex', new jointIndices(this.j, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.w, 4));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    const axis = new T.Vector3(),
      temp = new T.Vector3();
    for (const seam of this.stitches.values()) {
      axis.setScalar(0);
      for (const i of seam) axis.add(temp.fromBufferAttribute(g.attributes.normal, i));
      axis.normalize();
      for (const i of seam) g.attributes.normal.setXYZ(i, axis.x, axis.y, axis.z);
    }
    // Use one index allocation and one set of normals for both distances.
    const boundary = this.ix.length;
    g.setIndex(this.ix.concat(this.distant));
    g.setDrawRange(0, boundary);
    // Transfer only immutable buffers. Each wearer owns their skeleton,
    // draw range, material and simulated cloth displacements.
    const attributes = Object.entries(g.attributes).map(([name, a]) => ({
      name, array: a.array, itemSize: a.itemSize,
    }));
    return { attributes, index: g.index!.array, boundary, panels: this.panels };
  }
}

export interface Pattern {
  monk: boolean;
  long: boolean;
  guardWraps?: boolean;
  mantle: boolean;
  tunic: number;
  over: number;
  belt: number;
  trim: number;
  brooch?: 'right' | 'throat';
  finish: 'plain' | 'work' | 'braid' | 'court';
  beltStyle: 'cord' | 'leather' | 'sash';
  apron?: number;
  coatFacing?: number;
  kind: FabricKind;
  seed: number;
}

export function cutGarment(rig: Rig, o: Pattern) {
  const g = new Cloth(rig);
  const { seed, long, monk } = o;
  const { female, youth } = rig;
  const gown = female && !youth;
  // A wool overdress and a finer, narrow-sleeved shift. Only the
  // exposed parts of the underdress are cut, on the same warp as the wool.
  const fine = gown && o.finish === 'court';
  const work = gown && o.finish === 'work';
  const linen = dye(fine ? 0xe3ceaa : work ? 0xb49c7b : o.finish === 'plain' ? 0x9b8874 : 0xc6b597);
  // Less contrast for unbleached linen and for long, dark outer sleeves.
  if (female && !fine) linen.lerp(dye(seed > 0.5 ? 0x68534a : 0x8c8165), work ? 0.47 : 0.24);
  const woolHem = (work ? 0.292 : fine ? 0.203 : 0.236) + 0.054 * seed;
  const woolSleeve = (work ? 1.027 : fine || o.finish === 'plain' ? 0.91 : 0.955) + seed * 0.047;
  let fastening: T.Vector3 | undefined;
  const tunic = dye(o.tunic),
    over = dye(o.over),
    belt = dye(o.belt);
  const wraps = dye(0x70604c),
    hose = dye(seed > 0.5 ? 0x5a5347 : 0x463f36);

  const facing = o.coatFacing === undefined ? undefined : dye(o.coatFacing);
  const hem = long ? 0.128 : facing ? .47 + seed * .042 : 0.523 + seed * 0.044;
  const waistX = (female ? (youth ? 0.147 : 0.141) : 0.16) * rig.width,
    waistZ = female ? 0.108 : 0.116;
  const R = (a: number) => 1 / Math.hypot(sin(a) / waistX, cos(a) / waistZ);
  // Move the grain and the gathering points together for each wearer.
  const phase = (seed - 0.5) * 1.56;
  const draped = o.mantle;
  const { columns, rows: warp, points } = mantle;
  // The seam starts at the spine in the cloth bake. Retain the original
  // orientation for shading and for both levels of the moving garment.
  const column = (a: number) => (Math.round(columns * (a / TAU + 0.5)) + columns) % columns;
  // Carry extra cloth diagonally across the front and down the back.
  // Keep the established shoulder support and the entire neck roll fixed.
  const wrapDrop = (a: number) => (female ? (0.091 + 0.104 * sin(a + phase)) * cos(a) ** 2 : 0);
  const hemAt = (a: number) => points[warp * columns + column(a)][1] * 0.0001 - wrapDrop(a);
  const slope = (seed - 0.5) * 0.045;
  const clothShadow = (a: number, y: number) => {
    if (!draped) return 1;
    const edge = hemAt(a);
    return 1 - 0.61 * ease((y - edge + 0.075) / 0.084);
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
          ...(female
            ? [
                [woolHem - 0.031, 0],
                [woolHem - 0.004, -0.003],
                [woolHem, 0.009],
                [woolHem + 0.004, 0.013],
                [woolHem + 0.012, 0.013],
                [woolHem + 0.031, 0.011],
              ]
            : [
                [0.19, 0],
                [0.24, 0],
                [0.305, 0],
              ]),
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
    // Loose cloth gathered at the sash. Continue the narrower rib cage
    // all the way up to the sleeve seam instead of widening above the belt.
    [1.135, (female ? 0.156 : 0.165) * rig.width, female ? 0.117 : 0.122],
    [1.181, (female ? 0.158 : 0.173) * rig.width, female ? 0.121 : 0.126],
    [1.23, (female ? 0.162 : 0.181) * rig.width, female ? 0.128 : 0.133],
    [1.28, (female ? 0.164 : 0.184) * rig.width, female ? 0.126 : 0.134],
    [1.33, rig.shoulder + 0.005, female ? 0.116 : 0.124],
    [1.374, rig.shoulder + 0.004, female ? 0.106 : 0.112],
    [1.403, rig.shoulder - 0.004, female ? 0.092 : 0.098],
    [1.422, rig.shoulder - 0.014, 0.089],
    [1.431, rig.shoulder - (female ? 0.021 : 0.039), 0.085],
    [1.444, 0.116, 0.08],
    [1.451, 0.096, 0.075],
    [1.455, 0.081, 0.069],
    [1.457, 0.075, 0.066],
    // Shallow rolled binding. The last two rows turn under the lip
    // and continue beneath the skin to hide the raw cut during a turn.
    [1.462, 0.073, 0.064],
    [1.465, 0.07, 0.062],
    [1.466, 0.067, 0.06],
    [1.465, 0.064, 0.058],
    [1.461, 0.061, 0.054],
    [1.451, 0.053, 0.045],
    [1.438, 0.036, 0.031],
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
  // A horizontal slit under each arm opens into two half-loops. The
  // inner one belongs to the ribs, the outer one continues over the
  // deltoid to the collar. The sleeve joins both without a sliding cap.
  const openingRow = torso.findIndex(([y]) => y >= 1.25);
  const split = rows.length + openingRow;
  const axilla = torso[openingRow][0];
  torso.splice(openingRow, 0, torso[openingRow]);
  const sleeveScale = sleeveFit(rig);
  const depthAtArm = 0.066 * sleeveScale;
  const cut = (i: number, a: number, guide = false): Point => {
    const sa = sin(a),
      ca = cos(a);
    if (i >= rows.length) {
      const [y, rx, rz] = torso[i - rows.length];
      const bake = sample('body', a, (y - 1.033) / 0.397, phase);
      const opening = female ? 0.031 * ease(ca) : 0.015 * ease((ca - 0.41) / 0.59);
      const edge = rows.length + torso.length - 1 - i;
      const binding = edge <= 7;
      const fit = binding ? 1 : ease((y - 1.402) / 0.054);
      const size = 1 - (female ? 0.085 : 0) * fit;
      const grain = (0.0015 * sin(3 * a + phase) + 0.0009 * cos(5 * a)) * fit;
      const shade = binding ? [0.24, 0.29, 0.37, 0.71, 0.96, 1, 0.89, 0.64][edge] : 1;
      const fall = binding ? 1 : ease((y - 1.373) / 0.082);
      // Let the front panel fall freely without shifting the back panel.
      const front = gown ? 0.014 * ease((y - 1.09) / 0.14) * ease((1.39 - y) / 0.12) * ease(ca) : 0;
      // Fit twelve columns around each half of the armhole. Fade the
      // sleeve ellipse into the sloping shoulder before the neck binding.
      const col = Math.round((a * 52) / TAU);
      const arc = clamp((Math.min(col, 52 - col) - 7) / 12, 0, 1) * PI;
      const under = arc === PI ? 0 : sin(arc);
      const outer = i > split;
      const side = Math.sign(sa);
      const cap = ease((1.444 - y) / 0.105);
      const arm = ease((y - 1.163) / (axilla - 1.163)) * cap;
      const x = (rx * size + grain) * sa + bake.x * (1 - fit);
      const z = (rz * size + grain) * ca + front + bake.z * (1 - fit);
      const seamX = rig.shoulder * 0.85;
      const weight = arm * ease((abs(x) - seamX * 0.71) / (rig.shoulder * 0.64));
      const skin = outer ? weight + (1 - weight) * ease(under * 1.4) * cap : weight;
      // Share the shoulder guide with the mantle. Carry the upper seam
      // with the clavicle, easing into the rotating sleeve below the joint.
      const guide = skin * ease((y - axilla) / 0.135);
      const tuck = ease((abs(sa) - 0.655) / 0.26) * arm;
      const edgeX = outer ? rig.shoulder + depthAtArm - 0.004 * ease((y - 1.304) / 0.073) : seamX + 0.004;
      const localX = seamX + under * (edgeX - seamX);
      const localZ = (depthAtArm + 0.008 * under) * cos(arc);
      const spine = ease((y - 1.035) / 0.18);
      return [
        T.MathUtils.lerp(x, side * localX, arm * ease((abs(sa) - 0.62) / 0.125)),
        y + bake.y * (1 - fit) - (0.007 * ca + opening) * fall + grain,
        T.MathUtils.lerp(z, localZ, tuck),
        {
          Hips: 1 - spine,
          Spine2: spine * (1 - skin),
          [sideName(sa) + 'Arm']: spine * (skin - guide),
          [sideName(sa) + 'Mantle']: spine * guide,
        },
        shade *
          (1 - 0.21 * fall - 0.46 * abs(sa) ** 6 * ease((1.41 - y) / 0.12) * (outer ? 1 - under : 1)) *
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
    const flare = female ? (fine ? 0.059 : 0.039) * v ** 1.6 : 0;
    const rx = waistX + (gown ? 0.041 : 0.026) * t + v * (long ? 0.063 : 0.04) + edge + flare;
    const rz = waistZ + (gown ? 0.026 : 0.02) * t + v * (long ? 0.089 : 0.066) + edge + flare * 0.68;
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
        (female && y <= woolHem ? 0.32 + 0.68 * ease((woolHem - y) / 0.047) : 1) *
        (1 - 0.16 * v - 0.32 * ease((y - 0.933) / 0.067)) *
        (o.apron !== undefined && y > 0.56 ? 1 - 0.38 * ease((ca - 0.56) / 0.16) : 1),
      bake,
    ];
  };
  // Bring the overlap from the neck to one side of the belt, then let
  // the free panel hang to the knee. Shape the cloth itself so the facing
  // follows the baked folds and the same knee weights at both distances.
  const wrapCut = (i: number, a: number, guide = false): Point => {
    const y = i < rows.length ? rows[i][0] : torso[i - rows.length][0];
    const col = Math.min(a, TAU - a) * 52 / TAU;
    if (col >= 6) return cut(i, a, guide);
    const overlap = ease((1.455 - y) / .28);
    const seam = .35 * overlap - .1 * ease((1 - y) / .5);
    const angle = a + seam * (1 - col / 6);
    const pt = cut(i, angle, guide);
    const ridge = col < .5 ? .007 : col < 1.5 ? .002 : 0;
    const lift = ridge * overlap * ease((abs(y - 1.02) - .02) / .032);
    pt[0] += sin(angle) * lift;
    pt[2] += cos(angle) * lift;
    if (col < 1.5 && a > PI) pt[4] = (pt[4] ?? 1) * .6;
    return pt;
  };
  g.ring(
    52,
    rows.length + torso.length,
    facing ? wrapCut : cut,
    (i,a) => facing && Math.min(a, TAU-a) < .13 ? facing : (female && (i < rows.length ? rows[i][0] < woolHem : rows.length + torso.length - i <= 10) ? linen : tunic),
    true,
    1,
    (i) => {
      if (i < rows.length) {
        const y = rows[i][0];
        return female ? (y < woolHem ? -1 : (y - woolHem - 0.005) / (fine ? 0.084 : 0.052)) : (y - hem) / 0.053;
      }
      const edge = rows.length + torso.length - 1 - i;
      // Measure braid across the folded surface, independent of height.
      if (female && edge < 13) return [-1, -1, -1, -1, -1, -0.88, -0.74, -0.59, -0.41, -0.18, 0, 0.34, 0.61][edge];
      if (edge < 10) return [-0.3, -0.22, -0.15, -0.08, 0, 0.042, 0.09, 0.15, 0.24, 0.42][edge];
      return 0.67 + (1.444 - torso[i - rows.length][0]) / 0.05;
    },
    split + 1,
  );

  if (female && o.brooch && !draped) {
    const [x, y, z] = cut(rows.length + torso.findIndex(([h]) => h >= 1.375), 0);
    fastening = new T.Vector3(x, y, z + 0.004);
  }

  if (fine && !draped) {
    // A short string of small beads, following the actual collar and
    // disappearing under its edge. Vary the radius along one continuous
    // thread so even the tiny fittings cost no extra scene objects.
    const glass = [dye(0x31595b), dye(0xbb904e), dye(0x803028), dye(0xbf9e58)];
    const beads = 30;
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: beads * 3 + 1 }, (_, i) => {
        const t = (i / (beads * 3)) * 2 - 1;
        const a = 1.39 * t;
        const target = 1.334 + 0.118 * t ** 2;
        const j = torso.findIndex(([y]) => y >= target);
        const [x, y, z] = cut(rows.length + j, a);
        const prev = cut(rows.length + j - 1, a);
        const f = (target - torso[j - 1][0]) / (torso[j][0] - torso[j - 1][0]);
        return new T.Vector3(x, y, z)
          .lerp(new T.Vector3(prev[0], prev[1], prev[2]), 1 - f)
          .addScaledVector(new T.Vector3(sin(a), 0, cos(a)), 0.005 - 0.013 * ease((abs(t) - 0.9) * 10));
      }),
    );
    const path = curve.getSpacedPoints(beads * 3);
    g.ring(
      6,
      path.length,
      (i, a) => {
        const tangent = path[Math.min(i + 1, path.length - 1)]
          .clone()
          .sub(path[Math.max(0, i - 1)])
          .normalize();
        const up = new T.Vector3(0, 1, 0).cross(tangent).normalize();
        const out = tangent.clone().cross(up);
        const r = i % 3 === 0 ? 0.0014 : 0.0045 + 0.0013 * (Math.floor(i / 3) % 2);
        const p = path[i]
          .clone()
          .addScaledVector(up, r * cos(a))
          .addScaledVector(out, r * sin(a));
        return [p.x, p.y, p.z, { Spine2: 1 }, i % 3 === 0 ? 0.42 : 1.24];
      },
      (i) => glass[Math.floor(i / 3) % glass.length],
      true,
      8,
    );
  }

  const skirt: Panel = {
    start: 0,
    columns: 52,
    heights: rows.map((r) => r[0]),
    samples: [2, ...rows.map((_, i) => i).filter((i) => i >= 7 && (i % 2 === 1 || i === rows.length - 1))],
    shoulder: false,
  };
  // Sample the coarse guide once, in the same order as the solver.
  // A closure over the whole cutting pattern cannot cross a worker boundary.
  const guide = skirt.guide = new Float64Array(skirt.samples.length * 26 * 3);
  let offset = 0;
  for (const row of skirt.samples) for (let j = 0; j < 26; j++) {
    const [x,y,z] = (facing ? wrapCut : cut)(row, (2 * j * TAU) / 52, true);
    guide[offset++] = x;
    guide[offset++] = y;
    guide[offset++] = z;
  }
  g.panels.push(skirt);
  // Cut the apron on the very same grid and copy the skirt influences.
  // Matching diagonals keep the two surfaces nested even during a long step.
  if (o.apron !== undefined) {
    const first = rows.findIndex(([y]) => y > 0.586),
      apron = dye(o.apron);
    skirt.overlay = { start: g.next, first, width: 15, center: 0 };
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

  if (gown && o.beltStyle === 'sash' && o.apron === undefined) {
    // The narrow free end of the woven band lies on the dress and
    // inherits the same drape displacements as the underlying columns.
    const center = seed > 0.47 ? -4 : 3;
    const first = rows.findIndex(([y]) => y > (fine ? 0.54 : work ? 0.79 : 0.68) + seed * 0.05);
    skirt.overlay = { start: g.next, first, width: 3, center };
    g.ring(
      3,
      rows.length - first,
      (i, a) => {
        const col = a / PI - 1;
        const angle = ((center + col) * TAU) / 52;
        const [x, y, z, weights, , bake] = cut(first + i, angle);
        const pull = ease((y - 0.945) / 0.06);
        const gap = 0.007 + 0.006 * pull + 0.002 * cos(i + a);
        return [
          x + gap * sin(angle) - col * 0.006 * (1 - pull),
          y + (i ? 0 : col * 0.006) + 0.013 * pull,
          z + gap * cos(angle),
          weights,
          col ? 0.75 : 1.06,
          bake,
        ];
      },
      () => belt,
      false,
      6,
      (i) => (rows[first + i][0] - rows[first][0]) / 0.068,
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
        1.023 + y * (cord ? 0.62 : sash ? (female ? 0.74 : 1.32) : 1) - 0.007 * cos(a - 0.6),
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
    // Trace the inside of the sleeve out from the shadow at the wrist,
    // over the rolled selvage and back up the outer sleeve. Keep both
    // sides of the turn on the same creases and leave the lining plain.
    const cuff = monk ? 0.057 : 0.047;
    const lining = [0.055, 0.09, 0.16, 0.31, 0.51, 0.78, 0.96];
    const sleeve = [
      [0.859, 0.007],
      [0.863, 0.022],
      [0.857, cuff - 0.014],
      [0.842, cuff - 0.007],
      [0.834, cuff - 0.005],
      [0.832, cuff - 0.003],
      [0.833, cuff - 0.001],
      [0.836, cuff],
      [0.846, cuff + 0.001],
      [0.864, cuff + 0.002],
      [0.874, cuff + 0.001],
      [0.886, cuff + 0.002],
      ...(female
        ? [
            [woolSleeve - 0.022, 0.05],
            [woolSleeve - 0.003, 0.052],
            [woolSleeve, 0.067],
            [woolSleeve + 0.004, 0.073],
            [woolSleeve + 0.013, 0.073],
            [woolSleeve + 0.034, 0.069],
          ]
        : [
            [0.936, 0.055],
            [1.012, 0.06],
          ]),
      [1.103, 0.064],
      [1.194, 0.064],
      [axilla, 0.072],
    ];
    insert(sleeve, 0.014);
    const join = Array.from({ length: 24 }, (_, j) => {
      const col = 7 + Math.min(j, 24 - j);
      const outer = s > 0 ? j < 12 : j >= 12;
      return cut(split + Number(outer), ((s > 0 ? col : 52 - col) * TAU) / 52);
    });
    g.ring(
      24,
      sleeve.length,
      (i, a) => {
        const [y, r] = sleeve[i];
        const bake = sample('sleeve', a, (y - 0.829) / 0.548, s * (phase + 0.49));
        const shadow = clothShadow((s * PI) / 2, y) * (0.9 + 0.1 * s * sin(a));
        const [x, height, z, weights, tone = 1] = join[Math.round((a * 24) / TAU)];
        if (i === sleeve.length - 1) return [x, height, z, weights, tone, bake];
        const t = ease((y - 1.189) / (axilla - 1.189));
        const top = ease((y - 1.035) / 0.115);
        const w = (weights.Spine2 ?? 0) * t;
        const folded = 1 - ease((y - 0.864) / 0.069);
        const wave = 3 * a + phase + 0.65 * s;
        const pleat = 0.0028 * cos(wave) + 0.0014 * sin(5 * a - phase);
        const bell = female ? ease(1 - abs(y - woolSleeve) / 0.072) : 0;
        const radius = r + (folded + 1.6 * bell) * pleat * ease((r - 0.018) / 0.018);
        const turn = 0.006 * cos(a + phase) + 0.0025 * sin(wave);
        // Follow the bending wrist only at the recessed inner end.
        // The loose lip stays on the forearm when the palm turns.
        const wrist = i === 0 ? 1 : i === 1 ? 0.48 : 0;
        return [
          T.MathUtils.lerp(X + (radius * sin(a) * (1 - 0.13 * folded) + bake.x * (1 - folded)) * sleeveScale, x, t),
          y + T.MathUtils.lerp(T.MathUtils.lerp(bake.y, turn * (1 - wrist), folded), height - axilla, t),
          T.MathUtils.lerp((cos(a) * radius + bake.z * (1 - folded)) * sleeveScale, z, t),
          { [elbow]: 1 - top - wrist, [arm]: top - w, Spine2: w, [side + 'Hand']: wrist },
          (lining[i] ?? 1) *
            (y <= woolSleeve ? 1 - 0.68 * bell : 1) *
            T.MathUtils.lerp((1 + 0.18 * s * sin(a)) * shadow, tone, t),
          i < lining.length ? undefined : bake,
        ];
      },
      (i) => (female && sleeve[i][0] < woolSleeve ? linen : tunic),
      true,
      2,
      (i) => {
        const y = sleeve[i][0];
        if (female) return y < woolSleeve ? -1 : (y - woolSleeve - 0.004) / 0.052;
        return i < 6 ? -1 : (y - 0.838) / 0.047;
      },
    );
    const x = rig.hipOffset * s,
      thigh = side + 'UpLeg',
      calf = side + 'Leg';
    const leggings = [
      [0.085, 0.032],
      [0.105, 0.038],
      [0.125, 0.041],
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
      () => hose,
    );
    if (!long && o.guardWraps) {
      // Use the same 33 rings as the plain wraps. Turn the ends inward
      // across the hose over a short distance to give the cuffs a clean lip.
      const wool = dye(0x8e7858).lerp(dye(0x756954), seed);
      const turn = (i: number, a: number) =>
        i / 5.5 + phase + .12 * sin(s * a + i * .27 + phase) + .045 * sin(3 * a + i * .42);
      g.ring(
        18,
        33,
        (i, a) => {
          const y = .135 + .0094 * clamp(i - 1, 0, 30) + .004 * sin(2 * a + phase + s * i * .1);
          const cuff = Math.min(i, 32 - i);
          const ridge = cos(TAU * turn(i, a) - s * a);
          const r = .051 + .024 * ease((y - .186) / .12) - .006 * ease((y - .344) / .07)
            + .0018 * ridge - (cuff === 0 ? .016 : cuff === 1 ? .002 : 0);
          const shade = cuff === 0 ? .4 : .86 + .14 * ease(i / 10) + .055 * ridge;
          return [x + r * sin(a), y, r * cos(a) * 1.08, { [calf]: 1 }, shade];
        },
        () => wool,
        true,
        9,
        turn,
      );
    } else if (!long) {
      // The stepped overlap winds around a closed stocking. Ease the
      // first and last turn into the hose so the vertical seam cannot gape.
      g.ring(
        18,
        33,
        (i, a) => {
          const y = 0.137 + i * 0.0088 + 0.0028 * sin(2 * a + phase);
          const wind = i / 5 - (s * a) / TAU;
          const lap = wind - Math.floor(wind);
          const edge = ease(i / 2) * ease((32 - i) / 2);
          const r =
            0.048 +
            0.026 * ease((y - 0.19) / 0.12) -
            0.009 * ease((y - 0.343) / 0.07) +
            0.003 * lap -
            0.008 * (1 - edge);
          return [x + r * sin(a), y, r * cos(a) * 1.08, { [calf]: 1 }, 0.73 + 0.31 * ease(lap * 2)];
        },
        () => wraps,
      );
    }
    makeShoe(g, s, x, seed, !monk && (o.beltStyle === 'leather' || seed < 0.48));
  }

  if (draped) {
    // Adapt the settled wool to the same shoulders and chest as the tunic.
    const falls = Array.from({ length: warp + 1 }, (_, i) => (warp - i) / warp);
    const drape = (i: number, a: number): Point => {
      // Start the upper panel at the first settled row outside
      // the collar. Earlier baked rows fold back through the rim.
      const row = warp - i;
      const [x, y, z] = points[Math.max(8, row) * columns + column(a)];
      const u = x * 0.0001,
        v = y * 0.0001,
        w = z * 0.0001;
      // Keep the cloth over the breastbone still while the sleeves swing.
      const front = female ? 0.009 * ease((1.42 - v) / 0.1) * ease(w / 0.1) : 0;
      const side = sideName(u);
      const shoulder = ease((abs(u) - 0.09) / 0.14) * (1 - ease((v - 1.414) / 0.065));
      const follow = shoulder * ease((1.39 - v) / 0.159);
      const fit = (rig.shoulder + depthAtArm - (0.182 + 0.066)) * ease((abs(u) - 0.08) / 0.165);
      const easeOverSleeve = shoulder * ease((v - 1.18) / 0.13);
      // Ease the last few centimetres of the mantle into a regular
      // neck curve instead of folding the first simulation row back on itself.
      const join = 1 - Math.min(1, row / 8);
      const rimY = 1.48 - 0.012 * cos(a) - 0.003 * ease((cos(a) - 0.56) / 0.44) + 0.0018 * sin(3 * a + phase);
      const radius = female ? 0.068 : 0.075;
      const extra = wrapDrop(a) * ease((row - 10) / (warp - 10));
      const shadow = i === 0 ? 0.62 : 1 - 0.17 * join;
      return [
        T.MathUtils.lerp(u + Math.sign(u) * (fit + easeOverSleeve * 0.006), radius * sin(a), join),
        T.MathUtils.lerp(v + easeOverSleeve * 0.005, rimY, join) + 0.026 * join * (1 - join) - extra,
        T.MathUtils.lerp(
          w * (1 + 0.07 * easeOverSleeve) + front + extra * cos(a) * 0.095,
          (radius - 0.007) * cos(a),
          join,
        ),
        {
          Spine2: 1 - shoulder * (1 - join),
          [side + 'Mantle']: (shoulder - follow) * (1 - join),
          [side + 'Arm']: follow * (1 - join),
        },
        shadow,
      ];
    };
    if (o.brooch) {
      const [x, y, z] = drape(Math.round(warp * (female ? 0.54 : 0.37)), o.brooch === 'throat' ? 0 : -0.57);
      fastening = new T.Vector3(x, y, z + 0.005);
    }
    g.panels.push({
      start: g.next,
      columns,
      heights: falls,
      samples: [0, 3, 6, 9, 12, 15, 18, 21, 24, warp],
      shoulder: true,
    });
    // Extend the same surface over the roll, so the turned edge shares
    // the outer cloth's normals and its weave. Only the lower rows move.
    const turn = [1.009, 0.992, 0.956, 0.91, 0.845, 0.61];
    g.ring(
      columns,
      falls.length + turn.length,
      (i, a) => {
        if (i <= warp) return drape(i, a);
        const [x, y, z, w] = drape(warp, a);
        const j = i - falls.length;
        return [
          x * turn[j],
          y + [0.002, 0.005, 0.006, 0.005, 0.001, -0.009][j],
          z * turn[j],
          w,
          [0.82, 1, 0.87, 0.64, 0.39, 0.2][j],
        ];
      },
      () => over,
      true,
      3,
      (i) => (0.014 * Math.min(i, warp) + 0.004 * Math.max(0, i - warp)) / 0.029,
    );
  }
  return { ...g.finish(), waistX, waistZ, pin: fastening?.toArray() };
}

export type Garment = ReturnType<typeof cutGarment>;
