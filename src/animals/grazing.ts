import type { Species } from './paint';

type SmallAnimal = Exclude<Species, 'horse'>;

// The upper back rolls forward from behind the ribs. Each entry gives
// the motion of the underside and the topline (forward, up), at 40-unit
// intervals from the loin toward the throat. Keep the hindquarters still.
const back = [
  [0, 0, 3, 2], // -120
  [2, 0, 12, 9],
  [5, 0, 25, 23],
  [9, -2, 39, 34], // 0, over the ribs
  [13, -6, 56, 42],
  [16, -12, 65, 32],
  [17, -18, 73, 16], // 120, blade
  [12, -24, 70, -12],
  [5, -23, 49, -40],
  [0, -12, 19, -40],
  [0, -4, 5, -18],
  [0, 0, 0, -4],
];
const roll = { sheep: 0.75, dog: 0.89, cat: 1, pig: 0.52, boar: 0.56 };
export const firstSection = -200;
export const lastRow = 200;

interface Profile {
  height: number;
  slope: number;
  arc: number;
  // Pivot in the upper skull, its travel and final pitch in radians.
  skull: [number, number, number, number, number];
  // Heights of throat and crest, then forward and vertical offsets at
  // those two points. Sections begin at 120 and run toward the muzzle.
  sections: number[][];
}
const profiles: Record<SmallAnimal, Profile> = {
  sheep: {
    height: 400,
    slope: 0.25,
    arc: 32,
    skull: [377, 529, 54, -363, 0.75],
    sections: [
      [215, 499, 0, 0, 22, -9],
      [212, 509, -5, -6, 67, -46],
      [229, 512, -16, -26, 94, -98],
      [270, 530, -35, -70, 111, -154],
      [318, 560, -47, -127, 119, -213],
      [393, 587, -51, -235, 124, -269],
      [433, 600, -9, -315, 125, -321],
    ],
  },
  dog: {
    height: 400,
    slope: 0.25,
    arc: 42,
    skull: [476, 614, 40, -442, 0.93],
    sections: [
      [205, 551, 0, 0, 12, -3],
      [209, 565, 0, -1, 45, -21],
      [258, 578, -6, -10, 87, -65],
      [287, 587, -21, -45, 123, -128],
      [309, 595, -42, -98, 133, -193],
      [366, 616, -55, -159, 145, -258],
      [414, 672, -66, -218, 152, -323],
      [456, 693, -51, -283, 161, -362],
    ],
  },
  cat: {
    height: 400,
    slope: 0.25,
    arc: 37,
    skull: [501, 544, 4, -414, 0.89],
    sections: [
      [210, 524, 0, 0, 13, -4],
      [200, 537, -1, -1, 45, -18],
      [252, 548, -8, -17, 79, -59],
      [269, 546, -26, -56, 107, -110],
      [291, 536, -37, -94, 121, -165],
      [326, 545, -50, -149, 115, -222],
      [349, 595, -59, -192, 114, -272],
      [374, 621, -65, -241, 108, -325],
    ],
  },
  pig: {
    height: 400,
    slope: 0.12,
    arc: 20,
    skull: [343, 349, -36, -166, 0.73],
    sections: [
      [200, 486, 0, 0, 31, -9],
      [196, 504, -4, -3, 65, -37],
      [196, 502, -18, -12, 84, -71],
      [238, 491, -47, -48, 87, -109],
      [237, 471, -85, -91, 65, -147],
    ],
  },
  boar: {
    height: 400,
    slope: 0.12,
    arc: 20,
    skull: [343, 349, -24, -149, 0.65],
    sections: [
      [200, 555, 0, 0, 35, -9],
      [200, 556, -4, -2, 73, -34],
      [196, 542, -18, -9, 95, -62],
      [220, 516, -38, -36, 93, -100],
      [237, 490, -75, -76, 75, -134],
    ],
  },
};

function profile(kind: SmallAnimal) {
  const { height, slope, sections, skull, arc } = profiles[kind];
  const [z, y, dz, dy, pitch] = skull;
  const end = 120 + 40 * sections.length;
  // Cubic B-spline in the coordinate z + slope*(y-height). Precompute
  // the fixed coefficients. Only the skull rotates during the reach.
  const controls = sections.map(([low, high, z0, y0, z1, y1]) => {
    const b = (z1 - z0) / (high - low),
      d = (y1 - y0) / (high - low);
    return [z0 + b * (height - low), b, y0 + d * (height - low), d];
  });
  // Bake the broad shoulder motion once. The neck then shortens over
  // this curve while the weight shifts towards the front feet.
  const shape = new Float32Array((lastRow + 1) * 4);
  const torso = new Float32Array(shape.length);
  const head = new Float32Array(shape.length);
  const depth = kind === 'sheep' || kind === 'pig' ? 280 : 340;
  const base = kind === 'dog' || kind === 'cat' ? 214 : 190;
  // Resolve the spline only once per species. Each row contains the
  // offsets at the reference height and their slopes across the body.
  for (let j = 0; j <= lastRow; j++) {
    const k = 4 * j;
    for (let i = Math.floor(j / 10) - 1; i <= Math.floor(j / 10) + 2; i++) {
      const at = firstSection + 40 * i;
      const t = Math.abs(j / 10 - i);
      const w = t < 1 ? 2 / 3 - t * t + 0.5 * t * t * t : (2 - t) ** 3 / 6;
      const rib = back[(at + 120) / 40];
      if (rib) {
        const [z0, y0, z1, y1] = rib,
          b = (z1 - z0) / depth,
          d = (y1 - y0) / depth;
        torso[k] += w * roll[kind] * (z0 + b * (height - base));
        torso[k + 1] += w * roll[kind] * b;
        torso[k + 2] += w * roll[kind] * (y0 + d * (height - base));
        torso[k + 3] += w * roll[kind] * d;
      }
      if (at < 120) continue;
      if (at < end) {
        const control = controls[(at - 120) / 40];
        for (let m = 0; m < 4; m++) shape[k + m] += w * control[m];
      } else {
        // Once past the poll, all sections follow one rigid rotation.
        head[k] += w * (at - z);
        head[k + 1] += w * (height - y);
        head[k + 2] += w;
        shape[k] += w * dz;
        shape[k + 2] += w * dy;
      }
    }
    const f = Math.min(1, Math.max(0, (firstSection + 4 * j - 110) / (end - 110)));
    head[k + 3] = f * f * (3 - 2 * f);
  }
  return { shape, torso, head, pitch, arc, height, slope };
}

const profilesByKind = new Map<SmallAnimal, ReturnType<typeof profile>>();
export function grazing(kind: SmallAnimal) {
  const data = profilesByKind.get(kind) ?? profile(kind);
  profilesByKind.set(kind, data);
  const { shape, torso, head, pitch, arc, height, slope } = data;
  const rows = new Float32Array(shape.length);
  const update = (dip: number) => {
    const c = Math.cos(pitch * dip) - 1,
      s = Math.sin(pitch * dip);
    const reach = 0.48 * arc * Math.sin(Math.PI * dip);
    // The upper back moves forward first. The muzzle finishes the reach.
    const load = dip * (1 + 0.58 * (1 - dip));
    for (let k = 0; k < rows.length; k += 4) {
      const z = head[k],
        y = head[k + 1],
        w = head[k + 2],
        swing = head[k + 3];
      rows[k] = load * torso[k] + dip * shape[k] + c * z + s * y + reach * swing;
      rows[k + 1] = load * torso[k + 1] + dip * shape[k + 1] + w * (s - slope * c);
      rows[k + 2] = load * torso[k + 2] + dip * shape[k + 2] - s * z + c * y;
      rows[k + 3] = load * torso[k + 3] + dip * shape[k + 3] + w * (c + slope * s);
    }
  };
  return { rows, update, slope, height };
}
