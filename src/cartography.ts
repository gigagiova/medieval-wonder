import type { P2, River } from './benevento/geo';

// Inside the regional grid, with room for Ponte Fratto north of the main
// walkable rectangle. Both maps use this same piece of the survey.
export const sheet = { x0: -1560, z0: -1080, x1: 1000, z1: 710 };

export function fitSheet(x: number, z: number, zoom: number, width: number, height: number, max: number) {
  const { x0, z0, x1, z1 } = sheet;
  // Fit the whole viewport inside the sheet. Leave a pixel of bleed for
  // fractional device sizes, filtering and rounded share links.
  const min = Math.max((width + 2) / (x1 - x0), (height + 2) / (z1 - z0));
  const k = Math.max(min, Math.min(max, zoom));
  const u = (width + 1) / (2 * k),
    v = (height + 1) / (2 * k);
  return { x: Math.max(x0 + u, Math.min(x1 - u, x)), z: Math.max(z0 + v, Math.min(z1 - v, z)), k };
}

// Continue the upstream Calore at BOTH northern cuts along the channel
// lows of the 5 m DTM. The bend itself is beyond the survey. Never join
// the two cut ends across the ridge or change the playable water levels.
export function mapRivers([upper, sabato, lower]: River[]) {
  const east: P2[] = [
    [700, -1120],
    [712, -1100],
    [728, -1080],
    [742, -1060],
    [755, -1040],
    [770, -1020],
    [783, -1000],
    [803, -980],
    [822, -960],
  ];
  const west: P2[] = [
    [-851, -989],
    [-869, -1003],
    [-884, -1020],
    [-899, -1040],
    [-910, -1060],
    [-921, -1080],
    [-932, -1100],
    [-943, -1120],
  ];
  return [upper, sabato, lower].map(({ name, pts, w }, i) => ({
    name,
    pts: i === 0 ? [...east, ...pts, ...west] : pts,
    w,
  }));
}
