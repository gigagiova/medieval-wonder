import './holes/dom-shim';
import { initLayout } from '../src/world';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { readSurfaces } from '../src/world-pack';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
// Evaluate the existing dusk height-field shader offline. Build one shared
// pyramid before cutting tiles, so a roof can shadow the next tile seamlessly.
import * as T from 'three';
import { join } from 'node:path';
import { Builder, type Cell } from '../src/builder';
import { buildChunk, makeChunks, type ChunkItems } from '../src/benevento/fabric';
import { BOUNDS } from '../src/benevento/geo';
import { setTessScale } from '../src/displace';
import { mat } from '../src/materials';
import { STEP, PIXELS, TILE, SUN, keyFor } from '../src/light-grid';

export function compileLight(directory: string, cells: Cell[], items: Iterable<ChunkItems>) {
  const x0 = Math.floor(BOUNDS.x0 / TILE),
    x1 = Math.ceil(BOUNDS.x1 / TILE);
  const z0 = Math.floor(BOUNDS.z0 / TILE),
    z1 = Math.ceil(BOUNDS.z1 / TILE);
  const width = (x1 - x0) * PIXELS,
    height = (z1 - z0) * PIXELS;
  const top = new Float32Array(width * height).fill(-20);
  // Orthographic raster at texel centres, double sided, nearest roof wins.
  function raster(p: ArrayLike<number>, index?: ArrayLike<number>) {
    const end = index ? index.length : p.length / 3;
    for (let k = 0; k < end; k += 3) {
      const a = 3 * (index ? index[k] : k),
        b = 3 * (index ? index[k + 1] : k + 1),
        c = 3 * (index ? index[k + 2] : k + 2);
      const ax = p[a] / STEP - x0 * PIXELS - 0.5,
        az = p[a + 2] / STEP - z0 * PIXELS - 0.5;
      const bx = (p[b] - p[a]) / STEP,
        bz = (p[b + 2] - p[a + 2]) / STEP;
      const cx = (p[c] - p[a]) / STEP,
        cz = (p[c + 2] - p[a + 2]) / STEP;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 1e-9) continue;
      const l = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx))),
        r = Math.min(width - 1, Math.floor(ax + Math.max(0, bx, cx)));
      const t = Math.max(0, Math.ceil(az + Math.min(0, bz, cz))),
        d = Math.min(height - 1, Math.floor(az + Math.max(0, bz, cz)));
      for (let z = t; z <= d; z++)
        for (let x = l; x <= r; x++) {
          const u = ((x - ax) * cz - (z - az) * cx) / det,
            v = ((z - az) * bx - (x - ax) * bz) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const i = z * width + x;
          top[i] = Math.max(top[i], p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]));
        }
    }
  }
  const opaque = (m: T.Material) =>
    !m.transparent && !m.userData.foliage && !(m as T.ShaderMaterial).isShaderMaterial;
  for (const cell of cells)
    if (!cell.under)
      for (const part of cell.clusters!.parts) {
        if (opaque(part.mesh.material as T.Material))
          raster(part.mesh.geometry.attributes.position.array, part.full.array);
      }
  setTessScale(1.9);
  let count = 0;
  for (const it of items) {
    const b = new Builder();
    b.mode = 'render';
    buildChunk(b, it);
    for (const [name, parts] of b.parts)
      if (opaque(mat(name))) for (const g of parts) raster(g.attributes.position.array, g.index?.array);
    if (++count % 500 === 0) console.log('Lighting streets', count);
  }
  const levels = [top];
  for (let lod = 1; lod <= 8; lod++) {
    const w = width >> lod,
      h = height >> lod,
      src = levels[lod - 1],
      dst = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * y * w + 2 * x;
        dst[y * w + x] = (src[i] + src[i + 1] + src[i + 2 * w] + src[i + 2 * w + 1]) * 0.25;
      }
    levels.push(dst);
  }
  function sample(x: number, z: number, lod: number) {
    const w = width >> lod,
      h = height >> lod,
      arr = levels[lod];
    const u = Math.max(0, Math.min(w - 1.00001, x / (1 << lod) - 0.5));
    const v = Math.max(0, Math.min(h - 1.00001, z / (1 << lod) - 0.5));
    const i = (v | 0) * w + (u | 0),
      a = u - (u | 0),
      b = v - (v | 0);
    return (arr[i] * (1 - a) + arr[i + 1] * a) * (1 - b) + (arr[i + w] * (1 - a) + arr[i + w + 1] * a) * b;
  }
  function filter(x: number, z: number, lod: number) {
    const level = lod | 0,
      f = lod - level;
    const a = sample(x, z, level);
    return f === 0 ? a : a + (sample(x, z, level + 1) - a) * f;
  }
  const length = Math.hypot(SUN[0], SUN[2]);
  const steps = [];
  for (let i = 0, t = 0.2, dt = 0.18; i < 36; i++, t += dt, dt *= 1.1) {
    steps.push({
      dx: (t * SUN[0]) / length / STEP,
      dz: (t * SUN[2]) / length / STEP,
      drop: (t * SUN[1]) / length,
      lod: Math.max(0, Math.min(4, Math.log2(dt / STEP) - 1)),
    });
  }
  const n = PIXELS * PIXELS,
    bytes = Buffer.alloc(n * 8);
  const sky = [0.5, 9, 24].map((m) => Math.log2(m / STEP));
  const half = Uint16Array.from({ length: 65536 }, (_, i) => T.DataUtils.toHalfFloat((i - 32768) / 16));
  let total = 0;
  for (let tz = z0; tz < z1; tz++) {
    for (let tx = x0; tx < x1; tx++) {
      const prev = [0, 0, 0, 0];
      for (let j = 0, k = 0; j < PIXELS; j++)
        for (let i = 0; i < PIXELS; i++, k++) {
          const x = (tx - x0) * PIXELS + i + 0.5,
            z = (tz - z0) * PIXELS + j + 0.5;
          let sun = -1e4;
          for (const s of steps) {
            const u = x + s.dx,
              v = z + s.dz;
            if (u < 0 || u >= width || v < 0 || v >= height) break;
            sun = Math.max(sun, filter(u, v, s.lod) - s.drop);
          }
          for (let c = 0; c < 4; c++) {
            const y = c === 0 ? Math.max(-100, sun) : filter(x, z, sky[c - 1]);
            const value = half[32768 + Math.round(y * 16)],
              delta = value - prev[c];
            const offset = c * n * 2 + k;
            bytes[offset] = delta;
            bytes[offset + n] = delta >> 8;
            prev[c] = value;
          }
        }
      const data = gzipSync(bytes, { level: 4 });
      total += data.length;
      writeFileSync(join(directory, 'light-' + keyFor(tx, tz) + '.bin'), data);
    }
    console.log('Lighting row', tz, total, 'bytes');
  }
}

const [, , output, surfaces] = process.argv;
await MeshoptDecoder.ready;
const { lay, holes } = initLayout();
const raw = gunzipSync(readFileSync(surfaces));
compileLight(
  output,
  readSurfaces(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)),
  makeChunks(lay, holes).values(),
);
