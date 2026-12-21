import { SheetPen, SVGPath } from './map-svg';
import { home } from './home/site';
import { gild, illustrate, landmark } from './map-landmarks';
import { minimap, type Interests } from './minimap';
import { mapGestures } from './map-gestures';
import { local, t as tr } from './story/copy';
import { distPolyline } from './benevento/geo';
import { fitSheet, sheet } from './cartography';
import { drawRuins } from './map-ruins';
import { drawMonuments } from './map-monuments';
import { encounters, read, type Encounter } from './story/encounters';
import type { StoryMap } from './story/visits';
import { centre } from './story/marks';
import * as THREE from 'three';
import { getMapData, type Teleport } from './world';

import './atlas.css';
import { worldTerrain } from './displace';
import { discovered } from './benevento/secrets';

// A hand-drawn map of the town and its surroundings, in the manner of a
// monastic scribe: aged parchment, sepia ink with a trembling hand,
// watercolour washes over the houses. The game draws a window onto the
// same artwork as the SVG export, with live labels and bearings on top.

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

export function mapSVG(d: MapData) {
  const pen = new SheetPen();
  for (const _ of drawSheet(pen.asCanvas(), d, pen)) { /* export synchronously */ }
  return pen.finish(S);
}

const S = 2048;
// The parchment extends past the playable forest. Cache only the small
// land/water decisions at its margins, never a bitmap of the region.
const marginCache = new WeakMap<MapData, Map<number, boolean>>();
type Near = (x: number, z: number, radius: number) => boolean;
function* drawSheet(ctx: CanvasRenderingContext2D, d: MapData, svg?: SheetPen, near?: Near) {
  const rnd = seeded(31);
  const k = S / (HALF * 2); // px per metre
  const P = (x: number, z: number): [number, number] => [(x - (CX - HALF)) * k, (z - (CZ - HALF)) * k];
  svg?.layer('parchment');
  ctx.save();
  const edge = tornEdge(ctx, S, rnd);
  ctx.save();
  parchment(ctx, S, rnd, svg);

  svg?.layer('relief');
  yield;
  yield* hachures(ctx, d, P, k, near);
  svg?.layer('fields');
  fields(ctx, d, P, k, rnd);
  svg?.layer('rivers');
  rivers(ctx, d, P, k, rnd);
  svg?.layer('roads');
  roads(ctx, d, P, k, rnd);
  svg?.layer('plots');
  plots(ctx, d, P, k);

  yield;
  svg?.layer('woodland');
  const plant = (x: number, z: number, random: () => number) => {
    if (near && !near(x,z,14)) {
      // Size, trunk, then two samples for each of the four branches.
      for (let j=0; j<10; j++) random();
    } else tree(ctx, ...P(x,z), Math.max(k,.6)*2.2, random);
  };
  for (let i = 0; i < d.trees.length; i += 2) {
    if (i % 256 === 0) yield;
    plant(d.trees[i].x, d.trees[i].y, rnd);
  }
  const scatter = seeded(1027);
  const b = d.bounds;
  const border = marginCache.get(d) ?? new Map<number, boolean>();
  marginCache.set(d, border);
  for (let z = sheet.z0; z < sheet.z1; z += 12) for (let x = sheet.x0; x < sheet.x1; x += 12) {
    if (x === sheet.x0) yield;
    const u = x + scatter() * 12, v = z + scatter() * 12;
    if (u >= b.x0 && u <= b.x1 && v >= b.z0 && v <= b.z1) continue;
    if (scatter() > .66 + .17 * Math.cos(u * .04) * Math.sin(v * .06)) continue;
    const key = (z - sheet.z0) * (sheet.x1 - sheet.x0) + x - sheet.x0;
    if (!border.has(key)) border.set(key,
      !d.rivers.some(r => distPolyline(u, v, r.pts) < r.w * .6 + 6) &&
      !d.roads.some(r => distPolyline(u, v, r.pts) < r.w * .5 + 5));
    if (border.get(key)) plant(u, v, scatter);
  }

  ctx.save();
  ctx.translate(...P(0,0));ctx.scale(k,k);
  yield;
  svg?.layer('monuments');
  drawMonuments(ctx, near, svg ? SVGPath : Path2D);
  ctx.restore();
  svg?.layer('town');
  yield;
  yield* inkwork(ctx,d,P,k,rnd,svg,near);
  yield;
  svg?.layer('walls');
  wall(ctx,d,P,k,rnd);
  yield;
  svg?.layer('folds');
  creases(ctx,S,rnd);
  yield;
  svg?.layer('mist');
  fog(ctx, S, rnd);
  ctx.restore();
  yield;
  svg?.layer('rim');
  burn(ctx, S, edge);
  // fitSheet keeps the live viewport entirely inside the torn margin.
  if (svg) { edge(); svg.clip(true); }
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
function* hachures(ctx: CanvasRenderingContext2D, d: MapData, P: (x:number,z:number)=>[number,number], k:number, near?: Near) {
  const random = seeded(514);
  ctx.save();
  ctx.lineWidth = .86;
  for (let i=0; i<5400; i++) {
    if (i % 128 === 0) yield;
    const x=CX+(random()*2-1)*HALF, z=CZ+(random()*2-1)*HALF;
    if (insidePoly(x,z,d.wall)) continue;
    const dx=worldTerrain(x+18,z)-worldTerrain(x-18,z);
    const dz=worldTerrain(x,z+18)-worldTerrain(x,z-18);
    const slope=Math.min(1,Math.hypot(dx,dz)/6);
    if (slope<.22) continue;
    if (near && !near(x,z,24)) {
      // Preserve the seeded strokes when the viewport changes.
      for (let j=0; j<7*3; j++) random();
      continue;
    }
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
    if (r.name === 'San Nicola') continue; // brook runs directly under the bridge label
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
function* inkwork(ctx:CanvasRenderingContext2D,d:MapData,P:(x:number,z:number)=>[number,number],k:number,rnd:()=>number,svg?:SheetPen,near?:Near){
  ctx.save();
  ctx.lineJoin='round';
  ctx.strokeStyle='#4d301bbb';ctx.lineWidth=.64*k;
  for(const [index,polygon] of d.houses.entries()){
    if (index % 64 === 0) yield;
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
  yield;
  svg?.layer('ruins');
  drawRuins(ctx,d,P,k,near,svg ? SVGPath : Path2D);
  yield;
  svg?.layer('yards');
  // Small pen-and-wash signs at their measured positions in the game.
  ctx.save();
  ctx.lineWidth=.61*k;ctx.strokeStyle='#4a321bca';
  for(const plot of d.plots) {
    // The first hurdle has a 1.3 m entrance, as in the walkable yard.
    for(const [a,b,...rest] of plot.pens) {
      const gap=.65/Math.hypot(b[0]-a[0],b[1]-a[1]);
      const edge=(t:number)=>P(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]));
      ctx.beginPath();ctx.moveTo(...edge(.5+gap));
      for(const [x,z] of [b,...rest,a])ctx.lineTo(...P(x,z));
      ctx.lineTo(...edge(.5-gap));ctx.stroke();
    }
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

// Tiny noise grids interpolate the fibres without thousands of SVG stops.
function grain(ctx: CanvasRenderingContext2D, res: number, opacity: number, rnd: () => number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = res;
  const g = tile.getContext('2d')!;
  const pixels = g.createImageData(res, res);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = 200 + rnd() * 55;
    pixels.data[i] = v;
    pixels.data[i+1] = v * .93;
    pixels.data[i+2] = v * .8;
    pixels.data[i+3] = 255;
  }
  g.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = opacity;
  ctx.drawImage(tile, 0, 0, S, S);
  ctx.restore();
  tile.width = tile.height = 0;
}

function parchment(ctx: CanvasRenderingContext2D, S: number, rnd: () => number, svg?: SheetPen) {
  const g = ctx.createRadialGradient(S * 0.45, S * 0.42, S * 0.1, S / 2, S / 2, S * 0.75);
  g.addColorStop(0, '#efe0bc');
  g.addColorStop(0.7, '#e2cc9c');
  g.addColorStop(1, '#c9a96e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.save();
  for (const [res, a] of [[12, 0.14], [40, 0.1], [140, 0.06]] as const) {
    if (svg) svg.grain(res, a / 0.14 * 0.6, rnd, S);
    else grain(ctx, res, a / 0.14 * 0.6, rnd);
  }
  if (svg) svg.multiply = true;
  else ctx.globalCompositeOperation = 'multiply';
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
  Balnea:'Via Bagni',
  Thermae:'The old baths',
  'Sepulcrum Radichis':'Tomb of Radichis',
  Ponticello:'Via Traiana over the San Nicola',
  'Arcus Paganus':'The old gateway above the Sabato',
  'Sanctus Marcianus':'Riverside chapel',
  'Sepulcra Amphitheatri':'Burials among the seats',
  'Memoria Barbati':'The bishop’s grave',
  Amphitheatrum:'The ruined arena',
  'Porticus Romanae':'Roman galleries beyond the walls',
  'Casa Felicis':'Felix’s garden beside the Via Appia',
  'Casa Ursi':'The orchard of Ursus off the Via Latina',
  'Casa Petri':'A garden on the Via Traiana',
  'Casa Martini':'A sheepfold beyond Porta Summa',
  'Casa Leonis':'Leo’s farm below Porta Rufina',
  'Nux Sacra':'Santa Maria del Voto · The walnut by the Sabato',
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
  'Sanctus Petrus ad Forum':'Benedictine nuns by the old forum',
  'Dormitorium Sancti Petri':'The sisters’ dormitory on the burial lane',
  'Ad Sepulcra':'Inside the Triggio oratory',
  'Ad Sepulcra Sancti Petri':'Burial court of San Pietro',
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

const clamp = THREE.MathUtils.clamp;

export function initMap(camera:THREE.Camera, travel:(place:Teleport)=>void, d = getMapData(), stories?: StoryMap, interests?: Interests) {
  const root=document.getElementById('mapov')!;
  const trigger=document.getElementById('mapbtn')!;
  root.hidden=true;
  root.innerHTML=`<section class="sheet">
      <canvas id="mapcv" tabindex="0" aria-label="City map"></canvas>
      <div class="maptools">
        <button class="close" aria-label="Close map">×</button>
        <button class="storylist" aria-controls="storylist" aria-expanded="false" aria-label="Stories">
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8Q9 4 3 6v15q6-2 11 2 5-4 11-2V6q-6-2-11 2v15"/>
            <path d="M6 10q2-.5 5 1m-5 3q2-.5 5 1m7-9v8l2-2 2 1V6"/>
          </svg>
        </button>
        <div class="navigation">
          <button class="zoom-in">+</button><button class="zoom-out">−</button>
          <button class="find-me">◎</button>
        </div>
      </div>
      <div class="scale"></div>
      <footer hidden>
        <button class="dismiss" aria-label="Clear selection">×</button>
        <h3 aria-live="polite"></h3><p></p>
        <div><button class="bearing">Guide me</button><button class="visit">Travel</button></div>
      </footer>
      <section id="storylist" aria-label="Stories" hidden>
        <button class="dismiss" aria-label="Close storylist">×</button>
        <h2>Stories</h2>
        <div class="entries"></div>
      </section>
    </section>`;
  const get = <T extends HTMLElement = HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  // Allow compositing on the visible canvas. Keep both ink sources CPU-backed.
  const canvas = get<HTMLCanvasElement>('#mapcv');
  const context = canvas.getContext('2d', { alpha: false })!;
  const storylist=get('#storylist'), toggle=get('.storylist'), list=get('.entries');
  const tools=get('.maptools');
  const detail=get('footer'), guide=get('.bearing');
  const survey = document.createElement('canvas');
  const paper = document.createElement('canvas');
  const ink = paper.getContext('2d', { willReadFrequently: true })!;
  let patch: { x: number; z: number; k: number } | undefined;
  const beacon=document.createElement('button');
  beacon.id='waypoint'; beacon.hidden=true;
  beacon.innerHTML='<span></span> ×';
  beacon.title='Clear bearing';
  document.body.appendChild(beacon);
  const disc = document.querySelector<HTMLCanvasElement>('#minimap');
  const drawMini = disc && minimap(disc, d, interests);
  let selected:Teleport|undefined, goal:Teleport|undefined;
  let x=0,z=0,k=1,w=0,h=0;
  const dir=new THREE.Vector3(), pos=camera.position;
  const dist=(t:Teleport)=>Math.hypot(pos.x-t.x,pos.z-t.z);
  const screen=(t:{x:number;z:number})=>[w/2+(t.x-x)*k,h/2+(t.z-z)*k];
  // Pin identity is separate from landmark identity. A story can move to a
  // new location, and a completed one remains available to replay.
  const pins=new Map<Teleport,Encounter>();
  function refreshPins(){
    pins.clear();
    if(!stories)return;
    for(const q of encounters){
      const at=stories.destination(q);
      pins.set({...at,...centre(at)},q);
    }
  }
  const markers:{x:number;y:number;t:Teleport;r:number}[]=[];
  const targets:{x:number;y:number;width:number;t:Teleport}[]=[];
  // Split the old padded bitmap budget between the precise viewport and
  // a small, unlabelled survey for newly exposed edges during a gesture.
  const spanX = sheet.x1-sheet.x0, spanZ = sheet.z1-sheet.z0;
  function prepareSurvey() {
    survey.width = Math.max(1, Math.floor(Math.sqrt(canvas.width*canvas.height*.55*spanX/spanZ)));
    survey.height = Math.max(1, Math.floor(survey.width*spanZ/spanX));
    const c = survey.getContext('2d', { willReadFrequently: true })!;
    const scale = S / (2*HALF);
    const P = (u:number,v:number):[number,number] => [(u-CX+HALF)*scale,(v-CZ+HALF)*scale];
    const sx = survey.width/spanX, sy = survey.height/spanZ;
    const rnd = seeded(31);
    c.setTransform(sx/scale,0,0,sy/scale,(CX-HALF-sheet.x0)*sx,(CZ-HALF-sheet.z0)*sy);
    c.fillStyle = '#e2cc9c';
    c.fillRect(0,0,S,S);
    fields(c,d,P,scale,rnd);
    rivers(c,d,P,scale,rnd);
    roads(c,d,P,scale,rnd);
    plots(c,d,P,scale);
    c.fillStyle='#77713e80';
    for (let i=0; i<d.trees.length; i+=2) {
      const [u,v] = P(d.trees[i].x,d.trees[i].y);
      c.fillRect(u-1,v-1,2.4,2.4);
    }
    c.fillStyle='#b35e37';
    c.strokeStyle='#51463295';
    c.lineWidth=.85;
    for (const [i,house] of d.houses.entries()) {
      c.beginPath();
      for (const [u,v] of house) c.lineTo(...P(u,v));
      c.closePath();
      if (!d.ruined[i]) c.fill();
      c.stroke();
    }
    wall(c,d,P,scale,rnd);
    creases(c,S,rnd);
  }

  // Draw only the final view at full resolution. Yield between batches of
  // strokes so a new gesture or close can cancel even a half-finished sheet.
  let pending = 0, wheelFrame = 0;
  let job: ReturnType<typeof drawSheet> | undefined;
  function cancelDetail() {
    clearTimeout(pending);
    pending = 0;
    if (job) {
      job = undefined;
      // Reset all nested clips and transforms left by the generator.
      if (ink.reset) ink.reset();
      else paper.width = paper.width;
    }
  }
  function refine() {
    pending = 0;
    if (root.hidden) return;
    if (!job) {
      patch = undefined;
      const sx = paper.width/w, sy = paper.height/h;
      const metres = 2*HALF / S;
      ink.setTransform(sx*k*metres,0,0,sy*k*metres,
        paper.width/2+(CX-HALF-x)*k*sx,paper.height/2+(CZ-HALF-z)*k*sy);
      job = drawSheet(ink,d,undefined,(a,b,r)=>
        Math.abs(a-x) <= w/(2*k)+r && Math.abs(b-z) <= h/(2*k)+r);
    }
    const until = performance.now()+7;
    do {
      if (job.next().done) {
        job = undefined;
        patch = {x,z,k};
        paint();
        return;
      }
    } while (performance.now()<until);
    pending = window.setTimeout(refine,0);
  }
  function paintPaper(moving: boolean) {
    cancelDetail();
    const scale = patch ? k/patch.k : 1;
    const u = patch ? w/2+(patch.x-x)*k-w*scale/2 : 0;
    const v = patch ? h/2+(patch.z-z)*k-h*scale/2 : 0;
    if (!patch || u>0 || v>0 || u+w*scale<w || v+h*scale<h) {
      context.drawImage(survey,w/2+(sheet.x0-x)*k,h/2+(sheet.z0-z)*k,spanX*k,spanZ*k);
    }
    if (patch) context.drawImage(paper,u,v,w*scale,h*scale);
    if (!gestures.active() && (!patch || patch.k!==k || patch.x!==x || patch.z!==z)) {
      pending = window.setTimeout(refine, moving ? 140 : 0);
    }
  }
  function releasePaper() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    cancelDetail();
    patch = undefined;
    canvas.width = canvas.height = paper.width = paper.height = survey.width = survey.height = 0;
  }
  function paint(moving = false) {
    if(root.hidden || !canvas.width || !canvas.height) return;
    const c=context;
    ({x,z,k}=fitSheet(x,z,k,w,h,5));
    paintPaper(moving);
    markers.length=0;targets.length=0;
    const [playerX,playerY]=screen(pos);
    const boxes:number[][]=[[playerX,playerY+4,14]];
    const toolBox=tools.getBoundingClientRect();
    const compassSize=w<600?90:133;
    const labels:[string,number,number,boolean][]=[];
    c.font='16px "IM Fell English", Georgia';
    c.textAlign='center'; c.lineJoin='round';
    const circle=(a:number,b:number,r:number,col:string,stroke:string)=>{
      c.fillStyle=col;c.strokeStyle=stroke;c.lineWidth=1.6;
      c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill();c.stroke();
    };
    // The building itself is the hit target. Draw the more crowded homes
    // last, once the stories and major landmarks have claimed their space.
    const occupied=new Set([...pins.keys()].map(t=>t.name));
    const places=d.teleports.filter(t=>t.name!=='Tugurium'&&!occupied.has(t.name));
    // Keep the same packing order when a card opens or closes. Reordering
    // the chosen story would move its neighbours under the player's finger.
    const priority=(t:Teleport)=>pins.has(t) ? 0 : t===selected ? 1 : landmark(t.name)==='house' ? 3 : 2;
    const ordered=[...pins.keys(),...places].sort((a,b)=>priority(a)-priority(b));
    const drawn:{t:Teleport;a:number;b:number;r:number;hot:boolean}[]=[];
    for(const t of ordered){
      const [u,v]=screen(t),q=pins.get(t),hot=t===selected;
      if(u<0||u>w||v<0||v>h||(!hot&&u<compassSize&&v<compassSize))continue;
      const id=landmark(t.name);
      const active=hot || (!!q&&stories?.selected===q) || goal===t;
      const gold=active||!!q&&stories?.status(q)!=='done';
      const size=clamp(.68+.34*k,.74,1.35)*(q||active?1.12:id==='house' ? .82 : 1);
      const r=Math.ceil(size*(id.endsWith('theatrum')?22:id==='pontes'?18:15))+(q?2:0);
      const clear=(a:number,b:number)=>Math.hypot(a-playerX,b-playerY)>r+10 &&
        !drawn.some(m=>Math.hypot(a-m.a,b-m.b)<r+m.r+2);
      let a=u,b=v;
      if(!clear(u,v)){
        if(!q&&!active)continue;
        // A few streets around the cathedral are closer than a fingertip at
        // overview scale. Offset the illustration alone, keeping a fine leader.
        outer:for(let d=10;d<=60;d+=5)for(let j=0;j<16;j++){
          const dx=u+d*Math.cos(j*Math.PI/8),dy=v+d*Math.sin(j*Math.PI/8);
          if(dx<r||dx>w-r||dy<r||dy>h-r||!clear(dx,dy))continue;
          a=dx;b=dy;break outer;
        }
        if(Math.hypot(a-u,b-v)>r){
          c.strokeStyle='#70451e';c.lineWidth=1;
          c.beginPath();c.moveTo(u,v);c.lineTo(a,b);c.stroke();
        }
      }
      markers.push({x:a,y:b,t,r});
      boxes.push([a,b,r]);
      drawn.push({t,a,b,r,hot});
      illustrate(c,id,a,b,size);
      if(gold)gild(c,a,b,r,active);
    }
    for(const {t,a,b,r,hot} of drawn){
      if(!hot && labels.length>=(w<640?7:14))continue;
      const text=t.name==='Tugurium'?tr('Woodland path','Sentiero nel bosco'):t.name;
      const sw=c.measureText(text).width/2+6;
      const u=clamp(a,sw+4,w-sw-4);
      for(const v of [b+r+19,b-r-10]){
        if(u-sw<compassSize&&v<compassSize+12)continue;
        if(v<18||v>h-8||(u+sw>toolBox.left-5&&v<toolBox.bottom+16)||boxes.some(([p,q,radius])=>Math.abs(u-p)<radius+sw&&Math.abs(v-5-q)<Math.min(radius+10,32)))continue;
        targets.push({x:u,y:v-5,width:sw,t});boxes.push([u,v-5,sw]);labels.push([text,u,v,hot]);break;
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
    gestures.reset();
    releasePaper();
    const relativeZoom=k/overview(w,h);
    w=canvas.clientWidth;h=canvas.clientHeight;
    k=clamp(relativeZoom*overview(w,h),.22,5);
    if (!w || !h) return;
    // At most 2 MP of labels and 3.125 MP of ink, even on Retina displays.
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(2_000_000/(w*h)), 3200/Math.max(w,h));
    canvas.width = Math.max(1, Math.floor(w*ratio));
    canvas.height = Math.max(1, Math.floor(h*ratio));
    paper.width = canvas.width;
    paper.height = canvas.height;
    prepareSurvey();
    context.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    paint();
  }
  function clearSelection(){
    selected=undefined;
    detail.hidden=true;
    paint();
  }
  function pick(t:Teleport){
    showStories(false);
    selected=t;
    detail.hidden=false;
    const q=pins.get(t);
    get('h3').textContent=(q?read(q.title):t.name)+' · '+Math.round(dist(t))+' m';
    get('footer p').textContent=q ? summary(q,t) : t.name===home.name
      ? tr('Your family home in the Lombard quarter. Enter at the street door.','La casa della tua famiglia nel quartiere longobardo. Entra dalla strada.')
      : local(describe(t.name));
    guide.textContent=q?(stories?.selected===q?tr('Stop tracking','Non seguire'):tr('Track','Segui')):local(goal===t?'Clear bearing':'Guide me');
    get('.visit').textContent=q?(stories?.status(q)==='done'?tr('Play again','Rigioca'):tr('Travel nearby','Vai nei pressi')):local('Travel');
    x=t.x;
    // Leave the chosen marker above the floating travel controls.
    z=t.z+(detail.offsetHeight+20)/(2*k);
    paint();
  }
  function summary(q:Encounter,p:Teleport){
    if(p.name==='Tugurium')return tr('Follow the woodland path and look for the three women.','Segui il sentiero nel bosco e cerca le tre donne.');
    if(q.id==='dianare' && stories?.status(q)==='started' && stories.destination(q).name==='Sanctus Hilarius')
      return tr('Speak to Brother Deusdedit at Sant’Ilario.','Parla con frate Deusdedit a Sant’Ilario.');
    return read(q.hook);
  }
  function showStories(show:boolean){
    toggle.setAttribute('aria-expanded',String(show));
    storylist.hidden=!show;
    canvas.inert=show;
    get('.navigation').inert=show;
    if(!show) return;
    if(selected) clearSelection();
    list.replaceChildren();
    function row(title:string,sub:string,action:()=>void){
      const b=document.createElement('button'), note=document.createElement('small');
      b.textContent=title;note.textContent=sub;b.append(note);b.onclick=action;
      list.append(b);return b;
    }
    const intro=document.createElement('p');
    intro.textContent=tr('I was the younger son of a Lombard nobleman. I had barely finished my schooling with the monks of San Modesto when my father rode out with the duke and left the household in my care.',
      'Ero il figlio cadetto di un nobile longobardo. Avevo appena finito gli studi presso i monaci di San Modesto quando mio padre partì col duca e mi affidò la casa.');
    list.append(intro);
    const door=d.teleports.find(p=>p.name===home.name);
    if(door)row(tr('My home','Casa mia'),home.name,()=>{pick(door);get('.visit').focus({preventScroll:true})});
    for(const [pin,q] of pins){
      const state=stories!.status(q);
      const place=pin.name==='Tugurium'?tr('Woodland path','Sentiero nel bosco'):pin.name;
      const tag=state==='done'?tr('Played','Conclusa'):state==='started'?tr('Resume','Riprendi'):place;
      const b=row(read(q.title),tag,()=>{pick(pin);guide.focus({preventScroll:true})});
      b.dataset.story=q.id;
      if(stories?.selected===q)b.setAttribute('aria-current','true');
    }
    list.scrollTop=0;
    get('#storylist .dismiss').focus({preventScroll:true});
  }
  function open(){
    refreshPins();
    toggle.hidden=!stories;
    const title=tr('Stories','Storie');
    get('#storylist h2').textContent=title;
    storylist.setAttribute('aria-label',title);
    canvas.setAttribute('aria-label',tr('City map','Mappa della città'));
    for(const [selector,label] of [
      ['.close',tr('Close map','Chiudi mappa')],['#storylist .dismiss',tr('Close stories','Chiudi storie')],
      ['footer .dismiss',tr('Clear selection','Annulla selezione')],['.storylist',title],
      ['.zoom-in',tr('Zoom in','Ingrandisci')],
      ['.zoom-out',tr('Zoom out','Riduci')],['.find-me',tr('Find me','Dove sono')]]){
      get(selector).setAttribute('aria-label',label);get(selector).title=label;
    }
    get('.visit').textContent=local('Travel');
    beacon.title=local('Clear bearing');
    if(document.pointerLockElement) document.exitPointerLock();
    trigger.setAttribute('aria-expanded','true');
    selected=undefined;detail.hidden=true;
    root.hidden=false;
    x=goal?.x??pos.x;z=goal?.z??pos.z;
    k=overview(w,h);
    if(!goal && Math.abs(pos.x)<750 && Math.abs(pos.z)<400){
      x=canvas.clientWidth<600?pos.x*.48:0;z=-105;
    }
    resize();
    root.tabIndex=-1;
    if(stories) showStories(true);
    else root.focus({preventScroll:true});
  }
  function close(){
    gestures.reset();
    trigger.setAttribute('aria-expanded','false');root.hidden=true;
    releasePaper();
  }
  trigger.onclick=open;
  get('.close').onclick=close;
  toggle.onclick=()=>showStories(!!storylist.hidden);
  get('.sheet').onclick=e=>{
    if(!storylist.hidden && e.target===e.currentTarget){showStories(false);toggle.focus()}
  };
  get('#storylist .dismiss').onclick=()=>{showStories(false);toggle.focus()};
  get('footer .dismiss').onclick=()=>{clearSelection();canvas.focus()};
  get('.visit').onclick=()=>{
    if(!selected)return;
    const q=pins.get(selected);
    close();clearBearing();
    if(q)stories!.select(q,true);
    else travel(selected);
  };
  guide.onclick=()=>{
    const q=selected&&pins.get(selected);
    if(q){
      clearBearing();
      if(stories!.selected===q)stories!.stop();else stories!.select(q,false);
    }
    else if(goal===selected) clearBearing();
    else goal=selected;
    close();
  };
  function clearBearing(){goal=undefined;beacon.hidden=true}
  beacon.onclick=clearBearing;
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{
    if(root.hidden||e.repeat) return;
    if(e.code==='Escape'||e.code==='KeyM'){
      if(e.code==='Escape'&&!storylist.hidden){showStories(false);toggle.focus()}
      else close();
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(e.code==='Tab'){
      const nodes=Array.from(root.querySelectorAll<HTMLElement>('canvas,button:enabled')).filter(b=>b.getClientRects().length && !b.closest('[inert]'));
      const from=nodes.indexOf(document.activeElement as HTMLElement);
      const index=from<0 ? (e.shiftKey?nodes.length-1:0) : (from+(e.shiftKey?-1:1)+nodes.length)%nodes.length;
      nodes[index]?.focus();e.preventDefault();
    }
    if(!storylist.hidden || (e.target!==canvas && e.target!==root))return;
    if(e.code==='Enter' && selected){guide.focus();e.preventDefault();return}
    if(!e.code.startsWith('Arrow'))return;
    // Score nearby landmarks in the requested direction, including ones
    // whose labels were suppressed at the current zoom level.
    const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft');
    const dz=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
    const origin=selected??{x,z};
    let best=Infinity, choice:Teleport|undefined;
    for(const t of [...pins.keys(),...d.teleports]){
      if (t.name==='Tugurium') continue;
      const a=t.x-origin.x,b=t.z-origin.z;
      const along=a*dx+b*dz;
      if(along<=0)continue;
      const score=along+2*Math.abs(a*dz-b*dx);
      if(score<best){best=score;choice=t}
    }
    if(choice){pick(choice);canvas.focus()}
    e.preventDefault();
  },true);
  function zoom(f:number,u=w/2,v=h/2,wheel=false){
    const n=fitSheet(x,z,k*f,w,h,5).k;
    x+=(u-w/2)*(1/k-1/n);z+=(v-h/2)*(1/k-1/n);k=n;
    if (!wheel) return paint();
    cancelDetail();
    ({x,z,k}=fitSheet(x,z,k,w,h,5));
    if (!wheelFrame) wheelFrame=requestAnimationFrame(()=>{wheelFrame=0;paint(true)});
  }
  get('.zoom-in').onclick=()=>zoom(1.5);
  get('.zoom-out').onclick=()=>zoom(1/1.5);
  get('.find-me').onclick=()=>{showStories(false);clearSelection();x=pos.x;z=pos.z;k=Math.max(1,k);paint()};
  const gestures=mapGestures(canvas,5,{
    view:()=>({x,z,k}),
    change:v=>{({x,z,k}=v);paint(true)},
    end:()=>{if (!root.hidden && !job && !pending) pending=window.setTimeout(refine,80)},
    tap:(u,v)=>{
      let nearest=Infinity, choice:Teleport|undefined;
      for(const m of markers){
        const delta=Math.hypot(m.x-u,m.y-v);
        if(delta<=Math.max(22,m.r+3)&&delta<nearest){nearest=delta;choice=m.t}
      }
      if(!choice) {
        const hit=targets.find(m=>Math.abs(u-m.x)<=m.width && Math.abs(v-m.y)<13);
        choice=hit?.t;
      }
      if(choice)pick(choice);else clearSelection();
    }
  });
  canvas.onwheel=e=>{
    e.preventDefault();
    if(gestures.active())return;
    const r=canvas.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top,true);
  };
  function update(objective?: Pick<Teleport,'name'|'x'|'z'>){
    if (!root.hidden || trigger.closest('[inert]')) return;
    // At a story site the cast can be some way from the generic map pin.
    if (goal && (goal.name === objective?.name || dist(goal) < 4.5)) clearBearing();
    camera.getWorldDirection(dir);
    drawMini?.(pos, Math.atan2(dir.x, -dir.z), goal ?? objective);
    if (!goal) return;
    beacon.hidden=false;
    const text=goal.name+' · '+Math.round(dist(goal))+' m';
    if(beacon.querySelector('span')!.textContent!==text) beacon.querySelector('span')!.textContent=text;
  }
  return {update,clearBearing};
}
