import * as T from 'three';
import {
  add,
  batch,
  bead,
  box,
  group,
  line,
  loop,
  palette,
  pi,
  tau,
  turned,
  vec,
  surface,
  type V,
  type Finish,
} from './craft';
import { ceiling } from './ceiling';
import { possession } from './possessions';
import { collection, type Entry, type Item, type Station } from './collection';

export const views: Record<Station, [string, string, V, V]> = {
  hall: ['Our hall', 'La nostra sala', [-0.78, 1.59, 3.56], [-2.39, 1.27, -1.82]],
  table: ['At supper', 'A cena', [-1.72, 1.49, 2.24], [-1.76, 0.93, 0.28]],
  fire: ['The hearth', 'Il focolare', [-2.16, 1.42, -0.867], [-2.216, 1.046, -3.46]],
  honour: ['The place of honour', 'Il posto d’onore', [-2.74, 1.48, -1.03], [-4.8, 1.25, -1.12]],
  loom: ['By the loom', 'Al telaio', [-2.48, 1.46, 1.85], [-4.54, 1.17, 1.88]],
  desk: ['The accounts', 'I conti di casa', [3.12, 1.54, -1.75], [3.13, 0.93, -3.35]],
  bed: ['My chamber', 'La mia camera', [2.15, 1.48, 0.398], [3.038, 1.02, 2.914]],
};
export type Relic = { entry: Entry; station: Station; body: T.Group; centre: T.Vector3; size: number };
export function buildHome(refresh: () => void, statuette: T.Group) {
  const scene = new T.Scene(),
    shell = group(scene),
    m = palette(refresh);
  scene.background = new T.Color(0x211b15);
  scene.fog = new T.FogExp2(0x392c24, 0.045);
  const { wood, oak, dark, iron, gold, linen, red, lime, rubble, black, clay } = m;
  const objects: Relic[] = [],
    solids: number[][] = [];
  const solid = (x: number, z: number, w: number, d: number) =>
    solids.push([x - w / 2 - 0.21, z - d / 2 - 0.21, x + w / 2 + 0.21, z + d / 2 + 0.21]);
  function put(id: Item, size: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const body = id === 'statuette' ? statuette : possession(id, m);
    const b = new T.Box3().setFromObject(body, true),
      dims = b.getSize(vec(0, 0, 0));
    const scale = size / Math.max(dims.x, dims.y, dims.z);
    const pivot = group(scene, x, y, z, ry);
    pivot.rotation.set(rx, ry, rz, 'YXZ');
    body.position.copy(b.getCenter(vec(0, 0, 0))).multiplyScalar(-scale);
    body.scale.setScalar(scale);
    pivot.add(body);
    const station = (Object.keys(collection) as Station[]).find((k) => collection[k].some((e) => e[0] === id))!;
    const entry = collection[station].find((e) => e[0] === id)!;
    objects.push({ entry, station, body, centre: pivot.position, size });
    return pivot;
  }
  const block = (mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) =>
    box(shell, mat, x, y, z, w, h, d, r);
  // Soft contact shade under furniture and vessels. Batch all these quads.
  const shade = m.painted((c) => {
    const gradient = c.createRadialGradient(256, 256, 0, 256, 256, 254);
    for (const [offset, color] of [
      [0, '#100801ec'],
      [0.48, '#180b01b0'],
      [1, '#10070300'],
    ] as const)
      gradient.addColorStop(offset, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 512, 512);
  });
  shade.transparent = true;
  shade.depthWrite = false;
  shade.bumpMap = null;
  function shadow(x: number, y: number, z: number, w: number, d: number) {
    add(shell, shade, new T.PlaneGeometry(w, d), x, y + 0.003, z).rotation.x = -pi / 2;
  }
  // Limewash over reused coursing, with an oxblood dado. Deep shuttered lights
  // on the garden side and dark boards over the central passage.
  const tiles = m.material(0xba8969, 'brick_a');
  block(tiles, 0, -0.06, 0, 10.5, 0.12, 8.5);
  ceiling(shell, m);
  for (const s of [-1, 1]) {
    const wall = group(shell, s * 5, 0, 0, (-s * pi) / 2);
    box(wall, lime, 0, 1.55, -0.1, 8.32, 3.3, 0.2);
    box(wall, rubble, 0, 0.325, 0.017, 8.15, 0.65, 0.04);
    for (const y of [0.7, 0.8, 2.62]) box(wall, red, 0, y, 0.013, 8.12, y === 0.8 ? 0.031 : 0.084, 0.03);
    for (const z of [-2.4, 0.02, 2.48]) {
      block(oak, s * 4.9, 1.49, z, 0.18, 2.98, 0.178, 0.014);
      block(dark, s * 4.56, 2.6, z, 0.99, 0.14, 0.15).rotation.z = (-s * pi) / 4;
    }
  }
  // Worn floor edges and settled dirt below the wall plates.
  for (const z of [-3.86, 3.87]) for (const x of [-3.8, -1.3, 1.3, 3.8]) shadow(x, 0, z, 5.5, 1.08);
  for (const x of [-4.9, 4.9, 1.13]) for (const z of [-3, -1.7, 1.7, 3]) shadow(x, 0, z, 1.33, 3.25);
  block(lime, 0, 1.57, 4.12, 10.2, 3.18, 0.24);
  for (let j = 0; j < 7; j++) block(j % 2 ? oak : dark, -2.77 + j * 0.18, 1.042, 3.961, 0.177, 2.084, 0.09, 0.009);
  for (const y of [0.28, 1.79, 2.14]) block(wood, -2.23, y, 3.89, 1.54, 0.128, 0.131);
  loop(shell, iron, -1.84, 1, 3.829, 0.089, 0.012);
  const sky = m.material(0x738d95);
  sky.emissive.setHex(0x9ebed5);
  sky.emissiveIntensity = 1.58;
  block(rubble, 0, 0.525, -4.1, 10.2, 1.05, 0.25);
  block(lime, 0, 2.87, -4.1, 10.2, 0.72, 0.25);
  let start = -5.1;
  for (const x of [-3.96, -0.39, 3.22]) {
    block(lime, (start + x - 0.43) / 2, 1.78, -4.1, x - 0.43 - start, 1.46, 0.25);
    start = x + 0.43;
    block(sky, x, 1.78, -4.29, 0.94, 1.58, 0.035);
    for (const sign of [-1, 1]) {
      block(oak, x + sign * 0.43, 1.77, -4.084, 0.093, 1.53, 0.436);
      block(wood, x, 1.78 + sign * 0.742, -4, 0.982, 0.115, 0.5);
      block(iron, x + 0.19 * sign, 1.79, -4.115, 0.029, 1.42, 0.029);
    }
    block(oak, x, 1.75, -4.17, 0.85, 0.085, 0.091);
    const shutter = group(shell, x - 0.42, 1.8, -3.87, -1.15);
    for (let j = 0; j < 3; j++) box(shutter, oak, 0.076 + j * 0.144, 0, 0, 0.14, 1.34, 0.049);
    for (const y of [-0.48, 0.48]) box(shutter, dark, 0.218, y, 0.031, 0.441, 0.067, 0.039);
  }
  block(lime, 4.38, 1.78, -4.1, 1.46, 1.46, 0.25);
  function cloth(mat: Finish, x: number, y: number, z: number, w: number, h: number, ry: number, looseness = 0.065) {
    const geo = new T.PlaneGeometry(w, h, 52, 14);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w,
        v = 0.5 - p.getY(i) / h;
      p.setXYZ(
        i,
        p.getX(i) * (1 + 0.085 * v),
        p.getY(i) + 0.018 * Math.cos(17 * u) * v,
        looseness * (Math.sin(u * 29 + v) + 0.35 * Math.sin(u * 49 - 2 * v)),
      );
    }
    geo.computeVertexNormals();
    mat.side = T.DoubleSide;
    add(shell, mat, geo, x, y, z).rotation.y = ry;
  }
  for (const s of [-1, 1]) {
    const z = 2.43 * s;
    block(lime, 1.13, 1.47, z, 0.148, 2.98, 3.14);
    solid(1.13, z, 0.2, 3.14);
    for (let i = 0; i < 4; i++) block(dark, 1.13, 1.452, s * (0.88 + i), 0.234, 2.91, 0.145, 0.016);
    for (const y of [0.12, 0.88, 2.59]) block(oak, 1.13, y, z, 0.191, 0.108, 3.14);
    cloth(s === 1 ? m.wine : m.silk, 1, 1.72, z, 1.68, 1.69, -pi / 2, 0.044);
    cloth(m.wine, 1.16, 1.29, s * 0.672, 0.338, 2.44, -pi / 2);
  }
  block(oak, 1.13, 2.685, 0, 0.273, 0.234, 8.18);
  block(dark, -2.24, 2.56, -3.88, 2.14, 0.176, 0.219, 0.016);
  for (const y of [2.487, 2.632]) block(wood, -2.24, y, -3.766, 2.115, 0.014, 0.022, 0.005);
  for (let j = 0; j < 13; j++) loop(shell, oak, -3.135 + j * 0.15, 2.56, -3.763, 0.047, 0.007);
  block(black, -2.24, 1.27, -3.948, 1.91, 2.38, 0.112);
  block(rubble, -2.24, 1.27, -3.884, 1.81, 2.26, 0.046);
  for (const x of [-3.198, -1.282]) block(m.stone, x, 0.86, -3.786, 0.178, 1.72, 0.353, 0.022);
  put('tusks', 1.46, -2.24, 2.051, -3.668);
  // A smoke stain behind the cooking place, pegs and drying bunches.
  const soot = add(shell, shade, new T.PlaneGeometry(1.88, 3.55), -2.24, 1.02, -3.858);
  soot.rotation.z = -0.045;
  for (let i = 0; i < 13; i++) {
    const x = -3.135 + i * 0.15;
    bead(shell, wood, x, 2.56, -3.763, 0.024, 0.026, 0.027);
  }
  const leaf = m.material(0x827039, 'plaster_a');
  for (const side of [-1, 1]) {
    const x = -2.24 + side * 0.95;
    line(shell, m.hide, 0.008, [x, 2.54, -3.757], [x, 2.253, -3.644]);
    for (let j = 0; j < 13; j++) {
      const u = x + 0.087 * Math.sin(j * 2.85),
        z = -3.639 + 0.071 * Math.cos(j * 2.85);
      line(shell, oak, 0.004, [x, 2.35, -3.676], [u, 2.032, z]);
      if (side === 1) {
        bead(shell, m.bone, u, 1.99 + 0.131 * Math.sin(j), z, 0.037, 0.046, 0.036);
      } else {
        bead(shell, leaf, u, 2.019 + 0.093 * Math.sin(j), z, 0.026, 0.137, 0.03).rotation.z = Math.sin(j) * 0.48;
      }
    }
  }
  function bench(x: number, z: number, w: number, d: number, h: number) {
    solid(x, z, w, d);
    shadow(x, 0, z, w * 1.69, d * 2.36);
    for (const s of [-1, 1]) {
      const xx = x + s * (w / 2 - 0.109);
      for (const t of [-1, 1]) {
        const zz = z + t * (d / 2 - 0.085);
        block(oak, xx, h / 2, zz, 0.085, h, 0.085, 0.009);
        shadow(xx, 0, zz, 0.37, 0.32);
      }
      block(dark, xx, h * 0.65, z, 0.089, 0.083, d);
    }
    block(dark, x, h * 0.41, z, w - 0.103, 0.072, 0.072);
    for (const end of [-1, 1]) {
      block(oak, x, h - 0.118, z + end * (d * 0.5 - 0.08), w - 0.175, 0.106, 0.059, 0.01);
      for (const side of [-1, 1])
        bead(shell, iron, x + side * (w * 0.5 - 0.11), h - 0.124, z + end * (d * 0.5 - 0.044), 0.013);
    }
    const n = Math.ceil(d / 0.244);
    for (let j = 0; j < n; j++)
      block(wood, x, h - 0.041, z - d * 0.5 + ((j + 0.5) * d) / n, w, 0.082, d / n - 0.004, 0.009);
  }
  function bowl(x: number, y: number, z: number, r = 0.137) {
    const b = turned(
      shell,
      clay,
      [
        [0, 0],
        [0.48, 0],
        [0.95, 0.45],
        [1, 0.6],
        [0.915, 0.609],
        [0.85, 0.479],
        [0.44, 0.103],
        [0, 0.11],
      ],
      x,
      y,
      z,
    );
    b.scale.setScalar(r);
    shadow(x, y, z, r * 2.7, r * 2.7);
    loop(shell, red, x, y + 0.48 * r, z, r * 0.962, 0.005).rotation.x = pi / 2;
  }
  const tableTop = 0.785;
  bench(-1.76, 0.3, 2.62, 0.915, tableTop);
  bench(-1.76, -0.447, 2.27, 0.313, 0.442);
  block(linen, -1.79, 0.792, 0.3, 0.455, 0.012, 0.938);
  for (const side of [-1, 1]) {
    for (const offset of [0.157, 0.184]) {
      block(red, -1.79 + side * offset, 0.799, 0.3, 0.009, 0.002, 0.934);
    }
  }
  for (const z of [-0.178, 0.778]) cloth(linen, -1.79, 0.631, z, 0.443, 0.322, z > 0 ? 0 : pi, 0.012);
  put('jug', 0.426, -2.39, 0.998, 0.216, 0, 0.21);
  put('glass', 0.223, -1.99, 0.899, 0.526);
  // Keep the flat base clear of the raised linen edge and seat it on the boards.
  const loaf = put('bread', 0.421, -1.357, 0, 0.255, 0, 0.24);
  loaf.position.y = tableTop - new T.Box3().setFromObject(loaf, true).min.y;
  shadow(loaf.position.x, tableTop, loaf.position.z, 0.54, 0.51);
  put('spoon', 0.266, -1.168, 0.807, 0.566, -pi / 2, -0.39);
  for (const [x, z, r] of [
    [-2.39, 0.216, 0.424],
    [-1.99, 0.526, 0.223],
    [-1.168, 0.566, 0.27],
  ])
    shadow(x, 0.795, z, 1.16 * r, 1.16 * r);
  for (const [x, z] of [
    [-2.763, 0.562],
    [-0.826, 0.48],
    [-1.085, 0.016],
    [-2.019, 0.027],
  ])
    bowl(x, 0.786, z);
  for (let i = 0; i < 9; i++)
    bead(
      shell,
      i % 2 ? m.red : oak,
      -0.828 + 0.075 * Math.sin(i * 2.44),
      0.839 + 0.021 * Math.sin(i),
      0.478 + 0.072 * Math.cos(i * 2.44),
      0.035,
    );
  // A low open hearth, a preparation bench and a pair of storage vessels.
  block(m.stone, -2.32, 0.073, -3.398, 1.7, 0.146, 1.176, 0.041);
  solid(-2.32, -3.398, 1.7, 1.176);
  block(black, -2.32, 0.158, -3.419, 1.35, 0.039, 0.764, 0.019);
  for (let j = 0; j < 13; j++)
    bead(
      shell,
      j % 2 ? dark : black,
      -2.38 + 0.376 * Math.sin(j * 3.71),
      0.215,
      -3.39 + 0.251 * Math.cos(j * 3.71),
      0.16,
      0.097,
      0.074,
    );
  put('pot', 0.473, -2.496, 0.576, -3.39);
  loop(shell, iron, -2.496, 0.347, -3.39, 0.14, 0.019).rotation.x = pi / 2;
  for (const a of [0, tau / 3, (2 * tau) / 3]) {
    line(
      shell,
      iron,
      0.017,
      [-2.496 + 0.14 * Math.sin(a), 0.346, -3.39 + 0.14 * Math.cos(a)],
      [-2.496 + 0.214 * Math.sin(a), 0.166, -3.39 + 0.214 * Math.cos(a)],
    );
  }
  bench(-1.004, -3.452, 1.262, 0.721, 0.691);
  put('mortar', 0.335, -1.262, 0.84, -3.428);
  put('key', 0.229, -0.977, 0.704, -3.18, -pi / 2, 0.16);
  put('jar', 0.626, -3.48, 0.313, -3.333);
  bowl(-0.685, 0.692, -3.587);
  shadow(-3.48, 0, -3.333, 1, 1);
  for (const [x, z, r] of [
    [-1.262, -3.428, 0.408],
    [-0.977, -3.18, 0.259],
  ])
    shadow(x, 0.692, z, r, r * 0.77);
  for (let i = 0; i < 11; i++)
    line(
      shell,
      i % 2 ? oak : dark,
      0.069,
      [-4.488, 0.084 + i * 0.049, -3.62],
      [-3.95, 0.107 + i * 0.047, -3.204 + i * 0.022],
    );
  // Wall display above a long banded coffer.
  function chest(z: number) {
    block(oak, -4.553, 0.296, z, 0.623, 0.557, 1.817, 0.018);
    block(wood, -4.553, 0.614, z, 0.645, 0.08, 1.861, 0.013);
    shadow(-4.553, 0, z, 1.4, 3.12);
    solid(-4.553, z, 0.65, 1.86);
    for (const s of [-1, 1]) {
      block(iron, -4.232, 0.316, z + s * 0.702, 0.038, 0.589, 0.065);
      block(iron, -4.553, 0.658, z + s * 0.702, 0.65, 0.01, 0.065);
      for (let i = 0; i < 4; i++) bead(shell, gold, -4.209, 0.089 + i * 0.147, z + s * 0.7, 0.014);
    }
    block(iron, -4.213, 0.477, z, 0.045, 0.242, 0.147);
    bead(shell, gold, -4.171, 0.483, z, 0.036);
  }
  chest(-1.15);
  cloth(m.wine, -4.841, 1.601, -1.23, 1.78, 1.81, pi / 2, 0.031);
  put('shield', 0.874, -4.595, 1.585, -1.46, 0, pi / 2);
  put('sword', 1.183, -4.536, 1.374, -0.642, 0, pi / 2, -0.169);
  put('belt', 0.712, -4.476, 0.684, -1.501, -pi / 2, pi / 2);
  put('brooch', 0.136, -4.442, 0.672, -0.754, -pi / 2, pi / 2);
  shadow(-4.476, 0.66, -1.501, 0.252, 0.95);
  shadow(-4.442, 0.66, -0.754, 0.257, 0.237);
  for (let j = 0; j < 6; j++) {
    const z = -1.7 + j * 0.222;
    loop(shell, dark, -4.231, 0.311, z, 0.081, 0.007).rotation.y = pi / 2;
    loop(shell, wood, -4.229, 0.311, z, 0.054, 0.008).rotation.y = pi / 2;
    bead(shell, gold, -4.228, 0.311, z, 0.013);
  }
  // Upright loom. The loose warp continues below the last woven row.
  bench(-4.398, 1.795, 0.682, 1.771, 0.582);
  for (const s of [-1, 1]) block(oak, -4.718, 1.14, 1.824 + s * 0.837, 0.111, 2.28, 0.124, 0.012);
  for (const y of [0.71, 1.27, 2.17]) block(wood, -4.643, y, 1.824, 0.123, 0.101, 1.899, 0.013);
  for (let i = 0; i < 46; i++) {
    const z = 1.098 + i * 0.032;
    line(shell, linen, 0.004, [-4.549, 0.686, z], [-4.592, 2.18, z]);
    if (i % 5 === 0) bead(shell, clay, -4.55, 0.764, z, 0.044, 0.09, 0.051);
  }
  cloth(m.sea, -4.54, 1.767, 1.83, 1.406, 0.825, pi / 2, 0.014);
  put('spindle', 0.381, -4.319, 0.653, 1.28, -pi / 2, pi / 2, 0.237);
  put('silk', 0.412, -4.267, 0.609, 1.784, -pi / 2, pi / 2);
  put('weight', 0.174, -4.304, 0.673, 2.427, 0, pi / 2);
  put('beads', 0.184, -4.174, 0.605, 2.159, -pi / 2, pi / 2);
  // The writing table, stool and sleeping place share a smaller chamber.
  bench(3.14, -3.359, 2.572, 0.916, 0.819);
  bench(2.125, -2.49, 0.511, 0.448, 0.447);
  put('wax', 0.452, 2.654, 0.853, -3.248, -pi / 2, -0.158);
  put('coin', 0.038, 3.073, 0.827, -3.086, -pi / 2);
  put('ring', 0.048, 3.205, 0.843, -3.346, -0.17);
  put('book', 0.48, 3.693, 0.849, -3.242, -pi / 2, 0.246);
  block(m.wine, 3.121, 0.821, -3.271, 0.403, 0.006, 0.699);
  shadow(2.654, 0.821, -3.248, 0.691, 0.54);
  shadow(3.693, 0.821, -3.242, 0.721, 0.589);
  shadow(3.073, 0.826, -3.086, 0.063, 0.063);
  shadow(3.205, 0.827, -3.346, 0.077, 0.067);
  for (let j = 0; j < 4; j++) {
    const x = 4.162 + (j % 2) * 0.11;
    const z = -3.586 + Math.floor(j / 2) * 0.133;
    line(shell, m.bone, 0.058, [x, 0.88, z], [x, 0.88, z + 0.442]);
    loop(shell, m.hide, x, 0.88, z + 0.229, 0.059, 0.009);
  }
  const bed = group(shell, 4.057, 0, 2.46);
  solid(4.057, 2.46, 1.454, 2.366);
  shadow(4.057, 0, 2.46, 2.77, 3.83);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      box(bed, oak, 0.696 * s, 0.394, 1.119 * j, 0.115, 0.788, 0.122, 0.012);
      bead(bed, wood, 0.696 * s, 0.824, 1.119 * j, 0.084);
    }
    box(bed, oak, 0.695 * s, 0.431, 0, 0.078, 0.231, 2.237);
    box(bed, wood, 0, 0.417, s * 1.113, 1.369, 0.226, 0.103);
  }
  box(bed, linen, 0, 0.605, 0, 1.366, 0.297, 2.143, 0.143);
  const pillow = bead(bed, linen, 0, 0.811, 0.778, 0.566, 0.178, 0.298);
  pillow.rotation.y = 0.064;
  for (const s of [-1, 1]) {
    box(bed, oak, 0, 0.866, s * 1.117, 1.41, 0.073, 0.094, 0.018);
    for (let j = 0; j < 8; j++) {
      const x = -0.568 + j * 0.162;
      turned(
        bed,
        wood,
        [
          [0.038, 0],
          [0.038, 0.089],
          [0.018, 0.099],
          [0.022, 0.151],
          [0.042, 0.21],
          [0.02, 0.24],
          [0.041, 0.313],
        ],
        x,
        0.544,
        s * 1.113,
      );
    }
  }
  // Carry a single woven field over both rounded mattress edges. The
  // gathering at the hem deepens as the blanket falls below the boards.
  const blanket = (u: number, v: number): V => {
    const t = 2.49 * (u - 0.5),
      a = Math.abs(t),
      s = Math.sign(t);
    const edge = Math.min(Math.PI / 2, Math.max(0, (a - 0.601) / 0.139));
    const fall = Math.max(0, a - 0.601 - (0.139 * Math.PI) / 2);
    const folds = 0.044 * Math.sin(37 * v + 2 * u) + 0.014 * Math.sin(83 * v - u);
    const x = s * (Math.min(a, 0.601) + 0.139 * Math.sin(edge) + fall * (0.092 + folds * 2.1));
    const y =
      0.779 +
      0.139 * (Math.cos(edge) - 1) -
      fall +
      folds * 0.16 +
      0.004 * Math.cos(t * 15 + v * 11) +
      fall * 0.053 * Math.sin(18 * v);
    return [x, y, -0.992 + 1.45 * v + 0.038 * Math.cos(5 * t + v * 3)];
  };
  surface(bed, m.wine, 68, 74, blanket);
  for (let j = 0; j < 69; j++)
    for (const side of [0, 1]) {
      const [x, y, z] = blanket(side, j / 68);
      line(bed, j % 3 ? linen : red, 0.0036, [x, y, z], [x - 0.005, y - 0.041 - 0.012 * Math.sin(j), z + 0.011]);
    }
  bench(2.436, 3.201, 1.501, 0.796, 0.603);
  put('comb', 0.221, 2.907, 0.626, 3.015, -pi / 2, pi, 0.024);
  put('bones', 0.157, 2.546, 0.637, 3.268, -pi / 2, pi, 0.3);
  put('cross', 0.122, 2.111, 0.614, 3.269, -pi / 2, pi);
  // The little figure stands on a pegged shelf above the head of the bed.
  block(oak, 3.56, 1.31, 3.842, 0.51, 0.042, 0.297, 0.007);
  for (const x of [3.392, 3.728]) block(dark, x, 1.228, 3.902, 0.044, 0.204, 0.052).rotation.x = 0.724;
  shadow(3.56, 1.332, 3.835, 0.193, 0.268);
  put('statuette', 0.342, 3.56, 1.502, 3.835, 0, pi + 0.296);
  for (const x of [2.907, 2.546, 2.113]) shadow(x, 0.604, x < 2.9 ? 3.268 : 3.044, 0.316, 0.214);
  cloth(m.silk, 4.293, 1.772, 3.824, 0.798, 1.133, pi, 0.022);
  cloth(m.wine, 4.86, 1.874, -1.22, 1.81, 1.481, -pi / 2);
  const hemi = new T.HemisphereLight(0xffe9d1, 0xc3917b, 0.59);
  scene.add(hemi);
  const point = (x: number, y: number, z: number, color: number, power: number, r: number) => {
    const light = new T.PointLight(color, power, r, 1.77);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  };
  for (const x of [-3.92, -0.39, 3.22]) point(x, 1.866, -3.788, 0xbaddff, 1.88, 5);
  const flame = m.material(0xffcb68);
  flame.emissive.setHex(0xffaa3b);
  flame.emissiveIntensity = 6;
  const halo = m.painted((c) => {
    const grad = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    grad.addColorStop(0, '#fff7c1');
    grad.addColorStop(0.09, '#ff9b43af');
    grad.addColorStop(0.32, '#ff722840');
    grad.addColorStop(1, '#ff650000');
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 512);
  });
  const sprite = new T.SpriteMaterial({
    map: halo.map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  function fire(x: number, y: number, z: number, r: number) {
    const glow = new T.Sprite(sprite);
    glow.scale.setScalar(r);
    glow.position.set(x, y, z);
    scene.add(glow);
    bead(shell, flame, x, y, z, 0.023 * r, 0.067 * r, 0.019 * r);
  }
  for (const [x, y, z] of [
    [-0.568, 0.79, 0.136],
    [2.16, 0.824, -3.393],
    [1.987, 0.607, 3.395],
  ]) {
    turned(
      shell,
      clay,
      [
        [0, 0],
        [0.061, 0],
        [0.121, 0.057],
        [0.098, 0.084],
        [0.025, 0.095],
        [0, 0.082],
      ],
      x,
      y,
      z,
    );
    fire(x, y + 0.138, z, 0.757);
    point(x, y + 0.279, z, 0xffad59, 2.52, 4.3);
  }
  for (let j = 0; j < 9; j++)
    fire(
      -2.339 + 0.352 * Math.sin(j * 2.253),
      0.3 + 0.059 * Math.cos(j * 2),
      -3.362 + 0.21 * Math.cos(j * 2.253),
      0.7 + 0.38 * Math.sin(j),
    );
  point(-2.252, 0.548, -3.097, 0xff8539, 3.24, 4.9);
  point(-3.564, 2.26, 0.196, 0xffc680, 5.76, 4.79);
  block(dark, -4.198, 2.648, 0.196, 1.623, 0.08, 0.106);
  line(shell, iron, 0.013, [-3.606, 2.66, 0.196], [-3.606, 2.009, 0.196]);
  bead(shell, iron, -3.606, 2.024, 0.196, 0.172, 0.078, 0.172);
  fire(-3.506, 2.156, 0.187, 0.82);
  batch(shell);
  return { scene, shell, objects, solids };
}
