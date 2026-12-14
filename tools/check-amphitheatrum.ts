// node --import tsx tools/check-amphitheatrum.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { MeshBVH } from 'three-mesh-bvh';
import { westWear } from '../src/benevento/west';
import { fastTerrain, setSite, toLocalXZ } from '../src/displace';
import { siteToWorld, SITES } from '../src/benevento/sites';
import { rows } from '../src/benevento/amphitheatrum-plan';
import { amphitheatrum } from '../src/benevento/monuments';
import { groundCollider, initLayout, TOWN_TEX } from '../src/world';
import { CHUNK, makeChunks } from '../src/benevento/fabric';

const target = { addEventListener() {} };
const stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
const { Player } = await import('../src/player');
const site = SITES.amphitheatrum;
const b = new Builder(),
  proxy = new Builder();
proxy.mode = 'collide';
setSite(site);
amphitheatrum(b);
amphitheatrum(proxy);
setSite(null);
const positions = (builder: Builder) => mergeGeometries(builder.colliders)!.attributes.position.array;
const all = positions(b),
  colliding = positions(proxy);
assert.equal(all.length, colliding.length);
assert(
  all.every((x, j) => x === colliding[j]),
  'collision differs between builds',
);
let triangles = 0;
for (const parts of b.parts.values())
  for (const g of parts) {
    assert(g.attributes.position.array.every(Number.isFinite));
    triangles += g.attributes.position.count / 3;
  }
console.log({ triangles, collision: positions(b).length / 9 });
const { lay, holes } = initLayout();
const nearby = new Map(
  [...makeChunks(lay, holes)].filter(([, c]) => Math.hypot((c.i + 0.5) * CHUNK - site.x, (c.j + 0.5) * CHUNK - site.z) < 85),
);
groundCollider(b, nearby, holes);
const mesh = new T.Mesh(mergeGeometries(b.colliders)!);
const player = new Player(mesh, new T.Vector3(), new T.PerspectiveCamera(), stub as unknown as HTMLElement);

// Walk from the arena through each gate and climb all eight stairways
// with the actual capsule controller. No jumping or snapping to landings.
function walk(i: number, goal: number) {
  const t = (i * Math.PI) / 24;
  const at = (d: number) => siteToWorld(site, (27 + d) * Math.cos(t), (17 + d) * Math.sin(t));
  const [x, z] = at(-10),
    [u, v] = at(goal);
  player.resetInput();
  player.pos.set(x, fastTerrain(x, z) + 1.9, z);
  for (let j = 0; j < 30; j++) player.update(1 / 60);
  player.keys.add('KeyW');
  for (let j = 0; j < 720; j++) {
    const dx = player.pos.x - u,
      dz = player.pos.z - v;
    if (Math.hypot(dx, dz) < 0.18) return player.pos.y - 1.65;
    player.yaw = Math.atan2(dx, dz);
    player.update(1 / 60);
  }
  assert.fail('blocked at bay ' + i + ' near ' + player.pos.toArray());
}
for (const i of [0, 12, 24, 36]) assert(walk(i, 24) < 21);
// Some flights now end halfway up the bowl. Check the height of
// the last tread in each surviving run.
const flights = [
  [3, 3],
  [9, 19],
  [15, 12],
  [21, 6],
  [27, 19],
  [33, 5],
  [39, 19],
  [45, 3],
];
for (const [i, n] of flights) {
  const top = 1.35 + 0.78 * n + (n > 9 ? 1.65 : 0);
  const actual = walk(i, top - 0.38);
  assert(Math.abs(actual - (18.25 + 1.92 + 0.4 * n)) < 0.55, 'wrong stair height at ' + i + ' (' + actual + ')');
}
console.log('Four gates and eight stairways passed.');

// Follow the middle of the perimeter paving through every bay without
// resetting the player. Test both the standing and dismantled stretches.
const ringPoint = (j: number, d = 23) => {
  const t = (j * Math.PI) / 48;
  return siteToWorld(site, (27 + d) * Math.cos(t), (17 + d) * Math.sin(t));
};
const [x, z] = ringPoint(0);
player.resetInput();
player.pos.set(x, fastTerrain(x, z) + 1.9, z);
for (let j = 0; j < 30; j++) player.update(1 / 60);
player.keys.add('KeyW');
for (let j = 1; j <= 96; j++) {
  const [u, v] = ringPoint(j);
  for (let frame = 0; frame < 180; frame++) {
    const dx = player.pos.x - u,
      dz = player.pos.z - v;
    if (Math.hypot(dx, dz) < 0.16) break;
    player.yaw = Math.atan2(dx, dz);
    player.update(1 / 60);
  }
  assert(Math.hypot(player.pos.x - u, player.pos.z - v) < 0.16, 'perimeter blocked at ' + j);
}
console.log('One full lap of the paved circuit passed.');

// Probe the centre of every flag and edging stone on the actual rendered
// mesh. A clear route alone would also pass if a whole bay lacked paving.
const flags = new MeshBVH(mergeGeometries([...b.parts.get('block')!, ...b.parts.get('limestone')!])!);
const turf = new Uint8Array(TOWN_TEX.w * TOWN_TEX.h * 4).fill(193);
westWear(turf, TOWN_TEX);
const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
// The bed is continuous. Probe the actual stone crowns (eight sectors
// of three triangles per flag), independently of the bedding grid.
setSite(site);
let stones = 0;
for (const ground of [...b.parts.get('block')!, ...b.parts.get('limestone')!]) {
  if (ground.name !== 'arena-paving') continue;
  const v = ground.getAttribute('position');
  assert.equal(v.count % 72, 0);
  for (let i = 0; i < v.count; i += 72) {
    const px = v.getX(i), pz = v.getZ(i);
    const [u, w] = toLocalXZ(px, pz, []);
    if (Math.hypot(u / 48, w / 38) < 1) continue;
    const h = fastTerrain(px, pz);
    ray.origin.set(px, h + 0.4, pz);
    assert(flags.raycastFirst(ray, T.FrontSide, 0, 0.4), 'missing perimeter flag at ' + [px, pz]);
    const o = (Math.floor(pz - TOWN_TEX.z0) * TOWN_TEX.w + Math.floor(px - TOWN_TEX.x0)) * 4;
    assert.equal(turf[o + 2], 0, 'grass under paving at ' + [px, pz]);
    stones++;
  }
}
setSite(null);
// Counts along the inner edge of each course, including the kerb.
assert.equal(stones, 262 + 266 + 270 + 270 + 276 + 288, 'incomplete perimeter paving');
console.log(stones, 'perimeter stones verified across all 48 bays.');

// Trace all the flights on a single continuous stone mesh, including the
// curved transition onto each landing. Collision ramps alone cannot catch
// an open joint, a reversed riser or an isolated step with a second finish.
const treadSurfaces = b.parts
  .get('block')!
  .filter((g) => g.attributes.position.count > 12000)
  .map((g) => new MeshBVH(g.clone()));
const through = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
let flightMesh: MeshBVH | undefined;
for (const [i, n] of flights) {
  const t = (i * Math.PI) / 24;
  const top = 1.35 + 0.78 * n + (n > 9 ? 1.65 : 0);
  for (const side of [-0.24, 0, 0.24]) {
    for (let d = -2; d < top - 0.48; d += 0.035) {
      const [x, z] = siteToWorld(
        site,
        (27 + d) * Math.cos(t) - side * Math.sin(t),
        (17 + d) * Math.sin(t) + side * Math.cos(t),
      );
      through.origin.set(x, 34, z);
      if (!flightMesh) flightMesh = treadSurfaces.find((s) => s.raycastFirst(through, T.FrontSide));
      const hit = flightMesh?.raycastFirst(through, T.FrontSide);
      assert(hit && hit.point.y > 18.25 + 1.92 + Math.min(0, d) * 0.53 - 0.38, 'stair surface gap at ' + [i, d, side]);
    }
  }
}
console.log('All flights and landings share an unbroken stone surface.');

// Look in from the paved circuit at both storeys. Ignore empty openings
// and stop at the back of the facade, before the seats and inner vaults.
const facade = (['brick', 'block', 'bigstone', 'rubble'] as const).map((material) => ({
  material,
  tree: new MeshBVH(mergeGeometries(b.parts.get(material)!)!),
}));
const sight = new T.Ray();
for (const upper of [false, true]) {
  let brick = 0,
    hits = 0;
  for (let j = 0; j < 48 * 16; j++) {
    const a = ((j + 0.5) * Math.PI) / (24 * 16);
    const [x, z] = siteToWorld(site, 50 * Math.cos(a), 40 * Math.sin(a));
    const [u, v] = siteToWorld(site, 47 * Math.cos(a), 37 * Math.sin(a));
    sight.direction.set(u - x, 0, v - z).normalize();
    const base = upper ? 18.25 + 9.52 : fastTerrain(x, z);
    const end = 18.25 + (upper ? 14.32 : 9.52);
    for (let h = base + 0.15; h < end; h += 0.3) {
      sight.origin.set(x, h, z);
      let distance = 3.22,
        fired = false;
      for (const { material, tree } of facade) {
        const hit = tree.raycastFirst(sight, T.FrontSide, 1.65, distance);
        if (!hit) continue;
        distance = hit.distance;
        fired = material === 'brick';
      }
      if (distance < 3.22) hits++;
      if (fired) brick++;
    }
  }
  assert(hits && brick / hits > 0.65, 'brick should dominate each storey of the facade');
  console.log(upper ? 'Upper' : 'Lower', 'arcade brick samples', brick, '/', hits);
}

// The collider behind each intact bank used to have no visible face.
// Cast from the gallery through the wall plane, allowing for the upper
// courses' lean. Exclude the four passages below the vault crowns.
const masonry = new MeshBVH(mergeGeometries(b.parts.get('rubble')!)!);
const sightline = new T.Ray();
let samples = 0;
for (const [i, count] of rows.entries()) {
  if (count !== 19) continue;
  const a = (i * Math.PI) / 24;
  for (const side of [-0.78, -0.4, 0, 0.4, 0.78]) {
    const at = (d: number) =>
      siteToWorld(
        site,
        (27 + d) * (Math.cos(a) * Math.cos(Math.PI / 48) - side * Math.sin(a) * Math.sin(Math.PI / 48)),
        (17 + d) * (Math.sin(a) * Math.cos(Math.PI / 48) + side * Math.cos(a) * Math.sin(Math.PI / 48)),
      );
    const [x, z] = at(19.15),
      [tx, tz] = at(17);
    sightline.direction.set(tx - x, 0, tz - z).normalize();
    const bottom = i % 12 === 0 ? 4.95 : fastTerrain(x, z) - 18.25 + 0.15;
    for (let h = bottom; h < 9.2; h += 0.2) {
      sightline.origin.set(x, 18.25 + h, z);
      assert(masonry.raycastFirst(sightline, T.FrontSide, 0, 2.65), 'open gallery back at ' + [i, side, h]);
      samples++;
    }
  }
}
console.log(samples, 'front-facing gallery samples verified.');
