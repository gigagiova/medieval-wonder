// node --import tsx tools/bake-fringe.ts > /tmp/fringe.json
// Conjectural groups on the terrace. Bake once so streaming and walking
// never run a fit search. The source plan of the Roman rows stays intact.
import { rng } from '../src/builder';
import { baseHeight, distPolyline, RIVERS, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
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
const result: (string | number)[][] = [];
function place(x: number, z: number, angle: number, house: boolean) {
  x = +x.toFixed(2);
  z = +z.toFixed(2);
  const w = +(house ? 13 + 4 * random() : 8 + 5 * random()).toFixed(2);
  const d = +(house ? 11 + 3 * random() : 7.6 + 4 * random()).toFixed(2);
  const r = Math.hypot(w, d) / 2;
  if (z < -778 || !inPoly(x, z, terrace)) return;
  if (occupied.some(([a, b, m]) => Math.hypot(x - a, z - b) < r + m + 2.3)) return;
  if (RIVERS.some((q) => distPolyline(x, z, q.pts) < q.w / 2 + r + 21)) return;
  if (roads.some((q) => distPolyline(x, z, q.pts) < r + q.w / 2 + 2.2)) return;
  const levels = [baseHeight(x, z)];
  for (let i = 0; i < 8; i++)
    levels.push(baseHeight(x + r * Math.sin((i * Math.PI) / 4), z + r * Math.cos((i * Math.PI) / 4)));
  if (Math.min(...levels) < 11.5 || Math.max(...levels) - Math.min(...levels) > (house ? 1.5 : 1.95)) return;
  result.push([house ? 'house' : 'trace', x, z, +angle.toFixed(4), w, d, 740000000 + result.length]);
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
        random() < 0.56,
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
      random() < (n > 5 ? 0.51 : 0.23),
    );
  }
}
console.log('[\n' + result.map((p) => JSON.stringify(p)).join(',\n') + '\n]');
