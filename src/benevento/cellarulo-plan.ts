import type { P2 } from './geo';

// An interpretation on the river terrace. These are NOT surveyed find spots.
// Everything below uses the same local doorway frame, +v towards the town.
export const cellarulo = { name: 'Cellarulo', x: -1120, z: -480, ry: Math.atan2(0.8, 0.6) };
export const atCellarulo = (u: number, v: number): P2 => [
  cellarulo.x + 0.6 * u + 0.8 * v,
  cellarulo.z - 0.8 * u + 0.6 * v,
];
export const pottersWay: P2[] = [
  [-664, -246],
  [-678, -258],
  [-705, -270],
  [-762, -296],
  [-817, -325],
  [-875, -351],
  [-908, -364],
  [-961, -398],
  [-1017, -421],
  [-1061, -444],
  atCellarulo(0, 31),
  atCellarulo(0.3, 15),
  atCellarulo(0, 1),
  atCellarulo(-0.4, -17),
  [-1169, -527],
  [-1205, -578],
  [-1233, -639],
  [-1263, -692],
  [-1296, -748],
  [-1306, -790],
];

export const shelter = { u: -15.32, v: 10.94, width: 4.98, depth: 4.96 };
export const shelterInk = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
].map(([x, z]) => atCellarulo(shelter.u + shelter.width * x, shelter.v + shelter.depth * z));

export const cellaruloFinds = [
  ['clayTwins', 6.72, 0.43, 15.4],
  ['spindleStone', -7.19, 0.56, 15.53],
  ['gateStone', -3.4, 1.06, 1.13],
  ['malies', -6.64, 0.69, -4.12],
] as const;

// Each run records the two ends of a surviving wall and the course
// heights there. Both maps derive their pen strokes from these lines.
type Run = [number, number, number, number, number, number];
type Plan = { id: string; title: string; bounds: [number, number, number, number]; runs: Run[] };
export const ruins: Plan[] = [
  {
    id: 'cellTower',
    title: 'The river gate',
    bounds: [-15, -7, -1.9, 2],
    runs: [
      [-14.7, -0.13, -10.1, -0.32, 0.19, 1.46],
      [-10.18, 1.1, -10.35, -5.3, 2.18, 3.75],
      [-10.31, -5.38, -3.04, -5.21, 3.75, 1.84],
      [-3.1, -5.3, -2.98, 1.03, 1.89, 3.03],
      [-10.27, 1, -7.6, 0.98, 2.17, 0.44],
      [-4.85, 1.02, -2.95, 1.07, 1.48, 2.97],
    ],
  },
  {
    id: 'cellSill',
    title: 'Opposite gate pier',
    bounds: [1.95, -4, 14, 2],
    runs: [
      [2.68, 1.05, 2.77, -2.86, 1.42, 0.28],
      [2.72, 0.76, 8.43, 0.45, 1.48, 0.37],
      [10.3, 0.52, 13.72, 0.28, 0.23, 0.5],
    ],
  },
  {
    id: 'cellYard',
    title: 'Courtyard and hearth',
    bounds: [-17, 8, -3.6, 21],
    runs: [
      [-4.6, 10.2, -4.56, 12.14, 0.6, 0.31],
      [-4.58, 15.2, -4.8, 19.16, 0.67, 1.46],
      [-4.8, 19.16, -15.38, 19.37, 1.54, 0.49],
      [-15.38, 19.37, -15.22, 11.1, 0.53, 3.38],
      [-15.22, 11.1, -10.15, 10.9, 3.56, 3.51],
      [-10.43, 10.9, -10.58, 15.8, 3.32, 1.59],
      [-10.55, 18.22, -10.56, 19.2, 0.83, 1.13],
      [-8.61, 10.91, -4.58, 10.2, 0.28, 0.61],
    ],
  },
  {
    id: 'cellKiln',
    title: 'The potters’ workshop',
    bounds: [3.6, 7, 17, 21],
    runs: [
      [4.5, 8.54, 14.57, 8.31, 0.36, 2.38],
      [14.57, 8.31, 14.93, 19.15, 2.37, 0.63],
      [14.93, 19.14, 5.37, 19.57, 0.62, 1.18],
      [5.37, 19.57, 5.28, 16.88, 1.15, 0.46],
      [11.41, 8.42, 11.48, 12.47, 1.97, 0.69],
      [11.52, 15.01, 11.62, 19.28, 0.3, 0.58],
    ],
  },
];
export const kilnRing: P2[] = Array.from({ length: 21 }, (_, i) => {
  const t = 0.43 + (i * (2 * Math.PI - 0.86)) / 20;
  return [8 - 1.89 * Math.cos(t), 13 + 1.89 * Math.sin(t)];
});
export function ruinInk(p: Plan): P2[][] {
  const ink = p.runs.map(([x, z, X, Z]) => [atCellarulo(x, z), atCellarulo(X, Z)]);
  if (p.id === 'cellKiln')
    for (let i = 1; i < kilnRing.length; i++) ink.push([atCellarulo(...kilnRing[i - 1]), atCellarulo(...kilnRing[i])]);
  return ink;
}
