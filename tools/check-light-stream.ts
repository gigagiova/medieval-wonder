import './holes/dom-shim';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { setTimeout as delay } from 'node:timers/promises';
import * as T from 'three';
import { PIXELS, TILE, SIDE, RES, slot } from '../src/light-grid';
import { LightTiles } from '../src/light-tiles';
import { shared } from '../src/materials';

const buffers = new Set<ArrayBufferLike>();
const cells = new Map<number, number>();
const renderer = {
  domElement: document.createElement('canvas'),
  initRenderTarget() {},
  copyTextureToTexture(src: T.DataTexture, _dst: T.Texture, _area: null, at: T.Vector2) {
    buffers.add(src.image.data.buffer);
    cells.set(at.x / PIXELS + (SIDE * at.y) / PIXELS, src.image.data[0]);
  },
} as unknown as T.WebGLRenderer;
const target = new T.WebGLRenderTarget(RES, RES);
const id = (i: number, j: number) => 100 + i + j * 10;
let missing = false,
  requests = 0;
globalThis.fetch = async (input) => {
  requests++;
  const [x, z] = String(input).split('/').pop()!.split('.')[0].split('_').map(Number);
  if (missing) return new Response(null, { status: 404 });
  const data = new Uint8Array(PIXELS * PIXELS * 8);
  data[0] = id(x, z);
  return new Response(gzipSync(data));
};
const stream = new LightTiles(renderer, target, 'tiles');
async function at(x: number, z: number, uploads: number) {
  for (let i = 0; i < 200; i++) {
    stream.update(x * TILE, z * TILE);
    if (stream.uploads === uploads) break;
    await delay(5);
  }
  assert.equal(stream.uploads, uploads);
  assert.equal(cells.size, 16);
  const offset = shared.uLFOffset.value;
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const u = slot(i + offset.x * SIDE),
        v = slot(SIDE - j - 1 + offset.y * SIDE);
      assert.equal(cells.get(u + SIDE * v), id(x + i - 2, z + j - 2));
    }
}
await at(0, 0, 16);
await at(-1, 0, 20);
await at(-2, 1, 27);
assert.equal(requests, 27);
stream.prepare(-3 * TILE, TILE);
stream.prepare(-2 * TILE, TILE);
await delay(40);
assert.equal(stream.uploads, 27);
// A distant crossing can overwrite the field under the veil. Confirm that
// all 16 uploads reuse one scratch tile and publish only a complete window.
buffers.clear();
await stream.travel(6 * TILE, -3 * TILE);
assert.equal(stream.ready, false);
assert.equal(buffers.size, 1);
assert.equal(stream.uploads, 43);
await at(6, -3, 43);
await stream.travel(6 * TILE, -3 * TILE);
assert.equal(stream.uploads, 43);
const cancelled = stream.travel(0, 0);
await stream.travel(-2 * TILE, TILE);
await cancelled;
await at(-2, 1, 59);
missing = true;
assert(stream.update(-3 * TILE, TILE));
await delay(40);
assert(!stream.update(-4 * TILE, TILE));
assert.equal(shared.uLFBox.value.w, 0);
assert.equal(stream.uploads, 59);
console.log('Initial window, incremental shifts, cancelled transfer and missing tile passed.');
