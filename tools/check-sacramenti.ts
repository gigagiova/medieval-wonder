import { sacramentiDoors } from '../src/benevento/sacramenti-doors';
import { MeshBVH } from 'three-mesh-bvh';
import { SACRAMENTI_ENTRY, SACRAMENTI_WALK } from '../src/benevento/sacramenti-dimensions';
import { hall } from '../src/benevento/forum-baths';
import { forumTerrace } from '../src/benevento/forum-terrace';
import { ground as groundGeometry } from '../src/benevento/fabric';
import { bathPoint, streetHeight } from '../src/benevento/forum-levels';
import { buildForum } from '../src/benevento/forum';
// npx tsx tools/check-sacramenti.ts
// Exercise the descent, side lane and return with the actual walking controller.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, DETAIL } from '../src/builder';
import { setSite, fastTerrain, field } from '../src/displace';
import { SITES, ROADS, siteToWorld } from '../src/benevento/sites';
import { baseHeight, distPolyline, WALL700, type P2 } from '../src/benevento/geo';
import { buildChunk, CHUNK, makeChunks, wallPlan } from '../src/benevento/fabric';
import { buildSanModesto, MODESTO_LOT } from '../src/benevento/san-modesto';
import { interiorAnchors } from '../src/benevento/interiors';
import { arcusSacramenti } from '../src/benevento/monuments';
import { initLayout, groundCollider, getTeleports } from '../src/world';

const site = SITES.arcusSacramenti, church = SITES.sanctusModestus;
const section = (s:number) => siteToWorld(site,0,s);
const ground = (p:P2) => fastTerrain(...p)+field(p[0],0,p[1],'ground',new THREE.Vector3()).y;
const round = (n:number) => +n.toFixed(2);
const profile = [0,3,5,10,15,20,25,30].map(d => ({
  d, source:round(baseHeight(...section(d))), paving:round(streetHeight(...section(d))),
  ground:round(ground(section(d))),
}));
console.table(profile);
// Verify the mapped passage and both ends of the surveyed city wall,
// rather than the old unweighted vertex mean (extra nodes on one pier).
const passage:P2[]=[[-72.95,-61.86],[-76.22,-57.41]];
for(const q of passage)assert(distPolyline(...q,[section(-4),section(4)],false)<.2);
for(const q of [[-95.704,-72.15],[-84.896,-66.167],[-78.83,-62.67]] as P2[])
  assert(distPolyline(...q,WALL700,true)<.75,'wall missed the west join at '+q);
// Sample every quarter metre across the portal and on both approaches.
// A foundation may be level. Ground under it must still follow the DTM.
for(let u=-6;u<=6;u+=.25)for(let v=-18;v<=30;v+=.25){
  const p=siteToWorld(site,u,v);
  assert(Math.abs(ground(p)-baseHeight(...p))<.00001,'survey mismatch at '+p);
}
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
  const z=j*.1;
  const start=probe(0,5,z);
  const dir=probe(Math.cos(t),5+Math.sin(t),z).sub(start).normalize();
  const hits=new THREE.Raycaster(start,dir,1.80,2.57).intersectObject(lining);
  // The weathered mouths recede into the first 31 cm of each end.
  const tolerance=Math.abs(z)>1.91?.1:.003;
  assert(hits.length && hits.at(-1)!.distance-hits[0].distance<.001 &&
    hits.every(hit=>Math.abs(hit.distance-2.27)<tolerance),`vault discontinuity at ${k}, ${j}`);
}
// Check the two elevations against the photographic proportions in HISTORY.md.
// Include the curtain ends. Neither may cross over the gate or plug the blind arch.
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const building=new Builder();
  building.mode='render';
  const walls=wallPlan().pieces.filter(w=>Math.hypot(w.a[0]-site.x,w.a[1]-site.z)<15);
  buildChunk(building,{i:0,j:0,key:0,walls,towers:[],gates:[],holes:[],plots:[],wells:[],lots:[],bridges:[]});
  // Only the monument may span the opening. Test the city wall in
  // isolation so the crown's original brick ring remains unrestricted.
  for(const parts of building.parts.values())for(const part of parts){
    const pos=part.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)-site.x,z=pos.getZ(i)-site.z;
      const u=x*Math.cos(site.rot)-z*Math.sin(site.rot);
      const v=x*Math.sin(site.rot)+z*Math.cos(site.rot);
      assert(Math.abs(v)>3 || Math.abs(u)>4.7,'wall crossing the arch '+[u,v]);
    }
  }
  setSite(site);
  arcusSacramenti(building);
  setSite(null);
  const mesh=new THREE.Mesh(mergeGeometries([...building.parts.values()].flat(),false)!);
  const depth=(x:number,y:number,side:number)=>{
    const from=probe(x,y,side*3);
    const hit=new THREE.Raycaster(from,probe(x,y,0).sub(from).normalize(),0,6).intersectObject(mesh)[0];
    return hit?.distance ?? Infinity;
  };
  // The old tower stopped below the wall. Check the reconstructed
  // room in both render meshes, separately from the player route.
  const tower=new MeshBVH(mesh.geometry.clone());
  for(let i=0;i<25;i++){
    const v=1.6+i*.22;
    const origin=probe(SACRAMENTI_ENTRY,SACRAMENTI_WALK+1.65,v);
    for(const sign of [-1,1]){
      const ray=new THREE.Ray(origin,new THREE.Vector3(0,sign,0));
      const hit=tower.raycastFirst(ray,THREE.DoubleSide,0,3);
      assert(hit && (sign<0?Math.abs(hit.distance-1.65)<.07:hit.distance>.54),
        'missing tower floor or roof, or blocked room at '+[v,sign,mid]);
    }
  }
  // Probe the flanks between the mapped pentagon and the curtain.
  // A detached tower leaves daylight here, even if its upper cap touches.
  for(const side of [-1,1])for(let j=0;j<=24;j++)for(const y of [3.4,5.3,7.1]){
    const z=1.4+j*.13;
    const eye=probe(8.6+side*3,y,z);
    const toward=probe(8.6,y,z).sub(eye).normalize();
    const hit=new THREE.Raycaster(eye,toward,0,2.35).intersectObject(mesh)[0];
    assert(hit,'detached east tower at '+[side,y,z,mid]);
  }
  for(const sign of [-1,1]){
    assert(depth(0,7.55,sign)<.85,'missing brick between arches');
    assert(depth(0,7.14,sign)===Infinity,'passage too low');
    assert(depth(0,11.23,sign)<.85,'missing upper rim');
    for(const x of [-3.85,3.85]){
      // Rounding the outer turn too far can cut into the niche. Check
      // the narrow web from the sill through the arch on both faces.
      for(let i=0;i<=32;i++){
        const y=2.96+i*.096, u=Math.sign(x)*4.907;
        const origin=probe(u,y,sign*3);
        const ray=new THREE.Ray(origin,probe(u,y,0).sub(origin).normalize());
        assert(tower.raycastFirst(ray,THREE.FrontSide,0,.81),
          'open masonry beside the niche at '+[u,y,sign,mid]);
      }
      assert(depth(x,1.32,sign)<.79,'missing stone base');
      // The downhill pier must continue into the ground.
      const y=ground(siteToWorld(site,x,sign*2.3))-fastTerrain(site.x,site.z);
      assert(depth(x,y-.08,sign)<.9,'exposed foot of pier');
      for(const y of [3.12,4.32,5.27]){
        const d=depth(x,y,sign);
        assert(d>(sign>0?1.28:.9)&&d<1.48,'blocked or open statue niche');
      }
    }
  }
  for(let i=-10;i<=10;i++)for(let j=0;j<=12;j++){
    const x=i*.21,y=8.03+j*.22;
    if(Math.hypot(x,Math.max(y-8.46,0))>2.28)continue;
    assert(Math.abs(depth(x,y,1)-3.46)<.01,'obstructed upper recess');
    assert(Math.abs(depth(x,y,-1)-.78)<.01,'open rear elevation');
  }
}
DETAIL.mid=false;
const b=new Builder();
b.mode='collide';
for(const it of chunks.values()) buildChunk(b,it);
groundCollider(b,chunks,holes);
setSite(site); arcusSacramenti(b);
setSite(church); buildSanModesto(b);
setSite(null);buildForum(b);
const mesh = new THREE.Mesh(mergeGeometries(b.colliders,false)!);
// Probe the installed surface, including the ground cuts. The bare DTM
// still tilts here. Only the paved street should meet the player's feet.
const probeFloor=(bvh:MeshBVH,label:string)=>{
  const ray=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  let count=0,maxTilt=0;
  for(let i=-48;i<=74;i++){
    const z=i/4, row=[];
    for(let k=-20;k<=20;k++){
      const [x,w]=siteToWorld(site,k/10,z);
      const y=streetHeight(x,w);
      ray.origin.set(x,y+3.6,w);
      const hit=bvh.raycastFirst(ray,THREE.DoubleSide,0,4);
      assert(hit && Math.abs(hit.point.y-y)<.09,label+' surface missing or obstructed at '+[k/10,z]);
      row.push(hit.point.y);
      count++;
    }
    if(Math.abs(z)<=2.22)maxTilt=Math.max(maxTilt,Math.max(...row)-Math.min(...row));
  }
  assert(maxTilt<(label==='collision'?.001:.08),'cross-slope under arch');
  console.log(label,count,'samples, maximum spread at threshold',Math.round(maxTilt*1000),'mm');
  // Sample the earth shoulders as well as the centre of the road.
  // A parapet at a former kerb or an open cut would fail this sweep.
  let bankSamples=0;
  for(let j=0;j<=62;j++)for(let k=-32;k<=24;k++){
    const u=k*.25,v=3.47+j*.25;
    const [x,w]=siteToWorld(site,u,v);
    const y=streetHeight(x,w);
    ray.origin.set(x,y+1.4,w);
    const hit=bvh.raycastFirst(ray,THREE.FrontSide,0,2);
    assert(hit && Math.abs(hit.point.y-y)<.36,label+' exposed bank or barrier at '+[u,v]);
    bankSamples++;
  }
  console.log(label,bankSamples,'samples across road and earth banks');
  // Keep a clear pedestrian corridor between the upper rooms. Sample the
  // two landings and their incline separately from the arch crossfall.
  let clear=0;
  for(let u=-12;u<=37;u+=.25)for(let k=-9;k<=9;k++){
    const [x,z]=bathPoint(u,12.6+Math.max(0,-u)*.18+k*.2);
    const y=streetHeight(x,z);
    ray.origin.set(x,y+2.4,z);
    const hit=bvh.raycastFirst(ray,THREE.DoubleSide,0,2.6);
    assert(hit && Math.abs(hit.point.y-y)<.09,label+' blocked Forum lane at '+[u,k*.2]);
    clear++;
  }
  console.log(label,clear,'clear samples between the rooms');
};
probeFloor(new MeshBVH(mesh.geometry),'collision');
for(const mid of [false,true]){
  DETAIL.mid=mid;
  const r=new Builder();
  r.mode='render';
  buildForum(r);
  // The eastern flight used to be assigned to the underground cells
  // because its footing ran all the way down to the western basement.
  const outdoor=new Builder();
  forumTerrace(outdoor,hall);
  const {cells}=outdoor.build(new THREE.Scene());
  assert(cells.length && cells.every(c=>!c.under),'outdoor terrace hidden below ground');
  for(const it of chunks.values())if(it.holes.length)groundGeometry(r,it);
  setSite(site);arcusSacramenti(r);setSite(null);
  const positions=[...r.parts.values()].flat().map(g=>{
    const p=new THREE.BufferGeometry();
    p.setAttribute('position',g.attributes.position);
    return p;
  });
  probeFloor(new MeshBVH(mergeGeometries(positions,false)!),mid?'mid':'near');
}
DETAIL.mid=false;
const target={ addEventListener() {} };
const stub={ ...target,style:{},classList:{remove(){}} };
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const { Player }=await import('../src/player');
const start = new THREE.Vector3(travel.x,streetHeight(...section(-9.5))+1.8,travel.z);
const player = new Player(mesh,start,new THREE.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++) player.update(1/60);
// Same site transform and moving collision as the game, including in builds
// where the stationary masonry has already been compiled.
const frame=new THREE.Group();
frame.position.copy(probe(0,0,0));
frame.rotation.y=site.rot;
frame.updateMatrixWorld();
const doors=sacramentiDoors(frame,model.material,model.material);
const tick=()=>{ player.update(1/60); doors.update(1/60,player.pos,()=>[]); };
const localZ=()=>frame.worldToLocal(player.pos.clone()).z;
function useGate(command:'open'|'close'){
  assert.equal(doors.action(player.pos,player.yaw),command);
  doors.toggle(player.pos,player.yaw);
  for(let i=0;i<110;i++)tick();
}
// The initial view and collision must agree even outside the update radius.
doors.update(1/60,probe(0,1.65,40),()=>[]);
const passageClear=()=>{
  frame.updateMatrixWorld(true);
  return [-1.35,-.6,.6,1.35].every(x=>{
    const origin=probe(x,1.65,-6);
    const ray=new THREE.Raycaster(origin,probe(x,1.65,6).sub(origin).normalize(),0,12);
    return ray.intersectObject(frame,true).length===0;
  });
};
assert(passageClear(),'gate starts visibly shut');
for(const side of [-1,1]){
  player.yaw=site.rot+(side>0?0:Math.PI);
  player.keys.add('KeyW');
  for(let i=0;i<210 && (localZ()+.85)*side>-3.16;i++)tick();
  player.keys.clear();
  assert((localZ()+.85)*side<-3,'default passage required an interaction');
}
player.yaw+=Math.PI;
useGate('close');
assert(!passageClear(),'gate still looks open after closing');
console.log('Gate starts open at distance and on foot from both sides');
for(const side of [-1,1]){
  player.yaw=site.rot+(side>0?0:Math.PI);
  player.keys.add('KeyW');
  for(let i=0;i<160;i++)tick();
  player.keys.clear();
  assert((localZ()+.85)*side>.48,'walked through closed gate');
  useGate('open');
  player.keys.add('KeyW');
  for(let i=0;i<130 && (localZ()+.85)*side>-3.16;i++){
    tick();
    if(Math.abs(localZ()+.85)<.4)assert.equal(doors.action(player.pos,player.yaw),null);
  }
  player.keys.clear();
  assert((localZ()+.85)*side<-3,'open gate blocked player');
  player.yaw+=Math.PI;
  useGate('close');
}
useGate('open');
console.log('Opened, passed and closed from both approaches');
// Starting against either leaf on the downhill side must never sweep
// the player sideways through a pier, even at the frame time cap.
for(const dt of [1/60,.05])for(let i=-9;i<=9;i++){
  useGate('close');
  const p=probe(i*.2,1.65,-.32);
  doors.toggle(p,site.rot);
  for(let f=0;f<2/dt;f++){
    doors.update(dt,p,()=>[]);
    const local=frame.worldToLocal(p.clone());
    assert(Math.abs(local.x-i*.2)<.01 && local.z<1.6,'gate swept player into pier');
  }
}
doors.toggle(player.pos,player.yaw);
for(let i=0;i<25;i++)tick();
const passer=probe(0,0,0);
for(let i=0;i<110;i++)doors.update(1/60,player.pos,()=>[passer]);
assert.equal(doors.action(player.pos,player.yaw),null);
tick();
assert.equal(doors.action(player.pos,player.yaw),'close','gate failed to reopen for a pedestrian');
console.log('Safe swing at 38 starting positions and frame times, pedestrian clearance passed');
const branch=ROADS.find(r=>r.name==='Ad Sanctum Modestum')!.pts;
// Descend the surviving treads and return by the worn strip beside them.
const climb = [[1.25,3],[1.78,6],[1.49,9],[.86,12],[1.44,15],[.2,17.5],
  [-.9,14],[-1.54,11],[-.74,7],[-1.09,3]].map(([x,z])=>siteToWorld(site,x,z));
const path = [section(-9.5),section(0),...branch,siteToWorld(church,...interiorAnchors(MODESTO_LOT).stand)];
for(const p of [...path.slice(1),...path.slice(0,-1).reverse(),section(0),section(30),section(-9.5),...climb,section(-9.5)]) {
  let frames=0;
  for(;frames<1200;frames++) {
    const dx=p[0]-player.pos.x,dz=p[1]-player.pos.z;
    if(Math.hypot(dx,dz)<.2)break;
    player.yaw=Math.atan2(-dx,-dz);
    player.keys.add('KeyW');
    tick();
  }
  player.keys.clear();
  console.log(p.map(round),frames,'frames, reached',player.pos.toArray().map(round));
  assert(frames<1200 && player.onGround && Math.abs(player.pos.y-streetHeight(...p)-1.65)<.62,'route blocked or ungrounded');
}
