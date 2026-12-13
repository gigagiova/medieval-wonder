import { Vector3 } from 'three';
import { DETAIL, rng, type Builder } from '../builder';
import { Acc, Frame } from '../arch/kit';
import { arenaYard } from './west-arena';
import { thermalRuin } from './west-thermal';
import { galleryCourt } from './west-gallery';
import { courtRow } from './triggio-block';
import { theatreHouse } from './west-house';
import { overgrow } from './west-growth';
import type {WestSite} from './west-plan';

// The lowest remnants are robbed rooms. Follow a single continuous section
// round two eroded corners, down into a breach and back out of the earth.
function footing(b:Builder,p:WestSite){
  const rand=rng(p.seed), c=Math.cos(p.ry),s=Math.sin(p.ry);
  const coll=b.mode==='collide',mid=DETAIL.mid;
  const f=Frame.facade(p.x,p.z,c,-s,s,c), a=new Acc();
  const w=p.w/2-1.17,d=p.d/2-1.12, turn=.72+rand()*.35;
  const high=rand()<.5?-1:1, rise=.71+rand()*.94, split=rand()*.68+.16;
  const m=rand()<.57?'rubble':'brick';
  const paths:number[][]=[];
  const knot=(u:number,v:number,ang:number,h:number)=>paths.push([u,v,ang,h]);
  for(const sign of [-1,1]){
    // Traverse from the mouth of one return to its back corner.
    const run=turn-d+.34+rand()*(2*d-turn-.34);
    const height=sign===high?rise:.46+rand()*.44;
    if(sign>0){
      knot((split*2-1)*(w-turn),-d,0,-.17);
      knot(w-turn,-d,0,height);
    }
    const corner=(t:number)=>{
      const theta=sign*t*Math.PI/2;
      knot(sign*(w-turn)+turn*Math.sin(theta),-d+turn-turn*Math.cos(theta),theta,height*(1-.08*t));
    };
    if(sign<0){
      knot(-w+.11,run,-Math.PI/2,-.13);
      knot(-w,(run+turn-d)*.5,-Math.PI/2,height*.48);
    }
    const n=coll?2:mid?3:6;
    for(let j=sign>0?1:0;j<=n;j++)corner(sign<0?1-j/n:j/n);
    if(sign>0){
      knot(w,(run+turn-d)*.5,Math.PI/2,height*.41);
      knot(w-.09,run,Math.PI/2,-.12);
    }
  }
  let previous:Vector3[]|undefined;
  const section=(u:number,v:number,ang:number,h:number,last=false)=>{
    const out=(r:number,y:number)=>f.p(u+Math.sin(ang)*r,y,v-Math.cos(ang)*r);
    const thickness=.36+.024*Math.sin(p.seed+v*2+u);
    const top=Math.max(-.23,h+.059*Math.sin(u*3.5+v*2.1+p.seed)+.041*Math.sin(v*4-u*7));
    const q=[out(-thickness-.06,-.47),out(-thickness,top-.083)];
    if(!mid&&!coll){
      const inset=.101+.02*Math.sin(2*u-v+p.seed);
      q.push(out(inset-thickness,top),out(thickness-inset,top-.018));
    }
    q.push(out(thickness,top-.09),out(thickness+.06,-.47));
    if(!coll&&(!previous||last)){
      const inside=out(0,-.33);
      const sign=previous?-1:1;
      inside.x+=sign*Math.cos(ang)*.15;
      inside.z+=sign*Math.sin(ang)*.15;
      for(let j=1;j<q.length-1;j++)a.tri(m,q[0],q[j],q[j+1],inside);
    }
    if(previous){
      const centre=out(0,(top-.47)*.5);
      for(let j=1;j<q.length;j++)a.quad(j===3?'rubble':m,previous[j-1],previous[j],q[j],q[j-1],centre);
    }
    previous=q;
  };
  section(...paths[0] as [number,number,number,number]);
  for(let i=1;i<paths.length;i++){
    const [x,z,ang,h]=paths[i-1], [X,Z,A,H]=paths[i];
    const steps=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/(coll?2:mid?1.1:.34)));
    for(let j=1;j<=steps;j++){
      const t=j/steps;
      section(x+(X-x)*t,z+(Z-z)*t,ang+(A-ang)*t,h+(H-h)*t,i===paths.length-1 && j===steps);
    }
  }
  a.flush(b,true);
  if(coll)return;
  p.ivy=[{u:high*(w-turn-.45),v:-d-.36,nx:0,nz:-1,h:rise*.7,width:1.05}];
  if(mid)return;
  // Chips of roof tile and limestone, lodged in the silt of the breach.
  for(let i=0;i<21;i++){
    const u=(rand()-.5)*w*1.6,v=-d+.62+rand()**2*d*1.12;
    const r=.072+.28*rand()**2, base=f.p(u,-.14,v), tip=f.p(u+.05,r*.48,v);
    const chip=Array.from({length:5},(_,j)=>f.p(u+Math.cos(i+j*1.2566)*r,.021+rand()*r*.31,v+Math.sin(i+j*1.2566)*r*.68));
    for(let j=0;j<5;j++){
      const k=(j+1)%5, mat=i%3?'clay':'limestone';
      a.tri(mat,chip[j],chip[k],tip,base);
      a.quad(mat,chip[j],chip[k],chip[k].clone().setY(-.24),chip[j].clone().setY(-.24),base);
    }
  }
  a.flush(b);
}

const build={insula:courtRow,house:theatreHouse,gallery:galleryCourt,arena:arenaYard,thermal:thermalRuin,trace:footing};
export function westBuilding(b:Builder,site:WestSite){
  const p={...site}; // ivy anchors are temporary to this detail pass
  build[p.kind](b,p);
  if(b.mode!=='collide')overgrow(b,p);
}
