import * as T from 'three';
import { rng } from '../builder';
import { residentAssets, type ResidentAssets } from '../people/assets';
import { coatMaterial } from './paint';

const tau = 2 * Math.PI;
const smooth = T.MathUtils.smoothstep;
type Study = { near: T.BufferGeometry; far: T.BufferGeometry; map: T.Texture };
const studies = new Map<boolean, Study>();

export async function loadAnimals(assets: ResidentAssets = residentAssets()) {
  await Promise.all(
    [true, false].map(async (cat) => {
      if (studies.has(cat)) return;
      const root = 'models/animals/' + (cat ? 'cat' : 'dog');
      const [model, map] = await Promise.all([assets.model(root + '.json'), assets.texture(root + '.webp')]);
      map.flipY = false;
      map.anisotropy = 4;
      const part = (name: string) => (model.scene.getObjectByName(name) as T.Mesh).geometry;
      studies.set(cat, { near: part('Figure'), far: part('Far'), map });
    }),
  );
}

function body(source: T.BufferGeometry) {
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
  return { geometry, pos, directions, bind: rest.array, n: normal.array };
}

export function animal(cat: boolean, variant: number) {
  const study = studies.get(cat);
  if (!study) throw new Error('Animal studies are not loaded');
  const { mat, lid, gaze } = coatMaterial(cat, variant, study.map);
  const near = body(study.near),
    far = body(study.far);
  const mesh = new T.Mesh(near.geometry, mat);
  mesh.scale.setScalar(cat ? 0.00053 : 0.001);
  let close = true;
  const pose = (stride: number, t: number, moving: number, sniff: number, look: number, distance = 0) => {
    // Projected size, with hysteresis to avoid flicker at the boundary.
    close = distance < (cat ? 4.3 : 7.6) * (close ? 1.1 : 1);
    const { geometry, pos, directions, bind, n } = close ? near : far;
    mesh.geometry = geometry;
    const phase = stride / (cat ? 0.31 : 0.585);
    const sway = Math.sin(tau * phase) * moving,
      bob = -Math.cos(2 * tau * phase) * moving * 9;
    const feet = [0, 0.5, 0.78, 0.28].map((offset) => {
      const f = (offset + phase) % 1;
      const q = Math.max(0, (f - 0.63) / 0.37);
      const lift = Math.sin(q * Math.PI) * moving;
      const travel = (f < 0.63 ? 0.315 - f : 0.63 * (smooth(q, 0, 1) - 0.5)) * 585 * moving;
      return { lift, travel };
    });
    const yaw = look * 0.5,
      pitch = sniff * 1.16 + 0.045 * Math.sin(t * 2.7) - 0.04 * sway;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const blink = 0.93 * (1 - smooth(Math.abs(((t + variant * 0.48) % 4.63) - 1.82), 0.017, 0.117));
    lid.value = blink;
    gaze.set(0.168 * look + 0.048 * Math.sin(t * 2.3), -0.075 * sniff + 0.07 * Math.sin(t * 1.29));
    const earFlick = Math.pow(Math.max(0, Math.sin(t * 1.92)), 12);
    for (let i = 0; i < bind.length; i += 3) {
      let x = bind[i],
        y = bind[i + 1],
        z = bind[i + 2];
      let nx = n[i],
        ny = n[i + 1],
        nz = n[i + 2];
      const ear = cat
        ? smooth(y, 700, 808) * smooth(Math.abs(x), 60, 101)
        : smooth(Math.abs(x), 107, 141) * (1 - smooth(y, 520, 682)) * smooth(z, 244, 305);
      const impulse = cat ? earFlick * (x > 0 ? -26 : 11) : sway * 16 + Math.sin(2 * t) * 4;
      x += ear * impulse;
      z += ear * (cat ? 14 * earFlick : -9 * sniff - 12 * sway);
      const head = smooth(z + y * 0.66, 484, 618);
      const tail = smooth(-z, 320, cat ? 425 : 590);
      const back = z < 0;
      const { lift, travel } = feet[Number(x > 0) + (back ? 2 : 0)];
      const limb = (1 - smooth(y, 220, 429)) * smooth(Math.abs(z), 65, 156) * (1 - smooth(-z, 303, 379));
      const bend = limb * smooth(y, 46, 163);
      z += limb * travel * (1 - 0.76 * smooth(y, 32, 290)) + bend * lift * (back ? 65 : -50);
      y += limb * lift * 75 + (1 - limb) * (bob + 3 * Math.sin(t * 3.1));
      x += (1 - limb) * sway * (back ? 12 : -8);
      const normalTilt = bend * ((0.49 * travel) / 165 + (back ? -0.16 : 0.16) * lift);
      ny += normalTilt * nz;
      if (head > 0) {
        const nf = nz * cp + ny * sp;
        ny += head * (ny * (cp - 1) - nz * sp);
        nz += head * (nf * cy - nx * sy - nz);
        nx += head * (nf * sy + nx * (cy - 1));
        const dz = z - 187,
          dy = y - 429,
          forward = dz * cp + dy * sp;
        y += head * (dy * (cp - 1) - dz * sp);
        z += head * (forward * cy - x * sy - dz);
        x += head * (forward * sy + x * (cy - 1));
      }
      if (tail > 0) {
        const a = t * (cat ? 2 : 4.5) - tail * 1.4;
        x += tail * (90 + moving * 52) * Math.sin(a);
        if (cat) z += tail * Math.cos(a) * Math.max(0, y - 510) * 0.22;
        else y += tail * (34 * Math.sin(a * 0.76) + 65 * moving);
      }
      directions.setXYZ(i / 3, nx, ny, nz);
      pos.setXYZ(i / 3, x, y, z);
    }
    pos.needsUpdate = true;
    directions.needsUpdate = true;
  };
  pose(0, 0, 0, 0, 0);
  return { mesh, pose };
}

type Habitat = {
  streets: { pts: T.Vector2[]; w: number; kind: string }[];
  ground: (x: number, z: number) => number;
  safe: (x: number, z: number) => boolean;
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
  const homes = [
    { x: 381.3, z: -217.7, cat: true },
    { x: 396, z: -228.1, cat: false },
    { x: -34, z: -160, cat: false },
    { x: -46, z: -170, cat: true },
  ];
  for (const s of h.streets) {
    if (s.kind !== 'lane' || s.w < 1.7) continue;
    for (let j = 1; j < s.pts.length; j++) {
      const a = s.pts[j - 1],
        b = s.pts[j],
        len = a.distanceTo(b);
      for (let u = random() * 24; u < len; u += 24) {
        const { x, y: z } = a.clone().lerp(b, u / len);
        if (homes.every((p) => (x - p.x) ** 2 + (z - p.z) ** 2 > 27 * 27)) homes.push({ x, z, cat: random() < 0.6 });
      }
    }
  }
  // Keep the animated meshes bounded regardless of the size of the town.
  const shade = shadow();
  const pool = Array.from({ length: 6 }, (_, i) => {
    const cat = i < 3,
      { mesh, pose } = animal(cat, i);
    const patch = new T.Mesh(new T.PlaneGeometry(0.83, 1.69).rotateX(-Math.PI / 2), shade);
    if (cat) patch.scale.setScalar(0.55);
    const group = new T.Group();
    group.add(mesh, patch);
    group.visible = false;
    scene.add(group);
    return {
      cat,
      group,
      pose,
      patch,
      home: -1,
      heading: 0,
      yaw: 0,
      t: 0,
      step: 0,
      pause: 0,
      run: 0,
      speed: 0,
      check: 0,
    };
  });
  let next = 0;
  const lastEye = new T.Vector3();
  const update = (dt: number, camera: T.Camera) => {
    const eye = camera.position;
    next -= dt;
    if (next <= 0 || lastEye.distanceToSquared(eye) > 16) {
      lastEye.copy(eye);
      next = 0.6;
      const near = homes
        .map(({ x, z }, i) => ({ i, d: (x - eye.x) ** 2 + (z - eye.z) ** 2 }))
        .filter((p) => p.d < 29 ** 2)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      for (const a of pool)
        if (!near.some((p) => p.i === a.home)) {
          a.home = -1;
          a.group.visible = false;
        }
      for (const { i } of near) {
        if (pool.some((a) => a.home === i)) continue;
        const { cat, x, z } = homes[i];
        const a = pool.find((a) => a.cat === cat && a.home < 0);
        if (!a || !h.safe(x, z)) continue;
        a.home = i;
        a.heading = a.yaw = random() * tau;
        a.run = 0;
        a.pause = random() * 1.8;
        a.speed = 0;
        a.group.position.set(x, h.ground(x, z), z);
        a.t = random() * 20;
      }
      for (const a of pool) if (a.home >= 0) a.group.visible = h.visible(eye, a.group.position);
    }
    for (const a of pool) {
      if (a.home < 0) continue;
      const p = a.group.position,
        home = homes[a.home];
      a.t += dt;
      a.pause -= dt;
      a.run -= dt;
      const close = p.distanceToSquared(eye) < 4;
      if (a.run <= 0 && (a.pause <= 0 || close)) {
        const far = (home.x - p.x) ** 2 + (home.z - p.z) ** 2 > 5 ** 2;
        const desired = close
          ? Math.atan2(p.x - eye.x, p.z - eye.z)
          : far
            ? Math.atan2(home.x - p.x, home.z - p.z)
            : a.yaw;
        a.heading = desired + (random() - 0.5) * (far || close ? 1.2 : 4.8);
        a.run = 2.4 + random() * 4;
        a.pause = a.run + 1.3 + random() * 4;
        a.check = 0;
      }
      const delta = Math.atan2(Math.sin(a.heading - a.yaw), Math.cos(a.heading - a.yaw));
      a.yaw += T.MathUtils.clamp(delta, -dt * 2.6, dt * 2.6);
      const target = a.run > 0 && Math.abs(delta) < 0.95 ? (a.cat ? 0.47 : 0.82) * (close ? 1.4 : 1) : 0;
      a.speed = T.MathUtils.damp(a.speed, target, 8, dt);
      const dx = Math.sin(a.yaw),
        dz = Math.cos(a.yaw);
      a.check -= dt;
      if (a.speed > 0.01 && a.check <= 0) {
        const ahead = a.cat ? 0.39 : 0.73;
        if (!h.safe(p.x + dx * ahead, p.z + dz * ahead)) {
          a.speed = a.run = 0;
          a.pause = 0.4;
          a.heading = a.yaw + 2 + random() * 2;
        }
        a.check = 0.13;
      }
      const ds = a.speed * dt;
      p.x += dx * ds;
      p.z += dz * ds;
      a.step += ds;
      p.y = h.ground(p.x, p.z);
      if (!a.group.visible) continue;
      a.group.rotation.y = a.yaw;
      const slope = (h.ground(p.x + dx * 0.26, p.z + dz * 0.26) - h.ground(p.x - dx * 0.26, p.z - dz * 0.26)) / 0.52;
      a.patch.rotation.x = -Math.atan(slope);
      a.patch.position.y = 0.025;
      a.group.children[0].rotation.x = a.patch.rotation.x;
      const walk = Math.min(1, a.speed / (a.cat ? 0.41 : 0.73));
      a.pose(
        a.step,
        a.t,
        walk,
        (1 - walk) * smooth(Math.sin(a.t * 1.64), -0.3, 0.88),
        Math.sin(a.t * 1.18) * (0.84 - 0.6 * walk),
        p.distanceTo(eye),
      );
    }
  };
  const debug = () =>
    pool
      .filter((a) => a.home >= 0)
      .map((a) => ({ cat: a.cat, position: a.group.position, visible: a.group.visible, step: a.step }));
  return { update, debug };
}
