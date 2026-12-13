import { Vector3 as V } from 'three';
import { Acc } from '../arch/kit';
import type { Builder } from '../builder';
import { fastTerrain, toWorldXZ } from '../displace';
import { SITES, siteToWorld } from './sites';

function ground(x:number,z:number) {
  const p:number[]=[];
  toWorldXZ(x,z,p);
  return fastTerrain(p[0],p[1]);
}

// The street drops nearly three metres between the naos and the pronaos.
// Keep the masonry on one building datum, with its foot buried all round.
// This is a reconstruction within the reserved Iseum footprint, not a
// measured surviving platform (HISTORY.md §5).
export const iseumDatum = () => fastTerrain(...siteToWorld(SITES.iseum,-19,-23.5))-.8;

export function iseumPodium(b:Builder) {
  const stone=new Acc(), stairs=new Acc();
  const datum=b.absY!, deck=1.19;
  // One continuous surface returns into the cut for the lost central bay.
  // Edges of the paving are also the first ring of the retaining wall.
  const xAt=(i:number)=>-19+.58*(i-10);
  const zAt=(j:number)=>-23.5+.54*j;
  const corner=(i:number,j:number)=>{
    const x=xAt(i), z=zAt(j);
    const chip=Math.max(0,1-Math.min(i,20-i)-Math.min(j,27-j));
    const wear=.032*Math.sin(i*2.6+j*.83)+.054*Math.sin(j*1.32+i*.51);
    return new V(x+wear+(10-i)*chip*.019, deck+.014*Math.cos(j*1.6+i*.51),
      z+wear*.65+(13-j)*chip*.014);
  };
  const inside=(i:number,j:number)=>i>=0&&i<20&&j>=0&&j<(i>=7&&i<13?23:27);
  // A slightly battered footing with broken brick courses exposed below
  // the rolled limestone edge. No return faces between the courses.
  function side(i:number,j:number) {
    const top=corner(i,j);
    const dx=i===0?-1:i===20?1: j>=23&&i===7?1:j>=23&&i===13?-1:0;
    const dz=j===0?-1:j===27 || (j===23&&i>=7&&i<=13)?1:0;
    const nick=.067*Math.sin(i*2.18+j*.95)+.054*Math.cos(j*1.17+i*.85);
    const at=(offset:number,h:number)=>new V(top.x+dx*offset,top.y+h,top.z+dz*offset);
    // The lower courses continue below the street at the shallow end.
    const foot=Math.min(-3.27,ground(top.x,top.z)-datum-top.y-.58);
    return [top, at(.086,-.047),at(.117,-.117),at(.098,-.23+nick*.3),at(.02,-.31+nick*.3),
      at(nick,-.51+nick),at(nick+.044,-.61+nick),at(.04-nick,-1.16+nick),
      at(.056-nick,-1.29+nick),at(.13+nick,-1.91+nick),
      at(.17+nick,-2.44+nick),at(.26+nick,foot)];
  }
  for(let i=0;i<20;i++)for(let j=0;j<27;j++)if(inside(i,j)){
    const a=corner(i,j),c=corner(i+1,j+1);
    stone.quad('slab',a,corner(i,j+1),c,corner(i+1,j));
    const middle=a.clone().lerp(c,.5);
    const edge=(u:number,v:number,s:number,t:number)=>{
      const l=side(u,v),r=side(s,t);
      for(let k=1;k<l.length;k++){
        const m=k<=4?'limestone':k===6||k===8?'brick':k===5||k===9?'block':'rubble';
        middle.y=(l[k].y+l[k-1].y)*.5;
        stone.quad(m,l[k-1],r[k-1],r[k],l[k],middle);
      }
    };
    if(!inside(i-1,j)) edge(i,j,i,j+1);
    if(!inside(i+1,j)) edge(i+1,j,i+1,j+1);
    if(!inside(i,j-1)) edge(i,j,i+1,j);
    if(!inside(i,j+1)) edge(i,j+1,i+1,j+1);
  }
  stone.flush(b,true);

  // A continuous collision slope follows the noses of the worn treads.
  const count=17, low=-6.59, high=zAt(23)-.19;
  const foot=ground(-19,low)-datum-.14;
  const ramp=new Acc();
  const row=(step:number,y:number,lip:number)=>{
    const t=step/count;
    return Array.from({length:9},(_,k)=>{
      const u=k/4-1;
      const scuff=(1-u*u)*Math.sin(k*.7+step*.37)*.026;
      return new V(-19+u*(1.88+.21*(1-t)), y+scuff-.034*(1-u*u),
        low+(high-low)*t+lip+.098*u*u+.022*Math.sin(k+step*.79));
    });
  };
  let prev=row(0,foot,0), incline=row(0,foot+(deck-foot)/count,0);
  for(let j=1;j<=count;j++){
    const h=foot+(deck-foot)*j/count;
    const a=row(j-1,h-.051,.015), c=row(j-1,h,-.049), d=row(j,h,0);
    const nose=row(j,Math.min(deck,h+(deck-foot)/count),0);
    for(let k=0;k<8;k++){
      for(const [f,g] of [[prev,a],[a,c],[c,d]])stairs.quad('block',f[k],f[k+1],g[k+1],g[k]);
      ramp.quad('stone',incline[k],incline[k+1],nose[k+1],nose[k]);
    }
    for(const k of [0,8]){
      const floor=(p:V)=>new V(p.x,foot-.36,p.z);
      stairs.tri('rubble',prev[k],a[k],c[k],c[4]);
      stairs.tri('rubble',prev[k],c[k],d[k],c[4]);
      stairs.quad('rubble',prev[k],d[k],floor(d[k]),floor(prev[k]),c[4]);
    }
    prev=d;incline=nose;
  }
  stairs.flush(b);
  if(b.mode!=='render'){
    const mode=b.mode;
    b.mode='collide';
    try {ramp.flush(b,true);} finally {b.mode=mode;}
  }
}
