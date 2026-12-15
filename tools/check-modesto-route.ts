// npx tsx tools/check-modesto-route.ts
// Walk from the upper gate, down past the garden, along the colonnade,
// out onto the actual downhill lane, and back up by the same stair.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite } from '../src/displace';
import { buildChunk, CHUNK, makeChunks } from '../src/benevento/fabric';
import { initLayout, groundCollider } from '../src/world';
import { SITES,siteToWorld,modestoFrame } from '../src/benevento/sites';
import { buildSanModesto,modestoDatum } from '../src/benevento/san-modesto';

const target={addEventListener() {}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
const site=SITES.sanctusModestus;
const {lay,holes}=initLayout(), all=makeChunks(lay,holes);
const chunks=new Map([...all].filter(([,it])=>
  Math.abs((it.i+.5)*CHUNK-site.x)<40 && Math.abs((it.j+.5)*CHUNK-site.z)<48));
const b=new Builder(); b.mode='collide';
for(const it of chunks.values())buildChunk(b,it);
groundCollider(b,chunks,holes);
setSite(site);buildSanModesto(b);setSite(null);
const mesh=new THREE.Mesh(mergeGeometries(b.colliders,false)!);
const path=[[-10.2,6.2,-1.17],[-6.2,6.2],[-3.48,6.2],[-3.48,4.96],[-.31,4.96],[-.31,16.3,-4.86],
   [11.6,16.3,-4.86],[11.6,19.78,-4.86],[-2.85,19.78,-4.86],[-2.85,23.3,-5.08]];
const [x,z]=siteToWorld(modestoFrame,-10.2,6.2);
const player=new Player(mesh,new THREE.Vector3(x,modestoDatum()+1.84,z),new THREE.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++)player.update(1/60);
for(const [u,v,h=0] of [...path.slice(1),...path.slice(0,-1).reverse()]){
  const [px,pz]=siteToWorld(modestoFrame,u,v);
  let frames=0;
  for(;frames<400;frames++){
    const dx=px-player.pos.x,dz=pz-player.pos.z;
    if(Math.hypot(dx,dz)<.125)break;
    player.yaw=Math.atan2(-dx,-dz);player.keys.add('KeyW');player.update(1/60);
  }
  player.keys.clear();
  const dx=player.pos.x-site.x,dz=player.pos.z-site.z,c=Math.cos(modestoFrame.rot),d=Math.sin(modestoFrame.rot);
  const point=[dx*c-dz*d,dx*d+dz*c,player.pos.y-modestoDatum()-1.65].map(n=>+n.toFixed(2));
  console.log([u,v,h],'reached',point,frames);
  assert(frames<400 && Math.abs(point[2]-h)<.25);
}
