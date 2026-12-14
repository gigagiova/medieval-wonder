// node tools/holes/bearings.mjs <export directory> or --test
// Columns contain all floors, including undersides. Store terrain separately to
// avoid a sample allocation across the unbuilt countryside.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = process.argv[2],
  test = dir === '--test';
const { materials: names, count } = test
  ? { materials: ['stone', 'ground', 'wood'], count: 0 }
  : JSON.parse(readFileSync(dir + '/meta.json'));
const ground = new Map(),
  near = new Map();
let scale = 8,
  tiles = new Map(),
  n = 0,
  L = test ? 10000 : Math.max(1e6, count * 3);
const y = new Float32Array(L),
  next = new Uint32Array(L),
  mat = new Int8Array(L),
  src = new Uint32Array(L),
  candidate = new Uint8Array(L);
function tile(x, z) {
  return (x >> 7) * 65536 + (z >> 7);
}
function off(x, z) {
  return (x & 127) * 128 + (z & 127);
}
function head(x, z) {
  return tiles.get(tile(x, z))?.[off(x, z)] || 0;
}
function put(x, z, h, m, s, c) {
  let k = tile(x, z),
    a = tiles.get(k);
  if (!a) {
    a = new Uint32Array(16384);
    tiles.set(k, a);
  }
  const j = off(x, z);
  if (++n >= L) throw Error('Column sample capacity exceeded. Increase L or reduce scale.');
  next[n] = a[j];
  a[j] = n;
  y[n] = h;
  mat[n] = m;
  src[n] = s;
  candidate[n] = c;
}

const stone = new Set([
  'stone',
  'brick',
  'limestone',
  'rubble',
  'marble',
  'block',
  'bigstone',
  'slab',
  'plaster',
  'curtain',
  'rock',
  'reticulate',
  'carvedMarble',
  'granite',
]);
const structural = names.map((m) => (stone.has(m) ? 1 : m === 'wood' ? 2 : 0));
const mats = test ? [] : readFileSync(dir + '/mat');
const bytes = test ? null : readFileSync(dir + '/pos');
const p = test ? [] : new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
assert.equal(mats.length, count);
assert.equal(p.length, count * 9);
const cell = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4);
function raster() {
  for (let pass = 0; pass < 2; pass++)
    for (let s = 0; s < mats.length; s++) {
      const i = 9 * s,
        id = mats[s] + 1,
        terrain = id === 2;
      if (
        terrain !== !!pass ||
        (!terrain && !structural[id - 1] && names[id - 1] !== 'roof' && names[id - 1] !== 'iron')
      )
        continue;
      let x0 = p[i] * scale - 0.5,
        z0 = p[i + 2] * scale - 0.5,
        h = p[i + 1],
        u = (p[i + 3] - p[i]) * scale,
        v = (p[i + 5] - p[i + 2]) * scale,
        a = (p[i + 6] - p[i]) * scale,
        b = (p[i + 8] - p[i + 2]) * scale,
        det = u * b - v * a;

      let x1 = x0 + u,
        x2 = x0 + a,
        z1 = z0 + v,
        z2 = z0 + b;
      // A vertical wall might never intersect a vertical ray. Index steep faces
      // separately for a second check of the unsupported boundary.
      let dh1 = p[i + 4] - h,
        dh2 = p[i + 7] - h,
        dx = scale * (dh1 * b - dh2 * v),
        dz = scale * (dh2 * u - dh1 * a);
      if (
        structural[id - 1] &&
        dx * dx + dz * dz > 1.5 * det * det &&
        Math.max(0, dh1, dh2) - Math.min(0, dh1, dh2) > 0.08
      ) {
        for (
          let X = Math.floor((Math.min(x0, x1, x2) + 0.5) / scale / 4);
          X <= Math.floor((Math.max(x0, x1, x2) + 0.5) / scale / 4);
          X++
        )
          for (
            let Z = Math.floor((Math.min(z0, z1, z2) + 0.5) / scale / 4);
            Z <= Math.floor((Math.max(z0, z1, z2) + 0.5) / scale / 4);
            Z++
          ) {
            const k = X * 65536 + Z;
            if (!near.has(k)) near.set(k, []);
            near.get(k).push(i);
          }
      }
      if (Math.abs(det) < 1e-7) continue;
      const c = det > 0 && dx * dx + dz * dz < 0.6 * det * det ? structural[id - 1] : 0;
      (x1 = Math.ceil(x0 + Math.min(0, u, a))),
        (x2 = Math.floor(x0 + Math.max(0, u, a))),
        (z1 = Math.ceil(z0 + Math.min(0, v, b))),
        (z2 = Math.floor(z0 + Math.max(0, v, b)));
      for (let x = x1; x <= x2; x++)
        for (let z = z1; z <= z2; z++) {
          let q = ((x - x0) * b - (z - z0) * a) / det,
            r = ((z - z0) * u - (x - x0) * v) / det;
          if (q >= -1e-7 && r >= -1e-7 && q + r <= 1.0000001) {
            const height = h + q * dh1 + r * dh2;
            if (!terrain) put(x, z, height, det > 0 ? -id : id, s, c);
            else if (tiles.has(tile(x, z)) && det < 0) {
              const k = tile(x, z);
              if (!ground.has(k)) ground.set(k, new Float32Array(16384).fill(-Infinity));
              const a = ground.get(k),
                o = off(x, z);
              a[o] = Math.max(a[o], height);
            }
          }
        }
    }
}
function floor(x, z) {
  return ground.get(tile(x, z))?.[off(x, z)] ?? -Infinity;
}
// Intersect the triangle with a horizontal plane just below the soffit.
// A diagonal cut through a distant corner of the bounding box is insufficient.
function side(X, Z, h) {
  let x = (X + 0.5) / scale,
    z = (Z + 0.5) / scale;
  const ids = new Set([
    cell(x - 0.17, z - 0.17),
    cell(x + 0.17, z - 0.17),
    cell(x - 0.17, z + 0.17),
    cell(x + 0.17, z + 0.17),
  ]);
  for (let id of ids)
    for (let i of near.get(id) || []) {
      if (
        Math.max(p[i + 1], p[i + 4], p[i + 7]) < h - 0.045 ||
        Math.min(p[i + 1], p[i + 4], p[i + 7]) > h - 0.11
      )
        continue;
      let first = true,
        ax,
        az;
      for (let j = i; j < i + 9; j += 3) {
        let k = j === i + 6 ? i : j + 3;
        let t = h - 0.11;
        if (p[j + 1] > t === p[k + 1] > t) continue;
        let f = (t - p[j + 1]) / (p[k + 1] - p[j + 1]),
          bx = p[j] + f * (p[k] - p[j]),
          bz = p[j + 2] + f * (p[k + 2] - p[j + 2]);
        if (first) {
          first = false;
          ax = bx;
          az = bz;
          continue;
        }
        let u = bx - ax,
          v = bz - az;
        let w = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
        if ((ax + w * u - x) ** 2 + (az + w * v - z) ** 2 < 0.17 ** 2) return true;
      }
    }
  return false;
}
function bears(x, z, h) {
  let low = -1e6,
    high = 1e6,
    bot = 0,
    top = 0;
  for (let j = head(x, z); j; j = next[j]) {
    if (y[j] < h - 0.045) {
      if (y[j] > low) {
        low = y[j];
        bot = mat[j];
      }
    } else if (y[j] < high) {
      high = y[j];
      top = mat[j];
    }
  }
  return low > h - 0.2 || (bot < 0 && top > 0) || (high < h + 0.1 && top > 0) || floor(x, z) > h - 0.23;
}
function scan() {
  let total = 0,
    out = [],
    dirs = [1, -1, 0, 0],
    active = [];
  for (let [k, a] of tiles) {
    let X = Math.round(k / 65536),
      Z = k - 65536 * X;
    for (let t = 0; t < a.length; t++)
      for (let i = a[t]; i; i = next[i]) {
        if (!candidate[i]) continue;
        let x = 128 * X + (t >> 7),
          z = 128 * Z + (t & 127);
        if (bears(x, z, y[i])) candidate[i] = 0;
        else active.push(i, x, z);
      }
  }
  console.log('free', active.length / 3);
  for (let r = 0; r < active.length; r += 3) {
    let i = active[r],
      c = candidate[i];
    if (!c || c > 2) continue;
    // Flood along the underside without joining different storeys.
    let xs = [active[r + 1]],
      zs = [active[r + 2]],
      idx = [i],
      boundary = [],
      support = [],
      sx = 0,
      sz = 0,
      sy = 0,
      gap = 0;
    candidate[i] = c + 2;
    for (let k = 0; k < idx.length; k++) {
      let x = xs[k],
        z = zs[k],
        h = y[idx[k]];
      sx += x;
      sz += z;
      sy += h;
      let g = h - floor(x, z);
      for (let j = head(x, z); j; j = next[j]) if (y[j] < h - 0.04) g = Math.min(g, h - y[j]);
      gap += Math.min(30, g);
      for (let d = 0; d < 4; d++) {
        let u = x + dirs[d],
          v = z + dirs[3 - d],
          edge = true;
        for (let j = head(u, v); j; j = next[j]) {
          if ((candidate[j] === c || candidate[j] === c + 2) && Math.abs(y[j] - h) < 0.14) {
            edge = false;
            if (candidate[j] === c) {
              xs.push(u);
              zs.push(v);
              idx.push(j);
              candidate[j] = c + 2;
            }
          }
        }
        if (edge) {
          if (bears(u, v, h)) support.push([u, v]);
          else boundary.push(k);
        }
      }
    }
    let N = idx.length;
    if (N < 0.29 * scale * scale) continue;
    total++;
    // Compare the patch and its contact hull in 48 directions. Only the
    // first-pass suspects need the more expensive side-face search.
    for (let pass = 0; pass < 2; pass++) {
      if (pass)
        for (let k of new Set(boundary)) if (side(xs[k], zs[k], y[idx[k]])) support.push([xs[k], zs[k]]);
      let reach = 0,
        tip = 0,
        ang = 0,
        cm = -1e6;
      for (let d = 0; d < 48; d++) {
        let u = Math.cos((d * Math.PI) / 24),
          v = Math.sin((d * Math.PI) / 24),
          f = -1e6,
          l = 1e6,
          kmax = 0,
          B = -1e6;
        for (let k = 0; k < N; k++) {
          let a = u * xs[k] + v * zs[k];
          if (a > f) {
            f = a;
            kmax = k;
          }
          l = Math.min(l, a);
        }
        for (let [x, z] of support) B = Math.max(B, u * x + v * z);
        if (!support.length) B = l;
        cm = Math.max(cm, (sx * u + sz * v) / N - B);
        if (f - B > reach) {
          reach = f - B;
          ang = d;
          tip = kmax;
        }
      }
      if (reach / scale < 1.35) break;
      if (!pass) continue;
      let t = (ang * Math.PI) / 24,
        dx = Math.cos(t),
        dz = Math.sin(t),
        end = xs[tip] * dx + zs[tip] * dz;
      let distal = 0;
      for (let j = 0; j < N; j++) if (xs[j] * dx + zs[j] * dz > end - Math.min(scale, reach * 0.6)) distal++;
      let breadth = distal / scale / Math.min(scale, reach * 0.6),
        rise = Math.abs(y[idx[tip]] - sy / N) * 2;
      let severity =
        reach / scale >= (c === 1 ? 1.8 : 2.5) && breadth > 0.33 && cm > 0 && gap / N > 0.35 && rise < 1
          ? 'high'
          : reach / scale >= 1.65 && breadth > 0.18
            ? 'medium'
            : 'low';

      let fix = (x) => +x.toFixed(2),
        xyz = (x, h, z) => [fix((x + 0.5) / scale), fix(h), fix((z + 0.5) / scale)];
      out.push({
        severity,
        material: names[mats[src[idx[tip]]]],
        face: src[idx[tip]],
        centre: xyz(sx / N, sy / N, sz / N),
        tip: xyz(xs[tip], y[idx[tip]], zs[tip]),
        projection: fix(reach / scale),
        contacts: support.length,
        area: fix(N / scale ** 2),
        clearance: fix(gap / N),
        breadth: fix(breadth),
        direction: fix(t),
        centroidOutside: support.length ? fix(cm / scale) : null,
      });
    }
  }
  console.log({ total, flagged: out.length });
  return out.sort((a, b) =>
    a.severity === b.severity
      ? b.projection - a.projection
      : ['high', 'medium', 'low'].indexOf(a.severity) - ['high', 'medium', 'low'].indexOf(b.severity),
  );
}
if (test) {
  // Three-metre beams. A full span, a one-sided projection and an island.
  function box(x, z, w, d, base, top) {
    for (let [h, up] of [
      [base, false],
      [top, true],
    ]) {
      const A = [x, h, z],
        B = [x + w, h, z],
        C = [x + w, h, z + d],
        D = [x, h, z + d];
      p.push(...(up ? [A, D, C, A, C, B] : [A, B, C, A, C, D]).flat());
      mats.push(0, 0);
    }
  }
  for (let offset of [-5, 0, 5]) {
    box(offset, 0, 3, 0.75, 3, 3.3);
    if (offset !== 5) box(offset, 0, 1, 0.75, 0, 3);
    if (offset === -5) box(offset + 2.5, 0, 0.5, 0.75, 0, 3);
  }
  raster();
  const result = scan();
  assert.equal(result.length, 2);
  assert(result.some((r) => r.contacts && r.projection === 2 && r.severity === 'high'));
  assert(result.some((r) => !r.contacts && r.centre[0] > 5));
} else {
  raster();
  let rows = scan();
  writeFileSync(dir + '/bearings.json', JSON.stringify(rows, null, 1));
  for (const level of ['high', 'medium', 'low'])
    console.log(level, rows.filter((q) => q.severity === level).length);
}
