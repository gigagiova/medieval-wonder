import { walks, bindLegs, walkRig } from './gait';
import { grazing, firstSection, lastRow } from './grazing';
import { pastures, type Fold, type Home } from './haunts';
import { neck } from './neck';
import * as T from 'three';
import { rng } from '../builder';
import { residentAssets, type ResidentAssets } from '../people/assets';
import { coatMaterial, species, type Species } from './paint';

const tau = 2 * Math.PI;
const smooth = T.MathUtils.smoothstep;
type Study = { near: T.BufferGeometry; far: T.BufferGeometry; map: T.Texture };
const studies = new Map<Species, Study>();

export async function loadAnimals(assets: ResidentAssets = residentAssets()) {
  const result = await Promise.allSettled(
    species.map(async (kind) => {
      if (studies.has(kind)) return;
      const root = 'models/animals/' + kind;
      const [model, map] = await Promise.all([assets.model(root + '.json'), assets.texture(root + '.webp')]);
      map.flipY = false;
      map.anisotropy = 4;
      const part = (name: string) => (model.scene.getObjectByName(name) as T.Mesh).geometry;
      studies.set(kind, { near: part('Figure'), far: part('Far'), map });
    }),
  );
  // A missing coat must not prevent other species from appearing.
  for (const [i, item] of result.entries())
    if (item.status === 'rejected') console.warn('Animal unavailable', species[i], item.reason);
  if (!studies.size) throw Error('No animal studies loaded');
}

// Immutable rig data belongs to the source mesh. Only deformed position
// and normal buffers are private to an animal.
function bindBody(source: T.BufferGeometry, rig: ReturnType<typeof neck>, kind: Species) {
  const rest = source.getAttribute('position') as T.BufferAttribute;
  const weights = new Float32Array(rest.count);
  const skull = new Float32Array(rest.count);
  for (let i = 0; i < rest.count; i++) skull[i] = rig.head(rest.getZ(i), rest.getY(i));
  for (let i = 0; i < rest.count; i++) weights[i] = rig.weight(rest.getZ(i), rest.getY(i));
  const ink = source.getAttribute('_ink');
  const fringe = new Float32Array(rest.count);
  for (let i = 0; i < rest.count; i++) {
    if (ink.getY(i) !== 6) continue;
    const z = rest.getZ(i),
      y = rest.getY(i);
    const crest = Math.min(755, 501 + 0.78 * z);
    fringe[i] = smooth(-rest.getX(i), 23, 57) * smooth(crest - y, 5, 66) * (1 - smooth(z, 300, 341));
  }
  return { weights, skull, fringe, legs: bindLegs(kind, rest.array) };
}
const bindings = new WeakMap<T.BufferGeometry, ReturnType<typeof bindBody>>();

function body(source: T.BufferGeometry, rig: ReturnType<typeof neck>, kind: Species) {
  const horse = kind === 'horse';
  // Keep UV seams invisible by rotating the baked, welded normals. Each
  // instance owns only the two mutable attributes, including across LODs.
  const geometry = new T.BufferGeometry();
  const rest = source.getAttribute('position') as T.BufferAttribute;
  const normal = source.getAttribute('normal') as T.BufferAttribute;
  const pos = rest.clone().setUsage(T.DynamicDrawUsage);
  const directions = normal.clone().setUsage(T.DynamicDrawUsage);
  geometry.setIndex(source.index);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('normal', directions);
  geometry.setAttribute('rest', rest);
  geometry.setAttribute('_ink', source.getAttribute('_ink'));
  geometry.setAttribute('uv', source.getAttribute('uv'));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 397, 0), 975);
  let binding = bindings.get(source);
  if (!binding) {
    binding = bindBody(source, rig, kind);
    bindings.set(source, binding);
  }
  const { weights } = binding;
  // A single inverse rotation cannot follow the horse's changing arc.
  // Sample fine coat grain in the sculpt frame throughout that bend.
  geometry.setAttribute('neck', new T.BufferAttribute(horse ? new Float32Array(rest.count) : weights, 1));
  return { geometry, pos, directions, ...binding, bind: rest.array, n: normal.array };
}

// Metres per sculpt unit, and metres per full walking cycle.
const scale = { cat: 0.00051, dog: 0.001, horse: 0.00234, sheep: 0.00135, pig: 0.00122, boar: 0.00146 };
const courtLeg = 21.5;
export function animal(type: Species | boolean, variant: number, staged = false) {
  const kind = typeof type === 'boolean' ? (type ? 'cat' : 'dog') : type;
  const cat = kind === 'cat',
    horse = kind === 'horse',
    sheep = kind === 'sheep';
  const swine = kind === 'boar' || kind === 'pig',
    stock = swine || horse || sheep;
  const study = studies.get(kind);
  if (!study) throw new Error('Animal studies are not loaded');
  const { mat, comb } = coatMaterial(kind, variant, study.map);
  const rig = neck(kind);
  const gait = walkRig(kind, scale[kind]);
  const bow = horse ? null : grazing(kind);
  let near: ReturnType<typeof body> | undefined, far: ReturnType<typeof body> | undefined;
  const mesh = new T.Mesh(study.near, mat);
  mesh.scale.setScalar(scale[kind]);
  mesh.name = kind;
  let close = true;
  const pose = (stride: number, t: number, moving: number, sniff: number, look: number, distance = 0, ducal = false, turnRate = 0) => {
    // Projected size, with hysteresis to avoid flicker at the boundary.
    close = distance < (cat ? 4.3 : horse ? 5.4 : 6) * (close ? 1.1 : 1);
    const { geometry, pos, directions, weights, skull, fringe, bind, n, legs } = close
      ? (near ??= body(study.near, rig, kind))
      : (far ??= body(study.far, rig, kind));
    mesh.geometry = geometry;
    const profile = walks[kind];
    const phase = stride / profile.stride;
    const sway = Math.sin(tau * phase) * moving;
    // Move over the supporting foot. The pelvis settles at hind contact
    // and the withers settle later, with a short compression after impact.
    const load = (f: number) => {
      const wave = Math.cos(2 * tau * (f - .061));
      return wave * (.84 + .16 * wave);
    };
    const rear = phase + profile.lead;
    const roll = -Math.sin(tau * (phase - .02)) * moving * profile.sway;
    const hip = -Math.sin(tau * (rear - .02)) * moving * profile.sway;
    const breath = 2 * Math.sin(t * 3.1) * (1 - moving) - moving * 3;
    const shoulderY = breath - profile.heave * load(phase) * moving;
    const pelvisY = breath - profile.heave * load(rear) * moving;
    gait.update(phase, moving, shoulderY, roll, turnRate, pelvisY, hip);
    const joints = gait.frames;
    // Keep the court posture through the weight shift.
    const carriage = ducal ? 0.145 : 0;
    const leg = ducal ? courtLeg : 0; // roughly 5.3 cm at court scale
    // The nose moves down as weight goes onto the outstretched foreleg.
    const nod = (1 - sniff) * (1 - moving) * .026 * Math.sin(t * 2.7) +
      moving * (profile.dip + profile.nod * Math.cos(2*tau*(phase-.106)));
    // A small forward weight shift for horses. The withers, neck and
    // skull rotate together by at most eight degrees. Only the ribs
    // and upper legs blend into the planted part of the body.
    const lean = horse ? sniff * .14 : 0;
    const leanCos = Math.cos(lean), leanSin = Math.sin(lean);
    if (sniff) bow?.update(sniff);
    const turn = look * (horse ? .29 - .16 * sniff : stock ? .29 - .1 * sniff : .42 - .26 * sniff);
    rig.update(nod - carriage, turn);
    const r = rig.frames;
    // Inverse of the mid-neck frame. This makes the fine grain follow
    // the bend without inheriting longitudinal strain from the skin.
    const m = 64 * 6,
      c0 = r[m],
      s0 = r[m + 1],
      cy0 = r[m + 4],
      sy0 = r[m + 5];
    comb.set(
      cy0,
      0,
      sy0,
      -sy0 * rig.z0,
      -sy0 * s0,
      c0,
      -cy0 * s0,
      s0 * (r[m + 2] - (1 - cy0) * rig.z0) - c0 * r[m + 3],
      sy0 * c0,
      s0,
      cy0 * c0,
      c0 * ((1 - cy0) * rig.z0 - r[m + 2]) - s0 * r[m + 3],
      0,
      0,
      0,
      1,
    );
    const earFlick = Math.pow(Math.max(0, Math.sin(t * 1.92)), 12);
    for (let i = 0; i < bind.length; i += 3) {
      let x = bind[i],
        y = bind[i + 1],
        z = bind[i + 2];
      let nx = n[i],
        ny = n[i + 1],
        nz = n[i + 2];
      const ear = stock
        ? 0
        : cat
          ? smooth(y, 588, 695) * smooth(Math.abs(x), 60, 101)
          : smooth(Math.abs(x), 107, 141) * (1 - smooth(y, 520, 682)) * smooth(z, 244, 305);
      const impulse = cat ? earFlick * (x > 0 ? -26 : 11) : sway * 16 + Math.sin(2 * t) * 4;
      x += ear * impulse;
      z += ear * (cat ? 14 * earFlick : -9 * sniff - 12 * sway);
      const tail = stock ? smooth(-z, 300, 372) : smooth(-z, 340, cat ? 454 : 590);
      const index = i / 3;
      const limb = legs.weight[index];
      if (limb > 0) {
        const k = 6 * legs.bone[index], t = legs.mix[index];
        const c = joints[k] + t*(joints[k+6]-joints[k]);
        const s = joints[k+1] + t*(joints[k+7]-joints[k+1]);
        const dz = joints[k+2] + t*(joints[k+8]-joints[k+2]);
        const dy = joints[k+3] + t*(joints[k+9]-joints[k+3]);
        const dx = joints[k+4] + t*(joints[k+10]-joints[k+4]);
        const spread = horse ? (z < 0 ? (x > 0 ? 19 : -19) : (x > 0 ? 40 : -26)) : 0;
        const brace = spread * (1 - moving) * (1 - .68 * smooth(y, 35, 295));
        const baseZ = z, baseN = nz;
        z += limb * (c*z + s*y + dz + brace);
        y += limb * (c*y - s*baseZ + dy);
        x += limb * dx;
        nz += limb * (c*nz + s*ny);
        ny += limb * (c*ny - s*baseN);
      }
      const front = legs.along[index];
      const slide = legs.muscle[index] * gait.slide[legs.bone[index] >> 2];
      z += slide;
      // Lower the loaded side of the barrel and lift the free side.
      // Limit the roll to the torso so the head remains level.
      const tilt = (hip + front * (roll - hip)) * profile.tilt / profile.sway;
      const barrel = 1 - smooth(Math.abs(bind[i+2]), 212, 342);
      y += (1 - limb) * (pelvisY + front * (shoulderY - pelvisY)
        - barrel * tilt * bind[i] / 128) + slide*.19;
      nx += barrel * tilt * ny / 128;
      x += (1 - limb) * (hip + front * (roll - hip));
      if (lean) {
        const weight = smooth(bind[i + 2], -185, 30) * smooth(bind[i + 1], 98, 380);
        const forward = z - 130, up = y - 445;
        z += weight * (27 * sniff + (leanCos - 1) * forward + leanSin * up);
        y += weight * ((leanCos - 1) * up - leanSin * forward);
        const oldZ = nz;
        nz += weight * ((leanCos - 1) * nz + leanSin * ny);
        ny += weight * ((leanCos - 1) * ny - leanSin * oldZ);
      }
      if (bow && sniff && bind[i+1]>98) {
        const h = bind[i + 1] - bow.height;
        const section = (bind[i + 2] + bow.slope * h - firstSection) * .25;
        if (section > 0) {
          const j = Math.min(lastRow - 1, Math.floor(section)), u = section - j;
          const r = bow.rows, k = 4*j;
          const b = r[k+1], d = r[k+3];
          const db = r[k+5] - b, dd = r[k+7] - d;
          const dz = r[k+4] - r[k] + db*h, dy = r[k+6] - r[k+2] + dd*h;
          // A cross-section through the neck can also intersect a foreleg.
          // Fade the offset out above the feet, including its derivative.
          const t = Math.min(1,(bind[i+1]-98)/93);
          const fade = t*t*(3-2*t), grad = 6*t*(1-t)/93;
          const forward = r[k] + b*h + dz*u, lift = r[k+2] + d*h + dy*u;
          z += fade * forward;
          y += fade * lift;
          // Inverse transpose of the profile deformation. Preserve
          // the smooth lighting on the throat as the skin compresses.
          const zz = 1 + fade*.25*dz, zy = fade*(b + u*db + .25*bow.slope*dz) + grad*forward;
          const yy = 1 + fade*(d + u*dd + .25*bow.slope*dy) + grad*lift, yz = fade*.25*dy;
          const inv = 1 / (zz*yy - zy*yz);
          const normalZ = (yy*nz - yz*ny)*inv;
          ny = (zz*ny - zy*nz)*inv;
          nz = normalZ;
        }
      }
      const w = weights[i / 3];
      if (w > 0) {
        const h = skull[i / 3],
          a = h * rig.skull[0],
          b = h * rig.skull[1];
        const dz = z - rig.skull[2],
          dy = y - rig.skull[3];
        z += a * dz + b * dy;
        y += a * dy - b * dz;
        const oldN = nz;
        nz += a * nz + b * ny;
        ny += a * ny - b * oldN;
        const j = Math.min(127, Math.floor(w)),
          k = 6 * j,
          q = w - j;
        const c = r[k] + q * (r[k + 6] - r[k]),
          s = r[k + 1] + q * (r[k + 7] - r[k + 1]);
        const tz = r[k + 2] + q * (r[k + 8] - r[k + 2]),
          ty = r[k + 3] + q * (r[k + 9] - r[k + 3]);
        const cy = r[k + 4] + q * (r[k + 10] - r[k + 4]),
          sy = r[k + 5] + q * (r[k + 11] - r[k + 5]);
        const forward = c * z + s * y + tz - rig.z0;
        y = c * y - s * z + ty;
        z = rig.z0 + cy * forward - sy * x;
        x = cy * x + sy * forward;
        const nf = c * nz + s * ny;
        ny = c * ny - s * nz;
        nz = cy * nf - sy * nx;
        nx = cy * nx + sy * nf;
      }
      // Let the free ends of the mane fall back toward gravity as the
      // crest rotates. Keep the roots and the forelock against the skin.
      const lock = fringe[i / 3];
      if (lock > 0) {
        y -= lock * lean * 9;
        z += lock * (lean * 4 + moving * 3 * Math.sin(t * 4.2));
        x -= lock * (lean * 3 + moving * 1.8 * Math.sin(t * 3.1));
      }
      if (horse && tail > 0) {
        // The dock scarcely moves. The free hair follows the hips with
        // a delay, lifting slightly during an occasional sideways flick.
        const u = T.MathUtils.clamp((526 - y) / 335, 0, 1);
        const lag = 1.85 * u;
        const flick = Math.pow(Math.max(0, Math.sin(t * 1.14 - lag * 0.31)), 6);
        const swing =
          Math.sin(t * 1.8 - lag) * 13 +
          Math.sin(t * 5.6 - lag) * flick * 67 +
          Math.sin(tau * phase - lag) * moving * 17;
        const free = u * smooth(-z, 302, 344);
        x += free * swing;
        y += (free * swing * swing) / 610;
        z -= free * (6 + 15 * flick + 6 * moving);
        ny += ((nx * swing) / 335) * free;
      } else if (tail > 0) {
        const a = t * (cat ? 1.4 : stock ? 2.4 : 3.3) - tail * 1.4;
        x += tail * ((stock ? 14 : cat ? 42 : 55) * Math.sin(a)
          + moving * (stock ? 7 : 26) * Math.sin(tau * rear - 1.7 * tail));
        if (cat) z += tail * Math.cos(a) * Math.max(0, y - 510) * 0.12;
        else if (!stock) y += tail * (21 * Math.sin(a * 0.76) + 29 * moving);
      }
      // Extend the legs above the hoof and below the barrel. Use rest
      // coordinates so a lowered muzzle moves with the body, as does the tail.
      if (leg) {
        const f = T.MathUtils.clamp((bind[i + 1] - 42) / 218, 0, 1);
        y += leg * f * f * (3 - 2 * f);
        ny /= 1 + (leg * 6 * f * (1 - f)) / 218;
      }
      directions.setXYZ(i / 3, nx, ny, nz);
      pos.setXYZ(i / 3, x, y, z);
    }
    pos.needsUpdate = true;
    directions.needsUpdate = true;
  };
  if (!staged) pose(0, 0, 0, 0, 0);
  return { mesh, pose, contacts: gait.contacts };
}

type Habitat = {
  folds?: Fold[];
  streets: { pts: T.Vector2[]; w: number; kind: string }[];
  ground: (x: number, z: number) => number;
  safe: (x: number, z: number, held?: boolean) => boolean;
  visible: (eye: T.Vector3, feet: T.Vector3) => boolean;
};

function shadow() {
  const n = 32,
    pixels = new Uint8Array(n * n * 4);
  for (let k = 0; k < n * n; k++) {
    const r2 = (((k % n) - 15.5) ** 2 + (Math.floor(k / n) - 15.5) ** 2) / 240;
    pixels[k * 4 + 3] = Math.round(146 * Math.max(0, 1 - r2) ** 2);
  }
  const map = new T.DataTexture(pixels, n, n);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}

export function laneAnimals(scene: T.Scene, h: Habitat) {
  const random = rng(35809);
  // A few familiar haunts, then distribute the rest along the registered lanes.
  const homes: Home[] = [
    { x: 381.3, z: -217.7, kind: 'cat' },
    { x: 396, z: -228.1, kind: 'dog' },
    { x: -34, z: -160, kind: 'dog' },
    { x: -46, z: -170, kind: 'cat' },
  ];
  for (const s of h.streets) {
    if (s.kind !== 'lane' || s.w < 1.7) continue;
    for (let j = 1; j < s.pts.length; j++) {
      const a = s.pts[j - 1],
        b = s.pts[j],
        len = a.distanceTo(b);
      for (let u = random() * 24; u < len; u += 24) {
        const { x, y: z } = a.clone().lerp(b, u / len);
        if (homes.every((p) => (x - p.x) ** 2 + (z - p.z) ** 2 > 27 * 27))
          homes.push({ x, z, kind: random() < 0.6 ? 'cat' : 'dog' });
      }
    }
  }
  homes.push(...pastures(h.folds ?? []));
  // Keep the animated meshes bounded regardless of the size of the town.
  const shade = shadow();
  const create = (kind: Species, i: number) => {
    const { mesh, pose } = animal(kind, i, true);
    const patch = new T.Mesh(new T.PlaneGeometry(0.83, 1.69).rotateX(-Math.PI / 2), shade);
    patch.scale.setScalar(scale[kind] * 1000 * (kind === 'horse' ? 0.81 : 1));
    const group = new T.Group();
    group.add(mesh, patch);
    group.visible = false;
    scene.add(group);
    return {
      kind,
      coat: i % 3,
      group,
      unobstructed: false,
      pose,
      patch,
      home: -1,
      heading: 0,
      yaw: 0,
      t: 0,
      step: 0,
      stride: 0,
      offset: 0,
      goal: 0,
      turnRate: 0,
      walk: 0,
      pause: 0,
      run: 0,
      speed: 0,
      check: 0,
      elapsed: 0,
    };
  };
  const pool: ReturnType<typeof create>[] = [];
  const pace = { cat: 0.37, dog: 0.65, pig: 0.41, horse: 0.84, sheep: 0.48, boar: 0.9 };
  const reach = { cat: 0.37, dog: 0.72, pig: 0.66, horse: 1.39, sheep: 0.77, boar: 0.87 };
  const clear = (kind: Species, x: number, z: number, yaw: number, mount?: Home['held']) => {
    const held = !!mount;
    if (!h.safe(x, z, held)) return false;
    if (kind === 'cat' || kind === 'dog') return true;
    const extent = reach[kind] * (mount?.size ?? 1);
    const dx = Math.sin(yaw) * extent,
      dz = Math.cos(yaw) * extent;
    return h.safe(x + dx, z + dz, held) && h.safe(x - dx * 0.81, z - dz * 0.81, held);
  };
  let next = 0;
  const lastEye = new T.Vector3();
  const view = new T.Frustum(), projection = new T.Matrix4(), bounds = new T.Sphere();
  const update = (dt: number, camera: T.Camera) => {
    const eye = camera.position;
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    next -= dt;
    if (next <= 0 || lastEye.distanceToSquared(eye) > 16) {
      lastEye.copy(eye);
      next = 0.6;
      const near: { i: number; d: number }[] = [];
      for (let i = 0; i < homes.length; i++) {
        const { x, z } = homes[i];
        const d = (x - eye.x) ** 2 + (z - eye.z) ** 2;
        if (d < 29 ** 2) near.push({ i, d });
      }
      near.sort((a,b) => a.d - b.d);
      near.length = Math.min(near.length, 8);
      for (const a of pool)
        if (!near.some((p) => p.i === a.home)) {
          a.home = -1;
          a.group.visible = false;
        }
      for (const { i } of near) {
        if (pool.some((a) => a.home === i)) continue;
        const { kind, x, z, held } = homes[i];
        if (!studies.has(kind)) continue;
        let yaw = held?.yaw ?? random() * tau;
        for (let j = 0; !held && j < 3 && !clear(kind, x, z, yaw); j++) yaw += Math.PI / 2;
        if (!clear(kind, x, z, yaw, held)) continue;
        let a = pool.find((a) => a.kind === kind && a.home < 0 && (!held || held.coat === a.coat));
        if (!a) {
          a = create(kind, held?.coat ?? pool.filter((b) => b.kind === kind).length);
          pool.push(a);
        }
        // A pooled coat can be reused at another site. Set size anew,
        // including the ground shadow, without scaling the world position.
        const herd = kind === 'sheep' || kind === 'pig' || kind === 'boar';
        const size = herd ? .84 + ((i * 37) % 17) * .01 : 1;
        a.group.scale.setScalar(held?.size ?? size);
        a.home = i;
        a.heading = a.yaw = yaw;
        a.elapsed = 1;
        a.check = a.step = a.stride = a.offset = a.goal = a.turnRate = a.walk = 0;
        a.run = 0;
        a.pause = held ? 1.8 + random() * 5 : random() * (kind === 'boar' ? .9 : 1.8);
        a.speed = 0;
        a.group.position.set(x, h.ground(x, z), z);
        a.t = random() * 20;
      }
      for (const a of pool) if (a.home >= 0) a.unobstructed = h.visible(eye, a.group.position);
      pool.sort((a,b) => a.group.position.distanceToSquared(eye) - b.group.position.distanceToSquared(eye));
    }
    let detailed = 0;
    for (const a of pool) {
      if (a.home < 0) continue;
      const p = a.group.position,
        home = homes[a.home];
      a.t += dt;
      if (a.run <= 0) a.pause -= dt;
      const wild = a.kind === 'boar';
      const mount = home.held;
      const confined = home.radius !== undefined || !!home.held;
      const radius = home.radius ?? 5;
      const close = p.distanceToSquared(eye) < (wild ? 30 : 4);
      if (mount) {
        // The lead is fixed in the yard. Only the heading rotates when
        // the horse reaches an end and steps around to face the other.
        if (a.pause <= 0 && a.offset === a.goal) {
          a.goal = a.offset === 0 ? mount.lead : 0;
          a.heading = mount.yaw + (a.goal < a.offset ? Math.PI : 0);
          a.check = 0;
        }
      } else if (a.run <= 0 && (a.pause <= 0 || (close && !confined))) {
        const far = (home.x - p.x) ** 2 + (home.z - p.z) ** 2 > (radius * .66) ** 2;
        const away = Math.atan2(p.x - eye.x, p.z - eye.z);
        const homeward = Math.atan2(home.x - p.x, home.z - p.z);
        const desired = far ? homeward : close ? away : a.yaw;
        // Long, gently curving foraging walks. Near the edge of the
        // wood, turn across the visitor's path instead of into them.
        a.heading = desired + (random() - .5) * (far || close ? 1.2 : wild ? 2.3 : 4.8);
        if (wild && close && Math.cos(a.heading-away) < 0)
          a.heading = away + Math.sign(Math.sin(homeward-away) || 1) * 1.35;
        a.run = wild ? 3.8 + random() * 4.6 :
          confined ? Math.min(3, radius) * (.83 + random() * .81) : 2.4 + random() * 4;
        a.pause = wild ? .65 + random() * 1.65 : (confined ? 3.6 : 1.3) + random() * 4;
        a.check = 0;
      }
      const gap = a.heading - a.yaw;
      const delta = mount ? gap : Math.atan2(Math.sin(gap), Math.cos(gap));
      const previousYaw = a.yaw;
      const turn = dt * (wild ? 1.65 : confined ? 1.28 : 2.6);
      const yaw = mount && Math.abs(delta) <= turn ? a.heading : a.yaw + T.MathUtils.clamp(delta, -turn, turn);
      if (!confined || yaw === previousYaw || clear(a.kind, p.x, p.z, yaw, mount)) a.yaw = yaw;
      else if (mount) {
        // If the turn is obstructed, wait on this spot. Never slide
        // along the tether with the body facing the wrong way.
        a.heading = a.yaw;
        a.goal = a.offset;
        a.pause = 3;
      }
      else {
        a.heading = a.yaw - Math.sign(delta) * 1.27;
        a.run = 0;
      }
      const turning = Math.abs(delta) > .68;
      if (!turning) a.run -= dt;
      const remaining = Math.abs(a.goal - a.offset);
      const paceLimit = pace[a.kind] * (close && !confined ? 1.33 : 1);
      const target = mount
        ? (a.yaw === a.heading ? Math.min(.8, Math.sqrt(3 * remaining)) : 0)
        : a.run > 0 && !turning ? paceLimit : 0;
      a.speed = T.MathUtils.damp(a.speed, target, 8, dt);
      const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
      a.check -= dt;
      if (a.speed > .01 && a.check <= 0) {
        const ahead = mount ? Math.min(.24, remaining) :
          confined ? Math.min(.15 + a.speed * .18, radius * .5) : reach[a.kind];
        const x = p.x + dx * ahead, z = p.z + dz * ahead;
        const crowded = confined && pool.some(b => b !== a && b.home >= 0 &&
          (b.group.position.x - x) ** 2 + (b.group.position.z - z) ** 2 < (reach[a.kind] + reach[b.kind]) ** 2);
        const outside = confined && (x - home.x) ** 2 + (z - home.z) ** 2 > radius ** 2;
        if (crowded || outside || !clear(a.kind, x, z, a.yaw, mount)) {
          a.speed = a.run = 0;
          a.pause = mount ? 2 : .4;
          if (mount) a.goal = a.offset;
          else a.heading = outside ? Math.atan2(home.x-p.x, home.z-p.z) : a.yaw + 2 + random()*2;
        }
        a.check = .13;
      }
      let ds = a.speed * dt;
      // The look-ahead can cross a narrow root or the edge of a fence.
      // Verify the actual next position before advancing livestock.
      if (confined && !mount && ds && !h.safe(p.x + dx * ds, p.z + dz * ds)) {
        a.speed = a.run = ds = 0;
        a.pause = .4;
        a.heading = Math.atan2(home.x - p.x, home.z - p.z);
      }
      if (mount) {
        ds = a.yaw === a.heading ? Math.min(ds, remaining) : 0;
        if (ds > 0 && ds === remaining) {
          a.offset = a.goal;
          a.pause = 4 + random() * 7;
          a.speed = 0;
        } else {
          a.offset += Math.sign(a.goal - a.offset) * ds;
        }
        p.x = home.x + Math.sin(mount.yaw) * a.offset;
        p.z = home.z + Math.cos(mount.yaw) * a.offset;
      } else {
        p.x += dx * ds;
        p.z += dz * ds;
      }
      a.step += ds;
      const rotation = a.yaw - previousYaw;
      const strideLength = walks[a.kind].stride * a.group.scale.z;
      const pivot = Math.abs(rotation) * strideLength * .85;
      const advance = ds + pivot;
      a.stride += advance / a.group.scale.z;
      a.turnRate = T.MathUtils.damp(a.turnRate, advance ? rotation * strideLength / advance : 0, 12, dt);
      p.y = h.ground(p.x, p.z);
      // Test every frame, including immediately after turning the camera.
      // Pad the whole rig and its shadow. Keep locomotion and route time
      // current even when no vertices need to move.
      const size = scale[a.kind] * a.group.scale.z;
      bounds.center.copy(p).y += 397 * size;
      bounds.radius = 1150 * size + .2;
      const wasVisible = a.group.visible;
      a.group.visible = a.unobstructed && view.intersectsSphere(bounds);
      if (!a.unobstructed) continue;
      a.group.rotation.y = a.yaw;
      // Keep the two closest visible animals in full detail in a flock.
      const dist = p.distanceTo(eye);
      a.elapsed += dt;
      if (dist > 10 && a.elapsed < 0.08 && (wasVisible || !a.group.visible)) continue;
      a.elapsed = 0;
      // Forward steps and turns both advance the walk cycle.
      a.walk = T.MathUtils.damp(a.walk, Math.min(1, advance / Math.max(.00001, dt * pace[a.kind] * .65)), 14, dt);
      const walk = a.walk;
      if (!a.group.visible) continue;
      const span = size * 195;
      const slope =
        (h.ground(p.x + dx * span, p.z + dz * span) - h.ground(p.x - dx * span, p.z - dz * span)) / (span * 2);
      const cross = dist < 10 ? (h.ground(p.x + dz*span, p.z - dx*span) -
        h.ground(p.x - dz*span, p.z + dx*span)) / (span*2) : 0;
      a.patch.rotation.z = Math.atan(cross);
      a.group.children[0].rotation.z = a.patch.rotation.z;
      a.patch.rotation.x = -Math.atan(slope);
      a.patch.position.y = 0.025;
      a.group.children[0].rotation.x = a.patch.rotation.x;
      // Court horses lean forward less often.
      const ducal = home.held?.ducal ?? false;
      const dip = ducal
        ? smooth(Math.sin(a.t * 0.51), 0.56, 1)
        : smooth(Math.sin(a.t * (confined ? 0.69 : 1.15)), -0.45, 0.91);
      a.pose(
        a.stride,
        a.t,
        walk,
        (1 - walk) * dip,
        Math.sin(a.t * 1.18) * (0.84 - 0.6 * walk),
        dist < 6.6 && detailed++ >= 2 ? 10 : dist,
        ducal,
        a.turnRate,
      );
    }
  };
  const debug = () =>
    pool
      .filter((a) => a.home >= 0)
      .map((a) => ({
        kind: a.kind,
        coat: a.coat,
        home: homes[a.home],
        cat: a.kind === 'cat',
        position: a.group.position,
        visible: a.unobstructed,
        inView: a.group.visible,
        step: a.step,
        yaw: a.yaw,
        speed: a.speed,
        stride: a.stride,
      }));
  return { update, debug, homes };
}
