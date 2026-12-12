// npx tsx tools/scan-ground.ts
// Walk every streamed ground mesh after deformation, including the border
// curtains that hide transitions between neighbouring resolutions.
import { Builder, DETAIL } from '../src/builder';
import { ground, makeChunks, type ChunkItems, chunkKey } from '../src/benevento/fabric';
import { initLayout } from '../src/world';
import type { BufferGeometry } from 'three';

const { lay, holes } = initLayout();
const chunks = makeChunks(lay, holes);
const all = [...chunks.values()].filter(it=>
  !process.argv.includes('--cuts') || it.mask || it.wells.length || it.holes.length);
const counts = { terrain:0, skirts:0, invalid:0, folded:0, degenerate:0, steep:0, skew:0, islands:0 };
const samples = new Map<string, number[]>();
function flag(k: keyof typeof counts, x: number, z: number) {
  counts[k]++;
  if (!samples.has(k)) samples.set(k,[]);
  const points = samples.get(k)!;
  if(points.length<16) points.push(+x.toFixed(3),+z.toFixed(3));
}
const xz = (x:number,z:number) => Math.round(x*512)*2**20+Math.round(z*512);
function sharedAcrossSeam(it:ChunkItems, keys:Set<number>) {
  for (let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++) {
    if(!di&&!dj)continue;
    const other=chunks.get(chunkKey(it.i+di,it.j+dj));
    if(!other)continue;
    const b=new Builder(); b.mode='render';
    ground(b,other);
    const positions=b.parts.get('ground')?.[0]?.attributes.position.array??[];
    for(let j=0;j<positions.length;j+=3)if(keys.has(xz(positions[j],positions[j+2])))return true;
  }
  return false;
}
function inspect(it:ChunkItems,g: BufferGeometry, skirt:boolean, mid:boolean, cuts:boolean) {
  const pos = g.attributes.position.array;
  const normal = g.attributes.normal.array;
  const uv = g.attributes.uv.array;
  const corners = new Map<number,number>();
  counts[skirt?'skirts':'terrain']+=pos.length/9;
  for(let i=0;i<pos.length;i+=9) {
    const x=pos[i], z=pos[i+2], y=pos[i+1];
    const u=pos[i+3]-x, v=pos[i+4]-y, w=pos[i+5]-z;
    const a=pos[i+6]-x, b=pos[i+7]-y, c=pos[i+8]-z;
    const nx=v*c-w*b, ny=w*a-u*c, nz=u*b-v*a;
    const n2=nx*nx+ny*ny+nz*nz;
    const k=i/3*2;
    if(!Number.isFinite(n2+normal[i]+normal[i+1]+normal[i+2]+normal[i+3]+normal[i+4]+normal[i+5]+normal[i+6]+normal[i+7]+normal[i+8]
      +uv[k]+uv[k+1]+uv[k+2]+uv[k+3]+uv[k+4]+uv[k+5])) flag('invalid',x,z);
    if(n2<1e-14) flag('degenerate',x,z);
    if(skirt) continue;
    if(ny<=0) flag('folded',x,z);
    if(ny*ny<n2*.16) flag('steep',x,z);
    if(ny<(mid?4:.4096)*.1) flag('skew',x,z);
    if(!cuts) continue;
    for(let j=i;j<i+9;j+=3){
      const key=xz(pos[j],pos[j+2]);
      corners.set(key,(corners.get(key)??0)+1);
    }
  }
  if(cuts && !skirt && it.holes.length) {
    // Clipping a quad can emit an odd number of triangles. For these few
    // patches measure connectivity directly, independent of vertex order.
    const byCorner = new Map<number,number[]>(), seen = new Set<number>();
    const key=(j:number)=>xz(pos[j],pos[j+2]);
    for(let j=0;j<pos.length;j+=3) {
      const k=key(j);
      if(!byCorner.has(k)) byCorner.set(k,[]);
      byCorner.get(k)!.push(j-j%9);
    }
    for(let i=0;i<pos.length;i+=9) {
      if(seen.has(i)) continue;
      const group=new Set([i]), keys=new Set<number>();
      for(const t of group) {
        seen.add(t);
        for(let j=t;j<t+9;j+=3) {
          const k=key(j);
          keys.add(k);
          for(const n of byCorner.get(k)!) group.add(n);
        }
      }
      if(group.size<=2 && !sharedAcrossSeam(it,keys))flag('islands',pos[i],pos[i+2]);
    }
    return;
  }
  if(cuts&&!skirt) for(let i=0;i<pos.length;i+=18) {
    // The two-triangle quad is an island if it shares no vertices with
    // the rest of the sheet. Border candidates can touch the next chunk.
    if([0,3,6,15].every(j=>corners.get(xz(pos[i+j],pos[i+j+2]))===(j===3||j===6?2:1))) {
      const keys=new Set([0,3,6,15].map(j=>xz(pos[i+j],pos[i+j+2])));
      if(!sharedAcrossSeam(it,keys))flag('islands',pos[i],pos[i+2]);
    }
  }
}

let n=0;
for(const it of all.sort((a,b)=>b.wells.length-a.wells.length || +!!b.mask- +!!a.mask)) {
  for(const mid of [false,true]){
    DETAIL.mid=mid;
    const b=new Builder();
    b.mode='render';
    ground(b,it);
    const [surface,skirt]=b.parts.get('ground')??[];
    if(surface) inspect(it,surface,false,mid,!!it.mask||!!it.holes.length||!!it.wells.length);
    if(skirt) inspect(it,skirt,true,mid,false);
  }
  if(++n%250===0 || n===all.length) console.log(n,'/',all.length,JSON.stringify(counts),Math.round(performance.now()/1000)+'s');
  if(n===250)console.log(Object.fromEntries(samples));
}
DETAIL.mid=false;
console.log(Object.fromEntries(samples));
if(counts.invalid || counts.degenerate || counts.folded || counts.islands) process.exitCode=1;
