// node --import tsx tools/bake-fringe.ts > /tmp/fringe.json
// Conjectural groups on the terrace. Bake once so streaming and walking
// never run a fit search. The source plan of the Roman rows stays intact.
import { rng } from '../src/builder';
import { baseHeight, distPolyline, RIVERS, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
import { bankPath, PONS } from '../src/benevento/pontefratto';
import { pottersWay } from '../src/benevento/cellarulo-plan';
import { westFrontages } from '../src/benevento/west-plan';
import rows from '../src/benevento/west-sites.json';
import courts from '../src/benevento/triggio-sites.json';

const random = rng(762071);
const occupied = [...rows, ...courts].map(([, x, z, , w, d]) => [+x, +z, 0.5 * Math.hypot(+w, +d)]);
// Respect living yards, finds, the gallery, arena and the Leproso ramp.
occupied.push([-639, -306, 21], [-1120, -480, 38], [-548, -392, 69], [-593, -214, 77], [-748, -123, 62]);
const terrace: P2[] = [...RIVERS[0].pts, ...RIVERS[2].pts, ...RIVERS[1].pts.slice().reverse()];
const roads = [...westFrontages.map((pts) => ({ pts, w: 2 })), ...ROADS];
type Fabric = 'range' | 'trace' | 'house';
const result: [Fabric, number, number, number, number, number, number][] = [];
function place(x: number, z: number, angle: number, kind: Fabric, extension = false) {
  x = +x.toFixed(2);
  z = +z.toFixed(2);
  const house = kind === 'house';
  const w = +(
    house
      ? 13 + 4 * random()
      : kind === 'range'
        ? 14.6 + random() * 4.6
        : extension
          ? 7.6 + random() * 4.8
          : 8 + 5 * random()
  ).toFixed(2);
  const d = +(
    house
      ? 11 + 3 * random()
      : kind === 'range'
        ? 8.4 + random() * 3.8
        : 7.6 + (extension ? 3.2 : 4) * random()
  ).toFixed(2);
  const r = Math.hypot(w, d) / 2;
  if (z < -778 || !inPoly(x, z, terrace)) return;
  if (occupied.some(([a, b, m]) => Math.hypot(x - a, z - b) < r + m + 2.3)) return;
  if (RIVERS.some((q) => distPolyline(x, z, q.pts) < q.w / 2 + r + 21)) return;
  if (roads.some((q) => distPolyline(x, z, q.pts) < r + q.w / 2 + 2.2)) return;
  const levels = [baseHeight(x, z)];
  for (let i = 0; i < 8; i++)
    levels.push(baseHeight(x + r * Math.sin((i * Math.PI) / 4), z + r * Math.cos((i * Math.PI) / 4)));
  if (Math.min(...levels) < 11.5 || Math.max(...levels) - Math.min(...levels) > (house ? 1.5 : 1.95))
    return;
  result.push([kind, x, z, +angle.toFixed(4), w, d, 740000000 + result.length]);
  occupied.push([x, z, r]);
}
// Small runs opening onto either side of the potters' track. Leave
// stretches of open grass between former premises and across the fork.
for (let i = 1; i < pottersWay.length; i++) {
  const [x, z] = pottersWay[i - 1],
    [a, b] = pottersWay[i],
    l = Math.hypot(a - x, b - z);
  const u = (a - x) / l,
    v = (b - z) / l;
  for (const side of [-1, 1]) {
    if (random() < (i < 7 ? 0.12 : i < 12 ? 0.36 : 0.6)) continue;
    for (let t = 5 + random() * 13; t < l; t += 21 + random() * 6) {
      const offset = side * (15 + random() * 5);
      place(
        x + t * u - v * offset,
        z + t * v + u * offset,
        Math.atan2(-v, u) + (side > 0 ? Math.PI : 0) + 0.13 * (random() - 0.5),
        random() < 0.56 ? 'house' : 'trace',
      );
    }
  }
}
// Group centres and bearings follow the hillside, the former approach
// streets and the river bends. Fewer standing bays on the outer shelves.
const groups = [
  [-705, -213, 0.99, 8],
  [-727, -182, 0.93, 4],
  [-712, -292, 0.52, 9],
  [-678, -347, 0.74, 8],
  [-630, -392, 0.4, 9],
  [-608, -462, -0.22, 7],
  [-556, -484, -0.23, 5],
  [-511, -464, -0.37, 5],
  [-463, -432, -0.42, 5],
  [-417, -410, -0.52, 4],
  [-669, -468, -0.35, 5],
  [-702, -409, 0.53, 6],
  [-742, -343, -0.45, 5],
  [-779, -238, -0.49, 7],
  [-843, -235, -0.24, 4],
  [-825, -390, -0.49, 5],
  [-766, -457, -0.12, 5],
  [-699, -531, -0.18, 4],
  [-795, -560, -0.59, 5],
  [-675, -626, -0.57, 3],
  [-867, -496, -0.32, 6],
  [-920, -317, 0.48, 4],
  [-938, -443, -0.81, 4],
  [-974, -524, 0.42, 4],
  [-933, -612, -0.71, 3],
  [-851, -702, -0.64, 4],
  [-1082, -352, 0.1, 4],
  [-1051, -495, 0.77, 6],
  [-1104, -546, 0.98, 5],
  [-1149, -411, 0.74, 5],
  [-1202, -464, 0.95, 5],
  [-1241, -575, 1.1, 5],
  [-1175, -644, 1.04, 4],
  [-1066, -690, -0.37, 3],
  [-1269, -715, 0.95, 4],
  [-1270, -365, 1.27, 3],
  [-1200, -258, 0.24, 3],
  [-976, -244, 0.22, 3],
  [-995, -732, -0.61, 2],
  [-759, -683, -0.76, 2],
];
for (const [x, z, a, n] of groups) {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (let j = 0; j < n; j++) {
    const u = 22 * ((j % 3) - 1) + random() * 6 - 3,
      v = Math.floor(j / 3) * 24 - 12 + random() * 7 - 3;
    place(
      x + c * u + s * v,
      z - s * u + c * v,
      a + (v > 0 ? Math.PI : 0) + 0.22 * (random() - 0.5),
      random() < (n > 5 ? 0.51 : 0.23) ? 'house' : 'trace',
    );
  }
}
occupied.push([PONS.x, PONS.z, PONS.r]);
roads.push({ pts: bankPath, w: 4 });
// Broken ranges at the town edge. Keep each run on its own bearing,
// interrupted by gaps, then let the old yards fragment into single cells.
// These are scenery hypotheses. The original anchors keep their IDs.
const anchors = result.slice();
for (const [kind, x, z, a, w0, d0] of anchors) {
  const edge = Math.hypot((x + 578) * 0.94, z + 298);
  const near = Math.max(0, 1 - edge / 470);
  const court = kind === 'house';
  const c = Math.cos(a),
    s = Math.sin(a);
  const hand = random() < 0.5 ? -1 : 1;
  // A facing range across a lost yard or a short end return.
  for (const k of [0, 1, -1, 2]) {
    if (random() > (court ? 0.66 : 0.24) + near * 0.36) continue;
    const u =
      k === 0 ? random() * 8 - 4 : k === 2 ? random() * 12 - 6 : hand * k * (w0 * 0.5 + 10 + random() * 6);
    const v =
      k === 0
        ? +d0 * 0.5 + 13 + random() * 9
        : k === 2
          ? -(d0 * 0.5 + 11 + random() * 5)
          : random() * 7 - 3.5;
    const angle =
      a + (k === 0 ? Math.PI : k === 2 ? 0 : (hand * k * Math.PI) / 2) + (random() - 0.5) * 0.12;
    place(
      x + c * u + s * v,
      z - s * u + c * v,
      angle,
      random() < near * 0.29 ? 'house' : random() < 0.39 + near * 0.44 ? 'range' : 'trace',
      true,
    );
  }
}
// Additional court centres break up the long empty shelves on both
// sides of the track. Broad gaps remain for the old channels and groves.
const shelves = [
  [-708, -230, 1, 6],
  [-695, -330, 0.69, 7],
  [-662, -414, -0.24, 8],
  [-594, -490, -0.34, 7],
  [-536, -466, -0.35, 6],
  [-471, -441, -0.37, 6],
  [-410, -420, -0.5, 4],
  [-741, -383, -0.43, 7],
  [-778, -302, -0.47, 6],
  [-824, -283, -0.43, 5],
  [-886, -278, -0.28, 4],
  [-923, -378, -0.53, 5],
  [-843, -453, -0.28, 5],
  [-790, -509, -0.4, 4],
  [-728, -552, -0.37, 5],
  [-872, -571, -0.14, 5],
  [-971, -469, -0.55, 4],
  [-1010, -350, -0.21, 4],
  [-995, -574, -0.43, 4],
  [-888, -656, -0.56, 3],
  [-1167, -372, 0.98, 4],
  [-1124, -428, 0.85, 5],
  [-1172, -500, 0.98, 6],
  [-1241, -515, 1.2, 4],
  [-1242, -440, 1.24, 4],
  [-1209, -609, 1.02, 5],
  [-1146, -606, 0.89, 5],
  [-1022, -633, -0.23, 4],
  [-1275, -732, 1.18, 3],
  [-1197, -742, 1.02, 3],
  [-1101, -758, -0.17, 3],
  [-1034, -744, -0.38, 3],
  [-943, -765, -0.62, 3],
  [-810, -733, -0.77, 3],
  [-826, -620, 0.03, 2],
  [-1075, -570, 0.25, 2],
  [-911, -728, 1.32, 3],
  [-1145, -688, 1.23, 2],
  [-1110, -322, 0.49, 2],
  [-981, -280, 0.28, 2],
];
for (const [x, z, a, n] of shelves) {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (let i = 0; i < n; i++) {
    const u = ((i % 3) - 1) * 22 + random() * 5 - 2.5,
      v = Math.floor(i / 3) * 23 + random() * 5 - 3;
    const angle = a + (i >= 3 ? Math.PI : 0) + (random() - 0.5) * 0.18;
    place(
      x + c * u + s * v,
      z - s * u + c * v,
      angle,
      n >= 5 && random() < 0.29 ? 'house' : random() < 0.56 ? 'range' : 'trace',
      true,
    );
  }
}
// The immediate hinterland is more continuous. Fit a broken second
// rank along the bearings of the surviving groups on the lower hill.
// Outside that belt leave most of the land between yards open.
for (const [kind, x, z, a] of anchors) {
  const r = Math.hypot(x + 555, z + 303);
  if (r > 419 || (r > 264 && kind === 'trace' && random() < 0.7)) continue;
  for (const sign of [-1, 1]) {
    const u = sign * (18 + random() * 15),
      v = 18 + random() * 15;
    const c = Math.cos(a),
      s = Math.sin(a);
    place(
      x + c * u - s * v,
      z - s * u - c * v,
      a + (random() - 0.5) * 0.14,
      random() < 0.35 ? 'house' : 'range',
      true,
    );
  }
}
console.log('[\n' + result.map((p) => JSON.stringify(p)).join(',\n') + '\n]');
