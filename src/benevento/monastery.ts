import { wornEdge } from './worn-stone';
import { bench } from '../arch/bench';
// Theuderada's house of women, outside the walls. The foundation is attested.
// The plan is conjectural. A modest court of re-used shafts and brick arches
// links the cells to the refectory. No later tracery or paired Gothic columns.
import * as T from 'three';
import type { Builder } from '../builder';
import { registerBasin } from '../waterline';
import { field, fastTerrain, toWorldXZ } from '../displace';
import { placeProp } from '../props';
import { Acc, Frame, box, planks, voussoirs, withStream } from '../arch/kit';
import { arcadeGeo, gable, ringGeo } from '../shapes';
import { bracketLantern, candle, hangingLamp, lucerna } from '../lights';

const X=-37, Z=-49.5, pi=Math.PI;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

const ranges:[number,number,number,number,number,number][]=[
  [X,Z-8.72,0,17.61,5.97,1],
  [X-8.72,Z,pi*.5,17.74,4.96,3],
  [X-2.78,Z+8.72,pi,12.02,5.202,2]
];

// Trace the roofs from the same front elevations as the scene. Keep the
// garth clear on the parchment and leave the church marker to the map.
export function monasteryPlan(){
  const plots:[number,number][][]=[
    [[-21.44,-64.2],[-21.44,-40.6],[-13.2,-40.6],[-13.2,-44],[-9.5,-44],[-9.5,-64.2],
      [-13.17,-64.2],[-14.2,-66.88],[-17,-67.9],[-19.83,-66.81]],
    [[-31.88,-20],[-25.12,-20],[-25.12,-18],[-31.88,-18]],
    [[-12.22,-41.1],[-9.03,-41.1],[-9.03,-29.5],[-12.22,-29.5]]
  ];
  for(const [x,z,ry,w,d] of ranges){
    const f=Frame.facade(x,z,Math.cos(ry),-Math.sin(ry),Math.sin(ry),Math.cos(ry));
    plots.push([[-w/2,0],[w/2,0],[w/2,-d],[-w/2,-d]].map(([u,v]):[number,number]=>{
      const p=f.p(u,0,v);
      return [p.x,p.z];
    }));
  }
  for(let i=0;i<4;i++){
    const c=Math.cos(i*pi/2),s=Math.sin(i*pi/2);
    plots.push([[-8.94,-8.94],[8.94,-8.94],[5.49,-5.49],[-5.49,-5.49]]
      .map(([u,v]):[number,number]=>[X+u*c+v*s,Z-u*s+v*c]));
  }
  return plots;
}

// One continuous soil-bedded wall, turning round the ends of the ranges.
// Share the whole cross-section at each turn, including the weather cap.
function precinct(b:Builder) {
  const line=new T.CatmullRomCurve3([
    [-25.8,-19],[-16,-19.4],[-3,-22.3],[.2,-30],[1.8,-48],[-2.6,-68.8],
    [-6,-73.7],[-27.8,-76.4],[-45,-73.6],[-53.4,-69.1],[-54.48,-50],
    [-54.05,-37.2],[-48.4,-27.3],[-41.1,-22.4],[-31.2,-19]
  ].map(([x,z])=>v(x,0,z)));
  const wall=new Acc();
  let prev:T.Vector3[]=[];
  const count=Math.ceil(line.getLength()/1.12);
  for(let i=0;i<=count;i++){
    const t=i/count, c=line.getPointAt(t), d=line.getTangentAt(t);
    const side=v(d.z,0,-d.x).normalize();
    const h=2.43+.21*Math.sin(.18*i)+.082*Math.sin(.74*i)+.043*Math.sin(i*1.79);
    const r=.38+.04*Math.cos(.34*i);
    const next=[[-1.37,-.62],[-1.15,.38],[-1.02,h*.65],[-.97,h],[-1.11,h+.08],[-.82,h+.19],
      [.11,h+.24],[.91,h+.17],[1.06,h+.06],[1,h],[1.01,h*.54],[1.2,.29],[1.34,-.62]]
      .map(([u,y])=>v(c.x,y,c.z).addScaledVector(side,r*u));
    const centre=v(c.x,1.16,c.z);
    for(let j=0;j<next.length;j++){
      const k=(j+1)%next.length;
      if(i && k)wall.quad(j>=3&&j<9?'block':'rubble',prev[j],next[j],next[k],prev[k]);
      if(!i || i===count)wall.tri('rubble',centre,next[j],next[k],centre.clone().addScaledVector(d,i?-.5:.5));
    }
    prev=next;
  }
  wall.flush(b,true);
  // The gate is offset from the church door so the outer court remains a
  // working space for people bringing alms or waiting for the doorkeeper.
  b.geo('rubble',arcadeGeo(6.6,4.45,1.51,1,2.84,2.27),-28.5,-.3,-19);
  gable(b,6.72,1.77,.66,-28.5,4.01,-19,0,'rubble',.36);
  const art=new Acc();
  for(const s of [-1,1]){
    const f=Frame.facade(-28.5,-19,1,0,0,s);
    voussoirs(art,'brick',f,0,1.97,1.44,1.76,.59,.826);
    box(art,'marble',f,0,3.77,.73,.24,.223,.1,.012);
    box(art,'bronze',f,0,3.77,.848,.02,.16,.025);
    box(art,'bronze',f,0,3.81,.848,.13,.018,.025);
    bracketLantern(b,-28.5+s*2.15,2.18,-19+s*.72,s===1?0:pi);
  }
  art.flush(b);
}

// Mitred roofs. At every hip the two walks use the same edge coordinates.
// A narrow lip turns under each slope, enclosing the timber soffit.
function roof(a:Acc,f:Frame) {
  const strip=(i:number)=>{
    const u=i/12-1;
    const p=(r:number,h:number)=>f.p(u*r,h,6-r);
    return [p(8.94,4.54),p(7.53,4.14),p(6.03,3.73),p(5.51,3.57),p(5.49,3.46),
      p(5.58,3.39),p(6.05,3.53),p(7.53,3.94),p(8.94,4.34)];
  };
  for(let i=0;i<24;i++){
    const left=strip(i),right=strip(i+1);
    for(let j=0;j<left.length;j++) {
      const k=(j+1)%left.length;
      const inner=left[j].clone().lerp(right[k],.5);
      if(j===8)inner.addScaledVector(f.z,.1);
      else if(j===3||j===4)inner.addScaledVector(f.z,-.1);
      else inner.y+=j<3?-.1:.1;
      a.quad(j<5?'roof':'wood',left[j],right[j],right[k],left[k],inner);
    }
    if(i%2===0) {
      const rib=[left[6],right[6],right[8],left[8]].map(p=>p.clone().lerp(left[6],.01));
      for(let k=0;k<4;k+=2)rib[k+1].lerp(rib[k],.78);
      a.hexa('wood',[...rib.map(p=>p.clone().add(v(0,-.132,0))),...rib]);
    }
  }
}

function walk(b:Builder,a:Acc,i:number){
  const [[dx,dz],[nx,nz]]=[[[1,0],[0,1]],[[0,1],[-1,0]],[[-1,0],[0,-1]],[[0,-1],[1,0]]][i];
  const f=Frame.facade(X-6*nx,Z-6*nz,dx,dz,nx,nz);
  roof(a,f);
  // Shared corner shafts, low imposts and shallow bands of Roman brick.
  for(let k=0;k<4;k++){
    const u=-6+3*k, c=f.p(u,0,0), r=k===0?.268:.171+.014*Math.sin(i+5*k);
    const m=(i+k)%3?'marble':'limestone';
    const profile=[[1.44,-.26],[1.38,.17],[1.28,.218],[1.27,.282],[1,.34],[1.022,.82],
      [.873,1.79],[1.11,1.833],[1.12,1.907],[1.34,1.99],[1.39,2.105]];
    b.geo(m,new T.LatheGeometry(profile.map(([s,h])=>new T.Vector2(s*r,h)),14),c.x,0,c.z,0,true,0,0,true);
    box(a,'block',f,u,2.115,0,.328,.115,.346,.015);
    box(a,'marble',f,u,2.218,0,.39,.048,.385,.011);
    const mid=u+1.5;
    voussoirs(a,'brick',f,mid,2.25,1.196,1.425,.116,.265,0,pi,.385);
  }
  // Load bearing arcades are above the player's head. A continuous
  // extrados is much lighter than a separate block mesh per arch.
  const arch=arcadeGeo(12,1.52,.46,4,2.38,.08);
  b.geo('rubble',arch,f.o.x,2.17,f.o.z,Math.atan2(nx,nz),false,0,0,true);
  box(a,'wood',f,0,3.596,0,6.08,.125,.26,.01);
  if(i===1 || i===2){
    for(let k=0;k<=(i===1?4:1);k++){
      const p=f.p(-6+k*3,0,-2.55);
      b.box('wood',.269,4.53,.305,p.x,-.32,p.z,.036*Math.sin(k));
    }
    box(a,'wood',f,i===1?0:-5.36,4.19,-2.55,i===1?8.74:3.5,.16,.154,.014);
  }
}

// Three inhabited ranges. The rear table is kept clear of the entry and
// the sleeping places stand on timber frames along the transverse walls.
function range(b:Builder,a:Acc,x:number,z:number,ry:number,w:number,d:number,doors:number){
  const sin=Math.sin(ry),cos=Math.cos(ry);
  const f=Frame.facade(x,z,cos,-sin,sin,cos);
  const at=(u:number,n:number)=>f.p(u,0,n);
  const solid=(u:number,n:number,width:number,depth:number,h:number)=>{
    const p=at(u,n);
    b.box('rubble',width,h+.42,depth,p.x,-.42,p.z,ry);
  };
  const back=at(0,-d/2);
  b.geo('rubble',arcadeGeo(w,5.03,.65,doors,1.85,2.23),x,-.37,z,ry);
  solid(0,-d,w,.65,4.66);
  for(const s of [-1,1])solid(s*(w-.63)/2,-d/2,.66,d+.22,4.66);
  gable(b,w+.04,d+.61,1.36,back.x,4.48,back.z,ry,'rubble',.38);
  // High shuttered lights on the garden side. Keep light weak through
  // the narrow slits. Tuck the stone jambs into the bowed backing wall.
  const rear=Frame.facade(x,z,cos,-sin,-sin,-cos);
  const n=doors===1?5:doors;
  for(let k=0;k<n;k++){
    const u=w*((k+.47)/n-.5), sill=2.057+.17*Math.sin(k*3.6);
    const out=d+.334;
    box(a,'wood',rear,u,sill+.497,out,.336,.501,.105,.008);
    box(a,'marble',rear,u,sill,out+.046,.531,.085,.167,.014);
    box(a,'block',rear,u,sill+1.017,out+.014,.5,.093,.142,.016);
    for(const s of [-1,1]){
      box(a,'block',rear,u+s*.395,sill+.505,out,.101,.491,.159,.014);
      box(a,'window',rear,u+s*.134,sill+.529,out+.098,.097,.383,.026);
    }
    box(a,'wood',rear,u,sill+.614,out+.127,.256,.033,.039,.006);
    if(k===0)b.lamp('window',rear.p(u,sill+.493,out+.32));
  }
  for(let i=0;i<doors;i++) {
    const step=w/doors, u=-w*.5+(i+.5)*step;
    if(i)solid(u-.5*step,-d/2,.38,d,4.61);
    voussoirs(a,'brick',f,u,1.86,.908,1.165,.235,.39,0,pi,.29);
    for(const s of [-1,1])box(a,'block',f,u+1.07*s,1.84,.322,.21,.086,.118,.014);
    // Open wooden leaf resting against the wall beside its hinge.
    planks(a,'wood',f,u+.952,u+1.837,.032,()=>1.802,.418,.094,.17);
    for(const y of [.402,1.465]) box(a,'iron',f,u+1.397,y,.438,.382,.027,.022);
    const hook=at(u-1.46,.29);
    bracketLantern(b,hook.x,2.04,hook.z,ry);
    box(a,'wood',f,u,3.28,-d*.5,.107,.127,d*.5,.014);
    const lamp=at(u,-d*.54);
    hangingLamp(b,lamp.x,2.48,lamp.z);
    const board=(u:number,n:number,length:number,depth:number,h:number)=>{
      const p=at(u,n);
      b.box('wood',length,.115,depth,p.x,h-.115,p.z,ry);
      for(const s of [-1,1])box(a,'wood',f,u+s*length*.42,.5*h-.122,n,.087,h*.5+.05,.434*depth,.012);
    };
    if(doors===1){
      // Two tables, with a shared passage through the middle.
      for(const s of [-1,1]) {
        board(s*4,-d*.59,5.63,.957,.82);
        const seat=at(s*4,-d*.59+.845);
        bench(b,seat.x,seat.z,ry,5.52,.36,.468);
        for(let k=0;k<5;k++){
          const p=at(4*s+(k-2)*1.11,-d*.59+.186);
          const bowl=new T.LatheGeometry([[0,0],[.08,0],[.147,.064],[.161,.096],[.147,.098],[.114,.061],[.068,.027],[0,.022]]
            .map(([r,h])=>new T.Vector2(r,h)),12);
          b.geo(k%2?'wood':'clay',bowl,p.x,.817,p.z,0,false,0,0,true);
        }
        const wick=at(4*s,-d*.59-.217);
        candle(b,wick.x,.82,wick.z,.272);
        if(b.mode!=='collide'){
          const p=at(s*3.58,-d*.59-.104);
          placeProp(null,'ceramic_pot',p.x,.815,p.z,ry,.63);
        }
      }
    }else{
      board(u-1.283,-d+.998,1.97,.895,.439);
      box(a,'cloth',f,u-1.283,.511,-d+.997,.94,.102,.416,.035);
      box(a,'cloth',f,u-1.936,.658,-d+.997,.201,.105,.336,.048);
      board(u+1.53,-d+.831,1.08,.59,.72);
      const wick=at(u+1.56,-d+.832);
      lucerna(b,wick.x,.727,wick.z,ry+.58);
    }
    // An unadorned timber cross at the head of each room.
    box(a,'wood',f,u,2.29,-d+.341,.061,.665,.062,.008);
    box(a,'wood',f,u,2.46,-d+.364,.42,.064,.063,.008);
    box(a,'bronze',f,u,2.46,-d+.438,.079,.081,.018,.005);
  }
}

function paving(b:Builder) {
  if(b.mode==='collide')return;
  const pos:number[]=[],idx:number[]=[],d=v(0,0,0);
  // The four walks share the same grid, leaving an open square of earth.
  const side=36;
  for(let j=0;j<=side;j++)for(let i=0;i<=side;i++){
    let x=X+(i-18)*.493,z=Z+(j-18)*.493;
    // Break back the walk at the grass and at the outside of the range.
    if (i===0 || i===side || ((i===7 || i===29) && j>=7 && j<=29)) x+=.16*wornEdge(z+i);
    if (j===0 || j===side || ((j===7 || j===29) && i>=7 && i<=29)) z+=.16*wornEdge(x+j);
    field(x,0,z,'ground',d);
    pos.push(x+d.x,d.y+.074+.009*Math.sin(i*3+j*2.34),z+d.z);
  }
  const edge=(a:number,c:number)=>{
    const k=pos.length/3;
    for(const u of [a,c])pos.push(pos[u*3],pos[u*3+1]-.41,pos[u*3+2]);
    idx.push(c,a,k,c,k,k+1);
  };
  for(let i=0;i<side;i++)for(let j=0;j<side;j++){
    if(i>=7&&i<29&&j>=7&&j<29)continue;
    const a=j*(side+1)+i,c=a+1,d=a+side+1,e=d+1;
    idx.push(a,d,c,c,d,e);
    if(!i||i===29&&j>=7&&j<29)edge(a,d);
    if(!j||j===29&&i>=7&&i<29)edge(c,a);
    if(i===35||i===6&&j>=7&&j<29)edge(e,c);
    if(j===35||j===6&&i>=7&&i<29)edge(d,e);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.add(g,'slab',undefined,false,true,true);
  g.dispose();
}

function garth(b:Builder,a:Acc) {
  const f=Frame.facade(X,Z,1,0,0,1);
  // Rain cistern in the garth. The little portico carries
  // the spindle over a wet surface rather than an open cut into terrain.
  b.geo('block',ringGeo(1.146,.817,1.072),X,-.372,Z,0,true,0,0,true);
  b.geo('marble',ringGeo(1.21,.775,.174),X,.614,Z,0,false,0,0,true);
  const [wx,wz]=toWorldXZ(X,Z,[]);
  registerBasin('well',X,Z,fastTerrain(wx,wz)+.357,.817,.817);
  b.geo('pool',new T.CircleGeometry(.855,28).rotateX(-pi/2),X,.357,Z,0,false,0,0,true);
  for(const s of [-1,1]){
    box(a,'wood',f,s*.979,1.561,0,.106,1.035,.105,.012);
    box(a,'iron',f,s*.979,2.057,0,.123,.086,.122,.006);
  }
  box(a,'wood',f,0,2.548,0,1.219,.106,.137,.019);
  b.geo('wood',new T.CylinderGeometry(.104,.103,2.448,12),X,2.055,Z,0,false,0,pi*.5,true);
  box(a,'straw',f,.154,1.165,.084,.017,.877,.016);
  // Lea's swatch follows the rounded lip, with wet folds falling on
  // either side and a little of the linen dipping into the water.
  const fold=(i:number)=>{
    const u=i/16-.5, wave=Math.sin(22*u+.37*Math.sin(10*u));
    const theta=pi+.617+.59*u;
    return [[.658,.338],[.689,.63],[.758,.803],[.837,.822],[1.112,.823],
      [1.204,.809],[1.248,.723],[1.26,.563],[1.263,.346+.063*Math.sin(6*u)]]
      .map(([r,h])=>{
        const rho=r+.026*wave*Math.max(0,.81-h)*2;
        return f.p(rho*Math.cos(theta),h+.013*wave,rho*Math.sin(theta));
      });
  };
  let prev=fold(0);
  for(let i=1;i<=16;i++){
    const next=fold(i);
    for(let k=1;k<next.length;k++){
      a.quad('cloth',prev[k-1],next[k-1],next[k],prev[k]);
      a.quad('cloth',prev[k-1],prev[k],next[k],next[k-1]);
    }
    prev=next;
  }
  if(b.mode!=='collide'){
    placeProp(null,'wooden_bucket_01',X+.328,.776,Z+1.031,.463,.72);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=X+sx*3.64,z=Z+sz*3.72;
      placeProp(null,'shrub_02',x,0,z,sz*2.11,.96);
      placeProp(null,'fern_02',x-.57,0,z+.402,sx*1.8,.8);
      placeProp(null,'nettle_plant',x+.434,0,z-.35,sx*1.41,1.31);
    }
  }
}

// A small burial ground on the far side of the church. Low earth and
// tile, with occasional headstones, leave a path from the side door.
function graves(b:Builder,a:Acc){
  for(const z of [-59.5,-55.7,-45.6,-41.3])for(const x of [-7,-4.9,-2.8]){
    const turn=.13*Math.sin(x+z);
    const f=Frame.facade(x,z,Math.cos(turn),-Math.sin(turn),Math.sin(turn),Math.cos(turn));
    const earth=new T.SphereGeometry(1,14,7).scale(.596,.261,1.193);
    b.geo('soil',earth,x,-.062,z,turn,false,0,0,true);
    box(a,'limestone',f,0,.076,-.98,.289,.27+.087*Math.sin(z*x),.103,.047);
    if(Math.sin(x*2-z*3)>.2){
      box(a,'brick',f,0,.173,-.034,.292,.053,.74,.044);
      box(a,'marble',f,0,.235,-.096,.038,.02,.43,.007);
      box(a,'marble',f,0,.24,-.275,.197,.019,.036,.004);
    }
  }
  b.box('block',1.42,1.156,.915,-3.436,-.347,-50.183,.028);
  b.box('marble',1.61,.124,1.004,-3.436,.785,-50.183,.016);
  const f=Frame.facade(-3.436,-50.183,0,-1,1,0);
  box(a,'wood',f,0,1.142,.105,.066,1.195,.074,.011);
  box(a,'wood',f,0,1.986,.105,.405,.068,.069,.01);
  for(const s of [-1,1])candle(b,-3.568,.912,-50.183+s*.293,.221+s*.062);
}

export function nunnery(b:Builder){
  withStream(686,()=>{
    precinct(b);
    const a=new Acc();
    for(let i=0;i<4;i++)walk(b,a,i);
    for(const plan of ranges)range(b,a,...plan);
    paving(b);
    garth(b,a);
    graves(b,a);
    // Iusta's night lamp hangs from the last shaft by the church door.
    bracketLantern(b,-13.8,2.31,-44.833,-pi/2);
    a.flush(b);
  });
}
