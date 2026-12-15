// Structural levels, independent of the regional bare-earth model. The road
// climbs along the passage. The landings behind it turn onto the bearing
// of the bath walls. Only the last bays run out onto the surveyed streets.
import { baseHeight, type P2 } from './geo';
import { SITES, siteToWorld } from './sites';

const gate = SITES.arcusSacramenti;
const sill = baseHeight(gate.x,gate.z);
export const bathPoint = (u:number,v:number):P2 => [-79+.316*u+.948*v,-82-.948*u+.316*v];
export const west = 4.34, east = 20;
export const courtLevel = (u:number) => 32.52 + .035*Math.min(12,Math.max(0,u-8));
// The two sides follow different traces. s is distance along the bath
// axis above the gate and negative chainage below it. Only the gate
// foundations and the three stair mouths require fixed edges.
type Station = {left:P2; right:P2; height:number|null; s:number; bank:number};
const approach = (z:number,left:number,right:number,height:number|null,bank=0):Station => ({
  left:siteToWorld(gate,left,z),right:siteToWorld(gate,right,z),height,s:-20-z,bank
});
const court = (s:number,l:number,r:number,height:number|null=courtLevel(s)):Station => ({
  left:bathPoint(s,l),right:bathPoint(s,r),height,s,bank:0
});
const stations = [
  // The road and both banks are one mesh. End the fill in the
  // undisturbed meadow, beyond the toe of the old roadway.
  approach(21,-6.1,6,null,1),approach(18.4,-7.8,6.8,27.58,1),
  approach(16,-8.6,7.2,27.91,1),approach(14,-9.1,7.65,28.32,1),
  approach(11,-10.23,7.87,29.03,1),approach(8.4,-11.72,7.24,29.74,1),
  approach(6.6,-12.09,6.93,30.25,1),approach(4.6,-11.9,6.86,30.81,1),
  approach(3,-11.68,6.81,sill-.38,1),approach(1.22,-10.4,7.61,sill-.38*1.22/3,1),
  approach(.33,-5.48,5.48,sill-.38*.33/3),
  approach(-3,-5.48,5.48,sill+.38),
  court(-12,4.34,20.31),court(-8,3.6,19.94),court(-5.4,3.89,east),
  court(-2.6,4.24,east),court(1,3.94,20.98),court(5,3.73,20.26),
  court(7.94,west,19.74),court(10.5,west,20.24),court(14,3.2,20.69),
  court(17.6,4.64,19.87),court(20,4.98,19.84),court(24,3.8,20.63),
  court(27.4,3.56,21.24),court(31,4.12,20.72),court(35,3.19,20.09),
  court(37,3.36,19.8),court(42,west,18.57,32.82),
  court(45.3,west,19.46,32.77),court(48,3.78,20.45,32.79),court(51,3.31,19.98,null)
];
const mix = (a:number,b:number,t:number)=>a+(b-a)*t;
export const acrossGate=(x:number,z:number)=>(x-gate.x)*Math.cos(gate.rot)-(z-gate.z)*Math.sin(gate.rot);
export function deckPoint(a:Station,b:Station,t:number,v:number) {
  const x=mix(mix(a.left[0],a.right[0],v),mix(b.left[0],b.right[0],v),t);
  const z=mix(mix(a.left[1],a.right[1],v),mix(b.left[1],b.right[1],v),t);
  const grade=mix(a.height??baseHeight(x,z),b.height??baseHeight(x,z),t);
  // Depressed wheel tracks and settlement die away at the threshold.
  const s=mix(a.s,b.s,t);
  const fade=Math.min(1,Math.max(0,Math.abs(s+20)-3)/3,(s+41)/3,(51-s)/3);
  const wear=fade*(.046*Math.sin(x*1.16+.23*z)+.037*Math.cos(z*1.27-x*.55)
    -.036*Math.sin(v*12+.7*Math.sin(s))**4);
  let y=grade+wear;
  if(a.bank){
    const d=acrossGate(x,z);
    const edge=mix(acrossGate(...(d<0?a.left:a.right)),acrossGate(...(d<0?b.left:b.right)),t);
    const width=s>=-23?3.18:2.72+.24*Math.sin(s*.61)+.11*Math.cos(s*1.22);
    const f=Math.min(1,Math.max(0,(Math.abs(d)-width)/(Math.abs(edge)-width)));
    const slope=f*f*(3-2*f);
    const settle=(.17*Math.sin(x*1.64+z*.91)+.11*Math.cos(z*2.3))*4*f*(1-f);
    y=mix(y,mix(y,baseHeight(x,z),slope)+settle,mix(a.bank,b.bank,t));
  }
  return {x,y,z};
}
export const panels = stations.slice(1).map((b,i)=>{
  const a=stations[i],pts=[a.left,a.right,b.right,b.left];
  return {a,b,pts};
});
// A stair cut through the bank between the eastern ruins.
export const eastStair=-4;
export const forumCuts = [...panels.map(({pts})=>({pts})),{pts:[
  bathPoint(eastStair-1.28,east),bathPoint(eastStair+1.28,east),
  bathPoint(eastStair+1.28,east+5.8),bathPoint(eastStair-1.28,east+5.8)
]}];

// Use the same floor for arrivals, props and camera height. Between two
// cross sections, solve for the line joining the two kerbs at fraction t.
export function streetHeight(x:number,z:number) {
  if(x<-100 || x>-38 || z<-135 || z>-36)return baseHeight(x,z);
  for(const {a,b,pts} of panels){
    let inside=true;
    for(let j=0;j<4;j++){
      const p=pts[j],q=pts[(j+1)%4];
      if((q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0])>1e-7){inside=false;break;}
    }
    if(!inside)continue;
    let lo=0,hi=1;
    for(let i=0;i<16;i++){
      const t=(lo+hi)/2, lx=mix(a.left[0],b.left[0],t),lz=mix(a.left[1],b.left[1],t);
      if((mix(a.right[0],b.right[0],t)-lx)*(z-lz) < (mix(a.right[1],b.right[1],t)-lz)*(x-lx))lo=t;
      else hi=t;
    }
    const t=(lo+hi)/2;
    const lx=mix(a.left[0],b.left[0],t),rx=mix(a.right[0],b.right[0],t);
    return deckPoint(a,b,t,(x-lx)/(rx-lx)).y;
  }
  return baseHeight(x,z);
}
