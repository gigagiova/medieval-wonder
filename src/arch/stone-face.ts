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
  const top=.037+.011*noise(20), centre=point(.49,.53,top+.005);
  const bed=point(.5,.5,-1), corners=[p,q,r,s];
  const bevel=corners.map((c,i)=>{
    const w=Math.max(.16,c.distanceTo(corners[(i+1)%4]));
    const h=Math.max(.16,c.distanceTo(corners[(i+3)%4]));
    const cut=(.029+.012*noise(i)+(noise(i+9)>.81?.04:0))/w;
    const lip=(.025+.009*noise(i+8))/h;
    return c.clone().lerp(corners[(i+1)%4],Math.min(.2,cut))
      .lerp(corners[(i+3)%4],Math.min(.14,lip)).addScaledVector(out,(top+.004*noise(i+16))*strength);
  });
  for(let i=0;i<4;i++){
    const j=(i+1)%4, split=splits?.[i];
    const A=corners[i], B=corners[j], C=bevel[j], D=bevel[i];
    if(DETAIL.mid && !split){
      a.quad('marble',A,B,C,D,bed);
      a.tri('marble',D,C,centre,bed);
      continue;
    }
    const edge=split??A.clone().lerp(B,.5);
    const shoulder=edge.clone().lerp(centre,.046+.018*noise(i+42))
      .addScaledVector(out,(top-.005)*strength);
    a.quad('marble',A,edge,shoulder,D,bed);
    a.quad('marble',edge,B,C,shoulder,bed);
    a.tri('marble',D,shoulder,centre,bed);
    a.tri('marble',shoulder,C,centre,bed);
  }
}
