// node --import tsx tools/check-cartography.ts
import assert from 'node:assert/strict';
import { fitSheet, mapRivers, sheet } from '../src/cartography';
import { distPolyline, RIVERS } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
import { westSites } from '../src/benevento/west';
import { rng } from '../src/builder';
import { cellarulo, pottersWay } from '../src/benevento/cellarulo-plan';
import { footingLayout, fringeInk } from '../src/benevento/fringe-plan';

let views = 0;
for (const [w, h] of [
  [390, 844],
  [844, 390],
  [1536, 942],
  [3440, 1440],
  [5120, 2880],
]) {
  for (const max of [5, 32])
    for (const x of [-1e5, 0, 1e5])
      for (const z of [-1e5, 0, 1e5])
        for (const zoom of [0, 0.01, 0.5529, 1.2, 100]) {
          const v = fitSheet(x, z, zoom, w, h, max);
          assert(v.x - w / (2 * v.k) >= sheet.x0 && v.x + w / (2 * v.k) <= sheet.x1);
          assert(v.z - h / (2 * v.k) >= sheet.z0 && v.z + h / (2 * v.k) <= sheet.z1);
          assert.deepEqual(fitSheet(v.x, v.z, v.k, w, h, max), v);
          views++;
        }
}

const rivers = mapRivers(RIVERS);
for (const r of rivers) {
  for (const end of [r.pts[0], r.pts.at(-1)!]) {
    const [x, z] = end;
    const edge = Math.max(sheet.x0 - x, x - sheet.x1, sheet.z0 - z, z - sheet.z1);
    const joins = rivers.some((q) => q !== r && distPolyline(x, z, q.pts) + r.w / 2 < q.w / 2);
    assert(joins || edge > r.w * 0.6, r.name + ' ends inside sheet at ' + end);
  }
}

const road = ROADS.find((r) => r.name === 'Via Traiana')!;
let clearance = Infinity;
for (let i = 1; i < road.pts.length; i++) {
  const [x, z] = road.pts[i - 1],
    [u, v] = road.pts[i];
  const n = Math.ceil(Math.hypot(u - x, v - z));
  for (let j = 0; j <= n; j++)
    for (const r of rivers) {
      const d = distPolyline(x + ((u - x) * j) / n, z + ((v - z) * j) / n, r.pts);
      clearance = Math.min(clearance, d - r.w * 0.6 - road.w / 2);
    }
}
assert(Number.isFinite(clearance) && clearance > 1, 'Via Traiana encroaches on the bank');
const fringe = westSites.filter((p) => p.fringe);
// The plateau must reach well beyond the track, on both sides of the
// old gate. Compare the actual surviving cross sections across the slope.
const sectors = [0, 0, 0, 0],
  inner: number[] = [],
  outer: number[] = [];
assert.equal(new Set(fringe.map((p) => p.seed)).size, fringe.length);
for (const p of fringe) {
  assert(!p.inhabited);
  const lines = fringeInk(p);
  assert(lines.length && lines.flat(2).every(Number.isFinite));
  const radius = Math.hypot(p.w, p.d) / 2;
  const yard = Math.hypot(p.x - cellarulo.x, p.z - cellarulo.z);
  assert(yard > radius + 38 && distPolyline(p.x, p.z, pottersWay) > radius + 3);
  if (distPolyline(p.x, p.z, pottersWay) > 45)
    sectors[Number(p.x < -1000) * 2 + Number(p.z < cellarulo.z)]++;
  if (p.kind === 'trace' || p.kind === 'range') {
    const { runs, rise } = footingLayout(p, rng(p.seed));
    if (p.kind === 'range') assert(runs.length >= 2);
    const dist = Math.hypot(p.x + 555, p.z + 303);
    if (dist < 245) inner.push(rise);
    if (dist > 565) outer.push(rise);
    // Collision and mid-distance passes must keep the same breaks.
    const ends = (sections: number[][][]) => sections.map((s) => [s[0], s.at(-1)]);
    for (const coll of [false, true]) {
      const reduced = footingLayout(p, rng(p.seed), coll, !coll);
      assert.deepEqual(ends(reduced.runs), ends(runs));
    }
  }
  for (const r of [...rivers, ...ROADS])
    assert(distPolyline(p.x, p.z, r.pts) > radius + r.w / 2, 'Blocked route at ' + p.seed);
}
assert(
  sectors.every((n) => n >= 15),
  'Empty quarter west of the arena: ' + sectors,
);
const mean = (a: number[]) => a.reduce((s, h) => s + h, 0) / a.length;
assert(mean(outer) < mean(inner) * 0.8, 'No outward decay in the masonry');
console.log({ sectors, innerHeight: mean(inner), outerHeight: mean(outer) });
console.log({ views, fringe: fringe.length, traianaBankClearance: clearance });
