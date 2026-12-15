import { SACRAMENTI_TOP as top } from './sacramenti-dimensions';
import { wornTurn } from './forum-masonry';
import { ShapeUtils, Vector2, Vector3 } from 'three';
import { Acc, withStream } from '../arch/kit';
import { stoneFace } from '../arch/stone-face';
import { DETAIL, type Builder } from '../builder';
import { arcadeGeo } from '../shapes';

// Half dimensions in the registered frame. The theatre approach is +Z.
// See HISTORY.md for the two elevations and the limits of the reconstruction.
const edge=5.075, face=2.22, radius=2.27, spring=5, sill=2.72;
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);

// Five staggered courses and the projecting stone cap, dressed all the
// way through the passage. Work clockwise around each pier as seen from above.
function podium(a:Acc,side:number) {
  const cx=side*(edge+radius)/2;
  const corners=(y:number,lip:number)=>{
    const w=(edge-radius)/2+lip,d=face+lip;
    return [v(cx-w,y,d),v(cx+w,y,d),v(cx+w,y,-d),v(cx-w,y,-d)];
  };
  // The unmodified grid falls 3.38 m below the common datum at the
  // southwest corner. Continue the western footing below the low side.
  const levels=[...(side<0?[-3.95,-3.26,-2.54,-1.86,-1.2]:[]),-.52,.26,.78,1.32,1.91,2.39,sill];
  // Settle the beds as a whole. Every block in each course follows the
  // same sloping line, so a damaged corner cannot pull a joint apart.
  const bed=(y:number,lip:number)=>corners(y,lip).map(p=>{
    const h=.052*Math.sin(3.7*y+side)+.022*side*p.z+.009*(p.x-cx);
    return v(p.x+(p.x-cx)*.026*Math.sin(4*y+side),y+h,p.z+.042*Math.cos(6*y+side));
  });
  for(let row=1;row<levels.length;row++){
    const cap=row===levels.length-1, lip=cap?.12:.02;
    const lo=bed(levels[row-1],lip), hi=bed(levels[row],lip);
    const round=(points:Vector3[])=>points.map((p,i)=>wornTurn(points[(i+3)%4],p,points[(i+1)%4],
      .21+.056*Math.sin(p.y*4+side+i*7)));
    const lower=round(lo),upper=round(hi);
    const core=v(cx,(levels[row-1]+levels[row])/2,0);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      for(let l=0;l<2;l++)
        a.quad('limestone',lower[i][l],lower[i][l+1],upper[i][l+1],upper[i][l],core);
      const out=lo[j].clone().sub(lo[i]).cross(v(0,1,0)).normalize();
      const count=(i%2?3:2)+(row%2);
      const fraction=(k:number)=>k===0||k===count?k/count:
        (k+.18*Math.sin(row*4+side*3+i+k))/count;
      const at=(points:Vector3[][],k:number)=>points[i][2].clone().lerp(points[j][0],fraction(k));
      for(let k=0;k<count;k++)stoneFace(a,at(lower,k),at(lower,k+1),at(upper,k+1),at(upper,k),
        out,row*547+i*37+k+side*13,cap?1.17:1.45);
    }
    if(cap)for(const ring of [lower.flat(),upper.flat()]){
      const centre=ring[0].clone().lerp(ring[6],.5);
      ring.forEach((p,i)=>a.tri('limestone',p,ring[(i+1)%ring.length],centre,core));
    }
  }
}


// The spandrels end at the brick rings. Cut the niches out of the same
// plane so that looking obliquely into a niche never reveals a backing card.
function panel(a:Acc,outline:Vector3[],holes:Vector3[][],inside:Vector3){
  const project=(p:Vector3[])=>p.map(q=>new Vector2(q.x,q.y));
  const points=outline.concat(...holes);
  for(const [i,j,k] of ShapeUtils.triangulateShape(project(outline),holes.map(project)))
    a.tri('brick',points[i],points[j],points[k],inside);
}

function arch(a:Acc,x:number,y:number,z:number,r:number,width:number,count:number){
  const sign=Math.sign(z);
  // Radial fired bricks. Each joint returns to the bed of the next brick.
  const steps=DETAIL.mid?count:count*2;
  const inner:Vector3[]=[],outer:Vector3[]=[];
  let last:Vector3[]=[];
  for(let k=0;k<=steps;k++){
    const t=Math.PI*k/steps;
    const at=(rad:number,d:number)=>v(x-rad*Math.cos(t),y+rad*Math.sin(t),z+sign*d);
    // Lost noses of adjacent bricks form scallops. Keep the outside of
    // the ring in the face plane so the spandrel shares the broken edge.
    const phase=x*3+y*2+z;
    const scar=Math.max(0,Math.sin(7*t+phase)*.74+.46*Math.sin(17*t+y));
    const nick=Math.sin(t*count*2.72+phase);
    const wear=Math.sin(t)*(.024+.012*nick+.088*scar*scar)*(r<1?.57:1);
    const rise=(k%2?.065+.023*nick:.015)-.095*scar;
    const p=at(r+wear,-wear*.9),q=at(r+width+Math.sin(t)*(.042*nick-.049*scar),0);
    const row=[p,at(r+wear+.048,rise),at(r+width-.115,rise*.86),q];
    inner.push(p);outer.push(q);
    if(k){
      const core=at(r+width/2,-.5);
      for(let j=0;j<3;j++)a.quad('firedBlock',last[j],last[j+1],row[j+1],row[j],core);
    }
    last=row;
  }
  return {inner,outer};
}

// The outer sweep is a blind half barrel. Only the lower vault is open.
function barrel(a:Acc,front:Vector3[],back:Vector3[],floor:number,cy:number){
  // Leave the load-bearing barrel intact further in from the broken lips.
  const liner=(ring:Vector3[])=>ring.map((p,k)=>{
    const t=Math.PI*k/(ring.length-1);
    return v(-radius*Math.cos(t),cy+radius*Math.sin(t),Math.sign(p.z)*(face-.31));
  });
  const rows=cy===spring?[front,liner(front),liner(back),back]:[front,back];
  for(let row=1;row<rows.length;row++)for(let i=1;i<front.length;i++){
    const t=Math.PI*(i-.5)/(front.length-1);
    const core=v(-3*Math.cos(t),cy+3*Math.sin(t),0);
    a.quad('brick',rows[row-1][i-1],rows[row-1][i],rows[row][i],rows[row][i-1],core);
  }
  if(cy===spring)return;
  for(const i of [0,front.length-1]){
    const p=front[i],q=back[i];
    a.quad('brick',p,q,v(q.x,floor,q.z),v(p.x,floor,p.z),v(p.x*1.2,cy,0));
  }
}

// A semicircular plan and quarter dome on the downhill face. Shallower
// blocked recesses survive on the forum face.
function niche(a:Acc,x:number,z:number){
  const r=.64, y=spring, base=sill+.19;
  const {inner,outer}=arch(a,x,y,z,r,.35,16);
  const depth=z>0?.66:-.21;
  const slices=DETAIL.mid?4:8;
  let last=inner;
  const centre=v(x,y,z);
  for(let j=1;j<=slices;j++){
    const t=j*Math.PI/(2*slices);
    const row=inner.map(p=>v(x+(p.x-x)*Math.cos(t),y+(p.y-y)*Math.cos(t),
      z-depth*Math.sin(t)+(p.z-z)*(1-Math.sin(t))));
    const core=v(x,y,z-depth*1.5);
    for(let i=1;i<row.length;i++){
      const outside=last[i].clone().lerp(centre,-1).add(v(0,0,-depth*.25));
      a.quad('brick',last[i-1],last[i],row[i],row[i-1],outside);
    }
    for(const k of [0,row.length-1]){
      const p=last[k],q=row[k],l=v(p.x,base,p.z),h=v(q.x,base,q.z);
      a.quad('brick',p,q,h,l,v(x+2*(p.x-x),y,core.z));
      a.tri('brick',l,h,v(x,base,z),v(x,base-.2,z));
    }
    last=row;
  }
  return [v(x-r,base,z),inner[0],...outer,inner.at(-1)!,v(x+r,base,z)];
}

// The spring of the upper recess sits above two projecting courses.
// At the left the brick facing has fallen away, exposing pale bonding
// stones. Keep all fragments bedded into the plane of the spandrel.
function stringCourses(a:Acc) {
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const lo=2.38+(j===2?.27:0), span=(edge-lo-.085)/7;
    for(let i=0;i<7;i++) {
      const scar=side<0 && j===0 && i!==2;
      if(scar && (i===1 || i===5))continue;
      const depth=.076+.035*Math.cos(i*4.2+side+j)+.054*j;
      const y=7.82+j*.186;
      const pts:Vector3[]=[];
      for(const top of [0,1])for(const [k,d] of [[0,0],[1,0],[1,1],[0,1]]){
        const t=i+k;
        const wear=.016*Math.sin(3*t+j+side)+.021*Math.cos(6*t+top);
        pts.push(v(side*(lo+span*t+.008*(1-2*k)),y+.172*top+wear,
          face+(d?depth+wear*(scar?2:1):-.13)));
      }
      a.hexa(scar?'limestone':'brick',pts);
    }
  }
}

export function sacramentiGate(b:Builder) {
  if(b.mode!=='render'){
    // The pier solids stop each wall walk short of the passage.
    b.collide(arcadeGeo(2*edge,top+4,2*face,1,2*(radius-.05),spring+4).translate(0,-4,0));
  }
  if(b.mode==='collide'||b.bakedCells)return;
  const a=new Acc();
  a.creaseDegrees=65;
  const seat=7.88, rise=8.46, width=2.32, rear=-.46;
  // The two exposed edges turn into one stripped brick crown. Both
  // faces share the same stations across its width.
  const centre=v(0,spring,0);
  const rim=(z:number)=>Array.from({length:57},(_,k)=>{
    const x=(edge-.29)*(1-k/28);
    const corner=Math.max(0,Math.abs(x)-3.82);
    const damage=.054+.041*Math.sin(x*4+z)+.036*Math.sin(27*x+3*z)
      +.156*Math.exp(-((x+2.8)**2)/.21)+.097*Math.exp(-((x-3.65)**2)/.19)+.76*corner**2;
    return v(x,top-Math.max(.025,damage),z);
  });
  const passage=(z:number)=>{
    const {inner,outer}=arch(a,0,spring,z,radius,.53,52);
    const crown=rim(z);
    // Broken upright arrises. Share each station with the return.
    const jamb=(side:number,outer:boolean)=>{
      const end=outer?crown[side>0?0:56].y:spring;
      const n=outer?24:10;
      return Array.from({length:n+1},(_,i)=>{
        const t=i/n,y=sill-.16+t*(end-sill+.16);
        const wave=Math.sin(4*y+z+side)*.042+.036*Math.cos(9.7*y+side);
        const chip=Math.max(0,Math.sin(y*2.16+side+z))**5*.13;
        // The corners above the niches lost more courses. Keep the
        // lower jambs tight to the niches and the clear passage intact.
        const shoulder=outer?Math.max(0,Math.min(1,(y-6.15)/1.3)):0;
        const lost=Math.sin(t*Math.PI)**.45*(.054+wave+chip)+
          shoulder*(.105+.077*Math.sin(2.9*y+side)+chip*1.25)*Math.sin(t*Math.PI);
        // The exposed corner rounds over towards the top. Leave the
        // springing exactly on the first brick of the arch.
        const turn=outer?.126+.164*t**8:.094*(1-t**4);
        // Leave a continuous strip outside the 0.99 m niche ring.
        const flank=Math.max(4.94-shoulder,edge-turn-lost);
        return v(side*(outer?flank:radius+turn+lost*.63),y,z);
      });
    };
    const left=jamb(-1,true),right=jamb(1,true);
    const west=jamb(-1,false),east=jamb(1,false);
    const bottom=[...left.slice(0,-1).reverse(),...west,...outer,...east.slice().reverse(),...right.slice(0,-1)];
    const holes=[niche(a,-3.85,z),niche(a,3.85,z)];
    if(z>0){
      const upper=arch(a,0,rise,z,width,.39,52);
      const back=upper.inner.map(p=>v(p.x,p.y,rear));
      barrel(a,upper.inner,back,seat,rise);
      panel(a,[v(-width,seat,rear),...back,v(width,seat,rear)],[],v(0,rise,-face));
      a.quad('brick',v(-width,seat,z),v(width,seat,z),v(width,seat,rear),v(-width,seat,rear),
        v(0,seat-1,0));
      holes.push([v(-width,seat,z),upper.inner[0],...upper.outer,upper.inner.at(-1)!,v(width,seat,z)]);
    }
    panel(a,[...bottom,...crown],holes,centre);
    return {inner,crown,left,right,west,east};
  };
  const front=passage(face),back=passage(-face);
  barrel(a,front.inner,back.inner,sill-.16,spring);
  for(const key of ['left','right','west','east','crown'] as const){
    const outside=key==='left'||key==='right',cap=key==='crown';
    const core=outside||cap?centre:v(key==='west'?-4:4,4,0);
    const shoulder=(p:Vector3,i:number,row:Vector3[])=>{
      const z=Math.sign(p.z)*(face-.31);
      const corner=Math.max(0,(Math.abs(p.x)-3.82)/.965);
      if(cap || outside && p===row.at(-1)){
        const dip=Math.max(0,Math.abs(p.x)-1.4)*.046;
        const x=p.x+Math.sign(p.x)*corner**3*.175;
        return v(x,top-.027-.47*corner**2-dip*(1+.65*Math.sin(3*p.x+z))+.041*Math.sin(5*x+z),z);
      }
      const loss=outside?.37*(edge-Math.abs(p.x)):0;
      return v(Math.sign(p.x)*(outside?edge-loss:radius),p.y,z);
    };
    // Ease the turn from each facade into the return. Both the crown
    // and outer jamb use the very same corner points.
    const turn=(p:Vector3,i:number,row:Vector3[])=>{
      const q=shoulder(p,i,row);
      const bend=p.clone().lerp(q,.73);
      bend.z=p.z*.72+q.z*.28;
      return bend;
    };
    const f=front[key],r=back[key];
    const rows=[f,f.map(turn),f.map(shoulder),r.map(shoulder),r.map(turn),r];
    for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++)
      a.quad('brick',rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1],core);
  }
  for(const side of [-1,1])podium(a,side);
  withStream(45312,()=>stringCourses(a));
  // Keep the thin radial joints and the long edges of the planar cuts aligned.
  a.flush(b,false,true);
}
