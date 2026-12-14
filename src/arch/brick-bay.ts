import { DETAIL, type Builder } from '../builder';
import { Acc, Frame } from './kit';

// One wall surface from the crown down to the worn edge. Both faces
// meet the reveal directly. No independent ring or trim on the curve.
export function brickBay(b:Builder,f:Frame,cx:number,z:number,base:number,
    span:number,h:number,depth:number,width:number,spring:number,face:'rubble'|'plaster'|'brick',
    joint?: {foot:number, left?:number, right?:number} | 'returns') {
  const sill=joint==='returns' ? undefined : joint;
  if(b.mode==='collide')return;
  const a=new Acc(),r=width/2, d=depth/2;
  const deep=depth>2;
  const count=deep?(DETAIL.mid?24:42):(DETAIL.mid?12:22);
  const phase=cx*.71+z*1.49;
  const point=(x:number,y:number,w:number)=>f.p(cx+x,base+y,z+w);
  // Joined window bays use a common wall coordinate for the waviness.
  const plane=(x:number,y:number)=>.022*Math.cos((sill ? (cx+x)*2.87 : phase+x*2.87)+y*1.66);
  const edge=(x:number,y:number,sign:number)=>point(x,y,sign*d+plane(x,y));
  function section(i:number){
    const t=i*Math.PI/count, X=-Math.cos(t), Y=Math.sin(t);
    const radius=r+Y*(.023*Math.sin(phase+3*t)-.045*Y);
    const at=(rad:number,sign:number,lip=0)=>{
      const x=rad*X, y=spring+rad*Y;
      return point(x,y,plane(x,y)+sign*(d-lip));
    };
    return {line:[at(radius+.018,-1),at(radius,-1,.028),
      at(radius,1,.027),at(radius+.018,1)],
      top:[edge((radius+.018)*X,h,-1),edge((radius+.018)*X,h,1)]};
  }
  let prev=section(0);
  for(let i=1;i<=count;i++){
    const next=section(i),t=(i-.5)*Math.PI/count;
    const back=point(-(r+.12)*Math.cos(t),spring+(r+.12)*Math.sin(t),0);
    for(let j=1;j<4;j++)a.quad(face,prev.line[j-1],prev.line[j],next.line[j],next.line[j-1],back);
    for(const k of [0,1]){
      const j=3*k;
      a.quad(face,prev.line[j],next.line[j],next.top[k],prev.top[k],back);
    }
    prev=next;
  }
  const left=-span/2-(sill?.left??0), right=span/2+(sill?.right??0);
  for(const sign of [-1,1]){
    const end=section(sign<0?0:count);
    const inside=point(sign*(r+span*.5)*.5,spring*.6,0);
    const x=sign<0 ? left : right;
    if(deep || joint==='returns'){
      // Close exposed ends of gates and cross walls at the spring line.
      for(const [l,H] of [[0,spring],[spring,h]])
        a.quad(face,edge(x,l,-1),edge(x,H,-1),edge(x,H,1),edge(x,l,1),inside);
    }
    for(const k of [0,1]){
      const side=2*k-1;
      const outer=edge(x,spring,side), inner=end.line[k*3];
      a.quad(face,outer,inner,end.top[k],edge(x,h,side),inside);
      const root=edge(sign*(r+.018),0,side);
      a.quad(face,edge(x,0,side),root,inner,outer,inside);
      a.quad(face,root,inner,end.line[1+k],edge(sign*r,0,side),inside);
    }
    a.quad(face,edge(sign*r,0,-1),edge(sign*r,0,1),end.line[2],end.line[1],inside);
  }
  if(sill){
    // Continue the two wall skins down from the exact jamb vertices.
    // Matching only the two ends of the sill leaves cracks after bending.
    const low=sill.foot-base, core=point(0,low/2,0);
    const cuts=[left,-r-.018,-r,r,r+.018,right];
    for(const side of [-1,1])for(let i=1;i<cuts.length;i++){
      const x=cuts[i-1], X=cuts[i];
      a.quad(face,edge(x,0,side),edge(X,0,side),edge(X,low,side),edge(x,low,side),core);
    }
    a.quad(face,edge(-r,0,-1),edge(-r,0,1),edge(r,0,1),edge(r,0,-1),core);
  }
  a.flush(b);
}
