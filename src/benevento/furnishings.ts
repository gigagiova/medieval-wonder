import { bench } from '../arch/bench';
import * as T from 'three';
import { Builder, DETAIL, rng } from '../builder';
import { cookingHearth } from '../arch/hearth';
import { bough } from '../arch/carve';
import { candle } from '../lights';
import type { MatName } from '../materials';
import type { IFrame } from './interiors';
import { Acc, Frame, box, withStream } from '../arch/kit';

const turn = (p: number[][], n = 12) =>
  new T.LatheGeometry(
    p.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
const pi = Math.PI;
const jug = [
  [0, 0],
  [0.48, 0],
  [0.54, 0.08],
  [0.92, 0.35],
  [1, 0.61],
  [0.87, 0.75],
  [0.41, 0.85],
  [0.4, 0.94],
  [0.53, 0.96],
  [0.51, 1],
  [0.34, 0.99],
  [0.34, 0.87],
  [0, 0.71],
];
const crock = [
  [0, 0],
  [0.52, 0],
  [0.82, 0.11],
  [1, 0.56],
  [0.96, 0.77],
  [0.67, 0.92],
  [0.83, 0.95],
  [0.77, 1],
  [0.62, 0.94],
  [0.82, 0.54],
  [0, 0.14],
];

// Dimensions of the large furnishings in the room frame. Only these silhouettes
// enter collision: a fluted bowl or a fold in linen never becomes a snag.
type Footprint = [u: number, w: number, width: number, depth: number, height: number];
export function roomPlan(f: IFrame, kind: string) {
  const { L, D, T: t } = f;
  const mid = D * 0.5;
  const jars: Footprint[] = [];
  if (kind === 'horreum')
    for (let i = 0; i < 6; i++) jars.push([i < 3 ? L * 0.226 : L * 0.772, mid + ((i % 3) - 1) * 1.42, 0.886, 0.886, 1.13]);
  if (kind === 'cella') for (let i = 0; i < 6; i++) jars.push([t + 0.739 + i * 1.33, D - t - 0.594, 0.748, 0.748, 1.09]);
  const tables: Partial<Record<string, Footprint>> = {
    hospitium: [L * 0.475, mid, 0.772, 2.513, 0.844],
    scola: [L * 0.408, mid, 1.328, 0.748, 0.881],
    officina: [L * 0.452, mid + 0.286, 1.581, 0.785, 0.876],
  };
  const prop = (...dims: Footprint) => dims;
  // Rule 22. Individual beds in one room, a passage down the middle
  // and one night lamp at the end. Share the plan with collision.
  if (kind === 'dormitorium') {
    const bed = (u:number,w:number) => prop(u,w,1.02,2,.32);
    return {
      desk: prop(L/2,D-t-.36,.84,.56,.881), jars,
      first: bed(t+.59,t+1.13), second: bed(L-t-.59,t+1.13),
      third: bed(t+.59,D-t-1.13), fourth: bed(L-t-.59,D-t-1.13),
    };
  }
  return {
    desk: prop(L - t - 0.55, D * 0.55, 0.897, 1.49, 0.881),
    bench: L > 5.72 && !['pistrinum', 'horreum', 'fabrica'].includes(kind) ? prop(L - t - 1.339, D * 0.55, 0.323, 1.4, 0.476) : null,
    pallet: ['domus', 'hospitium', 'scola', 'medicus'].includes(kind) ? prop(t + 0.596, t + 1.177, 0.972, 1.917, 0.294) : null,
    hearth: !['pistrinum', 'figulina', 'oratorium', 'textrinum', 'fabrica', 'cella'].includes(kind)
      ? prop(t + 0.85 + (D < 4.5 ? 0.599 : 0), D - t - 0.852, 0.984, 0.874, 0.688)
      : null,
    oven:
      kind === 'figulina'
        ? prop(L * 0.351, mid, 1.845, 1.68, 1.25)
        : kind === 'pistrinum'
          ? prop(t + 0.994, mid + 0.31, 1.486, 1.41, 1.443)
          : null,
    chest: !['oratorium', 'cella', 'pistrinum'].includes(kind) && L > 5.2 ? prop(L * 0.5, D - t - 0.414, 1.09, 0.623, 0.572) : null,
    loom: kind === 'textrinum' ? prop(L * 0.256, mid, 0.241, 1.587, 2.165) : null,
    forge: kind === 'fabrica' ? prop(L * 0.35, mid, 1.184, 1.028, 0.932) : null,
    stump: kind === 'fabrica' ? prop(L * 0.6, mid + 0.4, 0.411, 0.411, 0.812) : null,
    wheel: kind === 'figulina' ? prop(L * 0.567, mid + 0.374, 0.493, 0.493, 0.715) : null,
    altar: kind === 'oratorium' ? prop(L * 0.5, D - t - 0.414, 1.045, 0.695, 0.97) : null,
    table: tables[kind],
    jars,
  };
}

// Raised patches of salvaged brick at the door and a beaten floor behind.
// Single-sided skins keep the thickness of the underlying rubble. Each
// uneven lower edge of limewash turns back to meet the wall.
function finish(a: Acc, f: IFrame, frame: Frame, r: () => number) {
  const { L, D, T: t, H1 } = f;
  const p = frame.p.bind(frame);
  const down = p(0, -3, 0);
  const n = Math.ceil((L - 2 * t) / 0.64),
    m = Math.ceil((D - 2 * t) / 0.64);
  const floor = (i: number, j: number) =>
    p(t - 0.08 + ((L - 2 * t + 0.16) * i) / n, 0.046 + 0.008 * Math.cos(i * 4 + j), t - 0.08 + ((D - 2 * t + 0.16) * j) / m);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) a.quad('soil', floor(i, j), floor(i + 1, j), floor(i + 1, j + 1), floor(i, j + 1), down);
  for (let j = 0; j < 6; j++) {
    let u = f.door - 0.86 + r() * 0.16;
    while (u < f.door + 0.69) {
      const width = 0.26 + r() * 0.4;
      const w = t + 0.05 + j * 0.322;
      if (j < 3 || r() > 0.15 * j) {
        const y = 0.079 + r() * 0.01;
        const v = [p(u, y, w + 0.02), p(u + width - 0.01, y, w), p(u + width - 0.03, y, w + 0.307), p(u + 0.01, y, w + 0.312)];
        const mat = r() < 0.28 ? 'clay' : 'limestone';
        // Taper the short limestone returns, keeping the original bed.
        const bed = v.map(corner => corner.clone().setY(.022));
        if (mat === 'limestone') {
          const centre = p(u + width / 2, y, w + .16);
          for (const corner of v) {
            const inward = centre.clone().sub(corner);
            corner.addScaledVector(inward, .037 / inward.length());
          }
        }
        a.quad(mat, v[0], v[1], v[2], v[3], down);
        for (let k = 0; k < 4; k++) {
          const l = (k + 1) % 4;
          a.quad(mat, v[k], v[l], bed[l], bed[k], p(u + width / 2, 0.035, w + 0.15));
        }
      }
      u += width;
    }
  }
  // Follow the full inside perimeter with one mesh, through four coved
  // corners and back to the door reveal. Acc shares each displaced seam.
  // The short turn under the broken edge exposes the thickness of the lime.
  const phase = r() * 6.28;
  const roomRadius = 0.224,
    inset = t + roomRadius;
  const sections: { u: number; w: number; dx: number; dz: number; s: number }[] = [];
  function mark(u: number, w: number, dx: number, dz: number) {
    const last = sections.at(-1);
    const s = last ? last.s + Math.hypot(last.u - u, last.w - w) : 0;
    if (!last || s - last.s > 0.001) sections.push({ u, w, dx, dz, s });
  }
  function run(u: number, w: number, dx: number, dz: number) {
    const last = sections.at(-1)!;
    const n = Math.ceil(Math.hypot(last.u - u, last.w - w) / 0.26);
    for (let i = 1; i <= n; i++) mark(last.u + ((u - last.u) * i) / n, last.w + ((w - last.w) * i) / n, dx, dz);
  }
  function roundCorner(cx: number, cz: number, start: number) {
    for (let k = 1; k <= 4; k++) {
      const angle = start - pi * 0.125 * k;
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      mark(cx - roomRadius * dx, cz - roomRadius * dz, dx, dz);
    }
  }
  // End the plaster beside each jamb without obscuring the door opening.
  mark(Math.max(inset, f.door - f.dw * 0.5 - 0.283), t, 0, 1);
  run(inset, t, 0, 1);
  roundCorner(inset, inset, pi * 0.5);
  run(t, D - inset, 1, 0);
  roundCorner(inset, D - inset, 0);
  run(L - inset, D - t, 0, -1);
  roundCorner(L - inset, D - inset, -pi * 0.5);
  run(L - t, inset, -1, 0);
  roundCorner(L - inset, inset, -pi);
  run(Math.min(L - inset, f.door + f.dw * 0.5 + 0.283), t, 0, 1);

  const length = sections.at(-1)!.s;
  let prev: T.Vector3[] = [];
  for (const { u, w, dx, dz, s } of sections) {
    const blend = Math.min(1, s / 0.32, (length - s) / 0.32);
    const ridge = 0.37 * Math.sin(phase + s * 0.785) + 0.146 * Math.sin(s * 2.4 - phase);
    const chip = 0.071 * Math.cos(phase + s * 6.39) + 0.046 * Math.sin(s * 11.3 + phase);
    const foot = Math.max(0.105, 0.621 + ridge + chip);
    const surface = (height: number, depth: number) => {
      // Low, broad rises over rubble beneath, smaller trowel passes above.
      const bow = 0.022 * Math.sin(s * 1.41 + phase + height * 0.84) + 0.012 * Math.cos(s * 3.77 - height * 2.286);
      const d = (depth + bow) * blend - 0.055 * (1 - blend);
      return p(u + dx * d, height, w + dz * d);
    };
    const ps = [
      surface(foot + 0.042, -0.053),
      surface(foot, 0.056),
      surface(foot + 0.073, 0.069),
      surface(1.567 + ridge * 0.362, 0.064),
      surface(2.448 + chip * 1.41, 0.057),
      surface(H1 + 0.063, 0.055),
    ];
    if (prev.length) {
      const inside = p(u - dx * 0.346, foot + 0.071, w - dz * 0.346);
      for (let i = 1; i < ps.length; i++) a.quad('plaster', prev[i - 1], prev[i], ps[i], ps[i - 1], inside);
    }
    prev = ps;
  }

  // Hand-hewn beams sit in pockets above the limewash. Vary bark loss,
  // the amount of sag and the direction of twist from tree to tree.
  const beamCount = Math.max(2, Math.round((L - 2 * t) / 1.1));
  for (let i = 0; i < beamCount; i++) {
    const x = t + ((i + 0.5) * (L - 2 * t)) / beamCount;
    const sag = 0.028 + 0.063 * r(),
      bend = 0.127 * (r() - 0.5);
    const steps = Math.max(4, Math.ceil((D - 2 * t) / 1.19));
    const knots = Array.from({ length: steps + 1 }, (_, j) => {
      const v = j / steps,
        curve = Math.sin(pi * v);
      return [
        x + bend * curve + 0.016 * Math.cos(i + v * 5),
        H1 - 0.094 - sag * curve,
        t - 0.128 + v * (D - 2 * t + 0.256),
        0.141 - 0.027 * curve + 0.021 * r(),
      ];
    });
    bough(a, frame, knots, 7);
  }
  for (const sign of [-1, 1]) {
    // Curved knee braces carry a smoke-darkened cross beam.
    const u = sign === 1 ? t : L - t;
    const w = D * 0.68;
    bough(a, frame, [
      [u, 1.94, w, 0.11],
      [u + sign * 0.2, 2.32, w, 0.073],
      [u + sign * 0.62, 2.76, w + 0.034, 0.081],
      [u + sign * 1.13, 3.06, w, 0.094],
    ]);
  }
  bough(
    a,
    frame,
    [
      [t - 0.1, 3.13, D * 0.68, 0.18],
      [L * 0.28, 3.11, D * 0.68, 0.133],
      [L * 0.58, 3.06, D * 0.68 + 0.034, 0.142],
      [L - t + 0.12, 3.16, D * 0.68, 0.158],
    ],
    7,
  );
  // A tapered light with its recess splayed out to the room. Turn the
  // jambs and sill into the plaster so no strip of daylight opens at a seam.
  const light = (x: number, y: number, width: number, height: number, back: boolean) => {
    const depth = (z: number) => (back ? D - t - z : t + z);
    const point = (u: number, v: number, z: number) => p(x + u * width, y + v * height, depth(z));
    const profile = [
      [-0.99, -1],
      [0.91, -0.94],
      [1, 0.47],
      [0.79, 0.81],
      [0.18, 1],
      [-0.58, 0.92],
      [-0.92, 0.71],
    ];
    const intoWall = point(0, 0, -1);
    const center = point(0, 0, 0.109);
    const opening = profile.map(([u, v]) => point(u, v, 0.106));
    const border = profile.map(([u, v]) => point(u * 1.29, v * 1.19, 0.176));
    const meeting = profile.map(([u, v]) => point(u * 1.52, v * 1.31, -0.025));
    for (let i = 0; i < opening.length; i++) {
      const k = (i + 1) % opening.length;
      a.tri(back ? 'iron' : 'window', opening[i], opening[k], center, intoWall);
      a.quad('block', opening[i], border[i], border[k], opening[k], intoWall);
      a.quad('plaster', border[i], meeting[i], meeting[k], border[k], intoWall);
    }
    if (back)
      for (const side of [-1, 1])
        bough(
          a,
          frame,
          [
            [x + side * 0.104, y - height - 0.065, depth(0.158), 0.024],
            [x + side * 0.095, y - 0.034, depth(0.146), 0.018],
            [x + side * 0.081, y + height + 0.031, depth(0.152), 0.023],
          ],
          5,
          'wood',
        );
  };
  light(L * 0.4, 2.55, 0.319, 0.352, true);
  if (L - f.door > 2.33) light(f.door + f.dw * 0.5 + 0.85, 1.791, 0.112, 0.293, false);
}

// The frame of the doorway is left-handed. Build all outlines, handles,
// tabletops and their contents together before applying the room's warp.
// A rim and the handle soldered to it will always move as one.
export function household(b: Builder, f: IFrame, seed: number, kind: string, id: string) {
  const plan = roomPlan(f, kind);
  const r = rng(seed + 441);
  const { L, D, T: th } = f;
  const room = Frame.facade(f.a.x, f.a.y, f.e.x, f.e.y, f.inn.x, f.inn.y);
  const p = room.p.bind(room);
  const acc = new Acc();
  const mirrored = f.e.cross(f.inn) < 0;
  const near = !DETAIL.mid;
  function piece(m: MatName, g: T.BufferGeometry, u: number, y: number, w: number, yaw = 0) {
    const vs = g.attributes.position,
      points: T.Vector3[] = [];
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let i = 0; i < vs.count; i++)
      points.push(p(u + c * vs.getX(i) - s * vs.getZ(i), y + vs.getY(i), w + c * vs.getZ(i) + s * vs.getX(i)));
    const v = (i: number) => points[g.index ? g.index.getX(i) : i];
    for (let k = 0; k < (g.index?.count ?? vs.count); k += 3) acc.tri(m, v(k), v(k + (mirrored ? 2 : 1)), v(k + (mirrored ? 1 : 2)));
  }
  function vessel(u: number, y: number, w: number, radius: number, h: number, round = false) {
    const yaw = r() * pi;
    piece('clay', turn(round ? crock : jug, near ? 10 : 6).scale(radius, h, radius), u, y, w, yaw);
    if (near && !round) {
      piece(
        'clay',
        new T.TorusGeometry(0.52, 0.095, 4, 8).scale(radius, h * 0.44, radius).translate(radius * 0.74, h * 0.72, 0),
        u,
        y,
        w,
        yaw,
      );
    }
  }
  const rod = (q: number[][], m: MatName = 'wood', n = 5) => bough(acc, room, q, n, m);
  function rail(m: MatName, u: number, y: number, w: number, x: number, h: number, z: number) {
    box(acc, m, room, u, y, w, x / 2, h / 2, z / 2, Math.min(0.008, h * 0.05));
  }
  function panel(cols: number, rows: number, pos: (i: number, j: number) => T.Vector3, mat: (i: number, j: number) => MatName) {
    let prev: T.Vector3[] = [];
    for (let j = 0; j <= rows; j++) {
      const row = Array.from({ length: cols + 1 }, (_, i) => pos(i / cols, j / rows));
      if (j)
        for (let i = 1; i <= cols; i++) {
          const m = mat(i, j);
          acc.quad(m, prev[i - 1], prev[i], row[i], row[i - 1]);
          acc.quad(m, prev[i - 1], row[i - 1], row[i], prev[i]);
        }
      prev = row;
    }
  }
  function table(x: number, z: number, width: number, length: number, top: number) {
    const boards = Math.max(2, Math.round(width / 0.29));
    for (let i = 0; i < boards; i++)
      rail('wood', x + ((i + 0.5) / boards - 0.5) * width, top - 0.042, z, width / boards - 0.009, 0.082, length + r() * 0.024);
    for (const k of [-1, 1]) {
      const w = z + length * 0.36 * k;
      rail('wood', x, top - 0.111, w, width * 0.95, 0.085, 0.128);
      for (const j of [-1, 1]) {
        rod([
          [x + j * width * 0.402, -0.028, w + 0.045 * k, 0.048],
          [x + j * width * 0.345, 0.38, w, 0.038],
          [x + j * width * 0.317, top - 0.081, w, 0.056],
        ]);
      }
    }
    // Cross rails tie the central stretcher into both pairs of splayed legs.
    for (const k of [-1, 1])
      box(acc, 'wood', room, x, .25, z + (length * .36 + .016) * k, width * .38, .045, .046, 0, true);
    rail('wood', x, 0.25, z, 0.083, 0.072, length * 0.78);
  }
  function oil(u: number, y: number, w: number) {
    piece(
      'clay',
      turn(
        [
          [0, 0],
          [0.065, 0],
          [0.087, 0.038],
          [0.052, 0.065],
          [0.023, 0.059],
          [0.019, 0.04],
          [0, 0.04],
        ],
        10,
      ),
      u,
      y,
      w,
    );
    rod(
      [
        [u - 0.05, y + 0.037, w, 0.031],
        [u - 0.124, y + 0.064, w, 0.018],
      ],
      'clay',
    );
    b.lamp('oil', p(u - 0.124, y + 0.071, w));
  }
  function coal(x: number, y: number, z: number, size: number) {
    piece(
      'ember',
      turn(
        [
          [0, 0],
          [1, 0],
          [0.79, 0.04],
          [0, 0.07],
        ],
        9,
      ).scale(size, 1, size * 0.81),
      x,
      y,
      z,
    );
    for (let i = 0; i < (near ? 15 : 6); i++) {
      const a = i * 2.399,
        t = size * Math.sqrt((i + 1) / 15);
      piece(
        i % 5 ? 'charcoal' : 'ember',
        new T.IcosahedronGeometry(0.056 + r() * 0.043).scale(1.24, 0.65, 1),
        x + Math.cos(a) * t,
        y + 0.08 - r() * 0.032,
        z + Math.sin(a) * t * 0.83,
        a,
      );
    }
  }
  function hearth(x: number, z: number) {
    const axis = mirrored ? room.x.clone().negate() : room.x;
    cookingHearth(acc, new Frame(p(x,0,z), axis, room.y, room.z), false, seed);
    b.lamp('torch', p(x,.163,z), false, 'brazier', .48);
    // The former coal scatter drew two samples per lump. Keep the other
    // furnishings on their original random sequence.
    for (let i=0; i<(near ? 30 : 12); i++) r();
    if (near)
      for (let i = 0; i < 5; i++) {
        const u = x + 0.59 + (i % 3) * 0.135;
        rod([
          [u, 0.084 + Math.floor(i / 3) * 0.113, z - 0.29, 0.059],
          [u + 0.03, 0.092 + Math.floor(i / 3) * 0.11, z + 0.28 + r() * 0.19, 0.072],
        ]);
      }
  }
  function cloth(u: number, w: number, y: number, width: number, h: number) {
    panel(
      14,
      9,
      (i, j) =>
        p(
          u + (i - 0.5) * width * (1 + 0.094 * j),
          y - h * j + j * (-0.327 * i * (1 - i) + 0.013 * Math.cos(i * 13)),
          w + j * (0.037 * Math.sin(24 * i + j) + 0.017 * Math.cos(57 * i) - 0.11),
        ),
      (_, j) => (j === 8 ? 'clay' : 'cloth'),
    );
  }
  function bed(x: number, z: number) {
    for (const s of [-1, 1])
      rod([
        [x + s * 0.458, 0.154, z - 0.99, 0.069],
        [x + s * 0.462, 0.137, z + 0.1, 0.062],
        [x + s * 0.447, 0.147, z + 0.98, 0.075],
      ]);
    for (let i = 0; i < 7; i++) rail('wood', x, 0.135, z - 0.843 + i * 0.278, 0.907, 0.072, 0.244);
    // Pale bolster with a loose blanket falling to the floor on one side.
    piece('straw', new T.SphereGeometry(1, 12, 7).scale(0.468, 0.132, 0.28), x, 0.254, z - 0.692);
    panel(
      16,
      14,
      (i, j) => {
        const a = (i - 0.5) * 1.19;
        const edge = Math.min(1, Math.abs(a / 0.59));
        return p(
          x + a * (1 - 0.103 * edge ** 5),
          0.32 - 0.236 * edge ** 8 + 0.022 * Math.cos(26 * j + 3 * i) + 0.021 * Math.sin(29 * i + 6 * j),
          z - 0.588 + j * 1.55 + 0.05 * Math.sin(i * 6),
        );
      },
      (_, j) => (j === 2 || j === 12 ? 'straw' : j === 13 ? 'clay' : 'cloth'),
    );
  }
  function kiln(x: number, z: number, bread: boolean) {
    // An open firing chamber. The front edge rises into a proper throat,
    // beneath a lip of reused brick, with the fire sitting inside the shell.
    const y = bread ? 0.61 : 0.22;
    const rad = bread ? 0.85 : 1.03;
    piece(
      'rubble',
      turn(
        [
          [0.98, 0],
          [1, y - 0.09],
          [0.95, y],
          [0, y],
        ],
        15,
      ).scale(rad, 1, rad),
      x,
      0,
      z,
    );
    const count = 22;
    const crown = p(x, y + rad * 1.18, z);
    const center = p(x, y + 0.23, z);
    const shape = (k: number, t: number, inner = false) => {
      const a = (2 * pi * k) / count;
      const hole = Math.max(0, 1 - (Math.sin(a / 2) / 0.312) ** 2);
      const start = hole > 0 ? 0.18 + 0.404 * Math.sqrt(hole) : 0;
      const v = start + t * (1.18 - start);
      const r = rad * (0.92 - 0.31 * v - 0.31 * v * v + (inner ? -0.091 : 0));
      return p(x + r * Math.cos(a), y + rad * v, z + r * Math.sin(a));
    };
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < count; i++) {
        const pt = (u: number, v: number) => shape(i + u, (j + v) / 6);
        acc.quad(j === 0 ? 'brick' : 'plaster', pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1), center);
        if (j === 0) acc.quad('brick', pt(0, 0), pt(1, 0), shape(i + 1, 0, true), shape(i, 0, true), crown);
        if (j === 5) acc.tri('clay', pt(0, 1), pt(1, 1), crown, center);
      }
    const rim = [];
    for (let i = -3; i <= 3; i++) {
      const v = shape(i, 0);
      const local = v.sub(room.o);
      rim.push([local.dot(room.x) + 0.023, v.y, local.dot(room.z), 0.072]);
    }
    rod(rim, 'brick', 7);
    piece('iron', new T.SphereGeometry(1, 10, 6).scale(0.424, 0.4, 0.517), x - 0.047, y + 0.21, z);
    coal(x + 0.462, y, z, 0.304);
    b.lamp('brazier', p(x + 0.54, y + 0.06, z), false, 'brazier', 0.47);
  }
  function loom(x: number, z: number) {
    for (const s of [-1, 1]) {
      rod([
        [x + 0.133, 0.01, z + s * 0.822, 0.072],
        [x, 1.23, z + s * 0.804, 0.058],
        [x - 0.136, 2.31, z + s * 0.836, 0.067],
      ]);
      rod([
        [x - 0.246, 0.034, z + s * 0.846, 0.051],
        [x + 0.018, 0.874, z + s * 0.809, 0.041],
      ]);
    }
    rod([
      [x - 0.11, 2.17, z - 0.993, 0.081],
      [x - 0.098, 2.13, z, 0.076],
      [x - 0.107, 2.177, z + 0.988, 0.074],
    ]);
    rod([
      [x + 0.114, 0.923, z - 0.976, 0.039],
      [x + 0.14, 0.973, z + 0.94, 0.042],
    ]);
    panel(
      18,
      16,
      (i, j) => p(x - 0.081 + j * 0.196 + 0.019 * Math.sin(i * 47), 2.153 - j * 1.048 - 0.124 * i * (1 - i), z + (i - 0.5) * 1.458),
      (i, j) => (j === 3 || j === 12 || i === 2 || i === 17 ? 'clay' : j === 10 ? 'straw' : 'cloth'),
    );
    for (let i = 0; i < 10; i++) {
      const v = z + (i - 4.5) * 0.143,
        y = 0.29 + r() * 0.082;
      for (const s of [-1, 1])
        rod(
          [
            [x + 0.112, 1.114, v + 0.055 * s, 0.009],
            [x + 0.14, 0.966, v + 0.04 * s, 0.008],
            [x + 0.114, y + 0.102, v, 0.006],
          ],
          'straw',
          3,
        );
      piece(
        'clay',
        turn(
          [
            [0, 0],
            [0.061, 0.014],
            [0.057, 0.064],
            [0.031, 0.133],
            [0, 0.144],
          ],
          7,
        ),
        x + 0.114,
        y,
        v,
      );
    }
  }
  function drying(u: number, y: number, w: number) {
    rod(
      [
        [u, y, w, 0.012],
        [u, y - 0.23, w, 0.009],
      ],
      'straw',
      4,
    );
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399;
      const end = p(u + 0.137 * Math.sin(a), y - 0.374 - 0.208 * r(), w + 0.14 * Math.cos(a));
      acc.tri('leaf', p(u, y - 0.19, w), end, end.clone().add(new T.Vector3(0.053, 0.091, 0.022)));
    }
  }
  withStream(seed + 413, () => {
    if (near) finish(acc, f, room, rng(seed + 441));
    const cx = L * 0.5,
      cz = D - th - 0.414,
      mid = D / 2;
    const [u, w] = plan.desk;
    if (plan.first) {
      for (const [x,z] of [plan.first,plan.second,plan.third,plan.fourth]) bed(x,z);
      table(...plan.desk);
      oil(u-.22,.883,w+.025);
      rail('wood',u+.092,.918,w,.302,.072,.374);
      rail('bone',u+.092,.96,w,.278,.018,.346);
      rail('wood',u+.092,1.27,w+.343,.055,.56,.086);
      rail('wood',u+.092,1.39,w+.305,.329,.056,.048);
      acc.flush(b);
      return;
    }
    if (plan.hearth) hearth(plan.hearth[0], plan.hearth[1]);
    table(...plan.desk);
    if (plan.table) table(...plan.table);
    oil(u, 0.883, w - 0.47);
    vessel(u - 0.032, 0.884, w + 0.47, 0.115, 0.09, true);
    // Each readable article has a physical counterpart at its anchor.
    if (id === 'domusGraeca') {
      // A small panel icon, seen from the side of the desk facing the room.
      rail('wood', u + 0.073, 1.114, w, 0.052, 0.466, 0.382);
      rail('clay', u + 0.042, 1.115, w, 0.018, 0.414, 0.332);
      for (const [dy, dz, h] of [
        [0.104, 0.006, 0.087],
        [0.015, 0.056, 0.047],
      ]) {
        const x = u + 0.028;
        piece('gilt', new T.CylinderGeometry(h, h, 0.009, 12).rotateZ(pi / 2), x, 1.115 + dy, w + dz);
        piece('bone', new T.SphereGeometry(h * 0.591, 9, 6).scale(0.24, 1.083, 0.797), x - 0.009, 1.115 + dy, w + dz);
        rod(
          [
            [x - 0.014, 1.115 + dy - h * 0.55, w + dz - h * 0.34, 0.009],
            [x - 0.014, 1.115 + dy + h * 0.52, w + dz - h * 0.29, 0.011],
            [x - 0.014, 1.115 + dy + h * 0.65, w + dz, 0.01],
            [x - 0.014, 1.115 + dy + h * 0.48, w + dz + h * 0.353, 0.01],
            [x - 0.014, 1.115 + dy - h * 0.598, w + dz + h * 0.32, 0.009],
          ],
          'iron',
        );
      }
      piece('cloth', new T.SphereGeometry(0.128, 10, 6).scale(0.14, 0.808, 0.854), u + 0.015, 1.013, w - 0.028);
    } else if (kind === 'officina') {
      piece('gilt', new T.CylinderGeometry(0.048, 0.048, 0.008, 14), u, 0.892, w);
      rail('gilt', u, 0.899, w, 0.008, 0.007, 0.054);
      rail('gilt', u, 0.899, w, 0.034, 0.007, 0.008);
    } else if (kind === 'horreum') {
      for (let i = 0; i < 5; i++)
        rod(
          [
            [u - 0.171, 0.903, w - 0.133 + i * 0.052, 0.016],
            [u + 0.197, 0.903, w - 0.134 + i * 0.064, 0.014],
          ],
          'wood',
        );
    } else if (kind === 'figulina') {
      rail('brick', u, 0.915, w, 0.331, 0.064, 0.224);
      rail('iron', u, 0.949, w, 0.081, 0.003, 0.007);
    } else if (kind === 'textrinum') {
      piece(
        'bone',
        turn(
          [
            [0, 0],
            [0.052, 0.012],
            [0.034, 0.044],
            [0, 0.048],
          ],
          10,
        ),
        u,
        0.884,
        w,
      );
      rod(
        [
          [u, 0.885, w, 0.009],
          [u, 1.12, w, 0.007],
        ],
        'wood',
      );
    } else {
      rail('wood', u, 0.901, w, 0.393, 0.036, 0.402);
      rail('bone', u, 0.925, w, 0.345, 0.014, 0.362);
      if (near) for (let j = 0; j < 7; j++) rail('iron', u - 0.122 + j * 0.036, 0.934, w, 0.006, 0.004, 0.166 + r() * 0.119);
    }
    if (plan.bench) {
      const [u0, w0, depth, length, height] = plan.bench;
      const seat = p(u0,0,w0);
      bench(b, seat.x, seat.z, f.ry + pi/2, length, depth, height-.04,
        { base: .04, fit: 'earth', collide: false });
    }
    if (plan.chest) {
      rail('wood', cx, 0.218, cz, 1.09, 0.505, 0.623);
      piece(
        'wood',
        new T.CylinderGeometry(0.322, 0.322, 1.114, 10, 1, false, 0, pi)
          .rotateZ(pi / 2)
          .rotateX(-pi / 2)
          .scale(1, 0.54, 1),
        cx,
        0.467,
        cz,
      );
      for (const s of [-1, 1]) {
        rail('iron', cx + 0.388 * s, 0.264, cz - 0.321, 0.047, 0.428, 0.021);
        piece('iron', new T.TorusGeometry(0.328, 0.014, 4, 10, pi).rotateY(pi / 2).scale(1, 0.54, 1), cx + 0.388 * s, 0.467, cz);
      }
      rail('bronze', cx, 0.42, cz - 0.332, 0.088, 0.15, 0.024);
    }
    if (near) {
      const railY = 2.245 + 0.068 * r();
      rod([
        [th, railY + 0.04, cz + 0.22, 0.063],
        [cx, railY, cz + 0.23, 0.056],
        [L - th, railY + 0.052, cz + 0.22, 0.067],
      ]);
      if (kind !== 'oratorium') cloth(cx + 0.155, cz + 0.23, railY, Math.min(1.48, L * 0.26), 0.942);
      for (let i = 0; i < (kind === 'medicus' ? 7 : 2); i++) drying(L - th - 0.394 - i * 0.285, railY, cz + 0.155);
      const span = Math.min(2.413, D - 2 * th - 0.47);
      rail('wood', th + 0.22, 1.613, mid, 0.357, 0.064, span);
      for (const k of [-1, 1])
        rod([
          [th, 1.227, mid + 0.337 * span * k, 0.047],
          [th + 0.354, 1.599, mid + 0.337 * span * k, 0.035],
        ]);
      for (let j = 0; j < 4; j++)
        vessel(th + 0.218, 1.65, mid + (j - 1.5) * span * 0.22, 0.08 + r() * 0.055, 0.17 + r() * 0.187, j === 2);
    }
    if (plan.pallet) bed(plan.pallet[0], plan.pallet[1]);
    if (plan.oven) kiln(plan.oven[0], plan.oven[1], kind === 'pistrinum');
    if (plan.loom) loom(plan.loom[0], plan.loom[1]);
    switch (kind) {
      case 'fabrica': {
        const x = plan.forge![0];
        piece(
          'rubble',
          turn(
            [
              [0.587, 0],
              [0.632, 0.08],
              [0.592, 0.81],
              [0.56, 0.876],
              [0, 0.877],
            ],
            12,
          ).scale(1.12, 1, 1),
          x,
          0,
          mid,
        );
        piece(
          'brick',
          turn(
            [
              [0.555, 0.784],
              [0.587, 0.954],
              [0.516, 0.971],
              [0.431, 0.877],
            ],
            12,
          ),
          x,
          0,
          mid,
        );
        coal(x, 0.881, mid, 0.41);
        b.lamp('brazier', p(x, 0.956, mid), false, 'brazier', 0.63);
        const ux = plan.stump![0];
        piece(
          'wood',
          turn(
            [
              [0.319, 0],
              [0.249, 0.18],
              [0.225, 0.47],
              [0.229, 0.641],
              [0, 0.641],
            ],
            10,
          ),
          ux,
          0,
          mid + 0.4,
        );
        piece(
          'iron',
          turn(
            [
              [0.192, 0.64],
              [0.175, 0.684],
              [0.096, 0.711],
              [0.102, 0.773],
              [0.154, 0.823],
              [0.163, 0.864],
              [0, 0.864],
            ],
            8,
          ).scale(1.241, 1, 0.88),
          ux,
          0,
          mid + 0.4,
        );
        for (let i = 0; i < 4; i++)
          rod(
            [
              [th + 0.274, 1.205, mid - 0.69 + i * 0.295, 0.019],
              [th + 0.308, 1.617, mid - 0.63 + i * 0.295, 0.021],
              [th + 0.227, 1.732, mid - 0.628 + i * 0.295, 0.014],
            ],
            'iron',
          );
        break;
      }
      case 'figulina': {
        for (let i = 0; i < 9; i++) vessel(L * 0.741, 0.003, th + 0.582 + i * 0.428, 0.12 + r() * 0.086, 0.238 + r() * 0.306);
        const ux = plan.wheel![0];
        piece(
          'wood',
          turn(
            [
              [0.359, 0.046],
              [0.369, 0.144],
              [0.074, 0.164],
              [0.074, 0.671],
              [0.294, 0.685],
              [0.286, 0.74],
              [0, 0.74],
            ],
            12,
          ),
          ux,
          0,
          mid + 0.374,
        );
        vessel(ux, 0.74, mid + 0.374, 0.163, 0.244, true);
        break;
      }
      case 'pistrinum': {
        for (let j = 0; j < 3; j++)
          piece('straw', new T.SphereGeometry(0.145, 10, 5).scale(0.853, 0.536, 1.08), u - 0.275, 0.965, w - 0.404 + j * 0.394, r());
        break;
      }
      case 'horreum':
        // Raised dolia, open throats and lids. Keep a broad central aisle.
        for (let i = 0; i < 6; i++) {
          const [x, z] = plan.jars[i];
          const h = 1.05 + r() * 0.257;
          piece('clay', turn(crock, 12).scale(0.546, h, 0.546), x, 0.057, z);
          if (i % 3) piece('wood', new T.CylinderGeometry(0.429, 0.457, 0.059, 12), x, h + 0.067, z);
          else
            piece(
              'straw',
              turn(
                [
                  [0.38, 0],
                  [0.225, 0.027],
                  [0, 0.044],
                ],
                10,
              ),
              x,
              h - 0.043,
              z,
            );
        }
        break;
      case 'officina': {
        const [x, z] = plan.table!;
        for (let i = 0; i < 3; i++)
          piece('bronze', new T.TorusGeometry(0.063, 0.007, 4, 12).rotateX(pi / 2), x - 0.38 + i * 0.159, 0.883, z);
        oil(x + 0.565, 0.878, z);
        break;
      }
      case 'medicus':
        for (const y of [1.45, 1.93]) {
          rail('wood', L - th - 0.175, y, mid, 0.392, 0.055, D - 2 * th - 0.726);
          for (let i = 0; i < 6; i++)
            vessel(L - th - 0.209, y + 0.031, th + 0.671 + i * ((D - 2 * th - 1.342) / 5), 0.069 + r() * 0.043, 0.132 + r() * 0.137);
        }
        break;
      case 'oratorium': {
        rail('marble', cx, 0.508, cz, 1.045, 0.931, 0.695);
        rail('wood', cx, 1.73, cz + 0.305, 0.766, 0.993, 0.057);
        rail('gilt', cx, 1.7, cz + 0.264, 0.081, 0.723, 0.039);
        rail('gilt', cx, 1.811, cz + 0.264, 0.531, 0.083, 0.042);
        for (const s of [-1, 1]) {
          const q = p(cx + s * 0.33, 0.975, cz - 0.12);
          candle(b, q.x, q.y, q.z, 0.286);
        }
        break;
      }
      case 'cella': {
        for (let i = 0; i < 6; i++) {
          const [x, z] = plan.jars[i];
          piece(
            'wood',
            turn(
              [
                [0.343, 0],
                [0.441, 0.51],
                [0.334, 1.059],
                [0, 1.059],
              ],
              11,
            ),
            x,
            0.042,
            z,
          );
          for (const y of [0.217, 0.825])
            piece(
              'iron',
              turn(
                [
                  [0.398, 0],
                  [0.409, 0.046],
                ],
                11,
              ),
              x,
              y,
              z,
            );
        }
        for (let i = 0; i < 5; i++) rail('wood', L * 0.455 + i * 0.204, 0.07, mid, 0.196, 0.067, 0.8);
        for (const s of [-1, 1]) rail('iron', L * 0.455 + 0.408, 0.113, mid + 0.25 * s, 1.026, 0.021, 0.065);
        break;
      }
      case 'scola': {
        const x = plan.table![0];
        for (let i = 0; i < 4; i++) rail('bone', x - 0.147 + r() * 0.15, 0.893 + i * 0.014, mid + r() * 0.074, 0.315, 0.01, 0.338);
        oil(x + 0.439, 0.886, mid);
        break;
      }
      case 'hospitium': {
        const x = plan.table![0];
        for (let j = 0; j < 4; j++) vessel(x, 0.846, mid - 0.838 + j * 0.526, 0.136, 0.126, true);
        break;
      }
    }
    acc.flush(b);
  });
}

// Timber tie beams, a repaired chancel and the footed vessel of the local
// legend. All dimensions are in the basilica frame, including its rotated copy.
export function sanctuary(b:Builder,x:number,z:number,altarX:number,altarZ:number) {
  const f=Frame.facade(x,z,1,0,0,1),a=new Acc();
  withStream(7832,()=>{
    for(let i=0;i<6;i++){
      const v=2.6+i*3.73;
      box(a,'wood',f,0,8.85,v,3.82,.15,.145,.024);
      for(const s of [-1,1]) {
        box(a,'wood',f,s*3.32,8.62,v,.48,.137,.22,.023);
        b.box('wood',.18,1.83,.17,x+s*2.95,7.184,z+v,0,false,0,s*.71);
      }
    }
    a.flush(b);
  });
  // Bridge the seam beneath the curved rear wall, even over uneven fill.
  for(let i=0;i<12;i++){
    const angle=pi*.5+(i+.5)*pi/12+.08;
    b.box('limestone',1.18,1.57,1.24,altarX+Math.sin(angle)*3.48,-1.12,z+Math.cos(angle)*3.48,angle,false);
  }
  b.box('marble',1.84,.11,1.12,altarX,.648,altarZ,.043,false);
  const foot=turn([[0,0],[.122,0],[.127,.017],[.104,.031],[.042,.056],[.036,.11],[.058,.131],[.029,.158],[.036,.19],[.097,.205],[.134,.266],[.139,.342],[.128,.344],[.119,.27],[.066,.217],[0,.212]],24);
  b.geo('gilt',foot,altarX,.76,altarZ,0,false,0,0,true);
  b.geo('gilt',turn([[0,0],[.14,0],[.172,.026],[.164,.033],[.117,.014],[0,.012]],20),altarX+.31,.76,altarZ+.23,0,false,0,0,true);
  // A suspended cross, mounted between the front columns of the ciborium.
  b.box('iron',.019,.53,.018,altarX,2.59,altarZ+1,0,false);
  b.box('gilt',.115,.87,.048,altarX,1.77,altarZ+1,0,false);
  b.box('gilt',.68,.106,.049,altarX,2.263,altarZ+1.007,0,false);
  for(const side of [-1,1]){
    b.box('gilt',.073,.18,.06,altarX+side*.34,2.222,altarZ+1.007,0,false);
    b.box('gilt',.191,.085,.06,altarX,2.16+side*.405,altarZ+1,0,false);
  }
}
