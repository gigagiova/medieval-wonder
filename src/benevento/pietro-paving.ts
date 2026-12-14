import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Builder } from '../builder';

// Fit the paving to the actual outline of each column at floor level. The
// narrow mortar bed is part of the floor, with no decals or duplicate faces.
export function pietroPaving(b: Builder, feet: Vector3[][]) {
  const perimeter=[new Vector2(-12,-5.05),new Vector2(10,-5.05),new Vector2(10,5.05),new Vector2(-12,5.05)];
  const pos: number[]=[], uv: number[]=[], index: number[]=[];
  function vertex(p: Vector2, y: number, distance: number) {
    pos.push(p.x,y,p.y);
    uv.push(distance,1);
  }
  for (const p of perimeter) vertex(p,.08,.31);
  const borders=feet.map(loop=>{
    const centre=new Vector3();
    loop.forEach(p=>centre.add(p));
    centre.divideScalar(loop.length);
    return loop.map((p,j)=>{
      const a=j*2*Math.PI/loop.length;
      const out=new Vector2(p.x-centre.x,p.z-centre.z).normalize();
      return {p:new Vector2(p.x,p.z),out,grit:.5+.25*Math.sin(7*a+centre.x)+.14*Math.cos(4*a+centre.z)+.11*Math.sin(13*a-centre.x)};
    });
  });
  const holes=borders.map(loop=>loop.map(({p,out})=>p.clone().addScaledVector(out,.31)));
  // Earcut returns a positive signed area in XY. In the XZ plane reverse
  // its winding for the upper surface. Include the outside loop only once.
  const faces=ShapeUtils.triangulateShape(perimeter,holes);
  for (const loop of holes) for(const p of loop) vertex(p,.08,.31);
  for (const [i,j,k] of faces) index.push(i,k,j);
  let start=perimeter.length;
  for (const loop of borders) {
    let previous=start;
    for (const d of [.123,.044,.012,-.032]) {
      const first=pos.length/3;
      loop.forEach(({p,out,grit},i)=>{
        const dist=d===.044 ? .024+.044*grit : d;
        const y=d>.044 ? .08 : d===.044 ? .079+.004*grit : d>0 ? .079+.014*grit : .098+.031*grit;
        vertex(p.clone().addScaledVector(out,dist),y,dist);
        const j=(i+1)%loop.length;
        index.push(previous+i,first+i,first+j, previous+i,first+j,previous+j);
      });
      previous=first;
    }
    start+=loop.length;
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g,'beddedBasalt',undefined,false,true,true);
}
