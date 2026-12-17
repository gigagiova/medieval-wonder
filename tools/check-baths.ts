// npx tsx tools/check-baths.ts. Geometry, mosaic bed and walking route in site coordinates.
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, placeWorld } from '../src/builder';
import { setSite, fastTerrain, field } from '../src/displace';
import { SITES, siteToWorld } from '../src/benevento/sites';
import { casaCampi } from '../src/benevento/casa-campi';
import { PLACED } from '../src/benevento/readables';
import { LORE } from '../src/benevento/lore';
import { buildBaths } from '../src/baths';

const s = SITES.thermae;
const p = (x:number,z:number,y:number) => {
  const [u,v] = siteToWorld(s,x,z);
  return new T.Vector3(u,fastTerrain(u,v)+y,v);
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
// Cast from the rendered vestibule panel in its actual scene-group frame.
// Terrain-only probes can't detect a panel floating above an intact floor.
const panels = scene.children.filter((m): m is T.Mesh =>
  m instanceof T.Mesh && m.material.customProgramCacheKey?.() === 'mosaic');
assert.equal(panels.length, 2);
const vertices = panels[1].geometry.attributes.position;
let samples = 0;
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i), z = vertices.getZ(i);
  if (x < -24.5 || x > -21.5 || z < 27.1 || z > 30.1) continue;
  const [u,v] = siteToWorld(s,x,z);
  const y = fastTerrain(s.x,s.z) + vertices.getY(i);
  const floor = views.raycastFirst(new T.Ray(new T.Vector3(u,y+.03,v),down),T.FrontSide,0,.09);
  assert(floor, 'mosaic detached from floor at ' + [x,z]);
  samples++;
}
assert(samples >= 30);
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
    assert(hit && hit.point.y-fastTerrain(hit.point.x,hit.point.z)>4.8,'Broken arch at '+x+','+(z+d));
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

// From the reading position every stroke must be visible on the sloping cover.
// Checking rendered vertices catches corner jitter burying part of the name.
const campi = new Builder();
setSite(SITES.casaCampi);
casaCampi(campi);
setSite(null);
const [cx,cz] = siteToWorld(SITES.casaCampi,.32,-2.16);
const eye = new T.Vector3(cx,fastTerrain(cx,cz)+1.65,cz);
const memorial = PLACED.find(entry => entry.id === 'radichis');
assert(memorial && eye.distanceTo(memorial.pos) < LORE.radichis.range!);
const relief = mergeGeometries(campi.parts.get('reliefMarble')!);
const stone = new MeshBVH(relief);
const surroundings = new MeshBVH(mergeGeometries(
  [...campi.parts].filter(([m]) => m !== 'iron' && m !== 'reliefMarble').flatMap(([,parts]) => parts)
));
const {position:letters, normal} = campi.parts.get('iron')![0].attributes;
const pitchNormal = new T.Vector3(-.65,1,0).normalize().applyAxisAngle(up,SITES.casaCampi.rot);
let checked = 0;
for (let i = 0; i < letters.count; i++) {
  assert(new T.Vector3().fromBufferAttribute(normal,i).dot(pitchNormal) > .999,'inverted inscription');
  const offset = new T.Vector3().fromBufferAttribute(letters,i).sub(eye);
  const d = offset.length();
  const ray = new T.Ray(eye,offset.normalize());
  assert(!surroundings.raycastFirst(ray,T.DoubleSide,0,d), 'obstructed inscription at vertex ' + i);
  const hit = stone.raycastFirst(ray,T.FrontSide,0,d+.012);
  assert(hit && hit.distance > d, 'hidden or detached inscription at vertex ' + i);
  checked++;
}
assert(checked > 0);
console.log('Radichis', checked, 'vertices in front of stone');

// Check the facing direction and actual depth of both birds and the cup.
// The fine relief belongs to the rendered chest only.
assert(relief.attributes.position.count/3 < 14000, 'excessive tomb detail');
assert(relief.attributes.normal.array.every(Number.isFinite));
const [tx,tz] = siteToWorld(SITES.casaCampi,2.49,-2.2);
const base = fastTerrain(tx,tz);
const inward = new T.Vector3(1,0,0).applyAxisAngle(up,SITES.casaCampi.rot);
for (const [u,h] of [[-.36,.49],[.36,.49],[0,.54]]) {
  const [x,z] = siteToWorld(SITES.casaCampi,2.49-.426-.1,-2.2+u);
  const hit = stone.raycastFirst(new T.Ray(new T.Vector3(x,base+h,z),inward),T.FrontSide);
  assert(hit && hit.distance < .085 && hit.distance > .02,'missing or detached carving at '+u);
}
console.log('Sarcophagus relief',relief.attributes.position.count/3,'triangles');

// A front-facing arch trim can look solid while leaving the vault with a
// completely unrelated bond underneath. Probe the actual rendered bricks
// across the depth of every opening, including the mirrored frames.
const arches = mergeGeometries(campi.parts.get('weatheredBrick')!);
// After welding positions, each edge must have exactly one reverse edge.
// This catches missing return faces even between the ray samples.
const shell = new T.BufferGeometry().setAttribute('position',arches.attributes.position);
const indices = mergeVertices(shell).index!.array;
const edges = new Set<number>();
const stride = arches.attributes.position.count;
for (let i=0;i<indices.length;i++) {
  const a = indices[i], b = indices[i%3===2 ? i-2 : i+1];
  assert(a !== b && !edges.has(a*stride+b),'collapsed or duplicated brick edge');
  edges.add(a*stride+b);
}
for (const edge of edges)
  assert(edges.has((edge%stride)*stride+Math.floor(edge/stride)),'unsealed brick joint');
const ring = new MeshBVH(arches);
const core = new MeshBVH(mergeGeometries(campi.parts.get('brick')!));
let probes = 0, faces = 0;
setSite(SITES.casaCampi);
for (const [x,z,r,rise,depth,across,blind] of [
  [-.48,-5.45,1.42,1.66,1.01,0,false],[-3.71,-2.2,1.55,1.86,.94,1,false],
  [-2.18,1.05,1.07,1.28,1.12,0,true],[1.17,1.05,1.07,1.28,1.12,0,true],
  [3.21,-2.2,1.22,1.53,1.03,1,true],[-6.86,-5.46,1.1,1.24,.94,0,false],
] as const) {
  for (let i=1;i<72;i++) {
    const a = i*Math.PI/72;
    const point = (radius:number,w:number) => {
      const u = -radius*Math.cos(a);
      const q = new T.Vector3(x+(across?-w:u),rise+radius*Math.sin(a),z+(across?u:-w));
      return placeWorld(q.add(field(q.x,q.y,q.z,'stone',new T.Vector3())));
    };
    // The back faces of the blind openings are buried in the rear wall.
    for (const sign of blind ? [1] : [-1,1]) {
      const start = point(r+.12,sign*(depth/2+.18));
      const ray = new T.Ray(start,point(r+.12,sign*depth/2).sub(start).normalize());
      const hit = ring.raycastFirst(ray,T.FrontSide,0,.24);
      assert(hit,'missing arch face at '+[x,z,i,sign]);
      faces++;
    }
    for (const fraction of [-.46,-.25,0,.25,.46]) {
      const w = depth*fraction;
      const start = point(r-.17,w);
      const ray = new T.Ray(start,point(r,w).sub(start).normalize());
      const hit = ring.raycastFirst(ray,T.FrontSide,0,.21);
      const backing = core.raycastFirst(ray,T.FrontSide,0,.21);
      assert(hit && (!backing || backing.distance>hit.distance),
        'missing or buried arch underside at '+[x,z,i,fraction]);
      probes++;
    }
  }
}
setSite(null);
console.log('Brick arches',probes,'soffit probes,',faces,'face probes');
