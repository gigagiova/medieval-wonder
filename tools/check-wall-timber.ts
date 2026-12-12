// npx tsx tools/check-wall-timber.ts
// Defences and abandoned masonry have no exposed wood details. On a
// partial roof the only wood is the soffit directly under each tile bay.
import assert from 'node:assert/strict';
import { Vector2 } from 'three';
import { buildHouse, reseedTown } from '../src/town';
import { Builder, DETAIL } from '../src/builder';
import { wallPlan } from '../src/benevento/fabric';
import { traianaRooms } from '../src/benevento/remains';
import { Acc } from '../src/arch/kit';
import { curtainRepairs } from '../src/arch/patina';
import { collapse, fragment } from '../src/arch/remains';

const wood = (b:Builder) => b.parts.get('wood')?.reduce((n,g)=>n+g.attributes.position.count/3,0) ?? 0;
const walls=wallPlan().pieces;
let plugs=0;
for (const w of walls) {
  const b = new Builder();
  curtainRepairs(b,w.a,w.b,w.h,w.seed);
  plugs += wood(b);
  assert.equal(b.colliders.length,0);
}
console.log(walls.length,'curtain segments,',plugs,'wood triangles');
assert.equal(plugs,0);

const { shells, ruins }=traianaRooms();
for (const mid of [false,true]) {
  DETAIL.mid=mid;
  const house = new Builder();
  reseedTown(701);
  const c = [[0,0],[6,0],[5.7,4],[-.3,5]].map(([x,z])=>new Vector2(x,z));
  buildHouse(house,{c,h:5.5,form:'ruin'});
  assert.equal(wood(house),0);
  assert(house.colliders.length>=4);
  for (const w of ruins) {
    const b=new Builder(), a=new Acc();
    fragment(b,a,w);
    a.flush(b);
    assert.equal(wood(b),0);
    for (const geos of b.parts.values()) for (const g of geos) {
      assert(g.attributes.position.array.every(Number.isFinite));
    }
    assert.equal(b.colliders.length,w.open ? 2 : 1);
  }
  for (const q of shells) for(const roof of [0,q.roof]) {
    const b=new Builder(), a=new Acc();
    collapse(a,{...q,roof});
    a.flush(b);
    const roofFaces=b.parts.get('roof')?.[0]?.attributes.position.count ?? 0;
    assert.equal(!!roofFaces,!!roof);
    // Every timber triangle on a surviving roof is one tile's underside.
    const bays=mid ? 4 : Math.ceil(q.w/.62);
    const sides=Math.sin(12*q.x+4*q.z)>-.08 ? 2 : 1;
    assert.equal(wood(b), roof ? 2*bays*sides : 0);
  }
}
console.log(ruins.length,'ruined walls and',shells.length,'roof plans at both detail levels passed');
