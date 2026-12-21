// Run in a fresh process. Game generation has module-level random streams.
import './holes/dom-shim';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptEncoder as encoder, MeshoptDecoder } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { loadForest } from '../src/forest';
import { loadProps } from '../src/props';
import { buildWorld } from '../src/world';
import { mat, MAT, type MatName } from '../src/materials';
import { compact } from '../src/vertex-index';
import {
  fingerprint,
  readStreets,
  readSurfaces,
  readTree,
  restoreTree,
  type Streets,
} from '../src/world-pack';

const directory = process.argv[2];
assert(directory);
// Texture pixels and the live worker pool aren't needed for mesh generation.
globalThis.Worker = class {} as typeof Worker;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 }) as ImageBitmap;
T.TextureLoader.prototype.loadAsync = async () => new T.Texture();
const bytes = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const json = (x: unknown) => Buffer.from(JSON.stringify(x));
const pack = (chunks: Uint8Array[]) => {
  const parts = chunks.flatMap((chunk) => {
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(chunk.byteLength);
    return [prefix, chunk];
  });
  const out = Buffer.concat(parts);
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.length) as ArrayBuffer;
};
function write(key: string, data: ArrayBuffer) {
  const compressed = gzipSync(new Uint8Array(data), { level: 4 });
  writeFileSync(join(directory, key + '.bin'), compressed);
  console.log(key, compressed.length, 'bytes');
}

await Promise.all([loadForest(), loadProps(), encoder.ready, MeshoptDecoder.ready]);
const scene = new T.Scene();
// Keep the runtime decoder's scratch space near the largest landmark
// section. Block boundaries have no effect on vertex or triangle order.
const block = 65536;
function sectionsOf(array: Float32Array | Uint32Array, stride: number) {
  const data = bytes(array);
  const chunks: Uint8Array[] = [];
  for (let pos = 0; pos < data.length; pos += block * stride) {
    const slice = data.subarray(pos, pos + block * stride);
    const count = slice.length / stride;
    chunks.push(array instanceof Float32Array
      ? encoder.encodeVertexBuffer(slice, count, stride)
      : encoder.encodeIndexSequence(slice, count, stride));
  }
  return chunks;
}
function saveStreets({ positions, seeds }: Streets) {
  const count = positions.length / 3;
  const data = pack([json({ count, seeds, block }), ...sectionsOf(positions, 12)]);
  assert.deepEqual(readStreets(data).positions, positions);
  write('streets', data);
}
const { cells, collider } = await buildWorld(scene, undefined, { compile: saveStreets });
const sections: Uint8Array[] = [];
const materials = new Map((Object.keys(MAT) as MatName[]).map((m) => [mat(m), m]));
const header = cells.map((cell) => ({
  key: cell.key,
  parts: cell.clusters!.parts.map((p) => {
    const g = p.mesh.geometry,
      a = g.attributes;
    const n = a.position.count,
      material = materials.get(p.mesh.material as T.MeshStandardMaterial);
    assert(material);
    const refs = p.full.array;
    const packed = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) {
      packed[4 * i] = a.normal.array[3 * i];
      packed[4 * i + 1] = a.normal.array[3 * i + 1];
      packed[4 * i + 2] = a.normal.array[3 * i + 2];
      packed[4 * i + 3] = a.matId?.array[i] ?? 0;
    }
    const bounds = new Float32Array(p.count.length * 6);
    cell.clusters!.boxes.forEach((box, i) => {
      if (!box) {
        bounds[6 * i] = Infinity;
        return;
      }
      box.min.toArray(bounds, i * 6);
      box.max.toArray(bounds, i * 6 + 3);
    });
    sections.push(
      bytes(p.count),
      bytes(bounds),
      encoder.encodeVertexBuffer(bytes(a.position.array), n, 12),
      encoder.encodeVertexBuffer(bytes(packed), n, 4),
    );
    if (a.uv) sections.push(encoder.encodeVertexBuffer(bytes(a.uv.array), n, 8));
    sections.push(encoder.encodeIndexSequence(bytes(refs), refs.length, refs.BYTES_PER_ELEMENT));
    return { material, n, length: refs.length, ids: !!a.matId, uv: !!a.uv };
  }),
}));
const encoded = pack([json(header), ...sections]);
const decoded = readSurfaces(encoded);
let corners = 0,
  vertexCount = 0;
cells.forEach((cell, i) => {
  const target = decoded[i];
  assert.equal(cell.key, target.key);
  assert.deepEqual(cell.box, target.box);
  assert.deepEqual(cell.clusters!.boxes, target.clusters!.boxes);
  cell.clusters!.parts.forEach((p, j) => {
    const q = target.clusters!.parts[j];
    assert.equal(p.mesh.material, q.mesh.material);
    assert.deepEqual(p.full.array, q.full.array);
    assert.deepEqual(p.start, q.start);
    assert.deepEqual(p.count, q.count);
    for (const [name, a] of Object.entries(p.mesh.geometry.attributes))
      assert.deepEqual(bytes(a.array), bytes(q.mesh.geometry.attributes[name].array));
    corners += p.full.count;
    vertexCount += p.mesh.geometry.attributes.position.count;
  });
});
console.log('Verified landmark records', corners, '->', vertexCount);
write('surfaces', encoded);

// Preserve BVH triangle order and leaf offsets. Only remap identical position
// records, after the partitioner has finished permuting the original index.
const g = collider.geometry,
  original = g.attributes.position.array as Float32Array;
const data = MeshBVH.serialize(new MeshBVH(g), { cloneBuffers: false });
const order = data.index as Uint32Array;
const remap = compact({ pos: original.slice(), nor: new Int8Array(original.length) });
const unique = new Uint32Array(remap.pos.length / 3);
const refs = new Uint32Array(order.length);
for (let i = 0, next = 0; i < order.length; i++) {
  if (remap.refs[i] === next) unique[next++] = i;
  refs[i] = remap.refs[order[i]];
}
const tree = pack([
  json({
    fingerprint: await fingerprint(original.buffer as ArrayBuffer),
    block,
    count: refs.length,
    unique: unique.length,
    roots: data.roots.length,
  }),
  ...sectionsOf(unique, 4),
  ...sectionsOf(refs, 4),
  ...data.roots.map((b) => new Uint8Array(b)),
]);
const restored = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(original.slice(), 3));
const bvh = await restoreTree(restored, readTree(tree));
const recovered = MeshBVH.serialize(bvh, { cloneBuffers: false });
assert.deepEqual(recovered.roots, data.roots);
assert.deepEqual(recovered.index, refs);
for (let i = 0; i < order.length; i++)
  for (let k = 0; k < 3; k++)
    if (original[3 * order[i] + k] !== restored.attributes.position.array[3 * refs[i] + k])
      throw Error('Collision vertex mismatch');
console.log('Verified collision records', order.length, '->', unique.length);
write('tree', tree);
