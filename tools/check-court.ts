// node --import tsx tools/check-court.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ducalCourt } from '../src/arch/court';
import { GISULF, SITES } from '../src/benevento/sites';
import { Builder } from '../src/builder';
import { setSite } from '../src/displace';
import { axes, centre, meeting } from '../src/story/marks';

const b = new Builder();
setSite(SITES.curtis);
try { ducalCourt(b, new T.Scene()); } finally { setSite(null); }
const surface = new T.Mesh(mergeGeometries([...b.parts.values()].flat()));
const collider = new T.Mesh(mergeGeometries(b.colliders));
const [x, z] = GISULF.at;
const y = GISULF.floor(x, z);
const mark = meeting({ name: 'Curtis Ducis', x, y, z, yaw: 0 }, 'summons');
const origin = centre(mark);
assert(Math.hypot(origin.x - x, origin.z - z) < .001, 'Court audience and resident must share a station');
assert(Math.abs(mark.y - 1.65 - y) < .001, 'Story floor must start at the resident floor');

// Stage.direct shifts the duke 34 cm sideways when the attendant is present.
// Check the root and both boot positions on the sloping inlay in each pose.
const { right } = axes(mark.yaw);
const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 2.5);
for (const side of [0, .34]) for (const foot of [0, -.111, .111]) {
  const pos = new T.Vector3(x, y, z).addScaledVector(right, side + foot);
  ray.ray.origin.copy(pos).y += 1.05;
  const panel = ray.intersectObject(surface)[0]?.point.y;
  const floor = ray.intersectObject(collider)[0]?.point.y;
  assert(Math.abs(panel - GISULF.floor(pos.x, pos.z)) < .001, 'Resident must stand on the rendered inlay');
  assert(Math.abs(panel - floor) < .01, 'Story collision must follow the inlay');
}
console.log('Court floor checked at both duke positions and four boot contacts.');
