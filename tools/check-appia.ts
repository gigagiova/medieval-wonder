// Check the actual player capsule against the Appia in both directions.
import reference from './benevento/corso.json';
import { DECUMANUS, type P2 } from '../src/benevento/geo';
import { forumMarket } from '../src/benevento/monuments';
import { castellumAquae } from '../src/benevento/castellum-aquae';
import { worldTerrain } from '../src/displace';
import { distPolyline } from '../src/benevento/geo';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite } from '../src/displace';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
import { SITES } from '../src/benevento/sites';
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
const { lay, holes } = initLayout(),
  all = makeChunks(lay, holes);
const sideStreets = lay.streets.filter((s) => s.reference).map((s) => s.pts.map((p) => p.toArray()));
// Prevent both the previous winding detour and a formulaic straight grid.
const modern = reference.filter((r) => r.axis).flatMap((r) => r.pts) as P2[];
let samples = 0,
  close = 0,
  sum = 0;
for (let j = 1; j < DECUMANUS.length; j++) {
  const [x, z] = DECUMANUS[j - 1],
    dx = DECUMANUS[j][0] - x,
    dz = DECUMANUS[j][1] - z;
  const n = Math.hypot(dx, dz);
  for (let t = 0; t < n; t++) {
    const d = distPolyline(x + (dx * t) / n, z + (dz * t) / n, modern);
    samples++;
    sum += d;
    if (d < 1) close++;
  }
}
assert(close / samples > 0.68 && sum / samples < 3, 'urban alignment has drifted from the Corso');
assert.equal(sideStreets.length, 21);
assert(sideStreets.filter((pts) => pts.length > 2).length >= 19, 'side streets lost their intermediate bends');
for (const s of lay.streets)
  if (s.reference) {
    const source = reference.find((r) => r.osm === s.reference);
    assert(source && !source.axis);
    assert(distPolyline(s.pts[0].x, s.pts[0].y, DECUMANUS) < 0.01, 'disconnected branch ' + s.reference);
    for (const p of s.pts.slice(1)) assert(distPolyline(p.x, p.y, source.pts as P2[]) < 7, 'drift at ' + s.reference);
  }
const chunks = new Map(
  [...all].filter(([, it]) => distPolyline((it.i + 0.5) * CHUNK, (it.j + 0.5) * CHUNK, DECUMANUS) < CHUNK * 1.8 + 170),
);
const b = new Builder();
b.mode = 'collide';
for (const it of chunks.values()) buildChunk(b, it);
groundCollider(b, chunks, holes);
setSite(SITES.forum);
forumMarket(b);
setSite(SITES.castellumAquae);
castellumAquae(b);
setSite(null);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders, false)!);
const avenue = lay.streets.filter((s) => s.main);
assert.equal(avenue.length, 1);
assert.deepEqual(
  avenue[0].pts.map((p) => p.toArray()),
  DECUMANUS,
);
for (let j = 1; j < DECUMANUS.length; j++) {
  const [x, z] = DECUMANUS[j - 1],
    dx = DECUMANUS[j][0] - x,
    dz = DECUMANUS[j][1] - z;
  const length = Math.hypot(dx, dz);
  for (let s = 5; s < length - 5; s += 0.5)
    for (const offset of [-1.5, 0, 1.5]) {
      const u = x + (s * dx - offset * dz) / length,
        v = z + (s * dz + offset * dx) / length;
      assert(lay.r.main[lay.r.idx(u, v)] > 0, 'missing paving at ' + [u, v]);
    }
}
const player = new Player(mesh, new THREE.Vector3(), new THREE.PerspectiveCamera(), stub as unknown as HTMLElement);
let total = 0;
for (const lane of [DECUMANUS, [...DECUMANUS].reverse(), ...sideStreets]) {
  const [x, z] = lane[0];
  player.pos.set(x, worldTerrain(x, z) + 1.8, z);
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  let distance = 0;
  for (const [i, [px, pz]] of lane.slice(1).entries()) {
    distance += Math.hypot(px - lane[i][0], pz - lane[i][1]);
    const timeout = Math.ceil(Math.hypot(px - player.pos.x, pz - player.pos.z) * 20) + 120;
    let frames = 0;
    for (; frames < timeout; frames++) {
      const dx = px - player.pos.x,
        dz = pz - player.pos.z;
      if (Math.hypot(dx, dz) < 0.125) break;
      player.yaw = Math.atan2(-dx, -dz);
      player.keys.add('KeyW');
      player.update(1 / 60);
      assert(Math.abs(player.pos.y - worldTerrain(player.pos.x, player.pos.z) - 1.65) < 0.6, 'left ground');
    }
    player.keys.clear();
    assert(frames < timeout, 'stopped at ' + player.pos.toArray() + ' en route to ' + [px, pz]);
  }
  total += distance;
  console.log(lane[0], distance.toFixed(1), 'm walked');
}
console.log(total.toFixed(1), 'metres in total');
