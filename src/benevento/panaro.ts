import { PlaneGeometry } from 'three';
import { DETAIL, type Builder } from '../builder';
import { fastTerrain } from '../displace';
import type { TowerSpec } from './fabric';

// An imagined Roman stele reused in the tower. Panaro suggests a basket.
// One continuous cut surface, including the recess, drapery and plaiting.
// Dimensions in metres in the tangent plane of the tower.
const { abs, min, max, sqrt, sin, cos, hypot } = Math;
function swell(q:number) { return max(0,1-q*q)**2; }
function step(d:number,w:number) {
  const t=min(1,max(0,d/w));
  return t*t*(3-2*t);
}
function cut(x:number,y:number) {
  const a = abs(x), u=x+.035-.06*y, v=y-.375+.08*x;
  const oval=(x:number,y:number,r:number,s:number)=>sqrt(max(0,1-(x/r)**2-(y/s)**2));
  // Rounded moulding around a worn arched niche.
  const arch = hypot(x,max(0,y-.204)), lip = max(arch, -y-.12);
  const edge = min(.716-a,.95-abs(y),1.52-abs(y)-a);
  let depth=.07*step(lip-.535,.065)+.039*swell((lip-.63)/.049)
        + .021*swell((lip-.535)/.027)+.022*swell((edge-.061)/.036);
  if(lip<.546) {
    const chest=oval(x,y+.34,.49,.505);
    let cloak=.146*chest;
    if(chest) {
      const fold=y+.08-.92*x*x-.15*x;
      cloak+=step(chest,.52)*(.032*cos(39*fold)+.014*sin(73*fold));
    }
    depth=max(depth,cloak,.126*oval(u,y-.18,.132,.22));
    const hair=oval(u,v-.046,.229,.284);
    const head=oval(u,v,.176+.037*v,.243);
    if(hair) depth=max(depth,.158*hair+.032*hair*(sin(93*u+4*sin(v*32))+sin(66*v+4*cos(u*23))));
    if(head) {
      const w=abs(u);
      const brow=v-.048+.43*w;
      let f=.234*head+.012*cos(12*u);
      f-=.058*swell((w-.076)/.083)*swell(brow/.061);
      f+=.031*swell((w-.067)/.079)*swell((brow-.049)/.043);
      f+=.058*oval(u,v+.025,.036,.102)+.028*oval(u,v+.087,.057,.036);
      f+=.023*oval(u,v+.141,.072,.036)-.022*swell((v+.142)/.022)*swell(u/.076);
      f+=.019*oval(u,v+.20,.081,.066);
      depth=max(depth,f);
    }
    // Hands cupping a flared basket, fruit and a bound rim.
    const q=y+.305+.54*x*x;
    const r=.265+q*.39;
    if(abs(q)<.16 && a<r) {
      const weave=.009*sin(105*x)*cos(118*q)+.006*sin(118*q);
      const rim=.036*swell((abs(q)-.118)/.038);
      const bowl=(.24-.8*x*x+weave+rim)*step(r-a,.031)*step(.16-abs(q),.032);
      depth=max(depth,bowl);
    }
    if(q>-.04)for(let i=-2;i<=2;i++){
      const fruit=oval(x-i*.106,q-.159-.023*cos(i*3),.078,.065);
      depth=max(depth,(.233-.013*i*i)*sqrt(fruit));
    }
    const hand=oval(a-.258+.28*(y+.39),y+.399-.22*x,.109,.112);
    depth=max(depth,hand*(.223+.017*cos(114*y+49*a)));
  }
  // Lost corners and a slight lean in the bedding.
  const wear=.002*sin(x*43+y*19)*sin(y*37)+.001*sin(x*91-y*115);
  return -.47+(.511+depth+wear)*step(edge+wear,.052);
}

/** Bury the entire perimeter in the drum. A rigid relief needs only one
 * ground sample or the slope below the wall shears the face. */
export function panaroRelief(b:Builder,t:TowerSpec) {
  const near=!DETAIL.mid;
  const g=new PlaneGeometry(1.45,1.93,near?76:20,near?100:26);
  const p=g.attributes.position;
  const yaw=Math.atan2(t.visit![0]-t.x,t.visit![1]-t.z);
  const sn=sin(yaw), c=cos(yaw);
  const r=t.radius!*1.04;
  const base=fastTerrain(t.x+r*sn,t.z+r*c)+2.98;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i);
    const u=x+.018*y+.009*sin(17*y), v=y-.028*x+.007*cos(23*x);
    const d=r+cut(x,y);
    p.setXYZ(i,t.x+c*u+sn*d,base+v,t.z-sn*u+c*d);
  }
  g.computeVertexNormals();
  b.addWorld(g,'carvedMarble');
}
