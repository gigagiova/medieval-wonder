// npx tsx tools/check-burial-route.ts
// Walk through the door to the shrine, turn back to the aisle, descend,
// enter the burial chamber and retrace the entire route.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite,fastTerrain } from '../src/displace';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
import { SITES,siteToWorld } from '../src/benevento/sites';
import {buildPaccaBurials,PACCA_SITE,paccaDatum,PACCA} from '../src/benevento/pacca-burials';
import {buildTriggioBurials,triggioBurialDatum,TRIGGIO_BURIALS} from '../src/benevento/triggio-burials';
const {lay,holes}=initLayout(), all=makeChunks(lay,holes);
const target={addEventListener() {}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
let blocked=0;
for (const [site,build,datum,plan] of [
 [PACCA_SITE,buildPaccaBurials,paccaDatum(),PACCA],
 [SITES.triggioBurials,buildTriggioBurials,triggioBurialDatum(),TRIGGIO_BURIALS]
] as const) {
 const chunks=new Map([...all].filter(([,it])=>
   Math.abs((it.i+.5)*CHUNK-site.x)<32 && Math.abs((it.j+.5)*CHUNK-site.z)<32));
 const b=new Builder(); b.mode='collide';
 for(const it of chunks.values())buildChunk(b,it);
 groundCollider(b,chunks,holes);
 setSite(site);build(b);setSite(null);
 const mesh=new THREE.Mesh(mergeGeometries(b.colliders,false)!);
 const path=[[4.6,-.32],[1.15,-.32],[1.15,1.52],[1.15,-.32],[.86,-6.25],[-1.25,-6.25],[-1.25,-5.43],
   [-1.25,2.13,plan.floor],[1.62,2.13,plan.floor]];
 const [x,z]=siteToWorld(site,4.6,-.32);
 const player=new Player(mesh,new THREE.Vector3(x,fastTerrain(x,z)+1.82,z),new THREE.PerspectiveCamera(),stub as unknown as HTMLElement);
 for(let i=0;i<60;i++)player.update(1/60);
 for(const [u,v,h=0] of [...path.slice(1),...path.slice(0,-1).reverse()]){
   const [px,pz]=siteToWorld(site,u,v);
   let frames=0;
   for(;frames<600;frames++){
     const dx=px-player.pos.x,dz=pz-player.pos.z;
     if(Math.hypot(dx,dz)<.125) break;
     player.yaw=Math.atan2(-dx,-dz);player.keys.add('KeyW');player.update(1/60);
   }
   player.keys.clear();
   const dx=player.pos.x-site.x,dz=player.pos.z-site.z,c=Math.cos(site.rot),d=Math.sin(site.rot);
   const point=[dx*c-dz*d,dx*d+dz*c,player.pos.y-datum-1.65].map(n=>+n.toFixed(2));
   console.log(site.id,[u,v,h],'reached',point,frames);
   if(frames===600 || Math.abs(point[2]-h)>.42){blocked++;break;}
 }
}
assert.equal(blocked,0);
