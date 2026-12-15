import { BoxGeometry, Vector3 as V } from 'three';
import { Acc, Frame } from '../arch/kit';
import { type Builder, DETAIL, rng } from '../builder';

// A fragment of aggregate or limestone, embedded on a broad fractured
// bed. Weathering leaves one steep broken face and a shallow shoulder.
export function spall(a:Acc,c:V,w:number,h:number,d:number,seed:number){
  const random=rng(seed);
  const start=random()*6.28;
  const m=random()<.35?'block':'limestone';
  const lip=Array.from({length:5},(_,i)=>{
    const t=start+1.257*i+random()*.38;
    const x=w*Math.cos(t),z=d*Math.sin(t);
    const y=h*(.47+random()*.38);
    const k=.58+random()*.31;
    return [c.clone().add(new V(x*.86,-h,z*.86)),
      c.clone().add(new V(x,h*(random()-.6)*.58,z)),
      c.clone().add(new V(k*x,y,k*z))];
  });
  for(let i=0;i<5;i++){
    const p=lip[i],q=lip[(i+1)%5];
    a.quad(m,p[0],q[0],q[1],p[1],c);
    a.quad(m,p[1],q[1],q[2],p[2],c);
    if(i>0 && i<4){
      a.tri(m,p[2],q[2],lip[0][2],c);
      a.tri(m,p[0],q[0],lip[0][0],c);
    }
  }
}

// The walls are fractured across their thickness. A continuous buried
// core rises to a staggered last bed with independent losses on each
// face. The ends and sides use the very same edges as the exposed core.
export function bathWall(b:Builder,a:Acc,hall:Frame,u:number,v:number,U:number,endV:number,
    h:number,end:number,thick:number){
  const L=Math.hypot(U-u,endV-v),dx=(U-u)/L,dz=(endV-v)/L;
  const at=(x:number,y:number,z:number)=>hall.p(u+dx*x-dz*z,y,v+dz*x+dx*z);
  const origin=at(L/2,0,0),axis=at(L,0,0).sub(origin);
  const seed=Math.floor(13107*origin.x+992*origin.z);
  const random=rng(seed);
  const n=Math.max(3,Math.ceil(L/.44));
  const breach=.26+.48*random(),loss=Math.min(1.45,.51*(h+end)*random());
  const tilt=(random()-.5)*.21;
  const heights=Array.from({length:n+1},(_,j)=>{
    const t=j/n;
    const drop=loss*Math.exp(-(((t-breach)*5)**2));
    const height=h+(end-h)*t+(.37*(random()-.5)-drop)*Math.sin(Math.PI*t);
    return Math.max(.32,.18*Math.round(height/.18));
  });
  if(b.mode!=='render'){
    // A stepped collision profile follows the breach down to the toe.
    for(let j=0;j<n;j++){
      const y=(heights[j]+heights[j+1])/2;
      const p=at(L*(j+.5)/n,(y-.38)/2,0);
      b.collide(new BoxGeometry(L/n,y+.38,thick)
        .rotateY(-Math.atan2(axis.z,axis.x)).translate(p.x,p.y,p.z));
    }
    if(b.mode==='collide')return;
  }
  const detail=rng(seed+171);
  const step=(j:number)=>{
    const t=j/n,x=t*L,y=heights[j];
    const lean=tilt*t+.032*Math.sin(4*x);
    const width=thick*(.46+.09*random());
    const edge=j===0?1:j===n?-1:0;
    const crest=(side:number)=>at(x+edge*.126,y-.13*random(),lean+side*width*.49);
    const lip=(side:number)=>at(x+edge*.054,y-.18-random()*.115,lean+side*width*.93);
    return [at(x,-.46,width+.06),at(x,.05,width),lip(1),crest(1),
      crest(-1),lip(-1),at(x,.05,-width),at(x,-.46,-width-.06)];
  };
  let prev=step(0);
  const cap=(q:V[],x:number)=>{
    const c=at(x,.1,0),inside=at(L/2,.13,0);
    for(let i=0;i<q.length;i++)a.tri('rubble',q[i],q[(i+1)%q.length],c,inside);
  };
  cap(prev,0);
  for(let j=1;j<=n;j++){
    const q=step(j),core=at((j-.5)*L/n,.1,0);
    for(let k=0;k<7;k++){
      a.quad('rubble',prev[k],q[k],q[k+1],prev[k+1],core);
    }
    if(!DETAIL.mid || j%2===0){
      const p=q[3].clone().lerp(q[4],detail()).addScaledVector(hall.y,-.046);
      spall(a,p,.13+detail()*.13,.092+detail()*.16,.19,seed+j);
      if(!DETAIL.mid && j%3!==0){
        const i=detail()<.5?2:5;
        spall(a,q[i].clone().lerp(prev[i],.53).lerp(core,.13),.154,.136,.144,seed+773*j);
      }
    }
    prev=q;
  }
  cap(prev,L);
}
