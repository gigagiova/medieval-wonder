import * as THREE from 'three';
import assert from 'node:assert/strict';
import { Builder, DETAIL } from '../src/builder';
import { brazier } from '../src/lights';
import { field, fastTerrain, setSite, toWorldXZ } from '../src/displace';

const reports = [];
const placements: [number, number, number, number | null][] = [
  [0, 0, 0, null],
  [-4.1, -6.5, 0, null],
  [389, -224, 0, null],
  [-381, -319, 0, null],
  [100, 100, 0, null],
  [5, -3, 2.4, 12],
];
for (const mid of [false, true])
  for (const site of [null, { x: 389, z: -224, rot: -0.927295 }]) {
    setSite(site);
    DETAIL.mid = mid;
    for (const [x, z, y, floor] of placements) {
      const b = new Builder();
      b.absY = floor;
      const delta = field(x, y, z, 'stone', new THREE.Vector3());
      const [cx, cz] = toWorldXZ(x + delta.x, z + delta.z, [0, 0]);
      const h = (floor ?? fastTerrain(cx, cz)) + y + delta.y;
      brazier(b, x, z, y);
      assert.equal(b.absY, floor, 'Builder floor must be restored');
      assert.equal(b.parts.get('charcoal')?.length, 1, 'One shallow fuel bed, no separate chunks');

      // The bowl is hand-shaped. Sample its actual inner wall along the radius
      // through each fuel vertex instead of assuming a straight-sided cone.
      const iron = b.parts.get('iron')!;
      const meshes = iron.map((g) => new THREE.Mesh(g));
      const ray = new THREE.Raycaster();
      let minMargin = Infinity,
        vertices = 0;
      for (const g of [...(b.parts.get('ember') ?? []), ...(b.parts.get('charcoal') ?? [])]) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const py = p.getY(i),
            dx = p.getX(i) - cx,
            dz = p.getZ(i) - cz;
          const r = Math.hypot(dx, dz);
          assert(py - h >= 1.115 - 0.00001 && py - h < 1.25);
          // Lift by 0.05 mm to avoid casting exactly along the flat bottom.
          ray.ray.origin.set(cx, py + 0.00005, cz);
          if (r < 0.0001) ray.ray.direction.set(1, 0, 0);
          else ray.ray.direction.set(dx / r, 0, dz / r);
          const wall = ray.intersectObjects(meshes, false)[0];
          assert(wall && wall.distance > r, `Fuel outside the bowl at ${x},${z}`);
          minMargin = Math.min(minMargin, wall.distance - r);
          vertices++;
        }
      }
      assert(vertices > 0);
      assert(b.flames[0].pos.distanceTo(new THREE.Vector3(cx, h + 1.2, cz)) < 1e-6);
      assert(b.lamps[0].pos.distanceTo(new THREE.Vector3(cx, h + 1.55, cz)) < 1e-6);

      // All three legs can now share one iron mesh. Check each foot separately.
      const feet = [Infinity, Infinity, Infinity];
      for (const g of iron) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const angle = Math.atan2(p.getX(i) - cx, p.getZ(i) - cz) - (site?.rot ?? 0);
          const k = (3 + Math.round((angle * 3) / (2 * Math.PI))) % 3;
          feet[k] = Math.min(feet[k], p.getY(i) - h);
        }
      }
      assert(feet.every((f) => f >= 0 && f < 0.03));
      reports.push({
        site: !!site,
        mid,
        x,
        z,
        y,
        floor,
        vertices,
        minWallClearance: minMargin,
        feetAboveBase: feet,
        flameCentered: true,
        floorRestored: true,
      });
    }
  }
setSite(null);
DETAIL.mid = false;
console.log(JSON.stringify(reports, null, 2));
