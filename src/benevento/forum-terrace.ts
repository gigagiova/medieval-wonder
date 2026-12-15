import { Vector3 } from 'three';
import { DETAIL, type Builder } from '../builder';
import { Acc, Frame, R, box, withStream } from '../arch/kit';
import { brickBay } from '../arch/brick-bay';
import { spall } from './forum-masonry';
import { siteToWorld, SITES } from './sites';
import { baseHeight } from './geo';
import { acrossGate, eastStair, streetHeight, bathPoint, courtLevel, deckPoint, east, panels, west } from './forum-levels';

type Panel = typeof panels[number];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const at=({a,b}:Panel,t:number,v:number,dy=0)=>{
  const {x,y,z}=deckPoint(a,b,t,v);
  return new Vector3(x,y+dy,z);
};

function flag(stones:Acc,pt:(r:number,s:number,h:number)=>Vector3,h:number) {
  const centre=pt(.5,.5,h),inside=pt(.5,.5,-1);
  // Round each corner through a different radius. Use the same
  // four draws per corner at both detail levels so wear never
  // changes which paving survives further along the lane.
  const rim:Vector3[][]=[];
  for(let k=0;k<4;k++){
    const cut=R(.118,.416),bite=R(.021,.096),chip=R(.009,.041),bow=R(.014,.104);
    const point=(x:number,y:number,dy:number)=>{
      if(k===0)return pt(x,y,dy);
      if(k===1)return pt(1-y,x,dy);
      if(k===2)return pt(1-x,1-y,dy);
      return pt(y,1-x,dy);
    };
    const lip=(x:number,y:number,wear:number)=>{
      const edge=point(x,y,h-wear);
      const crown=point(lerp(x,.5,bite*2),lerp(y,.5,bite*2),h-.17*wear);
      rim.push([point(x,y,-.085),edge,crown]);
    };
    lip(bow,.43,chip);
    if(!DETAIL.mid)lip(bow+.14*cut,.13+cut*.39,chip+.009);
    lip(bow+cut*.49,bite+cut*.27,chip*.81);
    if(!DETAIL.mid)lip(.37,bite*.6,chip*.55);
  }
  joinRim(stones,rim,centre,inside);
}

function joinRim(stones:Acc,rim:Vector3[][],centre:Vector3,inside:Vector3){
  rim.forEach(([base,edge,crown],i)=>{
    const [b,e,c]=rim[(i+1)%rim.length];
    stones.quad('limestone',base,b,e,edge,inside);
    stones.quad('limestone',edge,e,c,crown,inside);
    stones.tri('limestone',crown,c,centre,inside);
  });
}

// On the Triggio side the steeper part of the climb has a broken footway
// cut into one bank. Fade its stone bedding back into the undisturbed road.
const seam=(z:number)=>.42+.43*Math.sin(z*.53-1.8)+.23*Math.cos(z*.82);
const edge=(z:number)=>seam(z)+1.77+.19*Math.sin(z*1.19)+.24*Math.cos(.59*z);
function bedding(x:number,z:number) {
  return .061*Math.max(0,Math.min(1,z-3.5,15.3-z,(x-seam(z)) * 2.4,(edge(z)-x)*2.4));
}

function approach(b:Builder) {
  if(b.mode==='collide'||b.bakedCells)return;
  const stones=new Acc();
  stones.creaseDegrees=54;
  const point=(x:number,z:number,h:number)=>{
    const [X,Z]=siteToWorld(SITES.arcusSacramenti,x,z);
    return new Vector3(X,streetHeight(X,Z)+h,Z);
  };
  // Two remnants of shallow steps. The front of one stone follows the
  // back of the next. Broken ends disappear into the bank at varying depths.
  for(const rows of [[4.63,5.14,5.64,6.07,6.56,7.05,7.48,8,8.46],
      [9.36,9.87,10.34,10.82,11.38,11.93,12.43,12.97,13.57,14.07,14.7]]){
    const joint=(z:number,x:number)=>z+.099*Math.sin(1.26*z+2.13*x)+.115*Math.sin(.93*z)*(x-1);
    for(let j=1;j<rows.length;j++){
      const toe=rows[j],heel=rows[j-1];
      const cut=R(.22,.77),skew=R(-.21,.21);
      const split=R(0,1)<.53;
      const start=R(-.095,.09),end=R(.85,1.11);
      for(let i=0;i<(split?2:1);i++){
        const rise=R(.067,.082);
        flag(stones,(r,s,h)=>{
          const z=lerp(toe,heel,r),fracture=cut+skew*(r-.5);
          const f=lerp(i?fracture:start,split&&!i?fracture:end,s);
          const x=lerp(seam(z),edge(z),f);
          const wear=.013*Math.sin(Math.PI*f)**2+.064*(2*f-1)**6;
          return point(x,lerp(joint(toe,x),joint(heel,x),r),h-.124*r-wear);
        },rise);
      }
    }
  }
  // Islands of surviving paving, separated by bare soil. Pack fragments
  // of decreasing size into the hollows, without laying out rows of tiles.
  const placed:{x:number;z:number;r:number}[]=[];
  for(let i=0;i<740;i++){
    const x=R(-3.25,2.71),z=R(3,18.4),r=R(.23,.59)*(1-.62*i/740);
    const inStair=z>4.28-r && z<15.05+r;
    if(z-r<3 || (inStair && x+r>seam(z)-.28))continue;
    const loss=.42*Math.sin(1.49*x+.81*z)+.31*Math.sin(2.08*z-1.3*x);
    if(loss+(z-4)*.065+Math.max(0,Math.abs(x+.46)-1.24)*.48>R(.38,.93))continue;
    if(placed.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+r)**2))continue;
    placed.push({x,z,r});
  }
  // Grow each edge up to the dividing line with its neighbour, leaving
  // more of the joint exposed where the surface has crumbled away.
  for(const p of placed){
    const {x,z,r}=p,angle=R(0,6.28);
    const h=R(.008,.049),tilt=R(-.024,.024);
    const centre=point(x,z,h),inside=point(x,z,-.065),rim:Vector3[][]=[];
    const count=14;
    for(let i=0;i<count;i++){
      const t=angle+(i+R(-.22,.22))*2*Math.PI/count;
      const c=Math.cos(t),s=Math.sin(t);
      let d=r*(1.38+.22*Math.sin(3*t+x)+.18*Math.cos(2*t+z));
      for(const q of placed){
        const dx=q.x-x,dz=q.z-z,dot=c*dx+s*dz;
        if(dot>0)d=Math.min(d,(dx*dx+dz*dz+r*r-q.r*q.r)/(2*dot));
      }
      d*=R(.89,.99);
      if(DETAIL.mid && i%2)continue;
      if(s<0)d=Math.min(d,(z-3.015)/-s);
      if(c>0 && z>4.28-r && z<15.05+r)d=Math.min(d,(seam(z)-.23-x)/c);
      const lip=point(x+d*c,z+d*s,h+tilt*c);
      const crown=lip.clone().lerp(centre,.11);
      lip.y-=.019+.012*Math.cos(7*t);
      rim.push([lip.clone().setY(lip.y-.13),lip,crown]);
    }
    joinRim(stones,rim,centre,inside);
  }
  stones.flush(b,false,true);
}

// A continuous mortar bed with chipped, staggered slabs. Share all bed
// vertices across courses, even where the approach fans into the court.
function pavement(b:Builder,p:Panel) {
  // Full builders need both surfaces, just as in the separate streaming passes.
  if(p.a.s<-23 && b.mode==='full' && !b.bakedCells){
    try {
      b.mode='collide';
      pavement(b,p);
      b.mode='render';
      pavement(b,p);
    } finally { b.mode='full'; }
    return;
  }
  const bed=new Acc(),stones=new Acc();
  const n=Math.ceil(Math.max(at(p,0,0).distanceTo(at(p,1,0)),at(p,0,1).distanceTo(at(p,1,1)))/.96);
  const cols=32;
  for(let j=0;j<n;j++){
    // Keep each group within one outdoor batch. Oversize panels are
    // split by triangle, misclassifying the cut edge as underground.
    if(j && j%8===0){
      bed.flush(b,true,true);
      stones.flush(b,false,true);
    }
    const t=j/n,T=(j+1)/n;
    // Only recess the visible bed. The smooth walking surface passes
    // through the middle of each worn tread, avoiding camera jolts.
    const surface=(row:number,v:number)=>{
      const q=at(p,row,v);
      if(p.a.s<-23 && b.mode==='render')
        q.y-=bedding(acrossGate(q.x,q.z),-20-lerp(p.a.s,p.b.s,row));
      return q;
    };
    for(let k=0;k<cols;k++){
      const v=k/cols,V=(k+1)/cols;
      const q=surface(t,v);
      const field=p.a.s<-23 || p.a.bank && Math.abs(acrossGate(q.x,q.z))>3;
      bed.quad(field?'ground':'soil',q,surface(t,V),surface(T,V),surface(T,v),at(p,t,v,-1));
    }
    if(b.mode==='collide'||b.bakedCells||p.a.s<-23)continue;
    const w=at(p,t,0).distanceTo(at(p,t,1));
    // Follow the worn track, including the two turns at the mouths.
    // Both sides of a course use the same bowed joint so stones cannot
    // overlap where the joints deviate from the road cross section.
    const u=lerp(p.a.s,p.b.s,(t+T)*.5),lane=p.a.s>=-12;
    const offset=.84*Math.sin(.36*u)+.39*Math.sin(.77*u+.8);
    const radius=lane?2.43+.57*Math.cos(u*.54)+1.65*Math.exp(-((u-8)**2)/21):2.49+.34*Math.sin(.74*u);
    const bank=(v:number)=>{
      const {x,z}=at(p,(t+T)*.5,v);
      return lane?((x+79)*.948+(z+82)*.316)-12.6-Math.max(0,-u)*.18-offset:
        acrossGate(x,z)-offset*.53*Math.min(1,Math.abs(u+20)/6);
    };
    const joint=(row:number,v:number)=>row===0||row===n?row/n:
      (row+.22*Math.sin(8*v+row*.65+p.a.s*.12)+.073*Math.sin(v*23+row))/n;
    for(let v=0;v<1;){
      let V=v+R(.52,1.26)/w;
      if(1-V<.51/w)V=1;
      const h=R(.017,.047);
      const pt=(r:number,s:number,y:number)=>{
        const q=lerp(v,V,s);
        return at(p,lerp(joint(j,q),joint(j+1,q),r),q,y);
      };
      const d=bank((v+V)/2);
      const erosion=.12*Math.sin(.93*u+1.77*d)+.11*Math.cos(.77*u-d*.67);
      const loss=.08+erosion+.95*Math.max(0,(Math.abs(d)-radius+.63)/1.21);
      if(R(0,1)>loss){
        flag(stones,pt,h);
      }
      v=V;
    }
  }
  bed.flush(b,true,true);
  stones.flush(b,false,true);
}

// Buried foundations extend below both the road and the adjacent grade.
// Return each wall around the cut, leaving openings at the cross streets.
function retain(b:Builder,p:Panel,side:number) {
  // Outside the wall the banks run directly into the hillside. Fold
  // the boundary down into the cut to close sub-cell differences in
  // the triangulation of the surrounding survey mesh.
  if(p.a.bank){
    const seam=new Acc();
    const section=(t:number)=>{
      const q=at(p,t,side),y=baseHeight(q.x,q.z);
      return [q.clone().setY(Math.min(y,q.y)-.48),q.clone().setY(Math.max(y,q.y)+.012)];
    };
    for(let i=0;i<12;i++){
      const [a,A]=section(i/12),[c,C]=section((i+1)/12);
      seam.quad('ground',a,c,C,A,at(p,i/12,.5));
      seam.quad('ground',a,A,C,c,at(p,i/12,side*2-.5));
    }
    seam.flush(b,true,true);
    return;
  }
  const wall=new Acc();
  const n=Math.ceil(at(p,0,side).distanceTo(at(p,1,side))/1.2);
  const outer=side===1;
  const edge=(t:number)=>at(p,t,side);
  const dir=edge(1).sub(edge(0)).setY(0).normalize();
  const across=new Vector3(-dir.z,0,dir.x);
  function section(t:number) {
    const a=edge(t), soil=baseHeight(a.x,a.z);
    // The substructure is exposed on the bath side. Bed the top
    // into the rooms, leaving isolated remnants and no raised rail.
    const u=lerp(p.a.s,p.b.s,t);
    const remnant=Math.max(0,Math.sin(.34*u+side*4)-.56);
    const cap=Math.max(soil+.18,a.y+.075)+remnant*.58;
    const low=Math.min(a.y,soil)-.94;
    return {a,cap,low};
  }
  function course(t:number,T:number,low:number,high:number,half:number,mat:'rubble'|'limestone'){
    const point=(s:number,fraction:number,offset:number)=>{
      const {a,cap,low}=section(s);
      a.y=fraction<=0?low:cap+fraction-1;
      return a.addScaledVector(across,offset);
    };
    const ring=(h:number)=>[point(t,h,-half),point(T,h,-half),point(T,h,half),point(t,h,half)];
    if(low!==.88){
      wall.hexa(mat,[...ring(low),...ring(high)],false,true);
      return;
    }
    // Roll the broken coping back from the bedding. Larger bites
    // at the exposed corners, with a firm bed under each surviving stone.
    const base=ring(low-.018),top=ring(high),middle=point((t+T)/2,high,0);
    const core=middle.clone().lerp(point((t+T)/2,low,0),.64);
    const rim=top.map((q,i)=>{
      const scar=.5+.5*Math.sin(7*q.x+q.z*2.84+i);
      q.lerp(middle,.07+.31*scar**3);
      q.y-=.018+.074*scar;
      return q;
    });
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      wall.quad(mat,base[i],base[j],rim[j],rim[i],core);
      wall.tri(mat,rim[i],rim[j],middle,core);
    }
    wall.quad(mat,base[0],base[1],base[2],base[3],core);
  }
  // At the two ends, return to the original grades without leaving
  // a slit between the cut earth and the last course of paving.
  const breaks=[0,1];
  const cut=(u:number)=>{if(u>p.a.s && u<p.b.s)breaks.push((u-p.a.s)/(p.b.s-p.a.s));};
  if(outer){cut(eastStair-1.28);cut(eastStair+1.28);}
  for(let i=1;i<n;i++)breaks.push(i/n);
  breaks.sort((a,b)=>a-b);
  for(let i=1;i<breaks.length;i++){
    const t=breaks[i-1],T=breaks[i],s=lerp(p.a.s,p.b.s,(t+T)/2);
    if(T-t<.0001)continue;
    if(outer && Math.abs(s-eastStair)<1.28)continue;
    if(!outer && (s>7.94 && s<10.5 || s>42 && s<45.3))continue;
    const width=R(.34,.56);
    course(t,T,0,.68,width,'rubble');
    course(t,T,.68,.88,width+.029,'rubble');
    const gap=Math.min(.007,(T-t)*.085);
    course(t+gap,T-gap,.88,1+R(-.055,.097),width+R(-.04,.044),R(0,1)<.28?'limestone':'rubble');
  }
  wall.flush(b,true,true);
}

// Cut back the leading edge of each tread. The high corners sit under
// the cheek walls. The centre of the flight is worn by passing feet.
function tread(a:Acc,f:Frame,mat:'block'|'limestone',u:number,z:number,
    half:number,run:number,foot:number,h:number){
  const r=Math.min(.058,run*.19);
  const section=(t:number)=>{
    const x=u+half*t,y=h-.03*(1-t*t);
    const wear=r*(.93+.16*Math.sin(5*x+z));
    const toe=z-run/2;
    return [f.p(x,foot,toe),f.p(x,y-wear,toe),f.p(x,y-.22*wear,toe+.28*wear),
      f.p(x,y,toe+wear),f.p(x,h,z+run/2),f.p(x,foot,z+run/2)];
  };
  const core=f.p(u,(h+foot)/2,z);
  let prev=section(-1);
  for(const t of [-.45,.12,.55,1]){
    const q=section(t);
    for(let k=0;k<5;k++)a.quad(mat,prev[k],q[k],q[k+1],prev[k+1],core);
    prev=q;
  }
  for(const side of [-1,1]){
    const q=section(side);
    for(let i=1;i<5;i++)a.tri(mat,q[0],q[i],q[i+1],core);
  }
}

// A stair between the surviving rooms and the upper pavement, with
// a shorter return up to the street on the east. Steps have real risers.
function stairs(b:Builder,hall:Frame,uphill:boolean) {
  const stairs=new Acc(), cheeks=new Acc();
  const mid=uphill?eastStair:9.22;
  const v0=uphill?east:-5.6,v1=uphill?east+5.8:west;
  const h0=uphill?courtLevel(mid):baseHeight(...bathPoint(mid,v0))-.05;
  const h1=uphill?baseHeight(...bathPoint(mid,v1))+.06:courtLevel(mid);
  // Found each flight just below its own toe. Extending the high stair
  // to the basement would classify its entire mesh as underground.
  const footing=h0-.57;
  const count=Math.ceil((h1-h0)/.184),run=(v1-v0)/count;
  for(let i=0;i<count;i++){
    const v=v0+(i+.5)*run,h=lerp(h0,h1,(i+1)/count);
    const t=(i+.5)/count;
    const turn=.42*Math.sin(Math.PI*t)*Math.sin(4.1*t+.21);
    const centre=mid+turn,span=1.28+.16*Math.sin(8.2*t)*Math.sin(t*Math.PI);
    tread(stairs,hall,i%5===2?'block':'limestone',centre,v,span,run,footing,h);
    for(const u of [centre-span,centre+span]){
      const top=Math.max(h+.24+.47*Math.sin(u*2+v*.93)**4,baseHeight(...bathPoint(u,v))+.16);
      box(cheeks,'rubble',hall,u,(top+footing)/2,v,.177,(top-footing)/2,run/2,0,true);
      box(cheeks,i%5?'rubble':'limestone',hall,u,top+.065,v,.212,.087,run/2,.022);
    }
  }
  stairs.flush(b,true,true);
  cheeks.flush(b,true,true);
}

// Stones weather out of the bank at the wall foot. Concentrate the
// scatter under the masonry, thinning it into tufts by the old track.
function verge(b:Builder){
  if(b.mode==='collide'||b.bakedCells)return;
  const a=new Acc();
  for(const [x,z,w,d,n] of [[-8,2.57,2.83,.82,34],[5.79,3.08,1.02,.76,22],
      [-5.9,5.13,1.29,1.36,18],[6.63,6.24,.51,1.91,19],[-4.3,10.86,1.23,1.51,14],
      [-10.25,5.34,1.23,1.38,17],[4.33,8.93,.98,.93,11],[10.14,9.21,1.25,.97,15],
      [3.49,6.31,.56,1.77,17],[2.93,10.95,.48,2.37,21],[-3.18,8.58,.93,2.2,16]]){
    for(let j=0;j<n;j++){
      const r=Math.sqrt(R(0,1)),t=j*2.4;
      const [X,Z]=siteToWorld(SITES.arcusSacramenti,x+w*r*Math.cos(t),z+d*r*Math.sin(t));
      const y=streetHeight(X,Z);
      const size=R(.089,Math.abs(x)<4?.24:.39)*(1.2-r*.85);
      if(j%3!==0)spall(a,new Vector3(X,y-.037,Z),size,size*.82,size*.91,Math.floor(81*X+211*Z));
      if(j%2===0)continue;
      for(let k=0;k<7;k++){
        const f=Frame.facade(X,Z,Math.cos(k*2.4),Math.sin(k*2.4),-Math.sin(k*2.4),Math.cos(k*2.4),y);
        const h=R(.14,Math.abs(x)<4?.24:.43),w=R(.09,.28);
        const l=f.p(w*.52,h,-.022),q=f.p(w*.52,h,.024);
        a.quad('leaf',f.p(.01,-.13,-.017),l,q,f.p(.02,-.13,.018));
        a.tri('leaf',l,f.p(w,h*.85,.028),q);
      }
    }
  }
  a.flush(b,false,true);
}

export function forumTerrace(b:Builder,hall:Frame) {
  const saved=b.absY;
  b.absY=0;
  try {
    withStream(24813,()=>approach(b));
    withStream(31277,()=>verge(b));
    withStream(70518,()=>{
      for(const [i,p] of panels.entries()){
        withStream(4624+i,()=>pavement(b,p));
        for(const side of [0,1])retain(b,p,side);
      }
      stairs(b,hall,false);
      stairs(b,hall,true);
      const north=new Acc();
      for(let i=0;i<7;i++){
        const y=lerp(baseHeight(...bathPoint(43.65,1)),streetHeight(...bathPoint(43.65,west+.01)),(i+1)/7);
        tread(north,hall,'limestone',43.65,west-(6.5-i)*.46,1.65,.46,30,y);
      }
      north.flush(b,true,true);
      // Arched substructures behind the aula. A recessed rubble backing
      // closes each bay against the retaining wall, visible from below.
      const mass=new Acc();
      for(const u of [-10,-6.45,-2.9,.65,4.2]){
        const level=courtLevel(u);
        brickBay(b,hall,u,2.96,26.1,3.55,level-26.22,1.77,2.47,4.13,'rubble','returns');
        box(mass,'rubble',hall,u,level-.16,2.98,1.78,.18,.91,.02);
        box(mass,'rubble',hall,u-1.775,29.1,2.75,.54,3.18,1.04,.04);
      }
      mass.flush(b,true,true);
    });
  } finally { b.absY=saved; }
}
