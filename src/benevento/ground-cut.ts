// Subtract convex floor plans from the final, displaced triangle soup.
// Sutherland–Hodgman (1974), keeping the rejected fragment at each side.
// Once a fragment is outside one edge it cannot be inside the cut. This
// also works on the vertical seams between two terrain resolutions.
import * as T from 'three';
import type { Hole } from './fabric';

type Vertex = number[];
export function cutGround(g: T.BufferGeometry, holes: Hole[]) {
  if (!holes.length) return;
  const attrs = Object.entries(g.attributes).sort(([a],[b])=>Number(b==='position')-Number(a==='position'));
  const pos = g.attributes.position.array;
  const cuts = holes.map(({pts}) => {
    const xs = pts.map(p=>p[0]), zs = pts.map(p=>p[1]);
    const sign = Math.sign(pts.reduce((sum,[x,z],i)=>{
      const [u,v]=pts[(i+1)%pts.length];
      return sum+x*v-z*u;
    },0));
    const edges = pts.map(([x,z],i)=>{
      const [u,v]=pts[(i+1)%pts.length];
      return (p:Vertex)=>sign*((u-x)*(p[2]-z)-(v-z)*(p[0]-x));
    });
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),edges};
  });
  const out = attrs.map(()=>[] as number[]);
  function vertex(i:number) {
    const p:number[]=[];
    for (const [,a] of attrs) for (let k=0;k<a.itemSize;k++) p.push(a.array[i*a.itemSize+k]);
    return p;
  }
  function emit(p:Vertex) {
    let j=0;
    for(let i=0;i<attrs.length;i++) for(let k=0;k<attrs[i][1].itemSize;k++) out[i].push(p[j++]);
  }
  // Avoid copying untouched geometry a vertex at a time.
  let start=0;
  function copy(stop:number) {
    for(let i=0;i<attrs.length;i++){
      const a=attrs[i][1];
      for(let k=start*a.itemSize;k<stop*a.itemSize;k++) out[i].push(a.array[k]);
    }
  }
  for(let i=0;i<pos.length;i+=9) {
    let pieces:Vertex[][]|undefined;
    for(const cut of cuts) {
      if(Math.max(pos[i],pos[i+3],pos[i+6])<=cut.x0 || Math.min(pos[i],pos[i+3],pos[i+6])>=cut.x1 ||
         Math.max(pos[i+2],pos[i+5],pos[i+8])<=cut.z0 || Math.min(pos[i+2],pos[i+5],pos[i+8])>=cut.z1) continue;
      pieces ??= [[vertex(i/3),vertex(i/3+1),vertex(i/3+2)]];
      const keep:Vertex[][]=[];
      for(let poly of pieces) {
        if(cut.edges.some(d=>poly.every(p=>d(p)<=0))) {keep.push(poly);continue;}
        for(const distance of cut.edges) {
          const inside:Vertex[]=[], outside:Vertex[]=[];
          for(let j=0;j<poly.length;j++){
            const a=poly[j],b=poly[(j+1)%poly.length],da=distance(a),db=distance(b);
            if(da>=0) inside.push(a);
            if(da<=0) outside.push(a);
            if(da*db<0) {
              const p=a.map((x,k)=>x+(b[k]-x)*(da/(da-db)));
              inside.push(p); outside.push(p);
            }
          }
          if(outside.length>=3) keep.push(outside);
          if(inside.length<3) break;
          poly=inside;
        }
      }
      pieces=keep;
    }
    if(!pieces) continue;
    copy(i/3);
    start=i/3+3;
    for(const poly of pieces) for(let j=2;j<poly.length;j++){
      const a=poly[0],b=poly[j-1],c=poly[j];
      // Rounding an intersection back to GPU precision can collapse
      // a triangle at a corner. Check in 3D to retain vertical skirts.
      const x=Math.fround(b[0])-Math.fround(a[0]), y=Math.fround(b[1])-Math.fround(a[1]), z=Math.fround(b[2])-Math.fround(a[2]);
      const u=Math.fround(c[0])-Math.fround(a[0]), v=Math.fround(c[1])-Math.fround(a[1]), w=Math.fround(c[2])-Math.fround(a[2]);
      if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<1e-16) continue;
      emit(a);emit(b);emit(c);
    }
  }
  if(!start) return;
  copy(pos.length/3);
  for(let i=0;i<attrs.length;i++) g.setAttribute(attrs[i][0],new T.Float32BufferAttribute(out[i],attrs[i][1].itemSize));
  g.boundingBox=g.boundingSphere=null;
}
