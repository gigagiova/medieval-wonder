import { catenaFacing } from './catena';
import { buildCistern } from './cistern';
export { CISTERN, cisternDatum } from './cistern';
import { obelisks, sanctum, serpentStone } from './iseum-order';
import { iseumCella } from './iseum-cella';
import { iseumDatum, iseumPodium } from './iseum-podium';
import { petrusCaballi } from './petrus-caballi';
import { slump } from '../arch/fall';
import { marketStall, millWheel } from './craft';
import * as THREE from 'three';
import { Builder, rng } from '../builder';
import type { MatName } from '../materials';
import { brickBay } from '../arch/brick-bay';
import { arcadeGeo, ruin, column, fallenDrum, pyramidRoof, gable, ringGeo, wellHead } from '../shapes';
import { Acc, Frame } from '../arch/kit';
import { dedication } from '../arch/carve';
import { tiledGable } from '../arch/roof';
import { torch, brazier, lucerna, candle, bracketLantern } from '../lights';
import { fastTerrain, toWorldXZ, toLocalXZ, SITE } from '../displace';
import { markReadable } from './readables';
import { placeProp } from '../props';

// The monuments of Benevento as they stood in AD 700, each built in its own
// frame (world.ts sets the site): the Arch of Trajan, now the Porta Aurea of
// the Lombard walls; the arch at the forum now a gate; the theatre lived in;
// the amphitheatre quarried for the walls and burnt for lime; the 7th-century
// Torre della Catena; S. Ilario outside Porta Aurea; the remains of
// the Iseum before the bishop's church; the Lombard cemetery with its poles; the stump
// of the sacred walnut by the Sabato; a mill; the forum and its market; a
// Roman cistern under the dukes' orchard.

let rand = rng(1);
const R = (a: number, b: number) => a + (b - a) * rand();
const seed = (s: number) => { rand = rng(s); };
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Flip a geometry's faces inward (vaults and domes seen from inside). */
function inward(g: THREE.BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g;
  const p = n.attributes.position.array as Float32Array;
  const nr = n.attributes.normal?.array as Float32Array | undefined;
  for (let i = 0; i < p.length; i += 9) {
    for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
    if (nr) { for (let k = 0; k < 3; k++) { const t = nr[i + 3 + k]; nr[i + 3 + k] = nr[i + 6 + k]; nr[i + 6 + k] = t; } }
  }
  if (nr) for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
  return n;
}
/** A barrel vault (half cylinder seen from inside), axis along local x. */
function vault(b: Builder, m: MatName, len: number, r: number, x: number, y: number, z: number, ry: number) {
  const g = inward(new THREE.CylinderGeometry(r, r, len, 20, Math.max(1, Math.round(len)), true, 0, Math.PI));
  g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2);
  b.geo(m, g, x, y, z, ry, false);
}

// Architectural model lives separately from the other monuments.
export { arcusTraiani } from './arcus-traiani';

// ---------------------------------------------------------------- Arch "del Sacramento" (a gate)
/** Passage along local z. Brick core, its marble long since prised away. */
export function arcusSacramenti(b: Builder) {
  seed(77);
  const W = 10.15, D = 4.44, OW = 4.4, SP = 4.4;
  // The threshold and the walk above it have one architectural datum.
  const previous = b.absY;
  const datum = fastTerrain(SITE.x,SITE.z);
  b.absY = datum;
  // Keep the original collision volume. The rendered brick courses
  // turn into the soffit, with no second arch hanging below the vault.
  const mode=b.mode;
  if(mode!=='render'){
    b.mode='collide';
    b.geo('brick', arcadeGeo(W, 11.2, D, 1, OW, SP + 3), 0, -3.3, 0, 0);
    b.mode=mode;
  }
  brickBay(b,Frame.facade(0,0,1,0,0,1),0,0,-3.3,W,11.2,D,OW,SP+3,'brick');
  ruin(b, 'brick', W, 2.4, D, 0, 7.8, 0, 0, 0.75);
  b.box('marble', 1.6, 2.1, .34, -(OW / 2 + 1.3), 0.4, D / 2 - .035, 0, false);
  torch(b, -(OW / 2 + 0.3), 3.0, -D / 2 - 0.3, Math.PI);
  markReadable('sacramentum', -(OW / 2 + 1.3), 1.4, D / 2 + 0.25, datum);
  b.absY = previous;
  // Follow the actual surviving polygon (way 423814415). The sloping
  // ground meets the buried foot. The worn courses share a level datum.
  const ring=[[-71.15,-52.37],[-73.17,-49.49],[-72.74,-47.04],[-70.33,-46.76],[-69.12,-50.47]];
  const tower=new Acc(), cx=-71.30, cz=-49.23;
  const pt=(x:number,z:number,h:number)=>{
    const dx=x-SITE.x, dz=z-SITE.z;
    return new THREE.Vector3(dx*SITE.c-dz*SITE.s,h,dx*SITE.s+dz*SITE.c);
  };
  b.absY=fastTerrain(cx,cz);
  const core=pt(cx,cz,2);
  const sections=[-3,.1,.76,1.37,1.49,2.15,3.14,3.27,4.36,5.4,6.2,6.48];
  let prev:THREE.Vector3[]=[];
  for(const y of sections){
    const rim=ring.flatMap(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length];
      return [.045,.32,.68,.953].map(t=>{
        const X=x+(u-x)*t, Z=z+(v-z)*t;
        const k=1-.019*y+.026*Math.sin(X*3+y*2+Z);
        const wear=.05*Math.sin(X*2+Z+y)+(y>6 ? (.27*Math.sin(X+Z)+.1*Math.sin(3*Z)) : 0);
        return pt(cx+(X-cx)*k,cz+(Z-cz)*k,y+wear);
      });
    });
    if(prev.length)for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      const m=y===1.49||y===3.27?'brick':i%4===3?'block':'curtain';
      tower.quad(m,prev[i],prev[j],rim[j],rim[i],core);
    }
    prev=rim;
  }
  for(let i=0;i<prev.length;i++)tower.tri('rubble',prev[i],prev[(i+1)%prev.length],pt(cx,cz,6.29),core);
  tower.flush(b,true,true);
  b.absY=previous;
}

// ---------------------------------------------------------------- the theatre, lived in
// Built block by block in theatrum.ts.
export { theatrum } from './theatrum';

// ---------------------------------------------------------------- the amphitheatre, quarried
export function amphitheatrum(b: Builder) {
  seed(301);
  const A = 48, B = 38, a = 27, bb = 17;
  const N = 56;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const ox = Math.cos(t) * A, oz = Math.sin(t) * B, ix = Math.cos(t) * a, iz = Math.sin(t) * bb;
    const mx = (ox + ix) / 2, mz = (oz + iz) / 2, L = Math.hypot(ox - ix, oz - iz);
    const ry = Math.atan2(ox - ix, oz - iz) - Math.PI / 2;
    // Radial walls: mostly cut down to stumps, some still standing to the first vault.
    const standing = (i > 6 && i < 13) || (i > 34 && i < 38);
    const h = standing ? R(7, 10) : R(0.4, 3.2);
    ruin(b, rand() < 0.6 ? 'rubble' : 'bigstone', L * R(0.5, 1), h, 1.1, mx, -0.4, mz, ry, standing ? 0.3 : 0.8);
    if (standing && i % 2 === 0) {
      const t2 = ((i + 0.5) / N) * Math.PI * 2;
      const bay = 2 * A * Math.sin(Math.PI / N);
      b.geo('block', arcadeGeo(bay + 0.1, 9, 1.2, 1, bay * 0.62, 5), Math.cos(t2) * A, -0.4, Math.sin(t2) * B, -t2 - Math.PI / 2);
    }
  }
  // Podium wall round the arena, a sunken floor of mud and weeds.
  for (let i = 0; i < 28; i++) {
    const t0 = (i / 28) * Math.PI * 2, t1 = ((i + 1) / 28) * Math.PI * 2;
    const x0 = Math.cos(t0) * a, z0 = Math.sin(t0) * bb, x1 = Math.cos(t1) * a, z1 = Math.sin(t1) * bb;
    if (rand() < 0.3) continue;
    ruin(b, 'block', Math.hypot(x1 - x0, z1 - z0) + 0.1, R(0.6, 2.2), 0.9, (x0 + x1) / 2, -0.5, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2, 0.6);
  }
  // Spoil heaps and blocks waiting for carts; a lime kiln burning marble.
  for (let i = 0; i < 9; i++) {
    const t = R(0, 6.28), r = R(0.7, 1.15);
    const x = Math.cos(t) * A * r, z = Math.sin(t) * B * r;
    b.geo('rubble', slump(R(2, 3.5), R(1.2, 2.2)), x, 0, z, R(0, 3));
    for (let k = 0; k < 4; k++) b.box(rand() < 0.5 ? 'marble' : 'block', R(0.6, 1.2), R(0.4, 0.7), R(0.5, 1), x + R(-3, 3), -0.2, z + R(-3, 3), R(0, 3));
  }
  const kx = A + 9, kz = 6;
  b.geo('rubble', ringGeo(2.2, 1.4, 3.0), kx, -0.3, kz);
  b.box('rubble', 1.0, 1.2, 0.9, kx + 2.0, -0.3, kz, 0);
  b.lamp('brazier', V3(kx, 2.2, kz), false, 'brazier', 1.4);
  for (let k = 0; k < 6; k++) b.box('marble', R(0.5, 0.9), R(0.3, 0.5), R(0.4, 0.8), kx + R(-4, 4), -0.2, kz + R(3, 6), R(0, 3));
  markReadable('calcaria', kx + 2.4, 1.0, kz + 0.2);
}

// ---------------------------------------------------------------- Torre della Catena
/** A 7th-century fort tower guarding the theatre, the amphitheatre and the Appia. Door to local -x. */
export function turrisCatenae(b: Builder) {
  seed(640);
  const W = 11.6, D = 8.0, H = 15, T = 1.6, H1 = 4.6;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: MatName = 'rubble') => b.box(m, w, h, d, x, y, z, 0);
  // Retain the exact collision proxies for the room and doorway.
  const mode=b.mode;
  if(mode!=='render'){
    b.mode='collide';
    box(T, H1, (D - 1.2) / 2, -W / 2 + T / 2, -0.4, -(D + 1.2) / 4);
    box(T, H1, (D - 1.2) / 2, -W / 2 + T / 2, -0.4, (D + 1.2) / 4);
    box(T, H1 - 2.3, 1.2, -W / 2 + T / 2, 2.3 - 0.4, 0);
    box(T, H1, D, W / 2 - T / 2, -0.4, 0);
    box(W - 2 * T, H1, T, 0, -0.4, -D / 2 + T / 2);
    box(W - 2 * T, H1, T, 0, -0.4, D / 2 - T / 2);
    box(W, H - H1, D, 0, H1 - 0.4, 0);
    b.mode=mode;
  }
  if(mode!=='collide')catenaFacing(b,W,D,T,H1-.4,H-.4);
  // Retain the seeded sequence for the worn parapet after retiring the
  // unsupported metal strips on the outside of the battered tower.
  for (let i=0;i<6;i++) R(-3,3);
  ruin(b, 'rubble', W, 1.6, 0.8, 0, H - 0.4, -D / 2 + 0.4, 0, 0.6);
  ruin(b, 'rubble', W, 1.4, 0.8, 0, H - 0.4, D / 2 - 0.4, 0, 0.6);
  pyramidRoof(b, D + 0.5, 2.0, 0, H - 0.6, 0);
  // Inside: a guard room, a ladder to the floor above, a brazier.
  b.box('wood', W - 2 * T, 0.2, D - 2 * T, 0, H1 - 0.4, 0, 0, true);
  for (let i = 0; i < 9; i++) b.box('wood', 0.06, 0.06, 0.5, W / 2 - T - 0.5, 0.3 + i * 0.42, 0, 0, false);
  b.box('wood', 0.08, 4.2, 0.08, W / 2 - T - 0.5, -0.2, -0.25, 0, false); b.box('wood', 0.08, 4.2, 0.08, W / 2 - T - 0.5, -0.2, 0.25, 0, false);
  b.box('wood', 1.6, 0.06, 0.6, 0, 0.8, D / 2 - T - 0.4, 0, false);
  b.lamp('torch', V3(1.2, 0.3, -1.2), false, 'brazier', 0.6);
  torch(b, -W / 2 - 0.1, 3.0, 1.0, -Math.PI / 2);
  markReadable('catena', 0.2, 0.9, D / 2 - T - 0.4);
}

export { sanctusHilarius } from './sanctus-hilarius';

// ---------------------------------------------------------------- the Iseum
// Reconstructed tetrastyle approach and roofless sanctuary in the bishop's
// quarter (HISTORY.md §5). The original location and elevation are uncertain.
export function iseum(b: Builder) {
  const previous = b.absY;
  b.absY = iseumDatum();
  try {
    iseumPodium(b);
    iseumCella(b, 6.56);
    obelisks(b);
    sanctum(b);
  } finally {
    b.absY = previous;
  }
  // The bull and seated figures are scanned sculpture in spolia.ts.
  markReadable('apis', -5.5, .9, -8.6);
  // The relief of the Lady with the serpent at her brow, propped against the podium.
  serpentStone(b);
}

// ---------------------------------------------------------------- the Lombard cemetery
export { necropolis } from './necropolis';

// ---------------------------------------------------------------- the walnut by the Sabato
/** The stump of the sacred walnut, cut down at Barbatus' word (c. 663): sprouting still. */
export function nux(b: Builder) {
  seed(663);
  // Scanned torn bark and roots. The broad base has a separate, low
  // collision cylinder so broken twigs cannot catch the player's feet.
  if(placeProp(null,'tree_stump_01',0,-.13,0,.69,2.35)){
    b.collideShape(new THREE.CylinderGeometry(.75,1.2,1.19,14).translate(0,.37,0),'wood');
  }else b.geo('wood',new THREE.CylinderGeometry(.77,1.24,1.22,16),0,.38,0);
  for(let i=0;i<9;i++){
    const a=i*2.399,r=R(.77,1.35),x=Math.sin(a)*r,z=Math.cos(a)*r;
    placeProp(null,i%2?'pine_roots':'dry_branches_medium_01',x,-.06,z,a+1.4,R(.95,1.65));
    if(i%3===0)placeProp(null,'fern_02',x,0,z,a,1.46);
  }
  const twig=(start:THREE.Vector3,end:THREE.Vector3,radius:number)=>{
    const d=end.clone().sub(start), mid=start.clone().lerp(end,.5);
    const g=new THREE.CylinderGeometry(radius*.54,radius,d.length()+.025,6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.normalize()));
    b.geo('wood',g,mid.x,mid.y,mid.z,0,false,0,0,true);
  };
  for(let j=0;j<7;j++){
    const a=R(.8,5.5),x=Math.sin(a),z=Math.cos(a);
    let q=V3(.57*x,.11,.57*z);
    for(let h=0;h<5;h++){
      const p=q;
      q=p.clone().add(V3(x*.135+R(-.12,.12),R(.2,.43),z*.13+R(-.12,.12)));
      twig(p,q,.05-.008*h);
      const tip=q.clone().add(V3(R(-.35,.35),R(.12,.42),R(-.34,.34)));
      twig(q,tip,.012);
      for(let k=0;k<6;k++){
        const t=q.clone().lerp(tip,(k+1)/6);
        b.geo('leaf',new THREE.SphereGeometry(.069,5,3).scale(1,.092,.45),t.x,t.y,t.z,a+k*1.7,false,.16,.49,true);
      }
    }
  }
  // A votive light on a stone in front of the cut trunk.
  b.box('block',.61,.68,.48,.53,-.12,1.25,.18,false);
  candle(b,.55,.55,1.26,.32);
  candle(b,.39,.55,1.31,.18);
  // A ring of stones, old ash, a stake with a rotting goatskin.
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.box('limestone', R(0.5, 0.8), R(0.35, 0.6), R(0.4, 0.6), Math.cos(a) * 5.2, -0.15, Math.sin(a) * 5.2, a); }
  b.box('ember', 1.0, 0.04, 1.0, 3.0, -0.02, -1.5, 0.3, false);
  b.box('wood', 0.1, 2.6, 0.1, -2.6, -0.4, 2.2, 0, true, 0.1, 0);
  b.box('cloth', 0.7, 0.9, 0.04, -2.6, 1.2, 2.25, 0.4, false, 0, 0.15);

  markReadable('nux', 0.0, 1.0, 1.4);
}

// ---------------------------------------------------------------- the mill
/** A water mill on a leat off the Sabato: undershot wheel, two millstones inside. Door to local -z. */
export function molendinum(b: Builder, group?: THREE.Group) {
  seed(721);
  const W = 7, D = 5.4, H = 4.2, T = 0.6;
  b.box('rubble', W, H, T, 0, -0.4, D / 2 - T / 2);
  b.box('rubble', T, H, D, -W / 2 + T / 2, -0.4, 0);
  b.box('rubble', T, H, D, W / 2 - T / 2, -0.4, 0);
  b.geo('rubble', arcadeGeo(W, H, T, 1, 1.1, 2.35), 0, -0.4, -D / 2 + T / 2, 0);
  gable(b, W + 0.4, D + 0.4, 1.6, 0, H - 0.4, 0, 0, 'rubble', 0.45);
  // Millstones on a timber stage, hopper above, sacks.
  b.geo('limestone', new THREE.CylinderGeometry(0.75, 0.75, 0.25, 20), -1, 0.7, 0.5, 0, true);
  b.geo('limestone', new THREE.CylinderGeometry(0.75, 0.75, 0.22, 20), -1, 0.95, 0.5, 0, false);
  b.box('wood', 2.2, 0.55, 2.0, -1, -0.1, 0.5);
  b.geo('wood', new THREE.ConeGeometry(0.5, 0.7, 4, 1, true).rotateX(Math.PI), -1, 1.75, 0.5, 0.78, false);
  // Sacks bulge at the base and gather into an irregular tied mouth.
  const sack = new THREE.LatheGeometry([[0,0],[.18,.01],[.24,.09],[.26,.28],[.21,.5],
    [.075,.63],[.07,.68],[.13,.74],[.065,.72],[0,.67]].map(([r,h])=>new THREE.Vector2(r,h)),11);
  for (let i=0;i<7;i++) {
    const outside = i>=5;
    const x = outside ? 2.28+(i-5)*.55 : 2.2+R(-.09,.09);
    const z = outside ? -3.1+R(-.08,.08) : -1.6+i*.57;
    b.geo('cloth',sack.clone().scale(R(.91,1),R(.83,1.07),1),x,-.04,z,R(-.3,.3),true,R(-.1,.15),R(-.1,.12));
  }
  bracketLantern(b,2.45,2.14,-D/2,Math.PI);
  bracketLantern(b,0,2.17,D/2-T,Math.PI);
  // Patched stone plinth under the wheel house.
  for (let i=0;i<8;i++) {
    const z=-2.51+i*.71;
    b.box('limestone',.2,R(.29,.55),.68,W/2,-.09,z,R(-.045,.045),false);
  }
  if(group) {
    placeProp(null,'wicker_basket_02',1.48,0,-3.43,.45,.91);
    placeProp(null,'wooden_bucket_01',4.7,0,-1.32,.32,.96);
  }
  // The leat and the wheel outside the east wall.
  b.box('rubble', 1.0, 1.4, 9, W / 2 + 1.6, -1.4, 0);
  b.box('rubble', 1.0, 1.4, 9, W / 2 + 3.8, -1.4, 0);
  if(group) millWheel(group);
  for(const sign of [-1,1]) {
    b.box('wood',.24,1.94,.27,6.2+sign*.89,-.15,0);
    b.box('wood',.41,.18,.53,6.2+sign*.89,1.54,0);
  }
  b.geo('wood', new THREE.CylinderGeometry(.13,.13,4.5,10),5.1,1.77,0,0,false,0,Math.PI/2);
  markReadable('molendinum', 2.2, 0.9, -0.6);
}

// ---------------------------------------------------------------- the forum and its market
/** Market on the old forum: trestles under awnings among the columns of a temple (module coords of the old roman()). */
export function forumMarket(b: Builder) {
  seed(312);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + R(-0.2, 0.2), r = R(8, 13);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, ry = -a + Math.PI / 2;
    marketStall(b,x,z,ry,i);
    // Preserve the surveyed arrangement when changing the table dressing.
    for(let k=0;k<21;k++) rand();
  }
  brazier(b, 0, 0);
  const pedestal=new Acc();
  dedication(pedestal,Frame.facade(4.5,-3.5,Math.cos(.3),-Math.sin(.3),Math.sin(.3),Math.cos(.3)));
  pedestal.flush(b);
  b.collide(new THREE.BoxGeometry(1,1.3,1).rotateY(.3).translate(4.5,.45,-3.5));
  markReadable('genius', 4.5, 1.2, -2.9);
}

// ---------------------------------------------------------------- the dukes' orchard and the cistern under it
export function cisterna(b: Builder) {
  seed(760);
  buildCistern(b);
  // Roman columns stacked in the orchard by the duke's men: six granite and marble shafts, two set
  // upright to carry a vine, the rest lying in a rough ring. Sixty years on Arechis II will raise
  // S. Sophia here on a ring of six Roman columns (the plan is a star; the columns are spolia).
  const ring = (k: number) => [9 + Math.cos((k / 6) * Math.PI * 2) * 3.4, 9 + Math.sin((k / 6) * Math.PI * 2) * 3.4];
  for (let k = 0; k < 6; k++) {
    const [x, z] = ring(k), m: MatName = k % 2 ? 'marble' : 'limestone';
    if (k === 1 || k === 4) column(b, x, -0.1, z, 3.48, 0.3, 0, m);
    else fallenDrum(b, x + R(-0.5, 0.5), z + R(-0.5, 0.5), 0.3, R(2.6, 3.6), (k / 6) * Math.PI * 2 + Math.PI / 2 + R(-0.3, 0.3));
  }
  // A trained vine clings to the crosspiece between the reused shafts.
  const vine = new THREE.CatmullRomCurve3(Array.from({length:30},(_,i)=>{
    const t=i/29, d=3.4-6.8*t;
    return V3(9+.5*d+.087*Math.sin(40*t),3.46+.12*Math.sin(t*28),9+.866*d+.12*Math.cos(t*40));
  }));
  b.box('wood',.18,.17,7.36,9,3.34,9,Math.PI/6,false);
  b.geo('wood',new THREE.TubeGeometry(vine,40,.046,5),0,0,0,0,false,0,0,true);
  for(let i=0;i<28;i++){
    const a=vine.getPoint(i/28), c=a.clone().add(V3(R(-.38,.38),R(-.84,-.22),R(-.25,.25)));
    const shoot=new THREE.QuadraticBezierCurve3(a,a.clone().add(V3(.3,.19,-.14)),c);
    b.geo('wood',new THREE.TubeGeometry(shoot,6,.012,3),0,0,0,0,false,0,0,true);
    for(let j=0;j<6;j++) {
      const p=shoot.getPoint(R(.1,.98));
      b.geo('leaf',new THREE.CircleGeometry(R(.062,.14),5),p.x,p.y,p.z,R(0,6),false,R(-1,1),R(-1,1),true);
    }
  }
  markReadable('sophia', 9, 1.0, 9 - 3.4 + 0.9);
}


// The reservoir and its link to the rampart at Porta Summa.
export { castellumAquae } from './castellum-aquae';

export { wellHead, placeProp, SITE, toLocalXZ, toWorldXZ, tiledGable, Acc };

// ---------------------------------------------------------------- ad Caballum
/**
 * The place "ad Caballum" before the dukes' curtis: a small square named after a Roman equestrian
 * statue still on its base (two fragments of an equestrian monument came out of Piazza Piano di
 * Corte in 1920 and are in the Museo del Sannio's depot), and on its east side the little church of
 * S. Petrus ad Caballum: a hall with one apse under two domes in a row, the type of S. Ilario a
 * Port'Aurea, of which Bertelli (1992) calls the two the southern prototypes; later turned into a
 * house. Graves round it. See docs/benevento/HISTORY.md §5 "Ad Caballum".
 * Local frame: x east, z south; the statue at (-4, -2), the church's west door at x = 1.4.
 */
export const CABALLUM = { statue: [-4, -2] as [number, number], church: { x: 7.4, z: 3.0, L: 12.0, W: 7.0 } };

/** A limb from p to q (local, y above the ground), radius r0 at p and r1 at q. */
function limb(b: Builder, m: MatName, p: THREE.Vector3, q: THREE.Vector3, r0: number, r1: number, seg = 10, collide = false) {
  const d = q.clone().sub(p), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
  const c = p.clone().add(q).multiplyScalar(0.5);
  b.geo(m, g, c.x, c.y, c.z, 0, collide);
}
/** An ellipsoid with semi-axes (a, bb, c) at p, turned by ry about y and rz about z. */
function blob(b: Builder, m: MatName, p: THREE.Vector3, a: number, bb: number, c: number, rz = 0, ry = 0, seg = 14) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.6)));
  g.scale(a, bb, c);
  b.geo(m, g, p.x, p.y, p.z, ry, false, 0, rz);
}

export function adCaballum(b: Builder) {
  seed(742);
  const [sx, sz] = CABALLUM.statue;
  // ---- the statue: a Roman horse with its rider broken off at the waist, on a pedestal of reused
  // blocks. Over life size, as these monuments were (horse ~2.4 m long).
  const m: MatName = 'marble';
  // Pedestal: footing, die, crowning moulding; the die's face once carried the dedication.
  b.box('limestone', 3.6, 0.45, 2.0, sx, -0.25, sz, 0);
  b.box(m, 3.1, 1.55, 1.5, sx, 0.2, sz, 0);
  b.box(m, 3.4, 0.28, 1.75, sx, 1.75, sz, 0);
  b.box('limestone', 1.6, 0.6, 0.06, sx, 0.65, sz + 0.77, 0, false);
  const top = 2.03;
  const P = (x: number, y: number, z = 0) => V3(sx + x, top + y, sz + z);
  // Horse, walking to the east (+x), the near foreleg lifted, as the classic equestrian statue.
  blob(b, m, P(0, 1.38), 1.05, 0.48, 0.42, 0, 0, 18);           // barrel
  blob(b, m, P(0.78, 1.45), 0.48, 0.5, 0.4, 0.2);                // chest and shoulders
  blob(b, m, P(-0.78, 1.42), 0.5, 0.48, 0.41, -0.1);             // haunches
  limb(b, m, P(0.95, 1.6), P(1.38, 2.3), 0.3, 0.19, 12);          // neck
  blob(b, m, P(1.32, 2.33), 0.2, 0.17, 0.12, 0.6);               // crest/poll
  limb(b, m, P(1.4, 2.32), P(1.82, 1.98), 0.15, 0.09, 10);        // head, muzzle down
  for (const s of [-1, 1]) limb(b, m, P(1.42, 2.42, s * 0.07), P(1.4, 2.6, s * 0.08), 0.04, 0.01, 5); // ears
  // Legs: hind pair and the far foreleg on the plinth; the near foreleg raised and broken at the knee.
  const leg = (x: number, z: number, kneeDx: number) => {
    limb(b, m, P(x, 1.12, z), P(x + kneeDx, 0.55, z), 0.13, 0.09, 8);
    limb(b, m, P(x + kneeDx, 0.55, z), P(x + kneeDx * 0.6, 0.05, z), 0.08, 0.07, 8);
    blob(b, m, P(x + kneeDx * 0.6, 0.06, z), 0.1, 0.07, 0.09);
  };
  leg(-0.9, 0.2, -0.08); leg(-0.85, -0.2, 0.05); leg(0.85, -0.2, 0.04);
  limb(b, m, P(0.88, 1.15, 0.2), P(1.18, 0.75, 0.2), 0.13, 0.09, 8);  // the lifted near foreleg, stump
  limb(b, m, P(-1.05, 1.5), P(-1.25, 0.75, 0.04), 0.11, 0.05, 8);     // tail
  // The rider: thighs along the flanks and the hips; above the waist only a rough break.
  for (const s of [-1, 1]) limb(b, m, P(0.05, 1.86, s * 0.3), P(0.35, 1.3, s * 0.43), 0.13, 0.09, 8);
  blob(b, m, P(-0.02, 2.0), 0.32, 0.26, 0.3);
  b.geo('rubble', new THREE.DodecahedronGeometry(0.24, 0), sx - 0.02, top + 2.2, sz, 0.4, false);
  // A cloak's edge falling over the horse's quarters.
  b.box(m, 0.55, 0.06, 0.7, sx - 0.5, top + 1.86, sz, 0, false, 0, 0.35);
  // The pieces that have fallen: the rider's arm and a hoof in the weeds by the base.
  fallenDrum(b, sx + 2.4, sz + 1.4, 0.12, 0.8, 0.7);
  b.box(m, 0.35, 0.22, 0.3, sx - 2.1, -0.1, sz + 1.3, 0.4, false);
  markReadable('caballus', sx, 1.2, sz + 1.1);
  // Old paving slabs round the base, many lifted.
  for (let i = 0; i < 26; i++) {
    const x = sx + R(-5, 5), z = sz + R(-4, 4);
    if (Math.abs(x - sx) < 2.0 && Math.abs(z - sz) < 1.2) continue;
    b.box('limestone', R(0.9, 1.5), 0.14, R(0.6, 1.1), x, -0.1, z, R(-0.15, 0.15), false, R(-0.03, 0.03), R(-0.03, 0.03));
  }

  petrusCaballi(b, CABALLUM.church);
  placeProp(null, 'nettle_plant', CABALLUM.church.x - 7.3, 0, CABALLUM.church.z - 5.5, 0.4, 3);
  placeProp(null, 'weed_plant_02', sx + 1.4, 0, sz - 1.2, 1.1, 3);
  placeProp(null, 'weed_plant_02', sx - 1.6, 0, sz + 1.0, 2.1, 2.6);
}
