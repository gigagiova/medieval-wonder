/** Shared by the walking surface, the streamed geometry and the parchment.
 * Widths and depths run along the centrelines of the surviving masonry. */
export interface Remnant {
  x: number;
  z: number;
  ry: number;
  L: number;
  h: number;
  brick: boolean;
  open: number;
  profile?: 'gable' | 'return' | 'front' | 'boundary';
  end?: number;
  window?: boolean;
  lintel?: boolean;
}
export interface Shell {
  x: number;
  z: number;
  ry: number;
  w: number;
  d: number;
  h: number;
  roof: number; // signed fraction of one pitch that survives
}

export function houseRemains(
  plan: { shells: Shell[]; ruins: Remnant[] },
  x: number,
  z: number,
  ry: number,
  radius: number,
  random: () => number,
) {
  // Centreline corners and the outer arrises both stay inside the free disc.
  // Only corners and foundation returns survive on the smallest plots.
  const span = radius - 0.41,
    angle = 0.55 + 0.21 * random();
  const w = 2 * span * Math.cos(angle),
    d = 2 * span * Math.sin(angle);
  const full = w > 2.96 && d > 2.06;
  const h = full ? 3.05 + random() * 1.77 : Math.min(w * 0.96, 1.15 + random() * 1.75);
  const roof = full && random() < 0.66 ? (random() < 0.5 ? -1 : 1) * (0.39 + 0.55 * random()) : 0;
  const shell = { x, z, ry, w, d, h, roof };
  plan.shells.push(shell);
  const c = Math.cos(ry),
    s = Math.sin(ry),
    brick = random() < 0.46;
  const wall = (u: number, v: number, L: number, h: number, turn: number, form: Partial<Remnant>) => {
    plan.ruins.push({ x: x + c * u + s * v, z: z - s * u + c * v, ry: ry + turn, L, h, brick, open: 0, ...form });
  };
  wall(0, -d / 2, w + 0.3, h, 0, { profile: full ? 'gable' : undefined, window: full && random() < 0.82 });
  const keep = roof ? Math.sign(roof) : random() < 0.5 ? 1 : -1;
  for (const sign of [keep, -keep]) {
    if (!full && sign !== keep && (w < 1.9 || random() < 0.4)) continue;
    const len = d * (full ? 1 : 0.45 + random() * 0.55);
    const end = sign === keep && full ? h * (0.69 + random() * 0.28) : 0.47 + random() * 0.87;
    wall((sign * w) / 2, (len - d) / 2, len + 0.19, h, -Math.PI / 2, { profile: 'return', end });
  }
  if (full) {
    const open = Math.min(1.2 + random() * 0.64, w * 0.49);
    const lintel = random() < 0.48;
    wall(0, d / 2, w + 0.24, lintel ? 2.52 + random() * 0.78 : 1.06 + random() * 1.26, 0, {
      profile: 'front',
      open,
      lintel,
    });
  }
}

// Site-local rooms, aligned to the edge of the Via Traiana. The first
// still serves as a cart yard. The second shares the old portico's piers.
export function traianaRooms() {
  const ruins: Remnant[] = [],
    shells: Shell[] = [];
  for (const [x, z, w, d, h, ry, roof, open] of [
    [7.45, 9.05, 5.95, 4.16, 4.15, 0.048, 0.72, 2.04],
    [-4.96, 23.96, 4.52, 4.26, 4.8, Math.PI + 0.15, -0.93, 3.96],
    [6.44, 22.58, 5.47, 5.25, 5.69, Math.PI - 0.09, 0.91, 1.74],
    [-7.37, -12.61, 5.63, 4.64, 4.04, Math.PI - 0.19, -0.73, 1.73],
    [6.93, -24.18, 5.04, 4.78, 3.48, Math.PI + 0.11, 0.62, 2.15],
  ]) {
    shells.push({ x, z, w, d, h, ry, roof });
    const c = Math.cos(ry),
      s = Math.sin(ry);
    const brick = x > 0;
    ruins.push({
      x: x - (s * d) / 2,
      z: z - (c * d) / 2,
      L: w + 0.28,
      h,
      ry,
      open: 0,
      brick,
      profile: 'gable',
      window: true,
    });
    for (const sign of [-1, 1]) {
      ruins.push({
        x: x + (sign * c * w) / 2,
        z: z - (sign * s * w) / 2,
        L: d + 0.22,
        h,
        ry: ry - Math.PI / 2,
        profile: 'return',
        brick,
        open: 0,
        end: sign === Math.sign(roof) ? h * 0.89 : 1.16,
      });
    }
    if (open < 3)
      ruins.push({
        x: x + (s * d) / 2,
        z: z + (c * d) / 2,
        L: w + 0.24,
        h: z > 0 ? 3.49 : 1.96,
        ry,
        open,
        brick,
        profile: 'front',
        lintel: z > 0,
      });
  }
  return { ruins, shells };
}
