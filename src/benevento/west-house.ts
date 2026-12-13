import { Acc, Frame } from '../arch/kit';
import { jar, stroke } from '../arch/workshop';
import { DETAIL, rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import type { WestSite } from './west-plan';

type Section = {x:number; z:number; h:number; angle:number};
type Knot = [number, number, number];

// A former courtyard house. The wall sweeps around two worn corners. Where a
// family has moved back, only one cell is roofed again, with salvaged tiles on
// poles wedged into the high end. All measurements are relative to that end.
export function theatreHouse(b:Builder, p:WestSite) {
  const r = rng(p.seed), R = (lo:number, hi:number) => lo + r()*(hi-lo);
  const mirror = r() < .5 ? -1 : 1, c = Math.cos(p.ry), s = Math.sin(p.ry);
  const W = p.w-2.76, D = p.d-2.76;
  const f = Frame.facade(p.x-c*mirror*W/2-s*D/2, p.z+s*mirror*W/2-c*D/2, c*mirror, -s*mirror, s, c);
  const roll = r(), roof = p.inhabited ?? roll < .46, bay = R(3.92,5.28), deep = R(3.5,4.65);
  const eave = R(2.3,2.65), pitch = R(.265,.37);
  const H = roof ? eave+deep*pitch+R(.26,.76) : R(3.18,5.15);
  const corner = R(.71,.96), phase = R(0,6.28);
  const m:MatName = r()<.67 ? 'brick' : 'rubble';
  const rear = R(1.72,3.51), high = R(.97,3.8);
  const front = r()<.48, side = r()<.67;
  const end = front ? D : R(deep+.62, D-.35);
  const opposite = side ? D : D*R(.42,.8);
  const lip = R(1.85,Math.min(3.8,bay-.85)), tail = R(2.1,W*.39);
  const throat = R(.33,.47), eye = bay*R(.48,.58);
  const plaster = roof || r()<.52;
  const hollow = R(.31,.85), opening = r()<.84;
  const second = r()<.38 && W-bay>6.35;
  const a = new Acc(), coll = b.mode==='collide', mid = DETAIL.mid;
  const pi = Math.PI;

  // Same knots in the low cost collision skin. Drop the bevels, noise and
  // clerestory there. The yard mouth stays open even on the longest returns.
  function course(collision:boolean) {
    const path:Section[] = [];
    function add(x:number,z:number,h:number,angle:number) { path.push({x,z,h,angle}); }
    function line(angle:number, ...knots:Knot[]) {
      for (const [x,z,h] of knots) {
        const start = path[path.length-1];
        const n = !start || collision ? 1 :
          Math.max(1,Math.ceil(Math.hypot(x-start.x,z-start.z)/(mid?1.62:.53)));
        for(let i=1;i<n;i++) {
          const t = i/n;
          add(start.x+(x-start.x)*t,start.z+(z-start.z)*t,
            start.h+(h-start.h)*t*t*(3-2*t),angle);
        }
        add(x,z,h,angle);
      }
    }
    // Tangent of the run at a quarter turn. All the rows, including the
    // projecting toe, share the same bend and inner and outer radii.
    function turn(x:number,z:number,h:number,to:number) {
      const n = collision ? 1 : mid ? 2 : 5;
      for (let i=1;i<=n;i++) {
        const t = to-pi*.5*(1-i/n);
        add(x+corner*Math.sin(t),z-corner*Math.cos(t),h,t);
      }
    }
    const left = roof ? eave+.08 : H*.62;
    if(front) {
      line(-pi,[lip,D,.84+hollow],[corner,D,high]);
      turn(corner,D-corner,high,-pi/2);
    }
    line(-pi/2,...(front ? [] : [[0,end,.48+hollow] as Knot]),
      [0,deep,left],[0,corner,H]);
    turn(corner,corner,H,0);
    if (opening && !collision) line(0,[eye-throat,0,H],[eye,0,H-.03],[eye+throat,0,H]);
    line(0,[bay,0,H+.13],[bay+(W-bay)*.47,0,Math.max(.72,rear*hollow)],[W-corner,0,rear]);
    turn(W-corner,corner,rear,pi/2);
    line(pi/2,[W,opposite*.54,high],[W,side?D-corner:opposite,side?rear*.64:.67]);
    if(side) {
      turn(W-corner,D-corner,rear*.64,pi);
      line(pi,[W-tail,D,.48+hollow]);
    }
    sweep(path,collision,true);
    path.length = 0;
    line(pi/2,[bay,-.06,H],[bay,deep,left],[bay,deep+stub,.78+hollow*.53]);
    sweep(path,collision,false);
    if (second) {
      path.length=0;
      line(pi,[W+.06,opposite*.54,high],[W-(W-bay)*.54,opposite*.54,.74]);
      sweep(path,collision,false);
    }
  }

  function sweep(path:Section[],collision:boolean,windowWall:boolean) {
    const bevel = !mid && !collision;
    const light = windowWall && opening && !collision;
    const hasOpening = (u:Section) => light && u.z===0 && Math.abs(u.x-eye)<throat+.0001;
    // Keep the full wall breadth until the last handspan of the run.
    // The toes of exposed breaks are wider than their eroded crowns.
    if(bevel) for(const sign of [1,-1]){
      const i=sign===1?0:path.length-1;
      const a=path[i], b=path[i+sign];
      const d=Math.hypot(b.x-a.x,b.z-a.z);
      if(d<.25)continue;
      const t=.159/d;
      path.splice(sign===1?1:i,0,{
        x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,
        h:a.h+(b.h-a.h)*t,angle:a.angle,
      });
    }
    function slice(k:Section,i:number) {
      const {x,z,h,angle} = k, u = Math.cos(angle), v = Math.sin(angle);
      const t = x+z*1.27+phase;
      const rip = Math.sin(t*2.61), ripple = Math.sin(t*1.64+.4);
      const bite = i===0 ? 1 : i===path.length-1 ? -1 : 0;
      const top = h+(collision ? 0 : .097*rip+.055*Math.sin(t*4.85)+.033*ripple);
      const q = (y:number,d:number,dx=0) => f.p(x+v*d+u*dx,y,z-u*d+v*dx);
      const at = (y:number,w:number,retreat=0) => {
        const drift = collision?0:.025*ripple;
        const wear = bevel && bite ? .114+.015*rip+.011*Math.sin(y*2.7+t) : 0;
        const d = w-wear*(y===top?.58:1);
        const back = bite*retreat*(bevel?.54:1);
        return [q(y,d+drift,back),q(y,-d+drift,back)];
      };
      const rows = [at(-.48,.343)];
      const width = .294+.022*ripple;
      if (bevel) rows.push(at(.112+.045*ripple,width+.052));
      if (hasOpening(k)) {
        rows.push(at(1.25+.025*rip,width+.021));
        rows.push(at(2.11+.13*(1-((x-eye)/throat)**2),width));
      } else if (bevel || light) {
        // Weathered lime render survives in large stains, with a seam that
        // exposes more of the brickwork as it follows a robbed-out section.
        rows.push(at(.21+top*(.16+.05*rip),width+.012));
      }
      if (bevel) rows.push(at(top-.122-.021*ripple,width,.046));
      rows.push(at(top,bevel ? width-.112-.014*ripple : width,.153));
      return {rows,centre:q(top*.47,0)};
    }
    type Slice = ReturnType<typeof slice>;
    function cap(p:Slice,toward:Slice,start=0,stop=p.rows.length-1) {
      for(let j=start;j<stop;j++){
        const [l,r]=p.rows[j], [L,R]=p.rows[j+1];
        a.quad(m,l,r,R,L,toward.centre);
      }
    }
    const slices=path.map(slice);
    cap(slices[0],slices[1]);
    for(let i=1;i<path.length;i++){
      const prev=slices[i-1], next=slices[i];
      const from=hasOpening(path[i-1]), to=hasOpening(path[i]);
      const l=prev.rows, n=next.rows, last=l.length-1;
      const centre=prev.centre.clone().lerp(next.centre,.5);
      const sill=bevel?2:1;
      if(from!==to) cap(from?prev:next,from?next:prev,sill,sill+1);
      for(let face=0;face<2;face++) {
        const layer = (j:number) => bevel && j===0 ? 'soil' :
          face && plaster && (j===1 || j===2 || (j===3 && from && to && bevel)) && path[i].h>1.4 ? 'plaster' : m;
        // At a jamb there is an extra pair of points defining the opening.
        // Join unequal sections with triangles on the solid side only.
        let j=0,k=0;
        while(j<last) {
          if (from && to && j===sill) { j++; k++; continue; }
          if (from && !to && j===sill) {
            a.tri(layer(j),l[j][face],l[j+1][face],n[k][face],centre);
            j++;
          } else if (to && !from && k===sill) {
            a.tri(layer(k),n[k][face],n[k+1][face],l[j][face],centre);
            k++;
          } else {
            // Below the lintel the two slices can differ by one row.
            // Keep the finish continuous to avoid a bare triangular patch.
            a.quad(layer(Math.min(j,k)),l[j][face],n[k][face],n[k+1][face],l[j+1][face],centre);
            j++; k++;
          }
        }
      }
      if(from && to) for(const j of [sill,sill+1])
        a.quad(m,l[j][0],l[j][1],n[j][1],n[j][0],j===sill?l[0][0]:l[last][0]);
      a.quad(m,l[last][0],l[last][1],n[n.length-1][1],n[n.length-1][0],centre);
    }
    cap(slices[slices.length-1],slices[slices.length-2]);
  }
  const stub=R(.69,1.42);
  if(b.mode!=='render') {
    course(true);
    const saved=b.mode;
    b.mode='collide';
    a.flush(b,true);
    b.mode=saved;
    if(coll)return;
  }
  course(false);
  p.ivy = [
    {u:-mirror*(W/2+.3),v:deep*.49-D/2,nx:-mirror,nz:0,h:Math.min(eave,H*.57),width:deep-1.08},
    {u:mirror*(W/2+.3),v:opposite*.36-D/2,nx:mirror,nz:0,h:Math.min(rear,high)-.24,width:Math.min(2.6,opposite*.51)},
    {u:mirror*(bay*.5+.34),v:-D/2-.3,nx:0,nz:-1,h:Math.max(.61,rear*hollow-.16),width:(W-bay)*.64},
  ];

  // The wall dividing the occupied bay and the open court faces the
  // street. Root a creeper in the damp part of its unroofed flank.
  p.ivy.push({u:mirror*(bay-W/2+.3),v:deep*.71-D/2,nx:mirror,nz:0,
    h:(roof ? eave+.08 : H*.62)*.91,width:deep*.52});
  if(front)p.ivy.push({u:mirror*(.5*(lip+corner)-W/2),v:D/2+.3,nx:0,nz:1,
    h:Math.min(.84+hollow,high)-.11,width:lip-corner-.21});

  if (roof) repairedBay(b,a,p,f,r,bay,deep,eave,pitch,phase);
  if(!mid) {
    // The heaviest pieces at the foot of a robbed wall, with a trail of
    // smaller broken tiles spilling out into the unsheltered court.
    for(let i=0;i<25;i++) {
      const off=r()**2, x=R(bay+.67,W-.74), z=.51+off*1.77;
      const size=R(.104,.37)*(1-.49*off), height=size*R(.44,.95);
      const edge=Array.from({length:5},(_,j)=>f.p(
        x+Math.cos(j*1.257+phase)*size,-.198,z+Math.sin(j*1.257+phase)*size*.76));
      const core=f.p(x,height,z), inside=f.p(x,-.14,z);
      const broken=edge.map(v=>v.clone().lerp(core,R(.27,.49)).setY(height*R(.61,1)));
      const stone=i%3===0?'clay':'limestone';
      for(let j=0;j<5;j++)a.quad(stone,edge[j],edge[(j+1)%5],broken[(j+1)%5],broken[j],inside);
      for(let j=1;j<4;j++)a.tri(stone,broken[0],broken[j],broken[j+1],inside);
    }
  }
  a.flush(b);
}


// Salvaged tiles, screens and hearths are shared by older scattered sites
// and the reoccupied rooms of the attached courtyard rows.
export function repairedBay(b:Builder,a:Acc,p:WestSite,f:Frame,r:()=>number,
  bay:number,deep:number,eave:number,pitch:number,phase:number){
  const pi=Math.PI,mid=DETAIL.mid,R=(lo:number,hi:number)=>lo+r()*(hi-lo);
  // Run a reclaimed tiled roof from the rear wall to the beam across the
  // two returns. A bowed beam and cover tiles share the roof's profile.
  const pitchAt=(x:number,t:number,y=0) => {
    const bend=Math.sin(pi*x/bay);
    return f.p(x,eave+pitch*(1-t)*deep-.115*bend-.076*Math.sin(t*pi)+y,t*deep);
  };
  const n=mid?4:14, spans=mid?1:3;
  const strip = (i:number) => {
    const x=.035+(bay-.07)*i/n;
    const reach = 1.045+.021*Math.sin(phase+2.52*i)+.017*Math.cos(i*.62);
    const point=(j:number,y:number)=>pitchAt(x,reach*j/spans,y);
    const top=Array.from({length:spans+1},(_,j)=>point(j,.082));
    const bottom=top.map(v=>v.clone().addScaledVector(f.y,-.148));
    if(!mid && i>0 && i<n)
      stroke(a,'roof',top,.077,.063,5);
    return {top,bottom};
  };
  let prev=strip(0);
  for(let i=1;i<=n;i++){
    const next=strip(i);
    for(let j=0;j<spans;j++){
      const inside=prev.top[j].clone().lerp(next.bottom[j+1],.5);
      a.quad('roof',prev.top[j],prev.top[j+1],next.top[j+1],next.top[j],inside);
      a.quad('wood',prev.bottom[j],prev.bottom[j+1],next.bottom[j+1],next.bottom[j],inside);
      if(i===1 || i===n){
        const edge=i===1?prev:next;
        a.quad('roof',edge.top[j],edge.top[j+1],edge.bottom[j+1],edge.bottom[j],inside);
      }
      if(j===0)a.quad('roof',prev.top[0],prev.bottom[0],next.bottom[0],next.top[0],inside);
      if(j===spans-1)a.quad('wood',prev.top[spans],prev.bottom[spans],next.bottom[spans],next.top[spans],inside);
    }
    prev=next;
  }
  stroke(a,'wood',[0,bay*.5,bay].map(x=>pitchAt(x,.965,-.174)),.148,.121,mid?4:7);
  if(!mid && p.inhabited){
    // Prop the sagging beam from the two masonry returns. Leave the
    // middle open for passage. A short hurdle screens one sleeping nook.
    const lip=deep*.965;
    for(const side of [1,-1]){
      const at=(x:number)=>side>0?x:bay-x;
      stroke(a,'wood',[f.p(at(.39),-.28,lip),f.p(at(.43),1.26,lip+.04),
        pitchAt(at(.4),.965,-.19)],.113,.086,7);
      stroke(a,'wood',[f.p(at(.42),eave-.92,lip+.03),f.p(at(.68),eave-.61,lip-.01),
        pitchAt(at(1.03),.965,-.2)],.074,.058,6);
    }
    // Draped wool hangs from the beam in some houses. A narrow
    // contrasting selvedge follows the same folds round the hem.
    if(p.seed%3===1){
      const fold=(i:number,t:number)=>{
        const u=i/14,x=.43+u*(1.03+.16*t);
        const wave=Math.sin(phase+u*18+t*.81);
        return pitchAt(x,.965,-.157-t*(1.38+.19*Math.sin(pi*u)+.039*wave))
          .addScaledVector(f.z,.036+(.051+.042*t)*wave+.16*t*t);
      };
      const rows=[0,.47,.91,.956,1];
      for(let i=0;i<14;i++)for(let j=1;j<rows.length;j++){
        const l=fold(i,rows[j-1]),r=fold(i+1,rows[j-1]),u=fold(i+1,rows[j]),v=fold(i,rows[j]);
        const mat=j===3?'straw':'cloth';
        a.quad(mat,l,r,u,v);
        a.quad(mat,l,v,u,r);
      }
    } else {
      const screen=(i:number,y:number,side=0)=>f.p(.42+.216*i+.04*y,y,
        lip-.11+.071*Math.sin(i*.74)+side*.046);
      for(let i=0;i<=4;i++)
        stroke(a,'wood',[screen(i,-.2),screen(i,.64),screen(i,1.05+.065*Math.sin(i+phase))],.036,.022,5);
      for(let j=0;j<15;j++){
        const row=Array.from({length:7},(_,k)=>screen(k===0?-.24:k===6?4.24:k-1,
          .022+.062*j+.028*Math.sin(k*1.5+phase),((k+j)%2?1:-1)));
        stroke(a,j%4?'straw':'wood',row,.038,.03,4);
      }
    }
  }
  if(!mid) {
    jar(a,f,.82,1.47,.63,.255,r,-.135);
    // A hearth surviving just inside the eaves, bedded in the earth.
    const x=bay-1.16,z=deep-1.18;
    if(p.seed%4===0 || (p.kind==='insula' && p.seed%4===2))b.lamp('brazier',f.p(x,.115,z),false,'brazier',.46);
    const ring=(i:number,r:number,y:number) => f.p(x+r*Math.cos(i*pi/6),y,z+r*Math.sin(i*pi/6));
    for(let i=0;i<12;i++){
      const top=R(.12,.214);
      a.tri('charcoal',f.p(x,.105,z),ring(i+1,.48,.06),ring(i,.48,.06),f.p(x,-.1,z));
      a.hexa(i%3?'clay':'limestone',[-.145,top].flatMap(y=>[
        ring(i,.43,y),ring(i,.62,y),ring(i+.91,.61,y),ring(i+.91,.41,y)]),false,true);
    }
  }
}
