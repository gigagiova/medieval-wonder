import { bathRanges } from './forum-insula';
import { upperRooms } from './forum-rooms';
import { forumTerrace } from './forum-terrace';
import { streetHeight } from './forum-levels';
import { forumBaths, hall } from './forum-baths';
import { flag } from './worn-stone';
import { CylinderGeometry } from 'three';
import type { Builder } from '../builder';
import { fastTerrain } from '../displace';
import { Acc, Frame, R, box, withStream } from '../arch/kit';
import { fragment } from '../arch/remains';
import { marketStall } from './craft';
import { shaft } from '../arch/carve';
import { brickBay } from '../arch/brick-bay';
import { funeraryPath } from './forum-plan';
import type { P2 } from './geo';

// Lay the court on the same bearing as the long bath walls. Beyond
// the terrace, surviving courses run up to the market. Larger
// surviving beds alternate with islands where slabs have been lifted.
function court(a:Acc) {
  for(let u=51;u<86;){
    const l=R(.94,1.46), mid=u+l/2;
    const west=2.7;
    const east=Math.min(22,12.65+(mid+17)*.46,14.2+Math.max(0,46-mid)*.49);
    for(let v=west;v<east-.38;){
      const d=Math.min(east-v,R(1.02,1.82));
      const centre=v+d/2;
      const lost=.12+.13*Math.sin(mid*.41+centre*.51)+.11*Math.sin(centre*.91-mid*.17);
      if(R(0,1)>lost) flag(a,'limestone',hall,mid,centre,l-.056,d-.058,R(.023,.053),.19);
      v+=d;
    }
    u+=l;
  }
}

function paving(a:Acc,path:P2[],width:number,spacing:number) {
  for(let j=1;j<path.length;j++) {
    const [x,z]=path[j-1],[X,Z]=path[j];
    const len=Math.hypot(X-x,Z-z), u=(X-x)/len,v=(Z-z)/len;
    const f=Frame.facade(x,z,u,v,-v,u);
    const end=len-(j===path.length-1?.14:.59);
    for(let t=j===1?.4:.6;t<end;) {
      const l=Math.min(end-t,R(.67,1.07)*spacing);
      if(l<.36)break;
      const centre=width*.095*Math.sin(t*.66+j);
      const w=width*R(.62,1)*(j===1 && t<5?.49:1);
      const eroded=.14+.17*Math.sin(t*.75+j)+.11*Math.cos(t*.47-j);
      for(let k=-w;k<w-.32;){
        const d=Math.min(w-k,R(.67,1.41)*spacing);
        if(d>.36 && R(0,1)>eroded+.21*Math.abs(k/w)){
          flag(a,'limestone',f,t+l/2,centre+k+d/2,l-.056,d-.058,R(.012,.047),.19);
        }
        k+=d;
      }
      t+=l;
    }
  }
}

// Remains on the west side of the approach. These positions use the
// footprint vacated by two transverse rows, leaving the eastern shops
// in use. Set the springing of each niche from one shared level.
function aula(b:Builder) {
  const a=new Acc(), f=hall;
  const saved=b.absY;
  b.absY=fastTerrain(-79,-82);
  try {
    for(const [u,h] of [[-3.7,4.65],[0,6.13],[3.7,5.57]]) {
      brickBay(b,f,u,0,-1.48,3.7,h+1.48,.97,2.22,4.24,'rubble');
      box(a,'brick',f,u,(h-1.4)/2,-.77,1.85,(h+1.4)/2,.32,0,true);
      box(a,'rubble',f,u,-.52,-.04,1.86,.72,.6,.017);
      for(let k=0;k<5;k++)
        box(a,'rubble',f,u+(k-2)*.74,h+R(-.19,.04),-.21,.37,R(.21,.38),.63,.041);
    }
    for(const u of [-5.55,-1.85,1.85,5.55]) {
      const h=R(2.89,4.68);
      box(a,'rubble',f,u,(h-1.25)/2,.54,.408,(h+1.25)/2,.38,.019);
      box(a,'block',f,u,.12,.74,.54,.38,.36,.015);
    }
    for(let i=0;i<7;i++){
      const h=3.41-.42*i+R(-.2,.23);
      box(a,'rubble',f,5.58,(h-1.43)/2,1.31+i*.87,.49,(h+1.43)/2,.45,.038);
    }
    a.flush(b,true);
  } finally {b.absY=saved;}
}

export function buildForum(b:Builder) {
  withStream(700418,()=>{
    forumTerrace(b,hall);
    upperRooms(b,hall);
    aula(b);
    forumBaths(b);
    bathRanges(b,hall);
    const flags=new Acc();
    flags.creaseDegrees=68;
    if(b.mode!=='collide' && !b.bakedCells) {
      court(flags);
      paving(flags,funeraryPath,.87,.76);
      flags.flush(b,false,true);
    }
    portico(b);
  });
}

// Retain the break at the transverse lane. Beyond it the colonnade
// reappears on the same bearing as the older bases south of the lane.
// Keep each surviving lintel horizontal on the rising ground.
function portico(b:Builder) {
  const dx=1.35,dz=-3.78, bay=Math.hypot(dx,dz), c=dx/bay,s=dz/bay;
  const line=Frame.facade(-73.4,-83.9,c,s,-s,c);
  const heights=[1.14,4.66,4.66,.76,2.66,.68,3.08,4.66,4.66,1.28,
    0,.92,3.53,4.66,4.66,4.66,1.07,2.56,.73];
  const foot=heights.map((_,j)=>{
    const p=line.p(j*bay,0,0);
    return streetHeight(p.x,p.z);
  });
  const saved=b.absY;
  try {
    for(const [j,h] of heights.entries()) {
      if(!h)continue;
      const point=line.p(j*bay,0,0);
      b.absY=foot[j];
      const a=new Acc(), intact=h===4.66;
      const first=j>=13?13:j>=7?7:1;
      const top=intact?h+foot[first]-foot[j]:h;
      const f=Frame.facade(point.x,point.z,c,s,-s,c);
      b.collide(new CylinderGeometry(.35,.47,top,8).translate(point.x,top/2,point.z));
      if(b.mode==='collide'||b.bakedCells)continue;
      shaft(a,f,0,0,top,.344,712+j,!intact,j%3?'limestone':'marble');
      if(intact && heights[j+1]===h) {
        const left=heights[j-1]===h?0:-.5,right=bay+(heights[j+2]===h?0:.5);
        const mid=(left+right)/2, half=(right-left)/2;
        box(a,'block',f,mid,top+.22,0,half,.24,.42,.012);
        box(a,'limestone',f,mid,top+.55,0,half,.106,.5,.014);
      }
      a.flush(b,false,true);
    }
  } finally { b.absY=saved; }

  // Fragments of the back wall and a return retain two reused bays.
  // A gap remains behind the stalls for the lane from the west.
  const back=new Acc(), ry=Math.atan2(-s,c);
  for(const [j,n,h,end] of [[11.4,1.5,.76,2.82],[13.7,1.52,3.68,2.36],[15.22,1.94,2.36,.63]]){
    const p=line.p((j+n/2)*bay,0,-4.28);
    fragment(b,back,{x:p.x,z:p.z,L:bay*n,ry,h,end,brick:false,profile:'return',open:0},.68);
  }
  const p=line.p(15.22*bay,0,-3.18);
  fragment(b,back,{x:p.x,z:p.z,L:2.34,ry:ry-Math.PI/2,h:2.31,end:.77,brick:false,profile:'return',open:0},.59);
  back.flush(b);
  for(const [j,id] of [[14.43,9],[16.32,10]]){
    const q=line.p(j*bay,0,-1.74);
    marketStall(b,q.x,q.z,ry,id);
  }
}
