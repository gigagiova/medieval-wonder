// npx tsx tools/check-rooms.ts
// Sample each reveal and the full approach to every generated room. The
// travelled strip through a door must clear existing house footprints and
// other plot solids, including neighbouring parcels and stored firewood.
import assert from 'node:assert/strict';
import { layoutTown, HOUSE } from '../src/benevento/layout';
import { planPlot, plotSolids } from '../src/benevento/plotfill';
import { inPoly } from '../src/benevento/geo';

const town = layoutTown();
const solids = town.plots.flatMap(plotSolids).map(ring => ({
  ring,
  left: Math.min(...ring.map(([x])=>x)), right: Math.max(...ring.map(([x])=>x)),
  top: Math.min(...ring.map(([,z])=>z)), bottom: Math.max(...ring.map(([,z])=>z)),
}));
let count=0, area=0, party=0;
for (const p of town.plots) {
  const plan=planPlot(p);
  assert.equal(plan.ruins.filter(w=>w.profile==='front').length,plan.shells.length);
  assert.equal(plan.ruins.filter(w=>w.profile==='gable').length,plan.shells.length);
  party+=4*plan.shells.length-plan.ruins.length;
  count+=plan.shells.length;
  for(const h of plan.shells) area+=h.w*h.d;
  for(const w of plan.ruins) {
    assert(w.profile && w.profile!=='boundary');
    const c=Math.cos(w.ry),s=Math.sin(w.ry);
    for(let u=-w.L/2;u<=w.L/2;u+=.1) for(const v of [-.23,0,.23]) {
      if(Math.abs(u)<w.open/2)continue;
      assert(town.r.at(w.x+c*u+s*v,w.z-s*u+c*v)!==HOUSE,'wall across occupied footprint');
    }
    if(!w.open) continue;
    const near=solids.filter(q=>q.left<w.x+2 && q.right>w.x-2 && q.top<w.z+2 && q.bottom>w.z-2);
    for(let i=-3;i<=3;i++) for(let j=-6;j<=12;j++) {
      const x=w.x+(c*i+s*j)/10,z=w.z+(c*j-s*i)/10;
      assert(town.r.at(x,z)!==HOUSE && !near.some(q=>inPoly(x,z,q.ring)), 'blocked door at '+x+','+z);
    }
  }
}
assert(party>0 && count>0);
console.log(count,'open rooms,',party,'shared walls,',Math.round(area),'square metres between wall centres');
