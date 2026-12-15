import { wornEdge } from './worn-stone';
// The downhill storey below the garden and study at old San Modesto.
// Dimensions and suggested history of reuse are discussed in MODESTUS.md.
import { BoxGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { brickBay } from '../arch/brick-bay';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { DETAIL, rng, type Builder } from '../builder';
import { column, arcadeGeo } from '../shapes';
import { bracketLantern, lucerna } from '../lights';
import { modestoFrame } from './sites';
import { jar } from '../arch/workshop';

const yaw=modestoFrame.rot, c=Math.cos(yaw), s=-Math.sin(yaw);
const F=Frame.facade(0,0,c,s,-s,c);
const floor=-4.86, spring=2.27, span=3.54;
const head=7.18, end=12.47, left=-1.16, right=.54;
const front=21.64, arcade=18.19;
const p=(u:number,v:number,h:number)=>F.p(u,h,v);

function terrace(b:Builder) {
  // The ground cut already follows this entire parcel. Keep its outer seam
  // exact. Split only the walking surface, leaving a real opening for the stair.
  const shell=new Acc();
  function deck(u:number,v:number,U:number,V:number,h:number) {
    shell.quad('slab',p(u,v,h),p(u,V,h),p(U,V,h),p(U,v,h));
  }
  deck(-5,-4,17,head,0);
  deck(-5,head,left,end,0);
  deck(right,head,17,end,0);
  deck(-5,end,17,22,0);
  // The lane reaches the lower arcade. Carry its earth into the bays,
  // cutting the stone short in uneven sections at the sheltered threshold.
  const lip=(x:number)=>p(x,front-.21+.24*wornEdge(x),floor);
  for(let x=-5;x<17;x+=.5) {
    const a=lip(x), b=lip(x+.5);
    shell.quad('slab',p(x,end,floor),a,b,p(x+.5,end,floor));
    shell.quad('ground',a,p(x,22,floor),p(x+.5,22,floor),b);
  }
  // Uphill fill and its exposed cut faces. Lower room begins at the last
  // tread under the cloister. Build the retaining walls to the soil below.
  const side=(u:number,v:number,U:number,V:number,y:number,top:number)=>{
    shell.quad('rubble',p(u,v,y),p(u,v,top),p(U,V,top),p(U,V,y));
  };
  side(-5,-4,17,-4,-5,.04);
  side(17,-4,17,end,-6,0);
  side(-5,end,-5,-4,-6,0);
  side(left,end,-5,end,floor,0);
  side(17,end,right,end,floor,0);
  side(left,head,left,end,floor,0);
  side(right,end,right,head,floor,0);

  // Downhill plinth: solid to below the lowest point, no sealed box
  // occupying the bath hall. The west end of the arcade meets the lane.
  side(-5,22,-5,end,-6.6,floor);
  side(17,end,17,22,-6.6,floor);
  side(17,22,-5,22,-6.6,floor);
  shell.flush(b,true,true);
  // The west lane falls below the cloister. Turn the outer threshold
  // into a landing with steps down to the surveyed lane.
  const step=(u:number,length:number,top:number)=>{
    const t=p(u,6.2,0);
    b.box('limestone',length,top+2.1,2.02,t.x,-2.1,t.z,yaw);
  };
  step(-5.85,1.7,0);
  for(let i=1;i<=8;i++)step(-6.7-(i-.5)*.36,.36,-i*.176);
}

function stairs(b:Builder,a:Acc) {
  const flight=new Acc(), n=27, run=.29;
  // Closed tread/riser strip. Dip each nose at the centre, where feet
  // have rubbed it hollow. Sides finish inside the masonry cheeks.
  const tread=(i:number,k:number,front:boolean)=>{
    const wear=Math.sin(Math.PI*k/4)**2;
    const z=head+run*i;
    return p(left-.04+(right-left+.08)*k/4,z+(i ? .021*wear : 0),floor*(front?i:i+1)/n-(front && i && i<n ? .017*wear : 0));
  };
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){
    const L=tread(i,j,true), R=tread(i,j+1,true), A=tread(i,j,false), B=tread(i,j+1,false);
    flight.quad('limestone',L,A,B,R);
    // The last rise meets the continuous bath floor. A tread here
    // would put a second surface exactly on top of the paving.
    if(i===n-1) continue;
    flight.quad('limestone',A,tread(i+1,j,true),tread(i+1,j+1,true),B);
    // Return the toe of the stair to the floor where it emerges past
    // the cheeks. The upper treads disappear into the retaining wall.
    if(i>=22 && !j)for(const k of [0,4]){
      const a=tread(i,k,false), d=tread(i+1,k,true);
      flight.quad('brick',a,d,d.clone().setY(floor),a.clone().setY(floor),p(-.31,14.5,floor));
    }
  }
  flight.flush(b,true,true);
  for(const u of [left-.166,right+.166]){
    const mid=p(u,(head+end)/2,0);
    const mode=b.mode;
    if(mode!=='render'){
      b.mode='collide';
      b.box('rubble',.39,.79,end-head+.23,mid.x,-.13,mid.z,yaw);
      b.mode=mode;
    }
    if(mode!=='collide'){
      // Share the exact lower edge with the stair cut. A displaced box
      // exposed slivers of its bottom face along the straight retaining cut.
      const rail=new Acc(),dir=u<left?-1:1, foot=dir<0?left:right;
      const section=(i:number)=>{
        const z=head-.1+(end-head+.205)*i/12;
        const wear=.028*Math.cos(z*3.4+u);
        const tip=.635+.023*Math.cos(z*2-u);
        return [p(foot,z,0),p(foot+wear-.036*dir,z,tip),p(foot+wear+.346*dir,z,tip),p(foot+.346*dir,z,-.04)];
      };
      let prev=section(0);
      rail.quad('rubble',prev[0],prev[1],prev[2],prev[3],p(u,head+.31,.23));
      for(let i=1;i<=12;i++){
        const next=section(i);
        for(let j=1;j<4;j++)rail.quad('rubble',prev[j-1],prev[j],next[j],next[j-1],prev[0].clone().lerp(next[3],.5).addScaledVector(F.y,.31));
        prev=next;
      }
      rail.flush(b,false,true);
    }
    const cheek=p(u,13.34,0);
    b.box('brick',.4,4.56,1.94,cheek.x,floor-.05,cheek.z,yaw);
  }
  // Keep the tested clearance under the flight head. A single swept
  // intrados joins the coping to the chamber vault on the visible side.
  if(b.mode!=='render'){
    const mode=b.mode;
    b.mode='collide';
    const ret=p((left+right)/2,end,0);
    b.box('rubble',2.39,.79,.39,ret.x,-.13,ret.z,yaw);
    const opening=new Acc();
    opening.quad('rubble',p(left,end,-1.03),p(left,end,0),p(right,end,0),p(right,end,-1.03));
    opening.flush(b,true,true);
    b.mode=mode;
  }
  if(b.mode==='collide')return;
  stairArch(b);
  for(const u of [left-.166,right+.166]){
    for(let j=0;j<7;j++) box(a,j===2?'marble':'limestone',F,u,.67+.018*Math.cos(j),head+.28+j*.77,.219,.089,.403,.007);
    const lamp=p(u,head+.26,.754);
    lucerna(b,lamp.x,lamp.y,lamp.z,yaw);
  }
  const joints=[-1.49,-1.032,-.681,-.108,.439,.868];
  for(let i=1;i<joints.length;i++){
    const u=(joints[i]+joints[i-1])/2;
    box(a,'limestone',F,u,.665+.023*Math.cos(i*2.18),end,.5*(joints[i]-joints[i-1])+.021,.105,.245,.014);
  }
  const light=p(right+.06,11.62,-1.32);
  bracketLantern(b,light.x,light.y,light.z,yaw-Math.PI/2);
}

// Worn segmental arch. Each course ends on the next, so the exposed
// soffit cannot show the underside of a separate projecting parapet.
function stairArch(b:Builder) {
  const acc=new Acc(), centre=(left+right)*.5;

  const section=(t:number)=>{
    const x=centre+1.16*t;
    const sag=.016*Math.cos(11*t)-.024*Math.sin(4*t+.3);
    const arch=-.547-.56*t*t+sag;
    const front=end-.205+.031*Math.cos(4*t+.7);
    const course=-.12-.17*t*t+.057*Math.sin(6*t);
    return [p(x,end+.207,.654),p(x,front,.654),p(x,front+.037,course),
      p(x,front-.025,arch+.295),p(x,front-.04,arch+.046),
      p(x,front+.009,arch),p(x,end+.055,arch-.054),p(x,end+.332,-1.11+sag),p(x,end+.336,-.83)];
  };

  let prev=section(-1);
  for(let i=1;i<=13;i++){
    const next=section(2*i/13-1);
    for(let j=1;j<next.length;j++){
      // Follow the sweep explicitly. A single interior reference flips
      // the faces where the bed steps out above the shallow crown.
      acc.quad(j<3?'rubble':'brick',prev[j-1],next[j-1],next[j],prev[j]);
    }
    prev=next;
  }
  acc.flush(b,false,true);
}

// Continuous arcade surface. The old extruded rectangle left a ruler
// line where the refounded study stood above the baths. Sweep around
// the openings and let the brick die into a stepped bed of lime rubble.
function bathFront(a:Acc, mid:number, width:number) {
  const half=span/2, r=width*.5, rise=floor+spring;
  const bow=(x:number,h:number)=>.052*Math.sin(1.57*x+.5*h)+.026*Math.sin(3.26*x-1.1*h);
  const coat=(x:number,h:number)=>.39+bow(x,h)+.085*Math.max(0,1-(h-floor)*.6);
  const left=mid-half,right=mid+half;
  const stops=[left,mid-r];
  const n=DETAIL.mid?12:22;
  for(let i=1;i<n;i++)stops.push(mid-r*Math.cos(i*Math.PI/n));
  stops.push(mid+r,right);
  const surface=(u:number,y:number,d:number)=>p(u,front+d,y);
  const bed=(x:number)=>-.534+.194*Math.sin(1.9*x)+.088*Math.cos(4*x)+.047*Math.cos(7.4*x);
  const strip=(u:number,h:number)=>{
    const line=bed(u), A=coat(u,h), B=coat(u,line);
    // The rolled front lip follows the irregular intrados. The rear
    // edge tucks under the barrel. No second wall behind the facing.
    return [surface(u,.055,-.35),surface(u,h+.24,-.33),surface(u,h,-.328),surface(u,h,A-.089),
      surface(u,h+.024,A),surface(u,h+.257,coat(u,h+.257)),
      surface(u,line,B),surface(u,line+.093,B+.046),surface(u,.17,.242)];
  };
  function band(u:number,U:number,y:number,Y:number,jamb:boolean){
    const s=strip(u,y), t=strip(U,Y);
    for(let j=1;j<s.length;j++){
      const m=j>=7?'rubble':'brick';
      a.quad(m,s[j-1],t[j-1],t[j],s[j]);
    }
    if(!jamb)return;
    const base=floor-.17;
    const levels=[base,base+(rise-base)*.24,base+(rise-base)*.51,base+(rise-base)*.79,rise];
    const dir=u<mid?-1:1;
    const edge=(x:number,k:number,inner:boolean)=>{
      const h=levels[k];
      const nick=k>0&&k<4;
      const xx=x+(nick&&Math.abs(x-mid)<half-.1?.024*Math.sin(k*2.27+mid):0);
      return surface(xx,h+(nick?.034*Math.cos(x*3+k):0),inner?-.328:coat(x,h)-.089);
    };
    for(let k=1;k<levels.length;k++){
      const row=(i:number,back:boolean)=>[edge(u,i,back),edge(U,i,back)];
      const [l,q]=row(k-1,false),[L,Q]=row(k,false);
      const [b,c]=row(k-1,true),[B,C]=row(k,true);
      const behind=p((u+U)*.5,front,base+.44);
      a.quad('brick',b,c,C,B,behind);
      a.quad('brick',l,q,Q,L,behind);
      if(dir<0)a.quad('brick',q,c,C,Q,behind);
      else a.quad('brick',b,l,L,B,behind);
    }

  }
  function head(x:number) {
    const t=Math.min(1,Math.abs(x-mid)/r);
    return rise+Math.sqrt(1-t*t)*r*(.964+.027*Math.cos(mid+3*x));
  }
  for(let j=1;j<stops.length;j++){
    const x=stops[j-1], X=stops[j];
    band(x,X,head(x),head(X),j===1||j===stops.length-1);
  }
}

function galleries(b:Builder,a:Acc) {
  // Two barrel intrados meet over the shafts. Continuous curved strips
  // share every spring and ridge vertex, even where the crowns have sunk.
  const vault=new Acc();
  const bays=[end-.015,arcade,21.7], drop=[.53,.55,.76];
  for(let i=0;i<2;i++){
    const profile=(j:number,k:number)=>{
      const t=k/16, u=-4.92+j*.84;
      const dip=.04*Math.sin(1.49*u+.25)*Math.sin(t*Math.PI);
      return p(u,bays[i]+(bays[i+1]-bays[i])*t,-.47-(drop[i]*(1-t)+drop[i+1]*t)*(2*t-1)**2+dip);
    };
    for(let j=0;j<26;j++)for(let k=0;k<16;k++)
      vault.quad(i?'brick':'plaster',profile(j,k),profile(j+1,k),profile(j+1,k+1),profile(j,k+1));
  }
  vault.flush(b,true,true);
  for(const u of [-4.64,16.64]){
    const w=p(u,17.13,0);
    b.box('brick',.75,-floor+.25,9.96,w.x,floor-.19,w.z,yaw);
  }
  for(let i=0;i<6;i++){
    const start=-4.62+i*span, mid=start+span*.5;
    if(i){
      const shaft=p(start,arcade,0);
      column(b,shaft.x,floor-.17,shaft.z,2.33,.235+.017*(i%3),0,i%3?'limestone':'marble');
      if(b.mode!=='collide')box(a,'marble',F,start,floor+2.13,arcade,.41,.105,.385,.012);
    }
    const opening=p(mid,front,0);
    // One doorway through to the downhill lane. Raised windows over
    // continuous sills elsewhere, as the lane falls away towards the east.
    const sill=i ? .94 : -.17, width=i?2.31:1.98;
    if(i)b.box('rubble',span+.11,1.21,.74,opening.x,floor-.2,opening.z,yaw);
    const mode=b.mode;
    if(mode!=='render'){
      b.mode='collide';
      b.geo('brick',arcadeGeo(span+.058,-floor-sill+.02,.73,1,width,spring-sill),opening.x,floor+sill,opening.z,yaw,true,0,0,true);
      b.mode=mode;
    }
    if(b.mode==='collide')continue;
    bathFront(a,mid,width);
    brickBay(b,F,mid,arcade,floor+2.1,span+.036,2.36,.59,2.88,.17,'brick');
    if(i)box(a,'limestone',F,mid,floor+1.022,front,1.276,.076,.445,.013);
  }
}

function traces(b:Builder,a:Acc) {
  // A former heated room, propped on bessales. The break runs obliquely
  // through the deck, exposing shortened supports under the edge.
  const bench=p(6.85,13.77,floor+.386);
  b.collide(new BoxGeometry(4.18,.77,2.35).rotateY(yaw).translate(bench.x,bench.y,bench.z));
  const bowl=p(14.09,15.01,floor);
  b.collide(new CylinderGeometry(1.17,.91,.92,16).translate(bowl.x,floor+.44,bowl.z));
  if(b.mode==='collide')return;
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const u=4.91+i*.57,v=12.679+j*.57;
    const rows=[1,2,2,3,3,4,4,4][i];
    const h=j<rows ? .592 : .103*(1+(i+2*j)%5);
    // One continuous brick pier per stack. The baked thin courses carry
    // the individual mortar joints on the faces of these piers.
    // Short stacks remain load-bearing at middle detail too.
    const layer=(y:number,r:number)=>[p(u-r,v-r,y),p(u+r,v-r,y),p(u+r,v+r,y),p(u-r,v+r,y)];
    a.hexa('brick',[...layer(floor-.115,.11),...layer(floor+h+.01,.104)],true);
    if(i===7||j>=rows-1)continue;
    box(a,'brick',F,u+.285,floor+.633,v+.285,.294,.047,.294,.004);
    box(a,(i+j)%5?'slab':'marble',F,u+.285,floor+.725,v+.285,.292,.065,.293,.007);
  }
  // The broad dry labrum has a shallow inner well, a drainage lip and
  // a flared pedestal. The rim has settled towards the downhill side.
  const geo=new LatheGeometry([[0,-.06],[.82,-.06],[.799,.089],[.706,.16],[.61,.19],[.52,.42],
    [.61,.506],[.93,.621],[1.18,.81],[1.215,.942],[1.186,1.002],[1.082,1.024],[1.014,.923],
    [.928,.818],[.62,.743],[.25,.71],[0,.703]].map(([r,h])=>new Vector2(r,h)),DETAIL.mid?16:36);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-.033*pos.getZ(i));
  geo.computeVertexNormals();
  b.geo('marble',geo,bowl.x,floor,bowl.z,yaw,false,0,0,true);
  const random=rng(936);
  // The covered gallery doubles as a cool store for the house.
  for(const u of [-3.89,-3.45,-2.82,15.74,15.11,14.52,13.93])
    jar(a,F,u,12.97+.19*random(),.43+.39*random(),.191+.07*random(),random,floor-.054);
  for(const [u,v,rot] of [[-1.72,21.91,yaw],[2.16,12.43,yaw],[9.63,12.43,yaw],[16.32,16.76,yaw-Math.PI/2],[-4.37,17.33,yaw+Math.PI/2]]){
    const lamp=p(u,v,floor+1.84);
    bracketLantern(b,lamp.x,lamp.y,lamp.z,rot);
  }
  for(const i of [1,3,5]){
    const lamp=p(-4.62+(i+.5)*span,21.39,floor+1.099);
    lucerna(b,lamp.x,lamp.y,lamp.z,yaw+Math.PI);
  }
}

export function modestoBaths(b:Builder){
  withStream(649885,()=>{
    const a=new Acc();
    terrace(b);
    stairs(b,a);
    galleries(b,a);
    traces(b,a);
    a.flush(b);
  });
}
