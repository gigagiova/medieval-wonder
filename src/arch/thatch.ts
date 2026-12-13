import { BufferGeometry, Float32BufferAttribute, Vector3 as V } from 'three';
import { DETAIL, rng, type Builder } from '../builder';
import { type Acc } from './kit';
import { sweep } from './carve';

type Point = (x: number, y: number, z: number) => V;

// One folded coat. A section starts at the ridge and rolls around the
// eave to meet the boarded soffit. UV distances follow that section in
// metres, including the turn at the cut ends, even on a very steep hut.
export function strawCoat(
  b: Builder,
  a: Acc,
  P: Point,
  width: number,
  run: number,
  rise: number,
  pitch: number,
  sag: number,
) {
  const { sin, cos, PI } = Math,
    mid = DETAIL.mid;
  const seed = P(0, 0, 0);
  const phase = sin(seed.x * 0.178 + seed.z * 0.375) * 5;
  const rand = rng(Math.round(phase * 14811) + 242712);
  const steps = Math.max(8, Math.ceil(width / (mid ? 0.62 : 0.212)));
  const n = mid ? 6 : 13;
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const profile = (i: number, j: number) => {
    const u = width * (i / steps - 0.5);
    const s = Math.sign(j),
      t = Math.abs(j);
    const v = Math.min(1, t / n);
    const shoulder = Math.abs((u * 2) / width) ** 6;
    const end = 0.043 * sin(3 * u + phase + s) + 0.024 * cos(12 * u + s) + 0.016 * sin(u * 25);
    const l = v * (run - 0.075 + end * v * v - 0.096 * shoulder);
    const x =
      u + 0.034 * sin(v * 4 + phase + u * 2) - Math.sign(u) * shoulder * (0.09 * (1 - v) + 0.052 * v ** 6);
    const valley = Math.sin((PI * i) / steps);
    const drape = rise + 0.084 - pitch * l - valley * sag * (1 - 0.81 * v) + 0.084 * v ** 8;
    const fold = 0.14 * Math.exp(-v * v * 16) - 0.117 * (1 - v) ** 16;
    const rib =
      0.034 * sin(u * 7.9 + phase + v * 1.4) + 0.016 * cos(u * 11.2 - v * 2) + 0.036 * sin(u * 2.44 + v * 3);
    const height =
      drape +
      0.323 +
      fold +
      rib +
      0.028 * sin(v * 21 + rib * 7 + u * 0.64) +
      0.093 * (1 - Math.tanh((v - 0.24) * 26)) * 0.5 -
      0.07 * shoulder;
    const turn = Math.max(0, t - n);
    const bend = [0, 0.091, 0.134, 0.132, 0.085, -0.026][turn];
    const drop = [0, 0.085, 0.178, 0.28, 0.354, 0.406][turn];
    const top = P(x - Math.sign(x) * shoulder * drop * 0.14, height - drop, s * (l + bend));
    const base =
      t === n
        ? P(x - Math.sign(x) * shoulder * 0.035, height - 0.435, s * (l - 0.085))
        : P(x, drape - 0.11, s * l);
    return { top, base, u: x };
  };
  const r = n + 5,
    size = 2 * r + 1;
  const grid = Array.from({ length: steps + 1 }, (_, i) =>
    Array.from({ length: size }, (_, j) => profile(i, j - r)),
  );
  for (let i = 0; i <= steps; i++) {
    const row = grid[i];
    const arc = new Float32Array(size);
    for (const sign of [-1, 1])
      for (let j = r + sign; j >= 0 && j < size; j += sign) {
        arc[j] = arc[j - sign] + sign * row[j].top.distanceTo(row[j - sign].top);
      }
    for (let j = 0; j < size; j++) {
      const { top, u } = row[j];
      pos.push(...top.toArray());
      const across = u + 0.018 * sin(phase + u * 2.1 + arc[j] * 2);
      uv.push(across, arc[j]);
      if (!i || !j) continue;
      const k = i * size + j;
      index.push(k - size - 1, k - size, k, k - size - 1, k, k - 1);
    }
  }
  // Return the coat around both verges. Unfold each pitched end in
  // its own plane, with the fibre axis pointing down the rake.
  const along = P(0, 0, 1).sub(seed);
  const span = P(1, 0, 0).sub(seed);
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const row = grid[end < 0 ? 0 : steps];
      const slope = Math.atan(pitch) * side;
      const vertex = (p: V) => {
        const z = p.clone().sub(seed).dot(along),
          y = p.y - seed.y;
        uv.push(z * sin(slope) + y * cos(slope), z * cos(slope) - y * sin(slope));
        pos.push(...p.toArray());
        return pos.length / 3 - 1;
      };
      const face = (i: number, j: number, k: number) => {
        if (end * side < 0) index.push(i, j, k);
        else index.push(i, k, j);
      };
      const line = (j: number) => {
        const { top, base } = row[r + side * j];
        return [0, 0.23, 0.64, 1].map((t) =>
          top
            .clone()
            .lerp(base, t)
            .addScaledVector(span, end * 0.066 * sin(PI * t) * (1 - (j / n) ** 6)),
        );
      };
      let prev = line(0).map(vertex);
      for (let j = 1; j <= n; j++) {
        const next = line(j).map(vertex);
        for (let k = 1; k < 4; k++) {
          face(prev[k - 1], prev[k], next[k]);
          face(prev[k - 1], next[k], next[k - 1]);
        }
        prev = next;
      }
      const rim = Array.from({ length: 5 }, (_, k) => row[r + side * (n + 1 + k)].top);
      const middle = vertex(rim[2].clone().lerp(line(n)[2], 0.53));
      const loop = [...prev, ...rim.reverse().map(vertex)];
      loop.forEach((p, i) => face(p, loop[(i + 1) % loop.length], middle));
    }
  const coat = new BufferGeometry();
  coat.setAttribute('position', new Float32BufferAttribute(pos, 3));
  coat.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  coat.setIndex(index);
  b.fitting(() => b.add(coat, 'thatch', undefined, false, true));

  // Close the ends against the boarding with a tightly combed verge.
  for (let i = 0; i < steps; i++) {
    const left = grid[i],
      right = grid[i + 1];
    for (let j = r - n; j < r + n; j++) {
      const f = left[j],
        g = right[j],
        h = right[j + 1],
        k = left[j + 1];
      const inside = f.base.clone().lerp(h.top, 0.5);
      a.quad('wood', f.base, g.base, h.base, k.base, inside);
    }
    for (const s of [-1, 1]) {
      const j = r + s * n;
      const l = left[j].base,
        q = right[j].base;
      const inside = l.clone().lerp(right[j].top, 0.5);
      a.quad('wood', l, q, right[r + s * r].top, left[r + s * r].top, inside);
    }
  }
  // Pairs of hazel rods pinned into the raised ridge with bent spars.
  if (mid) return;
  const ridge = (p: V, radius: number, along: boolean) => {
    const y = new V(0, radius, 0),
      v = (along ? P(0, 0, radius) : P(radius, 0, 0)).sub(seed);
    return [p.clone().add(y), p.clone().add(v), p.clone().sub(y), p.clone().sub(v)];
  };
  for (const s of [-1, 1]) {
    const rail = grid.slice(1, -1).map((c) => ridge(c[r + s * 3].top, 0.032, true));
    sweep(a, 'wood', rail);
  }
  for (let i = 2; i < steps - 1; i += 3 + Math.floor(rand() * 2)) {
    const spar = grid[i].slice(r - 4, r + 5).map(({ top }, k) => {
      const p = top.clone();
      p.y += k === 0 || k === 8 ? -0.058 : 0.024;
      return ridge(p, 0.022, false);
    });
    sweep(a, 'wood', spar);
  }
}
