import { SITES, siteToWorld } from './sites';
import {cellaruloBeds} from './cellarulo-streets';
import fringe from './fringe.json';
import { fringeInk } from './fringe-plan';
import {cellarulo,atCellarulo,ruins,cellaruloFinds} from './cellarulo-plan';
import lowerCourts from './triggio-sites.json';
import { mainLanes, courtPlan } from './triggio';
import rows from './west-sites.json';
import { westFrontages, westPaths, type WestSite } from './west-plan';

/** The same site is used in the collision pass, worker streams, tree
 * reservations and inked plan. The offline packing test lives in tools/. */
export const westSites:WestSite[] = (rows as [WestSite['kind'],number,number,number,number,number,number][])
  .map(([kind,x,z,ry,w,d,seed])=>({kind,x,z,ry,w,d,seed}));

const campiParcel = 298651522;
type CourtRow = [WestSite['kind'],number,number,number,number,number,number,boolean,number];
for(const [kind,x,z,ry,w,d,seed,inhabited,lots] of lowerCourts as CourtRow[]) {
  // Retain the baked parcel in the packing plan. Its two generic ruins
  // are replaced by the Casa Campi landmark in all passes, including ink.
  if (seed === campiParcel) continue;
  westSites.push({kind,x,z,ry,w,d,seed,inhabited,lots});
}

// Abandoned and unroofed. Append so the existing row order stays stable.
for(const [kind,x,z,ry,w,d,seed,lots] of fringe as [WestSite['kind'],number,number,number,number,number,number,number][])
  westSites.push({kind,x,z,ry,w,d,seed,inhabited:false,fringe:true,lots:lots||undefined});

// Index the ruins and the paths through them in 16 m cells. No per-tree
// scans of the district, no extra texture to look up for the renderer.
const index=new Map<number,WestSite[]>(), tracks=new Map<number,WestSite[]>(), gaps=new Map<number,WestSite[]>();
const cell=(x:number,z:number)=>Math.floor(x/16)*4096+Math.floor(z/16);
function insert(map:typeof index,p:WestSite){
  const r=.5*Math.hypot(p.w,p.d)+4;
  for(let i=Math.floor((p.x-r)/16);i<=Math.floor((p.x+r)/16);i++)
    for(let j=Math.floor((p.z-r)/16);j<=Math.floor((p.z+r)/16);j++){
      const key=i*4096+j;
      let list=map.get(key);
      if(!list)map.set(key,list=[]);
      list.push(p);
    }
}
const workshops=ruins.map(({bounds:[a,b,c,d]}):WestSite=>{
  const [x,z]=atCellarulo((a+c)/2,(b+d)/2);
  return {x,z,ry:cellarulo.ry,w:c-a+5,d:d-b+5,kind:'trace',seed:0};
});
// Use the full court for root clearance, including the westernmost graves.
const [cx,cz]=siteToWorld(SITES.casaCampi,-6.8,-2.2);
const campi:WestSite={x:cx,z:cz,ry:SITES.casaCampi.rot,w:25,d:11.4,seed:campiParcel,kind:'trace'};
for(const p of [...westSites,...workshops,campi])insert(index,p);
for(const path of westFrontages)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z;
  // Keep a narrower passage through the silted street beds.
  // Shrubs can reclaim the other lost frontages.
  const used=westPaths.includes(path), bed=cellaruloBeds.includes(path);
  insert(used||bed?tracks:gaps,{x:x+dx/2,z:z+dz/2,w:Math.hypot(dx,dz)+2.5,d:bed?2.2:used?(mainLanes.has(path)?4.5:3.25):1.35,ry:Math.atan2(-dz,dx),kind:'trace',seed:0});
}
function inside(map:typeof index,x:number,z:number,pad:number){
  const list=map.get(cell(x,z));
  if(!list)return false;
  for(const p of list){
    const c=Math.cos(p.ry),s=Math.sin(p.ry);
    if(Math.abs((x-p.x)*c-(z-p.z)*s)<p.w/2+pad && Math.abs((x-p.x)*s+(z-p.z)*c)<p.d/2+pad)return true;
  }
  return false;
}
export function westClearance(x:number,z:number,pad=0){
  return inside(index,x,z,pad)||inside(tracks,x,z,pad)||inside(gaps,x,z,pad);
}

// Distances in the site's doorway frame. Cache the segment inverses only
// for ruins reached by the moving cover window.
function segment(x:number,z:number,X:number,Z:number,pad:number){
  const dx=X-x,dz=Z-z;
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz||1),r2:pad*pad};
}
type Edge=ReturnType<typeof segment>;
const lostWalls=new Map<WestSite,Edge[]>();
const gateWalls=ruins.flatMap((p,i)=>p.runs.map(([x,z,X,Z])=>segment(x,z,X,Z,i<2?.99:.75)));
function hits(edges:Edge[],u:number,v:number){
  for(const e of edges){
    const x=u-e.x,z=v-e.z,t=Math.max(0,Math.min(1,(x*e.dx+z*e.dz)*e.inv));
    if((x-t*e.dx)**2+(z-t*e.dz)**2<e.r2)return true;
  }
  return false;
}
const clearBeds=[[-12.8,13.6,5.9,6.2],[-8.5,16.8,2.7,2.7],[-5.6,-3.8,4,2.9],[8,13,4.7,4.8]];
function yardBlocked(u:number,v:number){
  if(Math.abs(u)<2.25 || hits(gateWalls,u,v))return true;
  for(const [x,z,w,d] of clearBeds)if(Math.abs(u-x)<w*.5+.35 && Math.abs(v-z)<d*.5+.35)return true;
  for(const [,x,,z] of cellaruloFinds)if((u-x)**2+(v-z)**2<2.25)return true;
  return false;
}

// Scrub can take root in a ruined threshold but must clear the full
// tread. Using the yard inset on both left thorn bushes in the street.
export function westUnderstory(x:number,z:number){
  if(inside(tracks,x,z,.32))return true;
  const plots=index.get(cell(x,z));
  if(!plots)return false;
  for(const p of plots){
    const c=Math.cos(p.ry),s=Math.sin(p.ry);
    const u=(x-p.x)*c-(z-p.z)*s, v=(x-p.x)*s+(z-p.z)*c;
    if(Math.abs(u)>p.w*.5 || Math.abs(v)>p.d*.5)continue;
    if(workshops.includes(p)){
      if(yardBlocked((x-cellarulo.x)*.6-(z-cellarulo.z)*.8,(x-cellarulo.x)*.8+(z-cellarulo.z)*.6))return true;
    }else if(p.fringe && !p.lots && p.kind!=='house'){
      // Low, unroofed ranges. Use the same broken wall lines as the atlas.
      let walls=lostWalls.get(p);
      if(!walls){
        walls=fringeInk(p).map(([a,b])=>segment(a[0],a[1],b[0],b[1],.8));
        lostWalls.set(p,walls);
      }
      if(hits(walls,u,v))return true;
    }else if(Math.abs(u)<p.w*.5-1.38 && Math.abs(v)<p.d*.5-1.38)return true;
  }
  return false;
}

// Existing winter scrub, now denser on the verges of the former yards.
// Index lookups happen only when the nearby six-metre cover cells change.
export function westVerge(x:number,z:number){
  if(!inside(index,x,z,4))return 0;
  return .62+.19*Math.sin(.17*x-.26*z)+.09*Math.sin(.32*x+.21*z);
}

// Darken the earth in doorways. Keep grass in the hollows, worn patches
// beside collapsed walls, and a broken tread only along informal tracks.
export function westWear(data:Uint8Array,T:{x0:number;z0:number;w:number}){
  // Keep verge tufts out of the paved ring and the four approaches.
  // Leave weeds on the silt in the middle of the arena.
  const arena=SITES.amphitheatrum, ca=Math.cos(arena.rot), sa=Math.sin(arena.rot);
  for(let i=-54;i<=54;i++)for(let j=-54;j<=54;j++){
    const u=(i+.5)*ca-(j+.5)*sa, v=(i+.5)*sa+(j+.5)*ca;
    if ((u/23.6)**2+(v/13.6)**2<1 || (u/54)**2+(v/44)**2>1) continue;
    const index=((arena.z+j-T.z0)*T.w+arena.x+i-T.x0)*4;
    data[index+2]=0;
  }
  for(const p of [...westSites,...workshops,campi]){
    const c=Math.cos(p.ry),s=Math.sin(p.ry);
    const plots=p.lots?courtPlan(p.w,p.d,p.lots,p.seed,!!p.inhabited):undefined;
    const r=Math.ceil(Math.hypot(p.w,p.d)*.5)+1;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const x=Math.floor(p.x)+i,z=Math.floor(p.z)+j;
      const u=(x+.5-p.x)*c-(z+.5-p.z)*s,v=(x+.5-p.x)*s+(z+.5-p.z)*c;
      const edge=Math.min(p.w*.5-Math.abs(u),p.d*.5-Math.abs(v));
      if(edge<0)continue;
      const o=((z-T.z0)*T.w+x-T.x0)*4;
      if(p===campi){
        // Trodden soil between the street, the lamp and the burial court.
        if (v<=0 && (Math.abs(u-.06)<1.17 || Math.abs(u-6.32)<1.4) || Math.abs(v)<1.12 && u>-9 && u<10)
          data[o+2]=0;
        continue;
      }
      const bare=1-Math.min(1,Math.abs(edge-1.25)/1.5);
      const plot=plots && (plots.find(q=>u<q.x+q.width)??plots[plots.length-1]);
      const tread=u-(plot?.door??0);
      const steps=Math.max(0,1-Math.abs(tread+.45*Math.sin(v))/2.1)*Math.max(0,Math.min(1,v*.44+.5));
      const wear=(plot?.robbed?.18:plot?.breached?.48:1)*Math.max(bare,steps)*(.77+.22*Math.sin(x*.93+z*.38));
      data[o+2]=Math.min(data[o+2],Math.round(193-150*wear));
      if(p.kind!=='trace' && p.kind!=='range' && p.kind!=='villa' && !plot?.breached)data[o+1]=Math.max(data[o+1],Math.round((plot && !plot.home ? 65 : 166)*steps));
    }
  }
  for(const path of [...westPaths,...cellaruloBeds])for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,L=Math.hypot(dx,dz);
    // The through routes get a broader wheel-worn bed. Keep the
    // light, discontinuous tread in gardens and between the buildings.
    const main=mainLanes.has(path), bed=cellaruloBeds.includes(path), span=main||bed?2:1;
    for(let t=0;t<L;t+=.4){
      const drift=(bed?.15:.32)*Math.sin(t*.53+x)*Math.sin(Math.PI*t/L);
      const px=x+(t*dx-drift*dz)/L,pz=z+(t*dz+drift*dx)/L;
      for(let j=Math.floor(pz)-span;j<=Math.floor(pz)+span;j++)for(let k=Math.floor(px)-span;k<=Math.floor(px)+span;k++){
        const o=((j-T.z0)*T.w+k-T.x0)*4, dist=Math.hypot(k+.5-px,j+.5-pz);
        // Islands of the former road surface under the grass.
        const wear=bed ? Math.max(0,Math.min(1,2.27-dist))*Math.max(.08,.56+.29*Math.sin(t*.18+x)+.16*Math.cos(t*.56+z))
          : main ? Math.max(0,Math.min(1,2.03-dist))*(.91+.085*Math.sin(.25*t+x))
          : Math.max(0,Math.min(1,1.32-dist))*(.76+.22*Math.sin(.34*t+x));
        if(wear===0)continue;
        // The green channel exposes cobbles. Keep a mud tread between
        // patches of surviving pavement, especially on minor paths.
        const paving=(bed?131:main?142:72)+38*Math.sin(.21*px+.15*pz)+23*Math.cos(.53*px-.42*pz);
        data[o+1]=Math.max(data[o+1],Math.round(paving*wear));
        data[o+2]=Math.min(data[o+2],Math.round(193*(1-wear)));
      }
    }
  }
}
