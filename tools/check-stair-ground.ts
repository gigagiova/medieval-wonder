// npx tsx tools/check-stair-ground.ts
// Check the final world triangles, including vertical seam strips. Test
// intersection rather than connectivity: a perfectly connected pavement can
// still reach through a parapet. Keep this independent of the clipper.
import assert from 'node:assert/strict';
import { Builder, DETAIL } from '../src/builder';
import { ground, makeChunks } from '../src/benevento/fabric';
import { PACCA_SITE } from '../src/benevento/pacca-burials';
import { SITES, type SiteDef } from '../src/benevento/sites';
import { initLayout, groundCollider } from '../src/world';
import type { P2 } from '../src/benevento/geo';
import type { BufferGeometry } from 'three';

const {lay,holes}=initLayout();
const chunks=new Map([...makeChunks(lay,holes)].filter(([,it])=>it.holes.length));
const stairs:[SiteDef, number,number,number,number][]=[
  [PACCA_SITE,-2.12,-.38,-5.35,3.45],
  [SITES.triggioBurials,-2.12,-.38,-5.35,3.45],
  [SITES.hortusSophiae,-1,1,-4.2,3],
];
let total=0;
function check(geos:BufferGeometry[],lod:string) {
 for(const [s,x0,x1,z0,z1] of stairs) {
   const c=Math.cos(s.rot),d=Math.sin(s.rot);
   const hx=(x1-x0)*.5-.001,hz=(z1-z0)*.5-.001;
   let hits=0;
   for (const g of geos) {
     const p=g.attributes.position.array;
     const corner=(i:number):P2=>{
       const x=p[i]-s.x,z=p[i+2]-s.z;
       return [c*x-d*z-(x0+x1)/2,d*x+c*z-(z0+z1)/2];
     };
     for(let i=0;i<p.length;i+=9) {
       const t=[corner(i),corner(i+3),corner(i+6)];
       // Separating axes of both the rectangle and the projected triangle.
       const split=(a:number,b:number)=>{
         const r=Math.abs(a)*hx+Math.abs(b)*hz;
         const projections=t.map(([u,v])=>a*u+b*v);
         return Math.max(...projections)<-r || Math.min(...projections)>r;
       };
       if(split(1,0)||split(0,1)||t.some(([x,z],k)=>{
         const [u,v]=t[(k+1)%3];return split(z-v,u-x);
       }))continue;
       if(++hits<=2) console.log('intrusion (site x,z)',s.id,t.map(([x,z])=>[x+(x0+x1)/2,z+(z0+z1)/2].map(q=>+q.toFixed(3))));
     }
   }
   console.log(s.id,lod,hits,'intersections');
   total+=hits;
 }
}
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const b=new Builder();b.mode='render';
  for(const it of chunks.values())ground(b,it);
  check(b.parts.get('ground')!,mid?'mid':'near');
}
DETAIL.mid=false;
const b=new Builder();
groundCollider(b,chunks,holes);
check(b.colliders,'collision');
assert.equal(total,0);
