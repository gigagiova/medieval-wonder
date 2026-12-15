// Late antique polygon at the east pier. All elevations are relative
// to the gate, including the wall entrance, not to the sloping field.
import { Vector3 as V } from 'three';
import { Acc, box, coppo, Frame, withStream } from '../arch/kit';
import { wornTurn } from './forum-masonry';
import { stroke } from '../arch/workshop';
import { stoneFace } from '../arch/stone-face';
import { DETAIL, type Builder } from '../builder';
import { SACRAMENTI_WALK as floor, SACRAMENTI_ENTRY as entry } from './sacramenti-dimensions';

// Five mapped corners of way 423814415 in the arch frame and two
// returns bedded into the outer face of the curtain.
const trace=[[7.04,1.16],[7.227,3.587],[7.305,7.104],[9.102,8.823],
  [11.21,7.622],[9.988,3.916],[10.18,1.23]];
const up=new V(0,1,0);
const centre=new V(entry,0,4.65);
const local=Frame.facade(0,0,1,0,0,1);
const outline=trace.map(([x,z])=>new V(x,0,z));
const inner=(p:V)=>new V(entry+(p.x-entry)*.71,0,1.23+(p.z-1.23)*.92);

// The lower mass has a slight batter and bonded corners. Reused
// limestone alternates across each angle, broken by tile levelling beds.
function shaft(a:Acc){
  const beds=[-2.8,-.42,.22,.87,1.41,1.94,2.51,3.06,3.23,3.72,4.23,
    4.79,5.25,5.76,6.25,6.41,6.9,7.38,7.92,8.34,8.65,floor];
  // A broad worn nose and shoulders, with the rear bedded in the wall.
  // Curve the courses continuously across the turn, without vertical
  // seams that would make a stack of tiny blocks at every bend.
  const ring=outline.flatMap((p,i)=>{
    if(i<2 || i>4)return [p];
    return wornTurn(outline[i-1],p,outline[i+1],i===3?.66:.5);
  });
  const rows=beds.map((y,j)=>ring.map((p,i)=>{
    const foot=Math.max(0,(3.1-y)*.054);
    const phase=p.x*2.6+p.z*1.72;
    const projection=foot+(j===19?.065:j===20?.14:j===21?.105:.053*Math.sin(phase+j*1.83))
      +.055*Math.sin(phase*.56+y*1.4);
    const dir=p.clone().sub(centre).normalize();
    return p.clone().addScaledVector(dir,projection).setY(y+(j===21?0:.044*Math.sin(phase+j*1.25)));
  }));
  for(let i=0;i<ring.length;i++){
    const k=(i+1)%ring.length;
    const length=ring[i].distanceTo(ring[k]);
    const out=ring[k].clone().sub(ring[i]).cross(up).normalize();
    for(let j=1;j<rows.length;j++){
      const band=j===8||j===15;
      const n=band||length<.62?1:Math.max(2,Math.round(length/.84)+(j%2));
      const fraction=(m:number)=>m===0||m===n?m/n:
        (m+.16*Math.sin(3*m+5*j+i)+(j%2?.16:-.16))/n;
      const point=(r:number,m:number)=>rows[r][i].clone().lerp(rows[r][k],fraction(m));
      for(let m=0;m<n;m++){
        const p=point(j-1,m),q=point(j-1,m+1),r=point(j,m+1),s=point(j,m);
        const quoin=(m===0 && j%2===0)||(m===n-1 && j%2===1);
        if(length<.62)a.quad(band?'brick':'limestone',p,q,r,s);
        else if(!band && (j<=4 || j>=20 || quoin && j%5!==1))
          stoneFace(a,p,q,r,s,out,1261*i+23*j+m,1.42);
        else a.quad(band?'brick':Math.sin(j*.76+i*4+m*.5)>.46?'rubble':'curtain',p,q,r,s);
      }
    }
    a.tri('rubble',rows.at(-1)![i],rows.at(-1)![k],centre.clone().setY(floor),centre);
  }
}

// A low masonry sill carries a timber gallery. The entrance in the
// rear face lines up with the break in the wall parapet.
function room(body:Acc,trim:Acc){
  const H=floor+2.61;
  for(let i=0;i<outline.length-1;i++){
    const p=outline[i],q=outline[i+1];
    const span=p.distanceTo(q),dx=(q.x-p.x)/span,dz=(q.z-p.z)/span;
    const f=Frame.facade(p.x,p.z,dx,dz,-dz,dx,floor);
    const next=inner(q),prev=inner(p);

    // Carry the eased shoulder of the shaft up to the gallery sill.
    // Split the outer face along the curve and retain the inner reveal.
    const course=(y:number)=>{
      const R=next.clone().setY(floor+y),L=prev.clone().setY(floor+y);
      const end=(j:number)=>j<2 || j>4 ? [outline[j].clone().setY(floor+y)] :
        wornTurn(outline[j-1],outline[j],outline[j+1],j===3?.51:.4)
          .map(v=>v.setY(floor+y));
      return [...end(i).slice(-2),...end(i+1).slice(0,2),R,L];
    };
    const low=course(-.14),high=course(.98);
    const core=f.p(span/2,.42,-.2);
    for(let k=0;k<low.length;k++){
      const j=(k+1)%low.length;
      body.quad('rubble',low[k],low[j],high[j],high[k],core);
      body.tri('rubble',high[k],high[j],f.p(span/2,.98,-.2),core);
    }
    const n=Math.ceil(span/.85);
    for(let j=0;j<n;j++)
      box(trim,'limestone',f,(j+.5)*span/n,.99,-.19,span/(2*n),.106,.294,.014);
    // Broad masonry jambs leave recessed openings under the plate.
    const w=Math.min(.63,span*.19);
    for(const side of [0,1]){
      const x=side?span-w/2:w/2;
      box(body,'rubble',f,x,1.78,-.24,w/2+.024,.78,.267,.012);
      for(let j=0;j<4;j++)if((j+i+side)%3!==0)
        box(trim,'limestone',f,x,1.25+j*.368,-.045,w/2+.02,.185,.121,.015);
      box(trim,'wood',f,side?span-w:w,1.83,-.285,.088,.78,.15,.008);
    }
    box(trim,'wood',f,span/2,2.51,-.196,span/2+.12,.13,.26,.008);
    box(trim,'wood',f,span/2,2.72,-.16,span/2+.07,.084,.21,.007);
    if(span>3)box(trim,'wood',f,span/2,1.8,-.19,.108,.81,.134,.009);
    for(const x of [.27,span-.27]){
      const sign=x<1?1:-1;
      stroke(trim,'wood',[f.p(x,1.87,-.38),f.p(x+sign*.69,2.48,-.36)],.105,.097,4);
    }
  }
  // Boards laid across short joists. Scribe each end to the two
  // splayed faces and taper the last boards into the polygonal nose.
  const edgeAt=(z:number,side:number)=>{
    const chain=side<0?outline.slice(0,4):outline.slice(3).reverse();
    const j=chain.findIndex(p=>p.z>=z);
    const p=chain[j-1],q=chain[j];
    return p.x+(q.x-p.x)*(z-p.z)/(q.z-p.z)-side*.23;
  };
  for(let j=0;j<22;j++){
    const z=1.57+j*.303;
    const row=(y:number)=>[[-1,z],[1,z],[1,z+.296],[-1,z+.296]]
      .map(([side,v])=>new V(edgeAt(v,side),floor+y,v));
    trim.hexa('wood',[...row(-.056),...row(.041+.007*Math.cos(j*5))],true,true);
  }
  // Across the rear only the head beam and jambs span the threshold.
  for(const sign of [-1,1]){
    box(body,'rubble',local,entry+sign*1.22,floor+1.23,1.52,.34,1.3,.285,0,true);
    box(trim,'wood',local,entry+sign*.868,floor+1.22,1.51,.084,1.23,.22);
  }
  box(trim,'wood',local,entry,H-.08,1.54,1.74,.156,.34);
}

// A short ridge with hips returning to the point of the tower. Each
// pitch has a board soffit, exposed rafters and rounded tile covers.
function roof(a:Acc){
  const eaves=outline.map(p=>new V(p.x+(p.x<8?-.44:p.x>9.5?.44:0),
    floor+2.79+.033*Math.sin(2*p.z),p.z+(p.z<2?-.53:p.z>7?.47:0)));
  const ridge=outline.map((_,i)=>i===0||i===6?new V(8.62,floor+3.84,2.91):new V(8.95,floor+3.87,6.61));
  for(let i=0;i<eaves.length;i++){
    const k=(i+1)%eaves.length;
    const p=eaves[i],q=eaves[k],r=ridge[k],s=ridge[i];
    const axis=q.clone().sub(p).normalize();
    const n=Math.ceil(p.distanceTo(q)/.29);
    const underside=(v:V)=>v.clone().addScaledVector(up,-.126);
    // Tiles, rafters and soffit all follow the same settled timber plate.
    const eave=(t:number)=>p.clone().lerp(q,t).addScaledVector(up,
      Math.sin(t*Math.PI)*(-.108+.04*Math.sin(9*t+i)));
    const crown=(t:number)=>s.clone().lerp(r,t);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const left=eave(j/n),right=eave((j+1)/n),a0=crown(j/n),a1=crown((j+1)/n);
      a.quad('roof',left,right,a1,a0,centre);
      a.quad('wood',underside(left),underside(right),underside(a1),underside(a0),a0.clone().add(up));
      a.quad('wood',left,right,underside(right),underside(left),centre.clone().setY(floor+2.7));
      const toe=eave(t),head=crown(t);
      if(j%2===0)stroke(a,'wood',[underside(toe),underside(head)],.085,.082,5);
      if(DETAIL.mid)continue;
      const courses=Math.ceil(head.distanceTo(toe)/.56);
      const radius=(f:number)=>.091*(1-f*(1-r.distanceTo(s)/p.distanceTo(q)));
      for(let l=0;l<courses;l++){
        const f=l/courses,F=(l+1)/courses;
        coppo(a,'roof',toe.clone().lerp(head,f-(l===0?.026+.013*Math.sin(j*2.32):.009)),toe.clone().lerp(head,F),up,axis,radius(f),radius(F)*.91);
      }
    }
    stroke(a,'roof',[p,s],.116,.12,6);
  }
  stroke(a,'roof',[ridge[0],ridge[3]],.142,.15,7);
}

export function sacramentiTower(b:Builder){
  withStream(423814415,()=>{
    const body=new Acc(),trim=new Acc();
    shaft(body);
    room(body,trim);
    body.flush(b,true,true);
    if(b.mode==='collide'||b.bakedCells)return;
    roof(trim);
    trim.flush(b,false,true);
  });
}
