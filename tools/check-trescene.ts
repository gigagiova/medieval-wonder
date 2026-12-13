// npx tsx tools/check-trescene.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, DETAIL } from '../src/builder';
import { fastTerrain } from '../src/displace';
import { layoutTown } from '../src/benevento/layout';
import { makeChunks, ground } from '../src/benevento/fabric';
import { planPlot, plotSolids, ranges } from '../src/benevento/plotfill';
import { Acc } from '../src/arch/kit';
import { byCourt, passages, pontile, cellarium } from '../src/benevento/trescene';
import { inPoly, type P2 } from '../src/benevento/geo';
import { planFront } from '../src/arch/dress';

const layout = layoutTown();
const chunks = [...makeChunks(layout, []).values()];
const lots = chunks.flatMap((c) => c.lots);
const solids = layout.plots.filter((p) => ranges.some(([id]) => id === p.seed)).flatMap(plotSolids);
const clear = (x: number, z: number) => !solids.some((p) => inPoly(x, z, p)) && !lots.some((l) => inPoly(x, z, l.c));
const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
const up = new T.Vector3(0, 1, 0);
function ray(meshes: T.Mesh[], x: number, z: number, dir = up) {
  return (
    new T.Raycaster(new T.Vector3(x, fastTerrain(x, z) + 0.55, z), dir).intersectObjects(meshes, false)[0]?.distance ??
    Infinity
  );
}
const visibleFace = new T.MeshBasicMaterial({ side: T.FrontSide });
let rooms = 0;
for (const plot of layout.plots) {
  if (!ranges.some(([id]) => id === plot.seed)) continue;
  const plan = planPlot(plot);
  for (const home of plan.shells) {
    if (!home.use) continue;
    rooms++;
    const b = new Builder();
    b.mode = 'render';
    const shell = new Acc();
    cellarium(b, shell, home);
    shell.flush(b);
    const soffit = b.parts.get('wood')!.map((g) => new T.Mesh(g, visibleFace));
    if (home.use === 'wool') assert.equal(b.lamps.length, 1);
    assert(!b.lamps.some((l) => l.under) && !b.flames.some((f) => f.under), 'Workshop light assigned to underground zone');
    const { x, z, w, d, ry } = home,
      c = Math.cos(ry),
      s = Math.sin(ry);
    // Trace from the floor towards the tiles. Back-facing roofs must
    // fail even though they look complete when viewed from outside.
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const u = (i * w) / 10,
          t = (j * d) / 10;
        const h = 0.55 + ray(soffit, x + c * u + s * t, z - s * u + c * t);
        assert(Number.isFinite(h), 'Open soffit above ' + [x, z, u, t]);
      }
    const walls = plan.ruins.filter(
      (q) =>
        q.rebuilt &&
        Math.abs((q.x - x) * c - (q.z - z) * s) <= w / 2 + 0.001 &&
        Math.abs((q.x - x) * s + (q.z - z) * c) <= d / 2 + 0.001,
    );
    assert.equal(walls.length, 4, 'Shared walls at ' + [x, z]);
    assert(walls.some((q) => q.profile === 'front' && q.open > 1 && q.lintel));
    for (let t = 0; t <= d / 2 + 0.74; t += 0.125)
      for (const u of [-0.31, 0, 0.31]) assert(clear(x + c * u + s * t, z - s * u + c * t), 'Blocked threshold at ' + [x, z]);
  }
}
assert.equal(rooms, 21);
console.log(rooms, 'open thresholds');
for (const [x, z] of [
  [586.86, -124.67],
  [565.51, -102.77],
])
  for (let i = 0; i < 12; i++)
    assert(clear(x + 0.35 * Math.cos(i * 0.524), z + 0.35 * Math.sin(i * 0.524)), 'Resident inside wall');
const f = lots.find((q) => q.seed === passages[1].seed)!;
const v = (p: P2) => new T.Vector2(...p);
const stair = planFront({ a: v(f.front!.a), b: v(f.front!.b), out: v(f.front!.out) }, f.street, f.h, f.seed).stair!;
for (const mid of [false, true]) {
  DETAIL.mid = mid;
  for (const p of passages) {
    const b = new Builder();
    b.mode = 'render';
    pontile(b, p);
    const meshes = [...b.parts.values()].flat().map((g) => new T.Mesh(g, visibleFace));
    let clearance = Infinity;
    for (let t = -p.depth / 2; t <= p.depth / 2 + 0.001; t += p.depth / 20) {
      const xy = (u: number): P2 => [p.x + u * p.ex - t * p.ez, p.z + u * p.ez + t * p.ex];
      for (const side of [-1, 1]) {
        const point = xy(side * (p.span / 2 + 0.31));
        assert(
          lots.some((q) => q.h >= 7 && inPoly(...point, q.c)),
          'Missing bearing ' + point,
        );
      }
      if (Math.abs(t) > p.depth / 2 - 0.13) continue;
      for (let u = -1; u <= 1; u += 0.1) {
        const point = xy(u);
        assert(clear(...point));
        const h = 0.55 + ray(meshes, ...point);
        assert(Number.isFinite(h) && h > 2.35, 'Vault at ' + point);
        clearance = Math.min(clearance, h);
      }
    }
    console.log(mid ? 'mid' : 'near', p.x, 'lane clearance', clearance.toFixed(2));
    if (p.seed === f.seed) {
      let minimum = Infinity;
      for (let t = 0; t <= stair.land + stair.run; t += 0.04)
        for (const side of [0.2, 0.45, 0.72]) {
          const pos = stair.end
            .clone()
            .lerp(stair.foot, t / (stair.land + stair.run))
            .addScaledVector(v(f.front!.out), side);
          const height = stair.hL * Math.min(1, (stair.land + stair.run - t) / stair.run);
          minimum = Math.min(minimum, 0.55 + ray(meshes, pos.x, pos.y) - height);
        }
      console.log('stair clearance', minimum.toFixed(2));
      assert(minimum > 2.05);
    }
  }
  const wells = layout.wells.filter((w) => byCourt(w.x, w.z));
  const terrain = chunks
    .filter((c) => c.holes.length && wells.some((w) => c.holes.some((h) => inPoly(w.x, w.z, h.pts))))
    .flatMap((c) => {
      const b = new Builder();
      b.mode = 'render';
      ground(b, c);
      return b.parts.get('ground')!.map((g) => new T.Mesh(g, mat));
    });
  const down = up.clone().negate();
  for (const w of wells)
    for (let i = 0; i < 32; i++) {
      const sample = (r: number) =>
        ray(terrain, w.x + r * Math.cos((i * Math.PI) / 16), w.z + r * Math.sin((i * Math.PI) / 16), down);
      assert(!Number.isFinite(sample(0.56)) && Number.isFinite(sample(0.935)), 'Curb at ' + [w.x, w.z, i]);
    }
  console.log(wells.length, 'covered curbs');
}

// Flood the working yards at 20 cm intervals, including neighbouring
// parcels. Confirm there is a route between both residents and both map
// arrivals for a player with a 32 cm radius. This is a footprint test.
const obstacles = [...layout.plots.flatMap(plotSolids), ...lots.map((l) => l.c)]
  .map((points) => ({
    points,
    left: Math.min(...points.map((q) => q[0])),
    right: Math.max(...points.map((q) => q[0])),
    top: Math.min(...points.map((q) => q[1])),
    bottom: Math.max(...points.map((q) => q[1])),
  }))
  .filter((b) => b.left < 611 && b.right > 549 && b.top < -89 && b.bottom > -146);
const nw = 301,
  nh = 276;
const visited = new Uint8Array(nw * nh);
function idx(x: number, z: number) {
  return Math.round((x - 550) * 5) + nw * Math.round((z + 145) * 5);
}
const queue = [idx(598.99, -127.8)];
for (let i = 0; i < queue.length; i++) {
  const k = queue[i];
  if (visited[k]) continue;
  visited[k] = 1;
  const u = k % nw,
    t = Math.floor(k / nw);
  if (!u || u === nw - 1 || !t || t === nh - 1) continue;
  const x = 550 + u / 5,
    z = -145 + t / 5;
  if (layout.wells.some((w) => Math.hypot(x - w.x, z - w.z) < 1.28)) continue;
  if (
    obstacles.some((b) => {
      if (x < b.left - 0.32 || x > b.right + 0.32 || z < b.top - 0.32 || z > b.bottom + 0.32) return false;
      for (let j = 0; j < 8; j++)
        if (inPoly(x + 0.32 * Math.cos((j * Math.PI) / 4), z + 0.32 * Math.sin((j * Math.PI) / 4), b.points)) return true;
      return inPoly(x, z, b.points);
    })
  )
    continue;
  visited[k] = 2;
  for (const n of [k - 1, k + 1, k - nw, k + nw]) if (!visited[n]) queue.push(n);
}
for (const [x, z] of [
  [586.86, -124.67],
  [561.06, -101.77],
  [565.51, -102.77],
  [600.024, -138.762],
])
  assert.equal(visited[idx(x, z)], 2, 'No route to ' + [x, z]);
console.log('Trescene, Gisa, Textrina and Vera connected');
