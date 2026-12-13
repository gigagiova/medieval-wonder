import { Acc, Frame, box, R, voussoirs, withStream } from '../arch/kit';
import type { Builder } from '../builder';
import { lucerna, candle } from '../lights';
import type { P2 } from './geo';

// In the burial frame the 6 x 11.87 m church runs from z=-7.62 to
// z=4.25. The boundary of the terrain is buried within the walls.
// Four continuous lengths of paving carry the floor to the stair cheeks.
// Keep the opening identical in the render and collision meshes.
export function churchFooting(): P2[] {
  return [[-2.72,-7.34],[2.72,-7.34],[2.72,3.97],[-2.72,3.97]];
}

export function burialAisle(b:Builder, pietro:boolean) {
  const f=Frame.facade(0,0,1,0,0,1);
  const floor=new Acc(), dress=new Acc();
  const bed=(x0:number,z0:number,x1:number,z1:number)=>{
    box(floor,'slab',f,(x0+x1)/2,-.116,(z0+z1)/2,(x1-x0)/2,.116,(z1-z0)/2,0,true);
  };
  bed(-3,-7.61,-2.25,4.24);
  bed(-.24,-7.61,2.99,4.24);
  bed(-2.25,-7.61,-.24,-5.27);
  bed(-2.25,3.53,-.24,4.24);
  // Stone returns at the landing where the underground doorway interrupts
  // the long wall. Keep the last tread and the side passage clear.
  box(floor,'rubble',f,-.19,-.24,2.25,.133,.27,1.26,0,true);
  // Keep a person on the nave side of the coping all the way to the turn.
  box(floor,'rubble',f,-.23,.127,-.9,.135,.18,4.35,0,true);
  box(floor,'rubble',f,-1.25,.12,3.55,.96,.18,.127,0,true);
  floor.flush(b,true,true);
  if(b.mode!=='render'){
    const saved=b.mode;
    b.mode='collide';
    b.box('limestone',1.26,1.08,.75,1.12,0,2.51);
    b.mode=saved;
  }
  if(b.mode==='collide') return;

  withStream(pietro?704:713,()=>{
    // Alternating salvaged stone and laid brick along the processional path.
    const x=1.12;
    for(const side of [-1,1]){
      let z=-6.98;
      while(z<1.62) {
        const end=Math.min(1.62,z+R(.39,.81));
        box(dress, R(0,1)<.18?'marble':'brick', f,x+side*.88,-.014,(z+end)*.5,.064,.024,(end-z)*.5,.004);
        z=end;
      }
    }
    // Worn, shallow chancel step. The altar sits at the end of the
    // nave and leaves the opposite end wide open to reach the stairs.
    for(let i=0;i<5;i++)box(dress,'block',f,.137+i*.491,.013,2.63,.248,.072,.95,.011);
    for (const side of [-1,1]){
      const u=x+side*1.05;
      box(dress,'block',f,u,.146,3.37,.19,.15,.19,.01);
      box(dress,'marble',f,u,.99,3.37,.105,.72,.102,.01);
      box(dress,'block',f,u,1.72,3.37,.182,.09,.18,.012);
    }
    voussoirs(dress,pietro?'brick':'block',f,x,1.76,.94,1.17,3.27,3.51,0,Math.PI,.22);
    box(dress,'plaster',f,x,1.43,3.59,.93,1.38,.075,.008);
    // Cross with splayed terminals on the plaster field.
    const arm=(dx:number,dy:number,length:number)=>{
      const point=(r:number,w:number)=>f.p(x+dx*r-dy*w,1.98+dy*r+dx*w,3.454);
      dress.quad('brick',point(-.012,-.048),point(length,-.131),point(length,.131),point(-.012,.048),f.p(x,1.98,3.6));
    };
    arm(1,0,.41);arm(-1,0,.41);arm(0,1,.43);arm(0,-1,.64);
    box(dress,'limestone',f,x,.53,2.51,.417,.459,.278,.013);
    box(dress,'marble',f,x,1,2.51,.657,.093,.392,.008);
    box(dress,'wood',f,x+.11,1.123,2.43,.153,.034,.116,.004);
    box(dress,'cloth',f,x+.11,1.165,2.43,.14,.012,.108,.002);
    // Curb light at the mouth of the stair.
    box(dress,'block',f,-.24,.277,-5.11,.213,.311,.207,.008);
    box(dress,'limestone',f,-.24,.605,-5.11,.246,.085,.239,.008);
    dress.flush(b,false,true);
    candle(b,x-.408,1.09,2.47,.322);
    candle(b,x+.462,1.09,2.51,.217,false,false);
    lucerna(b,-.24,.695,-5.11,Math.PI);
  });
}
