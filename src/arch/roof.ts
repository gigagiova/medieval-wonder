import * as THREE from 'three';
import type { Builder } from '../builder';
import type { MatName } from '../materials';
import { Acc, R, chance, coppo } from './kit';
import { strawCoat } from './thatch';
import { DETAIL } from '../builder';

// Low Italian roofs of coppi: a sagging boarded underlay, real half-round
// cover tiles laid in courses down the slope (tapered, each course lapping the
// next), a ridge of bigger coppi, rafters under ragged eaves and now and
// then a missing tile or a smoke louvre.

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Map world party walls into the roof frame even when the plan ring is reversed.
export function partyGable(l: { c: [number,number][]; party?: boolean[] }, ry: number) {
  const mask = [false,false,false,false];
  const cx = l.c.reduce((sum,p)=>sum+p[0],0)/4;
  const cz = l.c.reduce((sum,p)=>sum+p[1],0)/4;
  l.party?.forEach((shared,i)=>{
    if (!shared) return;
    const p = l.c[i], q = l.c[(i+1)%4];
    const dx = (p[0]+q[0])/2-cx, dz = (p[1]+q[1])/2-cz;
    const x = dx*Math.cos(ry)-dz*Math.sin(ry), z = dx*Math.sin(ry)+dz*Math.cos(ry);
    mask[Math.abs(x)>Math.abs(z) ? (x>0 ? 1 : 0) : (z>0 ? 3 : 2)] = true;
  });
  return mask;
}

export interface RoofOpts {
  /** Shared walls in local -x, +x, -z, +z order. */
  party?: boolean[];
  /** Distance between cover-tile rows and course length: bigger = cheaper. */
  pitch?: number;
  course?: number;
  smoke?: boolean;
  gableMat?: MatName | null;
  /** Wooden shingles (*scandulae*) in lapped courses instead of coppi. */
  shingle?: boolean;
  thatch?: boolean;
  /** Extra sag of the ridge (old, tired roofs). */
  sag?: number;
  /** Facets per cover tile (3 near the lanes, 2 on the back roofs). */
  seg?: number;
  /** World x/z direction of the street: the slope facing away from it is tiled cheaply (nobody sees it). */
  street?: [number, number];
}

/**
 * Gable roof over a w (along the ridge, local x) × d footprint, ridge height hr
 * above y, centred at (x, z), rotated ry (same convention as Builder.box).
 */
export function tiledGable(b: Builder, acc: Acc, w: number, d: number, hr: number, x: number, y: number, z: number, ry: number, over = 0.45, o: RoofOpts = {}) {
  const X = v3(Math.cos(ry), 0, -Math.sin(ry)), Z = v3(Math.sin(ry), 0, Math.cos(ry)), Y = v3(0, 1, 0);
  const P = (lx: number, ly: number, lz: number) => v3(x + X.x * lx + Z.x * lz, y + ly, z + X.z * lx + Z.z * lz);
  if (o.thatch) hr = Math.max(hr, d * .447);
  const run = d / 2 + over;
  const tanA = hr / (d / 2);
  const left = -w/2 - (o.party?.[0] ? 0 : over*.6);
  const right = w/2 + (o.party?.[1] ? 0 : over*.6);
  const W = right-left;
  const sag = R(0.03, 0.12) + (o.sag ?? 0);
  // A loaded ridge settles between the end walls. The unsupported
  // ends of the rafters turn outward beyond the wall plate.
  const top = (lx: number, lz: number) => {
    const q = Math.min(1, Math.abs(lz) / (d/2));
    const bow = Math.sin(Math.PI * THREE.MathUtils.clamp((lx+w/2)/w,0,1));
    const spring = Math.max(0, Math.abs(lz) - d/2);
    // Most settlement is in the loaded span. The ends are carried
    // by the wall plate, including on the shortest and most bowed roofs.
    return hr+.19-tanA*Math.abs(lz)-sag*bow*(1-.94*q)
      +spring*spring*.45+Math.max(0,Math.abs(lx)-w/2)*.28;
  };
  // Build only the two end walls. A solid triangular prism along
  // the ridge cuts through the loaded, sagging roof between them.
  // Both wall skins follow the same sag and displacement as the boards.
  if (o.gableMat !== null) {
    const m=o.gableMat ?? 'rubble';
    for(const sign of [-1,1]) {
      const a=sign*w/2, b=a-sign*Math.min(.38,w*.15);
      const inner=P((a+b)/2,hr*.28,0);
      const profile=(x:number,z:number)=>P(x,Math.max(.005,top(x,z)-.133),z);
      const intervals=Math.max(2,2*Math.ceil(d/2.4));
      for(let j=0;j<intervals;j++) {
        const z=d*(j/intervals-.5), q=d*((j+1)/intervals-.5);
        for(const x of [a,b])
          acc.quad(m,P(x,-.075,z),P(x,-.075,q),profile(x,q),profile(x,z),inner);
        acc.quad(m,profile(a,z),profile(a,q),profile(b,q),profile(b,z),inner);
      }
    }
  }
  if (o.thatch) {
    strawCoat(b,acc,P,W,run,hr,tanA,Math.min(.24,sag));
    return;
  }
  const pitch = o.pitch ?? 0.34, course = o.course ?? 0.46;
  const nx = Math.max(2, Math.round(W / 0.9));
  for (const s of [-1, 1]) {
    const shared = o.party?.[s<0 ? 2 : 3];
    const reach = shared ? d/2 : run;
    // The slab encloses the wall plate, with a ragged edge on open sides.
    const nz = Math.max(2, Math.round(run / 1.1));
    const eave: number[] = [];
    for (let i = 0; i <= nx; i++) eave.push(reach + R(-0.08, 0.06)*(shared ? 0 : 1));
    const pt = (i: number, k: number, dy: number) => {
      const lx = left + (W * i) / nx, lz = s * (eave[i] * k) / nz;
      return P(lx, top(lx, lz) - 0.06 + dy, lz);
    };
    const inside = P(0, -5, 0);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      acc.quad(o.shingle ? 'wood' : 'roof', pt(i, k, 0), pt(i + 1, k, 0), pt(i + 1, k + 1, 0), pt(i, k + 1, 0), inside);
      acc.quad('wood', pt(i, k, -0.18), pt(i + 1, k, -0.18), pt(i + 1, k + 1, -0.18), pt(i, k + 1, -0.18), P(0, hr + 5, 0));
    }
    for (let i = 0; i < nx; i++) acc.quad('wood', pt(i, nz, 0), pt(i + 1, nz, 0), pt(i + 1, nz, -0.18), pt(i, nz, -0.18), P(0, top(0, 0) - 0.3, 0));
    // ...and its two ends over the gables, so the boards are a closed slab.
    for (const [i, ex] of [[0, -1], [nx, 1]] as const) for (let k = 0; k < nz; k++)
      acc.quad('wood', pt(i, k, 0), pt(i, k + 1, 0), pt(i, k + 1, -0.18), pt(i, k, -0.18), P(-ex * W, top(0, 0) - 0.3, 0));
    if (o.shingle) {
      // Shingles: courses of split boards lapping down the slope, each course
      // a run of boards of uneven length with a ragged butt edge.
      const crs = 0.36;
      const nCr = Math.max(2, Math.round(run / crs));
      for (let k = 0; k < nCr; k++) {
        const z0 = s * (run * k) / nCr, z1 = s * Math.min(run, (run * (k + 1)) / nCr + 0.08);
        for (let lx = left; lx < right - 0.05;) {
          const bw = Math.min(right - lx, R(0.7, 1.8));
          const a = lx + 0.01, c = lx + bw - 0.01;
          const dz = s * R(-0.04, 0.03);
          const ya = (x: number, z: number) => top(x, z) - 0.05;
          if (!DETAIL.mid) {
            const t0 = P(a, ya(a, z0) + 0.025, z0), t1 = P(c, ya(c, z0) + 0.025, z0), t2 = P(c, ya(c, z1 + dz) + 0.045, z1 + dz), t3 = P(a, ya(a, z1 + dz) + 0.045, z1 + dz);
            const b2 = P(c, ya(c, z1 + dz) - 0.01, z1 + dz), b3 = P(a, ya(a, z1 + dz) - 0.01, z1 + dz);
            const b0 = P(a, ya(a,z0)-.02,z0), b1 = P(c,ya(c,z0)-.02,z0);
            acc.hexa('wood', [b0,b1,b2,b3,t0,t1,t2,t3], true, true);
          }
          lx += bw;
        }
      }
    }
    // Cover tiles, row by row.
    const up = v3(), side = X;
    const hidden = !!o.street && (Z.x * o.street[0] + Z.z * o.street[1]) * s < -0.3;
    const pS = hidden ? Math.max(pitch, 0.55) : pitch, cS = hidden ? Math.max(course, 1.0) : course, sg = hidden ? 2 : o.seg ?? 3;
    for (let lx = left + R(0.1, 0.25); lx < right - 0.1 && !o.shingle; lx += pS + R(-0.02, 0.02)) {
      const len = reach + R(-0.1, 0.05);
      const nC = Math.max(1, Math.round(Math.hypot(len, len * tanA) / cS));
      for (let k = 0; k < nC; k++) {
        if (chance(0.025)) continue;
        const z0 = s * (len * k) / nC - s * 0.03, z1 = s * Math.min((len * (k + 1)) / nC, reach - 0.06);
        const lift = 0.025;
        const p0 = P(lx, top(lx, z0) + lift - .06, z0), p1 = P(lx, top(lx, z1) - .055, z1);
        up.set(0, 1, 0).addScaledVector(Z, s * tanA).normalize();
        coppo(acc, 'roof', p0, p1, up, side, 0.088, 0.072, sg);
      }
    }
    // Seat the rafter tops in the boarding and stop inside the shortest eave.
    for (let lx = -w / 2 + R(0.1, 0.3); lx < w / 2; lx += R(0.45, 0.6)) {
      const zIn = s * (d / 2 - 0.05), zOut = s * (run - R(0.09, 0.14));
      if (shared) continue;
      const yIn = top(lx, zIn) - 0.22, yOut = top(lx, zOut) - 0.22;
      const c = [P(lx - 0.045, yIn - 0.05, zIn), P(lx + 0.045, yIn - 0.05, zIn), P(lx + 0.045, yOut - 0.05, zOut), P(lx - 0.045, yOut - 0.05, zOut),
        P(lx - 0.045, yIn + 0.06, zIn), P(lx + 0.045, yIn + 0.06, zIn), P(lx + 0.045, yOut + 0.06, zOut), P(lx - 0.045, yOut + 0.06, zOut)];
      acc.hexa('wood', c);
    }
  }
  // Ridge: bigger coppi along the top.
  const nR = Math.max(2, Math.round(W / 0.42));
  if (o.shingle) {
    // Seat the cap in the same bowed ridge samples as the underlay.
    // The two skirts share the fold and only the gable ends need caps.
    for (const sd of [-1, 1]) {
      const strip = (i: number) => {
        const x = left + W*i/nx, z = sd * .22;
        return [P(x, top(x,0)-.084,0), P(x, top(x,0)+.055,0),
          P(x, top(x,z)+.036,z), P(x, top(x,z)-.084,z)];
      };
      let l = strip(0);
      for (let i = 1; i <= nx; i++) {
        const r = strip(i), core = l[0].clone().lerp(r[2],.5);
        for (let k=1; k<4; k++) {
          const j = (k+1)%4;
          acc.quad('wood',l[k],l[j],r[j],r[k],core);
        }
        if (i===1) acc.quad('wood',l[0],l[1],l[2],l[3],core);
        if (i===nx) acc.quad('wood',r[0],r[1],r[2],r[3],core);
        l=r;
      }
    }
  }
  for (let i = 0; i < nR && !o.shingle; i++) {
    const a = left + (W * i) / nR - (i ? .03 : 0), c = left + (W * (i + 1)) / nR;
    coppo(acc, 'roof', P(a, top(a, 0) - .02, 0), P(c, top(c, 0) - .04, 0), Y, Z, 0.12, 0.105, 3);
  }
  // Smoke louvre: a little tiled hood astride the ridge.
  if (o.smoke) {
    const lx = R(-w / 4, w / 4), hw = 0.35;
    for (const s of [-1, 1]) {
      const high = top(lx,0) + .45, low = high - .2;
      const lid = [P(lx-hw,high,0), P(lx+hw,high,0), P(lx+hw,low,s*.55), P(lx-hw,low,s*.55)];
      acc.hexa('roof', [...lid.map(p => p.clone().setY(p.y-.06)), ...lid], true, true);
    }
    for (const ex of [-1, 1]) acc.hexa('wood', [P(lx + ex * hw - 0.04, top(lx, 0), -0.04), P(lx + ex * hw + 0.04, top(lx, 0), -0.04), P(lx + ex * hw + 0.04, top(lx, 0), 0.04), P(lx + ex * hw - 0.04, top(lx, 0), 0.04),
      P(lx + ex * hw - 0.04, top(lx, 0) + 0.45, -0.04), P(lx + ex * hw + 0.04, top(lx, 0) + 0.45, -0.04), P(lx + ex * hw + 0.04, top(lx, 0) + 0.45, 0.04), P(lx + ex * hw - 0.04, top(lx, 0) + 0.45, 0.04)]);
  }
}

/** Single-pitch tiled roof falling towards local +z (porticoes, lean-tos, pentices). */
export function tiledLeanTo(acc: Acc, len: number, run: number, hHigh: number, hLow: number, x: number, z: number, ry: number, pitch = 0.34) {
  const X = v3(Math.cos(ry), 0, -Math.sin(ry)), Z = v3(Math.sin(ry), 0, Math.cos(ry));
  const P = (lx: number, ly: number, lz: number) => v3(x + X.x * lx + Z.x * lz, ly, z + X.z * lx + Z.z * lz);
  const z0 = -run / 2, z1 = run / 2;
  const yAt = (lz: number) => hHigh + (hLow - hHigh) * (lz - z0) / (z1 - z0);
  // Keep the boarding on the same bend as the cover tiles, including the perimeter.
  const nx = Math.ceil(len / 1.3), nz = Math.ceil(run / 1.3);
  const pt = (i:number, j:number, dy=0) => {
    const lz = z0+run*j/nz;
    return P(len*(i/nx-.5), yAt(lz)+dy, lz);
  };
  const mid = P(0,yAt(0)-.04,0);
  const rim = (i:number,j:number,k:number,l:number) =>
    acc.quad('wood',pt(i,j),pt(k,l),pt(k,l,-.08),pt(i,j,-.08),mid);
  for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
    acc.quad('roof',pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),mid);
    acc.quad('wood',pt(i,j,-.08),pt(i+1,j,-.08),pt(i+1,j+1,-.08),pt(i,j+1,-.08),mid);
    if (!i) rim(i,j,i,j+1);
    if (!j) rim(i,j,i+1,j);
    if (i+1===nx) rim(nx,j,nx,j+1);
    if (j+1===nz) rim(i,nz,i+1,nz);
  }
  const up = v3(0, 1, 0).addScaledVector(Z, (hHigh - hLow) / run).normalize();
  const nC = Math.max(1, Math.round(Math.hypot(run, hHigh - hLow) / 0.46));
  for (let lx = -len / 2 + 0.15; lx < len / 2 - 0.1; lx += pitch + R(-0.02, 0.02)) {
    for (let k = 0; k < nC; k++) {
      // (The top course starts on the boards, not past them: seen from below its end showed.)
      const a = z0 + (run * k) / nC + (k ? -0.03 : 0.02), c = Math.min(z1 - 0.06, z0 + (run * (k + 1)) / nC + R(-0.03, 0.03) * (k === nC - 1 ? 1 : 0));
      coppo(acc, 'roof', P(lx, yAt(a) + 0.03, a), P(lx, yAt(c) + 0.005, c), up, X, 0.085, 0.07, 3);
    }
  }
}
