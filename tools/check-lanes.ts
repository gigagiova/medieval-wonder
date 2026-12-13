import assert from 'node:assert/strict';
import * as T from 'three';
import { Acc, Frame, voussoirs, masonry } from '../src/arch/kit';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animal, laneAnimals, loadAnimals } from '../src/animals/lanes';
import { layoutTown, STREET } from '../src/benevento/layout';
import { traianaRooms } from '../src/benevento/remains';
import { planPlot } from '../src/benevento/plotfill';

// A groove should share its section. A fully bevelled isolated block
// would take 52 triangles and repeat two concealed end faces per joint.
const trim = new Acc();
const facade = Frame.facade(0, 0, 1, 0, 0, 1);
voussoirs(trim, 'brick', facade, 0, 2, 0.7, 0.95, -0.07, 0.05, 0, Math.PI, 0.1);
assert.equal(trim.tris, 0, 'brick openings have no stone rim');
voussoirs(trim, 'block', facade, 0, 2, 0.7, 0.95, -0.07, 0.05, 0, Math.PI, 0.1);
assert(trim.tris <= 27 * 30 && trim.tris >= 25 * 30);
const rows = Array.from({ length: 8 }, (_, i) => ({ y: i * 0.32, h: 0.32, width: i % 2 ? 0.31 : 0.42 }));
const count = trim.tris;
masonry(trim, 'block', facade, 1, 1, 0, rows);
assert.equal(trim.tris - count, 8 * 30);
console.log(count, 'triangles in the ring,', trim.tris - count, 'in eight jamb courses');

const town = layoutTown();
// A gable or doorway belongs to a room, including in the gate yard.
let rooms = 0;
for (const plan of [traianaRooms(), ...town.plots.map((p) => planPlot(p))]) {
  for (const w of plan.ruins) {
    assert(w.L > 0 && w.h > 0 && w.open >= 0 && w.open < w.L);
    if (!w.open) continue;
    assert(w.open >= 1.2 && plan.ruins.length >= 4);
    if (w.profile === 'front') {
      const others = plan.ruins.filter((q) => q.profile === 'return');
      for (const sign of [-1, 1]) {
        const x = w.x + (sign * Math.cos(w.ry) * w.L) / 2,
          z = w.z - (sign * Math.sin(w.ry) * w.L) / 2;
        assert(
          others.some(
            (q) => Math.hypot(x - q.x - (Math.cos(q.ry) * q.L) / 2, z - q.z + (Math.sin(q.ry) * q.L) / 2) < 0.3,
          ),
          'missing wall at a front corner',
        );
      }
      rooms++;
    }
  }
}
console.log(rooms, 'connected room fronts');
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
  assert.equal(q.shells.length + q.trees.length + q.spoil.length + q.woodpiles.length, 1);
  for (const w of q.ruins)
    for (const t of [-1, 1]) {
      const dx = w.x - x + (t * Math.cos(w.ry) * w.L) / 2;
      const dz = w.z - z - (t * Math.sin(w.ry) * w.L) / 2;
      assert(Math.hypot(dx, dz) < r - 0.24, 'wall too close to edge of verge');
    }
  verges++;
}
console.log(verges, 'verges clear of worn paths');
await loadAnimals({
  texture: async () => new T.Texture(),
  model: async (path) => {
    const raw = JSON.parse(readFileSync('public/' + path, 'utf8'));
    const bytes = Uint8Array.from(Buffer.from(raw.buffers[0].uri.split(',')[1], 'base64'));
    return new GLTFLoader()
      .register(() => ({
        name: 'animal-test',
        async loadBufferView(i) {
          const q = raw.bufferViews[i],
            start = q.byteOffset ?? 0;
          return bytes.buffer.slice(start, start + q.byteLength);
        },
      }))
      .parseAsync(raw, '');
  },
});
for (const cat of [true, false]) {
  const { mesh, pose } = animal(cat, 0);
  const g = mesh.geometry;
  for (const d of [0, 10, 0]) {
    pose(0, 0, 0, 0, 0, d);
    const geo = mesh.geometry;
    assert(geo.index!.count / 3 <= (d === 0 ? 14000 : 3000));
    const ink = geo.getAttribute('_ink'),
      n = geo.getAttribute('normal'),
      p = geo.getAttribute('position');
    for (const side of [-1, 1]) {
      let found = 0;
      for (let i = 0; i < p.count; i++) if (p.getX(i) * side > 0 && ink.getY(i) === 2 && n.getZ(i) > 0.5) found++;
      assert(found > 15, 'Visible iris on both sides');
    }
  }
  console.log(cat ? 'Cat' : 'Dog', g.index!.count / 3, 'near triangles');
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
