// node --import tsx tools/check-votum.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from '../src/materials';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { oxShelter } from '../src/benevento/ox-shelter';
import { OX_SITE, SITES } from '../src/benevento/sites';
import { nux } from '../src/benevento/votum';
import { PLACED } from '../src/benevento/readables';
import { LORE, VIPER_TRAIL } from '../src/benevento/lore';

const site = SITES.nux;
const datum = fastTerrain(site.x + 4, site.z - 9);
const point = (x: number, y: number, z: number) => new T.Vector3(site.x + x, datum + y, site.z + z);
const b = new Builder();
setSite(site);
nux(b);
assert.equal(b.absY, null);
assert.equal(VIPER_TRAIL[0], 'nux');
assert(!PLACED.some((p) => p.id === 'oxVow'));
assert(!b.parts.has('granite'));
for (const id of ['nux', 'votum']) {
  assert(LORE[id]);
  assert.equal(PLACED.filter((p) => p.id === id).length, 1);
}
b.collideShape(new T.PlaneGeometry(34, 38, 68, 76).rotateX(-Math.PI / 2), 'ground');
setSite(null);
// All three standing oil lamps, the doorway lamp, the six hanging
// cups and both candlesticks should touch their rendered flames.
const fixtures = new MeshBVH(
  mergeGeometries((['charcoal', 'iron', 'horn'] as const).flatMap((m) => b.parts.get(m) ?? [])),
);
assert.equal(b.flames.length, 12);
for (const { pos } of b.flames) {
  const hit = fixtures.closestPointToPoint(pos);
  assert(hit && hit.distance < 0.03, 'Detached flame at ' + pos.toArray() + ' by ' + hit?.distance);
}
const walls = new MeshBVH(mergeGeometries([...b.parts.values()].flat()));
const up = new T.Vector3(0, 1, 0);
let probes = 0;
for (let x = 0.5; x < 8.75; x += 0.07)
  for (let z = -2.1; z < 2.1; z += 0.07) {
    if (x > 7 && Math.hypot(Math.max(x - 7.4, 0), z) > 1.29) continue;
    const ray = new T.Ray(point(x, 1.85, z - 9), up);
    assert(walls.raycastFirst(ray, T.FrontSide), 'Open roof at ' + [x, z]);
    probes++;
  }
for (const x of [1, 4, 6])
  for (let z = -1; z <= 1; z += 0.025)
    for (let dy = 0.02; dy < 1.15; dy += 0.025) {
      const ray = new T.Ray(point(x, 1.8, -9), new T.Vector3(1, dy, z).normalize());
      // The barred openings are slit windows high in the long walls.
      if (Math.abs(z) * (7.4 - x) > 1.7) continue;
      assert(walls.raycastFirst(ray, T.FrontSide), 'Gap at apse ' + [x, z, dy]);
      probes++;
    }
console.log('Ceiling and apse rays', probes);
// Check the actual GPU-bound attributes. Losing the UVs when joining
// the cells would leave a perfectly closed but blank apse.
const { cells, collider } = b.build(new T.Scene());
const painted = cells.flatMap((c) => c.meshes).filter((m) => m.material === mat('votive'));
const u = painted.flatMap((m) => {
  const uv = m.geometry.getAttribute('uv');
  assert(uv && uv.count === m.geometry.getAttribute('position').count);
  return Array.from({ length: uv.count }, (_, i) => uv.getX(i));
});
assert(u.some((v) => v < 0.1) && u.some((v) => v > 0.9), 'Missing mural or book');
const hut = new Builder();
setSite(OX_SITE);
oxShelter(hut);
assert.equal(hut.absY, null);
hut.collideShape(new T.PlaneGeometry(22, 22, 44, 44).rotateX(-Math.PI / 2), 'ground');
setSite(null);
const ground = fastTerrain(OX_SITE.x, OX_SITE.z);
const pt = (x: number, y: number, z: number) => new T.Vector3(OX_SITE.x + x, ground + y, OX_SITE.z + z);
const finds = PLACED.filter((p) => p.id === 'oxVow');
assert.equal(finds.length, 1);
assert(LORE.oxVow && finds[0].pos.distanceTo(pt(0, 0, 0)) < 1.5);
assert(Math.hypot(finds[0].pos.x - site.x, finds[0].pos.z - site.z) > 350);
assert.equal(hut.parts.get('granite')?.length, 1);
assert.equal(hut.flames.length, 2);
const shed = new MeshBVH(mergeGeometries([...hut.parts.values()].flat()));
for (let x = -2.7; x < 2.7; x += 0.09)
  for (let z = -2; z < 2; z += 0.09) {
    assert(shed.raycastFirst(new T.Ray(pt(x, 1.7, z), up), T.FrontSide), 'Open shed roof at ' + [x, z]);
  }
for (const [x, z] of [
  [-0.45, 7.5],
  [0, 5],
  [3.5, 6],
  [0.3, -5],
  [5, 0],
  [-5, 0],
]) {
  const eye = pt(x, 1.65, z);
  const toward = finds[0].pos.clone().sub(eye);
  const hit = shed.raycastFirst(new T.Ray(eye, toward.clone().normalize()), T.FrontSide);
  assert(hit && hit.distance < toward.length() - 1, 'Bull visible through screen at ' + [x, z]);
}
const result = hut.build(new T.Scene());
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
for (const side of [-1, 1]) {
  const actor = new Player(
    collider,
    point(-9.4, 1.95 + fastTerrain(site.x - 9.4, site.z + 1.5) - datum, 1.5),
    new T.PerspectiveCamera(),
    stub as unknown as HTMLElement,
  );
  for (let i = 0; i < 45; i++) actor.update(1 / 60);
  // Walk from the landing, pass the altar and return.
  for (const [x, z] of [
    [-5.65, -3.7],
    [-2.6, -4.3],
    [-2.5, -9],
    [-1, -9 + side * 0.28],
    [1, -9 + side * 0.28],
    [4, -9],
    [4.95, -9 + side * 1.34],
    [6.58, -9 + side * 1.34],
    [6.76, -9 + side * 0.57],
    [7.6, -9],
    [6.76, -9 - side * 0.57],
    [6.58, -9 - side * 1.34],
    [4.95, -9 - side * 1.34],
    [4, -9],
    [-3, -9],
    [-3, -3],
    [0, 2.4],
  ]) {
    const goal = point(x, 0, z);
    for (let i = 0; i < 300; i++) {
      const dx = goal.x - actor.pos.x,
        dz = goal.z - actor.pos.z;
      if (Math.hypot(dx, dz) < 0.1) break;
      actor.yaw = Math.atan2(-dx, -dz);
      actor.keys.add('KeyW');
      actor.update(1 / 60);
    }
    actor.keys.clear();
    assert(
      Math.hypot(goal.x - actor.pos.x, goal.z - actor.pos.z) < 0.16,
      'blocked at ' +
        [x, z] +
        ' from ' +
        actor.pos
          .clone()
          .sub(point(0, 0, 0))
          .toArray(),
    );
    if (x > 0) assert(Math.abs(actor.pos.y - datum - 0.16 - 1.65) < 0.19, 'missed floor');
  }
}
console.log('Both approaches and both sides of the altar clear');

const walker = new Player(
  result.collider,
  pt(-0.45, 2, 7.5),
  new T.PerspectiveCamera(),
  stub as unknown as HTMLElement,
);
for (let i = 0; i < 45; i++) walker.update(1 / 60);
for (const [x, z] of [
  [-1.65, 3],
  [-1.65, 1],
  [0, 0.72],
  [-1.65, 1],
  [-1.65, 3],
  [-0.45, 7.5],
]) {
  const goal = pt(x, 0, z);
  for (let i = 0; i < 170; i++) {
    const dx = goal.x - walker.pos.x,
      dz = goal.z - walker.pos.z;
    if (Math.hypot(dx, dz) < 0.1) break;
    walker.yaw = Math.atan2(-dx, -dz);
    walker.keys.add('KeyW');
    walker.update(1 / 60);
  }
  walker.keys.clear();
  assert(Math.hypot(walker.pos.x - goal.x, walker.pos.z - goal.z) < 0.16, 'Blocked at ' + [x, z]);
  if (x === 0) assert(walker.pos.distanceTo(finds[0].pos) < LORE.oxVow.range!);
}
console.log('Shelter roof, concealment, walk and return clear');
