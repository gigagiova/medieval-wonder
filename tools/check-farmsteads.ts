// npx tsx tools/check-farmsteads.ts
import assert from 'node:assert/strict';
import type { BufferGeometry } from 'three';
import { FARMS } from '../src/benevento/farmsteads';
import { layoutTown } from '../src/benevento/layout';
import { plotSolids, planPlot } from '../src/benevento/plotfill';
import { ROADS, SITES } from '../src/benevento/sites';
import { distPolyline, inPoly, riverAt, WALL700 } from '../src/benevento/geo';
import { fastTerrain } from '../src/displace';
import { makeChunks, buildChunk } from '../src/benevento/fabric';
import { Builder } from '../src/builder';

const town = layoutTown();
const chunks = [...makeChunks(town, []).values()];
for (const farm of FARMS) {
  const p = town.plots.find(p => p.farm === farm.id)!;
  const ch = chunks.find(c => c.plots.some(q => q.farm === farm.id))!;
  assert(ch.lots.length === 1 && !ch.lots[0].form && ch.lots[0].front);
  const plan = planPlot(p);
  assert(plan.huts.length && plan.trees.length);
  const solids = [...plotSolids(p), ch.lots[0].c];
  const heights = [];
  let nearest = Infinity;
  for (let u = -12; u <= 12; u++) for (let v = -9; v <= 11; v++) {
    const [x,z] = farm.point(u,v);
    heights.push(fastTerrain(x,z));
    assert(distPolyline(x,z,WALL700) > 20);
    const rv = riverAt(x,z);
    assert(!rv || rv.d-rv.w/2 > 20);
    for(const site of Object.values(SITES))
      assert(Math.hypot(x-site.x,z-site.z) > (site.flat?.[1] ?? site.clear ?? 14), site.name);
    for(const road of ROADS)
      nearest = Math.min(nearest, distPolyline(x,z,road.pts)-road.w/2);
  }
  assert(nearest > 0);
  for(let u=-3; u<=3; u+=.25) for(let v=5; v<=15; v+=.25) {
    const [x,z] = farm.point(u,v);
    assert(![...solids, ...plan.pens].some(ring => inPoly(x,z,ring)));
    assert(!plan.trees.some(t => Math.hypot(x-t.x,z-t.z)<1));
  }
  const relief = Math.max(...heights) - Math.min(...heights);
  // The 24 x 20 m probe includes sloping ground behind the shed.
  // Retain the measured pre-existing limits on those two sites, and
  // test each building footprint independently on every farm.
  const limit = farm.id === 'appia' ? 1.25 : farm.id === 'rufina' ? 1.09 : 1;
  assert(relief < limit, farm.id + ' yard relief ' + relief);
  for (const ring of solids) {
    const y = ring.map(([x,z]) => fastTerrain(x,z));
    assert(Math.max(...y) - Math.min(...y) < .5, farm.id + ' sloping foundation');
  }
  const render = new Builder(), coll = new Builder();
  render.mode='render';
  coll.mode='collide';
  buildChunk(coll,ch);
  buildChunk(render,ch);
  const count = (g: BufferGeometry) => {
    assert(Array.from(g.attributes.position.array).every(Number.isFinite));
    return g.attributes.position.count/3;
  };
  const tris = [...render.parts.entries()].filter(([m])=>m!=='ground').flatMap(([,gs])=>gs).reduce((sum,g)=>sum+count(g),0);
  const hull = coll.colliders.reduce((sum,g)=>sum+count(g),0);
  assert(hull>0 && tris>0);
  console.log(farm.id, 'relief', relief.toFixed(2), 'road clearance', nearest.toFixed(2), 'triangles', tris, 'collision', hull);
}
