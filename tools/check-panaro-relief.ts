// npx tsx tools/check-panaro-relief.ts
import assert from 'node:assert/strict';
import { FrontSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { buildChunk, CHUNK, wallPlan, type ChunkItems } from '../src/benevento/fabric';
import { distPolyline } from '../src/benevento/geo';
import { fastTerrain } from '../src/displace';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';
const t=wallPlan().towers.find(t=>t.id==='panaro')!;
const it:ChunkItems={key:0,i:Math.floor(t.x/CHUNK),j:Math.floor(t.z/CHUNK),
  lots:[],plots:[],bridges:[],walls:[],towers:[t],wells:[],gates:[],holes:[]};
const yaw=Math.atan2(t.visit![0]-t.x,t.visit![1]-t.z);
const n=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
const radius=t.radius!*1.04;
const base=fastTerrain(t.x+radius*n.x,t.z+radius*n.z)+2.98;
for (const mid of [false,true]) {
  DETAIL.mid=mid;
  const b=new Builder();
  b.mode='full';
  buildChunk(b,it);
  const panel=b.parts.get('carvedMarble')!;
  assert.equal(panel.length,1);
  const g=panel[0], p=g.attributes.position;
  assert.equal(removeCollapsedFaces(b),0);
  // Both visible stone and collision must stop at the jambs of the open walk.
  const {path,level}=t.gallery!;
  let crownVertices=0;
  for(const mesh of [...b.parts.get('brick')!,...b.parts.get('rubble')!,...b.colliders]){
    const p=mesh.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)>level+2.5){
      crownVertices++;
      assert(distPolyline(p.getX(i),p.getZ(i),path)>.9,'Masonry over the Panaro walk');
    }
  }
  assert(crownVertices>0);
  const drum=new MeshBVH(b.parts.get('curtain')![0]);
  const point=new Vector3(),ray=new Ray(new Vector3(),n.clone().negate());
  const rim=new Map<string, number>();
  let visible=0, deepest=0, shallowest=1, probes=0;
  let face=0,basket=0,frame=0;
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    const dx=point.x-t.x,dz=point.z-t.z;
    const x=dx*n.z-dz*n.x,y=point.y-base;
    const projection=dx*n.x+dz*n.z-radius-.047;
    if(Math.abs(x)<.28 && y>.16 && y<.66) face=Math.max(face,projection);
    if(Math.abs(x)<.34 && y<-.1 && y>-.55) basket=Math.max(basket,projection);
    if(Math.abs(x)>.58) frame=Math.max(frame,projection);
    const k=point.toArray().join(',');
    rim.set(k,(rim.get(k)??0)+1);
    ray.origin.copy(point).add(n);
    const hit=drum.raycastFirst(ray,FrontSide);
    assert(hit);
    if(Math.abs(x)<.5 && Math.abs(y)<.65) assert(hit.distance>1,"Wall breaks through the carving");
    if(hit.distance>1)visible++;
    deepest=Math.max(deepest,hit.distance-1);
  }
  // Only the boundary of the rectangular grid has fewer than six incidences.
  for (const [key,count] of rim) if(count<6) {
    ray.origin.fromArray(key.split(',').map(Number)).add(n);
    const hit=drum.raycastFirst(ray,FrontSide);
    assert(hit);
    shallowest=Math.min(shallowest,1-hit.distance);
    probes++;
  }
  console.log({mid,triangles:p.count/3,visible:visible/p.count,probes,shallowest,deepest,face,basket,frame});
  assert(face>.08 && face<frame && face<.11);
  assert(basket>.08 && basket<frame && basket<.12);
  assert(shallowest>.03 && deepest>.13 && visible>.60*p.count);
}
