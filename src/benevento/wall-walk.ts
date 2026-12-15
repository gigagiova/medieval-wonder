// The same surveyed centreline drives the paving, masonry and collision.
// Heights are measured in world coordinates. Following the terrain separately
// at each corner of a parapet left steps at every change of bearing.
import * as T from 'three';
import { SACRAMENTI_ENTRY, SACRAMENTI_WALK } from './sacramenti-dimensions';
import { runners } from './west-growth';
import { stoneFace } from '../arch/stone-face';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { DETAIL, type Builder } from '../builder';
import { fastTerrain, worldTerrain } from '../displace';
import { type P2, distPolyline } from './geo';
import { rufinaOpening } from './rufina';
import { gateSize } from '../arch/city-gate';
import { SITES, siteToWorld } from './sites';
import { AUREA_WALK, TRAJAN_DIMENSIONS } from './arcus-traiani-dimensions';
import type { GateSpec, TowerSpec, WallPiece } from './fabric';

export interface WalkSection {
  s:number; level:number; normal:P2; gallery?:boolean;
}
interface Flight {
  toe:P2; head:P2; inward:P2; low:number; high:number;
}
export interface Walk {
  start:WalkSection; end:WalkSection;
  // Sacramento has two separate abutments and no crossing.
  pier?:'west'|'east';
  curve?:P2[];
  wrapEnd?:boolean;
  capStart?: {outer:boolean; inner:boolean};
  capEnd?: {outer:boolean; inner:boolean};
  elbow?: {x:number;z:number;r:number;path:P2[]};
  outer:boolean; inner:boolean; flight?:Flight;
  over?: {a:P2;b:P2;from:WalkSection;depth:number; throughAttic?:boolean; rufina?:GateSpec};
}
interface Approach { x:number; z:number; high:boolean; s:number }
export interface Gallery { level:number; path:P2[]; approaches:Approach[] }

type Sample = (s:number)=>{p:P2;d:P2};
type Cut = {s:number; half:number; id:string};
type Station = {s:number; level:number; flat:number; blend:number};
const lerp = (a:number,b:number,t:number)=>a+(b-a)*t;
const V = (x:number,y:number,z:number)=>new T.Vector3(x,y,z);

// Pairs of foot and landing marks on the plan, in the unbuilt strip
// just inside the curtain. Reproject both on every plan change. A local
// correction to one wall should never move the stairs on another.
export const stairMarks = [
  [-241.2301, -150.4085, -253.9470, -153.0223],
  [-67.2, -53.54, -56.88, -45.35],
  [183.6027, 65.7674, 170.7609, 67.7891],
  [450.0934, 149.0526, 435.3430, 143.2420],
  [559.5347, 211.6797, 545.6309, 203.7808],
  [658.3886, 157.9120, 650.5649, 168.2803],
  [649.0765, -155.8966, 660.4066, -149.5296],
  [498.8833, -214.3005, 510.9612, -209.4918],
  [129.9366, -299.4033, 145.7256, -301.9933],
  [-46.7653, -312.5686, -33.7836, -312.4656],
  [-183.3140, -315.6547, -194.7848, -321.7720],
  [-269.8943, -363.8474, -279.2452, -372.8670],
  [-394.9130, -289.7170, -385.4367, -298.6164],
];

type Nearest = (x:number,z:number)=>{s:number};
export function walkCuts(nearest:Nearest,towers:TowerSpec[],at:Sample,gaps:Cut[]) {
  const flights:P2[]=[];
  for(const [x,z,X,Z] of stairMarks) {
    const foot=nearest(x,z).s, landing=nearest(X,Z).s;
    if(Math.abs(foot-landing)<10 || Math.abs(foot-landing)>18)continue;
    const a=at(foot).p,b=at(landing).p;
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<10 || gaps.some(g=>g.s+g.half+1>Math.min(foot,landing) &&
        g.s-g.half-1<Math.max(foot,landing)))continue;
    // A displaced registration can put a proposed flight across a bend.
    // Omit an unsafe flight rather than disconnect its upper landing.
    let bend=0;
    for(let i=1;i<13;i++) {
      const [u,v]=at(lerp(foot,landing,i/13)).p;
      bend=Math.max(bend,Math.abs((u-a[0])*(b[1]-a[1])-(v-a[1])*(b[0]-a[0]))/l);
    }
    if(bend<=.7)flights.push([foot,landing]);
  }
  const elbows=[
    {x:-337.61,z:-185.65,r:2.42,s:nearest(-336.92,-184.56).s,span:3.27},
    {x:63.51,z:9.61,r:3.31,s:nearest(63.34,11.91).s,span:5.42},
  ].filter(e=>{
    const [x,z]=at(e.s).p;
    return Math.hypot(e.x-x,e.z-z)<e.r;
  });
  const link=nearest(623.55,172.64).s;
  const openings:number[]=[];
  const pair=(s:number,r:number)=>openings.push(s-r,s+r);
  for(const t of towers)pair(nearest(t.x+t.ox*2.4,t.z+t.oz*2.4).s,(t.radius??3.1)+.24);
  for(const [,s] of flights)pair(s,1.6);
  for(const elbow of elbows)pair(elbow.s,elbow.span);
  // Split just the outer parapet at the throat of the pentagonal room.
  const watch=nearest(...siteToWorld(SITES.arcusSacramenti,SACRAMENTI_ENTRY,.25)).s;
  pair(watch,.91);
  pair(link,2);
  return {openings,flights,elbows,link,watch};
}
export function registerWalk(pieces:WallPiece[],ranges:P2[], towers:TowerSpec[],gaps:Cut[],gates:GateSpec[],
  at:Sample, nearest:Nearest,perim:number,{flights,elbows,link,watch}:ReturnType<typeof walkCuts>) {
  const diff=(x:number,y:number)=>Math.min(Math.abs(x-y),perim-Math.abs(x-y));
  const base=(s:number)=>worldTerrain(...at(s).p);
  const seat=(s:number)=>8+.25*base(s-6)+.5*base(s)+.25*base(s+6);
  const stations:Station[]=[];
  // The two re-entrant bends under the western return and Triggio
  // double back within less than a wall thickness. There the courses
  // meet in one broad knee. A normal miter would close the walkway.
  for(const e of elbows)stations.push({s:e.s,level:seat(e.s),flat:e.span+1,blend:6});
  const rooms=towers.map(t=>{
    const s=nearest(t.x+t.ox*2.4,t.z+t.oz*2.4).s, level=seat(s);
    const path=Array.from({length:41},(_,i)=>at(s-10+i*.5).p);
    t.gallery={level,path,approaches:[]};
    stations.push({s,level,flat:6,blend:7});
    return {s,r:t.radius??3.1,t};
  });
  for(const g of gaps) {
    // A short level stretch over each portal, longer graded shoulders
    // leading up to the taller Roman arches. No masonry in the passages.
    const {s,id}=g;
    if(id==='sacramenti')continue;
    const gate=gates.find(q=>q.id===id);
    const h=id==='aurea'?AUREA_WALK.floor:gate?.main?9.92:8;
    const arch=SITES.arcusTraiani;
    let level=(id==='aurea'?fastTerrain(arch.x,arch.z):base(s))+h;
    if(gate) {
      // Gate skins and collision follow the terrain across their full
      // width. Leave the paving above the high corner even on a slope.
      const {x,z,dx,dz}=gate,{half,top}=gateSize(gate);
      for(let i=-4;i<=4;i++)for(const v of [-1.5,0,1.5]){
        const u=i*half/4;
        const ground=fastTerrain(x+u*dx-v*dz,z+u*dz+v*dx);
        level=Math.max(level,ground+top+.42);
      }
    }
    stations.push({s,level,flat:id==='aurea'?8:5.8,blend:id==='aurea'?23:11});
  }
  // Buttress and upper landing of the Castellum Aquae.
  stations.push({s:link,level:fastTerrain(623.55,172.64)+8,flat:4,blend:5});
  const sac=gaps.find(g=>g.id==='sacramenti');
  // Two independent wall heads. The western walk eases up one metre.
  // The higher eastern run settles below the brick shoulder, with its
  // usual terrain-following level restored before the existing stairs.
  const foot=sac?sac.s-18:0;
  const low=seat(foot);
  const east=SITES.arcusSacramenti;
  const eastHead=fastTerrain(east.x,east.z)+SACRAMENTI_WALK;
  const level=(s:number)=>{
    if(sac && s>=foot && s<sac.s)
      return low+T.MathUtils.smoothstep(s,foot,sac.s-8.2);
    if(sac && s>=sac.s && s<sac.s+21)
      return lerp(eastHead,seat(sac.s+21),T.MathUtils.smoothstep(s-sac.s,12.1,21));
    let y=seat(s);
    for(const k of stations) {
      const d=diff(s,k.s)-k.flat;
      if(d<k.blend) y=lerp(k.level,y,T.MathUtils.smoothstep(d,0,k.blend));
    }
    return y;
  };
  // A stair abutting a portal shares its platform. Do not let a
  // lower, terrain-relative landing pull the walk through the top
  // of the gate. The flight then climbs to the joined paving level.
  for(const [,s] of flights) {
    const platform=stations.find(k=>diff(s,k.s)<=k.flat+2);
    if(platform) platform.flat=Math.max(platform.flat,diff(s,platform.s)+2);
    else stations.push({s,level:level(s),flat:2,blend:4});
  }
  // The registered line crosses Porta Aurea obliquely. Ease the last
  // few metres onto the axis of the attic. Keep the distant survey
  // stations fixed and the whole end profile between the two façades.
  const aurea=gaps.find(g=>g.id==='aurea');
  function abut(p:P2,section:WalkSection) {
    if(!aurea)return;
    const d=Math.abs(section.s-aurea.s)-aurea.half;
    if(d>9)return;
    const site=SITES.arcusTraiani;
    const side=section.s<aurea.s?1:-1;
    const target=siteToWorld(site,side*(TRAJAN_DIMENSIONS.coreWidth/2-.16+d),0);
    const t=1-T.MathUtils.smoothstep(d,0,9);
    p[0]=lerp(p[0],target[0],t);
    p[1]=lerp(p[1],target[1],t);
    section.normal=[lerp(section.normal[0],-Math.sin(site.rot),t),
      lerp(section.normal[1],-Math.cos(site.rot),t)];
  }
  const join=(s:number):WalkSection=>{
    const [u,v]=at(s-.006).d,[x,z]=at(s+.006).d;
    const scale=1/Math.max(1.27,1+x*u+z*v);
    return {s,level:level(s),normal:[-(v+z)*scale,(u+x)*scale],
      gallery:rooms.some(k=>diff(s,k.s)<k.r+.31)};
  };
  for(let i=0;i<pieces.length;i++) {
    const w=pieces[i],[a,b]=ranges[i],c=(a+b)*.5;
    const start=join(a),end=join(b);
    abut(w.a,start); abut(w.b,end);
    const elbow=elbows.find(e=>diff(c,e.s)<e.span);
    const room=rooms.find(k=>diff(c,k.s)<k.r+.24);
    const outer=!elbow&&!room;
    // The walk skirts the drum at Panaro. Only its outward parapet
    // enters a tower opening. The town side remains an unbroken wall.
    const inner=(outer || room?.t.id==='panaro') && diff(c,link)>2 && flights.every(([,s])=>diff(c,s)>1.6);
    w.walk={start,end,outer:outer && diff(c,watch)>.91,inner};
    // Roll the wall around a bend over several metres. Sample on both
    // sides of each station, across chunk boundaries and short survey
    // segments. The measured trace, collision and landings stay fixed.
    const n=Math.max(2,Math.ceil((b-a)/.36));
    const curve:P2[]=[];
    let peak=0;
    for(let j=0;j<=n;j++){
      const s=lerp(a,b,j/n), [x,z]=at(s).p;
      let dx=0,dz=0;
      for(const d of [-1.84,-1.38,-.92,-.46,.46,.92,1.38,1.84]){
        const [X,Z]=at(s+d).p;
        dx+=(X-x)/8; dz+=(Z-z)/8;
      }
      const length=Math.hypot(dx,dz);
      // Fade the curve out before a doorway or a landing.
      const clear=Math.min(...gaps.map(g=>diff(s,g.s)-g.half),
        ...flights.map(([,t])=>diff(s,t)-1.6),diff(s,link)-2);
      const scale=T.MathUtils.smoothstep(clear,0,1.55)*.29/Math.hypot(.29,length);
      curve.push([dx*scale,dz*scale]);
      peak=Math.max(peak,length*scale);
    }
    if(peak>1e-6)w.walk.curve=curve;
    if(elbow && a<elbow.s-.00001 && b>=elbow.s-.00001) {
      const {x,z,r,s}=elbow;
      w.walk.elbow={x,z,r,path:Array.from({length:41},(_,k)=>at(s-10+k*.5).p)};
    }
    w.h=(start.level+end.level-base(a)-base(b))*.5+1.25;
    const gap=gaps.find(g=>Math.abs(a-g.s-g.half)<.06);
    if(gap) {
      const j=(i+pieces.length-1)%pieces.length;
      if(gap.id==='sacramenti'){
        // Bury the end of each return inside the corresponding solid
        // pier. Both the walkable bed and the coping stop here.
        const west=pieces[j],site=SITES.arcusSacramenti;
        west.walk!.pier='west';
        w.walk.pier='east';
        west.b=siteToWorld(site,-4.86,.2);
        w.a=siteToWorld(site,4.86,.12);
        west.walk!.end.normal=w.walk.start.normal=[Math.sin(site.rot),Math.cos(site.rot)];
      }else{
        w.walk.over={a:pieces[j].b,b:w.a,from:pieces[j].walk?.end ?? join(ranges[j][1]),depth:1.95,throughAttic:gap.id==='aurea',
          rufina:gap.id==='rufina'?gates.find(g=>g.id===gap.id):undefined};
      }
    }
  }
  // Return a parapet only where it stops. The passages above gates
  // carry both parapets, including the separate attic at Porta Aurea.
  for(let i=0;i<pieces.length;i++){
    const w=pieces[i].walk!, prev=pieces[(i+pieces.length-1)%pieces.length].walk!;
    const next=pieces[(i+1)%pieces.length].walk!;
    w.wrapEnd=Math.abs(w.end.s-perim)<1e-6;
    const cap=(other:Walk)=>{
      const outer=w.outer && !other.outer, inner=w.inner && !other.inner;
      return outer || inner ? {outer,inner} : undefined;
    };
    if(!w.over)w.capStart=cap(prev);
    if(!next.over)w.capEnd=cap(next);
    if(w.pier==='west')w.capEnd={outer:true,inner:true};
    if(w.pier==='east')w.capStart={outer:true,inner:true};
    // Remember where the two skins actually end, including the curved
    // offsets. A radius alone cannot describe an oblique gallery entrance.
    for(const start of [false,true]){
      const stop=start?w.capStart:w.capEnd;
      if(!stop?.outer)continue;
      const section=start?w.start:w.end, s=section.s;
      const room=rooms.find(k=>Math.abs(diff(s,k.s)-k.r-.24)<.06);
      if(!room)continue;
      const [x,z]=start?pieces[i].a:pieces[i].b;
      const [u,v]=section.normal, [dx,dz]=w.curve?.at(start?0:-1)??[0,0];
      for(const high of stop.inner?[true,false]:[true]){
        const offset=high?1.02:-1.1;
        const weight=T.MathUtils.smoothstep(Math.abs(offset),.41,1.17);
        room.t.gallery!.approaches.push({x:x+offset*u+weight*dx,z:z+offset*v+weight*dz,high,s});
      }
    }
  }
  for(const [s,t] of flights) {
    const i=ranges.findIndex(([a,b])=>t>=a && t<=b);
    if(i<0)continue;
    const A=at(s).p,B=at(t).p, l=Math.hypot(A[0]-B[0],A[1]-B[1]);
    const inward:P2=[(B[1]-A[1])*Math.sign(t-s)/l,(A[0]-B[0])*Math.sign(t-s)/l];
    const inset=([x,z]:P2):P2=>[x+2.12*inward[0],z+2.12*inward[1]];
    const toe=inset(A),head=inset(B);
    pieces[i].walk!.flight={toe,head,inward,low:fastTerrain(...toe)-.16,high:level(t)};
  }
}

// Retain the original traversable solids independently of edge wear.
function flushProxy(b:Builder,proxy:Acc) {
  const mode=b.mode;
  b.mode='collide';
  try { proxy.flush(b,true,true); } finally { b.mode=mode; }
}

function flight(b:Builder,f:Flight) {
  const {head, toe, inward,low,high}=f;
  const dx=head[0]-toe[0], dz=head[1]-toe[1],len=Math.hypot(dx,dz);
  const fr=Frame.facade(...toe,dx/len,dz/len,...inward,low);
  const h=high-low, end=len-.97;
  const a=new Acc();
  const cheek=(m:Acc,l:number,r:number,h0:number,h1:number,collision:boolean)=>{
    const side=(u:number,y:number)=>[
      fr.p(u,y-.32,.57),fr.p(u,y-.32,.88),
      fr.p(u,y+.53,.88),fr.p(u,y+.53,.57)];
    m.hexa('rubble',[...side(l,h0),...side(r,h1)],true,true);
    if(!collision) {
      const stones=Math.ceil((r-l)/.78);
      for(let i=0;i<stones;i++){
        const cap=(t:number)=>{
          const u=lerp(l,r,t),y=lerp(h0,h1,t)+.51+.023*Math.sin(2*u);
          return [fr.p(u,y-.05,.545),fr.p(u,y-.05,.902),fr.p(u,y+.1,.902),fr.p(u,y+.1,.545)];
        };
        m.hexa('limestone',[...cap(i/stones),...cap((i+1)/stones)]);
      }
    }
  };
  const kerb=(m:Acc,collision:boolean)=>{
    cheek(m,0,end,0,h,collision);
    cheek(m,end,len+1.04,h,h,collision);
  };
  if(b.mode!=='render') {
    // The visible treads lie on a smooth ramp so the eye never bounces.
    const y0=-.07,y1=h+.012;
    const section=(z:number)=>[fr.p(0,-1.45,z),fr.p(end,-1.45,z),fr.p(end,y1,z),fr.p(0,y0,z)];
    const proxy=new Acc();
    proxy.hexa('rubble',[...section(-.8),...section(.7)],true,true);
    box(proxy,'block',fr,len,h/2,-.58,1.03,h/2,1.38,0,true);
    kerb(proxy,true);
    flushProxy(b,proxy);
    if(b.mode==='collide')return;
  }
  const steps=Math.ceil(h/.201),run=end/steps,rise=h/steps;
  // Worn central hollows and uneven nosings on solid beds. Rather than
  // individual boxes with buried sides, share the full profile of the
  // flight, including each riser, and return the masonry down to grade.
  const edge=(u:number,y:number,v:number)=>fr.p(u,y,v);
  const profile=(u:number,y:number,off:number)=>{
    const sway=.021*Math.sin(.93*u);
    return [edge(u,y,-1.56),edge(u+off,y-.024,-.27),edge(u+off,y-.015,.54),edge(u,y,.76+sway)];
  };
  let prev=profile(-.1,-.06,0);
  function join(row:T.Vector3[],vertical:boolean) {
    const inside=fr.p(len,-2,0);
    for(let j=0;j<3;j++)a.quad('limestone',prev[j],prev[j+1],row[j+1],row[j],inside);
    const A=prev[3],B=row[3];
    if(!vertical){
      const base=(v:T.Vector3)=>V(v.x,fastTerrain(v.x,v.z)-.68,v.z);
      a.quad('rubble',base(A),A,B,base(B),fr.p(len*.5,-1,0));
    }
    prev=row;
  }
  for(let i=0;i<steps;i++) {
    const u=i*run,y=(i+.73)*rise;
    join(profile(u,y,.025),true);
    join(profile(u+run,y,.009),false);
  }
  join(profile(end+.02,h,0),true);
  join(profile(len+1.04,h,0),false);
  const A=prev[3],B=prev[0];
  a.quad('rubble',A,B,V(B.x,low-1,B.z),V(A.x,low-1,A.z),fr.p(len-1,0,0));
  kerb(a,false);
  a.flush(b,false,true);
}

// Accumulate wear by distance along the wall, not by chunk or tessellation.
// Neighbouring sections sample exactly the same battered stone at a joint.
function wear(s:number,scale:number,salt:number){
  const x=s/scale+salt, i=Math.floor(x);
  const sample=(n:number)=>{const v=Math.sin(n*78.233+salt*12.9898)*43758.5453;return 2*(v-Math.floor(v))-1;};
  return lerp(sample(i),sample(i+1),T.MathUtils.smoothstep(x-i,0,1));
}

// Rounded capstone on mortared shoulders. The two feet are always the
// unmodified edges of the wall bed. Only the upper courses retreat at a stop.
function crest(a:T.Vector3,b:T.Vector3,s:number,high:boolean,stop:boolean){
  const n=(scale:number,k:number)=>wear(s,scale,k+(high?0:54));
  const loss=Math.max(0,n(.71,2)-.37);
  const h=high?1.035+.112*n(3.4,1)+.092*n(1.28,3)-.21*loss:
    .535+.068*n(2.1,1)+.049*n(.89,3)-.116*loss;
  const lean=.081*n(1.84,4)+.043*n(.83,5);
  const pinch=.065*n(1.09,6)+(stop?.105:0);
  const chip=.058*n(.52,7);
  const top=h-(stop?(high?.145:.088):0);
  const pt=(u:number,y:number)=>{
    const q=a.clone().lerp(b,u+lean*y/h);
    q.y+=y;
    return q;
  };
  return [
    pt(.018+.073*n(.73,8),top*.42+.033*n(.66,9)),
    pt(.058+pinch,top-.167+chip*.47),
    pt(.024+pinch,top-.106+chip*.61),
    pt(.103+pinch,top-.037+chip*.42),
    pt(.33+pinch*.53,top+.012*n(.54,11)),
    pt(.66-pinch*.56,top-.009+.018*n(.68,12)),
    pt(.895-pinch,top-.046-chip*.44),
    pt(.971-pinch,top-.117-chip*.63),
    pt(.934-pinch,top-.166-chip*.52),
    pt(.963+.066*n(.78,14),top*.38+.028*n(.57,15)),
  ];
}

// A shallow, irregular mortar joint with worn shoulders. Split the coping
// alone so the lower courses and paving do not gain any T junctions.
function coping(mesh:Acc,a:T.Vector3[],b:T.Vector3[],s:number,high:boolean,from:boolean,to:boolean){
  const ends=from||to;
  const footA=a[0],footB=b[0],heelA=a.at(-1)!,heelB=b.at(-1)!;
  a=a.slice(1,-1); b=b.slice(1,-1);
  const length=a[4].distanceTo(b[4]);
  const joint=.49+.21*wear(s,.65,high?22:31);
  const inset=Math.min(.17,.08/length);
  const rows=[a];
  if(!DETAIL.mid && length>.39){
    const width=a[1].distanceTo(a[8]);
    // A narrow bed of lime between worn edges, recessed by 1–2 cm.
    // Its two lips use the same section so the joint stays filled.
    const depth=.016+.006*wear(s,.92,25);
    for(const k of ends?[-1,0,1]:[-1,-.17,.17,1]){
      const t=ends?(from?(k+2)*inset*.81:1-(2-k)*inset*.81):joint+k*inset;
      const row=a.map((p,j)=>p.clone().lerp(b[j],t));
      const middle=row[1].clone().lerp(row[8],.5);
      for(let j=1;j<=8;j++){
        const q=row[j],y=q.y;
        const cut=ends?0:Math.abs(k)<1?depth:.003;
        q.lerp(middle,Math.min(.28,cut/Math.max(.16,width)));
        q.y=y+(ends?.046*(2+(from?-k:k))/2:(j>=3 && j<=6?-cut:.004));
        if(!ends && j>1 && j<8)q.y+=.008*wear(s,.81,63+j+Math.round(k));
      }
      rows.push(row);
    }
  }
  rows.push(b);
  mesh.tri('curtain',footA,footB,b[0]);
  mesh.tri('curtain',heelA,a[9],heelB);
  for(let k=1;k<rows.length;k++){
    const p=rows[k-1],q=rows[k];
    mesh.tri('curtain',footA,q[0],p[0]);
    mesh.tri('curtain',heelB,p[9],q[9]);
    for(let j=1;j<=9;j++){
      const m=j===1||j===9?'curtain':rows.length===6 && k===3?'plaster':high?'limestone':'rubble';
      mesh.quad(m,p[j-1],q[j-1],q[j],p[j]);
    }
  }
}

// Round the return into the cut face, with the foot still exactly seated
// on the common base edge. Use the section's own tangent on tight bends.
function returnFace(mesh:Acc,edge:T.Vector3[],next:T.Vector3[],high:boolean,start:boolean){
  const mat=high?'limestone':'rubble';
  const mid=edge[0].clone().lerp(edge.at(-1)!,.5);
  mid.y+=high?.37:.19;
  const inset=edge.map((q,j)=>{
    if(!j||j===edge.length-1)return q;
    const v=next[j].clone().sub(q);
    const r=Math.min(.105,v.length()*.21);
    const inner=q.clone().lerp(mid,.26);
    q.addScaledVector(v.normalize(),r);
    return inner;
  });
  const tri=(p:T.Vector3,q:T.Vector3,r:T.Vector3)=>mesh.tri(mat,start?p:q,start?q:p,r);
  for(let j=1;j<edge.length;j++){
    if(j<edge.length-1)tri(edge[j-1],edge[j],inset[j]);
    if(j>1)tri(edge[j-1],inset[j],inset[j-1]);
    tri(inset[j-1],inset[j],mid);
  }
  tri(edge.at(-1)!,edge[0],mid);
}

// Sweep the body and both upstands together. No sawtooth boundary
// between tessellated stone and the treadable cap. Coarser resolution
// follows the same end profiles at each chunk boundary.
// Local rebuilding against the gate. Each lift shares the original
// survey edges. Recesses for scaffold ends are cut into the face,
// including their jambs and a back, rather than drawn as dark decals.
function repairedLift(mesh:Acc,p:T.Vector3,q:T.Vector3,r:T.Vector3,d:T.Vector3,
    out:T.Vector3,s:number,j:number){
  const width=p.distanceTo(q),height=(p.distanceTo(d)+q.distanceTo(r))*.5;
  const at=(u:number,v:number,depth:number)=>p.clone().lerp(q,u)
    .lerp(d.clone().lerp(r,u),v).addScaledVector(out,depth);
  const surround=(a:T.Vector3[],b:T.Vector3[],stone:boolean)=>{
    for(let k=0;k<4;k++){
      const l=(k+1)%4;
      mesh.quad(stone?'limestone':'curtain',a[k],a[l],b[l],b[k]);
    }
  };
  const rim=(x:number,y:number,w:number,h:number,z:number)=>
    [at(x-w,y-h,z),at(x+w,y-h,z),at(x+w,y+h,z),at(x-w,y+h,z)];
  const host=[p,q,r,d];
  const phase=wear(s,3.4,j*9);
  if((j===6||j===8) && width>.47 && Math.floor(s/1.77)!==Math.floor((s-width)/1.77)){
    const x=.5+.061*phase,y=.58+.047*phase;
    const mouth=rim(x,y,.112/width,.114/height,0);
    const back=rim(x,y,.091/width,.085/height,-.39);
    surround(host,mouth,false);
    surround(mouth,back,false);
    mesh.quad('rubble',back[0],back[1],back[2],back[3]);
  }else if(j===5 || j===7 && phase>.09 || phase>.62){
    // Salvaged ashlar and smaller stones embedded among rough courses.
    const offset=j===5?.21:.6+.12*phase;
    const h=Math.min(.19,.218/height);
    const edge=rim(.5,offset,.487,h,-.014);
    surround(host,edge,false);
    const face=rim(.5,offset,.431,h*.83,.082+.043*phase);
    surround(edge,face,true);
    const centre=at(.49,offset,.105+.045*phase);
    for(let k=0;k<4;k++)mesh.tri('limestone',face[k],face[(k+1)%4],centre);
  }else{
    const centre=at(.46,.47,.081*phase);
    for(let i=0;i<4;i++)mesh.tri(phase<-.32?'rubble':'curtain',host[i],host[(i+1)%4],centre);
  }
}

function span(b:Builder,a:P2,c:P2,w:Walk,depth?:number,rufina?:GateSpec,joined?:Acc) {
  const {start,end,inner,outer}=w;
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  let skin=false;
  const curve=depth?undefined:w.curve;
  const at=(t:number,v:number,dy:number)=>{
    let x=lerp(a[0],c[0],t),z=lerp(a[1],c[1],t);
    if(skin && curve){
      const u=t*(curve.length-1), i=Math.min(curve.length-2,Math.floor(u));
      // Ease back to the registered walkway under the player's feet.
      const weight=T.MathUtils.smoothstep(Math.abs(v),.41,1.17);
      x+=weight*lerp(curve[i][0],curve[i+1][0],u-i);
      z+=weight*lerp(curve[i][1],curve[i+1][1],u-i);
    }
    const nx=lerp(start.normal[0],end.normal[0],t), nz=lerp(start.normal[1],end.normal[1],t);
    const top=lerp(start.level,end.level,t);
    return V(x+nx*v,top+dy,z+nz*v);
  };
  const min=(t:number)=>depth?-depth:fastTerrain(lerp(a[0],c[0],t),lerp(a[1],c[1],t))-at(t,0,0).y-1.8;
  if(b.mode!=='render'){
    const body=new Acc();
    const bar=(left:number,right:number,ceiling:number,base?:number)=>{
      const section=(t:number)=>[at(t,left,base??min(t)),at(t,right,base??min(t)),at(t,right,ceiling),at(t,left,ceiling)];
      body.hexa('rubble',[...section(0),...section(1)],true,true);
    };
    bar(-1.25,1.25,0);
    if(inner)bar(-1.25,-.99,.52,-.18);
    if(outer)bar(.81,1.25,.98,-.18);
    flushProxy(b,body);
    if(b.mode==='collide')return;
  }
  // Over Rufina the same wall profiles extend down to the road. Only
  // the collision bridge uses the shallow rectangular section.
  if (rufina) depth=undefined;
  skin=true;
  const mesh=joined ?? new Acc();
  mesh.creaseDegrees=74;
  const bend=curve?.some(([x,z])=>Math.hypot(x,z)>.064);
  const count=Math.max(1,Math.round(length/(DETAIL.mid?1.3:bend?.68:.89)));
  const gate=SITES.arcusSacramenti;
  const profiles:T.Vector3[][]=[];
  const rows=depth?2:8;
  let last:T.Vector3[]=[];
  for(let i=0;i<=count;i++) {
    const t=i/count;
    const s=i===count && w.wrapEnd ? 0 : lerp(start.s,end.s,t);
    const endCap=i===0?w.capStart:i===count?w.capEnd:undefined;
    const p:T.Vector3[]=[];
    const base=min(t);
    // The plinth is 33 mm below the collision walk. Bury the arris
    // under the gallery so the riser cannot leave a black line across
    // the floor. Both faces use the very same station at every join.
    const entry=T.MathUtils.smoothstep(lerp(start.gallery?1:0,end.gallery?1:0,t),0,1);
    const edgeY=-(deckInset+.024)*entry;
    // Shape the footing on the wall skin itself, following the changing
    // ground level. Keep the overhead span and the walk clear.
    const course=(j:number,end:number)=>{
      if(depth || end-base<4)return lerp(base,end,j/rows);
      const bed=(k:number)=>base+[0,1.62,2.36,3.05,3.71][k]+(k?.032*Math.sin(s*1.32+k)+.017*Math.cos(s*2.4+.68*k)+.051*Math.sin(s*.83):0);
      return j<=4?bed(j):lerp(bed(4),end,(j-4)/(rows-4));
    };
    const pos=at(t,0,0);
    const erosion=1-T.MathUtils.smoothstep(Math.hypot(pos.x-gate.x,pos.z-gate.z),11,26);
    const bulge=(j:number)=>depth?0:(.056+.083*erosion)*wear(s,1.84,33+j)+(.049+.048*erosion)*wear(s,4.6,37);
    const foot=(y:number)=>depth?0:(.112+.027*Math.sin(s*2+y))*Math.max(0,Math.min(1,(base+3.31-y)*.74));
    // Interlock the bed joints without moving the ends of a wall run.
    const stagger=(j:number)=>depth || !i || i===count || j<1 || j>4 ? t :
      t+(.068*Math.sin(s*2.11)+.016*Math.cos(j*2.87+s*.74))/count;
    for(let j=0;j<=rows;j++){
      const y=course(j,edgeY);
      p.push(at(stagger(j),1.253+foot(y)+(j===rows?0:bulge(j))+.033*Math.sin(2*s+.71*y)+.037*Math.sin(3.5*y),y));
    }
    // Keep the entire core and both edges of the paving identical at
    // every joint. Only the stone above that shared bed changes profile.
    const outside=at(t,.784+.046*wear(s,1.45,41),.018+.018*wear(s,.68,48));
    const inside=at(t,-.962+.039*wear(s,1.21,42),.018+.016*wear(s,.82,49));
    if(outer)p.push(...crest(p[rows],outside,s,true,!!endCap?.outer));
    p.push(outside);
    const pavement=p.length-1;
    p.push(at(t,-.13,-.012+.012*Math.cos(s*3)),inside);
    for(let j=0;j<=rows;j++) {
      const y=course(rows-j,edgeY);
      p.push(at(stagger(rows-j),-1.25-foot(y)-(j===0?0:bulge(rows-j+4))+.039*Math.sin(s*.92+y)+.02*Math.cos(4.1*y),y));
    }
    const town=pavement+2;
    if(inner)p.splice(town+1,0,...crest(inside,p[town+1],s,false,!!endCap?.inner));
    const townFace=p.length-1-rows;
    // Close the two wall heads where they enter the piers. The raised
    // parapets themselves are returned separately by returnFace.
    if((w.pier==='west' && i===count) || (w.pier==='east' && i===0)){
      const rim=[...p.slice(0,rows+1),...p.slice(pavement,town+1),...p.slice(townFace)];
      const middle=at(t,0,base*.5),inside=at(i?.95:.05,0,base*.5);
      for(let j=0;j<rim.length;j++)mesh.tri('curtain',rim[j],rim[(j+1)%rim.length],middle,inside);
    }
    profiles.push(p);
    if(!i){last=p;continue;}
    for(const [first,limit,high] of [[rows,pavement,true],[town,townFace,false]] as const){
      if(limit===first+1)continue;
      const a=last.slice(first,limit+1),b=p.slice(first,limit+1);
      const side=high?'outer':'inner';
      const from=i===1 && !!w.capStart?.[side], to=!!endCap?.[side];
      if(from)returnFace(mesh,a,b,high,true);
      if(to)returnFace(mesh,b,a,high,false);
      coping(mesh,a,b,s,high,from,to);
    }
    for(let j=1;j<p.length;j++) {
      if((outer && j>rows && j<=pavement)||(inner && j>town && j<=townFace))continue;
      if (rufina && (j<=rows || j>townFace)) continue;
      // Carry the same mortared river stone over the walk and down the town side.
      const courseIndex=j<=rows?j:p.length-j;
      if(!depth && courseIndex>=2 && courseIndex<=4 && length/count>.29){
        if(courseIndex===3 && count>1)continue;
        const out=at(t,j<=rows?1:-1,0).sub(at(t,0,0)).normalize();
        stoneFace(mesh,last[j-1],p[j-1],p[j],last[j],out,s+j*17,.79);
      }else if(!depth && j>=5 && j<=rows && erosion>.035 && length/count>.4){
        const out=at(t,1,0).sub(at(t,0,0)).normalize();
        repairedLift(mesh,last[j-1],p[j-1],p[j],last[j],out,s,j);
      }else if(!depth && erosion>.54 && courseIndex>4 && courseIndex<8 &&
          wear(s,2.8,courseIndex+6)+.53*wear(s,3.7,4)>.67){
        // Torn facing exposes mortar and pieces of embedded spolia.
        const a=last[j-1],b=p[j-1],c=p[j],d=last[j];
        const out=at(t,j<=rows?1:-1,0).sub(at(t,0,0)).normalize();
        const patch=a.clone().lerp(c,.48).addScaledVector(out,-.091);
        mesh.tri('curtain',a,b,patch);
        mesh.tri('rubble',b,c,patch);
        mesh.tri('rubble',c,d,patch);
        mesh.tri('curtain',d,a,patch);
      }else mesh.quad('curtain',last[j-1],p[j-1],p[j],last[j]);
    }
    if(i && depth)mesh.quad('rubble',last.at(-1)!,p.at(-1)!,p[0],last[0]);
    last=p;
  }
  // Break the joints on the middle lift without shearing any of the
  // blocks into trapezoids. Split the mortar edge at the neighbours'
  // joints, so even on tight turns it follows their exact silhouette.
  if (rufina) rufinaOpening(mesh,rufina,profiles,rows);
  if(!rufina && !depth && count>1 && length/count>.29)for(const j of [3,last.length-3]){
    const joint=(i:number,k:number)=>{
      if(i===0)return profiles[0][k];
      if(i===count+1)return profiles[count][k];
      return profiles[i-1][k].clone().lerp(profiles[i][k],.5+.055*Math.sin(3.52*i+start.s));
    };
    for(let i=0;i<=count;i++){
      const t=i/count, sign=j===3?1:-1;
      const out=at(t,sign,0).sub(at(t,0,0)).normalize();
      const split=i>0&&i<count?[profiles[i][j-1],undefined,profiles[i][j]]:undefined;
      stoneFace(mesh,joint(i,j-1),joint(i+1,j-1),joint(i+1,j),joint(i,j),out,start.s+i*3.6,.95,split);
    }
  }
  // Only the outward skin of long, solid stretches. Reuse the actual
  // curved surface and its changing elevation, never the collision mesh.
  if(!rufina && !depth && outer && length>4.6 && Math.sin(start.s*.38)+Math.cos(start.s*.061)>.1){
    const vines=new Acc(), seed=Math.floor(start.s*73);
    const centre=.5+.13*Math.sin(start.s);
    runners(vines,seed,length*.61,2.8+1.7*Math.sin(start.s*.73)**2,(x,y,d)=>{
      const t=centre+x/length;
      const bed=at(t,1.38,0);
      return at(t,1.37+d-.026*y,fastTerrain(bed.x,bed.z)-bed.y+y);
    });
    vines.flush(b,false,true);
  }
  if (!joined) mesh.flush(b,false,true);
}

export function wallWalk(b:Builder,wall:WallPiece,joined?:Acc) {
  const walk=wall.walk!;
  const old=b.absY;
  b.absY=0;
  span(b,wall.a,wall.b,walk,undefined,undefined,joined);
  if(walk.over && !walk.over.throughAttic) span(b,walk.over.a,walk.over.b,{start:walk.over.from,end:walk.start,inner:true,outer:true},walk.over.depth,walk.over.rufina,joined);
  if(walk.flight) flight(b,walk.flight);
  if(walk.elbow){
    const {x,z,r,path}=walk.elbow;
    const y=walk.end.level+.052, h=y-fastTerrain(x,z)+1.34;
    const knee=new T.CylinderGeometry(r,r+.13,h,22).translate(x,y-.5*h,z);
    b.add(knee,'curtain',undefined,true,true,true);
    const coping=new Acc(), proxy=new Acc();
    const point=(i:number,k:number,v:number)=>V(x+k*Math.cos(i*Math.PI/11),y+v,z+k*Math.sin(i*Math.PI/11));
    for(let i=0;i<22;i++) {
      const p=point(i+.5,r-.29,0);
      if(distPolyline(p.x,p.z,path)<1.38)continue;
      const row=(y:number)=>[point(i,r-.4,y),point(i+1,r-.4,y),point(i+1,r,y),point(i,r,y)];
      const corners=[...row(-.08),...row(.83+.12*Math.sin(i*2))];
      if(b.mode!=='render') proxy.hexa('block',corners);
      if(b.mode!=='collide') withStream(wall.seed+i,()=>coping.hexa('limestone',corners));
    }
    if(b.mode!=='render')flushProxy(b,proxy);
    if(b.mode!=='collide')coping.flush(b,false,true);
  }
  b.absY=old;
}

// A rounded square with extra samples in the turns. The same 32 rays
// carry the faces of the shaft, gallery, eaves and roof up to the ridge.
function towerOutline(n:number):P2 {
  const theta=(n-.36*Math.sin(n*Math.PI/2))*Math.PI/16+Math.PI/4;
  const x=Math.cos(theta),z=Math.sin(theta);
  const scale=(x**8+z**8)**(-1/8);
  return [x*scale,z*scale];
}

// Stitch indexed rings to keep the light continuous across each shoulder.
// Seal the deck and roof, including the exposed underside of the eaves.
function towerSkin(rows:number, point:(i:number,t:number)=>T.Vector3, lid:'deck'|'peak'|'soffit') {
  const v:number[]=[],ix:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<32;i++) {
    const p=point(i,j/rows);
    v.push(p.x,p.y,p.z);
    if(j) {
      const a=(j-1)*32+i, b=(j-1)*32+(i+1)%32;
      ix.push(a,a+32,b+32,a,b+32,b);
    }
  }
  const k=v.length/3;
  const down=lid==='soffit';
  // Split the horizontal plane from the side for a clean normal at the edge.
  if(lid==='deck') v.push(...v.slice(-96));
  if(down) v.push(...v.slice(0,96));
  const end=lid==='peak'?k-32:k;
  v.push(0,point(0,down?0:1).y,0);
  for(let i=0;i<32;i++){
    const a=end+i,b=end+(i+1)%32;
    ix.push(end+32,down?a:b,down?b:a);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// The plinth and the people standing on it use the same deck datum.
const deckInset=.033;
export function towerPost(t:TowerSpec) {
  const x=t.x+t.ox*2.4, z=t.z+t.oz*2.4;
  // Stand back from the sill, away from the path through the gallery.
  // Round towers have a window centred at segment 3.5 in each octant.
  // Panaro has no rotation and looks out over the north-east corner.
  const angle=t.id==='panaro' ? 33.5*Math.PI/20 : 8.5*Math.PI/20;
  const u=t.kind===1?Math.cos(angle):0, v=t.kind===1?Math.sin(angle):1;
  const yaw=Math.atan2(t.ox,t.oz), dx=u*Math.cos(yaw)+v*Math.sin(yaw), dz=v*Math.cos(yaw)-u*Math.sin(yaw);
  const reach=t.radius ? t.radius-1.35 : 1.56;
  return {x:x+dx*reach,z:z+dz*reach,dx,dz,floor:t.gallery!.level-deckInset};
}

// Bond the parapet into the jamb, including the narrow wedge of masonry
// below the walk. Both ends penetrate the neighbouring solid. The joint
// need not coincide with a chunk boundary or a radial line on the drum.
function galleryReturn(b:Builder,course:Acc,proxy:Acc,from:Approach,to:T.Vector3,level:number){
  const {x,z,high,s}=from;
  const length=Math.hypot(x-to.x,z-to.z);
  if(length<.09)return;
  const ux=(to.x-x)/length,uz=(to.z-z)/length;
  const floor=Math.min(fastTerrain(x,z),fastTerrain(to.x,to.z))-1.2;
  const count=Math.max(2,Math.ceil(length/.57));
  const point=(d:number,v:number,y:number)=>V(x+d*ux-v*uz,y,z+d*uz+v*ux);
  const half=high?.192:.137;
  const height=high?.98:.52;
  if(b.mode!=='render'){
    const row=(d:number)=>[point(d,-half,floor),point(d,half,floor),
      point(d,half,level+height),point(d,-half,level+height)];
    proxy.hexa('rubble',[...row(-.12),...row(length)],true,true);
  }
  if(b.mode==='collide')return;
  let last:T.Vector3[]=[];
  for(let i=0;i<=count;i++){
    const u=i/count,d=lerp(-.22,length,u), width=half+.034*u;
    const cap=level+height-.085+.063*u+.039*wear(s+d,.55,18);
    const base=width+.084;
    const row=[
      point(d,-base,floor),point(d,-width-.037,level-.32),
      point(d,-width,cap-.145),point(d,-width+.025,cap-.061),
      point(d,-width*.52,cap),point(d,width*.37,cap+.009),
      point(d,width-.031,cap-.035),point(d,width,cap-.119),
      point(d,width+.041,level-.32),point(d,base,floor)
    ];
    if(i){
      const inside=point(d,0,level-.5);
      for(let j=1;j<row.length;j++)
        course.quad(j>2 && j<=7?'limestone':'curtain',last[j-1],row[j-1],row[j],last[j],inside);
    }
    if(!i||i===count){
      const centre=point(d,0,level-.23),inside=point(length/2,0,level-.23);
      for(let j=0;j<row.length;j++)course.tri('rubble',centre,row[j],row[(j+1)%row.length],inside);
    }
    last=row;
  }
}

// The tower is solid only up to the guard room. The inner and outer skins
// of its upper storey share a ring of cut stone. Every opening is taken
// from the actual angle of the approaching walk, especially at Panaro
// where the curtain enters the drum tangentially.
export function watchRoom(b:Builder,t:TowerSpec,w:number,d:number) {
  const cx=t.x+t.ox*2.4, cz=t.z+t.oz*2.4;
  const yaw=Math.atan2(t.ox,t.oz), r=t.radius??w/2;
  const ground=fastTerrain(cx,cz), level=t.gallery?.level??ground+8;
  const f=Frame.facade(cx,cz,Math.cos(yaw),-Math.sin(yaw),Math.sin(yaw),Math.cos(yaw),level);
  const round=t.kind===1;
  const ring=round?40:32;
  const old=b.absY;
  b.absY=0;
  // The Panaro carving is cut for a lightly battered drum. Keep the same
  // batter through the lower courses and bring the top to a level bed.
  const base=ground-2.1, height=level-base;
  if(b.mode!=='render') b.collide((round?new T.CylinderGeometry(r*1.016,r*1.069,height,24):new T.BoxGeometry(w,height,d)).rotateY(yaw).translate(cx,base+height*.5-deckInset,cz));
  if(b.mode!=='collide'){
    const plinth=round?new T.CylinderGeometry(r*1.016,r*1.069,height,28,4)
      :towerSkin(DETAIL.mid?4:7,(i,t)=>{
        const [x,z]=towerOutline(i);
        return V(x*w*.5,(t-.5)*height,z*d*.5);
      },'deck');
    plinth.rotateY(yaw).translate(cx,base+height*.5-deckInset,cz);
    const p=plinth.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
      const a=.035*Math.sin(x*1.6+z*1.25+y*.78);
      const toe=.037*Math.min(1,Math.max(0,(ground+1.62-y)*.61));
      p.setXYZ(i,x+a+(x-cx)*toe,y,z+.036*Math.cos(2.27*y+z+x)+(z-cz)*toe);
    }
    if(!round)plinth.computeVertexNormals();
    // The plinth top is the gallery floor. Its stone continues from the walk.
    b.add(plinth,'curtain',undefined,false,true,true);
  }
  const galleryHeight=Math.max(3.1,t.h+ground-level-1.24);
  const course=new Acc(), trim=new Acc(), proxy=new Acc();
  const rim=(n:number,depth:number,y:number,render=true)=>{
    const theta=n*Math.PI*2/ring+(round?0:Math.PI*.25);
    const x=Math.cos(theta),z=Math.sin(theta);
    const scale=round?1:Math.max(Math.abs(x),Math.abs(z));
    // The same point on either side of a bay receives the same offset.
    const weather=render?.032*Math.sin(7*theta+1.8*y+cx)+.028*Math.cos(3*theta-y*.8+cz):0;
    const swell=.04*Math.cos(5*theta+y)*Math.min(1,Math.abs(y))+weather;
    if(render && !round) {
      const [u,v]=towerOutline(n);
      return f.p(u*(w/2-depth+swell),y,v*(d/2-depth+swell));
    }
    return f.p(x*((round?r:w/2)-depth+swell)/scale,y,z*((round?r:d/2)-depth+swell)/scale);
  };
  const open=Array.from({length:ring},(_,i)=>{
    if(!t.gallery) return false;
    // Include the inside edge. Oblique jambs may project into the lane.
    return [i,i+.5,i+1].some(n=>[.04,.52].some(offset=>{
      const p=rim(n,offset,0,false);
      return distPolyline(p.x,p.z,t.gallery!.path)<1.06;
    }));
  });
  // Each edge of a doorway has exactly one return. Place the far
  // end inside the first full pier, clear of its weathered reveal.
  const jambs=open.flatMap((gap,i)=>gap===open[(i+ring-1)%ring]?[]:[rim(i+(gap?-.32:.32),.24,0)]);
  for(const from of t.gallery?.approaches??[]){
    if(!jambs.length)break;
    const distance=(p:T.Vector3)=>Math.hypot(p.x-from.x,p.z-from.z);
    jambs.sort((a,b)=>distance(a)-distance(b));
    galleryReturn(b,course,proxy,from,jambs.shift()!,level);
  }
  const pier=(i:number)=>{
    i=(i+ring)%ring;
    return !open[i] && ((round ? i%5<2 : i%8<=1||i%8>=6) || open[(i+ring-1)%ring] || open[(i+1)%ring]);
  };
  // Round just the exposed jambs of each pier. Keep the mating faces
  // square where they meet the adjacent course, including the last bay.
  function shaft(i:number,low:number,high:number){
    const a=!pier(i-1),b=!pier(i+1);
    const steps=DETAIL.mid?5:8;
    let last:T.Vector3[]=[];
    for(let j=0;j<=steps;j++){
      const y=lerp(low,high,j/steps);
      // Recess only the clear part of the reveal. Let the masonry
      // penetrate both the sill and the arch bed so no sky shows
      // through their joints, even at the coarser sampling distance.
      const reach=T.MathUtils.smoothstep(y,1.16,1.64)*(1-T.MathUtils.smoothstep(y,galleryHeight-1.52,galleryHeight-1.04));
      const cut=(n:number)=>-.105+.038*wear(y,.71,n+13)+reach*.115;
      const lo=i+(a?cut(i):0),hi=i+1-(b?cut(i+1):0);
      const width=.14+.052*Math.sin(4.7*y+i*2);
      const u=a?width:0,v=b?width:0;
      const row=[rim(lo+u,-.01,y),rim(hi-v,-.01,y)];
      if(b)row.push(rim(hi,.106,y),rim(hi,.36,y));
      row.push(rim(hi-v,.49,y),rim(lo+u,.49,y));
      if(a)row.push(rim(lo,.36,y),rim(lo,.106,y));
      const middle=rim(i+.5,.24,y);
      for(let k=0;k<row.length;k++){
        const l=(k+1)%row.length;
        if(j)course.quad('curtain',last[k],last[l],row[l],row[k],middle);
        if(!j||j===steps)course.tri('rubble',row[k],row[l],middle,rim(i+.5,.24,(low+high)/2));
      }
      last=row;
    }
  }
  withStream(t.seed,()=>{
    for(let i=0;i<ring;i++){
      const segment=(a:Acc,mat:'rubble'|'limestone'|'brick',y0:number,y1:number,out:number,inside:number)=>{
        const row=(y:number,render:boolean)=>[rim(i,out,y,render),rim(i+1,out,y,render),rim(i+1,inside,y,render),rim(i,inside,y,render)];
        // The walk clearance and the openings use their surveyed proxy.
        if(a===course && b.mode!=='render')proxy.hexa(mat,[...row(y0,false),...row(y1,false)],true,true);
        if(b.mode==='collide')return;
        if(a===course && y0<0 && pier(i)){shaft(i,y0,y1);return;}
        if(a===course){a.hexa(mat,[...row(y0,true),...row(y1,true)],true,true);return;}
        // Recut stone and tile fragments project from a solid core.
        // Weather each block separately, without disturbing its seat.
        const bed=(n:number,y:number)=>y+.025*Math.sin(n*Math.PI*10/ring+1.7*y+cx);
        const block=(y:number)=>[rim(i,out,bed(i,y)),rim(i+1,out,bed(i+1,y)),
          rim(i+1,inside,bed(i+1,y)),rim(i,inside,bed(i,y))];
        // A continuous recessed mortar core remains visible in the
        // joints even where adjacent worn blocks have different heights.
        const mortar=(y:number)=>{
          const edge=(n:number,v:number)=>rim(n,v,bed(n,y));
          return [edge(i,out+.028),edge(i+1,out+.028),
            edge(i+1,inside-.028),edge(i,inside-.028)];
        };
        course.hexa('plaster',[...mortar(y0+.018),...mortar(y1-.032)],true,true);
        a.hexa(mat,[...block(y0),...block(y1)],true);
      };
      const left=open[(i+ring-1)%ring],right=open[(i+1)%ring];
      // Raised sills between the stronger corner piers. Soldiers can see
      // through the bays. The two gates remain open down to the paving.
      if(!open[i]) {
        const tall=pier(i);
        const h=tall?galleryHeight-.34:1+.08*Math.sin(i*1.13);
        segment(course,'rubble',-.21,h,-.01,.49);
        const chip=.048*Math.cos(i*2.41+cx);
        segment(trim,'limestone',h-.16,h+.096+chip,-.075,.576);
        if(tall) {
          segment(trim,'limestone',-.17,.24,-.08,.56);
        }
      }
      // At Panaro the tangential walk removes several whole bays. End the
      // masonry and its collider at the jambs, leaving the walk open to sky.
      if(t.id!=='panaro' || !open[i]) {
        const crown=galleryHeight+(t.roof?0:.114*Math.sin(.73*i));
        segment(course,'rubble',galleryHeight-.47,crown,-.04,.52);
        segment(trim,Math.cos(i*.9+cx)>.32?'brick':'limestone',crown-.15,crown+.084,-.107,.56);
      }
      const projecting=round ? i%5>=2 : i%8>=2&&i%8<=5;
      if(b.mode!=='collide' && !open[i] && projecting && !left && !right) {
        // Recess the high lights under a shallow brick relieving arch.
        const under=(k:number)=>{
          const t=round?(i%5-2+k)/3:(i%8-2+k)/4;
          return galleryHeight-.87+.42*Math.sin(Math.PI*t);
        };
        for(let j=0;j<3;j++) {
          const courseAt=(k:number)=>{
            const n=i+k,y=under(k);
            return [rim(n,-.063,y),rim(n,.51,y),rim(n,.51,galleryHeight-.29),rim(n,-.063,galleryHeight-.29)];
          };
          const a=j/3,b=(j+1)/3;
          // Back the rounded brick edges with the original mortar bed.
          const bed=(k:number)=>{
            const n=i+k,y=under(k)+.021;
            return [rim(n,-.037,y),rim(n,.486,y),rim(n,.486,galleryHeight-.3),rim(n,-.037,galleryHeight-.3)];
          };
          course.hexa('plaster',[...bed(a),...bed(b)],true,true);
          trim.hexa('brick',[...courseAt(a),...courseAt(b)],true);
        }
      }
      if(!DETAIL.mid)for(let j=0;j<5;j++) {
        if(j && Math.sin(.54*i+2.3*j+cx)<.34)continue;
        const y=-(1.27*j+.3);
        segment(trim,j===0?'limestone':'brick',y-.12,y,-.114,.12);
      }
    }
    // A continuous coping and cover above the open gallery.
    if(t.roof && b.mode!=='collide'){
      const eave=(i:number)=>.054*Math.sin(Math.PI*i/8+cx);
      const cap=round?new T.ConeGeometry(r+.46,1.82,28):towerSkin(2,(i,t)=>{
        const [x,z]=towerOutline(i);
        const fall=1-.985*t;
        return V(x*(w*.5+.45)*fall,(t-.5)*1.82+fall*eave(i),z*(d*.5+.45)*fall);
      },'peak');
      cap.rotateY(yaw).translate(cx,level+galleryHeight+.917,cz);
      b.add(cap,'roof',undefined,false,true,true);
      const soffit=round?new T.CylinderGeometry(r+.39,r+.31,.17,28):towerSkin(1,(i,t)=>{
        const [x,z]=towerOutline(i);
        return V(x*(w*.5+.31+.14*t),lerp(-.12,.007+eave(i),t),z*(d*.5+.31+.14*t));
      },'soffit');
      b.add(soffit.rotateY(yaw).translate(cx,level+galleryHeight,cz),'brick',undefined,false,true,true);
    }
  });
  if(b.mode!=='render')flushProxy(b,proxy);
  if(b.mode!=='collide'){
    course.flush(b,false,true);
    trim.flush(b,false,true);
  }
  b.absY=old;
}
