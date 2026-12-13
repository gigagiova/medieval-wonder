import * as T from 'three';
import { Acc, Frame, box, withStream, R } from '../arch/kit';
import { bough } from '../arch/carve';
import { tiledGable } from '../arch/roof';
import { standingOil } from '../arch/oil-lamp';
import { type Builder } from '../builder';
import { fastTerrain, toWorldXZ } from '../displace';
import { markReadable } from './readables';
import { overgrow } from './west-growth';
import { OX_SITE, OX_LOCAL } from './sites';
import bull from './votum-bull.json';

const frame = Frame.facade(0, 0, 1, 0, 0, 1);

export function shelterClearance(x: number, z: number, r: number) {
  const u = x - OX_SITE.x,
    v = z - OX_SITE.z;
  return (
    (Math.abs(u) < 3.75 + r && Math.abs(v) < 3.05 + r) ||
    (u > -6 - r && u < 0.6 + r && v > 2 - r && v < 8.2 + r)
  );
}

// A single continuous carving. The legs, narrow stone web and worn
// sole are part of the same block. No modern inscribed pedestal.
function ox(b: Builder) {
  const { x, z } = OX_LOCAL;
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
  g.rotateY(-0.12).translate(x, -0.03, z);
  b.add(
    g,
    'granite',
    undefined,
    true,
    true,
    true,
    new T.BoxGeometry(1.92, 1.31, 0.56).rotateY(-0.12).translate(x, 0.62, z),
  );
  markReadable('oxVow', x + 0.15, 0.74, z + 0.37, b.absY);
}

// A field shed repaired with split boards and woven hazel. The opening
// is in the last bay. The broad blind bay hides the animal from the track.
function shed(b: Builder, a: Acc) {
  const pole = (p: number[][]) => bough(a, frame, p, 7);
  const board = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    box(a, 'wood', frame, x, y, z, w * 0.5, h * 0.5, d * 0.5, 0.013, true);
  for (const s of [-1, 1]) {
    const x = s * 2.88,
      z = s * 2.23;
    b.box('rubble', 0.36, 0.86, 4.62, x, -0.43, 0);
    b.collideShape(new T.BoxGeometry(0.22, 2.17, 4.55).translate(x, 1.46, 0), 'wood');
    for (let i = 0; i < 5; i++) {
      pole([
        [x + R(-0.04, 0.04), 0.32, -2.36 + i * 1.18, 0.104],
        [x - R(-0.06, 0.06), 1.35, -2.36 + i * 1.18, 0.083],
        [x, 2.38, -2.36 + i * 1.18, 0.084],
      ]);
    }
    for (let j = 0; j < 10; j++) board(x + R(-0.02, 0.02), 0.49 + j * 0.197, 0, 0.108, 0.224, 4.55);
    for (let j = 0; j < 11; j++) board(x, 2.42 + j * 0.18, 0, 0.14, 0.21, 4.36 - 0.39 * j);
    pole([
      [x, -0.23, 0, 0.16],
      [x - 0.065 * s, 1.25, 0.05, 0.112],
      [x, 4.4, 0, 0.13],
    ]);
    pole([
      [-3.12, 2.34, z, 0.136],
      [0.08, 2.22, z, 0.125],
      [3.13, 2.34, z, 0.15],
    ]);
    for (const t of [-1, 1]) {
      pole([
        [x * t, -0.32, z, 0.176],
        [x * t - 0.045 * t * s, 1.55, z + 0.033 * t, 0.128],
        [x * t, 2.41, z, 0.134],
      ]);
      pole([
        [x * t, 4.34, 0, 0.12],
        [x * t, 3.32, z * 0.5, 0.095],
        [x * t, 2.19, z * 1.14, 0.09],
      ]);
    }
  }
  pole([
    [-3.15, 4.34, 0, 0.147],
    [-0.23, 4.14, 0.015, 0.13],
    [3.19, 4.345, 0, 0.132],
  ]);
  b.box('rubble', 5.74, 1.48, 0.39, 0, -0.36, -2.22);
  for (let j = 0; j < 7; j++) board(0, 1.15 + j * 0.196, -2.25, 5.82, 0.222, 0.127);
  b.collideShape(new T.BoxGeometry(5.75, 1.48, 0.19).translate(0, 1.78, -2.24), 'wood');
  for (const x of [-1.51, 1.81]) {
    pole([
      [x, 0.92, -2.14, 0.094],
      [x - 0.036, 2.31, -2.19, 0.106],
    ]);
    pole([
      [x, 1.53, -2.16, 0.075],
      [x + Math.sign(x) * 0.72, 2.31, -2.2, 0.085],
    ]);
  }
  for (const x of [-2.52, -0.74, 1.28])
    pole([
      [x, -0.16, 2.24, 0.138],
      [x + 0.05, 1.24, 2.22, 0.11],
      [x - 0.03, 2.36, 2.24, 0.121],
    ]);
  b.collideShape(new T.BoxGeometry(3.85, 2.7, 0.24).translate(1.06, 1.14, 2.24), 'wood');
  b.collideShape(new T.BoxGeometry(0.64, 2.7, 0.24).translate(-2.78, 1.14, 2.24), 'wood');
  for (const [lo, hi, count] of [
    [-2.91, -2.47, 2],
    [-0.81, 1.29, 9],
  ]) {
    const step = (hi - lo) / count;
    for (let j = 0; j < count; j++)
      board(lo + step * (j + 0.5), 1.07, 2.24 + R(-0.034, 0.028), step + 0.024, R(2.39, 2.52), 0.104);
  }
  pole([
    [-0.78, 0.25, 2.34, 0.068],
    [0.45, 1.33, 2.36, 0.058],
    [1.27, 2.17, 2.34, 0.064],
  ]);
  // Narrow interlaced withies over a clay daub core.
  b.box('plaster', 1.62, 2.53, 0.125, 2.06, -0.24, 2.21, 0, false);
  for (let i = 0; i < 7; i++)
    pole([
      [1.31 + i * 0.257, -0.18, 2.31, 0.03],
      [1.32 + i * 0.257, 2.3, 2.32, 0.025],
    ]);
  for (let j = 0; j < 25; j++) {
    const knots = Array.from({ length: 7 }, (_, i) => [
      1.3 + i * 0.26,
      0.04 + j * 0.089 + 0.025 * Math.sin(i + j * 0.32),
      2.32 + 0.048 * (-1) ** (i + j),
      R(0.032, 0.047),
    ]);
    bough(a, frame, knots, 4);
  }
  // An old double yoke, hung from the two pegs in the rear wall.
  for (const x of [-0.44, 1.0]) {
    pole([
      [x, 1.89, -2.29, 0.043],
      [x, 1.88, -1.94, 0.048],
    ]);
    const bow = Array.from({ length: 11 }, (_, k) => {
      const t = (Math.PI * k) / 10;
      return [x - 0.205 * Math.cos(t), 1.89 - 0.44 * Math.sin(t), -2 + 0.064 * Math.sin(t), 0.026];
    });
    bough(a, frame, bow, 6, 'straw');
  }
  pole([
    [-0.96, 1.84, -2.05, 0.05],
    [-0.77, 1.8, -2.05, 0.071],
    [-0.44, 1.98, -2.05, 0.093],
    [-0.12, 1.85, -2.05, 0.069],
    [0.28, 1.8, -2.05, 0.094],
    [0.68, 1.85, -2.05, 0.078],
    [1, 1.98, -2.05, 0.09],
    [1.28, 1.81, -2.05, 0.076],
    [1.49, 1.82, -2.05, 0.053],
  ]);
  tiledGable(b, a, 5.9, 4.6, 2.06, 0, 2.34, 0, 0, 0.39, { gableMat: null, thatch: true, sag: 0.1 });
}

// Two bowls for a yoke of oxen. One is empty. Their common slab keeps
// the vessels, turned rims and grain together even on uneven ground.
function tribute(b: Builder) {
  b.fitting(() => {
    b.box('limestone', 1.37, 0.35, 0.58, 0.2, -0.17, -0.35, 0.027);
    for (const x of [-0.13, 0.54]) {
      const profile = [
        [0, 0],
        [0.088, 0],
        [0.122, 0.022],
        [0.18, 0.116],
        [0.192, 0.131],
        [0.188, 0.147],
        [0.17, 0.145],
        [0.143, 0.093],
        [0.09, 0.032],
        [0, 0.024],
      ];
      const bowl = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        18,
      );
      b.geo('clay', bowl, x, 0.18, -0.345, 0, false, 0, 0, true);
    }
    b.geo(
      'straw',
      new T.SphereGeometry(0.15, 12, 7).scale(1, 0.43, 1),
      0.54,
      0.276,
      -0.345,
      0,
      false,
      0,
      0,
      true,
    );
    for (let i = 0; i < 39; i++) {
      const r = 0.126 * Math.sqrt(R(0, 1)),
        t = i * 2.4;
      b.geo(
        'straw',
        new T.IcosahedronGeometry(0.012).scale(1.82, 0.71, 0.84),
        0.54 + r * Math.cos(t),
        0.34 - 1.65 * r * r,
        -0.345 + r * Math.sin(t),
        t,
        false,
        0,
        0,
        true,
      );
    }
    const foot = new T.LatheGeometry(
      [
        [0.34, -0.24],
        [0.37, 0.06],
        [0.245, 0.23],
        [0.248, 0.36],
        [0.292, 0.42],
        [0.248, 0.49],
        [0.18, 0.51],
        [0, 0.51],
      ].map(([r, y]) => new T.Vector2(r, y)),
      12,
    );
    b.geo('limestone', foot, 1.45, 0, -0.29, 0.16, true, 0, 0, true);
  });
  standingOil(b, 1.45, 0.51, -0.29, -0.93, 0.42);
  // A smaller wick at the end of the offering stone catches the hands on the dark side.
  standingOil(b, -.36, .18, -.21, .54, .24);
}

export function oxShelter(b: Builder) {
  const prev = b.absY;
  try {
    const [x, z] = toWorldXZ(0, 0, [0, 0]);
    b.absY = fastTerrain(x, z);
    withStream(1629, () => {
      const a = new Acc();
      shed(b, a);
      a.flush(b);
      ox(b);
      tribute(b);
      overgrow(b, {
        x: 0,
        z: 0,
        w: 5.9,
        d: 4.6,
        ry: 0,
        seed: 821,
        inhabited: false,
        ivy: [
          { u: 1.74, v: 2.37, nx: 0, nz: 1, h: 2.27, width: 2 },
          { u: -2.98, v: -0.34, nx: -1, nz: 0, h: 2.23, width: 2.2 },
        ],
      });
    });
  } finally {
    b.absY = prev;
  }
}
