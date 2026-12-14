import { Acc, Frame } from '../arch/kit';
import type { P2 } from './geo';

// The same rectangle drives cutGround (including distant terrain and
// collision) and the paving. Split BOTH axes at the stair jambs so every
// junction has matching vertices after the rotation to float32 world space.
type Bounds = [number, number, number, number];
function apron([x, z, X, Z]: Bounds, [u, v, U, V]: Bounds, depth: number, top: 'ground' | 'slab') {
  const xs = [x, u, U, X],
    zs = [z, v, V, Z];
  return {
    footprint: (): P2[] => [
      [x, z],
      [X, z],
      [X, Z],
      [x, Z],
    ],
    pave(a: Acc, f: Frame) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          if (i === 1 && j === 1) continue;
          const l = xs[i],
            r = xs[i + 1],
            t = zs[j],
            b = zs[j + 1];
          // Flush paving continues the street's world-space texture across
          // the cut. Only the raised castle court has its own stone surface.
          const centre = f.p((l + r) / 2, -depth / 2, (t + b) / 2);
          const layer = (y: number) => [f.p(l, y, t), f.p(r, y, t), f.p(r, y, b), f.p(l, y, b)] as const;
          const base = layer(-depth),
            cap = layer(0);
          a.quad('slab', ...base, centre);
          a.quad(top, ...cap, centre);
          for (let k = 0; k < 4; k++) {
            const next = (k + 1) % 4;
            a.quad('slab', base[k], base[next], cap[next], cap[k], centre);
          }
        }
    },
  };
}

export const burialPaving = apron([-2.72, -7.34, 2.72, 3.97], [-2.25, -5.27, -0.24, 3.53], 0.232, 'ground');
export const cisternPaving = apron([-5.26, -6.24, 5.26, 5.5], [-1.36, -4.55, 1.36, 3], 0.64, 'slab');
