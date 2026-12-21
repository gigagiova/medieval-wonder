// node --import tsx tools/check-collider-memory.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { restoreTree } from '../src/world-pack';

// Exercise local builds, including cache collisions and bit-distinct zeroes.
// The reordered triangle stream and all node bounds must survive exactly.
const soup = new Float32Array(128 * 128 * 18);
for (let i = 0; i < 128 * 128; i++) {
  const x = i % 128, z = Math.floor(i / 128);
  const a = [x, -0, z], b = [x, 0, z+1], c = [x+1, 0, z], d = [x+1, 0, z+1];
  soup.set([...a, ...b, ...c, ...c, ...b, ...d], i*18);
}
const mesh = () => new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(soup.slice(), 3));
const original = mesh();
const expected = MeshBVH.serialize(new MeshBVH(original), {cloneBuffers:false});
const reduced = mesh();
const actual = MeshBVH.serialize(await restoreTree(reduced), {cloneBuffers:false});
assert.deepEqual(actual.roots, expected.roots);
assert.equal(actual.index!.length, expected.index!.length);
const xyz = reduced.attributes.position.array;
assert.ok(xyz.byteLength < soup.byteLength / 2);
for (let i = 0; i < actual.index!.length; i++) {
  for (let j = 0; j < 3; j++) assert.equal(xyz[actual.index![i]*3+j], soup[expected.index![i]*3+j]);
}
console.log('Verified local collision tree and', actual.index!.length / 3, 'triangles');
