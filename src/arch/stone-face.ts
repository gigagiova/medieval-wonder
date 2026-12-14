import type { Vector3 } from 'three';
import { DETAIL } from '../builder';
import type { Acc } from './kit';

// One large limestone ashlar. The outer points are shared with the
// adjoining courses, including the T joints of the offset course. Only
// the arris wears away. The broad bearing faces stay almost planar.
export function stoneFace(a:Acc, p:Vector3, q:Vector3, r:Vector3, s:Vector3,
  out:Vector3, seed:number, strength=1, splits?: (Vector3|undefined)[]) {
  const noise=(i:number)=>{
    const k=Math.sin(seed*33.518+i*14.876)*43758.5453;
    return (k-Math.floor(k))*2-1;
  };
  const point=(u:number,v:number,h:number)=>p.clone().lerp(q,u)
    .lerp(s.clone().lerp(r,u),v).addScaledVector(out,h*strength);
  const top=.036+.008*noise(20), centre=point(.49+.04*noise(21),.53+.04*noise(22),top+.006);
  // Follow the winding of the host wall even on tight corners, where a
  // reference point behind the block can lie outside the bevel.
  const corners=[p,q,r,s];
  const bevel=corners.map((c,i)=>{
    const w=Math.max(.16,c.distanceTo(corners[(i+1)%4]));
    const h=Math.max(.16,c.distanceTo(corners[(i+3)%4]));
    // The arris recedes further at a worn corner than on the straight
    // run. Keep most slopes below the crease threshold used by Acc.
    const wear=.047+.009*noise(i)+(noise(i+9)>.81?.035:0);
    const cut=wear/w;
    const lip=(.73*wear+.009+.007*noise(i+8))/h;
    return c.clone().lerp(corners[(i+1)%4],Math.min(.2,cut))
      .lerp(corners[(i+3)%4],Math.min(.14,lip)).addScaledVector(out,(top+.004*noise(i+16))*strength);
  });
  for(let i=0;i<4;i++){
    const j=(i+1)%4, split=splits?.[i];
    const A=corners[i], B=corners[j], C=bevel[j], D=bevel[i];
    if(DETAIL.mid && !split){
      a.quad('limestone',A,B,C,D);
      a.tri('limestone',D,C,centre);
      continue;
    }
    const edge=split??A.clone().lerp(B,.5);
    const inset=(.034+.006*noise(i+42))/Math.max(.19,edge.distanceTo(centre));
    const shoulder=edge.clone().lerp(centre,inset)
      .addScaledVector(out,(top-.005)*strength);
    a.quad('limestone',A,edge,shoulder,D);
    a.quad('limestone',edge,B,C,shoulder);
    a.tri('limestone',D,shoulder,centre);
    a.tri('limestone',shoulder,C,centre);
  }
}
