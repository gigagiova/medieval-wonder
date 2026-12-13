import { stroke } from '../arch/workshop';
import { Acc, Frame } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import { repairedBay } from './west-house';
import { courtPlan, inset } from './triggio';
import type { WestSite } from './west-plan';

// Underlying survey lines are straight, surviving masonry is not. A single
// section runs the length of each partition. Render the party wall only
// once, even where the two adjoining households have different fates.
export function courtRow(b: Builder, p: WestSite) {
  const a = new Acc(),
    mid = DETAIL.mid,
    coll = b.mode === 'collide';
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry),
    D = p.d - 2 * inset;
  const f = Frame.facade(p.x - (s * D) / 2, p.z - (c * D) / 2, c, -s, s, c);
  const lots = courtPlan(p.w, p.d, p.lots!, p.seed, !!p.inhabited, p.repairs);
  const end = p.w / 2 - inset,
    turn = (p.seed % 253) * 0.17,
    pi = Math.PI;
  const eave = 2.36 + (p.seed % 8) * 0.052,
    pitch = 0.302;
  const peak = eave + (lots.find((l) => l.home)?.roomDepth ?? 0) * pitch + 0.36;
  p.ivy = [];
  const stone: MatName = p.seed % 3 === 0 ? 'rubble' : 'brick';

  // Worn stone plinth, surviving facing and a rounded broken core. The
  // lost part is a smooth scoop with crumbled shoulders, never saw teeth.
  function wall(
    x: number,
    z: number,
    X: number,
    Z: number,
    h0: number,
    h1: number,
    loss: number,
    mat: MatName,
    cap0 = false,
    cap1 = false,
    plaster = false,
  ) {
    const len = Math.hypot(X - x, Z - z),
      dx = (X - x) / len,
      dz = (Z - z) / len;
    // Cut an actual splayed opening in the thick rear wall of a reused
    // room. Keep the sill, reveals and lintel on the same cross-sections.
    const window = plaster && !coll && !mid;
    const n = coll ? 1 : Math.max(window ? 8 : mid ? 2 : 4, Math.ceil(len / (mid ? 4 : 0.83)));
    const tAt = (i: number) =>
      !window
        ? i / n
        : i <= 3
          ? (i * 0.55) / len
          : i <= 5
            ? (1.65 + (i - 3) * 0.44) / len
            : (2.53 + ((i - 5) * (len - 2.53)) / (n - 5)) / len;
    const phi = turn + x * 1.16 + z * 0.76;
    const section = (i: number) => {
      const t = tAt(i),
        m = t * t * (3 - 2 * t),
        u = phi + t * len,
        midspan = Math.sin(pi * t);
      const height = h0 + (h1 - h0) * m;
      // Keep long courses intact on some runs. Offset the breaches
      // on others so the roofline never repeats at each party wall.
      const g = t + 0.16 * Math.sin(2 * phi) * midspan;
      const hollow = Math.sin(pi * g) ** 2;
      const sag = height * loss * hollow * (0.6 + 0.31 * Math.sin(phi) + 0.08 * Math.cos(u));
      const top = Math.max(0.25, height - sag + (coll ? 0 : 0.085 * Math.sin(u * 2.1) + 0.052 * Math.sin(4.3 * u)));
      const lean = coll ? 0 : 0.072 * midspan * Math.sin(u * 0.82);
      const w = coll ? 0.3 : 0.306 + 0.028 * Math.sin(3.1 * u);
      const tip = i === 0 && cap0 ? 1 : i === n && cap1 ? -1 : 0;
      const point = (y: number, r: number, back = 0) =>
        f.p(
          x + t * (X - x) + dz * (r + lean) + tip * dx * back,
          y,
          z + t * (Z - z) - dx * (r + lean) + tip * dz * back,
        );
      const base = Math.min((top - 0.106) * 0.77, 0.37 + 0.08 * Math.sin(u));
      const row = (y: number, width: number, back = 0) => [point(y, -width, back), point(y, width, back)];
      const rows =
        mid || coll
          ? [row(-0.52, w + 0.03), row(top, w, 0.07)]
          : [row(-0.49, w + 0.06), row(base, w + 0.04), row(top - 0.106, w, 0.047), row(top, w - 0.092, 0.157)];
      if (window) {
        const flare = i === 3 ? -0.072 : i === 5 ? 0.072 : 0;
        const sill = 1.21 + 0.024 * Math.cos(u),
          lintel = 2.08 + (i === 4 ? 0.11 : 0);
        for (const [j, y] of [sill, lintel].entries()) {
          const inner = point(y, -w),
            outer = point(y + 0.018, w);
          inner.x += flare * c;
          inner.z -= flare * s;
          rows.splice(2 + j, 0, [inner, outer]);
        }
      }
      return { rows, inside: point(top * 0.48, 0) };
    };
    let prev = section(0);
    const cap = (q: typeof prev, inside: typeof prev.inside) => {
      for (let j = 1; j < q.rows.length; j++)
        a.quad(mat, q.rows[j - 1][0], q.rows[j - 1][1], q.rows[j][1], q.rows[j][0], inside);
    };
    for (let i = 1; i <= n; i++) {
      const q = section(i),
        inside = prev.inside.clone().lerp(q.inside, 0.5),
        last = q.rows.length - 1;
      for (let k = 0; k < 2; k++)
        for (let j = 1; j <= last; j++) {
          if (window && j === 3 && (i === 4 || i === 5)) continue;
          const finish =
            last === 1 ? mat : j === 1 ? 'bigstone' : j === last ? 'rubble' : plaster && k === 0 ? 'plaster' : mat;
          a.quad(finish, prev.rows[j - 1][k], prev.rows[j][k], q.rows[j][k], q.rows[j - 1][k], inside);
        }
      if (window && (i === 4 || i === 5)) {
        for (const j of [2, 3]) {
          const [a0, a1] = prev.rows[j],
            [b0, b1] = q.rows[j];
          a.quad('brick', a0, a1, b1, b0, prev.rows[j === 2 ? 1 : 4][0]);
        }
        const edge = i === 4 ? prev : q;
        const [low, high] = edge.rows.slice(2, 4);
        const inWall = edge.inside.clone().multiplyScalar(2).sub(inside);
        a.quad('brick', low[0], low[1], high[1], high[0], inWall);
      }
      a.quad('rubble', prev.rows[last][0], prev.rows[last][1], q.rows[last][1], q.rows[last][0], inside);
      if (i === 1 && (cap0 || !coll)) cap(prev, q.inside);
      if (i === n && (cap1 || !coll)) cap(q, prev.inside);
      prev = q;
    }
    if (window) {
      for (let i = 0; i < 3; i++) {
        const u = x + 1.67 + i * 0.108,
          v = 0.31 + i * 0.099;
        stroke(
          a,
          'wood',
          [f.p(u, 1.26, v), f.p(u + 0.012, 1.69, v - 0.02), f.p(u, 2.06 + 0.022 * Math.sin(i + phi), v)],
          0.082,
          0.077,
          5,
        );
      }
      for (const y of [1.41, 1.93])
        stroke(a, 'wood', [f.p(x + 1.63, y, 0.35), f.p(x + 1.91, y + 0.01, 0.61)], 0.04, 0.036);
    }
  }
  // Partly standing brick doorway. A curved soffit and the ragged shoulder
  // are one through-thickness shell with no decorative rim or infill plane.
  function passage(x: number, r: number, h: number) {
    const n = mid ? 5 : 12;
    const section = (i: number) => {
      const t = (i * pi) / n,
        u = x - (r + 0.103) * Math.cos(t),
        rise = Math.sin(t);
      const low = 2.04 + rise * 0.69 * r;
      const high = h - 0.15 + 0.06 * Math.sin(turn + t * 4) - 0.075 * rise;
      const at = (y: number, side: number) => f.p(u, y, D + side * 0.294);
      return [at(low, -1), at(low, 1), at(high, 1), at(high, -1)];
    };
    let prev = section(0);
    for (let i = 1; i <= n; i++) {
      const row = section(i),
        inside = prev[0].clone().lerp(row[2], 0.5);
      for (let j = 0; j < 4; j++)
        a.quad(j === 2 ? 'rubble' : 'brick', prev[j], prev[(j + 1) % 4], row[(j + 1) % 4], row[j], inside);
      prev = row;
    }
  }
  const front = lots.map(({ key, home, breached }) =>
    breached ? 0.46 : home ? 1.91 : key % 5 === 0 ? 0.71 : 1.48 + (key % 12) * 0.195,
  );
  const backs = lots.map(({ key, home, robbed }) =>
    robbed ? 0.72 + 0.08 * (key % 7) : home ? peak : 1.46 + (key % 9) * 0.417,
  );
  for (const [i, l] of lots.entries()) {
    const { x, width, door, half, key, home } = l,
      X = x + width;
    const arch = !home && key % 5 === 1;
    const jamb = arch ? 2.94 + half * 0.73 : home ? 1.09 : 0.44 + 0.19 * (key % 10);
    const high = front[i],
      back = backs[i];
    const facing: MatName = arch || key % 3 === 1 ? 'brick' : stone;
    // Front piers meet round a narrow threshold. The tall screen remnant
    // survives over a few entrances. Every court has an open way in.
    if (!l.breached) {
      wall(x + 0.13, D, door - half, D, high, jamb, arch ? 0.05 : 0.34, facing, false, true);
      wall(door + half, D, X - 0.13, D, jamb, high, arch ? 0.09 : 0.41, facing, true, false);
      if (arch && !coll) passage(door, half, jamb);
    }
    wall(
      x + 0.13,
      0,
      x + l.backWidth - 0.13,
      0,
      back,
      l.robbed ? 0.32 : back,
      home ? 0.015 : 0.63,
      facing,
      false,
      l.robbed,
      home,
    );
    const neighbor = lots[i - 1];
    const rear = Math.max(back, neighbor?.robbed ? 0 : (backs[i - 1] ?? 0)),
      lip = Math.max(high, front[i - 1] ?? 0);
    if (home) {
      const roofW = l.rib - x,
        roofD = l.roomDepth;
      wall(x, 0, x, roofD, rear, eave + 0.18, 0, stone);
      wall(x, roofD, x, D, eave + 0.18, lip, 0.48, stone);
      wall(x + roofW, 0, x + roofW, roofD, peak, eave + 0.12, 0.015, 'brick', false, true);
      if (!coll) {
        const o = f.p(x, 0, 0);
        const room = p.repairs === undefined ? p : { ...p, seed: p.seed + 137 * i };
        repairedBay(b, a, room, Frame.facade(o.x, o.z, c, -s, s, c), rng(room.seed), roofW, roofD, eave, pitch, turn);
      }
    } else {
      const side = Math.max(l.side, neighbor?.side ?? 0);
      wall(x, 0, x, side, rear, lip, neighbor?.home ? 0.31 : 0.64, stone, false, side < D);
      // Stripped room against the back of a court. Alternate which side
      // survives so adjoining passages still read as an ordered block.
      const { rib, roomDepth } = l;
      if (!l.robbed) wall(rib, 0, rib, roomDepth, back * 0.84, 0.53 + (key % 4) * 0.27, 0.37, facing, false, true);
      if (!mid && !coll) {
        const room = rib + (key % 2 ? -1 : 1) * width * 0.19;
        const r = rng(p.seed + i);
        for (let j = 0; j < 9; j++) {
          const u = room + (r() - 0.5) * width * 0.25,
            z = 0.46 + r() * 1.24,
            h = 0.084 + r() * 0.23;
          const v = f.p(u, h, z),
            inside = f.p(u, -0.09, z);
          const rim = Array.from({ length: 5 }, (_, k) =>
            f.p(u + h * 1.52 * Math.cos(k * 1.257 + j), -0.18, z + h * 1.2 * Math.sin(k * 1.257 + j)),
          );
          for (let k = 0; k < 5; k++) a.tri(j % 3 === 0 ? 'roof' : 'rubble', v, rim[k], rim[(k + 1) % 5], inside);
        }
      }
    }
    if (i === lots.length - 1)
      wall(end, 0, end, l.side, l.robbed ? 0.58 : back, high, 0.45, stone, l.robbed, l.breached);
    if (!l.breached && door - half - x > 1.55 && Math.min(high, jamb) > 1.32)
      p.ivy.push({
        u: (x + door - half) * 0.5,
        v: D * 0.5 + 0.3,
        nx: 0,
        nz: 1,
        h: Math.min(high, jamb) * (arch ? 0.79 : 0.62),
        width: door - half - x - 0.53,
      });
  }
  if (!p.ivy.length && !lots[0].robbed)
    p.ivy.push({
      u: lots[0].x + 1.45,
      v: -D / 2 - 0.29,
      nx: 0,
      nz: -1,
      h: Math.min(1.22, backs[0] * 0.41),
      width: 1.76,
    });
  a.flush(b, coll);
}
