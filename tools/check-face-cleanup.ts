// npx tsx tools/check-face-cleanup.ts
// Exhaust all orderings of eight kept or discarded faces. Distinguish
// every vertex to catch misaligned normals, UVs or changes in winding.
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder } from '../src/builder';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';

for (let mask = 0; mask < 256; mask++) {
  const b = new Builder();
  const g = new T.BufferGeometry();
  const pos: number[] = [], keep: number[] = [];
  for (let i = 0; i < 8; i++) {
    const valid = mask & (1 << i);
    if (valid) keep.push(3*i, 3*i+1, 3*i+2);
    pos.push(i,0,0, i+1,0,0, i+.5,valid ? 1e-9 : i%2 ? NaN : 0,0);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Int8BufferAttribute(Array.from({length:72}, (_,i)=>i), 3, true));
  g.setAttribute('uv', new T.Float32BufferAttribute(Array.from({length:48}, (_,i)=>i), 2));
  const orig = g.clone();
  b.parts.set('stone', [g]);
  assert.equal(removeCollapsedFaces(b), 8 - keep.length/3);
  assert.equal(removeCollapsedFaces(b), 0);
  assert.equal(b.parts.get('stone')!.length, +!!mask);
  if (!mask) continue;
  for (const [key,attr] of Object.entries(orig.attributes)) {
    const a = g.attributes[key];
    const w = attr.itemSize;
    assert.equal(a.normalized, attr.normalized);
    assert.equal(a.count, keep.length);
    assert.deepEqual(Array.from(a.array), keep.flatMap(i=>Array.from(attr.array.subarray(i*w, (i+1)*w))));
  }
}
console.log('All 256 face orders passed');
