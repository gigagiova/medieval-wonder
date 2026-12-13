import * as T from 'three';
import { Acc, Frame, withStream, R } from '../arch/kit';
import { brickBay } from '../arch/brick-bay';
import { bough } from '../arch/carve';
import { tiledGable } from '../arch/roof';
import { type Builder } from '../builder';
import { standingOil } from '../arch/oil-lamp';
import { candle, bracketLantern, polykandelon } from '../lights';
import { fastTerrain, toWorldXZ } from '../displace';
import { placeProp } from '../props';
import { markReadable } from './readables';
import { overgrow } from './west-growth';
import bull from './votum-bull.json';

const { sin, cos, PI } = Math;
const P = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const level = (x: number, z: number) => {
  const [u, v] = toWorldXZ(x, z, [0, 0]);
  return fastTerrain(u, v);
};
const frame = Frame.facade(0, 0, 1, 0, 0, 1);
const z0 = -9,
  east = 7.4,
  floor = 0.16;

// An exposed block, deeply bedded on the slope. The oil dish sits on a
// shallow worn seat, kept level even where the ground falls away.
function offering(b: Builder, x: number, z: number, h: number, ry: number, brightness: number) {
  b.absY = level(x, z);
  const profile = [
    [0.23, -0.48],
    [0.32, -0.19],
    [0.34, 0.02],
    [0.29, h - 0.061],
    [0.19, h - 0.004],
    [0.107, h],
    [0, h],
  ];
  const rock = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    13,
  );
  const p = rock.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const k = (Math.floor(i / profile.length) * 2 * PI) / 13;
    const u = 1 + 0.18 * sin(3 * k + ry) + 0.08 * cos(5 * k);
    const f = Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) ** 2 * 13);
    p.setXYZ(i, p.getX(i) * u * 1.12, p.getY(i) + f * 0.045 * sin(4 * k), p.getZ(i) * u * 0.83);
  }
  rock.computeVertexNormals();
  b.geo('limestone', rock, x, 0, z, ry, false, 0, 0, true);
  standingOil(b, x, h, z, ry, brightness);
  b.absY = null;
}

// A single continuous carving. The legs, narrow stone web and worn
// sole are part of the same block. No modern inscribed pedestal.
function ox(b: Builder) {
  const x = -5.9,
    z = -5.65;
  b.absY = level(x, z);
  const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const g = new T.BufferGeometry();
  const p = new Int16Array(bytes(bull.vertices).buffer);
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from(p, (n) => n / 20000),
      3,
    ),
  );
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(bull.indices).buffer), 1));
  g.computeVertexNormals();
  g.rotateX(0.075).rotateZ(0.12).rotateY(-0.38).translate(x, -0.122, z);
  b.add(
    g,
    'granite',
    undefined,
    true,
    true,
    true,
    new T.BoxGeometry(1.87, 1.31, 0.56).rotateY(-0.38).translate(x, 0.54, z),
  );
  markReadable('redOx', x + 0.3, 0.94, z + 0.19, b.absY);
  b.absY = null;
  for (let i = 0; i < 8; i++) {
    const u = x + R(-1.08, 0.55),
      v = z + R(-0.56, 0.32);
    placeProp(null, i % 3 ? 'fern_02' : 'dry_branches_medium_01', u, -0.06, v, R(0, 6), R(0.4, 0.78));
  }
  // A small offering wedged into the downslope earth.
  offering(b, x + 1.06, z + 0.91, 0.204, -0.67, 0.21);
}

// Curved plaster is also the painted surface. The exterior, soffit and
// roof share stations so the half-dome cannot leave slivers of sky.
function apse(b: Builder) {
  const a = new Acc(),
    cols = 36,
    rows = 14,
    pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const at = (i: number, r: number, h: number) => {
    const t = PI * (i / cols - 0.5);
    return P(east + r * cos(t), h, z0 + r * sin(t));
  };
  const spring = 2.15,
    radius = 1.45;
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      const phi = (Math.max(0, j - 7) * PI) / 14;
      const y = j < 7 ? -0.15 + ((spring + 0.15) * j) / 7 : spring + 1.07 * sin(phi);
      const r = radius * cos(phi);
      pos.push(...at(i, r, y).toArray());
      uv.push(0.75 * (0.5 + (i / cols - 0.5) * cos(phi)), y / 3.22);
      if (i && j) {
        const k = i * (rows + 1) + j;
        idx.push(k - rows - 2, k - 1, k - rows - 1);
        if (j < rows) idx.push(k - 1, k, k - rows - 1);
      }
    }
    if (!i) continue;
    const panel = (r: number, h: number, R: number, H: number) =>
      [at(i - 1, r, h), at(i, r, h), at(i, R, H), at(i - 1, R, H)] as const;
    const core = at(i - 0.5, 1.65, 1.6);
    a.quad('rubble', ...panel(1.94, -0.62, 1.88, 2.61), core);
    a.quad('brick', ...panel(1.88, 2.6, 1.96, 2.68), core);
    a.quad('wood', ...panel(1.96, 2.68, 2.13, 2.62), core);
    a.quad('roof', ...panel(2.13, 2.62, 2.13, 2.77), core);
    a.tri('roof', at(i - 1, 2.13, 2.77), at(i, 2.13, 2.77), at(0, 0, 3.72), core);
    if (i % 2 === 0)
      bough(
        a,
        frame,
        [
          at(i, 2.13, 2.76).toArray().concat(0.06),
          at(i, 1.25, 3.14).toArray().concat(0.055),
          at(i, 0.33, 3.54).toArray().concat(0.04),
        ],
        6,
        'clay',
      );
    a.quad('slab', ...panel(0, floor, 1.65, floor), at(i - 0.5, 0.44, 0));
    b.collideShape(
      new T.BoxGeometry(0.42, 2.8, 0.19).rotateY(-PI * ((i - 0.5) / cols - 0.5)).translate(...core.toArray()),
      'rubble',
    );
  }
  a.flush(b);
  const lining = new T.BufferGeometry();
  lining.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  lining.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  lining.setIndex(idx);
  lining.computeVertexNormals();
  b.add(lining, 'votive', undefined, false, true);
  b.collideShape(new T.CylinderGeometry(1.64, 1.64, 0.32, 24).translate(east, 0, z0), 'slab');
}

// Two small splayed openings through each long wall. The frame axes
// run east and north. A sill keeps the whole light above eye level.
function oratory(b: Builder) {
  b.absY = level(4, z0);
  const a = new Acc();
  const west = Frame.facade(0, z0, 0, 1, -1, 0);
  const nave = Frame.facade(0, z0, 1, 0, 0, 1);
  const eave = 3.73;
  b.box('slab', 8.04, 0.65, 5.8, 3.7, floor - 0.65, z0);
  b.box('limestone', 0.94, 0.43, 2.24, -0.57, -0.36, z0, 0.012);
  for (const s of [-1, 1]) {
    const x = s > 0 ? east : 0,
      span = s > 0 ? 2.76 : 1.92;
    brickBay(b, west, 0, -x, -0.06, 5.55, eave + 0.13, 0.62, span, s > 0 ? 1.84 : 1.87, s > 0 ? 'plaster' : 'rubble');
    for (const side of [-1, 1]) {
      const w = (5.6 - span) / 2;
      b.collideShape(new T.BoxGeometry(0.6, 3.8, w).translate(x, 1.82, z0 + (side * (span + w)) / 2), 'rubble');
    }
    const Z = z0 + 2.58 * s;
    b.box('rubble', 7.99, 2.75, 0.57, 3.7, -0.63, Z);
    for (let j = 0; j < 2; j++) {
      const u = 1.86 + 3.68 * j;
      brickBay(b, nave, u, 2.58 * s, 2.04, 3.73, 1.77, 0.55, 0.49, 0.8, 'rubble');
      b.box('limestone', 0.77, 0.13, 0.73, u, 1.99, Z, 0, false);
      for (const dx of [-0.085, 0.085]) b.box('wood', 0.035, 1.04, 0.04, u + dx, 2.1, Z, 0.05, false);
      b.box('wood', 0.55, 0.04, 0.06, u, 2.56, Z, 0, false);
    }
    bough(a, nave, [
      [-0.26, 3.52, s * 2.31, 0.12],
      [2.7, 3.49, s * 2.32, 0.129],
      [7.57, 3.56, s * 2.31, 0.107],
    ]);
    // Only the end walls rise into the roof. Keep the rafters visible.
    const profile = new T.Shape();
    profile.moveTo(-2.78, 0);
    profile.lineTo(2.78, 0);
    profile.lineTo(0, 1.54);
    profile.closePath();
    const g = new T.ExtrudeGeometry(profile, { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.25);
    b.geo('rubble', g, x, 3.59, z0, PI / 2, false);
  }
  for (const x of [1, 3.7, 6.52]) {
    bough(a, nave, [
      [x, 3.49, -2.65, 0.136],
      [x + 0.04, 3.45, -0.2, 0.129],
      [x, 3.52, 2.6, 0.142],
    ]);
    for (const s of [-1, 1])
      bough(a, nave, [
        [x, 3.48, s * 2.57, 0.107],
        [x - 0.03, 4.14, s * 1.33, 0.097],
        [x, 4.92, 0, 0.11],
      ]);
  }
  tiledGable(b, a, 8, 5.65, 1.43, 3.7, 3.69, z0, 0, 0.48, { gableMat: null, pitch: 0.29, course: 0.41 });
  // Rehung split doors open against the inside of the west wall.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      b.box(
        'wood',
        0.105,
        1.78 + 0.73 * Math.sqrt(1 - (0.92 - 0.19 * j) ** 2),
        0.19,
        0.43 + 0.014 * j,
        0.16,
        z0 + s * (1.08 + 0.18 * j),
        s * 0.07,
        false,
      );
    }
    for (const h of [0.5, 1.67]) b.box('iron', 0.048, 0.065, 0.85, 0.545, h, z0 + 1.41 * s, 0.07 * s, false);
    b.geo('iron', new T.TorusGeometry(0.082, 0.015, 6, 12), 0.565, 1.18, z0 + s * 1.71, 1.57, false);
  }
  // Copper cross above the west opening, following the bowed gable.
  bough(
    a,
    west,
    [
      [0, 3.08, 0.36, 0.049],
      [-0.018, 3.75, 0.36, 0.042],
      [0, 4.22, 0.33, 0.054],
    ],
    7,
    'bronze',
  );
  bough(
    a,
    west,
    [
      [-0.38, 3.77, 0.35, 0.054],
      [0, 3.76, 0.36, 0.04],
      [0.38, 3.77, 0.35, 0.053],
    ],
    7,
    'bronze',
  );
  a.flush(b);
  // Climbers root only on the blind masonry below and between the windows.
  for (const [u, v, nx, nz, width, h] of [
    [0.52, 2.88, 0, 1, 1.36, 3.27],
    [3.8, 2.88, 0, 1, 2.34, 2.18],
    [-0.32, -1.92, -1, 0, 1.36, 3.51],
    [6.36, -2.88, 0, -1, 1.73, 2.05],
  ]) {
    overgrow(b, { x: 0, z: z0, ry: 0, w: 8, d: 5.76, seed: Math.floor(107 * u), ivy: [{ u, v, nx, nz, h, width }] });
  }
  apse(b);
  bracketLantern(b, -0.27, 1.98, z0 + 1.42, -PI / 2);
  b.fitting(() => polykandelon(b, 3.72, 2.3, z0, 3.54, 6));
  if (b.mode !== 'collide') b.lamps.at(-1)!.intensity *= 0.31;
  // A reclaimed mensa on four short shafts, with a free passage on either side.
  for (const s of [-1, 1]) {
    for (const dx of [-0.245, 0.245]) {
      const prof = [
        [0.147, 0],
        [0.15, 0.079],
        [0.115, 0.117],
        [0.095, 0.155],
        [0.086, 0.634],
        [0.127, 0.685],
        [0.139, 0.768],
      ];
      const g = new T.LatheGeometry(
        prof.map(([u, v]) => new T.Vector2(u, v)),
        12,
      );
      b.geo('carvedMarble', g, 5.63 + dx, 0.135, z0 + s * 0.56, 0, false);
    }
    b.box('wood', 2.1, 0.105, 0.37, 2.26, 0.56, z0 + 2 * s, 0.02 * s);
    for (const u of [1.43, 3.09]) b.box('wood', 0.16, 0.5, 0.32, u, 0.1, z0 + s * 2, 0, false);
  }
  b.box('limestone', 0.89, 0.177, 1.65, 5.63, 0.874, z0, 0, false);
  b.collideShape(new T.BoxGeometry(0.87, 0.93, 1.64).translate(5.63, 0.58, z0), 'limestone');
  for (const s of [-1, 1]) {
    b.fitting(() => candle(b, 5.65, 1.054, z0 + s * 0.64, s > 0 ? 0.35 : 0.29));
    standingOil(b, 5.81, 1.055, z0 + s * 0.42, 1.1 * s, 0);
  }
  // An open double leaf, scored boards and parchment.
  for (const s of [-1, 1]) {
    b.box('wood', 0.39, 0.046, 0.256, 5.51, 1.051, z0 + 0.126 * s, 0, false, 0.066 * s);
    // Keep pages and ink under the same displacement as the boards.
    const page = new T.BoxGeometry(0.36, 0.038, 0.231);
    const pos = page.getAttribute('position'),
      uv = page.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const upper = page.getAttribute('normal').getY(i) > 0.5;
      uv.setXY(i, upper ? 0.875 + pos.getZ(i) * 0.91 : 0.76, upper ? 0.5 - 0.24 * s + pos.getX(i) * 1.15 : 0.032);
    }
    b.geo('votive', page, 5.5, 1.115, z0 + s * 0.117, 0, false, 0.066 * s, 0, true);
  }
  markReadable('votum', 5.51, 1.14, z0, b.absY);
  b.absY = null;
}

export function nux(b: Builder) {
  const prev = b.absY;
  try {
    withStream(663, () => {
      b.absY = null;
      // Later legend leaves a buried root, fresh shoots and a scrap of hide.
      if (!placeProp(null, 'tree_stump_01', 0, -0.38, 0, 0.69, 1.82))
        b.geo('wood', new T.DodecahedronGeometry(0.72, 1), 0, 0.17, 0, 0, false);
      b.collideShape(new T.CylinderGeometry(0.63, 0.89, 0.95, 11).translate(0, 0.24, 0), 'wood');
      const a = new Acc();
      for (let i = 0; i < 11; i++) {
        const t = i * 2.4,
          x = cos(t),
          z = sin(t);
        placeProp(null, i % 3 ? 'fern_02' : 'pine_roots', x * 0.9, -0.085, z * 0.87, t, R(0.55, 1.1));
        if (i % 2) continue;
        const h = i === 0 ? 1.54 : R(0.73, 1.59);
        const bend = i === 0 ? 0 : R(-0.38, 0.34);
        const stem = (f: number, r: number) => {
          const d = 0.39 + 0.64 * f + 0.066 * sin(4.7 * f),
            dr = bend * f * f;
          return [d * x + dr * z, 0.12 + h * f, z * d - dr * x, r];
        };
        bough(
          a,
          frame,
          [stem(0, 0.038), stem(0.21, 0.033), stem(0.42, 0.025), stem(0.61, 0.019), stem(0.84, 0.012), stem(1, 0.005)],
          7,
        );
        for (const f of [0.42, 0.61, 0.84]) {
          const [u, y, v] = stem(f, 0),
            l = (1.17 - f) * 0.44,
            dir = t + (f === 0.61 ? -1 : 1);
          const twig = [u + cos(dir) * l, y + l * 0.72, v + sin(dir) * l, 0.008];
          const tip = [u + cos(dir) * l * 1.24, y + l * 1.51, v + sin(dir) * l * 1.31, 0.004];
          bough(a, frame, [[u, y, v, 0.014], twig, tip], 5);
          b.geo('straw', new T.SphereGeometry(0.013, 5, 4).scale(0.75, 1.75, 0.75), tip[0], tip[1], tip[2], 0, false);
        }
      }
      // A strip knotted at the fork of the first shoot, turning in the wind.
      const knot = 0.39 + 0.64 * 0.61 + 0.066 * sin(4.7 * 0.61);
      bough(
        a,
        frame,
        [
          [knot, 1.1, 0, 0.032],
          [knot, 1.06, 0, 0.039],
          [knot + 0.02, 1.025, 0.019, 0.03],
        ],
        7,
        'cloth',
      );
      const hem = (u: number, t: number) =>
        P(
          knot + 0.046 + 0.07 * sin(5 * t) + u * (0.044 + 0.049 * sin(PI * t)),
          1.06 - 0.483 * t + 0.05 * t * t * u,
          0.036 + 0.085 * t + 0.04 * u * cos(5 * t) + 0.024 * sin(u * 5 + t * 3),
        );
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 6; k++) {
          const u = k / 3 - 1,
            v = (k + 1) / 3 - 1,
            f = j / 9,
            g = (j + 1) / 9;
          a.quad('cloth', hem(u, f), hem(v, f), hem(v, g), hem(u, g));
          a.quad('cloth', hem(u, f), hem(u, g), hem(v, g), hem(v, f));
        }
      a.flush(b);
      offering(b, 0.64, 1.12, 0.251, 0.72, 0.25);
      markReadable('nux', 0, 0.84, 0.71);
      // Tufts and small groups of scrub rooted around the wall returns.
      for (const [x, z, count] of [
        [-8, -6, 7],
        [-1.07, -5.65, 5],
        [-5, -11.6, 6],
        [1, -5.48, 9],
        [6, -5.6, 11],
        [9, -7.2, 8],
        [2, -1, 5],
        [-4, 2.1, 7],
        [-1, -12.8, 7],
        [-12, -4, 6],
      ]) {
        for (let i = 0; i < count; i++) {
          const kind = (['shrub_02', 'fern_02', 'grass_medium_02', 'weed_plant_02', 'nettle_plant'] as const)[
            i % 5
          ];
          placeProp(null, kind, x + R(-1.03, 1.03), -0.026, z + R(-0.41, 0.41), R(0, 6.28), R(0.62, 1.28));
        }
      }
      ox(b);
      oratory(b);
    });
  } finally {
    b.absY = prev;
  }
}
