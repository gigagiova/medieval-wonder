// npx tsx tools/check-acoustics.ts
import assert from 'node:assert/strict';
import { BoxGeometry, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { cueFor } from '../src/location-score';
import { GATES, SITES, PORTICUS_FLOOR, PORTICUS_DECK, siteToWorld } from '../src/benevento/sites';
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

for (const key of ['episcopium', 'sanctusHilarius', 'sanctusPetrus', 'sanctusModestus'])
  assert.equal(cueFor(SITES[key].name, 0, 0), 'vespers', key);
for (const key of ['theatrum', 'quadraginta', 'amphitheatrum', 'thermae', 'iseum'])
  assert.equal(cueFor(SITES[key].name, 0, .9), 'vestiges', key);
for (const gate of GATES)
  assert.equal(cueFor(gate.name, 0, 0), gate.id === 'sacramenti' ? 'vestiges' : 'threshold');
const gallery = new Acoustics(open);
const [cx, cz] = siteToWorld(SITES.quadraginta, 26, -9);
for (const [floor, expected] of [[0, 'vestiges'], [PORTICUS_DECK, 'vespers']] as const) {
  gallery.update(new Vector3(cx, PORTICUS_FLOOR + floor + 1.65, cz), 0, floor);
  assert.equal(cueFor(SITES.quadraginta.name, 0, 0, gallery.chapel), expected);
}
const [ox, oz] = siteToWorld(SITES.triggioBurials, 0, 0);
gallery.update(new Vector3(ox, 0, oz), 0, 10);
assert.equal(cueFor('Triggio', 0, 0, gallery.chapel), 'vespers');
assert.equal(cueFor('Triggio', 1, 0, gallery.chapel), 'below');
assert.equal(cueFor('Sancta Maria de Voto', 0, 0), 'vespers');
assert.equal(cueFor('Sanctus Petrus ad Forum', 1, 0), 'below');
assert.equal(cueFor(SITES.necropolis.name, 0, 0), 'below');
assert.equal(cueFor(SITES.pontesLeprosus.name, 0, 0), 'crossing');
assert.equal(cueFor('Extra Muros', 0, .82), 'crossing');
assert.equal(cueFor('Beneventum', 0, 0), undefined);
console.log('Churches, ruins, gates, crypts, bridges and unscored streets passed.');
