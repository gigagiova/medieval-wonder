// Trace selected face IDs back to a builder. A face ID only applies to one export.
// Reject a stale tag when a regenerated triangle differs from the stored vertices.
import './dom-shim';
import { prepareWorld, chunkSoup, landmarkSoup } from './scene';
import { TAGS } from './tag';
import { chunkKey } from '../../src/benevento/fabric';
import { closeSync, openSync, readSync, readFileSync } from 'node:fs';
const dir = process.argv[2];
const { batches, mid, count } = JSON.parse(readFileSync(dir + '/meta.json', 'utf8'));
const world = prepareWorld();
const file = openSync(dir + '/pos', 'r');
const requested = process.argv.slice(3).map(Number);
const byBatch = new Map<number, number[]>();
for (const id of requested) {
  if (!Number.isSafeInteger(id) || id < 0 || id >= count) throw new Error('Face outside export: ' + id);
  let k = batches.length - 1;
  while (k >= 0 && batches[k][2] > id) k--;
  if (!byBatch.has(k)) byBatch.set(k, []);
  byBatch.get(k)!.push(id);
}
for (const k of [...byBatch.keys()].sort((a, b) => a - b)) {
  const [x, z, start] = k === -1 ? [0, 0, 0] : batches[k];
  const soup = k === -1 ? await landmarkSoup() : chunkSoup(world.items.get(chunkKey(x, z))!, mid);
  const expected = new Float32Array(9);
  for (const id of byBatch.get(k)!) {
    const i = id - start;
    const ok =
      readSync(file, expected, 0, 36, id * 36) === 36 &&
      i < soup.n &&
      expected.every((v, j) => v === soup.pos[i * 9 + j]);
    console.log(
      id,
      k === -1 ? 'landmark' : [x, z],
      ok ? TAGS[soup.tag[i]] : 'vertices changed or terrain apron, no reliable tag',
      Array.from(expected.slice(0, 3)),
    );
  }
}
closeSync(file);
