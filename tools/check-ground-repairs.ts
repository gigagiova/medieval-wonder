// Check conservation of area, layer selection and UVs after clipping.
import assert from 'node:assert/strict';
import { PavementEdges } from './pavement-edges';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { Builder } from '../src/builder';
import { repairGround, type Repair } from '../src/benevento/ground-cut';

const face = [0, 0, 0, 0, 0, 2, 2, 0, 0];
function triangle(y = 0) {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      face.map((v, k) => (k % 3 === 1 ? y : v)),
      3,
    ),
  );
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 0, 1, 1, 0], 2));
  g.computeVertexNormals();
  return g;
}
function patch(parts: BufferGeometry[], ...cuts: Repair[]) {
  const b = new Builder();
  b.parts.set('ground', parts);
  repairGround(b, 'test', { test: { ground: cuts } });
  let area = 0;
  for (const g of parts) {
    const { position: p, uv, normal } = g.attributes;
    assert.equal(uv.count, p.count);
    assert.equal(normal.count, p.count);
    for (let i = 0; i < p.count; i++) {
      assert.equal(uv.getX(i), p.getX(i) / 2);
      assert.equal(uv.getY(i), p.getZ(i) / 2);
      assert.equal(normal.getY(i), 1);
      if (i % 3) continue;
      const x = p.getX(i),
        z = p.getZ(i);
      const a = (p.getX(i + 2) - x) * (p.getZ(i + 1) - z) - (p.getX(i + 1) - x) * (p.getZ(i + 2) - z);
      assert(a > 0);
      area += a / 2;
    }
  }
  return area;
}
const corner: Repair = {
  face,
  pts: [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
};
assert.equal(patch([triangle(), triangle(3)], corner), 3.5);
assert.equal(patch([triangle()], corner, corner), 1.5);
assert.equal(
  patch([triangle()], {
    face,
    pts: [
      [0, 2],
      [2, 0],
      [2, 2],
    ],
  }),
  2,
);
assert.equal(
  patch([triangle(), triangle(), triangle()], {
    face,
    pts: [
      [0, 0],
      [0, 2],
      [2, 0],
    ],
    keepFirst: true,
  }),
  2,
);
console.log('Ground clipping preserved adjacent faces, upper floors, UVs and one copy of a triplicate.');

// Form one two-metre border out of four half-metre pieces. The internal
// diagonals and the other three sides have no neighbouring street.
const edges = new PavementEdges();
for (let i = 0; i < 4; i++) {
  const x = i / 2,
    u = x + 0.5;
  edges.add(
    'slab',
    'test',
    [
      [x, 0],
      [x, 1],
      [u, 0],
    ],
    () => 0,
  );
  edges.add(
    'slab',
    'test',
    [
      [u, 0],
      [x, 1],
      [u, 1],
    ],
    () => 0,
  );
}
for (const flush of [true, false]) {
  edges.prepare(() => {});
  edges.terrain(-1, ([, z]) => flush && z < 0);
  assert.equal(
    edges.report(() => {}),
    flush ? 1 : 0,
  );
}
