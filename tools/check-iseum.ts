// npx tsx tools/check-iseum.ts
// The high side of the old slab had a direct view through to the street.
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { iseumPodium, iseumDatum } from '../src/benevento/iseum-podium';
import { iseum } from '../src/benevento/monuments';
import { SCULPTURE } from '../src/benevento/iseum-order';
import { mat } from '../src/materials';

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
  const y=fastTerrain(foot.x,foot.z);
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
// Check in world space after landmark batching and cluster sorting. Only
// the four long faces of either obelisk have nonzero inscription UVs.
const full=new Builder();
iseum(full);
const {cells}=full.build(new T.Scene());
const meshes=cells.flatMap(c=>c.meshes);
const granite=meshes.filter(m=>m.material===mat('granite'));
assert(granite.length>0);
let engraved=0;
for(const side of [-1,1]){
  const x=-19+side*3.24,z=-7.38+.06*side;
  const center=point(x,z,datum-.84);
  ray.set(center.clone().add(new T.Vector3(.035*side,4,-.037)),new T.Vector3(0,-1,0));
  const h=ray.intersectObjects(granite,false)[0].point.y-center.y;
  assert(h>3 && h<3.2,'obelisk height');
  for(let face=0;face<4;face++){
    const a=side*.058+face*Math.PI/2;
    const out=zAxis.clone().multiplyScalar(Math.cos(a)).addScaledVector(xAxis,-Math.sin(a));
    for(let dy=.25;dy<2.82;dy+=.02){
      const p=center.clone().addScaledVector(out,1);p.y+=dy;
      ray.set(p,out.clone().negate());
      const hit=ray.intersectObjects(granite,false)[0];
      assert(hit?.uv&&hit.distance>.6&&hit.distance<.95,'gap in granite');
      assert.equal(Math.floor(hit.uv.x*4),face,'UV assigned to wrong obelisk face');
      assert(Math.abs(hit.uv.y-(dy-.23)/2.6)<.02,'signs out of order');
      engraved++;
    }
  }
}
for(const f of SCULPTURE){
  ray.set(point(f.x,f.z,datum+f.y+.3),new T.Vector3(0,-1,0));
  const surface=ray.intersectObjects(meshes,false)[0]?.point;
  assert(surface&&Math.abs(surface.y-datum-f.y)<.004,'unsupported '+f.id);
}
console.log(engraved,'one-sided rays across 8 inscribed faces, supported statues',SCULPTURE.length);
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
  for(const z of [-19.12,-4.12]){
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
    if(z===-19.12)assert(Math.abs(actor.pos.y-datum-1.19-1.65)<.24,'missed floor');
  }
}
