// Subtract convex floor plans from the final, displaced triangle soup.
// Sutherland–Hodgman (1974), keeping the rejected fragment at each side.
// Once a fragment is outside one edge it cannot be inside the cut. This
// also works on the vertical seams between two terrain resolutions.
import * as T from 'three';
import type { Builder } from '../builder';
import data from './ground-repairs.json';

// tools/ground-overlaps.ts --fix writes only the little intersections left
// after building the continuous paving. Never cut by XZ alone: another
// storey, or a changed mesh in a later revision, may occupy the same spot.
type Cut = { pts: number[][]; face?: number[]; keepFirst?: boolean };
export type Repair = Cut & { face: number[] };
export type Repairs = Record<string, Record<string, Repair[]>>;
export function repairGround(b: Builder, scope: string, repairs: Repairs = data) {
  const group = repairs[scope];
  if (!group) return;
  for (const [mat, geos] of b.parts) {
    const cuts = group[mat];
    if (!cuts) continue;
    // For an exact duplicate, keep one copy even when the copies are
    // spread over different geometries in the same material batch.
    const seen = new Set<Cut>();
    for (const g of geos) cutGround(g, cuts, seen);
  }
}

type Vertex = number[];
// A later cut can stop in the middle of an earlier fragment's edge.
// Split that edge at the same vertex before converting to float32. This
// keeps both sides of each T-junction coincident, even far from the origin.
function joinFragments(pieces: Vertex[][]) {
  if (pieces.length < 2) return pieces;
  const triangles: Vertex[][] = [];
  for (const poly of pieces) for (let j=2;j<poly.length;j++)
    triangles.push([poly[0],poly[j-1],poly[j]]);
  for (const p of new Set(pieces.flat())) {
    for (let i=triangles.length-1;i>=0;i--) {
      const tri=triangles[i];
      if (tri.includes(p)) continue;
      for (let j=0;j<3;j++) {
        const a=tri[j], b=tri[(j+1)%3], c=tri[(j+2)%3];
        const x=p[0]-a[0], z=p[2]-a[2], u=p[0]-b[0], v=p[2]-b[2];
        if (x*u+z*v>=-1e-10 || Math.abs(x*v-z*u)>1e-10) continue;
        triangles[i]=[a,p,c];
        triangles.push([p,b,c]);
        break;
      }
    }
  }
  return triangles;
}

export function cutGround(g: T.BufferGeometry, holes: Cut[], seen?: Set<Cut>) {
  if (!holes.length) return;
  const attrs = Object.entries(g.attributes).sort(([a],[b])=>Number(b==='position')-Number(a==='position'));
  const pos = g.attributes.position.array;
  const cuts = holes.map(hole => {
    const {pts,face}=hole;
    const xs = pts.map(p=>p[0]), zs = pts.map(p=>p[1]);
    const sign = Math.sign(pts.reduce((sum,[x,z],i)=>{
      const [u,v]=pts[(i+1)%pts.length];
      return sum+x*v-z*u;
    },0));
    const edges = pts.map(([x,z],i)=>{
      const [u,v]=pts[(i+1)%pts.length];
      return (p:Vertex)=>sign*((u-x)*(p[2]-z)-(v-z)*(p[0]-x));
    });
    return {hole,face,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),edges};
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
      if (cut.face && !cut.face.every((value,k)=>value===pos[i+k])) continue;
      if (cut.hole.keepFirst && seen && !seen.has(cut.hole)) {seen.add(cut.hole);continue;}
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
    // At a clipped grid diagonal a new vertex may meet an uncut edge
    // of the adjacent triangle. Rounding x and z separately can move it
    // across that edge. On the metre grids x+z is an exact integer along
    // the diagonal. Round the coarser coordinate first and recover its mate.
    if (!holes[0].face) {
      for (let j=0; j<3; j++) {
        const a=i+3*j, b=i+3*((j+1)%3), sum=pos[a]+pos[a+2];
        if (Math.abs(pos[a]-pos[b])<2 || !Number.isInteger(sum) || sum!==pos[b]+pos[b+2]) continue;
        pieces=joinFragments(pieces);
        for (const poly of pieces) for (const p of poly) {
          if (Math.abs(p[0]+p[2]-sum)>1e-9) continue;
          if (Math.abs(p[0])>=Math.abs(p[2])) p[2]=sum-Math.fround(p[0]);
          else p[0]=sum-Math.fround(p[2]);
        }
      }
    }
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
