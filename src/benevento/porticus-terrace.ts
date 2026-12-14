// Upper works are a reconstruction. See PORTICUS.md for the evidence
// for the recorded brick columns and interpretation of the marble arcade, opus spicatum and possible position of the chapel.
import { BoxGeometry, CylinderGeometry, PlaneGeometry } from 'three';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { jar } from '../arch/workshop';
import { cross } from './petrus-caballi';
import { shaft } from '../arch/carve';
import { tiledGable } from '../arch/roof';
import { rng, type Builder } from '../builder';
import { bracketLantern, ironCrown, lucerna } from '../lights';
import type { MatName } from '../materials';
import { fastTerrain } from '../displace';
import { PORTICUS_FLOOR as floor, SITES, siteToWorld, PORTICUS_DECK as deck } from './sites';

const base = Frame.facade(0,0,1,0,0,1);
const terrace = Frame.facade(0,0,1,0,0,1,deck);

// Two small, eroded islands. Only the tops of the tesserae are exposed.
// Use existing stone materials, no extra texture or per-tile scene objects.
function pavements(b: Builder) {
  const a=new Acc(), rand=rng(7302);
  function tile(m:MatName,x:number,y:number,z:number,w:number,d:number,angle=0) {
    const f=Frame.facade(x,z,Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),y);
    a.quad(m,f.p(-w,0,-d),f.p(-w,0,d),f.p(w,0,d),f.p(w,0,-d));
  }
  for(let i=-23;i<=23;i++)for(let j=-14;j<=14;j++){
    const x=i*.087,z=j*.087;
    const edge=(x/2)**2+(z/1.27)**2+.19*Math.sin(7*x+2*z)+.18*Math.cos(5*z-3*x);
    if(edge>.9+rand()*.23 || rand()<.043)continue;
    const border=Math.abs(j)>=11||Math.abs(i)>=21;
    const r=Math.abs(Math.abs(i)-10)+Math.abs(j);
    const dark=border?Math.abs(j)===12||Math.abs(i)===22:r===9||r===10||r===3;
    const color=dark?'granite':r<3||r===7?'clay':'limestone';
    tile(color,x,.052+rand()*.003,z,.041,.041,(rand()-.5)*.055);
  }
  // Pairs of bricks in a right-angled herringbone repeat.
  for(let i=-8;i<=8;i++)for(let j=-10;j<=10;j++){
    if(i*i/67+j*j/103>rand()*.25+.78)continue;
    const x=14+.41*i,z=-1+.205*j;
    tile('brick',x,deck+.014,z,.14,.07,Math.PI/4);
    tile('clay',x-.205,deck+.014,z+.1025,.14,.07,-Math.PI/4);
  }
  a.flush(b,false,true);
}

// The altar furnishings are conjectural. Reuse the painted orans and the
// two leaves of Psalm 129 from the town's votive chapel.
function sanctuary(b:Builder) {
  const a=new Acc(), f=terrace, rand=rng(4140);
  const furnishing=(m:MatName,x:number,y:number,z:number,w:number,h:number,d:number)=>
    box(a,m,f,26+x,y,z,w/2,h/2,d/2);
  const solid=(x:number,y:number,z:number,w:number,h:number,d:number)=>
    b.collide(new BoxGeometry(w,h,d).translate(26+x,deck+y,z));
  const mural=new PlaneGeometry(4.83,3.22);
  const uv=mural.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setX(i,.003+.744*uv.getX(i));
  b.geo('votive',mural,26,deck+1.97,-13.685,0,false,0,0,true);
  // Lamps hang to either side, leaving the figure and the monk visible.
  for(const s of [-1,1]){
    ironCrown(b,26+s*1.57,deck+2.46,-12.5,deck+3.62);
    // Two low plutei. Twenty inlaid crosses on each, like the reliquary.
    const x=s*1.63, z=-10.53;
    furnishing('limestone',x,.46,z,1.60,.92,.13);
    for(const y of [.08,.86])furnishing('marble',x,y,z,1.62,.13,.24);
    for(const u of [.88,2.36]){
      furnishing('marble',s*u,.53,z,.18,1.06,.23);
      furnishing('marble',s*u,1.06,z,.23,.09,.27);
    }
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const u=x+(i-2)*.255, y=.243+j*.154;
      furnishing('clay',u,y,z+.07,.025,.119,.017);
      furnishing('clay',u,y+.015,z+.071,.103,.026,.018);
    }
    solid(x,.48,z,1.6,.96,.2);
    // Embroidered linen falling over the altar edge.
    furnishing('cloth',s*.46,.79,-11.651,.29,.58,.028);
    for(const y of [.545,.6])furnishing('gilt',s*.46,y,-11.631,.29,.019,.015);
    cross(a,f,26+s*.46,.84,-11.62,.093,'gilt');
  }
  furnishing('cloth',0,1.078,-12.18,1.37,.028,1.04);
  // The open psalter is turned towards a reader standing in the nave.
  for(const s of [-1,1]){
    b.box('wood',.239,.038,.35,25.69+s*.124,deck+1.113,-12.02,0,false,0,-.06*s);
    const page=new BoxGeometry(.231,.037,.328);
    const pos=page.getAttribute('position'), tex=page.getAttribute('uv');
    for(let i=0;i<pos.count;i++){
      const upper=page.getAttribute('normal').getY(i)>.5;
      tex.setXY(i,upper?.875+pos.getX(i)*.95:.76,upper?.5-.24*s-pos.getZ(i)*1.31:.032);
    }
    b.geo('votive',page,25.69+s*.12,deck+1.15,-12.02,0,false,0,-.06*s,true);
  }
  // A little lidded pyxis with a metal rim and cross finial.
  for(const [r,y,h] of [[.133,1.15,.116],[.145,1.217,.019],[.066,1.24,.03]])
    b.geo('bronze',new CylinderGeometry(r,r,h,20),26.31,deck+y,-12.01,0,false);
  cross(a,f,26.31,1.325,-12.01,.066,'gilt');
  // A wall bench opposite the keeper's lamp stand, oil and folded linen.
  furnishing('wood',-2.18,.45,-6.84,.49,.09,3.53);
  for(const z of [-5.36,-8.31])furnishing('limestone',-2.18,.2,z,.39,.42,.31);
  solid(-2.18,.244,-6.84,.49,.488,3.53);
  furnishing('wood',2.09,.81,-7.25,.68,.085,1.85);
  for(const x of [1.87,2.32])for(const z of [-6.5,-8])furnishing('wood',x,.39,z,.088,.79,.088);
  solid(2.09,.425,-7.25,.68,.85,1.85);
  for(let i=0;i<3;i++)furnishing('cloth',2.12+i*.018,.88+.054*i,-6.66,.39,.056,.39);
  jar(a,f,28.2,-7.73,.39,.15,rand,.853);
  for(const z of [-8.81,-9.53])jar(a,f,28.075,z,.58+rand()*.15,.259,rand);
  for(let i=0;i<3;i++)lucerna(b,27.93+.09*(i%2),deck+.857,-6.99-.205*i,-.94,false,i===1);
  a.flush(b,false,true);
}

function chapel(b:Builder) {
  const a=new Acc(), f=terrace;
  const wall=(m:MatName,x:number,y:number,z:number,w:number,h:number,d:number)=>
    box(a,m,f,x,y,z,w/2,h/2,d/2,0,true);
  // A single nave over the eastern return, entered from the colonnade.
  wall('plaster',26,1.87,-14,5.95,3.94,.56);
  for(const side of [-1,1]){
    const x=26+side*2.7;
    wall('rubble',x,.38,-9,.56,.9,10);
    wall('plaster',x,1.47,-9,.51,1.31,10);
    wall('plaster',x,3.5,-9,.51,.7,10);
    for(const [z,d] of [[-13,2],[-9,4.8],[-5,2]])wall('plaster',x,2.64,z,.51,1.06,d);
    wall('rubble',26+side*1.92,1.15,-4,2.13,2.5,.58);
    wall('limestone',26+side*.96,1.1,-4,.27,2.35,.73);
  }
  wall('plaster',26,3.02,-4,5.98,1.65,.59);
  wall('limestone',26,2.27,-4,2.53,.27,.81);
  wall('wood',26,3.05,-3.67,.115,1.06,.11);
  wall('wood',26,3.19,-3.67,.72,.11,.12);
  // Reused altar slab and legs, hanging timber ties.
  for(const side of [-1,1])wall('limestone',26+side*.68,.45,-12.19,.3,.95,.73);
  wall('marble',26,.97,-12.19,2.3,.19,1.04);

  for(const z of [-5,-8.8,-12.5])wall('wood',26,3.65,z,5.7,.23,.2);
  a.flush(b,true,true);
  tiledGable(b,a,10.56,5.92,1.54,26,deck+3.76,-9,Math.PI/2,.4,
    {pitch:.39,course:.65,seg:2,gableMat:'plaster'});
  a.flush(b);
  for(const side of [-1,1]){
    lucerna(b,26+.88*side,deck+1.067,-12.12,side*.52);
    bracketLantern(b,26+side*1.43,deck+1.77,-3.7,0);
  }
  bracketLantern(b,23.55,deck+1.74,-9,Math.PI/2);
  sanctuary(b);
}

// Transverse masonry ribs tie the crown to the hillside. At the ends
// two unequal relieving arches rise with the existing ground. Each ends
// at a cross-wall a few metres in, never a second longitudinal passage.
function bankArches(a:Acc) {
  const top=deck-.27;
  for(const x of [-30,-21,-13,-5,3,11,19,30]){
    const back=x===30?-1:1;
    const pier=(from:number,to:number,bottom:number)=>
      box(a,'reticulate',base,x+.5,(top+bottom)/2,-(from+to)/2,.5,(top-bottom)/2,(to-from)/2,0,true);
    pier(2.56,3.54,-.54);
    pier(9.65,10.54,1.38);
    pier(14.72,19.4,2.51);
    for(const [start,end,sill,rise,curve,count] of [[3.53,9.66,1.15,1.58,2.58,25],[10.53,14.73,3.3,1.34,1.03,19]]){
      const edge=(i:number,offset:number)=>{
        const t=i*Math.PI/count;
        return [start+(end-start)*(.5-.5*Math.cos(t))-offset*Math.cos(t),
          sill+rise*(.5-.5*Math.cos(t))+(curve+offset)*Math.sin(t)];
      };
      const corners=(i:number,ring:boolean)=>{
        const [z,y]=edge(i,ring?0:.31),[z1,y1]=edge(i,.31);
        const l=ring?x-.055:x,r=ring?x+1.055:x+1;
        return [base.p(l,y,-z),base.p(r,y,-z),base.p(r,ring?y1:top,-z1),base.p(l,ring?y1:top,-z1)];
      };
      for(let j=0;j<count;j++)for(const ring of [true,false])
        a.hexa(ring?'brick':'reticulate',[...corners(j,ring),...corners(j+1,ring)],true,true);
    }
    if(x===-30||x===30)
      box(a,'rubble',base,x+.5+back*2.54,2.53,-10,.36,3.17,7.36,0,true);
  }
}

// Build above the survey. The ends of the two short paved approaches
// disappear into the grade outside the portals.
function galleryFloor(a:Acc) {
  const point=(x:number,z:number)=>{
    const earth=fastTerrain(...siteToWorld(SITES.quadraginta,x,z))-floor;
    const ramp=Math.max(0,Math.min(1,(x-30)/11))*1.57;
    const blend=Math.min(1,Math.max(0,(-30-x)/5,(x-41)/4));
    return base.p(x,ramp+(earth-.05-ramp)*blend,z);
  };
  for(let x=-35;x<45;x++)for(let i=0;i<10;i++){
    const z=-2.3+i*.46;
    const corners=[point(x,z),point(x,z+.46),point(x+1,z+.46),point(x+1,z)];
    a.quad('slab',corners[0],corners[1],corners[2],corners[3]);
    // Close the two exposed edges of the approach ramps.
    if((i===0||i===9)&&(x< -30||x>=41)){
      const l=corners[i===0?0:2],r=corners[i===0?3:1];
      a.quad('rubble',l,r,base.p(r.x,-2.55,r.z),base.p(l.x,-2.55,l.z),base.p(x,-2,0));
    }
  }
  // Footings continue beneath the two walls down to the uneven ground.
  for(const side of [-1,1])box(a,'rubble',base,5.5,-1.2,2.15*side,35.5,1.24,.54,0,true);
}

export function porticusTerrace(b:Builder) {
  withStream(4063,()=>{
    const a=new Acc();
    // One longitudinal vault at the foot of the slope. The landward
    // paving rests on transverse supports and then meets the bank.
    const mass=(x0:number,x1:number,z0:number,z1:number,lo:number,hi:number,m:MatName='rubble')=>
      box(a,m,base,(x0+x1)/2,(hi+lo)/2,(z0+z1)/2,(x1-x0)/2,(hi-lo)/2,(z1-z0)/2,0,true);
    galleryFloor(a);
    mass(-30,41,-2.74,2.69,5.22,deck,'slab');
    // The upper walk continues into the unaltered hillside. Its outer
    // courses sit on the vault and its inner edge disappears into grade.
    mass(-30,31,-19.8,-2.74,deck-.28,deck,'slab');
    bankArches(a);
    for(const [x,end] of [[8,18.6],[26,13.7]]){
      mass(x-2.14,x+2.14,-end-.15,-1.97,-.18,0,'slab');
      mass(x-2.69,x+2.69,-end-.4,-2.74,4.03,deck-.28);
    }
    // Bed the treads into the irregular gallery flank (nominally z=-2.73).
    // Carry the same edge out to the side of the approach paving at the foot.
    for(let i=0;i<24;i++){
      const edge=43-i*.5;
      mass(edge-.5,edge,-6.55,-2.3,.48,deck-(23-i)*.18,'limestone');
    }
    mass(-2.16,2.16,-1.32,1.32,-.09,.046,'slab');
    a.flush(b,true,true);
    const f=terrace;
    for(const [i,h] of [2.85,6.5,6.5,4.08,1.17,6.5,6.5,6.5,3.16,1.73,6.5,6.5].entries()){
      const u=-27.5+5.85*i;
      shaft(a,f,u,1.59,h,.398,486+i,h<6.5,'marble');
      b.collide(new BoxGeometry(.84,h,.84).translate(u,deck+h/2,1.59));
      if(h===6.5){
        box(a,'marble',f,u,h,1.59,.69,.134,.69);
        if([1,5,6,10].includes(i)){
          box(a,'marble',f,u+2.925,h+.37,1.59,2.93,.264,.49);
          box(a,'marble',f,u+2.925,h+.69,1.59,2.93,.092,.596);
        }
      }
    }
    // Remaining parapets and robbed wall sections leave the stair and
    // the line from its head to the chapel threshold open.
    for(const [x,w,h] of [[-23,5,.65],[-14,3,.32],[3,4,.48],[16,3,.4],[34,5,.54]]){
      box(a,'rubble',f,x,h/2-.06,2.31,w,h/2+.06,.29);
      b.collide(new BoxGeometry(2*w,h,.54).translate(x,deck+h/2,2.31));
    }
    a.flush(b);
    bracketLantern(b,39.8,4.84,-2.73,Math.PI);
    pavements(b);
    chapel(b);
  });
}
