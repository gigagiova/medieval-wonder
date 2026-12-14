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
  const steps = Math.max(8, Math.ceil(width / (mid ? 0.43 : 0.161)));
  const n = mid ? 8 : 17;
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const profile = (i: number, j: number) => {
    const u = width * (i / steps - 0.5);
    const s = Math.sign(j),
      t = Math.abs(j);
    const v = Math.min(1, t / n);
    const shoulder = Math.abs((u * 2) / width) ** 6;
    const end = 0.046 * sin(2.6 * u + phase + s) + 0.024 * cos(8 * u + s) + 0.012 * sin(u * 19 + phase);
    const l = v * (run - 0.025 + end * v * v - 0.094 * shoulder);
    const x =
      u + 0.026 * sin(v * 5 + phase + u * 2) + shoulder * (
        0.043 * sin(v * 11 + phase + u) + 0.019 * cos(v * 21 + u)
        - Math.sign(u) * (0.142 * (1 - v) ** 3 + 0.094 * v ** 6));
    const valley = Math.sin((PI * i) / steps);
    const drape = rise + 0.084 - pitch * l - valley * sag * (1 - 0.81 * v) + 0.084 * v ** 8;
    const fold = 0.125 * Math.exp(-v * v * 14) - 0.12 * (1 - v) ** 16;
    const rib =
      0.025 * sin(u * 7.9 + phase + v * 1.4) + 0.014 * cos(u * 12.2 - v * 2) + 0.041 * sin(u * 2.44 + v * 3);
    const height =
      drape +
      0.323 +
      fold +
      rib +
      0.028 * sin(v * 21 + rib * 7 + u * 0.64) +
      0.117 * (1 - Math.tanh((v - 0.21 - 0.025 * sin(u * 4 + phase)) * 26)) * 0.5 -
      0.105 * shoulder;
    const turn = Math.max(0, t - n);
    const bend = [0, 0.091, 0.134, 0.132, 0.085, -0.026][turn];
    const drop = [0, 0.085, 0.178, 0.28, 0.354, 0.406][turn] *
      (1 + .084 * sin(6 * u + phase) + .038 * cos(15 * u + s));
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
      const across = u + 0.01 * sin(phase + u * 2.1 + arc[j] * 2);
      uv.push(across, arc[j]);
      if (!i || !j) continue;
      const k = i * size + j;
      index.push(k - size - 1, k - size, k, k - size - 1, k, k - 1);
    }
  }
  // Return the coat around both verges. Unfold each pitched end in
  // its own plane, with the fibre axis pointing down the rake.
  // The two charts share the crest of each verge. Blend their normals
  // there, keeping the fibres on the end face aligned with the rafters.
  const seams: [number, number][] = [];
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
      const edge = (j: number) => (end < 0 ? 0 : steps * size) + r + side * j;
      let prev = line(0).map(vertex);
      seams.push([edge(0), prev[0]]);
      for (let j = 1; j <= n; j++) {
        const next = line(j).map(vertex);
        seams.push([edge(j), next[0]]);
        for (let k = 1; k < 4; k++) {
          face(prev[k - 1], prev[k], next[k]);
          face(prev[k - 1], next[k], next[k - 1]);
        }
        prev = next;
      }
      const rim = Array.from({ length: 5 }, (_, k) => row[r + side * (n + 1 + k)].top);
      const middle = vertex(rim[2].clone().lerp(line(n)[2], 0.53));
      const lip = rim.map(vertex);
      lip.forEach((id, k) => seams.push([edge(n + 1 + k), id]));
      const loop = [...prev, ...lip.reverse()];
      loop.forEach((p, i) => face(p, loop[(i + 1) % loop.length], middle));
    }
  // Ragged cut bundles. They start inside the coat, break through its
  // rounded lip, and separate into two uneven tips. Their UVs follow
  // the stalks all the way down instead of curling back under the roof.
  if (!mid) {
    const tuft = rng(Math.round(phase * 1305) + 933);
    for (const side of [-1, 1]) {
      const j = r + side * (n + 2);
      for (let i = 0; i < steps; i++) {
        const l = grid[i][j].top, h = grid[i + 1][j].top;
        const layers = 5 + Math.floor(tuft() * 3);
        for (let k = 0; k < layers; k++) {
          const t = (k + tuft()) / layers;
          const root = l.clone().lerp(h, t).addScaledVector(along, -side * .018);
          const tip = grid[i][j+side].top.clone().lerp(grid[i+1][j+side].top, t)
            .addScaledVector(along, side * (.005 + .029 * tuft()))
            .addScaledVector(span, (tuft() - .5) * .028);
          tip.y -= .068 + .095 * tuft();
          const w = .009 + .025 * tuft(), u = tuft(), v = tuft();
          const base = pos.length / 3, len = root.distanceTo(tip);
          for (const [d, offset] of [[0,-.5], [0,.5], [.94,-.36], [.83,0], [1,.32]]) {
            const pt = root.clone().lerp(tip, d).addScaledVector(span, w * offset);
            pos.push(pt.x, pt.y, pt.z);
            uv.push(u + offset * w, v + d * len);
          }
          for (const [a,b,c] of [[0,2,3],[0,3,1],[1,3,4]]) {
            if (side > 0) index.push(base+a, base+b, base+c);
            else index.push(base+a, base+c, base+b);
          }
        }
      }
    }
  }
  const coat = new BufferGeometry();
  coat.setAttribute('position', new Float32BufferAttribute(pos, 3));
  coat.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  coat.setIndex(index);
  b.fitting(() => b.add(coat, 'thatch', undefined, false, true));
  // The builder bends the roof and lifts it onto the local ground.
  // Fit the texture to those final positions before the town sorts faces.
  if (b.mode !== 'collide' && !b.bakedCells) fitStraw(b.parts.get('thatch')!.at(-1)!, index, uv, seams);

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


// Relax the unfolded chart against physical edge lengths. All copies
// of a corner share one UV, including the seam around the rolled lip.
// Keep the two gables on their own charts so the grain follows the rake.
function fitStraw(g: BufferGeometry, ids: number[], chart: number[], seams: [number,number][]) {
  const p = g.attributes.position, uv = g.attributes.uv;
  const lengths = new Float32Array(ids.length);
  const next = (i: number) => i % 3 === 2 ? i - 2 : i + 1;
  for (let i = 0; i < ids.length; i++) {
    const j = next(i);
    lengths[i] = Math.hypot(p.getX(i)-p.getX(j), p.getY(i)-p.getY(j), p.getZ(i)-p.getZ(j));
  }
  for (let pass = 0; pass < 8; pass++) {
    for (let k = 0; k < ids.length; k++) {
      const i = pass % 2 ? ids.length - 1 - k : k;
      const a = ids[i] * 2, b = ids[next(i)] * 2;
      const x = chart[b] - chart[a], y = chart[b+1] - chart[a+1];
      const error = .28 * (1 - lengths[i] / Math.max(.00001, Math.sqrt(x*x+y*y)));
      chart[a] += x * error; chart[a+1] += y * error;
      chart[b] -= x * error; chart[b+1] -= y * error;
    }
  }
  const normal = g.attributes.normal;
  const shared = new Map<number,V>();
  for (const [a,b] of seams) {
    const n = shared.get(a) ?? new V();
    shared.set(a,n);
    shared.set(b,n);
  }
  const tmp = new V();
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    uv.setXY(i, chart[id*2], chart[id*2+1]);
    shared.get(id)?.add(tmp.fromBufferAttribute(normal, i));
  }
  for (const n of shared.values()) n.normalize();
  for (let i = 0; i < ids.length; i++) {
    const n = shared.get(ids[i]);
    if (n) normal.setXYZ(i,n.x,n.y,n.z);
  }
}
