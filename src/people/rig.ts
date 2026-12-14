import * as T from 'three';
import { Footprints } from './footprints';
import { Follow, gait, performanceAt, phrase } from './performance';
import type { Look } from '../npc';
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
  readonly hipOffset: number;
  constructor(
    readonly female: boolean,
    readonly width: number,
    readonly youth = false,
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
    this.shoulder = (female ? 0.158 : 0.182) * width;
    // Keep the joint centres, the hanging pleats and the foot solver in
    // the same frame. Foot placement on the street remains independent.
    this.hipOffset = female && !youth ? 0.098 : 0.091;
    add('Hips', '', 0, this.hips);
    add('Spine2', 'Hips', 0, 1.083);
    add('Neck', 'Spine2', 0, 1.439, 0.005);
    // The occipital pivot sits behind the jaw, below the ears.
    add('Head', 'Neck', 0, female ? 1.541 : 1.567, female ? 0.005 : 0.01);
    for (const sign of sides) {
      const side = sideName(sign),
        x = sign * this.shoulder;
      add(side + 'Arm', 'Spine2', x, 1.393);
      add(side + 'Mantle', 'Spine2', x, 1.393);
      add(side + 'ForeArm', side + 'Arm', x, 1.093);
      add(side + 'Hand', side + 'ForeArm', x, 0.837);
      add(side + 'UpLeg', 'Hips', sign * this.hipOffset, this.hips);
      add(side + 'Leg', side + 'UpLeg', sign * this.hipOffset, 0.496);
      add(side + 'Foot', side + 'Leg', sign * this.hipOffset, 0.082);
      add(side + 'Pleat', 'Hips', sign * this.hipOffset, 0.48);
      add(side + 'Hem', 'Hips', sign * this.hipOffset, 0.125);
    }
    this.root.updateMatrixWorld(true);
    this.skeleton = new T.Skeleton(this.joints);
    this.skeleton.calculateInverses();
  }
  // Centre of the eyes above the jaw pivot in the two portrait families.
  // Share a stable gaze target so a nod never makes both actors nod in turn.
  eyeLevel(kneel = 0) {
    return this.rest.Head.y + (this.female ? 0.054 : 0.048) + (this.youth ? 0.007 : 0) - 0.443 * kneel;
  }
  measure() {
    const lift = this.rest.Head.y - 0.026 - 1.533;
    return {
      bone: (s: string) => this.rest[s].clone(),
      head: {
        c: vec(0, 1.608 + lift, this.rest.Head.z + 0.011),
        rx: 0.086,
        rz: 0.108,
        top: 1.722 + lift,
        brow: 1.619 + lift,
        skull: true,
      },
    };
  }
}

// Ground contact is measured at the flat sole. Roll the ankle around the
// heel and toe separately, so the planted footprint stays in world space.
function step(phase: number, length: number) {
  const stance = 0.525,
    t = clamp((phase - stance) / (1 - stance), 0, 1);
  const lift = sin(t * PI) ** 2;
  const push = smooth((phase - 0.343) / 0.217) * (1 - smooth(t * 1.56));
  // Heel contact spans the wrap from the end of swing into stance.
  const land = smooth((t - 0.48) / 0.44) + 1 - smooth(phase / 0.045);
  // Keep touchdown closer to the hips than toe-off. A symmetric reach
  // straightens the knee before landing, pulling the pelvis down.
  return {
    z: length * (0.223 - phase + smooth(t)),
    lift,
    pitch: 0.5 * push - 0.3 * land,
  };
}

export class Movement {
  // Optional acting direction. Applied before the rig's joint filters,
  // hand articulation, sleeve deformation and shoulder-cloth simulation.
  direction?: {
    open: number;
    reach: number;
    lift: number;
    bow: number;
    hand: number;
    grip: number;
    tension?: number;
    parchment?: boolean;
  };
  weights = neutral();
  phase: number;
  time: number;
  gesture = 0;
  headYaw = 0;
  headPitch = 0;
  voiceMouth?: number;
  mouth = 0;
  brow = 0;
  round = 0;
  response = 0;
  // The eyes register a question before the mouth commits to an answer.
  question = 0;
  feeling = 0;
  concern = 0;
  private attention = 0;
  private fixation: number;
  private glanceX = 0;
  private glanceY = 0;
  gazeX = 0;
  gazeY = 0;
  readonly fingers = [0.15, 0.15];
  private steer = 0;
  private footprints = new Footprints();
  private follow = new Follow();
  private speechIndex = 0;
  private speaking = false;
  startLine() {
    this.gesture = 0;
    this.speaking = false;
  }
  private lastPace = 0;
  private brake = 0;
  private readonly voice: number;
  private readonly carriage: number;
  private lastYaw?: number;
  yawRate = 0;
  private heights = [0, 0];
  private stride = 0;
  private skull = new T.Quaternion();
  private gazeRotation = new T.Euler();
  private hipsInv = new T.Quaternion();
  private footInv = new T.Quaternion();
  constructor(
    private rig: Rig,
    seed: number,
    private reach: 'none' | 'up' | 'down' | 'lamp',
    private balanced: boolean,
    private ankleLength: boolean,
    manner?: Look['manner'],
  ) {
    // Phrasing and gesture amplitude vary even between people who share a manner.
    const performance =
      manner &&
      {
        bright: [0.76, 0.44],
        warm: [0.33, 0.16],
        dry: [0.62, 0.74],
        measured: [0.14, 0.86],
      }[manner];
    this.voice = performance ? performance[0] + 0.1 * seed : (seed * 17.41) % 1;
    this.carriage = performance ? performance[1] + 0.12 * seed : (seed * 7.7) % 1;
    this.speechIndex = Math.floor(seed * 3);
    this.phase = seed;
    this.time = seed * 23;
    this.fixation = 0.26 + 1.24 * this.carriage;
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
    const speaking = want.talk + want.bless > 0.27;
    if (speaking && !this.speaking) {
      this.gesture = 0;
      this.speechIndex = (this.speechIndex + 1) % 3;
    }
    this.speaking = speaking;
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
    // Lengthen brisk steps before increasing cadence on a guided walk.
    const travel = clamp(Math.min(pace * (0.95 + 0.15 * style), 0.66 + 0.42 * pace), 0, 1.3);
    this.stride = mix(this.stride, travel, 1 - exp(-10 * dt));
    // Take the remaining step on a stop. A stopped clock can strand
    // the recovering shoe above the ground or twist both soles together.
    const recovery = this.footprints.begin(pos, scale, turn, dt * 0.93, pace, dt, !!ground);
    const freq = Math.max(
      pace / Math.max(0.78, this.stride),
      clamp(this.yawRate * 0.64, 0, 1.48),
      recovery > 0 ? 0.93 : 0,
    );
    const push = clamp((pace - this.lastPace) / Math.max(dt, 0.001), -5, 5);
    this.lastPace = pace;
    this.brake = mix(this.brake, -push * 0.024, 1 - exp(-7 * dt));
    this.phase = (this.phase + dt * freq) % 1;
    const sample = gait(this.phase);
    const gaitWeight = walk * (0.29 + 0.71 * smooth(this.stride / 0.92));
    const breath = sin((1.68 + 0.36 * style) * t) + 0.24 * sin(3.17 * t);
    const g = this.gesture,
      talk = w.talk,
      bless = w.bless,
      speech = talk + bless;
    const line = phrase(g, this.voice);
    const take = performanceAt(t, g, this.speechIndex, this.voice);
    const acting = take.weight * talk;
    const listen = (1 - walk) * (1 - kneel) * (1 - acting);
    const observe = (k: number) => take.listen(k) * listen * (k < 5 ? 0.48 : 0.84);
    const perform = (k: number) => take.speak(k) * acting;
    const move = (k: number) => observe(k) + perform(k);
    // One speaker gathers the hand in to the chest, another opens
    // the palm to the street. A third gives a smaller, questioning shrug.
    const inwardGesture = this.carriage < 0.34;
    const restrained = this.carriage > 0.66;
    const amplitude = restrained ? 0.66 : 1;
    const emphasis = speech * line.open;
    const lead = this.reach === 'none' && this.voice > 0.52 ? -1 : 1;
    const rest = (1 - walk) * (1 - kneel);
    const settle = 0.68 * sin(0.71 * t) + 0.32 * sin(1.04 * t - 0.73);
    const shift = rest * (0.024 * settle + 0.022 * (style - 0.5)) + 0.01 * lead * emphasis - 0.085 * move(3);
    const sway = gaitWeight * sample('sway') + shift;
    const glance = eye ? Math.atan2(eye.x - pos.x, eye.z - pos.z) - yaw : look;
    const angle = Math.atan2(sin(glance), cos(glance));
    const watch = eye && Math.abs(angle) < 1.67 ? eye : null;
    const aim = watch ? angle : look + 0.17 * this.steer + 0.085 * settle + 0.066 * sin(0.84 * t + 1.3);
    const pitch = watch
      ? Math.atan2(pos.y + rig.eyeLevel(kneel) * scale - watch.y, hypot(watch.x - pos.x, watch.z - pos.z))
      : 0;
    // Acknowledgement on meeting someone's eye. A new line draws the
    // brows up first, then the cheeks engage as the speaker settles.
    this.attention = mix(this.attention, watch ? 1 : 0, 1 - exp(-dt * (2.5 + 3.8 * this.voice)));
    const notice = watch ? 4 * this.attention * (1 - this.attention) : 0;
    const tension = this.direction?.tension ?? 0;
    this.brow = this.follow.get(
      20,
      speech * (0.68 * line.draw + 0.38 * line.lift - 0.57 * line.nod) +
        listen * (0.53 * notice - 1.3 * take.listen(5)) +
        0.11 * settle +
        0.23 * tension,
      29,
      dt,
    );
    this.response = this.follow.get(
      21,
      talk * (0.66 * line.out + 0.33 * line.answer - 0.24 * line.draw) +
        listen * (0.48 * this.attention + 0.38 * notice + 1.15 * take.listen(7)) -
        0.91 * tension,
      13,
      dt,
    );
    if (rig.female) {
      // A brief thought during a pause, then a sustained look while
      // listening. Keep the cheek motion behind the brow on a reply.
      const consider = smooth(0.5 + 0.5 * sin(1.48 * t + 1.2 * sin(0.91 * t)));
      this.question = this.follow.get(
        11,
        speech * (line.draw - 0.62 * line.answer) +
          (1 - speech) * (notice + 0.68 * (consider - 0.37) - 0.12 * settle),
        19,
        dt,
      );
      this.feeling = this.follow.get(
        19,
        speech * (1.12 * line.out - 0.35 * line.draw + 0.46 * line.answer) +
          (1 - speech) * (0.58 * this.attention + 0.45 * settle - 0.24 * consider),
        12,
        dt,
      );
      this.concern = mix(this.concern, tension, 1 - exp(-dt * 7));
    }
    // Vowel shapes have a separate rhythm. The lips anticipate the
    // opening of the jaw and come together between bursts of speech.
    const syllable = g * (17 + this.voice * 5) + 0.67 * sin(8 * g + this.speechIndex);
    const words = this.voiceMouth ?? (speech * line.words);
    const opening = words * smooth(0.53 + 0.42 * sin(syllable) + 0.21 * sin(1.6 * syllable));
    this.mouth = this.follow.get(3, this.voiceMouth ?? opening, 46, dt);
    this.round = words * smooth(0.34 + 0.65 * sin(0.61 * syllable + 0.87));
    // Held fixations separated by short saccades (Lee et al., Eyes Alive,
    // SIGGRAPH 2002). Smaller shifts between eyes and mouth in conversation.
    this.fixation -= dt;
    if (this.fixation <= 0) {
      this.fixation = 0.43 + 0.24 * this.voice + 0.49 * (1 + sin(t * 5.37));
      this.glanceX = sin(t * 7.81);
      this.glanceY = cos(t * 3.19);
    }
    this.headYaw = mix(this.headYaw, clamp(aim, -0.88, 0.88), 1 - exp(-dt * 6));
    this.headPitch = mix(this.headPitch, clamp(pitch, -0.34, 0.38), 1 - exp(-dt * 5));
    const feet = sides.map((s, i) => {
      const cycle = (this.phase + i * 0.5) % 1;
      const stepAt = step(cycle, this.stride);
      const forward =
        stepAt.z + s * (1 - walk) * (0.031 + 0.041 * style) + walk * stepAt.lift * 0.036 * this.steer * s;
      const lateral = (0.111 - 0.031 * walk + 0.021 * walk * stepAt.lift) * s;
      const { x, z, angle } = this.footprints.target(i, lateral, forward, cycle, pos, yaw, scale);
      let height = 0;
      if (ground) {
        const fx = pos.x + (x * cos(yaw) + z * sin(yaw)) * scale;
        const fz = pos.z + (z * cos(yaw) - x * sin(yaw)) * scale;
        height = clamp((ground(fx, fz) - pos.y) / scale, -0.125, 0.135);
      }
      this.heights[i] = mix(this.heights[i], height, 1 - exp(-dt * 19));
      const effort = Math.max(walk, 0.45 * smooth(recovery * 2));
      const roll = stepAt.pitch * effort;
      // Pivot distances from the ankle in shoe.ts, in metres.
      const pivot = roll > 0 ? 0.18 : -0.06;
      const arc = 1 - cos(roll), tilt = sin(roll);
      return {
        x,
        z: z + 0.082 * tilt + pivot * arc,
        angle,
        lift: stepAt.lift,
        y: 0.082 + this.heights[i] + effort * stepAt.lift * 0.062 + pivot * tilt - 0.082 * arc,
        roll,
      };
    });
    let pelvis = 0.903 + 0.0016 * breath + gaitWeight * (sample('rise') * 0.76 - 0.012) - 0.009 * emphasis;
    // Measure the hip joints in the turned pelvis before solving the legs.
    const twist = sample('hipYaw') * gaitWeight + 0.054 * rest * settle - 0.052 * emphasis * lead + 0.38 * move(4);
    const roll = sample('hipRoll') * 0.46 * gaitWeight - 0.84 * shift;
    const offsets = feet.map(({ x, z }, i) => {
      const hipX = rig.hipOffset * sides[i];
      return {
        x: x - sway - hipX * cos(twist) * cos(roll),
        y: hipX * sin(roll),
        z: z + hipX * sin(twist) * cos(roll),
      };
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
    const aimChest =
      gaitWeight * sample('chestYaw') * 1.55 +
      0.26 * this.headYaw +
      0.044 * this.steer -
      0.16 * intent +
      0.062 * rest * settle +
      0.73 * move(0);
    const chestYaw = this.follow.get(0, aimChest, 36, dt);
    const aimBank =
      load *
      (gaitWeight * (0.85 * sample('chestRoll') + 0.54 * sample('bank')) +
        0.025 * settle * rest +
        0.026 * intent -
        0.054 * this.steer +
        0.57 * move(1) +
        0.28 * move(3));
    const bank = this.follow.get(1, aimBank, 33, dt);
    const forwardLean =
      load *
        (0.016 +
          0.07 * style +
          gaitWeight * (0.045 + sample('lean')) +
          0.013 * breath +
          0.095 * emphasis +
          move(2) +
          this.brake -
          0.032 * speech * line.draw) +
      0.185 * kneel +
      (this.direction?.bow ?? 0);
    const lean = this.follow.get(2, forwardLean, 29, dt);
    b.Spine2.position.z = 0.058 * lean;
    b.Spine2.rotation.set(lean, chestYaw - twist, bank - roll, 'YXZ');
    // The skull leads a turn. Lower cervical joints take up a share of
    // all three rotations over the following frames, keeping gaze steady.
    const nod =
      load *
      ((0.052 + 0.052 * this.voice) * speech * line.nod -
        0.036 * notice * listen +
        (0.65 - 0.15 * this.attention) * move(5));
    const tilt = load * (0.035 * settle - 0.054 * intent + 0.72 * move(7)) - 0.82 * bank;
    const swivel = this.headYaw - chestYaw + 0.07 * intent + 0.54 * move(6);
    // Limit the combined performance first. Otherwise a bow can keep
    // pushing the base forward after the chin has reached its limit.
    const turnHead = 0.73 * Math.tanh(swivel / 0.73);
    const rollHead = 0.19 * Math.tanh(tilt / 0.19);
    const requested = load * (0.049 + this.headPitch + 0.019 * breath) + nod - 0.87 * lean + 0.28 * kneel;
    const limit = (requested < 0 ? 0.25 : 0.21) - 0.065 * Math.abs(turnHead);
    const nodHead = limit * Math.tanh(requested / limit);
    b.Spine2.rotation.x += 0.48 * Math.max(0, requested - nodHead);

    // Keep the root of the neck over the chest. Share axial twist, but
    // let the skull do most of the nodding and side bending. Resolve the
    // remaining rotation in the moving neck frame, even on diagonal looks.
    b.Neck.rotation.set(
      this.follow.get(22, 0.22 * nodHead, 23, dt),
      this.follow.get(23, 0.48 * turnHead, 25, dt),
      0.21 * rollHead,
      'YXZ',
    );
    this.gazeRotation.set(nodHead, turnHead, rollHead, 'YXZ');
    b.Head.quaternion.copy(b.Neck.quaternion).invert().multiply(this.skull.setFromEuler(this.gazeRotation));
    // The painted iris travels on a shell of about 11 mm radius.
    const dx = aim - (chestYaw + turnHead);
    const dy = b.Spine2.rotation.x + nodHead - pitch;
    const focus = this.attention;
    this.gazeX = mix(this.gazeX, clamp(11 * dx + (1.4 - focus) * this.glanceX, -4, 4), 1 - exp(-dt * 32));
    this.gazeY = mix(this.gazeY, clamp(7.5 * dy + 0.43 * this.glanceY - 0.28, -1.7, 1.55), 1 - exp(-dt * 29));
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
      const hip =
        -Math.atan2(z, y) - Math.acos(clamp((len * len + 0.422 ** 2 - 0.414 ** 2) / (2 * len * 0.422), -1, 1));
      const knee = PI - Math.acos(clamp((0.422 ** 2 + 0.414 ** 2 - len * len) / (2 * 0.422 * 0.414), -1, 1));
      const bend = mix(hip, -0.48, kneel);
      const footPitch = mix(f.roll, 1.47, kneel);
      let fold = mix(knee, 2.23, kneel);
      // During a genuflection the ankle rises as the toes turn under.
      // Constrain the shin angle using the two forward bearing points of
      // the curved sole. Keep the knee and the ankle joint length intact.
      if (kneel > 0.0001) {
        const support = this.heights[i] + Math.max(
          0.082 * cos(footPitch) + 0.165 * sin(footPitch),
          0.073 * cos(footPitch) + 0.206 * sin(footPitch),
        );
        const drop = (b.Hips.position.y + d.y - support) / cos(lean) - 0.422 * cos(bend);
        fold = Math.max(fold, Math.acos(clamp(drop / 0.414, -1, 1)) - bend);
      }
      up.rotation.set(bend, 0, lean, 'ZXY');
      shin.rotation.x = fold;
      this.footInv.copy(up.quaternion).multiply(shin.quaternion).invert();
      up.quaternion.premultiply(this.hipsInv);
      shoe.rotation.set(footPitch, s * 0.074 + f.angle * (1 - kneel), 0);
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
      const stress = s < 0 ? bless : 0.21 * bless;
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
      let flex =
        0.21 + 0.11 * style + 0.043 * quiet + 0.039 * sin(1.75 * t + s) + sweep * (0.132 + bendArm * 0.74);
      let spin = -s * 0.106;
      let wrist = 0.11 + 0.038 * quiet - 0.32 * bendArm * sweep;
      let palm = 0.08 + 0.05 * settle;
      let curl = 0.17 + 0.064 * style + 0.037 * sin(t * 1.92 + s) + sweep * (0.048 + 0.14 * bendArm);
      if (laden) {
        a =
          (carry ? 0.023 : lamp ? -0.39 : -0.085) -
          0.6 * lean +
          sweep * pitch * (carry ? 0.41 : 0.24) +
          0.035 * quiet -
          0.071 * emphasis;
        flex =
          (carry ? 0.186 : lamp ? 0.265 : 1.41) +
          sweep * bendArm * (carry ? 0.26 : 0.38) +
          0.038 * breath +
          0.068 * emphasis;
        spread = (carry ? 0.36 : 0.235) + 0.024 * quiet + s * outward * sweep * 0.35;
        // A hanging bail runs across a horizontal fist. Reach with the
        // shoulder and keep the forearm low enough for the wrist to follow.
        wrist = carry ? -0.07 : lamp ? 0.38 : -0.27;
        curl = 1;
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
      // Fit the recorded upper arm, elbow and bend plane. Preserve wrist
      // clearance over the cowl and restrain a loaded hand independently.
      const channel = i ? 12 : 8;
      const sideMotion = take.speak(channel + 1);
      const cue = this.direction;
      const directed = cue && !laden && (cue.hand === 0 || cue.hand === s);
      const grasp = directed ? cue.grip : 0;
      const action = acting * (laden ? 0.09 : mix(s === lead ? 1 : 0.73 + 0.18 * line.answer, 0.15, grasp));
      arm.position.y += 0.013 * move(1) * s + 0.012 * action * sideMotion;
      arm.position.z += 0.014 * action;
      if (!laden) {
        const idle = listen * (0.65 + 0.22 * style);
        const folded = idle * smooth((s * settle + 0.62) * 0.86);
        a += idle * (take.listen(channel) - 0.2) * 0.59 - 0.088 * folded;
        flex += idle * (take.listen(channel + 2) - 0.34) * 0.68 + 0.58 * folded;
        spin -= s * 0.62 * folded;
        spread += 0.028 * idle - 0.065 * folded;
        const extra = this.speechIndex === 1 ? 0.37 : 0;
        const bend = clamp(take.speak(channel + 2) + extra, 0.14, 1.97);
        const reachForward = 0.145 + 0.14 * smooth((bend - 0.65) / 0.83);
        a = mix(a, take.speak(channel) * 0.744 - reachForward + (s === lead ? -0.042 : 0.035), action);
        spread = mix(spread, 0.186 + 0.41 * sideMotion + (s === lead ? 0.03 : 0), action);
        flex = mix(flex, bend, action);
        spin = mix(spin, -s * clamp(0.16 + 0.56 * take.speak(channel + 3), -0.29, 0.52), action);
        palm += action * (0.34 + 0.73 * line.palm - 0.46 * sideMotion);
        wrist += action * (0.18 * line.palm - 0.23 * line.draw - 0.08);
        curl += action * (0.115 * line.draw - 0.17 * line.palm) - 0.035 * folded;
      } else {
        a += perform(channel) * 0.13;
        flex += 0.08 * perform(channel + 2);
      }
      const paper = directed && cue.parchment;
      if (paper) {
        // Keep the metacarpals in line with the forearm. Raise the
        // page at the elbow, then extend from the shoulder to offer it.
        const { lift, reach } = cue;
        a = -0.19 - 0.21 * lift - 0.36 * reach + 0.018 * quiet;
        spread = 0.15 - 0.04 * lift;
        spin = -0.04 - 0.19 * lift + 0.09 * reach;
        flex = 1.12 + 0.48 * lift - 0.44 * reach + 0.019 * quiet;
        wrist = -0.075 + 0.205 * lift;
        palm = -0.36 + 0.4 * lift;
      } else if (directed) {
        a -= 0.53 * cue.reach + 0.24 * cue.lift;
        spread += 0.45 * cue.open;
        flex = mix(flex, 1.56, cue.lift);
        spin = mix(spin, -0.26 * s, cue.lift);
        palm += 0.72 * cue.open;
      }
      // Give the weighted arm time to settle between dialogue cues.
      const armDt = paper ? dt * 0.43 : dt;
      const base = 4 + 8 * i;
      a = this.follow.get(base, a, 38, armDt);
      spread = this.follow.get(base + 1, spread, 36, armDt);
      flex = this.follow.get(base + 2, flex, 30, armDt);
      spin = this.follow.get(base + 3, spin, 31, armDt);
      palm = this.follow.get(base + 4, palm, 26, armDt);
      wrist = this.follow.get(base + 5, wrist, 23, armDt);
      curl = this.follow.get(base + 6, curl, 22, dt);
      // Let the shoulder translate with the clavicle but only turn a
      // fraction as far as the humerus. The hanging edge follows the arm.
      const cloth = b[side + 'Mantle'];
      cloth.position.copy(arm.position);
      cloth.rotation.set(a * 0.21, 0, s * spread * 0.24, 'ZXY');
      // A prop is present from the very first frame of a directed scene.
      this.fingers[i] = laden ? 1 : mix(clamp(curl, 0.015, 1), 1, grasp);
      // Distribute rotation about the upper arm, keeping sleeve caps
      // beneath the shoulder cloth even when the palm turns upwards.
      arm.rotation.set(a, spin * 0.25, s * spread, 'ZXY');
      elbow.rotation.set(-Math.max(0.078, flex), spin * 0.75, 0, 'YXZ');
      if (paper) {
        // Pronation belongs above the cuff, not at the wrist joint.
        elbow.rotateY(s * palm);
        hand.rotation.set(wrist, 0, 0.045 * s);
      } else {
        hand.rotation.set(wrist, s * palm, s * (0.028 + 0.17 * open + 0.059 * quiet), 'YXZ');
      }
    }
  }
}
