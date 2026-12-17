// node --import tsx tools/check-bagni.ts
import assert from 'node:assert/strict';
import { Mesh, PerspectiveCamera, Ray, Vector3, DoubleSide, FrontSide } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, localY } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { viaBagni } from '../src/benevento/via-bagni';
import { SITES } from '../src/benevento/sites';
import { initLayout, groundCollider } from '../src/world';
import { buildChunk, makeChunks, CHUNK } from '../src/benevento/fabric';
import { planPlot } from '../src/benevento/plotfill';

const { lay, holes } = initLayout();
assert(!lay.lots.some((l) => [101, 128, 20657].includes(l.id)), 'Via Bagni infill');
assert(
  lay.lots.some((l) => l.id === 20667),
  'Unrelated lane frontage removed',
);
const b = new Builder();
setSite(SITES.bagni);
viaBagni(b);
setSite(null);
assert.equal(b.absY, null);
const geometry = mergeGeometries([...b.parts.values()].flat());
assert(geometry.attributes.position.array.every(Number.isFinite));
assert(geometry.attributes.normal.array.every(Number.isFinite));
const solid = new MeshBVH(mergeGeometries(b.colliders)),
  view = new MeshBVH(geometry);
const up = new Vector3(0, 1, 0);
const { cos, sin } = Math;
const bay = (u: number, v: number) => [-160.5 + cos(0.76) * u - sin(0.76) * v, -290.9 + sin(0.76) * u + cos(0.76) * v];
// Guard against splitting the visible tips of steep footings into
// underground cells. Builder assigns large meshes by triangle centroid.
let lost = 0;
for (const geo of b.parts.get('brick')!) {
  const pos = geo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 9) {
    const avg = (j: number) => (pos[i + j] + pos[i + j + 3] + pos[i + j + 6]) / 3;
    if (localY(avg(0), avg(1), avg(2)) >= -2.5) continue;
    if ([i, i + 3, i + 6].some((j) => localY(pos[j], pos[j + 1], pos[j + 2]) > 0)) lost++;
  }
}
assert.equal(lost, 0, 'Exposed faces in underground cells');
const yard = lay.plots.find((p) => p.seed === 19121620);
assert(yard);
for (const pile of planPlot(yard).woodpiles) {
  const x = pile.x + 160.5,
    z = pile.z + 290.9;
  assert(
    Math.abs(x * cos(0.76) + z * sin(0.76)) > 10.9 || Math.abs(z * cos(0.76) - x * sin(0.76)) > 7,
    'Workyard intrudes into baths',
  );
}
const down = up.clone().negate();
// The water should be the first visible face across the entire interior.
const water = new MeshBVH(mergeGeometries(b.parts.get('pool')!));
for (let i = -29; i <= 29; i++) {
  for (let j = -20; j <= 20; j++) {
    if (Math.hypot(i / 29, j / 20) > 1) continue;
    const x = -154 + (i * cos(0.12) - j * sin(0.12)) * 0.1;
    const z = -263 + (i * sin(0.12) + j * cos(0.12)) * 0.1;
    const ray = new Ray(new Vector3(x, 32, z), down);
    const top = view.raycastFirst(ray, FrontSide);
    const pool = water.raycastFirst(ray, FrontSide);
    assert(pool && Math.abs(pool.point.y - 30.925) < 0.001, 'Missing or uneven water');
    assert(top && Math.abs(top.distance - pool.distance) < 0.001, 'Obstruction above water');
    assert(fastTerrain(ray.origin.x, ray.origin.z) < pool.point.y, 'Exposed ground in basin');
    assert(!solid.raycastFirst(ray, DoubleSide, 0, pool.distance + 0.01), 'Solid water surface');
  }
}

// Look down through the break and up from the air channel. A solid
// rectangular cover or an unsupported mosaic would pass a top-only check.
const hypocaust = (x: number, z: number, y: number) =>
  new Vector3(
    -133.6 - cos(0.058) * (6.47 + z) - sin(0.058) * x,
    30.98 + y,
    -259 - sin(0.058) * (6.47 + z) + cos(0.058) * x,
  );
function level(x: number, z: number) {
  const hit = view.raycastFirst(new Ray(hypocaust(x, z, 1.8), down), FrontSide, 0, 2.25);
  return hit ? hit.point.y - 30.98 : -Infinity;
}
assert(level(-2.11, 0.7) > 1.12 && level(-1.35, -0.3) > 1.12, 'missing north floor');
assert(level(-1.35, 0.72) < 0.8 && level(0.42, -0.22) < 0.97, 'sealed fracture');
// The surviving floor must reach the shared east wall. A detached slab
// could otherwise pass the walking test, even with no room around it.
for (const x of [-1.9, -1.27, -0.75, -0.4]) {
  const wall = view.raycastFirst(
    new Ray(hypocaust(x, -1.2, 1.65), new Vector3(cos(0.058), 0, sin(0.058))),
    FrontSide,
    0,
    0.74,
  );
  assert(wall, 'Missing heated room wall at ' + x);
  assert(level(x, -1.2 - wall.distance + 0.015) > 1.12, 'Floor separated from wall at ' + x);
}
assert(
  solid.raycastFirst(new Ray(new Vector3(-147.5, 32.2, -260.93), up), DoubleSide, 1, 2.4),
  'Missing arch between the basin and heated room',
);
const upper = level(1.22, -0.95),
  lower = level(2.2, -0.68);
assert(Number.isFinite(lower) && upper > lower + 0.17, 'missing or level fallen slab');
for (const [x, z] of [
  [-1.82, -0.94],
  [-0.85, -0.76],
  [-1.85, -0.07],
]) {
  const bottom = view.raycastFirst(new Ray(hypocaust(x, z, 0.56), up), FrontSide, 0, 0.68);
  assert(bottom && bottom.distance > 0.29, 'missing hypocaust soffit ' + [x, z]);
}

let samples = 0;
function walk(path: number[][]) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      dx = path[i][0] - x,
      dz = path[i][1] - z;
    const steps = Math.ceil(Math.hypot(dx, dz) * 10);
    for (let j = 0; j <= steps; j++)
      for (const side of [-0.36, 0, 0.36]) {
        const X = x + (dx * j) / steps + (side * dz) / Math.hypot(dx, dz),
          Z = z + (dz * j) / steps - (side * dx) / Math.hypot(dx, dz);
        const ray = new Ray(new Vector3(X, fastTerrain(X, Z) + 0.08, Z), up);
        assert(!solid.raycastFirst(ray, DoubleSide, 0, 1.94), 'Blocked passage ' + [X, Z]);
        for (const h of [0.46, 1.36]) {
          const across = new Ray(ray.origin.clone().addScaledVector(up, h), new Vector3(dx, 0, dz).normalize());
          assert(!solid.raycastFirst(across, DoubleSide, 0, 0.11), 'Crossing masonry ' + [X, Z]);
        }
        samples++;
      }
  }
}
const rooms = [[-160, -275], [-161.8, -280], bay(3.32, 7), bay(3.32, 0), bay(-3.32, 0), bay(-3.32, 7)];
const court = [
  [-160, -275],
  [-156.42, -273],
  [-156.42, -268],
  [-158.39, -266],
  [-158.7, -260],
  [-158, -254],
  [-157, -250],
];
// Enter from the pool, approach the break and leave by the lane.
const heatedRoom = [
  [-158, -254],
  [-157.34, -257.81],
  [-154.7, -258.74],
  [-149.57, -258.67],
  [-149, -260.82],
  [-147.5, -260.93],
  [-144.19, -260.34],
  [-142.98, -259.95],
  [-144, -259.2],
  [-144, -255.6],
];
walk(heatedRoom);
walk(rooms);
walk(court);
let roof = 0;
for (let u = -5.4; u <= -1.2; u += 0.13)
  for (let v = -4.85; v <= 4.85; v += 0.17) {
    const [x, z] = bay(u, v);
    const ceiling = view.raycastFirst(new Ray(new Vector3(x, 33.6, z), up), FrontSide, 0, 4);
    assert(ceiling, 'Hole in intact vault ' + [u, v]);
    roof++;
  }
console.log(
  samples,
  'passage probes and',
  roof,
  'vault probes passed.',
  geometry.attributes.position.count / 3,
  'triangles',
);

// Walk the resulting lane with the player capsule and the neighbouring
// town collisions as well as the new landmark. Follow the actual slope.
const blocks = makeChunks(lay, holes);
const streets = new Builder();
streets.mode = 'collide';
for (const [k, item] of blocks) {
  if (Math.abs((item.i + 0.5) * CHUNK + 160) > 48 || Math.abs((item.j + 0.5) * CHUNK + 275) > 64) {
    blocks.delete(k);
    continue;
  }
  buildChunk(streets, item);
}
groundCollider(streets, blocks, holes);
const events = { addEventListener() {} },
  stub = { ...events, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...events,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...events, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
const player = new Player(
  new Mesh(mergeGeometries([...streets.colliders, ...b.colliders])),
  new Vector3(-160, fastTerrain(-160, -275) + 1.93, -275),
  new PerspectiveCamera(),
  stub as unknown as HTMLElement,
);
for (let i = 0; i < 60; i++) player.update(1 / 60);
const route = [...rooms, [-163.16, -280], ...court, ...heatedRoom];
for (const [x, z] of route) {
  for (let i = 0; i < 240; i++) {
    const dx = x - player.pos.x,
      dz = z - player.pos.z;
    if (Math.hypot(dx, dz) < 0.12) break;
    player.yaw = Math.atan2(-dx, -dz);
    player.keys.add('KeyW');
    player.update(1 / 60);
  }
  assert(
    Math.hypot(player.pos.x - x, player.pos.z - z) < 0.12 && player.onGround,
    'Blocked walk to ' + [x, z] + ' near ' + player.pos.toArray(),
  );
}
console.log('Player walked both vaults and the court, crossed into the heated room and exited to the lane.');

// Use the same proximity filter as the live minimap. The local drawing
// origin for this site is the origin of the entire world.
const { drawMonuments } = await import('../src/map-monuments');
const { SheetPen, SVGPath } = await import('../src/map-svg');
const ink = new SheetPen().asCanvas();
let basins = 0;
const ellipse = ink.ellipse.bind(ink);
ink.ellipse = (...args: Parameters<typeof ellipse>) => {
  if (args[0] === -154 && args[1] === -263) basins++;
  ellipse(...args);
};
drawMonuments(ink, (x, z, r) => Math.max(Math.abs(x + 160), Math.abs(z + 275)) <= 80 + r, SVGPath);
assert.equal(basins, 1, 'Bath plan missing from the minimap');
