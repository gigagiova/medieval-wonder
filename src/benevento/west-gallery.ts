// Imagined work courts of the terrace quarter. The construction here borrows
// the brick-faced returns and battered concrete cores of Santi Quaranta, not
// the gallery's surveyed openings or the positions of its surviving rooms.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { Acc, Frame } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import type { WestSite } from './west-plan';

interface Opening {
  x: number; r: number;
  spring: number;  // zero where the arch has entirely fallen
}
type Pair = [Vector3, Vector3];

export function galleryCourt(b: Builder, p: WestSite) {
  const mid = DETAIL.mid, r = rng(p.seed ^ 0x21d9fa);
  const between = (a: number, z: number) => a+(z-a)*r();
  const c = Math.cos(p.ry), s = Math.sin(p.ry);
  const f = Frame.facade(p.x,p.z,c,-s,s,c);
  const half = p.w*.5-1.6, rear = 1.6-p.d*.5;
  const front = rear+Math.min(p.d*.49,between(4.4,5.8));
  const side = r()<.5 ? -1 : 1;
  const fill = between(.65,1.15);
  const phase = between(0,6.28);
  const count = half>6.3 && r()<.72 ? 3 : 2;
  const pitch = 2*half/count, bay = pitch*.5;
  // Sometimes the outer arcade has gone completely, exposing an arched
  // passage at the back of the shop. Other courts retain one or two spans.
  const stripped = r()<.24;
  const double = count===3 && r()<.45;
  const sprung = between(1.75,2.16);
  const openings: Opening[] = [];
  for (let i=0;i<count;i++) {
    const x = (i+.5)*pitch-half;
    const whole = (x*side>0 || (double && i===1)) && !stripped;
    openings.push({
      x: x+between(-.1,.1),
      r: Math.min(bay-.59,between(1.06,1.55)), spring: whole ? sprung : 0,
    });
  }
  const passage = {x: -side*(half-bay), r: between(.87,1.04), spring: stripped ? between(1.95,2.17) : 0};
  const returnEnd = side*half;
  const party = side*(half-pitch);
  const wing = between(.25,1);
  const faces = new Acc(), collision: number[] = [];
  // The collision pass needs only positions, with no creased normals,
  // material groups or texture coordinates on the main thread.
  function solid(a:Vector3,b:Vector3,c:Vector3,d:Vector3) {
    collision.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,
      a.x,a.y,a.z,c.x,c.y,c.z,d.x,d.y,d.z);
  }
  if (b.mode!=='collide') p.ivy=[];

  // Sweep both sides, through the arch and across the rounded, fretted
  // top of the broken core. The brick turns into the soffit on the very
  // same edge. Every opening has its own thickness and both reveals.
  function wall(u: number,v: number,du: number,dv: number,lo: number,hi: number,
      m: MatName, crown:(x:number)=>number, cuts: Opening[] = [], ivySide=0) {
    const wobble = phase+u*4.2+v;
    const depth = m==='brick' ? .348 : .298;
    const at = (x: number,y: number,t=0) =>
      f.p(u+du*x-dv*t,y,v+dv*x+du*t);
    function course(x: number, y: number, wear=0): Pair {
      const drift = .036*Math.sin(x*1.3+wobble)+.025*Math.cos(y*1.51+x*.89);
      const d = depth + .023*Math.cos(2.68*x+y+wobble) + .068*Math.max(0,1-y*2.1) - wear;
      return [at(x,y,drift-d),at(x,y,drift+d)];
    }
    const top = (x: number) => {
      x=Math.max(lo,Math.min(hi,x));
      const fracture = .136*Math.sin(x*2+wobble)+.061*Math.cos(x*4.52-wobble)
        +.041*Math.sin(x*7.44+wobble);
      let h = Math.max(.48,crown(x)+fracture);
      // Preserve enough mass beside the springing to carry each span.
      for (const g of cuts) if (g.spring) {
        const t = Math.max(0,Math.abs(x-g.x)-g.r);
        const head = g.spring + g.r*.88 + .58 + .14*Math.cos(3*x+wobble) + .6*fracture;
        h = Math.max(h,head-2.5*t*t);
      }
      return h;
    };
    const base = -.43;
    function pier(x0: number, x1: number, start: number, end: number) {
      // Roll the outer joints round the end of the returning wall. Close
      // the two worn corners over one another instead of leaving a notch.
      const left = x0===lo, right = x1===hi;
      if (left) x0-=.23;
      if (right) x1+=.23;
      if (b.mode!=='render') {
        // Inexpensive swept proxy. Subdivide long runs so that the foot
        // remains inside the hill even where the ground changes pitch.
        const n = Math.ceil((x1-x0)/4.1);
        let a = course(x0,base,.07), h = course(x0,top(x0));
        for (let i=1;i<=n;i++) {
          const x = x0+(x1-x0)*i/n;
          const z = course(x,base,.07), k = course(x,top(x));
          solid(a[1],z[1],k[1],h[1]);
          solid(a[0],h[0],k[0],z[0]);
          solid(h[0],h[1],k[1],k[0]);
          if (i===1) solid(a[0],a[1],h[1],h[0]);
          if (i===n) solid(z[0],k[0],k[1],z[1]);
          a=z; h=k;
        }
        if (b.mode==='collide') return;
      }
      const span = x1-x0;
      const section = (x:number) => {
        const h=top(x);
        const spring = x===x0 ? start : x===x1 ? end : 0;
        const y = spring || h*.5;
        const worn = !mid && ((left && x===x0) || (right && x===x1)) ? .138+.018*Math.cos(wobble+3*x) : 0;
        const row = [course(x,base,worn)];
        if (!mid) row.push(course(x,.09+.036*Math.sin(wobble+2*x),.013+worn));
        row.push(course(x,y,worn));
        if (!mid) row.push(course(x,h-.148,worn));
        row.push(course(x,h,.125+worn*.65));
        return row;
      };
      let last=section(x0);
      function close(row: Pair[], x:number, side:number, head:number) {
        const inside=at(x+side*.23,.19);
        const n=head ? mid?1:2 : row.length-1;
        for (let i=1;i<=n;i++)
          faces.quad(m,row[i-1][0],row[i-1][1],row[i][1],row[i][0],inside);
      }
      close(last,x0,1,start);
      const n = Math.ceil(span/(mid?1.48:.52));
      const a0 = x0 + (!mid && left ? .17 : 0), a1 = x1 - (!mid && right ? .17 : 0);
      for (let i=a0>x0 ? 0 : 1;i<=n+(a1<x1 ? 1 : 0);i++) {
        const x=i>n ? x1 : i===n ? a1 : a0+(a1-a0)*i/n;
        const row=section(x), inside=at(x-.06,.2);
        for (let j=1;j<row.length;j++) {
          const material = !mid && j===1 ? 'soil' : !mid && j===row.length-1 ? 'rubble' : m;
          for (const k of [0,1])
            faces.quad(material,last[j-1][k],row[j-1][k],row[j][k],last[j][k],inside);
        }
        const a=last[last.length-1], z=row[row.length-1];
        faces.quad('rubble',a[0],a[1],z[1],z[0],inside);
        last=row;
      }
      close(last,x1,-1,end);
      if (ivySide && span>=1.3) {
        // Seek a patch that still has masonry all the way up the stem.
        const width=Math.min(span-.22,1.92);
        let x=0,h=0;
        for (const t of [.15,.33,.5,.67,.85]) {
          const q=x0+width*.5+t*(span-width);
          const ht=Math.min(top(q),top(q-width*.39),top(q+width*.39))-.23;
          if (ht>h) { x=q; h=ht; }
        }
        if (h>1.24 && p.ivy!.length<4)
          p.ivy!.push({u:u+du*x-dv*depth*ivySide,v:v+dv*x+du*depth*ivySide,
            nx:-dv*ivySide,nz:du*ivySide,h,width});
      }
    }
    function arch(g: Opening) {
      if (!g.spring || b.mode==='collide') return;
      const n=mid ? 7 : 16;
      const shape = (i:number) => {
        const t=i*Math.PI/n, x=g.x-g.r*Math.cos(t);
        const y=(i===0 || i===n) ? g.spring : g.spring+g.r*.88*Math.sin(t);
        const h=top(x);
        // Keep both seats welded to their piers while easing the
        // brick into the soffit. The lip is part of the same sweep.
        const wear=mid || i===0 || i===n ? 0 : (.052+.009*Math.cos(wobble+6*t))*Math.sin(t)**.5;
        const row=[course(x,y,wear)];
        if (!mid) row.push(course(x,y+wear));
        if (!mid) row.push(course(x,h-.148));
        row.push(course(x,h,.125));
        return row;
      };
      let a=shape(0);
      for(let i=1;i<=n;i++) {
        const z=shape(i), t=(i-.5)*Math.PI/n;
        const inside=at(g.x-(g.r+.18)*Math.cos(t),g.spring+(g.r*.88+.18)*Math.sin(t));
        faces.quad(m,a[0][0],a[0][1],z[0][1],z[0][0],inside);
        for (let j=1;j<a.length;j++) for(const k of [0,1])
          faces.quad(!mid&&j===a.length-1?'rubble':m,a[j-1][k],a[j][k],z[j][k],z[j-1][k],inside);
        const l=a.length-1;
        faces.quad('rubble',a[l][0],a[l][1],z[l][1],z[l][0],at(g.x-g.r*Math.cos(t),.24));
        a=z;
      }
    }
    let x=lo, spring=0;
    for(const g of cuts) {
      pier(x,g.x-g.r,spring,g.spring);
      arch(g);
      x=g.x+g.r; spring=g.spring;
    }
    pier(x,hi,spring,0);
  }

  const backHeight = (x:number)=>fill*(2.37+.94*Math.sin(x*.56+phase)+.33*Math.cos(x*1.17)+side*x*.069);
  const arcadeHeight = (x:number)=>fill*(1.45+.53*Math.cos(.9*x+phase)+side*x*.103);
  wall(0,front,1,0,-half,half,'brick',arcadeHeight,openings,1);
  wall(0,rear,1,0,-half,half,stripped ? 'brick' : 'rubble',backHeight,[passage],-1);
  for (const sign of [-1,1]) {
    const w=sign*half;
    const high = sign===side && !stripped;
    const end = sign===side ? front+(-rear-front)*wing : front;
    const height=(x:number)=>{
      const t=(x-rear)/(front-rear);
      const h=(1-t)*backHeight(w)+t*(high ? sprung+1.32 : arcadeHeight(w));
      return h-.91*Math.sin(t*Math.PI)+.3*Math.cos(x*1.05+phase);
    };
    wall(w,0,0,1,rear,end,'rubble',x=>x<=front ? height(x) :
      height(front)*Math.max(.23,1-(x-front)*.62)+.16*Math.sin(2*x),[],-sign);
  }
  if (wing>.46) {
    wall(party,0,0,1,rear,front,'brick',x=>.84+fill*(.81+.7*Math.cos(x+phase)));
  }
  if (b.mode!=='render') {
    const proxy=new BufferGeometry();
    proxy.setAttribute('position',new Float32BufferAttribute(collision,3));
    b.collideShape(proxy,'stone');
  }
  if (b.mode==='collide') return;
  if (!mid) {
    // Remnants of large storage jars embedded beside the back wall.
    // The shoulder is broken down on one side, exposing the inside.
    const vessel = (u:number,v:number,R:number,H:number) => {
      const phi=between(0,6.28);
      const profile=[[-.21,.59],[.38,1],[.8,.9],[1,.71],[1,.61],[.79,.81],[.24,.87],[.17,0]];
      const ring=(i:number)=>{
        const t=2*Math.PI*i/13;
        const bite=Math.max(0,Math.sin(t+phi))**3;
        const lost=.47*bite+.03*Math.sin(5*t+phi);
        return profile.map(([y,a])=>{
          const height=H*(y-Math.max(0,y-.4)*lost);
          return f.p(u+R*a*Math.cos(t),height,v+R*a*Math.sin(t));
        });
      };
      let a=ring(0);
      for(let i=1;i<=13;i++) {
        const z=ring(i);
        for(let j=1;j<z.length;j++)
          faces.quad('clay',z[j-1],a[j-1],a[j],z[j]);
        a=z;
      }
    };
    vessel(returnEnd-side*1.21,rear+1.12,.49,between(.58,.85));
    if (r()<.6) vessel(returnEnd-side*2.16,rear+1.16,.34,.54);
    // A few fans of dislodged masonry collected by the foot of a pier.
    for (let j=0;j<3;j++) {
      const x=j===0 ? returnEnd-side*.42 : j===1 ? party : -returnEnd+side*.45;
      const z=j===0 ? rear+1.47 : front+.28;
      for (let i=0;i<9;i++) {
        const q=between(0,6.28), reach=.16+.8*r();
        const u=x+reach*Math.cos(q), v=z+reach*Math.sin(q);
        const rad=between(.11,.31), y=.04+rad*(1.28-reach);
        const rim = (k:number,t:number,h:number)=>f.p(u+rad*t*Math.cos(k),h,v+rad*.77*t*Math.sin(k));
        const m = r()<.36 ? 'clay' : 'limestone';
        const inside=f.p(u,-.11,v);
        for(let l=0;l<5;l++) {
          const a=q+l*2*Math.PI/5, d=a+2*Math.PI/5;
          const A=rim(a,.69,y+.04*Math.cos(3*a)), B=rim(d,.69,y+.04*Math.cos(3*d));
          faces.quad(m,rim(a,1,-.19),rim(d,1,-.19),B,A,inside);
          faces.tri(m,A,B,f.p(u,y+.04,v),inside);
        }
      }
    }
  }
  faces.flush(b);
}
