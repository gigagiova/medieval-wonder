import * as THREE from 'three';
import type { Builder } from '../builder';
import { fastTerrain } from '../displace';
import { Acc, Frame, R, box, masonry, voussoirs, withStream } from '../arch/kit';
import type { MatName } from '../materials';
import { markReadable } from './readables';
import type { P2 } from './geo';
import { siteToWorld, type SiteDef } from './sites';

// Reused Roman masonry and intramural burials in the Pacca/S. Pietro quarter.
// Exact AD700 plan, access and depth are reconstruction; see PIAZZA-PACCA.md.
// No cleared parcels: the stair follows the street front of the San Pietro house
// (frame from tools/benevento/anchor_burials.ts; footbridge before the church door).
export const PACCA_SITE: SiteDef = {id:'paccaBurials',name:'Sepulcra Sancti Petri',
  x:-102.979,z:-125.375,rot:2.660187};
export const PACCA = {floor:-3.3,top:-5.2,bottom:2,stairX:-1.25,width:1.6,
  entry:{x:-1.25,z:-6.4},chamber:{x:3.7,z:2.05}} as const;
export const paccaHole = (): P2[] => [[-2.12,-5.35],[-.38,-5.35],[-.38,3.45],[-2.12,3.45]];
export function paccaDatum(){const [x,z]=siteToWorld(PACCA_SITE,PACCA.stairX,PACCA.top);return fastTerrain(x,z);}

const C = PACCA, f = C.floor;
const room = Frame.facade(0, 0, 1, 0, 0, 1, f);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// Shelves of salvaged limestone and small pinched oil lamps. Bend the rim,
// spout and shelf together with the masonry field used for the wick.
function lamp(b: Builder, a: Acc, wall: Frame, x: number, y: number, under = true) {
  box(a, 'block', wall, x, y - .078, .109, .225, .073, .263);
  box(a, 'brick', wall, x, y - .178, .056, .145, .059, .18);
  const at = (r: number, h: number, i: number) => {
    const t = i * Math.PI / 6;
    return wall.p(x + r * Math.sin(t), y + h, .235 + r * Math.cos(t) * (i % 12 ? 1.1 : 1.87));
  };
  const middle = wall.p(x, y + .023, .235);
  const rings = [[.035,-.01],[.068,.019],[.058,.042],[.025,.049],[.02,.034]];
  for (let i = 0; i < 12; i++) {
    const p = (k: number, j: number) => at(rings[k][0], rings[k][1], j);
    for (let k = 0; k < 4; k++)
      a.quad('clay', p(k,i), p(k,i+1), p(k+1,i+1), p(k+1,i), middle);
    a.tri('iron', p(4,i), p(4,i+1), at(0,.031,i), middle);
  }
  b.lamp('oil', wall.p(x,y+.044,.333), under);
}

// Each transverse section follows the same tread and riser profile.
// Sink the middle of each nose where shoes have rounded over the stone.
function stair(a: Acc) {
  const n = 24, run = (C.bottom - C.top) / n;
  for (let i = 0; i < n; i++) {
    const y = f*(i+1)/n, z = C.top+i*run, wear = R(.018,.043);
    const cut = (dx: number) => {
      const dip = wear * Math.exp(-5 * (dx + .106 * Math.sin(i)) ** 2);
      const p = (dy: number, dz: number) => V(C.stairX+dx,y+dy-dip,z+dz+dip*.69);
      return [p(-.18,-.028),p(-.011,-.028),p(0,.013),p(0,run-.039),
        p(-.012,run+.003),p(-.041,run+.021),p(-.196,run+.008)];
    };
    let last = cut(-1);
    for (const dx of [-.57,-.24,.08,.38,.68,1]) {
      const next = cut(dx);
      for (let j = 1; j < next.length; j++)
        a.quad(i===5 || i===19 ? 'slab':'block',last[j-1],last[j],next[j],next[j-1],V(C.stairX,y-.13,z+.12));
      last = next;
    }
  }
  // Street edge. Break the coping at the crossing and drop it down at
  // the mouth to retain the full approach from the lane.
  for (const side of [-1,1]) {
    const wall = Frame.facade(C.stairX+side*1.01,0,0,1,-side,0);
    for (const [start,end] of [[-5.29,-.55],[1.05,3.59]]) {
      let z = start;
      while (z < end) {
        let next = z + R(.48,.95);
        if (next > end-.35) next = end;
        const y = .21+.025*(z+5)+Math.min(.2,(z+5.29)*.18)+R(-.042,.037);
        box(a,'rubble',wall,(next+z)/2,(y-.16)/2,0,(next-z)/2+.025,(y+.16)/2,.155,.019);
        box(a,'block',wall,(next+z)/2,y+.03,0,(next-z)/2,.087,.194,.018);
        z = next;
      }
    }
  }
  for (let i=0;i<4;i++)
    box(a,'slab',room,-1,.0-f,.2423+(i-1.5)*.35,1.28,.115,.183,.007);
}

// A shallow segmental barrel on the two surviving long walls. A brick
// course turns the corner on to the end wall at the springing.
function barrel(a: Acc) {
  const section = (z: number, t: number, depth: number) => {
    const x = 3.72 + 6.23*Math.sin(t);
    const sag = .055*Math.sin(1.7*z+.51*x) - .044*Math.cos(z-2*x);
    return room.p(x+.031*Math.cos(1.88*z+t),6.23*Math.cos(t)-3.45+sag-depth,z);
  };
  for (const [start,end,drop] of [[-2.48,3.64,0],[-2.29,-2.03,.13],[.76,1.07,.112],[3.21,3.52,.14]]) {
    const along = Math.ceil((end-start)/.57);
    const point = (i:number,j:number) => section(start+(end-start)*i/along,-.513+j*.057,drop);
    for (let j=0;j<18;j++) {
      for (let i=0;i<along;i++)
        a.quad('brick',point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),room.p(3.72,9,start));
      if (drop) for (const z of [start,end]) {
        const p=(k:number,d:number)=>section(z,-.513+k*.057,d);
        a.quad('brick',p(j,-.04),p(j+1,-.04),p(j+1,drop),p(j,drop),room.p(3.72,2,(start+end)/2));
      }
    }
  }
}

// Remnants of lime render inside two earlier, blocked arches. Ragged
// margins expose the rubble behind. Kept below the spring of the barrel.
function infill(a: Acc, wall: Frame, x: number, radius: number, spring: number) {
  const h = spring*.69;
  const centre = wall.p(x,h,.051), back = wall.p(x,h,-1);
  const edge = (i:number) => {
    const t=i*Math.PI/19;
    const dx=Math.cos(t)*radius, dy=Math.sin(t)*(Math.sin(t)>0 ? radius+spring-h : h);
    const k=R(.69,1);
    return [wall.p(x+k*dx,h+k*dy,.035),wall.p(x+(k+.036)*dx,h+(k+.036)*dy,-.035)];
  };
  let prev=edge(0), first=prev;
  for (let i=1;i<=38;i++) {
    const next=i===38 ? first : edge(i);
    a.tri('plaster',centre,prev[0],next[0],back);
    a.quad('plaster',prev[0],prev[1],next[1],next[0],back);
    prev=next;
  }
  for (const sign of [-1,1])
    masonry(a,'block',wall,x+radius*sign,sign,.045,Array.from({length:4},(_,i)=>({
      y:i*spring/4,h:spring/4,width:R(.19,.27)
    })));
  voussoirs(a,'brick',wall,x,spring,radius,radius+.237,-.095,.076,0,Math.PI,.136);
}

// A chipped flagstone. Carry the same broken outline around the shoulder
// and a smaller, irregular arris up to the upper bed.
function flag(a: Acc, mat: MatName, face: Frame, x:number, z:number, w:number, d:number, y:number, thick:number) {
  const cuts = [[-1,-.68],[-.86,-1],[.12,-1],[.84,-1],[1,-.77],[1,.74],[.84,1],[-.18,1],[-.83,1],[-1,.76]];
  const top = face.p(x,y,z), core = face.p(x,y-thick*.46,z);
  const ring = cuts.map(([u,v])=>{
    const dx = u*w*.5+R(-.022,.022), dz=v*d*.5+R(-.018,.018);
    const chip=R(.012,.039);
    return [face.p(x+dx,y-thick,z+dz),face.p(x+dx,y-chip,z+dz),
      face.p(x+dx-chip*u,y,z+dz-chip*v)];
  });
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length];
    for (let k=0;k<2;k++) a.quad(mat,p[k],q[k],q[k+1],p[k+1],core);
    a.tri(mat,top,p[2],q[2],core);
  });
}

function cists(b: Builder) {
  const a=new Acc();
  for (const [x,z,angle,height,count] of [[2,.15,.046,.336,1],[4.45,.15,-.074,.29,3],
    [2,-1.35,-.038,.261,2],[4.45,-1.35,.025,.358,1]]) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const grave=Frame.facade(x,z,c,s,-s,c,f);
    grave.x.y=R(-.022,.018);
    grave.z.y=R(-.029,.038);
    flag(a,'rubble',grave,0,0,1.92,.79,height-.093,height);
    for (const sign of [-1,1]) for (let i=-1;i<=1;i++)
      box(a,'block',grave,i*.616,(height-.091)/2,.351*sign,.305,(height-.053)/2,.069,.013);
    for (let i=0;i<count;i++)
      flag(a,'block',grave,(i-(count-1)/2)*1.92/count,0,1.92/count,.836,height,.129);
    if (x===2 && z>0) {
      // Incised cross on the cover nearest the reading point.
      const line=(u:number,v:number,w:number,d:number)=>{
        const p=(dx:number,dz:number)=>grave.p(u+dx*w,height+.003,v+dz*d);
        a.quad('iron',p(-1,-1),p(1,-1),p(1,1),p(-1,1),grave.p(u,0,v));
      };
      line(-.56,0,.164,.012);
      line(-.615,0,.014,.117);
    }
    const col=new THREE.BoxGeometry(1.91,height,.812).rotateY(-angle).translate(x,f+height*.5,z);
    b.collide(col);
    col.dispose();
  }
  // An incomplete run of paving, with the compacted soil showing between slabs.
  for (let i=0;i<9;i++) for (let j=0;j<3;j++) {
    if ((i===2 && j!==0) || (i===6 && j===1)) continue;
    flag(a,'slab',room,-1.63+i*.944+(j%2)*.32,1.26+j*.765,R(.856,.939),R(.702,.754),R(.012,.032),.106);
  }
  for (let i=0;i<118;i++) {
    const x=R(.92,6.47), z=i%3 ? R(-2.28,-1.86) : R(.51,.88);
    const r=R(.018,.11);
    const p=(u:number,v:number)=>room.p(x+u*r,-.014,z+v*r);
    const base=[p(-1,-.4),p(.2,-1),p(1,.5),p(-.54,.84)];
    const tip=room.p(x,r*R(.31,.87),z);
    for(let k=0;k<4;k++) a.tri(i%5?'block':'brick',base[k],base[(k+1)%4],tip,p(0,0));
  }
  a.flush(b,false,true);
}

export function buildPaccaBurials(b: Builder) {
  const datum=paccaDatum(),saved=b.absY;
  b.absY=datum;
  try {
    withStream(71123,()=>{
      const shell=new Acc(), a=new Acc();
      const wall=(x:number,z:number,w:number,d:number,h:number,y=-.18)=>{
        box(shell,'rubble',room,x,(h+y)*.5,z,w*.5,(h-y)*.5,d*.5,0,true);
      };
      wall(-2.3,-.9,.34,9.14,3.44);
      wall(-.2,-2.15,.34,6.35,3.44);
      // Close the cheek of the landing between the stair and the doorway.
      wall(.138,.921,.916,.39,2.92);
      // The raster edge of the rotated stair cut extends beyond the
      // first riser. Return its buried headwall into the lane.
      wall(-1.25,-5.565,2.12,.74,3.28);
      wall(2.15,3.63,9.22,.38,3.67);
      wall(6.8,.4,.4,6.5,2.97);
      wall(3.825,-2.56,6.55,.46,2.97);
      wall(.65,-.625,.4,3.55,2.97);
      wall(.65,2.27,.4,2.46,2.97,2.23);
      // Top closure behind the barrel. Leave full street clearance.
      box(shell,'brick',room,3.61,3.062,.3,3.34,.153,3.28,0,true);
      box(shell,'brick',room,.0,2.81,2.15,.55,.152,1.34,0,true);
      shell.flush(b,true);
      const floor=new Acc();
      box(floor,'soil',room,2.15,-.225,-.9,4.7,.225,4.6,0,true);
      floor.flush(b,true,true);
      const ramp=new THREE.BufferGeometry();
      ramp.setAttribute('position',new THREE.Float32BufferAttribute([
        -2.05,.04,C.top-.2,-.45,f+.04,C.bottom,-.45,.04,C.top-.2,
        -2.05,.04,C.top-.2,-2.05,f+.04,C.bottom,-.45,f+.04,C.bottom],3));
      b.collide(ramp);
      ramp.dispose();
      const bridge=new THREE.BoxGeometry(2.55,.217,1.4).translate(-1,0,.2423);
      b.collideShape(bridge,'slab');
      bridge.dispose();
      stair(a);
      barrel(a);
      const rear=Frame.facade(0,-2.33,1,0,0,1,f);
      infill(a,rear,2.336,.926,1.057);
      infill(a,rear,4.97,.989,.928);
      const end=Frame.facade(6.6,0,0,1,-1,0,f);
      infill(a,end,.56,1.12,1.037);
      for (const x of [.85,6.6]) {
        const wall=Frame.facade(x,0,0,1,x===.85?1:-1,0,f);
        for(const y of [.44,1.81])
          box(a,'brick',wall,x===.85?-.61:.54,y,0,x===.85?1.77:2.93,.078,.081);
      }
      for (const dir of [-1,1]) {
        const door=Frame.facade(dir>0?.85:.45,2.28,0,1,dir,0,f);
        for (const sign of [-1,1])
          masonry(a,'block',door,sign*1.14,sign,.034,Array.from({length:5},(_,i)=>({y:i*.29,h:.29,width:R(.19,.32)})));
        // Flatten the segment beneath the shoulder of the main vault.
        door.y.y=.69;
        voussoirs(a,'brick',door,0,2.08,1.136,1.406,-.246,.068);
      }
      const stairWall=Frame.facade(-2.13,0,0,1,1,0);
      lamp(b,a,stairWall,-2.43,-.48,false);
      lamp(b,a,rear,2.99,.85);
      lamp(b,a,end,1.95,1.21);
      lamp(b,a,Frame.facade(0,3.44,1,0,0,-1,f),1.43,.94);
      a.flush(b);
      cists(b);
    });
    markReadable('paccaBurials',2.0,f+.85,1.3,datum);
  } finally { b.absY=saved; }
}
