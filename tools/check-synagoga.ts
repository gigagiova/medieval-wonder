// node --import tsx tools/check-synagoga.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, DETAIL } from '../src/builder';
import { layoutTown } from '../src/benevento/layout';
import { interiorAnchors, interiorCollider, interiorFrame } from '../src/benevento/interiors';
import { buildSynagogue } from '../src/benevento/synagogue';
import { LORE } from '../src/benevento/lore';
import { fastTerrain } from '../src/displace';
import { castSpeaker, questions, replyRole } from '../src/npc/tales';
import { PEOPLE_LINES } from '../src/npc/lines-people';
import { voiceKey } from '../src/story/voice-key';
import bank from '../src/story/voice-index.json';
import it from '../src/story/town-it.json';
import { bake, CHUNK, type LotData } from '../src/benevento/fabric';

import { getTeleports, setLayoutForTools, groundCollider } from '../src/world';
import { approach, meeting } from '../src/story/marks';
import { walks, neighbours } from '../src/story/walks';
import { baseHeight, distPolyline, inPoly, type P2 } from '../src/benevento/geo';
import { PLANNED, plotSolids } from '../src/benevento/plotfill';

const town = layoutTown();
setLayoutForTools(town);
const l = town.lots.find(l => l.explore?.id === 'synagoga')!;
const data: LotData = { c:l.c.map(p=>[p.x,p.y]), front:{
  a:l.front!.a.toArray(), b:l.front!.b.toArray(), out:l.front!.out.toArray()
}, h:l.h,street:l.street??2,seed:1000+l.id*7919,explore:l.explore };
const f=interiorFrame(data);
const plan=interiorAnchors(data).prayerRoom!;
assert(f.inn.x>0 && f.inn.y>0, 'The cupboard must still face the Jerusalem end');
const b=new Builder();
b.mode='collide';
interiorCollider(b,data);
const collider=b.build(new T.Scene()).collider;
const eye=(u:number,w:number,h:number)=>{
  const [x,z]=plan.at(u,w);
  return new T.Vector3(x,(w<0?fastTerrain(x,z):plan.datum)+h,z);
};
for(const offset of [-.27,0,.27]) for(const h of [.25,.85,1.53]) {
  const origin=eye(f.door+offset,-1.6,h);
  const end=eye(f.door+offset,plan.desk-.48,h);
  assert.equal(new T.Raycaster(origin,end.clone().sub(origin).normalize(),0,end.distanceTo(origin))
    .intersectObject(collider).length,0,'Clear approach to the reading desk');
}
for(const find of plan.finds) {
  const target=eye(find.u,find.w,find.y);
  const stance=eye(find.u+Math.sign(plan.mid-find.u)*.96,find.w,1.58);
  assert(stance.distanceTo(target)<LORE[find.id].range!);
}
// Check both the interpolated terrain and the coarser walking mesh beneath the paving.
const [x,z]=plan.at(plan.mid,f.D/2);
assert(Math.hypot(x-378.5,z+62.3)<10);
const ground=new Builder();
ground.mode='collide';
const chunks: Parameters<typeof groundCollider>[1] = new Map();
for(const j of [-3,-2]) chunks.set(j,{i:11,j,holes:[]} as import('../src/benevento/fabric').ChunkItems);
groundCollider(ground,chunks,[]);
const surface=ground.build(new T.Scene()).collider;
const down=new T.Vector3(0,-1,0), datum=plan.datum;
assert(datum+.052-fastTerrain(...plan.at(f.door,0))<.245,'Passable threshold');
let samples=0;
for(let u=f.T+.03;u<f.L-f.T;u+=.08) for(let w=f.T+.03;w<f.D-f.T;w+=.08){
  const from=eye(u,w,.16);
  assert.equal(fastTerrain(from.x,from.z),baseHeight(from.x,from.z),'Survey ground');
  const ray=new T.Raycaster(from,down,0,1);
  assert(ray.intersectObject(surface)[0].point.y < datum+.037,'Ground stays under the mortar bed');
  // Near the wall, the ray can graze the side of an irregular block.
  const floors=ray.intersectObject(collider).filter(hit=>hit.face!.normal.y>.95);
  assert.equal(floors.length,1);
  assert(Math.abs(floors[0].point.y-datum-.052)<.001,'Level paving');
  samples++;
}
console.log(samples,'level floor samples');
const solids:P2[][]=town.lots.map(l=>l.c.map(p=>[p.x,p.y]));
for(const plot of town.plots) if(PLANNED.has(plot.kind))solids.push(...plotSolids(plot));
const local=solids.filter(poly=>poly.some(([a,b])=>Math.hypot(a-x,b-z)<55));
function clear(p:{x:number;z:number}){
  for(const poly of local)assert(!inPoly(p.x,p.z,poly) && distPolyline(p.x,p.z,poly,true)>.45,'Wedding route blocked');
}
const mark=meeting(getTeleports().find(p=>p.name==='Synagoga')!,'sara');
clear(mark); clear(approach(mark)); clear(neighbours.sara[0]);
for(const route of Object.values(walks('sara',mark)))
  for(let m=0;m<route.length;m+=.2)clear(route.at(m));
const visual=new Builder();
buildSynagogue(visual,f);
assert.equal(visual.absY,null);
assert(visual.lamps.length>=3);
const cell={i:Math.floor(x/CHUNK),j:Math.floor(z/CHUNK)};
const parts=bake(visual,cell);
const paint=parts.find(p=>p.m==='synagoguePaint');
assert(paint?.uv && new Set(paint.uv).size>40, 'Painted plaster and scroll UVs survive streaming');
const distant=new Builder();
DETAIL.mid=true;
try { buildSynagogue(distant,f); } finally { DETAIL.mid=false; }
const simple=bake(distant,cell);
const triangles=(pieces:typeof parts)=>pieces.reduce((sum,p)=>sum+p.pos.length/9,0);
console.log('Room detail triangles',triangles(parts),'near,',triangles(simple),'at street distance');
assert(triangles(parts)<35000);
assert(triangles(simple)>0 && triangles(simple)<=48);
assert(!simple.some(p=>p.m==='synagoguePaint'));
const rabbi={};
castSpeaker(rabbi,'iudaeus','rabbi.0');
const topics=questions(rabbi);
assert.equal(topics.length,2);
const memory=questions(rabbi,topics[0])[0];
assert.match(memory.en,/grandmother/);
for(const q of [...topics,memory]) assert(it[q.ask as keyof typeof it]);
const clips: Record<string,string>=bank.clips;
for(const line of [PEOPLE_LINES.iudaeus[0],...topics,memory]) {
  const key=(text:string)=>clips[voiceKey(replyRole.get(rabbi)!,text,line.la)];
  assert(key(line.en));
  assert.equal(key(line.en),key(it[line.en as keyof typeof it]));
}
console.log('Clear doorway, two reachable finds and four bilingual voice bindings checked.');
