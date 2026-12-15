// Late antique polygon at the east pier. All elevations are relative
// to the gate, including the wall entrance, not to the sloping field.
import { Vector3 as V } from 'three';
import { Acc, box, coppo, Frame, withStream } from '../arch/kit';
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
  // Chamfer the point and shoulders, keeping a short bed across each
  // corner instead of carrying a knife edge through twenty courses.
  const ring=outline.flatMap((p,i)=>{
    if(i===0 || i===outline.length-1)return [p];
    const towards=(q:V)=>p.clone().addScaledVector(q.clone().sub(p).normalize(),.145);
    return [towards(outline[i-1]),towards(outline[i+1])];
  });
  const rows=beds.map((y,j)=>ring.map((p,i)=>{
    const foot=Math.max(0,(3.1-y)*.054);
    const projection=foot+(j===19?.065:j===20?.14:j===21?.105:.035*Math.sin(i*7+j*1.83));
    const dir=p.clone().sub(centre).normalize();
    return p.clone().addScaledVector(dir,projection).setY(y+(j===21?0:.044*Math.sin(i*4.3+j*1.25)));
  }));
  for(let i=0;i<ring.length;i++){
    const k=(i+1)%ring.length;
    const length=ring[i].distanceTo(ring[k]);
    const out=ring[k].clone().sub(ring[i]).cross(up).normalize();
    for(let j=1;j<rows.length;j++){
      const band=j===8||j===15;
      const n=band||length<.4?1:Math.max(2,Math.round(length/.84)+(j%2));
      const fraction=(m:number)=>m===0||m===n?m/n:
        (m+.16*Math.sin(3*m+5*j+i)+(j%2?.16:-.16))/n;
      const point=(r:number,m:number)=>rows[r][i].clone().lerp(rows[r][k],fraction(m));
      for(let m=0;m<n;m++){
        const p=point(j-1,m),q=point(j-1,m+1),r=point(j,m+1),s=point(j,m);
        const quoin=(m===0 && j%2===0)||(m===n-1 && j%2===1);
        if(!band && (length<.4 || j<=4 || j>=20 || quoin && j%5!==1))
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
    const ring=(h:number)=>[p,q,next,prev].map(v=>v.clone().setY(floor+h));
    body.hexa('rubble',[...ring(-.08),...ring(.98)],true,true);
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
    a.quad('roof',p,q,r,s,centre);
    a.quad('wood',underside(p),underside(q),underside(r),underside(s),s.clone().add(up));
    a.quad('wood',p,q,underside(q),underside(p),centre.clone().setY(floor+2.7));
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const toe=p.clone().lerp(q,t),head=s.clone().lerp(r,t);
      if(j%2===0)stroke(a,'wood',[underside(toe),underside(head)],.085,.082,5);
      if(DETAIL.mid)continue;
      const courses=Math.ceil(head.distanceTo(toe)/.56);
      const radius=(f:number)=>.091*(1-f*(1-r.distanceTo(s)/p.distanceTo(q)));
      for(let l=0;l<courses;l++){
        const f=l/courses,F=(l+1)/courses;
        coppo(a,'roof',toe.clone().lerp(head,f-.009),toe.clone().lerp(head,F),up,axis,radius(f),radius(F)*.91);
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
