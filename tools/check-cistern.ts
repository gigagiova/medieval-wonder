// npx tsx tools/check-cistern.ts
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {MeshBVH} from 'three-mesh-bvh';
import {Builder,DETAIL} from '../src/builder';
import {setSite} from '../src/displace';
import {SITES,siteToWorld} from '../src/benevento/sites';
import {buildCistern,cisternDatum,CISTERN} from '../src/benevento/cistern';
import {PLACED} from '../src/benevento/readables';
const target={addEventListener() {}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
const site=SITES.hortusSophiae, datum=cisternDatum(), d=CISTERN.depth;
const point=(u:number,v:number,h:number)=>{
  const [x,z]=siteToWorld(site,u,v);return new THREE.Vector3(x,datum+h,z);
};
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const b=new Builder();
  setSite(site);
  buildCistern(b);
  setSite(null);
  const model=mergeGeometries([...b.parts.values()].flat(),false)!;
  const bvh=new MeshBVH(model);
  const ray=new THREE.Ray();
  let gaps=0, probes=0;
  for(let x=-5.77;x<5.8;x+=.12)for(let z=-16;z< -4.6;z+=.12) {
    if(Math.abs(x)<.56 && z< -6.61) continue;
    ray.origin.copy(point(x,z,d+1.48));
    for(const s of [-1,1]){
      ray.direction.set(0,s,0); probes++;
      const hit=bvh.raycastFirst(ray,THREE.FrontSide,0,s>0?3.13:1.6);
      if(!hit&&++gaps<4) console.log('Gap',x,z,s);
    }
  }
  console.log({mid,probes,gaps,triangles:model.attributes.position.count/3});
  assert.equal(gaps,0);
  const mesh=new THREE.Mesh(mergeGeometries(b.colliders,false)!);
  const path=[[0,5.42],[0,3.09],[0,-4.85,d],[-1.63,-5.64,d],[-2.58,-15.2,d],[-2.58,-11.68,d],[1.59,-11.68,d],[1.59,-5.41,d],[0,-5.41,d],[0,3.2],[0,5.42]];
  const player=new Player(mesh,point(0,5.42,1.72),new THREE.PerspectiveCamera(),stub as unknown as HTMLElement);
  for(let i=0;i<60;i++)player.update(1/60);
  for(const [u,v,h=0] of path.slice(1)){
    const goal=point(u,v,h+1.65);
    for(let i=0;i<560;i++){
      const dx=goal.x-player.pos.x,dz=goal.z-player.pos.z;
      if(Math.hypot(dx,dz)<.14)break;
      player.yaw=Math.atan2(-dx,-dz);
      player.keys.add('KeyW');player.update(1/60);
    }
    player.keys.clear();
    console.log(u,v,player.pos.distanceTo(goal).toFixed(2));
    assert(player.pos.distanceTo(goal)<.39,'blocked at '+[u,v]);
    if(v===-15.2)assert(player.pos.distanceTo(PLACED.find(p=>p.id==='cisterna')!.pos)<1.25);
  }
}
