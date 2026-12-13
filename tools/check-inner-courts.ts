// Cross every new courtyard threshold using the game collider.
import { courtPlan } from '../src/benevento/triggio';
import { innerCourt } from '../src/benevento/frontages';
import { worldTerrain } from '../src/displace';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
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
const { lay, holes } = initLayout();
const rows = lay.plots.flatMap((p) => innerCourt(p.frontage, p.seed) ?? []);
const chunks = new Map(
  [...makeChunks(lay, holes)].filter(([, it]) =>
    rows.some(
      (p) => Math.abs((it.i + 0.5) * CHUNK - p.x) < CHUNK + 24 && Math.abs((it.j + 0.5) * CHUNK - p.z) < CHUNK + 24,
    ),
  ),
);
const b = new Builder();
b.mode = 'collide';
for (const it of chunks.values()) buildChunk(b, it);
groundCollider(b, chunks, holes);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders, false)!);
const player = new Player(mesh, new THREE.Vector3(), new THREE.PerspectiveCamera(), stub as unknown as HTMLElement);
// Approach from outside and cross each threshold, including both sides of
// the shared walls. Check the centreline with the normal player radius.
let entries = 0;
for (const p of rows) {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  for (const q of courtPlan(p.w, p.d, p.lots!, p.seed, !!p.inhabited, p.repairs)) {
    const u = q.door,
      v = q.depth / 2 + 1.05;
    const x = p.x + u * c + v * s,
      z = p.z - u * s + v * c;
    player.vel.set(0, 0, 0);
    player.pos.set(x, worldTerrain(x, z) + 1.8, z);
    for (let i = 0; i < 20; i++) player.update(1 / 60);
    player.yaw = p.ry;
    player.keys.add('KeyW');
    let crossed = false;
    const forward = () => -(player.pos.x - x) * s - (player.pos.z - z) * c;
    for (let i = 0; i < 47; i++) {
      player.update(1 / 60);
      const advance = forward();
      // Check the full capsule as the centre passes the street wall.
      if (Math.abs(advance - 1.05) < 0.36) {
        const deviation = Math.abs((player.pos.x - x) * c - (player.pos.z - z) * s);
        assert(deviation + 0.35 < q.half, 'missed entrance ' + [p.seed, q.key, deviation, q.half]);
        crossed = true;
      }
    }
    player.keys.clear();
    assert(crossed && forward() > 2.32, 'blocked court ' + [p.seed, q.key, x, z, forward()]);
    entries++;
  }
}
console.log(entries, 'doors traversed');
