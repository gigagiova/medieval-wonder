import { MathUtils, Vector3 } from 'three';
import { Acc, Frame } from '../arch/kit';
import type { Builder } from '../builder';
import { flag, wornEdge } from './worn-stone';

const { smoothstep } = MathUtils;

// The porch and nave share one bed. Roll the exposed perimeter down
// into the soil, keeping the bearing surface under each shaft intact.
export function marcianoPaving(b:Builder) {
  const a = new Acc();
  const xs = Array.from({length:33},(_,i)=> (i-16)*.195);
  const zs = [-4.32,-4,-3.4,-2.8,-2.2,-1.6,-1,-.4,.2,.8,1.4,2,2.6,3.2,
    3.65,3.9,4.15,4.38,4.59,4.8,5,5.19,5.38,5.56,5.73,5.89];
  function point(x:number,z:number,run=0,drop=0) {
    const u = Math.abs(x), sign = Math.sign(x);
    const porch = smoothstep(z,3.6,4.45);
    const side = smoothstep(u,2.72,3.12);
    const front = smoothstep(z,5.15,5.89);
    // Round each outside corner as a single arc. Two independent
    // cutbacks can fold the triangles where the cuts meet.
    const du = Math.max(0,u-2.55), dv = Math.max(0,z-5.32);
    const corner = 1-Math.max(du,dv)/(Math.hypot(du,dv)||1);
    const path = 1-smoothstep(Math.abs(x+.23),.34,1.89);
    const chip = wornEdge(x*1.74+.67);
    const edge = wornEdge(z*1.63+sign*2.1);
    const dx = side*(.035*edge+porch*(.066*edge-.047))-du*corner;
    const dz = front*(.102*chip+.045*wornEdge(x*3.12)-.16*path)-dv*corner;
    const wear = porch*side*(.065-.035*edge)+front*(.019-.012*chip+.003*path);
    return new Vector3(x+sign*dx+run*x/3.12, -wear-drop,
      z+dz+run*(z-.785)/5.105);
  }
  const rows = zs.map(z=>xs.map(x=>point(x,z)));
  for(let j=1;j<rows.length;j++)for(let i=1;i<xs.length;i++){
    const p=rows[j-1], q=rows[j];
    a.quad('slab',p[i-1],q[i-1],q[i],p[i]);
  }

  // Traverse the same boundary vertices as the top surface. Carry the
  // chipped outline through every course so no rectangular plinth shows.
  const left = xs[0], right = xs.at(-1)!, back = zs[0], front = zs.at(-1)!;
  const rim = [
    ...zs.slice(0,-1).map(z=>[left,z]),
    ...xs.slice(0,-1).map(x=>[x,front]),
    ...zs.slice(1).reverse().map(z=>[right,z]),
    ...xs.slice(1).reverse().map(x=>[x,back]),
  ];
  let prev = rim.map(([x,z])=>point(x,z));
  for(const [run,drop] of [[.061,.013],[.102,.048],[.119,.106],[.119,.98]]){
    const next = rim.map(([x,z])=>point(x,z,run,drop));
    for(let i=0;i<rim.length;i++){
      const k = (i+1)%rim.length;
      a.quad(drop>.11?'rubble':'slab',prev[i],next[i],next[k],prev[k]);
    }
    prev=next;
  }

  // Reused threshold stones have settled to different depths along
  // the sloping verge. Tuck their tails under the worn paving.
  const bed = Frame.facade(0,0,1,0,0,1);
  for(const [x,z,w,d,h] of [
    [-1.48,6.14,.48,.69,-.079],[-.945,6.07,.57,.83,-.063],
    [-.31,6.01,.68,.87,-.068],[.30,6.08,.52,.94,-.075],
    [.87,6.06,.59,.86,-.079],[1.426,6.13,.49,.71,-.089],
  ]) flag(a,'block',bed,x,z,w,d,h,.28);
  a.flush(b,true);
}
