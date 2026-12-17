import * as THREE from 'three';
import { fastTerrain, GROUND_STEP, SITE, toWorldXZ } from './displace';
import { RIVERS } from './benevento/geo';
import { riverRibbon } from './benevento/river-footprint';

// Signed depth in centimetres, biased by 96. Sample the same fixed lattice as
// the detailed ground. A new window copies the same values in the overlap.
const N = 128, step = GROUND_STEP;
const depth = new Uint8Array(N*N);
const field = new THREE.DataTexture(depth, N, N, THREE.RedFormat);
field.magFilter = field.minFilter = THREE.LinearFilter;
field.needsUpdate = true;
const origin = new THREE.Vector4(0, 0, 0, 0);

export const riverUniforms = { uBank: { value: field }, uBankRect: { value: origin } };
export const bankGLSL = /* glsl */ `
uniform sampler2D uBank;
uniform vec4 uBankRect;
vec2 bankDepth(vec2 p) {
  vec2 uv = (p - uBankRect.xy) * uBankRect.z;
  float weight = uBankRect.w * (1. - smoothstep(20.,30.,distance(cameraPosition.xz,p)));
  return vec2(textureLod(uBank,uv,0.).r*2.55-.96, weight);
}
`;

// Rasterize the actual ribbon triangles. Width alone misses flooded meadows,
// and at a folded bend the topmost sheet is the one that covers the bank.
function fillBank(x: number, z: number) {
  depth.fill(0);
  let any = false;
  for (const river of RIVERS) {
    const {pos,idx} = riverRibbon(river);
    for (let i=0; i<idx.length; i+=3) {
      const a=3*idx[i], b=3*idx[i+1], c=3*idx[i+2];
      const ax=pos[a], az=pos[a+2], bx=pos[b], bz=pos[b+2], cx=pos[c], cz=pos[c+2];
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)/step)-x);
      const x1=Math.min(N-1,Math.floor(Math.max(ax,bx,cx)/step)-x);
      if (x0>x1) continue;
      const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)/step)-z);
      const z1=Math.min(N-1,Math.floor(Math.max(az,bz,cz)/step)-z);
      if (z0>z1) continue;
      const ux=bx-ax, uz=bz-az, vx=cx-ax, vz=cz-az;
      const area=ux*vz-uz*vx;
      if (area>=-1e-9) continue; // same upward-facing triangles as FrontSide
      for (let j=z0;j<=z1;j++) for (let k=x0;k<=x1;k++) {
        const px=(x+k)*step, pz=(z+j)*step;
        const u=((px-ax)*vz-(pz-az)*vx)/area;
        const v=((pz-az)*ux-(px-ax)*uz)/area;
        if (u< -1e-7 || v< -1e-7 || u+v>1.0000001) continue;
        const y=pos[a+1]+u*(pos[b+1]-pos[a+1])+v*(pos[c+1]-pos[a+1]);
        const d=96+Math.round(100*(y-fastTerrain(px,pz)));
        const at=j*N+k;
        depth[at]=Math.max(depth[at], Math.min(255,d));
        any=true;
      }
    }
  }
  origin.set((x-.5)*step,(z-.5)*step,1/(N*step),any ? 1 : 0);
  if (any) field.needsUpdate=true;
}

// These basins are in separate districts. Keep one local frame in the
// shader, shared by the water and its lining, even with baked landmarks.
const basin = new THREE.Vector4(0,0,0,0), rim = new THREE.Vector4();
export const basinUniforms = { uBasin: {value:basin}, uRim: {value:rim} };
const pools = new Map<string, {centre: THREE.Vector4; shape: THREE.Vector4}>();
export function registerBasin(name: 'baths' | 'channel' | 'well' | 'bagni', x: number, z: number,
                              level: number, halfWidth: number, halfLength: number, localRotation = 0) {
  const [wx,wz] = toWorldXZ(x,z,[]);
  const angle = (SITE.on ? SITE.rot : 0) + localRotation;
  lastX = Infinity; // Refresh even if a site was rebuilt under a stationary camera.
  const type = name==='baths' ? 1 : name==='channel' ? 2 : 3;
  basin.set(wx,level,wz,type);
  rim.set(Math.cos(angle),Math.sin(angle),halfWidth,halfLength);
  pools.set(name,{centre:basin.clone(),shape:rim.clone()});
}

let lastX = Infinity, lastZ = Infinity;
export function updateWaterlines(x:number,z:number) {
  if (Math.max(Math.abs(lastX-x),Math.abs(lastZ-z)) < 8) return;
  lastX=x; lastZ=z;
  basin.w=0;
  for (const {centre,shape} of pools.values()) {
    if (Math.abs(centre.x-x)>60 || Math.abs(centre.z-z)>60) continue;
    basin.copy(centre); rim.copy(shape);
    break;
  }
  fillBank(Math.round(x/step)-N/2,Math.round(z/step)-N/2);
}

export const basinGLSL = /* glsl */ `
uniform vec4 uBasin;  // world centre, surface height in Y, basin type in W
uniform vec4 uRim;    // local axes and half-extents
float poolMargin(vec3 p) {
  vec2 q = mat2(uRim.x,uRim.y,-uRim.y,uRim.x) * (p.xz-uBasin.xz);
  // Circular well or oval bath, measured in metres along the short axis.
  if (uBasin.w>2.5) return uRim.w*(1.-length(q/uRim.zw));
  vec2 e = uRim.zw-abs(q);
  float d = min(e.x,e.y);
  if (uBasin.w==1.) {
    // First exposed tread on each of the two curved flights (bathSteps).
    float t=clamp(q.x/4.62,-1.,1.);
    d=min(d,9.6-q.y-1.725*(1.-.17*t*t));
    float side=abs(q.y-4.8);
    d=min(d,max(side-1.63,5.07-q.x-1.725*(1.-.17*min(1.,side*side/2.66))));
    // The fallen shaft rises towards the east, crossing the surface.
    vec2 col=q+vec2(.1,1.5);
    float along=dot(col,vec2(.93937,-.34290));
    float across=dot(col,vec2(.34290,.93937));
    float below=.38+.1206*along;
    d=min(d,max(abs(along)-5.19,length(vec2(across,below))-.57));
  }
  return d;
}
`;
