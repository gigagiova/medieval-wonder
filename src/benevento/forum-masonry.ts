import { BoxGeometry, Vector3 as V } from 'three';
import { Acc, Frame } from '../arch/kit';
import { type Builder, DETAIL, rng } from '../builder';

// Tangent to both adjoining faces. The quadratic passes inside the
// surveyed outline and shares its endpoints with the straight beds.
export function wornTurn(prev:V,corner:V,next:V,r:number) {
  const toward=(q:V)=>corner.clone().lerp(q,Math.min(.32,r/corner.distanceTo(q)));
  const a=toward(prev),b=toward(next);
  return [a,a.clone().lerp(b,.5).lerp(corner,.5),b];
}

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
  const reach=Math.min(.23,.38*L/n);
  // Roll each exposed end through a narrow extra section. Use the same
  // crest on both returns, so even a steep fracture has no pointed fin.
  const step=(j:number,tip=false)=>{
    const t=j/n,x=t*L;
    const edge=j===0?1:j===n?-1:0;
    const lean=tilt*t+.044*Math.sin(4*x);
    const width=thick*(.46+.04*Math.sin(seed+x*7));
    const y=heights[j], depth=Math.min(.36,y*.61);
    const side=(sign:number)=>{
      const chip=.5+.5*Math.sin(seed+7*x+sign);
      const rim=(level:number,scale:number,cut:number)=>{
        const f=Math.max(0,level/y);
        const retreat=tip?(.06+.15*chip)*scale:1;
        return at(x+edge*reach*(retreat+cut),
          level-(tip?.39*depth*f:0),
          lean*f+sign*width*scale*(tip?.58:1));
      };
      return [rim(-.46,1.09,0),rim(.04,1,0),
        rim(y-depth,.97,.14),rim(y-depth*(.32+.16*chip),.78,.39),
        rim(y-depth*.12*chip,.37,.71)];
    };
    return [...side(1),...side(-1).reverse()];
  };
  const cap=(q:V[])=>{
    const c=q[1].clone().lerp(q[8],.5);
    const inside=at(L/2,.13,0);
    for(let i=0;i<q.length;i++)a.tri('rubble',q[i],q[(i+1)%q.length],c,inside);
  };
  const join=(p:V[],q:V[],core:V)=>{
    for(let k=0;k<q.length-1;k++)a.quad('rubble',p[k],q[k],q[k+1],p[k+1],core);
  };
  let prev=step(0);
  const start=step(0,true);
  cap(start);
  join(start,prev,at(reach*1.5,.1,0));
  for(let j=1;j<=n;j++){
    const q=step(j),core=at((j-.5)*L/n,.1,0);
    join(prev,q,core);
    if(!DETAIL.mid || j%2===0){
      const p=q[4].clone().lerp(q[5],detail()).addScaledVector(hall.y,-.075);
      spall(a,p,.12+detail()*.11,.08+detail()*.14,.16,seed+j);
      if(!DETAIL.mid && j%3!==0){
        const i=detail()<.5?3:6;
        spall(a,q[i].clone().lerp(prev[i],.53).lerp(core,.09),.154,.136,.144,seed+773*j);
      }
    }
    prev=q;
  }
  const last=step(n,true);
  join(prev,last,at(L-reach*1.5,.1,0));
  cap(last);
}
