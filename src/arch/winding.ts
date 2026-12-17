import type { MatName } from '../materials';

const masonry = new Set<MatName>([
  'stone', 'bigstone', 'block', 'brick', 'rubble', 'plaster', 'marble', 'carvedMarble', 'reliefMarble',
  'limestone', 'granite', 'reticulate', 'curtain', 'slab', 'clay', 'votive', 'gilt',
]);

// Local "inside" tests fail on overhanging courses. Propagate orientation
// through manifold edges, as in libigl's bfs_orient. Treat material changes
// as part of the same wall, but never bridge boundaries or weld positions.
// https://libigl.github.io/tutorial/#facet-orientation
export function masonryFlips(parts: Map<MatName, number[]>) {
  let size = 0;
  for (const [m, p] of parts) if (masonry.has(m)) size += p.length;
  if (size < 18) return;

  // Use the same precision as the vertex buffer. A hash only selects a
  // bucket, so nearby joints and separate layers cannot snap together.
  const p = new Float32Array(size);
  let offset = 0;
  for (const [m, a] of parts) if (masonry.has(m)) {
    p.set(a, offset);
    offset += a.length;
  }
  const n = size / 3;
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(n * 1.5)));
  const mask = slots.length - 1;
  const id = new Int32Array(n);
  for (let v = 0; v < n; v++) {
    const i = 3 * v, x = p[i], y = p[i + 1], z = p[i + 2];
    const h = Math.imul(x * 4096, 73856093) ^ Math.imul(y * 4096, 19349663) ^ Math.imul(z * 4096, 83492791);
    let k = (h ^ (h >>> 16)) & mask;
    while (slots[k]) {
      const j = (slots[k] - 1) * 3;
      if (x === p[j] && y === p[j + 1] && z === p[j + 2]) break;
      k = (k + 1) & mask;
    }
    id[v] = slots[k] ||= v + 1;
  }

  // Each corner represents the directed edge to the next corner.
  // Positive neighbours agree, negative neighbours need opposite flips.
  slots.fill(0);
  const next = (i: number) => i % 3 === 2 ? i - 2 : i + 1;
  const adj = new Int32Array(n);
  const seeds: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = id[i], b = id[next(i)];
    if (a === b) continue;
    let k = (Math.imul(Math.min(a,b), 73856093) ^ Math.imul(Math.max(a,b), 19349663)) & mask;
    while (slots[k]) {
      const j = Math.abs(slots[k]) - 1;
      const c = id[j], d = id[next(j)];
      if ((a === c && b === d) || (a === d && b === c)) {
        if (slots[k] < 0) {
          // Three or more faces meet here. Remove the earlier pairing.
          if (adj[j]) adj[Math.abs(adj[j]) - 1] = adj[j] = 0;
        } else {
          slots[k] = -slots[k];
          if (id[next(next(i))] !== id[next(next(j))]) {
            const sign = a === c ? -1 : 1;
            adj[i] = sign * (j + 1);
            adj[j] = sign * (i + 1);
            if (sign < 0) seeds.push(i);
          }
        }
        break;
      }
      k = (k + 1) & mask;
    }
    if (!slots[k]) slots[k] = i + 1;
  }
  if (!seeds.length) return;

  // Visit only components with a conflict. Keep the side already chosen
  // by the larger surface area, not by the most highly tessellated trim.
  const side = new Int8Array(n / 3);
  const queue: number[] = [];
  for (const edge of seeds) {
    const start = Math.floor(edge / 3);
    if (side[start] || !adj[edge]) continue;
    side[start] = 1;
    queue.length = 0;
    queue.push(start);
    let vote = 0, consistent = true;
    for (let head = 0; head < queue.length; head++) {
      const f = queue[head], i = 9 * f;
      const x = p[i+3]-p[i], y = p[i+4]-p[i+1], z = p[i+5]-p[i+2];
      const u = p[i+6]-p[i], v = p[i+7]-p[i+1], w = p[i+8]-p[i+2];
      vote += side[f] * Math.hypot(y*w-z*v, z*u-x*w, x*v-y*u);
      for (let j = 3*f; j < 3*f+3; j++) {
        const e = adj[j];
        if (!e) continue;
        const g = Math.floor((Math.abs(e)-1)/3), want = e < 0 ? -side[f] : side[f];
        if (!side[g]) {
          side[g] = want;
          queue.push(g);
        } else if (side[g] !== want) consistent = false;
      }
    }
    for (const f of queue) side[f] = consistent && vote * side[f] < 0 ? -1 : 1;
  }
  const flips = new Map<MatName, number[]>();
  let face = 0;
  for (const [m, a] of parts) if (masonry.has(m)) {
    const indices: number[] = [];
    for (let i = 0; i < a.length / 3; i += 3) {
      if (side[face++] === -1) indices.push(i);
    }
    if (indices.length) flips.set(m, indices);
  }
  return flips.size ? flips : undefined;
}

// Reverse the last two corners, keeping texture coordinates with them.
export function flipCorners(data: Float32Array, stride: number, indices: number[]) {
  for (const i of indices) {
    const start = (i + 1) * stride;
    for (let j = start; j < start + stride; j++) {
      const t = data[j];
      data[j] = data[j + stride];
      data[j + stride] = t;
    }
  }
}
