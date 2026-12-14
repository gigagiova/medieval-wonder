import { voiceBusy, voiceMouth } from './sound';
import * as T from 'three';
import type { Teleport } from '../world';
import type { Resident } from '../people/resident';
import { sceneCast } from '../npc';
import type { Player } from '../player';
import { blocking, type Direction, type Part } from './blocking';
import { castPart } from './company';
import type { Line } from './tale';
import { axes } from './marks';
import { cup, roll, censer } from './props';

const { sin, cos, exp } = Math;
const { smoothstep } = T.MathUtils;
type Floor = (x: number, y: number, z: number, depth: number) => number | null;
type PlayerMark = { p: Resident; part: Part; mark: T.Vector3; entry: number; heading?: number };
const vec = () => new T.Vector3();

// Actors move between world marks. The player owns the camera, even while
// listening, making a decision or inspecting a piece of evidence.
export class Stage {
  private company: PlayerMark[] = [];
  private props: { tick(): void; dispose(): void }[] = [];
  private key = '';
  private beat = 0;
  private line!: Line;
  private take!: Direction;
  private signature = '';
  private elapsed = 0;
  private departure = 0;
  private time = 0;
  private axis = axes(0);
  private yaw = 0;
  private centre = vec();
  engaged = false;
  private scratch = vec();
  private signal = 0;
  private answered = -10;
  private advance = 0;
  action(value: number) {
    this.signal = value;
    this.answered = this.elapsed;
  }
  private floor = 0;
  private rite = false;
  private saved = false;
  constructor(
    private scene: T.Scene,
    private below: Floor,
  ) {}
  neighbours() {
    return new Stage(this.scene, this.below);
  }
  private ground = (x: number, z: number) => this.below(x, this.floor + 1.05, z, 2.5) ?? this.floor;
  private strike() {
    for (const prop of this.props) prop.dispose();
    for (const { p } of this.company) {
      sceneCast.delete(p);
      p.dispose();
    }
    this.company = [];
    this.props = [];
  }
  clear() {
    if (!this.signature) return;
    this.strike();
    this.signature = '';
  }
  get performingRite() {
    return this.rite && this.occupied;
  }
  get occupied() {
    return !!this.company.length;
  }
  at(index:number) { return this.company[index]?.p.pos; }
  floorAt(x:number,z:number,y:number) {
    return this.below(x,y+.55,z,1.4) ?? y;
  }
  place(index:number, pos:{x:number;z:number}, floor:number, heading?:number) {
    const c=this.company[index];
    c.mark.set(pos.x,floor,pos.z);
    c.heading=heading;
    if(!this.time){
      c.p.pos.copy(c.mark);
      c.p.group.position.copy(c.mark);
      if(heading!==undefined)c.p.yaw=heading;
    }
  }
  get speakerActor() {
    return this.company[this.take.focus].p;
  }
  get speaker() {
    return this.speakerActor.pos;
  }
  get anchor() {
    return this.centre;
  }
  get lamp() {
    return this.company.find((c) => c.p.lamp)?.p.lamp;
  }
  listen() {
    this.elapsed = 0;
    this.company[this.take.focus].p.motion.startLine();
  }
  proximity(player: Player) {
    let distance = Infinity;
    for (const { p } of this.company) {
      const dx = p.pos.x - player.pos.x,
        dz = p.pos.z - player.pos.z;
      const dy = p.pos.y + 1.5 - player.pos.y;
      if (Math.abs(dy) < 2.5) distance = Math.min(distance, Math.hypot(dx, dz, dy));
    }
    return distance;
  }
  facing(player: Player) {
    return this.company.some(({ p }) => {
      const dx = player.pos.x - p.pos.x,
        dz = player.pos.z - p.pos.z;
      return dx * sin(player.yaw) + dz * cos(player.yaw) > Math.hypot(dx, dz) * 0.58;
    });
  }
  inSight(player: Player) {
    return this.company.some(({ p }) => player.sees(p.pos));
  }
  direct(key: string, i: number, line: Line, seen: ReadonlySet<string>, target: Teleport, direction?: Direction) {
    this.key = key;
    this.saved = seen.has('save') || seen.has('stand');
    this.beat = i;
    this.line = line;
    const take = (this.take = direction ?? blocking(key, i, line, seen));
    this.elapsed = 0;
    this.answered = -10;
    this.signal = 0;
    this.advance = 0;
    const signature = target.name + ':' + take.roles.join('-');
    if (signature !== this.signature) {
      this.strike();
      this.signature = signature;
      this.time = this.departure = 0;
      this.rite = take.roles[0] === 'lamp';
      this.yaw = target.yaw;
      this.axis = axes(this.yaw);
      const { front, right } = this.axis;
      this.floor = target.y - 1.65;
      this.centre.set(target.x, this.floor, target.z).addScaledVector(front, -2.35);
      this.floor = this.centre.y = this.rite ? this.floor : this.ground(this.centre.x, this.centre.z);
      // The men face across the roll. The women flank the carving
      // at head, back and tail. Keep the bowls and entrance clear.
      const pair = take.roles.length === 2 || key === 'visit:sara',
        theatre = key === 'theatre';
      for (const [n, part] of take.roles.entries()) {
        const side = this.rite
          ? [1.76, -0.39, -1.64][n]
          : part === 'menas'
            ? 0.86
            : part === 'child'
              ? -0.82
              : part === 'attendant'
                ? -0.88
                : part === 'natan' && pair && !direction
                  ? 0.71
                  : part === 'paulus' && pair
                    ? -0.65
                    : pair
                      ? n === 0
                        ? 0.34
                        : -0.48
                      : n === 0
                        ? 0
                        : n === 1
                          ? -0.81
                          : 0.81;
        const depth = this.rite
          ? [0.36, -0.67, 0.76][n]
          : part === 'attendant'
            ? 0.28
            : part === 'paulus' && pair
              ? -0.29
              : n === 0
                ? 0
                : theatre
                  ? -0.09
                  : pair
                    ? -0.42
                    : -0.52;
        const mark = this.centre.clone().addScaledVector(right, side).addScaledVector(front, depth);
        mark.y = this.ground(mark.x, mark.z);
        const p = castPart(this.scene, part);
        p.motion.direction = { open: 0, reach: 0, lift: 0, bow: 0, hand: 0, grip: 0 };
        sceneCast.add(p);
        p.pos.copy(mark);
        p.group.position.copy(mark);
        const entry =
          key === 'truce' && part === 'son'
            ? 2.55
            : key === 'crown' && part === 'mother'
              ? 1.6
              : part === 'natan' && key === 'roll'
                ? 0.26
                : part === 'aldo' && key === 'crossing'
                  ? 2.35
                  : part === 'leo' && key === 'arch'
                    ? 1.4
                    : part === 'duke' && key === 'summons'
                      ? 0
                      : part === 'attendant'
                        ? 0.78
                        : part === 'wido' && key === 'baths'
                          ? 0.68
                          : 0;
        p.yaw = this.yaw + (n === 1 ? 0.48 : n === 2 ? -0.53 : -0.19);
        this.company.push({ p, part, mark, entry });
        if (part === 'paulus' && target.name === 'Forum') this.props.push(roll(p, () => this.key !== 'roll'));
        if (part === 'bishop') this.props.push(cup(p));
        if (this.rite && n === 2) this.props.push(censer(p));
        if (part === 'envoy' || (part === 'duke' && key === 'visit:naples')) {
          const names = ['†', 'GISVLFO DVCI', '', 'PRO TRIBVS', 'TRES', '', 'PETRVS', 'IOHANNES', 'MARIA'];
          this.props.push(roll(p, undefined, names, part === 'envoy'));
        } else if (part === 'duke' && pair) this.props.push(roll(p));
      }
    }
  }

  private perform(c: PlayerMark, n: number, dt: number, player: Player) {
    const { p, part, mark, entry } = c,
      { front, right } = this.axis;
    const { focus } = this.take,
      solo = n === focus,
      key = this.key;
    const t = this.time,
      u = this.elapsed,
      beat = this.beat;
    const argument = key === 'roll' && !this.line.choices;
    const waiting = !this.engaged;
    const speaking = !waiting && solo && !!this.line.who;
    p.motion.voiceMouth = speaking ? voiceMouth() : undefined;
    const speak =
      speaking &&
      (p.motion.voiceMouth === undefined ? u < Math.max(2.8, this.line.text.length * 0.058) : voiceBusy());
    const stepTime = 0.55 + entry * 0.83;
    const walk = entry * (1 - smoothstep(t, 0, stepTime));
    const panic = key === 'crossing' && beat > 0;
    const run = !waiting && part === 'galla' && (this.line.task === 'run' || beat >= 4);
    // Keep Wido moving away across line changes when the player challenges Aldo.
    const leaving = part === 'wido' && key === 'stand';
    const exit = leaving
      ? 1.95 * smoothstep(this.departure, 0.35, 4.1)
      : part === 'girl' && !waiting
        ? 0.94 * (beat > 0 ? 1 : smoothstep(u, 0.74, 3))
        : 0;
    const retreat = part === 'wido' && panic ? (beat === 1 ? 0.86 * smoothstep(u, 0, 1.32) : 0.86) : 0;
    const old = this.scratch.copy(p.pos);
    p.pos
      .copy(mark)
      .addScaledVector(front, -walk - retreat - exit * 1.65)
      .addScaledVector(right, -exit * (leaving ? 0.08 : 0.87));
    if (run) {
      const steps = beat >= 4 ? 3 : this.advance;
      p.pos.addScaledVector(front, steps * 0.64).addScaledVector(right, -steps * 0.09);
    }
    if (!this.rite && (entry || retreat || run || exit)) p.pos.y = this.ground(p.pos.x, p.pos.z);
    p.speed = t <= dt || !dt ? 0 : Math.min(1.6, p.pos.distanceTo(old) / dt);
    const reunion = key === 'truce' && (beat === 2 || (beat === 1 && !solo));
    const addresses =
      !waiting &&
      !reunion &&
      solo &&
      !argument &&
      key !== 'theatre' &&
      !(key === 'recant' && beat < 2) &&
      (part !== 'duke' || beat > 0 || key !== 'summons');
    const angle = Math.atan2(player.pos.x - p.pos.x, player.pos.z - p.pos.z);
    const turn = reunion
      ? n === 1
        ? 1.02
        : -1.53
      : addresses
        ? angle - this.yaw
        : part === 'attendant'
          ? 1.85
          : part === 'duke' && (waiting || (key === 'summons' && beat === 0))
            ? -1.13
            : argument
              ? part === 'natan'
                ? -1.52
                : 1.27
              : exit > 0
                ? leaving ? -3.09 : -2.66
                : run
                  ? -0.14
                  : part === 'wido' && key === 'baths' && beat === 0
                    ? 1.65 * (1 - smoothstep(t, 0.15, 1.15))
                    : key === 'theatre'
                      ? n === 0
                        ? -1.08
                        : 1.04
                      : this.rite
                        ? [-1.68, 0.21, 1.84][n] + 0.06 * sin(t * 0.41 + n)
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
    const nearby = !this.rite && key.startsWith('visit:') && player.pos.distanceToSquared(p.pos)<25;
    const gathering = key === 'visit:horses' && (n > 0 || p.pos.distanceToSquared(this.centre) > 30 * 30);
    // The traders turn to the current speaker. Keep the loose semicircle
    // while waiting instead of tracking the player in unison.
    const partnerAt = (gathering || part === 'luca') && !waiting && !solo ? this.speaker : undefined;
    const facing = partnerAt && p.pos.distanceToSquared(partnerAt) < 30
      ? Math.atan2(partnerAt.x - p.pos.x, partnerAt.z - p.pos.z)
      : (gathering || key === 'visit:theatre') && addresses ? angle : c.heading ?? (nearby ? angle : this.yaw + turn);
    const delta = facing - p.yaw;
    p.yaw += Math.atan2(sin(delta), cos(delta)) * (1 - exp(-dt * 3.5));
    const kneel =
      (part === 'leo' && key === 'isis' && beat === 0) ||
      (part === 'son' && key === 'crossing') ||
      (key === 'gallery' && n > 0) ||
      (key === 'catch' && n === 0) ||
      part === 'luca' ||
      (part === 'child' && key === 'gold' && beat === 0);
    const gesture = solo && ['abbess', 'priest'].includes(part);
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
    const accent = waiting
      ? 0
      : this.line.task
        ? reaction
        : smoothstep(u, 0.08, 0.88) * (1 - smoothstep(u, 1.7, 3.5));
    const hush = part === 'bride' || part === 'leper' || part === 'deusdedit' || part === 'maurus' || part === 'priest' || part === 'abbess';
    const distress = panic || (part === 'sesuald' && beat === 2);
    // Concern lingers after the speaking gesture. In the cloister the
    // expression changes as the abbess finishes counting the children.
    e.tension = 0;
    if (key === 'siege') e.tension = part === 'galla' ? 0.9 : 0.43;
    if (key === 'gallery') e.tension = kneel ? 0.8 : 0.36;
    if (key === 'crossing' || key === 'catch') e.tension = panic || kneel ? 1 : 0.54;
    if (key === 'refuge') e.tension = this.saved && beat > 0 ? -0.24 : 0.77;
    const draw = 0.5 + 0.5 * sin(t * (0.48 + n * 0.081) + n * 1.9);

    e.hand = part === 'bishop' ? 1 : distress ? 0 : beat % 2 ? 1 : -1;
    e.lift = part === 'bishop' ? 1 : distress ? 0.85 : hush ? 0.58 * accent : 0;
    e.open = distress ? 0.68 * accent : gesture ? 0.33 * accent : 0;
    e.reach =
      part === 'bishop'
        ? 0.35
        : distress
          ? 0.85 * accent
          : key === 'warrant' || key === 'quiet' || part === 'smith' || key === 'save'
            ? 0.85 * accent
            : 0;
    e.grip = part === 'bishop' ? 1 : 0;
    e.bow =
      key === 'catch' && solo
        ? 0.24
        : (!speak && hush) || kneel
          ? 0.14 + 0.06 * sin(t * 2)
          : solo
            ? 0.066 * accent
            : 0;
    if (key === 'visit:theatre' || key === 'visit:theodora' || key === 'visit:viper') e.tension = 0.58;
    if (key === 'visit:benedettine') {
      // After Compline the older sister demonstrates the sign in silence.
      // The novice mirrors her a moment later.
      const delay = u - n * .65;
      const hand = waiting ? 0 : smoothstep(delay, .05, .58) * (1 - smoothstep(delay, 1.85, 2.6));
      e.hand = n ? 1 : -1;
      e.reach = .72 * hand;
      e.lift = .5 * hand;
      e.open = .38 * hand;
      e.bow = .1 + .09 * hand;
    }
    if (this.rite) {
      // Hold a shallow incense burner level. The other women face the
      // statue and the offering independently of the player's position.
      e.hand = 1;
      e.bow = n === 0 ? 0.11 * draw : 0.06 + 0.18 * (1 - draw);
      e.tension = this.engaged ? (n === 1 ? 0.85 : 0.48) : 0.1;
      if (n === 2) {
        e.lift = e.grip = 1;
        e.reach = 0.18 + 0.36 * draw;
      } else if (n === 1) {
        e.open = 0.24 * draw;
        e.lift = 0.16 + 0.61 * draw;
        e.reach = 0.08 + 0.21 * draw;
      }
    }
    if (key === 'roll' && solo) {
      e.reach = accent * (part === 'natan' ? 0.83 : 0.42);
      e.open = accent * (this.line.choices ? 0.8 : 0.4);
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
    let studying = false;
    if (e.parchment) {
      const showing = !waiting && (part === 'envoy' ? beat === 4 || beat === 5 : key === 'summons' && beat === 2);
      const reading = !waiting && (part === 'paulus' || (part === 'duke' && (key !== 'summons' || beat === 0 || beat === 3)));
      // Look up from the register to address Natan. Keep the paper steady.
      studying = reading && (part !== 'paulus' || (argument && beat < 2 && u < 1.6));
      e.hand = e.grip = 1;
      e.open = 0;
      e.lift = reading ? 1 : showing ? 0.87 : waiting ? 0 : 0.16;
      e.reach = showing ? 0.8 + 0.2 * accent : 0;
      if (studying) e.bow = 0.17;
    }
    if (part === 'natan' && argument && beat === 0 && !waiting) {
      e.hand = -1;
      e.reach = 0.84 * accent;
      e.lift = 0.62 * accent;
    }

    const partner = key === 'theatre' || argument || reunion ? 1 - n : focus;
    const eye = this.scratch;
    if (partnerAt && p.pos.distanceToSquared(partnerAt) < 30) {
      eye.copy(partnerAt);
      eye.y += this.speakerActor.scale * 1.5;
    } else if (c.heading!==undefined || (nearby && waiting)) {
      if(nearby && p.speed<.1)eye.copy(player.pos);
      else eye.set(p.pos.x+sin(p.yaw)*3,p.pos.y+1.5,p.pos.z+cos(p.yaw)*3);
    } else if (leaving && exit > 0) {
      eye.copy(p.pos).addScaledVector(front, -3);
      eye.y += 1.5;
    } else if (this.rite && !addresses) {
      eye.copy(this.centre);
      eye.y += 0.81 + 0.33 * draw;
    } else if (studying) {
      eye.copy(p.pos);
      eye.y += 1.01;
      eye.x += sin(p.yaw) * 0.5;
      eye.z += cos(p.yaw) * 0.5;
    } else if (addresses) {
      eye.copy(player.pos);
    } else if (partner !== n) {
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
    p.dist = player.pos.distanceTo(p.pos);
    // Preserve the complete performance for dialogue, handheld props and
    // nearby listeners. Far behind the camera keep moving the actor and mark.
    const back = (p.pos.x-player.pos.x)*sin(player.yaw) + (p.pos.z-player.pos.z)*cos(player.yaw);
    const behind = back*cos(player.pitch) - (p.pos.y+.9-player.pos.y)*sin(player.pitch);
    p.setVisible(this.engaged || this.props.length>0 || p.dist<8 || behind<3);
    p.simulate = p.dist < 6 && (solo || this.rite);
    this.floor=mark.y;
    p.animate(dt, p.dist > 10 ? 3 : 1, eye, this.rite ? undefined : this.ground);
    p.carry(dt);
  }
  frame(dt: number, player: Player) {
    if (!this.company.length) return;
    this.time += dt;
    if (this.engaged) this.elapsed += dt;
    if (this.engaged && this.key === 'stand') this.departure += dt;
    if (this.line.task === 'run') this.advance = Math.min(this.signal, this.advance + dt * 2.54);
    this.company.forEach((c, n) => this.perform(c, n, dt, player));
    for (const prop of this.props) prop.tick();
    for (const { p } of this.company) {
      const dx = player.pos.x - p.pos.x,
        dz = player.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.65 && Math.abs(player.pos.y - p.pos.y - 1.5) < 1.55) {
        player.pos.x = p.pos.x + 0.65 * (d ? dx / d : this.axis.front.x);
        player.pos.z = p.pos.z + 0.65 * (d ? dz / d : this.axis.front.z);
      }
    }
  }
}
