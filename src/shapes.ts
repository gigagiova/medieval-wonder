import * as THREE from 'three';
import type { Builder } from './builder';
import { rng } from './builder';
import type { MatName } from './materials';
import { Acc, Frame, box as kbox, masonry, voussoirs } from './arch/kit';
import { shaft } from './arch/carve';
import { tiledGable, tiledLeanTo } from './arch/roof';

// Reusable architectural pieces. Everything takes a Builder and world coordinates.
let rand = rng(4242);
/** Restart this module's random sequence. */
export function reseedShapes(seed: number) { rand = rng(seed); }
export const shapesSeed = () => rand.state();
const R = (a: number, b: number) => a + (b - a) * rand();

/** A wall of length L along local x with n round-arched openings, extruded `depth` along z. */
export function arcadeGeo(L: number, h: number, depth: number, n: number, openW: number, spring: number) {
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0);
  const bay = L / n;
  for (let i = 0; i < n; i++) {
    const cx = -L / 2 + bay * (i + 0.5);
    s.lineTo(cx - openW / 2, 0);
    s.lineTo(cx - openW / 2, spring);
    s.absarc(cx, spring, openW / 2, Math.PI, 0, true);
    s.lineTo(cx + openW / 2, 0);
  }
  s.lineTo(L / 2, 0); s.lineTo(L / 2, h); s.lineTo(-L / 2, h); s.closePath();
  // Round the worn shoulders of deep gate passages inside the envelope.
  // Keep the clear span, the seating of the arch ring and adjoining wall
  // thickness. Very thin infill gets its relief from the facing alone.
  const lip = depth >= 1.8 && n===1 ? Math.min(.105,(bay-openW)*.09,(h-spring-openW/2)*.2) : 0;
  const bevel = Math.max(0,lip);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth-2*bevel, bevelEnabled: bevel>0, bevelSegments: 2,
    bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, curveSegments: 12
  });
  g.translate(0, 0, bevel-depth/2);
  if (bevel) {
    const p = g.getAttribute('position');
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      // Same coordinate field on coinciding vertices, to keep the
      // soffit and its bevel closed under erosion.
      const wear=bevel*(.15*Math.cos(3.1*y+2.3*x)+.1*Math.sin(5.6*x+3*z));
      p.setXYZ(i,x+wear,y+wear*.62,z-.78*wear);
    }
    g.computeVertexNormals();
  }
  return g;
}
export function arcade(b: Builder, m: MatName, L: number, h: number, depth: number, n: number, openW: number, spring: number, x: number, y: number, z: number, ry: number) {
  b.geo(m, arcadeGeo(L, h, depth, n, openW, spring), x, y, z, ry);
}

/** Crown erosion is shared with the broken masonry over passages. The
 * short binomial kernel removes one-stone spires without straightening
 * long changes in level. Keep the original random stream per site. */
function crownHeights(h: number, jag: number, n: number) {
  let y = h * R(1 - jag, 1);
  const samples = Array.from({ length: n + 1 }, () => {
    y = THREE.MathUtils.clamp(y + R(-0.9, 0.9) * h * 0.15, h * (1 - jag), h);
    return y;
  });
  const sample = (i: number) => samples[Math.max(0, Math.min(n, i))];
  return samples.map((v, i) => (sample(i - 2) + 4 * sample(i - 1) + 6 * v + 4 * sample(i + 1) + sample(i + 2)) / 16);
}

function erodedWall(L: number, h: number, depth: number, jag: number, offsets?: THREE.Vector3[]) {
  const step = 0.8;
  const n = Math.max(3, Math.round(L / step));
  const tops = crownHeights(h, jag, n);
  const phase = tops[0] * 12.3 + L, wear = THREE.MathUtils.smoothstep(jag, 0.1, 0.45);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const fall = Math.abs(t * 2 - 1) ** 3 * (0.18 + 0.1 * Math.sin(5 * t + phase));
    tops[i] *= 1 - wear * (fall + 0.036 * Math.sin(i * 1.23 + phase));
  }
  const radius = tops.map((v, i) => Math.min(depth * 0.25, v * 0.28, 0.17 + 0.031 * Math.sin(i * 1.7 + phase)));
  const nv = Math.max(1, Math.ceil(h / step));
  const pos: number[] = [], idx: number[] = [];
  const row = n + 1;
  const X = (i: number) => L * (i / n - 0.5);
  // One skin running up the street face, rolling over the top and back
  // down to the ground. Adjacent strips share indices and smooth normals.
  const rows = 2 * nv + 3;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= n; i++) {
      const side = j <= nv + 1 ? 1 : -1;
      const level = Math.min(j, rows - j);
      const top = level > nv;
      const y = top ? tops[i] : (tops[i] - radius[i]) * level / nv;
      pos.push(X(i), y, side * (depth / 2 - (top ? radius[i] : 0)));
      if (j && i) {
        const d = j * row + i, a = d - row - 1;
        idx.push(a, a + 1, d, a, d, d - 1);
      }
    }
  }
  // Copy vertices so the two broken ends and underside retain their
  // own normals. These are visible from lower terraces and vaults.
  const copy = (v: number) => pos.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]) / 3 - 1;
  for (const i of [0, n]) {
    let left = copy(i), right = copy(rows * row + i);
    for (let j = 1; j <= nv + 1; j++) {
      const l = copy(j * row + i), r = copy((rows - j) * row + i);
      if (i) idx.push(left, right, r, left, r, l);
      else idx.push(right, left, l, right, l, r);
      left = l;
      right = r;
    }
  }
  let front = copy(0), back = copy(rows * row);
  for (let i = 1; i <= n; i++) {
    const f = copy(i), b = copy(rows * row + i);
    idx.push(back, b, f, back, f, front);
    front = f;
    back = b;
  }
  // Belly, batter and a scalloped fracture along each exposed arris.
  // Evaluate in local space so shared corners stay coincident.
  const deform = (pos:number[], i:number) => {
    const x=pos[i],y=pos[i+1],z=pos[i+2], t=Math.min(1,y/h);
    const ripple=Math.sin(x*2.5+phase+y*1.7);
    const setback=.22*t*t+.043*t*ripple-.021*Math.cos(y*3+phase);
    pos[i]-=x*wear*Math.min(1,2.7/L)*setback;
    pos[i+1]+=wear*t*.057*Math.sin(x*2.4+phase+1.3*z);
    pos[i+2]+=wear*(.087*Math.sin(1.63*x+y+phase)+Math.min(1,depth)/depth*z*(.103*ripple+.12-.22*t));
  };
  if(wear) for(let i=0;i<pos.length;i+=3) deform(pos,i);
  if (offsets) for (let i = 0; i <= n; i++) {
    const point = [X(i), tops[i], 0];
    deform(point, 0);
    offsets.push(new THREE.Vector3(...point));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function ruinGeo(L: number, h: number, depth: number, jag = 0.5, openW = 0, spring = 0) {
  if (openW <= 0) return erodedWall(L, h, depth, jag);
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0);
  if (openW > 0) {
    s.lineTo(-openW / 2, 0); s.lineTo(-openW / 2, spring);
    s.absarc(0, spring, openW / 2, Math.PI, 0, true);
    s.lineTo(openW / 2, 0);
  }
  s.lineTo(L / 2, 0);
  const n = Math.max(3, Math.round(L / 0.8));
  const tops = crownHeights(h, jag, n);
  for (let i = 0; i <= n; i++) {
    const x = L / 2 - (i / n) * L;
    const distance = Math.max(0, Math.abs(x) - openW / 2 - 0.4);
    const y = Math.max(tops[i], spring + openW / 2 + 0.6 - 1.15 * distance);
    s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}
export function ruin(b: Builder, m: MatName, L: number, h: number, depth: number, x: number, y: number, z: number, ry: number, jag = 0.5, openW = 0, spring = 0) {
  const proxy = openW <= 0 ? new THREE.BoxGeometry(L, h * (1 - jag / 2), depth).translate(0, (h * (1 - jag / 2)) / 2, 0) : undefined;
  if (b.mode === 'collide' && proxy) { b.geo(m, proxy, x, y, z, ry, true, 0, 0, true); return; }
  const offsets: THREE.Vector3[] = [];
  const g = openW > 0 ? ruinGeo(L, h, depth, jag, openW, spring) : erodedWall(L, h, depth, jag, offsets);
  b.geo(m, g, x, y, z, ry, true, 0, 0, openW <= 0, proxy);
  if (!offsets.length || jag < 0.05) return;
  // The broken top is not a clean line: loose blocks sit on it, some half
  // fallen, and the fallen ones lie at the foot of the wall.
  const n = offsets.length - 1;
  const c = Math.cos(ry), s = Math.sin(ry);
  const acc = new Acc();
  const blockM: MatName = m === 'brick' ? (rand() < 0.5 ? 'brick' : 'rubble') : m;
  for (let i = 0; i <= n; i++) {
    if (rand() > 0.55) continue;
    // Bed the last block into the shoulder rather than balancing it on the corner.
    const seat = i === 0 ? 0.17 : i === n ? -0.17 : 0;
    const lx = offsets[i].x + seat + R(-.055,.055), lz = offsets[i].z + R(-.12,.12)*depth;
    const f = new Frame(new THREE.Vector3(x + lx * c + lz * s, y + offsets[i].y - 0.157, z - lx * s + lz * c),
      new THREE.Vector3(Math.cos(ry + R(-0.4, 0.4)), R(-0.12, 0.12), -Math.sin(ry + R(-0.4, 0.4))).normalize(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)));
    kbox(acc, blockM, f, 0, R(0.062, 0.107), 0, R(0.17, 0.32), R(0.09, 0.138), R(0.12, 0.21), 0.013);
  }
  for (let i = 0; i < L / 1.6; i++) {
    if (rand() > 0.6) continue;
    const lx = R(-L / 2, L / 2), lz = (rand() < 0.5 ? -1 : 1) * (depth / 2 + R(0.2, 1.4));
    const turn = R(0, 6), tilt = R(-0.11, 0.11);
    const f = new Frame(new THREE.Vector3(x + lx * c + lz * s, y > 1 ? 0 : y, z - lx * s + lz * c),
      new THREE.Vector3(Math.cos(turn), tilt, -Math.sin(turn)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)));
    kbox(acc, blockM, f, 0, 0.08, 0, R(0.15, 0.35), R(0.08, 0.16), R(0.12, 0.28), 0.05);
  }
  acc.flush(b);
}

/** Roman column, often reused (spolia): plinth, base torus, tapering shaft, impost capital. */
export function column(b: Builder, x: number, y: number, z: number, h: number, r: number, broken = 0, m: MatName = 'marble') {
  const top = broken ? h * broken + .56 : h + .01;
  if (broken) { rand(); rand(); rand(); } // keep subsequent ruins in place
  if (b.mode !== 'render') b.collide(new THREE.CylinderGeometry(.94*r,1.22*r,top,8).translate(x,y+top/2,z));
  if (b.mode === 'collide') return;
  const a = new Acc();
  shaft(a,Frame.facade(x,z,1,0,0,1,y),0,0,top,r,Math.floor(313*x+131*z),broken>0,m);
  a.flush(b);
}

export function fallenDrum(b: Builder, x: number, z: number, r: number, len: number, ry: number) {
  b.geo('marble', new THREE.CylinderGeometry(r, r * 0.95, len, 16, 2), x, r * 0.92, z, ry, true, 0, Math.PI / 2);
}

/** Low-pitched gable roof of coppi over a w × d footprint (ridge along local x). */
export function gable(b: Builder, w: number, d: number, hr: number, x: number, y: number, z: number, ry: number, wallMat: MatName, over = 0.5) {
  const acc = new Acc();
  tiledGable(b, acc, w, d, hr, x, y, z, ry, Math.max(0.25, over), { gableMat: wallMat });
  acc.flush(b);
}

/** Single-slope tiled roof (aisles, porticoes, cloister walks). Falls towards local +z. */
export function leanTo(b: Builder, len: number, run: number, hHigh: number, hLow: number, x: number, z: number, ry: number) {
  const acc = new Acc();
  tiledLeanTo(acc, len, run, hHigh, hLow, x, z, ry);
  acc.flush(b);
}

export function pyramidRoof(b: Builder, w: number, h: number, x: number, y: number, z: number) {
  b.geo('roof', new THREE.ConeGeometry(w * 0.74, h, 4, 3), x, y + h / 2, z, Math.PI / 4, false);
}

/**
 * A thick-walled drum (well-head, basin, bowl): outer face, rounded rim and
 * inner face, as one lathe. `depth` extends the inner face below y = 0 (a shaft).
 */
export function ringGeo(rOut: number, rIn: number, h: number, depth = 0, seg = 28) {
  const t = rOut - rIn, r = t * 0.45;
  const pts: THREE.Vector2[] = [new THREE.Vector2(rIn, -depth), new THREE.Vector2(rIn, h - r)];
  for (let i = 1; i < 6; i++) {
    const a = Math.PI - (i / 6) * Math.PI;
    pts.push(new THREE.Vector2(rIn + t / 2 + Math.cos(a) * t / 2, h - r + Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(rOut, h - r), new THREE.Vector2(rOut * 1.03, 0));
  // Lathe faces point outward when the profile climbs, so run it outer-up, inner-down.
  return new THREE.LatheGeometry(pts.reverse(), seg);
}

/** Where wells pierce the ground (x, z, radius at the middle of the wall). */
export const WELLS: { x: number; z: number; rIn: number; rOut: number }[] = [];

/**
 * A well: a ring of masonry ~0.4 m thick around an open shaft that goes
 * 3 m down to black water, capped with a ring of irregular stones.
 * The ground must be pierced at (x, z) — see WELLS.
 */
export function wellHead(b: Builder, m: MatName, x: number, y: number, z: number, rOut: number, h: number, cap: MatName = 'limestone') {
  const rIn = rOut - 0.4;
  if (b.mode === 'collide') { b.geo(m, new THREE.CylinderGeometry(rOut, rOut, h, 10, 1, true).translate(0, h / 2, 0), x, y, z, 0, true, 0, 0, true); return; }
  const shaft = 3.0;
  // Body: outer face, inner face continuing down the shaft (one closed lathe).
  // Outer face climbing, across the top, inner face descending the shaft:
  // the order that makes every face look out of the masonry.
  const prof: THREE.Vector2[] = [
    new THREE.Vector2(rOut * 1.04, -0.15), new THREE.Vector2(rOut, h - 0.12),
    new THREE.Vector2(rIn, h - 0.12), new THREE.Vector2(rIn, -shaft),
  ];
  b.geo(m, new THREE.LatheGeometry(prof, 32), x, y, z, 0, true, 0, 0, false,
    new THREE.CylinderGeometry(rOut, rOut, h, 10, 1, true).translate(0, h / 2, 0));
  // Shaft floor: black water.
  b.add(new THREE.CircleGeometry(rIn + 0.05, 24).rotateX(-Math.PI / 2), 'iron',
    new THREE.Matrix4().makeTranslation(x, y - shaft + 0.4, z), false, true);
  // Cap stones: big irregular blocks set round the top, each a little different.
  const n = Math.max(9, Math.round((Math.PI * 2 * (rIn + rOut) / 2) / 0.4));
  let a0 = R(0, 1);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2;
    const len = ((Math.PI * 2 * (rIn + rOut) / 2) / n) * R(0.86, 0.97);
    const rad = (rIn + rOut) / 2 + R(-0.02, 0.03);
    b.box(cap, len, R(0.1, 0.15), (rOut - rIn) + R(0.04, 0.1), x + Math.sin(a) * rad, y + h - 0.13, z + Math.cos(a) * rad,
      a + Math.PI / 2, false, R(-0.04, 0.04), R(-0.04, 0.04));
  }
  WELLS.push({ x, z, rIn, rOut });
}

/**
 * Voussoir rings on both faces of an arched opening made with arcadeGeo:
 * the opening (width openW, springing at `spring`) centred at (x, y, z),
 * wall `depth` thick, rotated ry like Builder.geo.
 */
export function archRings(b: Builder, m: MatName, x: number, y: number, z: number, ry: number, depth: number, openW: number, spring: number, ring = 0.4, blk = 0.22, offU = 0) {
  const acc = new Acc();
  // Blend the worn bevels while keeping square joints distinct.
  if (m === 'block') acc.creaseDegrees = 76;
  const joint = { soffit: [] as THREE.Vector3[], jambs: m === 'block' };
  const X = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)), Z = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  for (const sd of [-1, 1]) {
    const o = new THREE.Vector3(x, y, z).addScaledVector(Z, sd * depth / 2).addScaledVector(X, offU);
    const f = new Frame(o, sd > 0 ? X.clone() : X.clone().negate(), new THREE.Vector3(0, 1, 0), Z.clone().multiplyScalar(sd));
    voussoirs(acc, m, f, 0, spring, openW / 2, openW / 2 + ring, -depth / 2, 0.025, 0, Math.PI, blk, joint);
    if (joint.jambs) continue;
    // Imposts where the arch springs.
    for (const side of [-1, 1]) kbox(acc, m === 'brick' ? 'limestone' : m, f, side * (openW / 2 + 0.12), spring - 0.08, -0.05, 0.22, 0.08, 0.08, 0.01);
  }
  acc.flush(b);
}

/** Dressed quoins up the four corners of a box-shaped mass (w × d, rotated ry). */
export function quoinBox(b: Builder, m: MatName, w: number, h: number, d: number, x: number, y: number, z: number, ry: number) {
  const acc = new Acc();
  const X = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)), Z = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const o = new THREE.Vector3(x, y, z).addScaledVector(X, sx * w / 2).addScaledVector(Z, sz * d / 2);
    const rows=[],returns=[];
    for(let y=0,k=0;y<h-.2;k++){
      const step=R(.32,.46);
      rows.push({y,h:step,width:k%2?R(.35,.5):R(.65,.9)});
      returns.push({y,h:step,width:k%2?R(.65,.9):R(.35,.5)});
      y+=step;
    }
    const up = new THREE.Vector3(0,1,0);
    masonry(acc,m,new Frame(o,X,up,Z.clone().multiplyScalar(sz)),0,-sx,0,rows);
    masonry(acc,m,new Frame(o,Z,up,X.clone().multiplyScalar(sx)),0,-sz,0,returns);
  }
  acc.flush(b);
}
