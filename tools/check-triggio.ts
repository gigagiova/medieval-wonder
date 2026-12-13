// Walk all the proposed lanes with the game's player and terrain, including
// the lower connection to the established street near the theatre.
import { triggioPaths } from '../src/benevento/triggio';
import { westSites } from '../src/benevento/west';
import { worldTerrain } from '../src/displace';
import { ROADS } from '../src/benevento/sites';
import { distPolyline } from '../src/benevento/geo';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite } from '../src/displace';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
import { SITES } from '../src/benevento/sites';
import { buildSanModesto } from '../src/benevento/san-modesto';

const target = { addEventListener() {} };
const stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
const site = SITES.sanctusModestus;
const { lay, holes } = initLayout(),
  all = makeChunks(lay, holes);
const chunks = new Map(
  [...all].filter(([, it]) => Math.abs((it.i + 0.5) * CHUNK + 130) < 213 && Math.abs((it.j + 0.5) * CHUNK - 20) < 130),
);
const b = new Builder();
b.mode = 'collide';
for (const it of chunks.values()) buildChunk(b, it);
groundCollider(b, chunks, holes);
setSite(site);
buildSanModesto(b);
setSite(null);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders, false)!);

const courtyards = westSites.filter((p) => p.kind === 'house' && p.inhabited !== undefined);
assert.equal(courtyards.length, 32);
assert.equal(courtyards.filter((p) => p.inhabited).length, 16);
const reached = ROADS.map((r) => r.pts);
const remaining = new Set(triggioPaths);
while (remaining.size) {
  const size = remaining.size;
  for (const lane of remaining) {
    if (
      reached.some(
        (path) =>
          lane.some(([x, z]) => distPolyline(x, z, path) < 0.05) || path.some(([x, z]) => distPolyline(x, z, lane) < 0.05),
      )
    ) {
      reached.push(lane);
      remaining.delete(lane);
    }
  }
  assert(remaining.size < size, 'isolated lane');
}
const player = new Player(mesh, new THREE.Vector3(), new THREE.PerspectiveCamera(), stub as unknown as HTMLElement);
let total = 0;
for (const lane of triggioPaths) {
  const [x, z] = lane[0];
  player.pos.set(x, worldTerrain(x, z) + 1.8, z);
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  let distance = 0;
  for (const [i, [px, pz]] of lane.slice(1).entries()) {
    distance += Math.hypot(px - lane[i][0], pz - lane[i][1]);
    let frames = 0;
    for (; frames < 1100; frames++) {
      const dx = px - player.pos.x,
        dz = pz - player.pos.z;
      if (Math.hypot(dx, dz) < 0.125) break;
      player.yaw = Math.atan2(-dx, -dz);
      player.keys.add('KeyW');
      player.update(1 / 60);
      assert(Math.abs(player.pos.y - worldTerrain(player.pos.x, player.pos.z) - 1.65) < 0.6, 'left ground');
    }
    player.keys.clear();
    assert(frames < 1100, 'stopped at ' + player.pos.toArray() + ' en route to ' + [px, pz]);
  }
  total += distance;
  console.log(lane[0], distance.toFixed(1), 'm walked');
}
console.log(total.toFixed(1), 'metres in total');
