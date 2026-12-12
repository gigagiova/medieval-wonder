import assert from 'node:assert/strict';
import * as T from 'three';
import { Acc, Frame, voussoirs, masonry } from '../src/arch/kit';
import { animal, laneAnimals } from '../src/animals/lanes';
import { layoutTown, STREET } from '../src/benevento/layout';
import { planPlot } from '../src/benevento/plotfill';

// A groove should share its section. A fully bevelled isolated block
// would take 52 triangles and repeat two concealed end faces per joint.
const trim = new Acc();
const facade = Frame.facade(0, 0, 1, 0, 0, 1);
voussoirs(trim, 'brick', facade, 0, 2, 0.7, 0.95, -0.07, 0.05, 0, Math.PI, 0.1);
assert(trim.tris <= 27 * 30 && trim.tris >= 25 * 30);
const rows = Array.from({ length: 8 }, (_, i) => ({ y: i * 0.32, h: 0.32, width: i % 2 ? 0.31 : 0.42 }));
const count = trim.tris;
masonry(trim, 'block', facade, 1, 1, 0, rows);
assert.equal(trim.tris - count, 8 * 30);
console.log(count, 'triangles in the ring,', trim.tris - count, 'in eight jamb courses');

const town = layoutTown();
let verges = 0;
for (const p of town.plots) {
  if (p.kind !== 'verge') continue;
  const [x, z, r] = p.free!;
  for (let dx = -r; dx <= r; dx += 0.25)
    for (let dz = -r; dz <= r; dz += 0.25) {
      const k = town.r.idx(x + dx, z + dz);
      assert.equal(town.r.grid[k], STREET);
      assert(!town.r.trod[k]);
    }
  const q = planPlot(p);
  assert.equal(q.ruins.length + q.trees.length + q.spoil.length + q.woodpiles.length, 1);
  verges++;
}
console.log(verges, 'verges clear of worn paths');
for (const cat of [true, false]) {
  const { mesh, pose } = animal(cat, 0);
  const g = mesh.geometry;
  assert(g.index!.count / 3 <= 5000);
  for (let i = 0; i < 40; i++) {
    pose(i / 40, i * 0.1, i < 30 ? 1 : 0, i >= 30 ? 1 : 0, Math.sin(i) * 0.8);
    const p = g.getAttribute('position');
    assert(p.array.every(Number.isFinite));
    g.computeBoundingBox();
    assert(g.boundingBox!.min.y > -4 && g.boundingBox!.min.y < 8, 'grounded stance');
  }
}
const cam = new T.PerspectiveCamera();
cam.position.set(388, 39, -224);
const pack = laneAnimals(new T.Scene(), {
  streets: town.streets,
  ground: () => 37,
  visible: () => true,
  safe: (x, z) => x > 379 && x < 399 && z < -215 && z > -233,
});
for (let i = 0; i < 1200; i++) {
  pack.update(0.05, cam);
  for (const a of pack.debug()) {
    const { x, z } = a.position;
    assert(x > 379 && x < 399 && z < -215 && z > -233, 'animal entered blocked ground');
  }
}
const visible = pack.debug();
assert(visible.some((a) => a.cat) && visible.some((a) => !a.cat));
assert(visible.every((a) => a.step > 3));
cam.position.set(4000, 0, 0);
for (let i = 0; i < 15; i++) pack.update(0.05, cam);
assert.equal(pack.debug().length, 0);
console.log('Walk, pause, collision and distance checks passed');
