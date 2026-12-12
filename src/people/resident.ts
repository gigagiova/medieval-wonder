import { Ansprand, loadGuard } from './ansprand';
import { Swing } from './performance';
import { paint } from './paint';
import * as T from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Rig, Movement, neutral, vec, sideName, sides } from './rig';
import type { Drape } from './drape';
import { tailor } from './tailor';
import { LINES, NAMES, TITLE, type Line } from '../npc/lines';
import type { Look, Role, Gear, OutfitDef } from '../npc';
import { refinePortrait } from './subdivide';
import { portraitMaterial } from './portrait';
import { residentAssets } from './assets';
import { folds } from './pattern';
import { withAtmos } from '../npc/rig';
import { makeStaff } from '../npc/population-props';
import * as Props from '../npc/props';
import type { Lamp } from '../builder';

const portraits = ['nathan', 'eric', 'manuel', 'claudia', 'sophia'];
const meshes = new Map<string, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
const sharedGeometry = new WeakSet<T.BufferGeometry>();
type Load = (url: string) => Promise<GLTF>;
type Goods = Partial<Record<'jar' | 'basket' | 'bucket', T.Object3D>>;
const goods: Goods = {};
let atlas: T.Texture;
export async function loadResidents(get: Load) {
  const assets = residentAssets();
  await Promise.all([
    assets.texture('models/people/folds.webp').then(t => {
      folds.image = t.image;
      folds.needsUpdate = true;
    }).catch(e => console.warn('Cloth detail unavailable', e)),
    loadGuard(assets, sharedGeometry).catch((e) => console.warn('Using regular guard', e)),
    assets.texture('models/people/portraits.webp').then((t) => {
      t.flipY = false;
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      atlas = t;
    }),
    ...[...portraits, 'hand', 'hand_far'].map(async (id) => {
      if (meshes.has(id)) return;
      const { scene } = await assets.model('models/people/' + id + '.json' + (portraits.includes(id) ? '?v=cervical2' : ''));
      const mesh = scene.getObjectByProperty('isMesh', true) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      if (!mesh) throw Error('Missing portrait ' + id);
      const g = mesh.geometry;
      if (g.attributes._beard) {
        g.setAttribute('beard', g.attributes._beard);
        g.setAttribute('nape', g.attributes._nape);
      }
      sharedGeometry.add(g);
      meshes.set(id, mesh);
    }),
  ]);
  const load = async (key: keyof Goods, name: string) => {
    const g = await get('./models/npc/' + name + '_lo.json');
    goods[key] = Props.prepScan(g.scene, key !== 'jar');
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
export function facesFor(sex: string) {
  return sex === 'woman' ? portraits.slice(3) : portraits.slice(0, 3);
}

// A single palette drives both the portrait and the clothing. Build the
// shared attributes once per scan and detail level, including PN midpoints.
function skinPortrait(g: T.BufferGeometry, rig: Rig) {
  if (g.hasAttribute('skinWeight')) return;
  const { nape } = g.attributes;
  const ids = ['Head', 'Neck', 'Spine2'].map((name) => rig.joints.indexOf(rig.bones[name]));
  const weights = new Float32Array(nape.count * 4);
  const indices = new Uint16Array(nape.count * 4);
  for (let i = 0; i < nape.count; i++) {
    const t = nape.getX(i);
    const upper = 1 - T.MathUtils.smoothstep(t, 0.12, 0.73);
    const lower = T.MathUtils.smoothstep(t, 0.57, 0.855);
    weights.set([upper, 1 - upper - lower, lower, 0], i * 4);
    indices.set(ids, i * 4);
  }
  g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
}

export class Resident {
  readonly group = new T.Group();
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
  readonly study?: Ansprand;
  private readonly head: T.BufferGeometry;
  readonly gestureLength = 3.3;
  readonly lamp: Lamp | null;
  private readonly swing?: [Swing, Swing];
  private carryTime = 0;
  private readonly held = new T.Group();
  private readonly hands: T.Mesh[] = [];
  private readonly jar: T.Object3D | null = null;
  private readonly grip = vec(0.025, -0.08, -0.004);
  private readonly ownMaterials: T.Material[] = [];
  private gaze!: T.Vector2;
  private expression!: { value: number };
  private lid!: { value: number };
  private updateDetail: (distance: number) => void;
  private blinkTime: number;
  private elapsed = 0;
  private frame = 0;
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
  ) {
    const female = outfit.sex === 'woman',
      monk = !!outfit.spec.scapular;
    const long = outfit.spec.hem === 'ankle';
    const seed = rnd();
    this.name = persona.name ?? pick(rnd, NAMES[role]);
    this.lines = persona.lines ?? LINES[role];
    this.line = Math.floor(rnd() * this.lines.length);
    this.title = persona.title ?? TITLE[role];
    this.scale = (female ? 0.935 : 0.99) * (persona.scale ?? 0.966 + rnd() * 0.068);
    const width = 0.942 + rnd() * 0.115;
    const rig = (this.rig = new Rig(female, width)),
      bones = rig.bones;
    this.body = rig.root;
    this.group.add(this.body);
    const vertical = !!(gear.staff || gear.spear);
    const carry = !!(gear.bucket || gear.basket || gear.lantern);
    if (carry) this.swing = [new Swing(), new Swing()];
    this.motion = new Movement(
      rig,
      rnd(),
      vertical ? 'up' : gear.lantern ? 'lamp' : carry ? 'down' : 'none',
      !!gear.jar,
      long,
    );
    const c = persona.colors;
    const hs = persona.headScale ?? 1;
    const wool = monk ? 0x402e27 : pick(rnd, [0x785234, 0x803c39, 0x2b5965, 0x80322b, 0x565a3a]);
    const tint = c?.tunic ?? wool;
    const outer = c?.over ?? (monk ? 0x282027 : pick(rnd, [0x58412d, 0x79322e, 0x263746]));
    const sash = c?.belt ?? (monk ? 0xb3996e : 0x402719);
    const finish =
      monk || persona.belt === 'cord' || persona.headScale
        ? 'plain'
        : persona.apron || role === 'peasant'
          ? 'work'
          : gear.arms || (c?.kinds?.[0] === 'twill' && persona.belt === 'leather')
            ? 'court'
            : 'braid';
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
    const { mesh, belt, updateDetail, fastening, drape } = tailor(rig, {
      female,
      monk,
      long,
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
      kind: c?.kinds?.[0] ?? (monk ? 'tabby' : 'twill'),
    });
    this.updateDetail = updateDetail;
    this.drape = drape;
    this.ownMaterials.push(mesh.material);

    const skin = persona.skin,
      tan = skin?.tan ?? rnd();
    const tone = new T.Color()
      .setRGB(1.04 - 0.09 * tan, 1 - 0.105 * tan + 0.035 * (skin?.olive ?? 0), 0.985 - 0.15 * tan)
      .multiplyScalar(skin?.light ?? 1);
    this.blinkTime = 1.2 + 4 * seed;
    if (persona.ansprand && Ansprand.ready) {
      this.study = new Ansprand(rig);
      this.face = this.study.face;
      this.head = this.face.geometry;
      this.ownMaterials.push(this.study.face.material);
    } else {
      const facialHair = female || monk || persona.headScale ? 0 : (persona.beard ?? 0.46);
      const source = meshes.get(portrait)!;
      const {
        material: mat,
        lid,
        expression,
        gaze,
      } = portraitMaterial(
        source.material,
        portrait,
        persona.grey ?? 0,
        !!(gear.cap || gear.helmet),
        seed,
        facialHair,
        atlas,
      );
      this.lid = lid;
      this.gaze = gaze.value;
      this.expression = expression;
      mat.normalScale.set(0.39, 0.39);
      mat.color.copy(tone);
      const beard = new T.Color(persona.hair ?? 0x30251e).lerp(new T.Color(0x867767), persona.grey ?? 0);
      mat.userData.uBeard = {
        value: new T.Vector4(Math.min(0.48, facialHair * 0.45), beard.r, beard.g, beard.b),
      };
      this.head = source.geometry;
      skinPortrait(this.head, rig);
      this.face = new T.SkinnedMesh(this.head, mat);
      this.face.frustumCulled = false;
      this.face.scale.set(hs * (0.973 + 0.056 * seed), hs, hs);
      this.face.position.set(0, rig.rest.Head.y - 0.026, 0.018);
      if (persona.headScale) {
        // A shorter lower face and rounder cheeks for the two young roles.
        this.face.scale.y *= 0.949;
        this.face.scale.x *= 1.053;
      }
      rig.root.add(this.face);
      this.face.updateMatrix();
      this.face.bind(rig.skeleton, this.face.matrix);
      paint(mat, 'face');
      this.ownMaterials.push(mat);
    }
    const hand = meshes.get('hand')!;
    const palm = withAtmos(
      new T.MeshStandardMaterial({ map: hand.material.map, color: tone.clone().multiplyScalar(0.84), roughness: 0.88 }),
      { skin: true },
    );
    paint(mesh.material, 'wool');
    paint(palm, 'skin');
    this.ownMaterials.push(palm);
    for (const s of sides) {
      const m = new T.Mesh(hand.geometry, palm);
      const size = female ? 0.91 : 1;
      if (s < 0) this.grip.multiplyScalar(size);
      m.scale.set(s * size, size, size);
      m.morphTargetInfluences![0] = s < 0 && (carry || vertical) ? 0.975 : 0.065 + seed * 0.092;
      this.hands.push(m);
      bones[sideName(s) + 'Hand'].add(m);
    }
    const measure = rig.measure();
    const on = (bone: string, obj: T.Object3D, place: T.Matrix4) =>
      Props.hangOn(bones[bone], bones[bone].matrixWorld, obj, place);
    const hat = gear.helmet
      ? Props.makeHelmet(measure, gear.helmet === true ? 'spangen' : gear.helmet)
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
        Props.makeShield(new T.Color(0x594434)),
        Props.placeAt(vec(0, 1.22, -0.22), new T.Quaternion().setFromEuler(new T.Euler(0.11, Math.PI, 0.04))),
      );
    if (gear.arms && !persona.equip) on('Hips', Props.makeBeltFittings(belt, seed * 10), new T.Matrix4());
    persona.equip?.({ person: this, m: measure, belt, fastening, rnd, on });
    if (gear.jar && goods.jar) {
      this.jar = Props.makeHeadJar(goods.jar);
      // Rest the compressed carrying pad on the crown of the scan.
      this.jar.position.y =
        this.face.position.y - rig.rest.Head.y + this.face.scale.y * (portrait === 'claudia' ? 0.167 : 0.171);
      bones.Head.add(this.jar);
    }
    this.lamp = null;
    if (gear.lantern) {
      const lantern = Props.makeLantern();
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
      obj.position.y = -0.068;
      this.held.add(obj);
    } else if (vertical) {
      this.held.add(gear.staff ? makeStaff(rnd) : Props.makeSpear());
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
    if (!this.study) {
      const face = this.dist < (this.face.geometry === this.head ? 3.1 : 3.6) ? refinePortrait(this.head) : this.head;
      if (this.face.geometry !== face) {
        sharedGeometry.add(face);
        skinPortrait(face, this.rig);
        this.face.geometry = face;
      }
    }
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
    if (this.study) this.study.tick(this.motion, this.dist, close);
    else {
      this.expression.value = this.motion.brow;
      this.gaze.set(this.motion.gazeX, this.motion.gazeY);
      this.lid.value = close;
      this.face.morphTargetInfluences![0] = this.motion.mouth;
    }
    this.elapsed = 0;
    for (const [i, hand] of this.hands.entries()) hand.morphTargetInfluences![0] = this.motion.fingers[i];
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
    hand.updateWorldMatrix(true, false);
    this.held.position.copy(this.grip).applyMatrix4(hand.matrixWorld);
    this.group.worldToLocal(this.held.position);
    if (this.swing) {
      const length = this.lamp ? 0.2 : 0.31;
      const t = this.carryTime;
      this.held.rotation.set(
        -this.swing[0].step(this.held.position.z, t, length),
        0.12 * hand.rotation.y,
        this.swing[1].step(this.held.position.x, t, length),
      );
    }
    if (this.lamp) {
      this.held.updateWorldMatrix(true, false);
      this.lamp.pos.set(0, -0.198, 0).applyMatrix4(this.held.matrixWorld);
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
