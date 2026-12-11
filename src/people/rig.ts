import * as T from 'three';
import { gait, phrase } from './performance';
import type { ClipName } from '../npc/rig';

export const clamp = T.MathUtils.clamp;
const { sin, cos, PI, exp, hypot } = Math;
const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1);
const mix = T.MathUtils.lerp;
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const sides = [-1, 1] as const;
export const sideName = (s: number) => (s < 0 ? 'Right' : 'Left');
export type Pose = Record<ClipName, number>;
export const neutral = (): Pose => ({
  idle: 1,
  walk: 0,
  walkFormal: 0,
  bless: 0,
  kneel: 0,
  talk: 0,
  pickup: 0,
  interact: 0,
});

export class Rig {
  readonly root = new T.Group();
  readonly joints: T.Bone[] = [];
  readonly rest: Record<string, T.Vector3> = {};
  readonly bones: Record<string, T.Bone> = {};
  readonly skeleton: T.Skeleton;
  readonly shoulder: number;
  readonly hips = 0.918;
  constructor(
    female: boolean,
    public width: number,
  ) {
    const add = (name: string, parent: string, x: number, y: number, z = 0) => {
      const b = new T.Bone();
      b.name = name;
      this.rest[name] = vec(x, y, z);
      b.position.copy(this.rest[name]);
      if (parent) b.position.sub(this.rest[parent]);
      (this.bones[parent] ?? this.root).add(b);
      this.bones[name] = b;
      this.joints.push(b);
    };
    this.shoulder = (female ? 0.166 : 0.182) * width;
    add('Hips', '', 0, this.hips);
    add('Spine2', 'Hips', 0, 1.083);
    add('Neck', 'Spine2', 0, 1.439, 0.005);
    add('Head', 'Neck', 0, 1.54, 0.018);
    for (const sign of sides) {
      const side = sideName(sign),
        x = sign * this.shoulder;
      add(side + 'Arm', 'Spine2', x, 1.393);
      add(side + 'Mantle', 'Spine2', x, 1.393);
      add(side + 'ForeArm', side + 'Arm', x, 1.093);
      add(side + 'Hand', side + 'ForeArm', x, 0.837);
      add(side + 'UpLeg', 'Hips', sign * 0.091, this.hips);
      add(side + 'Leg', side + 'UpLeg', sign * 0.091, 0.496);
      add(side + 'Foot', side + 'Leg', sign * 0.091, 0.082);
      add(side + 'Pleat', 'Hips', sign * 0.091, 0.48);
      add(side + 'Hem', 'Hips', sign * 0.091, 0.125);
    }
    this.root.updateMatrixWorld(true);
    this.skeleton = new T.Skeleton(this.joints);
    this.skeleton.calculateInverses();
  }
  measure() {
    return {
      bone: (s: string) => this.rest[s].clone(),
      head: { c: vec(0, 1.608, 0.02), rx: 0.086, rz: 0.108, top: 1.722, brow: 1.619, skull: true },
    };
  }
}

// Contact lasts a little over half a cycle. A planted sole travels backwards
// in body space at walking speed. The other foot swings past on a cubic arc.
function step(phase: number, length: number) {
  const stance = 0.568,
    t = clamp((phase - stance) / (1 - stance), 0, 1);
  // The ankle peaks soon after toe-off, then reaches for the ground.
  const lift = sin(t * PI) ** 2 * (1.0 + 0.54 * cos(PI * t));
  return {
    z: length * (stance * 0.5 - phase + smooth(t)),
    lift,
    pitch: 0.39 * smooth((phase - 0.39) / 0.21) * (1 - smooth(t * 1.53)) - 0.14 * sin(t * PI) ** 2,
  };
}

export class Movement {
  weights = neutral();
  phase: number;
  time: number;
  gesture = 0;
  headYaw = 0;
  headPitch = 0;
  mouth = 0;
  brow = 0;
  readonly fingers = [0.15, 0.15];
  private steer = 0;
  private readonly voice: number;
  private readonly carriage: number;
  private lastYaw?: number;
  yawRate = 0;
  private heights = [0, 0];
  private stride = 0;
  private hipsInv = new T.Quaternion();
  private footInv = new T.Quaternion();
  constructor(
    private rig: Rig,
    seed: number,
    private reach: 'none' | 'up' | 'down' | 'lamp',
    private balanced: boolean,
    private ankleLength: boolean,
  ) {
    this.voice = (seed * 17.41) % 1;
    this.carriage = (seed * 7.7) % 1;
    this.phase = seed;
    this.time = seed * 23;
  }
  tick(
    dt: number,
    want: Pose,
    speed: number,
    scale: number,
    pos: T.Vector3,
    yaw: number,
    look: number,
    eye: T.Vector3 | null,
    ground?: (x: number, z: number) => number,
  ) {
    const rig = this.rig,
      b = rig.bones,
      w = this.weights;
    const turn = Math.atan2(sin(yaw - (this.lastYaw ?? yaw)), cos(yaw - (this.lastYaw ?? yaw)));
    this.lastYaw = yaw;
    this.steer = mix(this.steer, clamp(turn / Math.max(0.001, dt), -1.8, 1.8), 1 - exp(-dt * 7));
    this.yawRate = mix(this.yawRate, Math.abs(turn) / Math.max(dt, 0.001), 1 - exp(-dt * 10));
    if (want.talk + want.bless > 0.5 && w.talk + w.bless < 0.05) this.gesture = 0;
    this.time += dt;
    this.gesture += dt;
    for (const k of Object.keys(w) as ClipName[])
      w[k] = mix(w[k], want[k], 1 - exp(-dt * (k === 'kneel' ? 5 : k === 'walk' ? 10 : 7)));
    const t = this.time,
      kneel = w.kneel,
      walk = w.walk + w.walkFormal;
    const pace = speed / scale;
    const load = this.balanced ? 0.49 : 1;
    const style = this.carriage;
    const travel = clamp(pace * (0.95 + 0.15 * style), 0, 1.12);
    this.stride = mix(this.stride, travel, 1 - exp(-10 * dt));
    const freq = Math.max(pace / Math.max(0.78, this.stride), clamp(this.yawRate * 0.52, 0, 1));
    this.phase = (this.phase + dt * freq) % 1;
    const sample = gait(this.phase);
    const gaitWeight = walk * (0.29 + 0.71 * smooth(this.stride / 0.92));
    const breath = sin((1.68 + 0.36 * style) * t) + 0.24 * sin(3.17 * t);
    const g = this.gesture,
      talk = w.talk,
      bless = w.bless,
      speech = talk + bless;
    const line = phrase(g, this.voice);
    // One speaker gathers the hand in to the chest, another opens
    // the palm to the street. A third gives a smaller, questioning shrug.
    const inwardGesture = this.carriage < 0.34;
    const restrained = this.carriage > 0.66;
    const amplitude = restrained ? 0.66 : 1;
    const emphasis = speech * line.open;
    const lead = this.reach === 'none' && this.voice > 0.52 ? -1 : 1;
    const rest = 1 - walk - kneel;
    const settle = 0.68 * sin(0.71 * t) + 0.32 * sin(1.04 * t - 0.73);
    const shift = rest * (0.019 * settle + 0.009 * (style - 0.5)) + 0.012 * lead * emphasis;
    const sway = gaitWeight * sample('sway') + shift;
    this.brow = speech * (line.draw + 0.58 * line.lift - 0.64 * line.nod) + 0.14 * settle;
    this.mouth = speech * line.words * clamp(0.52 + 0.33 * sin(17 * g) + 0.23 * sin(26 * g) + 0.17 * sin(9 * g), 0, 1);
    const glance = eye ? Math.atan2(eye.x - pos.x, eye.z - pos.z) - yaw : look;
    const angle = Math.atan2(sin(glance), cos(glance));
    const watch = eye && Math.abs(angle) < 1.67;
    const aim = watch ? angle : look + 0.17 * this.steer + 0.085 * settle + 0.066 * sin(0.84 * t + 1.3);
    const pitch = watch ? Math.atan2(pos.y + 1.59 * scale - eye!.y, hypot(eye!.x - pos.x, eye!.z - pos.z)) : 0;
    this.headYaw = mix(this.headYaw, clamp(aim, -0.88, 0.88), 1 - exp(-dt * 6));
    this.headPitch = mix(this.headPitch, clamp(pitch, -0.34, 0.38), 1 - exp(-dt * 5));
    const feet = sides.map((s, i) => {
      const stepAt = step((this.phase + i * 0.5) % 1, this.stride);
      const z = stepAt.z + s * (1 - walk) * (0.031 + 0.041 * style) + walk * stepAt.lift * 0.036 * this.steer * s;
      const x = (0.111 - 0.031 * walk + 0.014 * walk * stepAt.lift) * s;
      let height = 0;
      if (ground) {
        const fx = pos.x + (x * cos(yaw) + z * sin(yaw)) * scale;
        const fz = pos.z + (z * cos(yaw) - x * sin(yaw)) * scale;
        height = clamp((ground(fx, fz) - pos.y) / scale, -0.125, 0.135);
      }
      this.heights[i] = mix(this.heights[i], height, 1 - exp(-dt * 19));
      const roll = stepAt.pitch * walk;
      return {
        x,
        z,
        lift: stepAt.lift,
        y: 0.082 + this.heights[i] + walk * stepAt.lift * 0.074 + Math.max(0, sin(roll) * 0.165),
        roll,
      };
    });
    let pelvis = 0.903 + 0.0016 * breath + gaitWeight * (sample('rise') * 0.76 - 0.006) - 0.009 * emphasis;
    // Measure the hip joints in the turned pelvis before solving the legs.
    const twist = sample('hipYaw') * gaitWeight + 0.038 * rest * settle - 0.052 * emphasis * lead;
    const roll = sample('hipRoll') * 0.46 * gaitWeight - 0.84 * shift;
    const offsets = feet.map(({ x, z }, i) => {
      const hipX = 0.091 * sides[i];
      return { x: x - sway - hipX * cos(twist) * cos(roll), y: hipX * sin(roll), z: z + hipX * sin(twist) * cos(roll) };
    });
    for (const [i, f] of feet.entries()) {
      const d = offsets[i];
      pelvis = Math.min(pelvis, f.y - d.y + Math.sqrt(Math.max(0.25, 0.834 ** 2 - d.z * d.z - d.x * d.x)));
    }
    b.Hips.position.set(sway * (1 - kneel), mix(pelvis, 0.475, kneel), -0.11 * kneel);
    b.Hips.rotation.set(0, twist, roll);
    this.hipsInv.copy(b.Hips.quaternion).invert();
    // Express the captured shoulder line in the pelvis frame. The head
    // follows the gaze, cancelling part of the stride and speech rotation.
    const intent = lead * speech * (line.out - 0.42 * line.draw);
    const chestYaw =
      gaitWeight * sample('chestYaw') * 1.27 +
      0.26 * this.headYaw +
      0.044 * this.steer -
      0.16 * intent +
      0.054 * rest * settle;
    const bank =
      load *
      (gaitWeight * (0.85 * sample('chestRoll') + 0.54 * sample('bank')) +
        0.025 * settle * rest +
        0.026 * intent -
        0.047 * this.steer);
    const lean =
      load *
        (0.016 +
          0.07 * style +
          gaitWeight * (0.045 + sample('lean')) +
          0.013 * breath +
          0.083 * emphasis -
          0.032 * speech * line.draw) +
      0.185 * kneel;
    b.Spine2.rotation.set(lean, chestYaw - twist, bank - roll, 'YXZ');
    b.Neck.rotation.set(-0.28 * lean + 0.024 * speech * line.nod, 0.27 * (this.headYaw - chestYaw), -0.3 * bank);
    b.Head.rotation.set(
      load * (0.042 + this.headPitch + 0.132 * speech * line.nod + 0.026 * sin(t * 1.48) + 0.016 * breath) -
        0.59 * lean +
        0.28 * kneel,
      0.69 * (this.headYaw - chestYaw) + 0.044 * sin(t * 1.53) + 0.081 * intent,
      load * (0.033 * settle - 0.076 * intent) - 0.52 * bank,
    );
    for (const s of sides) {
      const side = sideName(s),
        i = s < 0 ? 0 : 1,
        f = feet[i];
      const up = b[side + 'UpLeg'],
        shin = b[side + 'Leg'],
        shoe = b[side + 'Foot'];
      const d = offsets[i],
        z = d.z;
      const y = hypot(pelvis + d.y - f.y, d.x);
      const lean = mix(Math.atan2(d.x, pelvis + d.y - f.y), s * 0.035, kneel);
      const len = clamp(hypot(y, z), 0.24, 0.8359);
      // Two-link solve in the plane of progression. Knee always bends forward.
      const hip = -Math.atan2(z, y) - Math.acos(clamp((len * len + 0.422 ** 2 - 0.414 ** 2) / (2 * len * 0.422), -1, 1));
      const knee = PI - Math.acos(clamp((0.422 ** 2 + 0.414 ** 2 - len * len) / (2 * 0.422 * 0.414), -1, 1));
      const bend = mix(hip, -0.48, kneel);
      const fold = mix(knee, 2.23, kneel);
      up.rotation.set(bend, 0, lean, 'ZXY');
      shin.rotation.x = fold;
      this.footInv.copy(up.quaternion).multiply(shin.quaternion).invert();
      up.quaternion.premultiply(this.hipsInv);
      shoe.rotation.set(mix(f.roll, 1.47, kneel), s * 0.074, 0);
      shoe.quaternion.premultiply(this.footInv);
      // A conservative skin envelope for the motion limits and distant LOD.
      // Leave room for both legs inside one garment. The free edge is
      // advanced by contact with the shins in the nearby simulation.
      const mid = b[side + 'Pleat'],
        end = b[side + 'Hem'];
      mid.position.z = mix(-sin(bend) * 0.236, this.ankleLength ? 0.017 : 0.113, kneel);
      mid.position.y = mix(-0.438 + 0.126 * (1 - cos(bend)), this.ankleLength ? -0.244 : -0.354, kneel);
      // In a kneel the front falls over the knees while the back
      // pools behind the feet. Keep the two edges apart.
      end.position.z = mix(z * 0.52, -0.014, kneel) - 0.055 * sin(PI * kneel);
      mid.scale.z = 1 + (this.ankleLength ? 0.66 : 0.08) * kneel;
      end.scale.z = 1 + 0.53 * kneel + 0.37 * sin(PI * kneel);
      end.scale.x = 1 + 0.18 * kneel;
      end.position.y = mix(-0.791 + walk * f.lift * 0.017, -0.397, kneel);
      const arm = b[side + 'Arm'],
        elbow = b[side + 'ForeArm'],
        hand = b[side + 'Hand'];
      const laden = s < 0 && this.reach !== 'none';
      const pitch = sample(i ? 'leftPitch' : 'rightPitch');
      const bendArm = sample(i ? 'leftBend' : 'rightBend');
      const outward = sample(i ? 'leftOut' : 'rightOut');
      const inward = sample(i ? 'leftIn' : 'rightIn');
      const carry = this.reach === 'down';
      const lamp = this.reach === 'lamp';
      const sweep = gaitWeight * (0.72 + style * 0.17);
      const stress = talk * (s === lead ? 1 : restrained ? 0.82 : 0.48 * line.answer) + (s < 0 ? bless : 0.21 * bless);
      const reach = stress * line.open * amplitude;
      const offer = stress * line.out * (inwardGesture ? 0.12 : amplitude);
      const draw = stress * line.draw;
      const open = stress * line.palm * (inwardGesture ? 0.31 : amplitude);
      const lift = stress * line.lift * (restrained ? 0.72 : 1);
      const quiet = rest * settle * s;
      // The clavicle comes forward before the hand opens. Keep the grip
      // closed when laden, but let the shoulder and elbow absorb the load.
      arm.position.y = 0.31 + 0.006 * breath + 0.012 * lift + 0.006 * quiet - (laden && carry ? 0.017 : 0);
      arm.position.z = 0.021 * lift - 0.018 * draw + 0.009 * quiet;
      let a = 0.065 + 0.075 * style - lean * 0.7 + sweep * pitch + 0.053 * quiet + 0.022 * breath;
      let spread = 0.162 + 0.038 * style + 0.012 * breath + 0.03 * quiet + s * outward * sweep * 0.52;
      let flex = 0.21 + 0.11 * style + 0.043 * quiet + 0.039 * sin(1.75 * t + s) + sweep * (0.132 + bendArm * 0.74);
      let spin = -s * 0.106;
      let wrist = 0.11 + 0.038 * quiet - 0.32 * bendArm * sweep;
      let palm = 0.08 + 0.05 * settle;
      let curl = 0.17 + 0.064 * style + 0.037 * sin(t * 1.92 + s) + sweep * (0.048 + 0.14 * bendArm);
      if (laden) {
        a =
          (carry ? 0.023 : lamp ? -0.19 : -0.085) -
          0.6 * lean +
          sweep * pitch * (carry ? 0.41 : 0.24) +
          0.035 * quiet -
          0.071 * emphasis;
        flex =
          (carry ? 0.186 : lamp ? 1.16 : 1.41) +
          sweep * bendArm * (carry ? 0.26 : 0.38) +
          0.038 * breath +
          0.068 * emphasis;
        spread = (carry ? 0.36 : 0.235) + 0.024 * quiet + s * outward * sweep * 0.35;
        wrist = carry ? 0.12 : -0.04;
        curl = 0.975;
      } else {
        a += 0.14 * draw - 0.29 * reach - 0.25 * offer - 0.21 * bless * reach;
        if (inwardGesture) a -= 0.25 * lift;
        flex += 0.52 * draw + (inwardGesture ? 1.2 : 1.05) * lift + 0.31 * reach - 0.37 * offer;
        spread += inwardGesture ? -0.06 * lift : 0.13 * lift + (restrained ? 0.35 : 0.18) * offer;
        spin += inward * sweep * 0.48 - s * ((inwardGesture ? 0.88 : 0.58) * lift - 0.27 * offer + 0.22 * draw);
        palm += 1.12 * open + 0.18 * draw;
        wrist += 0.28 * open - 0.2 * lift;
        curl += 0.22 * draw - 0.178 * open + 0.16 * lift * (inwardGesture ? 1 : 0);
        a = mix(a, -0.32, kneel);
        flex = mix(flex, 1.02, kneel);
        spin = mix(spin, -s * 0.45, kneel);
      }
      // Lift the free side of the mantle over the elbow. The cloth
      // solver then adds motion relative to this raised pattern.
      const cloth = b[side + 'Mantle'];
      cloth.position.copy(arm.position);
      cloth.rotation.set(a < 0 ? a * 1.13 : a * 0.68, 0, s * spread, 'ZXY');
      this.fingers[i] = clamp(curl, 0.015, 0.975);
      // Distribute rotation about the upper arm, keeping sleeve caps
      // beneath the shoulder cloth even when the palm turns upwards.
      arm.rotation.set(a, spin * 0.25, s * spread, 'ZXY');
      elbow.rotation.set(-Math.max(0.078, flex), spin * 0.75, 0, 'YXZ');
      hand.rotation.set(wrist, s * palm, s * (0.028 + 0.17 * open + 0.059 * quiet), 'YXZ');
    }
  }
}
