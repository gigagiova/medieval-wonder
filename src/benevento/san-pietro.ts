import { pietroPaving } from './pietro-paving';
import { choir, apseCross } from './pietro-choir';
import { pietroColumn } from './pietro-column';
import { BoxGeometry, CylinderGeometry, Vector3 } from 'three';
import type { Builder } from '../builder';
import { Acc, Frame, box, voussoirs, withStream, R } from '../arch/kit';
import { brickBay } from '../arch/brick-bay';
import { tiledGable } from '../arch/roof';
import { sanctuary } from './pietro-altar';
import { setSite } from '../displace';
import { flag } from './worn-stone';
import { PETRUS } from './sites';

// An occupied thermal aula. Keep the high lights in the deep Roman walls,
// with a lower Christian sanctuary under a separate half-cone of tiles.
// Local +x runs from the western threshold towards the altar.
export function buildSanPietro(b:Builder) {
  setSite(PETRUS);
  try { withStream(7123,()=>hall(b)); }
  finally { setSite(null); }
}
function hall(b:Builder) {
  // One uninterrupted bed of reused basalt from the nave into the apse.
  const pavement = 'beddedBasalt';
  const feet: Vector3[][]=[];
  const floor=Frame.facade(0,0,1,0,0,1);
  const west=Frame.facade(-11.63,0,0,-1,-1,0);
  const east=Frame.facade(9.63,0,0,1,1,0);
  const shell=new Acc(), detail=new Acc();
  const solid=b.mode==='collide';
  // Split the aperture at each jamb for walking. The arched openings
  // above eye level are carried by the visible mesh.
  if(solid) {
    for(const [x,gap] of [[-11.63,1.28],[9.63,2.88]]) {
      for(const s of [-1,1])b.box('brick',.74,7.55,5.4-gap,x,-.45,s*(5.4+gap)/2);
      b.box('brick',.74,4,2*gap,x,3.1,0);
    }
  } else {
    brickBay(b,west,0,0,-.4,10.8,7.5,.74,2.56,3.16,'brick','returns');
    brickBay(b,east,0,0,-.4,10.8,7.5,.74,5.76,3.55,'brick','returns');
  }
  if(!solid)for(const wall of [west,east])
    box(detail,'brick',wall,0,7.133,0,5.39,.146,.362,0,true);
  for(const side of [-1,1]) {
    const wall=Frame.facade(-1,5.03*side,1,0,0,side);
    // Retain the rigid walking proxy. Each visible bay now runs all
    // the way to the footing and beds into the gable wall at the ends.
    if(solid) box(shell,'brick',wall,0,1.99,0,10.31,2.46,.37,0,true);
    else if(b.mode==='full') b.collide(new BoxGeometry(20.62,4.92,.74).translate(-1,1.99,5.03*side));
    if(solid)continue;
    for(let j=-2;j<=2;j++) {
      const u=j*4.12;
      brickBay(b,wall,u,0,4.43,4.12,2.67,.74,1.13,1.32,'brick',{
        foot:-.47, left:j===-2?.32:0, right:j===2?.32:0
      });
      box(detail,'limestone',wall,u,4.43,0,.71,.073,.46,.016);
      for(const x of [-.22,.22])box(detail,'wood',wall,u+x,5.27,0,.032,.88,.044,.006);
      box(detail,'wood',wall,u,5.51,0,.58,.035,.043);
    }
    for(let i=0;i<=5;i++){
      const u=(i-2.5)*4.12;
      box(detail,'brick',wall,u,3.33,.48,.395,3.54,.152,.015);
      box(detail,'rubble',wall,u,.45,.55,.52,.64,.22,.018);
      box(detail,'block',wall,u,6.79,.5,.48,.125,.22,.02);
      box(detail,'brick',wall,u,3.36,-.49,.345,3.57,.145,.011);
      if(side===1) {
        box(detail,'wood',floor,u-1,6.89,0,.145,.146,5.32,.009);
        box(detail,'wood',floor,u-1,8.06,0,.08,1.07,.08,.005);
      }
    }
    // Surviving dado, with uneven ends where the plaster has broken off.
    for(let j=0;j<5;j++) {
      const h=R(.9,1.64);
      box(detail,'plaster',wall,(j-2)*4.12,h/2,-.38,1.77,h/2,.032,.012);
    }
    box(detail,'limestone',west,side*1.52,1.36,.42,.235,1.41,.16,.012);
    box(detail,'marble',west,side*1.52,2.7,.43,.31,.12,.2,.008);
    for(let j=0;j<3;j++)
      box(detail,'wood',west,side*(1.96+.42*j),1.43,-.48,.201,1.43,.061,.007);
    for(const y of [.6,2.36]) box(detail,'wood',west,side*2.38,y,-.57,.65,.059,.045);
  }
  // Seven pairs of salvaged shafts. A common bearing line carries
  // longitudinal timber plates beneath the transverse trusses. The
  // bases differ slightly in radius and the capitals bear the same load.
  for(const sign of [-1,1]){
    const z=sign*2.49;
    for(let i=0;i<7;i++) {
      const x=-9.87+2.47*i, r=[.456,.48,.446,.475,.454,.468,.45][i];
      if(b.mode!=='render') {
        b.collide(new CylinderGeometry(r,r+.06,6.4,12).translate(x,3.2,z));
        b.collide(new CylinderGeometry(1.54*r,1.79*r,.56,12).translate(x,.28,z));
      }
      if(solid)continue;
      feet.push(pietroColumn(b,x,z,r,71263+17*i+sign,
        (i+(sign+1)/2)%4===1?'granite':i%3?'limestone':'marble'));
    }
    if(!solid) {
      box(detail,'wood',floor,-1,6.578,z,10.54,.187,.263,.009);
      box(detail,'wood',floor,-1,7.13,sign*5.05,10.85,.16,.362,.005);
    }
    if (b.mode !== 'render') b.collide(new BoxGeometry(.24,1,2.92).translate(6.62,.5,sign*2.68));
  }
  // A single continuous semicircle, including the mortar bed of the apse.
  const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
  const arc=(i:number,r:number,y:number)=>v(10+r*Math.sin(i*Math.PI/16),y,-r*Math.cos(i*Math.PI/16));
  for(let i=0;i<16;i++) {
    const inside=arc(i+.5,3.18,2);
    for(const r of [2.88,3.5])shell.quad(r<3?'plaster':'brick',arc(i,r,-.45),arc(i+1,r,-.45),arc(i+1,r,6.18),arc(i,r,6.18),inside);
    shell.tri(pavement,v(10,.08,0),arc(i,3,.08),arc(i+1,3,.08),v(10,-1,0));
    if(solid)continue;
    detail.tri('roof',v(10,7.56,0),arc(i,3.75,6.1),arc(i+1,3.75,6.1),inside);
    detail.tri('wood',v(10,7.43,0),arc(i,3.75,6),arc(i+1,3.75,6),v(10,9,0));
    detail.quad('wood',arc(i,3.75,6),arc(i+1,3.75,6),arc(i+1,3.75,6.11),arc(i,3.75,6.11),inside);
  }
  // The apse follows the rigid floor circle while the arch leans.
  // Turn both skins into the core of the jamb so the seam stays closed
  // along its full height, even looking along the face of the arch.
  if(!solid){
    const returns=new Acc();
    for(const side of [-1,1]){
      const core=v(9.82,2,3.2*side);
      for(const r of [2.88,3.5]){
        const z=side*r, inset=side*(r<3?3.18:3.48);
        returns.quad(r<3?'plaster':'brick',v(10,-.45,z),v(10,6.18,z),
          v(9.58,6.18,inset),v(9.58,-.45,inset),core);
      }
    }
    returns.flush(b,false,true);
  }
  // Continuous basalt bed, low presbytery and the codex at x=8.41.
  if(solid) box(shell,'slab',floor,-1,-.105,0,11,.185,5.05,0,true);
  else {
    // Only the flat collision proxy spans the complete rectangle.
    if(b.mode==='full') b.collide(new BoxGeometry(22,.37,10.1).translate(-1,-.105,0));
    pietroPaving(b,feet);
    const corners=[[-12,-5.05],[10,-5.05],[10,5.05],[-12,5.05]];
    const lower=corners.map(([x,z])=>v(x,-.29,z)), core=v(-1,-.1,0);
    shell.quad(pavement,lower[0],lower[1],lower[2],lower[3],core);
    lower.forEach((p,i)=>{
      const q=lower[(i+1)%4];
      shell.quad(pavement,p,q,v(q.x,.08,q.z),v(p.x,.08,p.z),core);
    });
  }
  if (b.mode !== 'render') {
    b.collide(new BoxGeometry(3.44,.188,5.58).translate(8.13,.131,0));
    b.collide(new BoxGeometry(.78,.8,1.44).translate(8.41,.62,0));
    b.collide(new BoxGeometry(1.02,.162,1.84).translate(8.41,1.069,0));
  }
  choir(b);
  shell.flush(b,true,true);
  if(solid)return;
  // Worn sill and fragments of a salvaged limestone facing. Do not
  // project the church floor out into the slope of the forecourt.
  for(let i=-1;i<=1;i++)flag(detail,'block',floor,-12.22,i*.83,.92,.81,.103,.22);
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=s*(2.21+i*.87);
      const h=R(.32,.75);
      box(detail,'rubble',west,x,h/2-.07,.393,.435,h/2+.13,.077,.026);
      if(i!==2)box(detail,'block',west,x,h+.072,.412,.433,.082,.085,.021);
    }
    for(let i=0;i<6;i++)
      box(detail,i%3?'limestone':'block',west,s*1.52,.235+i*.434,.564,.226,.212,.054,.012);
  }
  voussoirs(detail,'brick',west,0,2.76,1.31,1.69,.34,.51);
  box(detail,'limestone',west,0,5.31,.45,.11,.83,.104,.008);
  box(detail,'limestone',west,0,5.55,.45,.568,.106,.105,.009);
  apseCross(b);
  sanctuary(b);
  // Masonry stops at the two gable ends. Timber wall plates close
  // the eaves, with the tiled slopes sitting above every cap stone.
  tiledGable(b,detail,22,10.8,2.04,-1,7.27,0,0,.52,{gableMat:'brick',pitch:.38,course:.61,seg:2});
  detail.flush(b,false);
}
