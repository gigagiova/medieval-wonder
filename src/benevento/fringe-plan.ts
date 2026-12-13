import { courtPlan, courtLines } from './triggio';
import { attrition } from './fringe-wear';
import { rng } from '../builder';
import type { P2 } from './geo';
import type { WestSite } from './west-plan';

// The two maps read the same openings, dividing walls and broken returns
// as the streamed meshes. Each call owns its random stream.
export function houseLayout(p: WestSite) {
  const r = rng(p.seed),
    R = (lo: number, hi: number) => lo + r() * (hi - lo);
  const mirror = r() < 0.5 ? -1 : 1;
  const W = p.w - 2.76,
    D = p.d - 2.76;

  const roll = r(),
    roof = p.inhabited ?? roll < 0.46,
    bay = R(3.92, 5.28),
    deep = R(3.5, 4.65);
  const eave = R(2.3, 2.65),
    pitch = R(0.265, 0.37);
  const H = roof ? eave + deep * pitch + R(0.26, 0.76) : R(3.18, 5.15);
  const corner = R(0.71, 0.96),
    phase = R(0, 6.28);
  const m = r() < 0.67 ? 'brick' : 'rubble';
  const rear = R(1.72, 3.51),
    high = R(0.97, 3.8);
  const front = r() < 0.48,
    side = r() < 0.67;
  const end = front ? D : R(deep + 0.62, D - 0.35);
  const opposite = side ? D : D * R(0.42, 0.8);
  const lip = R(1.85, Math.min(3.8, bay - 0.85)),
    tail = R(2.1, W * 0.39);
  const throat = R(0.33, 0.47),
    eye = bay * R(0.48, 0.58);
  const plaster = roof || r() < 0.52;
  const hollow = R(0.31, 0.85),
    opening = r() < 0.84;
  const second = r() < 0.38 && W - bay > 6.35;
  const stub = R(0.69, 1.42);
  return {
    r,
    R,
    mirror,
    W,
    D,
    roof,
    bay,
    deep,
    eave,
    pitch,
    H,
    corner,
    phase,
    m,
    rear,
    high,
    front,
    side,
    end,
    opposite,
    lip,
    tail,
    throat,
    eye,
    plaster,
    hollow,
    opening,
    second,
    stub,
  } as const;
}

export function footingLayout(p: WestSite, rand: () => number, coll = false, mid = false) {
  const w = p.w / 2 - 1.17,
    d = p.d / 2 - 1.12,
    turn = 0.72 + rand() * 0.35;
  const wear = p.fringe ? attrition(p.x, p.z) : 0;
  const salvage = rng(p.seed ^ 0xa3e8);
  const loss = wear * (0.24 + 0.76 * salvage());
  const high = rand() < 0.5 ? -1 : 1,
    rise = p.kind === 'villa'
      ? (2.66 + rand() * 0.84) * (1 - 0.45 * loss)
      : (0.71 + rand() * 0.94) * (1 - 0.62 * loss),
    split = rand() * 0.68 + 0.16;
  const m = rand() < 0.57 ? 'rubble' : 'brick';
  if (p.kind === 'villa') {
    // Working court, open on the road side. Preserve the doorway in
    // the back range and stagger the surviving ends of the two wings.
    const runs: number[][][] = [];
    for (const sign of [-1, 1]) {
      const h = sign === high ? rise : rise * 0.62;
      const x = sign * w,
        wing = x - sign * (3.8 + salvage() * 0.72);
      const front = d - 0.4 - salvage() * 3;
      const theta = (sign * Math.PI) / 2;
      const shell = [
        [sign * 1.2, -d, 0, -0.17],
        [sign * 3.7, -d + 0.09, 0, h * 0.63],
        [sign * 6.4, -d + 0.05, 0, h * 0.45],
        [sign * (w - turn), -d, 0, h],
      ];
      const n = coll ? 1 : mid ? 3 : 5;
      for (let j = 1; j <= n; j++) {
        const a = (theta * j) / n;
        shell.push([
          sign * (w - turn) + turn * Math.sin(a),
          -d + turn * (1 - Math.cos(a)),
          a,
          h * (1 - (0.11 * j) / n),
        ]);
      }
      shell.push([x, -1, theta, h * 0.32], [x - sign * 0.1, front, theta, -0.16]);
      if (sign < 0) shell.reverse();
      const rear = [
        [sign * 1.7, 4.1 - d, 0, -0.13],
        [sign * 4.7, 4.2 - d, 0, h * 0.69],
        [x - sign * 0.76, 4.1 - d, 0, -0.08],
      ];
      const rib = [
        [wing + sign * 0.8, 1.2, 0, -0.16],
        [x - sign * 1.65, 1.35, 0, h * 0.57],
        [x - sign * 0.78, 1.4, 0, -0.17],
      ];
      runs.push(
        shell,
        sign < 0 ? rear.reverse() : rear,
        [
          [wing, 5 - d, Math.PI / 2, -0.16],
          [wing + 0.08, 0.7, Math.PI / 2, h * 0.82],
          [wing, front, Math.PI / 2, -0.1],
        ],
        sign < 0 ? rib.reverse() : rib,
      );
    }
    return { w, d, turn, high, rise, m, runs } as const;
  }
  const paths: number[][] = [];
  const knot = (u: number, v: number, ang: number, h: number) => paths.push([u, v, ang, h]);
  for (const sign of [-1, 1]) {
    // Traverse from the mouth of one return to its back corner.
    const run = turn - d + 0.34 + rand() * (2 * d - turn - 0.34);
    const height = sign === high ? rise : (0.46 + rand() * 0.44) * (1 - 0.72 * loss);
    if (sign > 0) {
      knot((split * 2 - 1) * (w - turn), -d, 0, -0.17);
      knot(w - turn, -d, 0, height);
    }
    const corner = (t: number) => {
      const theta = (sign * t * Math.PI) / 2;
      knot(
        sign * (w - turn) + turn * Math.sin(theta),
        -d + turn - turn * Math.cos(theta),
        theta,
        height * (1 - 0.08 * t),
      );
    };
    if (sign < 0) {
      knot(-w + 0.11, run, -Math.PI / 2, -0.13);
      knot(-w, (run + turn - d) * 0.5, -Math.PI / 2, height * 0.48);
    }
    const n = coll ? 2 : mid ? 3 : 6;
    for (let j = sign > 0 ? 1 : 0; j <= n; j++) corner(sign < 0 ? 1 - j / n : j / n);
    if (sign > 0) {
      knot(w, (run + turn - d) * 0.5, Math.PI / 2, height * 0.41);
      knot(w - 0.09, run, Math.PI / 2, -0.12);
    }
  }
  const runs = [paths];
  // A surviving L or a pair of isolated corners. End the sections
  // below grade and omit the buried span between them.
  if (p.fringe) {
    const gap = paths.findIndex((q, i) => i > 0 && q[3] < 0);
    if (salvage() < loss * 0.83) {
      if (high < 0) paths.splice(gap + 1);
      else paths.splice(0, gap);
    } else if (salvage() < 0.3 + 0.6 * loss) {
      const u = paths[gap][0],
        bite = 0.31 + loss * 0.32;
      const left = u + (-w + turn - u) * bite,
        right = u + (w - turn - u) * bite;
      const other = paths.splice(gap + 1);
      paths[gap][0] = left;
      runs.push([[right, -d, 0, -0.17], ...other]);
    }
  }
  // In the longer workshops a partition turns back along the lost
  // frontage. Taper both ends below grade. Leave at least a doorway
  // between the front return and the shell, even at the narrowest lot.
  if (p.kind === 'range') {
    const hand = rand() < 0.5 ? 1 : -1;
    const x0 = (rand() - 0.5) * 1.35;
    const lip = d - 0.32 - rand() * 0.46;
    const h = (0.52 + rand() * 0.66) * (1 - 0.61 * loss);
    const radius = 0.81 + rand() * 0.24;
    const wall = [
      [x0, -d + 0.83, Math.PI / 2, -0.17],
      [x0 - 0.09, -d * 0.48, Math.PI / 2, h * 0.76],
      [x0 + 0.06, d * 0.19, Math.PI / 2, h * 0.38],
      [x0, lip - radius, Math.PI / 2, h],
    ];
    const n = coll ? 2 : mid ? 3 : 6;
    for (let i = 1; i <= n; i++) {
      const a = ((i / n) * Math.PI) / 2;
      wall.push([
        x0 + hand * radius * (1 - Math.cos(a)),
        lip - radius + radius * Math.sin(a),
        Math.PI / 2 - hand * a,
        h * (1 - (0.21 * i) / n),
      ]);
    }
    wall.push([hand * (w - 2.1), lip - 0.08, hand > 0 ? 0 : Math.PI, -0.19]);
    if (salvage() < 0.22 + loss * 0.55) {
      wall.splice(3, wall.length - 3, [x0, lip - 0.55, Math.PI / 2, -0.16]);
    }
    runs.push(wall);
    if (w > 7.15 && rand() < 0.66) {
      const x = x0 - hand * (3.36 + 0.41 * rand());
      runs.push([
        [x, -d + 0.87, Math.PI / 2, -0.2],
        [x + 0.09, -d * 0.45, Math.PI / 2, 0.61],
        [x, 0.38 * d, Math.PI / 2, -0.15],
      ]);
    }
  }
  return { w, d, turn, high, rise, m, runs } as const;
}

export function fringeInk(p: WestSite): P2[][] {
  if (p.lots) {
    const row = courtPlan(p.w, p.d, p.lots, p.seed, false);
    return row.flatMap((_, i) => courtLines(row, i));
  }
  if (p.kind === 'trace' || p.kind === 'range' || p.kind === 'villa') {
    const { runs } = footingLayout(p, rng(p.seed));
    const lines: P2[][] = [];
    for (const paths of runs)
      for (let j = 1; j < paths.length; j++) {
        const [x, z, , h] = paths[j - 1],
          [u, v, , y] = paths[j];
        if (h <= 0 && y <= 0) continue;
        const at = (f: number): P2 => [x + (u - x) * f, z + (v - z) * f];
        lines.push([at(h < 0 ? h / (h - y) : 0), at(y < 0 ? h / (h - y) : 1)]);
      }
    return lines;
  }
  const { W, D, mirror, front, side, lip, end, opposite, bay, deep, stub, second, tail } = houseLayout(p);
  const at = (u: number, v: number): P2 => [mirror * (u - W / 2), v - D / 2];
  const lines = [
    [at(0, end), at(0, 0)],
    [at(0, 0), at(W, 0)],
    [at(W, 0), at(W, opposite)],
    [at(bay, 0), at(bay, deep + stub)],
  ];
  if (front) lines.push([at(0, D), at(lip, D)]);
  if (side) lines.push([at(W, D), at(W - tail, D)]);
  if (second) lines.push([at(W, opposite * 0.54), at(W - (W - bay) * 0.54, opposite * 0.54)]);
  return lines;
}
