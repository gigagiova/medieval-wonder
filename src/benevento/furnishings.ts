import * as T from 'three';
import { Builder, DETAIL, bothSides, rng } from '../builder';
import type { MatName } from '../materials';
import type { IFrame } from './interiors';
import { Acc, Frame, box, withStream } from '../arch/kit';

const turn=(p:number[][],n=12)=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),n);
const pi=Math.PI;
const jug=[[.48,0],[.54,.08],[.92,.35],[1,.61],[.87,.75],[.41,.85],[.4,.94],[.53,.96],[.51,1],[.34,.99],[.34,.87],[0,.71]];
const crock=[[.52,0],[.82,.11],[1,.56],[.96,.77],[.67,.92],[.83,.95],[.77,1],[.62,.94],[.82,.54],[0,.14]];

// Every furnishing is mounted in the same local frame as the door. Merged
// into the existing wood, clay and metal batches by the worker.
export function household(b:Builder,f:IFrame,seed:number,kind:string){
  const r=rng(seed+441);
  const {L,D,T:th}=f;
  const room=Frame.facade(f.a.x,f.a.y,f.e.x,f.e.y,f.inn.x,f.inn.y);
  const acc=new Acc();
  function piece(m:MatName,g:T.BufferGeometry,u:number,y:number,w:number,yaw=0) {
    const p=room.p(u,y,w);
    b.geo(m,g,p.x,p.y,p.z,f.ry+yaw,false,0,0,true);
  }
  function vessel(u:number,y:number,w:number,radius:number,h:number,round=false) {
    const yaw=r()*pi;
    piece('clay',turn(round?crock:jug,DETAIL.mid?7:12).scale(radius,h,radius),u,y,w,yaw);
    if(!DETAIL.mid && !round){
      const ear=new T.TorusGeometry(.52,.095,4,10).scale(radius,h*.44,radius).translate(radius*.74,h*.72,0);
      piece('clay',ear,u,y,w,yaw);
    }
  }
  function rail(m:MatName,u:number,y:number,w:number,x:number,h:number,z:number){
    box(acc,m,room,u,y,w,x/2,h/2,z/2,Math.min(.008,h*.05));
  }
  withStream(seed+413,()=>{
    // Oak chest with a pegged lid, recessed panels, straps and a hasp.
    const cx=L*.5,cz=D-th-.36;
    rail('wood',cx,.23,cz,.93,.46,.61);
    rail('wood',cx,.49,cz,.99,.067,.68);
    for(const side of [-1,1]){
      rail('iron',cx+side*.33,.3,cz-.324,.049,.47,.023);
      rail('iron',cx+side*.33,.527,cz,.049,.013,.664);
      rail('wood',cx,.28+side*.135,cz-.311,.91,.04,.027);
    }
    rail('bronze',cx,.405,cz-.353,.082,.143,.02);
    const seat=L-th-1.3;
    rail('wood',seat,.395,D*.55,.336,.08,1.45);
    for(const sign of [-1,1])rail('wood',seat,.153,D*.55+sign*.51,.285,.435,.134);
    rail('wood',seat,.195,D*.55,.073,.067,1.26);
    // Ware on the shelf. A bowl and small wax tablet beside the lamp.
    for(let i=0;i<4;i++) vessel(th+.18,1.65,D/2-.8+i*.5,.082+r()*.06,.18+r()*.22,i===2);
    const u=L-th-.55,w=D*.55;
    rail('wood',u,.894,w,.36,.028,.39);
    rail('bone',u,.911,w,.31,.008,.34);
    vessel(u,.883,w+.43,.11,.09,true);
    if(!DETAIL.mid){
      for(let j=0;j<7;j++)rail('iron',u-.11+j*.032,.916,w,.006,.003,.13+r()*.135);
      // The hearth is an open fire, smoke collects among the rafters.
      const sx=th+.9,sz=D-th-.9;
      piece('iron',turn(crock).scale(.226,.238,.226),sx,.4,sz);
      piece('iron',new T.TorusGeometry(.18,.012,4,14,pi),sx,.61,sz);
      rail('iron',sx,1.94,sz,.013,2.33,.013);
      for(let i=0;i<7;i++){
        const dx=sx+.64+(i%3)*.135;
        piece('wood',new T.CylinderGeometry(.067,.081,.59+r()*.22,7).rotateX(pi/2),dx,.039+Math.floor(i/3)*.114,sz,r()*.2-.1);
      }
      // Different lengths of split planking over the wall, hung linen
      // draped between pegs, and a suspended bundle of drying herbs.
      const railY=2.35+.16*r();
      rail('wood',cx,railY,D-th-.14,L-2*th,.091,.16);
      for(let i=0;i<7;i++)rail('wood',th+.28+i*(L-2*th-.48)/6,railY,D-th-.26,.045,.055,.26);
      const fabric=new T.PlaneGeometry(1,1.19,16,10);
      const p=fabric.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=p.getX(i),v=p.getY(i);
        p.setXYZ(i,a*(1.04-.09*v),v+.28*a*a+.022*Math.cos(a*18),.043*Math.sin(29*a+v)+.015*Math.cos(52*a));
      }
      fabric.computeVertexNormals();
      piece('cloth',bothSides(fabric.toNonIndexed()),cx,railY-.63,D-th-.28);
      for(let n=0;n<3;n++){
        const a=L-th-.34-n*.26;
        rail('straw',a,railY-.17,D-th-.33,.016,.36,.016);
        for(let i=0;i<10;i++){
          const base=room.p(a,railY-.31,D-th-.33);
          const end=base.clone().add(new T.Vector3(r()*.22-.11,-.16-r()*.28,r()*.21-.105));
          acc.tri(i%4?'leaf':'straw',base,end,end.clone().add(new T.Vector3(.045,.075,.036)));
        }
      }
    }
    if(kind==='fabrica'&&!DETAIL.mid) {
      // Patched brick courses, a crumbling hearth lip and lumps of charcoal.
      const x=L*.35,z=D*.5;
      for(let j=0;j<5;j++) for(const sign of [-1,1]) {
        for(let i=0;i<4;i++) rail(j===1?'block':'brick',x+(i-1.5)*.303,.09+j*.18,z+sign*.494,.295,.168,.137);
        for(let i=0;i<3;i++) rail('brick',x+sign*.577,.09+j*.18,z+(i-1)*.278,.176,.174,.273);
      }
      for(let i=0;i<17;i++){
        const u=i*2*pi/17;
        piece(i%4?'rock':'ember',new T.DodecahedronGeometry(.064+r()*.052),x+.43*Math.sin(u),.964,z+.34*Math.cos(u),u);
      }
      for(let i=0;i<4;i++) rail('brick',x-.617,.92+i*.18,z,.195,.17,.874-.11*i);
    }
    if(kind==='figulina')for(let i=0;i<8;i++)vessel(L*.7+r()*.42-.21,0,th+.45+i*.33,.116+r()*.079,.25+r()*.25);
    if(kind==='medicus')for(const y of [.9,1.4,1.9])for(let i=0;i<6;i++)
      vessel(L-th-.18,y+.04,th+.6+i*((D-2*th-1.2)/5),.056+r()*.041,.123+r()*.096);
    if(kind==='pistrinum'){
      for(let j=0;j<5;j++){
        const a=L*.68+(j%2?-.14:.14),q=D*.5-.57+j*.27;
        piece('straw',new T.SphereGeometry(.18,10,6).scale(.84,.55,1.16),a,.858,q,r());
      }
    }
    acc.flush(b);
  });
}

// Timber tie beams, a repaired chancel and the footed vessel of the local
// legend. All dimensions are in the basilica frame, including its rotated copy.
export function sanctuary(b:Builder,x:number,z:number,altarX:number,altarZ:number) {
  const f=Frame.facade(x,z,1,0,0,1),a=new Acc();
  withStream(7832,()=>{
    for(let i=0;i<6;i++){
      const v=2.6+i*3.73;
      box(a,'wood',f,0,8.85,v,3.82,.15,.145,.024);
      for(const s of [-1,1]) {
        box(a,'wood',f,s*3.32,8.62,v,.48,.137,.22,.023);
        b.box('wood',.18,1.83,.17,x+s*2.95,7.184,z+v,0,false,0,s*.71);
      }
    }
    for(const sign of [-1,1]){
      const u=sign*2.24;
      for(let row=0;row<3;row++)box(a,'brick',f,u,2.8+row*.125,.005,1.26,.052,.125,.017);
      // Reused slab with flanking thin strips of dark porphyry.
      box(a,'marble',f,u,1.32,0,1.02,1.29,.1,.021);
      for(let i=0;i<7;i++)box(a,'brick',f,u+sign*.93,.31+i*.333,.12,.077,.16,.052,.009);
    }
    a.flush(b);
  });
  // Bridge the seam beneath the curved rear wall, even over uneven fill.
  for(let i=0;i<12;i++){
    const angle=pi*.5+(i+.5)*pi/12+.08;
    b.box('bigstone',1.18,1.57,1.24,x+.5+Math.sin(angle)*3.48,-1.12,z+Math.cos(angle)*3.48,angle,false);
  }
  b.box('marble',1.84,.11,1.12,altarX,.648,altarZ,.043,false);
  const foot=turn([[0,0],[.122,0],[.127,.017],[.104,.031],[.042,.056],[.036,.11],[.058,.131],[.029,.158],[.036,.19],[.097,.205],[.134,.266],[.139,.342],[.128,.344],[.119,.27],[.066,.217],[0,.212]],24);
  b.geo('gilt',foot,altarX,.76,altarZ,0,false,0,0,true);
  b.geo('gilt',turn([[0,0],[.14,0],[.172,.026],[.164,.033],[.117,.014],[0,.012]],20),altarX+.31,.76,altarZ+.23,0,false,0,0,true);
  // A suspended cross, mounted between the front columns of the ciborium.
  b.box('iron',.019,.53,.018,altarX,2.59,altarZ+1,0,false);
  b.box('gilt',.115,.87,.048,altarX,1.77,altarZ+1,0,false);
  b.box('gilt',.68,.106,.049,altarX,2.263,altarZ+1.007,0,false);
  for(const side of [-1,1]){
    b.box('gilt',.073,.18,.06,altarX+side*.34,2.222,altarZ+1.007,0,false);
    b.box('gilt',.191,.085,.06,altarX,2.16+side*.405,altarZ+1,0,false);
  }
}
