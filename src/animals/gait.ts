import { MathUtils } from 'three';
import type { Species } from './paint';

// Positions in sculpt units (forward, up), from foot to shoulder or hip.
// The front carpus leads the lifted paw. The hind hock folds behind it.
type Chain = [number, number, number, number, number, number, number, number];
type Walk = {
  stride: number; stance: number; lift: number; lead: number; sway: number;
  front: Chain; hind: Chain;
  // Timing and articulation of the unloaded leg, then body response.
  delay: number; fold: number; roll: number; reach: number;
  heave: number; tilt: number; nod: number; dip: number;
};
export const walks: Record<Species, Walk> = {
  cat: { stride: .246, stance: .62, lift: 42, lead: .19, sway: 8,
    front: [224, 44, 206, 87, 151, 243, 209, 329],
    hind: [-249, 44, -286, 143, -169, 280, -246, 378],
    delay: .13, fold: .47, roll: .45, reach: 25, heave: 4, tilt: 3, nod: .012, dip: .048 },
  dog: { stride: .55, stance: .61, lift: 54, lead: .22, sway: 11,
    front: [226, 44, 206, 99, 149, 278, 219, 371],
    hind: [-221, 44, -271, 154, -157, 292, -225, 385],
    delay: .09, fold: .44, roll: .49, reach: 21, heave: 9, tilt: 7, nod: .037, dip: .018 },
  horse: { stride: 1.21, stance: .63, lift: 51, lead: .248, sway: 8,
    front: [156, 48, 162, 191, 124, 345, 198, 442],
    hind: [-216, 48, -224, 197, -122, 357, -222, 467],
    delay: .21, fold: .45, roll: .50, reach: 19, heave: 8, tilt: 6, nod: .053, dip: .032 },
  sheep: { stride: .505, stance: .63, lift: 43, lead: .215, sway: 10,
    front: [162, 43, 165, 134, 134, 241, 182, 338],
    hind: [-216, 43, -222, 141, -141, 235, -207, 352],
    delay: .06, fold: .36, roll: .38, reach: 14, heave: 8, tilt: 6, nod: .038, dip: .036 },
  pig: { stride: .35, stance: .69, lift: 30, lead: .26, sway: 17,
    front: [162, 43, 162, 120, 134, 206, 180, 311],
    hind: [-216, 43, -220, 124, -166, 224, -214, 326],
    delay: .04, fold: .25, roll: .25, reach: 11, heave: 5, tilt: 9, nod: .031, dip: .12 },
  boar: { stride: .587, stance: .645, lift: 36, lead: .235, sway: 13,
    front: [162, 43, 163, 127, 128, 235, 187, 361],
    hind: [-216, 43, -220, 133, -139, 241, -210, 343],
    delay: .16, fold: .31, roll: .34, reach: 17, heave: 7, tilt: 8, nod: .026, dip: .145 },
};

const smooth = MathUtils.smoothstep;
const tau = Math.PI * 2;

// Bind once for both the close and distant meshes. The last two weights
// fade the upper limb into the chest and keep opposite legs independent.
export function bindLegs(kind: Species, points: ArrayLike<number>) {
  const count = points.length / 3;
  const bone = new Uint8Array(count);
  const mix = new Float32Array(count), weight = new Float32Array(count);
  const pet = kind === 'dog' || kind === 'cat';
  const stock = !pet && kind !== 'horse';
  const muscle = new Float32Array(count), along = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = points[3*i], y = points[3*i+1], z = points[3*i+2];
    const leg = (z < 0 ? 2 : 0) + Number(x > 0);
    const chain = z < 0 ? walks[kind].hind : walks[kind].front;
    // In the armpit the two legs join the barrel. Fade sooner near
    // the midline, gradually spreading the pull across the outside.
    const side = smooth(Math.abs(x), 0, pet ? 81 : 88);
    const inner = stock ? 164 : pet ? 236 : 286;
    along[i] = smooth(z, -210, 210);
    muscle[i] = side * (1-smooth(Math.abs(z-chain[6]), 15, 154)) *
      smooth(y, inner-85, inner+60) * (1-smooth(y, chain[7]-8, chain[7]+124));
    // Give the lower leg full influence up to the shaft. Over the
    // muscular part blend out once, following the contour of the ribs.
    const end = z < 0 ? (pet ? 312 : 258) : (pet ? 269 : 212);
    const outer = smooth(Math.abs(x), 0, pet ? 65 : 75);
    const central = smooth(Math.abs(z), 0, pet ? 134 : 124);
    const width = 1 - smooth(Math.abs(z), end - 27, end + 120);
    const edge = outer * central * width;
    const low = stock ? 54 : pet ? 90 : 129;
    const innerFade = smooth(y, low, inner + (stock ? 37 : -12));
    const outerFade = smooth(y, low, chain[7]+32);
    const cleft = smooth(Math.abs(x), 0, stock ? 41 : 30) * smooth(Math.abs(z), 0, 88);
    weight[i] = ((1 - innerFade) * (1 - smooth(y, 60, inner - 18) * (1 - cleft)) + edge * (innerFade - outerFade)) *
      (1 - smooth(Math.abs(z), end + 36, end + 86));

    // Spread rotation across either side of each joint centre. The toe
    // and heel are rigid throughout stance.
    const wristStart = Math.max(65,chain[3]-40);
    const elbowStart = chain[5]-51;
    const j = y < wristStart ? 0 : y < elbowStart ? 1 : 2;
    bone[i] = 4*leg + j;
    const start = j === 0 ? 24 : j === 1 ? wristStart : elbowStart;
    const finish = j === 0 ? wristStart : j === 1
      ? Math.min(elbowStart, chain[3]+45) : chain[5]+57;
    mix[i] = smooth(y, start, finish);
  }
  return { bone, mix, weight, muscle, along };
}

// Model-space joint transforms, including inverse bind. Reuse the same
// four small chains for both mesh resolutions, without allocating per pose.
export function walkRig(kind: Species, unit: number) {
  const gait = walks[kind];
  const frames = new Float32Array(4 * 4 * 6);
  const slide = new Float32Array(4);
  const contacts = new Float32Array(4);
  const offsets = [0, .5, gait.lead, gait.lead + .5];
  function update(phase: number, amount: number, rise: number, sway: number, turnRate: number, pelvis: number, hipSway: number) {
    for (let l = 0; l < 4; l++) {
      const back = l >= 2;
      const chain = back ? gait.hind : gait.front;
      const [fz,fy,kz,ky,ez,ey,az,ay] = chain;
      const p = phase + offsets[l], f = p - Math.floor(p);
      const q = Math.max(0, (f - gait.stance) / (1 - gait.stance));
      // Leave the ground heel-first. The knee folds before the foot
      // passes under the body and opens before the toe touches down.
      // Pick up early, pass under the trunk, then uncurl the foot for
      // landing. Both position and speed match at the contact seams.
      const arc = 16*q*q*(1-q)*(1-q);
      const fold = arc * (1.72 - 1.44*q);
      const returnPath = q*q*(3-2*q) - gait.delay*arc*(1-q)*(back ? .55 : 1);
      // During contact the hoof travels exactly as far as the root in
      // the opposite direction. A cubic return matches velocity at both ends.
      const beat = (gait.stance/2 - f + returnPath) * amount;
      const yaw = beat * turnRate;
      const x = (l & 1 ? 1 : -1) * (kind === 'horse' ? 59 : kind === 'cat' ? 56 : kind === 'dog' ? 66 : kind === 'sheep' ? 73 : 81);
      const run = beat * gait.stride/unit * Math.max(0, 1 - .85*Math.abs(turnRate));
      // In a turn each planted foot rotates against the body. The
      // outside pair traces the longer arc, even on a standing pivot.
      const travel = run * Math.cos(.5*yaw) + fz * (Math.cos(yaw)-1) - x * Math.sin(yaw);
      const cross = run * Math.sin(.5*yaw) + x * (Math.cos(yaw)-1) + fz * Math.sin(yaw);
      const lift = arc * (1.27-.54*q) * (back ? .91 : 1) * gait.lift * amount;
      contacts[l] = q === 0 ? 1 : 0;
      const footZ = fz + travel, footY = fy + lift;
      const sign = back ? -1 : 1;
      const flex = -travel/(ay-fy) * .83 + sign * fold * amount * gait.fold * (back ? .58 : 1);
      const c = Math.cos(flex), s = Math.sin(flex);
      const wristZ = footZ + c*(kz-fz) + s*(ky-fy);
      const wristY = footY + c*(ky-fy) - s*(kz-fz);
      const glide = Math.cos(tau * (f + .038)) * gait.reach * amount;
      const rootZ = az + travel * (back ? .14 : .22) + glide * (back ? .35 : .74);
      const rootY = ay + (back ? pelvis : rise) + fold * amount * (back ? 4 : 9);
      // Analytic two-link IK between shoulder and carpus, or hip and
      // hock. Select opposite elbow/stifle poles. Limit extension at
      // the straight-leg singularity by letting the shoulder glide.
      const u = Math.hypot(az-ez,ay-ey), v = Math.hypot(ez-kz,ey-ky);
      const dz = rootZ-wristZ, dy = rootY-wristY;
      const dist = Math.hypot(dz,dy);
      // Ease into full extension so the elbow never snaps straight
      // on impact. Give the last few units of travel to the blade.
      const limit = u + v - 1;
      const ease = .06 * limit;
      const tension = Math.max(0, dist - (limit - ease));
      const length = Math.max(Math.abs(u-v)+1, tension > 0
        ? limit - ease * Math.exp(-tension / ease) : dist);
      const along = (v*v + length*length - u*u)/(2*length);
      const out = Math.sqrt(Math.max(0,v*v-along*along));
      const elbowZ = wristZ + (along*dz - sign*out*dy)/dist;
      const elbowY = wristY + (along*dy + sign*out*dz)/dist;
      const topZ = wristZ + dz*length/dist, topY = wristY + dy*length/dist;
      const forearm = Math.atan2(elbowZ-wristZ,elbowY-wristY) - Math.atan2(ez-kz,ey-ky);
      const upper = Math.atan2(topZ-elbowZ,topY-elbowY) - Math.atan2(az-ez,ay-ey);
      const side = cross + ((l & 1) ? 1 : -1) * (back ? 11 : 7) * amount * arc;
      const balance = back ? hipSway : sway;
      slide[l] = (glide + travel * .085) * (back ? .6 : .83);
      const toe = arc * amount * gait.roll * (1.16 - 1.86*q);
      const i = l * 24;
      joint(i, fz, fy, footZ, footY, toe, side);
      joint(i+6, kz, ky, wristZ, wristY, flex, side*.78 + balance*.22);
      joint(i+12, ez, ey, elbowZ, elbowY, forearm, side*.35 + balance*.65);
      joint(i+18, az, ay, topZ, topY, upper, balance);
    }
  }
  function joint(k:number, z:number, y:number, forward:number, up:number, angle:number, lateral:number) {
    const c = Math.cos(angle)-1, s = Math.sin(angle);
    frames[k] = c; frames[k+1] = s;
    frames[k+2] = forward-z-c*z-s*y;
    frames[k+3] = up-y-c*y+s*z;
    frames[k+4] = lateral;
  }
  return { update, frames, contacts, slide };
}
