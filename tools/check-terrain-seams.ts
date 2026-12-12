// npx tsx tools/check-terrain-seams.ts
// Exact 1-D version of the seam check in audit-holes.ts. The height
// difference between piecewise-linear edge profiles peaks at a vertex
// of one profile, so test their combined knots instead of a sample grid.
import {Vector3} from 'three';
import assert from 'node:assert/strict';
import {field, fastTerrain, GROUND_STEP} from '../src/displace';
import {BOUNDS} from '../src/benevento/geo';
import {CHUNK} from '../src/benevento/fabric';

const shift=new Vector3();
const firstX=Math.floor(BOUNDS.x0/CHUNK), endX=Math.ceil(BOUNDS.x1/CHUNK);
const firstZ=Math.floor(BOUNDS.z0/CHUNK), endZ=Math.ceil(BOUNDS.z1/CHUNK);
let worst=0,edges=0,open=0;
for(let i=firstX;i<endX;i++)for(let j=firstZ;j<endZ;j++)for(const alongX of [true,false]){
  const sample=(step:number,offset:number)=>Array.from({length:Math.round(CHUNK/step)+1},(_,k)=>{
    const x=i*CHUNK+(alongX?k*step:0),z=j*CHUNK+(alongX?0:k*step);
    field(x,0,z,'ground',shift);
    return fastTerrain(x+shift.x,z+shift.z)+shift.y+offset;
  });
  const near=sample(GROUND_STEP,0),mid=sample(2,0),far=sample(4,-.03);
  const gap=(a:number[],b:number[])=>{
    let delta=0;
    for(let n=0;n<a.length;n++){
      const u=n*(b.length-1)/(a.length-1),k=Math.min(Math.floor(u),b.length-2);
      delta=Math.max(delta,Math.abs(a[n]-(b[k]+(b[k+1]-b[k])*(u-k))));
    }
    return delta;
  };
  const max=Math.max(gap(near,mid),gap(mid,near),gap(mid,far),gap(far,mid));
  if(max+.02>=.8 && ++open<=8)console.log({i,j,alongX,max});
  edges++; worst=Math.max(worst,max);
}
console.log({edges,worst,open});
assert.equal(open,0);
