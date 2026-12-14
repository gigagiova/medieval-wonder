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
    // Carve the figure in the shallow bed inside the moulding. Keep the
    // highest points of the nose and basket just inside the arch.
    let cloak=.056*chest;
    if(chest) {
      const fold=y+.08-.92*x*x-.15*x;
      cloak+=step(chest,.52)*(.012*cos(39*fold)+.005*sin(73*fold));
    }
    depth=max(depth,cloak,.05*oval(u,y-.18,.132,.22));
    const hair=oval(u,v-.046,.229,.284);
    const head=oval(u,v,.176+.037*v,.243);
    if(hair) {
      // Keep curls at the hairline, clear of the eyes and cheeks.
      const locks=step(.74-head,.28);
      depth=max(depth,hair*(.038+locks*(.027+.009*(sin(93*u+4*sin(v*32))+sin(66*v+4*cos(u*23))))));
    }
    if(head) {
      const w=abs(u);
      const brow=v-.018-.08*w;
      let f=.076*sqrt(head)+.004*cos(12*u);
      const eye=swell((w-.074)/.068);
      f-=.021*eye*swell(brow/.052);
      f+=.011*eye*swell((brow+.012)/.025);
      f+=.009*swell((w-.067)/.085)*swell((brow-.045)/.042);
      f+=.006*swell((w-.094)/.063)*swell((v+.042)/.064);
      f+=.018*swell(u/.048)*swell((v+.024)/.122)+.014*swell(u/.062)*swell((v+.072)/.039);
      const mouth=v+.133+.8*u*u;
      f+=swell(u/.079)*(.01*swell(mouth/.046)-.013*swell(mouth/.016));
      f+=.01*swell(u/.078)*swell((v+.19)/.052);
      depth=max(depth,f);
    }
    // Hands cupping a flared basket, fruit and a bound rim.
    const q=y+.305+.54*x*x;
    const r=.265+q*.39;
    if(abs(q)<.16 && a<r) {
      const weave=.004*sin(105*x)*cos(118*q)+.002*sin(118*q);
      const rim=.013*swell((abs(q)-.118)/.038);
      const bowl=(.089-.30*x*x+weave+rim)*step(r-a,.045)*step(.16-abs(q),.04);
      depth=max(depth,bowl);
    }
    if(q>-.04)for(let i=-2;i<=2;i++){
      const fruit=oval(x-i*.106,q-.159-.023*cos(i*3),.078,.065);
      depth=max(depth,(.087-.005*i*i)*sqrt(fruit));
    }
    const hand=oval(a-.258+.28*(y+.39),y+.399-.22*x,.109,.112);
    depth=max(depth,hand*(.083+.007*cos(114*y+49*a)));
  }
  // Lost corners and a slight lean in the bedding.
  const wear=.002*sin(x*43+y*19)*sin(y*37)+.001*sin(x*91-y*115);
  return -.47+(.517+depth+wear*(.18+.82*step(lip-.49,.12)))*step(edge+wear,.052);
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
