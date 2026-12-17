import { wornEdge } from './worn-stone';
import * as THREE from 'three';
import { Builder, rng } from '../builder';
import type { MatName } from '../materials';
import { arcadeGeo, ruin, column } from '../shapes';
import { Acc, Frame, box as beam, reseedKit, withStream } from '../arch/kit';
import { furnish } from './theatre-fittings';
import { arcadeBays, lucia, theatreHomes } from './theatre-homes';
import { torch, brazier, hangingLamp, lucerna } from '../lights';
import { placeProp, type PropId } from '../props';
import { markReadable } from './readables';

// Hadrian's theatre of Benevento as it stood c. 700: outside the Lombard
// circuit, the orchestra silted up, the lowest rows under the earth, the top
// rows robbed for lime, two sectors of the cavea slumped where the vaults
// under them gave way; families living in the vaulted rooms under the seats.
//
// Frame: the orchestra's centre at the origin, the cavea on +x (angles
// −π/2…π/2 from +x towards +z), the stage wall along x ≈ −10.
//
// The cavea is built of real blocks (the arch kit's irregular, bevelled
// hexahedra): every row is a tread AND a riser (each block's top and its
// front face), set on a stepped concrete core that shows wherever blocks
// are missing. Collision is a separate smooth ramp through the middle of
// every tread (stairs climb as ramps), lowered onto the core where the
// seats have gone.

let rand = rng(126);
const R = (a: number, b: number) => a + (b - a) * rand();
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = (r: number, a: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r);

/** Orchestra radius, outer radius of the seats, outer radius of the arcade. */
export const THEATRE = { RI: 11, RC: 39, RO: 44 };
const A0 = -Math.PI / 2, A1 = Math.PI / 2;

/** One row of the cavea: front radius, tread depth, top height, riser height, and what it is. */
interface Row { r: number; d: number; y: number; h: number; kind: 'seat' | 'walk' | 'balteus'; zone: 0 | 1 | 2 }
/** The rows, from the orchestra out: ima cavea, walkway, media, walkway, summa. */
export function caveaRows(): Row[] {
  const rows: Row[] = [];
  let r = THEATRE.RI, y = 0;
  const push = (kind: Row['kind'], zone: Row['zone'], h: number, d: number) => { y += h; rows.push({ r, d, y, h, kind, zone }); r += d; };
  for (let k = 0; k < 12; k++) push('seat', 0, 0.38, 0.78);
  push('walk', 0, 0.38, 1.7);
  push('balteus', 1, 0.95, 0.78);
  for (let k = 0; k < 10; k++) push('seat', 1, 0.38, 0.78);
  push('walk', 1, 0.38, 1.6);
  push('balteus', 2, 0.95, 0.78);
  while (r + 0.78 <= THEATRE.RC - 0.4) push('seat', 2, 0.38, 0.78);
  return rows;
}

/** Radial stairs (scalaria) per zone: their angles; 0.9 m wide. */
function stairAngles(zone: number): number[] {
  const out: number[] = [];
  if (zone === 0) for (let i = 1; i <= 5; i++) out.push(A0 + (Math.PI * i) / 6);
  else for (let i = 1; i <= 11; i++) out.push(A0 + (Math.PI * i) / 12);
  return out;
}
const STAIR_W = 0.95;

/** Where the cavea has slumped: angular sectors and the row from which the seats are gone. */
const SLUMPS = [
  { a0: -1.18, a1: -0.84, from: 9 },
  { a0: 0.52, a1: 0.95, from: 15 },
];
/** Rows (from the top) robbed out for lime, varying round the cavea. */
const robbedFrom = (a: number, n: number) => n - 2 - Math.round(2.5 + 2.5 * Math.sin(a * 2.3 + 0.7) + 1.5 * Math.sin(a * 5.1));
function slumpAt(a: number): number | null {
  for (const s of SLUMPS) {
    if (a < s.a0 - 0.08 || a > s.a1 + 0.08) continue;
    // Ragged edges: the break climbs at the sides of the sector.
    const t = Math.min(a - s.a0, s.a1 - a);
    return s.from + Math.max(0, Math.round(-t * 24));
  }
  return null;
}
/** Buried: the orchestra is silted up over the first row and a half. */
const SILT_R = THEATRE.RI + 0.95;
const siltBase = (r: number) => 0.05 + 0.53 * Math.min(1, r / SILT_R) ** 3;
const silt = (r: number, a: number) => siltBase(r) + 0.08 * Math.sin(a * 3 + r * 0.7) * Math.min(1, r / SILT_R);

/** Height of the walkable ramp (through the middle of the treads) at radius r. */
function rampY(rows: Row[], r: number) {
  if (r <= rows[1].r) return siltBase(Math.min(r, SILT_R));
  const m1 = rows[1].r + rows[1].d / 2;
  if (r <= m1) return siltBase(SILT_R) + (rows[1].y - siltBase(SILT_R)) * (r - rows[1].r) / (m1 - rows[1].r);
  for (let k = 1; k < rows.length - 1; k++) {
    const m0 = rows[k].r + rows[k].d / 2, m2 = rows[k + 1].r + rows[k + 1].d / 2;
    if (r <= m2) return rows[k].y + (rows[k + 1].y - rows[k].y) * (r - m0) / (m2 - m0);
  }
  return rows[rows.length - 1].y;
}

// Thin beds of swept earth. The theatre terrace is flat here. Bury the
// perimeter in the jambs and run out into the street in a ragged fan.
// UV carries static shelter and wear through the existing surface pack.
// Dynamic contacts (feet, visitors) are left to the game's AO pass.
function packedFloor(b:Builder, bed:Frame, front:number, side:number, bay:number) {
  // Never advance the theatre layout stream when adding surface detail.
  const detail=rng(7250+bay);
  const range=(lo:number,hi:number)=>lo+(hi-lo)*detail();
  const positions:number[]=[], weights:number[]=[], indices:number[]=[];
  const nx=22, nz=60;
  const smooth=THREE.MathUtils.smoothstep;
  for(let j=0;j<=nz;j++){
    const z=j*(front+1.65)/nz;
    const width=1.67+.55*smooth(z,4.9,5.84);
    for(let i=0;i<=nx;i++){
      // Let the packed earth run out unevenly at the sides of each arch.
      const spread=width+.095*wornEdge(z+bay);
      const u=(i*2/nx-1)*spread;
      const w=z+.064*wornEdge(u+bay)*(1-smooth(z,0,.6))
        +smooth(z,front,front+1.5)*(.22*Math.sin(4*u)+.11*Math.cos(8*u));
      const x=Math.abs(u), edge=Math.min(i,nx-i,j,nz-j);
      const lane=1-smooth(Math.abs(u+.11*Math.sin(2*w)),.23,.98);
      const y=edge===0?-.03:.016+.008*(1-lane)+.004*Math.sin(w*7+u*4);
      positions.push(...bed.p(u,y,w).toArray());
      // Diffuse contact under fixed furniture and in the returns of
      // both arches. Keep the middle aisle open to the lamps.
      const patch=(cx:number,cz:number,rx:number,rz:number)=>
        1-smooth(Math.hypot((u-cx)/rx,(w-cz)/rz),.46,1.24);
      const cot=patch(0,1,1.27,.69);
      const shelf=patch(-side*1.79,7.2,.64,1.55);
      const logs=patch(side*1.69,6.59,.68,.84);
      const pots=Math.max(patch(-side*1.04,2.5,.39,.53),patch(side*1.07,1.88,.35,.38),
        bay===12 ? patch(-side*.94,2.83,.30,.30) : 0);
      const returns=smooth(x,.71,1.18)*(1-smooth(Math.abs(w-4.65),1,1.52));
      const rim=smooth(x,width-.82,width-.19);
      const wall=Math.max(returns,rim,1-smooth(w,.27,.72));
      weights.push(1-Math.max(.72*cot,.46*shelf,.59*logs,.57*pots,.63*wall),lane);
      const k=j*(nx+1)+i;
      if(i && j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(weights,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  b.add(g,'packedEarth',undefined,false,true,true);

  // Partly buried sill stones. Clip the corners, let their adjoining
  // edges settle to different depths, and leave a few chips at the ends.
  const acc=new Acc();
  function fragment(u:number,w:number,a:number,d:number,h:number){
    const ring=[[-1,-.61],[-.74,-1],[.83,-1],[1,-.6],[1,.8],[.59,1],[-.72,1],[-1,.52]];
    const top=ring.map(([x,z])=>bed.p(u+a*x*range(.92,1),h+range(-.006,.005),w+d*z*range(.87,1)));
    const bottom=top.map(p=>p.clone().addScaledVector(bed.y,-.12));
    const mid=bed.p(u,-.01,w);
    for(let i=0;i<8;i++){
      const k=(i+1)%8;
      if(i>0 && i<7){
        acc.tri('limestone',top[0],top[i],top[k],mid);
        acc.tri('limestone',bottom[0],bottom[i],bottom[k],mid);
      }
      acc.quad('limestone',top[i],bottom[i],bottom[k],top[k],mid);
    }
  }
  for(const z of [4.65,front+.14]){
    const span=z>6?.75:1.03;
    for(let i=-1;i<=1;i++)fragment(i*span*.66,z+range(-.044,.044),span*.33,range(.19,.28),range(.047,.067));
    for(const sign of [-1,1])for(let i=0;i<6;i++)
      fragment(sign*range(.71,1.08),z+range(.34,.75),range(.023,.081),range(.029,.071),range(.032,.057));
  }
  // Clusters of broken rushes by the bed and beneath the work shelf.
  for(const [u,w] of [[.91,1.5],[-.8,1.83],[-side*1.38,7.56],[side*1.16,6.45]]){
    for(let i=0;i<15;i++){
      const x=u+range(-.32,.32), z=w+range(-.32,.32), a=range(0,Math.PI), len=range(.05,.21);
      acc.tri('straw',bed.p(x,.026,z),bed.p(x+.012*Math.cos(a),.03,z-.012*Math.sin(a)),
        bed.p(x+len*Math.sin(a),.036,z+len*Math.cos(a)),bed.p(x,-1,z));
    }
  }
  // Like the floor these sit on the terrace datum. Bending small pieces
  // with the masonry would leave fragments suspended or completely buried.
  acc.flush(b,false,true);
}

// A socket on the stone jamb holds a pitch torch clear of the door.
// The bindings, iron and wood follow the same displacement as the flame.
function doorwayTorch(b:Builder, acc:Acc, wall:Frame, u:number, height:number) {
  const tip=wall.p(u,height,.55);
  b.lamp('torch',tip,false,'torch',.88);
  if(b.mode==='collide' || b.bakedCells)return;
  beam(acc,'iron',wall,u,height-.52,0,.073,.146,.06);
  beam(acc,'iron',wall,u,height-.52,.181,.028,.033,.193);
  const shaft=new Frame(tip,wall.x,wall.y.clone().addScaledVector(wall.z,.32),
    wall.z.clone().addScaledVector(wall.y,-.32));
  beam(acc,'wood',shaft,0,-.45,0,.033,.30,.033);
  beam(acc,'iron',shaft,0,-.52,0,.057,.066,.057);
  beam(acc,'iron',shaft,0,-.108,0,.061,.102,.061);
  for(const y of [-.18,-.085])beam(acc,'iron',shaft,0,y,0,.069,.013,.069);
  beam(acc,'ember',shaft,0,-.005,0,.055,.014,.055);
}

// Keep the Roman vault and radial walls as the house itself. Beyond the
// entrance bay, a second arch leads under the seats to a lamplit bed.
function household(b:Builder, acc:Acc, room:typeof lucia) {
  const {bay,angle:a,front,back}=room;
  const frame=(r:number)=>Frame.facade(r*Math.cos(a),r*Math.sin(a),-Math.sin(a),Math.cos(a),Math.cos(a),Math.sin(a));
  const firstLight=b.lamps.length;
  const door=frame(front), inner=frame(39), bed=frame(back);
  const ry=Math.PI/2-a, side=bay===10?-1:1;
  const wall=(u:number,w:number,width:number,height:number,depth:number)=>{
    const p=bed.p(u,0,w);
    b.box('rubble',width,height+.3,depth,p.x,-.3,p.z,ry);
  };
  archBay(b,acc,door,'rubble',4.72,.46,-.3,6.68,room===lucia?1.84:1.48,2.02,false,true);
  // Planked door folded against the inside cheek, a horn light and sill.
  beam(acc,'wood',door,0,3.04,.24,1.63,.105,.153,.022);
  beam(acc,'wood',door,0,3.87,.26,.57,.64,.091,.017);
  beam(acc,'window',door,0,3.85,.353,.46,.52,.028);
  for(const u of [-.31,0,.31])beam(acc,'wood',door,u,3.85,.4,.031,.56,.034);
  beam(acc,'wood',door,0,3.27,.33,.64,.057,.23,.015);
  const leaf=side*(room===lucia ? .98 : .81);
  for(let k=0;k<6;k++)beam(acc,'wood',door,leaf,1.05,-.33-k*.19,.054,1.07,.092,.01);
  for(const y of [.47,1.65])beam(acc,'wood',door,leaf-.065*side,y,-.8,.033,.054,.56);
  const foot=door.p(-side*1.31,0,.63);
  placeProp(null,bay===14?'wicker_basket_02':'ceramic_pot',foot.x,-.035,foot.z,ry,.97);
  // The tanners dry hides across the jambs. Use the brick piers outside
  // those bays, keeping Lucia’s light tucked inside her entrance.
  if(room===lucia)doorwayTorch(b,acc,frame(front+.23),1.3,2.18);
  else doorwayTorch(b,acc,frame(THEATRE.RO+.7),-side*2.16,bay===10?2.13:2.29);
  // Close the cut through the retaining ring with a brick arch whose
  // jambs meet the old masonry on both sides of the passage.
  archBay(b,acc,inner,'brick',3.92,2.16,-.3,4.68,2.08,2.36,false,true);
  for(const s of [-1,1])wall(s*1.73,2.14,.46,4.68,4.76);
  wall(0,0,3.92,6.45,.48);
  vault(acc,inner,1.91);

  // A work shelf in the outer room, with a basket below it.
  beam(acc,'wood',inner,-side*1.84,.92,2.55,.29,.069,1.05,.014);
  for(const z of [1.68,3.39])beam(acc,'wood',inner,-side*1.76,.43,z,.073,.5,.09);
  const bowl=inner.p(-side*1.75,1,2.5);
  placeProp(null,'wooden_bowl_01',bowl.x,bowl.y,bowl.z,ry,.9);
  const oil=inner.p(-side*1.69,1,2.02);
  lucerna(b,oil.x,oil.y,oil.z,ry+side*Math.PI/2);
  const basket=inner.p(-side*1.46,0,1.92);
  placeProp(null,'wicker_basket_02',basket.x,-.04,basket.z,ry,.9);

  // Build furnishings only when baking visible surfaces. The street and
  // the sleeping bay keep their existing collision and navigation meshes.
  if(b.mode!=='collide' && !b.bakedCells)withStream(4600+bay,()=>furnish(acc,bed,door,inner,bay));
  beam(acc,'wood',bed,0,2.91,2.16,1.57,.09,.11,.017);
  const lamp=bed.p(-side*1.07,2.16,2.16);
  // Below the seats, but still on the above-ground lighting layer.
  hangingLamp(b,lamp.x,lamp.y,lamp.z);
  // Preserve the amber source but let cool skylight into the workroom.
  for(let i=firstLight;i<b.lamps.length;i++){
    const lamp=b.lamps[i];
    lamp.color.g*=1.19;
    lamp.color.b*=1.85;
    lamp.intensity*=i===firstLight ? .82 : .77;
  }
  if(b.mode!=='collide' && !b.bakedCells)
    packedFloor(b,bed,front-back,side,bay);
  const jar=bed.p(side*1.09,0,1.86);
  placeProp(null,'ceramic_pot',jar.x,-.026,jar.z,ry,.84);
}

export function theatrum(b: Builder) {
  rand = rng(126);
  reseedKit(127);
  const { RI, RC, RO } = THEATRE;
  const rows = caveaRows();
  const N = rows.length, TOP = rows[N - 1].y;
  const acc = new Acc();
  const below = v3(0, -50, 0);

  // Sweep one closed section. The inclined soffit clears the vaults of
  // the three homes. Returning the section at each end backs the open
  // joints of the analemmata even where the facing blocks have shifted.
  const AS = 48;
  const last = rows[N-1], heel = last.r + last.d;
  const profile = [new THREE.Vector2(RI + .06, -.3)];
  for (const rw of rows) {
    // Drop the bedding under the leading half-step. A full-height bed
    // emerged through the worn nosing and buried the first stair.
    const top = rw.y - .24;
    if (rw.kind !== 'walk') {
      const front = top - rw.h / (rw.kind === 'balteus' ? 4 : 2);
      profile.push(new THREE.Vector2(rw.r + .06, front),
        new THREE.Vector2(rw.r + rw.d / 2 + .06, front));
    }
    profile.push(new THREE.Vector2(profile.at(-1)!.x, top),
      new THREE.Vector2(rw.r + rw.d + .06, top));
  }
  // Fan each group of treads into a point below its outer edge.
  // A single ear-clipped staircase can leave collinear vertices at
  // alternate noses. Those edges split as soon as the wall bends.
  const beds = [[14,-.3],[18,.7],[22,2],[26,3.8],[30,5.3],[34,7.1],[heel+.06,8.6]];
  const count = profile.length;
  for (const [r,y] of beds.reverse()) profile.push(new THREE.Vector2(r,y));
  const sectionAt = (a:number) => profile.map(p => P(p.x,a,p.y));
  let prev = sectionAt(A0);
  for (let i = 1; i <= AS; i++) {
    const next = sectionAt(A0 + Math.PI * i / AS);
    for (let j = 0; j < profile.length; j++) {
      const k = (j+1) % profile.length;
      acc.quad('rubble',prev[j],next[j],next[k],prev[k]);
    }
    prev = next;
  }
  for (const a of [A0,A1]) {
    const side = sectionAt(a);
    const inside = P(24,a*.95,4);
    let bed = profile.length-1;
    for (let j=1; j<count; j++) {
      if (bed>count && profile[j].x>=profile[bed].x) {
        acc.tri('rubble',side[j-1],side[bed],side[bed-1],inside);
        bed--;
      }
      acc.tri('rubble',side[j-1],side[j],side[bed],inside);
    }
  }

  // ---- seats, walkways and the parapet walls, block by block
  const robbedN = (a: number) => Math.min(robbedFrom(a, N), slumpAt(a) ?? N);
  const stairsOf = rows.map((rw) => stairAngles(rw.zone));
  const loose: { r: number; a: number; y: number }[] = [];
  for (let k = 0; k < N; k++) {
    const rw = rows[k];
    if (rw.y < 0.45) continue; // under the silt
    const r0 = rw.r, r1 = rw.r + rw.d + 0.14;
    // Cut the row at its stairs into cunei (walkways run round unbroken).
    const st = rw.kind === 'walk' ? [] : stairsOf[k];
    const cuts: [number, number][] = [];
    let a = A0 + 0.004;
    for (const s of st) { const half = (STAIR_W / 2) / r0; cuts.push([a, s - half]); a = s + half; }
    cuts.push([a, A1 - 0.004]);
    for (const [c0, c1] of cuts) {
      // Blocks along the arc: Roman seat blocks 1.4-2.8 m long, walkway slabs shorter.
      const arc = (c1 - c0) * r0;
      const nb = Math.max(1, Math.round(arc / (rw.kind === 'walk' ? 1.3 : 2.1)));
      const edges = [c0];
      for (let i = 1; i < nb; i++) edges.push(c0 + ((c1 - c0) * (i + R(-0.25, 0.25))) / nb);
      edges.push(c1);
      for (let i = 0; i < nb; i++) {
        const b0 = edges[i] + 0.006 / r0 * 10 * R(0.2, 1), b1 = edges[i + 1] - 0.006 / r0 * 10 * R(0.2, 1), am = (b0 + b1) / 2;
        // Robbed, slumped, or simply missing.
        const rob = robbedN(am);
        if (k >= rob) { if (k < rob + 3 && rand() < 0.25) loose.push({ r: r0 + R(-1, 1), a: am, y: 0 }); continue; }
        if (rand() < (rw.zone === 2 ? 0.1 : 0.04)) { if (rand() < 0.5) loose.push({ r: r0, a: am, y: 0 }); continue; }
        const near = k >= rob - 2; // the edge of a gap: blocks shifted and tipped
        const sink = R(0, 0.05) + (near ? R(0.03, 0.18) : 0);
        const nose = R(0.03, 0.1); // the front edge worn round by two thousand years of feet
        const shift = near ? R(-0.12, 0.25) : R(-0.02, 0.03);
        const tilt = near ? R(-0.12, 0.12) : R(-0.02, 0.02);
        const yt = rw.y - sink, yb = rw.y - rw.h - 0.16;
        const m: MatName = rw.kind === 'balteus' ? 'block' : rand() < 0.07 ? 'marble' : 'block';
        const ra = r0 + shift, rb = r1 + shift;
        const c = [
          P(ra, b0, yb), P(ra, b1, yb), P(rb, b1, yb), P(rb, b0, yb),
          P(ra, b0, yt - nose + tilt * 0.4), P(ra, b1, yt - nose * R(0.5, 1.4) - tilt * 0.4), P(rb, b1, yt - tilt * 0.4), P(rb, b0, yt + tilt * 0.4),
        ];
        seatBlock(acc, m, c, k + 1 >= rob || rand() < 0.05);
        // A seat broken across: its front corner lies on the tread below.
        if (rand() < 0.03 && k > 1) loose.push({ r: r0 - 0.4, a: b0 + 0.1 / r0, y: rows[k - 1].y });
        // Earth and moss in the angle of tread and riser.
        if (k + 1 < N && rand() < (rw.zone === 2 ? 0.35 : 0.18)) {
          const e0 = am + R(-0.4, 0.1) * (b1 - b0), e1 = e0 + R(0.25, 0.6) * (b1 - b0);
          const rr = r0 + rw.d - R(0.18, 0.32);
          acc.hexa('ground', [P(rr, e0, yt - 0.03), P(rr, e1, yt - 0.03), P(r0 + rw.d + 0.02, e1, yt - 0.03), P(r0 + rw.d + 0.02, e0, yt - 0.03),
            P(rr + 0.05, e0, yt + 0.03), P(rr + 0.05, e1, yt + 0.03), P(r0 + rw.d + 0.02, e1, yt + R(0.08, 0.16)), P(r0 + rw.d + 0.02, e0, yt + R(0.08, 0.16))]);
        }
      }
    }
    // Two treads per seat. At each high parapet, two more project
    // over the walkway, keeping the rise below a quarter metre.
    if (rw.kind === 'walk') continue;
    for (const s of stairsOf[k]) {
      if (k >= robbedN(s)) continue;
      const half = STAIR_W / (2 * r0);
      const n = rw.kind === 'balteus' ? 4 : 2;
      const tread = (q:number) => {
        const d = n === 4 ? .33 : rw.d/2;
        const sr0 = r0 + rw.d - (n-q)*d, sr1 = sr0 + d + .1;
        const base = rw.y - (n-q)*rw.h/n;
        const yt = base + rw.h/n - R(0,.04), yb = base - .29;
        const nose = R(.03,.08);
        seatBlock(acc, 'limestone', [P(sr0, s - half, yb), P(sr0, s + half, yb), P(sr1, s + half, yb), P(sr1, s - half, yb),
          P(sr0, s - half, yt - nose), P(sr0, s + half, yt - nose * R(.6,1.3)), P(sr1, s + half, yt), P(sr1, s - half, yt)], false);
      };
      // Keep new work off the layout stream: the old random omissions
      // must not reshuffle any of the loose stones or occupied bays.
      const missing = rand() < .05;
      if (!missing) { tread(n-2); tread(n-1); }
      if (missing || n > 2) {
        const layout = rand;
        rand = rng(6813 + k*100 + Math.round(24*s/Math.PI));
        for (let q=0; q<(missing ? n : n-2); q++) tread(q);
        rand = layout;
      }
    }
  }
  // Fallen and robbed-over blocks lying about the slope and in the slumps.
  for (const L of loose) {
    const y = L.y || rampY(rows, L.r) - 0.25;
    const w = R(0.7, 1.6), d = R(0.5, 0.8), h = R(0.3, 0.42), ry = R(0, Math.PI);
    // A fallen stone may straddle a joint, but it needs a bed under
    // both ends. Slide its full footprint clear of surviving stairs.
    let a = L.a;
    const reach = Math.hypot(w,d)/2;
    const clearance = Math.asin((STAIR_W/2 + reach + .06)/L.r);
    let k = N-1;
    while (k>0 && rows[k].r>L.r+reach) k--;
    for (const s of stairsOf[k]) {
      if (Math.abs(a-s) < clearance && k-1 < robbedN(s))
        a = s + (a<s ? -clearance : clearance);
    }
    const cx = Math.cos(a) * L.r, cz = Math.sin(a) * L.r;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const corner = (u: number, w2: number, yy: number) => v3(cx + u * cs - w2 * sn, yy, cz + u * sn + w2 * cs);
    const t1 = R(-0.15, 0.15), t2 = R(-0.15, 0.15);
    acc.hexa('block', [corner(-w / 2, -d / 2, y - 0.1 + t1), corner(w / 2, -d / 2, y - 0.1 - t1), corner(w / 2, d / 2, y - 0.1 - t2), corner(-w / 2, d / 2, y - 0.1 + t2),
      corner(-w / 2, -d / 2, y + h + t1), corner(w / 2, -d / 2, y + h - t1), corner(w / 2, d / 2, y + h - t2), corner(-w / 2, d / 2, y + h + t2)]);
  }
  // Rubble slopes in the slumps, where the vaults beneath fell in.
  for (const s of SLUMPS) {
    for (let i = 0; i < 7; i++) {
      const a = R(s.a0 + 0.04, s.a1 - 0.04), r = R(rows[s.from].r + 1, RC - 3);
      ruin(b, 'rubble', R(2.5, 5), R(0.6, 1.6), R(1.5, 3), Math.cos(a) * r, rampY(rows, r) - 0.9, Math.sin(a) * r, -a + Math.PI / 2, 0.9);
    }
  }

  // ---- the analemmata: the retaining walls at each end of the cavea
  for (const side of [-1, 1]) {
    const a = side * (A1 - 0.002), na = v3(Math.cos(a + side * Math.PI / 2), 0, Math.sin(a + side * Math.PI / 2));
    const T = 1.1;
    // A continuous bed of mortar, recessed behind both dressed faces.
    // The soffit above the homes leaves the lower courses visible.
    const mortar = (r:number) => {
      const o = P(r,a,0), h = rampY(rows,r) + .38;
      const p = (w:number,y:number) => o.clone().addScaledVector(na,w).setY(y);
      return [p(.2,-.3),p(.2,h),p(T-.2,h),p(T-.2,-.3)];
    };
    let start = mortar(RI-.6);
    for (let r = RI - 0.6; r < RC; ) {
      const r2 = Math.min(RC, r + R(1.6, 2.6));
      const yt0 = rampY(rows, r) + 0.6 + R(-0.1, 0.1), yt1 = rampY(rows, r2) + 0.6 + R(-0.1, 0.1);
      const o = (rr: number, w: number, y: number) => P(rr, a, y).addScaledVector(na, w);
      const end = mortar(r2);
      const inside = o((r+r2)/2,T/2,.35);
      for (let i=0; i<4; i++) {
        const j=(i+1)%4;
        acc.quad('rubble',start[i],start[j],end[j],end[i],inside);
      }
      if (r===RI-.6) acc.quad('rubble',start[0],start[1],start[2],start[3],inside);
      if (r2===RC) acc.quad('rubble',end[0],end[1],end[2],end[3],inside);
      start = end;
      // Courses of big blocks.
      for (let y0 = -0.3; y0 < Math.max(yt0, yt1) - 0.1; y0 += 1.12) {
        const y1 = y0 + 1.1;
        const top0 = Math.min(y1, yt0), top1 = Math.min(y1, yt1);
        if (top0 - y0 < 0.1 && top1 - y0 < 0.1) continue;
        acc.hexa('block', [o(r, 0, y0), o(r2, 0, y0), o(r2, T, y0), o(r, T, y0),
          o(r, 0, Math.max(y0 + 0.1, top0)), o(r2, 0, Math.max(y0 + 0.1, top1)), o(r2, T, Math.max(y0 + 0.1, top1)), o(r, T, Math.max(y0 + 0.1, top0))]);
      }
      r = r2;
    }
  }

  // The upper seats used to float above the lowest broken stretches of
  // the ring wall. Close the core against a continuous, battered parapet.
  // Sample its coping in the same frame as the last tread, with a round
  // worn shoulder on either side and no hidden end faces between panels.
  // Erosion samples at roughly 60 cm intervals. Keep the original random
  // budget here so the existing households stay in their bays.
  const wear = Array.from({length: 200}, () => R(-.11,.11));
  const crest = (i: number) => {
    const a = A0 + Math.PI * i / (AS * 2);
    const standing = THREE.MathUtils.smoothstep(robbedN(a), N-8, N);
    const h = TOP + .82 + standing * (.55 + .32 * Math.cos(17*a))
      + .115 * Math.sin(23*a) + wear[i*2];
    const out = RC + .68 + .08 * Math.sin(a*9) + wear[i*2+1];
    return [
      P(heel - .21,a,-.3), P(heel - .14,a,h-.37), P(heel+.02,a,h-.14),
      P(heel+.30,a,h-.025), P(out-.38,a,h), P(out-.12,a,h-.11),
      P(out,a,h-.36), P(out+.075,a,h*.55), P(out+.23,a,-.3)
    ];
  };
  // Carry the actual bent outer wall into collision. The lower part
  // steps up over the three occupied archways, with jambs and soffits
  // meeting the same vertices as the rest of the battered wall.
  const ring = new Acc();
  const passage = (i:number) => theatreHomes.some(h =>
    Math.abs(A0 + Math.PI*(i-.5)/(AS*2) - h.angle) < .032);
  const sectionAtRing = (i:number) => {
    const s = crest(i);
    const high = (p:THREE.Vector3) => p.clone().setY(4.1);
    return [s[0],high(s[0]),...s.slice(1,-1),high(s[8]),s[8]];
  };
  let section = sectionAtRing(0);
  for (let i = 1; i <= AS * 2; i++) {
    const next = sectionAtRing(i);
    const inside = P(RC,A0+Math.PI*(i-.5)/(AS*2),TOP-.65);
    const bottom = passage(i) ? 1 : 0;
    const end = section.length-1;
    for (let j=bottom+1; j<=end-bottom; j++)
      ring.quad('rubble',section[j-1],section[j],next[j],next[j-1],inside);
    ring.quad('rubble',section[bottom],next[bottom],next[end-bottom],section[end-bottom],inside);
    if (!bottom) {
      if (passage(i-1)) ring.quad('rubble',section[0],section[1],section[end-1],section[end],inside);
      if (passage(i+1)) ring.quad('rubble',next[0],next[1],next[end-1],next[end],inside);
    }
    if (i===1 || i===AS*2) {
      const rim = i===1 ? section : next;
      const centre = rim[0].clone().lerp(rim[end],.5).setY(8);
      for (let j=0; j<=end; j++) ring.tri('rubble',centre,rim[j],rim[(j+1)%(end+1)],inside);
    }
    section = next;
  }
  ring.flush(b,true);

  // ---- the orchestra: silted up, a few paving slabs showing, a puddle of mud
  {
    const n = 18, m = 8;
    const hAt = silt;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a0 = Math.PI / 2 + (Math.PI * i) / n, a1 = Math.PI / 2 + (Math.PI * (i + 1)) / n;
      // The half-circle in front of the cavea (x ≥ 0) plus the strip to the stage.
      const aa0 = a0 + Math.PI, aa1 = a1 + Math.PI;
      const r0 = (SILT_R * j) / m, r1 = (SILT_R * (j + 1)) / m;
      const p = (r: number, a: number) => P(r, a, hAt(r, a));
      acc.quad('ground', p(r0, aa0), p(r1, aa0), p(r1, aa1), p(r0, aa1), below);
    }
    for (let k = 0; k < 14; k++) {
      const a = R(-1.4, 1.4), r = R(1, RI - 1.5), x = Math.cos(a) * r, z = Math.sin(a) * r;
      b.box('limestone', R(0.8, 1.4), 0.12, R(0.6, 1.0), x, hAt(r, a) - 0.05, z, R(0, 3), false, R(-0.04, 0.04), R(-0.04, 0.04));
    }
  }
  acc.flush(b);

  // ---- collision: the ramp through the treads, the orchestra floor, walls
  {
    const pos: number[] = [];
    const AN = 36;
    const yC = (r: number, a: number) => {
      const k = rows.findIndex((rw) => rw.r + rw.d > r);
      const rob = robbedN(a);
      if (r < SILT_R) return silt(r, a);
      return k >= 0 && k >= rob ? rampY(rows, r) - 0.28 : rampY(rows, r);
    };
    const radii = [0];
    for (let r = 1.5; r < SILT_R; r += 1.5) radii.push(r);
    radii.push(SILT_R);
    for (const rw of rows) if (rw.r + rw.d / 2 > SILT_R) radii.push(rw.r + rw.d / 2);
    radii.push(RC - 0.3);
    for (let i = 0; i < AN; i++) {
      const a0 = A0 + (Math.PI * i) / AN, a1 = A0 + (Math.PI * (i + 1)) / AN;
      for (let j = 0; j < radii.length - 1; j++) {
        const q = (r: number, a: number) => { const p = P(r, a, yC(r, a)); return [p.x, p.y, p.z]; };
        const A = q(radii[j], a0), B = q(radii[j + 1], a0), C = q(radii[j + 1], a1), D = q(radii[j], a1);
        pos.push(...A, ...B, ...C);
        if (j) pos.push(...A, ...C, ...D); // Centre of the orchestra is one point.
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    b.collide(g);
    // The analemmata and the ring wall stop you walking off the ends and the back.
    for (const side of [-1, 1]) {
      const wall = new THREE.BoxGeometry(1.1, TOP + 1.8, RC - RI + 0.6).translate(-0.55, (TOP + 1.8) / 2 - 0.3, side * (RI - 0.6 + RC) / 2);
      b.collide(wall);
    }
  }

  // ---- the outer arcade: two orders of 25 arches, houses walled into them
  const NB = arcadeBays;
  const fabric = new Acc();
  for (let i = 0; i < NB; i++) {
    const a0 = A0 + (i / NB) * Math.PI, a1 = A0 + ((i + 1) / NB) * Math.PI, am = (a0 + a1) / 2;
    const bay = 2 * RO * Math.sin((a1 - a0) / 2);
    const x = Math.cos(am) * RO, z = Math.sin(am) * RO, ry = -am - Math.PI / 2;
    const slumped = SLUMPS.some((s) => am > s.a0 - 0.05 && am < s.a1 + 0.05);
    const infill = rand() < 0.55;
    const frame = Frame.facade(x, z, -Math.sin(am), Math.cos(am), Math.cos(am), Math.sin(am));
    const homeBay = theatreHomes.find(h=>h.bay===i);
    archBay(b, fabric, frame, 'block', bay, 1.4, -.3, 7.9, 3.4, 4.3, true, !!homeBay);
    // Run-off leaves the open thresholds clear but banks against each pier.
    for (const side of [-1, 1]) {
      const toe = (k: number) => {
        const u = side * (1.41 + 1.5 * k / 6), t = Math.min(1, k * .48);
        const lump = Math.sin(i * 8.7 + u * 3.5);
        const h = t * (.29 + .083 * lump) - .045;
        return [frame.p(u,h+.02,.39), frame.p(u,h,.78),
          frame.p(u,h*.71,1.06 + .095*lump), frame.p(u,-.16,1.45 + .16*lump)];
      };
      let bank = toe(0);
      for (let k=1; k<=6; k++) {
        const next = toe(k);
        for(let j=1; j<next.length; j++)
          fabric.quad('ground',bank[j-1], bank[j], next[j], next[j-1],frame.p(side*2,-1,.5));
        bank = next;
      }
    }
    if (homeBay) {
      // Preserve the random choices for the other bays and the stage.
      if (infill) { rand(); rand(); }
      household(b,fabric,homeBay);
    } else if (infill) {
      // Earlier doors crossed a walkable opening. A plank leaf now folds
      // against the jamb. The household occupies the recess of the old arch.
      const shutter = rand() < .5, lit = rand() < .35;
      const home = Frame.facade(x * .995, z * .995, -Math.sin(am), Math.cos(am), Math.cos(am), Math.sin(am));
      archBay(b, fabric, home, 'rubble', 3.7, .6, -.3, 6.2, 1.08, 1.61);
      const side = i % 2 ? 1 : -1;
      beam(fabric, 'wood', home, side * 1.05, .95, .37, .46, 1.01, .063, .024);
      for (const v of [.34, 1.49])
        beam(fabric, 'wood', home, side * 1.03, v, .44, .52, .057, .039, .013);
      beam(fabric, 'wood', home, 0, 2.36, .33, 1.72, .112, .14, .04);
      if (shutter || lit) {
        // Deep sill, a small horn light and unequal split shutters.
        const u = -.36 * side;
        beam(fabric, 'wood', home, u, 3.37, .31, .44, .49, .087, .021);
        beam(fabric, 'wood', home, u, 2.87, .36, .57, .076, .23, .021);
        beam(fabric, lit ? 'window' : 'iron', home, u, 3.38, .4, .32, .38, .026, .013);
        for (const q of [-1, 1]) beam(fabric, 'wood', home, u + q * .18, 3.38, .45, .046, .4, .045, .018);
        if (lit) b.lamp('window', home.p(u, 3.34, .62));
      }
      const foot = home.p(-side * 1.04, 0, .82);
      placeProp(null, i % 3 ? 'ceramic_pot' : 'wicker_basket_02', foot.x, -.035, foot.z, ry, .85);
    }
    // Upper order: standing over the south half only, fallen elsewhere and over the slumps.
    if (!slumped && (i < 13 || rand() < 0.25)) {
      archBay(b, fabric, frame, 'block', bay, 1.2, 7.83, 13.5, 3, 11.1, true);
      if (rand() < 0.6) ruin(b, 'rubble', bay, R(0.5, 2.4), 1.2, x, 13.4, z, ry, 0.8);
    } else {
      ruin(b, 'block', bay, R(0.6, 2.2), 1.3, x, 7.9, z, ry, 0.9);
      for (let k = 0; k < 2; k++) b.box('block', R(0.6, 1.1), R(0.4, 0.6), R(0.5, 0.9), x * R(1.03, 1.12), -0.2, z * R(1.03, 1.12), R(0, 3));
    }
    // Radial wall between ambulatory bays; the vault over it (fallen in under the slumps).
    b.box('rubble', 0.9, 8.0, RO - RC - 0.6, Math.cos(a0) * (RO + RC + 0.6) / 2, -0.3, Math.sin(a0) * (RO + RC + 0.6) / 2, -a0 + Math.PI / 2);
    if (!slumped) vault(fabric, frame, bay / 2 - .25);
  }
  b.box('block', 0.9, 8.0, RO - RC, 0, -0.3, (RO + RC) / 2, Math.PI / 2);

  // ---- the scaena: stage platform, the broken stage wall with niches, columns
  b.box('rubble', 6.0, 1.3, 2 * RO * 0.86, -6.4, -0.3, 0);
  for (let k = -3; k <= 3; k++) {
    const z = k * 10.6;
    const h = Math.max(k === 0 ? 6.45 : 5, R(5, 13));
    const frame = Frame.facade(-9.8, z, 0, -1, 1, 0);
    archBay(b, fabric, frame, rand() < .5 ? 'brick' : 'rubble', 10.86, 1.8, -.3, h - .3, k === 0 ? 3.6 : 2.4, k === 0 ? 3.7 : 2.3);
    const rise = rand() < .6 ? R(1, 2.5) : .68;
    ruin(b, 'rubble', 10.72, rise, 1.78, -9.8, h - .45, z, Math.PI / 2, .48);
  }
  fabric.flush(b);
  for (let k = 0; k < 6; k++) column(b, -6.0 + R(-0.2, 0.2), 1.0, (k - 2.5) * 9.4 + R(-.2, .2), R(5, 7), 0.32, rand() < 0.5 ? R(0.3, 0.7) : 0);
  // Use one radial subdivision for shaft and caps. Adaptive splitting
  // gave each barrel twice as many rim vertices as its end faces.
  for (let k = 0; k < 5; k++) {
    const x = R(-1.8,3), z = R(-20,20), len = R(1,2.2), ry = R(0,3);
    const drum = new THREE.CylinderGeometry(.35,.35*.95,len,16,4);
    b.geo('marble',drum,x,.35*.92,z,ry,true,0,Math.PI/2,true,
      new THREE.CylinderGeometry(.35,.35*.95,len,16,2));
  }

  // ---- weeds in the joints, scrub on the robbed top rows
  {
    const kinds: [PropId, number][] = [['grass_medium_02', 0.8], ['weed_plant_02', 2.6], ['fern_02', 2.4], ['nettle_plant', 2.6]];
    for (let i = 0; i < 70; i++) {
      const k = Math.floor(R(1, N - 1)), rw = rows[k], a = R(A0 + 0.05, A1 - 0.05);
      if (k >= robbedN(a)) continue;
      const [id, s] = kinds[Math.floor(rand() * kinds.length)];
      placeProp(null, id, Math.cos(a) * (rw.r + rw.d - 0.15), rw.y - 0.02, Math.sin(a) * (rw.r + rw.d - 0.15), R(0, 6), s * R(0.7, 1.1));
    }
    for (let i = 0; i < 40; i++) {
      const a = R(A0 + 0.05, A1 - 0.05), rob = robbedN(a);
      if (rob >= N) continue;
      const k = Math.min(N - 1, rob + Math.floor(R(0, N - rob))), rw = rows[k];
      const id: PropId = rand() < 0.4 ? 'shrub_02' : rand() < 0.5 ? 'rock_moss_set_02' : 'weed_plant_02';
      placeProp(null, id, Math.cos(a) * (rw.r + R(0, rw.d)), rampY(rows, rw.r) - 0.25, Math.sin(a) * (rw.r + R(0, rw.d)), R(0, 6), id === 'shrub_02' ? R(0.5, 0.9) : id === 'rock_moss_set_02' ? 0.6 : 3);
    }
  }
  brazier(b, 6, 4, silt(Math.hypot(6, 4), Math.atan2(4, 6)));
  torch(b, RO + .64, 3.0, 2.22, Math.PI / 2);
  markReadable('theatrum', -7.0, 1.6, 2.5);
}

/**
 * A seat block with only what can be seen: its tread, its riser, the worn
 * nose between them (a bevel), both ends (seen at the stairs and the gaps),
 * its bed and its back (seen from under the cavea too). 16 triangles instead of a
 * fully bevelled hexahedron's 44. Corners as Acc.hexa: bottom 0-3, top 4-7,
 * 0-1 the front (riser) edge.
 */
function seatBlock(acc: Acc, m: MatName, c: THREE.Vector3[], back: boolean) {
  const j = 0.025;
  c = c.map((p) => p.clone().add(v3(R(-j, j), R(-j, j) * 0.6, R(-j, j))));
  const ctr = v3(0, 0, 0);
  for (const p of c) ctr.add(p);
  ctr.multiplyScalar(1 / 8);
  const bev = R(0.04, 0.09);
  const toward = (a: THREE.Vector3, b2: THREE.Vector3, d: number) => a.clone().add(b2.clone().sub(a).normalize().multiplyScalar(d));
  const t4 = toward(c[4], c[7], bev), t5 = toward(c[5], c[6], bev * R(0.6, 1.4));
  const f4 = toward(c[4], c[0], bev), f5 = toward(c[5], c[1], bev * R(0.6, 1.4));
  acc.quad(m, t4, t5, c[6], c[7], ctr);
  acc.quad(m, f4, f5, t5, t4, ctr);
  acc.quad(m, c[0], c[1], f5, f4, ctr);
  // Ends: pentagons (fans from the bottom-back corner).
  acc.tri(m, c[3], c[0], f4, ctr); acc.tri(m, c[3], f4, t4, ctr); acc.tri(m, c[3], t4, c[7], ctr);
  acc.tri(m, c[2], c[1], f5, ctr); acc.tri(m, c[2], f5, t5, ctr); acc.tri(m, c[2], t5, c[6], ctr);
  // (Its back always: the cavea is seen from the passages under it too.)
  void back;
  acc.quad(m, c[3], c[2], c[6], c[7], ctr);
  // Its bed: seen from the passages under the cavea where the core is broken (docs/HOLES-AUDIT.md).
  acc.quad(m, c[0], c[1], c[2], c[3], ctr);
}

/** The jambs and the spandrels share the same arch profile. Each strip
 * turns into the reveal, with no long triangles fanning across the facade.
 * Outer piers are wedges so their ends meet on a radius of the cavea. */
function archBay(b: Builder, acc: Acc, f: Frame, m: MatName, width: number, depth: number,
  base: number, top: number, opening: number, spring: number, radial = false, worn = false) {
  if (b.mode !== 'render') {
    const proxy = arcadeGeo(width, top - base, depth, 1, opening, spring - base);
    proxy.rotateY(Math.atan2(f.z.x, f.z.z)).translate(f.o.x, base, f.o.z);
    b.collideShape(proxy, m);
  }
  if (b.mode === 'collide') return;
  const r = opening / 2, d = depth / 2, lip = worn ? .158 : Math.min(.09, r * .12);
  const edge = (z: number) => radial ? (THEATRE.RO + z) * Math.tan(Math.asin(width / (2 * THEATRE.RO))) + .02 : width / 2;
  const profile = (side: number, z: number) => {
    const pts: THREE.Vector3[] = [];
    const a = Math.PI * .5, outer = edge(z), face = Math.abs(z) === d;
    // Roll the jamb into the face over a quarter circle, broadening near
    // the ground where mortar has accumulated against the foot of the wall.
    const inset = Math.max(0,Math.abs(z)-d+lip);
    const u = face ? r+lip : worn ? r+lip-Math.sqrt(lip*lip-inset*inset) : r;
    const n = worn ? 6 : Math.ceil((spring - base) / 1.5);
    for (let k = 0; k <= n; k++) {
      const spread = worn ? .023*Math.sin(2.4*k+side+f.o.z)+.055*Math.min(k-2,0) : 0;
      pts.push(f.p(side*(u+spread), base+(spring-base)*k/n,z));
    }
    for (let k = 1; k <= 9; k++) pts.push(f.p(side * u * Math.cos(a*k/9), spring + u * Math.sin(a*k/9), z));
    const outside = pts.map((_, k) => k <= n
      ? f.p(side * outer, base + (spring - base) * k / n, z)
      : f.p(side * outer * Math.cos(a*(k-n)/9), top, z));
    // The corner at the spring line needs a separate strip to the coping.
    pts.splice(n + 1, 0, pts[n]);
    outside.splice(n + 1, 0, f.p(side * outer, top, z));
    return { pts, outside };
  };
  for (const side of [-1, 1]) {
    const ctr = f.p(side * (width/2 + r)/2, spring, 0);
    const edgeZ = d - lip;
    const rollZ = edgeZ + lip*Math.SQRT1_2;
    const rings = (worn ? [-d,-rollZ,-edgeZ,edgeZ,rollZ,d] : [-d,-edgeZ,edgeZ,d]).map(z => profile(side,z));
    for (let i = 0; i < rings.length; i++) {
      const { pts, outside } = rings[i];
      if (i) {
        const prev = rings[i-1];
        acc.quad(m,prev.pts[0],pts[0],outside[0],prev.outside[0],ctr);
      }
      for (let j = 1; j < pts.length; j++) {
        if (i === 0 || i === rings.length - 1) {
          const inside = pts[j].clone().lerp(outside[j], .5).addScaledVector(f.z, i ? -d : d);
          // Retain limestone thresholds and continue the brick to the reveals. Bond
          // the spandrels, upper order and pier facings in lateres.
          const face = radial && (base>0 || j>1) ? 'brick' : m;
          acc.quad(face, pts[j-1], pts[j], outside[j], outside[j-1], inside);
        }
        if (i) {
          const prev = rings[i-1];
          acc.quad(radial?'brick':m, prev.pts[j-1], prev.pts[j], pts[j], pts[j-1], outside[j]);
          acc.quad(m, prev.outside[j-1], prev.outside[j], outside[j], outside[j-1], ctr);
        }
      }
    }
  }
}

/** A vaulted arcade bay. The old half-cylinder stood on its side and cut
 * through the second storey. Taper the barrel to the radial masonry. */
function vault(acc: Acc, f: Frame, radius: number) {
  const p = (k: number, w: number, extra: number) => {
    const t = k * Math.PI / 14, r = radius + extra + w * .058;
    return f.p(r * Math.cos(t), 4.25 + r * Math.sin(t) - .06 * Math.sin(w), w);
  };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) {
    const a = -4.8 + i * 1.1, c = a + 1.1;
    const inside = p(k + .5, (a+c)/2, .2);
    // Close both ends of the barrel and the beds at the springing.
    if (i===0 || i===3) {
      const z = i===0 ? a : c;
      acc.quad('brick',p(k,z,0),p(k+1,z,0),p(k+1,z,.44),p(k,z,.44),inside);
    }
    if (k===0 || k===13) {
      const j = k===0 ? 0 : 14;
      acc.quad('brick',p(j,a,0),p(j,c,0),p(j,c,.44),p(j,a,.44),inside);
    }
    for (const r of [0, .44])
      acc.quad('brick', p(k,a,r), p(k+1,a,r), p(k+1,c,r), p(k,c,r), inside);
  }
}

/** A good place to stand: on the lower walkway, looking across the cavea. */
export function theatreView(): { x: number; z: number; y: number; lx: number; lz: number } {
  const rows = caveaRows();
  const w = rows.find((r) => r.kind === 'walk')!;
  const a = -0.62, r = w.r + w.d * 0.45;
  // Across the curve of the seats to the far side and its arcade, the stage at the left.
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: w.y, lx: Math.cos(0.75) * 26, lz: Math.sin(0.75) * 26 };
}
