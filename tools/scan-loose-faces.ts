// npx tsx tools/scan-loose-faces.ts
// Isolate the plot foliage at near detail and test each blade's lower
// edge against the real displaced terrain, including adjacent chunks.
// Mid detail omits these blades altogether.
import { Builder } from '../src/builder';
import { initLayout } from '../src/world';
import { makeChunks, ground, CHUNK, chunkKey } from '../src/benevento/fabric';
import { buildPlan } from '../src/benevento/plotbuild';
import { planPlot, PLANNED } from '../src/benevento/plotfill';
const {lay,holes}=initLayout();
const chunks=makeChunks(lay,holes);
const roots:{x:number,y:number,z:number}[]=[];
let plots=0, faces=0;
for(const it of chunks.values())for(const p of it.plots) {
  if(!PLANNED.has(p.kind))continue;
  const plan=planPlot(p);
  if(!plan.tufts.length && !plan.vines.length)continue;
  const b=new Builder(); b.mode='render';
  buildPlan(b,{...plan,huts:[],beds:[],ruins:[],shells:[],middens:[],carts:[],woodpiles:[],spoil:[],graves:[],pens:[],floor:undefined,kiln:undefined},p.seed);
  plots++;
  const foliage=b.parts.get('leaf')??[];
  if(plan.tufts.length && !foliage.length)throw new Error('Missing foliage in plot '+p.seed);
  for(const g of foliage){
    const a=g.attributes.position.array;
    // Builder mirrors the front faces to keep the blades two-sided.
    faces+=a.length/18;
    if(a.length!==plan.tufts.length*36)
      throw new Error('Unexpected detached cards in plot '+p.seed);
    for(let i=0;i<a.length/2;i+=27) {
      // A grass blade is now a strip of three triangles. Reject a
      // disconnected bend even when its lower edge meets the floor.
      for(const [j,k] of [[6,9],[3,12],[9,18],[15,21]]) {
        for(let d=0;d<3;d++)if(a[i+j+d]!==a[i+k+d])throw new Error('detached blade tip');
      }
      roots.push({x:(a[i]+a[i+3])*.5,y:(a[i+1]+a[i+4])*.5,z:(a[i+2]+a[i+5])*.5});
    }
  }
}
console.log({plots,rootEdges:roots.length,faces});
const shelves=new Map<number,typeof roots>();
for(const root of roots) {
  const key=chunkKey(Math.floor(root.x/CHUNK),Math.floor(root.z/CHUNK));
  if(!shelves.has(key))shelves.set(key,[]);
  shelves.get(key)!.push(root);
}
const cache=new Map<number,ArrayLike<number>>();
function sample(x:number,z:number) {
  const ci=Math.floor(x/CHUNK), cj=Math.floor(z/CHUNK);
  const ix=(x-ci*CHUNK)/CHUNK, iz=(z-cj*CHUNK)/CHUNK;
  for(const dx of ix<.02?[0,-1]:ix>.98?[0,1]:[0])for(const dz of iz<.02?[0,-1]:iz>.98?[0,1]:[0]){
    const key=chunkKey(ci+dx,cj+dz), it=chunks.get(key);
    if(!it)continue;
    if(!cache.has(key)){
      const b=new Builder();b.mode='render';
      ground(b,it);
      cache.set(key,b.parts.get('ground')?.[0].attributes.position.array??[]);
    }
    const a=cache.get(key)!;
    for(let i=0;i<a.length;i+=9) {
      const sx=x-a[i],sz=z-a[i+2];
      if(Math.abs(sx)>1.5||Math.abs(sz)>1.5) continue;
      const ux=a[i+3]-a[i],uz=a[i+5]-a[i+2],vx=a[i+6]-a[i],vz=a[i+8]-a[i+2];
      const det=ux*vz-uz*vx, u=(sx*vz-sz*vx)/det,v=(sz*ux-sx*uz)/det;
      if(u>=0&&v>=0&&u+v<=1)return a[i+1]*(1-u-v)+a[i+4]*u+a[i+7]*v;
    }
  }
  return null;
}
let misses=0,above=0,high=0,max=0;
for(const list of shelves.values())for(const p of list){
  const h=sample(p.x,p.z);
  if(h===null){if(++misses<=4)console.error("Missing ground",p);continue;}
  const gap=p.y-h;
  if(gap>.002 && ++above<=4)console.error("Floating blade",p,gap);
  if(gap>.06)high++;
  max=Math.max(gap,max);
}
console.log({chunks:cache.size,misses,above,high,max});

if(misses||above) process.exitCode=1;
