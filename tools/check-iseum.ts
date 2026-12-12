// npx tsx tools/check-iseum.ts
// The high side of the old slab had a direct view through to the street.
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, setSite, groundBump } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { iseumPodium, iseumDatum } from '../src/benevento/iseum-podium';
import { iseum } from '../src/benevento/monuments';

const site=SITES.iseum;
const point=(x:number,z:number,y:number)=>{
  const [u,v]=siteToWorld(site,x,z);
  return new T.Vector3(u,y,v);
};
setSite(site);
const foundation=new Builder();
foundation.absY=iseumDatum();
iseumPodium(foundation);
const datum=foundation.absY;
const material=new T.MeshBasicMaterial();
const model=Array.from(foundation.parts.values()).flat().map(g=>new T.Mesh(g,material));
const ray=new T.Raycaster();
const zAxis=point(1,1,0).sub(point(1,0,0));
const xAxis=point(1,1,0).sub(point(0,1,0));
let readings=0;
for (const sign of [-1,1]) for(let j=0;j<=54;j++){
  const z=-23.12+.255*j;
  const foot=point(-19+6*sign,z,0);
  const y=fastTerrain(foot.x,foot.z)+groundBump(foot.x,foot.z);
  for(let level=y+.02;level<datum+1.04;level+=.10){
    ray.set(point(-19+8*sign,z,level),xAxis.clone().multiplyScalar(-sign));
    const first=ray.intersectObjects(model,false)[0];
    assert(first && first.distance<2.7,'gap under platform at '+[sign,z,level]);
    readings++;
  }
}
let min=Infinity,max=-Infinity;
for(let j=0;j<=12;j++) for(let i=-5;i<=5;i++){
  ray.set(point(-19+i,-23+j*.95,datum+4),new T.Vector3(0,-1,0));
  const p=ray.intersectObjects(model,false)[0]?.point;
  assert(p,'hole in the deck');
  min=Math.min(min,p.y);
  max=Math.max(max,p.y);
}
assert(max-min < .4,'podium follows the steep street');
console.log(readings,'solid flank samples, top relief',(max-min).toFixed(3),'m');
const b=new Builder();
b.mode='collide';
iseum(b);
assert.equal(b.absY,null,'datum leaked to nearby objects');
const land=new T.PlaneGeometry(30,30,36,36).rotateX(-Math.PI/2).translate(-19,0,-15);
b.collideShape(land,'ground');
setSite(null);
const collider=new T.Mesh(mergeGeometries(b.colliders));
const target={addEventListener(){}};
const stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator)Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
for(const x of [-19,-19.76,-18.24]){
  const spawn=point(x,-4.12,0);
  spawn.y=fastTerrain(spawn.x,spawn.z)+1.98;
  const actor=new Player(collider,spawn,new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  for(let i=0;i<40;i++)actor.update(1/60);
  for(const z of [-16,-4.12]){
    const goal=point(x,z,0);
    for(let i=0;i<480;i++){
      const dx=goal.x-actor.pos.x,dz=goal.z-actor.pos.z;
      if(Math.hypot(dx,dz)<.15)break;
      actor.yaw=Math.atan2(-dx,-dz);actor.keys.add('KeyW');actor.update(1/60);
    }
    actor.keys.clear();
    const relative=actor.pos.clone().sub(point(x,0,0));
    console.log('step route',x,z,'reached',relative.dot(zAxis).toFixed(3),actor.pos.y.toFixed(3));
    assert(Math.hypot(goal.x-actor.pos.x,goal.z-actor.pos.z)<.2,'stair approach blocked');
    if(z===-16)assert(Math.abs(actor.pos.y-datum-1.19-1.65)<.24,'missed floor');
  }
}
