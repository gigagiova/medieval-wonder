// A conjectural fortified house over the stair in the ducal orchard.
// See docs/benevento/CISTERNA.md for the separate Castellum Aquae site.
import { CylinderGeometry, Vector3 } from 'three';
import { Acc, Frame, R, box, coppo, planks, voussoirs, withStream } from '../arch/kit';
import { bough, cornice, sweep } from '../arch/carve';
import { tiledGable } from '../arch/roof';
import type { Builder } from '../builder';
import { bracketLantern, lucerna } from '../lights';
import type { MatName } from '../materials';
import { arcadeGeo } from '../shapes';

const F = Frame.facade(0,0,1,0,0,1);
const {sin,cos,PI}=Math;

// A single cap and the same opening in the player's floor as in the
// render. The cistern supplies the edging and the first tread itself.
function court(b:Builder) {
  const floor=new Acc();
  const slab=(x:number,z:number,u:number,v:number)=>
    box(floor,'slab',F,(x+u)/2,-.32,(z+v)/2,(u-x)/2,.32,(v-z)/2,0,true);
  slab(-5.5,-6.5,-1.36,5.75);
  slab(1.36,-6.5,5.5,5.75);
  slab(-1.36,-6.5,1.36,-4.55);
  slab(-1.36,3,1.36,5.75);
  floor.flush(b,true,true);
}

// A battered corner tower. Course edges are complete closed rings. The
// recesses are cut out between the same rings, then lined in fired brick.
function drum(b:Builder,a:Acc) {
  const x=-4.68,z=3.91;
  if(b.mode!=='render') b.collide(new CylinderGeometry(1.69,1.91,7.31,16).translate(x,3.33,z));
  if(b.mode==='collide')return;
  const n=32;
  const p=(i:number,y:number,r:number)=>{
    const t=i*2*PI/n;
    const R=r+.042*sin(3*t+.34)+.027*cos(4*t+.13*y);
    return F.p(x+R*sin(t)-.011*y,y+.034*sin(3*t+y*.18),z+R*cos(t)+.007*y);
  };
  const course=(m:MatName,levels:number[][])=>sweep(a,m,levels.map(([y,r])=>
    Array.from({length:n},(_,i)=>p(i,y,r))));
  course('bigstone',[[-.68,1.96],[.41,1.92],[.82,1.84],[.91,1.76]]);
  course('rubble',[[.77,1.8],[1.64,1.74],[2.8,1.65],[4.48,1.62],[5.23,1.6]]);
  course('brick',[[3.84,1.6],[3.89,1.683],[4.04,1.674],[4.09,1.58]]);
  course('stone',[[5.12,1.58],[5.18,1.68],[5.28,1.7],[5.34,1.58]]);
  course('rubble',[[5.21,1.23],[6.91,1.19]]);
  const ring = (i:number,r:number) => [p(i,5.3,r),p(i+1,5.3,r),p(i+1,6.56,r),p(i,6.56,r)];
  for(let i=0;i<n;i++){
    if(i%4!==0){
      const [l,r,t,u]=ring(i,1.62);
      a.quad('rubble',l,r,t,u,F.p(x,6,z));
      continue;
    }
    const [l,r,t,u]=ring(i,1.62),[L,R,T,U]=ring(i,1.16);
    const inside=p(i+.5,5.92,1.4);
    for (const [q,s,v,w] of [[l,L,U,u],[r,t,T,R],[u,U,T,t],[l,r,R,L]]) {
      a.quad('brick',q,s,v,w,q.clone().multiplyScalar(2).sub(inside));
    }
    const [ll,rr,tt,uu]=ring(i,1.29);
    a.quad(i===0||i===8?'window':'iron',ll,rr,tt,uu,F.p(x,6,z));
    bough(a,F,[p(i+.48,5.23,1.43).toArray().concat(.035),p(i+.54,6.64,1.43).toArray().concat(.042)],5);
  }
  course('rubble',[[6.52,1.62],[6.77,1.66],[6.91,1.75]]);
  course('brick',[[6.83,1.69],[6.9,1.85],[7.02,1.9],[7.09,1.8]]);
  course('wood',[[7,1.86],[7.07,2.04],[7.16,2.08]]);
  course('roof',[[7.09,2.08],[7.15,2.12],[7.74,1.29],[8.86,.23],[8.95,.13]]);
  course('clay',[[8.75,.26],[8.97,.25],[9.15,.14],[9.2,.035]]);
  for(let i=0;i<n;i++){
    const side=new Vector3(cos(i*PI/16),0,-sin(i*PI/16));
    const eave=p(i,7.13,R(2.11,2.23)), knee=p(i,7.754,1.29);
    coppo(a,'roof',knee,eave,F.y,side,.077,.101,3,3,true);
    if(i%2===0)coppo(a,'roof',p(i,8.84,.22),knee,F.y,side,.05,.086,3,3,true);
  }
}

// Mortared orchard wall on a heavy foot of reused limestone. Courses
// bond across the two returns. Ivy and free timber are kept off the wall.
function precinct(b:Builder,a:Acc) {
  b.box('rubble',11,4.65,.89,0,-.21,-6.05);
  for(const side of [-1,1]){
    b.box('rubble',.88,4.58,11.71,side*5.04,-.19,-.27);
    b.box('bigstone',1.07,1.03,11.89,side*5.04,-.21,-.22);
    if(b.mode==='collide')continue;
    const face=Frame.facade(5.04*side,-.24,0,1,side,0);
    cornice(a,face,'brick',4.14,0,5.93,.113,.65,117+side);
    cornice(a,face,'block',4.36,0,5.98,.077,.626,153+side);
  }
  b.geo('rubble',arcadeGeo(10.96,4.58,.92,1,2.73,2.19),0,-.19,5.25,0,true,0,0,true);
  if(b.mode==='collide')return;
  const g=Frame.facade(0,5.25,1,0,0,1);
  for(const side of [-1,1]){
    for(const dir of [-1,1]) {
      const f=Frame.facade(0,5.25,1,0,0,dir);
      // The jambs step outward as they approach the plinth.
      for(let j=0;j<5;j++){
        const w=.21+(4-j)*.012;
        box(a,j===0?'marble':'stone',f,side*(1.334+w),j*.391+.17,.32,w,.204,.285,.013);
      }
      box(a,'marble',f,1.59*side,1.963,.34,.323,.102,.333,.008);
    }
  }
  for(const dir of [-1,1]){
    const f=Frame.facade(0,5.25,1,0,0,dir);
    voussoirs(a,'brick',f,0,2,1.32,1.64,.296,.567,0,PI,.17);
    voussoirs(a,'stone',f,0,2,1.644,1.79,.298,.51,0,PI,.316);
  }
  // The keeper bolts the paired gate leaves across this opening at night.
  // Fold them right back, clear of the stair and the path around it.
  for(const sign of [-1,1]){
    const door=Frame.facade(sign*1.44,4.692,sign*.994,-.107,-sign*.107,-.994);
    planks(a,'wood',door,0,1.36,.045,u=>1.94+Math.sqrt(Math.max(0,1.34**2-(1.37-u)**2)),0,.109,.153);
    for(const h of [.36,1.68]) {
      box(a,'wood',door,.68,h,.05,.646,.081,.068);
      box(a,'iron',door,.35,h,.118,.431,.037,.014);
    }
  }
  cornice(a,g,'brick',4.072,0,5.53,.10,.647,431);
  cornice(a,g,'block',4.35,0,5.59,.124,.674,433);
  for(let i=0;i<4;i++)box(a,'bigstone',g,2.34+i*.931,.242,.285,.475,.455,.282,.031);
  // Recut dedicatory stone with a flared cross over the keystone.
  box(a,'marble',g,0,3.783,.556,.291,.299,.102,.01);
  box(a,'brick',g,0,3.78,.655,.041,.041,.042,0,true);
  for(let i=0;i<4;i++){
    const t=i*PI/2;
    const q=(u:number,v:number,w:number)=>g.p(cos(t)*u-sin(t)*v,3.78+sin(t)*u+cos(t)*v,w);
    const layer=(w:number)=>[q(.041,-.041,w),q(.215,-.088,w),q(.215,.088,w),q(.041,.041,w)];
    a.hexa('brick',[...layer(.611),...layer(.697)],true,true);
  }
  bracketLantern(b,2.13,2.052,5.64,0);
}

// The upper hall bridges the two lateral walks and spans the lower
// stair. Its long beams land on the side walls and on the two piers.
function upperHall(b:Builder,a:Acc) {
  for(const sign of [-1,1]){
    b.box('bigstone',.95,3.49,.974,sign*2.027,-.13,-.805);
    if(b.mode!=='collide'){
      box(a,'marble',F,sign*2.027,3.19,-.805,.619,.149,.61,.015);
      box(a,'block',F,sign*2.027,.27,-.805,.548,.288,.536,.015);
    }
  }
  if(b.mode!=='render') b.collide(new CylinderGeometry(.72,.72,.51,8).scale(.6,1,1.98).translate(-4.22,.215,-3.02));
  if(b.mode==='collide')return;
  // Thick floor, including its underside. Alternating beam ends supported
  // by the outer walls and raised cheeks of the stair.
  for(let i=-5;i<=0;i++){
    box(a,'wood',F,0,3.43,i-.55,4.98,.16,.145,.012);
  }
  for(const x of [-2,2])box(a,'wood',F,x,3.312,-3.32,.144,.103,3.101,.007);
  b.box('wood',10.1,.24,6.01,0,3.521,-3.22,0,false);
  b.box('rubble',10.88,2.89,5.69,0,3.67,-3.582,0,false);
  b.box('rubble',10.43,2.59,5.16,0,6.46,-3.746,0,false);
  // A wide field of pale plaster, recessed under the roof. Return both
  // cheeks behind the reveals so the glow stays inside the hall.
  b.box('plaster',.97,2.57,1.39,-4.849,6.48,-.89,0,false);
  b.box('plaster',.97,2.57,1.39,4.849,6.48,-.89,0,false);
  for(let i=-2;i<=2;i++){
    const x=i*1.789;
    b.geo('plaster',arcadeGeo(1.80,2.59,.824,1,.907,1.127),x,6.443,-.647,0,false,0,0,true);
    box(a,'block',F,x,6.52,-.56,.745,.084,.538,.009);
    voussoirs(a,'brick',F,x,7.57,.44,.647,-.426,-.166,0,PI,.158);
    box(a,i===-1||i===1||i===2?'window':'iron',F,x,7.235,-1.134,.638,.891,.037,0,true);
    for(let j=-1;j<=1;j++) {
      const top=8.12-.081*j*j;
      box(a,'wood',F,x+j*.229,(6.492+top)*.5,-.865,.027,(top-6.492)*.5,.048,.009);
    }
    box(a,'wood',F,x,7.44,-.791,.519,.04,.065,.009);
  }
  // Brick and corbel courses at the former Roman wall head.
  const front=Frame.facade(0,-.25,1,0,0,1);
  for(const h of [3.945,6.242,8.708]){
    cornice(a,front,h>8?'wood':'brick',h,0,5.513,.137,.315,171+Math.floor(h));
  }
  for(let i=-8;i<=8;i++){
    box(a,'stone',front,i*.607,6.056+R(-.079,.072),.063,.104,.192,.15,.012);
  }
  // Recessed slit lights in asymmetric stone surrounds, paired in the
  // central bay so some light reaches the court through the grille.
  let prev=-5.44;
  const pier=(from:number,to:number)=>b.box('rubble',to-from+.054,2.91,.649,(from+to)*.5,3.664,-.537,0,false);
  for(const x of [-3.73,-.46,.46,3.73]){
    pier(prev,x-.376);
    prev=x+.376;
    b.box('rubble',.77,.97,.69,x,3.65,-.54,0,false);
    b.geo('rubble',arcadeGeo(.79,2.01,.678,1,.238,.94),x,4.561,-.546,0,false,0,0,true);
    box(a,'stone',front,x,4.548,.008,.344,.071,.159,.011);
    box(a,'brick',front,x,5.68,.015,.322,.097,.142,.009);
    box(a,Math.abs(x)<1?'window':'iron',front,x,5.035,-.295,.175,.613,.035,0,true);
  }
  pier(prev,5.44);
  b.lamp('window',F.p(-.07,4.98,.167));
  tiledGable(b,a,10.57,6.113,1.975,0,8.94,-3.259,0,.604,{pitch:.434,course:.831,seg:2,sag:.073});
  bracketLantern(b,2.09,1.894,-.392,0);
  // Low stone seat in the deep shadow of the court, jug and an oil lamp.
  box(a,'bigstone',F,-4.22,.199,-3.02,.384,.23,1.254,.023);
  box(a,'marble',F,-4.19,.43,-3.02,.414,.067,1.294,.013);
  lucerna(b,-4.01,.499,-2.149,1.83);
  const rings=[[.469,.168],[.59,.24],[.815,.262],[.963,.172],[1.031,.11],[1.102,.13],[1.146,.119]];
  sweep(a,'clay',rings.map(([h,r])=>Array.from({length:13},(_,i)=>F.p(-4.135+r*cos(i*PI*2/13),h,-3.44+r*sin(i*PI*2/13)))));
  bough(a,F,[[-4.05,1.07,-3.44,.035],[-3.878,1.042,-3.44,.037],[-3.81,.933,-3.44,.041],[-3.94,.796,-3.44,.042]],7,'clay');
}

export function cisternCastle(b:Builder) {
  withStream(766001,()=>{
    const a=new Acc();
    court(b);
    drum(b,a);
    precinct(b,a);
    upperHall(b,a);
    a.flush(b);
  });
}
