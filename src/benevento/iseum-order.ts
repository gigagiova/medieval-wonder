import { Vector3 as V, BufferGeometry, Float32BufferAttribute, CylinderGeometry } from 'three';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { type Builder, DETAIL } from '../builder';
import type { MatName } from '../materials';
import { lucerna } from '../lights';
import { toWorldXZ } from '../displace';
import { markReadable } from './readables';

// A worn arris at each corner. A single turned section for the toes, die,
// shoulders and stone bed with no stacked cubes or internal caps.
type Course = [height:number, halfSpan:number, material:MatName];
function plinth(a:Acc, x:number, z:number, profile:Course[], depth=1) {
  const row=([y,r]:Course)=>{
    const ring:V[]=[];
    for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
      const notch=.06+.045*Math.sin(x*7+sx*9+sz*4+y*5);
      const chip=(u:number,v:number)=>new V(x+u+.011*Math.sin(y+v*11),y,z+v*depth+.015*Math.cos(y*6-u*7));
      // Enter and leave each chipped corner in perimeter order. Swapping
      // these points on alternate corners folds the cap back over itself.
      const side=chip(sx*r,sz*(r-notch)), end=chip(sx*(r-notch),sz*r);
      if(sx===sz) ring.push(side,end);
      else ring.push(end,side);
    }
    return ring;
  };
  let prev=row(profile[0]);
  for(let k=1;k<profile.length;k++){
    const [y,,mat]=profile[k],next=row(profile[k]);
    const inside=new V(x,(y+profile[k-1][0])/2,z);
    for(let j=0;j<8;j++){
      const t=(j+1)%8;
      a.quad(mat,prev[j],next[j],next[t],prev[t],inside);
      if(k===1)a.tri(mat,prev[t],prev[j],new V(x,profile[0][0],z),inside);
      if(k===profile.length-1)a.tri(mat,next[j],next[t],new V(x,y,z),inside);
    }
    prev=next;
  }
}

// The small clay vessel is nearly rigid. Register its moving flame and
// light at the exact wick, independently of the masonry displacement.
function ledgeLamp(b:Builder,x:number,y:number,z:number,yaw:number){
  if(b.mode==='collide')return;
  lucerna(b,x,y,z,yaw);
  const [wx,wz]=toWorldXZ(x+.07*Math.sin(yaw),z+.07*Math.cos(yaw),[0,0]);
  const flame=b.flames[b.flames.length-1];
  flame.pos.set(wx,b.absY!+y+.04,wz);
  b.lamps[b.lamps.length-1].pos.copy(flame.pos).y+=.05;
}

// The inscribed monuments themselves were just over three metres high.
// Here the pair survives on the two sides of the approach, framed against
// the pale podium rather than lost among pieces of generic fallen shafts.
export function obelisks(b:Builder) {
  const pedestals=new Acc();
  for(const side of [-1,1]){
    const x=-19+side*3.24,z=-7.38+.06*side,base=-.84;
    plinth(pedestals,x,z,[[-2.69,.79,'block'],[-1.82,.76,'block'],[-1.72,.74,'limestone'],
      [-1.63,.66,'block'],[-1.56,.52,'carvedMarble'],[-1.18,.48,'block'],[-1.12,.56,'limestone'],
      [-1.03,.62,'carvedMarble'],[-.97,.61,'block'],[base,.54,'block']]);
    const positions:number[]=[],uv:number[]=[];
    // Each long face receives its own column of signs. Between faces the
    // narrow bevels taper, chipped where the eastern stone has split.
    const ring=(y:number,r:number,damage=0)=>{
      const out:V[]=[];
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/2+side*.058,cs=Math.cos(angle),sn=Math.sin(angle);
        const nick=.015+.008*Math.sin(i*17+y*6+side)+damage*(i===2?.077:.013);
        for(const [u,v] of [[r,r-nick],[r-nick,r]])out.push(new V(
          x+u*cs-v*sn+side*.014*y,base+y+damage*.026*Math.sin(i*2.6),z+v*cs+u*sn-.012*y));
      }
      return out;
    };
    const vertex=(p:V,u=0,v=0)=>{positions.push(p.x,p.y,p.z);uv.push(u,v);};
    const courses=[[0,.31],[.11,.306],[.19,.249],[.23,.219],[.84,.205],[1.34,.196],
      [1.61,.193],[1.69,.19,side>0?1:.12],[1.86,.187],[2.3,.178],[2.76,.165],[2.83,.16],
      [side>0?3.088:3.14,side>0?.051:.018]];
    let lower=ring(0,.31);
    for(let k=1;k<courses.length;k++){
      const [y,r,breakage]=courses[k],upper=ring(y,r,breakage);
      for(let j=0;j<8;j++){
        const t=(j+1)%8, face=Math.floor(j/2);
        const carve=j%2===1&&k>=4&&k<=11;
        const u=carve?(face+.014)/4:0,v=carve?(face+.986)/4:0;
        const low=carve?(courses[k-1][0]-.23)/2.60:0,high=carve?(y-.23)/2.60:0;
        vertex(lower[j],v,low);vertex(upper[j],v,high);vertex(upper[t],u,high);
        vertex(lower[j],v,low);vertex(upper[t],u,high);vertex(lower[t],u,low);
        if(k===1){vertex(lower[j]);vertex(lower[t]);vertex(new V(x,base,z));}
        if(k===courses.length-1){vertex(upper[t]);vertex(upper[j]);vertex(new V(x+side*.014*y,base+y,z-.012*y));}
      }
      lower=upper;
    }
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();
    b.add(g,'granite',undefined,true,true,true);
    ledgeLamp(b,x-side*.236,base-.004,z+.408,.21*side);
    if(side<0)markReadable('obeliscus',x,base+1.11,z+.24,b.absY);
  }
  pedestals.flush(b,true,true);
}

// A bell capital grows from a bundle of papyrus. The stem and its spreading
// calyx share rings. The turned-back points of the sepals interrupt the rim.
export function papyrus(b:Builder,x:number,z:number,top:number,r:number,broken=false) {
  const order=new Acc(), sides=DETAIL.mid?12:24;
  const h=top-1.14,base=1.115;
  const rings:[number,number,MatName,number?][]=[
    [0,1.51,'block'],[.16,1.47,'carvedMarble'],[.21,1.21,'carvedMarble'],
    [.26,.97,'granite'],[.47,1,'granite'],[h*.42,1.03,'granite'],
    ...(broken?[[h-.18,.95,'granite'],[h,.91,'block']]:[
      [h-1.24,.86,'granite'],[h-1.18,.985,'carvedMarble'],[h-1.08,.98,'granite'],
      [h-1.02,.91,'carvedMarble'],[h-.92,.97,'granite',.22],
      [h-.63,1.14,'granite',.72],[h-.43,1.52,'granite',1],[h-.37,1.63,'carvedMarble'],
      [h-.31,1.59,'granite'],[h-.28,1.26,'carvedMarble']
    ]) as [number,number,MatName,number?][]
  ];
  let lower:V[]=[];
  rings.forEach(([y,rad,m,petal=0],k)=>{
    const u=y/h,xc=x+u*.041*Math.sin(x),zc=z+u*.044;
    const ring=Array.from({length:sides},(_,i)=>{
      const t=i*Math.PI*2/sides+.16*x;
      const vein=Math.cos(t*8+.31*x),crack=broken&&k===rings.length-1?.065*Math.sin(3*t)+.13*Math.cos(t):0;
      const radius=rad*r+vein*(.009+.025*petal)+.004*Math.sin(t*3+y);
      return new V(xc+radius*Math.cos(t),base+y+crack+.065*vein*petal,zc+radius*Math.sin(t));
    });
    const inside=new V(xc,base+(k?(y+rings[k-1][0])*.5:.1),zc);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      if(k)order.quad(m,lower[i],ring[i],ring[j],lower[j],inside);
      if(!k||k===rings.length-1)order.tri(m,ring[i],ring[j],new V(xc,base+y,zc),new V(xc,base+y+(k?-.48:.16),zc));
    }
    lower=ring;
  });
  if(!broken)withStream(Math.abs(Math.floor(x*109+z)),()=>{
    box(order,'carvedMarble',Frame.facade(x,z,1,0,0,1),0,top-.13,.04,r*1.15,.19,r*1.14,.018);
  });
  // Keep capitals and their slumped architrave in the same weathering field.
  order.flush(b);
  b.collideShape(new CylinderGeometry(.9*r,1.31*r,h,10).translate(x,base+h/2,z),'stone');
}

// Keep the bases and the sculpture placements in sync. Coordinates are
// relative to the Iseum's rigid foundation, including the statue seats.
export const SCULPTURE = [
  {id:'sphinx',x:-22.28,z:-11.77,y:1.61,s:.76,yaw:-Math.PI/2},
  {id:'sphinx',x:-15.74,z:-11.77,y:1.59,s:.71,yaw:-Math.PI/2-.07},
  {id:'isis',x:-19,z:-21.21,y:2.22,s:1.48,yaw:.035},
  {id:'pharaoh',x:-22.17,z:-20.57,y:1.62,s:1.22,yaw:.33}
] as const;

export function sanctum(b:Builder) {
  const seats=new Acc();
  for(const {id,x,z,y} of SCULPTURE){
    if(id==='isis'){
      plinth(seats,x,z,[[1.06,1.39,'limestone'],[1.34,1.33,'limestone'],[1.43,1.16,'carvedMarble'],
        [1.55,1.07,'granite'],[1.99,.98,'granite'],[2.09,1.18,'carvedMarble'],[y,1.21,'limestone']],.83);
      ledgeLamp(b,x-.77,y-.004,z+.76,.15);
    }else{
      const r=id==='sphinx'?.545:.69;
      plinth(seats,x,z,[[1.05,r+.09,'limestone'],[1.32,r+.05,'block'],[1.41,r-.047,'block'],
        [y-.06,r+.02,'carvedMarble'],[y,r,'limestone']],id==='sphinx'?2.08:1.02);
    }
  }
  seats.flush(b,true,true);
}

// A round-topped stele leaning against the eastern retaining wall. The
// front coordinates are negative to select the carving mask's green layer.
export function serpentStone(b:Builder){
  const x=-12.61,z=-12.5,yaw=Math.PI/2-.145;
  const f=Frame.facade(x,z,Math.cos(yaw),-Math.sin(yaw),Math.sin(yaw),Math.cos(yaw));
  const surface:number[]=[],uv:number[]=[],rim=new Acc();
  const profile=[[-.32,.39],[-.08,.49],[.26,.493],[.75,.485],[1.1,.481],
    [1.25,.455],[1.37,.381],[1.47,.271],[1.52,.147],[1.54,.038]];
  const ring=([h,r]:number[])=>{
    const v=(x:number,d:number)=>f.p(x+.031*h,h,d-.25*h);
    return [v(-r,.125),v(r,.125),v(r+.047,.075),v(r+.029,-.15),v(-r-.03,-.15),v(-r-.045,.074)];
  };
  let lower=ring(profile[0]);
  for(let k=1;k<profile.length;k++){
    const upper=ring(profile[k]),inside=f.p(0,.5,-.12);
    for(let i=1;i<6;i++){
      const j=(i+1)%6;
      rim.quad('granite',lower[i],lower[j],upper[j],upper[i],inside);
      if(i<5){
        if(k===1)rim.tri('granite',lower[0],lower[i],lower[j],inside);
        if(k===profile.length-1)rim.tri('granite',upper[0],upper[i],upper[j],inside);
      }
    }
    for(const j of [0,1,3,0,3,2]){
      const point=(j<2?lower:upper)[j%2];
      const [h,r]=profile[j<2?k-1:k];
      surface.push(point.x,point.y,point.z);
      uv.push(-.5+(j%2?-1:1)*r*.96,(h+.32)/1.92);
    }
    lower=upper;
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(surface,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();
  b.add(g,'granite',undefined,true,true,true);
  rim.flush(b,true,true);
  markReadable('isisVipera',x,.9,z);
}
