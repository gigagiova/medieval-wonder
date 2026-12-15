// The lower baths. Reconstructable features include vaulted passages,
// a polygonal pool and raised floors. Individual breaks, repairs and
// surviving vault lengths are hypothetical. See HISTORY.md.
import { Acc, Frame, R, box, withStream } from '../arch/kit';
import { DETAIL, type Builder } from '../builder';
import { brickBay } from '../arch/brick-bay';
import { bathPoint, streetHeight } from './forum-levels';
import { spall } from './forum-masonry';
import { baseHeight } from './geo';

type Knot=[number,number,number]; // position on the bath plan and height
export function bathRanges(b:Builder,hall:Frame){
  const saved=b.absY;
  const solid=new Acc(),skin=new Acc();
  const floor=(u:number,v:number)=>streetHeight(...bathPoint(u,v));
  // Sweep continuously through the bends. The brick bonding courses
  // disappear at a break, exposing a core of aggregate and broken tile.
  function run(knots:Knot[],width=.94,upper=false){
    const points:Knot[]=[];
    for(let j=1;j<knots.length;j++){
      const [x,z,h]=knots[j-1],[X,Z,H]=knots[j],l=Math.hypot(X-x,Z-z);
      const n=Math.ceil(l/.82);
      for(let i=0;i<n;i++){
        const t=i/n,d=Math.sin(t*Math.PI)*(.19*Math.sin(x+z)+.068*Math.cos(i*2.61));
        points.push([x+(X-x)*t-(Z-z)*d/l,z+(Z-z)*t+(X-x)*d/l,
          h+(H-h)*t+(i?R(-.28,.33):0)]);
      }
    }
    points.push(knots[knots.length-1]);
    const faces=points.map(([u,v,h],j)=>{
      const [x,z]=points[Math.max(0,j-1)],[X,Z]=points[Math.min(points.length-1,j+1)];
      const l=Math.hypot(X-x,Z-z),dx=(z-Z)/l,dz=(X-x)/l;
      const base=upper?floor(u,v):baseHeight(...bathPoint(u,v));
      const half=width*R(.45,.59),top=base+Math.max(.22,h),tilt=R(-.105,.105);
      const ring=(a:number,w:number,rake=0)=>[-1,1].map(sign=>{
        const d=sign*(half+w)+tilt*rake;
        return hall.p(u+d*dx,a+rake*sign*.062,v+d*dz);
      });
      // Round off the projecting ends in plan, and draw the final bed
      // inward in two stages. Cap only the actual ends of the range.
      const end=j===0 || j===points.length-1;
      const inset=end ? Math.min(.165,half*.34) : 0;
      const lip=Math.min(.38,(top-base)*.75);
      const rows=[ring(base-.69,.075-inset),ring(top-lip,-inset,.47),
        ring(top-.32*lip,-inset-.059,.74),ring(top,-inset-half*.38,1)];
      if(!end)return [rows];
      const near=points[j===0?1:j-1];
      const shift=hall.p(near[0],0,near[1]).sub(hall.p(u,0,v)).multiplyScalar(.34);
      const shoulder=rows.map(pair=>pair.map((p,i)=>p.clone().add(shift)
        .addScaledVector(hall.x,(i?1:-1)*dx*inset).addScaledVector(hall.z,(i?1:-1)*dz*inset)));
      return j===0?[rows,shoulder]:[shoulder,rows];
    }).flat();
    const strip=faces.map(row=>[...row.map(pair=>pair[0]),...row.map(pair=>pair[1]).reverse()]);
    for(let i=1;i<strip.length;i++){
      const prev=strip[i-1],next=strip[i];
      const core=prev[0].clone().lerp(next[7],.5);
      for(let k=0;k<7;k++)solid.quad('rubble',prev[k],next[k],next[k+1],prev[k+1],core);
      for(const end of [prev,next]){
        if(end!==strip[0] && end!==strip.at(-1))continue;
        for(let k=0;k<3;k++)solid.quad('rubble',end[k],end[k+1],end[6-k],end[7-k],core);
      }
    }
    for(let i=1;i<points.length;i++){
      const [u,v,h]=points[i];
      if(!DETAIL.mid && b.mode!=='collide' && !b.bakedCells && i%3!==0){
        const y=(upper?floor(u,v):baseHeight(...bathPoint(u,v)))+Math.max(.22,h);
        spall(skin,hall.p(u,y-.051,v),R(.12,.32),R(.06,.19),R(.16,.29),Math.floor(391*u+87*v));
      }
    }
    // Debris collects on the toes of breaches, with fragments of the
    // facing tile amongst the pale rubble. Leave the walking bed clear.
    if(!DETAIL.mid && b.mode!=='collide' && !b.bakedCells)withStream(92511+Math.round(points[0][0]*143),()=>{
      for(let i=1;i<points.length;i++) {
        const [u,v,h]=points[i], [x,z]=points[i-1];
        const d=Math.hypot(u-x,v-z);
        const count=h<1.7?6:2;
        for(let j=0;j<count;j++){
          const q=R(-.52,.52),s=(j%2?1:-1)*(width/2+R(.025,.54));
          const a=u+q*(u-x)+s*(v-z)/d,c=v+q*(v-z)-s*(u-x)/d;
          const y=upper?floor(a,c):baseHeight(...bathPoint(a,c));
          if(Math.abs(y-(upper?floor(u,v):baseHeight(...bathPoint(u,v))))>.34)continue;
          const size=R(.058,.204);
          spall(skin,hall.p(a,y-.02,c),size,size*.52,size*.74,Math.floor(1720*a+129*c));
        }
      }
    });
    solid.flush(b,true,true);
    skin.flush(b,false,true);
  }
  // Intrados, extrados, and an irregular fracture through the thick
  // shell. The springings bear on both side walls of each chamber.
  function vault(u:number,U:number,v:number,r:number,h:number,breakage:number){
    const base=baseHeight(...bathPoint((u+U)/2,v));
    const n=DETAIL.mid?20:40;
    const slice=(i:number)=>{
      const t=i/n*Math.PI;
      const rough=.12*Math.sin(t*9+u)+.09*Math.sin(t*17.43);
      const length=U-breakage*Math.sin(t)**1.4+rough*1.73;
      const point=(s:number,d:number)=>hall.p(s,base+h+Math.sin(t)*d,v+Math.cos(t)*d);
      const outer=r+.54+rough*.58;
      const heel=u+rough*.5;
      return [point(heel+.14,r),point(length-.23,r),point(length-.05,r+.063),
        point(length+.02,r+.18),point(length+rough*.6,outer-.125),
        point(length-.22,outer),point(heel+.16,outer),point(heel,outer-.11),point(heel,r+.095)];
    };
    let prev=slice(0);
    for(let i=1;i<=n;i++){
      const next=slice(i);
      const core=prev[0].clone().lerp(next[5],.5);
      for(let k=0;k<prev.length;k++){
        const j=(k+1)%prev.length;
        skin.quad(k===1||k===7?'brick':'rubble',prev[k],prev[j],next[j],next[k],core);
      }
      prev=next;
    }
    skin.flush(b,false,true);
  }
  // A shared springing joins the hall and the stair wall to the gallery
  // above. Model the broken outer skin of the vault too, since it can be
  // seen from the rampart. A breach cuts back from the crown at the
  // northern end. Both lips terminate on the same masonry as the rooms.
  function gallery(u:number,U:number,left:number,right:number,spring:number,rise:number,breach:number){
    const n=DETAIL.mid?12:26,steps=Math.ceil((U-u)/1.3);
    const rib=(k:number,j:number)=>{
      const t=k*Math.PI/n,f=j/steps;
      const bite=Math.max(0,Math.sin(t*1.14-.08));
      const tear=breach*bite**.68+.39*Math.cos(t*6.73+U)+.19*Math.sin(17*t);
      // Preserve the order of the ribs even at the deepest loss.
      const x=u+f*(U-u-tear);
      const y=spring+rise*Math.sin(t)+.061*Math.sin(1.12*x+t*1.7);
      const w=(right-left)*.5,v=left+w-w*Math.cos(t);
      const cover=.53+.11*Math.cos(t*4+x)+.12*Math.sin(3*x+t*7);
      return [hall.p(x,y,v),hall.p(x,y+cover*Math.sin(t),v-cover*Math.cos(t))];
    };
    for(let j=0;j<steps;j++)for(let k=0;k<n;k++){
      const [a,A]=rib(k,j),[c,C]=rib(k+1,j),[d,D]=rib(k+1,j+1),[e,E]=rib(k,j+1);
      const inside=a.clone().lerp(D,.5);
      skin.quad(j%4===0?'brick':'plaster',a,c,d,e,inside);
      skin.quad('rubble',A,C,D,E,inside);
      // Roll both lips back into the vault along a continuous fracture.
      if(j===0 || j===steps-1){
        const near=j===0,mat=near?'brick':'rubble';
        const rim=(p:typeof a,q:typeof a)=>{
          const shift=(near?-1:1)*(.12+.036*Math.sin(p.y*4+p.z));
          return [p,p.clone().lerp(q,.27).addScaledVector(hall.x,shift),
            p.clone().lerp(q,.71).addScaledVector(hall.x,shift*.95),q];
        };
        const l=near?rim(a,A):rim(e,E),r=near?rim(c,C):rim(d,D);
        for(let i=0;i<3;i++)skin.quad(mat,l[i],l[i+1],r[i+1],r[i],inside);
        if(k===0)skin.quad(mat,l[0],l[1],l[2],l[3],inside);
        if(k===n-1)skin.quad(mat,r[0],r[1],r[2],r[3],inside);
      }
      if(k===0)skin.quad('brick',a,e,E,A,inside);
      if(k===n-1)skin.quad('brick',c,C,D,d,inside);
    }
    skin.flush(b,false,true);
  }
  // One continuous course line wraps the lower wing, bridging the
  // partition walls. Its upper edge follows the loss of the floor above.
  function cornice(u:number,U:number,v:number,y:number,depth:number){
    const n=Math.ceil((U-u)/.86);
    const section=(j:number,low:number,thick:number)=>{
      const x=u+(U-u)*j/n;
      const z=v+.082*Math.sin(.86*x)+.046*Math.sin(1.8*x);
      const h=y+low+.048*Math.cos(x*1.32)+.034*Math.cos(2.43*x);
      return [hall.p(x,h,z-thick),hall.p(x,h,z+thick)];
    };
    for(let j=0;j<n;j++){
      const band=(h:number,w:number)=>{
        const [a,c]=section(j,h,w),[d,e]=section(j+1,h,w);
        return [a,d,e,c];
      };
      skin.hexa('brick',[...band(-.27,depth),...band(-.12,depth+.04)],false,true);
      skin.hexa('rubble',[...band(-.12,depth+.04),...band(.04,depth+.095)],false,true);
      if(j%8<6)box(skin,j%5?'rubble':'limestone',hall,u+(U-u)*(j+.5)/n,y+.085,v,(U-u)/n*.51,.12,depth+.027,.053,true);
    }
    skin.flush(b,false,true);
  }
  // Collapse piles follow the lost wall faces. Their earthen core
  // takes the weight of the fallen masonry and collides as one mound.
  function collapse(u:number,v:number,a:number,d:number,h:number,angle:number,upper=false){
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const frame=Frame.facade(...bathPoint(u,v),.316*ca+.948*sa,-.948*ca+.316*sa,
      .948*ca-.316*sa,.316*ca+.948*sa);
    const y=(x:number,z:number)=>{
      const U=u+x*ca-z*sa,V=v+x*sa+z*ca;
      return upper?floor(U,V):baseHeight(...bathPoint(U,V));
    };
    const n=11,crest=frame.p(0,y(0,0)+h,0);
    const ring=Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n;
      const x=a*Math.cos(t)*R(.87,1.11),z=d*Math.sin(t)*R(.84,1.12);
      return [frame.p(x,y(x,z)-.17,z),frame.p(.58*x,y(.58*x,.58*z)+h*R(.28,.62),.58*z)];
    });
    const inside=crest.clone().addScaledVector(frame.y,-h-.34);
    for(let i=0;i<n;i++){
      const [p,q]=ring[i],[r,s]=ring[(i+1)%n];
      solid.quad('rubble',p,r,s,q,inside);
      solid.tri('rubble',q,s,crest,inside);
    }
    solid.flush(b,true,true);
    withStream(50201+Math.floor(49*u),()=>{
      for(let i=0;i<(DETAIL.mid?8:35);i++){
        const t=i*2.4,r=R(.08,1.21),x=a*r*Math.cos(t),z=d*r*Math.sin(t);
        const size=(1.39-r)*R(.14,.4);
        spall(skin,frame.p(x,y(x,z)+h*Math.max(0,1-r)-size*.19,z),
          size,size*R(.39,.82),size*R(.54,1.13),i+Math.floor(71*u));
      }
    });
    skin.flush(b,false,true);
  }
  try{
    b.absY=0;
    withStream(700556,()=>{
      collapse(-9.82,8.4,1.59,.98,.87,1.24,true);
      collapse(-4.68,9.42,1.71,.93,1.18,1.36,true);
      collapse(-1.34,5.21,1.84,.78,.61,.06,true);
      collapse(1.33,17.65,1.68,.82,.86,1.31,true);
      collapse(6.47,17.39,1.93,1.14,1.17,.85,true);
      collapse(15.76,7.74,1.84,.91,.81,-.35,true);
      collapse(26.41,8.53,1.88,.84,.82,.17,true);
      collapse(32.8,18.43,2.79,1.03,1.21,-.25,true);
      collapse(46.13,17.7,2.07,.88,1.18,1.19,true);
      collapse(-9.14,-2.37,1.8,1.44,1.34,-.18);
      collapse(-2.08,-2.61,1.56,1.27,1.2,.46);
      collapse(2.05,-9.17,2.13,1.44,.91,.43);
      collapse(-8.33,-12.49,2.18,1.42,1.55,-.26);
      collapse(6.72,-12.45,2.1,1.53,1.37,.51);
      collapse(13.41,-9.6,2.13,1.38,1.04,-.82);
      collapse(14.19,.27,1.92,1.47,1.37,-.3);
      collapse(26.93,1.32,1.82,1.36,.73,-.36);
      collapse(33.47,-4.17,2.48,1.47,1.41,.59);
      collapse(37.24,-12.08,2.1,1.06,.81,1.48);
      // The surviving two-storey spine. The west face carries one
      // continuous cornice from the southern return to the stair. The
      // upper vault is open at the torn end, above the lower gallery.
      gallery(-11.69,-3.49,4.54,10.62,35.67,2.56,6.62);
      gallery(-11.67,5.54,.16,3.12,30.96,1.03,5.38);
      cornice(-11.79,5.79,2.88,32.34,1.04);
      cornice(-11.7,-3.69,4.52,35.59,.54);
      cornice(-11.67,-5.18,10.76,36.47,.54);
      // Raise the west face from the lower rooms and carry its footing
      // across the scar where the bath floor broke away.
      run([[-11.75,.14,4.76],[-9.41,.25,5.28],[-6.78,.17,4.89],[-5.37,.09,5.38]],1.16);
      run([[-11.66,.1,4.77],[-11.55,1.4,5.6],[-11.62,3.63,5.12]],1.22);
      run([[-11.68,4.91,3.61],[-11.55,7.34,5.81],[-11.68,9.61,4.63],[-11.63,10.68,4.07]],1.12,true);
      // Common backing to the broken range on either side of the
      // stair. The thick foot still reads below the standing columns.
      run([[2.05,4.2,1.61],[3.68,3.53,5.36],[5.49,3.28,4.71],[7.61,3.72,5.07]],1.01);
      run([[10.83,3.57,4.39],[13.4,3.01,4.67],[16.54,2.95,3.84]],.97);
      run([[20.53,2.82,2.83],[23.24,2.62,4.31],[25.71,2.69,3.36],[29.88,2.84,4.94]],.93);
      run([[29.86,2.76,4.94],[32.32,2.41,3.42],[34.39,2.64,2.29],[36.82,2.86,.72]],.94);
      run([[34.59,-1.12,5.2],[34.33,1.13,4.05],[34.39,2.65,2.28]],.92);
      // Bond the transverse rooms into the east bank. Most of the
      // outer wall survives just above the floor along the two scars.
      run([[-11.6,19.42,3.96],[-9.76,19.57,3.12],[-8.7,19.34,2.63],[-6.23,19.4,3.91]],1.08,true);
      run([[-2.17,19.57,2.3],[1.78,19.48,4.56],[4.37,19.58,3.37],[6.44,19.6,2.47],[10.28,19.28,1.95],[12.44,19.46,3.07],[16.6,19.49,1.38]],1.08,true);
      // Only the haunches remain on this side. The two fractures
      // run all the way back to the abutments.
      run([[1.8,16.47,3.62],[2.42,16.51,3.09],[2.94,16.68,1.21]],1.04,true);
      run([[5.32,16.54,.59],[6.45,16.51,1.63]],1.03,true);

      run([[24.71,19.43,.64],[26.89,19.73,2.87],[29.42,19.51,4.31],[32.45,19.68,3.17],[36.82,19.44,1.64]],.94,true);
      // The long room: continuous deep jambs, side cells and an open
      // break in the roof. Leave the passage through both doors free.
      run([[-3.85,-4.41,4.2],[-1.4,-4.23,3.88],[2.95,-4.54,4.64],[4.72,-4.67,1.15]],1.22);
      run([[-3.92,-9.02,3.92],[-1.06,-9.16,4.8],[3.04,-8.96,3.91],[5.56,-9.21,2.14]],1.19);
      vault(-3.9,3.13,-6.7,2.18,3.12,4.54);
      run([[-.32,-4.34,3.73],[-.55,-2.94,2.2],[-.26,-1.04,4.48]],.83);
      run([[2.98,-4.47,3.99],[3.29,-3.01,2.73],[3.21,-1.02,3.52]],.86);
      run([[-2.41,-9.07,3.87],[-2.18,-11.54,3.16]],.82);
      run([[2.84,-9.07,3.65],[2.96,-11.56,4.36]],.9);
      // Broken semicircular head of the western heated room and the
      // narrow flue passages beside it.
      run([[-11.14,-16.53,1.82],[-9.95,-18.51,3.42],[-8.98,-19.21,4.41],
        [-7.33,-20.11,3.55],[-5.75,-19.46,2.34],[-4.8,-17.04,1.24]],1.23);
      run([[-12.93,-11.56,1.46],[-12.1,-14.03,3.59],[-11.07,-15.97,2.43],[-10.66,-17.13,1.82]]);
      run([[-12.16,-14.05,3.49],[-11.02,-13.74,1.3]],.67);
      run([[-4.87,-17.1,1.46],[-3.05,-19.62,2.54],[.46,-19.27,1.32],[2.34,-18.23,.37]],.79);
      run([[5.51,-16.85,1.88],[6.52,-14.3,4.81],[6.28,-11.52,3.89],[5.42,-9.7,2.44]],1.17);
      // Ruined wing in the elbow of the diagonal lane. The two long
      // curves leave a passage onto the foot of the stair.
      run([[6.22,-11.84,4.46],[8.67,-10.38,3.21],[11.38,-8.57,3.86],[13.06,-7.53,1.22]],1.04);
      run([[5.62,-16.98,1.9],[7.21,-16.46,3.79],[10.54,-13.66,4.86],[13.66,-11.83,3.75],[15.8,-10.39,1.21]],1.16);
      run([[10.39,-13.62,4.59],[9.63,-12.45,3.84],[8.57,-10.56,3.16]],.89);
      run([[13.74,-11.73,3.84],[12.56,-9.76,1.05]],.8);
      run([[11.83,-7.9,2.4],[11.46,-5.49,4.31],[11.92,-2.8,3.16],[12.11,-.41,1.52]],1.02);
      run([[11.59,-4.99,4.07],[13.11,-5.66,3],[14.95,-4.32,1.86]],.78);
      // Vaulted rooms and an apse against the retaining masonry.
      run([[13.33,2.61,4.47],[13.66,.36,3.76],[14.73,-1.72,3.49],[16.67,-2.16,2.31]],1.06);
      run([[22.94,2.76,2.08],[23.02,.64,3.02],[22.97,-1.35,2.52]],.81);
      run([[25.21,2.8,3.31],[25.62,.73,3.98],[26.47,-.29,4.27],[27.89,-.4,3.98],[29.01,.57,3.11],[29.71,2.54,4.98]],.97);
      run([[23.16,-9.13,1.6],[21.93,-10.45,2.92],[22.49,-12.48,3.31],[24.42,-13.42,2.03]],1.01);
      run([[25.53,-13.7,3.24],[25.94,-10.43,4.05],[26.53,-7.71,2.87]],.93);
      run([[34.38,-14.23,2.72],[35.42,-16.57,4.86],[37.59,-16.3,3.9],[38.07,-14.39,4.23]],1.23);
      run([[34.43,-5.43,3.82],[36.13,-5.29,4.08],[38,-5.61,3.05]],1.02);
      run([[34.47,-1.5,5.8],[36.47,-1.67,6.03],[38.07,-1.39,6.35]],1.11);
      vault(34.43,38.04,-3.55,1.84,3.01,2.62);
      // Short lateral rooms built against the backs of the arches near
      // the gate. Broken curved returns enclose the stair landings.
      run([[-14.86,1.8,2.5],[-13.34,3.81,4.27],[-11.78,4.25,5.13],[-10.23,3.33,4.12]],1.28);
      run([[-14.72,-3.52,1.34],[-13.58,-2.78,2.85],[-11.04,-3.16,1.2]],.74);
      run([[-10.94,-5.35,1.88],[-9.78,-4.17,3.23],[-8.24,-4.08,2.68]],.92);
      run([[-11.07,-8.05,1.51],[-9.31,-9.22,3.63],[-7.82,-9.09,2.87]],.94);
      run([[5.5,-4.98,1.74],[6.96,-4.47,3.87],[7.29,-1.52,5.51],[7.05,1.82,5.14],[5.8,2.61,4.2]],1.05);
      // High masonry on the outside of the stair, opening onto the old
      // hall. The arched face conceals the long straight stair string.
      const jamb=hall.p(7.16,0,-1.35);
      const f=Frame.facade(jamb.x,jamb.z,.948,.316,-.316,.948);
      const y=baseHeight(...bathPoint(7.16,-1.35));
      // The deformation field works in metres above the footing. Using
      // absolute elevation here used to shear the arch off its coping.
      b.absY=y;
      brickBay(b,f,0,0,-.38,5.02,5.52,1.38,3.11,2.79,'rubble','ruin');
      // Preserve the seeded layout following the former eight jittered corners.
      for(let i=0;i<24;i++)R(0,1);
      b.absY=0;
      // Rooms on the upper level turn around the road as the route
      // narrows. Remain clear of the stair crossings and colonnade.
      run([[-11.74,10.67,4.31],[-12.97,9.51,3.28],[-13.61,8.2,2.02],[-13.04,6.81,1.17],[-11.68,6.61,1.03]],.86,true);
      run([[-6.25,4.7,3.12],[-6.36,5.74,1.21]],.81,true);
      // Taper the broken tip before the walking line through the breach.
      run([[-3.64,10.6,2.32],[-2.63,10.33,1.02],[-2.12,9.71,.28]],.76,true);
      run([[1.79,8.79,1.32],[2.41,9.12,2.13],[3.07,8.72,1.03]],.84,true);
      run([[12.45,16.8,1.63],[11.45,15.92,2.61],[10.16,16.07,2.12],[9.19,17.29,1.01]],.88,true);
      run([[19.37,8.19,1.93],[18.8,6.9,2.69],[18.48,5.41,1.1]],.8,true);
      run([[28.9,9.44,.98],[27.98,8.05,1.94],[28.57,6.42,2.19],[29.74,5.91,1.12]],.91,true);
      run([[37.9,8.83,1.07],[39.35,8.18,2.14],[39.79,7.07,.97]],.81,true);
    });
  } finally { b.absY=saved; }
}
