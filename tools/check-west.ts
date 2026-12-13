// Check the actual displaced skins, worker batches and collision proxies.
// npx tsx tools/check-west.ts
import assert from 'node:assert/strict';
import { Builder, DETAIL } from '../src/builder';
import { courtPlan, inset } from '../src/benevento/triggio';
import { westSites } from '../src/benevento/west';
import { westFrontages, type WestSite } from '../src/benevento/west-plan';
import { westBuilding } from '../src/benevento/west-build';
import { bake, CHUNK } from '../src/benevento/fabric';
import { WALL700, distPolyline, inPoly } from '../src/benevento/geo';
import { ROADS, SITES, siteToWorld } from '../src/benevento/sites';

function offset(p: WestSite, x: number, z: number) {
  const dx = x - p.x,
    dz = z - p.z,
    c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  return Math.max(Math.abs(dx * c - dz * s) - p.w / 2, Math.abs(dx * s + dz * c) - p.d / 2);
}
function separation(a: WestSite, b: WestSite) {
  const c = Math.abs(Math.cos(a.ry - b.ry)),
    s = Math.abs(Math.sin(a.ry - b.ry));
  return offset({ ...a, w: a.w + b.w * c + b.d * s, d: a.d + b.d * c + b.w * s }, b.x, b.z);
}
const hall = SITES.quadraginta;
const oldShops = [
  [38, -7.14, 8.4, 7.65, 0.04],
  [46.1, -7.33, 7.8, 7.65, 0.01],
  [55.6, -8.3, 6.8, 8.3, -0.14],
  [32.1, 11.4, 9.2, 6.2, -0.1],
  [40.2, 11.8, 7.1, 6.05, 0.07],
  [49.6, 13, 7, 7.7, -0.19],
].map(([u, v, w, d, theta]) => {
  const [x, z] = siteToWorld(hall, u, v);
  return { x, z, w, d, ry: hall.rot + theta, seed: 0, kind: 'house' } as WestSite;
});
let nearest = Infinity,
  edge = Infinity,
  wall = Infinity,
  tests = 0;
for (const [i, p] of westSites.entries()) {
  assert(!inPoly(p.x, p.z, WALL700));
  for (const q of westSites.slice(i + 1)) {
    nearest = Math.min(nearest, Math.max(separation(p, q), separation(q, p)));
  }
}
assert(nearest >= 1.72, 'pinched alley');
for (const [j, path] of [...westFrontages, ...ROADS.map((r) => r.pts)].entries()) {
  const track = j < westFrontages.length;
  const reserve = track ? 1.52 : ROADS[j - westFrontages.length].w / 2 + 1.6;
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      dx = path[i][0] - x,
      dz = path[i][1] - z;
    const n = Math.ceil(Math.hypot(dx, dz) * 3);
    for (let k = 0; k <= n; k++) {
      const u = x + (dx * k) / n,
        v = z + (dz * k) / n;
      if (u > 145 || u < -1450 || v > 160 || v < -800) continue;
      if (track) {
        assert(!inPoly(u, v, WALL700), 'path through wall');
        wall = Math.min(wall, distPolyline(u, v, WALL700, true));
        for (const q of oldShops) assert(offset(q, u, v) > 1.1, 'existing gallery shop');
      }
      for (const q of westSites) {
        if (Math.abs(q.x - u) > 24 || Math.abs(q.z - v) > 24) continue;
        // Euclidean distance to the rotated rectangle, including near corners.
        const c = Math.cos(q.ry),
          s = Math.sin(q.ry);
        const r = Math.hypot(
          Math.max(0, Math.abs((u - q.x) * c - (v - q.z) * s) - q.w / 2),
          Math.max(0, Math.abs((u - q.x) * s + (v - q.z) * c) - q.d / 2),
        );
        assert(r >= reserve, 'path clearance ' + [j, i, u, v, q.seed, r]);
      }
      tests++;
    }
  }
}
console.log({ tests, nearest, wall });
assert(wall > 4);
// At each door, cast outwards perpendicular to the facade. A nearby
// street behind the row or across its end must not count as frontage.
// For the whole row compare setbacks near both ends and at every door.
const streets = [...westFrontages, ...ROADS.map((r) => r.pts)];
function streetFront(p: WestSite, path: (typeof streets)[number], samples: number[]) {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  const points = path.map(([x, z]) => [(x - p.x) * c - (z - p.z) * s, (x - p.x) * s + (z - p.z) * c - (p.d / 2 - inset)]);
  const distances = samples.map((u) => {
    let distance = Infinity;
    for (let j = 1; j < points.length; j++) {
      const [a, b] = points[j - 1],
        [x, z] = points[j];
      if (Math.abs(x - a) < 0.001) continue;
      const t = (u - a) / (x - a);
      if (t < 0 || t > 1) continue;
      const d = b + (z - b) * t;
      if (d > 0) distance = Math.min(distance, d);
    }
    return distance;
  });
  const far = Math.max(...distances),
    near = Math.min(...distances);
  return far <= 7 && far - near < 1.4 ? far : Infinity;
}
const distances: number[] = [];
for (const p of westSites)
  if (p.lots) {
    const end = p.w / 2 - inset - 0.2;
    const doors = courtPlan(p.w, p.d, p.lots, p.seed, !!p.inhabited).map((q) => q.door);
    const far = Math.min(...streets.map((path) => streetFront(p, path, [-end, ...doors, end])));
    assert(Number.isFinite(far), 'row does not follow street ' + JSON.stringify(p));
    distances.push(far);
  }
console.log({ aligned: distances.length, furthest: Math.max(...distances) });
const totals = [0, 0, 0],
  maxima = [0, 0, 0];
let fires = 0;
for (const p of westSites)
  for (const pass of [0, 1, 2]) {
    const b = new Builder();
    DETAIL.mid = pass === 1;
    b.mode = pass === 2 ? 'collide' : 'render';
    westBuilding(b, p);
    if (!pass) fires += b.flames.length;
    else assert(!b.flames.length);
    const chunks =
      pass === 2
        ? b.colliders.map((g) => g.attributes.position.array)
        : bake(b, { i: Math.floor(p.x / CHUNK), j: Math.floor(p.z / CHUNK) }).map((m) => m.pos);
    let count = 0;
    for (const v of chunks) {
      assert(v.length % 9 === 0);
      count += v.length / 9;
      for (let k = 0; k < v.length; k += 3) {
        assert(Number.isFinite(v[k] + v[k + 1] + v[k + 2]));
        if (pass === 2) edge = Math.min(edge, -offset(p, v[k], v[k + 2]));
      }
    }
    assert(count > 0 && count < [7400, 850, 160][pass], JSON.stringify({ p, pass, count }));
    totals[pass] += count;
    maxima[pass] = Math.max(maxima[pass], count);
  }
console.log({ sites: westSites.length, totals, maxima, fires, edge });
assert(edge > 0.3 && fires > 0 && fires < 20);
DETAIL.mid = false;
