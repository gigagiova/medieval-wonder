// node --import tsx tools/check-optimizations.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { FabricStream } from '../src/benevento/stream';
import { CHUNK, chunkKey, type ChunkItems } from '../src/benevento/fabric';
import { Builder } from '../src/builder';
import { Acc } from '../src/arch/kit';
import { tiledGable } from '../src/arch/roof';
import { compact } from '../src/vertex-index';
import {
  NCL,
  CL,
  sortByCluster,
  newClusters,
  addClustered,
  setClusterMask,
  clustersWhole,
} from '../src/clusters';
import { ShaftPass } from '../src/shafts';
import { shared } from '../src/materials';
import { poolAdd, poolFlush, poolAll, poolRestore, setPoolTarget, poolInfo, trimEmptyPages } from '../src/benevento/pool';

// Identical positions split on flat normals, material boundaries, UV seams and signed zero.
const v = {
  pos: new Float32Array(18),
  nor: new Int8Array(18),
  ids: new Uint8Array(6),
  uv: new Float32Array(12),
};
v.pos[3] = -0;
v.nor[6] = -127;
v.ids[3] = 255;
v.uv[8] = 0.125;
const seam = compact(v);
assert.deepEqual([...seam.refs], [0, 1, 2, 3, 4, 0]);
assert(Object.is(seam.pos[3], -0));
assert.equal(seam.ids![3], 255);
assert.equal(seam.nor[6], -127);
assert.equal(seam.uv![8], 0.125);
assert.equal(compact(seam), seam);
for (const n of [65535, 65536]) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos[3 * i] = i;
  const { refs } = compact({ pos, nor: new Int8Array(pos.length) });
  assert.equal(refs.BYTES_PER_ELEMENT, n === 65535 ? 2 : 4);
  assert.equal(refs[n - 1], n - 1);
}

// Two adjacent triangles per cluster with two shared vertices.
const pos = new Float32Array(NCL * 18);
for (let i = 0; i < NCL; i++) {
  const x = i % CL,
    z = Math.floor(i / CL);
  pos.set([x, 0, z, x, 0, z + 0.5, x + 0.5, 0, z, x + 0.5, 0, z, x, 0, z + 0.5, x + 0.5, 0, z + 0.5], i * 18);
}
const raw = sortByCluster(pos, new Int8Array(pos.length), 0, 0, CL);
const data = compact({ ...raw, nor: raw.nor as Int8Array });
const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(data.pos, 3));
const cl = newClusters();
addClustered(cl, new T.Mesh(g), data);
const gpu = data.refs.slice();
let seed = 42;
for (let frame = 0; frame < 500; frame++) {
  let mask = 0;
  const expected: number[] = [];
  for (let c = 0; c < NCL; c++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    if (seed < 0x80000000) continue;
    mask += 2 ** c;
    expected.push(...data.refs.subarray(c * 6, c * 6 + 6));
  }
  setClusterMask(cl, mask);
  const index = g.index!;
  if (frame % 5 === 0) {
    clustersWhole(cl, true);
    assert.deepEqual(g.index!.array, data.refs);
    assert.equal(g.drawRange.count, pos.length / 3);
    clustersWhole(cl, false);
    assert.equal(g.index, index);
  }
  // Simulate skipped draws. Apply only what Three would submit.
  if (frame % 3 === 0) continue;
  for (const { start, count } of index.updateRanges)
    gpu.set(index.array.subarray(start, start + count), start);
  index.clearUpdateRanges();
  assert.deepEqual([...gpu.subarray(0, g.drawRange.count)], expected);
}

// More references than capacity, then eviction, reallocation and a light pass.
const scene = new T.Scene();
let buffers = 0;
const gl = {
  createBuffer: () => ({ id: ++buffers }),
  bindBuffer() {},
  bufferData() {},
  bufferSubData() {},
  copyBufferSubData() {},
  deleteBuffer() {},
};
setPoolTarget({ getContext: () => gl } as unknown as T.WebGLRenderer, scene);
const repeats = 6000;
const count = data.count.slice();
count.fill(0);
count[0] = 6 * repeats;
const dense = {
  ...data,
  m: 'roof' as const,
  count,
  refs: Uint16Array.from({ length: 6 * repeats }, (_, i) => data.refs[i % 6]),
};
const first = poolAdd([dense]),
  second = poolAdd([dense]);
const vertexBuffers = buffers;
const initialBytes = poolInfo().reservedBytes;
trimEmptyPages();
assert.equal(scene.children.length, 1);
first.show(1);
poolFlush();
const mesh = scene.children[0] as T.Mesh;
assert.equal(mesh.geometry.drawRange.count, count[0]);
const visibleBytes = poolInfo().reservedBytes;
assert(visibleBytes > initialBytes);
poolAll(() => true);
assert(poolInfo().reservedBytes > visibleBytes);
assert.equal(buffers, vertexBuffers, 'Growing a visible index must keep the original vertex buffers');
assert.equal(mesh.geometry.drawRange.count, count[0] * 2);
assert.equal(mesh.geometry.index!.getX(count[0]), data.pos.length / 3);
poolRestore();
assert.equal(mesh.geometry.drawRange.count, count[0]);
first.free();
second.show(1);
poolFlush();
const third = poolAdd([dense]);
third.show(1);
poolFlush();
assert.equal(mesh.geometry.index!.getX(count[0]), 0);
second.free();
third.free();
poolFlush();
assert.equal(poolInfo().verts, 0);
assert.equal(mesh.visible, false);
trimEmptyPages();
assert.equal(poolInfo().reservedBytes, 0);
assert.equal(scene.children.length, 0);
const reloaded = poolAdd([dense]);
reloaded.show(1);
poolFlush();
assert.equal((scene.children[0] as T.Mesh).geometry.drawRange.count, count[0]);
reloaded.free();
trimEmptyPages();

// Only a fully underground view may skip the volumetric pass.
const rt = new T.WebGLRenderTarget(8, 8);
const shafts = new ShaftPass(new T.PerspectiveCamera(), () => rt.texture, new T.DirectionalLight());
for (const under of [0, 0.5, 0.999, 1, 0.999, 0]) {
  let calls = 0;
  shared.uUnder.value = under;
  shafts.render(
    {
      setRenderTarget() {},
      render() {
        calls++;
      },
    } as unknown as T.WebGLRenderer,
    rt,
    rt,
  );
  assert.equal(calls, under === 1 ? 1 : 2);
}
console.log(
  'Verified vertex seams, index widths, 500 masks, deferred uploads, light passes, page reuse and underground transitions.',
);

// The grove still runs its builder for collision and props when the straw
// surface (including its UVs) is already supplied by the compiled pack.
for (const baked of [false, true]) {
  const b = new Builder();
  if (baked) b.bakedCells = [];
  tiledGable(b, new Acc(), 5.9, 4.6, 2.06, 0, 2.34, 0, 0, .39, { gableMat: null, thatch: true, sag: .1 });
  const straw = b.parts.get('thatch')?.at(-1);
  if (baked) assert.equal(straw, undefined);
  else assert.equal(straw!.attributes.uv.count, straw!.attributes.position.count);
}

// Two disjoint districts, with both a full street and its hidden middle
// detail. At the yield before constructing the destination neither district
// should occupy the town pool, even when travelling in reverse map order.
const worker = globalThis.Worker;
Object.assign(globalThis, { Worker: class {
  onmessage!: (msg: unknown) => void;
  postMessage({items, mid}: {items: ChunkItems; mid?: boolean}) {
    queueMicrotask(() => this.onmessage({data: {key: items.key, mid, ms: 1, baked: [dense], lamps: [], flames: []}}));
  }
}});
const items = new Map<number, ChunkItems>();
for (const i of [0, 24]) {
  const key = chunkKey(i, 0);
  items.set(key, {key, i, j: 0, lots: [], bridges: [], plots: [], wells: [], walls: [], towers: [], gates: [], holes: []});
}
const stream = new FabricStream(scene, items, [], [], []);
globalThis.Worker = worker;
for (const i of [24, 0, 24]) {
  const eye = new T.Vector3((i+.5)*CHUNK, 0, CHUNK/2);
  const transition = stream.prepareTravel(eye);
  assert.equal(poolInfo().reservedBytes, 0);
  await transition;
  stream.update(eye);
  await new Promise(resolve => setTimeout(resolve, 0));
  stream.update(eye);
  assert.equal(stream.stats.ready, 1);
  assert.equal(stream.stats.mid, 1);
  const resident = stream.chunks.get(chunkKey(i, 0))!.cell;
  assert(resident);
  await stream.prepareTravel(eye);
  assert.equal(stream.chunks.get(chunkKey(i, 0))!.cell, resident);
}
console.log('Full and hidden street buffers released before each distant landing, retained for nearby travel.');
