import assert from 'node:assert/strict';
import { BoxGeometry, PlaneGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { depart, laneCosts, Navigation, stride, walkerClearance, type Place } from '../src/npc/navigation';
import { layoutTown, STREET } from '../src/benevento/layout';
import { ROADS } from '../src/benevento/sites';
import { insideWalls } from '../src/benevento/geo';
import { rng } from '../src/builder';

const person = (x: number, z: number, yaw: number, seed: number) => ({
  pos: new Vector3(x, 0, z),
  yaw,
  speed: 0,
  rnd: rng(seed),
  vel: { x: 0, y: 0 },
  trip: depart({ x, z }),
});
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
const delta = 0.05;

// Vertical rays alone miss a six-metre wall. A narrow gap around its end is the way through.
const bvh = new MeshBVH(
  mergeGeometries([
    new PlaneGeometry(120, 10).rotateX(-Math.PI / 2),
    new BoxGeometry(0.12, 6, 6).translate(0, 3, -1),
    new BoxGeometry(1, 0.96, 4).translate(-10, 0.48, 2),
  ]),
);
const free = walkerClearance(bvh, () => 0);
assert(!free(0, 0.2) && !free(-10, 1) && free(0, 3));
const player = { x: 11, z: 0.2 };
const nav = new Navigation(
  {
    stops: [
      { x: 24, z: 0 },
      { x: -24, z: 0 },
    ],
    cost: (x, z) => (Math.abs(x) < 29 && Math.abs(z) < 3.9 ? 1 : 0),
    occupied: (x, z) => Math.abs(x - 6) < 1.1 && Math.abs(z) < 1.3,
  },
  free,
);
const walkers = [person(-24, 0, Math.PI / 2, 23), person(24, 0.05, -Math.PI / 2, 112)];
const others = [player, ...walkers.map((w) => w.pos)];
const passed = [false, false];
for (let i = 0; i < 1100; i++) {
  nav.beginFrame();
  for (const [j, w] of walkers.entries()) {
    const last = w.pos.clone();
    stride(nav, w.trip, w, w.vel, 1.25, delta, others, player);
    assert(dist(w.pos, last) < 1.26 * delta, 'discontinuous step');
    assert(nav.clear(w.pos.x, w.pos.z), 'walked through solid geometry');
    assert(
      Math.hypot(Math.max(0, Math.abs(w.pos.x) - 0.06), Math.max(w.pos.z - 2, 0)) > 0.28,
      'passed through tall wall',
    );
    if ((j === 0 ? 1 : -1) * w.pos.x > 22) passed[j] = true;
    for (const q of others) if (q !== w.pos) assert(dist(w.pos, q) > 0.66, 'overlapped another pedestrian');
  }
}
assert(passed.every(Boolean), 'both directions must reach the opposite end');
console.log('Two-way passage around tall wall, stall, player and another walker passed');

const { r, streets } = layoutTown(),
  cost = laneCosts(r, STREET);
let checked = 0;
for (const road of ROADS) for (const [x, z] of road.pts) {
  if (insideWalls(x, z)) continue;
  assert.equal(cost(x, z), 0);
  checked++;
}
assert(checked > 0);
console.log(checked, 'exterior road points excluded from urban journeys');
const stops: Place[] = [];
for (const st of streets) {
  let t = 2;
  for (let j = 1; j < st.pts.length; j++) {
    const a = st.pts[j - 1],
      b = st.pts[j],
      d = a.distanceTo(b);
    for (; t < d; t += 8) {
      const p = a.clone().lerp(b, t / d);
      if (cost(p.x, p.y)) stops.push({ x: p.x, z: p.y });
    }
    t -= d;
  }
}
const travel: number[] = [];
const sim = new Navigation({ stops, cost, occupied: () => false }, () => true);
const random = rng(711);
for (let j = 0; j < 100; j++) {
  const start = stops[Math.floor(random() * stops.length)];
  const w = person(start.x, start.z, random() * Math.PI * 2, j + 2);
  const player = { x: start.x + 21, z: start.z - 9 };
  let furthest = 0;
  for (let i = 0; i < 1500; i++) {
    sim.beginFrame();
    stride(sim, w.trip, w, w.vel, 1.23, delta, [player, w.pos], player);
    assert(cost(w.pos.x, w.pos.z));
    furthest = Math.max(furthest, dist(start, w.pos));
  }
  travel.push(furthest);
}
travel.sort((a, b) => a - b);
console.log(
  '100 starts on the actual town raster, 75 seconds: min, p10, median, max',
  travel[0],
  travel[10],
  travel[50],
  travel[99],
);
assert(travel[10] > 20 && travel[50] > 35);
