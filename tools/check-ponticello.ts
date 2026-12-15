// node --import tsx tools/check-ponticello.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { ponticello } from '../src/benevento/five-sites';
import { siteToWorld, SITES } from '../src/benevento/sites';
import { buildRivers } from '../src/benevento/rivers';

import { riverAt } from '../src/benevento/geo';
import { ACROSS, riverRibbon } from '../src/benevento/river-footprint';

const b=new Builder(), s=SITES.pontesNicola;
// Check both the rendered flow vector and the valley that actually
// clips the sheet of water. A correct plan line alone can hide a dry pier.
let offset=0;
for (let v=-5;v<=5;v++) {
  const [x,z]=siteToWorld(s,0,v);
  const water=riverAt(x,z);
  assert(water && water.river.name==='San Nicola' && water.d<1e-5);
  if (v%5===0) {
    const k=water.river.pts.findIndex(([a,b])=>Math.hypot(x-a,z-b)<1e-5);
    assert(k>=0);
    const { flow }=riverRibbon(water.river);
    const i=2*(k*(ACROSS+1)+ACROSS/2);
    assert(Math.hypot(flow[i]+Math.sin(s.rot),flow[i+1]+Math.cos(s.rot))<1e-5);
  }
  const banks=[-1,1].map(sign=>{
    for(let i=0;i<240;i++){
      const u=sign*i*.05;
      if(fastTerrain(...siteToWorld(s,u,v))>=water.level) return u;
    }
    throw Error('Missing bank at '+v);
  });
  assert(banks[0]<-2.5 && banks[1]>2.5,'Dry arch at '+v);
  offset=Math.max(offset,Math.abs(banks[0]+banks[1])/2);
}
console.log('Maximum bank midpoint offset (m)',offset);
assert(offset<.55);
setSite(s);
ponticello(b);
setSite(null);
assert.equal(b.absY,null);
const ground=new T.PlaneGeometry(68,68,106,106).rotateX(-Math.PI/2).translate(s.x,0,s.z);
const p=ground.attributes.position;
for(let i=0;i<p.count;i++)p.setY(i,fastTerrain(p.getX(i),p.getZ(i)));
const terrain=ground.toNonIndexed();
terrain.deleteAttribute('normal');terrain.deleteAttribute('uv');
const walking=new MeshBVH(mergeGeometries(b.colliders));
const surface=new MeshBVH(mergeGeometries([...b.parts.values()].flat()));
const down=new T.Vector3(0,-1,0);
function point(u:number,v:number,h:number) {
  const [x,z]=siteToWorld(s,u,v);
  return new T.Vector3(x,h,z);
}
for(let i=-160;i<=160;i++)for(const v of [-2,-1,0,1,2]){
  const ray=new T.Ray(point(i/10,v,24),down);
  const a=walking.raycastFirst(ray), c=surface.raycastFirst(ray);
  assert(a&&c&&Math.abs(a.distance-c.distance)<.01,'Paving mismatch at '+[i/10,v]);
}
const stub={addEventListener(){},style:{},classList:{remove(){}}};
Object.assign(globalThis,{...stub,location:{search:''},matchMedia:()=>({matches:false}),document:{...stub,getElementById:()=>stub}});
const {Player}=await import('../src/player');
const water=new Builder();
buildRivers(new T.Scene(),water);
const collider=new T.Mesh(mergeGeometries([terrain,...b.colliders,...water.colliders]));
for(const dir of [1,-1]){
  const player=new Player(collider,point(-22*dir,0,23),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  player.yaw=s.rot-dir*Math.PI/2;
  for(let i=0;i<50;i++)player.update(1/30);
  const start=player.pos.clone();
  player.keys.add('KeyW');
  for(let i=0;i<315;i++){
    player.update(1/30);
    assert(player.onGround,'Lost footing at '+player.pos.toArray());
  }
  assert(player.pos.distanceTo(start)>43,'Blocked at '+player.pos.toArray());
}
console.log('Ponticello passed 1,605 paving samples and both walking directions.');
