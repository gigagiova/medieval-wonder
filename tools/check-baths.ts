// npx tsx tools/check-baths.ts. Geometry, mosaic bed and walking route in site coordinates.
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { setSite, fastTerrain } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { buildBaths } from '../src/baths';

const s = SITES.thermae, y0 = fastTerrain(s.x,s.z);
const p = (x:number,z:number,y:number) => {
  const [u,v] = siteToWorld(s,x,z);
  return new T.Vector3(u,y0+y,v);
};
const b = new Builder(), scene = new T.Scene();
setSite(s);
buildBaths(b, scene);
b.add(new T.PlaneGeometry(40,40,40,40).rotateX(-Math.PI / 2).translate(-33,0,24),'ground');
setSite(null);
const render = mergeGeometries([...b.parts.values()].flat());
const views = new MeshBVH(render);
const collider = mergeGeometries(b.colliders);

const land = b.parts.get('ground')![0].attributes.position.count;
const walls = (render.attributes.position.count - land) / 3;
console.log('Bath structure', walls,'triangles,', collider.attributes.position.count/3,'collider triangles including terrain');
assert(walls<120000,'unexpected subdivision in bath detail');
assert(render.attributes.position.array.every(Number.isFinite));
assert(render.attributes.normal.array.every(Number.isFinite));
const up = new T.Vector3(0,1,0),down = up.clone().negate();
let count = 0, missing = 0;
for(let x=-24.5; x<=-21.5; x+=.04) for(let z=27.1; z<=30.1; z+=.04) {
  const floor=views.raycastFirst(new T.Ray(p(x,z,1.85),down),T.FrontSide,0,.66);
  count++;
  if (!floor) missing++;
}
console.log('Marine panel',count,'probes,',missing,'unsupported');
assert.equal(missing,0);
for (const [x,z,span] of [[-18.56,29.5,1.77],[-26,29,2.26],[-36,29,2.12]]) {
  for(let d=-span;d<=span;d+=.08) {
    const hit=views.raycastFirst(new T.Ray(p(x,z+d,2),up),T.FrontSide);
    assert(hit && hit.point.y-y0>4.8,'Broken arch at '+x+','+(z+d));
  }
}
const events = {addEventListener(){}}, stub={ ...events,style:{},classList:{remove(){}} };
Object.assign(globalThis,{...events,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...events,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player} = await import('../src/player');
const player = new Player(new T.Mesh(collider),p(-15,29.5,1.97),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
for(let i=0;i<60;i++) player.update(1/60);
function walk(x:number,z:number,feet=1.4) {
  const target=p(x,z,feet+1.65);
  if (feet === 0) {
    // Outside and in the pool, the silt follows the displaced ground.
    const bed = views.raycastFirst(new T.Ray(p(x,z,.59),down),T.FrontSide,0,1.2);
    assert(bed, 'missing underfoot surface');
    target.y = bed.point.y + 1.65;
  }
  let i=0;
  for(;i<520;i++) {
    const dx=target.x-player.pos.x, dz=target.z-player.pos.z;
    if(Math.hypot(dx,dz)<.12)break;
    player.yaw=Math.atan2(-dx,-dz);
    player.keys.add('KeyW');
    player.update(1/60);
  }
  player.keys.clear();
  console.log('walk',x,z, i,'frames',player.pos.toArray().map(q=>+q.toFixed(2)));
  assert(i<520 && player.onGround && Math.abs(player.pos.y-target.y)<.24,'blocked or ungrounded');
}
walk(-20.6,29.5);
walk(-23.1,28.7);
walk(-22.43,19.98);
walk(-23.1,28.7);
walk(-31,29.6);
walk(-36.78,28.8);
walk(-41.3,28.8,0);
walk(-41.3,34.28);
walk(-41.3,28.8,0);
walk(-36.78,28.8);
walk(-31,29.6);
walk(-20.6,29.5);
walk(-15,29.5,0);
