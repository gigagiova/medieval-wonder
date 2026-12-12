// npx tsx tools/check-occlusion.ts
// Exercise the same startup pass as main.ts. The plan can yield triangular
// lots at corners and longer perimeters along the registered curtain.
import assert from 'node:assert/strict';
import {initLayout, getMapData} from '../src/world';
import {makeChunks} from '../src/benevento/fabric';
import {indexLotsFrom,chunkPrisms} from '../src/occlusion';

const {lay,holes}=initLayout();
const chunks=[...makeChunks(lay,holes).values()];
const lots=chunks.flatMap(it=>it.lots);
const counts:Record<number,number>={};
for(const lot of lots){
  const n=lot.c.length;
  assert(n>=3);
  counts[n]=(counts[n]??0)+1;
}
const houses=getMapData().houses;
assert(houses.every(h=>h.length>=3 && h.every(p=>p.every(Number.isFinite))));
indexLotsFrom(lots);
let prisms=0;
for(const chunk of chunks){
  const data=chunkPrisms(chunk);
  assert(data.every(Number.isFinite));
  assert.equal(data.length%10,0);
  prisms+=data.length/10;
}
assert(prisms>0);
console.log({counts,prisms,footprints:houses.length});
