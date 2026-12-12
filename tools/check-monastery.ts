// npx tsx tools/check-monastery.ts
// Walk in from the fields, visit six rooms, cross the garth and enter the church.
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain,setSite } from '../src/displace';
import { SITES,siteToWorld } from '../src/benevento/sites';
import { nunnery } from '../src/benevento/monastery';
import { church,groundCollider } from '../src/world';
import { CHUNK, type ChunkItems,chunkKey } from '../src/benevento/fabric';

const target={ addEventListener() {} };
const stub={ ...target,style:{},classList:{remove(){}} };
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const { Player }=await import('../src/player');

const site=SITES.sanctusPetrus;
const b=new Builder();
setSite(site);
b.mode='collide';
church(b);
b.mode='full';
const start=b.colliders.length;
nunnery(b);
setSite(null);
const p=(x:number,y:number,z:number)=>{
  const [u,v]=siteToWorld(site,x,z);
  return new T.Vector3(u,y+fastTerrain(u,v),v);
};
const model=new MeshBVH(mergeGeometries([...b.parts.values()].flat(),false)!);
const ray=new T.Ray();
ray.direction.set(0,1,0);
let missed=0,lines=0;
for(let i=-42;i<=42;i++) for(let j=-42;j<=42;j++){
  if(Math.max(Math.abs(i),Math.abs(j))<29)continue;
  ray.origin.copy(p(-37+.2*i,1.64,-49.5+.2*j));
  lines++;
  if(!model.raycastFirst(ray,T.FrontSide,0,5)){
    if(missed++<5) console.log('Roof gap at',i,j);
  }
}
console.log('Cloister',lines,'roof probes',missed,'missed,',b.colliders.length-start,'additional colliders');
const chunks=new Map<number,ChunkItems>();
const centre=p(-29,0,-43);
for(let di=-2;di<=2;di++) for(let dj=-2;dj<=2;dj++){
  const i=Math.floor(centre.x/CHUNK)+di,j=Math.floor(centre.z/CHUNK)+dj;
  chunks.set(chunkKey(i,j),{i,j,holes:[]} as ChunkItems);
}
groundCollider(b,chunks,[]);
const mesh=new T.Mesh(mergeGeometries(b.colliders,false)!);
const player=new Player(mesh,p(-28.5,1.98,-16),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++)player.update(1/60);
const path=[
  [-28.5,-23],[-30.5,-34],[-29.72,-42],[-29.72,-46.5],[-29.72,-57.13],
  [-35,-57.08],[-37,-56.82],[-37,-61.67],[-37,-56.82],
  [-44.47,-56.87],
  ...[-55.414,-49.5,-43.586].flatMap(z=>[[-44.47,z],[-47.64,z],[-44.47,z]]),
  [-44.41,-42.04],...[-42.785,-36.775].flatMap(x=>[[x,-42.04],[x,-38.47],[x,-42.04]]),
  [-32.5,-42.04],[-32.5,-47.45],[-39.2,-47.45],[-39.2,-49.5],[-39.2,-47.45],[-25,-47.45],
  [-25,-36],[-16.7,-38.3],[-16.7,-43.63],[-14.3,-46.7],[-14.6,-50],[-5,-50],
];
for(const [x,z] of path){
  const goal=p(x,1.65,z);
  let frames=0;
  for(;frames<380;frames++){
    const dx=goal.x-player.pos.x,dz=goal.z-player.pos.z;
    if(Math.hypot(dx,dz)<.14)break;
    player.yaw=Math.atan2(-dx,-dz);
    player.keys.add('KeyW');
    player.update(1/60);
  }
  player.keys.clear();
  assert(frames<380&&player.onGround&&Math.abs(player.pos.y-goal.y)<.55,
    'Route obstructed at '+[x,z]+' while player was at '+player.pos.toArray());
}
console.log('Sanctus Petrus',path.length,'route waypoints clear');
assert.equal(missed,0,'Hole in covered walk');
