// npx tsx tools/check-castellum-aquae.ts
// Walk both storeys and the rampart link, including the bends at the old
// reservoir. Default fast check uses all local tower, gate and wall meshes.
// --town adds the rest of the registered city around Porta Summa.
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { setSite } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import type { P2 } from '../src/benevento/geo';
import { buildChunk, makeChunks, CHUNK, wallPlan, type ChunkItems } from '../src/benevento/fabric';
import { aquaeDatum, castellumAquae, AQUAE_JOIN, watchLanding } from '../src/benevento/castellum-aquae';
import { groundCollider, initLayout } from '../src/world';

const s=SITES.castellumAquae, ground=aquaeDatum(), join=watchLanding();
const local=(x:number,z:number)=>siteToWorld(s,x,z);
const world=(x:number,y:number,z:number)=>{const [u,v]=local(x,z);return new T.Vector3(u,y+ground,v);};
const b=new Builder();
setSite(s);
for (const mid of process.argv.includes('--walk')?[]:[true,false]) {
  DETAIL.mid=mid;
  const visible=new Builder();visible.mode='render';castellumAquae(visible);
  const model=mergeGeometries([...visible.parts.values()].flat(),false)!;
  const bvh=new MeshBVH(model);
  let total=0;
  for(let x=-6.7;x<=6.7;x+=.1)for(let z=-4.7;z<=4.7;z+=.1){
    const origin=world(x,1.69,z);
    for(const dir of [1,-1]) {
      const ray=new T.Ray(origin,new T.Vector3(0,dir,0));
      const hit=bvh.raycastFirst(ray,T.FrontSide,0,5.16);
      assert(hit,'reservoir leak '+[x,z,dir]);
      total++;
    }
  }
  for(const [x0,z0,h0,x1,z1,h1,run] of [[9.065,5.82,.076,9.065,-3.14,6.7,1],
    [-5.91,-5.4,6.738,join.x,join.z,join.y,.651]]){
    // The last twenty centimetres are the curtain pavement. Cover that
    // separate mesh in the combined player test below.
    for(let i=1;i<(run===1?80:76);i++)for(const offset of [-.45,0,.45]){
      const t=i/80,x=x0+(x1-x0)*t+offset,z=z0+(z1-z0)*t,y=h0+(h1-h0)*Math.min(t/run,1);
      const hit=bvh.raycastFirst(new T.Ray(world(x,y+1,z),new T.Vector3(0,-1,0)),T.FrontSide,0,2);
      assert(hit && Math.abs(hit.distance-1)<.293,'unseated tread '+[x,z,y,hit?.distance]);
    }
  }
  console.log(mid?'mid':'near',model.attributes.position.count/3,'faces;',total,'floor + vault probes.');
}
b.mode='collide';castellumAquae(b);setSite(null);
const along=(x:number,z:number)=>x>=592 && x<694 && z>=89 && z<=201;
const chunks=new Map<number,ChunkItems>();
const {pieces,towers,gates} = wallPlan();
if(process.argv.includes('--town')){
  const {lay,holes}=initLayout();
  for(const [k,it] of makeChunks(lay,holes)) if(along((it.i+.5)*CHUNK,(it.j+.5)*CHUNK))chunks.set(k,it);
}else {
  for(let i=18;i<=21;i++)for(let j=3;j<=6;j++) {
    const key=i*4096+j;
    const inCell=(x:number,z:number)=>Math.floor(x/CHUNK)===i&&Math.floor(z/CHUNK)===j;
    chunks.set(key,{i,j,key,holes:[],plots:[],lots:[],bridges:[],wells:[],
      gates:gates.filter(g=>inCell(g.x,g.z)),towers:towers.filter(g=>inCell(g.x,g.z)),walls:pieces.filter(w=>inCell(...w.a))});
  }
}
for(const it of chunks.values())buildChunk(b,it);
groundCollider(b,chunks,[]);
const mesh=new T.Mesh(mergeGeometries(b.colliders,false)!);
const target={addEventListener() {}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator)Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
const player = new Player(mesh,world(-5.4,1.88,13.8),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++)player.update(1/60);
const path:P2[]=[
  [-5.4,13.8],[-5.33,6.48],[-5.33,2.37],[-4.82,-2.64],[4.62,-2.64],
  [4.72,2.1],[-5.22,2.32],[-5.3,7.62],[8.98,7.67],[9.06,5.75],[9.06,-4.05],
  [6.93,-3.97],[-5.8,-4.05],[-5.91,-5.48],[join.x,join.z]
].map(([x,z])=>local(x,z));
let idx=pieces.findIndex(w=>Math.hypot(w.a[0]-AQUAE_JOIN[0],w.a[1]-AQUAE_JOIN[1])<.01);
assert(idx>=0);
const point=gates.find(g=>g.id==='summa')!;
while(idx<pieces.length){
  const w=pieces[idx++];path.push(w.b);
  if(Math.hypot(w.b[0]-point.x,w.b[1]-point.z)<3.01)break;
}
path.push([point.x,point.z]);
const f=(v:number)=>+v.toFixed(2);
for(const goal of [...path.slice(1),...path.slice(0,-1).reverse()]){
  let n=0;
  for(;n<620;++n){
    const x=goal[0]-player.pos.x,z=goal[1]-player.pos.z;
    if(Math.hypot(x,z)<.137)break;
    player.yaw=Math.atan2(-x,-z);player.keys.add('KeyW');
    player.update(1/60);
  }
  player.keys.clear();
  console.log(goal.map(f),n,player.pos.toArray().map(f),f(player.pos.y-ground-1.65));
  assert(n<620 && player.onGround,'blocked on the way to '+goal);
  if(goal[0]===point.x && goal[1]===point.z)assert(player.pos.y>ground+8);
}
