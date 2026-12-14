// npx tsx tools/check-sacramenti.ts
// Exercise the descent, side lane and return with the actual walking controller.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite, fastTerrain, field } from '../src/displace';
import { SITES, ROADS, siteToWorld } from '../src/benevento/sites';
import { baseHeight, distPolyline, WALL700, type P2 } from '../src/benevento/geo';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { buildSanModesto, MODESTO_LOT } from '../src/benevento/san-modesto';
import { interiorAnchors } from '../src/benevento/interiors';
import { arcusSacramenti } from '../src/benevento/monuments';
import { initLayout, groundCollider, getTeleports } from '../src/world';

const site = SITES.arcusSacramenti, church = SITES.sanctusModestus;
const section = (s:number) => siteToWorld(site,0,s);
const ground = (p:P2) => fastTerrain(...p)+field(p[0],0,p[1],'ground',new THREE.Vector3()).y;
const round = (n:number) => +n.toFixed(2);
const profile = [0,3,5,10,15,20,25,30].map(d => ({
  d, source:round(baseHeight(...section(d))), adjusted:round(fastTerrain(...section(d))),
  surface:round(ground(section(d))),
}));
console.table(profile);
// Verify the mapped passage and both ends of the surveyed city wall,
// rather than the old unweighted vertex mean (extra nodes on one pier).
const passage:P2[]=[[-72.95,-61.86],[-76.22,-57.41]];
for(const q of passage)assert(distPolyline(...q,[section(-4),section(4)],false)<.2);
for(const q of [[-95.704,-72.15],[-84.896,-66.167],[-78.83,-62.67]] as P2[])
  assert(distPolyline(...q,WALL700,true)<.75,'wall missed the west join at '+q);
const datum=baseHeight(site.x,site.z);
for(let u=-1.95;u<=2;u+=.15)for(let v=-2.22;v<=2.23;v+=.15)
  assert(Math.abs(ground(siteToWorld(site,u,v))-datum)<.015,'uneven arch threshold');
// The surveyed descent stays intact. Inland the former cross-slope
// has a separate check against the two datums in check-forum.ts.
for(let d=11;d<=30;d++){
  const p=section(d);
  assert(Math.abs(fastTerrain(...p)-baseHeight(...p))<.1,'unexpected street height override at '+d);
}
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
// Sample through the full depth of the vault, including the former
// detached ring. A radial ray should meet one uninterrupted inner skin.
const lining = new THREE.Mesh(mergeGeometries(visible.parts.get('brick')!,false)!,
  new THREE.MeshBasicMaterial({side:THREE.FrontSide}));
for(let k=1;k<36;k++)for(let j=-20;j<=20;j++){
  const t=k*Math.PI/36;
  // The visible corners lean with the same field as the whole wall.
  const z=j*.1;
  const [px,pz]=siteToWorld(site,2.2*Math.cos(t),z);
  const delta=field(px,4.1+2.2*Math.sin(t),pz,'stone',new THREE.Vector3());
  const start=probe(0,4.1,z).add(delta);
  const dir=probe(Math.cos(t),4.1+Math.sin(t),z).add(delta).sub(start).normalize();
  const hits=new THREE.Raycaster(start,dir,1.80,2.57).intersectObject(lining);
  assert(hits.length && hits.at(-1)!.distance-hits[0].distance<.001,`vault discontinuity at ${k}, ${j}`);
}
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
