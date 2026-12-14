import { SculptedPortrait, families, loadPortraits } from './ansprand';
import { Swing } from './performance';
import { gripAxis, levelGrip, localGrip } from './grip';
import { paintHands } from './paint';
import * as T from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Rig, Movement, neutral, vec, sideName, sides } from './rig';
import type { Drape } from './drape';
import { tailor } from './tailor';
import type { Pattern, Garment } from './cut';
import { LINES, NAMES, TITLE, type Line } from '../npc/lines';
import type { Look, Role, Gear, OutfitDef } from '../npc';
import { residentAssets } from './assets';
import { folds } from './pattern';
import { withAtmos } from '../npc/rig';
import { makeStaff } from '../npc/population-props';
import * as Props from '../npc/props';
import type { Lamp } from '../builder';

const meshes = new Map<string, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
const axis = vec();
const up = vec(0, 1, 0);
const sharedGeometry = new WeakSet<T.BufferGeometry>();
type Load = (url: string) => Promise<GLTF>;
type Goods = Partial<Record<'jar' | 'basket' | 'bucket', T.Object3D>>;
const goods: Goods = {};
export async function loadResidents(get: Load, assets = residentAssets()) {
  await Promise.all([
    assets
      .texture('models/people/folds.webp')
      .then((t) => {
        folds.image = t.image;
        folds.needsUpdate = true;
      })
      .catch((e) => console.warn('Cloth detail unavailable', e)),
    loadPortraits(assets, sharedGeometry),
    ...['hand', 'hand_far'].map(async (id) => {
      if (meshes.has(id)) return;
      const { scene } = await assets.model('models/people/' + id + '.json');
      const mesh = scene.getObjectByProperty('isMesh', true) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      if (!mesh) throw Error('Missing portrait ' + id);
      const g = mesh.geometry;
      sharedGeometry.add(g);
      meshes.set(id, mesh);
    }),
  ]);
  const load = async (key: keyof Goods, name: string) => {
    const g = await get('./models/npc/' + name + '_lo.json');
    goods[key] = key === 'bucket' ? Props.handBucket(g.scene) : Props.prepScan(g.scene, key !== 'jar');
    goods[key]!.traverse((x) => {
      if (x instanceof T.Mesh) sharedGeometry.add(x.geometry);
    });
  };
  await Promise.allSettled([
    load('basket', 'wicker_basket_02'),
    load('bucket', 'wooden_bucket_01'),
    load('jar', 'planter_pot_clay'),
  ]);
}

const pick = <T>(r: () => number, values: T[]) => values[Math.floor(r() * values.length)];
export function facesFor(sex: OutfitDef['sex']) {
  return families[sex].slice();
}

// Three walks invisible subtrees for matrix updates. Hidden residents still
// navigate and change state, but their bones need no render transforms until
// they are visible again. Explicit world-space queries remain available.
class ResidentGroup extends T.Group {
  override updateMatrixWorld(force?: boolean) {
    if (this.visible) super.updateMatrixWorld(force);
  }
}

// Consume the same seeded choices in order, before the resident enters the scene.
export function measureResident(role: Role, outfit: OutfitDef, rnd: () => number, gear: Gear, persona: Look) {
  const female = outfit.sex === 'woman',
    youth = !!persona.headScale,
    monk = !!outfit.spec.scapular;
  const long = outfit.spec.hem === 'ankle';
  const seed = rnd();
  const name = persona.name ?? pick(rnd, NAMES[role]);
  const lines = persona.lines ?? LINES[role];
  const line = Math.floor(rnd() * lines.length);
  const title = persona.title ?? TITLE[role];
  // Centre the adult variation on roughly 1.58 m and 1.72 m. Children
  // already carry age-specific stature and head proportions in their look.
  const stature = female ? (youth ? 0.935 : 0.91) : 0.99;
  const scale = stature * (persona.scale ?? 0.966 + rnd() * 0.068);
  const width = 0.942 + rnd() * 0.115;
  const motionSeed = rnd();
  const c = persona.colors;
  const wool = monk ? 0x402e27 : pick(rnd, [0x785234, 0x803c39, 0x2b5965, 0x80322b, 0x565a3a]);
  const tint = c?.tunic ?? wool;
  const outer = c?.over ?? (monk ? 0x282027 : pick(rnd, [0x58412d, 0x79322e, 0x263746]));
  const sash = c?.belt ?? (monk ? 0xb3996e : 0x402719);
  const finish =
    persona.gown ??
    (monk || persona.belt === 'cord' || persona.headScale
      ? 'plain'
      : persona.apron || role === 'peasant'
        ? 'work'
        : gear.arms || (c?.kinds?.[0] === 'twill' && persona.belt === 'leather')
          ? 'court'
          : 'braid');
  const thread =
    finish === 'court'
      ? seed < 0.48
        ? 0xc29354
        : 0xcfa366
      : finish === 'braid'
        ? seed < 0.48
          ? 0x974e38
          : 0xb8a587
        : finish === 'work'
          ? 0x9d8766
          : 0x756147;
  const pattern: Pattern = {
    monk,
    long,
    guardWraps: !!gear.shield,
    mantle: !!outfit.spec.cape || (monk && !!outfit.spec.hood),
    seed,
    tunic: tint,
    over: outer,
    belt: sash,
    trim: thread,
    finish,
    brooch: persona.brooch,
    beltStyle: persona.belt ?? (monk ? 'cord' : female ? 'sash' : 'leather'),
    apron: persona.apron,
    coatFacing: persona.coatFacing,
    kind: c?.kinds?.[0] ?? (monk ? 'tabby' : 'twill'),
  };
  return { female, youth, name, lines, line, title, scale, width, motionSeed, pattern };
}

export class Resident {
  readonly group = new ResidentGroup();
  readonly body: T.Group;
  readonly want = neutral();
  readonly rig: Rig;
  readonly scale: number;
  readonly title: string;
  readonly name: string;
  readonly lines: Line[];
  readonly pos = vec();
  readonly look = { yaw: 0, target: 0, timer: 0 };
  readonly walkSpeed = 1.15;
  readonly motion: Movement;
  readonly drape: Drape;
  simulate = true;
  readonly face: T.SkinnedMesh;
  readonly study: SculptedPortrait;
  readonly gestureLength = 3.3;
  readonly lamp: Lamp | null;
  private readonly swing?: [Swing, Swing];
  private carryTime = 0;
  private readonly held = new T.Group();
  private readonly spear?: T.Group;
  private ground?: (x: number, z: number) => number;
  private readonly hands: T.Mesh[] = [];
  private readonly jar: T.Object3D | null = null;
  readonly handSize: number;
  private readonly grip: T.Vector3;
  private readonly ownMaterials: T.Material[] = [];
  private updateDetail: (distance: number) => void;
  private blinkTime: number;
  private elapsed = 0;
  private frame = this.group.id % 6;
  private justShown = true;
  visible = true;
  dist = 0;
  yaw = 0;
  speed = 0;
  line = 0;
  get yawRate() {
    return this.motion.yawRate;
  }

  constructor(
    scene: T.Scene,
    readonly role: Role,
    readonly outfit: OutfitDef,
    readonly rnd: () => number,
    gear: Gear,
    readonly persona: Look,
    portrait: string,
    fit = measureResident(role, outfit, rnd, gear, persona),
    prepared?: Garment,
  ) {
    const { female, youth, name, lines, line, title, scale, width, motionSeed, pattern } = fit;
    const { long, monk, seed } = pattern;
    this.name = name;
    this.lines = lines;
    this.line = line;
    this.title = title;
    this.scale = scale;
    const rig = (this.rig = new Rig(female, width, youth)),
      bones = rig.bones;
    this.body = rig.root;
    this.group.add(this.body);
    const vertical = !!(gear.staff || gear.spear);
    const carry = !!(gear.bucket || gear.basket || gear.lantern);
    if (carry) this.swing = [new Swing(), new Swing()];
    this.motion = new Movement(
      rig,
      motionSeed,
      vertical ? 'up' : gear.lantern ? 'lamp' : carry ? 'down' : 'none',
      !!gear.jar,
      long,
      persona.manner,
    );
    const { mesh, belt, updateDetail, fastening, drape } = tailor(rig, pattern, prepared);
    this.updateDetail = updateDetail;
    this.drape = drape;
    this.ownMaterials.push(mesh.material);

    const skin = persona.skin,
      tan = skin?.tan ?? rnd();
    const tone = new T.Color()
      .setRGB(1.04 - 0.09 * tan, 1 - 0.105 * tan + 0.035 * (skin?.olive ?? 0), 0.985 - 0.15 * tan)
      .multiplyScalar(skin?.light ?? 1);
    this.blinkTime = 1.2 + 4 * ((seed + 0.131 * this.motion.time) % 1);
    const years = persona.grey ?? (portrait === 'm_elder' ? 0.35 : 0);
    const choices = families[outfit.sex];
    let family = choices.includes(portrait) ? portrait : choices[0];
    if (youth) family = female ? 'w_young' : 'm_young';
    else if (!female && persona.ansprand) family = 'ansprand';
    else if (!female && monk) family = 'monk';
    else if (years > 0.72) family = female ? 'w_mid' : 'm_elder';
    const hair = new T.Color(persona.hair ?? [0x493027, 0x693629, 0x372522, 0x674536][Math.floor(seed * 4)])
      .multiplyScalar(1.72)
      .lerp(new T.Color(0xb6a696), years * 0.87);
    const whiskers = female || youth || monk ? 0 : (persona.beard ?? (portrait === 'm_mid' ? 0.9 : 0.48));
    this.study = new SculptedPortrait(rig, family, {
      skin: tone,
      hair,
      years,
      persona,
      seed,
      youth,
      balanced: !!gear.jar,
      beard: whiskers < 0.26 ? 4 : whiskers < 0.68 ? 5 : 6,
      covered: !!(gear.cap || gear.helmet || gear.veil),
    });
    this.face = this.study.face;
    this.ownMaterials.push(this.study.face.material);
    const hand = meshes.get('hand')!;
    const palm = withAtmos(
      new T.MeshStandardMaterial({
        map: hand.material.map,
        color: tone.clone().multiplyScalar(0.84),
        roughness: 0.88,
      }),
      { skin: true },
    );
    paintHands(palm);
    this.ownMaterials.push(palm);
    const size = (this.handSize = female ? 0.91 : 1);
    this.grip = localGrip(size, -1, vec());
    for (const s of sides) {
      const m = new T.Mesh(hand.geometry, palm);
      m.scale.set(s * size, size, size);
      m.morphTargetInfluences![0] = s < 0 && (carry || vertical) ? 1 : 0.065 + seed * 0.092;
      this.hands.push(m);
      bones[sideName(s) + 'Hand'].add(m);
    }
    const measure = rig.measure();
    const on = (bone: string, obj: T.Object3D, place: T.Matrix4) =>
      Props.hangOn(bones[bone], bones[bone].matrixWorld, obj, place);
    const hat = gear.helmet
      ? Props.makeHelmet(measure, gear.helmet === true ? 'spangen' : gear.helmet)
      : gear.veil
        ? Props.makeVeil(measure, gear.veil)
        : gear.cap
          ? Props.makeCap(measure, new T.Color(0x604c39))
          : null;
    if (hat) {
      on('Head', hat.obj, hat.place);
      if (!gear.helmet)
        hat.obj.traverse((o) => {
          if (o instanceof T.Mesh) this.ownMaterials.push(o.material);
        });
    }
    if (gear.sticks)
      on(
        'Spine2',
        Props.makeSticks(seed * 1000),
        Props.placeAt(vec(0, 1.21, -0.253), new T.Quaternion().setFromEuler(new T.Euler(-0.13, 0, 0.42))),
      );
    if (gear.shield)
      on(
        'Spine2',
        Props.makeShield(new T.Color(seed < .35 ? 0x703626 : seed < .7 ? 0x624532 : 0x384b50), seed * Math.PI * 2),
        Props.placeAt(vec(0, 1.22, -0.22), new T.Quaternion().setFromEuler(new T.Euler(0.11, Math.PI, 0.04))),
      );
    if ((gear.arms || persona.coatFacing !== undefined) && !persona.equip) on('Hips', Props.makeBeltFittings(belt, seed * 10), new T.Matrix4());
    persona.equip?.({ person: this, m: measure, belt, fastening, rnd, on });
    if (gear.jar && goods.jar) {
      this.jar = Props.makeHeadJar(goods.jar);
      // The carrying pad sits just under the crown of the gathered hair.
      this.jar.position.y = measure.head.top + 0.014 - rig.rest.Head.y;
      bones.Head.add(this.jar);
    }
    this.lamp = null;
    if (gear.lantern) {
      const lantern = Props.makeLantern();
      lantern.group.rotation.y = Math.PI / 2;
      lantern.group.position.y = -0.03;
      this.held.add(lantern.group);
      this.ownMaterials.push(lantern.light.material);
      this.lamp = { pos: vec(), color: new T.Color(1, 0.5, 0.18), intensity: 0.45, under: false, seed: seed * 50 };
    } else if (gear.bucket && goods.bucket) {
      const obj = goods.bucket.clone();
      obj.scale.setScalar(0.62);
      obj.rotation.y = Math.PI / 2;
      this.held.add(obj);
    } else if (gear.basket && goods.basket) {
      const obj = Props.makeArmBasket(goods.basket);
      obj.scale.setScalar(1.06);
      obj.rotation.y = Math.PI / 2;
      obj.position.y = -0.064 * obj.scale.y;
      this.held.add(obj);
    } else if (gear.staff) {
      this.held.add(makeStaff(rnd));
    } else if (gear.spear) {
      this.spear = Props.makeSpear();
      this.held.add(this.spear);
    }
    if (this.held.children.length) this.group.add(this.held);
    this.group.scale.setScalar(this.scale);
    scene.add(this.group);
  }

  startGesture() {
    this.motion.gesture = 0;
  }
  setVisible(v: boolean) {
    if (v && !this.visible) this.justShown = true;
    this.visible = this.group.visible = v;
  }
  animate(dt: number, every: number, eye: T.Vector3 | null, ground?: (x: number, z: number) => number) {
    this.elapsed += dt;
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
    if (!this.visible || (!this.justShown && ++this.frame % every !== 0)) return false;

    this.updateDetail(this.dist);
    if (this.spear) this.ground = ground;
    const geometry = meshes.get(this.dist > 7 ? 'hand_far' : 'hand')!.geometry;
    for (const hand of this.hands) hand.geometry = geometry;
    this.motion.tick(
      Math.min(0.15, this.elapsed),
      this.want,
      this.speed,
      this.scale,
      this.pos,
      this.yaw,
      this.look.target,
      eye,
      ground,
    );
    this.drape.tick(this.elapsed, this.pos, this.yaw, this.scale, this.simulate && this.dist < 9, this.justShown);
    this.carryTime = this.justShown ? 0.15 : this.elapsed;
    this.justShown = false;
    this.blinkTime -= this.elapsed;
    if (this.blinkTime < -0.25) this.blinkTime = 2.8 + 1.8 * (1 + Math.sin(this.motion.time * 7.31));
    const blink = -this.blinkTime;
    const close = T.MathUtils.smoothstep(blink, 0, 0.078) * (1 - T.MathUtils.smoothstep(blink, 0.106, 0.25));
    this.study.tick(this.motion, this.dist, close);
    this.elapsed = 0;
    for (const [i, hand] of this.hands.entries()) {
      const pinch = i === 1 && this.motion.direction?.parchment;
      const pose = hand.morphTargetInfluences!;
      pose[0] = pinch ? 0 : this.motion.fingers[i];
      pose[1] = pinch ? 1 : 0;
    }
    return true;
  }
  carry(_dt: number) {
    const bones = this.rig.bones;
    if (this.jar) {
      this.jar.quaternion
        .copy(bones.Head.quaternion)
        .invert()
        .multiply(bones.Neck.quaternion.clone().invert())
        .multiply(bones.Spine2.quaternion.clone().invert())
        .multiply(bones.Hips.quaternion.clone().invert());
    }
    if (!this.held.children.length) return;
    const hand = bones.RightHand;
    if (this.swing) {
      // Take the heading from the fist. Swing about the handle centre
      // and let the wrist follow the small pitch of the moving bail.
      gripAxis(this, -1, axis).applyAxisAngle(up, -this.yaw);
      this.group.worldToLocal(this.held.position.copy(this.grip).applyMatrix4(hand.matrixWorld));
      const length = this.lamp ? 0.23 : 0.31;
      const t = this.carryTime;
      this.held.rotation.set(
        -this.swing[0].step(this.held.position.z, t, length),
        Math.atan2(axis.x, axis.z),
        this.swing[1].step(this.held.position.x, t, length),
        'YXZ',
      );
      axis.set(0, 0, 1).applyQuaternion(this.held.quaternion).applyAxisAngle(up, this.yaw);
      levelGrip(this, -1, axis);
    } else {
      levelGrip(this, -1);
    }
    this.group.worldToLocal(hand.localToWorld(this.held.position.copy(this.grip)));
    if (this.spear) {
      // Rest on a fixed mark beside the feet. Let the hand move with
      // breathing and speech without dragging the base across the ground.
      const handAt = this.held.position;
      const w = this.motion.weights;
      const walk = T.MathUtils.smoothstep(w.walk + w.walkFormal, .04, .94);
      axis.set(-.27, 0, .34).lerp(handAt, walk);
      axis.y = 0;
      if (this.ground) {
        const world = this.group.localToWorld(axis);
        const floor = this.ground(world.x, world.z);
        this.group.worldToLocal(axis);
        // The same step range as the foot solver keeps elevated posts
        // from snapping down to a street beneath the parapet.
        axis.y = T.MathUtils.clamp((floor - this.pos.y) / this.scale, -.125, .135);
      }
      axis.y += walk * Math.max(.07, handAt.y - axis.y - .97);
      axis.subVectors(handAt, axis);
      const distance = axis.length();
      axis.normalize();
      this.spear.quaternion.setFromUnitVectors(up, axis);
      this.spear.position.copy(axis).multiplyScalar(Props.spearBase - distance);
    }
    if (this.lamp) {
      this.held.updateWorldMatrix(true, false);
      this.lamp.pos.set(0, -0.23, 0).applyMatrix4(this.held.matrixWorld);
    }
  }
  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (o instanceof T.Mesh && !sharedGeometry.has(o.geometry)) o.geometry.dispose();
    });
    this.rig.skeleton.dispose();
    this.ownMaterials.forEach((m) => m.dispose());
  }
}
