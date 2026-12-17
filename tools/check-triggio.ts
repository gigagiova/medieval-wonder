import { cellaruloBeds } from '../src/benevento/cellarulo-streets';
import { atCellarulo, pottersWay } from '../src/benevento/cellarulo-plan';
// Walk all the proposed lanes with the game's player and terrain, including
// the lower connection to the established street near the theatre.
import { triggioPaths, courtPlan, inset } from '../src/benevento/triggio';
import { westSites } from '../src/benevento/west';
import { buildForum } from '../src/benevento/forum';
import { streetHeight } from '../src/benevento/forum-levels';
import { ROADS } from '../src/benevento/sites';
import { distPolyline } from '../src/benevento/geo';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite } from '../src/displace';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
import { casaCampi } from '../src/benevento/casa-campi';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { buildSanModesto } from '../src/benevento/san-modesto';

import { theatrum } from '../src/benevento/theatrum';
import { westFrontages, westPaths } from '../src/benevento/west-plan';
import { amphitheatrum } from '../src/benevento/monuments';
import { quadragintaRuins } from '../src/benevento/porticus';
import { buildBaths } from '../src/baths';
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
  [...all].filter(
    ([, it]) =>
      (Math.abs((it.i + 0.5) * CHUNK + 300) < 470 && Math.abs((it.j + 0.5) * CHUNK + 155) < 350) ||
      cellaruloBeds.some(path=>distPolyline((it.i+.5)*CHUNK,(it.j+.5)*CHUNK,path)<CHUNK*1.1) ||
      distPolyline((it.i + 0.5) * CHUNK, (it.j + 0.5) * CHUNK, pottersWay) < CHUNK * 1.6,
  ),
);
const b = new Builder();
b.mode = 'collide';
for (const it of chunks.values()) buildChunk(b, it);
groundCollider(b, chunks, holes);
// The terrain is cut at the fork. Include the same terrace the player walks on.
buildForum(b);
setSite(site);
buildSanModesto(b);
setSite(SITES.theatrum);
theatrum(b);
setSite(SITES.thermae);
buildBaths(b, new THREE.Scene());
setSite(SITES.casaCampi);
casaCampi(b);
setSite(SITES.amphitheatrum);
amphitheatrum(b);
setSite(SITES.quadraginta);
quadragintaRuins(b);
setSite(null);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders, false)!);

const rows = westSites.filter((p) => p.kind === 'insula');
const plots = rows.flatMap((p) => courtPlan(p.w, p.d, p.lots!, p.seed, !!p.inhabited));
assert(plots.length > 650);
assert.equal(plots.filter((q) => q.home).length, 26);
assert(plots.length - rows.length >= 390, 'too few shared partitions');
// Compare both sides of the principal lanes and theatre connections. Shoot a
// five-metre perpendicular at half-metre intervals. Count plot area,
// including open yards, excluding the clearance margins of the bake.
const envelopes = rows.map((p) => {
  const half = new THREE.Vector3(p.w / 2 - inset, 1, p.d / 2 - inset);
  const inverse = new THREE.Matrix4().makeRotationY(p.ry).setPosition(p.x, 0, p.z).invert();
  return { inverse, box: new THREE.Box3(half.clone().negate(), half) };
});
let span = 0,
  near = 0;
const ray = new THREE.Ray(),
  local = new THREE.Ray(),
  hit = new THREE.Vector3();
for (const path of triggioPaths.slice(0, 7))
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      dx = path[i][0] - x,
      dz = path[i][1] - z;
    const length = Math.hypot(dx, dz),
      n = Math.ceil(2 * length);
    for (let j = 0; j < n; j++)
      for (const side of [-1, 1]) {
        const t = (j + 0.5) / n;
        ray.origin.set(x + dx * t, 0, z + dz * t);
        ray.direction.set((-side * dz) / length, 0, (side * dx) / length);
        span += length / n;
        if (
          envelopes.some(({ inverse, box }) => {
            local.copy(ray).applyMatrix4(inverse);
            return local.intersectBox(box, hit) && hit.distanceToSquared(local.origin) <= 25;
          })
        )
          near += length / n;
      }
  }
console.log(near.toFixed(1), 'of', span.toFixed(1), 'metres with nearby plots');
assert(near / span > 0.55, 'street frontages too sparse');
const reached = ROADS.map((r) => r.pts);
const remaining = new Set(westPaths);
while (remaining.size) {
  const size = remaining.size;
  for (const lane of remaining) {
    if (
      reached.some(
        (path) =>
          lane.some(([x, z]) => distPolyline(x, z, path) < 0.05) ||
          path.some(([x, z]) => distPolyline(x, z, lane) < 0.05),
      )
    ) {
      reached.push(lane);
      remaining.delete(lane);
    }
  }
  assert(remaining.size < size, 'isolated lane ' + JSON.stringify([...remaining]));
}
const player = new Player(mesh, new THREE.Vector3(), new THREE.PerspectiveCamera(), stub as unknown as HTMLElement);
let total = 0;
const approach = ROADS.find((r) => r.name === 'Via ad Pontem Leprosum')!.pts;
// Start at the travel point, inspect both yards and then enter the
// tower. Each stop uses the player position for the matching E prompt.
const findWalk = [
  [0, 21],
  [0, 13],
  [4, 13],
  [5.5, 14.9],
  [3, 13.5],
  [-6.36, 14.52],
  [-5.73, 17.88],
  [-12.83, 17.2],
  [-12.83, 13.8],
  [-12.83, 17.2],
  [-5.73, 17.88],
  [-6.36, 14.52],
  [-3, 13],
  [-1.5, 3.14],
  [-1, 4.3],
  [-6, 4.3],
  [-6, -0.48],
  [-6.64, -2.8],
].map(([u, v]) => atCellarulo(u, v));
// Walk from the foot of the Thermae steps to the travel point. Check both
// streetside arches, the transverse arch, the inscription and the grave aisle.
const campiWalk = [
  siteToWorld(SITES.thermae, -12, 29.5),
  [-395, -117], [-414, -117],
  ...[[-7, -8.7], [-.5, -9], [-.5, -2.2], [1.32, -2.2], [-6.9, -2.2],
      [-13.5, -1.88], [-6.9, -2.2], [-6.9, -9]].map(([u,v]) => siteToWorld(SITES.casaCampi,u,v)),
];
for (const lane of [campiWalk, ...westFrontages, approach, pottersWay.slice().reverse(), findWalk]) {
  const [x, z] = lane[0];
  player.pos.set(x, streetHeight(x, z) + 1.8, z);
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
      assert(
        Math.abs(player.pos.y - streetHeight(player.pos.x, player.pos.z) - 1.65) < 0.6,
        'left ground at ' + player.pos.toArray(),
      );
    }
    player.keys.clear();
    assert(frames < timeout, 'stopped at ' + player.pos.toArray() + ' en route to ' + [px, pz]);
  }
  total += distance;
  console.log(lane[0], distance.toFixed(1), 'm walked');
}
console.log(total.toFixed(1), 'metres in total');

// Approach from outside and cross each threshold, including both sides of
// the shared walls. Check the centreline with the normal player radius.
let entries = 0;
for (const p of rows) {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  for (const q of courtPlan(p.w, p.d, p.lots!, p.seed, !!p.inhabited)) {
    const u = q.door,
      v = q.depth / 2 + 1.55;
    const x = p.x + u * c + v * s,
      z = p.z - u * s + v * c;
    player.pos.set(x, streetHeight(x, z) + 1.8, z);
    for (let i = 0; i < 20; i++) player.update(1 / 60);
    player.yaw = p.ry;
    player.keys.add('KeyW');
    for (let i = 0; i < 55; i++) player.update(1 / 60);
    player.keys.clear();
    const dx = player.pos.x - x,
      dz = player.pos.z - z;
    assert(
      -dx * s - dz * c > 2.75 && Math.abs(dx * c - dz * s) < 0.34,
      'blocked court ' + [p.seed, q.key, x, z, dx, dz],
    );
    entries++;
  }
}
console.log(entries, 'doors traversed');
