// The same surveyed centreline drives the paving, masonry and collision.
// Heights are measured in world coordinates. Following the terrain separately
// at each corner of a parapet left steps at every change of bearing.
import * as T from 'three';
import { runners } from './west-growth';
import { stoneFace } from '../arch/stone-face';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { DETAIL, type Builder } from '../builder';
import { fastTerrain, worldTerrain } from '../displace';
import { type P2, distPolyline } from './geo';
import { gateSize } from '../arch/city-gate';
import { SITES, siteToWorld } from './sites';
import { AUREA_WALK, TRAJAN_DIMENSIONS } from './arcus-traiani-dimensions';
import type { GateSpec, TowerSpec, WallPiece } from './fabric';

export interface WalkSection {
  s:number; level:number; normal:P2;
}
interface Flight {
  toe:P2; head:P2; inward:P2; low:number; high:number;
}
export interface Walk {
  start:WalkSection; end:WalkSection;
  curve?:P2[];
  elbow?: {x:number;z:number;r:number;path:P2[]};
  outer:boolean; inner:boolean; flight?:Flight;
  over?: {a:P2;b:P2;from:WalkSection;depth:number; throughAttic?:boolean};
}
export interface Gallery { level:number; path:P2[] }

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
  pair(link,2);
  return {openings,flights,elbows,link};
}
export function registerWalk(pieces:WallPiece[],ranges:P2[], towers:TowerSpec[],gaps:Cut[],gates:GateSpec[],
  at:Sample, nearest:Nearest,perim:number,{flights,elbows,link}:ReturnType<typeof walkCuts>) {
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
    t.gallery={level,path};
    stations.push({s,level,flat:6,blend:7});
    return {s,r:t.radius? t.radius:3.1};
  });
  for(const g of gaps) {
    // A short level stretch over each portal, longer graded shoulders
    // leading up to the taller Roman arches. No masonry in the passages.
    const {s,id}=g;
    const gate=gates.find(q=>q.id===id);
    const h=id==='aurea'?AUREA_WALK.floor:id==='sacramenti'?10.5:gate?.main?9.92:8;
    // The two Roman gates use the actual monument centre as datum.
    const arch=id==='aurea'?SITES.arcusTraiani:SITES.arcusSacramenti;
    let level=(id==='sacramenti'||id==='aurea'?fastTerrain(arch.x,arch.z):base(s))+h;
    if(gate) {
      // Gate skins and collision follow the terrain across their full
      // width. Leave the paving above the high corner even on a slope.
      const {x,z,dx,dz}=gate,{half,top}=gateSize(gate.main);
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
  const level=(s:number)=>{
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
    return {s,level:level(s),normal:[-(v+z)*scale,(u+x)*scale]};
  };
  for(let i=0;i<pieces.length;i++) {
    const w=pieces[i],[a,b]=ranges[i],c=(a+b)*.5;
    const start=join(a),end=join(b);
    abut(w.a,start); abut(w.b,end);
    const elbow=elbows.find(e=>diff(c,e.s)<e.span);
    const outer=!elbow&&!rooms.some(k=>diff(c,k.s)<k.r+.24);
    const inner=outer && diff(c,link)>2 && flights.every(([,s])=>diff(c,s)>1.6);
    w.walk={start,end,outer,inner};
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
      w.walk.over={a:pieces[j].b,b:w.a,from:pieces[j].walk?.end ?? join(ranges[j][1]),depth:gap.id==='sacramenti'?2.8:1.95,throughAttic:gap.id==='aurea'};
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

// Sweep the body and both upstands together. No sawtooth boundary
// between tessellated stone and the treadable cap. Coarser resolution
// follows the same end profiles at each chunk boundary.
function span(b:Builder,a:P2,c:P2,w:Walk,depth?:number) {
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
  skin=true;
  const mesh=new Acc();
  const bend=curve?.some(([x,z])=>Math.hypot(x,z)>.064);
  const count=Math.max(1,Math.round(length/(DETAIL.mid?1.39:bend?.76:.96)));
  const profiles:T.Vector3[][]=[];
  const rows=depth?2:8;
  let last:T.Vector3[]=[];
  for(let i=0;i<=count;i++) {
    const t=i/count;
    const s=lerp(start.s,end.s,t);
    const rise=outer?1.04+.11*Math.cos(1.27*s)+.056*Math.sin(3.67*s):-.01;
    const lip=inner?.54+.051*Math.sin(1.45*s):-.01;
    const p:T.Vector3[]=[];
    const base=min(t);
    // Shape the footing on the wall skin itself, following the changing
    // ground level. Keep the overhead span and the walk clear.
    const course=(j:number,end:number)=>{
      if(depth || end-base<4)return lerp(base,end,j/rows);
      const bed=(k:number)=>base+[0,1.62,2.36,3.05,3.71][k]+(k?.032*Math.sin(s*1.32+k)+.017*Math.cos(s*2.4+.68*k)+.051*Math.sin(s*.83):0);
      return j<=4?bed(j):lerp(bed(4),end,(j-4)/(rows-4));
    };
    const foot=(y:number)=>depth?0:(.112+.027*Math.sin(s*2+y))*Math.max(0,Math.min(1,(base+3.31-y)*.74));
    // Interlock the bed joints without moving the ends of a wall run.
    const stagger=(j:number)=>depth || !i || i===count || j<1 || j>4 ? t :
      t+(.068*Math.sin(s*2.11)+.016*Math.cos(j*2.87+s*.74))/count;
    for(let j=0;j<=rows;j++){
      const y=course(j,rise-.12);
      p.push(at(stagger(j),1.253+foot(y)+.033*Math.sin(2*s+.71*y)+.037*Math.sin(3.5*y),y));
    }
    // A rolled, weathered outer edge. Both detail levels share the same
    // section at the joints between independently streamed spans.
    const wear=.014*Math.sin(1.86*s);
    p.push(at(t,1.224+wear,rise-.048),at(t,1.135+wear,rise),
      at(t,.945+wear,rise-.007),at(t,.854+wear,rise-.046),at(t,.81,rise-.134));
    if(outer)p.push(at(t,.784,.021));
    const pavement=p.length-1;
    p.push(at(t,-.13,-.012+.012*Math.cos(s*3)),at(t,-.962,.014));
    if(inner)p.push(at(t,-.99,lip-.077),at(t,-1.048,lip),at(t,-1.19,lip-.015));
    for(let j=0;j<=rows;j++) {
      const y=course(rows-j,lip-.092);
      p.push(at(stagger(rows-j),-1.25-foot(y)+.039*Math.sin(s*.92+y)+.02*Math.cos(4.1*y),y));
    }
    profiles.push(p);
    if(i)for(let j=1;j<p.length;j++) {
      const mat=j===pavement+1||j===pavement+2?'slab':j>rows&&j<pavement?'limestone':'curtain';
      // Winding from outer foot up and over towards the town.
      const courseIndex=j<=rows?j:p.length-j;
      if(!depth && courseIndex>=2 && courseIndex<=4 && length/count>.29){
        if(courseIndex===3 && count>1)continue;
        const out=at(t,j<=rows?1:-1,0).sub(at(t,0,0)).normalize();
        stoneFace(mesh,last[j-1],p[j-1],p[j],last[j],out,s+j*17,.79);
      }else mesh.quad(mat,last[j-1],p[j-1],p[j],last[j]);
    }
    if(i && depth)mesh.quad('rubble',last.at(-1)!,p.at(-1)!,p[0],last[0]);
    // Return just the exposed parapet ends. The wing abuts the adjoining
    // wall below the paving, including the edge of every upper doorway.
    if(!i || i===count){
      // Opposite ends of the same strip have opposite boundary directions.
      const cap=(m: 'limestone' | 'rubble', j:number, tip:T.Vector3)=>
        mesh.tri(m,p[i?j+1:j],p[i?j:j+1],tip);
      if(outer)for(let j=rows;j<pavement;j++)cap('limestone',j,at(t,1.24,0));
      if(inner)for(let j=pavement+2;j<pavement+5;j++)cap('rubble',j,at(t,-1.25,0));
    }
    last=p;
  }
  // Break the joints on the middle lift without shearing any of the
  // blocks into trapezoids. Split the mortar edge at the neighbours'
  // joints, so even on tight turns it follows their exact silhouette.
  if(!depth && count>1 && length/count>.29)for(const j of [3,last.length-3]){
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
  if(!depth && outer && length>4.6 && Math.sin(start.s*.38)+Math.cos(start.s*.061)>.1){
    const vines=new Acc(), seed=Math.floor(start.s*73);
    const centre=.5+.13*Math.sin(start.s);
    runners(vines,seed,length*.61,2.8+1.7*Math.sin(start.s*.73)**2,(x,y,d)=>{
      const t=centre+x/length;
      const bed=at(t,1.38,0);
      return at(t,1.37+d-.026*y,fastTerrain(bed.x,bed.z)-bed.y+y);
    });
    vines.flush(b,false,true);
  }
  mesh.flush(b,false,true);
}

export function wallWalk(b:Builder,wall:WallPiece) {
  const walk=wall.walk!;
  const old=b.absY;
  b.absY=0;
  span(b,wall.a,wall.b,walk);
  if(walk.over && !walk.over.throughAttic) span(b,walk.over.a,walk.over.b,{...walk,start:walk.over.from,end:walk.start,inner:true,outer:true},walk.over.depth);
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
  if(b.mode!=='render') b.collide((round?new T.CylinderGeometry(r*1.016,r*1.069,height,24):new T.BoxGeometry(w,height,d)).rotateY(yaw).translate(cx,base+height*.5-.033,cz));
  if(b.mode!=='collide'){
    const plinth=round?new T.CylinderGeometry(r*1.016,r*1.069,height,28,4)
      :towerSkin(DETAIL.mid?4:7,(i,t)=>{
        const [x,z]=towerOutline(i);
        return V(x*w*.5,(t-.5)*height,z*d*.5);
      },'deck');
    plinth.rotateY(yaw).translate(cx,base+height*.5-.033,cz);
    const p=plinth.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
      const a=.035*Math.sin(x*1.6+z*1.25+y*.78);
      const toe=.037*Math.min(1,Math.max(0,(ground+1.62-y)*.61));
      p.setXYZ(i,x+a+(x-cx)*toe,y,z+.036*Math.cos(2.27*y+z+x)+(z-cz)*toe);
    }
    if(!round)plinth.computeVertexNormals();
    b.add(plinth,'curtain',undefined,false,true,true);
  }
  const galleryHeight=Math.max(3.1,t.h+ground-level-1.24);
  const course=new Acc(), trim=new Acc(), proxy=new Acc();
  const rim=(n:number,depth:number,y:number,render=true)=>{
    const theta=n*Math.PI*2/ring+(round?0:Math.PI*.25);
    const x=Math.cos(theta),z=Math.sin(theta);
    const scale=round?1:Math.max(Math.abs(x),Math.abs(z));
    const swell=.04*Math.cos(5*theta+y)*Math.min(1,Math.abs(y));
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
  withStream(t.seed,()=>{
    for(let i=0;i<ring;i++){
      const segment=(a:Acc,mat:'rubble'|'limestone'|'brick',y0:number,y1:number,out:number,inside:number)=>{
        const row=(y:number,render:boolean)=>[rim(i,out,y,render),rim(i+1,out,y,render),rim(i+1,inside,y,render),rim(i,inside,y,render)];
        // The walk clearance and the openings use their surveyed proxy.
        if(a===course && b.mode!=='render')proxy.hexa(mat,[...row(y0,false),...row(y1,false)],true,true);
        if(b.mode!=='collide')a.hexa(mat,[...row(y0,true),...row(y1,true)],true,true);
      };
      const left=open[(i+ring-1)%ring],right=open[(i+1)%ring];
      // Raised sills between the stronger corner piers. Soldiers can see
      // through the bays. The two gates remain open down to the paving.
      if(!open[i]) {
        const corner=round ? i%5<2 : i%8<=1||i%8>=6;
        const tall=corner||left||right;
        const h=tall?galleryHeight-.34:1+.08*Math.sin(i*1.13);
        segment(course,'rubble',-.21,h,-.01,.49);
        segment(trim,'limestone',h-.12,h+.065,-.075,.54);
        if(tall) {
          segment(trim,'brick',1.85,2.03,-.055,.51);
          segment(trim,'limestone',-.17,.24,-.08,.56);
        }
      }
      // At Panaro the tangential walk removes several whole bays. End the
      // masonry and its collider at the jambs, leaving the walk open to sky.
      if(t.id!=='panaro' || !open[i]) {
        const crown=galleryHeight+(t.roof?0:.114*Math.sin(.73*i));
        segment(course,'rubble',galleryHeight-.47,crown,-.04,.52);
        segment(trim,'brick',crown-.12,crown+.084,-.107,.56);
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
          trim.hexa('brick',[...courseAt(j/3),...courseAt((j+1)/3)],true,true);
        }
      }
      if(!DETAIL.mid)for(let j=0;j<5;j++) {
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
