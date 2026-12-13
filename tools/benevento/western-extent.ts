// Palomba fig. 3 transferred into the game's local metre coordinates.
import type { P2 } from '../../src/benevento/geo';
import data from './civitas-nova.json';

const [u, v] = data.pixelOrigin,
  [sx, sy] = data.pixelsPerMeter;
const project = (points: number[][]): P2[] => points.map(([i, j]) => [(i - u) / sx, (j - v) / sy]);
const early = project(data.earlierPixels),
  later = project(data.laterPixels);

export const enclosure = [...later, ...early.slice(1, -1).reverse()];
export { early as earlierEdge, later as outerEdge };
