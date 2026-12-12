// npx tsx tools/check-precinct.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { basilicaPaving } from '../src/benevento/episcopium';
import { PACCA, PACCA_SITE, paccaDatum } from '../src/benevento/pacca-burials';
import { TRIGGIO_BURIALS, triggioBurialDatum } from '../src/benevento/triggio-burials';
import { burialShelter } from '../src/benevento/burial-light';

for (const site of [SITES.episcopium, SITES.sanctusPetrus]) {
  assert(!site.floors?.length);
  const b=new Builder(), library=site===SITES.episcopium;
  setSite(site);
  basilicaPaving(b,library);
  setSite(null);
  const bvh=new MeshBVH(b.parts.get('slab')![0]);
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
  let probes=0;
  for(let i=-200; i<=(library?-65:-103); i++) for(let j=-630;j<=-448;j++) {
    const [x,z]=siteToWorld(site,i/10,j/10);
    ray.origin.set(x,fastTerrain(x,z)+3,z);
    const hit=bvh.raycastFirst(ray,T.FrontSide);
    assert(hit,site.name+' missing pavement at '+[i/10,j/10]);
    probes++;
  }
  console.log(site.name,probes,'pavement probes');
}
for(const [site,plan,h] of [[PACCA_SITE,PACCA,paccaDatum()],[SITES.triggioBurials,TRIGGIO_BURIALS,triggioBurialDatum()]] as const){
  const [x,z]=siteToWorld(site,plan.chamber.x,plan.chamber.z);
  assert.equal(burialShelter(x,h+plan.floor+1.65,z),1);
  assert.equal(burialShelter(x,h+1.65,z),0);
  console.log(site.name,'interior and street lighting OK');
}
