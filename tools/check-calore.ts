// npx tsx tools/check-calore.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain } from '../src/displace';
import { ONUPHRII, ponsOnuphrii } from '../src/benevento/onuphrii';
import { BOUNDS, RIVERS, riverAt } from '../src/benevento/geo';
import { CELLARULO } from '../src/benevento/cellarulo';
import RAW from '../src/benevento/geo.json';
import { buildRivers } from '../src/benevento/rivers';
const b=new Builder(), scene=new T.Scene(), river=new Builder();
ponsOnuphrii(b);
const render=mergeGeometries(Array.from(b.parts.values()).flat());
const geo=mergeGeometries(b.colliders);
assert.equal(b.absY,null);
const { length:L,at,apertures }=ONUPHRII;
const pos=(s:number,u:number,y:number)=>{
  const [x,z]=at(s,u);
  return new T.Vector3(x,y,z);
};
const body=new MeshBVH(render);
const solid=new MeshBVH(geo);
const front=(s:number,u:number,y:number,dir:T.Vector3,tree=body)=>
  tree.raycastFirst(new T.Ray(pos(s,u,y),dir),T.FrontSide);
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
const across=pos(0,1,0).sub(pos(0,0,0));
let samples=0;
const heights:number[]=[];
for(let k=1;k<Math.floor(L*20);k++) {
  const s=k/20;
  for(const u of [-2,-1,0,1,2]){
    const slab=front(s,u,31,down),floor=front(s,u,31,down,solid);
    assert(slab && floor,'deck gap at '+[s,u]);
    assert(Math.abs(slab.point.y-floor.point.y)<.001,'collider mismatch at '+[s,u]);
    const y=slab.point.y;
    if(!u) heights[k]=y;
    samples++;
  }
  for(const sign of [-1,1]) {
    const dir=across.clone().multiplyScalar(-sign);
    for(let h=-.9;h<.62;h+=.078) {
      const hit=front(s,sign*5,heights[k]+h,dir);
      assert(hit&&hit.distance<3,'gap in spandrel at '+[s,h,sign]);
      samples++;
    }
  }
}
for(const [a,z] of apertures) for(let i=1;i<80;i++) {
  const s=a+(z-a)*i/80;
  for(const u of [-2.6,-1,0,1,2.6]){
    const vault=front(s,u,10,up);
    assert(vault&&vault.point.y<heights[Math.round(s*20)]-.97,'barrel gap at '+[s,u]);
    samples++;
  }
}
for(const i of [1,heights.length-1]) {
  const xy=at(i/20,0),step=heights[i]-fastTerrain(...xy);
  assert(step<.15 && step>-.3,'abrupt transition at '+i+' of '+step);
}
console.log({triangles:render.attributes.position.count/3,collision:geo.attributes.position.count/3,samples});
buildRivers(scene,river);
assert.deepEqual(RIVERS[1].pts,RAW.rivers[1].pts);
const cal=RIVERS[0];
assert.deepEqual(cal.pts,RAW.rivers[0].pts.slice(0,236));
assert(Math.abs(riverAt(-85.7,-372.1)!.level-11.55)<.02);
assert(Math.abs(RIVERS[1].level[141]-111.57)<.02);
const receiverStart=RIVERS.slice(0,2).reduce((sum,r)=>sum+Math.ceil((r.pts.length-1)/16),0);
const receivingWater=[...scene.children.slice(0,Math.ceil((cal.pts.length-1)/16)),
  ...scene.children.slice(receiverStart,receiverStart+Math.ceil((RIVERS[2].pts.length-1)/16))] as T.Mesh[];
function submerged(p:T.Vector3) {
  const beam=new T.Raycaster(new T.Vector3(p.x,p.y+2,p.z),down,0,1.97);
  return beam.intersectObjects(receivingWater,false).length>0;
}
let piece=0;
for(const r of RIVERS) {
  for(let i=1;i<r.level.length;i++)assert(r.level[i]<=r.level[i-1]+1e-5,'river runs uphill');
  const waterGeo=(scene.children[piece] as T.Mesh).geometry;
  piece+=Math.ceil((r.pts.length-1)/16);
  const points=waterGeo.attributes.position, stride=points.count/r.pts.length;
  let checked=0;
  let worst=100;
  const samples=r.name==='San Nicola'?48:12;
  for(let k=0;k<r.pts.length-1;k++)for(const sign of [0,stride-1]){
    const j=k*stride+sign;
    for(let i=0;i<samples;i++){
      const p=new T.Vector3().fromBufferAttribute(points,j).lerp(new T.Vector3().fromBufferAttribute(points,j+stride),i/samples);
      // The centreline extends past the rendered terrain at each end.
      if(![BOUNDS,CELLARULO].some(b=>p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1)) continue;
      const margin=fastTerrain(p.x,p.z)-p.y;
      if(margin<=.05 && (r===RIVERS[1] || r.name==='San Nicola') && submerged(p)) continue;
      worst=Math.min(worst,margin);
      assert(margin>.05,'visible water edge at '+[r.name,k,i,margin]);
      checked++;
    }
  }
  assert(checked>1000);
  console.log(r.name,{minimumBankMargin:worst,checked});
}
assert.equal(river.colliders.length,RIVERS.length);
// Exercise the real capsule at walking pace, on the bridge plus a 4 m
// terrain mesh at both approaches, in each direction.
const target = { addEventListener() {} };
const stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target, location:{search:''}, matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub},
});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const { Player } = await import('../src/player');
const bank = new T.PlaneGeometry(144,320,36,80).rotateX(-Math.PI/2).translate(-88,0,-376);
const P=bank.attributes.position;
for(let i=0;i<P.count;i++){
  const x=P.getX(i),z=P.getZ(i);
  P.setY(i,fastTerrain(x,z));
}
const g=bank.toNonIndexed();
g.deleteAttribute('normal'); g.deleteAttribute('uv');
const combined=mergeGeometries([...b.colliders,g,...river.colliders]);
const collisionMesh=new T.Mesh(combined);
for(const dir of [1,-1]){
  const start=dir>0?-4:L+4;
  const q=pos(start,0,fastTerrain(...at(start,0))+2.3);
  const player=new Player(collisionMesh,q,new T.PerspectiveCamera(),stub as unknown as HTMLElement);
  player.yaw=Math.atan2(27*dir,98*dir);
  for(let i=0;i<50;i++)player.update(1/30);
  assert(player.onGround);
  const from=player.pos.clone();
  player.keys.add('KeyW');
  for(let i=0;i<1200;i++){
    player.update(1/30);
    assert(player.onGround,'lost ground at '+player.pos.toArray());
  }
  assert(player.pos.distanceTo(from)>110,'stopped at '+player.pos.toArray());
}
console.log('Both approaches crossed on foot.');
