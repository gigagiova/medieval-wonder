import { PETRUS } from '../src/benevento/sites';
// npx tsx tools/check-acoustics.ts
import assert from 'node:assert/strict';
import { BoxGeometry, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { PACCA_SITE } from '../src/benevento/pacca-burials';
import { ambienceFor } from '../src/location-score';
import { GATES, modestoFrame, type Frame2, SITES, PORTICUS_FLOOR, PORTICUS_DECK, siteToWorld } from '../src/benevento/sites';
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

// Inside, outside and directly below. A named precinct alone never starts music.
const probe = new Acoustics(open);
let clock = 0;
function at(site: Frame2, x: number, z: number, region: string, under = 0, y = 1.65) {
  const [wx, wz] = siteToWorld(site, x, z);
  probe.update(new Vector3(wx, y, wz), 0, ++clock);
  return ambienceFor(region, under, probe.chapel);
}
for (const site of [SITES.episcopium, SITES.sanctusPetrus]) {
  assert.equal(at(site, -17, -53, site.name), 'church');
  assert.equal(at(site, -17, -41.15, site.name), 'church');
  assert.equal(at(site, -17, -40.85, site.name), undefined, 'short step through door');
  assert.equal(at(site, -15, -31, site.name), undefined, 'atrium');
  assert.equal(at(site, -7, -50, site.name), undefined, 'library');
}
assert.equal(at(PETRUS,0,0,'Beneventum'),'church');
for (const site of [SITES.triggioBurials, PACCA_SITE]) {
  assert.equal(at(site, 0, 0, 'Triggio'), site===PACCA_SITE ? undefined : 'church');
  assert.equal(at(site, 0, 0, 'Triggio', 1), 'crypt');
  assert.equal(at(site, 0, 0, site.name), 'crypt');
}
for (const [site,x,z] of [[modestoFrame,4,0],[SITES.sanctusHilarius,0,0],
  [SITES.caballus,7,3],[SITES.nux,4,-9]] as const)
  assert.equal(at(site, x, z, 'Beneventum'), 'church');
assert.equal(at(modestoFrame, 4, 10, 'Sanctus Modestus'), undefined);
assert.equal(at(SITES.caballus, -4, -2, 'Ad Caballum'), undefined);
const gallery = SITES.quadraginta;
assert.equal(at(gallery, 26, -9, gallery.name, 0, PORTICUS_FLOOR + 1.65), 'ruins');
assert.equal(at(gallery, 26, -9, gallery.name, 0, PORTICUS_FLOOR + PORTICUS_DECK + 1.65), 'church');
for (const key of ['theatrum', 'quadraginta', 'amphitheatrum', 'thermae', 'iseum'])
  assert.equal(ambienceFor(SITES[key].name, 0, false), 'ruins', key);
for (const gate of GATES)
  assert.equal(ambienceFor(gate.name, 0, false), gate.id === 'sacramenti' ? 'ruins' : undefined);
for (const key of ['forum', 'curtis', 'molendinum', 'necropolis', 'pontesLeprosus', 'pontesOnuphrii'])
  assert.equal(ambienceFor(SITES[key].name, 0, false), undefined, key);
assert.equal(ambienceFor('Ripa Sabbati', 0, false), undefined);
assert.equal(ambienceFor('Cisterna', 0, false), 'crypt');
console.log('Church interiors, doorways, clergy yards, galleries and crypts passed.');
