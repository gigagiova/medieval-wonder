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
  const leaks:P2[]=[];
  let samples=0;
  for(let u=-4.15;u<16.25;u+=.13)for(let v=-2.92;v<21.22;v+=.13){
    const p=pt(u,v,1.7);
    assert(!insideWalls(p.x,p.z));
    const floor=walk.raycastFirst(new Ray(pt(u,v,.07),down),FrontSide);
    assert(floor&&floor.point.y>datum-.001,'missing pavement');
    if(u>13&&v<3.52)continue; // Open paved apron beside the east gable.
    if(u>-2.48&&u<10.73&&v>5.85&&v<15.95)continue;
    // Only sample open floor, not the inside of a wall or lintel.
    if(Math.abs(v-3.52)<.52||Math.abs(v-18.27)<.52||Math.abs(u-13)<.61||Math.abs(u-12.71)<.61)continue;
    if(!geometry.raycastFirst(new Ray(p,up),FrontSide))leaks.push([u,v]);
    samples++;
  }
  console.log({mid,triangles:render.attributes.position.count/3,colliders:collision.attributes.position.count/3,samples,leaks:leaks.length,first:leaks.slice(0,3)});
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
