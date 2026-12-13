import { stoneFace } from '../arch/stone-face';
import { Vector3 } from 'three';
import { Acc, Frame, box, masonry, planks, withStream } from '../arch/kit';
import type { Builder } from '../builder';

// A battered outer shell with chamfered returns. Keep the existing guard
// room and its clearance. Only the exposed skin, door cheeks and intrados
// are drawn. See docs/benevento/MASONRY.md for the limits of the evidence.
export function catenaFacing(b:Builder, width:number, depth:number, thickness:number, ceiling:number, top:number) {
  withStream(6401,()=>skin(b,width,depth,thickness,ceiling,top));
}

function skin(b:Builder,width:number,depth:number,thickness:number,ceiling:number,top:number){
  const a=new Acc(), X=width/2, Z=depth/2;
  const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
  const levels=[-.54,.18,.66,1.24,1.48,1.9,2.26,2.88,3.65,ceiling,
    5.14,6.12,6.32,7.18,8.35,9.42,10.15,10.39,11.43,12.25,13.1,13.42,14,top];
  const throat=(y:number,s:number)=>s*(.665+.035*Math.sin(4.1*y+.64*s)-.032*Math.max(0,y-1.3));
  // The long and short tails of the recut limestone alternate around a
  // splayed corner. Connect the two adjacent sweeps on the same arris.
  function wall(side:number,inside:boolean) {
    const inset=inside?thickness:0, x=X-inset, z=Z-inset;
    const half=side%2?x:z, span=side%2?z:x;
    const axis=(u:number,d:number)=>[
      [-d,u],[u,d],[d,-u],[-u,-d]
    ][side];
    const row=(i:number)=>{
      const y=levels[i], phase=side*3.29+y;
      const swell=inside?0:.16*Math.max(0,1-y/1.56)-.16*Math.max(0,y-ceiling)/(top-ceiling);
      const d=span+swell, l=half+swell;
      const bevel=inside?.08:.209+.059*Math.sin(i*1.65)+.028*Math.sin(i*3.71);
      const end=l-bevel;
      const tail=(k:number)=>inside?.25:.608+.147*Math.sin(2.69*i+k*2.15)+.133*Math.cos(1.42*i-k);
      const pts=[-end,-end+tail(side),-1.52,-.96,-.66,.66,.96,1.52,end-tail(side+1),end];
      const result:Vector3[]=[];
      for(let j=0;j<pts.length;j++){
        const u=pts[j], count=j===2||j===8?(side%2?4:2):1;
        for(let k=1;k<=count;k++){
          const t=j?pts[j-1]+(u-pts[j-1])*k/count:u;
          const joint=j===0||j===pts.length-1&&k===count;
          const doorway=!side && Math.abs(t)<.7 && y<=1.9;
          const bow=joint||doorway?0:.049*Math.sin(.93*t+phase)+.025*Math.cos(2.74*t-y);
          const [px,pz]=axis(doorway?throat(y,Math.sign(t)):t,d+bow);
          const settle=doorway||i===levels.length-1?0:.039*Math.cos(px*.88+pz*.57+y*.37)+.019*Math.sin(pz*2.48-px+y*.77);
          result.push(v(px,y+settle,pz));
        }
      }
      return result;
    };
    const rows=levels.slice(0,inside?levels.indexOf(ceiling)+1:undefined).map((_,i)=>row(i));
    for(let i=1;i<rows.length;i++){
      const lo=rows[i-1], hi=rows[i];
      for(let j=1;j<hi.length;j++){
        if(!side && levels[i]<=1.9 && Math.abs(hi[j].z)<.72 && Math.abs(hi[j-1].z)<.72)continue;
        const belt=[6.32,10.39,13.42].includes(levels[i]);
        const surround=!side && levels[i]<=2.26 &&
          Math.max(Math.abs(lo[j-1].z),Math.abs(lo[j].z))<1.15;
        const mat=surround?'block':inside?'rubble':belt?'brick':'curtain';
        // Deep, staggered lookouts on the upper storeys. Replace the
        // whole host panel, including its back, at every opening.
        const n=side%2?4:2, center=n+4;
        const high=levels[i]===12.25, low=levels[i]===6.12;
        if(!inside && ((high && j===center) ||
            (low && (side%2?Math.abs(j-center)===4:j===center)))){
          const [ox,oz]=axis(0,1);
          opening(a,[lo[j-1],lo[j],hi[j],hi[j-1]],v(ox,0,oz),high || side===0);
          continue;
        }
        // Set real headers into each return, and alternate longer and
        // shorter limestone tails at the corners. No painted edge strip.
        const end=j===1 || j===hi.length-1;
        if(!inside && end)continue; // swept together across both walls below
        const turn=(j===2 || j===hi.length-2) && (i+side)%3===0;
        if(!inside && !surround && (levels[i]<=1.48 || (!belt && turn))){
          const [ox,oz]=axis(0,1);
          stoneFace(a,lo[j-1],lo[j],hi[j],hi[j-1],v(ox,0,oz),i*31+side*87+j,.91);
          continue;
        }
        const [cx,cz]=axis(0,inside?span+1:span-1);
        a.quad(mat,lo[j-1],lo[j],hi[j],hi[j-1],v(cx,levels[i],cz));
      }
    }
    return rows;
  }
  for(const inside of [false,true]){
    const walls=[0,1,2,3].map(s=>wall(s,inside));
    walls.forEach((r,j)=>{
      const next=walls[(j+1)%4];
      if(!inside){
        const crown=r.at(-1)!;
        const center=v(0,top,0),below=v(0,top-1,0);
        for(let k=1;k<crown.length;k++)a.tri('rubble',crown[k-1],crown[k],center,below);
        a.tri('rubble',crown.at(-1)!,next.at(-1)![0],center,below);
      }
      for(let i=1;i<r.length;i++){
        const p=r[i].at(-1)!;
        const toward=inside?v(2*p.x,p.y,2*p.z):v(0,p.y,0);
        if(inside)a.quad('rubble',r[i-1].at(-1)!,next[i-1][0],next[i][0],p,toward);
        else {
          // One recut stone turns the whole corner. Recess the mortar
          // only at bed joints and ease over the exposed nose.
          const bed=(k:number)=>[r[k].at(-2)!,r[k].at(-1)!,next[k][0],next[k][1]];
          const low=bed(i-1), high=bed(i);
          const belt=[6.32,10.39,13.42].includes(levels[i]);
          const mat=belt?'brick':(i+3*j)%7===3?'limestone':'block';
          const ring=(t:number,raise:number)=>{
            const at=(k:number)=>low[k].clone().lerp(high[k],t);
            const c=at(1), d=at(2);
            const along=c.clone().sub(at(0)).setY(0).normalize();
            const out=d.clone().sub(at(3)).setY(0).normalize();
            const chip=.048+.025*Math.cos(3*i+4*j+5*t);
            const heel=at(0), toe=at(3);
            return [heel,heel.clone().lerp(c,.12).addScaledVector(out,raise),
              c.clone().addScaledVector(out,raise).addScaledVector(along,-chip),
              c.clone().lerp(d,.5).addScaledVector(out,raise*.86).addScaledVector(along,raise*.86),
              d.clone().addScaledVector(along,raise).addScaledVector(out,-chip),
              toe.clone().lerp(d,.14).addScaledVector(along,raise*.94),toe];
          };
          let prev=low;
          const relief=.066+.024*Math.cos(i*2+j);
          for(const [t,h] of [[.094,relief],[.87,relief*1.08],[1,0]]){
            const line=t===1?high:ring(t,h);
            // Match two three-edge beds to the six-edge rounded face.
            const pick=(row:Vector3[],k:number)=>row[row.length===4?Math.floor(k/2):k];
            for(let k=1;k<7;k++)a.quad(mat,pick(prev,k-1),pick(prev,k),pick(line,k),pick(line,k-1),toward);
            prev=line;
          }
        }
      }
    });
  }
  // Recessed jambs bend back to the retained 1.20 m passage.
  const jamb=(y:number,s:number)=>{
    const foot=.16*Math.max(0,1-y/1.56);
    return [v(-X-foot,y,throat(y,s)),v(-X+.1,y,.60*s),v(-X+thickness-.12,y,.60*s),v(-X+thickness,y,throat(y,s))];
  };
  for(const sign of [-1,1]){
    let prev=jamb(levels[0],sign);
    for(const y of levels.slice(1,levels.indexOf(1.9)+1)){
      const next=jamb(y,sign);
      for(let j=1;j<4;j++)a.quad('block',prev[j-1],prev[j],next[j],next[j-1],v(-X,y,sign*2));
      prev=next;
    }
  }
  const l=jamb(1.9,-1),r=jamb(1.9,1);
  for(let j=1;j<4;j++)a.quad('block',l[j-1],r[j-1],r[j],l[j],v(-X,3,0));

  // Five reused lifting bosses facing the mill channel. Each cap turns
  // into the wall below its surface. No sphere backs or pedestal boxes.
  for(let i=-2;i<=2;i++){
    const x=i*1.4, y=1.13+.037*Math.sin(i*2.3), rad=.19+.018*Math.cos(i*3.5);
    const origin=v(x,y,Z-.3);
    const p=(k:number,j:number)=>{
      const t=(k%12)*Math.PI/6, f=j*Math.PI/10;
      const rr=rad*Math.cos(f)*(1+.07*Math.cos(t*3+i));
      return v(x+rr*Math.cos(t),y+rr*Math.sin(t),Z-.13+.44*Math.sin(f));
    };
    for(let j=0;j<5;j++)for(let k=0;k<12;k++)
      a.quad('block',p(k,j),p(k+1,j),p(k+1,j+1),p(k,j+1),origin);
  }
  portal(a,X);
  a.flush(b);
}

// Recess cut through one panel. Carry its border exactly into the arch,
// then turn the sills and cheeks in towards the recessed timber screen.
function opening(a:Acc, corners:Vector3[], out:Vector3, open:boolean) {
  const [bl,br,tr,tl]=corners;
  const f=new Frame(bl,br.clone().sub(bl).normalize(),new Vector3(0,1,0),out);
  const w=bl.distanceTo(br), h=Math.min(bl.distanceTo(tl),br.distanceTo(tr));
  const c=w*.5, r=Math.min(.252,w*.239), spring=h-r-.094;
  const point=(x:number,y:number,z:number)=>f.p(c+x,y,z);
  const behind=point(0,.4,-2);
  const cut=(x:number,y:number)=>point(x,y,.006);
  const contour=[cut(-r,.075),cut(r,.08)];
  for(let k=0;k<=8;k++){
    const angle=k*Math.PI/8;
    contour.push(cut(Math.cos(angle)*r,spring+Math.sin(angle)*r));
  }
  const far=contour.map(p=>p.clone().addScaledVector(out,-.48));
  const rim=contour.map((_,i)=>i===0?bl:i===1?br:i<=6?tr:tl);
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    a.quad('curtain',rim[i],rim[j],contour[j],contour[i],behind);
    a.quad('curtain',contour[i],contour[j],far[j],far[i]);
    a.tri('charcoal',far[i],far[j],point(0,.32,-.56),behind);
  }
  if(!open)planks(a,'wood',f,c-r-.024,c+r+.024,.065,u=>spring+Math.sqrt(Math.max(0,r*r-(u-c)**2))+.025,-.205,.04,.11);
  // Hooded sill, set into the two jambs.
  box(a,'block',f,c,.022,.045,r+.145,.062,.169,.009);
  for(const dir of [-1,1])
    masonry(a,'block',f,c+dir*r,dir,.061,[{y:.079,h:spring-.079,width:.132}]);
}

function portal(a:Acc,X:number) {
  const f=Frame.facade(-X,0,0,1,-1,0);
  const profile=f.p.bind(f);
  f.p=(u,h,w)=>profile(u,h,w+.16*Math.max(0,1-h/1.56));
  // The stone lintel bears directly on the dressed jambs.
  for(const s of [-1,1]){
    const widths=s===1?[.52,.391,.57,.39,.45]:[.58,.47,.38,.53,.44];
    const beds=[-.19,.28,.726,1.024,1.515,1.89];
    masonry(a,'block',f,.649*s,s,.116,widths.map((width,i)=>({width,y:beds[i],h:beds[i+1]-beds[i]})));
    box(a,'marble',f,.887*s,1.845,.035,.266,.095,.207,.011);
  }
  box(a,'block',f,0,2.012,.048,1.069,.118,.168,.011);
  // A pair of iron-strapped leaves stand open against the deep reveals.
  for(const s of [-1,1]){
    const leaf=Frame.facade(-X+.115,.59*s,1,0,0,-s);
    planks(a,'wood',leaf,0,.665,.015,u=>1.839+.03*Math.sin(3.1*u),.01,.073,.128);
    for(const y of [.33,1.485]){
      box(a,'iron',leaf,.249,y,.021,.258,.037,.019,.004);
      for(const u of [.069,.37])box(a,'bronze',leaf,u,y,.045,.022,.02,.008,.002);
    }
    box(a,'iron',leaf,.541,.843,.023,.046,.087,.022,.007);
  }
}
