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

// Join the little segments on each worn corner so the pen dashes have
// one phase around the bend. Never draw across a robbed opening.
export function remainsPath(lines: P2[][]) {
  const path = new Path2D();
  let end: P2 | undefined;
  for (const [a, b] of lines) {
    if (!end || a[0] !== end[0] || a[1] !== end[1]) path.moveTo(...a);
    path.lineTo(...b);
    end = b;
  }
  return path;
}

// The same two passes on the parchment and inspection sheet. A light
// earth stain follows the masonry. Keep enough ink at overview scale
// for a single surviving corner to remain visible among the trees.
export function inkRemains(
  c: CanvasRenderingContext2D,
  path: Path2D,
  kind: string,
  k: number,
  wear: number,
) {
  const foot = kind === 'trace',
    house = kind === 'house';
  const opacity = c.globalAlpha;
  c.globalAlpha = opacity * (0.93 - 0.32 * wear);
  c.lineWidth = Math.max(1.84, 2 / k);
  c.strokeStyle = foot ? '#91643936' : '#9360354a';
  c.stroke(path);
  c.setLineDash([Math.max(2.56, 2.33 / k), Math.max(1.95, 1.8 / k)]);
  c.lineWidth = Math.max(house ? 1.02 : 0.77, (foot ? 0.9 : 1.04) / k);
  c.strokeStyle = house ? '#44301fe3' : foot ? '#56452bbb' : '#51402acf';
  c.stroke(path);
  c.setLineDash([]);
  c.globalAlpha = opacity;
}

// A single broken pen stroke leaves real parchment between marks.
// Keep the gaps open even at town scale, where a round cap can fill them.
export function inkStreetBed(c: CanvasRenderingContext2D, path: Path2D, k: number, direction?: string) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const unit = Math.max(0.8, 0.85 / k);
  c.lineWidth = direction ? Math.max(1.05, 1.25 / k) : Math.max(0.72, 1 / k);
  c.strokeStyle = direction ?? '#57553398';
  c.setLineDash([6 * unit, 5 * unit, 2 * unit, 4 * unit]);
  c.stroke(path);
  c.restore();
}
