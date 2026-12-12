import { stroke, shelter } from './workshop';
import { Acc, box, Frame, withStream } from './kit';
import { Builder, DETAIL, rng } from '../builder';
import type { MatName } from '../materials';

// Thin relief only, keyed to the face that carries it. Nothing in this layer
// can change a doorway, the lot boundary or the random stream of the roof.
function chip(a:Acc,f:Frame,m:MatName,u:number,z:number,size:number,r:()=>number) {
  const p=f.p(u,-.012,z), q=f.p(u+.2*size,.6*size,z+.2*size);
  let prev=f.p(u+size,-.06,z);
  const first=prev;
  for(let i=1;i<=5;i++) {
    const t=i*Math.PI*.4;
    const next=i===5?first:f.p(u+Math.cos(t)*size*(.6+.6*r()),-.045+r()*.057,z+Math.sin(t)*size*.72);
    a.tri(m,prev,q,next,p);prev=next;
  }
}

// A buried footing of salvaged blocks, seams of tile and the putlogs left
// when timber staging came down. A separate course on each side of the wall.
export function curtainRepairs(b:Builder,from:number[],to:number[],height:number,seed:number) {
  if(DETAIL.mid)return;
  const r=rng(seed+501), acc=new Acc();
  const dx=to[0]-from[0],dz=to[1]-from[1],L=Math.hypot(dx,dz);
  if(L<1)return;
  withStream(seed+784,()=>{
    for(const side of [-1,1]){
      const ox=-dz*side/L, oz=dx*side/L;
      const f=Frame.facade(from[0]+ox*1.25,from[1]+oz*1.25,dx/L,dz/L,ox,oz);
      // Rain-washed soil builds up irregularly at the foot of the wall.
      // Both margins overlap their hosts, even on sloping ground.
      const apron = (u:number)=>{
        const swell=.5+.31*Math.sin(1.7*u+seed)+.18*Math.sin(4.2*u+side);
        const width=.45+.27*swell;
        const h=.12+.19*swell;
        return [f.p(u,h,-.13),f.p(u,h*.88,.15), f.p(u,h*.47,width*.69), f.p(u,-.21,width)];
      };
      let prev=apron(-.06);
      const count=Math.ceil(L/.54);
      for(let j=1;j<=count;j++){
        const u=-.06+(L+.12)*j/count, next=apron(u);
        const inside=f.p(u,-.5,0);
        for(let k=1;k<prev.length;k++)
          acc.quad('soil',prev[k-1],prev[k],next[k],next[k-1],inside);
        prev=next;
      }
      let y=-.27;
      for(let j=0;j<3;j++){
        const h=.34+.28*r();
        for(let u=r()*.18;u<L-.21;){
          const len=Math.min(L-u,.48+r()*.96);
          const material=r()<.12?'marble':r()<.65?'block':'rubble';
          if(j===0||r()>.19*j)box(acc,material,f,u+len*.5,y+h*.5,-.04,len*.49,h*.48,.12+r()*.095,.024,true);
          if(j===0)for(let i=0;i<2;i++)chip(acc,f,r()>.36?'rubble':'brick',u+r()*len,.42+r()**2*.31,.046+.119*r(),r);
          u+=len;
        }
        y+=h;
      }
      for(let v=2+r()*.8;v<height-2.1;v+=1.8+r()){
        for(let u=r()*.4;u<L-.3;){
          const length=Math.min(L-u,.6+r()*1.45);
          if(r()>.26){
            const layer=v+.06*Math.sin(.8*u);
            box(acc,'brick',f,u+.5*length,layer,-.03,length*.495,.072,.105,.02,true);
            if(r()>.4)box(acc,'brick',f,u+.5*length,layer+.154,-.045,length*.49,.05,.092,.015,true);
          }
          u+=length;
        }
        for(let u=.65;u<L-.45;u+=1.15+r()*.62){
          box(acc,'wood',f,u,v+.47,.022,.088,.094,.092+(r()<.23?.24:0),.019);
          box(acc,'rubble',f,u,v+.63,-.052,.23,.069,.151,.022,true);
        }
      }
    }
    acc.flush(b);
  });
}

export function thresholds(acc:Acc,f:Frame,L:number,seed:number,door:[number,number]) {
  if(DETAIL.mid)return;
  const r=rng(seed+193);
  withStream(seed+533,()=>{
    // Patches rather than a uniform line of debris. Fragments sink through
    // the surface so a few centimetres of slope do not leave them in the air.
    for(let q=0;q<Math.min(5,L*.55);q++){
      const anchor=.3+r()*(L-.6);
      if(anchor>door[0]-.22 && anchor<door[1]+.22) continue;
      for(let i=0;i<10;i++)chip(acc,f,i<4?'brick':'rubble',anchor+(r()-.5)*.72,.12+r()**2*.62,.03+r()*.095,r);
      box(acc,'rubble',f,anchor,.16,-.08,.28,.18,.18,.028);
    }
    for(const side of [0,1]){
      const u=door[side]+(side===0?-.13:.13);
      if(u<.17||u>L-.17)continue;
      for(let j=0;j<5;j++){
        if(r()<.25)continue;
        box(acc,j===0?'block':'brick',f,u,.18+j*.345,-.065,.127,.148,.135,.014);
      }
    }
  });
}

/** Split oak shutters swung back against the wall of a shop. Fixed hardware
 * follows the same façade displacement as the battens and individual planks. */
export function openLeaves(b:Builder,f:Frame,L:number,u:number,w:number,seed:number) {
  if(DETAIL.mid)return;
  const acc=new Acc(),r=rng(seed*13);
  withStream(seed+701,()=>{
    for(const side of [-1,1]){
      const edge=u+side*(w*.5+.05);
      if(edge<.62||edge>L-.62)continue;
      const width=w*.49;
      const leaf=new Frame(f.p(edge,0,.08), f.x.clone().multiplyScalar(side).addScaledVector(f.z,.06+r()*.21),f.y,f.z);
      for(let i=0;i<5;i++){
        const p=width*(i+.5)/5;
        const top=1.47+Math.sqrt(Math.max(0,width*width-(width-p)**2))-.04;
        box(acc,'wood',leaf,p,.07+top*.5,0,width*.096,top*.5,.032,.005);
      }
      for(const y of [.29,1.24]){
        box(acc,'wood',leaf,.5*width,y,.042,.48*width,.064,.029,.005);
        box(acc,'iron',leaf,.32*width,y,.071,.38*width,.028,.012,.002);
        box(acc,'iron',leaf,0,y,.01,.036,.101,.052,.004);
        for(let i=0;i<3;i++)box(acc,'iron',leaf,.05+i*.14,y,.087,.013,.016,.01,.003);
      }
    }
    if(L>3.4) shelter(acc,f,u,2.98,Math.min(3.2,2*u-.06,2*(L-u)-.06),1.23,seed);
    for(const side of [-1,1]) {
      const x=u+side*(w*.5+.11);
      for(let j=0;j<5;j++) box(acc,j===0||j===4?'block':'brick',f,x,.16+j*.29,-.025,.152,.139,.15,.012);
      box(acc,'slab',f,x,1.45,.023,.229,.077,.191,.009);
      stroke(acc,'wood',[f.p(x+side*.29,2.19,.015),f.p(x+side*.29,2.76,.66)],.047);
    }
    thresholds(acc,f,L,seed,[u-w*.5,u+w*.5]);
    acc.flush(b);
  });
}
