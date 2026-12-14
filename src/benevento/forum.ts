import { flag } from './worn-stone';
import { CylinderGeometry } from 'three';
import type { Builder } from '../builder';
import { fastTerrain } from '../displace';
import { Acc, Frame, R, box, withStream } from '../arch/kit';
import { shaft } from '../arch/carve';
import { brickBay } from '../arch/brick-bay';
import { forumAxis, funeraryPath } from './forum-plan';
import type { P2 } from './geo';

// Keep the excavated shoulder of the ridge. This is patchy surviving
// paving on the street surface, never a second raised collision deck.
function paving(a:Acc,path:P2[],width:number,spacing:number) {
  for(let j=1;j<path.length;j++) {
    const [x,z]=path[j-1],[X,Z]=path[j];
    const len=Math.hypot(X-x,Z-z), u=(X-x)/len,v=(Z-z)/len;
    const f=Frame.facade(x,z,u,v,-v,u);
    const end=len-(j===path.length-1? (path===forumAxis?16:.14) : .59);
    for(let t=j===1?.4:.6;t<end;) {
      const l=Math.min(end-t,R(.67,1.07)*spacing);
      if(l<.36)break;
      const centre=width*.17*Math.sin(t*.66+j);
      const w=width*R(.62,1)*(j===1 && t<5?.49:1);
      // Stagger broken runs, retaining islands of adjoining slabs.
      const eroded=.14+.17*Math.sin(t*.75+j)+.11*Math.cos(t*.47-j);
      for(let k=-w;k<w-.32;){
        const d=Math.min(w-k,R(.67,1.41)*spacing);
        if(d>.36 && R(0,1)>eroded+.21*Math.abs(k/w)){
          // One carved block, never a tiled pavement. Keep the old
          // material draw so the seeded path and chipped edges stay put.
          R(0,1);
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
  const a=new Acc(), f=Frame.facade(-79,-82,.316,-.948,.948,.316);
  const saved=b.absY;
  b.absY=fastTerrain(-79,-82);
  try {
    for(const [u,h] of [[-3.7,4.65],[0,6.13],[3.7,5.57]]) {
      brickBay(b,f,u,0,-1.48,3.7,h+1.48,.97,2.22,4.24,'brick');
      box(a,'brick',f,u,(h-1.4)/2,-.77,1.85,(h+1.4)/2,.32,0,true);
      box(a,'rubble',f,u,-.52,-.04,1.86,.72,.6,.017);
      for(let k=0;k<5;k++)
        box(a,'brick',f,u+(k-2)*.74,h+R(-.19,.04),-.21,.37,R(.21,.38),.63,.041);
    }
    for(const u of [-5.55,-1.85,1.85,5.55]) {
      const h=R(2.89,4.68);
      box(a,'brick',f,u,(h-1.25)/2,.54,.408,(h+1.25)/2,.38,.019);
      box(a,'block',f,u,.12,.74,.54,.38,.36,.015);
    }
    for(let i=0;i<7;i++){
      const h=3.41-.42*i+R(-.2,.23);
      box(a,i<3?'brick':'rubble',f,5.58,(h-1.43)/2,1.31+i*.87,.49,(h+1.43)/2,.45,.038);
    }
    a.flush(b,true);
  } finally {b.absY=saved;}
}

export function buildForum(b:Builder) {
  withStream(700418,()=>{
    aula(b);
    const flags=new Acc();
    flags.creaseDegrees=68;
    if(b.mode!=='collide' && !b.bakedCells) {
      paving(flags,forumAxis,3.42,1.05);
      paving(flags,funeraryPath,.87,.76);
      flags.flush(b,false,true);
    }
    const arcade=new Acc();
    for(const [j,h] of [1.14,4.66,4.66,.31,2.66,.46,3.08,4.66,4.66,1.28].entries()){
      const x=-73.4+1.35*j,z=-83.9-3.78*j;
      const f=Frame.facade(x,z,.336,-.942,.942,.336);
      if(b.mode!=='collide' && !b.bakedCells)shaft(arcade,f,0,0,h,.344,712+j,h<4.6,j%3?'limestone':'marble');
      b.collide(new CylinderGeometry(.35,.47,h,8).translate(x,h/2,z));
      if(j===1 || j===7) {
        const span=Frame.facade(x,z,.336,-.942,.942,.336);
        box(arcade,'block',span,2,4.88,0,2.5,.24,.42,.018);
        box(arcade,'limestone',span,2,5.18,0,2.62,.104,.49,.018);
      }
    }
    arcade.flush(b);
  });
}
