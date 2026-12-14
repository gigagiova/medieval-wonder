// Compare displaced masonry and tiles in both streaming meshes.
import assert from 'node:assert/strict';
import { DoubleSide, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { PETRUS, siteToWorld } from '../src/benevento/sites';
import { buildSanPietro } from '../src/benevento/san-pietro';
import { layoutTown } from '../src/benevento/layout';
import { buildChunk, makeChunks } from '../src/benevento/fabric';
import type { MatName } from '../src/materials';

const chunks=makeChunks(layoutTown(),[]);
const ray=new Ray(new Vector3(),new Vector3(0,-1,0));
let failures=0;
for(const mid of [false,true]) {
  DETAIL.mid=mid;
  const samples=[355,232,345,389,10008,20649,20499];
  for(const id of samples) {
    const b=new Builder();
    b.mode='render';
    if(id===355)buildSanPietro(b);
    else {
      const it=[...chunks.values()].find(c=>c.lots.some(l=>l.seed===1000+7919*id))!;
      buildChunk(b,{...it,lots:it.lots.filter(l=>l.seed===1000+7919*id),plots:[],bridges:[],wells:[],walls:[],gates:[],towers:[],west:[]});
    }
    const surfaces=(names:MatName[])=>new MeshBVH(mergeGeometries(names.flatMap(m=>b.parts.get(m)??[]),false)!);
    if(!b.parts.has('roof')){assert.notEqual(id,355);continue;}
    const roof=surfaces(['roof']);
    const stone=surfaces(['brick','rubble','block','marble','limestone','plaster','stone']);
    let tested=0, hits=0, max=0, pos:number[]=[];
    const bounds=roof.geometry.boundingBox!;
    for(let x=bounds.min.x;x<bounds.max.x;x+=.08)for(let z=bounds.min.z;z<bounds.max.z;z+=.08){
      ray.origin.set(x,70,z);
      const a=roof.raycastFirst(ray,DoubleSide);
      if(!a)continue;
      tested++;
      const m=stone.raycastFirst(ray,DoubleSide);
      if(m && a.distance>m.distance) {
        hits++;
        if(a.distance-m.distance>max){max=a.distance-m.distance;pos=[x,z];}
      }
    }
    if(id===355){
      assert(tested>38000);
      for(let u=-11.9;u<9.98;u+=.1)for(let v=-5.35;v<=5.35;v+=.1) {
        const [x,z]=siteToWorld(PETRUS,u,v);
        ray.origin.set(x,70,z);
        assert(roof.raycastFirst(ray,DoubleSide),'open roof at '+[u,v]);
      }
    }
    console.log({id,mid,tested,hits,max,pos});
    failures+=hits;
  }
}
assert.equal(failures,0);
