import * as T from 'three';
import type { Builder } from '../builder';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { stroke } from '../arch/workshop';
import { fastTerrain, toWorldXZ } from '../displace';
import { lucerna } from '../lights';
import { markReadable } from './readables';

// After the Egyptian falcons in the Benevento collection. A single loft
// joins the folded wings, broken lower body, breast, brow and hooked bill.
// Each station gives height, half-width, front and back in metres.
const profile = [
  [0.186, 0.16, 0.077, -0.36],
  [0.259, 0.186, 0.126, -0.386],
  [0.326, 0.16, 0.148, -0.376],
  [0.413, 0.18, 0.186, -0.348],
  [0.55, 0.216, 0.23, -0.297],
  [0.714, 0.277, 0.291, -0.267],
  [0.858, 0.312, 0.345, -0.244],
  [0.968, 0.318, 0.367, -0.221],
  [1.057, 0.29, 0.355, -0.191],
  [1.141, 0.226, 0.332, -0.134],
  [1.214, 0.209, 0.347, -0.088],
  [1.301, 0.216, 0.381, -0.065],
  [1.359, 0.22, 0.389, -0.058],
  [1.412, 0.212, 0.379, -0.045],
  [1.465, 0.191, 0.349, -0.016],
  [1.518, 0.149, 0.313, 0.025],
  [1.549, 0.095, 0.27, 0.076],
  [1.566, 0.043, 0.214, 0.13],
  [1.57, 0, 0.17, 0.17],
];
const bell = (u: number) => Math.exp(-u * u);
const smooth = T.MathUtils.smoothstep;

function surface(theta: number, y: number) {
  let i = 0;
  while (i < profile.length - 2 && profile[i + 1][0] < y) i++;
  const a = profile[i],
    z = profile[i + 1],
    left = profile[Math.max(0, i - 1)],
    right = profile[Math.min(profile.length - 1, i + 2)];
  const d = z[0] - a[0],
    t = (y - a[0]) / d;
  const at = (k: number) =>
    T.MathUtils.lerp(a[k], z[k], t * t * (3 - 2 * t)) +
    t * (1 - t) * d * (((1 - t) * (z[k] - left[k])) / (z[0] - left[0]) - (t * (right[k] - a[k])) / (right[0] - a[0]));
  const p = Math.sin(theta),
    q = Math.cos(theta);
  const angle = Math.acos(q);
  const cheek = bell((angle - 1.055) / 0.27) * bell((y - 1.421) / 0.054);
  const eye = bell((angle - 1.09) / 0.21) * bell((y - 1.39) / 0.041);
  const shoulder = smooth(y, 0.29, 0.7) * (1 - smooth(y, 1.0, 1.17));
  const line = 0.85 + 0.35 * bell((y - 0.53) / 0.26);
  const fold = shoulder * (0.035 * bell((angle - line - 0.29) / 0.31) - 0.022 * bell((angle - line) / 0.112));
  const beak = bell(angle / 0.377) * smooth(y, 1.312, 1.385) * (1 - smooth(y, 1.385, 1.49));
  // An irregular break across the feet and one wing. The upper stone is polished.
  const chip = (1 - smooth(y, 0.26, 0.64)) * (1 + 0.39 * p);
  const grain = 0.018 * Math.sin(theta * 5 + y * 44) + 0.014 * Math.cos(theta * 9 - y * 91);
  const x = p * (at(1) + fold + 0.021 * cheek - 0.015 * eye + chip * grain);
  const forward = T.MathUtils.lerp(at(3), at(2), 0.5 + 0.5 * q);
  const hook = 0.094 * beak * bell((y - 1.37) / 0.042);
  return new T.Vector3(
    x,
    y - hook + chip * 0.022 * Math.cos(5 * theta + 13 * y),
    forward + 0.116 * beak + chip * grain,
  );
}

function falcon() {
  const count = 40,
    pos: number[] = [],
    ix: number[] = [];
  let row = 0;
  for (let j = 0; j < profile.length - 1; j++) {
    const n = j >= 10 && j <= 14 ? 4 : 2;
    for (let k = 0; k < n; k++, row++) {
      const v = T.MathUtils.lerp(profile[j][0], profile[j + 1][0], k / n);
      for (let l = 0; l < count; l++) {
        pos.push(...surface((l * 2 * Math.PI) / count, v).toArray());
        if (!row) continue;
        const a = row * count + l,
          c = row * count + ((l + 1) % count);
        ix.push(a - count, c - count, c, a - count, c, a);
      }
    }
  }
  const cap = pos.length / 3;
  pos.push(0, 1.57, 0.17);
  for (let l = 0; l < count; l++) ix.push(cap - count + l, cap - count + ((l + 1) % count), cap);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  return geo;
}

function carving(a: Acc, f: Frame) {
  for (const sign of [-1, 1]) {
    // Keep the incisions and convex eye on the same curved cheek.
    const point = (angle: number, y: number, depth = 0) => {
      const p = surface(sign * angle, y);
      return f.p(p.x + sign * depth * 0.858, p.y, p.z + depth * 0.514);
    };
    const loop = (r: number, h: number) =>
      Array.from({ length: 18 }, (_, i) => {
        const t = (i * Math.PI) / 9;
        return point(1.09 + r * 0.234 * Math.cos(t), 1.389 + r * (0.039 * Math.sin(t) - 0.004 * Math.cos(t)), h);
      });
    const inside = point(1.09, 1.389, -0.08);
    let prev = loop(1.17, -0.008);
    for (const [r, h] of [
      [1.065, 0.008],
      [0.93, 0.009],
      [0.8, 0.016],
      [0.49, 0.026],
      [0.03, 0.03],
    ]) {
      const next = loop(r, h);
      for (let j = 0; j < 18; j++) {
        const k = (j + 1) % 18;
        a.quad(r < 0.93 ? 'bronze' : 'iron', prev[j], prev[k], next[k], next[j], inside);
      }
      prev = next;
    }
    const center = point(1.09, 1.389, 0.03);
    for (let j = 0; j < 18; j++) a.tri('bronze', prev[j], prev[(j + 1) % 18], center, inside);
    const line = (path: number[][], width: number) => {
      const spline = new T.CatmullRomCurve3(path.map(([u, v]) => new T.Vector3(u * 0.23, v, 0)));
      const pts = spline.getPoints((path.length - 1) * 3).map((p) => {
        const u = p.x / 0.23;
        const v = surface(sign * u, p.y);
        const depth = p.y < 1.1 ? 0.009 : 0.0035;
        return f.p(v.x + sign * Math.sin(u) * depth, v.y, v.z + Math.cos(u) * depth);
      });
      stroke(a, 'iron', pts, width, 0.003, 4);
    };
    line(
      [
        [0.42, 1.379],
        [0.65, 1.368],
        [0.88, 1.34],
        [1.11, 1.331],
        [1.26, 1.317],
        [1.29, 1.25],
        [1.36, 1.205],
        [1.45, 1.212],
        [1.5, 1.283],
        [1.6, 1.303],
        [1.81, 1.286],
        [1.94, 1.241],
        [1.81, 1.185],
      ],
      0.009,
    );
    line(
      [
        [1.24, 1.418],
        [1.44, 1.422],
        [1.69, 1.413],
        [1.84, 1.39],
        [1.79, 1.363],
        [1.5, 1.345],
        [1.16, 1.337],
      ],
      0.008,
    );
    line(
      [
        [0.017, 1.315],
        [0.24, 1.316],
        [0.41, 1.324],
        [0.57, 1.339],
        [0.65, 1.359],
      ],
      0.007,
    );
    line(
      [
        [0.93, 1.084],
        [0.86, 0.99],
        [0.88, 0.89],
        [0.96, 0.8],
        [1.09, 0.69],
        [1.14, 0.62],
      ],
      0.009,
    );
  }
}

export function iseumFind(b: Builder) {
  const x = -11.93,
    z = -17.9,
    yaw = 1.695;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const f = Frame.facade(x, z, c, -s, s, c);
  const ground: number[] = [];
  toWorldXZ(x, z, ground);
  const saved = b.absY;
  // A rigid sculpture resting on a sunk threshold, independent of the
  // terrain slope. Use the green-black mottled palette of the old bronzes.
  b.absY = fastTerrain(ground[0], ground[1]);
  try {
    b.collide(new T.CylinderGeometry(0.24, 0.36, 1.53, 8).translate(x, 0.75, z));
    b.collide(new T.BoxGeometry(1.42, 0.54, 1.0).rotateY(yaw).translate(x, 0.015, z));
    if (b.mode === 'collide') return;
    const a = new Acc();
    b.add(falcon(), 'bronze', new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z), false, true, true);
    carving(a, f);
    withStream(14019, () => {
      box(a, 'block', f, -0.04, -0.082, 0.01, 0.775, 0.31, 0.544, 0.056);
      box(a, 'marble', f, -0.555, 0.302, 0.19, 0.184, 0.116, 0.186, 0.021);
      box(a, 'rubble', f, 0.33, 0.251, -0.171, 0.151, 0.111, 0.192, 0.047);
      box(a, 'block', f, 0.222, 0.253, 0.019, 0.134, 0.072, 0.169, 0.044);
    });
    a.flush(b, false, true);
    const lamp = f.p(-0.555, 0.407, 0.19);
    lucerna(b, lamp.x, lamp.y, lamp.z, yaw + 0.64);
    const mark = f.p(0, 1.11, 0.268);
    markReadable('horusFalcon', mark.x, mark.y, mark.z, b.absY);
  } finally {
    b.absY = saved;
  }
}
