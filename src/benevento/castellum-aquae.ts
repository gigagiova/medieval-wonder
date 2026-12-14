// The high Roman reservoir reused by the Lombard watch. The measured
// curtain stays in place. The shoulder at its nearest bend carries a stair
// from the reservoir terrace to the walk. See CASTELLUM-AQUAE.md.
import * as T from 'three';
import { DETAIL, type Builder, rng } from '../builder';
import { Acc, Frame, R, box, masonry, voussoirs, withStream } from '../arch/kit';
import { stroke, jar } from '../arch/workshop';
import { tiledGable } from '../arch/roof';
import { bracketLantern, lucerna, brazier, torch } from '../lights';
import type { MatName } from '../materials';
import { fastTerrain } from '../displace';
import { markReadable } from './readables';
import { SITES } from './sites';

const hall = Frame.facade(0,0,1,0,0,1);
const p = hall.p.bind(hall);
const deck = 6.7;
const door = -16/3;
// Vertex of the registered bend southeast of the upper town.
export const AQUAE_JOIN = [623.55,172.64] as const;
export function aquaeDatum() {
  const s=SITES.castellumAquae;
  return fastTerrain(s.x,s.z);
}
export function watchLanding() {
  const s=SITES.castellumAquae, c=Math.cos(s.rot), t=Math.sin(s.rot);
  const dx=AQUAE_JOIN[0]-s.x, dz=AQUAE_JOIN[1]-s.z;
  return p(dx*c-dz*t,fastTerrain(...AQUAE_JOIN)+8-aquaeDatum(),dx*t+dz*c);
}

// Construct the arches and spandrels from the same curved profile. The
// voussoirs only articulate the face. No individual brick is load bearing.
function arcade(b:Builder, a:Acc, f:Frame, bays:number, bay:number, thick:number,
    h:number, spring:number, r:number, outer:MatName, ring:MatName, rear=true) {
  const L=bays*bay, t=thick/2, feet=-1.25;
  const wall=new Acc();
  const strip=(x:number,X:number,l:number,L:number,u:number,U:number,base:boolean,top:boolean) => {
    const inside=f.p((x+X)/2,(l+L+u+U)/4,0);
    for(const s of [-t,t])wall.quad(outer,f.p(x,l,s),f.p(X,L,s),f.p(X,U,s),f.p(x,u,s),inside);
    if(base) wall.quad(outer,f.p(x,l,t),f.p(X,L,t),f.p(X,L,-t),f.p(x,l,-t),inside);
    if(top) wall.quad(outer,f.p(x,u,t),f.p(X,U,t),f.p(X,U,-t),f.p(x,u,-t),inside);
  };
  const end=(x:number,bottom:number,top:number,side:number) => {
    wall.quad(outer,f.p(x,bottom,-t),f.p(x,bottom,t),f.p(x,top,t),f.p(x,top,-t),f.p(x+side,bottom,0));
  };
  for(let k=0;k<=bays;k++){
    const x=bay*k-L/2;
    const lo=k?x-bay/2+r:x,hi=k<bays?x+bay/2-r:x;
    const levels=[feet, .46, spring, (h+spring)/2, h];
    for(let j=1;j<levels.length;j++){
      const l=levels[j-1],u=levels[j];
      strip(lo,hi,l,l,u,u,j===1,j===levels.length-1);
      if(k===0 || u<=spring) end(lo,l,u,1);
      if(k===bays || u<=spring) end(hi,l,u,-1);
    }
    if(k===bays) break;
    const cx=x+bay/2, n=DETAIL.mid?12:22;
    const node=(i:number)=>{
      const angle=Math.PI*i/n;
      return [cx-r*Math.cos(angle),spring+r*Math.sin(angle)*(1-.035*Math.sin(angle)**2)];
    };
    for(let i=1;i<=n;i++){
      const [u,v]=node(i-1), [U,V]=node(i);
      strip(u,U,v,V,h,h,true,true);
    }
    if(b.mode==='collide')continue;
    for(const s of rear?[1,-1]:[1]){
      const face=new Frame(f.o,f.x,f.y,f.z.clone().multiplyScalar(s));
      voussoirs(a,ring,face,cx,spring,r-.035,r+.34,t-.18,t+.055,0,Math.PI,.295);
      for(const dir of [-1,1]){
        const j=cx+dir*r;
        box(a,'block',face,j+dir*.235,spring-.085,t-.005,.34,.09,.145,.008);
        if(DETAIL.mid)continue;
        const rows=Math.ceil(spring/.4);
        masonry(a,outer,face,j,dir,t,Array.from({length:rows},(_,i)=>({
          y:.05+i*(spring-.15)/rows,h:(spring-.15)/rows,width:R(.24,.41)
        })));
      }
    }
  }
  wall.flush(b,true);
}

function reservoir(b:Builder,a:Acc) {
  const solid=new Acc();
  // Sealed floor projects beneath the threshold and the guard’s post.
  box(solid,'slab',hall,0,-.22,1.20,8.04,.35,6.97,0,true);
  box(solid,'slab',hall,0,6.30,0,8.065,.4,6.04,0,true);
  solid.flush(b,true,true);
  arcade(b,a,Frame.facade(0,5.43,1,0,0,1),3,16/3,1.12,6.24,2.57,1.34,'brick','block',false);
  // A central spine of three communicating bays supports both vaults.
  arcade(b,a,hall,3,4.75,.85,6.16,2.16,1.78,'brick','brick');
  for(const s of [-1,1]) b.box('rubble',1.1,7.08,11.5,s*7.47,-.84,0,0);
  b.box('rubble',16.04,7.08,1.12,0,-.84,-5.43,0);

  // Two old service openings are reduced to small high lights.
  for (const x of [0,-door]){
    b.box('rubble',2.88,2.08,.57,x,-.3,5.38);
    for(const s of [-1,1])b.box('rubble',.98,2.17,.57,x+s*.99,1.58,5.38);
    b.box('rubble',1.62,1.08,.57,x,3.13,5.38);
    if (b.mode==='collide') continue;
    box(a,'limestone',hall,x,1.77,5.42,.93,.102,.429,.008);
    box(a,'limestone',hall,x,3.09,5.42,.91,.144,.398,.014);
    for(const i of [-1,0,1]) stroke(a,'iron',[p(x+.257*i,1.7,5.6),p(x+.24*i,2.56,5.64),p(x+.26*i,3.19,5.56)],.031);
  }
  if(b.mode==='collide')return;

  // Inward-facing continuous barrel linings. The heels disappear into the
  // walls and the crown into the bed of the tank, leaving no open rim.
  for(const z of [-2.66,2.66]){
    const n=DETAIL.mid?12:22;
    const corner=(i:number,j:number)=>{
      const t=Math.PI*j/n,x=-7.13+i*14.26/14;
      return p(x,3.04+Math.sin(t)*(2.47+.055*Math.cos(x*1.66+t)),z+2.51*Math.cos(t));
    };
    for(let i=0;i<14;i++)for(let j=0;j<n;j++)
      a.quad('brick',corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1),p(0,6.35,z+4*Math.cos(Math.PI*(j+.5)/n)));
    for(const x of [-6.82,-2.375,2.375,6.82]){
      const cross=Frame.facade(x,z,0,1,1,0);
      voussoirs(a,'brick',cross,0,3.04,2.365,2.73,-.21,.19,0,Math.PI,.34);
      for (const side of [-1,1])box(a,'block',cross,side*2.34,2.985,0,.266,.15,.315,.012);
    }
  }

  // Lime marks, spouts and bowls in the service aisle.
  for(const x of [-4.52,-.06,4.58]){
    const h=1.27+R(-.08,.16);
    box(a,'limestone',hall,x,h,-4.825,.47,.395,.132,.018);
    spout(a,x,h,-4.7,.52);
    for(const s of [-1,1])box(a,'block',hall,x+s*.94,.363,-4.22,.124,.28,.784,.018);
    box(a,'block',hall,x,.36,-3.59,.95,.26,.143,.019);
    box(a,'limestone',hall,x,.23,-4.19,.842,.145,.507,.01);
    if(!DETAIL.mid) for(let j=0;j<7;j++)
      box(a,'marble',hall,x-.33+.102*j,h-.46+R(-.07,.06),-4.81,.052,R(.12,.29),.07,.006);
  }
  const rnd=rng(701);
  for(const [x,z,h] of [[-3.1,-4,.71],[-2.54,-4.2,.6],[1.33,-4.43,.72],[1.8,-4.15,.49],[-6.32,1.46,.89],[5.59,4.1,.83]])
    jar(a,hall,x,z,h,h*.37,rnd,.127);
  // Shoehorned dressed blocks between brick pilasters, a worn string course,
  // the jambs on each side and the remains of a heavy timber door.
  for(const x of [-7.55,-2.75,2.6,7.52]){
    for(const y of [.42,1.1,1.82,2.56,3.29,4,4.67,5.34])
      box(a,y<1.2?'limestone':'block',hall,x,y,5.96,R(.39,.472),.394,R(.145,.245),.023);
    box(a,'marble',hall,x,5.77,5.964,.585,.115,.31,.012);
  }
  for(let i=0;i<14;i++){
    box(a,'block',hall,-7.48+i*1.151,6.12,5.97,.59,.173,.277,.017);
    box(a,'brick',hall,-7.48+i*1.151,4.681,5.95,.58,.101,.146,.008);
  }
  for (const s of [-1,1]){
    const hinge=Frame.facade(door+s*1.26,5.36,.09*s,-.996,-s,-.09);
    for(let i=0;i<5;i++) box(a,'wood',hinge,.127+i*.256,1.38,0,.131,1.25,.071,.008);
    for(const y of [.42,1.44,2.39])box(a,'iron',hinge,.58,y,.075,.604,.057,.024,.004);
  }
  torch(b,door-1.89,2.36,6.06,0);
  bracketLantern(b,-2.74,2.07,6.11,0);
  bracketLantern(b,-2.4,1.85,4.93,-Math.PI);
  bracketLantern(b,2.4,2.15,-.45,Math.PI);
  lucerna(b,-4.8,.63,-3.65,0);
}

function spout(a:Acc,x:number,y:number,z:number,length:number) {
  // Open ended, turned lip and recessed bore, one continuous surface.
  const n=DETAIL.mid?8:14;
  const rings=[[-.22,.11],[length-.102,.099],[length-.08,.125],[length,.124],[length,.079],[length-.24,.07],[length-.24,0]];
  const phi=(i:number,j:number) => {
    const [d,r]=rings[i],t=Math.PI*2*j/n;
    return p(x+Math.cos(t)*r,y+Math.sin(t)*r-.045*d,z+d);
  };
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const inside=phi(i-1,j).add(phi(i,j+1)).multiplyScalar(.5);
    const t=(j+.5)*Math.PI*2/n;
    const m=i<=3 ? -.04 : .04;
    inside.add(p(m*Math.cos(t),m*Math.sin(t),i===4||i===6?-.06:0));
    a.quad('bronze',phi(i-1,j),phi(i,j),phi(i,j+1),phi(i-1,j+1),inside);
  }
}

// Same construction for the outer stair and the short flight into the
// curtain. Put a continuous collision plane through the middle of the worn
// nosings. The abutment and coping follow the run, even on the oblique leg.
function steps(b:Builder,a:Acc,from:T.Vector3,to:T.Vector3,half:number,n:number,outerOnly:boolean) {
  const point=(u:number,t:number,h=0)=>{
    const v=from.clone().lerp(to,t);
    v.x+=u; v.y+=h;
    return v;
  };
  const base=(u:number,t:number)=>{const v=point(u,t);v.y=-.83;return v;};
  const solid=new Acc();
  const span=outerOnly?1:.69;
  // Keep the last steps short of the parapet. The two level surfaces
  // overlap inside the wall instead of crossing the entire wall walk.
  const core=(x:number,X:number,y:number,d:number)=>{
    const row=(u:number,t:number,top:boolean)=>top?point(u,t,y):base(u,t);
    const slice=(t:number,T:number)=>solid.hexa('rubble',[
      row(x,t,false),row(X,t,false),row(X,T,false),row(x,T,false),
      row(x,t,true),row(X,t,true),row(X,T,true),row(x,T,true)
    ],true,true);
    const divisions=Math.ceil(d*8);
    for(let i=0;i<divisions;i++)slice(i*d/divisions,(i+1)*d/divisions);
  };
  // Distinct wall skins meet below the stairs. Collision bounds need to
  // extend under them as well or the player can get into the abutment.
  core(-half,half,-.155,1);
  solid.flush(b,false,true);
  if(b.mode!=='render'){
    const c=new Acc();
    // The capsule reaches the riser before its centre reaches the top.
    // Carry the last 36 cm level into the landing to clear that edge.
    const finish=1-.36/(from.z-to.z);
    const crown=(x:number,t:number)=>p(point(x,t).x,from.y-.08+
      (to.y-from.y+.066)*Math.min(t/finish,1),point(x,t).z);
    for(const [t,T] of [[0,finish],[finish,1]]){
      c.hexa('rubble',[base(-half,t),base(half,t),base(half,T),base(-half,T),
        crown(-half,t),crown(half,t),crown(half,T),crown(-half,T)],true,true);
    }
    const tmp=b.mode;
    b.mode='collide';
    c.flush(b,true,true);
    b.mode=tmp;
  }
  for(const s of outerOnly?[1]:[-1,1]){
    const x=half*s,X=x+.36*s;
    const a0=outerOnly?.084:0, a1=span;
    const h=(t:number)=>point(x,t).y+.5;
    const cheek=new Acc();
    for(let i=0;i<5;i++){
      const l=a0+(a1-a0)*i/5, r=a0+(a1-a0)*(i+1)/5;
      cheek.hexa('rubble',[base(x,l),base(X,l),base(X,r),base(x,r),
        point(x,l,.5),point(X,l,.5),point(X,r,.5),point(x,r,.5)],true,true);
      if (b.mode==='collide') continue;
      const m=(l+r)/2;
      for(const [t,T] of [[l,m],[m,r]]){
        const border=(u:number,t:number,v:number)=>{
          const q=point(u,t);q.y=h(t)+v+R(-.02,.018);return q;
        };
        const i=x-.046*s,o=X+.054*s;
        a.hexa('block',[border(i,t,-.09),border(o,t,-.09),border(o,T,-.09),border(i,T,-.09),
          border(i,t,.095),border(o,t,.095),border(o,T,.095),border(i,T,.095)]);
      }
    }
    cheek.flush(b,true,true);
  }
  if(b.mode==='collide')return;
  // The transverse depression follows the most worn part of each step.
  // Keep its front edge on the collision datum, even at the watch level.
  for(let i=0;i<n;i++){
    const l=i/n,r=(i+1)/n;
    const lip=R(-.15,.15);
    const part=(x:number,t:number,dy:number)=>{
      const q=point(x,t);
      q.y=point(0,r).y+dy-.044*Math.exp(-3.3*(x-lip)**2)+.012*Math.sin(2.7*x+i);
      q.z+=.028*Math.cos(x*1.7+t*33);
      return q;
    };
    const edges=[-half-.04, -.48, lip, .48, half+.04];
    for(let j=1;j<edges.length;j++){
      const x=edges[j-1],X=edges[j];
      const slice=(d:number)=>[part(x,l-.002,d),part(X,l-.002,d),part(X,r+.002,d),part(x,r+.002,d)];
      a.hexa('block',[...slice(-.36),...slice(.004)],true,true);
    }
  }
}

function link(b:Builder,a:Acc) {
  const join=watchLanding();
  // The walk starts at the inner face of the wall. Carry the last tread
  // level into it, so the player never encounters the wall as a high step.
  const end=join.clone().lerp(p(-5.91,join.y,-5.4),.349);
  // Field lean at the last nosing is 39 cm, longer than a tread.
  // Seat the stair and landing on the same rigid return as their proxy.
  const stair=new Acc();
  steps(b,stair,p(9.065,.076,5.82),p(9.065,deck,-3.14),.99,34,true);
  const landing=new Acc();
  box(landing,'rubble',hall,9.015,2.89,-4.345,1.07,3.807,1.224,0,true);
  box(landing,'rubble',hall,10.235,3.31,-4.338,.184,4.042,1.264,0,true);
  box(landing,'rubble',hall,8.8515,3.31,-5.606,1.1995,4.042,.205,0,true);
  landing.flush(b,true,true);
  steps(b,stair,p(-5.91,deck+.038,-5.4),end,1.21,8,false);
  const tie = new Acc();
  const back=(x:number,t:number,d:number)=>end.clone().lerp(join,t).add(p(x,d,0));
  const slice=(h:number)=>[back(-1.19,-.022,h),back(1.19,-.022,h),back(1.19,.882,h),back(-1.19,.882,h)];
  tie.hexa('block',[...slice(-9),...slice(-.031)],true,true);
  tie.flush(b,true,true);
  if (b.mode==='collide') return;
  // Short transverse tie courses make the battered back of the hall read
  // as a continuous stretch of curtain rising above the reservoir.
  for(const x of [-2.3,1.09,4.84]){
    // Flared feet carry the same rubble from the rear face to the hillside.
    const r=(h:number,w:number,z:number)=>[p(x-w,h,-5.54),p(x+w,h,-5.54),p(x+w,h,z),p(x-w,h,z)];
    a.hexa('bigstone',[...r(-.91,1.29,-7.58),...r(1.54,.96,-7.15)]);
    a.hexa('rubble',[...r(1.44,.97,-7.16),...r(5.07,.71,-6.69)]);
    a.hexa('block',[...r(5,.79,-6.78),...r(5.47,.69,-6.65)]);
  }
  for(let i=0;i<3;i++){
    box(stair,'block',hall,10.232,7.365,-3.53-.84*i,.211,.102,.443,.011);
    box(stair,'block',hall,8.22+.87*i,7.38,-5.63,.462,.088,.244,.016);
  }
  bracketLantern(b,7.96,5.182,1.22,Math.PI/2);
  // A reused block at the turn. Incised watch marks follow the same face
  // as the backing, including the irregular long cut at the end.
  const tablet=Frame.facade(-3.56,-5.39,1,0,0,1);
  box(stair,'limestone',tablet,0,deck+.454,-.103,.704,.376,.158,.013);
  box(stair,'plaster',tablet,0,deck+.456,.028,.593,.232,.067,0,true);
  const letters:Record<string,string>={V:'0727',I:'170268',G:'2006688554',L:'0668',A:'611835', ' ':'',};
  if(!DETAIL.mid) for(const [i,char] of [...'VIGILIA III'].entries()) {
    const mark=letters[char];
    const pos=(n:number)=>tablet.p((i-5)*.102+(n%3-1)*.034,deck+.554-Math.floor(n/3)*.084-(i===10&&n===7?.044:0),.098);
    for(let j=0;j<mark.length;j+=2){
      const l=pos(+mark[j]),r=pos(+mark[j+1]);
      const d=l.clone().sub(r),t=new T.Vector3(d.y,-d.x,0).normalize().multiplyScalar(.0065);
      stair.quad('charcoal',l.clone().sub(t),r.clone().sub(t),r.clone().add(t),l.clone().add(t),tablet.p(0,deck+.44,-1));
    }
  }
  stair.flush(b,false,true);
  lucerna(b,-3.61,deck+.853,-5.46,0);
}

function roof(b:Builder,a:Acc) {
  const parapet=(f:Frame,L:number) => {
    const n=Math.ceil(L/.86);
    const ring=new Acc();
    const h=(i:number)=>deck+.77+.046*Math.sin(i*1.08)+.035*Math.sin(i*2.92+L);
    for(let i=0;i<n;i++){
      const x=L*i/n,X=L*(i+1)/n;
      const profile=(u:number,y:number)=>[f.p(u,y,-.284),f.p(u,y,.284)];
      const A=profile(x,deck-.21),B=profile(X,deck-.21),C=profile(x,h(i)),D=profile(X,h(i+1));
      ring.hexa(i%5===0?'brick':'rubble',[A[0],B[0],B[1],A[1],C[0],D[0],D[1],C[1]],true,true);
      if(b.mode!=='collide')box(a,'block',f,(x+X)*.5,(h(i)+h(i+1))*.5,.019,(X-x)*.517,.116,.332,.026);
    }
    ring.flush(b,true);
  };
  parapet(Frame.facade(-7.73,5.73,1,0,0,1),15.46);
  parapet(Frame.facade(-7.73,-5.74,0,1,-1,0),11.48);
  parapet(Frame.facade(7.73,-1.97,0,1,1,0),7.69);
  parapet(Frame.facade(-4.36,-5.75,1,0,0,-1),12.47);
  // The receiving tank survives only to the bottom of its lining. A
  // raised service strip runs behind it, level with the stair landing.
  b.box('brick',6.28,.31,4.57,3.31,deck-.215,1.61);
  for (const s of [-1,1]) {
    b.box('brick',6.36,.65,.38,3.31,deck-.066,1.61+s*2.08);
    b.box('rubble',.45,.61,3.97,3.31+s*2.92,deck-.06,1.61);
  }
  // Mortised uprights at the shelter in the watch court.
  for(const x of [-6.63,-1.53])for(const z of [.09,4.57]){
    b.box('block',.61,.56,.64,x,deck-.07,z);
    b.box('wood',.29,2.56,.27,x,deck+.39,z);
  }
  if (b.mode==='collide')return;
  const y=deck+2.89;
  tiledGable(b,a,5.54,4.79,1.55,-4.08,y,2.33,Math.PI/2,.45,{gableMat:'wood',pitch:.378,course:.64,sag:.046});
  for (const x of [-6.63,-1.53]){
    box(a,'wood',hall,x,y-.09,2.33,.157,.173,2.76,.018);
    for (const s of [-1,1]){
      const z=2.33+s*2.24;
      stroke(a,'wood',[p(x,y-.98,z),p(x,y-.08,z-s*.99)],.118,.097,6);
      stroke(a,'wood',[p(x,y-.9,z),p(x+(x< -4?.93:-.93),y-.17,z)],.112,.108,6);
    }
  }
  for(const z of [.09,2.33,4.57])box(a,'wood',hall,-4.08,y-.098,z,2.82,.149,.14,.014);
  for(let i=0;i<6;i++){
    const x=.7+i*1.03;
    for(const s of [-1,1])box(a,'block',hall,x,deck+.583,1.61+s*2.08,.529,R(.102,.173),.213,.023);
  }
  // A relief strip of daub, raised seams, and three shuttered outlets.
  for (let i=0;i<3;i++) {
    const x=1.91+i*1.36;
    spout(a,x,deck+.35,3.91,.27);
    box(a,'wood',hall,x,deck+.68,3.57,.179,.27,.055,.01);
  }
  for(const x of [-5.5,-3.8,-2.53])box(a,'wood',hall,x,deck+.24,3.96,.079,.274,.128,.01);
  box(a,'wood',hall,-4,deck+.49,3.96,1.83,.065,.239,.013);
  brazier(b,-5.81,1.14,deck);
  bracketLantern(b,-1.48,deck+1.68,4.68,.3);
  // Wool sign bound to the roof beam. Both faces follow the same folds,
  // with the edging and the cross laid into the weave rather than decals.
  const banner=(x:number,y:number,z:number) => {
    const columns=[-.58,-.513,-.332,-.082,.082,.332,.513,.58];
    const rows=[0,.08,.61,.758,1.35,1.676,1.781];
    const q=(i:number,j:number)=>{
      const t=rows[j],u=columns[i];
      return p(x+u+.053*Math.sin(t*1.6),y-t-.108*t*Math.abs(u),
        z+.015+.083*Math.sin(u*12+t*1.35)+.119*t+.069*t*Math.sin(4*u+t));
    };
    for(let i=1;i<columns.length;i++)for(let j=1;j<rows.length;j++){
      const gold=i===1||i===7||j===1||j===6||(j===3&&i>2&&i<6)||(i===4&&j>1&&j<=4);
      const v:[T.Vector3,T.Vector3,T.Vector3,T.Vector3]=[q(i-1,j-1),q(i-1,j),q(i,j),q(i,j-1)];
      const mat=gold?'straw':'cloth';
      a.quad(mat,...v);
      a.quad(mat,v[3],v[2],v[1],v[0]);
    }
  };
  banner(-4.09,y-.08,4.655);
}

// Last stretch of the specus. The feed is broken precisely where the new
// circuit passes across it. Keep the wall walk clear of the fallen bays.
function supply(b:Builder,a:Acc) {
  const f=Frame.facade(-16.18,0,1,0,0,1);
  arcade(b,a,f,3,5.65,2.23,6.67,3.36,2.052,'brick','brick');
  for(const s of [-1,1]) {
    const ch=new Acc();
    for(let j=0;j<17;j++){
      const x=-24.72+j,X=x+1;
      const course=(u:number)=>6.88-.009*u+.08*Math.cos(u*2);
      const edge=(u:number,d:number)=>f.p(u+16.18,course(u),s*.731+d);
      const q=(u:number,d:number)=>f.p(u+16.18,6.49,s*.731+d);
      ch.hexa('rubble',[q(x,-.207),q(X,-.207),q(X,.207),q(x,.207),
        edge(x,-.207),edge(X,-.207),edge(X,.207),edge(x,.207)],true,true);
    }
    ch.flush(b,false);
  }
  if (b.mode!=='collide')for(let j=0;j<13;j++){
    if(j===8||j===10)continue;
    const x=-8.8-1.24*j;
    box(a,'limestone',hall,x,7.047-.009*x,0,.631,.141,1.032,.025);
  }
  // A single surviving arch outside the curtain, bedded well below the
  // sloping approach and lifted vertex by vertex.
  const datum=b.absY;
  b.absY=null;
  try {
    const remote=new Acc();
    arcade(b,remote,Frame.facade(-39.04,0,1,0,0,1),1,6.35,2.18,5.54,2.73,2.07,'rubble','brick');
    if(b.mode!=='collide'){
      for(let i=0;i<7;i++){
        const x=-42+i*.913;
        box(remote,'brick',hall,x,5.55,0,.493,R(.182,.329),1.024,.031);
      }
      remote.flush(b);
    }
  } finally { b.absY=datum; }
}

function forecourt(b:Builder,a:Acc) {
  // Marker stones of the early cemetery on the shoulder. The lane to the
  // stairs is left clear between the worn spouts and the three low kerbs.
  for(const [x,z,yaw] of [[4.1,10.69,.34],[6.72,11.31,.19],[5.14,13,.23]]){
    const d=Frame.facade(x,z,Math.cos(yaw),-Math.sin(yaw),Math.sin(yaw),Math.cos(yaw));
    b.box('limestone',2.04,.74,.96,x,-.53,z,yaw);
    if(b.mode!=='collide')for(let j=0;j<3;j++)
      box(a,'block',d,-.667+j*.664,.215,0,.33,R(.079,.142),.511,.021);
  }
  if (b.mode!=='collide') {
    // A water jar left under the distribution pipe. The lip of each
    // surviving feeder is still bright with mineral deposits.
    const rnd=rng(123);
    box(a,'marble',hall,.13,1.27,5.69,.414,.409,.258,.019);
    spout(a,.13,1.325,5.93,.77);
    jar(a,hall,.13,6.69,.798,.293,rnd,.12);
    jar(a,hall,.81,6.34,.525,.207,rnd,.117);
    jar(a,hall,1.2,6.63,.636,.22,rnd,.117);
  }
}

export function castellumAquae(b:Builder) {
  const saved=b.absY;
  b.absY=aquaeDatum();
  try {
    const a=new Acc();
    withStream(1941,()=>reservoir(b,a));
    withStream(1942,()=>roof(b,a));
    withStream(1943,()=>link(b,a));
    withStream(1944,()=>forecourt(b,a));
    withStream(1945,()=>supply(b,a));
    if(b.mode!=='collide'){
      a.flush(b,false);
      markReadable('castellum',.16,1.29,6.79,b.absY);
      markReadable('rocca',-5.88,deck+1.21,.99,b.absY);
      markReadable('aquaeWatch',-3.61,deck+.54,-5.22,b.absY);
    }
  } finally { b.absY=saved; }
}
