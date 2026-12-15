// node --import tsx tools/check-rufina.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, DETAIL } from '../src/builder';
import { fastTerrain } from '../src/displace';
import { wallPlan, buildChunk, lodChunk, CHUNK } from '../src/benevento/fabric';
import { Frame } from '../src/arch/kit';
import { HOUSE, layoutTown } from '../src/benevento/layout';
import { GEO_PARCELS } from '../src/benevento/geo';
import { GATES } from '../src/benevento/sites';
import { rufinaHouse } from '../src/benevento/rufina';

const plan = wallPlan(), g = plan.gates.find(g=>g.id==='rufina')!;
const [x,z] = GATES.find(s=>s.id===g.id)!.at;
assert(Math.hypot(g.x-x,g.z-z)<1e-5);
const f = Frame.facade(x,z,g.dx,g.dz,-g.dz,g.dx,fastTerrain(x,z));
const it = {
  i:Math.floor(x/CHUNK), j:Math.floor(z/CHUNK), key:0, gates:[g],
  walls:plan.pieces.filter(w=>Math.hypot(w.a[0]-x,w.a[1]-z)<16),
  lots:[], towers:[], bridges:[], wells:[], plots:[], holes:[],
};
const mat = new T.MeshBasicMaterial({side:T.DoubleSide});
for (const mode of ['collision','near','middle','far']) {
  DETAIL.mid = mode==='middle';
  const b = new Builder();
  b.mode = mode==='collision' ? 'collide' : 'render';
  if (mode!=='far') buildChunk(b,it);
  assert.equal(b.absY,null);
  const meshes = (mode==='far' ? Object.values(lodChunk(it)).map(a=>{
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
    return geo;
  }) : b.mode==='collide' ? b.colliders :
    [...b.parts].flatMap(([m,parts])=>m==='ground'?[]:parts))
    .map(geo=>new T.Mesh(geo,mat));
  const cross = (u:number,y:number) => {
    const start = f.p(u,y,3);
    return new T.Raycaster(start,f.z.clone().negate(),0,6).intersectObjects(meshes,false).length;
  };
  for (let i=-12;i<=12;i++) for (const y of [.85,1.65,2.48])
    assert(!cross(i/10,y),mode+' obstructed passage at '+[i/10,y]);
  for (let i=-30;i<=60;i++) {
    const u = i/10;
    if (Math.abs(u)>=1.9) for (const y of [1,2.8,4.1,5.4])
      assert(cross(u,y),mode+' open pier at '+[u,y]);
    assert(cross(u,6.08),mode+' opening above the arch at '+u);
  }
  assert(cross(4.1,10.48),mode+' missing watch post');
  assert(!cross(-4.1,10.48),mode+' mirrored watch post');
  console.log(mode,'passed');
}
DETAIL.mid = false;

// Check the actual outward faces, especially the timber heads where a
// reversed triangle disappears from the road. Stop below the open gallery.
for (const mid of [false,true]) {
  DETAIL.mid = mid;
  const b = new Builder();
  b.mode = 'render';
  rufinaHouse(b,g);
  const skin = new T.MeshBasicMaterial({side:T.FrontSide});
  const meshes = [...b.parts.values()].flat().map(geo=>new T.Mesh(geo,skin));
  for (const s of [1,-1]) {
    const ray = new T.Raycaster(undefined,f.z.clone().multiplyScalar(-s),0,3);
    for (let i=0;i<=58;i++) for (let j=0;j<148;j++) {
      const u=2.76+i*.048, v=1.04+j*.053;
      ray.ray.origin.copy(f.p(u,v,4*s));
      assert(ray.intersectObjects(meshes,false).length,'open wall at '+[s,u,v]);
    }
  }
  console.log(mid?'middle':'near','outward faces passed');
}
DETAIL.mid = false;

// Check the actual street behind the arch as well as the isolated gate.
// A narrow walk on one side alone missed a house crossing the centre line.
const lay = layoutTown();
const parcel = GEO_PARCELS.filter(p=>p.in).findIndex(p=>p.src===1809)+1;
const house = lay.lots.find(l=>l.parcel===parcel);
assert(house?.front && house.c.length>=3);
assert(house.front.a.equals(house.c[0]) && house.front.b.equals(house.c[1]));
for (const q of house.c) {
  assert((q.x-x)*g.dx+(q.y-z)*g.dz <= -5, 'house intrudes into Rufina forecourt');
}
for (let u=-4;u<=1;u+=.25) for (let v=-8;v<=-2;v+=.25) {
  const p = f.p(u,0,v);
  assert.notEqual(lay.r.at(p.x,p.z), HOUSE, 'stale occupancy in Rufina approach');
}
console.log('Rufina forecourt passed');
