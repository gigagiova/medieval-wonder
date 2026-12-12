// npx tsx tools/check-floor-joins.ts
// Look for views below ground where a terrain cut meets stone. Sample
// from both sides of the joins, including the stair mouths and steps.
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import {Builder} from '../src/builder';
import {ground,makeChunks,CHUNK} from '../src/benevento/fabric';
import {setSite,fastTerrain} from '../src/displace';
import {SITES,siteToWorld} from '../src/benevento/sites';
import {buildSanModesto} from '../src/benevento/san-modesto';
import {buildPaccaBurials,PACCA_SITE} from '../src/benevento/pacca-burials';
import {buildTriggioBurials} from '../src/benevento/triggio-burials';
import {initLayout} from '../src/world';

const {lay,holes}=initLayout();
const map=makeChunks(lay,holes);
let total=0;
for(const [site,build,x0,z0,x1,z1] of [
 [SITES.sanctusModestus,buildSanModesto,-6,-3.5,6,3.5],
 [SITES.triggioBurials,buildTriggioBurials,-3,-6,0,4],
 [PACCA_SITE,buildPaccaBurials,-3,-6,0,4],
] as const){
 const b=new Builder();b.mode='render';
 for(const c of map.values()){
  if(Math.abs((c.i+.5)*CHUNK-site.x)>CHUNK/2+11||Math.abs((c.j+.5)*CHUNK-site.z)>CHUNK/2+11)continue;
  ground(b,c);
 }
 setSite(site);build(b);setSite(null);
 const bvh=new MeshBVH(mergeGeometries(Array.from(b.parts.values()).flat(),false)!);
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
 let missed=0;
 for(let u=x0+.013;u<x1;u+=.04)for(let v=z0+.011;v<z1;v+=.04){
  const [x,z]=siteToWorld(site,u,v);
  ray.origin.set(x,fastTerrain(x,z)+1.6,z);
  if(!bvh.raycastFirst(ray,T.FrontSide,0,9)){
   if(++missed<=6) console.log('Gap at',site.id,u,v);
   total++;
  }
 }
 console.log(site.id,'misses',missed);
}
assert.equal(total,0);
