// npx tsx tools/check-san-modesto.ts
import assert from 'node:assert/strict';
import {FrontSide, DoubleSide, Vector3, Ray} from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Builder,DETAIL} from '../src/builder';
import {setSite} from '../src/displace';
import {SITES,siteToWorld} from '../src/benevento/sites';
import {insideWalls,type P2} from '../src/benevento/geo';
import {buildSanModesto,modestoDatum,modestoPoint} from '../src/benevento/san-modesto';

const site=SITES.sanctusModestus, datum=modestoDatum();
function pt(u:number,v:number,y:number) {
  const [x,z]=siteToWorld(site,...modestoPoint(u,v));
  return new Vector3(x,datum+y,z);
}
const build=(mode:Builder['mode'])=>{
  const b=new Builder();
  b.mode=mode;
  setSite(site);
  try { buildSanModesto(b); } finally { setSite(null); }
  assert.equal(b.absY,null);
  return b;
};
const up=new Vector3(0,1,0),down=up.clone().negate();
for(const mid of [false,true]) {
  DETAIL.mid=mid;
  const b=build('full');
  const render=mergeGeometries([...b.parts.values()].flat());
  const geometry=new MeshBVH(render);
  const collision=mergeGeometries(b.colliders);
  const walk=new MeshBVH(collision);
  assert.deepEqual(collision.attributes.position.array, mergeGeometries(build('collide').colliders).attributes.position.array);
  // Look from the upper landing at the bed above the arch. A face
  // visible only from inside the retaining wall leaves a dark wedge.
  const eye=pt(-.31,5.35,1.65);
  for(let i=-37;i<=37;i++)for(let j=-23;j<=24;j++){
    const target=pt(-.31+i*.02,12.25,j*.02);
    const ray=new Ray(eye,target.clone().sub(eye).normalize());
    const cover=geometry.raycastFirst(ray,FrontSide);
    assert(cover && cover.point.distanceTo(target)<.23,`stair arch seam at ${i}, ${j}`);
  }
  const leaks:P2[]=[];
  let samples=0;
  for(let u=-4.15;u<16.25;u+=.13)for(let v=-2.92;v<21.22;v+=.13){
    const p=pt(u,v,1.7);
    assert(!insideWalls(p.x,p.z));
    const floor=walk.raycastFirst(new Ray(pt(u,v,.07),down),FrontSide);
    if(u>-1.16 && u<.54 && v>7.18 && v<12.47){
      // The only cut in the upper floor is now a worn flight of steps.
      const ramp=datum-(v-7.18)*.18/.29;
      const step=walk.raycastFirst(new Ray(pt(u,v,ramp-datum+.05),down),FrontSide,0,.27);
      assert(step,`missing tread at ${u},${v}`);
    } else assert(floor&&floor.point.y>datum-.001,`missing pavement at ${u},${v}`);
    if(u>13&&v<3.52)continue; // Open paved apron beside the east gable.
    if(u>-2.48&&u<10.73&&v>5.85&&v<15.95)continue;
    // Only sample open floor, not the inside of a wall or lintel.
    if(Math.abs(v-3.52)<.52||Math.abs(v-18.27)<.52||Math.abs(u-13)<.61||Math.abs(u-12.71)<.61)continue;
    if(!geometry.raycastFirst(new Ray(p,up),FrontSide))leaks.push([u,v]);
    samples++;
  }
  // Daylight must come from the arches, never through the vault or floor.
  let lower=0;
  for(let u=-4.16;u<16.14;u+=.14)for(let v=12.57;v<21.13;v+=.14){
    const below=pt(u,v,-4.86+.06);
    for(const mesh of [walk,geometry]){
      const base=mesh.raycast(new Ray(below,down),FrontSide,0,.1);
      assert(base.some(hit=>Math.abs(hit.point.y-datum+4.86)<.002),`lower pavement at ${u},${v}`);
      const soffit=mesh.raycastFirst(new Ray(pt(u,v,-2.71),up),FrontSide,0,2.35);
      assert(soffit,`missing vault at ${u},${v}`);
    }
    lower++;
  }
  console.log({mid,lower,triangles:render.attributes.position.count/3,colliders:collision.attributes.position.count/3,samples,leaks:leaks.length,first:leaks.slice(0,3)});
  assert.equal(leaks.length,0);
  function route(...pts:P2[]){
    for(let i=1;i<pts.length;i++){
      const [x,v]=pts[i-1],[u,z]=pts[i];
      for(const h of [.33,1,1.69])for(const offset of [-.33,0,.33]){
        const start=pt(x,v,h), dir=pt(u,z,h).sub(start),len=dir.length();
        dir.normalize();
        start.addScaledVector(dir.clone().cross(up),offset);
        const hit=walk.raycastFirst(new Ray(start,dir),DoubleSide,0,len);
        assert(!hit,`Blocked from ${pts[i-1]} to ${pts[i]} at height ${h}`);
      }
    }
  }
  route([-6.6,0],[10.4,0]);
  route([4,0],[4,5],[4,8.9],[2.55,8.9],[2.55,12.72],[4,12.72],[4,19.6],[3.2,19.6]);
  route([-6.6,6.2],[-3.5,6.2],[-3.5,4.95],[11.63,4.95],[11.63,9.05],[15.4,9.05],[15.4,8]);
  route([-3.5,4.95],[-3.5,17],[11.63,17],[11.63,4.95]);
}
