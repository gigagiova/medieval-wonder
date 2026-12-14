import { wornEdge } from './worn-stone';
import { bench } from '../arch/bench';
// Upper works are a reconstruction. See PORTICUS.md for the evidence
// for the recorded brick columns and interpretation of the marble arcade, opus spicatum and possible position of the chapel.
import { BoxGeometry, CylinderGeometry, PlaneGeometry, ShapeUtils, Vector2, type Vector3 } from 'three';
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
  bench(b,26-2.18,-6.84,Math.PI/2,3.53,.49,.488,{base:deck});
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
    // The core ends at the outer curve of the brick ring. Continue
    // only the toes under the two springings, up to their actual beds.
    // Caps are inside the paving and returns inside the adjacent course.
    const pier=(from:number,to:number,bottom:number,left?:number,right?:number)=>{
      const centre=base.p(x+.5,(top+bottom)/2,-(from+to)/2);
      const strip=(start:number,end:number,h:number)=>{
        for(const u of [x,x+1]) a.quad('reticulate',base.p(u,bottom,-start),
          base.p(u,bottom,-end),base.p(u,h,-end),base.p(u,h,-start),centre);
      };
      const l=left===undefined?from:from+.31, r=right===undefined?to:to-.31;
      strip(l,r,top);
      if(left!==undefined) strip(from,l,left);
      if(right!==undefined) strip(r,to,right);
      for(const [d,h] of [[from,left??top],[to,right??top]])
        a.quad('reticulate',base.p(x,bottom,-d),base.p(x+1,bottom,-d),
          base.p(x+1,h,-d),base.p(x,h,-d),centre);
    };
    pier(2.56,3.53,-.54,undefined,1.15);
    pier(9.66,10.53,1.38,2.73,3.3);
    pier(14.73,19.4,2.51,4.64);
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
    // Recess the ragged edges into their masonry footings. The cross
    // passages use this same function so their corner vertices coincide.
    if (x===-35 || x===45) x+=.17*wornEdge(z+x);
    if (Math.abs(Math.abs(z)-2.3)<1e-6) z-=Math.sign(z)*.13*(1+wornEdge(x));
    const earth=fastTerrain(...siteToWorld(SITES.quadraginta,x,z))-floor;
    const ramp=Math.max(0,Math.min(1,(x-30)/11))*1.57;
    const blend=Math.min(1,Math.max(0,(-30-x)/5,(x-41)/4));
    return base.p(x,ramp+(earth-.05-ramp)*blend,z);
  };
  // Split the two junctions at the exact corners of each cross passage.
  // Both sides of the seam must round to the same world-space vertices.
  const xs=Array.from({length:81},(_,i)=>i-35);
  for(const x of [8,26])xs.push(x-2.14,x+2.14);
  xs.sort((a,b)=>a-b);
  for(let j=1;j<xs.length;j++)for(let i=0;i<10;i++){
    const x=xs[j-1], X=xs[j];
    const z=-2.3+i*.46;
    const corners=[point(x,z),point(x,z+.46),point(X,z+.46),point(X,z)];
    a.quad('slab',corners[0],corners[1],corners[2],corners[3]);
    // Close the two exposed edges of the approach ramps.
    if((i===0||i===9)&&(x< -30||x>=41)){
      const l=corners[i===0?0:2],r=corners[i===0?3:1];
      a.quad('rubble',l,r,base.p(r.x,-2.55,r.z),base.p(l.x,-2.55,l.z),base.p(x,-2,0));
    }
  }
  for(const [x,end] of [[8,18.6],[26,13.7]]){
    const lo=x-2.14, hi=x+2.14;
    for(let j=1;j<xs.length;j++){
      if(xs[j-1]<lo || xs[j]>hi) continue;
      a.quad('slab',point(xs[j-1],-end-.15),point(xs[j-1],-2.3),
        point(xs[j],-2.3),point(xs[j],-end-.15));
    }
  }
  // Footings continue beneath the two walls down to the uneven ground.
  for(const side of [-1,1])box(a,'rubble',base,5.5,-1.2,2.15*side,35.5,1.24,.54,0,true);
}

// Settlement across the walk, polished hollows at the stair and a few
// deeper losses at the edge. Keep the chapel, inlaid bricks and column
// beds level so the furnishing and surviving pavement still sit on stone.
function wear(x:number,z:number) {
  const fade = (d:number) => Math.min(1, Math.max(0,d));
  const exposed = fade(Math.max(Math.abs(x-14)-3.9,Math.abs(z+1)-1.65))
    * fade(Math.max(Math.abs(x-26)-3,z+3.65,-14.4-z))
    * fade((.76-z)*2);
  const path = z + .73 + .33*Math.sin(x*.43);
  const turn = Math.hypot(x-31.2,(z+4.34)*.4);
  const settle = .023*Math.sin(x*1.38-z*.83) + .014*Math.sin(z*3.2+x*2.5)
    + .011*Math.sin(z*6.7-x*4.8);
  return exposed*(settle-.049*Math.exp(-path*path*1.8)-.034*Math.exp(-turn*turn));
}

// One continuous paving skin, including the half-metre landing at the
// stair head. Build the rolled rim from the boundary of the walking mesh.
const stairHead = 31.52, outer = -6.55, flank = -2.74;
// Where a flag has spalled away, turn the broken stone down into the
// worn hollow. Share the perimeter with the four neighbours.
function wornPocket(a:Acc, corners:Vector3[], random:()=>number) {
  const centre=corners[0].clone().lerp(corners[2],.5);
  const lip:Vector3[]=[];
  for(const [i,p] of corners.entries()){
    const q=corners[(i+1)%4];
    for(const t of [.15+.13*random(),.72+.13*random()])
      lip.push(p.clone().lerp(q,t).lerp(centre,.15+.22*random()));
  }
  const bed=lip.map(p=>{
    const q=p.clone().lerp(centre,.12+.27*random());
    q.y-=.026+.018*random();
    return q;
  });
  centre.y-=.049;
  for(let i=0;i<4;i++){
    const j=2*i, p=corners[i], q=corners[(i+1)%4];
    a.tri('slab',p,lip[j],lip[(j+7)%8]);
    a.quad('slab',p,q,lip[j+1],lip[j]);
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    a.quad('slab',lip[i],lip[j],bed[j],bed[i]);
    a.tri('slab',bed[i],bed[j],centre);
  }
}

function upperPaving(a: Acc) {
  const rand = rng(6121);
  // Denser sampling at the exposed front and the stair return.
  const axis=(start:number, ...runs:[number,number][])=>{
    const values=[start];
    for(const [end,n] of runs){
      for(let i=1;i<=n;i++) values.push(start+(end-start)*i/n);
      start=end;
    }
    return values;
  };
  const xs=axis(-29.5,[23.5,53],[30.5,14],[31,1],[40.5,19]);
  const zs=axis(-19.2,[-6.2,13],[-2.2,10],[2.12,11]);
  const grid=zs.map((row,j)=>xs.slice(0,j<13?68:j<23?69:88).map((x,i)=>{
    let z=row;
    // Stagger the internal diagonals, leaving the return corners fixed.
    if((i>0 && i<67 && j>0 && j<34) || (i>68 && i<87 && j>23 && j<34)){
      x+=(rand()-.5)*.23;
      z+=(rand()-.5)*.21;
    }
    return terrace.p(x,wear(x,z),z);
  }));
  const damage=rng(237);
  for(let j=1;j<grid.length;j++)for(let i=1;i<grid[j-1].length;i++){
    const l=grid[j-1][i-1], r=grid[j-1][i], p=grid[j][i-1], q=grid[j][i];
    const diagonal=rand();
    const broken=(j===24 && [68,69,72,81,85].includes(i))
      || (i===68 && [16,20].includes(j)) || (j===26 && i===74)
      || (j===32 && [4,7,28,49,63,77].includes(i));
    if(broken) wornPocket(a,[l,p,q,r],damage);
    else if(diagonal<.5) a.quad('slab',l,p,q,r);
    else a.quad('slab',p,q,r,l);
  }

  // Plan corner, easing radius and corresponding vertex on the inner walk.
  const plan = [
    [-30,-19.8,.36,0,0], [31,-19.8,.31,67,0],
    [31,outer,.15,67,13], [stairHead,outer,.34,68,13],
    [stairHead,flank,.57,68,23], [41,flank,.54,87,23],
    [41,2.69,.43,87,34], [-30,2.69,.32,0,34],
  ];
  const corners = plan.map(([x,z]) => new Vector2(x,z));
  const rim: Vector3[][] = [];
  // The stair return has lost whole bites of the outer course. Vary
  // the surviving projection by flag, then cut into the mortar beds.
  const riven=rng(775);
  const section = (p: Vector2, tangent: Vector2, anchor: Vector3, corner:boolean,
    offset=0, cleft=0, crumble=0, guide?:Vector3) => {
    const {x,y:z} = p;
    const scuff = .5 + .28*Math.sin(x*2.09+z*1.4) + .22*Math.cos(z*4.7-x*3.6);
    const chip = corner ? 0 : Math.max(0,rand()-.70)/.30;
    const inset = .053*Math.sin(1.36*x+z*2.05) + .028*Math.sin(5.27*x-3.3*z)
      + chip*.11 + offset;
    const w = .075 + .064*scuff + chip*.071;
    const level = wear(x,z) - chip*.057 - crumble*.046;
    const point = (d:number, drop:number) =>
      terrace.p(x-tangent.y*(inset+d*w), level-drop*w, z+tangent.x*(inset+d*w));
    const foot = point(.14,0);
    foot.y = deck-.28;
    const top=point(1,0);
    top.y-=cleft*.037;
    const inner=anchor.clone().lerp(top,.47);
    if(guide){
      if(tangent.y) inner.set(31.22,(guide.y+top.y)*.5,z);
      else inner.set(x,(guide.y+top.y)*.5,-2.32);
    }
    inner.y+=.016*scuff-.014*cleft;
    rim.push([anchor,inner,top,point(.45,.08+cleft*.61),
      point(.12,.31+cleft*.69),point(0,.73+cleft*.58),foot]);
  };
  corners.forEach((p,i) => {
    const next = (i+1)%plan.length;
    const incoming = p.clone().sub(corners[(i+plan.length-1)%plan.length]).normalize();
    const outgoing = corners[next].clone().sub(p).normalize();
    const start = p.clone().addScaledVector(incoming,-plan[i][2]);
    const end = p.clone().addScaledVector(outgoing,plan[i][2]);
    const [, , ,u,v]=plan[i], [, , ,U,V]=plan[next];
    for(let j=0;j<5;j++){
      const t=j/5;
      const left=start.clone().lerp(p,t), right=p.clone().lerp(end,t);
      section(left.lerp(right,t),incoming.clone().lerp(outgoing,t).normalize(),grid[v][u],true);
    }
    const stop = corners[next].clone().addScaledVector(outgoing,-plan[next][2]);
    const n = Math.abs(U-u)+Math.abs(V-v);
    const distance = xs[U]-xs[u] || zs[V]-zs[v];
    for(let j=0;j<n;j++){
      const X=u+j*Math.sign(U-u), Z=v+j*Math.sign(V-v);
      const t=(xs[X]-xs[u]+zs[Z]-zs[v])/distance;
      if(i!==3 && i!==4){
        section(end.clone().lerp(stop,t),outgoing,grid[Z][X],!j);
        continue;
      }
      // Subdivide only the exposed rim. The inner margin fans from the
      // original vertices so there are no T-junctions in the walk.
      const start=grid[Z][X], finish=grid[Z+Math.sign(V-v)][X+Math.sign(U-u)];
      const phase=riven(), width=i===3?.105:.19;
      const bite=i===4 && [2,3,9,14,15].includes(j);
      const reach=bite ? .135 : -.07-width*phase;
      const lean=(riven()-.5)*.112;
      for(const [u,joint] of [[0,1],[.13,.16],[.36,0],[.72,0],[.91,.28]]){
        const f=(j+u)/n;
        const location=end.clone().lerp(stop,f);
        const fade=Math.min(1,j+u,n-j-u);
        const loss=(reach+lean*(u-.5)+.047*Math.sin(13*f)+joint*.053
          + (riven()-.5)*.047)*fade;
        const anchor=u<.5?start:finish;
        section(location,outgoing,anchor,true,loss,joint*fade,
          (bite?1:phase*.62)*fade,start.clone().lerp(finish,u));
      }
    }
  });
  // Soften abrupt changes at chipped sections without flattening the roll.
  const profile=rim.map((row,i)=>row.map((p,j)=>{
    if(j<2) return p;
    return p.clone().multiplyScalar(.64)
      .addScaledVector(rim[(i+rim.length-1)%rim.length][j],.18)
      .addScaledVector(rim[(i+1)%rim.length][j],.18);
  }));
  profile.forEach((row,i) => {
    const next=profile[(i+1)%profile.length];
    for(let j=0;j<row.length-1;j++)
      a.quad('slab',row[j],next[j],next[j+1],row[j+1]);
  });
  const ring=profile.map(row=>row[row.length-1]);
  const faces=ShapeUtils.triangulateShape(ring.map(p=>new Vector2(p.x,p.z)),[]);
  for(const [i,j,k] of faces) a.tri('slab',ring[i],ring[j],ring[k],terrace.p(0,0,0));
}

// Sweep the exposed faces of the remaining steps in one flight. The first
// tread beds under the paving one full rise below it. The far side continues
// into the uneven vault wall and meets the approach paving at the foot.
function stairFlight(a: Acc) {
  const zs=[outer,outer+.055,outer+.15,-5.85,-5.17,-4.57,-3.92,-3.33,-2.81,-2.3];
  const bottom=.48;
  const row=(i:number, inset:number, drop:number) => zs.map((z,j)=>{
    const x=stairHead+.5*i;
    const worn=Math.exp(-((z+4.55)**2)*.72);
    const loss=.033*Math.sin(z*3.14+i*2.42)+.065*worn
      + .035*Math.cos(i*.69+z*1.18);
    const lip=.045+.021*worn+.009*Math.cos(i*4.1+z*2);
    const y=deck-i*.18-.013*worn+.005*Math.sin(i*2.73-z);
    return base.p(x-loss-inset*lip,y-drop*lip-(j===0?.051:j===1?.01:0),
      z+(j<2?.026*Math.sin(i*2.54):0));
  });
  const join=(left:Vector3[],right:Vector3[])=>{
    for(let j=1;j<zs.length;j++)
      a.quad('limestone',left[j-1],left[j],right[j],right[j-1]);
    for(const end of [0,zs.length-1]){
      const p=left[end], q=right[end];
      const l=base.p(p.x,bottom,p.z), r=base.p(q.x,bottom,q.z);
      a.quad('limestone',p,q,r,l,base.p(p.x,1,-4.4));
    }
  };
  let prev=row(1,0,0).map(p=>p.setX(30.98));
  for(let i=1;i<=23;i++){
    const back=row(i,1,0), crown=row(i,.31,.12), nose=row(i,0,.75);
    join(prev,back);
    join(back,crown);
    join(crown,nose);
    // The bottom of each riser is also the start of the next tread.
    prev=nose.map((p,j)=>base.p(p.x,i===23?bottom:back[j].y-.18,p.z));
    join(nose,prev);
  }
}

export function porticusTerrace(b:Builder) {
  withStream(4063,()=>{
    const a=new Acc();
    // One longitudinal vault at the foot of the slope. The landward
    // paving rests on transverse supports and then meets the bank.
    const mass=(x0:number,x1:number,z0:number,z1:number,lo:number,hi:number,m:MatName='rubble')=>
      box(a,m,base,(x0+x1)/2,(hi+lo)/2,(z0+z1)/2,(x1-x0)/2,(hi-lo)/2,(z1-z0)/2,0,true);
    galleryFloor(a);
    upperPaving(a);
    stairFlight(a);
    // Backing below the flagstones, set in from the worn drip edge.
    mass(-29.85,40.85,flank+.13,2.56,5.22,deck-.24,'slab');
    bankArches(a);
    for(const [x,end] of [[8,18.6],[26,13.7]]){
      mass(x-2.69,x+2.69,-end-.4,-2.74,4.03,deck-.28);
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
