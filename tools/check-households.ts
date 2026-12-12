import assert from 'node:assert/strict';
import { roomPlan } from '../src/benevento/furnishings';
import { layoutTown } from '../src/benevento/layout';
import { interiorFrame, buildInterior } from '../src/benevento/interiors';
import { Builder } from '../src/builder';
for (const lot of layoutTown().lots) {
  if (!lot.explore || !lot.front || lot.explore.kind === 'synagoga' || lot.explore.kind === 'ecclesia') continue;
  const data = {
    c: lot.c.map((p) => [p.x, p.y] as [number, number]),
    front: {
      a: [lot.front.a.x, lot.front.a.y] as [number, number],
      b: [lot.front.b.x, lot.front.b.y] as [number, number],
      out: [lot.front.out.x, lot.front.out.y] as [number, number],
    },
    h: lot.h,
    street: lot.street ?? 2,
    seed: 1000 + lot.id * 7919,
    explore: lot.explore,
  };
  const f = interiorFrame(data),
    { a, L, D, e, inn } = f;
  // Flood the room in its local coordinates, allowing 35 cm for the
  // player's capsule. Furniture must leave a route to every readable.
  const { jars, ...fixtures } = roomPlan(f, lot.explore.kind);
  const solids = [...jars, ...Object.values(fixtures)].filter((x) => x !== null && x !== undefined);
  const clear = (x: number, z: number) =>
    x >= f.T + 0.35 &&
    x <= L - f.T - 0.35 &&
    z >= f.T + 0.35 &&
    z <= D - f.T - 0.35 &&
    solids.every(([u, w, l, d]) => Math.hypot(Math.max(0, Math.abs(x - u) - l / 2), Math.max(0, Math.abs(z - w) - d / 2)) > 0.35);
  const queue = [[f.door, f.T + 0.36]],
    seen = new Set<number>();
  assert(clear(queue[0][0], queue[0][1]), lot.explore.id + ' blocked threshold');
  let nearest = Infinity;
  for (const [x, z] of queue) {
    nearest = Math.min(nearest, Math.hypot(x - fixtures.desk[0], z - fixtures.desk[1]));
    for (const [u, w] of [
      [x + 0.1, z],
      [x - 0.1, z],
      [x, z + 0.1],
      [x, z - 0.1],
    ]) {
      const k = Math.round(u * 10) * 1000 + Math.round(w * 10);
      if (seen.has(k) || !clear(u, w)) continue;
      seen.add(k);
      queue.push([u, w]);
    }
  }
  assert(nearest < 1.55, lot.explore.id + ' unreachable article: ' + nearest);
  const at = (u: number, w: number) => a.clone().addScaledVector(e, u).addScaledVector(inn, w);
  const cam = (u: number, w: number, tu: number, tw: number, pitch: number) => {
    const p = at(u, w),
      q = at(tu, tw);
    return [p.x.toFixed(3), '-', p.y.toFixed(3), Math.atan2(p.x - q.x, p.y - q.y).toFixed(4), pitch].join(',');
  };
  let tris = 0;
  const b = new Builder();
  b.add = (g) => {
    for (const v of g.attributes.position.array) assert(Number.isFinite(v));
    tris += (g.index?.count ?? g.attributes.position.count) / 3;
  };
  buildInterior(b, data);
  console.log(
    lot.explore.id,
    tris,
    'tris, closest approach',
    nearest.toFixed(2),
    'm, ?shot=' + cam(L * 0.78, 1.25, L * 0.33, D * 0.63, -0.17),
  );
}
