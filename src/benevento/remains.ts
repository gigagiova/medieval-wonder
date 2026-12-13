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
  rebuilt?: boolean;
}
export interface Shell {
  x: number;
  z: number;
  ry: number;
  w: number;
  d: number;
  h: number;
  outerLeft?: boolean;
  outerRight?: boolean;
  use?: 'wool'|'stores'|'tack'|'household';
  roof: number; // signed fraction of one pitch that survives
}

// Subdivide a surviving range into rooms. The roof has fallen through at
// different places, but there is one party wall per join, no sliver gaps.
export function houseRow(
  plan: { shells: Shell[]; ruins: Remnant[] },
  x: number, z: number, ry: number, bay: number, d: number, count: number, random: () => number,
) {
  const c = Math.cos(ry), s = Math.sin(ry);
  // Assign one facing to a whole surviving house range. The proportion
  // is a reconstruction choice, not a count of excavated houses.
  const brick = random() < 0.67;
  const wall = (u: number, v: number, L: number, h: number, turn: number, form: Partial<Remnant>) => {
    plan.ruins.push({ x: x+c*u+s*v, z: z-s*u+c*v, ry: ry+turn, L, h, brick, open: 0, ...form });
  };
  const cornice = 3.13 + random() * (bay>4 ? 2.05 : 1.16);
  let left = -count*bay/2;
  for (let i=0; i<count; i++) {
    const right = (i+1-count/2)*bay + (i+1<count ? (random()-.5)*.48 : 0);
    const w = right-left, u = (right+left)/2;
    const h = cornice + random()*.43;
    const keep = random()<.5 ? 1 : -1;
    const roof = random()<.76 ? keep*(.34+random()*.63) : 0;
    plan.shells.push({x:x+c*u,z:z-s*u,ry,w,d,h,roof});
    wall(u,-d/2,w+(count===1?.3:0),h,0,{profile:'gable',window:random()<.78});
    for (const sign of [-1,1]) {
      if (i && sign<0) continue;
      const party = sign>0 && i+1<count;
      const end = party || sign===keep ? h*(.67+random()*.31) : .78+random()*1.18;
      wall(u+sign*w/2,0,d+.19,h,-Math.PI/2,{profile:'return',end});
    }
    const lintel = random()<.56;
    wall(u,d/2,w+(count===1?.24:0),lintel ? Math.min(h,2.54+random()*1.04) : 1.25+random()*1.08,0,{
      profile:'front',open:Math.min(1.34+random()*.75,w*.51),lintel
    });
    left=right;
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
