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
  const high = rand() < 0.5 ? -1 : 1,
    rise = 0.71 + rand() * 0.94,
    split = rand() * 0.68 + 0.16;
  const m = rand() < 0.57 ? 'rubble' : 'brick';
  const paths: number[][] = [];
  const knot = (u: number, v: number, ang: number, h: number) => paths.push([u, v, ang, h]);
  for (const sign of [-1, 1]) {
    // Traverse from the mouth of one return to its back corner.
    const run = turn - d + 0.34 + rand() * (2 * d - turn - 0.34);
    const height = sign === high ? rise : 0.46 + rand() * 0.44;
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
  return { w, d, turn, high, rise, m, paths } as const;
}

export function fringeInk(p: WestSite): P2[][] {
  if (p.kind === 'trace') {
    const { paths } = footingLayout(p, rng(p.seed));
    const lines: P2[][] = [];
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
