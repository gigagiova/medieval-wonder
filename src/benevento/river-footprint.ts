import { DATUM, RIVERS, type River } from './geo';
import { fastTerrain, GROUND_STEP } from '../displace';

// The renderer and the woodland generator must agree on the same banks,
// even where a bend folds water triangles back over the next reach.
export const ACROSS = 6;
type Ribbon = { pos: number[]; flow: number[]; edge: number[]; idx: number[] };
const ribbons = new Map<River, Ribbon>();
export function riverRibbon(r: River): Ribbon {
  const cached = ribbons.get(r);
  if (cached) return cached;
  const P = r.pts, n = P.length;
  const pos: number[] = [], flow: number[] = [], edge: number[] = [], idx: number[] = [];
  for (let k = 0; k < n; k++) {
    const a = P[Math.max(0, k - 1)], c = P[Math.min(n - 1, k + 1)];
    let dx = c[0] - a[0], dz = c[1] - a[1];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz, nz = dx;
    const y = r.level[k] - DATUM;
    // A high river wets more of the floodplain. Extend *each* side into
    // its own bank, with margin for the lower-detail ground triangles.
    const shore = (sign:number) => {
      // Short sections through the ravine must not flare across a bend
      // into the Calore floodplain, where its own sheet takes over.
      if (r.name === 'San Nicola') return 14;
      let d = r.w / 2 + 2.5;
      for (; d < 85; d++) {
        const x=P[k][0]+nx*d*sign, z=P[k][1]+nz*d*sign;
        if(fastTerrain(x,z)>y+.66) break;
      }
      return d+1.7;
    };
    const left=shore(-1), right=shore(1);
    for (let i = 0; i <= ACROSS; i++) {
      const t = i / ACROSS * 2 - 1;
      const hw = t < 0 ? left : right;
      pos.push(P[k][0] + nx * hw * t, y, P[k][1] + nz * hw * t);
      flow.push(dx, dz);
      edge.push(Math.abs(t));
    }
  }
  for (let k = 0; k < n - 1; k++) for (let i = 0; i < ACROSS; i++) {
    const a = k * (ACROSS + 1) + i, b = a + 1, c = a + ACROSS + 1, d = c + 1;
    idx.push(a, b, c, b, d, c); // counter-clockwise seen from above (the other way round they faced down and were culled)
  }
  const ribbon = {pos, flow, edge, idx};
  ribbons.set(r, ribbon);
  return ribbon;
}

// Index short stretches once. This also covers the nominal channel at
// bends, the channel ends and both rivers at the confluence.
type Reach = { r: River; k: number; ribbon: Ribbon };
const cells = new Map<number, Reach[]>();
const cell = (v: number) => Math.floor(v / 16);
const key = (x: number, z: number) => cell(x) * 4096 + cell(z);

function indexRivers() {
  for (const r of RIVERS) {
    const ribbon = riverRibbon(r);
    const {pos} = ribbon;
    for (let k=0; k<r.pts.length-1; k++) {
      const [x,z] = r.pts[k], [u,v] = r.pts[k+1];
      let x0=Math.min(x,u)-r.w/2, x1=Math.max(x,u)+r.w/2;
      let z0=Math.min(z,v)-r.w/2, z1=Math.max(z,v)+r.w/2;
      for (let i=k*(ACROSS+1)*3; i<(k+2)*(ACROSS+1)*3; i+=3) {
        x0=Math.min(x0,pos[i]); x1=Math.max(x1,pos[i]);
        z0=Math.min(z0,pos[i+2]); z1=Math.max(z1,pos[i+2]);
      }
      const reach = {r,k,ribbon};
      for (let i=cell(x0); i<=cell(x1); i++) for (let j=cell(z0); j<=cell(z1); j++) {
        const id=i*4096+j;
        let bucket=cells.get(id);
        if (!bucket) cells.set(id,bucket=[]);
        bucket.push(reach);
      }
    }
  }
}

// Match the diagonal used by both fabric.ground and the distant terrain.
// Their planar interpolation can dip below the bilinear root height.
function ground(x:number, z:number, step:number) {
  const a=Math.floor(x/step)*step, b=Math.floor(z/step)*step;
  const u=(x-a)/step, v=(z-b)/step;
  const bx=fastTerrain(a+step,b), bz=fastTerrain(a,b+step);
  return u+v<=1
    ? (1-u-v)*fastTerrain(a,b)+u*bx+v*bz
    : (u+v-1)*fastTerrain(a+step,b+step)+(1-v)*bx+(1-u)*bz;
}

function wet(x:number, z:number) {
  const bucket=cells.get(key(x,z));
  if (!bucket) return false;
  let soil: number | undefined;
  for (const {r,k,ribbon:{pos,idx}} of bucket) {
    const [ax,az]=r.pts[k], [bx,bz]=r.pts[k+1];
    const dx=bx-ax, dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    if ((x-ax-t*dx)**2+(z-az-t*dz)**2 <= (r.w/2)**2) return true;

    // The edge of the mesh deliberately runs under dry ground. Test
    // water height at this position, not the whole bounding rectangle.
    const start=k*ACROSS*6;
    for (let i=start; i<start+ACROSS*6; i+=3) {
      const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
      const ux=pos[b]-pos[a], uz=pos[b+2]-pos[a+2];
      const vx=pos[c]-pos[a], vz=pos[c+2]-pos[a+2];
      const det=ux*vz-uz*vx;
      if (Math.abs(det)<1e-10) continue;
      const px=x-pos[a], pz=z-pos[a+2];
      const u=(px*vz-pz*vx)/det, v=(pz*ux-px*uz)/det;
      if (u<0 || v<0 || u+v>1) continue;
      const water=pos[a+1]+u*(pos[b+1]-pos[a+1])+v*(pos[c+1]-pos[a+1]);
      soil ??= Math.min(fastTerrain(x,z), ground(x,z,GROUND_STEP), ground(x,z,2), ground(x,z,4)-.03);
      if (soil<=water+.08) return true;
    }
  }
  return false;
}

/** Exclude the riverbed and any inundated part of the root flare. */
export function inRiverBed(x:number, z:number, margin=0) {
  if (!cells.size) indexRivers();
  if (wet(x,z)) return true;
  if (margin<=0) return false;
  if (cell(x-margin)===cell(x+margin) && cell(z-margin)===cell(z+margin) && !cells.has(key(x,z))) return false;
  const d=margin*Math.SQRT1_2;
  return wet(x-margin,z)||wet(x+margin,z)||wet(x,z-margin)||wet(x,z+margin)
    ||wet(x-d,z-d)||wet(x-d,z+d)||wet(x+d,z-d)||wet(x+d,z+d);
}
