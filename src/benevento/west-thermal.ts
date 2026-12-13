import type { Vector3 } from 'three';
import { Acc, Frame } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import type { WestSite } from './west-plan';

const { sin, cos, PI, min, max } = Math;
const hollow = (x:number) => Math.exp(-x*x);
type Section = {u:number; v:number; nx:number; nz:number; h:number; hood?:number; sill?:number};

// Interpretative service rooms around the lost baths. The curve, its two legs
// and the remains of the conch share a single strip of masonry. The second
// chamber borrows the first one's flank, sometimes pierced by a furnace throat.
// Compare the hypocaust described in Vitruvius V.10 and docs/benevento/MODESTUS.
export function thermalRuin(b:Builder,p:WestSite) {
  const random=rng(p.seed ^ 0x457614f);
  const hand=random()<.5 ? -1 : 1;
  const c=cos(p.ry), s=sin(p.ry);
  const f=Frame.facade(p.x,p.z,hand*c,-hand*s,s,c);
  const phase=2*PI*random();
  const W=p.w/2-1.28, D=p.d/2-1.28;
  const radius=min(3.54,W*(.38+.19*random()));
  const centre=-W+radius, right=centre+radius, back=-D+radius;
  const depth=D-back;
  const broad=random()<.51;
  const collapsed=random()<.32;
  const hood=collapsed ? 0 : random()<.82 ? .54+.53*random() : 0;
  const spring=collapsed?1.12+random()*.82:2.79+1.55*random();
  const wingH=collapsed?3.3+random()*1.74:1.35+random()*2.04;
  const mouth=back+depth*(.45+.11*random());
  const bore=broad ? .9+.3*random() : .33+.13*random();
  const arch=broad?1.77:.38;
  const leftEnd=D-(broad ? .12 : .37)*random()*depth;
  const wingBack=back-.18-.38*random(), corner=.68+.65*random();
  const wingFront=D-.18*depth*random();
  const returnL=min(W-right-corner-2.62,(W-right)*(.24+random()*.29));
  const highEnd=random()<.35;
  const sink=.77+.63*random();
  const lip=.1+.09*random();
  const height=(x:number)=>spring*(.86+.14*sin(x*3.7+phase))+.37-.68*hollow((x-.66)*3);
  const wingTop=(t:number)=>max(.7,wingH*(.88+.16*sin(phase+t*5))-.67*hollow((t-.42)*4));
  const west=(v:number)=> {
    const t=(v-back)/(leftEnd-back);
    return max(.64,height(0)*(1-t)+t*(highEnd?3.64:.79)-sink*hollow((t-.57)*3.4));
  };
  const east=(v:number)=> {
    const t=(v-back)/depth;
    const rise=arch+bore+.57+.18*cos(3*t+phase);
    return max(.8,height(1)*(1-t)+t*(highEnd?1.09:2.3),rise-1.64*max(0,Math.abs(v-mouth)-bore));
  };
  const exterior: MatName=random()<.62?'brick':'rubble';
  const lining=random()>.26;
  // Scoured break across the plaster, spanning several courses at a time.
  const worn=(u:number,v:number)=>.071*sin(u*3.7+v*2.25)+.043*cos(u*4.74-v*3.51+phase);
  const mid=DETAIL.mid;

  // Both distances and the collision mesh follow the same local axes.
  function build(proxy:boolean) {
    const a=new Acc();
    const face=(m:MatName,A:Vector3,B:Vector3,C:Vector3,E:Vector3)=>{
      if(hand>0)a.quad(m,A,B,C,E);
      else a.quad(m,A,E,C,B);
    };
    const thickness=.376;
    function course(q:Section) {
      const {u,v,nx,nz}=q, wear=worn(u,v);
      const lean=.041*sin(phase+u*1.21-v*1.62);
      const half=thickness+.161*wear;
      const crest=q.h+wear;
      const pair=(y:number,d:number,drift=0,shear=0)=>[
        f.p(u+nx*(d+drift),y+shear,v+nz*(d+drift)),
        f.p(u-nx*(d-drift),y-shear,v-nz*(d-drift))
      ];
      const bottom=q.sill??-.38;
      if(proxy)return [pair(bottom,half),pair(crest,half,lean)];
      const profile=[pair(bottom,q.sill==null?half+.063:half-.03)];
      const support=q.sill??.14;
      if(!mid && q.sill==null) {
        profile.push(pair(.08+wear*.38,half+.009));
        profile.push(pair(support+min((crest-support)*.52,.82+.2*sin(phase+u+v)+wear*1.38),half,lean*.5,wear*.18));
      }
      const r=min(lip,.18*(crest-support));
      profile.push(pair(crest-r,half-.018,lean,wear*.21));
      if(q.hood){
        // Only a crescent of the former vault, receding from one side
        // of the springing. Never leave islands of vault above a breach.
        for(let i=1,n=mid?1:4;i<=n;i++) {
          const theta=q.hood*i/n;
          const y=crest-r+r*i/n+radius*sin(theta);
          const d=half-.018-(i===n?r*.73:0);
          profile.push(pair(y,d,lean-radius*(1-cos(theta)),.25*wear));
        }
      } else profile.push(pair(crest,half-r*.8,lean,wear*.28));
      return profile;
    }
    type Row=ReturnType<typeof course>;
    function end(q:Row,start:boolean,from=0,to=q.length-1) {
      for(let j=from;j<to;j++){
        const l=start?0:1;
        face('brick',q[j][l],q[j][1-l],q[j+1][1-l],q[j+1][l]);
      }
    }
    function connect(A:Row,B:Row,wing:boolean,open:boolean) {
      const n=max(A.length,B.length)-1;
      const aLast=A[A.length-1], bLast=B[B.length-1];
      for(let j=0;j<n;j++){
        const earth=!proxy && !mid && !open && j===0;
        const surface=earth?'soil':wing?exterior:'brick';
        const l=A[j]??aLast, r=B[j]??bLast;
        const L=A[j+1]??aLast, R=B[j+1]??bLast;
        face(surface,l[0],L[0],R[0],r[0]);
        const wash=lining && !earth && !wing && !open && j===(mid?0:1);
        face(wash?'plaster':surface,r[1],R[1],L[1],l[1]);
      }
      face('rubble',aLast[0],aLast[1],bLast[1],bLast[0]);
      if(open)face('brick',A[0][0],B[0][0],B[0][1],A[0][1]);
    }
    // Exposed returns have lost their corners. Keep the same weathered
    // profile on the two cheeks and close the break with one inset face.
    function brokenEnd(q:Row,start:boolean,wing:boolean) {
      if(proxy || mid) return end(q,start);
      const drift=q[0][0].clone().sub(q[0][1]).normalize();
      const tip=q.map(([u,v],j)=>{
        const d=(start?-1:1)*hand*(.073-.021*sin(phase+j));
        const point=(a:Vector3,b:Vector3)=>{
          const x=a.clone().lerp(b,.14+.035*cos(j+phase));
          x.x-=d*drift.z;
          x.z+=d*drift.x;
          if(j===q.length-1)x.y-=.049;
          return x;
        };
        return [point(u,v),point(v,u)];
      });
      connect(start?tip:q,start?q:tip,wing,false);
      end(tip,start);
    }
    function sweep(wing:boolean,last?:Row){
      return (n:number,at:(t:number)=>Section,finish=false)=>{
        for(let i=last?1:0;i<=n;i++){
          const point=at(i/n), next=course(point);
          if(point.sill!=null){
            const q=course({...point,sill:undefined});
            // Seat the arch directly on the pier. The two upper surfaces
            // share vertices with the soffit at both spring lines.
            next.unshift(...q.slice(0,mid?1:2));
            end(next,false,0,mid?1:2);
          }
          if(last)connect(last,next,wing,false);
          else brokenEnd(next,true,wing);
          last=next;
        }
        if(finish)brokenEnd(last!,false,wing);
        return last!;
      };
    }
    const runs=(distance:number)=>proxy?1:Math.ceil(distance/(mid?1.39:.56));
    const room=sweep(false);
    room(runs(leftEnd-back),t=>{
      const v=leftEnd-(leftEnd-back)*t;
      return {u:-W,v,nx:-1,nz:0,h:west(v),hood:0};
    });
    room(proxy?9:mid?11:26,t=>{
      const x=-cos(t*PI), z=-sin(t*PI);
      const burn=t===1?0:hood*z*z*(.82+.18*sin(phase+5.5*t));
      return {u:centre+x*radius,v:back+z*radius,nx:x,nz:z,h:height(t),hood:burn};
    });
    const flank=(v:number):Section=>({u:right,v,nx:1,nz:0,h:east(v),hood:0});
    if(proxy && !broad)room(1,t=>flank(back+t*depth),true);
    else {
      const through=(t:number)=>flank(mouth+bore+t*(D-mouth-bore));
      let last=room(runs(mouth-bore-back),t=>{
        const q=flank(back+t*(mouth-bore-back));
        if(t===1&&!proxy) q.sill=arch;
        return q;
      },proxy);
      if(proxy)sweep(false)(1,through,true);
      else {
        last=last.slice(mid?1:2);
        for(let i=1,n=mid?6:16;i<=n;i++){
          const t=PI*i/n;
          const point=flank(mouth-bore*cos(t));
          point.sill=arch+bore*sin(t);
          const next=course(point);
          connect(last,next,false,true);
          last=next;
        }
        last.unshift(...course(through(0)).slice(0,mid?1:2));
        end(last,true,0,mid?1:2);
        sweep(false,last)(runs(D-mouth-bore),through,true);
      }
    }
    const wing=sweep(true);
    const wingW=W-right-corner, reach=wingFront-wingBack-2*corner;
    wing(runs(wingW),t=>({u:right+t*wingW,v:wingBack,nx:0,nz:-1,h:wingTop(t)}));
    wing(proxy?2:mid?3:6,t=>{
      const x=sin(t*PI/2), z=-cos(t*PI/2);
      return {u:W-corner+x*corner,v:wingBack+corner+z*corner,nx:x,nz:z,h:wingTop(1+.2*t)};
    });
    const sinkH=(t:number)=>max(.65,wingTop(1.2+t)*(1-.56*t)-.55*hollow((t-.6)*3));
    wing(runs(reach),t=>({u:W,v:wingBack+corner+reach*t,nx:1,nz:0,h:sinkH(t)}));
    wing(proxy?2:mid?3:6,t=>{
      const x=cos(t*PI/2), z=sin(t*PI/2);
      return {u:W-corner+x*corner,v:wingFront-corner+z*corner,nx:x,nz:z,h:sinkH(1)+.12*t};
    });
    wing(runs(returnL),t=>({u:W-corner-returnL*t,v:wingFront,nx:0,nz:1,h:max(.49,sinkH(1)+.12-.76*t)}),true);
    if(!proxy && !mid){
      // A broken edge of a heated floor. The deck has been carried off,
      // exposing traces of its close-spaced square tile supports. Most
      // of the surviving shafts are submerged in earth.
      const rubble=rng(p.seed+178);
      const u=broad?-W+.85:right-.87;
      const v=broad?back+.81:mouth-.59;
      for(let i=0;i<3;i++) for(let j=0;j<3;j++){
        if(rubble()<.13+.12*i)continue;
        const x=u+(broad?1:-1)*.57*i, z=v+.57*j;
        const top=.09+(.37-.082*i)*rubble(), twist=(rubble()-.5)*.21;
        const rim=(h:number,w:number)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([du,dv])=>
          f.p(x+w*(du+twist*dv)+h*twist,h+.013*du,z+w*(dv-twist*du)));
        const rings=[rim(-.16,.122),rim(top-.043,.103),rim(top-.032,.133),rim(top,.112)];
        for(let k=1;k<rings.length;k++)for(let m=0;m<4;m++){
          const n=(m+1)%4, a=rings[k-1], b=rings[k];
          face('brick',a[m],b[m],b[n],a[n]);
        }
        const t=rings[3];
        face('brick',t[3],t[2],t[1],t[0]);
      }
      // Spent tiles and core rubble gathered in the lee of the conch.
      for(let i=0;i<16;i++){
        const angle=.4+2.27*rubble(), r=radius-.48-rubble()**2*.85;
        const u=centre-cos(angle)*r, v=back-sin(angle)*r;
        const scale=.065+rubble()**2*.25;
        const tile=i%3===0, m=tile?'brick':'rubble';
        const points=Array.from({length:tile?4:6},(_,j)=>{
          const t=j*(tile?PI/2:PI/3)+angle, rho=scale*(.72+rubble()*.43);
          const dx=rho*cos(t), dz=rho*sin(t);
          const size=tile ? .91 : .42+.39*rubble();
          const y=.056+scale*(tile ? .22 : .67)+.23*dx;
          return [f.p(u+dx,-.22,v+dz),f.p(u+dx*size,y,v+dz*size)];
        });
        for(let j=0;j<points.length;j++){
          const [b0,b1]=points[j], [c0,c1]=points[(j+1)%points.length];
          face(m,b0,b1,c1,c0);
          if(j && j<points.length-1)a.tri(m,points[0][1],b1,c1,points[0][0]);
        }
      }
    }
    a.flush(b,proxy);
  }
  if(b.mode!=='render'){
    const mode=b.mode;
    b.mode='collide';
    build(true);
    b.mode=mode;
    if(mode==='collide')return;
  }
  build(false);
  p.ivy=[
    {u:hand*(-W-.38),v:back+(leftEnd-back)*.27,nx:-hand,nz:0,h:west(back+(leftEnd-back)*.27)*.75,width:min(2.7,(leftEnd-back)*.49)},
    {u:hand*(right+W-corner)/2,v:wingBack-.38,nx:0,nz:-1,h:wingTop(.5)*.78,width:min(3,(W-right-corner)*.76)},
    {u:hand*(W+.38),v:wingBack+corner+.24*(wingFront-wingBack-2*corner),nx:hand,nz:0,h:wingTop(1.44)*.7,width:min(2.75,.42*(wingFront-wingBack-2*corner))},
  ];
}
