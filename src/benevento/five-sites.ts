import * as T from 'three';
import { Acc, Frame, withStream, box, voussoirs } from '../arch/kit';
import { marcianoTemple } from './marciano-temple';
import { marcianoPaving } from './marciano-paving';
import { bathWall, spall } from './forum-masonry';
import { slump } from '../arch/fall';
import { brickBay } from '../arch/brick-bay';
import { rng, wornBox, type Builder } from '../builder';
import { arcadeGeo, column, gable } from '../shapes';
import { fastTerrain } from '../displace';
import { light, mound } from './necropolis';
import { SITES } from './sites';
import type { MatName } from '../materials';

const plane = Frame.facade(0,0,1,0,0,1);
function level(b: Builder, y: number, seed: number, run: () => void) {
  const old=b.absY;
  b.absY=y;
  try { withStream(seed,run); } finally { b.absY=old; }
}

// Small fitted objects use the same rigid, worn construction as the
// synagogue furniture. Keep their bedding, pigment and flame together.
function piece(b:Builder, m:MatName, g:T.BufferGeometry, x:number,y:number,z:number,yaw=0) {
  b.add(g.rotateY(yaw).translate(x,y,z),m,undefined,false,true,true);
}
function stone(b:Builder,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,m:MatName='block') {
  piece(b,m,wornBox(w,h,d,Math.min(.046,.29*Math.min(w,h,d)),2),x,y+h/2,z,yaw);
}
function vessel(b:Builder,x:number,y:number,z:number,profile:number[][]) {
  piece(b,'clay',new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),14),x,y,z);
}
function lucerna(b:Builder,x:number,y:number,z:number) {
  vessel(b,x,y,z,[[0,0],[.068,0],[.102,.046],[.087,.074],[.036,.078],[.022,.062],[0,.045]]);
  piece(b,'clay',new T.SphereGeometry(.043,8,6).scale(.83,.65,1.6),x,y+.044,z+.082);
  b.lamp('oil',new T.Vector3(x,y+.076,z+.127),false,undefined,1.14);
  piece(b,'ember',new T.SphereGeometry(.012,6,5).scale(.8,1.9,.8),x,y+.09,z+.127);
}
function panel(b:Builder,x:number,y:number,z:number,w:number,h:number,top:number,bottom:number,yaw=0) {
  const g=new T.PlaneGeometry(w,h,10,5);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.01+uv.getX(i)*.98,1-(bottom+uv.getY(i)*(top-bottom))/512);
  piece(b,'oratoryPaint',g,x,y,z,yaw);
}

// Meomartini's older 4.85 m barrel and 1.25 m widening. Along this
// stretch +x goes up the Traiana, +z points upstream on the San Nicola.
export function ponticello(b:Builder) {
  level(b,17.32,2841,()=>{
    const a=new Acc(), r=rng(877);
    const width=6.10, radius=5.05/2;
    b.geo('rubble',arcadeGeo(17,5.03,width,1,radius*2,2.3),0,-2.3,0);
    // The later downstream work meets the original arch 1.25 m
    // behind the face. Larger blocks run through this shorter barrel.
    for (const [front,back,count] of [[-3.04,-1.8,1],[-1.8,3.04,5]]) {
      for(let i=0;i<count;i++) {
        const d=(back-front)/count;
        voussoirs(a,'block',plane,0,0,radius-.052,radius+.28,
          front+i*d,front+(i+1)*d,0,Math.PI,count===1?.52:.397);
      }
    }
    for(const s of [-1,1]) {
      // Wedges in the stone barrel only. Bring the two surviving faces
      // just proud of the rough spandrels.
      voussoirs(a,'block',Frame.facade(0,0,1,0,0,s),0,0,radius-.025,radius+.59,2.78,3.19,0,Math.PI,.44);
      for(let j=0;j<5;j++) {
        const y=-1.6+j*.32;
        for(const e of [-1,1])box(a,'block',plane,e*3.02,y+.15,s*3.03,.50,.163,.144,.018);
      }
      // Wing walls carry the road down into the bank.
      b.box('rubble',8.1,4.07,5.75,s*12.4,-1.98,0,0,true,0,-s*.09);
      // Uneven joints follow a common bed. Round the shoulders of the
      // coping, wear down each exposed corner and bury the wall feet.
      const bend=(x:number)=>s*(2.71+.04*Math.sin(x*.72+s)+.022*Math.cos(2*x));
      const height=(x:number)=>.58+.043*Math.sin(1.71*x+s)+.037*Math.cos(.9*x)
          -.32*T.MathUtils.smoothstep(Math.abs(x),9.4,12.55);
      let start=-12.45;
      for(let i=0;i<19;i++) {
        const end=i===18?12.45:(i-8.5)*1.31+.31*(r()-.5);
        const mid=(start+end)/2, len=end-start;
        const wear=.014+.045*r(), chip=(r()-.5)*len;
        for(const cap of [false,true]) {
          const d=cap?.60:.49;
          const g=wornBox(len+(cap?.008:.051),cap?.195:.82,d,cap?.088:.095,.6);
          const p=g.attributes.position;
          for(let j=0;j<p.count;j++) {
            const u=p.getX(j), x=mid+u, v=p.getZ(j);
            const nick=wear*Math.exp(-16*(u-chip)**2)*Math.max(0,s*v/d+.5);
            const top=deck(x)+height(x);
            p.setXYZ(j,x,top+p.getY(j)+(cap?.046-.7*nick:-.41),
              bend(x)+v*(1+.048*Math.sin(x*4+i)-nick/d));
          }
          g.computeVertexNormals();
          b.add(g,cap?'block':'rubble',undefined,false,true,true);
        }
        // Keep a simple unbroken barrier independent of the coping chips.
        b.collide(new T.BoxGeometry(len+.06,height(mid)+.24,.49)
          .translate(mid,deck(mid)+height(mid)/2,bend(mid)));
        start=end;
      }
    }
    // Continuous crown and buried ends, with one basalt surface. Use
    // the same deformed longitudinal sections for footsteps and colour.
    function deck(x:number){return 3.22-.00392*x*x-.0000035*x**4;}
    const g=wornBox(34,1.01,5.96,.17,.78);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i);
      // Thin the bedding over the keystone to clear the intrados.
      const crown=Math.max(0,1-Math.abs(x)/7);
      const z=p.getZ(i);
      const side=T.MathUtils.smoothstep(Math.abs(z),2.45,2.97);
      p.setZ(i,z+side*(.036*Math.sin(x*1.57+z)+.017*Math.sin(x*3.45)));
      p.setY(i,deck(x)-side*(.036+.017*Math.cos(x*1.34+z))+y-.505+Math.max(0,-y)*crown);
    }
    g.computeVertexNormals();
    b.add(g,'slab',undefined,true,true,true);
    a.flush(b);
  });
}

// The later tower preserves an arch on stone imposts. The short eroded
// returns belong to this opening alone, with no conjectural city circuit.
export function pagana(b:Builder) {
  level(b,17.81,4513,()=>{
    const a=new Acc();
    brickBay(b,plane,0,0,-1,7.42,6.68,2.08,3.56,3.64,'brick','ruin',
      x=>.16+.16*Math.sin(2.7*x)+.68*(x/3.6)**2+.62*Math.max(0,-x/3.6));
    // brickBay emits the finished skin. Use its aperture for collision.
    b.collideShape(arcadeGeo(7.42,6.02,2.08,1,3.56,3.64).translate(0,-1,0),'brick');
    for(const s of [-1,1]) {
      for(let i=0;i<3;i++) {
        const y=2.18+i*.152;
        b.box('block',.82+i*.16,.162,2.32+i*.09,2*s,y,0,.012,false);
      }
      for(let i=0;i<4;i++)for(let j=0;j<2;j++)
        box(a,'block',plane,s*(2.24+j*.942),-.47+i*.417,.988,.472,.207,.221,.027);
      bathWall(b,a,plane,s*3.16,-.76,s*3.37,s<0?-6.74:-4.32,3.82,.81,1.15);
      bathWall(b,a,plane,s*3.4,.12,s*(s<0?8.49:6.16),.19,3.12,.41,1.33);
    }
    a.flush(b);
  });
  // Ground the collapse on the bank itself, independently of the level
  // courses higher up. Each broad spill gathers at a broken wall foot.
  const debris=new Acc(),r=rng(119);
  for(const s of [-1,1]) {
    b.geo('rubble',slump(1.92,.62),4.15*s,0,1.02,.18*s,false,0,0,true);
    for(let j=0;j<22;j++) {
      const x=s*(2.28+r()*3.12), z=1.27+r()*1.53;
      spall(debris,new T.Vector3(x,.012,z),.09+r()*.34,.06+r()*.24,.11+r()*.2,73*j+s);
    }
  }
  debris.flush(b);
}

// Tile covers are pitched in pairs. Only their upper courses still
// show through the earth, beside two older graves reduced to mounds.
export function arenaGraves(b:Builder) {
  withStream(671,()=>{
    const earth=new Acc();
    for(const [x,z,yaw,n] of [[-12,-10.8,.27,5],[-11.36,-9.27,.21,4],[-14.6,-9.12,.14,0],
      [-4.48,-12.75,.09,0],[-4.65,-10.82,.18,5],[-3.61,-9.28,.28,0]]) {
      const c=Math.cos(yaw),s=Math.sin(yaw),f=Frame.facade(x,z,c,-s,s,c);
      const half=n===4?.82:1.12;
      mound(earth,f,half,.53,n?.307:.29,!n);
      for(let i=0;i<n;i++)for(const sign of [-1,1]) {
        const h=.147+.022*Math.sin(4*i+z);
        const p=f.p((i-(n-1)*.5)*.405,h,sign*.19);
        piece(b,'firedBlock',wornBox(.403,.076,.554,.017,.40).rotateX(sign*(.71+.033*Math.sin(i))),p.x,p.y+.038,p.z,yaw);
        const q=f.p((i-n*.5)*.405,h+.009,sign*.19);
        piece(b,'firedBlock',wornBox(.046,.103,.55,.011,.36).rotateX(sign*.71),q.x,q.y+.05,q.z,yaw);
      }
      const head=f.p(-half,.0,0);
      b.box('block',.23,.52+(n?.19:0),.47,head.x,-.12,head.z,yaw+.06,false,.15,-.14);
      if(x===-12 || x===-4.65)light(b,earth,f,-half-.39,.28);
    }
    earth.flush(b);
  });
}

// A burial beneath the altar, recorded centuries later. A low sill and
// painted frontal leave both passages and the existing chalice intact.
export function bishopMemorial(b:Builder,x:number,z:number) {
  const yaw=.05;
  stone(b,x,-.14,z+.69,1.77,.32,.55,yaw);
  stone(b,x,.15,z+.678,1.82,.09,.574,yaw,'marble');
  stone(b,x,.218,z+.505,1.43,.416,.135,yaw,'marble');
  panel(b,x+.01,.426,z+.578,1.36,.353,390,508,yaw);
  vessel(b,x-.703,.24,z+.764,[[0,0],[.071,0],[.078,.084],[.054,.125],[.055,.138],[.041,.135],[.038,.087],[0,.066]]);
  lucerna(b,x+.719,.24,z+.709);
}

export function marciano(b: Builder) {
  const {x,z}=SITES.sanctusMarcianus;
  level(b,fastTerrain(x,z)+.21,1127,()=>{
    // A reused cella above a shallow podium. The western door opens to
    // the bridge road through a reconstructed tetrastyle porch.
    marcianoPaving(b);
    b.box('rubble',6.3,4.88,.62,0,-.53,-4);
    marcianoTemple(b);
    for (const s of [-1,1]) {
      const x=s*2.84;
      b.box('rubble',.61,2.67,7.83,x,-.51,-.26);
      b.geo('brick',arcadeGeo(7.84,2.25,.60,3,.69,.97),x,2.1,-.26,Math.PI/2);
      for(const v of [-2.87,-.26,2.35]) {
        stone(b,x,2.057,v,.78,.134,.91,0);
        b.box('wood',.072,1.22,.055,x,2.16,v,0,false);
      }
      for(const v of [-3.56,3.35])column(b,s*2.44,-.02,v,4.30,.185,0,'block');
      b.box('wood',.28,.29,7.92,s*2.36,4.05,-.26,0,false);
      for(let j=0;j<2;j++)stone(b,s*(1.5+j*1.04),-.43,3.796,1.038,.63,.23);
      // Short benches against the walls, leaving a way around the table.
      stone(b,s*2.07,.43,.64,.50,.095,3.64,0,'wood');
      b.collide(new T.BoxGeometry(.49,.52,3.6).translate(s*2.07,.26,.64));
      for(const v of [-.92,2.19])stone(b,s*2.07,-.01,v,.36,.45,.18,0,'wood');
    }
    for(const v of [-3.27,-1.23,.99,3.45])b.box('wood',5.82,.215,.22,0,4.075,v,0,false);
    gable(b,9.9,6.3,1.23,0,4.35,.69,Math.PI/2,'plaster',.38);
    // Mineral pigment on lime. A pair of birds drinks from the same cup.
    stone(b,0,.68,-3.60,3.85,3.24,.204,0,'plaster');
    panel(b,0,2.28,-3.49,3.70,3.04,4,382);
    for(const s of [-1,1]){
      stone(b,s*.58,-.01,-2.29,.19,.889,.69);
      stone(b,s*.58,.73,-2.29,.32,.104,.79);
      stone(b,s*1.84,0,-2.92,.34,1.22,.36);
      stone(b,s*1.84,1.17,-2.92,.49,.126,.50);
      lucerna(b,s*1.84,1.296,-2.92);
      stone(b,s*.98,0,4.12,.43,1.03,.42);
      lucerna(b,s*.98,1.03,4.12);
    }
    stone(b,0,.82,-2.29,1.81,.145,.99,.005,'marble');
    b.collide(new T.BoxGeometry(1.81,.965,.99).translate(0,.48,-2.29));
    stone(b,.11,.96,-2.28,.72,.023,1.04,.01,'linen');
    stone(b,.11,.593,-1.766,.72,.384,.029,0,'linen');
    vessel(b,.47,.982,-2.45,[[0,0],[.11,0],[.059,.033],[.05,.084],[.123,.155],[.119,.19],[.1,.191],[.084,.154],[0,.122]]);
    lucerna(b,-.56,.965,-2.17);
    // Paired doors folded back against the portico.
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)stone(b,s*(1.04+.175*j),.016,3.916,.175,2.37,.106,0,'wood');
      for(const y of [.35,1.94])stone(b,s*1.39,y,3.982,.86,.099,.064,0,'iron');
    }
  });
}
