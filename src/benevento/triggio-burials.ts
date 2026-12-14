import { burialAisle } from './burial-aisle';
import * as THREE from 'three';
import { Builder } from '../builder';
import { Acc, Frame, box, masonry, voussoirs, withStream, R } from '../arch/kit';
import type { MatName } from '../materials';
import { fastTerrain, field } from '../displace';
import { SITES, siteToWorld } from './sites';
import { markReadable } from './readables';
import type { P2 } from './geo';

// A compact reuse of masonry chambers, inspired by the Triggio burial evidence.
// The footprint, access and AD 700 use are authored reconstruction (see HISTORY).
// Local +x runs beneath the nave of the small funerary oratory.
export const TRIGGIO_BURIALS = {
  stairX: -1.25, stairWidth: 1.6, top: -5.2, bottom: 2.0, floor: -5.2,
  hole: { x0: -2.12, x1: -0.38, z0: -5.35, z1: 3.45 },
  entry: { x: -1.25, z: -6.4 },
  chamber: { x: 4.5, z: 1.85 },
} as const;

export function triggioBurialHole(): P2[] {
  const h = TRIGGIO_BURIALS.hole;
  return [[h.x0, h.z0], [h.x1, h.z0], [h.x1, h.z1], [h.x0, h.z1]];
}

/** One horizontal masonry datum; the stair mouth meets the original terrain. */
export function triggioBurialDatum() {
  const C = TRIGGIO_BURIALS;
  const [x, z] = siteToWorld(SITES.triggioBurials, 2.9, -.32);
  return fastTerrain(x, z);
}

const C = TRIGGIO_BURIALS;
const floor = C.floor;
const room = Frame.facade(0, 0, 1, 0, 0, 1, floor);

// Extrados and intrados settle together. Flatten the old crown a little,
// with a stronger list on the house side. Keep the floor datum level.
function section(x: number, dir = 1) {
  const f = Frame.facade(x, 0, 0, 1, dir, 0, floor);
  const point = f.p.bind(f);
  f.p = (u, y, d) => {
    const v = point(u, y, d);
    const sag = Math.max(0, y - 1.25);
    v.y -= sag * (0.115 + 0.038 * Math.cos(v.x * 1.43 + u * 0.6));
    v.z += 0.025 * y * Math.sin(0.87 * v.x + y * 0.71);
    return v;
  };
  return f;
}

function chamber(b: Builder, a: Acc) {
  const shell = new Acc();
  // Sweep the inner face of the barrel. Alternate courses of brick and
  // rubble at the springing. A single shell also supplies collision.
  const profile = [[2.71,-0.14], [2.8,0.54], [2.79,0.72], [2.82,1.23], [2.8,1.38]];
  for (let i = 1; i <= 20; i++) {
    const t = Math.PI * i / 20;
    profile.push([2.8 * Math.cos(t), 1.38 + 2.8 * Math.sin(t)]);
  }
  for (let i = 3; i >= 0; i--) profile.push([-profile[i][0], profile[i][1]]);
  for (let k = 0; k < 12; k++) {
    const f = section(0.9 + 0.6 * k);
    const point = (i: number, z: number) => f.p(profile[i][0], profile[i][1], z);
    for (let i = 1; i < profile.length; i++) {
      const p = point(i, 0);
      const back = p.clone().lerp(f.p(0, 1.38, 0), -0.45);
      shell.quad([1,3,26,28].includes(i) ? 'rubble' : 'brick', p, point(i-1, 0),
        point(i-1, 0.6), point(i, 0.6), back);
    }
  }
  // Two transverse relieving arches, with the joints cut into their faces.
  for (const x of [3.18, 6.08]) {
    const f = section(x);
    voussoirs(a, 'brick', f, 0, 1.38, 2.52, 3.02, -0.19, 0.18, 0, Math.PI, 0.27);
    for (const dir of [-1,1]) {
      box(a, 'rubble', f, dir * 2.77, 0.59, 0, 0.25, 0.73, 0.225);
      box(a, 'block', f, dir * 2.74, 1.29, 0, 0.31, 0.117, 0.29);
    }
  }
  // The short side passage has its own lower arch cut through the
  // western end. Run the returns all the way out to the stair.
  const west = Frame.facade(1.1, 0, 0, 1, 1, 0, floor);
  const east = Frame.facade(7.9, 0, 0, 1, -1, 0, floor);
  box(shell, 'rubble', east, 0, 2.02, -0.22, 3.3, 2.2, 0.22, 0, true);
  box(shell, 'rubble', west, -1.1, 2.02, -0.22, 2.2, 2.2, 0.22, 0, true);
  box(shell, 'rubble', west, 0.92, 0.73, -0.76, 0.18, 0.92, 0.76, 0, true);
  box(shell, 'rubble', west, 3.1, 2.02, -0.76, 0.2, 2.2, 0.76, 0, true);
  const crown = (i: number, d: number) => west.p(2 + 0.9 * Math.cos(i * Math.PI / 14),
    1.65 + 0.9 * Math.sin(i * Math.PI / 14), d);
  for (let i = 1; i <= 14; i++) {
    const p = crown(i-1, 0), q = crown(i, 0), r = crown(i, -1.52), s = crown(i-1, -1.52);
    const back = p.clone().lerp(west.p(2, 1.65, 0), -1);
    shell.quad('brick', p,q,r,s,back);
    const high = (v: THREE.Vector3) => v.clone().setY(floor + 4.22);
    shell.quad('rubble', p,q,high(q),high(p),west.p(2,2,-1));
    shell.quad('rubble', s,r,high(r),high(s),west.p(2,2,0));
  }
  // The street runs alongside the head of the passage.
  box(shell, 'rubble', west, 2.1575, 4.85, -1.33, 1.0575, 0.68, 0.18, 0, true);
  for (let i=0;i<3;i++) box(a,'block',west,1.46+i*0.72,5.565,-1.32,0.36,0.118,0.22,0.014);
  for (const dir of [-1,1]) {
    const f = Frame.facade(dir > 0 ? 1.1 : -0.42, 0, 0, 1, dir, 0, floor);
    voussoirs(a, 'block', f, 2, 1.65, 0.84, 1.15, -0.13, 0.07);
    for (const s of [-1,1]) masonry(a, 'block', f, 2+s*0.85, s, 0.065,
      Array.from({length:5}, (_, i) => ({y: i*0.35-0.08,h:0.35,width:R(0.28,0.39)})));
  }
  shell.flush(b, true, true);
}

function descent(b: Builder, a: Acc) {
  const n = 26, run = (C.bottom - C.top) / n;
  const left = C.stairX - C.stairWidth / 2, right = C.stairX + C.stairWidth / 2;
  const ramp = new THREE.BufferGeometry();
  ramp.setAttribute('position', new THREE.Float32BufferAttribute([
    left, 0.04, C.top-0.2, right, floor+0.04, C.bottom, right, 0.04, C.top-0.2,
    left, 0.04, C.top-0.2, left, floor+0.04, C.bottom, right, floor+0.04, C.bottom,
  ], 3));
  b.collide(ramp); ramp.dispose();
  // Tuck the sill beneath the earth lip. The opening starts just before
  // the first tread, and the cut edge of the ground has no thickness.
  box(a,'block',room,C.stairX,-floor-0.155,C.top-0.17,0.94,0.136,0.22,0.004);
  // Dish out each nosing on the line of foot traffic.
  for (let i = 0; i < n; i++) {
    const y = -floor * (1-(i+1)/n), z = C.top+i*run;
    const wear = R(0.025,0.068), mid = R(-0.19,0.16);
    const edge = (x:number) => {
      const loss = wear * Math.max(0,1-((x-mid)/0.77)**2);
      const p = (h:number,d:number) => room.p(C.stairX+x,y+h-loss,z+d-loss*0.45);
      return [p(-0.25,0),p(0,0),p(0,run-0.034),p(-0.031,run+0.005),p(-0.29,run+0.012)];
    };
    let prev = edge(-0.96);
    for (const x of [-0.5,mid,0.48,0.96]) {
      const next = edge(x);
      for (let j=1;j<next.length;j++) a.quad('block',prev[j-1],prev[j],next[j],next[j-1],
        room.p(C.stairX,y-0.18,z+0.12));
      prev = next;
    }
  }
  const shell = new Acc();
  box(shell,'soil',room,2.95,-0.23,0.1,5.45,0.23,3.48,0,true);
  box(shell,'rubble',room,-0.35,2.68,3.5,1.99,2.85,0.175,0,true);
  for (const dir of [-1,1]) {
    const f = Frame.facade(C.stairX-dir*1.03,0,0,1,dir,0,floor);
    const end = dir === 1 ? 3.325 : 1.1;
    box(shell,'rubble',f,(end-5.52)/2,2.68,0,(end+5.52)/2,2.85,0.175,0,true);
    for (const y of [1.5,3.54,5.19]) {
      box(a,'brick',f,(end-5.52)/2,y,0.16,(end+5.52)/2,0.085,0.045,0.008);
    }
    const nCap = dir === 1 ? 12 : 9;
    const step = (end+5.52)/nCap;
    for(let j=0;j<nCap;j++) box(a,'block',f,-5.52+step*(j+0.5),5.565,0,
      step*0.5,R(0.097,0.151),0.22,0.014);
    masonry(a,'block',f,-5.5,1,0.184,[{y:4.72,h:0.39,width:0.47},{y:5.11,h:0.38,width:0.43}]);
  }
  for(let j=0;j<3;j++) box(a,'block',room,-1.82+0.61*j,5.56,3.49,0.306,0.119,0.215,0.018);
  shell.flush(b,true,true);
}

// Caps have a separate chipped outline, one sloping arris and a flat writing
// face. The same quarry left very different widths at head and foot.
function lid(a: Acc, f: Frame, material: MatName, from: number, to: number, d: number, y: number) {
  const nick = R(0.075,0.135), cut = R(0.075,0.16);
  const rim = [[from+nick,-d],[from*0.42+to*0.58,-d+R(-0.04,0.02)],
    [to-cut,-d+0.036],[to,-d+cut+0.033],[to-0.018,d-0.092],[to-0.082,d-0.028],
    [(from+to)/2,d+R(-0.016,0.027)],[from+cut,d],[from,d-cut],[from-0.023,-d+nick]];
  const mid = (from+to)/2;
  const inside = f.p(mid,y-0.08,0);
  const rings = rim.map(([x,z])=>{
    const wear = R(0.018,0.048);
    return [f.p(x,y-0.168,z),f.p(x,y-wear,z),
      f.p(x-Math.sign(x-mid)*wear,y,z-Math.sign(z)*wear)];
  });
  rings.forEach((p,i)=>{
    const q = rings[(i+1)%rings.length];
    for(let j=1;j<3;j++) a.quad(material,p[j-1],q[j-1],q[j],p[j],inside);
    a.tri(material,p[2],q[2],f.p(mid,y,0),inside);
  });
}

function graves(b: Builder, a: Acc) {
  const graves = [
    [2.48,0.23,0.04,0.49], [4.68,0.11,-0.1,0.34], [6.84,0.31,-0.045,0.43],
    [2.45,-1.51,-0.068,0.29], [4.54,-1.67,0.049,0.46], [6.76,-1.46,0.12,0.32],
  ];
  for (const [i,[x,z,angle,h]] of graves.entries()) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const f = Frame.facade(x,z,c,-s,s,c,floor);
    f.x.y = R(-0.045,0.045);
    f.z.y = R(-0.045,0.045);
    const d = R(0.38,0.445);
    const proxy = new THREE.BoxGeometry(1.9,h,2*d).rotateY(angle).translate(x,floor+h/2,z);
    b.collide(proxy); proxy.dispose();
    box(a,'rubble',f,0,h/2-0.12,0,0.91,h/2,d-0.041);
    for(const side of [-1,1]) {
      for(const pos of [-0.6,0,0.6])
        box(a,'block',f,pos,h/2-0.118,side*(d-0.064),0.3,h/2,0.082,0.015);
      box(a,'block',f,side*0.926,h/2-0.112,0,0.062,h/2,d,0.008);
    }
    if(i===1 || i===5) {
      const joint = R(-0.28,0.24);
      lid(a,f,'block',-0.982,joint-0.016,d+0.01,h);
      lid(a,f,'block',joint+0.022,0.975,d,h-0.033);
    } else {
      lid(a,f,i===0 || i===4?'marble':'block',-0.993,0.96,d+0.012,h);
    }
    if(i===0) {
      epitaph(a,f,h);
      pot(a,f,-0.75,h,-0.13);
    }
  }
}

// Broken strokes of the formula on the readable. Sub-millimetre relief
// would disappear at eye height, so show the dark fill of the grooves.
function epitaph(a: Acc, f: Frame, y: number) {
  const letters: Record<string,string> = {
    H:'062835',I:'17',C:'200668',R:'6002255348',E:'20066834',Q:'0228866048',
    V:'0727',S:'2003355886',T:'0217',N:'600828',P:'60022553',A:'611834',
    O:'02288660',
  };
  for (const [j,line] of ['HIC REQVIESCIT IN PACE','ORATE PRO EO'].entries()) {
    let x = 0.08-line.length*0.032;
    for (const letter of line) {
      const segments = letters[letter] ?? '';
      const z = j*0.145+R(-0.005,0.005);
      const p = (k:string) => f.p(x+(+k%3)*0.02,y+0.003,z+Math.floor(+k/3)*0.046);
      for(let k=0;k<segments.length;k+=2) {
        const q = p(segments[k]), r = p(segments[k+1]);
        const off = r.clone().sub(q).cross(f.y).setLength(R(0.0035,0.0055));
        a.quad('iron',q.clone().sub(off),q.add(off),r.clone().add(off),r.sub(off),f.p(x,y-1,z));
      }
      x += 0.064;
    }
  }
}

function pot(a: Acc, f: Frame, x: number, y: number, z: number) {
  const path = [[0.056,0],[0.092,0.064],[0.102,0.126],[0.058,0.193],
    [0.052,0.238],[0.063,0.245],[0.063,0.259],[0.045,0.259],[0.045,0.161],[0,0.145]];
  const point = (i:number,j:number) => f.p(x+Math.cos(i*Math.PI/7)*path[j][0],
    y+path[j][1],z+Math.sin(i*Math.PI/7)*path[j][0]);
  for(let i=0;i<14;i++) for(let j=1;j<path.length;j++)
    a.quad('clay',point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1));
}

function details(b: Builder, a: Acc) {
  // A blocked Roman arch in the side wall, rubble pushing through the
  // remnant of lime render above the lamp.
  const wall = Frame.facade(4.57,-2.8,1,0,0,1,floor);
  voussoirs(a,'brick',wall,0,1.28,0.87,1.175,-0.12,0.14);
  for(const dir of [-1,1])
    masonry(a,'block',wall,dir*0.862,dir,0.14,Array.from({length:4},(_,i)=>({
      y:i*0.35-0.092,h:0.35,width:R(0.28,0.39),
    })));
  const patch = Array.from({length:32},(_,i)=>{
    const t=i*Math.PI/16, r=R(0.68,0.98);
    return wall.p(r*Math.cos(t),1.245+r*Math.sin(t),0.069);
  });
  for(let i=0;i<patch.length;i++)
    a.tri('plaster',patch[i],patch[(i+1)%patch.length],wall.p(0,1.25,0.069));
  // A rubbed red cross with splayed terminals.
  for(const [dx,dy,length] of [[0,1,0.31],[0,-1,0.43],[1,0,0.25],[-1,0,0.25]]) {
    const p=(u:number,v:number)=>wall.p(dx*u-dy*v,1.49+dy*u+dx*v,0.073);
    a.quad('clay',p(-0.018,-0.027),p(length,-0.062),p(length,0.054),p(-0.018,0.026));
  }

  // Drifts of small rounded brick and limestone spalls collect at the foot
  // of the retaining walls. Leave the aisle clear.
  for(const [x,z] of [[1.43,-0.46],[3.31,-2.39],[6.29,-2.39],[7.51,2.37],[-1.81,3.04]]) {
    for(let j=0;j<18;j++) {
      const u=x+R(-0.26,0.34),v=z+R(-0.26,0.27),s=R(0.022,0.113);
      const top=room.p(u,s*0.56,v), m = j%3 ? 'block':'brick';
      const ring = Array.from({length:6},(_,k)=>room.p(u+s*Math.cos(k*Math.PI/3),
        s*R(0.06,0.29),v+s*0.68*Math.sin(k*Math.PI/3)));
      ring.forEach((p,k)=>{
        const q=ring[(k+1)%6],inside=room.p(u,0,v);
        a.tri(m,p,q,top,inside);
        a.quad(m,p,q,q.clone().setY(floor-0.02),p.clone().setY(floor-0.02),inside);
      });
    }
  }
  // Model the bowls and wicks in the same frame as the stone corbels.
  // Builder.lamp follows the world deformation field, so compensate for it
  // at these rigid, datum-mounted supports.
  for(const [x,y,z,angle,power] of [
    [-1.91,4.64,-2.52,Math.PI/2,0.43],
    [-1.77,1.12,3.08,Math.PI,0.58],
    [1.39,0.88,0.72,Math.PI/2,0.67],
    [4.57,0.97,-2.39,0,0.84],
    [7.57,1.28,1.64,-Math.PI/2,0.71],
  ]) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const f=Frame.facade(x,z,c,-s,s,c,floor+y);
    box(a,'block',f,0,-0.1,-0.15,0.241,0.097,0.312);
    box(a,'brick',f,0,-0.244,-0.23,0.17,0.075,0.223);
    const ring = (i:number,r:number,h:number) => f.p(Math.cos(i*Math.PI/6)*r,h,
      Math.sin(i*Math.PI/6)*r+(i===3 && h>0.015?0.072:0));
    const path=[[0.049,-0.01],[0.078,0.035],[0.067,0.058],[0.025,0.072],[0,0.063]];
    for(let i=0;i<12;i++) for(let j=1;j<path.length;j++) {
      const p=(i:number,j:number)=>ring(i,path[j][0],path[j][1]);
      a.quad('clay',p(i,j-1),p(i,j),p(i+1,j),p(i+1,j-1));
    }
    const wick = f.p(0,0.057,0.123), pos = wick.clone(), delta = new THREE.Vector3();
    for(let i=0;i<5;i++) {
      field(pos.x,pos.y,pos.z,'stone',delta);
      pos.copy(wick).sub(delta);
    }
    b.lamp('oil',pos,wick.y < -2.5,'oil',1.18);
    if(b.mode!=='collide') b.lamps[b.lamps.length-1].intensity=power;
  }
}

export function buildTriggioBurials(b: Builder) {
  const saved = b.absY, datum = triggioBurialDatum();
  b.absY = datum;
  try {
    withStream(7505,()=>{
      const a = new Acc();
      burialAisle(b, false);
      descent(b,a);
      chamber(b,a);
      graves(b,a);
      if(b.mode!=='collide') {
        details(b,a);
        a.flush(b,false,true);
      }
    });
    markReadable('triggioBurials', 2.3, floor + 0.8, 0.8, datum);
  } finally {
    b.absY = saved;
  }
}
