// A triangle in every cluster, including those above bit 31.
import assert from 'node:assert/strict';
import * as T from 'three';
import { CL, NCL, clusterShown, newClusters, sortByCluster, addClustered, setClusterMask } from '../src/clusters';

const positions = new Float32Array(9 * NCL);
for (let c = 0; c < NCL; c++) {
  const x = c % CL, z = Math.floor(c / CL);
  positions.set([x, 0, z, x, 0, z + .4, x + .4, 0, z], c * 9);
}
const data = sortByCluster(positions, new Float32Array(positions.length), 0, 0, CL);
const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(data.pos, 3)));
const clusters = newClusters();
addClustered(clusters, mesh, data);
assert.ok(Number.isSafeInteger(clusters.mask));
for (let c = 0; c < NCL; c++) {
  assert.ok(clusterShown(-1, c) && clusterShown(2 ** NCL - 1, c));
  setClusterMask(clusters, 2 ** c);
  assert.equal(mesh.geometry.drawRange.count, 3);
  assert.equal(mesh.geometry.index!.getX(0), c * 3);
}
for (const mask of [0, 2 ** 48 + 2 ** 32 + 2 ** 31 + 1, 2 ** NCL - 1]) {
  setClusterMask(clusters, mask);
  const expected = Array.from({length: 3 * NCL}, (_, i) => i).filter(i =>
    Boolean(BigInt(mask) & (1n << BigInt(Math.floor(i / 3)))));
  const actual = mesh.geometry.index!.array.slice(0, mesh.geometry.drawRange.count);
  assert.deepEqual(Array.from(actual), expected);
}
console.log('Cluster visibility and draw ranges verified for', NCL, 'clusters');
