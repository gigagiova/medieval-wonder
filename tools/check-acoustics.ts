// npx tsx tools/check-acoustics.ts
import assert from 'node:assert/strict';
import { BoxGeometry, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Acoustics } from '../src/acoustics';
import { DATUM, RIVERS } from '../src/benevento/geo';

const open = new MeshBVH(new BoxGeometry(1,1,1).translate(0,-1000,0));
let traces = 0;
const trace = open.raycastFirst.bind(open);
open.raycastFirst = (...args) => { traces++; return trace(...args); };
for (const r of RIVERS) {
  const k = Math.floor(r.pts.length / 2);
  const [x,z] = r.pts[k], [u,v] = r.pts[k+1];
  const eye = new Vector3(x, r.level[k] - DATUM + 1.65, z);
  const a = new Acoustics(open);
  a.update(eye, 0, 0);
  assert(a.river > .99 && a.room === 0 && Math.abs(a.pan) < .01);
  const yaw = Math.atan2(u-x, v-z);
  eye.x += Math.cos(yaw) * r.w * .48;
  eye.z -= Math.sin(yaw) * r.w * .48;
  a.update(eye, yaw, 1);
  const pan = a.pan, count = traces;
  assert(Math.abs(pan) > .25, 'water should be directional near the bank');
  a.update(eye, yaw+Math.PI, 2);
  assert(Math.abs(pan+a.pan) < 1e-5 && traces === count);
  for(let j = 0; j < 60; j++) a.update(eye, j, 3+j/60);
  assert.equal(traces, count, 'stationary turns must reuse the probe');
  eye.y += 55;
  a.update(eye, yaw, 5);
  assert.equal(a.river,0);
}
const room = new Acoustics(new MeshBVH(new BoxGeometry(5,4,6)));
room.update(new Vector3(), 0, 1);
assert.equal(room.room,1);
room.update(new Vector3(30,0,0), 0, 1.01);
assert.equal(room.room,1, 'bounded update frequency');
room.update(new Vector3(30,0,0), 0, 1.2);
assert.equal(room.room,0);
console.log('Both rivers, room transitions, altitude, turning, and probe caching passed.');
