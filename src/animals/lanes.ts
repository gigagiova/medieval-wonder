import * as T from 'three';
import { rng } from '../builder';
import { withAtmos } from '../npc/rig';
import catMesh from './cat.json';
import dogMesh from './dog.json';

const tau = 2 * Math.PI;
const smooth = T.MathUtils.smoothstep;
// Rest-space brushwork stays attached through the gait. Small strokes
// follow the direction of the coat over the spine and down the forelegs.
function coatMaterial(cat: boolean) {
  const fur = withAtmos(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  const atmos = fur.onBeforeCompile;
  fur.customProgramCacheKey = () => (cat ? 'tabby' : 'hound');
  fur.onBeforeCompile = (shader, renderer) => {
    atmos.call(fur, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
      #include <common>
      attribute vec4 brush;
      varying vec4 vBrush;`,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vBrush=brush;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      varying vec4 vBrush;`,
      )
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=vBrush.xyz;
      float a=abs(p.x);
      float sweep=smoothstep(230.,375.,p.y);
      vec3 strand=vec3(a*.28,(p.y*sweep-p.z*(1.-sweep))*.31,(p.z*sweep+p.y*(1.-sweep))*.048);
      strand.y+=.026*p.z+1.15*sin(.071*p.x);
      float nearCoat=1.-smoothstep(800.,2200.,length(vViewPosition)*${cat ? '1900.' : '1000.'});
      float bristle=(vnoise(strand)-.5)*nearCoat;
      float mask=0.;
      float blaze=0.;
      ${
        cat
          ? `
        // Tapering mackerel bars with a cheek hook and a forked brow.
        float line=p.z*.074+sin(.033*p.y+.008*a)+.000055*(p.y-495.)*(p.y-495.)+bristle*.85;
        float back=smoothstep(331.,459.,p.y+.49*a)*(1.-smoothstep(221.,292.,p.z))*smoothstep(-373.,-310.,p.z);
        mask=back*smoothstep(.08,.85,cos(line));
        mask=max(mask,(1.-smoothstep(-430.,-380.,p.z))*smoothstep(-.28,.44,cos((p.y-p.z)*.062)));
        float brow=smoothstep(644.,679.,p.y)*smoothstep(378.,452.,p.z)*(1.-smoothstep(40.,80.,a));
        mask=max(mask,brow*smoothstep(.17,.83,cos(.18*a+(p.y-656.)*.054+bristle)));
        float cheek=smoothstep(49.,76.,a)*smoothstep(389.,435.,p.z)*smoothstep(572.,617.,p.y)*(1.-smoothstep(636.,655.,p.y));
        mask=max(mask,cheek*smoothstep(-.23,.5,cos(.223*(p.y+.35*p.z)+bristle)));
        blaze=smoothstep(446.,473.,p.z)*(1.-smoothstep(600.,618.,p.y));
      `
          : `
        float brow=length(vec2((a-49.)*.65,p.y-668.+bristle*6.));
        blaze=(1.-smoothstep(7.,17.,brow))*smoothstep(401.,423.,p.z);
        mask=smoothstep(523.,560.,p.z)*smoothstep(578.,607.,p.y);
      `
      }
      vec3 base=diffuseColor.rgb;
      vec3 stroked=mix(base,base*vec3(.31,.194,.206),mask);
      stroked=mix(stroked,vec3(.88,.57,.285),blaze*.47);
      diffuseColor.rgb=mix(base,stroked*(1.+bristle*.42),vBrush.w);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight*=mix(vec3(.74,.85,1.13),vec3(1.12,1.,.88),smoothstep(-.36,.45,normal.y));
        outgoingLight+=vBrush.w*pow(max(0.,rim),3.)*vec3(.061,.074,.098)*smoothstep(-.18,.7,normal.y);
        #include <opaque_fragment>`,
      );
  };
  return fur;
}
const fur = [coatMaterial(true), coatMaterial(false)];
const coats = [
  [0xd17b3e, 0xffe1bb, 0x763620],
  [0x685858, 0xffedd0, 0x251f27],
  [0x473b39, 0xf7ddbe, 0x291e22],
  [0xb37649, 0xf4dfbf, 0x403334],
  [0xd6b08a, 0xffedce, 0x88462d],
  [0x736158, 0xe9cda6, 0x30252a],
];

// Distance along the ground drives the footfalls. Offsets for four-beat lateral walk,
// with a longer planted phase and a flexed wrist / hock on the return stroke.
export function animal(cat: boolean, variant: number) {
  const data = cat ? catMesh : dogMesh;
  const geo = new T.BufferGeometry();
  const bind = data.points;
  const pos = new T.Float32BufferAttribute(bind, 3);
  pos.setUsage(T.DynamicDrawUsage);
  const palette = [
    ...coats[(cat ? 0 : 3) + (variant % 3)],
    0xb26b62,
    0x1a1116,
    cat ? 0xd9bc65 : 0x985533,
    0xfffce1,
  ].map((c) => new T.Color(c));
  const colors = data.coat.flatMap((c, i) => {
    const y = bind[3 * i + 1];
    return palette[c]
      .clone()
      .multiplyScalar(c > 2 ? 1 : 0.66 + 0.34 * smooth(y, 50, 480))
      .toArray();
  });
  geo.setIndex(data.faces);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute(
    'brush',
    new T.Float32BufferAttribute(
      data.coat.flatMap((_, i) => [bind[3 * i], bind[3 * i + 1], bind[3 * i + 2], i < data.eyes[0] ? 1 : 0]),
      4,
    ),
  );
  const mesh = new T.Mesh(geo, fur[cat ? 0 : 1]);
  mesh.scale.setScalar(cat ? 0.00053 : 0.001);
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 397, 0), 935);
  const pose = (stride: number, t: number, moving: number, sniff: number, look: number) => {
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
    for (let i = 0; i < bind.length; i += 3) {
      let x = bind[i],
        y = bind[i + 1],
        z = bind[i + 2];
      if (blink > 0 && i >= data.eyes[0] * 3 && i < data.eyes[1] * 3) {
        y += blink * ((cat ? 641 : 646) + 0.14 * (Math.abs(x) - (cat ? 48 : 54)) - y);
      }
      const head = smooth(z + y * 0.66, 491, 708);
      const tail = smooth(-z, 320, cat ? 425 : 590);
      const back = z < 0;
      const { lift, travel } = feet[Number(x > 0) + (back ? 2 : 0)];
      const limb = (1 - smooth(y, 220, 429)) * smooth(Math.abs(z), 65, 156) * (1 - smooth(-z, 303, 379));
      const bend = limb * smooth(y, 46, 163);
      z += limb * travel * (1 - 0.76 * smooth(y, 32, 290)) + bend * lift * (back ? 65 : -50);
      y += limb * lift * 75 + (1 - limb) * (bob + 3 * Math.sin(t * 3.1));
      x += (1 - limb) * sway * (back ? 12 : -8);
      if (head > 0) {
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
      pos.setXYZ(i / 3, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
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
      );
    }
  };
  const debug = () =>
    pool
      .filter((a) => a.home >= 0)
      .map((a) => ({ cat: a.cat, position: a.group.position, visible: a.group.visible, step: a.step }));
  return { update, debug };
}
