// node --import tsx tools/check-paving.ts [--town]
// Compare horizontal masonry faces across materials in the rendered meshes.
// Shared edges have zero area. No change to geometry or cost in the game.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Scene, Vector2 } from 'three';
import { Builder, DETAIL } from '../src/builder';
import { initLayout, buildLandmarks } from '../src/world';
import { buildChunk, makeChunks } from '../src/benevento/fabric';
import { setTessScale } from '../src/displace';

type Face = { mat:string, y:number, x0:number, z0:number, x1:number, z1:number, pts:Vector2[] };
const cross=(a:Vector2,b:Vector2,p:Vector2)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function intersect(a:Face,b:Face) {
  // Clip in plan. An upward triangle is clockwise in XZ.
  let polygon=a.pts;
  for(let i=0;i<3 && polygon.length;i++){
    const u=b.pts[i], v=b.pts[(i+1)%3], out:Vector2[]=[];
    let prev=polygon[polygon.length-1], h=cross(u,v,prev);
    for(const p of polygon){
      const k=cross(u,v,p);
      if((k<=0)!==(h<=0)) out.push(prev.clone().lerp(p,h/(h-k)));
      if(k<=0) out.push(p);
      prev=p; h=k;
    }
    polygon=out;
  }
  let area=0;
  for(let i=2;i<polygon.length;i++) area-=cross(polygon[0],polygon[i-1],polygon[i])*.5;
  return area;
}

const masonry=new Set(['slab','stone','block','brick','limestone','granite','marble','rubble','bigstone','clay','reticulate','packedEarth']);
const hits=new Map<string,{area:number,largest:number,example:string}>();
// Use world coordinates across the whole pass, including chunk boundaries.
const bins=new Map<number,Face[]>();
let total=0, groups=0, chunks=0;
function scan(b:Builder,label:string){
  if(b.parts.size) groups++;
  for(const [mat,geos] of b.parts){
    if(!masonry.has(mat)) continue;
    for(const g of geos){
      assert(!g.index);
      const p=g.attributes.position.array;
      for(let i=0;i<p.length;i+=9){
        const y=p[i+1];
        if(Math.abs(p[i+4]-y)>.0001 || Math.abs(p[i+7]-y)>.0001) continue;
        const x=p[i],z=p[i+2],u=p[i+3],v=p[i+5],r=p[i+6],s=p[i+8];
        if((u-x)*(s-z)-(v-z)*(r-x)>=-.00002) continue;
        const a:Face={mat,y,x0:Math.min(x,u,r),z0:Math.min(z,v,s),x1:Math.max(x,u,r),z1:Math.max(z,v,s),
          pts:[new Vector2(x,z),new Vector2(u,v),new Vector2(r,s)]};
        total++;
        for(let j=Math.floor(a.x0/2);j<=Math.floor(a.x1/2);j++)
          for(let k=Math.floor(a.z0/2);k<=Math.floor(a.z1/2);k++){
            const key=j*65536+k;
            const bin=bins.get(key)??[];
            for(const other of bin){
              if(Math.abs(a.y-other.y)>.0001 || a.x1<=other.x0 || other.x1<=a.x0 ||
                a.z1<=other.z0 || other.z1<=a.z0) continue;
              // Count only the first common bin.
              const X=Math.max(a.x0,other.x0), Z=Math.max(a.z0,other.z0);
              if(j!==Math.floor(X/2)||k!==Math.floor(Z/2))continue;
              const area=intersect(a,other);
              if(area<.00001)continue;
              const pair=[a.mat,other.mat].sort().join('/');
              const id=label+' '+pair;
              const hit=hits.get(id)??{area:0,largest:0,example:''};
              hit.area+=area;
              if(area>hit.largest){
                hit.largest=area;
                hit.example=[X,y,Z].map(n=>n.toFixed(3)).join(',');
              }
              hits.set(id,hit);
            }
            bin.push(a);
            bins.set(key,bin);
          }
      }
    }
  }

  b.parts.clear();
}
const {lay,holes}=initLayout();
const builder=new Builder();
builder.mode='render';
setTessScale(1);
let label='start';
await buildLandmarks(new Scene(),builder,async next=>{
  scan(builder,label);
  label=next;
},{reliefs:false});
scan(builder,label);
if(process.argv.includes('--town')){
  DETAIL.mid=false;
  setTessScale(1.9);
  for(const it of makeChunks(lay,holes).values()){
    if(!(it.lots.length+it.bridges.length+it.plots.length+it.wells.length+it.walls.length+it.towers.length+it.gates.length))continue;
    const b=new Builder();
    b.mode='render';
    buildChunk(b,it);
    chunks++;
    scan(b,'chunk '+it.i+','+it.j);
  }
}
console.log({total,groups,chunks,pairs:hits.size});
for(const [id,h] of [...hits].sort((a,b)=>b[1].area-a[1].area).slice(0,80))
  console.log(id,h.area.toFixed(5),'m² near',h.example);

// Report tiny edge contacts too, but tolerate sub-centimetre slivers at
// long joins in float32 world coordinates. Both reported stair incidents
// cover over 0.2 m². Fail well below the area of a single tread.
assert(total>0 && groups>=24,'landmarks missing from paving scan');
for(const [id,h] of hits) assert(h.area<.005,id+' overlaps near '+h.example);
