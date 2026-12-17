// node --import tsx tools/check-theatre.ts [--all]
// Inspect the single-sided, displaced world mesh. Doorways should have
// reveals, even when the passage through the wall is intentionally open.
// Pair edges across material and UV seams, without snapping nearby stones.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { fastTerrain, field, setSite, toLocalXZ } from '../src/displace';
import { SITES } from '../src/benevento/sites';
import { byDoor, inTheatre, theatreHomes } from '../src/benevento/theatre-homes';
import { theatrum, caveaRows } from '../src/benevento/theatrum';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';

const b = new Builder();
setSite(SITES.theatrum);
theatrum(b);
assert.equal(removeCollapsedFaces(b), 0);
const baked = new Builder();
baked.bakedCells = [];
theatrum(baked);
assert.deepEqual(baked.colliders.map(g=>g.attributes.position.array),b.colliders.map(g=>g.attributes.position.array));

const rows = caveaRows();
const materials = ['block','limestone','marble','rubble','brick'] as const;
const vertex = new Map<string,number>();
const points:T.Vector3[] = [];
const parent:number[] = [];
function root(i:number):number {
  while(parent[i]!==i) {
    parent[i]=parent[parent[i]];
    i=parent[i];
  }
  return i;
}
const edges = new Map<number,{n:number, balance:number}>();
const faces: {a:number,b:number,c:number,m:string}[] = [];
const scale = 2 ** 26;
for(const m of materials) for(const g of b.parts.get(m)!) {
  const pos = g.attributes.position;
  assert(!g.index && pos.array.every(Number.isFinite));
  for(let i=0; i<pos.count; i+=3) {
    const ids = [0,1,2].map(j=>{
      const p = new T.Vector3().fromBufferAttribute(pos,i+j);
      const key = p.toArray().join(',');
      let id = vertex.get(key);
      if(id===undefined) {
        id=points.length;
        points.push(p);
        parent.push(id);
        vertex.set(key,id);
      }
      return id;
    });
    faces.push({a:ids[0],b:ids[1],c:ids[2],m});
    for(let j=0; j<3; j++) {
      const a=ids[j], c=ids[(j+1)%3];
      parent[root(c)] = root(a);
      const key=Math.min(a,c)*scale+Math.max(a,c);
      const e=edges.get(key) ?? {n:0,balance:0};
      e.n++;
      e.balance+=a<c ? 1 : -1;
      edges.set(key,e);
    }
  }
}

// Neighbours agree when every directed edge has exactly one reverse.
// A completely inside-out solid still passes that check. Integrate its
// signed tetrahedral volumes using a local origin for each component.
const components=new Map<number,{faces:number,m:string,volume:number}>();
const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3();
for(const f of faces) {
  const id=root(f.a), origin=points[id];
  const part=components.get(id) ?? {faces:0,m:f.m,volume:0};
  part.faces++;
  part.volume+=u.subVectors(points[f.a],origin).dot(
    v.subVectors(points[f.b],origin).cross(w.subVectors(points[f.c],origin)))/6;
  components.set(id,part);
}
function local(p:T.Vector3) {
  const [x,z]=toLocalXZ(p.x,p.z,[]);
  return new T.Vector3(x,p.y-fastTerrain(p.x,p.z),z);
}
const fmt=(p:T.Vector3)=>local(p).toArray().map(n=>n.toFixed(3)).join(' ');
const issues:Record<string,number>={};
function fail(kind:string,p:T.Vector3,q?:T.Vector3) {
  issues[kind]=(issues[kind]??0)+1;
  if(issues[kind]<=3 || process.argv.includes('--all'))
    console.log(kind,fmt(p),q ? fmt(q) : '');
}
const relief = new Set<number>();
let steps=0;
for (const [id,part] of components) {
  const p=local(points[id]);
  // The decorative leaves on the two capitals and the applied mortar
  // fillets inside the homes are open reliefs on top of solid masonry.
  const leaf=part.m==='marble' && part.faces===16 && p.x < -5 && p.y>5;
  const trim=part.m==='rubble' && [352,42].includes(part.faces) && p.y<4.8 &&
    theatreHomes.some(h=>{
      const r=p.x*Math.cos(h.angle)+p.z*Math.sin(h.angle);
      const s=p.z*Math.cos(h.angle)-p.x*Math.sin(h.angle);
      return r>h.back && r<h.front && Math.abs(s)<2.5;
    });
  if(leaf || trim) relief.add(id);
  else if(part.volume<=0) fail('inward '+part.m+' '+part.faces,points[id]);
  if(part.m==='limestone' && part.faces===16) steps++;
}
for(const [key,e] of edges) {
  if(e.n===2 && !e.balance) continue;
  const a=Math.floor(key/scale), c=key%scale;
  if(relief.has(root(a)) && e.n===1) continue;
  const part=components.get(root(a))!;
  fail((e.n===1?'boundary':e.n===2?'reversed':'multiple')+' '+part.m,points[a],points[c]);
}
console.log(faces.length,'masonry triangles,',components.size,'components including',relief.size,'applied reliefs and',steps,'steps');
const mesh=(names:readonly typeof materials[number][])=>new MeshBVH(
  mergeGeometries(names.flatMap(m=>b.parts.get(m)!)));
const skin=mesh(materials);
const bedding=mesh(['rubble']);
const down=new T.Vector3(0,-1,0);
const up=new T.Vector3(0,1,0);
const ray=new T.Ray();
function point(x:number,z:number,y:number) {
  const p=new T.Vector3(x,y,z);
  field(x,y,z,'stone',u);
  p.add(u);
  const [wx,wz]=inTheatre(p.x,p.z);
  return p.set(wx,fastTerrain(wx,wz)+p.y,wz);
}
// Follow every half-row including robbed sectors, the aisles and the
// joins between steps. A hit far below the tread would be the room
// or ground seen through a gap. Back faces cannot satisfy this test.
let rays=0;
for(const row of rows.slice(1)) {
  const n=Math.ceil((row.r+row.d)*Math.PI/.12);
  for(let i=0; i<n; i++) {
    const a=((i+.5)/n-.5)*Math.PI;
    for(let d=.05; d<row.d; d+=.09) {
      // Near a parapet the last centimetres of the landing still
      // show under its recessed front. Include the lower grade here.
      const y=row.kind==='balteus' && d<.12 ? row.y-.6 : row.y;
      const p=point(...byDoor(row.r+d,0,a),y);
      ray.set(p,down);
      ray.origin.y+=1.3;
      if(!skin.raycastFirst(ray,T.FrontSide,0,2.1))fail('tread gap',p);
      rays++;
    }
  }
}
// Look from the stage through the joints of both end walls, including
// the lower courses below the inclined soffit.
const xAxis = new T.Vector3(1,0,0).applyAxisAngle(up,SITES.theatrum.rot);
for(const side of [-1,1]) for(const row of rows) {
  for(let d=.05; d<row.d; d+=.09) for(let y=.2; y<row.y-.25; y+=.1) {
    const p=point(-.55,side*(row.r+d),y);
    ray.set(p,xAxis);
    ray.origin.addScaledVector(xAxis,-1.7);
    if(!skin.raycastFirst(ray,T.FrontSide,0,3.4))fail('end wall gap',p);
    rays++;
  }
}
// A watertight step may still be hidden by concrete. Shoot upwards
// from the centre of its worn top, looking for the back of the core.
const tops=new Set<number>();
for(const f of faces) {
  if(f.m!=='limestone')continue;
  const id=root(f.a);
  if(components.get(id)!.faces!==16 || tops.has(id))continue;
  const p=points[f.a].clone().add(points[f.b]).add(points[f.c]).multiplyScalar(1/3);
  tops.add(id);
  ray.set(p,up);
  if(bedding.raycastFirst(ray,T.BackSide,.002,.45))fail('buried stair',p);
}
console.log(rays,'coverage rays,',tops.size,'stair noses');
assert.deepEqual(issues,{});
// Also catch the loss of entire stair blocks, which leaves no edge behind.
assert.equal(steps,350);
