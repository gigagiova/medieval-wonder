import * as THREE from 'three';
import { field } from '../displace';
import { Acc, Frame, box, voussoirs, withStream } from '../arch/kit';
import type { Builder } from '../builder';

// Reconstruction of the masonry above the nave arcade. Small, deep openings
// give the side aisle glimpses of the sky through the old upper wall.
export function clerestory(b: Builder, x: number, z: number, length: number, lights: number[]) {
  const wall = new Acc(), step = length/lights.length;
  const p = (s:number, u:number, y:number) => new THREE.Vector3(x+s*.35, y, z+u);
  // Build short strips around each opening. Triangulating a 23 m wall
  // in one go made slivers across the openings when the wall leaned.
  const strip = (a:number, c:number, lo:number, hi:number, left=lo, right=hi) => {
    for (const s of [-1,1])
      wall.quad('brick', p(s,a,lo), p(s,a,hi), p(s,c,right), p(s,c,left), p(0,a,lo));
  };
  const cap = (a:number, y:number, c:number, h:number, towards:number) => {
    wall.quad('brick',p(-1,a,y),p(1,a,y),p(1,c,h),p(-1,c,h),p(0,a,y-towards));
  };
  for (const [i, centre] of lights.entries()) {
    const u = centre-z, r = .34 + .036*Math.cos(i*3.4);
    const lower = -length/2+i*step, upper=lower+step;
    const sill=7.31, spring=8.29;
    const xs=[lower,u-r,u+r,upper];
    for(let j=0;j<3;j++){
      const a=xs[j], c=xs[j+1];
      strip(a,c,6.02,sill);
      cap(a,6.02,c,6.02,-1);
      if(j===1) continue;
      strip(a,c,sill,spring);
      strip(a,c,spring,9.2);
      strip(a,c,9.2,10.28);
      cap(a,10.28,c,10.28,1);
    }
    cap(u-r,sill,u+r,sill,1);
    for(const sign of [-1,1]){
      const a = u+sign*r;
      wall.quad('brick',p(1,a,sill),p(-1,a,sill),p(-1,a,spring),p(1,a,spring),p(0,a+sign,sill));
    }
    for(let j=0;j<10;j++){
      const t=j*Math.PI/10, w=(j+1)*Math.PI/10;
      const a=u-r*Math.cos(t), c=u-r*Math.cos(w);
      const h=spring+r*Math.sin(t), k=spring+r*Math.sin(w);
      cap(a,h,c,k,-1);
      strip(a,c,h,9.2,k,9.2);
      strip(a,c,9.2,10.28);
      cap(a,10.28,c,10.28,1);
    }
    b.geo('slab',new THREE.BoxGeometry(.91,.115,2*r+.22),x,sill-.02,centre,0,false,.027*Math.cos(i));
  }
  for(const sign of [-1,1]){
    const u=length*.5*sign;
    const ys=[6.02,7.31,8.29,9.2,10.28];
    for(let j=1;j<ys.length;j++)
      wall.quad('brick',p(1,u,ys[j-1]),p(-1,u,ys[j-1]),p(-1,u,ys[j]),p(1,u,ys[j]),p(0,u-sign,ys[j]));
  }
  wall.flush(b,true);
}

// The drum and the long walls meet obliquely. Bed both ends in a single
// transverse arch with a 5.48 m opening, thick enough to swallow the cut
// ends of the curved brickwork. Build the spandrels in strips sharing
// their course ends so movement of the high wall cannot open a slit.
function apseArch(b: Builder, x: number, z: number) {
  const wall = new Acc(), art = new Acc(), spring = 3.58, r = 2.74;
  const frame = Frame.facade(x,z,1,0,0,1);
  const p = (u:number,y:number,side:number) => frame.p(u,y,.68*side-.075);
  const top = 7.12;
  for (const s of [-1,1]) {
    const spans = [s*r,s*3.48,s*4.12];
    const levels = [-.38,.65,1.62,2.66,spring,4.44,5.34,6.23,top];
    for (let i=1; i<spans.length; i++) for (let j=1; j<levels.length; j++) {
      const a=spans[i-1], c=spans[i], lo=levels[j-1], hi=levels[j];
      const inside = p((a+c)/2,(lo+hi)/2,0);
      for (const d of [-1,1])
        wall.quad('rubble',p(a,lo,d),p(c,lo,d),p(c,hi,d),p(a,hi,d),inside);
      if (i===1 && lo<spring)
        wall.quad('rubble',p(a,lo,-1),p(a,lo,1),p(a,hi,1),p(a,hi,-1),inside);
      if (i===2)
        wall.quad('rubble',p(c,lo,-1),p(c,lo,1),p(c,hi,1),p(c,hi,-1),inside);
    }
    // Worn stone imposts and inset panels of reused marble on the piers.
    const u=s*3.15;
    box(art,'block',frame,u,spring-.16,.59,.5,.105,.18,.014);
    box(art,'marble',frame,u,spring-.034,.62,.55,.064,.21,.011);
    box(art,'marble',frame,u,1.42,.60,.332,1.21,.062,.013);
    for(let i=0;i<3;i++) box(art,'brick',frame,u,2.75+i*.118,.602,.406,.06,.083,.009);
  }
  for (let i=0;i<28;i++) {
    const profile=(j:number)=>{
      const t=Math.PI*j/28, u=-r*Math.cos(t), y=spring+r*Math.sin(t);
      return [y,...[4.44,5.34,6.23,top].map(h=>y+(h-spring)*(top-y)/(top-spring))].map(h=>[p(u,h,-1),p(u,h,1)]);
    };
    const a=profile(i),c=profile(i+1);
    const centre=a[0][0].clone().lerp(c[0][1],.5);
    centre.y+=.4;
    wall.quad('rubble',a[0][0],a[0][1],c[0][1],c[0][0],centre);
    for(let k=0;k<2;k++) for(let h=1;h<a.length;h++)
      wall.quad('rubble',a[h-1][k],a[h][k],c[h][k],c[h-1][k],centre);
  }
  // The aisle also needs an end wall under the slope of its lean-to.
  const section = (i:number,j:number,d:number) => {
    const u=3.39+i*.52;
    return frame.p(u,-.39+(7.02-.18*i)*j/8,d);
  };
  for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
    const inside=section(i+.5,j+.5,.06);
    for (const d of [-.37,.49]) wall.quad('rubble',section(i,j,d),section(i+1,j,d),
      section(i+1,j+1,d),section(i,j+1,d),inside);
    if(i===7)wall.quad('rubble',section(8,j,-.37),section(8,j,.49),section(8,j+1,.49),section(8,j+1,-.37),inside);
    if(j===7)wall.quad('rubble',section(i,8,-.37),section(i,8,.49),section(i+1,8,.49),section(i+1,8,-.37),inside);
  }
  wall.flush(b,true);
  voussoirs(art,'brick',frame,0,spring,r+.05,r+.44,.52,.649,0,Math.PI,.23);
  art.flush(b);
}

// Lime-plastered conch: let the lower lip run into the drum and carry
// the front rim into the masonry above the chancel opening.
function conch(b: Builder,x:number,z:number) {
  const lining=new THREE.SphereGeometry(1,32,12,Math.PI-.11, Math.PI+.22,0,Math.PI*.53);
  lining.scale(3.2,2.95,3.2);
  const idx=lining.index!.array;
  for(let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
  b.geo('plaster',lining,x,3.68,z,0,false,0,0,true);
  lining.dispose();
}

// One bent wall with a projecting brick cornice. The legs continue just
// inside the nave masonry, so neither end leaves an open slit at the joint.
export function basilicaApse(b: Builder, x: number, z: number) {
  withStream(4470,()=>apseArch(b,x,z));
  conch(b,x,z);
  const course = [[3.95,-.4],[3.92,1.1],[3.9,2.7],[3.85,4.1],[3.84,5.8],
    [3.85,6.39],[3.93,6.47],[3.93,6.55],[4.01,6.65],[4.015,6.76],[3.91,6.8],[3.91,6.98],
    [3,6.98],[3,6.48],[2.9,6.42],[2.9,6.32],[3.04,6.22],[3.06,4.7],[3.08,3.2],[3.1,1.5],[3.08,-.4]];
  const shell = new THREE.LatheGeometry(course.map(([r,h]) => new THREE.Vector2(r,h)), 26, Math.PI/2-.16, Math.PI+.32);
  b.geo('brick', shell, x, 0, z, 0, true, 0, 0, true);
  b.geo('roof', new THREE.ConeGeometry(4.23, 1.9, 26, 2, false, Math.PI/2-.045, Math.PI+.09), x, 7.81, z);
}

// The broken west walk of the atrium survives as a single curved return.
// A swept, rounded crest sheds water down into a bank of soil at its foot.
export function atriumReturn(b:Builder) {
  const line = new THREE.CatmullRomCurve3([
    [-22.28,.32,-39.26],[-22.19,1.19,-38.28],[-22.11,1.48,-36.8],
    [-21.95,1.35,-35.7],[-22.02,2.43,-33.4],[-21.9,2.63,-31.2],
    [-21.5,2.38,-30.05],[-20.45,1.61,-29.55],[-19.3,1.39,-29.48],
    [-18.57,.77,-29.5],[-18.05,.23,-29.58]
  ].map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const a=new Acc();
  for(const m of ['rubble','soil'] as const){
    let prev:THREE.Vector3[]=[];
    const n=36;
    for(let i=0;i<=n;i++){
      const t=i/n, c=line.getPoint(t), d=line.getTangent(t);
      const side=new THREE.Vector3(d.z,0,-d.x).normalize();
      const r=(.415+.022*Math.sin(i*1.36))*Math.min(1,.34+Math.min(i,n-i)*.33);
      const h=m==='soil' ? .19+.084*Math.sin(i*.9)+.034*Math.sin(i*2.4):c.y+.037*Math.sin(i*2);
      const profile=m==='soil'?
        [[-2,-.29],[-1.58,h*.44],[-.7,h],[.7,h],[1.42,h*.53],[1.96,-.29]]:
        [[-1.18,-.58],[-1.04,h*.39],[-1,h*.71],[-.92,h-Math.min(.1,h*.21)],[-.71,h-.021],[-.29,h+.046],
        [.32,h+.053],[.71,h-.008],[.92,h-Math.min(.083,h*.2)],[.98,h*.71],[1.08,h*.39],[1.16,-.58]];
      const next=profile.map(([u,y])=>new THREE.Vector3(c.x,y,c.z).addScaledVector(side,u*r));
      const centre=new THREE.Vector3(c.x,h*.28,c.z);
      for(let j=0;j<next.length;j++){
        const k=(j+1)%next.length;
        if(i)a.quad(m,prev[j],next[j],next[k],prev[k]);
        if(i===0)a.tri(m,centre,next[j],next[k]);
        if(i===n)a.tri(m,centre,next[k],next[j]);
      }
      prev=next;
    }
    a.flush(b,m==='rubble');
  }
}

// Lay the nave, side aisle and library as one connected surface, including
// the threshold. The paving follows the ground displacement at the site.
// Keep the terrain intact beneath it. The boundary of the rotated building
// cannot be represented by deleting axis-aligned terrain quads.
export function basilicaPaving(b: Builder, library: boolean) {
  if (b.mode === 'collide') return; // walk on the continuous terrain
  const positions:number[]=[], indices:number[]=[];
  const vertex = new THREE.Vector3();
  const cols = [-21,-13.6,-9.85,-5.97];
  const rows = [-63.93,-44.1,-41.08];
  const grid=(a:number,c:number,n:number) => Array.from({length:n},(_,i)=>a+i*(c-a)/n);
  const xs = [...grid(cols[0],cols[1],14),...grid(cols[1],cols[2],7),...grid(cols[2],cols[3],7),cols[3]];
  const zs = [...grid(rows[0],rows[1],37),...grid(rows[1],rows[2],6),rows[2]];
  const edge=(a:number,c:number)=>{
    const n=positions.length/3;
    for(const v of [a,c]) positions.push(positions[3*v],positions[3*v+1]-.41,positions[3*v+2]);
    indices.push(c,a,n,c,n,n+1);
  };
  const pave=(x:number,z:number)=>{
    field(x,0,z,'ground',vertex);
    const wear=.011*Math.sin(.84*z+1.57*x)*Math.sin(x*2.4-z*.67);
    positions.push(x+vertex.x,vertex.y+.074+wear,z+vertex.z);
  }
  for(const z of zs) for(const x of xs) pave(x,z);
  // Continue the paving round the apse from the same row as the nave,
  // sharing edge vertices so no strip of soil shows behind the altar.
  let prev=0;
  for(let j=1;j<=7;j++){
    const first=positions.length/3;
    for(let i=0;i<=14;i++){
      const t=j/7, a=(i-7)*1.35/7;
      pave(xs[i]*(1-t)+(-17+3.45*Math.sin(a))*t,rows[0]-3.45*t*Math.cos(a));
      if(i>0) indices.push(first+i-1,prev+i-1,first+i, first+i,prev+i-1,prev+i);
    }
    prev=first;
  }
  for(let j=0;j<zs.length-1;j++) {
    const span=j>=37?14:library?28:21;
    for(let i=0;i<span;i++){
      const a=j*xs.length+i,c=a+1,d=a+xs.length,e=d+1;
      indices.push(a,d,c,c,d,e);
      if(!i)edge(a,d);
      if(i===span-1)edge(e,c);
      if(!j && i>=14)edge(c,a);
      if(j===zs.length-2 || (j===36 && i>=14))edge(d,e);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  b.add(g,'slab',undefined,false,true,true);
  g.dispose();
}
