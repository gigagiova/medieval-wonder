import { Vector2 } from 'three';
import { forumAxis, PETRUS, PACCA_COURT, SITES, siteToWorld, type Frame2 } from './sites';
import { distPolyline, inPoly, type P2 } from './geo';
import { STREET, HOUSE, OUTSIDE, RESERVED, type Layout } from './layout';

const point = (site:Frame2) => (x:number,z:number) => siteToWorld(site,x,z);
const P=point(PETRUS), C=point(PACCA_COURT), A=point(SITES.arcusSacramenti);
export const nave = [P(-12,5.4),P(-12,-5.4),P(10,-5.4),P(10,5.4)];
export const apse = Array.from({length:17},(_,i)=>P(10+3.5*Math.sin(i*Math.PI/16),-3.5*Math.cos(i*Math.PI/16)));
export const court = [C(-7,-5),C(7,-5),C(7,5),C(-7,5)];
// Use the surviving passage, then turn north between the reused ranges.
// The bounds describe the district, including occupied margins.
export const forumBounds:P2[]=[A(-2.2,-2.22),A(2.2,-2.22),[-58,-79],[-49,-96],[-34,-124],
  [-28,-145],[-26,-165],[-53,-174],[-63,-149],[-72,-120],[-85,-119],[-87,-109],[-96,-99],[-98,-85],[-94,-75],[-85,-69]];
export {forumAxis};
// Follow the existing lane between the two rows north of the forecourt.
// The gate is offset to clear the surviving corner of the western house.
export const funeraryPath:P2[]=[P(-12,0),P(-16,0),P(-16,-6),[-160,-161],[-160.5,-178],[-161,-185],C(5.3,8),C(5.3,5)];
const vec=([x,z]:P2)=>new Vector2(x,z);
const ring=(pts:Vector2[]):P2[]=>pts.map(p=>[p.x,p.y]);

// Retain the backs of affected houses. Clip only the side against the
// new masonry. The other vertices still follow the registered parcels.
function trim(pts:Vector2[],site:Frame2,axis:'x'|'z',limit:number) {
  const c=Math.cos(site.rot),s=Math.sin(site.rot);
  const d=(p:Vector2)=>Math.sign(limit)*((axis==='x' ?
    (p.x-site.x)*c-(p.y-site.z)*s : (p.x-site.x)*s+(p.y-site.z)*c)-limit);
  return pts.flatMap((p,i)=>{
    const q=pts[(i+1)%pts.length],a=d(p),b=d(q);
    const out=a>=0?[p]:[];
    if(a*b<0) out.push(p.clone().lerp(q,a/(a-b)));
    return out;
  });
}

export function fitForum(lay:Layout) {
  const {r}=lay;
  const open=(k:number)=>{
    if(r.grid[k]===OUTSIDE || r.grid[k]===RESERVED) return;
    r.grid[k]=STREET; r.parcel[k]=0; r.trod[k]=255;
  };
  // Run after procedural infill to preserve unrelated seeds and journal IDs.
  const church=lay.lots.find(l=>l.explore?.id==='sanctusPetrusForum')!;
  const limits=new Map<number,[Frame2,'x'|'z',number]>([
    [345,[PETRUS,'z',-6.6]], [389,[PETRUS,'z',6.65]],
    [232,[PACCA_COURT,'z',-6.1]], [10008,[PACCA_COURT,'x',-8.7]],
  ]);
  lay.lots=lay.lots.filter(l=>{
    const cut=limits.get(l.id);
    if(l!==church && !cut && l.id!==430)return true;
    r.fill(ring(l.c),open);
    if(l.id===430)return false; // house across the old Forum passage
    if(cut) {
      l.c=trim(l.c,...cut);
      delete l.front;
    }
    return true;
  });
  church.c=nave.map(vec);
  const [a,b,,d]=church.c;
  church.front={a,b,out:a.clone().sub(d).normalize()};
  church.h=7.1;
  // Reuse the small lane house at the turn towards the Pacca burials.
  // Rotate the vertex order to put its door on the lane. Keep all four corners.
  const dormitory=lay.lots.find(l=>l.id===20499);
  if(dormitory && !dormitory.explore) {
    const [back,west,south,east]=dormitory.c;
    dormitory.c=[west,south,east,back];
    dormitory.front={a:west,b:south,out:west.clone().sub(back).normalize()};
    dormitory.explore={id:'dormitoriumPetri',kind:'dormitorium'};
  }
  // The conjectural transverse shop rows would close the Roman approach.
  lay.plots=lay.plots.filter(p=>{
    // Replace the two conjectural house ranges with the bath remains.
    if(p.seed===820000106 || p.seed===820000169)return false;
    // Keep the rest of the orchard and neighbouring gardens. Do not
    // generate sheds, trees or planting beds in the standing chambers.
    if(p.free && p.kind!=='verge' && p.cx>-135 && p.cx<-22 && p.cz>-182 && p.cz<-36){
      for(let i=0;i<p.free.length;i+=3){
        const dx=p.free[i]+79,dz=p.free[i+1]+82;
        const u=dx*.316-dz*.948,v=dx*.948+dz*.316;
        if((u>-17 && u<8 && v>-19 && v<4) || (u>10 && u<39 && v>-17 && v<5) ||
           (u>-17 && u<88 && v>1 && v<Math.min(24,16+Math.max(0,46-u)*.49)))
          p.free[i+2]=0;
      }
    }
    if(p.seed===820000041 || p.seed===820000086) {r.fill(p.pts,open);return false;}
    return !(p.kind==='verge' && p.cx>-85 && p.cx<-25 && p.cz<-60 && p.cz>-157 &&
      distPolyline(p.cx,p.cz,forumAxis)<(p.free?.[2]??0)+4);
  });
  r.fill([P(-19,5.4),P(-19,-5.4),nave[1],nave[0]],open);
  r.fill(court,open);
  // Replace obsolete local lane centres through the new nave or stair.
  lay.streets=lay.streets.filter(s=>s.reference!==undefined || !s.pts.some(p=>
    p.x<-120 && p.x>-182 && p.y<-120 && p.y>-205 &&
    (inPoly(p.x,p.y,nave)||inPoly(p.x,p.y,court))));
  for(const [pts,w] of [[forumAxis,5.4],[funeraryPath,2.1]] as const) {
    lay.streets.push({kind:'lane',main:false,w,pts:pts.map(vec)});
    for(let j=1;j<pts.length;j++) {
      const [x,z]=pts[j-1],[u,v]=pts[j],k=w*.5/Math.hypot(u-x,v-z);
      const dx=(v-z)*k,dz=(x-u)*k;
      r.fill([[x+dx,z+dz],[x-dx,z-dz],[u-dx,v-dz],[u+dx,v+dz]],open);
    }
  }
  // Restamp the real building outlines, including the semicircular apse.
  for(const l of lay.lots) {
    if(l.c[0].x < -225 || l.c[0].x > -20 || l.c[0].y < -236 || l.c[0].y > -45)continue;
    const stamp=(k:number)=>{r.grid[k]=HOUSE;r.parcel[k]=l.parcel;r.trod[k]=0;};
    r.fill(ring(l.c),stamp);
    if(l===church)r.fill(apse,stamp);
  }
  r.fill([C(-6,-4.85),C(4.7,-4.85),C(4.7,-2),C(-6,-2)],k=>{r.grid[k]=RESERVED;});
}
