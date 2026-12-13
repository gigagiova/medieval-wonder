// Run with node --import tsx tools/check-frontages.ts
import assert from 'node:assert/strict';
import { layoutTown, HOUSE, RESERVED, OUTSIDE } from '../src/benevento/layout';
import { frontages, innerCourt } from '../src/benevento/frontages';
import { planPlot, plotSolids } from '../src/benevento/plotfill';
import { courtPlan, courtLines } from '../src/benevento/triggio';
import { westSites } from '../src/benevento/west';
import { distPolyline, type P2 } from '../src/benevento/geo';

const original = layoutTown(700, false, false);
const town = layoutTown();
assert.deepEqual(town.streets, original.streets);
assert.deepEqual(town.lots.slice(0, original.lots.length), original.lots);
const houses = town.lots.slice(original.lots.length);
for (const lot of houses) {
  assert(lot.id > 20000 && lot.front && lot.c.length === 4);
  for (const v of lot.c) assert(![HOUSE, RESERVED, OUTSIDE].includes(original.r.at(v.x, v.y)));
}
assert.deepEqual(town.wells, original.wells);
const routes = town.streets
  .filter((s) => s.kind === 'lane' && s.reference !== undefined)
  .map((s) => ({ line: s.pts.map((q) => q.toArray() as P2), half: s.w / 2 }));
const housing = new Map<string, number>();
let courtyards = 0,
  restored = 0;
let total = 0,
  shared = 0;
for (const p of town.plots) {
  if (!p.frontage) continue;
  const [x, z, ry, w, d, n, repairs, zone] = p.frontage;
  const c = Math.cos(ry),
    s = Math.sin(ry);
  const block = innerCourt(p.frontage, p.seed);
  if (block) {
    const plots = courtPlan(block.w, block.d, n, p.seed, !!repairs, repairs);
    courtyards += n;
    restored += Math.abs(repairs);
    assert.equal(plots.filter((q) => q.home).length, Math.abs(repairs));
    const walls = plotSolids(p);
    for (const [i, q] of plots.entries()) {
      assert(q.half >= 0.9);
      for (const [a, b] of courtLines(plots, i)) assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3);
      for (const ring of walls) assert(ring.every(([x, z]) => Number.isFinite(x + z)));
    }
  } else {
    const { shells, ruins } = planPlot(p);
    assert.equal(shells.length, n);
    assert.equal(ruins.length, 3 * n + 1);
    assert.equal(shells.filter((h) => h.use).length, Math.abs(repairs));
    for (const room of shells) {
      if (room.use) {
        assert(room.roof && room.h - 0.31 * d > 2.6);
        housing.set(room.use, (housing.get(room.use) ?? 0) + 1);
      }
    }
  }
  total += n;
  shared += n - 1;
  for (let i = 0; i <= Math.ceil(n * w * 3); i++) {
    const u = n * w * (i / Math.ceil(n * w * 3) - 0.5);
    for (let v = -d / 2; v <= d / 2 + 1.2; v += 0.3) {
      const X = x + c * u + s * v,
        Z = z - s * u + c * v;
      assert(![HOUSE, RESERVED, OUTSIDE].includes(original.r.at(X, Z)), 'Reserved approach ' + [X, Z]);
    }
    for (const { line, half } of routes)
      for (const v of [-d / 2, 0, d / 2])
        assert(
          distPolyline(x + c * u + s * v, z - s * u + c * v, line, false) > half + 0.55,
          'Lane obstruction ' + [x, z],
        );
  }
  if (zone === 'corso') assert(distPolyline(x + (s * d) / 2, z + (c * d) / 2, routes[0].line, false) < 10);
}
console.log({ total, shared, housing, houses: houses.length, courtyards, restored });
const inner = frontages.filter((r) => r[5] > 1).map((r) => [r[3] * r[5], r[4], r[3]]);
const outer = westSites
  .filter((r) => r.lots && r.lots > 1)
  .map((r) => [r.w - 2.42, r.d - 2.42, (r.w - 2.42) / r.lots!]);
const means = (rows: number[][]) => [0, 1, 2].map((i) => rows.reduce((a, b) => a + b[i], 0) / rows.length);
console.log(
  'Multi-parcel rows, mean length / depth / property width',
  inner.length,
  means(inner),
  outer.length,
  means(outer),
);
for (const [i, v] of means(inner).entries()) assert(Math.abs(v / means(outer)[i] - 1) < 0.2);
assert(total > 460 && shared > 300 && courtyards > 250);
let breached = 0,
  robbed = 0,
  near = 0;
for (const p of westSites) {
  if (!p.lots) continue;
  const plots = courtPlan(p.w, p.d, p.lots, p.seed, !!p.inhabited);
  for (const [i, q] of plots.entries()) {
    const walls = courtLines(plots, i);
    assert(walls.every(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3));
    assert.equal(
      walls.some(([a, b]) => a[1] === q.depth / 2 && b[1] === q.depth / 2),
      !q.breached,
    );
    if (q.breached) breached++;
    if (q.robbed) robbed++;
    if (q.home) {
      near++;
      assert(!q.breached);
    }
  }
}
assert(robbed > 100 && breached > robbed && near === 26);
console.log({ breached, robbed, near });
