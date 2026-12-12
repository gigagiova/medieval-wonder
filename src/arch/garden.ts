import * as T from 'three';
import { DETAIL, rng, type Builder } from '../builder';
import { field } from '../displace';
import type { Row } from '../benevento/plotfill';

type Pigment = 'soil' | 'heart' | 'beet' | 'leek' | 'leaf';
// Share normals between connected sections. Builder adds the underside
// of the leaf, while the root vegetables and stems have a solid core.
class Surface {
  p: number[] = [];
  f: number[] = [];
  point(x: number, y: number, z: number) {
    return this.p.push(x, y, z) / 3 - 1;
  }
  bridge(a: number, b: number, count: number, loop = false) {
    const segments = loop ? count : count - 1;
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % count;
      this.f.push(a + i, b + i, a + j, a + j, b + i, b + j);
    }
  }
  bulb(x: number, y: number, z: number, r: number, h: number, n: number, tilt: number, spread: number) {
    const row = (level: number, w: number) => {
      const start = this.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n + tilt;
        const width = w * r * (1 + 0.075 * Math.sin(3 * a));
        this.point(x + Math.cos(a) * width, y + h * (level + 0.049 * Math.cos(2 * a)), z + 0.88 * Math.sin(a) * width);
      }
      return start;
    };
    const bottom = row(-0.09, 0.66);
    const middle = row(0.43, 1);
    const rim = row(0.86, spread);
    this.bridge(bottom, middle, n, true);
    this.bridge(middle, rim, n, true);
    const tip = this.point(x + 0.1 * r, y + h, z);
    for (let i = 0; i < n; i++) this.f.push(rim + i, tip, rim + ((i + 1) % n));
  }
  flush(b: Builder, m: Pigment) {
    if (!this.f.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setIndex(this.f);
    g.computeVertexNormals();
    b.add(g, m, undefined, false, true, true);
  }
}

type Shoot = 'cabbage' | 'chard' | 'leek';
type Profile = [reach: number, rise: number, width: number, fold: number][];
// Each blade grows from a narrow foot, spreads along a curved midrib,
// then rolls over at the margin.
const cabbage: Profile = [
  [0.1, 0.04, 0, 0],
  [0.37, 0.15, 0.22, 0.09],
  [0.55, 0.22, 0.37, 0.18],
  [0.69, 0.32, 0.39, 0.12],
  [0.8, 0.39, 0.45, 0.21],
  [0.93, 0.46, 0.39, 0.19],
  [1.01, 0.49, 0.28, 0.12],
  [1.05, 0.5, 0.15, 0.15],
  [1.08, 0.54, 0, 0],
];
const chard: Profile = [
  [0.02, 0.19, 0, 0],
  [0.17, 0.5, 0.09, 0.056],
  [0.31, 0.72, 0.23, 0.12],
  [0.42, 0.88, 0.24, 0.09],
  [0.53, 1.03, 0.32, 0.16],
  [0.67, 1.12, 0.28, 0.1],
  [0.78, 1.11, 0.18, 0.07],
  [0.86, 1.07, 0, 0],
];
const blade: Profile = [
  [0, 0.44, 0, 0],
  [0.09, 1.08, 0.073, 0.037],
  [0.22, 1.38, 0.099, 0.048],
  [0.41, 1.55, 0.09, 0.043],
  [0.65, 1.54, 0.066, 0.035],
  [0.84, 1.38, 0, 0],
];
// Keep the same rounded silhouette in extensive plots, omitting two
// intermediate scallops from each broad outer leaf.
const fieldCabbage = cabbage.filter((_, i) => i !== 3 && i !== 5);
const fieldChard = chard.filter((_, i) => i !== 2 && i !== 4);

// Three overlapping leaf shells curl around the same growing point. The
// leading edge of each lip stands proud of the next leaf, then tucks in.
function heart(mesh: Surface, root: T.Vector3, size: number, phase: number, small: boolean) {
  const count = small ? 4 : 5;
  const tip = mesh.point(root.x + 0.026 * size, root.y + size, root.z);
  const layers = [
    [0.02, 0.27],
    [0.41, 0.52],
    [0.71, 0.492],
    [0.92, 0.282],
  ];
  for (let j = 0; j < 3; j++) {
    const theta = phase + (j * 2 * Math.PI) / 3;
    let last = -1;
    for (const [level, radius] of layers) {
      const start = mesh.p.length / 3;
      for (let k = 0; k < count; k++) {
        const t = k / (count - 1);
        const a = theta + 2.51 * t + level * (0.74 + t * 0.33);
        const uneven = 0.043 * Math.sin(a * 2) + 0.033 * Math.sin(5 * a + phase);
        const w = size * radius * (0.96 + uneven + 0.2 * t ** 4);
        const h = level + radius * (0.1 * t + 0.083 * Math.sin(a * 3 - 0.7));
        mesh.point(root.x + w * Math.cos(a), root.y + size * h, root.z + w * 0.94 * Math.sin(a));
      }
      if (last >= 0) mesh.bridge(last, start, count);
      last = start;
    }
    for (let k = 0; k < count - 1; k++) mesh.f.push(last + k, tip, last + k + 1);
  }
}

// Add more samples to the ruffled outline than to the smooth central
// vein. Consistent winding through the two fans prevents black creases
// from opposing normals where the foot, midrib and tip join.
function bladeFaces(
  leaf: Surface,
  base: number,
  left: number[],
  right: number[],
  low: number,
  high: number,
  tip: number,
) {
  leaf.f.push(base, low, left[0], base, right[0], low);
  let center = low;
  for (let k = 1; k < left.length; k++) {
    leaf.f.push(left[k - 1], center, left[k], center, right[k - 1], right[k]);
    if (k === Math.floor(left.length / 2)) {
      leaf.f.push(center, high, left[k], center, right[k], high);
      center = high;
    }
  }
  const end = left.length - 1;
  leaf.f.push(left[end], high, tip, high, right[end], tip);
}

function plant(
  mats: Record<Pigment, Surface>,
  kind: Shoot,
  root: T.Vector3,
  size: number,
  r: () => number,
  small: boolean,
) {
  const { x, y, z } = root;
  const angle = r() * 6.283;
  const round = kind === 'cabbage',
    tall = kind === 'leek';
  const profile = tall ? blade : round ? (small ? fieldCabbage : cabbage) : (small ? fieldChard : chard);
  const n = small ? 3 : round ? 5 : 4;
  if (round) heart(mats.heart, root, size, angle, small);
  else if (tall) mats.leek.bulb(x, y, z, 0.15 * size, 0.93 * size, 4, angle, 0.94);
  else mats.beet.bulb(x, y, z, 0.23 * size, 0.57 * size, 5, angle, 0.43);
  // Golden-angle phyllotaxis (Prusinkiewicz & Lindenmayer, The Algorithmic
  // Beauty of Plants, ch. 4) for the greens. Leeks alternate along a fan.
  for (let j = 0; j < n; j++) {
    const a = angle + j * (tall ? Math.PI : 2.39996) + (r() - 0.5) * (tall ? 1.12 : 0.36);
    const c = Math.cos(a),
      s = Math.sin(a);
    const length = size * (0.87 + 0.28 * r());
    const span = length * (1.07 - ((round ? 0.32 : 0.43) * j) / n);
    const rise = length * (0.72 + ((round ? 0.93 : 0.57) * j) / n);
    const curl = length * (r() - 0.5) * 0.37;
    const leaf = mats.leaf;
    const base = leaf.p.length / 3;
    const left: number[] = [],
      right: number[] = [];
    let low = 0,
      high = 0;
    for (let i = 0; i < profile.length; i++) {
      const [u, h, w, k] = profile[i];
      const bend = curl * u * u;
      const arc = span * u;
      const center = x + c * arc - s * bend,
        depth = z + s * arc + c * bend;
      if (!w) {
        leaf.point(center, y + rise * h, depth);
        continue;
      }
      if (i === 2) low = leaf.point(center, y + rise * h, depth);
      if (i === profile.length - 3) high = leaf.point(center, y + rise * h, depth);
      for (const side of [-1, 1]) {
        const ripple = Math.sin(i * 2.7 + side * a);
        const edge = side * w * length * (1 + 0.048 * side + 0.073 * ripple);
        const dx = k * length * (tall ? 0.15 : 0.38 + 0.16 * ripple);
        const dy = k * length * (1 + 0.22 * ripple) + side * curl * h * 0.41;
        const point = leaf.point(center - s * edge - c * dx, y + rise * h + dy, depth + c * edge - s * dx);
        (side < 0 ? left : right).push(point);
      }
    }
    bladeFaces(leaf, base, left, right, low, high, leaf.p.length / 3 - 1);
  }
}

export function gardenBeds(b: Builder, rows: Row[], seed: number) {
  if (!rows.length || b.mode === 'collide') return;
  const mats = {
    soil: new Surface(),
    heart: new Surface(),
    beet: new Surface(),
    leek: new Surface(),
    leaf: new Surface(),
  };
  const soil = mats.soil;
  const total = rows.reduce((sum, { a, b }) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
  const shift = new T.Vector3();
  rows.forEach(({ a, b }, index) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1) return;
    // Paths see the margins first. Preserve the full folds and planting
    // density along the verges, even in the largest allotments.
    const sparse = total > 150 && length > 7 && index >= 3 && index < rows.length - 3;
    const ex = (b[0] - a[0]) / length,
      ez = (b[1] - a[1]) / length;
    const r = rng(seed + index * 15823);
    const kind: Shoot = (['cabbage', 'chard', 'leek'] as const)[(index + Math.abs(seed)) % 3];
    const sections = Math.max(3, Math.ceil(length / (DETAIL.mid ? 0.91 : 0.48)));
    const centers: T.Vector3[] = [];
    // Earth is raked into a crown with slumping, interrupted sides.
    // Sample the ground warp once per section and anchor plants to the
    // same line so the soil cannot move independently of their roots.
    for (let k = 0; k <= sections; k++) {
      const t = (length * k) / sections;
      const width = 0.49 + 0.07 * (r() - 0.5);
      const end = k === 0 || k === sections;
      const offset = 0.055 * Math.sin(t * 1.6 + index) + 0.046 * (r() - 0.5);
      const x = a[0] + ex * t - ez * offset,
        z = a[1] + ez * t + ex * offset;
      field(x, 0, z, 'ground', shift);
      const origin = new T.Vector3(x + shift.x, shift.y + (end ? -0.096 : 0.155 + r() * 0.053), z + shift.z);
      centers.push(origin);
      const start = soil.p.length / 3;
      for (let j = -2; j <= 2; j++) {
        const along = Math.abs(j) * (0.079 * (r() - 0.5) + (end ? (k ? -0.08 : 0.08) : 0));
        const cross = width * j * (0.51 + 0.14 * (2 - Math.abs(j))) * (end ? 0.65 : 1);
        const drop = j === 0 ? 0 : Math.abs(j) === 1 ? 0.03 + 0.05 * r() : 0.37;
        soil.point(origin.x + ex * along - ez * cross, origin.y - drop, origin.z + ez * along + ex * cross);
      }
      if (k) soil.bridge(start, start - 5, 5);
    }
    if (DETAIL.mid) return;
    const plants = rng(seed * 17 + index * 3331);
    const spacing = (kind === 'cabbage' ? 0.69 : 0.53) * (sparse ? 1.4 : 1);
    for (let t = 0.46; t < length - 0.32; t += spacing * (0.86 + 0.28 * plants())) {
      if (plants() < 0.09 && t > 0.5) continue;
      const q = (t * sections) / length,
        i = Math.floor(q);
      const root = centers[i].clone().lerp(centers[i + 1], q - i);
      const off = (plants() - 0.5) * 0.23;
      root.x -= ez * off;
      root.z += ex * off;
      root.y -= 0.041;
      plant(mats, kind, root, (0.26 + 0.082 * plants()) * (kind === 'cabbage' ? 1.12 : 0.98), plants, sparse);
    }
  });
  for (const key of Object.keys(mats) as Pigment[]) mats[key].flush(b, key);
}
