// Refinement of the original thin-plate spline. The compact displacement
// field is in centimetres, sampled every 10 m. Apply it ONLY to features
// traced from the paper plan, never the elevation grid or surveyed sites.
import grid from './plan-offsets.json';
type Point = [number,number];
const offset:Record<number,number[]> = grid;
export function planPoint([x,z]:Point):Point {
  const u=(x+550)/10, v=(z+420)/10;
  if(u<0 || u>=126 || v<0 || v>=69) return [x,z];
  const i=Math.floor(u), j=Math.floor(v), a=u-i, b=v-j;
  const k=j*127+i;
  let dx=0,dz=0;
  for(let n=0;n<4;n++){
    const q=offset[k+(n&1)+(n>>1)*127];
    if(!q) continue;
    const w=(n&1?a:1-a)*(n&2?b:1-b);
    dx+=w*q[0];dz+=w*q[1];
  }
  return [x+dx*.01,z+dz*.01];
}
