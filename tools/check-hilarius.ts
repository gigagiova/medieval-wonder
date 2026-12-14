// npx tsx tools/check-hilarius.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { SITES } from '../src/benevento/sites';
import { sanctusHilarius } from '../src/benevento/monuments';

const site = SITES.sanctusHilarius;
const datum = fastTerrain(site.x, site.z);
const point = (x: number, y: number, z: number) => new T.Vector3(site.x + x, datum + y, site.z + z);
const b = new Builder();
setSite(site);
sanctusHilarius(b);
assert.equal(b.absY, null);
const land = new T.PlaneGeometry(40, 32, 48, 36).rotateX(-Math.PI / 2);
b.collideShape(land, 'ground');
setSite(null);

const surfaces = mergeGeometries(Array.from(b.parts.values()).flat());
const tris = surfaces.attributes.position.count / 3;
const roof = new MeshBVH(surfaces);
const tiles = new MeshBVH(mergeGeometries(b.parts.get('roof')!));
const cast = new T.Ray();
let missed = 0,
  exposed = 0,
  probes = 0;
const samples: number[][] = [];
for (let x = -6.32; x <= 9.09; x += 0.081)
  for (let z = -2.876; z < 2.9; z += 0.081) {
    if (x > 6.36 && Math.hypot(Math.max(0, x - 7.5), z) > 1.58) continue;
    cast.set(point(x, 2.16, z), new T.Vector3(0, 1, 0));
    const hit = roof.raycastFirst(cast, T.FrontSide);
    const tile = tiles.raycastFirst(cast, T.DoubleSide);
    if (!hit || hit.distance > 10 || (tile && hit.distance >= tile.distance - 0.005)) {
      if (samples.length < 6) samples.push([x, z]);
      if (!hit) missed++;
      else exposed++;
    }
    probes++;
  }
// Also look through the arch toward the vulnerable half-cone, at angles
// that pass beneath the arch then emerge high in the conch.
for (const x of [1.1, 4.3, 6.22, 7.88])
  for (const z of [-0.77, 0, 0.77]) {
    for (let i = -34; i <= 34; i++)
      for (let j = 4; j <= 50; j++) {
        cast.set(point(x, 2.033, z), new T.Vector3(1, j / 27, i / 142).normalize());
        const first = roof.raycastFirst(cast, T.FrontSide);
        const tile = tiles.raycastFirst(cast, T.DoubleSide);
        if (!first) missed++;
        else if (tile && tile.distance <= first.distance + 0.002) {
          exposed++;
          if (samples.length < 6) samples.push([x,z,i,j]);
        }
        probes++;
      }
  }
// A steep view from under the east bay also exposes the oblique
// returns of the arch near the springing. Cover the entire photographed
// opening at that angle, including both ends of its intrados.
const cam=new T.PerspectiveCamera(72,1.6,.05,900);
cam.position.copy(point(4.3,2.076,0));
cam.rotation.set(.86,-Math.PI/2,0,'YXZ');
cam.updateMatrixWorld();
const r=new T.Raycaster();
for(let y=150;y<425;y+=2)for(let x=104;x<=576;x+=2){
  r.setFromCamera(new T.Vector2(x/340-1,1-y/212.5),cam);
  const first=roof.raycastFirst(r.ray,T.FrontSide);
  if(!first || first.distance>9){
    if(samples.length<6)samples.push([x,y,roof.raycastFirst(r.ray,T.DoubleSide)?.distance??-1]);
    missed++;
  }
  probes++;
}
// Look across the brick / marble / plaster joints from the apse, both
// straight on and down from standing height. Only the front of the inner
// lining counts. A hit on the outside shell would still show a slit.
let wallMisses = 0, wallProbes = 0;
for (let degrees = -84; degrees <= 84; degrees++) {
  const t = degrees * Math.PI / 180;
  for (let mm = 1200; mm <= 1700; mm += 5) {
    const y = mm / 1000;
    for (const eye of [y, 2.076]) {
      cast.set(point(7.29, eye, 0), new T.Vector3(2 * Math.cos(t), y - eye, 2 * Math.sin(t)).normalize());
      const hit = roof.raycastFirst(cast, T.FrontSide);
      if (!hit || hit.distance > 2.45) wallMisses++;
      wallProbes++;
    }
  }
}
console.log({ wallProbes, wallMisses });
assert.equal(wallMisses, 0, 'open seam in the apse lining');
console.log({ probes, missed, exposed, samples, tris, slots: b.parts.size, lights: b.lamps.length });
assert.equal(missed + exposed, 0);

const collider = new T.Mesh(mergeGeometries(b.colliders));
const target = { addEventListener() {} };
const stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
for (const z of [0, -0.35, 0.35]) {
  const actor = new Player(collider, point(-13, 1.84, z), new T.PerspectiveCamera(), stub as unknown as HTMLElement);
  for (let i = 0; i < 45; i++) actor.update(1 / 60);
  for (const x of [4.86, -12.47]) {
    const goal = point(x, 0, z);
    for (let i = 0; i < 625; i++) {
      const dx = goal.x - actor.pos.x,
        dz = goal.z - actor.pos.z;
      if (Math.hypot(dx, dz) < 0.16) break;
      actor.yaw = Math.atan2(-dx, -dz);
      actor.keys.add('KeyW');
      actor.update(1 / 60);
    }
    actor.keys.clear();
    console.log(
      'approach',
      x,
      z,
      'reached',
      actor.pos
        .clone()
        .sub(point(0, 0, 0))
        .toArray(),
    );
    assert(Math.hypot(goal.x - actor.pos.x, goal.z - actor.pos.z) < 0.2, 'blocked route');
    if (x > 0) assert(Math.abs(actor.pos.y - datum - 0.426 - 1.65) < 0.2, 'missed floor');
  }
}
