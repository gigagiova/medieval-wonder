// npx tsx tools/check-apse.ts
// Probe the rendered sanctuary from inside, then walk both ways behind the altar.
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain,setSite } from '../src/displace';
import { SITES,siteToWorld } from '../src/benevento/sites';
import { church,groundCollider } from '../src/world';
import { CHUNK, type ChunkItems,chunkKey } from '../src/benevento/fabric';

const target={ addEventListener() {} };
const stub={ ...target,style:{},classList:{remove(){}} };
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const { Player }=await import('../src/player');

for(const site of [SITES.episcopium,SITES.sanctusPetrus]){
  const b=new Builder();
  setSite(site);
  church(b,site===SITES.episcopium);
  setSite(null);
  const p=(x:number,y:number,z:number)=>{
    const [u,v]=siteToWorld(site,x,z);
    return new T.Vector3(u,y+fastTerrain(u,v),v);
  };
  const model=new MeshBVH(mergeGeometries([...b.parts.values()].flat(),false)!);
  const ray=new T.Ray();
  let missed=0,lines=0;
  const check=(eye:T.Vector3,z:number,left:number,right:number,bottom:number,top:number)=>{
    ray.origin.copy(eye);
    for(let x=left;x<=right;x+=.045) for(let y=bottom;y<=top;y+=.045){
      ray.direction.copy(p(x,y,z)).sub(eye).normalize();
      lines++;
      if(!model.raycastFirst(ray,T.FrontSide,0,14)){
        if(missed<5)console.log('Gap',eye,x,y,z);
        missed++;
      }
    }
  };
  for(const x of [-20,-19.4,-18.87,-15,-14.58])check(p(x,1.61,-61.3),-64,-20.35,-13.8,.17,6.9);
  check(p(-11.46,1.61,-61),-64,-13.55,-10.32,.18,5.25);
  check(p(-17,1.63,-65.5),-66,-20,-14,6,9);
  console.log(site===SITES.episcopium?'Episcopium':'Sanctus Petrus',lines,'sightlines tested,',missed,'misses');

  const chunks=new Map<number,ChunkItems>();
  const centre=p(-17,0,-63);
  for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++){
    const i=Math.floor(centre.x/CHUNK)+di,j=Math.floor(centre.z/CHUNK)+dj;
    chunks.set(chunkKey(i,j),{i,j,holes:[]} as ChunkItems);
  }
  groundCollider(b,chunks,[]);
  const mesh=new T.Mesh(mergeGeometries(b.colliders,false)!);
  const player=new Player(mesh,p(-17.18,1.98,-56.9),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  for(let i=0;i<60;i++)player.update(1/60);
  for(const side of [-1,1]){
    for(const [x,z] of [[-17,-59.5],[-17+1.88*side,-60],[-17+1.88*side,-64.4],
      [-17+1.44*side,-65.35],[-17,-65.65],[-17-1.44*side,-65.35],[-17-1.88*side,-64.4],
      [-17-1.88*side,-60],[-17,-59.5],[-17.18,-56.9]]){
      const goal=p(x,1.65,z);
      let frames=0;
      for(;frames<500;frames++){
        const dx=goal.x-player.pos.x,dz=goal.z-player.pos.z;
        if(Math.hypot(dx,dz)<.14)break;
        player.yaw=Math.atan2(-dx,-dz);
        player.keys.add('KeyW');
        player.update(1/60);
      }
      player.keys.clear();
      assert(frames<500 && player.onGround && Math.abs(player.pos.y-goal.y)<.55,
        'Route blocked or ungrounded approaching '+[x,z]+' at '+player.pos.toArray());
    }
    console.log(side<0?'Left':'Right','altar circuit clear');
  }
  assert.equal(missed,0,'Open sightline to sky through sanctuary');
}
