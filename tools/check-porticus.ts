// npx tsx tools/check-porticus.ts
import { strict as assert } from 'node:assert';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { quadragintaRuins, getTeleports } from '../src/world';
import { SITES, siteToWorld, ROADS, GATES } from '../src/benevento/sites';
import { setSite, fastTerrain } from '../src/displace';

const b = new Builder(),
  site = SITES.quadraginta;
setSite(site);
quadragintaRuins(b);
// Local ground patch on the same elevation function. No other landmarks,
// NPCs, road furniture or gate meshes are included in this test.
b.collide(new T.PlaneGeometry(282, 76, 282, 76).rotateX(-Math.PI / 2).translate(75, 0, 0));
setSite(null);
const mesh = new T.Mesh(mergeGeometries(b.colliders, false)!, new T.MeshBasicMaterial({ side: T.DoubleSide }));
mesh.updateMatrixWorld(true);
const pt = (u: number, v: number, height = 1.8) => {
  const [x, z] = siteToWorld(site, u, v);
  return new T.Vector3(x, fastTerrain(x, z) + height, z);
};
const ray = new T.Raycaster();
let rays = 0;
for (const [x, z, endX, endZ] of [
  [-41, 0, 42, 0],
  [8, 0, 8, -17],
  [26, 0, 26, -12],
  // Pass through all three doorways below the windows.
  [-15.03, 10, -15.03, 4.3],
  [3.465, 10, 3.465, 4.3],
  [21.405, 10, 21.405, 4.3],
]) {
  for (const side of [-0.35, 0, 0.35])
    for (const height of [0.5, 1.75]) {
      const dx = x === endX ? side : 0,
        dz = z === endZ ? side : 0;
      // The road rises outside both mouths. Follow the player's path
      // over the ground, since an 83 m chord intersects the hillside.
      const steps = Math.ceil(Math.hypot(endX-x,endZ-z));
      let a = pt(x+dx,z+dz,height);
      for(let k=1;k<=steps;k++){
        const next = pt(x+dx+(endX-x)*k/steps,z+dz+(endZ-z)*k/steps,height);
        const d = next.clone().sub(a);
        ray.set(a,d.clone().normalize());
        ray.far=d.length();
        assert.equal(ray.intersectObject(mesh).length,0,'obstruction at '+[x,z,side,height,k]);
        rays++;
        a=next;
      }
    }
}
// Ensure a vacuous test of empty land is impossible.
for (const [x, z, dx, dz] of [
  [-20, 0, 0, 1],
  [24, 0, 0, -1],
  [8, -4, -1, 0],
  [26, -10, 1, 0],
]) {
  ray.set(
    pt(x, z),
    pt(x + dx, z + dz)
      .sub(pt(x, z))
      .normalize(),
  );
  ray.far = 2;
  assert.ok(ray.intersectObject(mesh).length, 'missing gallery flank at ' + [x, z]);
  ray.set(pt(x, z), new T.Vector3(0, 1, 0));
  ray.far = 3.6;
  assert.ok(ray.intersectObject(mesh).length, 'missing roof at ' + [x, z]);
}
const target = { addEventListener() {} },
  stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
const path = ROADS.find((r) => r.name === 'Semita Porticus')!.pts;
const [gx, gz] = GATES.find((g) => g.id === 'laurentii')!.at;
const start = new T.Vector3(gx, fastTerrain(gx, gz) + 1.95, gz);
const player = new Player(mesh, start, new T.PerspectiveCamera(), stub as unknown as HTMLElement);
for (let i = 0; i < 40; i++) player.update(1 / 60);
let metres = 0;
const destinations = [
  ...path
    .slice()
    .reverse()
    .map(([x, z]) => new T.Vector3(x, 0, z)),
  pt(26, 0),
  pt(26, -12),
  pt(26, 0),
  pt(8, 0),
  pt(8, -16.8),
  pt(8, 0),
  pt(-41, 0),
  pt(38, 0),
];
for (const goal of destinations) {
  player.keys.add('KeyW');
  for (let i = 0; i < 2200; i++) {
    const dx = goal.x - player.pos.x,
      dz = goal.z - player.pos.z;
    if (Math.hypot(dx, dz) < 0.16) break;
    player.yaw = Math.atan2(-dx, -dz);
    player.update(1 / 60);
    assert.ok(player.onGround, 'lost footing');
    metres += Math.hypot(player.vel.x, player.vel.z) / 60;
  }
  assert.ok(Math.hypot(goal.x - player.pos.x, goal.z - player.pos.z) < 0.16, 'blocked walking to ' + goal.toArray());
}
const tris = [...b.parts.values()].flat().reduce((n, g) => n + g.attributes.position.count / 3, 0);
const teleports = getTeleports();
const arrival = teleports.find((t) => t.name === 'Porticus Romanae');
assert.ok(arrival);
assert.ok(!teleports.some((t) => ['Catacumbae', 'Crypta'].includes(t.name)));
assert.equal(b.props.length, 0);
console.log(
  JSON.stringify(
    {
      triangles: tris,
      materials: b.parts.size,
      lamps: b.lamps.length,
      arrival,
      rays,
      walked: Math.round(metres),
      destinations: destinations.length,
    },
    null,
    2,
  ),
);
