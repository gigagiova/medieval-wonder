import { Vector3, CylinderGeometry } from 'three';
import { Acc, Frame, box, withStream } from '../arch/kit';
import { sweep } from '../arch/carve';
import { DETAIL, type Builder } from '../builder';

// Cori is a visual parallel for the conversion, not a measured plan
// of San Marciano. Keep the smaller footprint and the repaired cella.
const face = Frame.facade(0,0,1,0,0,1);
const front = 5.39;
const outer = 2.49;

function doric(b:Builder, a:Acc, x:number, z:number) {
  // The lower drum is plain. Fluting dies into the neck below a shallow
  // echinus and a square abacus. Wear varies around the circumference.
  const n=DETAIL.mid ? 12 : 40;
  const rings=[
    [-.12,.318],[.074,.315],[.116,.296],[.14,.26],[.18,.25],
    [1.06,.247],[1.14,.245],[2.31,.233],[3.29,.209],[3.32,.208],
    [3.34,.223],[3.375,.213],[3.41,.221],[3.48,.281],[3.52,.294],
  ];
  const phase=x*3.4+z;
  sweep(a,'limestone',rings.map(([y,r],i)=>Array.from({length:n},(_,j)=>{
    const t = j*2*Math.PI/n+.12*phase;
    const flute = !DETAIL.mid && j%2 && i>=6 && i<=8 ? .016 : 0;
    const radius = r-flute+.005*Math.sin(phase+5*t+y)+.003*Math.cos(3*t-y);
    return face.p(x+radius*Math.cos(t),y+.005*Math.sin(phase+3*t),z+radius*Math.sin(t));
  })),false);
  box(a,'limestone',face,x,3.568,z,.325,.077,.324);
  b.collide(new CylinderGeometry(.222,.29,3.75,12).translate(x,1.79,z));
}

// Sweep a weathered stone course along the line of the architrave.
// The short sides return into the front wall rather than ending in air.
function course(a:Acc,f:Frame,from:number,to:number,depth:number) {
  const profile = [
    [3.59,-.232],[3.59,.206],[3.63,.236],[3.835,.238],
    [3.86,.269],[3.907,.27],[3.918,.22],[4.176,.22],
    [4.183,.267],[4.215,.274],[4.256,.349],[4.338,.35],
    [4.38,.315],[4.38,-.25],
  ];
  const count=Math.ceil((to-from)/.44);
  sweep(a,'block',Array.from({length:count+1},(_,i)=>{
    const x=from+(to-from)*i/count;
    return profile.map(([y,d])=>f.p(x,y+.012*Math.sin(x*2.7),depth+d+.008*Math.sin(x*4.9+y)));
  }));
}

export function marcianoTemple(b: Builder) {
  // A squared Roman doorway survives within a later brick repair.
  for(const s of [-1,1]){
    b.box('brick',2.05,4.89,.62,s*2.135,-.53,3.48);
    b.box('limestone',.31,2.92,.78,s*1.067,-.26,3.47);
  }
  b.box('brick',2.41,1.48,.62,0,2.88,3.48);
  b.box('limestone',2.79,.46,.84,0,2.49,3.47);
  b.box('block',2.95,.125,.91,0,2.92,3.47,0,false);

  withStream(1731,()=>{
    const a=new Acc();
    for(const s of [-1,1]){
      doric(b,a,s*.965,front);
      doric(b,a,s*outer,front);
      doric(b,a,s*outer,4.11);
      course(a,Frame.facade(s*outer,0,0,1,s,0),3.51,5.19,0);
    }
    course(a,face,-2.88,2.88,front);
    // Worn triglyphs stand over the supports and between them.
    for(const x of [-outer,-1.74,-.965,0,.965,1.74,outer]){
      if(DETAIL.mid) continue;
      for(const dx of [-.075,0,.075])
        box(a,'limestone',face,x+dx,4.045,front+.231,.033,.138,.036);
    }
    for(const s of [-1,1]){
      const rake=new Frame(new Vector3(0,5.51,5.64),new Vector3(s,-1.23/3.15,0),
        new Vector3(0,1,0),new Vector3(0,0,1));
      for(const x of [.78,2.35]) box(a,'block',rake,x,0,0,.80,.078,.088);
    }
    // A small equal-armed cross on the lintel marks the new use.
    box(a,'bronze',face,0,2.724,3.903,.026,.158,.033);
    for(const s of [-1,1])box(a,'bronze',face,s*.087,2.725,3.902,.068,.026,.032);
    a.flush(b);
  });
}
