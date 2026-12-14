// S. Pietro ad Caballum. A single apsed hall under two successive domes,
// following Bertelli Buquicchio (1992) and S. Ilario at nearby Porta Aurea.
// The opening sizes, finish, enclosure and fittings are interpretive.
// Liturgical analogues, not finds from this church: Met 472745, 466129,
// 466152 and 468349. Eastern vault stars after Galla Placidia, Ravenna.
import * as T from 'three';
import type { Builder } from '../builder';
import type { MatName } from '../materials';
import { Acc, Frame, R, box, coppo, masonry, voussoirs, withStream } from '../arch/kit';
import { stroke } from '../arch/workshop';
import { candle, polykandelon } from '../lights';
import { fastTerrain, toWorldXZ } from '../displace';
import { markReadable } from './readables';

const { PI, sin, cos } = Math;
const sides = [-1, 1];
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const west = (x: number, z: number) => Frame.facade(x, z, 0, 1, -1, 0);
const face = (x: number, z: number, side: number) => Frame.facade(x, z, side, 0, 0, side);
const yWall = 5.12;
const wall = 0.78;

// Put the whole arch, including its masonry facing, grille and jambs,
// through one profile. One footing settles farther than the other. The
// crown moves towards it, with a broader sag on the loaded shoulder.
export class SettledBay extends Frame {
  constructor(
    base: Frame,
    private span: number,
    private rise: number,
    private lean: number,
  ) {
    super(base.o, base.x, base.y, base.z);
  }
  override p(u: number, v: number, w: number) {
    const t = u / this.span;
    const h = T.MathUtils.smoothstep(v, 0, this.rise + 0.28);
    const fade = 1 - T.MathUtils.smoothstep(Math.abs(t), 1.06, 1.47);
    const crown = Math.max(0, 1 - t * t);
    const scale = this.span * fade;
    const belly = Math.sin((v * PI) / this.rise) * this.lean;
    const du = scale * (h * this.lean * (0.041 + 0.046 * crown) + 0.034 * belly + 0.009 * cos(3 * v + u));
    const dv = scale * h * (-0.046 * crown + 0.047 * this.lean * t + 0.016 * sin(5 * t + this.lean));
    const dw = scale * (0.029 * cos(v * 1.8 + t) + 0.019 * h * sin(4 * t - this.lean));
    return super.p(u + du, v + dv, w + dw);
  }
}

// A continuous round-backed return, flared into its footing and pinched
// where the brick string passes. A short buried tail meets each wall.
function returnPier(a: Acc, f: Frame, s: number) {
  const corner = s !== 0;
  const section = corner
    ? [
        [5.32, -0.13],
        [5.49, 0.077],
        [5.84, 0.137],
        [5.996, 0.117],
        [6.112, 0.018],
        [6.146, -0.215],
        [6.069, -0.42],
        [5.854, -0.601],
      ]
    : [
        [-0.546, -0.117],
        [-0.438, 0.18],
        [-0.293, 0.335],
        [0.024, 0.389],
        [0.268, 0.324],
        [0.361, 0.251],
        [0.432, 0.091],
        [0.465, -0.112],
      ];
  const levels = corner
    ? [-0.67, 0.06, 0.42, 1.03, 1.76, 2.42, 3.02, 3.71, 4.55, 5.047]
    : [-0.46, 0.077, 0.426, 0.99, 1.74, 2.51, 3.06, 3.82, 4.363];
  const rows = levels.map((y, i) => {
    const flare = 0.13 * Math.exp(-Math.abs(y) / 0.83);
    const phase = 1.4 * i + f.o.z + s;
    return section.map(([u, w], j) => {
      const t = corner ? s * (u + (u - 5.62) * flare) : u * (1 + flare) + 0.059 * sin(phase);
      const depth = w + 0.046 * cos(phase * 0.79 + j * 0.41) + flare * Math.max(0, 2 * w);
      return f.p(t, y + 0.047 * sin(phase + j * 0.82), depth);
    });
  });
  for (let j = 1; j < rows.length; j++) {
    const lo = rows[j - 1],
      hi = rows[j];
    const inside = f.p(5.68 * s, (levels[j] + levels[j - 1]) * 0.5, corner ? -0.48 : -0.174);
    for (let i = 1; i < lo.length; i++) {
      a.quad('rubble', lo[i - 1], lo[i], hi[i], hi[i - 1], inside);
      if (j === rows.length - 1 && i > 1) a.tri('rubble', hi[0], hi[i - 1], hi[i], inside);
    }
  }
}

export function band(a: Acc, m: MatName, f: Frame, y: number, half: number, h: number, depth: number) {
  // Run a single undulating string course with a rolled lip into the wall.
  const rows = Math.max(5, Math.ceil(half * 2.55));
  const section = (j: number) => {
    const u = ((2 * j) / rows - 1) * half;
    const v = y + 0.039 * sin(1.8 * u + y) + 0.012 * cos(4 * u) - 0.043 * (1 - (u * u) / (half * half));
    const d = depth * (1 + 0.11 * cos(u * 6 + y));
    return [
      [-0.14, -h],
      [d * 0.82, -h],
      [d, -h * 0.3],
      [d, h * 0.52],
      [d * 0.9, h],
      [-0.14, h],
    ].map(([w, t]) => f.p(u, v + t, w));
  };
  let prev = section(0);
  for (let j = 1; j <= rows; j++) {
    const next = section(j);
    const inside = f.p(((2 * (j - 0.5)) / rows - 1) * half, y, 0);
    for (let k = 1; k < next.length; k++) a.quad(m, prev[k - 1], prev[k], next[k], next[k - 1], inside);
    if (j === 1 || j === rows) {
      const e = j === 1 ? prev : next;
      for (let k = 2; k < e.length; k++) a.tri(m, e[0], e[k - 1], e[k], inside);
    }
    prev = next;
  }
}

// Both cheeks share the same curved boundary with the reveal. There are no
// black window cards or narrow caps dividing the wall above a curved arch.
export function bay(
  a: Acc,
  f: Frame,
  half: number,
  depth: number,
  r: number,
  sill: number,
  spring: number,
  outer: MatName,
  top = yWall,
) {
  const count = r < 0.5 ? 8 : 18;
  const points = [[-r, spring]];
  for (let j = 1; j < count; j++) {
    const t = (1 - j / count) * PI;
    points.push([r * cos(t), spring + r * sin(t) * (1 - 0.055 * sin(t) ** 2 + 0.012 * cos(3 * t))]);
  }
  points.push([r, spring]);
  const inner = (w: number) => f.p(0, 2, w);
  for (const w of [0, -depth]) {
    const m = w === 0 ? outer : 'plaster';
    const fill = (u: number, v: number, x: number, y: number, h: number, k: number) => {
      // Sample the masonry at metre intervals so that it can bow in the
      // displacement field. Use matching edge counts at adjoining reveals.
      const n = Math.max(1, Math.ceil((x - u) / 1.2));
      const columns = Array.from({ length: n + 1 }, (_, i) =>
        Array.from({ length: 5 }, (_, j) => {
          const t = i / n;
          return f.p(u + t * (x - u), T.MathUtils.lerp(v + t * (y - v), h + t * (k - h), j / 4), w);
        }),
      );
      // Use a local back point at each patch. Far from the central axis,
      // bowing can put the centre on the wrong side of a narrow voussoir
      // and reverse a triangle when seen from inside the nave.
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
          const behind = columns[i][j].clone().addScaledVector(f.z, w === 0 ? -depth : depth);
          a.quad(m, columns[i][j], columns[i + 1][j], columns[i + 1][j + 1], columns[i][j + 1], behind);
        }
    };
    for (const s of sides) {
      const u = s === 1 ? r : -half,
        x = s === 1 ? half : -r;
      if (sill > -0.85) fill(u, -0.85, x, -0.85, sill, sill);
      fill(u, sill, x, sill, spring, spring);
      fill(u, spring, x, spring, top, top);
    }
    if (sill > -0.85) fill(-r, -0.85, r, -0.85, sill, sill);
    for (let j = 0; j < count; j++) {
      const [x, y] = points[j],
        [u, v] = points[j + 1];
      // Narrower intermediate columns at the crown share their vertices.
      fill(x, y, u, v, top, top);
    }
  }
  const edge = (u: number, v: number, x: number, y: number, inside: T.Vector3) => {
    // Round the opening back into its reveal. Profiles meet at the same
    // sampled points on each side of the masonry, even at the spring.
    const round = (t: number, h: number, d: number, wear: number) => {
      const slope = Math.max(0, h - spring);
      const c = Math.hypot(t, slope) || 1;
      const amount = wear * (1 + 0.184 * cos(5 * t + 3 * h));
      return f.p(t - (t / c) * amount, h - (slope / c) * amount, d);
    };
    const inset = Math.min(0.075, r * 0.085);
    const rim = [
      [0, 0],
      [-0.044, inset * 0.79],
      [-0.103, inset],
      [0.1 - depth, inset * 0.74],
      [0.025 - depth, inset * 0.46],
      [-depth, 0],
    ];
    const left = rim.map(([d, j]) => round(u, v, d, j));
    const right = rim.map(([d, j]) => round(x, y, d, j));
    for (let i = 1; i < rim.length; i++) a.quad('block', left[i - 1], right[i - 1], right[i], left[i], inside);
  };
  for (const s of sides)
    for (let j = 0; j < 4; j++)
      edge(
        s * r,
        T.MathUtils.lerp(sill, spring, j / 4),
        s * r,
        T.MathUtils.lerp(sill, spring, (j + 1) / 4),
        f.p(s * half, spring, 0),
      );
  if (sill > -0.85) edge(-r, sill, r, sill, inner(-depth / 2).setY(sill - 1));
  for (let j = 0; j < count; j++) {
    const [x, y] = points[j],
      [u, v] = points[j + 1];
    // The first and last stones stand almost vertically. A point above
    // them can fall inside the opening once the pier bows. Step outward
    // normal to this chord instead, into the actual body of the arch.
    const t = .28 / Math.hypot(u-x,v-y);
    edge(x, y, u, v, f.p((x+u)*.5 - t*(v-y), (y+v)*.5 + t*(u-x), -depth/2));
  }
}

export function cross(a: Acc, f: Frame, u: number, y: number, w: number, size: number, m: MatName) {
  const p = (x: number, v: number, d: number) => f.p(u + x * size, y + v * size, w + d * size);
  // Splayed terminals and bosses like early processional crosses. One outline
  // for both arms. A raised central stone catches the flame.
  const rim = [
    [0.105, 0.105],
    [0.113, 0.49],
    [0.185, 0.74],
    [0.185, 0.82],
    [-0.185, 0.82],
    [-0.185, 0.74],
    [-0.113, 0.49],
  ];
  const path: number[][] = [];
  for (let j = 0; j < 4; j++)
    for (const [x, v] of rim) {
      const t = (j * PI) / 2;
      const h = j === 2 ? v * 1.44 : v;
      path.push([x * cos(t) - h * sin(t), h * cos(t) + x * sin(t)]);
    }
  for (let j = 0; j < path.length; j++) {
    const [x, v] = path[j],
      [r, s] = path[(j + 1) % path.length];
    a.tri(m, p(0, 0, 0.089), p(x, v, 0.055), p(r, s, 0.055), p(0, 0, -0.1));
    a.tri(m, p(0, 0, -0.06), p(x, v, -0.06), p(r, s, -0.06), p(0, 0, 0.1));
    a.quad(m, p(x, v, 0.055), p(r, s, 0.055), p(r, s, -0.06), p(x, v, -0.06), p(0, 0, 0));
  }
  stroke(a, m === 'gilt' ? 'clay' : 'gilt', [p(0, 0, 0.075), p(0, 0, 0.127)], 0.137 * size, 0.105 * size, 8);
}

// Form each lamp and its marble console in the same displacement field as
// the wall. The clay shader can then vary without moving the spout off its wick.
export function consoleLamp(b: Builder, a: Acc, f: Frame, u: number, y: number) {
  box(a, 'marble', f, u, y - 0.11, 0.095, 0.247, 0.113, 0.239, 0.007);
  box(a, 'block', f, u, y - 0.231, 0.047, 0.127, 0.108, 0.14, 0.008);
  const p = (t: number, r: number, h: number) => f.p(u + sin(t) * r, y + h, 0.209 + cos(t) * r * 1.22);
  const profile = [
    [0.059, -0.016],
    [0.083, 0.024],
    [0.062, 0.057],
    [0.019, 0.064],
    [0.012, 0.043],
  ];
  for (let j = 0; j < 12; j++)
    for (let k = 1; k < profile.length; k++) {
      const q = (i: number, v: number) => p((i * PI) / 6, profile[v][0], profile[v][1]);
      a.quad('clay', q(j, k - 1), q(j + 1, k - 1), q(j + 1, k), q(j, k), f.p(u, y + 0.023, 0.209));
    }
  stroke(a, 'clay', [f.p(u, y + 0.029, 0.267), f.p(u, y + 0.05, 0.333)], 0.038, 0.028, 7);
  stroke(a, 'iron', [f.p(u, y + 0.06, 0.321), f.p(u, y + 0.086, 0.326)], 0.006, 0.005, 5);
  b.lamp('oil', f.p(u, y + 0.082, 0.326));
}

function portal(b: Builder, a: Acc, f: Frame) {
  bay(a, f, 3.5, wall, 1.02, -0.85, 2.5, 'rubble');
  voussoirs(a, 'brick', f, 0, 2.5, 1.02, 1.37, -0.09, 0.14, 0, PI, 0.172);
  for (const s of sides) {
    masonry(
      a,
      'block',
      f,
      s * 1.03,
      s,
      0.13,
      Array.from({ length: 6 }, (_, j) => ({ y: j * 0.39, h: 0.39, width: 0.32 + 0.072 * cos(j * 4) })),
    );
    box(a, 'marble', f, s * 1.22, 2.418, 0.095, 0.303, 0.109, 0.264, 0.006);
    masonry(
      a,
      'block',
      f,
      s * 3.42,
      -s,
      0.025,
      Array.from({ length: 9 }, (_, j) => ({ y: j * 0.511 - 0.04, h: 0.511, width: R(0.36, 0.68) })),
    );
    const leaf = Frame.facade(f.o.x + wall, f.o.z + s * 1.02, 0.38, s * 0.925, -0.925, s * 0.38);
    for (let j = 0; j < 5; j++) box(a, 'wood', leaf, 0.09 + j * 0.184, 1.32, -0.034, 0.094, 1.158, 0.048, 0.004);
    for (const h of [0.39, 1.81, 2.22]) {
      box(a, 'iron', leaf, 0.362, h, 0.029, 0.388, 0.038, 0.018);
      for (const u of [0.09, 0.46, 0.69]) stroke(a, 'bronze', [leaf.p(u, h, 0.039), leaf.p(u, h, 0.068)], 0.023, 0.015, 6);
    }
    consoleLamp(b, a, f, s * 1.69, 1.47);
  }
  band(a, 'marble', f, 2.481, 1.49, 0.119, 0.217);
  // The grille above the open doors cuts a little fan of sky when
  // looking back out of the nave, leaving the passage itself unobstructed.
  const ray = (t: number, r: number) => f.p(cos(t) * r, 2.495 + 0.941 * sin(t) * r, -0.111);
  for (const r of [0.358, 0.936]) {
    stroke(
      a,
      'block',
      Array.from({ length: 17 }, (_, j) => ray((j * PI) / 16, r)),
      0.069,
      0.065,
      6,
    );
  }
  for (let j = 1; j <= 7; j++) {
    const t = (j * PI) / 8;
    stroke(a, 'block', [ray(t, 0.342), ray(t, 0.948)], 0.043, 0.059, 6);
  }
  for (const side of sides) {
    const t = side === 1 ? 0 : PI;
    stroke(a, 'block', [ray(t, 0.328), ray(t, 0.98)], 0.092, 0.103, 6);
  }
  band(a, 'brick', f, 4.6, 3.55, 0.1, 0.096);
  band(a, 'block', f, 5.03, 3.59, 0.124, 0.157);
  cross(a, f, 0, 4.24, 0.045, 0.405, 'marble');
}

function vault(a: Acc, x: number, z: number, side: number) {
  // A continuous plaster sail. The foot is rectangular, the next courses
  // draw in to a circle. Above it the two square tiled roofs step upwards.
  const top = side === 1 ? 8.39 : 7.45;
  const n = 24;
  const row = (i: number, j: number) => {
    const t = (j * 2 * PI) / n,
      k = 1 / Math.max(Math.abs(sin(t)), Math.abs(cos(t)));
    if (!i) return V(x + cos(t) * 3.04 * k, 4.91, z + sin(t) * 3.33 * k);
    const ph = ((i - 1) * PI) / 16;
    return V(x + cos(t) * 2.62 * cos(ph), 5.17 + (top - 5.26) * sin(ph), z + sin(t) * 2.62 * cos(ph));
  };
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < n; j++) {
      const p = row(i, j),
        q = row(i, j + 1);
      const inside = V(x, 3, z).lerp(p, 2);
      const r = row(i + 1, j + 1),
        s = row(i + 1, j);
      a.quad(i === 1 ? 'clay' : 'plaster', p, q, r, s, inside);
      // A diminishing field of eight-pointed stars on the eastern sail.
      // Set each in its own patch, tangent to the actual dome.
      if (side === 1 && i >= 1 && i <= 7 && (j + i) % 2 === 0) {
        const u = q.clone().sub(p).normalize();
        const v = s.clone().sub(p).normalize();
        const c = p
          .clone()
          .lerp(r, 0.5)
          .lerp(V(x, 5, z), 0.014);
        const star = (k: number) => {
          const t = (k * PI) / 8,
            rad = k % 2 ? 0.038 : 0.111;
          return c
            .clone()
            .addScaledVector(u, cos(t) * rad)
            .addScaledVector(v, sin(t) * rad);
        };
        for (let k = 0; k < 16; k++) a.tri('gilt', c, star(k), star(k + 1), inside);
      }
    }
  const apex = V(x + 0.111 * side, top + 1.53, z - 0.097);
  for (const s of sides)
    for (const axis of [0, 1]) {
      const f = axis ? Frame.facade(x + s * 2.866, z, 0, -s, s, 0) : face(x, z + s * 2.866, s);
      // Brick shoulders hide the junction between the lower roof and the drum.
      box(a, 'rubble', f, 0, (top + 4.93) / 2, -0.177, 2.916, (top - 4.93) / 2 + 0.034, 0.177, 0.011);
      box(a, 'brick', f, 0, 5.084, 0.28, 3.04, 0.127, 0.476, 0.016);
      if (!axis || s === side) {
        band(a, 'brick', f, top - 0.39, 2.886, 0.081, 0.095);
        band(a, 'block', f, top - 0.134, 2.94, 0.127, 0.174);
        for (let j = -7; j <= 7; j++) {
          const t = j * 0.38 + 0.019 * sin(j * 13 + side);
          box(a, 'brick', f, t, top - 0.271 + 0.034 * sin(1.8 * t + top), 0.084, 0.091, 0.081, 0.092, 0.015, true);
        }
        // A hood over the slit in each high masonry face.
        voussoirs(a, 'brick', f, 0, 6.38, 0.214, 0.37, -0.11, 0.071, 0, PI, 0.151);
        box(a, 'block', f, 0, 5.56, 0.055, 0.384, 0.09, 0.17);
        box(a, 'iron', f, 0, 5.972, 0.009, 0.204, 0.417, 0.04);
        for (const u of [-0.1, 0.095]) stroke(a, 'wood', [f.p(u, 5.593, 0.057), f.p(u, 6.4, 0.058)], 0.021, 0.019, 4);
      }
      const e = (u: number, h: number) =>
        f.p(
          u * 3.124,
          top + h - 0.068 * (1 - u * u) + 0.057 * cos(5 * u) + 0.035 * sin(PI * 3 * u),
          0.258 + 0.035 * sin(PI * 2 * u),
        );
      const above = V(x, top + 7, z),
        below = V(x, top - 1, z);
      for (let j = -9; j < 9; j++) {
        const u = j / 9,
          v = (j + 1) / 9,
          l = e(u, 0),
          r = e(v, 0);
        a.tri('roof', l, r, apex, below);
        a.quad('wood', l, r, e(v, -0.112), e(u, -0.112), below);
        a.quad(
          'wood',
          e(u, -0.112),
          e(v, -0.112),
          f.p(v * 3.124, top - 0.11, -0.24),
          f.p(u * 3.124, top - 0.11, -0.24),
          above,
        );
        coppo(a, 'roof', l, apex.clone().lerp(l, 0.058), f.y, f.x, j === -9 ? 0.114 : 0.078, 0.039, 3);
      }
    }
  if (side === 1) cross(a, west(apex.x, apex.z), 0, apex.y + 0.54, 0, 0.506, 'bronze');
}

function nave(b: Builder, a: Acc, x: number, z: number) {
  portal(b, a, new SettledBay(west(x - 6, z), 1.29, 2.5, -1));
  for (const s of sides) {
    const long = face(x, z + s * 3.5, s);
    for (const v of [-3, 3]) {
      const f = new SettledBay(face(x + v, z + s * 3.5, s), 0.538, 3.555, (s * v) / 3);
      bay(a, f, 3.015, wall, 0.322, 2.52, 3.555, 'rubble');
      voussoirs(a, 'brick', f, 0, 3.555, 0.32, 0.518, -0.096, 0.063, 0, PI, 0.141);
      for (const r of sides) box(a, 'block', f, r * 0.395, 3, 0.03, 0.084, 0.553, 0.107);
      box(a, 'marble', f, 0, 2.507, 0.023, 0.588, 0.105, 0.183);
      // Stone transenna. True gaps in the screen allow a view out.
      for (let j = 0; j < 5; j++)
        for (const r of sides) {
          stroke(
            a,
            'block',
            [f.p(r * 0.323, 2.484 + j * 0.211, -0.462), f.p(-r * 0.323, 2.707 + j * 0.211, -0.459)],
            0.027,
            0.03,
            5,
          );
        }
      const inner = face(x + v, z + s * 2.72, -s);
      band(a, 'marble', inner, 0.846, 3.018, 0.058, 0.051);
      band(a, 'brick', inner, 2.373, 3.002, 0.069, 0.07);
      box(a, 'brick', inner, 0, 0.49, -0.043, 2.99, 0.323, 0.096, 0.008);
    }
    band(a, 'block', long, 0.374, 6.03, 0.16, 0.134);
    band(a, 'brick', long, 4.551, 6.024, 0.112, 0.098);
    band(a, 'block', long, 4.974, 6.065, 0.111, 0.137);
    returnPier(a, long, 0);
    band(a, 'block', long, 4.373, 0.447, 0.102, 0.386);
    // Both wall ends turn the corner. The splayed stone dressings
    // conceal the cut ends of the long strings and the apse return.
    for (const v of sides) {
      returnPier(a, long, v);
    }
    vault(a, x + s * 3, z, s);
  }
  // Transverse arch and the arch of the apse. Contrasting brick and
  // limestone bring the soffit forward against the tall white sails.
  for (const east of [false, true]) {
    const frame = west(x + (east ? 5.22 : -0.282), z);
    const r = east ? 1.864 : 2.152,
      spring = east ? 2.592 : 2.703;
    const f = new SettledBay(frame, r, spring, east ? -0.83 : 0.92);
    bay(a, f, east ? 3.477 : 2.995, east ? wall : 0.564, r, -0.85, spring, 'plaster', 5.31);
    voussoirs(a, 'brick', f, 0, spring, r, r + 0.312, -0.119, 0.089, 0, PI, 0.26);
    for (const s of sides) {
      box(a, 'marble', f, s * (r + 0.267), spring - 0.11, 0.003, 0.402, 0.138, 0.209);
      masonry(
        a,
        'block',
        f,
        s * r,
        s,
        0.059,
        Array.from({ length: 5 }, (_, j) => ({ y: j * 0.503, h: 0.503, width: 0.384 })),
      );
    }
  }
}

// Concentric bands run unbroken up the inside of the round apse and curl
// over the sanctuary in a half dome. A red band skirts the gilded roundel.
function apse(a: Acc, x: number, z: number) {
  const n = 18;
  const ring = (r: number, y: number, i: number) => {
    const t = (i / n - 0.5) * PI;
    const radius = r * (1 + 0.016 * sin(t * 4.0 + y * 0.9) + 0.012 * cos(6 * t - y));
    return V(x - 0.104 + cos(t) * radius, y + 0.034 * sin(t * 3 + 1.2) * Math.min(1, r), z + sin(t) * radius);
  };
  const center = V(x, 2.6, z);
  const skin = (r: number, h: number, R: number, H: number, m: MatName, inner: boolean) => {
    for (let i = 0; i < n; i++) {
      const p = ring(r, h, i),
        q = ring(r, h, i + 1);
      a.quad(m, p, q, ring(R, H, i + 1), ring(R, H, i), inner ? center.clone().lerp(p, 2) : center);
    }
  };
  // Cast the string courses into the same surface as the apse so the
  // brickwork stays visible all the way round the bowed outer wall.
  skin(2.57, -1.2, 2.58, 0.337, 'rubble', false);
  skin(2.58, 0.337, 2.655, 0.463, 'block', false);
  skin(2.655, 0.463, 2.537, 0.553, 'block', false);
  skin(2.537, 0.553, 2.569, 2.757, 'rubble', false);
  skin(2.569, 2.757, 2.606, 2.94, 'brick', false);
  skin(2.606, 2.94, 2.564, 3.45, 'rubble', false);
  skin(2.564, 3.45, 2.63, 3.73, 'brick', false);
  skin(2.63, 3.73, 2.855, 3.835, 'block', false);
  skin(2.855, 3.835, 0, 5.005, 'roof', false);
  for (let i = 0; i <= n; i++) {
    const t = (i / n - 0.5) * PI;
    coppo(
      a,
      'roof',
      ring(2.849, 3.839, i),
      ring(0.09, 4.98, i),
      V(0, 1, 0),
      V(-sin(t), 0, cos(t)),
      0.103,
      0.042,
      4,
    );
  }
  skin(1.95, -0.55, 1.95, 1.237, 'brick', true);
  skin(1.95, 1.237, 1.894, 1.302, 'marble', true);
  skin(1.894, 1.302, 1.924, 1.399, 'marble', true);
  skin(1.924, 1.399, 1.95, 2.568, 'plaster', true);
  skin(1.95, 2.568, 1.93, 2.65, 'clay', true);
  for (let j = 0; j < 9; j++) {
    const t = (j * PI) / 18,
      u = ((j + 1) * PI) / 18;
    skin(1.93 * cos(t), 2.65 + 1.777 * sin(t), 1.93 * cos(u), 2.65 + 1.777 * sin(u), j === 0 ? 'gilt' : 'plaster', true);
  }
  // A hanging, openwork cross, with a circular nimbus and pendant drops.
  const f = west(x + 0.834, z);
  const arc = (r: number) =>
    Array.from({ length: 33 }, (_, i) => f.p(r * cos((i * PI) / 16), 2.797 + r * sin((i * PI) / 16), -0.025));
  stroke(a, 'bronze', arc(0.79), 0.047, 0.047, 6);
  stroke(a, 'gilt', arc(0.769), 0.026, 0.026, 5);
  stroke(a, 'bronze', [f.p(0, 3.529, 0), f.p(0, 4.417, 0)], 0.016, 0.016, 5);
  cross(a, f, 0, 2.797, 0.011, 0.97, 'gilt');
  for (const s of sides) {
    const u = s * 0.68;
    stroke(a, 'gilt', [f.p(u, 2.698, 0.046), f.p(u, 2.18, 0.046)], 0.009, 0.008, 4);
    stroke(a, 'clay', [f.p(u, 2.218, 0.046), f.p(u, 2.108, 0.046)], 0.071, 0.014, 7);
  }
}

function furnishing(b: Builder, a: Acc, x: number, z: number) {
  // Low chancel screens leave an open central passage.
  const screen = west(x + 3.025, z);
  for (const s of sides) {
    const u = s * 1.84;
    box(a, 'marble', screen, u, 0.712, 0, 0.866, 0.472, 0.138, 0.011);
    box(a, 'block', screen, u, 1.19, 0, 0.94, 0.077, 0.177, 0.016);
    for (const post of [1.025, 2.613]) {
      box(a, 'block', screen, s * post, 0.819, 0, 0.133, 0.707, 0.187);
      box(a, 'marble', screen, s * post, 1.517, 0, 0.176, 0.087, 0.218);
      candle(b, x + 3.025, 1.604, z + s * post, R(0.196, 0.361), false, post < 2);
    }
    const loop = Array.from({ length: 25 }, (_, j) =>
      screen.p(u + 0.392 * cos((j * PI) / 12), 0.759 + 0.354 * sin((j * PI) / 12), 0.144),
    );
    stroke(a, 'block', loop, 0.046, 0.046, 6);
    cross(a, screen, u, 0.791, 0.153, 0.291, 'marble');
    for (const t of sides) {
      const v = u + 0.536 * t;
      stroke(
        a,
        'marble',
        [
          screen.p(v, 0.43, 0.14),
          screen.p(v - 0.082 * t, 0.61, 0.153),
          screen.p(v + 0.045 * t, 0.831, 0.15),
          screen.p(v - 0.03 * t, 1.069, 0.136),
        ],
        0.049,
        0.024,
        5,
      );
    }
  }
  // Reused marble base, tablet, linen folded over the mensa and a pair
  // of rippling textile ends. Cup and paten after late antique forms.
  const cx = x + 4.91,
    f = west(cx, z);
  box(a, 'marble', f, 0, 0.568, 0, 0.66, 0.212, 0.389);
  box(a, 'block', f, 0, 1.026, 0, 0.554, 0.344, 0.317);
  box(a, 'marble', f, 0, 1.384, 0, 0.726, 0.104, 0.441);
  box(a, 'marble', f, 0, 1.511, 0, 0.842, 0.073, 0.427);
  cross(a, f, 0.018, 1.034, 0.334, 0.255, 'gilt');
  const cloth = (u: number, t: number, s: number) => {
    const fold = sin(u * 16 + 1.36 * t + s) * 0.028 + 0.022 * sin(u * 9 - t);
    return f.p(
      u + 0.011 * sin(13 * u + t),
      1.599 - (0.173 + 0.073 * cos(5 * u) + 0.023 * cos(19 * u)) * t,
      s * (0.512 + fold * t),
    );
  };
  for (let j = 0; j < 32; j++) {
    const u = (j - 16) * 0.056,
      v = u + 0.056;
    a.quad('bone', cloth(u, 0, -1), cloth(v, 0, -1), cloth(v, 0, 1), cloth(u, 0, 1), f.p(0, 1, 0));
    for (const s of sides) {
      const inside = f.p(0, 1.5, 0);
      for (const [h, k] of [
        [0, 0.71],
        [0.71, 0.831],
        [0.831, 1],
      ]) {
        a.quad(h === 0.71 ? 'gilt' : 'bone', cloth(u, h, s), cloth(v, h, s), cloth(v, k, s), cloth(u, k, s), inside);
      }
    }
  }
  const vessel = (u: number, w: number, profile: number[][]) => {
    const g = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      18,
    );
    b.geo('gilt', g, cx - w, 1.596, z + u, 0, false, 0, 0, true);
  };
  vessel(-0.18, -0.04, [
    [0, 0],
    [0.107, 0.001],
    [0.114, 0.017],
    [0.055, 0.04],
    [0.027, 0.077],
    [0.048, 0.104],
    [0.026, 0.124],
    [0.028, 0.154],
    [0.104, 0.192],
    [0.136, 0.252],
    [0.147, 0.318],
    [0.142, 0.329],
    [0.13, 0.312],
    [0.102, 0.232],
    [0.071, 0.206],
    [0, 0.19],
  ]);
  vessel(0.206, 0.049, [
    [0, 0],
    [0.103, 0.003],
    [0.191, 0.042],
    [0.197, 0.05],
    [0.17, 0.049],
    [0.107, 0.022],
    [0, 0.018],
  ]);
  for (const s of sides) candle(b, cx + 0.153, 1.6, z + s * 0.634, s === 1 ? 0.409 : 0.328);
  polykandelon(b, x + 1.985, 3.312, z, 8.34, 8);
  // Lamps on stone consoles, below the windows along the nave.
  for (const s of sides) {
    const f = face(x - 2.234, z + s * 2.72, -s);
    consoleLamp(b, a, f, 0, 1.373);
  }
  markReadable('petrusCaballi', cx - 0.431, 1.137, z, b.absY);
}

function foundation(b: Builder, x: number, z: number) {
  // A single level nave, then two shallow steps into the sanctuary. The
  // terrace drops away below the north side of the apse. Continue the
  // footing down to undisturbed ground instead of warping the graded floor.
  const extent = (left: number, right: number, h: number, half: number) => {
    b.add(
      new T.BoxGeometry(right - left, h + 0.62, half * 2).translate((left + right) / 2, (h - 0.62) / 2, z),
      'slab',
      undefined,
      true,
      true,
      true,
    );
  };
  extent(x - 6.146, x - 5.493, 0.13, 1.174);
  extent(x - 5.493, x + 3.051, 0.13, 2.796);
  extent(x + 3.046, x + 3.568, 0.321, 2.796);
  extent(x + 3.563, x + 5.87, 0.517, 2.796);
  // Continue from the straight floor with just the eastern half of the apse.
  b.add(new T.CylinderGeometry(2.195, 2.196, 1.15, 12, 1, false, 0, Math.PI).translate(x + 5.87, -0.058, z), 'slab', undefined, true, true, true);
  const solid = (cx: number, cz: number, w: number, d: number, h = 4.8, angle = 0) => {
    b.collide(new T.BoxGeometry(w, h + 0.37, d).rotateY(angle).translate(cx, (h - 0.37) / 2, cz));
  };
  for (const s of sides) {
    solid(x, z + s * 3.108, 12, 0.802);
    solid(x - 5.65, z + s * 2.234, 0.862, 2.455);
    solid(x - 5.036, z + s * 1.453, 0.108, 0.992, 2.465, s * 0.391);
    solid(x + 5.614, z + s * 2.451, 0.831, 1.217);
    solid(x, z + s * 2.49, 0.564, 0.772);
    solid(x + 3.025, z + s * 1.89, 0.314, 1.742, 1.27);
  }
  for (let i = 0; i < 10; i++) {
    const t = ((i + 0.5) / 10 - 0.5) * PI;
    solid(x + 6 + 2.24 * cos(t), z + 2.24 * sin(t), 0.676, 0.76, 3.568, -t);
  }
  solid(x + 4.91, z, 0.955, 1.682, 1.596);
}

function paving(b: Builder, x: number, z: number) {
  const a = new Acc();
  // Little pieces of cut stone laid flush into a darker repaved nave.
  const f = west(x - 2.617, z);
  for (const s of sides) {
    const edge = (u: number, v: number) => f.p(s * (u + 0.039 * sin(2.02 * v + s) + 0.017 * cos(5 * v)), 0.135, v);
    for (let i = 0; i < 19; i++) {
      const t = i * 0.466 - 5.48;
      a.quad(
        i % 2 ? 'brick' : 'marble',
        edge(1.345, t),
        edge(1.468, t),
        edge(1.468, t + 0.46),
        edge(1.345, t + 0.46),
        f.p(0, -1, 0),
      );
      a.quad('block', edge(1.469, t), edge(1.519, t), edge(1.519, t + 0.46), edge(1.469, t + 0.46), f.p(0, -1, 0));
    }
  }
  const p = (r: number, i: number) => f.p(r * cos((i * PI) / 16), 0.137, r * sin((i * PI) / 16));
  const below = f.p(0, -1, 0);
  for (let i = 0; i < 32; i++) {
    for (const [r, t, m] of [
      [0.884, 1.108, i % 2 ? 'clay' : 'marble'],
      [1.116, 1.172, 'block'],
      [0.778, 0.821, 'marble'],
    ] as const)
      a.quad(m, p(r, i), p(t, i), p(t, i + 0.989), p(r, i + 0.989), below);
    if (i % 4 !== 0) continue;
    a.tri('marble', p(0, 0), p(0.286, i - 2), p(0.755, i), below);
    a.tri('brick', p(0, 0), p(0.286, i + 2), p(0.755, i), below);
  }
  a.flush(b, false, true);
}

function burialGround(b: Builder, x: number, z: number) {
  const a = new Acc();
  for (const s of sides) {
    // East-west graves, sunk through the local grade. Keep the strip
    // alongside the church clear so the apse can be circled on foot.
    for (let j = 0; j < 4; j++) {
      const cx = x - 4.255 + j * 2.316 + R(-0.092, 0.192),
        cz = z + s * (5.245 + R(-0.149, 0.13));
      const t = R(-0.086, 0.092),
        f = Frame.facade(cx, cz, cos(t), sin(t), -sin(t), cos(t));
      if (s === -1 && j === 3) {
        box(a, 'marble', f, 0, 0.256, 0, 1.048, 0.414, 0.468, 0.022);
        box(a, 'marble', f, 0.048, 0.722, 0.014, 1.137, 0.102, 0.491, 0.016);
        cross(a, f, 0, 0.331, 0.479, 0.212, 'block');
        b.collide(new T.BoxGeometry(2.193, 1.034, 0.944).rotateY(-t).translate(cx, 0.268, cz));
      } else if ((j % 2 === 0) === (s === 1)) {
        box(a, 'block', f, 0.013, -0.012, 0.013, 1.004, 0.141, 0.407, 0.044);
        box(a, 'marble', f, 0.731, 0.12, 0, 0.154, 0.173, 0.221, 0.019);
      } else {
        const hill = (i: number, k: number) => {
          const u = i / 3,
            v = k / 2;
          return f.p(0.986 * u, R(0.207, 0.259) * (1 - u * u) * (1 - v * v) - 0.055, 0.519 * v * (1 - 0.262 * u * u));
        };
        const patch = Array.from({ length: 7 }, (_, i) => Array.from({ length: 5 }, (_, j) => hill(i - 3, j - 2)));
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 4; j++)
            a.quad('soil', patch[i][j], patch[i + 1][j], patch[i + 1][j + 1], patch[i][j + 1], f.p(0, -1, 0));
      }
    }
    // A low remnant at the entrance, curving back at the outer end.
    const p = (j: number, w: number, h: number) => {
      const t = j / 10;
      return V(x - 7.59 + 1.022 * t ** 4 + w, 0.082 * sin(2 * j) * Math.max(0, h) + h, z + s * (1.874 + 6 * t));
    };
    const rows = Array.from({ length: 11 }, (_, j) => {
      const h = 0.664 - 0.452 * (j / 10) ** 3 + 0.054 * cos(j),
        w = 0.257 + 0.032 * sin(4 * j);
      return [
        p(j, -w, -0.358),
        p(j, -w, h - 0.14),
        p(j, -w + 0.09, h),
        p(j, w - 0.072, h + 0.029),
        p(j, w, h - 0.096),
        p(j, w, -0.358),
      ];
    });
    for (let j = 0; j < 10; j++) {
      const inside = p(j + 0.5, 0, 0.151);
      for (let i = 0; i < 5; i++)
        a.quad(i === 2 ? 'block' : 'rubble', rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1], inside);
      if (j === 0 || j === 9) {
        const end = rows[j === 0 ? 0 : 10];
        for (let k = 2; k < 6; k++) a.tri('rubble', end[0], end[k - 1], end[k], inside);
      }
      b.collide(new T.BoxGeometry(0.503, 0.755, 0.698).rotateY(s * 0.664 * (j / 10) ** 3).translate(...inside.toArray()));
    }
  }
  a.flush(b);
}

export function petrusCaballi(b: Builder, church: { x: number; z: number }) {
  const { x, z } = church;
  const pos = toWorldXZ(x, z, [0, 0]),
    saved = b.absY;
  withStream(242615, () => {
    b.absY = fastTerrain(pos[0], pos[1]);
    try {
      foundation(b, x, z);
      if (b.mode !== 'collide') {
        const a = new Acc();
        nave(b, a, x, z);
        apse(a, x + 6, z);
        furnishing(b, a, x, z);
        a.flush(b);
        paving(b, x, z);
      }
    } finally {
      b.absY = saved;
    }
    withStream(32506, () => burialGround(b, x, z));
  });
}
