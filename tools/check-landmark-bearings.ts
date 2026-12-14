// Exercise the same landmark placement and displacement as the renderer.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder } from '../src/builder';
import { buildLandmarks, initLayout } from '../src/world';
import { setTessScale } from '../src/displace';

const b = new Builder();
b.mode = 'render';
setTessScale(1);
initLayout();
const columns: T.BufferGeometry[] = [],
  beams: T.BufferGeometry[] = [];
let low = Infinity,
  high = -Infinity;
async function inspect() {
  // The reticulate facing is unique to Santi Quaranta. UV height must
  // differ from the finished world height by the same constant everywhere.
  for (const g of b.parts.get('reticulate') ?? []) {
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const offset = position.getY(i) - uv.getY(i);
      low = Math.min(low, offset);
      high = Math.max(high, offset);
    }
  }
  // Only the front colonnade of the Forum temple.
  for (const g of b.parts.get('marble') ?? []) {
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const c = box.getCenter(new T.Vector3());
    if (Math.hypot(c.x + 51, c.z + 168) >= 5) continue;
    const size = box.getSize(new T.Vector3());
    if (size.y > 8) columns.push(g);
    if (box.min.y > 40 && size.x > 4) beams.push(g);
  }
  b.parts.clear();
}
await buildLandmarks(new T.Scene(), b, inspect, { reliefs: false });
await inspect();
assert(Number.isFinite(low) && high - low < 1e-5, 'gallery courses must be level');
assert.equal(columns.length, 2);
assert.equal(beams.length, 1);
const span = new MeshBVH(beams[0]);
for (const column of columns) {
  if (!column.index) column.setIndex(Array.from({ length: column.attributes.position.count }, (_, i) => i));
  assert(span.intersectsGeometry(column, new T.Matrix4()), 'Forum beam must sit on both capitals');
}
console.log('Forum beam meets both columns. Santi Quaranta course datum spread (m)', high - low);
