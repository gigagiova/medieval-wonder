// Walk the theatre approach and the actual saved route with the player capsule.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { Player } from '../src/player';
import { fastTerrain, setSite } from '../src/displace';
import { groundCollider, initLayout } from '../src/world';
import { CHUNK, makeChunks } from '../src/benevento/fabric';
import { SITES } from '../src/benevento/sites';
import { byDoor, inTheatre, theatreHomes } from '../src/benevento/theatre-homes';
import { theatrum } from '../src/benevento/theatrum';
import { approach, meeting } from '../src/story/marks';
import { walks } from '../src/story/walks';

const site = SITES.theatrum;
const { lay, holes } = initLayout();
const nearby = new Map([...makeChunks(lay, holes)].filter(([, q]) =>
  Math.hypot((q.i + .5) * CHUNK - site.x, (q.j + .5) * CHUNK - site.z) < 80));
const b = new Builder();
groundCollider(b, nearby, holes);
setSite(site);
theatrum(b);
setSite(null);
// The rear rooms are physically below the seating. Trace the visible vault,
// seating ramp and the clear eye-level passage through the retaining wall.
const floors=b.parts.get('packedEarth')??[];
assert.equal(floors.length,theatreHomes.length);
for(const floor of floors){
  const {position,normal,uv}=floor.attributes;
  assert(uv && uv.count===position.count);
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)-fastTerrain(position.getX(i),position.getZ(i));
    assert(y>=-.031 && y<.03 && normal.getY(i)>.8,'bad floor relief');
    assert(uv.getX(i)>0 && uv.getX(i)<=1 && uv.getY(i)>=0 && uv.getY(i)<=1);
  }
}
const skin = new MeshBVH(mergeGeometries([...b.parts.values()].flat()));
const solid = new MeshBVH(mergeGeometries(b.colliders));
for(const {angle,front,back} of theatreHomes) {
  const point=(r:number)=>{
    const [x,z]=inTheatre(...byDoor(r,0,angle));
    return new T.Vector3(x,fastTerrain(x,z)+1.6,z);
  };
  // The player stays above ground even in the vaulted sleeping chamber.
  for(const [kind,r] of [['torch',front+1.4],['oil',41.02],['oil',back+2.16]] as const) {
    const centre=point(r);
    const fire=b.flames.find(f=>f.kind===kind && !f.under && f.pos.distanceTo(centre)<2.65);
    assert(fire,kind+' missing in bay '+angle);
    assert(b.lamps.some(l=>!l.under && l.pos.distanceTo(fire.pos)<.3));
  }
  const bed=point(back+2.13);
  // Sample between the lamp beam and the inner arch.
  const up=new T.Ray(point(back+2.8),new T.Vector3(0,1,0));
  const vault=skin.raycastFirst(up,T.DoubleSide);
  const seats=solid.raycastFirst(up,T.DoubleSide);
  console.log('Vault and tier clearance',angle,vault?.distance,seats?.distance);
  assert(vault && seats && vault.distance>2 && vault.distance<6 && seats.distance>vault.distance+2);
  const outside=point(front+1.5);
  const sight=new T.Ray(outside,bed.clone().sub(outside).normalize());
  assert(!skin.raycastFirst(sight,T.DoubleSide,0,bed.distanceTo(outside)), 'blocked inner arch');
}
// Check the rendered furniture against the displaced masonry, including
// the curved skin. The simplified player collider has square corners.
const walls = new MeshBVH(mergeGeometries((['rubble','brick','block'] as const).flatMap(m => b.parts.get(m) ?? [])));
function wallGap(g:T.BufferGeometry) {
  g.boundsTree = new MeshBVH(g);
  return walls.closestPointToGeometry(g,new T.Matrix4())!.distance;
}
for(const {angle,back} of theatreHomes) {
  const [x,z]=inTheatre(...byDoor(back,0,angle));
  const [u,v]=inTheatre(...byDoor(back+1,0,angle));
  const bed:number[]=[];
  for(const group of ['wood','linen','madder'] as const)for(const g of b.parts.get(group)??[]){
    const pos=g.attributes.position.array;
    for(let i=0;i<pos.length;i+=9){
      const dx=pos[i]-x, dz=pos[i+2]-z;
      const depth=dx*(u-x)+dz*(v-z);
      if(depth<.05 || depth>1.52 || Math.abs(dx*(v-z)-dz*(u-x))>1.19)continue;
      if(pos[i+1]>fastTerrain(pos[i],pos[i+2])+.85)continue;
      bed.push(...pos.slice(i,i+9));
    }
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(bed,3));
  const gap=wallGap(g);
  console.log('Bed',angle,bed.length/9,'triangles, masonry clearance',gap);
  assert(bed.length/9>240 && gap>.10);
}
for(const material of ['clay','cloth','linen','madder'] as const) {
  const gap=wallGap(mergeGeometries(b.parts.get(material)!));
  console.log(material,'masonry clearance',gap);
  assert(gap>.015,material+' intersects masonry');
}
const el = document.createElement('div');
document.getElementById = () => el;
const collider = new T.Mesh(mergeGeometries(b.colliders));
const player = new Player(collider, new T.Vector3(), new T.PerspectiveCamera(), el);
const mark = meeting({...site, y:0, yaw:0},'theatre');
const start = approach(mark);
const paths = walks('theatre',mark);
const path = paths.listen;
for (const key of ['again','more','mill','stay']) assert.equal(paths[key],path);
for (const fps of [20,60]) {
  function spawn(x:number,z:number) {
    player.resetInput();
    player.pos.set(x,fastTerrain(x,z)+2.25,z);
    for(let i=0;i<fps;i++)player.update(1/fps);
    assert(player.onGround);
  }
  function walk(x:number,z:number) {
    const d=()=>Math.hypot(player.pos.x-x,player.pos.z-z);
    player.keys.add('KeyW');
    for(let i=0;i<fps*4 && d()>.24;i++){
      player.yaw=Math.atan2(player.pos.x-x,player.pos.z-z);
      player.update(1/fps);
    }
    assert(d()<.25,'blocked going to '+[x,z]+' from '+player.pos.toArray());
  }
  spawn(start.x,start.z);
  player.yaw=start.yaw;
  const first=path.at(0);
  assert(Math.cos(start.yaw)*(start.z-first.z)+Math.sin(start.yaw)*(start.x-first.x)>5);
  for(let m=0;m<path.length;m+=.4){
    const p=path.at(m);
    walk(p.x,p.z);
  }
  const end=path.at(path.length);
  walk(end.x,end.z);
  for(const {angle,front,back} of theatreHomes){
    const point=(offset:number)=>inTheatre(...byDoor(front+offset,0,angle));
    spawn(...point(1.6));
    walk(...point(back+2.13-front));
    walk(...point(1.6));
  }
  console.log(fps+' Hz: approach, '+path.length.toFixed(1)+' m walk, three doorways in both directions');
}
