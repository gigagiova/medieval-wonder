// Compare the mapped western enlargement with the court rows. This is
// a study outline. No later curtain is built in the game.
import { strict as assert } from 'node:assert';
import { distPolyline, inPoly, WALL700, type P2 } from '../src/benevento/geo';
import { inset, triggioPaths } from '../src/benevento/triggio';
import { westSites } from '../src/benevento/west';
import { enclosure as ring, earlierEdge as early, outerEdge as later } from './benevento/western-extent';
assert.deepEqual(early[0], later[0]);
assert.deepEqual(early.at(-1), later.at(-1));
const area =
  Math.abs(
    ring.reduce((a, [x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length];
      return a + x * Z - z * X;
    }, 0),
  ) / 20000;

// Sample every edge at intervals of at most 25 cm, including both ends.
function sample(line: P2[]) {
  return line.slice(1).flatMap(([x, z], i) => {
    const [a, b] = line[i],
      n = Math.ceil(Math.hypot(x - a, z - b) * 4);
    return Array.from({ length: n + 1 }, (_, j): P2 => [a + ((x - a) * j) / n, b + ((z - b) * j) / n]);
  });
}
let insideLots = 0,
  westOfTheatre = 0;
let near = 0,
  contained = 0,
  lots = 0;
const rows = westSites.filter((p) => p.kind === 'insula');
for (const p of rows) {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry),
    w = p.w / 2 - inset,
    d = p.d / 2 - inset;
  const edges = sample(
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
      [-w, -d],
    ].map(([x, z]): P2 => [p.x + c * x + s * z, p.z - s * x + c * z]),
  );
  if (edges.every(([x, z]) => inPoly(x, z, ring))) {
    contained++;
    insideLots += p.lots!;
    if (edges.every(([x]) => x < -234.92)) westOfTheatre += p.lots!;
  }
  if (edges.some(([x, z]) => distPolyline(x, z, later) < 10)) near++;
  lots += p.lots!;
}
const paths = triggioPaths.filter((path) => sample(path).every(([x, z]) => inPoly(x, z, ring)));
const junction = distPolyline(...early[0], WALL700, true);
console.log({
  hectares: area.toFixed(2),
  rows: rows.length,
  lots,
  contained,
  insideLots,
  westOfTheatre,
  near,
  pathsInside: paths.length,
  westJunctionGap: junction.toFixed(1),
});
assert(area > 12.4 && area < 12.6);
assert(inPoly(-234.92, -26.18, ring) && inPoly(-22.98, 6.81, ring));
assert(!inPoly(-593, -214, ring) && !inPoly(-548, -392, ring));
// Catch a regression to the former narrow strip. Compare complete
// rows, excluding any row that straddles the measurement line.
assert(insideLots >= 450 && westOfTheatre >= 200);
assert(lots - insideLots >= 180, 'missing western approaches');
