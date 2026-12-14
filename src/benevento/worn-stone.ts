import { Acc, Frame, R } from '../arch/kit';
// A single block cannot carry a multi-stone paving pattern.
type FlagStone = 'limestone' | 'marble' | 'block' | 'rubble';

// A chipped margin sampled in metres along an existing paving grid.
// No layout RNG. Both the top and the return use the same corner.
export function wornEdge(t: number) {
  return .48*Math.sin(2.16*t) + .33*Math.sin(4.82*t+.63) + .19*Math.cos(8.3*t);
}

// A chipped flagstone. Carry the same broken outline around the shoulder
// and a smaller, irregular arris up to the upper bed.
export function flag(a: Acc, mat: FlagStone, face: Frame, x:number, z:number, w:number, d:number, y:number, thick:number) {
  const cuts = [[-1,-.68],[-.86,-1],[.12,-1],[.84,-1],[1,-.77],[1,.74],[.84,1],[-.18,1],[-.83,1],[-1,.76]];
  const top = face.p(x,y,z), core = face.p(x,y-thick*.46,z);
  const ring = cuts.map(([u,v])=>{
    const dx = u*w*.5+R(-.022,.022), dz=v*d*.5+R(-.018,.018);
    const chip=R(.012,.039);
    return [face.p(x+dx,y-thick,z+dz),face.p(x+dx,y-chip,z+dz),
      face.p(x+dx-chip*u,y,z+dz-chip*v)];
  });
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length];
    for (let k=0;k<2;k++) a.quad(mat,p[k],q[k],q[k+1],p[k+1],core);
    a.tri(mat,top,p[2],q[2],core);
  });
}
