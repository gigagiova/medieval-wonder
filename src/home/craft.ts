import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V = [number, number, number];
export const pi = Math.PI,
  tau = 2 * pi;
export const vec = (...p: V) => new T.Vector3(...p);
export const group = (root: T.Object3D, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new T.Group();
  root.add(g);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
};
export type Finish = T.MeshStandardMaterial;
export type Draw = CanvasRenderingContext2D;
export function palette(refresh: () => void) {
  const loader = new T.TextureLoader();
  const maps = new Map<string, T.Texture>();
  const material = (color: number, pattern?: string, metalness = 0, roughness = 0.86) => {
    let map = pattern ? maps.get(pattern) : undefined;
    if (pattern && !map) {
      map = loader.load('./textures/' + pattern + '.webp', refresh);
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.colorSpace = T.SRGBColorSpace;
      maps.set(pattern, map);
    }
    return new T.MeshStandardMaterial({ color, map: map ?? null, roughness, metalness });
  };
  function painted(draw: (c: Draw) => void, metalness = 0.08) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const c = canvas.getContext('2d')!;
    draw(c);
    const pixels = c.getImageData(0, 0, 512, 512);
    let seed = 12;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = (seed / 4294967296) * 31 - 15;
      for (let j = i; j < i + 3; j++) pixels.data[j] += noise;
    }
    c.putImageData(pixels, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.003, metalness, roughness: 0.68 });
  }
  const weave = (base: string, ink: string) =>
    painted((c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      for (const y of [24, 38, 113, 126, 385, 398, 473, 487]) {
        c.fillStyle = ink;
        c.fillRect(0, y, 512, 5);
      }
      for (const y of [78, 437, 258])
        for (let i = 0; i < 8; i++) {
          c.save();
          c.translate(i * 64 + 32, y);
          c.rotate(pi / 4);
          c.fillStyle = ink;
          c.fillRect(-21, -21, 42, 42);
          c.fillStyle = base;
          c.fillRect(-15, -15, 30, 30);
          c.fillStyle = ink;
          c.fillRect(-6, -6, 12, 12);
          c.restore();
        }
      for (let i = 0; i < 512; i += 3) {
        c.fillStyle = '#15080335';
        c.fillRect(i, 0, 1, 512);
        c.fillStyle = '#ffeac339';
        c.fillRect(0, i, 512, 1);
      }
    });
  // Figured silk. Two confronting birds inside a pearl roundel and a tree.
  const silk = painted((c) => {
    c.fillStyle = '#183936';
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    const disc = (x: number, y: number, r: number, col: string) => {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fillStyle = col;
      c.fill();
    };
    const ochre = '#d49b4c',
      cream = '#ffe1a6',
      wine = '#762e23',
      indigo = '#173138';
    disc(0, 0, 247, ochre);
    disc(0, 0, 242, indigo);
    disc(0, 0, 234, wine);
    disc(0, 0, 210, ochre);
    disc(0, 0, 207, indigo);
    for (let j = 0; j < 48; j++) {
      c.rotate(tau / 48);
      disc(0, 222, 8, cream);
      disc(0, 222, 3, ochre);
    }
    for (const k of [1, -1]) {
      c.save();
      c.scale(k, 1);
      c.fillStyle = ochre;
      c.fill(
        new Path2D('M 0 140 L 0 -165 Q 36 -145 4 -114 Q 25 -139 47 -122 Q 38 -98 6 -104 L 6 128 L 47 154 L 0 154Z'),
      );
      c.fillStyle = cream;
      c.fill(
        new Path2D(
          'M 19 -63 L 48 -71 C 96 -114 115 -71 101 -30 Q 91 0 140 6 Q 162 11 189 -38 Q 191 65 117 74 Q 62 84 43 42 Q 27 2 65 -32 Q 80 -68 54 -56 Z',
        ),
      );
      disc(69, -68, 6, indigo);
      disc(68, -68, 2, cream);
      c.fillStyle = wine;
      c.fill(new Path2D('M 55 27 Q 66 -4 112 17 Q 151 31 168 8 Q 149 64 97 58 Q 58 58 55 27 Z'));
      for (let j = 0; j < 5; j++) {
        disc(74 + j * 15, 26 + 12 * Math.sin(j * 0.9), 6, ochre);
        disc(74 + j * 15, 26 + 12 * Math.sin(j * 0.9), 2, cream);
      }
      c.strokeStyle = ochre;
      c.lineWidth = 6;
      c.stroke(
        new Path2D(
          'M 73 65 L 72 101 L 53 111 M 98 66 L 98 103 L 83 111 M 24 119 Q 91 106 148 121 M 88 -87 Q 118 -148 156 -65 Q 168 -24 136 -31 Q 114 -45 137 -57',
        ),
      );
      for (const y of [-199, 199]) {
        disc(201, y, 30, ochre);
        disc(201, y, 23, wine);
        for (let i = 0; i < 8; i++) disc(201 + 13 * Math.cos((i * pi) / 4), y + 13 * Math.sin((i * pi) / 4), 5, cream);
      }
      c.restore();
    }
    for (let i = -256; i < 256; i += 2) {
      c.fillStyle = '#f5bb7522';
      c.fillRect(i, -256, 1, 512);
      c.fillStyle = '#27161130';
      c.fillRect(-256, i, 512, 1);
    }
  });
  silk.roughness = 0.54;
  const timber = painted((c) => {
    c.fillStyle = '#cca273';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 680; i++) {
      const y = i * 0.76;
      c.beginPath();
      c.moveTo(0, y);
      for (let j = 0; j <= 128; j++) {
        const x = j * 4,
          curve = 6 * Math.sin((x * tau) / 512 + y * 0.06) + 1.7 * Math.cos((x * 3 * tau) / 512 + i * 0.16);
        c.lineTo(x, y + curve + 19 * Math.exp(-(((x - 173) / 58) ** 2 + ((y - 94) / 24) ** 2)));
      }
      c.strokeStyle = i % 4 ? '#441c0933' : '#ffdf9d62';
      c.lineWidth = 0.35 + 0.46 * (1 + Math.sin(i * 4));
      c.stroke();
    }
  });
  timber.bumpScale = 0.00048;
  const beam = (tint: number) => {
    const b = timber.clone();
    b.color.setHex(tint);
    b.roughness = 0.81;
    return b;
  };
  const metal = (color: number, shine: number) => {
    const b = material(color, undefined, 0.56, shine);
    b.bumpMap = timber.map;
    b.bumpScale = 0.0008;
    return b;
  };
  return {
    material,
    painted,
    weave,
    silk,
    oak: beam(0xb68458),
    wood: beam(0xefd4a6),
    dark: beam(0x856042),
    hide: material(0x95462c, 'fabric/leather_d'),
    iron: metal(0x524541, 0.55),
    gold: metal(0xffb955, 0.32),
    silver: metal(0xf1e5d1, 0.39),
    red: material(0x842c1b),
    blue: material(0x20505d),
    bone: material(0xfbeacc),
    clay: material(0xc97c4a),
    black: material(0x342a29),
    stone: material(0xc1b0a0, 'plaster_a'),
    lime: material(0xf1dbb4, 'plaster_a'),
    rubble: material(0xe1c6ad, 'rubble_a'),
    linen: material(0xfff3d6, 'fabric/linen_d'),
    wine: weave('#8d3024', '#f2bd72'),
    sea: weave('#21484d', '#ddb965'),
  };
}
export type Palette = ReturnType<typeof palette>;
export function add(g: T.Object3D, mat: Finish, geo: T.BufferGeometry, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat);
  g.add(mesh);
  mesh.position.set(x, y, z);
  return mesh;
}
export function box(g: T.Object3D, m: Finish, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
  if (m.map && (!m.bumpMap || m.bumpScale === 0.00048)) {
    const { normal: n, position: p, uv } = geo.attributes;
    const scale = 1 / Math.min(2.2, Math.max(0.25, Math.max(w, h, d)));
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i);
      const v = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i);
      const vertical = h > w && h > d;
      const offset = m.bumpMap ? x * 0.417 + y * 0.313 + z * 0.573 : 0;
      uv.setXY(i, (vertical ? v : u) * scale + 0.5, (vertical ? u : v) * scale + 0.5 + offset);
    }
  }
  return add(g, m, geo, x, y, z);
}
export function bead(g: T.Object3D, m: Finish, x: number, y: number, z: number, w: number, h = w, d = w) {
  const b = add(g, m, new T.SphereGeometry(1, w > 0.1 ? 28 : 14, w > 0.1 ? 19 : 10), x, y, z);
  b.scale.set(w, h, d);
  return b;
}
export function loop(g: T.Object3D, m: Finish, x: number, y: number, z: number, r: number, t: number) {
  return add(g, m, new T.TorusGeometry(r, t, 7, 40), x, y, z);
}
export function line(g: T.Object3D, m: Finish, r: number, ...points: V[]) {
  const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)));
  return add(g, m, new T.TubeGeometry(path, points.length === 2 ? 1 : points.length * 4, r, 7, false));
}
export function turned(g: T.Object3D, m: Finish, profile: number[][], x = 0, y = 0, z = 0) {
  return add(
    g,
    m,
    new T.LatheGeometry(
      profile.map(([a, b]) => new T.Vector2(a, b)),
      48,
    ),
    x,
    y,
    z,
  );
}
// Consolidate static pieces with the same finish. Keep the transforms of the
// individual possessions outside these batches so they can be lifted and turned.
export function batch(root: T.Group) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    buckets = new Map<Finish, T.BufferGeometry[]>();
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    // Preserve shared vertices on curved pieces. mergeGeometries requires
    // a consistent index format, including the already flat-shaded boxes.
    const g = obj.geometry as T.BufferGeometry;
    if (!g.index) {
      const count = g.attributes.position.count;
      const ids = count > 65535 ? new Uint32Array(count) : new Uint16Array(count);
      for (let i = 0; i < count; i++) ids[i] = i;
      g.setIndex(new T.BufferAttribute(ids, 1));
    }
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld));
    if (!buckets.has(obj.material)) buckets.set(obj.material, []);
    buckets.get(obj.material)!.push(g);
  });
  root.clear();
  for (const [material, parts] of buckets) add(root, material, mergeGeometries(parts));
  return root;
}

// A stitched grid with continuous normals. Use a common parameterisation on
// adjacent surfaces so the fittings follow the exact contours beneath them.
export function surface(g: T.Object3D, mat: Finish, n: number, k: number, sample: (u: number, v: number) => V) {
  const geo = new T.PlaneGeometry(1, 1, n, k);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...sample(uv.getX(i), uv.getY(i)));
  geo.computeVertexNormals();
  mat.side = T.DoubleSide;
  return add(g, mat, geo);
}
