import { Color, MathUtils } from 'three';
import type { Cloth } from './tailor';
import { sideName } from './rig';

const { sin, cos, abs, PI, round } = Math;
const { lerp, smoothstep } = MathUtils;

// Horizontal sections of the last, in millimetres from the ankle.
// z, outer x, inner x. The longest toe is medial, the ball spans the
// metatarsals, the inside waist recedes much further than the outside.
// prettier-ignore
const outline = [
  [204, -19, -19], [201, -4, -32], [193, 14, -42], [177, 31, -49],
  [155, 44, -54], [130, 51, -56], [105, 52, -51], [83, 48, -41],
  [62, 43, -31], [41, 39, -26], [19, 37, -29], [0, 36, -33],
  [-21, 34, -33], [-39, 31, -30], [-53, 25, -24], [-62, 14, -14], [-65, 0, 0],
];
// Front height, heel height, fraction drawn in towards ankle, edge
// allowance, burnish. A thin turned sole, shallow vamp and rolled throat.
// prettier-ignore
const sections = [
  [1, 1, 0, -4, .47], [2, 2, 0, -1, .65], [5, 5, 0, 0, .92],
  [9, 9, 0, 0, .95], [10, 10, 0, -2, .48], [12, 12, 0, -1, .76],
  [18, 20, 0, 0, .96], [27, 34, .023, 0, 1],
  [36, 53, .078, -1, 1], [44, 65, .18, -2, 1.04],
  [50, 76, .32, -3, .96], [60, 85, .46, -3, 1],
  [68, 94, .59, -2, 1.04], [79, 100, .72, -1, .95],
  [93, 105, .84, -1, 1], [108, 110, .94, 0, 1],
  [121, 114, 1, 0, .84], [124, 117, 1, 2, 1.27],
  [128, 121, 1, 2, 1.09], [129, 122, 1, -1, .75], [120, 113, 1, -9, .32],
];

export function makeShoe(g: Cloth, s: number, x: number, seed: number, laced: boolean) {
  const foot = sideName(s) + 'Foot',
    shin = sideName(s) + 'Leg';
  const width = 0.97 + 0.055 * seed;
  const leather = new Color(seed < 0.36 ? 0x633c24 : seed < 0.72 ? 0x543326 : 0x412a21);
  const sole = new Color(0x35231b),
    thong = new Color(0x754329);
  const columns = 32;
  const at = (i: number, j: number) => {
    const a = (j * PI) / 16;
    const [z, outside, inside] = outline[abs(j)];
    const medial = j * s < 0;
    const [toe, heel, rise, lip, tone] = sections[i];
    const axis = s * (medial ? inside : outside);
    const arch = Math.max(0, 1 - ((z - 45) / 66) ** 2) ** 2;
    const tip = smoothstep(z, 144, 207);
    const base = 10 * tip + arch * (medial ? 12 : 2);
    const top = smoothstep(i, 6, 12);
    const front = lerp(smoothstep(z, 0, 140), 0.5 + 0.5 * cos(a), rise);
    const collar = smoothstep(i, 12, 17);
    const dip = (medial ? 5 : 10) * sin(a) ** 4 * collar;
    const waist = smoothstep(i, 7, 13) * (1 - smoothstep(i, 13, 17));
    const w = lerp(axis * width, 46 * sin(a), rise) + (lip + waist * (medial ? 1 : -3)) * sin(a);
    const d = lerp(z, 52 * cos(a), rise) + lip * cos(a);
    // A small compression fold over the flex line, with a recessed tongue.
    const tongue = abs(j) < 2 && i >= (laced ? 10 : 12) && i <= 16;
    const crease = (i === 10 ? -2.8 : i === 11 ? 1.4 : 0) * front;
    const y = lerp(heel, toe, front) + base * (1 - top) - dip + crease - (tongue ? 2 : 0);
    const weight = smoothstep(i, 9, 18) * 0.94;
    return {
      x: x + w * 0.001,
      y: y * 0.001,
      z: d * 0.001,
      weight,
      tone: tone * (tongue ? 0.57 : 1) * (i === 10 ? 0.78 : 1),
    };
  };
  const start = g.next;
  g.ring(
    columns,
    sections.length,
    (i, a) => {
      const j = round((a * 16) / PI);
      const p = at(i, j > 16 ? j - 32 : j);
      return [p.x, p.y, p.z, { [foot]: 1 - p.weight, [shin]: p.weight }, p.tone];
    },
    (i) => (i <= 4 ? sole : leather),
    true,
    7,
    (i) => i,
  );
  g.closeSole(start, columns);

  // Interpolate on the very same section grid for the leather ties.
  // The ends tuck into the quarters and follow the same ankle bend.
  for (let row = laced ? 10 : 12; row < 16; row += 2) {
    for (const dir of laced ? [-1, 1] : [1]) {
      g.ring(
        3,
        9,
        (i, a) => {
          const u = i / 8;
          const j = dir * (u * 5.5 - 2.75);
          const v = row + (laced ? u * 1.91 : 0.55 + 0.64 * u) + (a / PI - 1) * 0.18;
          const c = Math.floor(j),
            r = Math.floor(v);
          const p = at(r, c),
            q = at(r, c + 1),
            b = at(r + 1, c),
            e = at(r + 1, c + 1);
          const sample = (k: 'x' | 'y' | 'z' | 'weight') =>
            lerp(lerp(p[k], q[k], j - c), lerp(b[k], e[k], j - c), v - r);
          const w = sample('weight');
          const height = 0.0024 + 0.0008 * sin(a * 0.5) + 0.0013 * dir * sin(u * PI) ** 4 - 0.004 * (2 * u - 1) ** 6;
          return [
            sample('x'),
            sample('y') + height,
            sample('z') + height,
            { [foot]: 1 - w, [shin]: w },
            a === PI ? 1.05 : 0.52,
          ];
        },
        () => thong,
        false,
        8,
      );
    }
  }
}
