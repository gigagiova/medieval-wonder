import { bench } from '../arch/bench';
import { BoxGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { DETAIL, rng, type Builder } from '../builder';
import { Acc, Frame, box, R, withStream, coppo } from '../arch/kit';
import { tiledGable } from '../arch/roof';
import { gardenBeds } from '../arch/garden';
import { jar, stroke } from '../arch/workshop';
import { brickBay } from '../arch/brick-bay';
import { arcadeGeo, column } from '../shapes';
import { bracketLantern, lucerna, polykandelon, candle } from '../lights';
import { interiorAnchors, interiorFrame } from './interiors';
import type { LotData } from './fabric';
import { baseHeight, type P2 } from './geo';
import { modestoFrame, SITES } from './sites';
import { modestoBaths } from './modesto-baths';
import { markReadable } from './readables';

// Old Triggio site. The church, walks and ranges share a single terrace.
// The AD 700 interpretation and the limits of the evidence are in SAN-MODESTO.md.
const yaw = modestoFrame.rot, c = Math.cos(yaw), s = -Math.sin(yaw);
const F = Frame.facade(0,0,c,s,-s,c);
export const modestoPoint = (u:number,v:number): P2 => [c*u-s*v,s*u+c*v];
const at = modestoPoint;
const rect = (x:number,z:number,X:number,Z:number) => [at(x,z),at(x,Z),at(X,Z),at(X,z)];
export const MODESTO_FLOOR = rect(-5,-4,17,22);
export const MODESTO_LOT: LotData = {
  c: rect(-5,-3.8,13,3.8),
  front: { a: at(-5,-3.8), b: at(-5,3.8), out: [-c,-s] },
  h: 5.7, street: 2, seed: 649787,
  explore: { id: 'sanctusModestus', kind: 'ecclesia' },
};
export function modestoDatum() {
  const site = SITES.sanctusModestus;
  return baseHeight(site.x,site.z)+.14;
}

const crosswise = yaw-Math.PI/2;
function precinct(b:Builder, a:Acc) {
  modestoBaths(b);
  // Window strips sit on continuous sills. Through openings give the
  // writing benches southern light and break up the high church walls.
  function wall(u:number,v:number,len:number,h:number,turn=false,lights=0) {
    const [x,z]=at(u,v), rot=turn?crosswise:yaw;
    const sill=h>5?3.84:1.29;
    b.box('rubble',len,lights?sill+.19:h+.17,.56,x,-.12,z,rot);
    if(!lights)return;
    const rise=h>5?.83:1.1;
    if(b.mode==='collide')return;
    for(let i=0;i<lights;i++){
      const gap=len*((i+.5)/lights-.5);
      const U=u+(turn?0:gap), V=v+(turn?gap:0);
      // One curved bay per mesh. Splitting up the fan prevents the
      // tessellator refining a whole wall at the scale of a window arch.
      const [wx,wz]=at(U,V);
      b.geo('rubble',arcadeGeo(len/lights+.05,h-sill+.09,.56,1,.59,rise),wx,sill-.04,wz,rot,false,0,0,true);
      box(a,'limestone',F,U,sill,V,turn?.37:.5,.075,turn?.5:.37,.01);
      box(a,'wood',F,U,sill+rise*.58,V,.027,rise*.7,.028,.004);
      box(a,'wood',F,U,sill+rise*.68,V,turn?.03:.34,.024,turn?.34:.03,.004);
    }
  }
  function gate(u:number,v:number,len:number,h:number,turn:boolean,w=1.65) {
    const [x,z]=at(u,v), rot=turn?crosswise:yaw;
    const bay=3.4, gap=(len+bay)/4;
    for(const sign of [-1,1])wall(u+(turn?0:sign*gap),v+(turn?sign*gap:0),(len-bay)/2+.12,h,turn);
    const mode=b.mode;
    if(mode!=='render'){
      b.mode='collide';
      b.geo('rubble',arcadeGeo(bay,3.55,.56,1,w,1.97),x,-.12,z,rot,true,0,0,true);
      b.mode=mode;
    }
    const f=Frame.facade(x,z,Math.cos(rot),-Math.sin(rot),Math.sin(rot),Math.cos(rot));
    brickBay(b,f,0,0,-.12,bay,3.55,.56,w,1.97,'rubble');
    b.box('rubble',bay+.2,h-3.25,.56,x,3.32,z,rot,false);
  }
  const H=MODESTO_LOT.h, door=interiorFrame(MODESTO_LOT).door-3.8;
  gate(-4.71,door,7.64,H,true,1.95);
  wall(4,-3.52,17.65,H,false,5);
  wall(12.71,0,7.6,H,true);
  gate(4,3.52,17.67,H,false,1.86);
  // A low entry range, the eastern common room, and the south study.
  gate(-4.71,6.2,5.22,4.42,true);
  wall(-4.71,15.22,13.5,4.42,true,4);
  gate(13,9.05,11.5,4.63,true);
  wall(13,16.48,3.7,4.63,true);
  wall(14.87,3.52,4.21,4.63);
  wall(16.71,12.59,18.76,4.63,true,5);
  wall(14.87,21.7,4.21,4.63);
  wall(4,21.7,17.65,4.56,false,5);
  gate(4,18.27,17.7,4.56,false,1.82);

  if (b.mode==='collide')return;
  const roof=(u:number,v:number,len:number,d:number,y:number,rise:number,rot=yaw)=>{
    const [x,z]=at(u,v);
    tiledGable(b,a,len,d,rise,x,y-.1,z,rot,.43,{course:.85,pitch:.43,seg:2,sag:.045});
  };
  roof(4,0,18,7.6,H,2.22);
  roof(14.86,12.62,18.7,4.27,4.63,1.12,crosswise);
  roof(4,20,17.75,4,4.56,1.16);
  // Tie beams and diagonal braces seat in the masonry, clear of the lights.
  for (const u of [-3,.6,4,7.4,10.9]) {
    box(a,'wood',F,u,5.28,0,.134,.147,3.44,.018);
    for(const sign of [-1,1])stroke(a,'wood',[F.p(u,4.32,sign*3.34),F.p(u,5.29,sign*2.43)],.124,.097);
  }
  for(const u of [-3,0,3,6,9,12])box(a,'wood',F,u,4.27,20,.095,.112,1.76,.014);
  for(const v of [5,8,11,14,17,20])box(a,'wood',F,14.86,4.34,v,1.8,.112,.095,.014);
}

// Four trapezoidal roofs share the same hip lines, including underneath.
// Courses of coppi run to the eaves and heavy hip tiles cover the diagonals.
function walkRoof(a:Acc,x:number,z:number,len:number,rot:number) {
  const frame=Frame.facade(x,z,Math.cos(rot),-Math.sin(rot),Math.sin(rot),Math.cos(rot));
  const p=(i:number,t:number,dy=0)=>frame.p(i,4.46-t*.84+dy,3*t-2.5);
  const l=len/2+2.5, e=l-3;
  const pair=(dy:number)=>[p(-l,0,dy),p(l,0,dy),p(e,1,dy),p(-e,1,dy)];
  a.hexa('wood',[...pair(-.13),...pair(0)],true,true);
  box(a,'wood',frame,0,3.61,0,len/2+.1,.119,.235,.01);
  for(let i=-l+.21;i<l;i+=R(.34,.42)){
    const end=Math.min(1,(l-Math.abs(i))/3);
    if(end<.08)continue;
    coppo(a,'roof',p(i,0,.02),p(i,end,.02),frame.y,frame.x,.084,.105,3);
    if(!DETAIL.mid&&R(0,1)<.38)stroke(a,'wood',[p(i,0,-.156),p(i,end,-.156)],.061,.051);
  }
  coppo(a,'roof',p(-l,0,.04),p(-e,1,.04),frame.y,frame.x,.17,.18,5);
}

function cloister(b:Builder,a:Acc) {
  // Each corner column carries both returns. Irregular spolia are united
  // by a common impost level. Shafts have a simple collision proxy.
  const sides=[
    [-2.25,6.05,12.75,5,yaw],[10.5,6.05,9.7,4,crosswise],
    [10.5,15.75,12.75,5,yaw-Math.PI],[-2.25,15.75,9.7,4,yaw+Math.PI/2]
  ];
  for (const [u,v,len,n,rot] of sides){
    const [x,z]=at(u,v), bay=len/n;
    const X=Math.cos(rot), Z=-Math.sin(rot);
    for(let i=0;i<n;i++){
      const px=x+X*i*bay,pz=z+Z*i*bay;
      column(b,px,0,pz,2.055,i===0?.208:.158+.009*(i%3),0,i===2?'limestone':'marble');
    }
    if(b.mode==='collide')continue;
    const U=x+X*len/2, V=z+Z*len/2;

    const frame=Frame.facade(x,z,X,Z,-Z,X);
    for(let i=0;i<n;i++){
      brickBay(b,frame,(i+.5)*bay,0,2,bay+.026,1.62,.41,bay-.44,.236,'plaster');
      box(a,'limestone',frame,i*bay,2,0,.292,.086,.284,.012);
    }
    walkRoof(a,U,V,len,rot);
  }
}

const writingDesks=[-2.9,2.75,9.6];
function fittings(b:Builder,a:Acc) {
  const random=rng(852);
  // Low tables by the windows, with trestle feet. Collision needs only
  // their outside extent, never the book leaves, lamps or little vessels.
  function table(u:number,v:number,len:number,h:number,depth:number,turn=false) {
    const [x,z]=at(u,v),rot=turn?crosswise:yaw;
    const f=Frame.facade(x,z,Math.cos(rot),-Math.sin(rot),Math.sin(rot),Math.cos(rot));
    if(b.mode!=='render')b.collide(new BoxGeometry(len,h,depth).rotateY(rot).translate(x,h/2,z));
    if(b.mode==='collide')return;
    box(a,'wood',f,0,h-.045,0,len/2,.045,depth/2,.006);
    for(const sign of [-1,1]) {
      const i=sign*(len/2-.23);
      box(a,'wood',f,i,h-.125,0,.071,.048,depth*.475,.008);
      // Join the low stretcher to the legs, keeping the same splay.
      box(a,'wood',f,i+sign*.035,h*.4,0,.049,.045,depth*.39,0,true);
      for(const w of [-1,1])stroke(a,'wood',[f.p(i,h-.1,w*depth*.265),f.p(i+sign*.066,-.07,w*depth*.43)],.058,.047);
    }
    box(a,'wood',f,0,h*.4,0,len*.49,.058,.049,.009);
  }
  for(const u of writingDesks)table(u,20.77,2.48,.87,.89);
  table(15.56,13.25,4.25,.81,.85,true);
  const refectory=at(14.54,13.25);
  bench(b,...refectory,crosswise,3.67,.39,.43);
  for(const v of [-2.84,2.84]) bench(b,...at(7.24,v),yaw,4.09,.395,.435);
  const [x,z]=at(11.6,0);
  b.box('limestone',.73,.92,1.3,x,-.07,z,yaw);
  b.box('marble',1,.19,1.86,x,.82,z,yaw);
  if(b.mode==='collide')return;
  // Two groups of quaternions flex away from a common binding. The
  // rubric, ruled lines and reed all follow the surface of the folio.
  function codex(u:number,v:number,y:number) {
    box(a,'cloth',F,u,y+.025,v,.298,.024,.205,.004);
    for(const side of [-1,1]) {
      const p=(i:number,j:number,d:number)=>F.p(u+side*i,y+.049+i*.125+d,v+j);
      const page=(d:number)=>[p(.008,-.18,d),p(.275,-.18,d),p(.275,.18,d),p(.008,.18,d)];
      a.hexa('bone',[...page(-.018),...page(.048)],true,true);
      if(!DETAIL.mid)for(let j=0;j<8;j++){
        const vv=-.136+j*.037;
        stroke(a,j?'iron':'clay',[p(.055,vv,.051),p(R(.158,.238),vv,.051)],j?.003:.006,.003,3);
      }
    }
    box(a,'gilt',F,u,y+.046,v,.011,.012,.208);
  }
  for(const u of writingDesks){
    codex(u,20.76,.87);
    jar(a,F,u+.48,20.9,.123,.072,random,.867);
    stroke(a,'straw',[F.p(u+.48,.96,20.9),F.p(u+.56,1.22,20.93)],.013,.006);
    const [lx,lz]=at(u-.72,20.69);
    lucerna(b,lx,.875,lz,yaw);
    for(let i=0;i<3;i++){
      box(a,i===1?'cloth':'wood',F,u+.87,.919+.098*i,20.72,.149,.046,.191,.006);
      box(a,'bronze',F,u+.87,.919+.098*i,20.52,.032,.043,.016,.004);
    }
  }
  // A meal laid out in the common room.
  for(const v of [11.8,12.8,13.8,14.8]){
    jar(a,F,15.48,v,.12,.129,random,.808);
    jar(a,F,15.67,v+.26,.154,.071,random,.808);
  }
  for(const v of [4.27,4.86,5.48,6.07])jar(a,F,16.02,v,R(.47,.74),R(.174,.254),random,-.04);
  const [lx,lz]=at(15.47,13.25);
  candle(b,lx,.81,lz,.31);

  // A wall hanging and a small, flared cross of gilt metal at the east end.
  box(a,'cloth',F,12.355,2.84,0,.062,1.96,1.54,.025);
  for(const sign of [-1,1]) {
    box(a,'gilt',F,12.276,2.84,sign*1.359,.02,1.896,.026,.003);
    box(a,'gilt',F,12.276,2.84+sign*1.73,0,.022,.032,1.47,.003);
    const [cx,cz]=at(11.6,sign*.693);
    candle(b,cx,1.027,cz,sign===1?.28:.43,false,sign===1);
  }
  for(let i=0;i<4;i++){
    const tip=i===2?1.46:.915;
    const p=(r:number,d:number,du:number)=>F.p(12.24+du,3.25+r*Math.cos(i*Math.PI/2)-d*Math.sin(i*Math.PI/2),r*Math.sin(i*Math.PI/2)+d*Math.cos(i*Math.PI/2));
    const arm=(du:number)=>[p(0,-.073,du),p(tip,-.186,du),p(tip,.186,du),p(0,.073,du)];
    a.hexa('gilt',[...arm(-.036),...arm(.095)],true,true);
  }
  box(a,'cloth',F,11.6,1.014,0,.456,.015,.85,.003);
  codex(11.5,0,1.028);
  const [px,pz]=at(4,0);
  polykandelon(b,px,3.24,pz,5.32,7);
  // The two outward-facing lamps distinguish the separate entrances.
  for(const [u,v,r] of [[-4.89,-1.85,crosswise],[-4.89,4.78,crosswise],[-4.5,13,crosswise+Math.PI],[12.81,7,crosswise],[6,18.1,yaw+Math.PI],[1,3.73,yaw]]) {
    const [wx,wz]=at(u,v);bracketLantern(b,wx,1.94,wz,r);
  }
  box(a,'marble',F,-4.997,4.22,0,.09,.755,.106,.008);
  box(a,'marble',F,-4.996,4.46,0,.095,.106,.524,.008);
}

function garth(b:Builder,a:Acc) {
  // A reused basin for washing. The turned section runs back to the
  // centre so the dry bowl has an inside, lip, underside and foot.
  const [x,z]=at(4,10.8);
  if(b.mode!=='render') b.collide(new CylinderGeometry(.9,.77,.91,12).translate(x,.45,z));
  // Fragment of a heated floor at the edge of the garden. A cut-back
  // deck exposes short square tile stacks beneath the later paving.
  const [rx,rz]=at(8.05,13.43);
  b.box('brick',3.16,.22,2.09,rx,-.11,rz,yaw);
  if(b.mode!=='render') b.collide(new BoxGeometry(2.76,.66,1.77).rotateY(yaw).translate(rx,.32,rz));
  if(b.mode==='collide')return;
  b.geo('marble',new LatheGeometry([[0,-.13],[.63,-.13],[.625,.12],[.49,.18],[.42,.25],[.35,.46],
    [.49,.58],[.77,.66],[.88,.79],[.93,.925],[.9,.974],[.8,.97],[.74,.796],[.57,.74],[0,.724]]
    .map(([r,h])=>new Vector2(r,h)),DETAIL.mid?12:24),x,0,z,0,false,0,0,true);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++) {
    const u=6.86+i*.595,v=12.85+j*.58,covered=i>1&&j>0;
    const levels=covered?6:1+(i*3+j*2)%5;
    // Individual tiles are small enough to be culled at middle detail.
    // Keep a single continuous pier there so the deck is always supported.
    if(DETAIL.mid) {
      const h=.081*levels;
      const layer=(y:number)=>[F.p(u-.143,y,v-.143),F.p(u+.143,y,v-.143),F.p(u+.143,y,v+.143),F.p(u-.143,y,v+.143)];
      a.hexa('brick',[...layer(.078),...layer(.106+h)],true,true);
    } else for(let k=0;k<levels;k++)box(a,'brick',F,u,.129+k*.081,v,.143,.043,.143,.007,true);
    if(covered)box(a,'limestone',F,u,.651,v,.296,.097,.287,.012);
  }
  gardenBeds(b,[8.1,9,12.82,13.74].flatMap((v,i)=>[
    ...(i<2?[]:[{a:at(-.82,v),b:at(1.94,v+.055)}]),
    ...(i>1?[]:[{a:at(6.03,v),b:at(8.96,v-.097)}])
  ]),852);
}

export function buildSanModesto(b:Builder) {
  const saved=b.absY;
  b.absY=modestoDatum();
  try {
    withStream(649774,()=>{
      const a=new Acc();
      precinct(b,a);
      cloister(b,a);
      fittings(b,a);
      garth(b,a);
      a.flush(b);
    });
    if(b.mode!=='collide') {
      markReadable('sanctusModestus',...interiorAnchors(MODESTO_LOT).read,b.absY);
      // The brothers are copying the same psalm as the altar book.
      for (const u of writingDesks) {
        const [x,z]=at(u,20.76);
        markReadable('sanctusModestus',x,.98,z,b.absY);
      }
    }
  } finally { b.absY=saved; }
}
