// Cellarulo shares the regional elevation grid in geo.ts.
type P2 = [number, number];
/** The patch of ground this module supplies (world x/z). */
export const CELLARULO = { x0: -1500, x1: -1175, z0: -1100, z1: -800 };

// ---------------------------------------------------------------- the Calore's real course
// OSM way 838750109, downstream (north → south), ending on the point where
// geo.json's resampled course enters the main map (index 286).
const OSM: P2[] = [[-1344.0, -1170.7], [-1355.6, -1098.8], [-1352.0, -1026.1], [-1347.4, -884.6], [-1339.4, -809.0], [-1339.5, -801.2]];
/** The real course resampled every ~12 m and smoothed. */
export const CELLARULO_COURSE: P2[] = (() => {
  let total = 0;
  const seg = OSM.slice(1).map((b, k) => { const a = OSM[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); total += l; return l; });
  const n = Math.round(total / 12);
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    let s = (i / n) * total, k = 0;
    while (k < seg.length - 1 && s > seg[k]) { s -= seg[k]; k++; }
    const t = Math.min(1, s / seg[k]), a = OSM[k], b = OSM[k + 1];
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  for (let r = 0; r < 3; r++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [(pts[i - 1][0] + 2 * pts[i][0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * pts[i][1] + pts[i + 1][1]) / 4];
  return pts;
})();
