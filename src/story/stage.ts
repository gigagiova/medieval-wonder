import * as T from 'three';
import type { Teleport } from '../world';
import type { Resident } from '../people/resident';
import { npcDebug } from '../npc';
import { blocking, type Direction, type Part } from './blocking';
import { castPart } from './company';
import type { Line } from './tale';
import { axes } from './marks';
import { cup, roll, yarn, yarnHand } from './props';

const { sin, cos, exp } = Math;
const { smoothstep, lerp } = T.MathUtils;
type Floor = (x: number, y: number, z: number, depth: number) => number | null;
type PlayerMark = { p: Resident; part: Part; mark: T.Vector3; entry: number };
const vec = () => new T.Vector3();

// One camera and one world render. Quiet the ordinary crowd for a take and
// return the player to the same spot/heading when they leave the scene.
export class Stage {
  private company: PlayerMark[] = [];
  private props: { tick(): void; dispose(): void }[] = [];
  private key = '';
  private beat = 0;
  private line!: Line;
  private take!: Direction;
  private signature = '';
  private elapsed = 0;
  private time = 0;
  private axis = axes(0);
  private yaw = 0;
  private centre = vec();
  private eye = vec();
  private aim = vec();
  private scratch = vec();
  private lens = 1;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private signal = 0;
  private answered = -10;
  private advance = 0;
  action(value: number) {
    this.signal = value;
    this.answered = this.elapsed;
  }
  private floor = 0;
  private river = false;
  private saved = false;
  constructor(
    private scene: T.Scene,
    private camera: T.PerspectiveCamera,
    private below: Floor,
  ) {}
  private ground = (x: number, z: number) => this.below(x, this.floor + 1.05, z, 2.5) ?? this.floor;
  private strike() {
    for (const prop of this.props) prop.dispose();
    for (const { p } of this.company) p.dispose();
    this.company = [];
    this.props = [];
  }
  clear() {
    if (!this.signature) return;
    this.strike();
    this.signature = '';
    for (const p of npcDebug.people) p.group.visible = p.visible;
    this.camera.zoom = 1;
    this.camera.clearViewOffset();
  }
  direct(key: string, i: number, line: Line, seen: ReadonlySet<string>, target: Teleport) {
    this.key = key;
    this.saved = seen.has('save');
    this.beat = i;
    this.line = line;
    const take = (this.take = blocking(key, i, line, seen));
    this.elapsed = 0;
    this.answered = -10;
    this.signal = 0;
    this.advance = 0;
    const signature = target.name + ':' + take.roles.join('-');
    if (signature !== this.signature) {
      this.strike();
      this.signature = signature;
      this.time = 0;
      this.river = take.roles[0] === 'lamp';
      this.yaw = target.yaw;
      this.axis = axes(this.yaw);
      const { front, right } = this.axis;
      this.floor = target.y - 1.65;
      this.centre.set(target.x, this.floor, target.z).addScaledVector(front, -2.35);
      this.floor = this.centre.y = this.river ? this.floor - 0.23 : this.ground(this.centre.x, this.centre.z);
      // Two-person exchanges play across the frame. The chorus stands in
      // a shallow arc. Keep the downstage path clear for the entrance.
      const pair = take.roles.length === 2,
        theatre = key === 'theatre';
      for (const [n, part] of take.roles.entries()) {
        const side = pair ? (n === 0 ? 0.34 : -0.48) : n === 0 ? 0 : n === 1 ? -0.81 : 0.81;
        const depth = n === 0 ? 0 : this.river ? -0.15 : theatre ? -0.09 : pair ? -0.42 : -0.52;
        const mark = this.centre.clone().addScaledVector(right, side).addScaledVector(front, depth);
        if (!this.river) mark.y = this.ground(mark.x, mark.z);
        const p = castPart(this.scene, part);
        p.motion.direction = { open: 0, reach: 0, lift: 0, bow: 0, hand: 0, grip: 0 };
        const entry =
          part === 'natan' && key === 'roll'
            ? 0.72
            : part === 'aldo' && key === 'crossing'
              ? 2.35
              : part === 'leo' && key === 'arch'
                ? 1.4
                : part === 'duke' && key === 'summons'
                  ? 0.48
                  : part === 'attendant'
                    ? 0.55
                    : part === 'wido' && key === 'baths'
                      ? 0.68
                      : 0;
        p.yaw = this.yaw + (n === 1 ? 0.48 : n === 2 ? -0.53 : -0.19);
        this.company.push({ p, part, mark, entry });
        if (part === 'paulus' && target.name === 'Forum') this.props.push(roll(p, () => this.key !== 'roll'));
        if (part === 'bishop') this.props.push(cup(p));
      }
      if (this.river)
        this.props.push(
          yarn(
            this.scene,
            this.company.map((c) => c.p),
          ),
        );
    }
    this.company[take.focus].p.motion.startLine();
  }

  private perform(c: PlayerMark, n: number, dt: number) {
    const { p, part, mark, entry } = c,
      { front, right } = this.axis;
    const { focus } = this.take,
      solo = n === focus,
      key = this.key;
    const t = this.time,
      u = this.elapsed,
      beat = this.beat;
    const speak = solo && !!this.line.who && u < Math.max(2.8, this.line.text.length * 0.058);
    const stepTime = 0.55 + entry * 0.83;
    const walk = entry * (1 - smoothstep(t, 0, stepTime));
    const panic = key === 'crossing' && beat > 0;
    const run = part === 'galla' && (this.line.task === 'run' || beat === 4);
    const exit = part === 'girl' ? 0.94 * smoothstep(t, 0.74, 3) : 0;
    const retreat = part === 'wido' && panic ? (beat === 1 ? 0.86 * smoothstep(u, 0, 1.32) : 0.86) : 0;
    const old = this.scratch.copy(p.pos);
    p.pos
      .copy(mark)
      .addScaledVector(front, -walk - retreat - exit * 1.65)
      .addScaledVector(right, -exit * 0.87);
    if (run) {
      const steps = beat === 4 ? 3 : this.advance;
      p.pos.addScaledVector(front, steps * 0.64).addScaledVector(right, -steps * 0.09);
    }
    if (!this.river && (entry || retreat || run || exit)) p.pos.y = this.ground(p.pos.x, p.pos.z);
    p.speed = t <= dt ? 0 : Math.min(1.6, p.pos.distanceTo(old) / dt);
    const turn =
      key === 'roll' && !this.line.choices
        ? part === 'natan'
          ? -0.84
          : 0.86
        : exit > 0
          ? -2.66
          : run
            ? -0.14
            : part === 'wido' && key === 'baths' && beat === 0
              ? 1.65 * (1 - smoothstep(t, 0.15, 1.15))
              : key === 'theatre'
                ? n === 0
                  ? -1.08
                  : 1.04
                : this.river
                  ? n === 1
                    ? 0.63
                    : n === 2
                      ? -0.56
                      : 0
                  : retreat
                    ? 2.75
                    : n === 1
                      ? solo
                        ? 0.24
                        : 0.78
                      : n === 2
                        ? -0.7
                        : solo
                          ? beat % 2
                            ? 0.16
                            : -0.18
                          : -0.57;
    const delta = this.yaw + turn - p.yaw;
    p.yaw += Math.atan2(sin(delta), cos(delta)) * (1 - exp(-dt * 3.5));
    const kneel =
      (part === 'leo' && key === 'isis' && beat === 0) ||
      (part === 'son' && key === 'crossing') ||
      (key === 'gallery' && n > 0) ||
      (key === 'catch' && n === 0) ||
      (part === 'child' && key === 'gold' && beat === 0);
    const gesture = solo && ['natan', 'duke', 'guard', 'abbess', 'maurus', 'priest', 'sesuald'].includes(part);
    const pose = p.want;
    pose.walk = Math.min(1, p.speed * 1.3);
    pose.kneel = kneel ? 1 : 0;
    pose.bless = speak && gesture ? 0.66 : 0;
    pose.talk = speak ? 1 - pose.bless : 0;
    pose.idle = Math.max(0, 1 - pose.walk - pose.kneel - pose.bless - pose.talk);
    if (t <= dt) p.motion.weights.kneel = pose.kneel;
    // Cue envelopes overlap the captured dialogue, then settle into a
    // listening stance. The hand holding a lamp stays under the carry rig.
    const e = p.motion.direction!;
    const reaction = smoothstep(u - this.answered, 0, 0.2) * (1 - smoothstep(u - this.answered, 0.24, 0.8));
    const accent = this.line.task ? reaction : smoothstep(u, 0.08, 0.88) * (1 - smoothstep(u, 1.7, 3.5));
    const hush = part === 'maurus' || part === 'priest' || part === 'abbess';
    const distress = panic || (part === 'sesuald' && beat === 2);
    // Concern lingers after the speaking gesture. In the cloister the
    // expression changes as the abbess finishes counting the children.
    e.tension = 0;
    if (key === 'siege') e.tension = part === 'galla' ? 0.9 : 0.43;
    if (key === 'gallery') e.tension = kneel ? 0.8 : 0.36;
    if (key === 'crossing' || key === 'catch') e.tension = panic || kneel ? 1 : 0.54;
    if (key === 'refuge') e.tension = this.saved && beat > 0 ? -0.24 : 0.77;
    if (this.river) e.tension = solo ? 0.45 : 0.27;
    const draw = 0.5 + 0.5 * sin(t * 1.68 - n * 1.31);
    e.hand = this.river ? yarnHand(n) : part === 'bishop' ? 1 : distress ? 0 : beat % 2 ? 1 : -1;
    e.lift = this.river ? 0.88 + 0.12 * draw : part === 'bishop' ? 1 : distress ? 0.85 : hush ? 0.58 * accent : 0;
    e.open = this.river ? 0.29 + 0.46 * draw : distress ? 0.68 * accent : gesture ? 0.33 * accent : 0;
    e.reach = this.river
      ? 0.27 + 0.7 * draw
      : part === 'bishop'
        ? 0.35
        : distress
          ? 0.85 * accent
          : key === 'warrant' || key === 'quiet' || part === 'smith' || key === 'save'
            ? 0.85 * accent
            : 0;
    e.grip = this.river || part === 'bishop' ? 1 : 0;
    e.bow =
      key === 'catch' && solo
        ? 0.24
        : (!speak && hush) || kneel
          ? 0.14 + 0.06 * sin(t * 2)
          : solo
            ? 0.066 * accent
            : 0;
    if (key === 'roll' && solo) {
      e.reach = accent * (part === 'natan' ? 0.83 : 0.42);
      e.open = accent * (this.line.choices ? 0.8 : 0.4);
    }
    if (part === 'paulus' && (key === 'roll' || key === 'kin' || key === 'wages')) {
      e.hand = e.grip = e.lift = 1;
      e.reach = 0.38 + (solo ? 0.22 * accent : 0);
      e.open = 0;
    }
    if (solo && this.line.task) {
      e.hand = 1;
      if (this.line.task === 'wax') {
        e.lift = 0.82;
        e.reach = this.signal * 0.8;
        e.bow = 0.17;
      } else if (this.line.task !== 'run') {
        e.lift = accent * (this.signal === 1 ? 0.55 : 1);
        e.reach = 0.74 * accent;
        e.open = 0.58 * accent;
      }
    }
    // They argue face to face until Paulus appeals to the player for a signature.
    const argument = key === 'roll' && !this.line.choices;
    const partner = key === 'theatre' || argument ? 1 - n : focus;
    const eye = this.scratch;
    // The spinners glance at the lamp bearer in turn. Everyone else
    // follows the speaker through entrances, changes of height and exits.
    const listening = !this.river || (n === 1 ? draw > 0.64 : draw < 0.28);
    if (partner !== n && listening) {
      const other = this.company[partner];
      eye.copy(t <= dt ? other.mark : other.p.pos);
      eye.y += other.p.scale * other.p.rig.eyeLevel(other.p.motion.weights.kneel);
    } else {
      eye
        .copy(this.centre)
        .addScaledVector(front, 2.35)
        .addScaledVector(right, beat % 2 ? 0.21 : -0.2);
      eye.y += part === 'sesuald' ? 2.75 : part === 'bishop' && beat === 0 ? 1.04 : 1.53;
    }
    // Listeners share the close shot. Switching to street detail between
    // lines removes their expression keys and freezes the eyes mid-glance.
    p.dist = solo ? 1 : 3;
    p.simulate = solo || this.river;
    p.animate(dt, 1, eye, this.river ? undefined : this.ground);
    p.carry(dt);
  }
  frame(dt: number) {
    if (!this.company.length) return;
    dt = Math.max(dt, 0.001);
    this.time += dt;
    this.elapsed += dt;
    if (this.line.task === 'run') this.advance = Math.min(this.signal, this.advance + dt * 2.54);
    // The player and the townsfolk retain their own independent transforms.
    for (const p of npcDebug.people) if (p.group.visible) p.group.visible = false;
    this.company.forEach((c, n) => this.perform(c, n, dt));
    for (const prop of this.props) prop.tick();
    const { right, front } = this.axis,
      cam = this.camera,
      { wide, focus } = this.take;
    const actor = this.company[focus].p;
    const portrait = cam.aspect <= 1;
    const run = this.line.task === 'run';
    const runningGirl = this.key === 'siege' && this.beat === 4;
    const multi = this.company.length > 1;
    const reduced = this.reduced.matches;
    const t = reduced ? 0 : this.elapsed;
    const sweep = sin(0.42 * t) * 0.12,
      push = 1 - exp(-t * 0.46);
    const debate = this.key === 'roll' && !this.line.choices;
    const theatre = this.key === 'theatre';
    const side = theatre || debate ? (focus === 0 ? -1 : 1) : this.beat % 2 ? 1 : -1;
    const cut = this.time <= dt || this.elapsed <= dt;
    const ease = cut || reduced ? 1 : 1 - exp(-dt * 6);
    const close = theatre ? 1.44 : this.beat % 2 ? 1.12 : 0.93;
    const span = run ? 1.89 : wide ? (multi ? 2.29 : 1.93) : close;
    const width = run
      ? 1.3
      : wide
        ? (this.company.length === 3 ? 2.48 : multi ? 1.74 : 1.08) * (portrait ? 1 : 1.61)
        : theatre
          ? 1.04
          : 0.81;
    this.lens = lerp(this.lens, Math.max(span, width / cam.aspect) * (1 - 0.068 * push), ease);
    const point = this.scratch.copy(wide && multi && !run ? this.centre : actor.pos);
    const h = actor.scale * actor.rig.eyeLevel(actor.motion.weights.kneel);
    point.y += run ? h - 0.33 : wide ? (multi ? 1.18 : h - 0.32) : h - 0.176;
    this.aim.lerp(point, ease);
    point
      .copy(this.centre)
      .addScaledVector(right, (wide ? 0.08 : side * (debate ? 1.32 : theatre ? 0.96 : 0.39)) + sweep)
      .addScaledVector(front, 2.35 - 0.16 * push);
    if (run || runningGirl) {
      const distance = runningGirl ? 3 : this.advance;
      point.addScaledVector(front, distance * 0.64).addScaledVector(right, -0.89 - distance * 0.09);
    }
    point.y += wide ? 1.2 : h - 0.045 + 0.045 * side;
    this.eye.lerp(point, ease);
    cam.position.copy(this.eye);
    cam.lookAt(this.aim);
    // Shift the optical centre for subtitles without distorting the actors.
    cam.zoom = (2 * Math.tan((cam.fov * Math.PI) / 360) * this.eye.distanceTo(this.aim)) / this.lens;
    cam.setViewOffset(cam.aspect, 1, portrait ? 0 : -cam.aspect * 0.198, portrait ? 0.185 : 0.022, cam.aspect, 1);
    cam.updateMatrixWorld();
  }
  light(light: T.PointLight) {
    const { front, right } = this.axis;
    light.position
      .copy(this.centre)
      .addScaledVector(front, 1.13)
      .addScaledVector(right, this.river ? -0.32 : -0.86);
    if (this.line.task === 'wax') light.position.addScaledVector(right, this.signal * 1.92);
    light.position.y += this.river ? 1.04 : 1.65;
    light.intensity = (this.river ? 3.3 : 5.6) * (0.98 + 0.035 * sin(this.time * 9) + 0.02 * cos(this.time * 17));
  }
}
