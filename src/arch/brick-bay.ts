import { DETAIL, type Builder } from '../builder';
import { Acc, Frame } from './kit';

// One wall surface from the crown down to the worn edge. Both faces
// meet the reveal directly. No independent ring or trim on the curve.
export function brickBay(b:Builder,f:Frame,cx:number,z:number,base:number,
    span:number,h:number,depth:number,width:number,spring:number,face:'rubble'|'plaster'|'brick',
    joint?: {foot:number, left?:number, right?:number} | 'returns' | 'ruin', loss?:(x:number)=>number) {
  const sill=typeof joint==='object' ? joint : undefined;
  const broken=joint==='ruin';
  if(b.mode==='collide')return;
  const a=new Acc(),r=width/2, d=depth/2;
  const deep=depth>2;
  const count=deep?(DETAIL.mid?24:42):(DETAIL.mid?12:22);
  const phase=cx*.71+z*1.49;
  const point=(x:number,y:number,w:number)=>f.p(cx+x,base+y,z+w);
  // Joined window bays use a common wall coordinate for the waviness.
  const plane=(x:number,y:number)=>.022*Math.cos((sill ? (cx+x)*2.87 : phase+x*2.87)+y*1.66);
  const edge=(x:number,y:number,sign:number)=>point(x,y,sign*d+plane(x,y));
  // For an exposed ruin the last bed turns continuously from each
  // face onto the top. Its endpoints also form the rounded end returns.
  const lip=broken ? .083:.018;
  const crest=(x:number)=>{
    const drop=broken ? .11+.054*Math.cos(x*6+phase)+.038*Math.sin(9*x)
      +.28*(Math.abs(x)*2/span)**5+(loss?.(x)??0):0;
    return [edge(x,h-drop,-1),edge(x,h-drop,1)];
  };
  const ridge=(x:number)=>{
    const [l,r]=crest(x);
    const turn=(t:number)=>l.clone().lerp(r,t).addScaledVector(f.y,
      .18+.062*Math.cos(x*4.5+phase+t*3));
    return [l,turn(.16),turn(.68),r];
  };
  const closeTop=(x:number,X:number)=>{
    const p=ridge(x),q=ridge(X),core=point((x+X)/2,h-.8,0);
    for(let i=0;i<3;i++)a.quad(face,p[i],q[i],q[i+1],p[i+1],core);
  };
  function section(i:number){
    const t=i*Math.PI/count, X=-Math.cos(t), Y=Math.sin(t);
    const radius=r+Y*(.023*Math.sin(phase+3*t)-.045*Y);
    const at=(rad:number,sign:number,setback=0)=>{
      const x=rad*X, y=spring+rad*Y;
      return point(x,y,plane(x,y)+sign*(d-setback));
    };
    const x=(radius+lip)*X;
    return {x,line:[at(radius+lip,-1),at(radius,-1,broken ? .112:.028),
      at(radius,1,broken ? .112:.027),at(radius+lip,1)],top:crest(x)};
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
    if(broken)closeTop(prev.x,next.x);
    prev=next;
  }
  const left=-span/2-(sill?.left??0), right=span/2+(sill?.right??0);
  for(const sign of [-1,1]){
    const end=section(sign<0?0:count);
    const inside=point(sign*(r+span*.5)*.5,spring*.6,0);
    const x=(sign<0 ? left : right)-(broken?sign*.21:0);
    const top=crest(x);
    const foot=(side:number)=>point(sign*r,0,side*(d-(broken ? .112:0))+plane(sign*r,0));
    if(broken){
      closeTop(end.x,x);
      const rows=[0,spring,h].map(y=>{
        const [p,q]=y===h?top:[edge(x,y,-1),edge(x,y,1)];
        const nose=(t:number)=>p.clone().lerp(q,t).addScaledVector(f.x,
          sign*(.18+.03*Math.sin(2*y+t*4+phase)));
        return [p,nose(.17),nose(.79),q];
      });
      for(let j=1;j<rows.length;j++)for(let i=0;i<3;i++)
        a.quad(face,rows[j-1][i],rows[j-1][i+1],rows[j][i+1],rows[j][i],inside);
      const cap=ridge(x),endRow=rows[2];
      a.tri(face,cap[0],cap[1],endRow[1],inside);
      a.quad(face,cap[1],cap[2],endRow[2],endRow[1],inside);
      a.tri(face,cap[2],cap[3],endRow[2],inside);
    }else if(deep || joint==='returns'){
      // Close exposed ends of gates and cross walls at the spring line.
      for(const [l,H] of [[0,spring],[spring,h]])
        a.quad(face,edge(x,l,-1),edge(x,H,-1),edge(x,H,1),edge(x,l,1),inside);
    }
    for(const k of [0,1]){
      const side=2*k-1;
      const outer=edge(x,spring,side), inner=end.line[k*3];
      a.quad(face,outer,inner,end.top[k],top[k],inside);
      const root=edge(sign*(r+lip),0,side);
      a.quad(face,edge(x,0,side),root,inner,outer,inside);
      a.quad(face,root,inner,end.line[1+k],foot(side),inside);
    }
    a.quad(face,foot(-1),foot(1),end.line[2],end.line[1],inside);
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
