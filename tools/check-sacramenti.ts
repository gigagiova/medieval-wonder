// npx tsx tools/check-sacramenti.ts
// Exercise the descent, side lane and return with the actual walking controller.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite, fastTerrain, field } from '../src/displace';
import { SITES, ROADS, siteToWorld } from '../src/benevento/sites';
import { baseHeight, type P2 } from '../src/benevento/geo';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { buildSanModesto, MODESTO_LOT } from '../src/benevento/san-modesto';
import { interiorAnchors } from '../src/benevento/interiors';
import { arcusSacramenti } from '../src/benevento/monuments';
import { initLayout, groundCollider, getTeleports } from '../src/world';

const site = SITES.arcusSacramenti, church = SITES.sanctusModestus;
const section = (s:number) => siteToWorld(site,0,s);
const ground = (p:P2) => fastTerrain(...p)+field(p[0],0,p[1],'ground',new THREE.Vector3()).y;
const oldHeight = (d:number) => {
  const origin = baseHeight(site.x,site.z);
  return origin + THREE.MathUtils.smoothstep(d,7,16)*(baseHeight(...section(d))-origin);
};
const round = (n:number) => +n.toFixed(2);
const profile = [0,3,5,10,15,20,25,30].map(d => ({
  d, original:round(oldHeight(d)), revised:round(fastTerrain(...section(d))),
  surface:round(ground(section(d))),
}));
console.table(profile);
assert(profile[0].surface-profile[5].surface > 1.7,'descent hidden by ground noise');
for(let i=3;i<profile.length;i++) assert(profile[i].revised < profile[i-1].revised);
assert(Math.hypot(site.x+75.7,site.z+60.6)<.51);
assert(Math.hypot(church.x+21.69,church.z-8.99)<3);
const { lay, holes } = initLayout();
const travel = getTeleports().find(t=>t.name===site.name)!;
assert(Math.hypot(travel.x-section(-9.5)[0],travel.z-section(-9.5)[1]) < .2);
const chunks = new Map([...makeChunks(lay,holes)].filter(([,it])=>
  it.i*CHUNK>=-128 && it.i*CHUNK<=0 && it.j*CHUNK>=-96 && it.j*CHUNK<=0));
// A former set of fasteners covered the bounding rectangle, including
// the void under the vault. Test the visible mesh as well as collision.
const visible=new Builder();
setSite(site);
arcusSacramenti(visible);
setSite(null);
const faces = Array.from(visible.parts.values()).flat();
const model = new THREE.Mesh(mergeGeometries(faces,false)!,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
const probe = (u:number,y:number,z:number) => {
  const [x,w]=siteToWorld(site,u,z);
  return new THREE.Vector3(x,fastTerrain(site.x,site.z)+y,w);
};
for(let i=-18;i<=18;i++) for(let j=3;j<=41;j++) {
  const origin=probe(i*.1,j*.1,-3);
  const dir=probe(i*.1,j*.1,3).sub(origin).normalize();
  const ray=new THREE.Raycaster(origin,dir,0,6);
  assert.equal(ray.intersectObject(model).length,0,'debris hanging in archway at '+[i*.1,j*.1]);
}
console.log('Clear opening at 1,443 sightlines');
const b=new Builder();
b.mode='collide';
for(const it of chunks.values()) buildChunk(b,it);
groundCollider(b,chunks,holes);
setSite(site); arcusSacramenti(b);
setSite(church); buildSanModesto(b);
setSite(null);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders,false)!);
const target={ addEventListener() {} };
const stub={ ...target,style:{},classList:{remove(){}} };
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const { Player }=await import('../src/player');
const start = new THREE.Vector3(travel.x,ground(section(-9.5))+1.8,travel.z);
const player = new Player(mesh,start,new THREE.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++) player.update(1/60);
const branch=ROADS.find(r=>r.name==='Ad Sanctum Modestum')!.pts;
const path = [section(-9.5),section(0),...branch,siteToWorld(church,...interiorAnchors(MODESTO_LOT).stand)];
for(const p of [...path.slice(1),...path.slice(0,-1).reverse(),section(0),section(30),section(-9.5)]) {
  let frames=0;
  for(;frames<1200;frames++) {
    const dx=p[0]-player.pos.x,dz=p[1]-player.pos.z;
    if(Math.hypot(dx,dz)<.2)break;
    player.yaw=Math.atan2(-dx,-dz);
    player.keys.add('KeyW');
    player.update(1/60);
  }
  player.keys.clear();
  console.log(p.map(round),frames,'frames, reached',player.pos.toArray().map(round));
  assert(frames<1200 && player.onGround && Math.abs(player.pos.y-ground(p)-1.65)<.62,'route blocked or ungrounded');
}
