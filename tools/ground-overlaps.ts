// node --import tsx tools/ground-overlaps.ts [--fix]
// Scan both streamed resolutions separately. Landmarks always use full detail.
// Rebuild the repair table from uncut source faces, never from a previous fix.
import './holes/dom-shim';
import { PavementEdges } from './pavement-edges';
import { writeFileSync } from 'node:fs';
import { repairGround, type Repairs } from '../src/benevento/ground-cut';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { Builder, DETAIL } from '../src/builder';
import { initLayout, buildLandmarks } from '../src/world';
import { buildContents, ground, makeChunks, repairKey, CHUNK } from '../src/benevento/fabric';
import { buildPonteFratto } from '../src/benevento/pontefratto';
import { fastTerrain, setTessScale } from '../src/displace';
import type { P2 } from '../src/benevento/geo';

type Face = {
  label: string;
  mat: string;
  owner: string;
  pts: P2[];
  y: number;
  dx: number;
  dz: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
};
const cross = ([x, z]: P2, [u, v]: P2, [a, b]: P2) => (u - x) * (b - z) - (v - z) * (a - x);
const height = (f: Face, [x, z]: P2) => f.y + f.dx * (x - f.pts[0][0]) + f.dz * (z - f.pts[0][1]);
const fix = process.argv.includes('--fix');
const repairs: Repairs = {};
const paving = new Set([
  'stone',
  'ground',
  'rock',
  'bigstone',
  'slab',
  'brick',
  'rubble',
  'marble',
  'clay',
  'block',
  'soil',
  'granite',
  'reticulate',
  'limestone',
  'packedEarth',
  'firedBlock',
  'beddedBasalt',
]);
const tolerance = 0.0001;
const minArea = 0.00001;
let scope = 'landmarks';

const edges = new PavementEdges();
const active = new Set<number>();
const cell = (i: number, j: number) => i * 65536 + j;

// Sutherland–Hodgman in plan. The height difference between the two
// planes is affine, so the extrema over the shared polygon occur at its
// vertices. Bridges, proper crossings and shared edges do not qualify.
function overlap(a: Face, b: Face) {
  let poly = a.pts;
  for (let i = 0; i < 3 && poly.length; i++) {
    const u = b.pts[i],
      v = b.pts[(i + 1) % 3],
      out: P2[] = [];
    let p = poly[poly.length - 1],
      h = cross(u, v, p);
    for (const q of poly) {
      const k = cross(u, v, q);
      if (h * k < 0) out.push([p[0] + ((q[0] - p[0]) * h) / (h - k), p[1] + ((q[1] - p[1]) * h) / (h - k)]);
      if (k <= 0) out.push(q);
      p = q;
      h = k;
    }
    poly = out;
  }
  if (poly.length < 3 || poly.some((p) => Math.abs(height(a, p) - height(b, p)) > tolerance)) return 0;
  let area = 0;
  for (let i = 2; i < poly.length; i++) area -= cross(poly[0], poly[i - 1], poly[i]) * 0.5;
  return area;
}
// A terrain triangle cannot leave its own chunk. Discard its entries
// after checking the patch, retaining the cross-chunk structure index.
const terrainBins = new Map<number, Face[]>();
const bins = new Map<number, Face[]>(),
  hits = new Map<string, { area: number; count: number; largest: number; example: P2 }>();
let tested = 0,
  candidates = 0;
function visit(f: Face, terrain: boolean, positions: ArrayLike<number>, offset: number) {
  if (!terrain) edges.add(f.mat, f.label, f.pts, (p) => height(f, p));
  if (!terrain)
    for (let i = Math.floor(f.x0 / CHUNK); i <= Math.floor(f.x1 / CHUNK); i++)
      for (let j = Math.floor(f.z0 / CHUNK); j <= Math.floor(f.z1 / CHUNK); j++) active.add(cell(i, j));
  for (let i = Math.floor(f.x0 / 2); i <= Math.floor(f.x1 / 2); i++)
    for (let j = Math.floor(f.z0 / 2); j <= Math.floor(f.z1 / 2); j++) {
      const key = i * 65536 + j;
      if (terrain)
        edges.terrain(key, ([x, z, y]) => {
          const p: P2 = [x, z];
          return Math.abs(height(f, p) - y) < 0.025 && f.pts.every((a, j) => cross(a, f.pts[(j + 1) % 3], p) <= 1e-9);
        });
      // Cache a patch-local copy on first visit. Deleting thousands of
      // entries from the permanent index for each tile is expensive.
      const index = terrain ? terrainBins : bins;
      let bin = index.get(key);
      if (!bin) {
        bin = terrain ? bins.get(key)?.slice() ?? [] : [];
        index.set(key, bin);
      }
      for (const a of bin) {
        if (f.x1 <= a.x0 || f.x0 >= a.x1 || f.z1 <= a.z0 || f.z0 >= a.z1) continue;
        if (i !== Math.floor(Math.max(f.x0, a.x0) / 2) || j !== Math.floor(Math.max(f.z0, a.z0) / 2)) continue;
        const area = overlap(a, f);
        if (area < minArea) continue;
        // Keep the first surface. Terrain is always visited last. Clip only
        // the matching world-space triangle, interpolating all attributes.
        const target = (repairs[scope] ??= {});
        const face = Array.from({ length: 9 }, (_, k) => positions[offset + k]);
        const duplicate =
          a.owner === scope &&
          a.mat === f.mat &&
          a.y === f.y &&
          a.dx === f.dx &&
          a.dz === f.dz &&
          a.pts.every(([x, z], i) => f.pts[i][0] === x && f.pts[i][1] === z);
        (target[f.mat] ??= []).push({ face, pts: a.pts, ...(duplicate ? { keepFirst: true } : {}) });
        const id = a.label + ' / ' + f.label;
        const hit = hits.get(id) ?? { area: 0, count: 0, largest: 0, example: a.pts[0] };
        hit.area += area;
        hit.count++;
        if (area > hit.largest) {
          hit.largest = area;
          hit.example = a.pts[0];
        }
        hits.set(id, hit);
      }
      bin.push(f);
    }
}
function scan(b: Builder, label: string, terrain = false) {
  if (!fix) repairGround(b, scope);
  for (const [mat, gs] of b.parts) {
    if (!paving.has(mat)) continue;
    for (const g of gs) {
      assert(!g.index);
      const p = g.attributes.position.array;
      for (let t = 0; t < p.length; t += 9) {
        const x = p[t],
          y = p[t + 1],
          z = p[t + 2],
          u = p[t + 3],
          v = p[t + 5],
          r = p[t + 6],
          s = p[t + 8];
        const det = (u - x) * (s - z) - (v - z) * (r - x);
        if (det >= -2 * minArea) continue;
        tested++;
        const dy = p[t + 4] - y,
          ey = p[t + 7] - y;
        const dx = (dy * (s - z) - ey * (v - z)) / det,
          dz = ((u - x) * ey - (r - x) * dy) / det;
        if (dx * dx + dz * dz > 1) continue;
        if (
          !terrain &&
          Math.abs(y - fastTerrain(x, z)) > 0.5 &&
          Math.abs(y + dy - fastTerrain(u, v)) > 0.5 &&
          Math.abs(y + ey - fastTerrain(r, s)) > 0.5
        )
          continue;
        candidates++;
        visit(
          {
            mat,
            owner: scope,
            label: terrain ? 'terrain' : label + ' ' + mat,
            pts: [
              [x, z],
              [u, v],
              [r, s],
            ],
            y,
            dx,
            dz,
            x0: Math.min(x, u, r),
            x1: Math.max(x, u, r),
            z0: Math.min(z, v, s),
            z1: Math.max(z, v, s),
          },
          terrain,
          p,
          t,
        );
      }
    }
  }
  if (terrain) terrainBins.clear();
  b.parts.clear();
}
const { lay, holes } = initLayout(),
  chunks = makeChunks(lay, holes);
const b = new Builder(),
  scene = new Scene();
b.mode = 'render';
setTessScale(1);
let label = 'start';
await buildLandmarks(
  scene,
  b,
  async (next) => {
    scan(b, label);
    label = next;
  },
  { reliefs: false },
);
buildPonteFratto(scene, b);
scan(b, label);
const landmarks = { tested, candidates, bins: bins.size };
console.log({ landmarks, chunks: chunks.size });
assert(bins.size > 0 && chunks.size > 0);
const staticBins = new Map([...bins].map(([key, faces]) => [key, faces.length]));
const restoreEdges = edges.snapshot();
for (const mid of [true, false]) {
  restoreEdges();
  DETAIL.mid = mid;
  setTessScale(mid ? 5 : 1.9);
  let built = 0,
    checked = 0;
  for (const it of chunks.values()) {
    const content = [it.lots, it.bridges, it.plots, it.wells, it.walls, it.towers, it.gates, it.west, it.crossings];
    if (!it.cellarulo && !content.some((items) => items?.length)) continue;
    scope = repairKey(it);
    buildContents(b, it);
    scan(b, 'chunk ' + it.i + ',' + it.j);
    built++;
  }
  edges.prepare((x, z) => active.add(cell(Math.floor(x / CHUNK), Math.floor(z / CHUNK))));
  // Bare, uncut patches are disjoint regular grids. Inspect every other
  // patch, even when only a neighbour's paving or a well reaches it.
  for (const it of chunks.values()) {
    if (!active.has(cell(it.i, it.j)) && !it.holes.length && !it.mask) continue;
    scope = repairKey(it);
    ground(b, it);
    scan(b, '', true);
    checked++;
  }
  if (edges.report()) process.exitCode = 1;
  console.log({ mid, built, checked, tested, candidates, hits: hits.size });
  for (const [key, bin] of bins) {
    const n = staticBins.get(key);
    if (n) bin.length = n;
    else bins.delete(key);
  }
}
for (const [id, h] of [...hits].sort((a, b) => b[1].area - a[1].area))
  console.log(h.area.toFixed(7), h.count, id, h.example.map((x) => x.toFixed(3)).join(','));
if (fix) {
  const path = new URL('../src/benevento/ground-repairs.json', import.meta.url);
  const entries = Object.entries(repairs).map(([key, cuts]) => '  ' + JSON.stringify(key) + ': ' + JSON.stringify(cuts));
  writeFileSync(path, '{\n' + entries.join(',\n') + '\n}\n');
} else assert.equal(hits.size, 0, 'Regenerate with --fix, then run the check again');
