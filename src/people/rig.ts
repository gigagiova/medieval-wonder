import * as T from 'three';
import type { ClipName } from '../npc/rig';

export const clamp = T.MathUtils.clamp;
const { sin, cos, PI, exp, hypot } = Math;
const tau = 2 * PI;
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
  const lift = sin(t * PI) ** 2;
  return {
    z: length * (stance * 0.5 - phase + smooth(t)),
    lift,
    pitch: 0.28 * smooth((phase - 0.37) / 0.196) * (1 - smooth(t * 1.6)) - 0.105 * sin(t * PI) ** 2,
    sway: sin(tau * (phase + 0.05)),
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
  private lastYaw?: number;
  yawRate = 0;
  private heights = [0, 0];
  private stride = 0;
  private hem = [0, 0];
  private hemSpeed = [0, 0];
  private hipsInv = new T.Quaternion();
  private footInv = new T.Quaternion();
  constructor(
    private rig: Rig,
    seed: number,
    private reach: 'none' | 'up' | 'down' | 'lamp',
    private balanced: boolean,
  ) {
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
    this.yawRate = mix(this.yawRate, Math.abs(turn) / Math.max(dt, 0.001), 1 - exp(-dt * 10));
    if (want.talk + want.bless > 0.5 && w.talk + w.bless < 0.05) this.gesture = 0;
    this.time += dt;
    this.gesture += dt;
    for (const k of Object.keys(w) as ClipName[]) w[k] = mix(w[k], want[k], 1 - exp(-dt * (k === 'kneel' ? 5 : 10)));
    const t = this.time,
      kneel = w.kneel,
      walk = w.walk + w.walkFormal;
    const pace = speed / scale;
    this.stride = mix(this.stride, clamp(pace * 1.01, 0, 1.105), 1 - exp(-10 * dt));
    const freq = Math.max(pace / Math.max(0.75, this.stride), clamp(this.yawRate * 0.48, 0, 1));
    this.phase = (this.phase + dt * freq) % 1;
    const phi = tau * this.phase,
      breath = sin(2.37 * t) + 0.25 * sin(3.54 * t);
    const load = this.balanced ? 0.48 : 1;
    const sway = -walk * 0.027 * cos(phi - 1.87) + (1 - walk) * 0.012 * sin(t * 0.98);
    const g = this.gesture,
      talk = w.talk,
      bless = w.bless;
    const pulse = sin(g * 4.5 - 0.6);
    const speech = talk + bless;
    this.mouth = speech * clamp(0.5 + 0.28 * sin(g * 17) + 0.25 * sin(g * 26), 0, 1);
    const glance = eye ? Math.atan2(eye.x - pos.x, eye.z - pos.z) - yaw : look;
    const angle = Math.atan2(sin(glance), cos(glance));
    const watch = eye && Math.abs(angle) < 1.67;
    const aim = watch ? angle : look;
    const pitch = watch ? Math.atan2(pos.y + 1.59 * scale - eye!.y, hypot(eye!.x - pos.x, eye!.z - pos.z)) : 0;
    this.headYaw = mix(this.headYaw, clamp(aim, -0.88, 0.88), 1 - exp(-dt * 6));
    this.headPitch = mix(this.headPitch, clamp(pitch, -0.34, 0.38), 1 - exp(-dt * 5));
    const feet = sides.map((s, i) => {
      const stepAt = step((this.phase + i * 0.5) % 1, this.stride);
      const z = stepAt.z + s * (1 - walk) * 0.042;
      const x = (0.107 - 0.027 * walk) * s;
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
        y: 0.082 + this.heights[i] + walk * stepAt.lift * 0.084 + Math.max(0, sin(roll) * 0.165),
        roll,
      };
    });
    let pelvis = 0.91 + 0.002 * breath - 0.003 * (1 - walk) + 0.009 * walk * (cos(2 * phi - 3.9) - 1);
    // Solve ankle targets in the untwisted frame. Rotate the hip offsets
    // first so sway and pelvic yaw do not drag the planted shoe sideways.
    const twist = walk * 0.082 * cos(phi - 0.35);
    const roll = -sway * 0.6;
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
    b.Spine2.rotation.set(
      0.03 + walk * 0.047 + kneel * 0.185 + breath * 0.007 + speech * 0.025 * pulse,
      -twist * 1.94 + 0.17 * this.headYaw + sin(t * 1.3) * 0.024,
      sway * 1.28,
    );
    b.Neck.rotation.y = this.headYaw * 0.2;
    b.Head.rotation.set(
      load * (0.018 + this.headPitch + speech * 0.074 * sin(g * 5.7) + 0.027 * sin(t * 1.7)) + kneel * 0.18 - walk * 0.046,
      0.65 * this.headYaw + twist * 0.74 + 0.044 * sin(t * 1.53),
      load * (0.025 * sin(t) + speech * 0.04 * pulse) - sway * 0.59,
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
      const fold = mix(knee, 2.32, kneel);
      up.rotation.set(bend, 0, lean, 'ZXY');
      shin.rotation.x = fold;
      this.footInv.copy(up.quaternion).multiply(shin.quaternion).invert();
      up.quaternion.premultiply(this.hipsInv);
      shoe.rotation.set(mix(f.roll, 1.47, kneel), s * 0.074, 0);
      shoe.quaternion.premultiply(this.footInv);
      // Independent skirt rails follow the knee and ankle with a little hem lag.
      const mid = b[side + 'Pleat'],
        end = b[side + 'Hem'];
      mid.position.z = -sin(bend) * 0.406;
      mid.position.y = mix(-0.438, -0.31, kneel);
      // Exact critically damped response to the current ankle target.
      // A bounded lag keeps the cloth moving through heel strike and stopping.
      const target = z * 0.78 - 0.019 * walk;
      const rate = 24,
        decay = exp(-rate * dt),
        delta = this.hem[i] - target;
      const v = this.hemSpeed[i] + rate * delta;
      this.hem[i] = target + clamp((delta + v * dt) * decay, -0.056, 0.056);
      this.hemSpeed[i] = (this.hemSpeed[i] - rate * v * dt) * decay;
      end.position.z = mix(this.hem[i], -0.235, kneel);
      end.position.x = s * 0.091 + walk * 0.012 * sin(phi - 1.83) + 0.007 * sin(t * 2.3 + s);
      end.rotation.set(0.033 * walk * sin(phi + PI * i), 0.045 * walk * sin(phi - 0.72), 0);
      end.position.y = mix(-0.793 + walk * f.lift * 0.042, -0.447, kneel);
      const arm = b[side + 'Arm'],
        elbow = b[side + 'ForeArm'],
        hand = b[side + 'Hand'];
      const laden = s < 0 && this.reach !== 'none';
      const speaker = s > 0 ? talk : bless + 0.21 * talk * (1 - pulse);
      const swing = -s * walk * cos(phi - 0.22);
      let a = 0.1 + swing * 0.34,
        spread = 0.153 + breath * 0.008 + speaker * 0.18;
      let flex = 0.21 + 0.074 * walk + 0.021 * sin(t * 2 + s) + speaker * (0.83 + 0.31 * pulse);
      let spin = -s * (0.097 + speaker * 0.36),
        wrist = 0.055;
      if (laden) {
        const down = this.reach === 'down',
          lamp = this.reach === 'lamp';
        a = down ? 0.032 : lamp ? -0.21 : -0.08;
        spread = down ? 0.326 : 0.226;
        flex = down ? 0.15 : lamp ? 1.16 : 1.41;
        spin = -s * 0.075;
        wrist = down ? 0.12 : 0;
      } else {
        a -= 0.23 * speaker;
        if (s < 0) a -= 0.39 * bless;
        a = mix(a, -0.32, kneel);
        flex = mix(flex, 1.02, kneel);
        spin = mix(spin, -s * 0.45, kneel);
      }
      arm.rotation.set(a, spin, s * spread, 'ZYX');
      elbow.rotation.x = -flex;
      hand.rotation.set(wrist, s * (0.13 + speaker * 0.5), s * (0.025 + speaker * 0.12));
    }
  }
}
