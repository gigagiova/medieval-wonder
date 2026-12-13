// npx tsx tools/check-wall-walk.ts
import assert from 'node:assert/strict';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { buildChunk,wallPlan,makeChunks,CHUNK } from '../src/benevento/fabric';
import { SITES } from '../src/benevento/sites';
import { fastTerrain, setSite } from '../src/displace';
import { arcusTraiani, arcusSacramenti } from '../src/benevento/monuments';

const plan=wallPlan();
// Front and rear sweeps use the same bounded offsets across every
// chunk boundary, even if the two chunks select different detail.
let rounded=0;
for(let i=0;i<plan.pieces.length;i++){
  const w=plan.pieces[i],next=plan.pieces[(i+1)%plan.pieces.length];
  const line=w.walk!.curve;
  if(line){
    rounded++;
    assert(line.every(([x,z])=>Math.hypot(x,z)<=.29));
  }
  const end=line?.at(-1)??[0,0],start=next.walk!.curve?.[0]??[0,0];
  assert(Math.hypot(end[0]-start[0],end[1]-start[1])<.00001,'turn seam at '+w.b);
}
console.log(rounded,'sections with rounded turns');
const b=new Builder();
b.mode='collide';
buildChunk(b,{i:0,j:0,key:0,walls:plan.pieces,gates:plan.gates,towers:plan.towers,holes:[],plots:[],wells:[],lots:[],bridges:[]});
const flights=plan.pieces.flatMap(w=>w.walk?.flight?[w.walk.flight]:[]);
if(process.argv.includes('--city')) {
  // Include the traced buildings and nearby lots to catch a flight
  // emerging into a garden wall, a pig pen or the side of a house.
  const {initLayout,groundCollider}=await import('../src/world');
  const {lay,holes}=initLayout();
  const all=makeChunks(lay,holes);
  const near=new Map([...all].filter(([,c])=>plan.pieces.some(w=>
    Math.max(Math.abs((c.i+.5)*CHUNK-w.a[0]),Math.abs((c.j+.5)*CHUNK-w.a[1]))<38)));
  for(const c of near.values())buildChunk(b,{...c,walls:[],gates:[],towers:[]});
  groundCollider(b,near,holes);
  console.log('Loaded',near.size,'perimeter chunks');
} else for (const {toe} of flights) b.collideWorld(new T.BoxGeometry(5,.6,5).translate(toe[0],fastTerrain(...toe)-.3,toe[1]));
console.log(plan.pieces.length,plan.pieces.filter(p=>p.walk?.over).length,'bridges',flights.length,'stairs',plan.towers.length,'towers');
assert.equal(plan.pieces.filter(p=>p.walk?.over).length,8);
assert(flights.length>=10);
assert(plan.towers.every(t=>t.gallery));
for (const w of plan.pieces) if(w.walk?.over) {
  const {start,over}=w.walk;
  assert(Math.abs(start.level-over.from.level)<.001,
    'Gate crossing should be level at '+start.s);
}
setSite(SITES.arcusTraiani);arcusTraiani(b);
setSite(SITES.arcusSacramenti);arcusSacramenti(b);setSite(null);
const mesh=new T.Mesh(mergeGeometries(b.colliders,false)!);
const target={addEventListener() {}}, stub={...target,style:{},classList:{remove(){}}};
Object.assign(globalThis,{...target,location:{search:''},matchMedia:()=>({matches:false}),
  document:{...target,getElementById:()=>stub}});
if(!globalThis.navigator) Object.defineProperty(globalThis,'navigator',{value:{}});
const {Player}=await import('../src/player');
const player=new Player(mesh,new T.Vector3(),new T.PerspectiveCamera(),stub as unknown as HTMLElement);
function start(x:number,y:number,z:number){
  player.resetInput();player.pos.set(x,y+1.71,z);
  for(let i=0;i<32;i++)player.update(1/60);
}
const fmt=(p:T.Vector3)=>p.toArray().map(x=>+x.toFixed(2));
let failures=0;
function reach(x:number,y:number,z:number,label:string) {
  let n=0;
  for(;n<310;n++){
    const dx=x-player.pos.x,dz=z-player.pos.z;
    if(Math.hypot(dx,dz)<.13)break;
    player.yaw=Math.atan2(-dx,-dz);player.keys.add('KeyW');player.update(1/30);
  }
  player.keys.clear();
  if(n===310||Math.abs(player.pos.y-y-1.65)>.32 || !player.onGround){
    failures++;
    console.log(label,n,fmt(player.pos),'goal',fmt(new T.Vector3(x,y+1.65,z)),player.onGround);
    start(x,y,z);
  }
}
for(const t of plan.towers) {
  const p=t.gallery!, q=p.path[20], x=t.x+2.4*t.ox, z=t.z+2.4*t.oz;
  start(q[0],p.level,q[1]);
  reach(x,p.level,z,'into tower '+t.id);
  reach(q[0],p.level,q[1],'out of tower '+t.id);
}
for(const w of plan.pieces)if(w.walk?.flight){
  const {flight:{toe:[x,z],head:[u,v],inward:[a,c],high,low}}=w.walk;
  if(process.argv.includes('--city')) {
    const X=x+(x-u)*.135,Z=z+(z-v)*.135;
    start(X,fastTerrain(X,Z)+.16,Z);
    reach(x,low+.16,z,'street approach '+w.walk.start.s);
  }else start(x,low+.16,z);
  for(const [X,Y,Z] of [[u,high,v],[u-2.12*a,high,v-2.12*c],[u,high,v],[x,low+.16,z]]) reach(X,Y,Z,'stair '+w.walk.start.s);
}
const [x,z]=plan.pieces[0].a;
start(x,plan.pieces[0].walk!.start.level,z);
for(const w of plan.pieces) {
  const y=w.walk!.end.level;
  reach(w.b[0],y,w.b[1],'wall '+w.walk!.end.s.toFixed(1));
}
assert.equal(failures,0);
console.log('Passed',plan.perim,'m');
