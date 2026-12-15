import type { Vector3 } from 'three';
import { stoneFace } from '../arch/stone-face';
import { gateSize } from '../arch/city-gate';
// Porta Rufina antica in Pizzella's 1764 view. The right-hand house is
// an analogy for a covered station on the AD 700 walk. See HISTORY.md.
import type { GateSpec } from './fabric';
import { fastTerrain } from '../displace';
import { DETAIL, type Builder } from '../builder';
import { Acc, Frame, box } from '../arch/kit';
import { tiledGable } from '../arch/roof';
import type { MatName } from '../materials';

const left = 2.38, right = 5.94, front = 1.96, back = -2.61;
const width = right-left, depth = front-back;
const mid = (right+left)/2, centre = (front+back)/2;
const eaves = 10.65, rise = .91;

function frame(g: GateSpec) {
  return Frame.facade(g.x,g.z,g.dx,g.dz,-g.dz,g.dx);
}

// The road falls almost a metre through the gate. Keep the bearings
// horizontal and the covered walk on the same datum as the parapets.
export function rufinaHouse(b: Builder, g: GateSpec) {
  const f = frame(g), previous = b.absY;
  b.absY = fastTerrain(g.x,g.z);
  try {
    const a = new Acc();
    const block = (m: MatName, x: number, u: number, y: number, h: number,
      z: number, v: number, dressed = false) =>
      box(a,m,f,(x+u)/2,(y+h)/2,(z+v)/2,(u-x)/2,(h-y)/2,(v-z)/2,0,!dressed);
    if (b.mode !== 'render') {
      block('curtain',left,right,-1.2,7.86,back,front);
      block('curtain',left,right,7.8,eaves,.85,front);
      block('curtain',left,right,7.8,eaves,back,-1.93);
      block('wood',left,right,10.28,eaves,back,front);
      const mode = b.mode;
      b.mode = 'collide';
      try { a.flush(b,true,true); } finally { b.mode = mode; }
      if (mode === 'collide') return;
    }

    // Sweep the corners with the same courses as the battered wall.
    // Each opening replaces one panel. Its reveal, the adjacent masonry
    // and the inner wall share the same irregular ring of points.
    a.creaseDegrees = 73;
    const beds = [-1.25,-.32,.42,1.01,1.66,2.28,2.89,3.61,4.19,4.87,
      5.43,6.21,6.92,7.45,7.81,8.49,9.14,10.13,eaves+.04];
    const {sin, cos} = Math;
    const foot = (y:number) => Math.max(0,1-y/5);
    const pt = (x:number,y:number,z:number) => {
      const taper = Math.min(1,Math.max(0,(eaves-y)/1.3));
      const k = 1.63*x+1.24*z;
      return f.p(x+taper*(.048*sin(1.53*y+k)+.024*cos(4.71*y-z)+.05*(x-mid)*foot(y)),
        y+taper*(.045*sin(k+1.13*y)+.023*cos(4.32*x+y)),
        z+taper*(.054*sin(1.77*y+x)+.03*cos(3.46*x-y)+.045*(z-centre)*foot(y)));
    };
    for (const [face,inner,sign] of [[front,.85,1],[back,-1.93,-1]]) {
      const edge = (y:number,side:number) => {
        const r = .27+.056*sin(y*2.85+side)+.043*cos(1.16*y+sign);
        const u = side===1 ? right : left;
        return [[1,0],[.49,.12],[.13,.49],[0,1]].map(([x,z])=>pt(u-side*r*x,y,face-sign*r*z));
      };
      const columns = (y:number) => {
        const l=edge(y,-1), r=edge(y,1);
        const w=y<8 ? .246 : .315;
        return [l[0],...[-.76-w,-.76+w,0,.76-w,.76+w].map(u=>pt(mid+u,y,face)),r[0]];
      };
      const inside = (y:number) => [left,mid-1.06,mid-.46,mid,mid+.46,mid+1.06,right].map(x=>pt(x,y,inner));
      const section = (y:number,side:number) => {
        const u = side===1 ? right : left;
        return [...edge(y,side),pt(u,y,(face+inner)/2),pt(u,y,inner)];
      };
      for (let j=1;j<beds.length;j++) {
        const y=beds[j-1], h=beds[j], core=f.p(mid,(y+h)/2,(face+inner)/2);
        const bottom=columns(y), top=columns(h), b0=inside(y), b1=inside(h);
        for (const side of [-1,1]) {
          const low=section(y,side), high=section(h,side);
          for (let k=1;k<low.length;k++)
            a.quad('curtain',low[k-1],low[k],high[k],high[k-1],core);
          if (y<7.81 && sign===1) {
            const other=side===1?right:left;
            a.quad('curtain',low.at(-1)!,pt(other,y,-1.93),pt(other,h,-1.93),high.at(-1)!,core);
          }
        }
        for (let i=0;i<6;i++) {
          const outer=[bottom[i],bottom[i+1],top[i+1],top[i]];
          const rear=[b0[i],b0[i+1],b1[i+1],b1[i]];
          const window=(i===1 || i===4) && (y===9.14 || (sign===1 && y===5.43));
          if (!window) {
            a.quad('curtain',outer[0],outer[1],outer[2],outer[3],core);
            if (y>=7.81) a.quad('curtain',rear[0],rear[1],rear[2],rear[3],core);
            continue;
          }
          const c=mid+(i===1?-.76:.76), shut=y<8;
          const opening=f.p(c,(y+h)/2,face-sign*.15);
          const ring=(inset:number,depth:number)=>outer.map((p,k)=>
            p.clone().lerp(rear[k],depth).lerp(opening,inset));
          const lip=ring(.14,.045), throat=ring(.23,.15);
          const end=shut?ring(.24,.34):rear;
          for (let k=0;k<4;k++) {
            const n=(k+1)%4;
            const m=k===2?'wood':'limestone';
            // Wind the splays from the mouth inwards. A point at
            // the wall centre can lie above the sloping timber head.
            const join = (material:MatName, from:typeof outer, to:typeof outer) => {
              if (sign===1) a.quad(material,from[k],from[n],to[n],to[k]);
              else a.quad(material,from[n],from[k],to[k],to[n]);
            };
            join(m,outer,lip);
            join(m,lip,throat);
            join(k===2?'wood':'curtain',throat,end);
          }
          if (shut) a.quad('wood',end[0],end[1],end[2],end[3],core);
          block('limestone',c-.39,c+.36,y-.14,y+.035,face-.16,face+.16,true);
          block('wood',c-.43,c+.42,h-.06,h+.105,face-.114,face+.114);
        }
      }
    }
    // Close the ledge under the protected walkway and carry the
    // oversailing roof down to the two bearings.
    block('curtain',left+.026,right-.025,7.57,7.82,-2.01,.97);
    block('wood',left+.065,right-.06,10.54,10.68,back+.05,front-.05);
    // Tie beams cross above the walk, embedded in both walls.
    for (const x of [left+.11,mid-.03,right-.11])
      block('wood',x-.12,x+.12,10.29,10.69,back-.12,front+.12);
    for (const z of [back,front])
      block('wood',left-.08,right+.08,eaves-.14,eaves+.046,z-.12,z+.12);

    // Follow the lean of the rubble core through the salvaged footing.
    // Adjacent stones share a bed but have different projections and wear.
    const courses = [[left+.09,3.65,4.61,right-.06],[left+.08,3.17,4.54,5.1,right-.1],
      [left+.08,3.51,4.88,right-.13],[left+.15,3.12,4.21,5.37,right-.11]];
    const bed=(x:number,j:number)=>[-.66,.093,.69,1.44,1.97][j]+.08*sin(2*x+j)+.028*cos(4.4*x-2*j);
    for (const [j,joints] of courses.entries()) {
      for (let i=1;i<joints.length;i++) {
        const l=joints[i-1],r=joints[i], proud=.145+.052*sin(7.61*i+2.21*j);
        const course=(x:number,k:number,z:number)=>pt(x,bed(x,k),z);
        const row=(k:number)=>[course(l,k,front-.19),course(r,k,front-.19),
          course(r,k,front+proud),course(l,k,front+proud)];
        a.hexa('limestone',[...row(j),...row(j+1)]);
      }
    }
    const roof = f.p(mid,eaves,centre);
    tiledGable(b,a,width,depth,rise,roof.x,roof.y,roof.z,Math.atan2(-g.dz,g.dx),.36,
      {gableMat:'curtain',seg:2});
    a.flush(b);
  } finally { b.absY = previous; }
}

export function distantRufina(g: GateSpec, walls: number[], roofs: number[]) {
  const f = frame(g);
  f.o.y = fastTerrain(g.x,g.z);
  const l = f.p(left,eaves,centre), r = f.p(right,eaves,centre);
  l.y += rise; r.y += rise;
  const loop = [[left,front],[right,front],[right,back],[left,back]];
  for (let i=0;i<4;i++) {
    const [x,z] = loop[i], [u,v] = loop[(i+1)%4];
    // Preserve the battered base and the slight lean in the fog mesh.
    const course=(x:number,z:number,y:number) => {
      const t = (eaves-y)/eaves;
      return f.p(x+t*(.072*(x-mid)+.08*Math.sin(y+z)),y,
        z+t*(.063*(z-centre)+.07*Math.cos(y-x)));
    };
    const a=f.p(x,eaves,z), c=f.p(u,eaves,v);
    let p=course(x,z,-1.25), q=course(u,v,-1.25);
    for (const y of [2.05,6.25,eaves]) {
      const high=course(x,z,y), next=course(u,v,y);
      walls.push(...p,...q,...next,...p,...next,...high);
      p=high; q=next;
    }
    if (i%2) walls.push(...a,...c,...(i===1?r:l));
    else roofs.push(...a,...c,...(i===0?r:l),...a,...(i===0?r:l),...(i===0?l:r));
  }
}

// Construct an opening in the curtain, from the last courses of the two
// approaches and the underside of the walk. The jambs are the inner ends
// of these same courses. There is no rectangular gate face or backing wall.
export function rufinaOpening(a: Acc, g: GateSpec, profiles: Vector3[][], rows: number) {
  const f = frame(g);
  f.o.y = fastTerrain(g.x,g.z);
  const { radius, spring } = gateSize(g);
  const { sin, cos, PI } = Math;
  const n = profiles.length-1;
  // At either spring the five lower courses give way to radial joints.
  // Subdivide the stone ring but keep the original outer bed vertices.
  const outer: Vector3[][] = [1,-1].map(side => {
    const face = (i:number,j:number) => side===1 ? profiles[i][j] : profiles[i].at(-1-j)!;
    return [...Array.from({length:rows},(_,j)=>face(0,j)),
      ...profiles.map((_,i)=>face(i,rows)),
      ...Array.from({length:rows},(_,j)=>face(n,rows-1-j))];
  });
  const last=2*rows+n;
  const angles = [0,.115,.19,.282];
  const angle = (k:number):number => k<5 ? 0 : k<=rows ? angles[k-5] :
    k<=rows+n ? .282+.436*(k-rows)/n : 1-angle(last-k);
  const height = (k:number) => [-1.72,-.11,.57,1.19,1.93,spring][Math.min(k,last-k,5)];
  let previous:Vector3[][]=[];
  for (let k=0;k<last;k++) {
    const foot = k<5 || k>=last-5;
    const count = foot ? (k===4 || k===last-5 ? 2 : 1) : Math.max(1,Math.round(21*(angle(k+1)-angle(k))));
    // The three courses of large reused stones end against the jambs.
    // Keep their worn edges and their actual junction with the arch.
    const course = Math.min(k,last-1-k);
    const footing = course>=1 && course<=3;
    const start = previous;
    // Close each spandrel against the single edge shared with the wall
    // walk. Only the inner arch ring subdivides at the worn stone joints.
    const inner:Vector3[][]=[[],[]];
    const steps = DETAIL.mid ? [0,1] : footing ? [0,.5,1] : [0,.14,.81,1];
    for (let i=0;i<count;i++) for (const t of steps) {
      if ((k || i) && t===0) continue;
      const h=(i+t)/count, s=k+h, joint=t===0 || t===1;
      const theta=PI*(angle(k)*(1-h)+angle(k+1)*h);
      const r=radius+.026*sin(4.5*s)+.014*cos(11.84*s)-.024*sin(theta)**4;
      const u=-r*cos(theta), y=height(k)*(1-h)+height(k+1)*h+r*sin(theta)+.032*sin(2.67*s);
      const ring=outer.map((path,index)=>{
        const side=index===0?1:-1;
        const edge=path[k].clone().lerp(path[k+1],h);
        // The road crosses the bend obliquely. Follow the taper of the
        // actual wall instead of extruding a constant-depth rectangle.
        const z=(index===0 ? 1.01-.113*u : -1.62-.19*u)+.038*sin(3*s+index);
        const origin=f.p(u,y,z);
        const length=edge.distanceTo(origin);
        const width=Math.min(.55+.064*cos(4.2*s)+.073*sin(theta)**24,length*.69);
        const wear=.121+.025*sin(6.4*s+side);
        const proud=joint?.002:.068+.023*cos(4*s+side);
        const at=(d:number,w:number)=>origin.clone().lerp(edge,d/length).addScaledVector(f.z,side*w);
        return [at(0,proud-wear),at(.22*wear,proud-.28*wear),at(wear,proud),
          at(width-.071,proud),at(width,0),edge];
      });
      if (previous.length) {
        for (const index of [0,1]) {
          const before=previous[index], after=ring[index];
          for (let j=0;j<5;j++) {
            if (footing && j===4) {
              if (t===1) {
                const [p,v]=start[index].slice(4), [q,r]=after.slice(4);
                const out=f.z.clone().multiplyScalar(index===0 ? 1 : -1);
                const corners: [Vector3,Vector3,Vector3,Vector3]=index===0 ? [p,q,r,v] : [q,p,v,r];
                stoneFace(a,...corners,out,17*k+index,.85,DETAIL.mid ? undefined : [before[4]]);
              }
              continue;
            }
            const p=before[j], q=after[j], r=after[j+1], v=before[j+1];
            if (j===4) {
              const lip=inner[index];
              if (!lip.length) lip.push(v,p);
              lip.push(q);
              if (h===1) {
                lip.push(r);
                if (index) lip.reverse();
                const centre=lip[0].clone().set(0,0,0);
                for (const point of lip) centre.add(point);
                centre.divideScalar(lip.length);
                for (let l=0;l<lip.length;l++) a.tri('curtain',lip[l],lip[(l+1)%lip.length],centre);
              }
            } else if (index===0) a.quad('limestone',p,q,r,v);
            else a.quad('limestone',q,p,v,r);
          }
        }
        a.quad('limestone',previous[1][0],ring[1][0],ring[0][0],previous[0][0]);
      }
      previous=ring;
    }
  }
}

// Beyond the streamed masonry keep the same bend. Run the end
// sections of the low-detail wall into the single opening as well.
export function distantOpening(g:GateSpec, a:number[], b:number[], walls:number[]) {
  const f=frame(g);
  const {radius,spring}=gateSize(g);
  const base=fastTerrain(g.x,g.z);
  const sides=[a,b].map(([x,z])=>{
    const u=(x-g.x)*g.dx+(z-g.z)*g.dz;
    const w=-(x-g.x)*g.dz+(z-g.z)*g.dx;
    return {u,w,h:fastTerrain(x,z)-base};
  });
  const [l,r]=sides;
  const row=(i:number,side:number)=>{
    const t=Math.max(0,Math.min(i/10,1)), angle=Math.PI*t;
    const u=-radius*Math.cos(angle);
    const y=i<0||i>10 ? -1.3 : spring+radius*Math.sin(angle);
    const tip=f.p(u,base+y,side===1?1.01-.113*u:-1.62-.19*u);
    const q=Math.max(0,Math.min(1,(t-.2)/.6));
    const edge=f.p(l.u+(r.u-l.u)*q,base+l.h+(r.h-l.h)*q+
      (y<0?-1.3:spring+Math.min(1,5*t,5-5*t)*(7.7-spring)),
      l.w+(r.w-l.w)*q+side*1.25);
    return [tip,edge];
  };
  let last=[...row(-1,1),...row(-1,-1).reverse()];
  for(let i=0;i<=11;i++) {
    const next=[...row(i,1),...row(i,-1).reverse()];
    for(const k of [0,1,2,3]) {
      const j=(k+1)%4;
      walls.push(...last[k],...next[k],...next[j],...last[k],...next[j],...last[j]);
    }
    last=next;
  }
}
