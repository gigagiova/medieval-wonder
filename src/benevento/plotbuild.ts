import { bench } from '../arch/bench';
import { cellarium } from './trescene';
import { field, fastTerrain, GROUND_STEP } from '../displace';
import { slump } from '../arch/fall';
import { gardenBeds } from '../arch/garden';
import * as THREE from 'three';
import { rng, DETAIL, type Builder } from '../builder';
import type { MatName } from '../materials';
import { breachedBay, shaft } from '../arch/carve';
import { fuel, jar, stroke } from '../arch/workshop';
import { cart } from '../arch/dress';
import { Acc, Frame, reseedKit, withStream } from '../arch/kit';
import { tiledGable, tiledLeanTo } from '../arch/roof';
import { fragment, collapse } from '../arch/remains';
import type { P2 } from './geo';
import { yardStacks, type PlotPlan, type Hut } from './plotfill';

// Geometry for the open cells' plans (plotfill.ts). Plain, untessellated boxes for the many
// small things (stakes, fences, logs: 12 triangles each); the kit's shingled roofs on the
// huts; the ruins' jagged walls. Collision only for what one cannot walk through.

/** A plain box standing on y (12 triangles). */
function flat(b: Builder, m: MatName, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, collide = false, rx = 0, rz = 0) {
  b.geo(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry, collide, rx, rz, true);
}

export function buildPlan(b: Builder, plan: PlotPlan, seed = 1) {
  const r = rng(seed * 7 + 3);
  const R = (a: number, c: number) => a + (c - a) * r();
  const coll = b.mode === 'collide';
  const fol = new Foliage(r);
  for (const h of plan.huts) hut(b, h);
  const arches=new Acc(), shells=new Acc();
  for (const w of plan.ruins) {
    if(w.open && !w.profile) {
      const c=Math.cos(w.ry),s=Math.sin(w.ry);
      breachedBay(arches,Frame.facade(w.x,w.z,c,-s,s,c,-.3),w.brick?'brick':'rubble',
        w.L,w.h,.71,2.17,w.open/2,Math.floor(w.x*131+w.z*17),coll);
      continue;
    }
    fragment(b,shells,w);
  }
  arches.flush(b,true);
  if(!coll) for(const home of plan.shells){
    if(home.use) cellarium(b,shells,home);
    else collapse(shells,home);
  }
  shells.flush(b);
  if (plan.kiln) kiln(b, plan.kiln.x, plan.kiln.z, plan.kiln.ry, R);
  for (const p of plan.pens) wattle(b, p, 1.15, R);
  if (b.mode !== 'render') for (const t of yardStacks(plan)) {
    b.collide(new THREE.BoxGeometry(t.w,t.h+.12,t.d).rotateY(t.ry).translate(t.x,(t.h-.12)/2,t.z));
  }
  if (coll) return;
  gardenBeds(b, plan.beds, seed);
  // Winter vines are pruned. Keep a bare cordon tied to each run of
  // stakes instead of loose leaf cards and free-floating cut twigs.
  for (const row of plan.vines) {
    const L = Math.hypot(row.b[0] - row.a[0], row.b[1] - row.a[1]);
    if (L < 1.5) continue;
    const ex = (row.b[0] - row.a[0]) / L, ez = (row.b[1] - row.a[1]) / L;
    const spans = Math.ceil(L / 1.74), d = L / spans;
    const wood = new Acc(), mid = DETAIL.mid;
    // Share the rail joints and the vine's elbow with the upright
    // before displacement. Each winter spur starts inside a cane.
    const pt = (along: number, h: number, side = 0) =>
      new THREE.Vector3(row.a[0]+ex*along+ez*side, h, row.a[1]+ez*along-ex*side);
    const joint = (i: number) => pt(i*d, 1.16 + .055*Math.sin(i*1.9+seed), .05*Math.sin(i*2.4));
    for (let i = 0; i <= spans; i++) {
      const t = i*d, post = joint(i);
      const bottom = pt(t+.045*Math.sin(i*1.6), -.32);
      const crown = post.clone().lerp(bottom, -.104-.025*Math.sin(i*2.3));
      stroke(wood, 'wood', [bottom,post,crown], .048, .032, mid ? 4 : 6);
      if (i === spans) break;
      const next = joint(i+1), lean = R(-.14,.14);
      const sag = post.clone().lerp(next, .48);
      sag.y -= .045;
      stroke(wood, 'wood', [post,sag,next], .028, .024, mid ? 4 : 5);
      const root = pt(t+.22+lean, -.32, .12);
      if (mid) {
        stroke(wood, 'wood', [root,pt(t+.13,.79,.09),post], .065, .037, 4);
        continue;
      }
      const head = pt(t+.09,.98,.105);
      stroke(wood, 'wood', [root,pt(t+.16+lean,.19,.14),pt(t+.245,.52,.095),
        pt(t+.12+lean*.4,.74,.15),head,post], .069, .038, 6);
      const elbow = pt(t+.28, post.y+.072, .09);
      const tie = sag.clone().lerp(next, .43);
      const tip = pt(t+d*.88, next.y+.12+lean*.46, -.04);
      stroke(wood, 'wood', [post,elbow,sag,tie,tip], .039, .012);
      stroke(wood, 'wood', [elbow,pt(t+.38,post.y+.19,.13),
        pt(t+.4+lean,post.y+.28,.19)], .021, .009);
      stroke(wood, 'wood', [tie,pt(t+d*.69,tie.y+.14,-.11)], .018, .008);
    }
    wood.flush(b);
  }
  // Tussocks of grass and weeds on the unworked ground.
  if (!DETAIL.mid) for (let i = 0; i < plan.tufts.length; i += 3) {
    const s = plan.tufts[i + 2];
    fol.tuft(plan.tufts[i], plan.tufts[i + 1], .21*s);
  }
  fol.flush(b);
  for (const g of plan.graves) {
    const c = Math.cos(g.ry), s = Math.sin(g.ry);
    if (g.slab) b.box('limestone', 0.75, 0.12, 2.0, g.x, -0.04, g.z, g.ry, false);
    else {
      const m = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
      m.scale(0.42, 0.26, 1.0);
      b.geo('ground', m, g.x, -0.05, g.z, g.ry, false, 0, 0, true);
    }
    // A small stone at the head (the west end).
    if (g.marker) b.box('limestone', 0.36, 0.5, 0.1, g.x - s * 1.05, -0.1, g.z - c * 1.05, g.ry, false, R(-0.08, 0.08));
  }
  if (plan.floor) {
    // A threshing floor: beaten earth ringed and set with flat stones.
    const f = plan.floor;
    b.geo('slab', new THREE.CylinderGeometry(f.r, f.r, 0.14, 22, 1), f.x, 0.0, f.z, R(0, 3), false, 0, 0, true);
    for (let a = 0; a < Math.PI * 2; a += 0.42) flat(b, 'limestone', 1.0, 0.22, 0.34, f.x + Math.cos(a) * (f.r + 0.12), -0.08, f.z + Math.sin(a) * (f.r + 0.12), -a + Math.PI / 2 + R(-0.1, 0.1));
  }
  for (const m of plan.middens) {
    const g = slump(m.r, R(.42, .58));
    b.geo('soil', g, m.x, 0, m.z, R(0, 3), false, 0, 0, true);
    for (let i = 0; i < 3; i++) flat(b, 'wood', 0.05, 0.05, R(0.5, 1.0), m.x + R(-0.5, 0.5), 0.2, m.z + R(-0.5, 0.5), R(0, 3), false, R(-0.4, 0.4));
  }
  const trim=new Acc();
  for (const w of plan.woodpiles) {
    const c = Math.cos(w.ry), s = Math.sin(w.ry);
    if(!DETAIL.mid) {
      fuel(trim,Frame.facade(w.x,w.z,c,-s,s,c),0,0,1.05,.94,.77,r);
      continue;
    }
    for (let i = 0; i < 10; i++) {
      const row = Math.floor(i / 4), col = i % 4;

      const u = (col - 1.5) * 0.24 + row * 0.09;
      flat(b, 'wood', 0.24, 0.24, R(0.84, 1.04), w.x + c * u, -0.025 + row * 0.235, w.z - s * u, w.ry + R(-0.06, 0.06));
    }
  }
  for(const q of plan.carts) withStream(seed+734,()=>{
    const c=Math.cos(q.ry),s=Math.sin(q.ry);
    const f=Frame.facade(q.x,q.z,c,-s,s,c);
    cart(trim,f,0,0,r);
    if(DETAIL.mid) return;
    if(r()<.5) {
      jar(trim,f,-.24,.03,.84,.283,r,.545);
      jar(trim,f,.25,-.12,.58,.181,r,.545);
      jar(trim,f,.25,.21,.39,.115,r,.545);
    } else {
      // Pollard cuttings bundled lengthwise with two willow ties.
      for(let j=0;j<13;j++){
        const y=.62+.129*Math.floor(j/5),z=(j%5-2)*.133;
        stroke(trim,'wood',[f.p(-.76-r()*.14,y,z),f.p(.04,y+.03*r(),z),
          f.p(.75+.27*r(),y+.07*r(),z+.08*r())],.069,.038,6,'straw');
      }
      for(const x of [-.35,.37]) stroke(trim,'straw',[f.p(x,.56,-.3),
        f.p(x,.79,-.33),f.p(x,.97,-.17),f.p(x,.93,.21),f.p(x,.78,.33),f.p(x,.56,.31)],.023);
    }
  });
  trim.flush(b);
  const spoil=new Acc();
  // Broken blocks are sections of split rock, buried at their feet.
  const remnant=(m:MatName,x:number,z:number,base:number,w:number,h:number,d:number,angle:number)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    const f=Frame.facade(x,z,c,-s,s,c,base);
    const n=5, inside=f.p(0,h*.4,0);
    const rim=(top:boolean)=>Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n+(top?.14:0);
      const k=top?.39+.12*Math.sin(i+x):.63;
      return f.p(Math.cos(t)*w*k,top?h*(.88+.25*Math.sin(7*t+x)):0,Math.sin(t)*d*k);
    });
    const lower=rim(false),upper=rim(true);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      spoil.quad(m,lower[i],lower[j],upper[j],upper[i],inside);
      spoil.tri(m,upper[i],upper[j],f.p(.08*w,h*1.14,0),inside);
    }
  };
  for (const sp of plan.spoil) {
    // A sawn drum with a torus or a shaft broken across the flutes.
    // Lower courses sink into the soil. Keep the centre of the pile clear
    // of loose blocks where the shaft stands.
    if (plan.kiln && Math.sin(sp.x*3.2 + sp.z*1.3) > -.28) {
      const ry = sp.ry, h = R(.55,1.26), lean = R(-.15,.15);
      shaft(spoil,Frame.facade(sp.x,sp.z,Math.cos(ry),-Math.sin(ry),Math.sin(ry),Math.cos(ry),-.08),
        0,0,h+.46,.283,Math.floor(142*sp.x+lean*200),true);
      for (let j=0;j<4;j++) {
        const t = j*1.68+ry;
        remnant(j%2?'brick':'marble',sp.x+.72*Math.cos(t),sp.z+.72*Math.sin(t),-.06,.31,.19,.27,t);
      }
      continue;
    }
    // Blocks and broken marble pulled from the ruins, stacked for the builders or the kiln.
    const c = Math.cos(sp.ry), s = Math.sin(sp.ry);
    for (let i = 0; i < 6; i++) {
      const u = R(-0.7, 0.7), v = R(-0.5, 0.5), m: MatName = r() < 0.4 ? 'marble' : 'block';
      remnant(m,sp.x+c*u+s*v,sp.z-s*u+c*v,-.06,R(.35,.74),R(.21,.49),R(.31,.52),R(0,3));
    }
  }
  spoil.flush(b);
}

// Interpolate the deformed ground triangle beneath each tuft. Its
// smooth height alone can be tens of centimetres above the actual
// surface. Use the same diagonal as fabric.ground (a,d,c / c,d,e).
function grassRoot(x:number,z:number) {
  const step=GROUND_STEP;
  const x0=Math.floor(x/step)*step,z0=Math.floor(z/step)*step;
  const u=(x-x0)/step, v=(z-z0)/step;
  const base=new THREE.Vector3(), shift=new THREE.Vector3();
  const sample=(px:number,pz:number,t:number)=>{
    field(px,0,pz,'ground',shift);
    shift.x+=px; shift.z+=pz;
    shift.y+=fastTerrain(shift.x,shift.z);
    base.addScaledVector(shift,t);
  };
  if (u+v<=1) sample(x0,z0,1-u-v);
  else sample(x0+step,z0+step,u+v-1);
  sample(x0+step,z0,Math.min(u,1-v));
  sample(x0,z0+step,Math.min(v,1-u));
  return base;
}

/**
 * Untextured foliage built from thin double-sided blades and leaves (no lumps: a solid clump
 * reads as a rock). One geometry per plot; normals lean upwards so the blades take the sky
 * light as grass does rather than going black on their shaded side.
 */
class Foliage {
  private pos: number[] = [];
  private nor: number[] = [];
  constructor(private r: () => number) {}
  private tri(a: number[], b: number[], c: number[]) {
    // Builder adds the back face of every leaf. Store only the front.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const mx=nx*.45, my=Math.abs(ny)*.45+.75, mz=nz*.45, ml=Math.hypot(mx,my,mz);
    for(const v of [a,b,c]) {this.pos.push(...v);this.nor.push(mx/ml,my/ml,mz/ml);}
  }
  /** Folded grass emerging from one buried crown. Three joined
   * triangles per blade, two blades per tuft at the old face budget. */
  tuft(x: number, z: number, h: number) {
    const r=this.r, base=grassRoot(x,z), angle=r()*Math.PI*2;
    for(let i=0;i<2;i++) {
      const a=angle + i*(2.18+r()*1.48), dx=Math.cos(a), dz=Math.sin(a);
      const rise=h*(.67+.33*r()), reach=rise*(.34+.59*r()), w=.012+r()*.01;
      const point=(u:number,v:number,y:number)=>{
        const px=base.x+dx*u-dz*v, pz=base.z+dz*u+dx*v;
        return [px,base.y+y-fastTerrain(px,pz),pz];
      };
      const left=point(0,-w,-.045), right=point(0,w,-.045);
      const m=point(.27*reach,-.69*w,.64*rise), n=point(.33*reach,.8*w,.6*rise);
      const tip=point(reach,-.13*rise,rise);
      this.tri(left,right,m);
      this.tri(m,right,n);
      this.tri(m,n,tip);
    }
  }
  flush(b: Builder) {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    b.add(g,'leaf',undefined,false,true,true);
    this.pos = []; this.nor = [];
  }
}

/** A timber hut (plank walls, shingled gable), a sunken-floored hut (low walls under a steep roof) or an open shed. */
function hut(b: Builder, h: Hut) {
  reseedKit(h.seed);
  const r = rng(h.seed + 5);
  const R = (a: number, c: number) => a + (c - a) * r();
  const c = Math.cos(h.ry), s = Math.sin(h.ry);
  const at = (u: number, v: number): P2 => [h.x + c * u + s * v, h.z - s * u + c * v];
  const T = 0.14;
  const wall = (u: number, v: number, L: number, H: number, along: boolean) => {
    const [x, z] = at(u, v);
    flat(b, 'wood', along ? L : T, H, along ? T : L, x, -0.3, z, h.ry, true);
  };
  if (h.kind === 'shed') {
    // Back wall and ends of planks, the front open on posts; a lean-to roof of old tiles.
    // Cut each plank wall and post to the same roof pitch. Bury its top
    // halfway in the 8 cm decking, keeping the old boxes for collision.
    const run = h.d + .5, high = h.h + .75, low = h.h - .05;
    const deck = (v:number) => high + (low-high)*(v+run/2)/run;
    const support = (u:number, v:number, w:number, d:number, H:number) => {
      const [x,z] = at(u,v), y = H/2-.3;
      const proxy = new THREE.BoxGeometry(w,H,d);
      const timber = proxy.clone(), p = timber.attributes.position;
      for (let i=0; i<p.count; i++) if (p.getY(i)>0) {
        p.setY(i,deck(v+p.getZ(i))-.04-y);
      }
      timber.computeVertexNormals();
      b.geo('wood',timber,x,y,z,h.ry,true,0,0,true,proxy);
    };
    support(0,-h.d/2,h.w,T,h.h+.75-.8*(-h.d/2+run/2)/run-.08+.3);
    for (const side of [-1,1]) support(side*h.w/2,-h.d/4,T,h.d/2,h.h+.5);
    for (const side of [-1,1]) support(side*(h.w/2-.1),h.d/2-.1,.16,.16,h.h+.3);
    if (b.mode === 'collide') return;
    const acc = new Acc();
    tiledLeanTo(acc, h.w + 0.5, run, high, low, h.x, h.z, h.ry, 0.5);
    acc.flush(b);
    // A manger along the back wall.
    const [mx, mz] = at(0, -h.d / 2 + 0.45);
    flat(b, 'wood', h.w * 0.6, 0.45, 0.5, mx, 0.1, mz, h.ry);
    return;
  }
  const H = h.h;
  const door = R(-h.w / 4, h.w / 4), dw = 0.9;
  wall(0, -h.d / 2, h.w, H + 0.3, true);
  wall(-h.w / 2, 0, h.d, H + 0.3, false);
  wall(h.w / 2, 0, h.d, H + 0.3, false);
  // The front, with its door.
  const l0 = door - dw / 2 + h.w / 2, l1 = h.w / 2 - door - dw / 2;
  if (l0 > 0.1) wall(-h.w / 2 + l0 / 2, h.d / 2, l0, H + 0.3, true);
  if (l1 > 0.1) wall(h.w / 2 - l1 / 2, h.d / 2, l1, H + 0.3, true);
  if (h.kind === 'sunken') {
    // Above the door, the roof comes down low: a plank lintel.
    const [x, z] = at(door, h.d / 2);
    flat(b, 'wood', dw + 0.3, 0.2, T, x, H - 0.25, z, h.ry, true);
  } else {
    const [x, z] = at(door, h.d / 2);
    flat(b, 'wood', dw + 0.2, 0.5, T, x, H - 0.5, z, h.ry, true);
  }
  if (b.mode === 'collide') return;
  // Roof: ridge along the long side; steep and reaching low on the sunken hut.
  const acc = new Acc();
  const steep = h.kind === 'sunken' ? 0.75 : 0.5;
  tiledGable(b, acc, h.w, h.d, h.d * steep, h.x, H, h.z, h.ry, h.kind === 'sunken' ? 0.55 : 0.4, { thatch:h.kind==='sunken'||h.seed%3!==0, shingle: true, gableMat: 'wood', pitch: 0.6, course: 1.0, seg: 2 });
  acc.flush(b);
  if (r() < 0.5) {
    const [x,z] = at(h.w/2+.25, R(-h.d/4,h.d/4));
    bench(b,x,z,h.ry+Math.PI/2,1.2,.4,.35,{fit:'street',collide:false});
  }
}

/** A lime kiln (calcara): a squat round furnace of rubble, its stoke-hole black, a heap of slaked lime by it. */
function kiln(b: Builder, x: number, z: number, ry: number, R: (a: number, c: number) => number) {
  b.geo('rubble', new THREE.CylinderGeometry(1.6, 1.95, 2.4, 16, 1), x, 0.8, z, ry, true, 0, 0, true);
  if (b.mode === 'collide') return;
  b.geo('iron', new THREE.CylinderGeometry(1.15, 1.15, 0.06, 14, 1), x, 2.01, z, 0, false, 0, 0, true);
  const c = Math.cos(ry), s = Math.sin(ry);
  flat(b, 'iron', 0.75, 0.85, 0.12, x + s * 1.86, -0.1, z + c * 1.86, ry);
  flat(b, 'block', 1.1, 0.25, 0.4, x + s * 1.9, 0.75, z + c * 1.9, ry);
  const lx = x + c * 2.8, lz = z - s * 2.8;
  b.geo('plaster', slump(0.95, 0.65), lx, 0, lz, R(0, 3), false, 0, 0, true);
  for (let i = 0; i < 6; i++) flat(b, 'marble', R(0.3, 0.6), R(0.15, 0.3), R(0.25, 0.45), x - c * 2.6 + R(-0.6, 0.6), -0.05, z + s * 2.6 + R(-0.6, 0.6), R(0, 3));
}

/** Wattle hurdles on stakes round a ring, with a gate gap on its first side. */
function wattle(b: Builder, ring: P2[], h: number, R: (a: number, c: number) => number) {
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k], c = ring[(k + 1) % ring.length];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 0.5) continue;
    const ry = Math.atan2(c[0] - a[0], c[1] - a[1]) - Math.PI / 2;
    const seg = (t0: number, t1: number) => {
      if (t1 - t0 < 0.05) return;
      const tm = (t0 + t1) / 2, len = (t1 - t0) * L;
      flat(b, 'wood', len, h, 0.09, a[0] + (c[0] - a[0]) * tm, -0.1, a[1] + (c[1] - a[1]) * tm, ry, true, 0, R(-0.03, 0.03));
      if (b.mode === 'collide') return;
      for (let sd = 0; sd <= len; sd += R(1.1, 1.5)) {
        const t = t0 + sd / L;
        flat(b, 'wood', 0.07, h + 0.25, 0.07, a[0] + (c[0] - a[0]) * t, -0.2, a[1] + (c[1] - a[1]) * t, R(0, 3), false, R(-0.06, 0.06), R(-0.06, 0.06));
      }
    };
    if (k === 0 && L > 2.2) { const g = 1.3 / L, t = 0.5; seg(0, t - g / 2); seg(t + g / 2, 1); } else seg(0, 1);
  }
}
