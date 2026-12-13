import { local, t as tr } from './story/copy';
import { attrition } from './benevento/fringe-wear';
import { fringeInk } from './benevento/fringe-plan';
import { distPolyline } from './benevento/geo';
import { fitSheet, sheet, inkRemains, remainsPath } from './cartography';
import { ruins, ruinInk, cellaruloFinds, shelterInk } from './benevento/cellarulo-plan';
import { courtPlan, courtLines } from './benevento/triggio';
import { conversationNotes, knowsOxShelter } from './npc/tales';
import * as THREE from 'three';
import { getMapData, type Teleport } from './world';
import { VIPER_TRAIL, LORE } from './benevento/lore';
import './atlas.css';
import { worldTerrain } from './displace';
import { discovered, reread } from './benevento/secrets';

// A hand-drawn map of the town and its surroundings, in the manner of a
// monastic scribe: aged parchment, sepia ink with a trembling hand,
// watercolour washes over the houses. Drawn once to a canvas; a separate
// camera transform drives the live labels, pick targets and bearings.

type MapData = ReturnType<typeof getMapData>;

// Region shown: north (-z) up, +x right, metres.
const CX = -280, CZ = -185, HALF = 1360;

const INK = '#3b2a1a', INK_SOFT = 'rgba(59,42,26,0.55)', RED = '#8e2216';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ drawing

function drawBase(ctx: CanvasRenderingContext2D, S: number, d: MapData) {
  const rnd = seeded(31);
  const k = S / (HALF * 2); // px per metre
  const P = (x: number, z: number): [number, number] => [(x - (CX - HALF)) * k, (z - (CZ - HALF)) * k];
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  const edge = tornEdge(ctx, S, rnd);
  ctx.save();
  parchment(ctx, S, rnd);

  hachures(ctx, d, P, k);
  fields(ctx, d, P, k, rnd);
  rivers(ctx, d, P, k, rnd);
  roads(ctx, d, P, k, rnd);
  plots(ctx, d, P, k);

  for (let i = 0; i < d.trees.length; i += 2) tree(ctx, ...P(d.trees[i].x, d.trees[i].y), Math.max(k, 0.6) * 2.2, rnd);

  // The parchment extends beyond the playable forest. Carry its ink
  // through the margins without adding any trees to the streamed world.
  const scatter = seeded(1027);
  const b = d.bounds;
  for (let z = sheet.z0; z < sheet.z1; z += 12) for (let x = sheet.x0; x < sheet.x1; x += 12) {
    const u = x + scatter() * 12, v = z + scatter() * 12;
    if (u >= b.x0 && u <= b.x1 && v >= b.z0 && v <= b.z1) continue;
    if (scatter() > .66 + .17 * Math.cos(u * .04) * Math.sin(v * .06)) continue;
    if (d.rivers.some(r => distPolyline(u, v, r.pts) < r.w * .6 + 6)) continue;
    if (d.roads.some(r => distPolyline(u, v, r.pts) < r.w * .5 + 5)) continue;
    tree(ctx, ...P(u, v), Math.max(k, .6) * 2.2, scatter);
  }

  inkwork(ctx,d,P,k,rnd);
  wall(ctx,d,P,k,rnd);
  glyphs(ctx, d, P, k, rnd);
  creases(ctx,S,rnd);
  fog(ctx, S, rnd);
  ctx.restore();
  burn(ctx, S, edge);
  // Cut the sheet once. Replaying this outline as a clip on every stroke
  // forces software rasterizers to resolve thousands of complex masks.
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = '#000';
  edge();
  ctx.fill();

  ctx.restore();
}

/** Gardens, vines, pens and ruins inside the walls: hatched patches with a pale wash. */
function plots(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number) {
  const fill: Record<string, string> = { orto: 'rgba(120,150,70,0.22)', vinea: 'rgba(110,80,110,0.18)', pratum: 'rgba(140,160,90,0.16)', ruina: 'rgba(120,110,95,0.22)', stabulum: 'rgba(160,130,80,0.2)',
    pomarium: 'rgba(95,135,70,0.24)', casalinum: 'rgba(150,120,85,0.22)', calcaria: 'rgba(170,165,150,0.25)', coemeterium: 'rgba(110,105,100,0.22)', area: 'rgba(170,150,90,0.18)' };
  ctx.save();
  for (const p of d.plots) {
    if(p.kind==='verge'||p.frontage)continue;
    ctx.beginPath();
    p.pts.forEach(([x, z], i) => { const [a, b] = P(x, z); if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b); });
    ctx.closePath();
    ctx.fillStyle = fill[p.kind] ?? 'rgba(140,160,90,0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,60,40,0.3)';
    ctx.lineWidth = Math.max(0.5, k * 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

/** Short bundles of fine pen strokes follow the fall of the land outside town. */
function hachures(ctx: CanvasRenderingContext2D, d: MapData, P: (x:number,z:number)=>[number,number], k:number) {
  const random = seeded(514);
  ctx.save();
  ctx.lineWidth = .86;
  for (let i=0; i<5400; i++) {
    const x=CX+(random()*2-1)*HALF, z=CZ+(random()*2-1)*HALF;
    if (insidePoly(x,z,d.wall)) continue;
    const dx=worldTerrain(x+18,z)-worldTerrain(x-18,z);
    const dz=worldTerrain(x,z+18)-worldTerrain(x,z-18);
    const slope=Math.min(1,Math.hypot(dx,dz)/6);
    if (slope<.22) continue;
    ctx.save();
    ctx.translate(...P(x,z));
    ctx.rotate(Math.atan2(dz,dx));
    ctx.strokeStyle='rgba(76,49,22,'+(.11+.2*slope)+')';
    ctx.beginPath();
    for (let j=-3;j<=3;j++) {
      const y=j*3.3, len=k*(6+19*slope)*(1-.06*Math.abs(j))*(.62+random()*.38);
      ctx.moveTo(-len*.5,y+random());
      ctx.quadraticCurveTo(0,y+random()*2,len*.5,y*1.12);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Fields and meadows round the town: strips in loose patches, tufts of grass. */
function fields(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number, rnd: () => number) {
  ctx.save();
  for (let f = 0; f < 70; f++) {
    const x = CX - HALF + rnd() * HALF * 2, z = CZ - HALF + rnd() * HALF * 2;
    if (insidePoly(x, z, d.wall)) continue;
    const [px, py] = P(x, z);
    const w = (40 + rnd() * 60) * k, h = (25 + rnd() * 40) * k, rot = rnd() * Math.PI;
    ctx.save();
    ctx.translate(px, py); ctx.rotate(rot);
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(140,150,90,0.1)' : 'rgba(170,140,80,0.1)';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(80,70,40,0.18)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let y = -h / 2 + 2; y < h / 2; y += Math.max(2.5, k * 5)) { ctx.moveTo(-w / 2 + 1, y); ctx.lineTo(w / 2 - 1, y); }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** The two rivers: a grey-green wash between trembling banks. */
function rivers(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number, rnd: () => number) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of d.rivers) {
    const points = r.pts;
    const pts = points.map(([x, z]) => P(x, z));
    ctx.strokeStyle = 'rgba(110,130,125,0.45)';
    ctx.lineWidth = r.w * k * 1.2;
    wobblyPath(ctx, pts, rnd, 0.5); ctx.stroke();
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = Math.max(0.6, k * 0.6);
    for (const s of [-1, 1]) {
      const side = points.map(([x, z], i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        return P(x - (dz / l) * s * r.w * 0.6, z + (dx / l) * s * r.w * 0.6);
      });
      wobblyPath(ctx, side, rnd, 0.6); ctx.stroke();
      ctx.save();
      ctx.strokeStyle = '#382e1a47';
      ctx.lineWidth = .85;
      for (const f of [.28,.63,.87,1.17]) {
        const wash = side.map(([x,y],i):[number,number]=>[x*f+pts[i][0]*(1-f),y*f+pts[i][1]*(1-f)]);
        ctx.setLineDash([14+9*f, 4, 3, 6, 32, 9]);
        wobblyPath(ctx, wash, rnd, .74);
        ctx.stroke();
      }
      ctx.restore();
    }
    const mid = r.pts[Math.floor(r.pts.length * 0.35)], nx = r.pts[Math.floor(r.pts.length * 0.35) + 3];
    const [lx, ly] = P(mid[0], mid[1]);
    label(ctx, r.name === 'Calor' ? 'Calor fluvius' : 'Sabbatus fluvius', lx, ly - r.w * k, Math.max(10, k * 22), Math.atan2(nx[1] - mid[1], nx[0] - mid[0]), true, 'center');
  }
  ctx.restore();
}

function roads(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number, rnd: () => number) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const lane of d.streets) if (lane.reference) {
    ctx.beginPath();
    for (const p of lane.pts) ctx.lineTo(...P(p.x, p.y));
    ctx.strokeStyle = 'rgba(250,224,174,.88)';
    ctx.lineWidth = Math.max(1, lane.w*k);
    ctx.stroke();
  }
  const main=d.streets.find(s=>s.main);
  if(main){
    const axis=main.pts.map(p=>P(p.x,p.y));
    ctx.beginPath();
    for(const p of axis)ctx.lineTo(...p);
    ctx.strokeStyle=INK_SOFT;ctx.lineWidth=main.w*k+1.25;ctx.stroke();
    ctx.strokeStyle='#f2d5a0';ctx.lineWidth=main.w*k;ctx.stroke();
  }
  for (const r of d.roads) {
    const pts = r.pts.map(([x, z]) => P(x, z));
    ctx.strokeStyle = 'rgba(200,175,130,0.55)';
    ctx.lineWidth = Math.max(1.5, r.w * k * 1.3);
    wobblyPath(ctx, pts, rnd, 0.5); ctx.stroke();
    if (r.w >= 2.8) {
      ctx.strokeStyle = INK_SOFT; ctx.lineWidth = Math.max(0.5, k * 0.4);
      ctx.setLineDash([3, 2]);
      wobblyPath(ctx, pts, rnd, 0.5); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (r.name.startsWith('Via') && r.pts.length > 3) {
      const i = Math.floor(r.pts.length / 2), a = r.pts[i], b = r.pts[i + 1];
      const [lx, ly] = P(a[0], a[1]);
      label(ctx, r.name, lx, ly - 10, Math.max(9, k * 16), Math.atan2(b[1] - a[1], b[0] - a[0]), true, 'center');
    }
  }
  ctx.restore();
}

function insidePoly(x: number, z: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

function wall(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number, rnd: () => number) {
  const pts = d.wall.map(([x, z]) => P(x, z));
  const dense: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
    for (let s = 0; s < steps; s++) dense.push([ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps]);
  }
  const w = Math.max(2.2, k * 5);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = w;
  wobblyPath(ctx, dense, rnd, 0.6, true); ctx.stroke();
  ctx.strokeStyle = '#e4d0a4'; ctx.lineWidth = w * 0.45;
  wobblyPath(ctx, dense, rnd, 0.4, true); ctx.stroke();
  // Draw the actual streamed towers, not a second random set of symbols.
  for (const t of d.towers) {
    const [x, y] = P(t.x, t.z);
    ctx.fillStyle = '#d9c08e'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.8, k * 0.6);
    ctx.beginPath();
    if (t.kind !== 0) ctx.arc(x, y, w * 0.9, 0, Math.PI * 2);
    else ctx.rect(x - w * 0.8, y - w * 0.8, w * 1.6, w * 1.6);
    ctx.fill(); ctx.stroke();
  }
  for (const g of d.gates) {
    const [x, y] = P(g.at[0], g.at[1]);
    ctx.fillStyle = '#e8d7ae';
    ctx.beginPath(); ctx.arc(x, y, w * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(1, k * 0.8); ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.7, y + w * 0.6); ctx.lineTo(x - w * 0.7, y - w * 0.1);
    ctx.arc(x, y - w * 0.1, w * 0.7, Math.PI, 0); ctx.lineTo(x + w * 0.7, y + w * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

// Overprinted ochres and oxblood. A slight displacement of the wash
// leaves a fine line of unpainted paper inside the pen outline.
function inkwork(ctx:CanvasRenderingContext2D,d:MapData,P:(x:number,z:number)=>[number,number],k:number,rnd:()=>number){
  ctx.save();
  ctx.lineJoin='round';
  ctx.strokeStyle='#4d301bbb';ctx.lineWidth=.64*k;
  for(const [index,polygon] of d.houses.entries()){
    const points=polygon.map(([x,z])=>P(x,z));
    if(d.ruined[index]){
      ctx.save();ctx.setLineDash([2.7*k,1.6*k]);ctx.strokeStyle='#514632b0';
      wobblyPath(ctx,points,rnd,.44,true);ctx.stroke();ctx.restore();continue;
    }
    const [u,v]=points[0];
    const tone=Math.sin(u*.031)+Math.sin(v*.039)+rnd()*.84;
    ctx.fillStyle=tone>1?'#993c20de':tone<0?'#b2532bd8':'#bf6434de';
    wobblyPath(ctx,points,rnd,1.42,true);ctx.fill();
    // A broken ridge parallel to the longest side. Clip the red wash and
    // pen strokes to the traced house, including irregular corner parcels.
    ctx.save();
    wobblyPath(ctx,points,rnd,.48,true);ctx.stroke();ctx.clip();
    let angle=0,L=0,x=0,y=0;
    for(let i=0;i<points.length;i++){
      const [a,b]=points[i], [c,d]=points[(i+1)%points.length];
      x+=a/points.length;y+=b/points.length;
      const len=Math.hypot(a-c,b-d);
      if(len>L){L=len;angle=Math.atan2(d-b,c-a);}
    }
    ctx.translate(x,y);ctx.rotate(angle);
    const r=L*2;
    ctx.fillStyle='#62231859';ctx.fillRect(-r,0,r*2,r);
    ctx.strokeStyle='#f9d08fa6';ctx.lineWidth=.59*k;
    ctx.beginPath();ctx.moveTo(-r,-k*.35);ctx.lineTo(r,-k*.35);ctx.stroke();
    ctx.strokeStyle='#59211478';ctx.lineWidth=.34*k;ctx.beginPath();
    for(let j=-r;j<r;j+=2.6*k){ctx.moveTo(j,0);ctx.lineTo(j+k,r);}
    ctx.stroke();ctx.restore();
  }
  // Earth wash within the broken rooms, red ochre under surviving tiles.
  // Keep the copperplate line at its true footprint and break it at doors.
  // Broken outlines and faded footways distinguish conjectural ruins
  // from the red, inhabited roofs of the traced plan.
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.save();
  ctx.translate(...P(0,0));ctx.scale(k,k);
  // Draw only the footpaths still in use.
  const tracks = new Path2D();
  for (const [first, ...rest] of d.westPaths) {
    tracks.moveTo(...first);
    for (const point of rest) tracks.lineTo(...point);
  }
  ctx.strokeStyle = '#67462999';
  ctx.lineWidth = 3.3;
  ctx.stroke(tracks);
  ctx.strokeStyle = '#f1d49e';
  ctx.lineWidth = 1.95;
  ctx.stroke(tracks);
  ctx.restore();
  ctx.strokeStyle='#514632cc';ctx.lineWidth=1.05*k;
  for(const r of ruins)for(const [a,b] of ruinInk(r)){
    ctx.beginPath();ctx.moveTo(...P(...a));ctx.lineTo(...P(...b));ctx.stroke();
  }
  ctx.fillStyle='#aa4622';ctx.beginPath();
  for(const q of shelterInk)ctx.lineTo(...P(...q));
  ctx.closePath();ctx.fill();
  for(const p of d.westSites){
    ctx.save();ctx.translate(...P(p.x,p.z));ctx.rotate(-p.ry);ctx.scale(k,k);
    const u=p.w/2-1.21,v=p.d/2-1.21,mark=seeded(p.seed);
    if(p.lots){
      const plots=courtPlan(p.w,p.d,p.lots,p.seed,!!p.inhabited,p.repairs);
      ctx.strokeStyle='#514632af';ctx.lineWidth=.74;ctx.setLineDash([2.6,1.2]);
      for(const [i,q] of plots.entries()){
        if(q.tree){
          ctx.fillStyle='#64652fad';ctx.beginPath();ctx.arc(...q.tree,1.65,0,Math.PI*2);ctx.fill();
        }
        ctx.beginPath();
        for(const [a,b] of courtLines(plots,i)){ctx.moveTo(...a);ctx.lineTo(...b);}
        ctx.stroke();
        if(q.home){
          const w=q.rib-q.x,h=q.roomDepth;
          ctx.fillStyle='#6235236b';ctx.fillRect(q.x+.5,-q.depth/2+.75,w,h);
          ctx.fillStyle='#aa4622';ctx.fillRect(q.x,-q.depth/2,w,h);
          ctx.fillStyle='#f4b46d';ctx.fillRect(q.x,-q.depth/2+h-.63,w,.42);
        }
      }
      ctx.restore();continue;
    }
    if(p.fringe){
      inkRemains(ctx,remainsPath(fringeInk(p)),p.kind,k,attrition(p.x,p.z));
      ctx.restore();continue;
    }
    const trace=p.kind==='trace',hand=mark()<.5?-1:1;
    const roof=p.kind==='house' && (p.inhabited ?? mark()<.46);
    ctx.scale(hand,1);
    const line=(...points:number[])=>{
      ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i]+mark()*.42-.21,points[i+1]+mark()*.42-.21);
      ctx.stroke();
    };
    // Faint wash in the excavated hollow and short, discontinuous strokes
    // for the masonry. Use the worker’s occupancy decision for each patched bay.
    ctx.setLineDash([2.7,1.4]);ctx.fillStyle='#7469470d';
    ctx.beginPath();ctx.moveTo(-u,v*.77);ctx.lineTo(-u,-v*.65);
    ctx.quadraticCurveTo(-u,-v,u*.4,-v);ctx.lineTo(u,v*(mark()-.2));
    ctx.lineTo(u*.38,v*.74);ctx.fill();
    ctx.lineWidth=(trace?.53:.82)+.37*mark();
    ctx.strokeStyle=trace?'#6b523477':'#514632a6';
    if(trace){
      line(-u,v*mark(),-u,-v,-u*mark(),-v);
      line(u*.73,-v,u,-v,u,v*(mark()-.2));
    }else if(p.kind==='thermal'){
      const a=u*.46;
      ctx.beginPath();ctx.moveTo(-u,v*.78);ctx.lineTo(-u,-v+a);
      ctx.arc(-u+a,-v+a,a,Math.PI,2*Math.PI);ctx.lineTo(-u+2*a,v*.54);ctx.stroke();
      line(0,-v*.62,u,-v*.59,u,v*mark());
    }else if(p.kind==='house'){
      line(-u,v*(mark()+.1),-u,-v*.75,-u*.85,-v,u*.46,-v);
      if(mark()>.25)line(u*.68,-v,u,-v,u,v*.81,u*.6,v);
      if(roof){
        ctx.fillStyle='#92411f99';ctx.beginPath();ctx.moveTo(-u,-v);
        ctx.lineTo(4-u,-v);ctx.lineTo(3.82-u,4.3-v);ctx.lineTo(-u,4-v);ctx.fill();
      }else line(-u*.3,-v,-u*.27,-v*.28);
    }else if(p.kind==='arena'){
      const bays=p.w>15?3:2;
      line(-u,-v,u*.37,-v);
      for(let j=0;j<=bays;j++){
        const x=-u+2*u*j/bays;
        line(x,-v,x,v*(mark()*1.2-.2));
      }
    }else{
      line(-u,v*.08,-u,-v,-u*.28,-v);
      line(u*.18,-v,u,-v,u,v*(mark()-.27));
      for(let x=-u+.27;x<u+.5;x+=2.85)line(x,.04,x+.63,.04);
    }
    ctx.fillStyle='#61401a88';
    for(let i=0;i<5;i++)ctx.fillRect(u*(mark()*2-1),v*(mark()+.18),.69,.54);
    ctx.restore();
  }
  ctx.restore();
  for(const p of d.passages){
    ctx.save();ctx.translate(...P(p.x,p.z));ctx.rotate(Math.atan2(p.ez,p.ex));
    ctx.scale(k,k);
    ctx.fillStyle='#9a4f31';ctx.fillRect(-p.span/2,-p.depth/2,p.span,p.depth);
    ctx.strokeStyle='#f1c089';ctx.lineWidth=.48;ctx.beginPath();
    ctx.moveTo(-p.span/2,0);ctx.lineTo(p.span/2,0);ctx.stroke();ctx.restore();
  }
  const remains=[...d.plots,d.gateRooms];
  for(const plot of remains) for(const room of plot.shells) {
    if(!room.use)continue;
    const {x,z,w,d:depth,ry}=room;
    ctx.save();ctx.translate(...P(x,z));ctx.rotate(-ry);ctx.scale(k,k);
    ctx.fillStyle='#69331f77';ctx.fillRect(-w/2+.45,-depth/2+.73,w,depth);
    ctx.fillStyle='#ac4824';ctx.fillRect(-w/2,-depth/2,w,depth);
    ctx.fillStyle='#fac790db';ctx.fillRect(-w/2,depth/2-.63,w,.42);
    ctx.restore();
  }
  // Short broken strokes for the surviving Roman walls. Leave actual
  // gaps in the ink for the openings, and keep the survey legible below.
  ctx.save();
  ctx.strokeStyle='#514632af';ctx.setLineDash([2.6*k,1.2*k]);
  ctx.lineWidth=Math.max(.68,k*.79);
  ctx.lineCap='round';
  ctx.beginPath();
  for(const plot of remains) for(const w of plot.ruins) {
    if(w.rebuilt)continue;
    const end=(u:number)=>P(w.x+Math.cos(w.ry)*u,w.z-Math.sin(w.ry)*u);
    ctx.moveTo(...end(-w.L/2));
    if(w.open) {
      ctx.lineTo(...end(-w.open/2));
      ctx.moveTo(...end(w.open/2));
    }
    ctx.lineTo(...end(w.L/2));
  }
  ctx.stroke();
  ctx.restore();
  // Small pen-and-wash signs at their measured positions in the game.
  ctx.save();
  ctx.lineWidth=.61*k;ctx.strokeStyle='#4a321bca';
  for(const plot of d.plots) {
    for(const tree of plot.trees) {
      const [x,y]=P(tree.x,tree.z),r=tree.s*1.9*k;
      ctx.fillStyle='#75733eaa';ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(x,y-r*1.1);
      ctx.arc(x,y-r*1.33,r,Math.PI/2,Math.PI*2.44);ctx.fill();ctx.stroke();
    }
    for(const q of plot.spoil){
      const [x,y]=P(q.x,q.z);ctx.beginPath();ctx.arc(x,y,.87*k,0,Math.PI*2);ctx.stroke();
    }
    for(const h of plot.huts) {
      ctx.save();ctx.translate(...P(h.x,h.z));ctx.rotate(-h.ry);
      ctx.fillStyle='#905129ac';ctx.fillRect(-h.w*k/2,-h.d*k/2,h.w*k,h.d*k);
      ctx.strokeRect(-h.w*k/2,-h.d*k/2,h.w*k,h.d*k);ctx.restore();
    }
  }
  ctx.restore();
  // Fine pen hatching in the larger fields, clipped to their boundaries.
  ctx.lineWidth=.48;ctx.strokeStyle='#56391c8c';
  for(const plot of d.plots){
    if(!['vinea','pomarium','orto','hortulus'].includes(plot.kind))continue;
    const pts=plot.pts.map(([x,z])=>P(x,z));
    const xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]);
    const l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...yy),b=Math.max(...yy);
    ctx.save();wobblyPath(ctx,pts,rnd,.15,true);ctx.clip();
    for(let x=l-(b-t);x<r;x+=3+rnd()){
      ctx.beginPath();ctx.moveTo(x,t);ctx.lineTo(x+(b-t)*.6+rnd(),b);ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
function creases(c:CanvasRenderingContext2D,S:number,rnd:()=>number){
  for(const horizontal of [false,true]){
    c.save();
    if(horizontal){c.translate(S,0);c.rotate(Math.PI/2)}
    for(let i=1;i<5;i++){
      const x=S*i/5;
      const g=c.createLinearGradient(x-25,0,x+12,0);
      for(const [v,col] of [[0,'#492a1300'],[.56,'#492a130c'],[.655,'#5335202a'],[.675,'#fff7d86b'],[.8,'#fff7d81c'],[1,'#fff7d800']] as const)g.addColorStop(v,col);
      c.fillStyle=g;c.fillRect(x-25,0,38,S);
      for(let j=0;j<680;j++){c.fillStyle=rnd()<.6?'#fff4cc80':'#56361744';c.fillRect(x+(rnd()-.5)*3,rnd()*S,rnd(),rnd()*6)}
    }
    c.restore();
  }
}

/** Landmark glyphs and names; discovered writings get a red dot. */
function glyphs(ctx: CanvasRenderingContext2D, d: MapData, P: (x: number, z: number) => [number, number], k: number, rnd: () => number) {
  const s = Math.max(3.2, k * 7);
  const sz = Math.max(10, k * 17);
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.9, k * 1.1); ctx.lineJoin = 'round';
  const church = (x: number, y: number) => {
    ctx.fillStyle = '#ead9b0';
    ctx.beginPath(); ctx.rect(x - s * 1.6, y - s * 0.8, s * 3.2, s * 1.8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 1.9, y - s * 0.7); ctx.lineTo(x, y - s * 2.1); ctx.lineTo(x + s * 1.9, y - s * 0.7); ctx.closePath();
    ctx.fillStyle = '#b8714a'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - s * 2.1); ctx.lineTo(x, y - s * 3.1); ctx.moveTo(x - s * 0.4, y - s * 2.7); ctx.lineTo(x + s * 0.4, y - s * 2.7); ctx.stroke();
  };
  const ring = (x: number, y: number, rx: number, ry: number, half = false) => {
    ctx.fillStyle = 'rgba(234,217,176,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, half ? -Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, rx * 0.55, ry * 0.5, 0, half ? -Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI * 2); ctx.stroke();
  };
  const arch = (x: number, y: number) => {
    ctx.fillStyle = '#efe3c4';
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.8); ctx.lineTo(x - s, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y + s * 0.8);
    ctx.lineTo(x + s * 0.45, y + s * 0.8); ctx.lineTo(x + s * 0.45, y); ctx.arc(x, y, s * 0.45, 0, Math.PI, true); ctx.lineTo(x - s * 0.45, y + s * 0.8); ctx.closePath();
    ctx.fill(); ctx.stroke();
  };
  const tower = (x: number, y: number) => {
    ctx.fillStyle = '#d9c08e';
    ctx.beginPath(); ctx.rect(x - s * 0.7, y - s * 1.6, s * 1.4, s * 2.4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.9, y - s * 1.6); ctx.lineTo(x, y - s * 2.4); ctx.lineTo(x + s * 0.9, y - s * 1.6); ctx.closePath(); ctx.fillStyle = '#b8714a'; ctx.fill(); ctx.stroke();
  };
  const mark = (name: string, draw: (x: number, y: number) => void, text = name, dx = 0, dy = 2.4) => {
    const l = d.landmarks.find((q) => q.name === name);
    if (!l) return;
    const [x, y] = P(l.x, l.z);
    draw(x, y);
  };
  mark('Curtis Ducis', tower, 'Curtis Ducis');
  mark('Episcopium', church, 'S. Maria · Episcopium');
  mark('Sanctus Modestus', church, 'S. Modestus', 3, 2.4);
  mark('Sanctus Petrus ad Forum', church, 'S. Petrus ad Forum · Sepulcra', -5, -3);
  mark('Sanctus Petrus extra muros', church, 'S. Petrus');
  mark('Sanctus Hilarius ad Portam Auream', church, 'S. Hilarius', 0, 2.2);
  mark('Theatrum', (x, y) => ring(x, y, 44 * k, 44 * k, true));
  mark('Amphitheatrum', (x, y) => ring(x, y, 48 * k, 38 * k), 'Amphitheatrum');
  mark('Porta Aurea', arch, 'Porta Aurea', 0, -1.6);
  mark('Arcus Sacramenti', arch, 'Arcus', 0, -1.6);
  mark('Turris Catenae', tower);
  mark('Castellum Aquae', tower, 'Castellum Aquae');
  mark('Hortus Curtis', tower, 'Hortus Curtis');
  mark('Porticus Romanae', (x, y) => {
    // The two blind returns open off the north side of the 60 m gallery.
    ctx.save(); ctx.translate(x, y); ctx.rotate(.38); ctx.scale(k, k);
    ctx.fillStyle = '#ecd6a9'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const [u,v] of [[-30,3],[-30,-3],[5,-3],[5,-19],[11,-19],[11,-3],
      [23,-3],[23,-14],[29,-14],[29,-3],[30,-3],[30,3]]) ctx.lineTo(u,v);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (let i=-28;i<=27;i+=5) { ctx.moveTo(i,2.8); ctx.lineTo(i+1,.8); }
    ctx.stroke(); ctx.restore();
  });
  mark('Thermae', (x, y) => { ctx.fillStyle = '#efe3c4'; ctx.beginPath(); ctx.arc(x, y, s, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); });
  mark('Forum', (x, y) => { ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(x - s + i * s * 0.66, y + s * 0.7); ctx.lineTo(x - s + i * s * 0.66, y - s * 0.7); } ctx.stroke(); });
  mark('Iseum', (x, y) => { ctx.fillStyle = '#c99a7a'; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s); ctx.lineTo(x - s * 0.2, y - s * 1.4); ctx.lineTo(x, y - s * 1.8); ctx.lineTo(x + s * 0.2, y - s * 1.4); ctx.lineTo(x + s * 0.3, y + s); ctx.closePath(); ctx.fill(); ctx.stroke(); });
  mark('Coemeterium Langobardorum', (x, y) => { ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(x + i * s * 0.8, y + s); ctx.lineTo(x + i * s * 0.8, y - s * 1.4); } ctx.stroke(); }, 'Coemeterium');
  mark('Nux Sacra', (x, y) => { church(x+4*k,y-9*k); tree(ctx, x-s*.98, y+s*.25, s*.48, rnd); }, 'Nux');
  mark('Molendinum', (x, y) => { ctx.beginPath(); ctx.arc(x, y, s * 0.8, 0, Math.PI * 2); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8); } ctx.stroke(); });
  mark('Pons Leprosus', () => {}, 'Pons Leprosus');
  ctx.restore();
}

/** An irregular, slightly torn rectangle; returns a function that traces it. */
function tornEdge(c: CanvasRenderingContext2D, S: number, rnd: () => number) {
  const pts: [number, number][] = [];
  const m = S * 0.018, n = 520;
  const jag = () => (rnd() - 0.5) * S * 0.003 + (rnd() < 0.026 ? -rnd() * S * 0.005 : 0);
  for (let i = 0; i < n; i++) pts.push([m + (i / n) * (S - 2 * m), m + jag()]);
  for (let i = 0; i < n; i++) pts.push([S - m - jag(), m + (i / n) * (S - 2 * m)]);
  for (let i = 0; i < n; i++) pts.push([S - m - (i / n) * (S - 2 * m), S - m - jag()]);
  for (let i = 0; i < n; i++) pts.push([m + jag(), S - m - (i / n) * (S - 2 * m)]);
  return () => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
}

function parchment(ctx: CanvasRenderingContext2D, S: number, rnd: () => number) {
  const g = ctx.createRadialGradient(S * 0.45, S * 0.42, S * 0.1, S / 2, S / 2, S * 0.75);
  g.addColorStop(0, '#efe0bc');
  g.addColorStop(0.7, '#e2cc9c');
  g.addColorStop(1, '#c9a96e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  // Mottling: noise at a few scales, multiplied in.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  for (const [res, a] of [[12, 0.14], [40, 0.1], [140, 0.06]] as const) {
    const n = document.createElement('canvas');
    n.width = n.height = res;
    const nc = n.getContext('2d')!;
    const img = nc.createImageData(res, res);
    for (let i = 0; i < res * res; i++) {
      const v = 200 + rnd() * 55;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v * 0.93; img.data[i * 4 + 2] = v * 0.8; img.data[i * 4 + 3] = 255;
    }
    nc.putImageData(img, 0, 0);
    ctx.globalAlpha = a / 0.14 * 0.6;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(n, 0, 0, S, S);
  }
  ctx.globalAlpha = 1;
  // Stains: tea rings and damp blooms.
  for (let i = 0; i < 9; i++) {
    const x = rnd() * S, y = rnd() * S, r = S * (0.03 + rnd() * 0.12);
    const sg = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    sg.addColorStop(0, 'rgba(160,120,60,0.0)');
    sg.addColorStop(0.85, `rgba(150,105,50,${0.05 + rnd() * 0.08})`);
    sg.addColorStop(1, 'rgba(150,105,50,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fibres.
  ctx.strokeStyle = 'rgba(120,90,50,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 260; i++) {
    const x = rnd() * S, y = rnd() * S, l = S * (0.01 + rnd() * 0.03), a = rnd() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

function wobblyPath(ctx: CanvasRenderingContext2D, pts: [number, number][], rnd: () => number, amp = 1, close = false) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const jx = (rnd() - 0.5) * amp, jy = (rnd() - 0.5) * amp;
    if (i === 0) ctx.moveTo(x + jx, y + jy);
    else {
      const [px, py] = pts[i - 1];
      ctx.quadraticCurveTo((px + x) / 2 + (rnd() - 0.5) * amp, (py + y) / 2 + (rnd() - 0.5) * amp, x + jx, y + jy);
    }
  });
  if (close) ctx.closePath();
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, rnd: () => number) {
  const s = k * (1.3 + rnd() * 0.8);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(0.7, k * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + (rnd() - 0.5) * s * 0.3, y - s * 2);
  for (let i = 0; i < 4; i++) {
    const by = y - s * (0.9 + i * 0.3), dir = i % 2 ? 1 : -1;
    ctx.moveTo(x, by);
    ctx.lineTo(x + dir * s * (0.7 + rnd() * 0.4), by - s * (0.5 + rnd() * 0.3));
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(59,42,26,0.15)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.4, y + 1, s * 0.9, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, rot = 0, italic = false, align: CanvasTextAlign = 'left') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.cos(rot)<0 ? rot+Math.PI : rot);
  ctx.font = `${italic ? 'italic ' : ''}${Math.max(9, size)}px 'IM Fell English', Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  // A halo of paper so labels stay legible over the washes.
  ctx.lineWidth = Math.max(2, size * 0.28);
  ctx.strokeStyle = 'rgba(236,222,190,0.75)';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = INK;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function fog(ctx: CanvasRenderingContext2D, S: number, rnd: () => number) {
  ctx.save();
  for (let i = 0; i < 26; i++) {
    // Blobs hugging the edges.
    const side = i % 4;
    const t = rnd();
    const x = side === 0 ? t * S : side === 1 ? S - rnd() * S * 0.08 : side === 2 ? t * S : rnd() * S * 0.08;
    const y = side === 0 ? rnd() * S * 0.08 : side === 2 ? S - rnd() * S * 0.08 : t * S;
    const r = S * (0.06 + rnd() * 0.1);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(225,222,212,0.35)');
    g.addColorStop(1, 'rgba(225,222,212,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function burn(ctx: CanvasRenderingContext2D, S: number, edge: () => void) {
  ctx.save();
  // Darkened, scorched rim inside the torn edge.
  for (let i = 0; i < 6; i++) {
    edge();
    ctx.strokeStyle = `rgba(90,52,20,${0.16 - i * 0.022})`;
    ctx.lineWidth = S * (0.004 + i * 0.008);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.38, S / 2, S / 2, S * 0.74);
  g.addColorStop(0, 'rgba(120,80,30,0)');
  g.addColorStop(1, 'rgba(110,70,25,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();
  ctx.save();
  edge();
  ctx.strokeStyle = 'rgba(50,30,12,0.9)';
  ctx.lineWidth = Math.max(1, S * 0.0015);
  ctx.stroke();
  ctx.restore();
}

function compass(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(0.8, r * 0.025);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const long = i % 2 === 0;
    const L = r * (long ? 1 : 0.6), w = r * (long ? 0.14 : 0.09);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L);
      ctx.lineTo(Math.cos(a + side * Math.PI / 2) * w, Math.sin(a + side * Math.PI / 2) * w);
      ctx.closePath();
      ctx.fillStyle = side > 0 ? (i === 0 ? RED : INK) : '#ead8ad';
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.font = `${Math.max(9, r * 0.26)}px 'IM Fell English', Georgia, serif`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Septentrio', 0, -r * 1.3);
  ctx.font = `${Math.max(8, r * 0.2)}px 'IM Fell English', Georgia, serif`;
  ctx.fillText('Meridies', 0, r * 1.25);
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('Oriens', 0, -r * 1.25); ctx.restore();
  ctx.save(); ctx.rotate(-Math.PI / 2); ctx.fillText('Occidens', 0, -r * 1.25); ctx.restore();
  ctx.restore();
}


const places: Record<string,string> = {
  'Porta Aurea':'Trajan’s arch · Look up at the dedication',
  'Curtis Ducis':'Ducal court · Pass through the timber doors',
  Episcopium:'The bishop’s precinct and its dry fountain',
  'Sancta Maria':'Cathedral · A chalice on the altar',
  Bibliotheca:'Manuscripts and a curious book press',
  Forum:'Market stalls among Roman columns',
  Theatrum:'The surviving seats of the Roman theatre',
  Thermae:'The old baths',
  Amphitheatrum:'The ruined arena',
  'Porticus Romanae':'Roman galleries beyond the walls',
  'Casa Felicis':'Felix’s garden beside the Via Appia',
  'Casa Ursi':'The orchard of Ursus off the Via Latina',
  'Casa Leonis':'Leo’s farm below Porta Rufina',
  'Nux Sacra':'Santa Maria del Voto · The walnut by the Sabato',
  'Tugurium':'A shed in the woods beyond Leo’s farm',
  'Textrina':'Weaving rooms · Vera works at the southern loom',
  'Triggio':'The lower lanes · Houses among the ruins',
  'Vicus Thermarum':'The lane to the old baths',
  'Trescene':'Lombard quarter · Passage above the public lane',
  'Ad Caballum':'The old horse and a double-domed church',
  'Hortus Curtis':'Fortified court and orchard',
  'Sancta Sophia':'Orchard on the site of the future church',
  'Gradus Muri':'Stairs to the wall walk',
  Cisterna:'Below the fortified court · Search the plaster',
  Iseum:'Find the serpent on a stone of Isis',
  'Castellum Aquae':'Waterworks on the wall by Porta Summa',
  'Coemeterium Langobardorum':'Lombard burial ground',
  Molendinum:'Watermill on the Sabato',
  'Sanctus Hilarius':'A chapel outside the gate',
  'Sanctus Petrus':'Women’s monastery outside the walls',
  'Sanctus Modestus':'Church and cloister in the Triggio',
  'Sanctus Petrus ad Forum':'Church by the old forum',
  'Ad Sepulcra':'Inside the Triggio oratory',
  'Ad Sepulcra Sancti Petri':'Inside San Pietro ad Forum',
  'Pons Leprosus':'The Via Appia across the Sabato',
  'Pons Sancti Onuphrii':'Crossing of the Calore',
  'Cellarulo':'Between the rivers · the old gate and kilns',
  'Pons Maior (Ponte Fratto)':'The great bridge beyond the city',
  'Domus Audoini':'An old soldier’s home · Search by the bed',
  'Domus Graeca':'The household icon', 'Domus Fabri':'The joiner’s house',
  'Domus Sculdahis':'The local officer’s house', 'Domus Viduae':'The widow’s house',
  'Domus Notarii':'The notary’s house', Fabrica:'Blacksmith’s forge', Horreum:'Granary',
  'Cella Vinaria':'Wine cellar', Pistrinum:'Bakery', Oratorium:'A private oratory',
  Synagoga:'The Jewish prayer house', Aurifices:'Goldsmiths', Hospitium:'Travellers’ inn',
  Textrinum:'Weaving room', Medicus:'The physician’s house', Figulina:'Pottery workshop',
};
const describe = (name:string) => places[name] ?? (/^Sepulcra/.test(name) ? 'Underground burial chamber' :
  /^(Torre|Turris)/.test(name) ? 'Tower of the city wall' : 'Gate through the city wall');
const trailStops = ['Nux Sacra','Domus Audoini','Iseum','Cisterna','Sancta Maria'];
const clamp = THREE.MathUtils.clamp;

export function initMap(camera:THREE.Camera, travel:(place:Teleport)=>void) {
  const root=document.getElementById('mapov')!;
  const trigger=document.getElementById('mapbtn')!;
  root.hidden=true;
  root.innerHTML=`<header><img src="./seal.svg" alt="" width="33"><strong>Beneventum</strong>
    <button class="journal" aria-controls="journal" aria-expanded="false">Journal</button>
    <button class="close" aria-label="Close map">×</button></header>
    <section class="sheet">
      <canvas id="mapcv" tabindex="0" aria-label="City map. Select a landmark with the arrow keys."></canvas>
      <div class="maptools"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>
      <button aria-label="Find me" title="Find me">◎</button></div>
      <div class="scale"></div>
      <footer hidden>
        <button class="dismiss" aria-label="Clear selection">×</button>
        <h3 aria-live="polite"></h3><p></p>
        <div><button class="bearing">Guide me</button><button class="visit">Travel</button></div>
      </footer>
      <section id="journal" aria-label="Journal" hidden>
        <button class="dismiss" aria-label="Close journal">×</button>
        <h2>Journal</h2>
        <div class="entries"></div>
      </section>
    </section>`;
  const get = <T extends HTMLElement = HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const canvas=get<HTMLCanvasElement>('canvas'),context=canvas.getContext('2d')!;
  const journal=get('#journal'), toggle=get('.journal'), list=get('.entries');
  const detail=get('footer'), guide=get('.bearing');
  const base=document.createElement('canvas');
  const beacon=document.createElement('button');
  beacon.id='waypoint'; beacon.hidden=true;
  beacon.innerHTML='<i>↑</i><span></span> ×';
  beacon.title='Clear bearing';
  document.body.appendChild(beacon);
  let d:MapData, selected:Teleport|undefined, goal:Teleport|undefined;
  let x=0,z=0,k=1,w=0,h=0;
  const dir=new THREE.Vector3(), pos=camera.position;
  const dist=(t:Teleport)=>Math.hypot(pos.x-t.x,pos.z-t.z);
  const screen=(t:{x:number;z:number})=>[w/2+(t.x-x)*k,h/2+(t.z-z)*k];
  const markers:{x:number;y:number;t:Teleport}[]=[];
  const targets:{x:number;y:number;width:number;t:Teleport}[]=[];
  function paint() {
    if(root.hidden) return;
    const c=context;
    ({x,z,k}=fitSheet(x,z,k,w,h,5));
    c.clearRect(0,0,w,h);
    c.drawImage(base,...screen({x:CX-HALF,z:CZ-HALF}) as [number,number],2*HALF*k,2*HALF*k);
    markers.length=0;targets.length=0;
    const [playerX,playerY]=screen(pos);
    const boxes:number[][]=[[playerX,playerY+4,14]];
    const compassSize=w<600?90:133;
    const labels:[string,number,number,boolean][]=[];
    c.font='16px "IM Fell English", Georgia';
    c.textAlign='center'; c.lineJoin='round';
    const circle=(a:number,b:number,r:number,col:string,stroke:string)=>{
      c.fillStyle=col;c.strokeStyle=stroke;c.lineWidth=1.6;
      c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill();c.stroke();
    };
    for (const t of selected ? [selected,...d.teleports] : d.teleports) {
      if (t.name==='Tugurium' && !knowsOxShelter()) continue;
      const [a,b]=screen(t), hot=t===selected;
      if (a<0||a>w||b<0||b>h||(!hot && a<compassSize && b<compassSize)||markers.some(m=>Math.hypot(a-m.x,b-m.y)<13)) continue;
      markers.push({x:a,y:b,t});
      if(hot)circle(a,b,7,RED,'#ffefc8');
      else {
        c.save();c.translate(a,b);c.rotate(.785);
        c.fillStyle=INK;c.strokeStyle='#f3e6bf';c.lineWidth=1;
        c.fillRect(-3,-3,6,6);c.strokeRect(-3,-3,6,6);c.restore();
      }
      if(hot) circle(a,b,12,'transparent',RED);
      if(!hot && labels.length>=(w<640?7:14))continue;
      const sw=c.measureText(t.name).width/2+6;
      const u=clamp(a,sw+4,w-sw-4);
      for (const v of [b-18,b+28]) {
        if(u-sw<compassSize && v<compassSize+12)continue;
        if (v<18 || v>h-8 || (u+sw>w-60 && v<184) || boxes.some(([p,q,r])=>Math.abs(u-p)<r+sw && Math.abs(v-q)<29)) continue;
        targets.push({x:u,y:v-5,width:sw,t});boxes.push([u,v,sw]); labels.push([t.name,u,v,hot]); break;
      }
    }
    for(const r of d.readables) if(discovered().has(r.id)){
      const [a,b]=screen(r);circle(a,b,3.4,RED,'#fff2d0');
    }
    for(const [label,u,v,hot] of labels) {
      c.strokeStyle='#ebd9b1db'; c.lineWidth=3.5;c.strokeText(label,u,v);
      c.fillStyle=hot?RED:'#302214';c.fillText(label,u,v);
    }
    const [a,b]=screen(pos);
    camera.getWorldDirection(dir);
    c.save(); c.translate(a,b);c.rotate(Math.atan2(dir.x,-dir.z));
    c.beginPath(); c.moveTo(0,-14);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath();
    c.lineWidth=2;c.strokeStyle='#fff2d9';c.fillStyle='#17667a';c.fill();c.stroke();c.restore();
    const rose=w<600?28:42;
    c.save();c.globalAlpha=.86;
    compass(c,rose*1.7,rose*1.72,rose);c.restore();
    const unit=[10,20,50,100,200,500].find(v=>v*k>=44)??500;
    const scale=get('.scale'); scale.textContent=unit+' m';scale.style.width=unit*k+'px';
    const bottom=screen({x:CX,z:CZ+HALF-54})[1];
    const left=screen({x:CX-HALF+54,z:CZ})[0];
    scale.classList.toggle('off-sheet', bottom<h-12 || left>12);
  }
  const overview=(width:number,height:number)=>Math.max(.51,width/1400,height/1900);
  function resize() {
    if(root.hidden) return;
    const ratio=Math.min(2,devicePixelRatio);
    const relativeZoom=k/overview(w,h);
    w=canvas.clientWidth;h=canvas.clientHeight;
    k=clamp(relativeZoom*overview(w,h),.22,5);
    canvas.width=w*ratio;canvas.height=h*ratio;
    context.setTransform(ratio,0,0,ratio,0,0);
    paint();
  }
  function clearSelection(){
    selected=undefined;
    detail.hidden=true;
    paint();
  }
  function pick(t:Teleport){
    setJournal(false);
    selected=t;
    detail.hidden=false;
    get('h3').textContent=t.name+' · '+Math.round(dist(t))+' m';
    get('footer p').textContent=local(describe(t.name));
    guide.textContent=local(goal===t?'Clear bearing':'Guide me');
    x=t.x;
    // Leave the chosen marker above the floating travel controls.
    z=t.z+(detail.offsetHeight+20)/(2*k);
    paint();
  }
  function setJournal(show:boolean){
    toggle.setAttribute('aria-expanded',String(show));
    journal.hidden=!show;
    canvas.inert=show;
    get('.maptools').inert=show;
    if(!show) return;
    clearSelection();
    list.replaceChildren();
    function row(title:string,sub:string,action:()=>void){
      const b=document.createElement('button'), note=document.createElement('small');
      b.textContent=title;note.textContent=sub;b.append(note);b.onclick=action;
      list.append(b);return b;
    }
    const ids=[...discovered()].filter(id=>LORE[id]);
    const pending=VIPER_TRAIL.findIndex(id=>!ids.includes(id));
    const count=VIPER_TRAIL.filter(id=>ids.includes(id)).length;
    const next=d.teleports.find(t=>t.name===trailStops[pending]);
    const trail=row(tr('The golden viper · ','La vipera d’oro · ')+count+'/5',next?tr('Next clue · ','Prossimo indizio · ')+next.name:tr('Trail complete · The gold became a chalice','Percorso concluso · L’oro divenne un calice'),()=>{
      if(next){pick(next);guide.focus()}
    });
    trail.disabled=!next;
    const finds=cellaruloFinds.filter(([id])=>ids.includes(id)).length;
    const yard=d.teleports.find(t=>t.name==='Cellarulo');
    if(yard)row(tr('Between the rivers · ','Tra i fiumi · ')+finds+'/4',finds===4?tr('All four finds recorded · Cellarulo','Quattro ritrovamenti annotati · Cellarulo'):tr('Seek the old potters’ yard · Cellarulo','Cerca il cortile dei vasai · Cellarulo'),()=>{pick(yard);guide.focus()});
    for (const {title, note, place} of conversationNotes()) {
      const stop = d.teleports.find(t => t.name === place);
      const entry = row(local(title), stop ? local(note) + ' · ' + stop.name : local(note), () => {
        if (stop) { pick(stop); guide.focus(); }
      });
      entry.disabled = !stop;
    }
    if(!ids.length) list.insertAdjacentHTML('beforeend','<p>'+local('Read an inscription or examine a relic to keep its words here.')+'</p>');
    for(const id of ids.reverse()) row(local(LORE[id].title),local('Read again'),()=>{close();reread(id)});
    list.scrollTop=0;
    get('#journal .dismiss').focus({preventScroll:true});
  }
  function open(){
    toggle.textContent=get('#journal h2').textContent=local('Journal');
    get('.visit').textContent=local('Travel');
    beacon.title=local('Clear bearing');
    if(document.pointerLockElement) document.exitPointerLock();
    if(!d) {
      d=getMapData();
      base.width=base.height=2048;
      // The immutable paper contains many tiny paths. Rasterize it on the CPU
      // and leave the GPU to composite the cached sheet and render the town.
      drawBase(base.getContext('2d',{willReadFrequently:true})!,base.width,d);
    }
    trigger.setAttribute('aria-expanded','true');
    selected=undefined;detail.hidden=true;setJournal(false);
    root.hidden=false;
    x=goal?.x??pos.x;z=goal?.z??pos.z;
    k=overview(w,h);
    if(!goal && Math.abs(pos.x)<750 && Math.abs(pos.z)<400){
      x=canvas.clientWidth<600?pos.x*.48:0;z=-105;
    }
    resize();
    root.tabIndex=-1;root.focus({preventScroll:true});
  }
  function close(){
    trigger.setAttribute('aria-expanded','false');root.hidden=true;
  }
  trigger.onclick=open;
  get('.close').onclick=close;
  toggle.onclick=()=>setJournal(!!journal.hidden);
  get('.sheet').onclick=e=>{
    if(!journal.hidden && e.target===e.currentTarget){setJournal(false);toggle.focus()}
  };
  get('#journal .dismiss').onclick=()=>{setJournal(false);toggle.focus()};
  get('footer .dismiss').onclick=()=>{clearSelection();canvas.focus()};
  get('.visit').onclick=()=>{
    if(!selected)return;
    close();goal=undefined;beacon.hidden=true;travel(selected);
  };
  guide.onclick=()=>{goal=goal===selected?undefined:selected;close();update()};
  beacon.onclick=()=>{goal=undefined;beacon.hidden=true};
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{
    if(root.hidden||e.repeat) return;
    if(e.code==='Escape'||e.code==='KeyM'){close();e.preventDefault();e.stopImmediatePropagation();return}
    if(e.code==='Tab'){
      const nodes=Array.from(root.querySelectorAll<HTMLElement>('canvas,button:enabled')).filter(b=>b.getClientRects().length && !b.closest('[inert]'));
      const from=nodes.indexOf(document.activeElement as HTMLElement);
      const index=from<0 ? (e.shiftKey?nodes.length-1:0) : (from+(e.shiftKey?-1:1)+nodes.length)%nodes.length;
      nodes[index]?.focus();e.preventDefault();
    }
    if(!journal.hidden || (e.target!==canvas && e.target!==root))return;
    if(e.code==='Enter' && selected){guide.focus();e.preventDefault();return}
    if(!e.code.startsWith('Arrow'))return;
    // Score nearby landmarks in the requested direction, including ones
    // whose labels were suppressed at the current zoom level.
    const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft');
    const dz=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
    const origin=selected??{x,z};
    let best=Infinity, choice:Teleport|undefined;
    for(const t of d.teleports){
      if (t.name==='Tugurium' && !knowsOxShelter()) continue;
      const a=t.x-origin.x,b=t.z-origin.z;
      const along=a*dx+b*dz;
      if(along<=0)continue;
      const score=along+2*Math.abs(a*dz-b*dx);
      if(score<best){best=score;choice=t}
    }
    if(choice){pick(choice);canvas.focus()}
    e.preventDefault();
  },true);
  function zoom(f:number,u=w/2,v=h/2){
    const n=fitSheet(x,z,k*f,w,h,5).k;
    x+=(u-w/2)*(1/k-1/n);z+=(v-h/2)*(1/k-1/n);k=n;paint();
  }
  const tools=root.querySelectorAll<HTMLButtonElement>('.maptools button');
  tools[0].onclick=()=>zoom(1.5); tools[1].onclick=()=>zoom(1/1.5);
  tools[2].onclick=()=>{setJournal(false);clearSelection();x=pos.x;z=pos.z;k=Math.max(1,k);paint()};
  const point=(e:MouseEvent)=>{const r=canvas.getBoundingClientRect();return new THREE.Vector2(e.clientX-r.left,e.clientY-r.top)};
  canvas.onwheel=e=>{e.preventDefault();const a=point(e);zoom(Math.exp(-e.deltaY*.0015),a.x,a.y)};
  const pointers=new Map<number,THREE.Vector2>();
  let anchor=new THREE.Vector2(),dragged=false;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);anchor=point(e);pointers.set(e.pointerId,anchor);dragged=pointers.size>1;
  };
  canvas.onpointermove=e=>{
    const a=pointers.get(e.pointerId); if(!a)return;
    const b=point(e);pointers.set(e.pointerId,b);
    if(b.distanceTo(anchor)>5)dragged=true;
    const other=Array.from(pointers.values()).find(p=>p!==b);
    if(other)zoom(b.distanceTo(other)/Math.max(1,a.distanceTo(other)),other.x,other.y);
    else if(dragged){x-=(b.x-a.x)/k;z-=(b.y-a.y)/(k);paint()}
  };
  canvas.onpointerup=e=>{
    if(!dragged && pointers.has(e.pointerId)){
      const a=point(e);let nearest=24, choice:Teleport|undefined;
      for(const m of markers){
        const delta=Math.hypot(m.x-a.x,m.y-a.y);
        if(delta<nearest){nearest=delta;choice=m.t}
      }
      if(!choice) {
        const hit=targets.find(m=>Math.abs(a.x-m.x)<=m.width && Math.abs(a.y-m.y)<13);
        choice=hit?.t;
      }
      if(choice)pick(choice);else clearSelection();
    }
    pointers.delete(e.pointerId);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{pointers.delete(e.pointerId)};
  function update(){
    if(!goal){beacon.hidden=true;return}
    const distance=Math.round(dist(goal));
    if(distance<=4){goal=undefined;beacon.hidden=true;return}
    beacon.hidden=false;camera.getWorldDirection(dir);
    const angle=Math.atan2(goal.x-pos.x,pos.z-goal.z)-Math.atan2(dir.x,-dir.z);
    beacon.querySelector('i')!.style.transform='rotate('+angle+'rad)';
    const text=goal.name+' · '+distance+' m';
    if(beacon.querySelector('span')!.textContent!==text) beacon.querySelector('span')!.textContent=text;
  }
  return {update};
}
