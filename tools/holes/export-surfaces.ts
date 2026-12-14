// npx tsx tools/holes/export-surfaces.ts output-directory [--mid]
import './dom-shim';
import { openSync, writeFileSync, closeSync, mkdirSync } from 'node:fs';
import { initLayout } from '../../src/world';
import { CHUNK, makeChunks } from '../../src/benevento/fabric';
import { fastTerrain } from '../../src/displace';
import { landmarkSoup, chunkSoup, MAT_NAME, type Soup } from './scene';

const dir = process.argv[2],
  mid = process.argv.includes('--mid');
mkdirSync(dir, { recursive: true });
const { lay, holes } = initLayout();
const items = makeChunks(lay, holes);
const pos = openSync(dir + '/pos', 'w'),
  mat = openSync(dir + '/mat', 'w'),
  grid = openSync(dir + '/grid', 'w');
let count = 0;
const batches: [number, number, number][] = [];
function emit(s: Soup) {
  writeFileSync(pos, s.pos);
  writeFileSync(mat, s.mat);
  count += s.n;
}
emit(await landmarkSoup());
const landmarks = count;
writeFileSync(
  dir + '/lots.json',
  JSON.stringify(
    [...items.values()].flatMap((it) =>
      it.lots.filter((q) => !q.explore && q.form !== 'ruin').map((q) => q.c),
    ),
  ),
);
console.log('landmarks', landmarks);
for (const it of items.values()) {
  const { i, j } = it;
  const populated =
    it.lots.length +
      it.bridges.length +
      it.plots.length +
      it.wells.length +
      it.walls.length +
      it.towers.length +
      it.gates.length +
      (it.west?.length ?? 0) +
      (it.crossings?.length ?? 0) || it.cellarulo;
  if (!populated) continue;
  batches.push([i, j, count]);
  emit(chunkSoup(it, mid));
  if (batches.length % 50 === 0) console.log(batches.length, count);
}
// Include the terrain under landmarks and under geometry crossing a chunk boundary.
const cells = new Set<string>();
function include(i: number, j: number) {
  for (let x = i - 1; x <= i + 1; x++) for (let z = j - 1; z <= j + 1; z++) cells.add(x + ',' + z);
}
for (const [i, j] of batches) include(i, j);
for (const s of Object.values((await import('../../src/benevento/sites')).SITES))
  include(Math.floor(s.x / CHUNK), Math.floor(s.z / CHUNK));
const built = new Set(batches.map(([i, j]) => i + ',' + j));
for (const it of items.values()) {
  const { i, j } = it,
    k = i + ',' + j;
  if (!cells.has(k)) continue;
  if (!built.has(k)) emit(chunkSoup(it, mid));
  const points = [];
  for (let x = i * CHUNK + 0.5; x < (i + 1) * CHUNK; x++)
    for (let z = j * CHUNK + 0.5; z < (j + 1) * CHUNK; z++) points.push(x, fastTerrain(x, z), z);
  writeFileSync(grid, Float32Array.from(points));
}
for (const f of [pos, mat, grid]) closeSync(f);
writeFileSync(dir + '/meta.json', JSON.stringify({ mid, count, landmarks, batches, materials: MAT_NAME }));
console.log('finished', count, batches.length, cells.size);
