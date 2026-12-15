import { wornEdge } from './worn-stone';
// Sant'Ilario at Porta Aurea. Keep the two distinct tiburia and semicircular
// apse. The liturgical furnishings and burial court are reconstructions.
// The analogue at the Horse shares the bowed reveals and stone mouldings.
import * as T from 'three';
import { type Builder, rng } from '../builder';
import { Acc, Frame, box, coppo, voussoirs, R, withStream } from '../arch/kit';
import { stroke, jar } from '../arch/workshop';
import { band, bay, cross, consoleLamp, SettledBay } from './petrus-caballi';
import { fastTerrain, toWorldXZ } from '../displace';
import type { MatName } from '../materials';
import { markReadable } from './readables';
import { mound, light as graveLamp } from './necropolis';

const { sin, cos, PI } = Math;
const sides = [-1, 1];
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const west = (x: number, z = 0) => Frame.facade(x, z, 0, 1, -1, 0);
const side = (x: number, z: number, s: number) => Frame.facade(x, z, s, 0, 0, s);
const nave = 0.426;

// A full sail from the four springing walls to the crown. The concentric
// ochre and white bands are part of the surface, so there are no gaps when
// the windward wall leans. The outer roofs are entirely above the lining.
function dome(a: Acc, s: number) {
  const x = s * 3.75,
    h = s < 0 ? 8.73 : 9.58;
  const n = 32;
  const row = (i: number, j: number) => {
    const t = (2 * PI * j) / n;
    const square = 1 / Math.max(Math.abs(cos(t)), Math.abs(sin(t)));
    if (!i) return v(x + 3.79 * cos(t) * square, 5.88, 3.81 * sin(t) * square);
    const phi = (PI * (i - 1)) / 24;
    const r = 2.966 * cos(phi) * (1 + 0.014 * sin(3 * t + phi));
    return v(x + r * cos(t) + s * sin(phi) * 0.076, 6.18 + (h - 6.5) * sin(phi), r * sin(t) - 0.05 * sin(phi));
  };
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < n; j++) {
      const p = row(i, j);
      const m = i === 1 || i === 10 ? 'clay' : i === 11 && j % 4 < 2 ? 'gilt' : 'plaster';
      a.quad(m, p, row(i, j + 1), row(i + 1, j + 1), row(i + 1, j), v(x, 4, 0).lerp(p, 2));
    }
  // Each hip meets its neighbour at the same sagging eave corner.
  const apex = v(x + 0.084 * s, h + 1.81, -0.091);
  for (const axis of [0, 1])
    for (const sign of sides) {
      const f = axis ? Frame.facade(x + sign * 3.48, 0, 0, -sign, sign, 0) : side(x, sign * 3.48, sign);
      const outward = !axis || sign === s;
      const section = (j: number) => {
        const u = j / 10,
          droop = (1 - u * u) * (0.054 * sin(7 * u + s) - 0.107);
        return [
          f.p(3.48 * u, 6.02, 0),
          f.p(3.48 * u, h + droop - 0.16, 0),
          f.p(3.71 * u, h + droop - 0.16, 0.23),
          f.p(3.71 * u, h + droop, 0.23),
        ];
      };
      for (let j = -10; j < 10; j++) {
        const l = section(j),
          r = section(j + 1);
        for (let k = 0; k < 3; k++) a.quad(k ? 'brick' : 'rubble', l[k], r[k], r[k + 1], l[k + 1], v(x, h - 0.05, 0));
        a.tri('roof', l[3], r[3], apex, v(x, h - 1, 0));
        coppo(a, 'roof', l[3], apex.clone().lerp(l[3], 0.073), f.y, f.x, j === -10 ? 0.119 : 0.073, 0.045, 3);
      }
      // Roof return over the setback where the nave is wider than the drum.
      const reach = axis && sign !== s ? 0.28 : axis ? 0.39 : 0.76;
      for (let j = -4; j < 4; j++) {
        const p = (i: number, d: number) => f.p(i * (axis ? 1.045 : 0.956), 6.57 - 0.39 * d, d * reach - 0.06);
        a.quad('brick', p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), v(x, 4, 0));
      }
      if (outward) band(a, 'brick', f, h - 0.49, 3.498, 0.079, 0.092);
    }
}

function conch(a: Acc) {
  // Wall, quarter sphere and half cone use the same angular limits. Both
  // edges run into the east arch, even after displacement. The previous
  // half-cone faced sideways and had no independent intrados.
  const n = 24,
    centre = v(7.3, 2.965, 0);
  const p = (r: number, y: number, j: number) => {
    const t = PI * (j / n - 0.5);
    const d = r * (1 + 0.014 * cos(4 * t + y) + 0.012 * sin(7 * t - y));
    return v(7.29 + d * cos(t), y + 0.028 * sin(4 * t + y) * Math.min(1, r), d * sin(t));
  };
  const sweep = (m: MatName, r: number, y: number, R: number, Y: number, inner = true) => {
    for (let j = 0; j < n; j++) {
      const q = p(r, y, j);
      a.quad(m, q, p(r, y, j + 1), p(R, Y, j + 1), p(R, Y, j), inner ? centre.clone().lerp(q, 2) : centre);
    }
  };
  sweep('brick', 2.07, -0.83, 2.04, 1.38);
  sweep('marble', 2.04, 1.38, 1.95, 1.45);
  sweep('marble', 1.95, 1.45, 2.06, 1.54);
  sweep('plaster', 2.06, 1.54, 2.04, 3.07);
  sweep('clay', 2.04, 3.07, 2, 3.194);
  for (let i = 0; i < 12; i++) {
    const t = (PI * i) / 24,
      u = (PI * (i + 1)) / 24;
    sweep(i === 0 ? 'gilt' : 'plaster', 2 * cos(t), 3.194 + 1.971 * sin(t), 2 * cos(u), 3.194 + 1.971 * sin(u));
  }
  sweep('rubble', 2.91, -0.92, 2.75, 1.17, false);
  sweep('block', 2.75, 1.17, 2.74, 1.39, false);
  sweep('rubble', 2.74, 1.39, 2.72, 3.31, false);
  sweep('brick', 2.72, 3.31, 2.69, 3.48, false);
  sweep('rubble', 2.69, 3.48, 2.73, 4.29, false);
  sweep('brick', 2.73, 4.29, 2.97, 4.404, false);
  sweep('block', 2.97, 4.404, 3.01, 4.584, false);
  sweep('roof', 3.01, 4.584, 0, 5.94, false);
  for (let i = 0; i <= n; i++) {
    const t = PI * (i / n - 0.5);
    coppo(a, 'roof', p(3.01, 4.584, i), p(0.16, 5.876, i), v(0, 1, 0), v(-sin(t), 0, cos(t)), 0.092, 0.035, 3);
  }
}

function hall(b: Builder, a: Acc) {
  const entrance = new SettledBay(west(-7.5), 1.16, 3.14, -0.59);
  bay(a, entrance, 4.1, 0.85, 0.95, -0.85, 3.14, 'rubble', 6.31);
  voussoirs(a, 'brick', entrance, 0, 3.14, 0.953, 1.285, -0.133, 0.105, 0, PI, 0.211);
  cross(a, entrance, 0, 5.07, 0.04, 0.588, 'marble');
  band(a, 'block', entrance, 6.122, 4.17, 0.133, 0.165);
  for (const s of sides) {
    for (let j = 0; j < 7; j++) {
      box(a, 'block', entrance, 1.125 * s, 0.205 + j * 0.429, 0, 0.222, 0.222, 0.112, 0.016);
    }
    consoleLamp(b, a, entrance, s * 1.59, 1.865);
    const outer = side(0, s * 4.1, s);
    for (const k of sides) {
      const f = new SettledBay(side(k * 3.75, s * 4.1, s), 0.465, 4.43, k * s * 0.54);
      bay(a, f, 3.788, 0.85, 0.308, 3.34, 4.43, 'rubble', 6.31);
      voussoirs(a, 'brick', f, 0, 4.43, 0.311, 0.532, -0.075, 0.073, 0, PI, 0.158);
      box(a, 'block', f, 0, 3.269, 0.018, 0.526, 0.094, 0.165);
      for (const d of sides) {
        stroke(a, 'block', [f.p(0.122 * d, 3.31, -0.395), f.p(0.132 * d, 4.81, -0.417)], 0.031, 0.04, 6);
        stroke(a, 'block', [f.p(-0.33, 3.965 + 0.231 * d, -0.398), f.p(0.35, 3.94 + 0.231 * d, -0.405)], 0.038);
      }
      const inner = side(k * 3.75, s * 3.25, -s);
      band(a, 'brick', inner, 1.268, 3.801, 0.07, 0.087);
      if (k < 0) consoleLamp(b, a, inner, 0, 1.99);
    }
    band(a, 'block', outer, 0.716, 7.56, 0.115, 0.146);
    band(a, 'brick', outer, 5.79, 7.56, 0.081, 0.103);
    band(a, 'block', outer, 6.13, 7.57, 0.129, 0.151);
    dome(a, s);
  }
  for (const east of [true, false]) {
    const r = east ? 1.891 : 2.536,
      y = east ? 3.072 : 3.198;
    const f = new SettledBay(west(east ? 6.65 : -0.34), r, y, east ? 0.89 : -0.68);
    bay(a, f, east ? 4.11 : 3.68, east ? 0.85 : 0.68, r, -0.85, y, 'plaster', 6.34);
    voussoirs(a, 'brick', f, 0, y, r, r + 0.335, -0.11, 0.095, 0, PI, 0.298);
    for (const s of sides) {
      box(a, 'marble', f, s * (r + 0.286), y - 0.077, 0.039, 0.421, 0.11, 0.229);
      for (let j = 0; j < 6; j++) box(a, 'block', f, s * (r + 0.19), 0.398 + j * 0.48, 0, 0.194, 0.249, 0.072, 0.013);
    }
  }
  conch(a);
}

// A level repaved floor. Two worn treads and the sill bridge the hollow in
// the street. The slabs turn into the wall so the ground stays underneath.
function foundation(b: Builder) {
  const slab = (left: number, right: number, half: number, y: number) => {
    const foot = y === 0.014;
    const g = new T.BoxGeometry(right - left, y + 0.64, 2 * half, 1, 1, foot ? 8 : 1);
    if (foot) {
      // First tread level with the lane. Keep its back under the next riser.
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setX(i, x + .045 * (wornEdge(p.getZ(i)) + (x > 0 ? 1 : 0)));
      }
    }
    b.add(
      g.translate((right + left) / 2, (y - 0.64) / 2, 0),
      'slab',
      undefined,
      true,
      true,
      true,
    );
  };
  slab(-8.683, -8.201, 1.224, 0.014);
  slab(-8.204, -7.72, 1.139, 0.217);
  slab(-7.723, -6.59, 1.066, nave);
  slab(-6.59, 7.54, 3.54, nave);
  // Only the eastern half extends past the nave. Keep the same angular spacing.
  b.add(
    new T.CylinderGeometry(2.312, 2.313, 1, 16, 1, false, 0, Math.PI).translate(7.54, nave - 0.5, 0),
    'slab',
    undefined,
    true,
    true,
    true,
  );
  const solid = (x: number, z: number, w: number, d: number, h = 4, ry = 0) => {
    b.collideShape(new T.BoxGeometry(w, h + 0.55, d, 1, 3, 1).rotateY(ry).translate(x, (h - 0.55) / 2, z), 'stone');
  };
  for (const s of sides) {
    solid(0, s * 3.672, 14.95, 0.85);
    solid(-7.073, s * 2.5, 0.854, 3.18);
    solid(0, s * 2.928, 0.687, 0.944);
    solid(7.075, s * 2.918, 0.857, 2.165);
    solid(3.91, s * 2.067, 0.294, 2.281, 1.52);
  }
  for (let j = 0; j < 12; j++) {
    const t = PI * ((j + 0.5) / 12 - 0.5);
    solid(7.29 + 2.377 * cos(t), 2.377 * sin(t), 0.707, 0.695, 3.15, -t);
  }
  solid(6.07, 0, 1.093, 1.907, 1.463);
}

// Six open oil cups on a pierced hanging ring. All the chains, wicks and
// flames are bent through the same stone field as their ceiling anchor.
function lamps(b: Builder, a: Acc, x: number, y: number, top: number) {
  const p = (i: number, h = 0, r = 0.494) => v(x + r * cos((i * PI) / 12), y + h, r * sin((i * PI) / 12));
  const crown = p(0, 1.16, 0);
  stroke(a, 'bronze', [crown, v(x, top, 0)], 0.016);
  stroke(
    a,
    'bronze',
    Array.from({ length: 25 }, (_, i) => p(i)),
    0.028,
    0.028,
    6,
  );
  for (let i = 0; i < 24; i += 4) {
    if (i % 8 === 0) {
      stroke(a, 'bronze', [p(i), crown], 0.013);
      stroke(a, 'bronze', [p(i), p(i + 12)], 0.018);
    }
    stroke(a, 'bronze', [p(i, -0.103), p(i, 0.049)], 0.038, 0.077, 9);
    b.flame('oil', p(i, 0.047), 0.92);
  }
  b.lamp('poly', p(0, 0.129, 0));
}

// Painted capitals on a fitted front panel. Use the same bowed surface for
// letters and marble to keep all four lines on the stone at grazing angles.
function inscription(a: Acc, f: Frame) {
  const letters: Record<string, string> = {
    '+': '1735',
    E: '20066835',
    H: '062835',
    I: '170268',
    A: '611835',
    L: '0668',
    M: '60044228',
    N: '600828',
    O: '02288660',
    P: '60022553',
    Q: '0228866048',
    R: '6002255348',
    S: '2003355886',
    V: '0727',
    C: '200668',
    T: '0217',
    G: '2006688554',
  };
  const p = (u: number, v: number, d = 0) => f.p(u, 0.921 + v, 0.31 + 0.022 * cos(4.3 * u) * cos(6 * v) + d);
  const inside = p(0, 0, -0.063);
  box(a, 'block', f, 0, 0.921, 0.19, 0.529, 0.369, 0.097, 0.004);
  for (let i = -8; i < 8; i++)
    for (let j = -5; j < 5; j++) {
      const l = i * 0.068,
        r = l + 0.068,
        b = j * 0.074,
        t = b + 0.074;
      a.quad('marble', p(l, b), p(l, t), p(r, t), p(r, b), inside);
      for (const [u, v, x, y] of [
        [l, b, l, t],
        [l, b, r, b],
        [r, b, r, t],
        [l, t, r, t],
      ]) {
        if ((u === x && Math.abs(u) > 0.543) || (v === y && Math.abs(v) > 0.369))
          a.quad('block', p(u, v), p(x, y), p(x, y, -0.091), p(u, v, -0.091), inside);
      }
    }
  for (const [i, line] of ['+ IN HONOREM SCI', 'HILARII', 'QVI LEGERIT ORET', 'PRO ME PECCATORE'].entries()) {
    const step = 0.055;
    for (let j = 0; j < line.length; j++) {
      const seg = letters[line[j]] ?? '';
      const u = (j - line.length * 0.5) * step + 0.006,
        h = 0.294 - 0.153 * i + R(-0.005, 0.005);
      const point = (k: number) => p(u + (k % 3) * 0.019, h - Math.floor(k / 3) * 0.056, 0.006);
      for (let k = 0; k < seg.length; k += 2) {
        const l = point(+seg[k]),
          r = point(+seg[k + 1]);
        const d = r.clone().sub(l).cross(f.z).setLength(R(0.0036, 0.0055));
        a.quad('bronze', l.clone().sub(d), l.add(d), r.clone().add(d), r.sub(d), inside);
      }
    }
  }
}

function sanctuary(b: Builder, a: Acc) {
  const f = west(6.07);
  // A free-standing marble mensa on colonnettes, a dipped paten and a
  // stemmed cup. Each profile returns along the inside, including its foot.
  function lathe(m: MatName, u: number, w: number, y: number, profile: number[][]) {
    const p = (i: number, j: number) => {
      const [r, h] = profile[i],
        t = (j * PI) / 7;
      return f.p(u + r * cos(t), y + h, w + r * sin(t));
    };
    for (let i = 1; i < profile.length; i++)
      for (let j = 0; j < 14; j++) a.quad(m, p(i - 1, j), p(i, j), p(i, j + 1), p(i - 1, j + 1));
  }
  box(a, 'block', f, 0, 0.439, 0, 0.94, 0.139, 0.545, 0.009);
  for (const s of sides)
    for (const end of sides)
      lathe('marble', s * 0.666, end * 0.323, 0.546, [
        [0, 0],
        [0.172, 0],
        [0.171, 0.078],
        [0.118, 0.123],
        [0.133, 0.157],
        [0.099, 0.182],
        [0.085, 0.593],
        [0.13, 0.623],
        [0.125, 0.682],
        [0.169, 0.719],
        [0.163, 0.801],
        [0, 0.813],
      ]);
  inscription(a, f);
  box(a, 'marble', f, 0, 1.362, 0, 0.964, 0.118, 0.513, 0.003);
  box(a, 'block', f, 0, 1.475, 0, 0.989, 0.047, 0.534, 0.001);
  lathe('gilt', -0.239, 0, 1.51, [
    [0, 0],
    [0.108, 0],
    [0.116, 0.016],
    [0.052, 0.052],
    [0.027, 0.091],
    [0.05, 0.112],
    [0.031, 0.147],
    [0.032, 0.183],
    [0.115, 0.221],
    [0.151, 0.297],
    [0.158, 0.384],
    [0.141, 0.384],
    [0.126, 0.307],
    [0.094, 0.258],
    [0, 0.22],
  ]);
  lathe('gilt', 0.209, 0.085, 1.513, [
    [0, 0],
    [0.135, 0.002],
    [0.189, 0.042],
    [0.181, 0.051],
    [0.132, 0.023],
    [0, 0.018],
  ]);
  for (const s of sides) {
    const u = s * 0.783,
      h = s > 0 ? 0.39 : 0.281;
    lathe('bronze', u, -0.114, 1.518, [
      [0, 0],
      [0.087, 0],
      [0.092, 0.026],
      [0.032, 0.047],
      [0.029, 0.116],
      [0.081, 0.146],
      [0.076, 0.168],
      [0, 0.14],
    ]);
    stroke(a, 'marble', [f.p(u, 1.644, -0.114), f.p(u, 1.637 + h, -0.114)], 0.027, 0.021, 9);
    b.lamp('candle', f.p(u, 1.639 + h, -0.114));
  }
  const east = west(8.277);
  cross(a, east, 0, 3.13, 0, 1.06, 'gilt');
  stroke(a, 'bronze', [east.p(0, 3.897, 0), east.p(0, 5.19, 0)], 0.021);
  for (const s of sides) {
    stroke(a, 'bronze', [east.p(s * 0.732, 3.077, 0.017), east.p(s * 0.732, 2.715, 0.017)], 0.009);
    stroke(a, 'gilt', [east.p(s * 0.732, 2.582, 0.017), east.p(s * 0.732, 2.774, 0.017)], 0.015, 0.073, 7);
  }
  // Pair of chancel screens. The pierced designs preserve the central
  // sightline and leave both sides of the altar accessible.
  const screen = west(3.91);
  for (const s of sides) {
    for (const y of [0.544, 1.334]) box(a, 'marble', screen, s * 2.144, y, 0, 1.189, 0.112, 0.136, 0.007);
    for (const u of [1.052, 2.116, 3.131]) {
      box(a, 'block', screen, s * u, 0.937, 0, 0.115, 0.596, 0.14, 0.007);
      box(a, 'marble', screen, s * u, 1.565, 0, 0.156, 0.06, 0.157);
    }
    for (const u of [1.58, 2.624]) {
      const c = s * u;
      const ring = Array.from({ length: 21 }, (_, j) =>
        screen.p(c + 0.398 * cos((j * PI) / 10), 0.94 + 0.334 * sin((j * PI) / 10), 0),
      );
      stroke(a, 'marble', ring, 0.069, 0.068, 7);
      for (const k of sides)
        stroke(a, 'marble', [screen.p(c + k * 0.297, 0.707, 0), screen.p(c - k * 0.295, 1.174, 0)], 0.047);
    }
    consoleLamp(b, a, screen, s * 1.052, 1.752);
  }
  const jars = west(5.863, 2.54),
    vessels = new Acc();
  jar(vessels, jars, 0, 0.03, 0.681, 0.242, rng(711), nave - 0.006);
  jar(vessels, jars, -0.37, 0.332, 0.453, 0.174, rng(708), nave - 0.006);
  vessels.flush(b, false, true);
  lamps(b, a, -3.72, 4.27, 8.69);
  lamps(b, a, 3.673, 4.48, 9.48);
  markReadable('hilarius', 5.54, 1.363, 0, b.absY);
}

function graves(b: Builder) {
  // The plateau falls away beyond the apse. Bed low grave covers into the
  // local soil individually, in two families with a lane between them.
  const a = new Acc();
  for (const s of sides)
    for (let i = 0; i < 7; i++) {
      const x = (i < 3 ? 8.63 : i < 5 ? 11.747 : 14.368) + R(-0.148, 0.164),
        z = s * ([4.469, 5.787, 7.102, 2.793, 4.21, 1.716, 3.202][i] + R(-0.13, 0.13));
      const t = R(-0.105, 0.132),
        f = Frame.facade(x, z, cos(t), -sin(t), sin(t), cos(t));
      mound(a, f, 1.03, 0.476, R(0.178, 0.297), i % 3 === 1);
      if (i === 1 || i === 3 || (i === 5 && s < 0)) {
        for (let j = 0; j < 3; j++) {
          box(a, j === 0 ? 'marble' : 'block', f, (j - 1) * 0.619, 0.141, 0, 0.317, R(0.114, 0.162), 0.394, 0.037);
        }
      }
      if (i === 3 || i === 0 || i === 6) {
        box(a, 'block', f, -0.876, 0.18, 0, 0.111, 0.462, 0.239, 0.027);
        const marker = west(x - 0.976, z + 0.876 * sin(t));
        cross(a, marker, 0, 0.462, 0.025, 0.156, 'marble');
        b.collideShape(
          new T.BoxGeometry(0.214, 0.84, 0.448).rotateY(t).translate(x - 0.876, 0.211, z + 0.876 * sin(t)),
          'stone',
        );
      }
      if (i === 3) graveLamp(b, a, f, -0.886, -s * 0.539);
    }
  a.flush(b);
}

export function sanctusHilarius(b: Builder) {
  const datum = b.absY;
  const [x, z] = toWorldXZ(0, 0, [0, 0]);
  b.absY = fastTerrain(x, z);
  try {
    foundation(b);
    if (b.mode !== 'collide')
      withStream(690, () => {
        const a = new Acc();
        hall(b, a);
        sanctuary(b, a);
        a.flush(b);
      });
  } finally {
    b.absY = datum;
  }
  withStream(691, () => graves(b));
}
