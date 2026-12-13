import { isStreetBed, type Plan, type Feature, type Point } from '../../src/atlas/plan';

// Classify existing streets only. No route is added to connect fragments.
// Across the lower terraces use the local bearing of the ridge above.
export function romanAxes(features: Feature[]): Plan['axes'] {
  const line = features.find((f) => f.id === 'platea')!.pts;
  const dist = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const interpolate = (a: Point, b: Point, t: number): Point => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  const angle = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + dist(line[i - 1], line[i]));
  function sample(t: number) {
    if (t <= 0) return line[0];
    for (let i = 1; i < line.length; i++)
      if (t <= at[i]) return interpolate(line[i - 1], line[i], (t - at[i - 1]) / (at[i] - at[i - 1]));
    return line[line.length - 1];
  }
  function bearing(p: Point) {
    let best = Infinity,
      station = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i],
        L = dist(a, b);
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L)));
      const delta = dist(p, interpolate(a, b, t));
      if (delta < best) {
        best = delta;
        station = at[i - 1] + t * L;
      }
    }
    return angle(sample(station - 70), sample(station + 70));
  }
  const axes: Plan['axes'] = { spine: line, parallel: [], transverse: [] };
  for (const f of features) {
    if (f.type !== 'lane' && f.type !== 'track') continue;
    // Abandoned streets retain their own broken line in the overlay.
    if (isStreetBed(f)) continue;
    for (let i = 1; i < f.pts.length; i++) {
      const a = f.pts[i - 1],
        b = f.pts[i],
        m = interpolate(a, b, 0.5);
      // Cellarulo follows its own bearings on either side of the gate.
      if (f.kind === 'gate-route') {
        axes.parallel.push([a, b]);
        continue;
      }
      if (dist(a, b) < (f.kind === 'branch' ? 5 : 16)) continue;
      if ((m[0] > 370 && m[1] < 0.31 * (m[0] - 508) - 33) || m[0] < -470) continue;
      const d = Math.abs(Math.cos(angle(a, b) - bearing(m)));
      if (d > Math.cos(Math.PI / 12)) axes.parallel.push([a, b]);
      if (d < Math.sin(Math.PI / 12)) axes.transverse.push([a, b]);
    }
  }
  return axes;
}
