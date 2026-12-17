import { brickOpening, brickRemnant } from '../arch/brickwork';
import { sweep } from '../arch/carve';
import { Acc, box, Frame, R, withStream } from '../arch/kit';
import { standingOil, suspendedOil } from '../arch/oil-lamp';
import { tiledLeanTo } from '../arch/roof';
import { jar, stroke } from '../arch/workshop';
import type { Builder } from '../builder';
import { fastTerrain } from '../displace';
import { overgrow } from './west-growth';

const { cos, sin, PI } = Math;
const frame = (x: number, z: number, a = 0) => Frame.facade(x, z, cos(a), sin(a), -sin(a), cos(a));
const river = frame(-160.5, -290.9, 0.76);
const court = frame(-154, -263, 0.12);
const hearth = frame(-133.6, -259, 0.058);
const floor = frame(-152.6, -248.8, -0.25);

function offset(f: Frame, x: number, z: number, turn = 0) {
  const p = f.p(x, 0, z);
  return frame(p.x, p.z, Math.atan2(f.x.z, f.x.x) + turn);
}

function lamp(b: Builder, f: Frame, x: number, z: number, y: number) {
  const p = f.p(x, 0, z);
  suspendedOil(b, p.x, y, p.z, Math.atan2(f.z.x, f.z.z), true, false, true);
}

// The two springs share a pier. On the east the roof has unzipped from
// the front wall, leaving a tapering tongue on each side of the breach.
function vault(a: Acc, u: number, broken: boolean) {
  const rings = Array.from({ length: 29 }, (_, i) => {
    const t = (i * PI) / 28;
    const edge = broken ? 5.94 - sin(t) ** 2 * (7.5 + 0.52 * sin(9 * t) + 0.18 * cos(21 * t)) : 5.95;
    const p = (z: number, r: number) => river.p(u + r * cos(t), 2.23 + r * sin(t), z);
    const inner = 2.76 + 0.025 * cos(6 * t);
    const outer = 3.35 + 0.073 * sin(11 * t) + 0.057 * cos(5 * t);
    const run = Array.from({ length: 7 }, (_, k) => -5.67 + ((edge + 5.51) * k) / 6);
    return [
      p(-5.83, inner + 0.13),
      ...run.map((z) => p(z, inner)),
      p(edge, inner + 0.16),
      p(edge - 0.03, outer - 0.16),
      ...run.reverse().map((z) => p(z, outer)),
      p(-5.83, outer - 0.11),
    ];
  });
  sweep(a, 'rubble', rings);
}

// Short wall fragments have a buried foot even on the steep river bank.
function fragment(b: Builder, a: Acc, f: Frame, x: number, z: number, X: number, Z: number, h: number[], w = 0.78) {
  // The renderer sorts faces by centroid into surface and underground
  // cells. Bury each course just below the hillside so even a short
  // surviving brick face stays in a surface cell.
  const along = offset(f, x, z, Math.atan2(Z - z, X - x));
  const length = Math.hypot(X - x, Z - z);
  const base = (u: number) => {
    const p = along.p(u, 0, 0);
    return fastTerrain(p.x, p.z) - b.absY! - 0.78;
  };
  brickRemnant(a, along, length, h, w, base, true);
}

function shelter(b: Builder, a: Acc, d: Acc, f: Frame, width: number, run: number, high: number, low: number) {
  tiledLeanTo(d, width + 0.88, run + 0.86, high, low, f.o.x, f.o.z, -Math.atan2(f.x.z, f.x.x), 0.39);
  const height = (z: number) => high + (low - high) * (0.5 + z / (run + 0.86)) - 0.14;
  box(a, 'wood', f, 0, height(run / 2) - 0.08, run / 2, width / 2 + 0.24, 0.12, 0.13, 0.012);
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 0.36),
      h = height(run / 2);
    stroke(a, 'wood', [f.p(x, -1, run / 2), f.p(x + 0.04 * s, h - 0.16, run / 2)], 0.145, 0.118, 8);
    stroke(d, 'wood', [f.p(x, h - 1, run / 2), f.p(x - 0.9 * s, h - 0.1, run / 2)], 0.089, 0.075);
  }
  for (let i = 0; i < 6; i++) {
    const x = width * (i / 5 - 0.5);
    stroke(
      d,
      'wood',
      [f.p(x, height(-run / 2), -run / 2), f.p(x, height(run / 2 + 0.36), run / 2 + 0.36)],
      0.104,
      0.094,
      6,
    );
  }
  // Life in a dry corner. Storage jars and a stack of split wood.
  for (const [x, z, r] of [
    [-1.6, -0.93, 0.34],
    [-0.96, -1.08, 0.246],
    [-1.28, -0.48, 0.18],
  ]) {
    const p = f.p(x, 0, z);
    jar(d, f, x, z, r * 2.7, r, () => R(0, 1), fastTerrain(p.x, p.z) - b.absY! - 0.067);
  }
  const foot = f.p(1.48, 0, -1);
  const bed = fastTerrain(foot.x, foot.z) - b.absY! - 0.085;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5 - i; j++) {
      const z = -1.38 + j * 0.198 + i * 0.099;
      stroke(
        d,
        'wood',
        [f.p(R(0.39, 0.57), bed + i * 0.16, z), f.p(R(2.07, 2.38), bed + i * 0.16 + 0.03, z + 0.02)],
        0.11,
        0.095,
        7,
        'straw',
      );
    }
}

function chambers(b: Builder, a: Acc, d: Acc) {
  b.absY = 31.82;
  for (const s of [-1, 1]) {
    const x = 3.32 * s;
    vault(a, x, s > 0);
    brickOpening(
      a,
      d,
      offset(river, x, 5.86),
      3.35,
      1.96,
      1.68,
      1.04,
      (u) => 5.6 + 0.23 * sin(1.7 * u + s) + 0.084 * cos(5 * u) - 0.122 * u * u,
      -1.78,
    );
    fragment(b, a, river, x - 3.32, -5.94, x + 3.32, -5.94, [3.32, 4.54, 5.24, 5.36, 5.21, 4.68, 3.55], 1.13);
    fragment(b, a, river, s * 6.64, -6.14, s * 6.64, 6.17, [2.95, 2.79, 2.68, 2.85, 2.71, 2.99, 3.1], 1.29);
  }
  brickOpening(a, d, offset(river, 0, 0, PI / 2), 5.87, 1.26, 0.68, 1.29, (u) => 3.16 + 0.085 * cos(u * 3), -3.13);
  lamp(b, river, -0.22, 6.34, 1.94);
  lamp(b, river, -3.82, -5.39, 0.33);
  lamp(b, offset(river, 0, 0, -PI / 2), -3.18, 0.625, 1.43);
  // A low tiled shed shares the outside of the intact barrel.
  const west = offset(river, -8.25, 2.37, PI / 2);
  fragment(b, a, west, -2.86, -1.7, 2.86, -1.7, [3.98, 4.14, 4.26, 4.08, 4.36, 4.11]);
  shelter(b, a, d, west, 5.59, 3.47, 3.93, 2.62);
  fragment(b, a, river, -9.8, -5.7, -6.6, -5.7, [0.56, 1.69, 1.8, 1.72, 2.65]);
  fragment(b, a, river, -9.8, -5.7, -9.86, -2.62, [1.36, 1.64, 0.8, 0.39]);
  fragment(b, a, river, 6.56, -5.92, 9.4, -5.86, [2.96, 2.82, 1.59, 1.42]);
  fragment(b, a, river, 9.34, -5.95, 9.52, 5.51, [1.34, 0.83, 0.68, 0.44, 0.53, 1.2, 1.55, 1.46, 2.09, 2.54]);
  fragment(b, a, river, 9.5, 5.34, 6.62, 5.33, [2.46, 1.92, 1.48, 1.55]);
  const world = frame(0, 0);
  fragment(b, a, world, -175.7, -281.4, -172.4, -287.1, [0.43, 0.57, 0.99, 1.37, 1.42, 2.2, 2.32]);
  fragment(b, a, world, -172.5, -287.1, -164, -279.5, [2.33, 2.25, 1.68, 1.37, 1.28, 0.62, 0.44, 0.48, 0.69, 0.38]);
  fragment(b, a, world, -164, -277.4, -167, -274, [0.64, 0.91, 1.45, 1.38, 1.8]);
  fragment(b, a, world, -167, -274, -170.2, -275, [1.82, 1.76, 1.61, 0.91, 0.39]);
  fragment(b, a, world, -151.4, -284.7, -148.8, -284.8, [0.48, 0.94, 1.31, 1.46]);
  fragment(b, a, world, -148.8, -284.8, -148.55, -280.4, [1.52, 1.37, 1.75, 1.29, 0.87, 0.56]);
}

// A buried plunge bath. The retaining ring is continuous underneath the
// remaining coping. Its missing stones expose the thin brick beds.
function basin(a: Acc, d: Acc) {
  function slice(i: number, inset: number, y: number) {
    const t = (i * PI) / 16,
      r = 1 + 0.016 * sin(7 * t) + 0.009 * cos(3 * t);
    return court.p((3.76 * r - inset) * cos(t), y, (2.86 * r - inset) * sin(t));
  }
  sweep(
    a,
    'brick',
    Array.from({ length: 33 }, (_, i) => {
      const h = 0.375 + 0.025 * sin(i * 0.98175);
      return [
        slice(i, 0, -1),
        slice(i, 0, h - 0.063),
        slice(i, 0.06, h),
        slice(i, 0.54, h),
        slice(i, 0.61, h - 0.055),
        slice(i, 0.61, -1),
      ];
    }),
    false,
  );
  for (let i = 0; i < 32; i++) {
    if ([3, 4, 12, 13, 14, 15, 25].includes(i)) continue;
    const h = 0.54 + R(-0.034, 0.063);
    sweep(
      a,
      'limestone',
      [i + 0.012, i + 0.43, i + 0.987].map((t) => [
        slice(t, -0.024, 0.31),
        slice(t, -0.04, h - 0.074),
        slice(t, 0.034, h),
        slice(t, 0.579, h + 0.008),
        slice(t, 0.66, h - 0.084),
        slice(t, 0.637, 0.31),
      ]),
    );
  }
  // Silt at the bottom, with fragments of the pale lining still in place.
  const bed = Array.from({ length: 32 }, (_, i) => slice(i, 0.56, 0.132 + 0.036 * cos(i)));
  const mid = court.p(-0.31, 0.064, 0.03);
  for (let i = 0; i < 32; i++) d.tri('packedEarth', mid, bed[(i + 1) % 32], bed[i]);
  for (const [x, z, r] of [
    [-1.6, 0.02, 0.56],
    [-1.95, 0.87, 0.37],
    [-1.19, 0.74, 0.3],
    [1.82, -0.6, 0.45],
    [1.28, -1.23, 0.29],
  ]) {
    box(d, 'marble', court, x, 0.069, z, r, 0.082, r * 0.73, 0.035);
  }
}

// Robbed colonnade. Turn the mouldings and carry the fracture across
// the shaft, so that the cut face can be seen from above.
function stump(a: Acc, x: number, z: number, h: number) {
  const f = frame(x, z, 0.13);
  box(a, 'limestone', f, 0, -0.42, 0, 0.616, 0.674, 0.61, 0.033);
  const levels = [
    [0.21, 0.48],
    [0.29, 0.521],
    [0.365, 0.47],
    [0.41, 0.4],
    [0.49, 0.46],
    [0.55, 0.37],
    [0.61, 0.354],
    [h - 0.09, 0.325],
    [h, 0.278],
  ];
  sweep(
    a,
    'marble',
    levels.map(([y, r], i) =>
      Array.from({ length: 14 }, (_, j) => {
        const t = (j * PI) / 7;
        return f.p(cos(t) * r, y + (i >= 7 ? 0.119 * sin(t) + 0.044 * cos(5 * t) : 0), sin(t) * r);
      }),
    ),
  );
}

function yard(b: Builder, a: Acc, d: Acc) {
  b.absY = 30.78;
  const w = frame(0, 0);
  fragment(b, a, w, -168, -254, -168.1, -262, [0.38, 0.73, 0.68, 1.56, 1.77, 2.1, 2.36, 2.29]);
  fragment(b, a, w, -168.1, -262, -165.7, -265, [2.36, 2.24, 2.61, 1.89, 1.74]);
  fragment(b, a, w, -163.1, -268.6, -161, -271.2, [1.22, 1.59, 2.9, 3.54]);
  const back = frame(-156.42, -270.98, 0.049);
  brickOpening(
    a,
    d,
    back,
    4.76,
    1.63,
    1.78,
    1.16,
    (u) => 4.31 + 0.46 * sin(u * 0.94) + 0.16 * cos(u * 3.48) - 0.032 * u * u,
  );
  lamp(b, back, 2.25, 0.55, 2.01);
  fragment(b, a, w, -151.82, -270.8, -147, -265, [3.49, 3.33, 2.49, 2.16, 2.14, 1.13, 0.97]);
  fragment(b, a, w, -147.1, -262.2, -148, -256.85, [0.76, 1.19, 1.6, 1.45, 2.47, 2.58]);
  fragment(b, a, w, -148, -256.85, -155, -255.6, [2.58, 2.45, 2.61, 2.2, 1.51, 1.39, 0.68, 0.39, 0.31]);
  fragment(b, a, w, -159.1, -254.87, -162.9, -254.36, [0.62, 0.39, 0.65, 0.78, 0.34]);
  fragment(b, a, w, -145, -264, -138.08, -262.55, [1.35, 1.6, 0.81, 0.39, 0.65, 0.72, 0.86, 1.3]);
  fragment(b, a, w, -144, -257.45, -138.5, -258.12, [0.38, 0.84, 1.12, 1.45, 1.37]);
  basin(a, d);
  const lip = court.p(-3.48, 0.54, 0);
  standingOil(b, lip.x, lip.y, lip.z, -0.6, 2.7);
  stump(a, -159, -268, 3.12);
  stump(a, -159.7, -263.98, 1.42);
  stump(a, -160.48, -259.88, 2.83);
  stump(a, -161, -255.76, 1.05);
  // A reused work bay at the east edge of the court.
  a.flush(b, true);
  d.flush(b);
  b.absY = 31.37;
  fragment(b, a, hearth, -4.71, -3.04, 4.72, -3.04, [4.89, 4.65, 4.58, 4.64, 4.73, 4.56, 4.62, 4.8, 4.75]);
  for (const s of [-1, 1]) fragment(b, a, hearth, s * 4.54, -3, s * 4.54, 2.97, [4.13, 3.76, 3.48, 3.25, 2.96, 2.72]);
  shelter(b, a, d, hearth, 9.37, 6.1, 4.41, 2.83);
  lamp(b, hearth, -0.5, -2.67, 1.41);
}

// The broken suspensura reveals pilae at different heights. The intact
// ranks carry the slab, the robbed ones retain only their bottom tiles.
function heatingFloor(b: Builder, a: Acc, d: Acc) {
  const ledge = floor.p(-1.19, 1.291, 0.08);
  standingOil(b, ledge.x, ledge.y, ledge.z, 0.85, 2.8);
  const edge = [0.38, 0.57, 0.45, 0.61, 0.13, -0.39, -0.52, -0.38, -0.74];
  fragment(b, a, floor, -2.87, -1.93, 2.89, -1.93, [1.49, 1.74, 2.46, 2.37, 2.83, 2.46, 1.79, 1.41, 1.33], 0.48);
  sweep(
    a,
    'rubble',
    edge.map((z, i) => {
      const x = -2.71 + i * 0.68;
      return [
        [-1.82, 1.02],
        [z - 0.12, 1.02],
        [z, 1.115],
        [z - 0.045, 1.238],
        [z - 0.125, 1.292],
        [-1.82, 1.292],
      ].map(([v, h]) => floor.p(x, h, v));
    }),
  );
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = (i - 2.5) * 0.864,
        z = -1.24 + j * 0.827;
      const intact = j === 0 || (j === 1 && i < 4);
      const n = intact ? 10 : [2, 4, 7, 3, 5, 1, 6][(i + j * 3) % 7];
      const f = offset(floor, x, z, R(-0.042, 0.042));
      box(a, 'firedBlock', f, 0, -0.146, 0, 0.24, 0.233, 0.247, 0.009);
      for (let k = 0; k < n; k++) {
        const r = R(0.163, 0.182);
        box(a, 'firedBlock', f, R(-0.013, 0.013), 0.124 + k * 0.086, R(-0.013, 0.013), r, 0.044, r, 0.006);
      }
      if (intact) box(a, 'firedBlock', f, 0, 0.995, 0, 0.265, 0.064, 0.269, 0.006);
    }
  // Vestiges of a two-colour tessellated border on the lime bed.
  for (let i = 0; i < 39; i++)
    for (let j = 0; j < 4; j++) {
      if ((i > 9 && i < 15 && j >= 2) || (i > 29 && i + j * 2 > 36) || R(0, 1) < 0.056) continue;
      const x = -2.56 + i * 0.135,
        z = -1.49 + 0.132 * j;
      box(
        d,
        j === 0 || j === 3 || (i + j) % 4 < 2 ? 'marble' : 'granite',
        floor,
        x,
        1.301,
        z,
        0.066,
        0.027,
        0.063,
        0.005,
        true,
      );
    }
}

// Short stretches of surviving flagstones. Set each stone in the terrain
// individually so their broken edges follow the falling level of the lane.
function debris(b: Builder) {
  const d = new Acc();
  for (const [f, width, n] of [
    [offset(river, 2.1, 7.81), 2.73, 7],
    [offset(river, -4.55, 7.64), 2.67, 4],
    [frame(-163.58, -257.1, 0.16), 2.15, 17],
    [frame(-157.45, -268.08, 0.04), 2.2, 8],
  ] as const) {
    for (let i = 0; i < n; i++) {
      let x = 0;
      while (x < width - 0.17) {
        const w = Math.min(R(0.54, 1.14), width - x);
        if (w > 0.34 && R(0, 1) > 0.25) {
          const p = offset(f, x + w / 2, -i * 0.61, R(-0.039, 0.039));
          const flags = Array.from({ length: 8 }, (_, k) => {
            const t = (k * PI) / 4 + PI / 8;
            return [
              Math.sign(cos(t)) * Math.abs(cos(t)) ** 0.35 * w * 0.482,
              Math.sign(sin(t)) * Math.abs(sin(t)) ** 0.35 * 0.3,
            ];
          });
          sweep(
            d,
            'limestone',
            [
              [-0.18, 1],
              [0.036, 1],
              [R(0.057, 0.092), 0.87],
            ].map(([h, r]) => flags.map(([u, v]) => p.p(r * u, h + R(-0.012, 0.012), r * v))),
          );
        }
        x += w;
      }
    }
  }
  for (const [x, z, r] of [
    [-165.8, -264.7, 1.22],
    [-147.7, -257.52, 1.66],
    [-158.76, -268, 0.82],
    [-151.8, -260.66, 0.68],
    [-161.76, -255.15, 0.85],
    [-156, -248.7, 1.22],
    [-150.44, -247.75, 0.71],
    [-153.05, -247.11, 0.61],
    [-148.48, -281.58, 0.95],
    [-164.31, -279.84, 0.85],
    [-160.05, -281.43, 1.08],
    [-168.44, -285.14, 0.91],
    [-157.86, -286.94, 1.53],
    [-162.8, -273.33, 0.68],
    [-156.9, -291.81, 1.09],
  ])
    for (let i = 0; i < 14; i++) {
      const t = R(0, PI * 2),
        l = R(0.02, r);
      const f = frame(x + l * cos(t), z + l * sin(t), t * 0.72);
      const w = R(0.075, 0.263) * (1 - (0.41 * l) / r);
      box(d, i % 3 ? 'firedBlock' : 'limestone', f, 0, -0.013, 0, w, 0.04 + w * R(0.12, 0.69), w * 0.63, 0.029);
    }
  d.flush(b);
}

export function viaBagni(b: Builder) {
  const datum = b.absY;
  withStream(373866356, () => {
    const a = new Acc(),
      d = new Acc();
    const flush = () => {
      a.flush(b, true);
      d.flush(b);
    };
    try {
      chambers(b, a, d);
      flush();
      yard(b, a, d);
      // The shed and court sit at different ground levels.
      flush();
      b.absY = 29.83;
      heatingFloor(b, a, d);
      flush();
      b.absY = null;
      debris(b);
    } finally {
      b.absY = datum;
    }
    for (const [seed, x, z, nx, nz, h, width] of [
      [611, -160.05, -270.55, -0.05, 1, 3.25, 2.4],
      [612, -148.58, -257.44, -0.16, -1, 2.35, 1.65],
      [613, -167.67, -260.5, 1, 0, 1.85, 2.6],
      [614, -155.64, -250.16, 0, 1, 1.47, 1.56],
    ])
      overgrow(b, { x, z, ry: 0, w: 1, d: 1, seed, ivy: [{ u: 0, v: 0, nx, nz, h, width }] });
    overgrow(b, {
      x: river.o.x,
      z: river.o.z,
      ry: -0.76,
      w: 14,
      d: 12,
      seed: 615,
      ivy: [-6.26, 6.21].map((u) => ({ u, v: 6.37, nx: 0, nz: 1, h: 3.47, width: 2.1 })),
    });
  });
}
