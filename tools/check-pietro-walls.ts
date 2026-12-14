// node --import tsx tools/check-pietro-walls.ts
import assert from 'node:assert/strict';
import { Ray, Vector3, FrontSide } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder, DETAIL } from '../src/builder';
import { PETRUS, siteToWorld } from '../src/benevento/sites';
import { buildSanPietro } from '../src/benevento/san-pietro';
import { fastTerrain } from '../src/displace';

const floor=fastTerrain(PETRUS.x,PETRUS.z);
function point(x:number,y:number,z:number){
  const [u,v]=siteToWorld(PETRUS,x,z);
  return new Vector3(u,y+floor,v);
}
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const b=new Builder();
  b.mode='render';
  buildSanPietro(b);
  const walls=new MeshBVH(mergeGeometries([...b.parts.values()].flat(),false));
  const ray=new Ray();
  let samples=0;
  const leaks=new Map<string,number>();
  function probe(label:string,x:number,y:number,z:number){
    ray.direction.subVectors(point(x,y,z),ray.origin).normalize();
    samples++;
    if(!walls.raycastFirst(ray,FrontSide,0,30)){
      if(!leaks.has(label))console.log(label,x,y,z);
      leaks.set(label,(leaks.get(label)??0)+1);
    }
  }
  for(const sign of [-1,1]){
    // Look up from each side aisle. Exclude the open lights but include
    // both jambs and the full joint under the sill of each window.
    for(let bay=-2;bay<=2;bay++){
      const center=4.12*bay-1;
      // A patch that blocks an entire window must fail too.
      const open=[-.36,-.18,0,.18,.36].some(dx=>{
        ray.origin.copy(point(center+dx,5.06,sign*3.43));
        ray.direction.subVectors(point(center+dx,5.06,sign*5.43),ray.origin).normalize();
        return !walls.raycastFirst(ray,FrontSide,0,3);
      });
      assert(open,'blocked window '+[sign,bay]);
      ray.origin.copy(point(center,1.73,sign*3.43));
      for(let dx=-2.08;dx<2.09;dx+=.021){
        for(let y=2.82;y<5.62;y+=.012){
          if(Math.abs(dx)<1.07 && y>3.74)continue;
          probe('sill',center+dx,y,sign*4.66);
        }
      }
    }
    for(const end of [-1,1]){
      ray.origin.copy(point(-1+end*8.24,1.73,sign*3.5));
      for(let x=9.51;x<11.32;x+=.01)
        for(let y=.15;y<7.7;y+=.036)
          probe('corner',-1+end*x,y,sign*4.66);
    }
    // Sight along the narrow joint between the plaster and the arch.
    for(let y=.17;y<6.1;y+=.04){
      ray.origin.copy(point(10.09,y,sign*1.55));
      for(let x=9.81;x<10.22;x+=.002)probe('return',x,y,sign*2.88);
    }
    ray.origin.copy(point(10.75,1.73,0));
    for(let x=9.32;x<11.42;x+=.012)
      for(let y=.18;y<7.87;y+=.025)
        probe('apse',x,y,sign*2.88);
  }
  console.log({mid,samples,leaks});
  assert.equal(leaks.size,0);
}
