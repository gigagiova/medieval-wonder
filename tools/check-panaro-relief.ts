// npx tsx tools/check-panaro-relief.ts
import assert from 'node:assert/strict';
import { FrontSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { buildChunk, CHUNK, type ChunkItems } from '../src/benevento/fabric';
import { REGISTERED_WALL_TOWERS } from '../src/benevento/tower-sites';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';
const t=REGISTERED_WALL_TOWERS.find(t=>t.id==='panaro')!;
const it:ChunkItems={key:0,i:Math.floor(t.x/CHUNK),j:Math.floor(t.z/CHUNK),
  lots:[],plots:[],bridges:[],walls:[],towers:[t],wells:[],gates:[],holes:[]};
const yaw=Math.atan2(t.visit![0]-t.x,t.visit![1]-t.z);
const n=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
for (const mid of [false,true]) {
  DETAIL.mid=mid;
  const b=new Builder();
  b.mode='render';
  buildChunk(b,it);
  const panel=b.parts.get('carvedMarble')!;
  assert.equal(panel.length,1);
  const g=panel[0], p=g.attributes.position;
  assert.equal(removeCollapsedFaces(b),0);
  const drum=new MeshBVH(b.parts.get('rubble')![0]);
  const point=new Vector3(),ray=new Ray(new Vector3(),n.clone().negate());
  const rim=new Map<string, number>();
  let visible=0, deepest=0, shallowest=1, probes=0;
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    const k=point.toArray().join(',');
    rim.set(k,(rim.get(k)??0)+1);
    ray.origin.copy(point).add(n);
    const hit=drum.raycastFirst(ray,FrontSide);
    assert(hit);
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
  console.log({mid,triangles:p.count/3,visible:visible/p.count,probes,shallowest,deepest});
  assert(shallowest>.03 && deepest>.13 && visible>.60*p.count);
}
