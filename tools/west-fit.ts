import type { P2 } from '../src/benevento/geo';
import type { WestSite } from '../src/benevento/west-plan';
type Box = Pick<WestSite, 'x' | 'z' | 'w' | 'd' | 'ry'>;
const axis = (a: Box) => [
  [Math.cos(a.ry), -Math.sin(a.ry)],
  [Math.sin(a.ry), Math.cos(a.ry)],
];
export function gap(a: Box, b: Box) {
  const bound = (a.w + a.d + b.w + b.d) * 0.5 + 2;
  if (Math.abs(a.x - b.x) > bound || Math.abs(a.z - b.z) > bound) return Infinity;
  const A = axis(a),
    B = axis(b);
  return Math.max(
    ...[...A, ...B].map(([u, v]) => {
      const projection = (r: Box, axes: number[][]) =>
        0.5 * (r.w * Math.abs(u * axes[0][0] + v * axes[0][1]) + r.d * Math.abs(u * axes[1][0] + v * axes[1][1]));
      return Math.abs((a.x - b.x) * u + (a.z - b.z) * v) - projection(a, A) - projection(b, B);
    }),
  );
}
export function protect(barriers: Box[], path: P2[], padding: number) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      dx = path[i][0] - x,
      dz = path[i][1] - z;
    const n = Math.ceil(Math.hypot(dx, dz) / 18);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      barriers.push({
        x: x + dx * t,
        z: z + dz * t,
        w: Math.hypot(dx, dz) / n + 2 * padding,
        d: 2 * padding,
        ry: Math.atan2(-dz, dx),
      });
    }
  }
}
