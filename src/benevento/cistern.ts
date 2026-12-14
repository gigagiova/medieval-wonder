import * as T from 'three';
import { Builder, DETAIL } from '../builder';
import { Acc, Frame, box, R, voussoirs, withStream } from '../arch/kit';
import { arcadeGeo } from '../shapes';
import { lucerna } from '../lights';
import { registerBasin } from '../waterline';
import { fastTerrain } from '../displace';
import { SITES } from './sites';
import { cisternCastle } from './cistern-castle';
import { markReadable } from './readables';

export const CISTERN = { x0: -1, x1: 1, top: 3, bottom: -4.2, depth: -5.2 };
export function cisternDatum(){
  const {x,z}=SITES.hortusSophiae;
  return fastTerrain(x,z)+.115;
}
const {depth,top,bottom}=CISTERN;
const F=Frame.facade(0,0,1,0,0,1,depth);
function flight(b:Builder,a:Acc) {
  // One plane for the feet. The visible treads are worn down at the centre.
  const p=new T.BufferGeometry();
  p.setAttribute('position',new T.Float32BufferAttribute([
    -1,.025,top,1,.025,top,1,depth+.01,bottom,
    -1,.025,top,1,depth+.01,bottom,-1,depth+.01,bottom
  ],3));
  b.collide(p);
  const walls=new Acc();
  for(const s of [-1,1]){
    box(walls,'rubble',F,s*1.19,2.75,-.65,.195,2.88,3.65,0,true);
    for(let k=0;k<9;k++)box(a,'limestone',F,s*1.175,5.66,2.595-.81*k,.202,.095,.412,.009);
  }
  box(walls,'brick',F,0,4.18,-4.385,1.41,1.44,.223,0,true);
  box(a,'block',F,0,5.67,-4.38,1.38,.104,.181,.01);
  walls.flush(b,true,true);
  if(b.mode==='collide')return;
  const n=26, run=(top-bottom)/n;
  for(let i=0;i<n;i++){
    const z=top-i*run, h=-depth*(1-(i+.66)/n), wear=R(.018,.052);
    const section=(x:number)=>{
      const y=h-wear*(1-x*x);
      return [F.p(x,y-.29,z+.025),F.p(x,y-.29,z-run-.016),F.p(x,y,z-run-.016),
        F.p(x,y,z+.007),F.p(x,y-.026,z+.025)];
    };
    let l=section(-1.03);
    for(const x of [-.48,.11,.54,1.03]) {
      const r=section(x);
      for(let k=1;k<5;k++)a.quad(i%6?'block':'limestone',l[k-1],l[k],r[k],r[k-1],F.p(0,h-.15,z-run*.5));
      l=r;
    }
  }
  // Behind the first riser the paving has a closed vertical edge.
  box(a,'limestone',F,0,5.045,3.04,1.04,.145,.048,0,true);
  voussoirs(a,'brick',F,0,1.99,.95,1.24,-4.24,-4.08);
}

// A pair of low-set barrel vaults. Each course follows the same slightly
// sunken crown. The vault springs directly from the long central arcade.
function vaults(b:Builder,a:Acc){
  for(const side of [-1,1]) {
    const cx=side*3, steps=DETAIL.mid?14:26;
    const arc=(i:number,z:number,dy:number)=>{
      const t=i*Math.PI/steps;
      return F.p(cx+3.04*Math.cos(t),2.12+Math.sin(t)*(2.28+.057*Math.sin(1.7*z+t)+.04*Math.cos(t*3))+dy,z);
    };
    for(let i=0;i<steps;i++)for(let j=0;j<12;j++){
      const z=-4.19-j*1.04, Z=z-1.04;
      a.quad('brick',arc(i,z,0),arc(i+1,z,0),arc(i+1,Z,0),arc(i,Z,0),F.p(cx,6,z));
    }
    for(const z of [-6.87,-10.12,-13.38,-16.24]){
      const f=Frame.facade(0,z,1,0,0,1,depth);
      const point=f.p.bind(f);
      f.p=(x,y,w)=>point(x,2.12+(y-2.12)*.74,w);
      voussoirs(a,'limestone',f,cx,2.12,2.76,3.28,-.135,.135,0,Math.PI,.42);
      box(a,'block',F,side*5.89,1.05,z,.16,1.09,.215,.016);
      box(a,'limestone',F,side*5.82,2.11,z,.22,.119,.28,.01);
    }
  }
}

function chamber(b:Builder,a:Acc){
  const shell=new Acc();
  box(shell,'slab',F,0,-.23,-10.28,6.46,.23,6.23,0,true);
  for(const s of [-1,1]){
    box(shell,'rubble',F,6.23*s,2.3,-10.36,.25,2.43,6.21,0,true);
    box(shell,'brick',F,s*3.53,2.35,-4.425,2.54,2.48,.24,0,true);
  }
  box(shell,'rubble',F,0,2.3,-16.61,6.44,2.46,.255,0,true);
  // Bond the two barrels together above the springing line.
  box(shell,'brick',F,0,3.49,-11.63,.39,1.48,5.12,0,true);
  box(shell,'brick',F,0,3.48,-5.415,.39,1.11,1.05,0,true);
  box(shell,'brick',F,0,4.64,-10.36,6.14,.13,6.12,0,true);
  shell.flush(b,true,true);
  b.geo('brick',arcadeGeo(9.81,3.85,.79,3,2.4,1.57),0,depth-.035,-11.74,Math.PI/2);
  if(b.mode==='collide') return;
  vaults(b,a);
  for(const s of [-1,1]){
    const face=Frame.facade(0,0,0,1,s,0,depth);
    for(let k=0;k<3;k++)voussoirs(a,'brick',face,-8.47-k*3.27,1.54,1.151,1.465,.31,.418,0,Math.PI,.25);
    for(const z of [-7.06,-10.1,-13.36,-16.39]){
      box(a,'block',F,0,.14,z,.5,.162,.47,.018);
      box(a,'limestone',F,0,1.52,z,.481,.115,.49,.009);
    }
    // Rounded waterproof fillet and two brick repair courses.
    for(let i=0;i<16;i++){
      const z=-4.84-i*.737;
      box(a,'brick',F,s*5.95,.202,z,.145,.217,.38,.01);
      box(a,'brick',F,s*5.975,1.17,z,.071,.073,.378,.011);
    }
  }
  // Shallow settling channel along the right aisle. The standing water
  // shares the light model of the surrounding stone, with its own ripple.
  registerBasin('channel',3.93,-11.07,cisternDatum()+depth+.043,1.58,4.14);
  box(a,'pool',F,3.93,.012,-11.07,1.69,.031,4.337,0,true);
  for(const x of [2.22,5.65])for(let j=0;j<13;j++)
    box(a,'limestone',F,x,.055,-7.05-.668*j,.132,.108,.34,.012);
  for(const z of [-6.8,-15.35])for(let i=0;i<6;i++)
    box(a,'limestone',F,2.5+.575*i,.055,z,.29,.11,.137,.009);
  for(let i=0;i<3;i++) {
    const z=-8.27-i*2.44;
    const f=Frame.facade(5.976,0,0,1,-1,0,depth);
    voussoirs(a,'brick',f,z,.93,.297,.5,-.035,.12,0,Math.PI,.17);
    box(a,'limestone',f,z,.76,.085,.32,.053,.27,.011);
  }
}

// A lamp under a scalloped niche, and the dark trace of the vanished
// votive snake. The coils taper into the plaster and share its curvature.
function hollow(b:Builder,a:Acc){
  const cx=-2.61;
  box(a,'plaster',F,cx,1.329,-16.293,.88,1.09,.109,.008);
  box(a,'marble',F,cx,.777,-16.076,.91,.087,.316,.012);
  for(const s of [-1,1])box(a,'brick',F,cx+.697*s,1.22,-16.1,.122,.417,.144,.009);
  voussoirs(a,'brick',F,cx,1.625,.586,.819,-16.31,-16.01,0,Math.PI,.16);
  const path=Array.from({length:44},(_,i)=>{
    const u=i/43,t=u*8.97-.91,r=.124+.245*u;
    return F.p(cx+Math.cos(t)*r,1.487+Math.sin(t)*r,-16.164);
  });
  path.push(F.p(cx-.29,1.91,-16.162),F.p(cx-.196,2.025,-16.162),F.p(cx-.084,2.008,-16.162));
  const line=new T.CatmullRomCurve3(path);
  const ring=(i:number,k:number)=>{
    const u=i/48,t=k*Math.PI/4,p=line.getPoint(u),d=line.getTangent(u);
    const r=.012+.034*Math.sin(u*1.69)+.028*Math.exp(-((u-.97)**2)*1800);
    return p.add(new T.Vector3(-d.y*r*Math.cos(t),d.x*r*Math.cos(t),.036*Math.sin(t)));
  };
  for(let i=0;i<48;i++)for(let j=0;j<8;j++)
    a.quad('iron',ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j),line.getPoint((i+.5)/48));
  for(const [x,y,z] of [[cx+.42,.87,-15.91],[-.79,1.11,-7],[5.1,.18,-6.82],[2.24,.18,-13.92],[.83,3.73,.65]]){
    if(x<0&&z>-10 || z>0)box(a,'limestone',F,x,y-.086,z,.2,.089,.245,.009);
    lucerna(b,x,depth+y,z,0,true);
    b.lamps[b.lamps.length-1].intensity=z>0?.8:1.32;
  }
}
export function buildCistern(b:Builder) {
  const prev=b.absY;
  b.absY=cisternDatum();
  try {
    withStream(760,()=>{
      const a=new Acc();
      flight(b,a);chamber(b,a);
      if(b.mode!=='collide'){
        hollow(b,a);
        a.flush(b,false,true);
        markReadable('cisterna',-2.61,depth+1.43,-15.935,b.absY!);
      }
    });
    cisternCastle(b);
  } finally { b.absY=prev; }
}
