import * as THREE from 'three';
import { DETAIL, type Builder } from '../builder';
import type { GateSpec } from '../benevento/fabric';
import type { MatName } from '../materials';
import { Acc, Frame, box, planks } from './kit';

// Ground-relative dimensions. Keep the underground footing in the collision
// shape, but never subtract its depth twice from the arch or its dressings.
export function gateSize({ main, id }: Pick<GateSpec, 'main' | 'id'>) {
  if (id === 'rufina') return { half: 3.45, radius: 1.56, spring: 3.04, top: 6.92 };
  return main ? { half: 3.5, radius: 1.7, spring: 2.6, top: 9.2 }
              : { half: 2.9, radius: 1.2, spring: 1.7, top: 6.7 };
}

type Quad = (m: MatName, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => void;

// Sweep a single section up the left jamb, over the arch and down the right.
// The intrados, worn arrises, projecting blocks and spandrels share every edge.
// The same contour gives the distant wall its opening and crown.
export function gateSkin(g: GateSpec, far: boolean, quad: Quad) {
  const { half, radius, spring, top } = gateSize(g);
  const f = Frame.facade(g.x, g.z, g.dx, g.dz, -g.dz, g.dx);
  const phase = g.seed % 31;
  const fine = !far && !DETAIL.mid;
  let last: THREE.Vector3[] = [];
  function section(t: number, joint: boolean) {
    // Parameters below zero and above one run down the two jambs.
    const u = Math.max(0, Math.min(1, t)), angle = Math.PI * u;
    const x = -Math.cos(angle), y = Math.sin(angle);
    const v = spring - Math.abs(t-u) * (spring + .8);
    const r = radius + .015*Math.sin(phase + t*19) - .036*y**4;
    const tipX = x*r, tipY = v + y*r;
    const outerX = half * Math.max(-1, Math.min(1, 4*u-2));
    const outerY = v + Math.min(1, 4*u, 4-4*u) * (top - spring + .16*Math.sin(phase+17*u) + .06*Math.cos(53*u));
    const at = (p:number, w:number) => f.p(tipX+(outerX-tipX)*p, tipY+(outerY-tipY)*p, w);
    const span = Math.hypot(outerX-tipX, outerY-tipY);
    const width = (g.main?.56:.41) + .057*Math.sin(phase+t*37) + .1*y**36;
    const proud = joint ? .01 : .087 + .024*Math.cos(phase+t*18);
    const face = (side:number) => {
      if (far) return [at(0,side*1.5), at(1,side*1.5)];
      // The intrados turns into the face of each voussoir on a worn
      // radius. Keep the face itself single stone, including the jambs.
      const front=1.5+proud;
      const wear=.104+.021*Math.sin(phase+23*t+side);
      const pts = [at(0,side*(front-wear)),at(.28*wear/span,side*(front-.29*wear)),
        at(wear/span,side*front),at((width-.051)/span,side*front),at(width/span,side*1.5)];
      const n = fine ? 3 : 2;
      for(let i=1;i<=n;i++) {
        const fraction=i/n;
        const bow=.048*Math.sin(Math.PI*fraction)*Math.cos(phase+5*t+side);
        pts.push(at(THREE.MathUtils.lerp(width/span,1,fraction), side*(1.5+bow)));
      }
      return pts;
    };
    const front = face(1), back = face(-1);
    const row = [...front, ...back.reverse()];
    if (last.length) for (let i=0; i<row.length; i++) {
      const k = (i+1)%row.length;
      const rim = !far && (i<4 || i>=row.length-5);
      quad(rim ? 'limestone' : 'curtain',last[i],row[i],row[k],last[k]);
    }
    last = row;
  }
  const jambs = far ? 1 : g.main ? 8 : 6;
  const arch = far ? 8 : g.main ? 20 : 16;
  for (const [start,count] of [[-1,jambs],[0,arch],[1,jambs]]) {
    for(let i=0;i<count;i++) {
      section(start+i/count,true);
      if(fine) {
        section(start+(i+.12)/count,false);
        section(start+(i+.87)/count,false);
      }
    }
  }
  section(2,true);
}

export function dressGate(b: Builder, g: GateSpec) {
  const a = new Acc();
  // The curtain itself carries Rufina's arch. Only the leaves and
  // fittings are separate from that continuous surface.
  if (g.id !== 'rufina') gateSkin(g,false,(m,p,q,r,s)=>a.quad(m,p,q,r,s));
  const { radius, spring } = gateSize(g);
  const f = Frame.facade(g.x, g.z, g.dx, g.dz, -g.dz, g.dx);
  // Split oak leaves fold back inside the passage. The hinge bands face
  // the traveller on both sides, right up against the jambs.
  for (const side of [-1,1]) {
    const leaf = new Frame(f.p(side*(radius-.075),0,g.id === 'rufina' ? .51 : 1.3),f.z.clone().negate(),f.y,f.x.clone().multiplyScalar(-side));
    planks(a,'wood',leaf,0,radius,-.09,u=>spring-.06+.23*Math.sin(u/radius*1.55),.058,.052,.225);
    if (!DETAIL.mid) for (const y of g.id === 'rufina' ? [.44,1.54,spring-.24] : [.44,spring-.24]) {
      box(a,'iron',leaf,radius*.44,y,.071,radius*.47,.053,.026,.007);
      for(const u of [.13,.45,.81]) box(a,'iron',leaf,u*radius,y,.102,.031,.029,.024,.006);
    }
  }
  a.flush(b);
}

// A continuous, rolled crown. Each cross-section shares the same samples
// on the front, parapet and rear so the field cannot split their seams.
export function wallCrown(width:number, depth:number, h:number, seed:number) {
  const geo = new THREE.BufferGeometry();
  const positions:number[] = [], indices:number[] = [];
  const n = Math.max(2,Math.ceil(width/(DETAIL.mid ? 1.5 : .68)));
  const rows = Math.max(1, Math.ceil(h/(DETAIL.mid ? 2 : .91)));
  const phase = seed % 53;
  const half = depth/2;
  let stride = 0;
  for(let i=0;i<=n;i++) {
    const x = width*(i/n-.5);
    const a = phase + x;
    const y = h*.965 + .21*Math.sin(.94*a) + .09*Math.cos(1.67*a);
    const front = half+.032*Math.cos(2*a);
    const rear = -half+.03*Math.sin(a);
    const section = (z:number,top:number)=>positions.push(x,top,z);
    for(let j=0;j<=rows;j++) section(front, (y-.34)*j/rows);
    section(front-.05,y-.16);
    section(front-.21,y-.042);
    section(.05*Math.sin(a),y+.012);
    section(rear+.23,y-.02);
    section(rear+.049,y-.14);
    for(let j=rows;j>=0;j--) section(rear, (y-.34)*j/rows);
    stride = 2*(rows+1)+5;
    if(i) for(let j=0;j<stride;j++) {
      const l = (i-1)*stride+j, r = (i-1)*stride+(j+1)%stride;
      indices.push(l,l+stride,r+stride,l,r+stride,r);
    }
  }
  for(const end of [0,n]) {
    const center = positions.length/3;
    positions.push(width*(end/n-.5), h*.45, 0);
    for(let i=0;i<stride;i++) {
      const a=end*stride+i, b=end*stride+(i+1)%stride;
      if(end===0) indices.push(center,a,b);
      else indices.push(center,b,a);
    }
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
