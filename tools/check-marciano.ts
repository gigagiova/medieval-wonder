// node --import tsx tools/check-marciano.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, setSite } from '../src/displace';
import { marciano } from '../src/benevento/five-sites';
import { siteToWorld, SITES } from '../src/benevento/sites';

const b=new Builder(), s=SITES.sanctusMarcianus;
const level=fastTerrain(s.x,s.z)+.21;
setSite(s);
marciano(b);
setSite(null);
const point=(u:number,v:number,h:number)=>{
  const [x,z]=siteToWorld(s,u,v);
  return new T.Vector3(x,level+h,z);
};
const walking=new MeshBVH(mergeGeometries(b.colliders));
const surface=new MeshBVH(mergeGeometries([...b.parts.values()].flat()));
const down=new T.Vector3(0,-1,0);
const pavement=mergeGeometries(b.parts.get('slab')!);
const p=pavement.attributes.position;
const tri=new T.Triangle(),normal=new T.Vector3();
for(let i=0;i<p.count;i+=3){
  tri.a.fromBufferAttribute(p,i);
  tri.b.fromBufferAttribute(p,i+1);
  tri.c.fromBufferAttribute(p,i+2);
  assert(tri.getNormal(normal).y>0,'Folded paving at triangle '+i/3);
}
const floor=new MeshBVH(pavement);
for(const [x,z] of [[-2.49,4.11],[-2.49,5.39],[-.965,5.39],[.965,5.39],[2.49,5.39],[2.49,4.11]]){
  for(let i=0;i<32;i++){
    const t=i*Math.PI/16;
    const ray=new T.Ray(point(x+.32*Math.cos(t),z+.32*Math.sin(t),.5),down);
    const hit=floor.raycastFirst(ray);
    assert(hit && hit.distance<.62,'Unsupported drum at '+x);
  }
}
for(let i=-10;i<=10;i++)for(let j=0;j<=100;j++){
  const ray=new T.Ray(point(i*.05,1.6+j*.045,.5),down);
  const a=walking.raycastFirst(ray), c=surface.raycastFirst(ray);
  assert(a && c && Math.abs(a.distance-c.distance)<.01,'Paving mismatch at '+[i,j]);
}
// Look through the portal in both directions. Check the joints of
// the lintel with its jambs, and the infill up to the roof plate.
const out=new T.Vector3(Math.sin(s.rot),0,Math.cos(s.rot));
for(const dir of [-1,1]){
  for(let x=-2.8;x<=2.8;x+=.035)for(let h=.28;h<4.27;h+=.05){
    const ray=new T.Ray(point(x,3.48-dir*.74,h),out.clone().multiplyScalar(dir));
    const hit=surface.raycastFirst(ray,T.FrontSide,0,1.48);
    if(Math.abs(x)>1.09 || h>2.66)assert(hit,'Gap at '+[dir,x,h]);
    if(Math.abs(x)<.65 && h<2.26)assert(!hit,'Obstruction at '+[dir,x,h]);
  }
}
const ground=new T.PlaneGeometry(22,22,40,40).rotateX(-Math.PI/2).translate(s.x,0,s.z);
const g=ground.attributes.position;
for(let i=0;i<g.count;i++)g.setY(i,fastTerrain(g.getX(i),g.getZ(i)));
const terrain=ground.toNonIndexed();
terrain.deleteAttribute('normal');terrain.deleteAttribute('uv');
const stub={addEventListener(){},style:{},classList:{remove(){}}};
Object.assign(globalThis,{...stub,location:{search:''},matchMedia:()=>({matches:false}),document:{...stub,getElementById:()=>stub}});
const {Player}=await import('../src/player');
const collider=new T.Mesh(mergeGeometries([terrain,...b.colliders]));
for(const u of [-.29,0,.29])for(const inward of [true,false]){
  const player=new Player(collider,point(u,inward?8:1,1.75),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  player.yaw=s.rot+(inward?0:Math.PI);
  for(let i=0;i<45;i++)player.update(1/30);
  const start=player.pos.clone();
  player.keys.add('KeyW');
  for(let i=0;i<53;i++){
    player.update(1/30);
    assert(player.onGround,'Lost footing at '+player.pos.toArray());
  }
  assert(player.pos.distanceTo(start)>6.6,'Blocked at '+player.pos.toArray());
}
console.log('San Marciano passed 2,121 paving samples, six bearings and six walks.');
