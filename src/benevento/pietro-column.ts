import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { R } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import { field } from '../displace';
import type { MatName } from '../materials';

const { cos, sin, PI } = Math;
const tau = 2 * PI;

// Heights and radii in shaft radii. Keep the crowns and hollows in the
// distant outline. At walking distance resolve both lips of the scotia.
const foot = [
  [-.08,1.89],[.26,1.744],[.29,1.73],[.35,1.7],[.39,1.63],
  [.41,1.52],[.43,1.49],[.47,1.51],[.52,1.58],[.6,1.61],
  [.69,1.59],[.76,1.53],[.8,1.44],[.82,1.31],[.86,1.23],
  [.91,1.2],[.97,1.21],[1.01,1.26],[1.05,1.34],[1.11,1.37],
  [1.17,1.35],[1.22,1.29],[1.24,1.19],[1.27,1.13],[1.32,1.12],
  [1.36,1.1],[1.4,1.05],[1.47,1.016],[1.58,1],
];
const distantFoot = [0,1,3,5,9,11,15,19,21,24,28].map(i => foot[i]);

// Distance down from the bearing, radius and relief of the eight leaves.
// The relief returns into the bell above each rolled tip, leaving no open
// edges or projecting cards when seen from directly underneath.
const head = [
  [1.71,.855],[1.6,.867],[1.53,.906],[1.5,.982],[1.46,1.027],
  [1.4,1.04],[1.34,1.014],[1.31,.969],[1.25,.956],
  [1.13,.98,.046],[.98,1.024,.112],[.83,1.084,.192],
  [.71,1.15,.248],[.61,1.222,.264],[.54,1.282,.21],
  [.49,1.329,.107],[.46,1.377,.044],[.42,1.436],
  [.37,1.484],[.3,1.51],[.23,1.503],[.17,1.466],[.13,1.39],[0,1.38],
];
const distantHead = [0,2,5,8,10,13,16,19,22,23].map(i => head[i]);

// Each loop shares its seam. Average unit tangents rather than face areas:
// a long shaft segment must not flatten the short curve of the next bead.
function turned(rings: Vector3[][]) {
  const n = rings[0].length;
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const tangent = new Vector3(), up = new Vector3(), next = new Vector3();
  rings.forEach((loop,i) => loop.forEach((p,j) => {
    positions.push(p.x,p.y,p.z);
    const k = (j+1)%n;
    tangent.subVectors(loop[k],loop[(j+n-1)%n]).normalize();
    up.subVectors(p,rings[Math.max(0,i-1)][j]).normalize();
    next.subVectors(rings[Math.min(i+1,rings.length-1)][j],p).normalize();
    up.add(next).cross(tangent).normalize();
    normals.push(up.x,up.y,up.z);
    const a=i*n+j, b=i*n+k;
    if (i) indices.push(a-n,a,b, a-n,b,b-n);
  }));
  // Separate flat bearing faces from their rounded arrises.
  for (const end of [0,rings.length-1]) {
    const loop=rings[end], centre=new Vector3();
    const start=positions.length/3, sign=end ? 1 : -1;
    loop.forEach((p,j) => {
      centre.add(p);
      positions.push(p.x,p.y,p.z);
      normals.push(0,sign,0);
      const a=start+j, b=start+(j+1)%n;
      indices.push(start+n,end ? b : a,end ? a : b);
    });
    positions.push(centre.x/n,centre.y/n,centre.z/n);
    normals.push(0,sign,0);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setIndex(indices);
  return g;
}

export function pietroColumn(b: Builder, x: number, z: number, r: number, seed: number, m: MatName) {
  const mid=DETAIL.mid, n=mid ? 16 : 40;
  const h=6.29, random=rng(seed), phase=tau*random();
  // Seat on the level basalt. Follow the displaced roof bearing with a
  // slight lean instead of bending each side of the shaft independently.
  const top=field(x,h,z,'stone',new Vector3());
  const lean=(random()-.5)*.105;
  // Each reused base has its own proportions and a few worn patches.
  // Round away material only on projecting lips, never across a whole joint.
  const swell=(random()-.5)*.13, rise=(random()-.5)*.12;
  const scars=Array.from({length:4},(_,i)=>({
    angle:tau*random(), width:.20+.27*random(), depth:.035+.062*random(),
    level:[.34,.64,1.1,1.12][i],
  }));
  const rings: Vector3[][]=[];
  function course(y: number, radius: number, relief=0) {
    const t=Math.max(0,y/h);
    rings.push(Array.from({length:n},(_,j) => {
      const a=tau*j/n;
      const leaf=.5+.5*cos(8*a+phase+.47*y);
      const wear=.009*cos(3*a+phase+.65*y)+.006*sin(5*a-phase+y);
      const rim=.5+.5*cos(a*2+phase);
      const hollow=Math.max(0,cos(a*3+phase+.7*y))**6;
      const edge=Math.max(0,radius-1);
      let loss=0;
      if (y<1.58*r) for (const scar of scars) {
        const d=2*(1-cos(a-scar.angle))/(scar.width**2)+((y/r-scar.level)/.215)**2;
        if (d<1) loss+=scar.depth*(1-d)**2;
      }
      const radial=r*(radius+relief*leaf*(.78+.22*rim)+wear-edge*.064*hollow-loss);
      const dy=.011*sin(3*a+phase+y)+.005*cos(6*a-phase+.6*y)-.058*loss;
      return new Vector3(x+(top.x+lean)*t+radial*cos(a), y+top.y*t+dy, z+top.z*t+radial*sin(a));
    }));
  }
  for (const [v,k] of mid ? distantFoot : foot) {
    const roll = Math.sin(PI*Math.max(0,v)/1.58)**2;
    course((v+rise*roll)*r,k+swell*roll);
  }
  const steps=mid ? 3 : 8;
  for (let i=1;i<steps;i++) {
    const t=i/steps;
    course(1.58*r+(h-3.29*r)*t,1-.145*t+.054*sin(PI*t));
  }
  for (const [v,k,l] of mid ? distantHead : head) course(h-v*r,k,mid ? 0 : l);
  b.add(turned(rings),m,undefined,false,true,true);

  // Ten patches of wear around the reused marble bearing block.
  // Retain the old flagstone's random stream for the rest of the church.
  const chips=Array.from({length:10},()=>[R(-.016,.016),R(-.014,.014),R(.008,.026)]);
  const profile=mid ? [[-.065,.69],[-.02,.75],[.118,.75],[.16,.694]] :
    [[-.065,.67],[-.061,.705],[-.045,.734],[-.018,.751],[.016,.757],
     [.103,.755],[.135,.744],[.155,.72],[.164,.69]];
  const abacus=profile.map(([y,size])=>Array.from({length:n},(_,j)=>{
    const a=tau*j/n, u=cos(a), v=sin(a);
    const q=j*chips.length/n, k=Math.floor(q), blend=.5-.5*cos(PI*(q-k));
    const [dx,dz,chip]=chips[k].map((s,i)=>s+(chips[(k+1)%chips.length][i]-s)*blend);
    const scale=(size-chip)/Math.pow(u**8+v**8,1/8);
    return new Vector3(x+top.x+lean+u*scale+dx,h+top.y+y+.007*sin(3*a+phase),z+top.z+v*scale+dz);
  }));
  b.add(turned(abacus),'marble',undefined,false,true,true);
  // Intersect each meridian with the paving to locate its bedding joint.
  return rings[0].map((p,j)=>{
    const q=rings[1][j];
    return p.clone().lerp(q,(.08-p.y)/(q.y-p.y));
  });
}
