import { Acc, Frame } from '../arch/kit';
import { stroke } from '../arch/workshop';
import type { MatName } from '../materials';
import { DETAIL, rng, type Builder } from '../builder';
import { repairedBay } from './west-house';
import { cellarulo, ruins, shelter, cellaruloFinds } from './cellarulo-plan';
import { overgrow, runners } from './west-growth';

const tau = 2 * Math.PI;
const f = Frame.facade(cellarulo.x, cellarulo.z, 0.6, -0.8, 0.8, 0.6);
const pt = (x: number, h: number, z: number) => f.p(x, h, z);

// A single streamed group. The earth comes up around the buried first course.
// All positions, including the finds, go through the same terrain lift.
export function buildCellarulo(b: Builder) {
  const solid = new Acc(),
    detail = new Acc();
  const coll = b.mode === 'collide',
    cheap = coll || DETAIL.mid;
  const random = rng(268003),
    j = () => random() - 0.5;

  // A dressed block keeps its broad bearing surface. Take more material
  // off the exposed crown, with a different wear radius at each corner.
  // All detail levels consume the same seven samples per corner so changing
  // distance never shifts the joints (or the layout of the next course).
  function ashlar(
    m: 'limestone' | 'clay',
    x: number,
    z: number,
    angle: number,
    w: number,
    d: number,
    lo: number,
    hi: number,
    crown = true,
    wear = 1,
  ) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const edge = Math.min(0.082 * wear, w * 0.1, d * 0.13, (hi - lo) * 0.2);
    const cross: number[][] = [];
    for (let i = 0; i < 4; i++) {
      const sx = i === 0 || i === 3 ? -1 : 1,
        sz = i < 2 ? -1 : 1;
      const radius = edge * (1.75 + j() * 1.2);
      const u = sx * (w / 2 - radius + j() * edge * 0.36),
        v = sz * (d / 2 - radius + j() * edge * 0.48);
      const base = j() * edge * 0.42,
        top = j() * edge * (crown ? 1.4 : 0.42);
      const lip = edge * (1 + j() * 0.55),
        bow = j();
      const segments = cheap ? 1 : 2;
      for (let k = 0; k <= segments; k++) {
        const t = ((i + 2 + k / segments) * Math.PI) / 2;
        cross.push([u + radius * Math.cos(t), v + radius * Math.sin(t), base, top, lip]);
      }
      if (!cheap && i % 2 === 0)
        cross.push([w * bow * 0.35, sz * (d / 2 + edge * (0.26 + bow * 0.56)), -base, -top * 0.68, edge]);
    }
    // Bed, belly and shoulder. Extra arc samples soften the lip where the
    // next course is missing. The end joints are tighter than the faces.
    const profile = cheap
      ? [
          [0, 0, 0],
          [1, 0, 0],
        ]
      : [[0, 0, 0.84], [0, 0.8, 0], [1, 1, 0], ...(crown ? [[1, 0.3, 0.3]] : []), [1, 0, 1]];
    const rings = profile.map(([upper, lift, inset]) =>
      cross.map(([u, v, base, top, lip]) => {
        const bevel = inset * lip;
        u *= 1 - (1.3 * bevel) / w;
        v *= 1 - (2 * bevel) / d;
        return pt(x + c * u - s * v, upper ? hi + top - lift * lip : lo + base + lift * lip, z + s * u + c * v);
      }),
    );
    skin(solid, m, rings, x, z, lo, hi);
  }

  function skin(a: Acc, m: MatName, rings: ReturnType<typeof pt>[][], x: number, z: number, lo: number, hi: number) {
    const centre = pt(x, (lo + hi) / 2, z),
      top = rings.at(-1)!;
    for (let i = 0; i < top.length; i++) {
      const k = (i + 1) % top.length;
      for (let l = 1; l < rings.length; l++) {
        const prev = rings[l - 1],
          row = rings[l];
        a.quad(m, prev[i], prev[k], row[k], row[i], centre);
      }
      if (lo > 0) a.tri(m, rings[0][k], rings[0][i], pt(x, lo, z), centre);
      a.tri(m, top[i], top[k], pt(x, hi, z), centre);
    }
  }

  // Hand-sized fragments need broken silhouettes, not tiny dressed blocks.
  function fragment(m: MatName, x: number, z: number, angle: number, w: number, d: number, lo: number, hi: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    // Use the same random stream in both LODs so the fire ring, firewood
    // and potsherds stay in place. Drop the belly ring in the distance.
    const count = 7;
    const edge = Array.from({ length: count }, (_, i) => {
      const t = ((i + j() * 0.38) * tau) / count;
      return [Math.cos(t) * (0.5 + j() * 0.16) * w, Math.sin(t) * (0.5 + j() * 0.16) * d, j()];
    });
    const profile = [[1, 0], ...(cheap ? [] : [[0.96, 0.66]]), [0.59, 0.93]];
    const rings = profile.map(([r, h]) =>
      edge.map(([u, v, k]) =>
        pt(x + r * (u * c - v * s), lo + (hi - lo) * h * (1 + k * 0.35), z + r * (u * s + v * c)),
      ),
    );
    skin(detail, m, rings, x, z, lo, hi);
  }

  for (const [index, building] of ruins.entries()) {
    const fort = index < 2,
      thick = fort ? 1.17 : 0.69;
    for (const [x, z, X, Z, h, H] of building.runs) {
      const L = Math.hypot(X - x, Z - z),
        angle = Math.atan2(Z - z, X - x);
      const dx = (X - x) / L,
        dz = (Z - z) / L;
      const rise = fort ? 0.63 : 0.45;
      for (let row = 0; row * rise < Math.max(h, H); row++) {
        let at = -0.13;
        while (at < L) {
          const span = (fort ? 1.61 : 1.12) + j() * 0.53;
          const end = L - at < span + 0.57 ? L + 0.13 : at + span;
          const mid = (at + end) / 2;
          const t = mid / L,
            height = h + (H - h) * t - 0.17 * Math.sin(t * 3.14);
          const shift = j() * 0.085 + Math.sin(t * 4.1) * 0.057;
          const lo = row * rise - 0.21,
            hi = Math.min(lo + rise + 0.047, height + 0.055 * j());
          const wear = fort ? 0.88 + random() * 0.48 : 1;
          if (hi - lo > 0.16)
            ashlar(
              'limestone',
              x + dx * mid - dz * shift,
              z + dz * mid + dx * shift,
              angle + 0.034 * j(),
              end - at + 0.069,
              thick - row * 0.036 + j() * 0.08,
              lo,
              hi,
              height < hi + rise * 0.65,
              wear,
            );
          at = end;
        }
      }
    }
  }

  // Expose the inside of the pottery furnace through a fallen sector.
  // A thick, tapering shell returns around each break. Fired brick outside,
  // burned lining and a rounded shoulder on the flue side.
  const n = cheap ? 20 : 60;
  const section = (i: number) => {
    const t = 0.43 + ((tau - 0.86) * i) / n;
    const h =
      0.38 +
      1.8 * Math.pow(Math.sin((i / n) * Math.PI), 0.76) +
      0.11 * Math.sin(4 * t) +
      0.052 * Math.sin(7 * t) +
      0.034 * Math.sin(13 * t);
    const sample = (r: number, y: number) => {
      r += 0.036 * Math.sin(3 * t) + 0.024 * Math.sin(9 * t + y);
      // Round the two torn returns into the mouth of the firing chamber.
      const inward = Math.max(0, 1 - (12 * Math.min(i, n - i)) / n);
      const theta = t + (i < n / 2 ? 1 : -1) * inward * (0.98 * (r - 1.72) ** 2 + 0.048 * y);
      return pt(8 - r * Math.cos(theta), y, 13 + r * Math.sin(theta));
    };
    const lip = 1.91 - 0.11 * h * h;
    return [
      sample(1.98, -0.26),
      sample(1.96, h * 0.38),
      sample(lip + 0.145, h * 0.84),
      sample(lip + 0.078, h * 0.965),
      sample(lip, h),
      sample(lip - 0.27, h - 0.028),
      sample(lip - 0.36, h * 0.94 - 0.03),
      sample(lip - 0.42, h * 0.8),
      sample(1.47, h * 0.3),
      sample(1.53, -0.27),
    ];
  };
  let prev = section(0);
  for (let i = 1; i <= n; i++) {
    const cur = section(i),
      centre = prev[1].clone().lerp(cur[8], 0.5);
    for (let k = 0; k < 9; k++)
      solid.quad(k < 4 ? 'brick' : k === 4 ? 'clay' : 'rock', prev[k], cur[k], cur[k + 1], prev[k + 1], centre);
    if (i === 1 || i === n) {
      const end = i === 1 ? prev : cur;
      for (let k = 0; k < 4; k++) solid.quad('clay', end[k], end[k + 1], end[8 - k], end[9 - k], centre);
    }
    prev = cur;
  }
  // Two fire channels survive in the open bottom of the chamber.
  for (const side of [-1, 1]) {
    ashlar('clay', 8.25, 13 + side * 0.62, side * 0.05, 2.49, 0.32, -0.19, 0.44);
    ashlar('clay', 6.47, 13 + side * 0.84, side * -0.26, 1.48, 0.48, -0.21, 0.42);
  }
  // A patch of the firing floor bridges the channels. Build each surviving
  // vent right through the clay, with the broken end facing the visitor.
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < (i === 0 ? 2 : 3); k++) {
      const x = 7.86 + i * 0.42,
        z = 12.58 + k * 0.42;
      const ring = (n: number) => {
        const angle = (tau * n) / 16,
          c = Math.cos(angle),
          s = Math.sin(angle);
        // Round only the external corners, including the broken notch.
        const exposed =
          (n === 2 && i === 2 && k === 2) ||
          (n === 6 && ((i === 0 && k === 1) || (i === 1 && k === 2))) ||
          (n === 10 && i === 0 && k === 0) ||
          (n === 14 && i === 2 && k === 0);
        const r = (exposed ? 0.165 : 0.21) / Math.max(Math.abs(c), Math.abs(s));
        return [
          [r, 0.424],
          [r, 0.56],
          [0.086, 0.56],
          [0.065, 0.534],
          [0.066, 0.424],
        ].map(([rho, h]) => {
          // Shared coordinates keep the slab watertight across vent cells.
          const u = x + rho * c,
            v = z + rho * s;
          return pt(
            u + 0.018 * Math.sin(8 * v + u),
            h + 0.012 * Math.sin(7 * u + 2 * v) + 0.007 * Math.sin(11 * v),
            v + 0.026 * Math.sin(7 * u - 3 * v),
          );
        });
      };
      let a = ring(0);
      for (let n = 1; n <= 16; n++) {
        const q = ring(n);
        const inside = a[1].clone().lerp(q[4], 0.5);
        for (let l = 0; l < 5; l++) {
          // Omit internal side walls between adjoining vent tiles.
          if (l === 0) {
            const side = Math.floor((n + 1) / 4) % 4;
            if (
              (side === 0 && i < 2) ||
              (side === 1 && k < (i === 0 ? 1 : 2)) ||
              (side === 2 && i > 0 && !(i === 1 && k === 2)) ||
              (side === 3 && k > 0)
            )
              continue;
          }
          const m = (l + 1) % 5;
          solid.quad(l > 2 ? 'rock' : 'clay', a[l], a[m], q[m], q[l], inside);
        }
        a = q;
      }
    }
  // A broken doorstep in the tower and a stone beside the hearth.
  ashlar('limestone', -6.62, -4.08, 0.03, 1.87, 0.95, -0.15, 0.676);
  ashlar('limestone', -7.2, 15.5, -0.33, 1.36, 0.76, -0.22, 0.54);
  // The open bay borrows the old back wall. Two uprights under the
  // bowed front beam leave a clear entrance from the hearth court.
  const { u, v, width, depth } = shelter;
  const bay = new Frame(pt(u, 0, v), f.x, f.y, f.z);
  for (const side of [0.41, width - 0.41]) {
    const h = 2.28;
    stroke(
      solid,
      'wood',
      [
        bay.p(side, -0.26, depth * 0.965),
        bay.p(side + 0.03, 1.25, depth * 0.965 + 0.04),
        bay.p(side, h, depth * 0.965),
      ],
      0.108,
      0.093,
      7,
    );
  }
  if (!coll) {
    repairedBay(
      b,
      detail,
      { ...cellarulo, w: width, d: depth, seed: 700, kind: 'house', inhabited: false },
      bay,
      rng(709),
      width,
      depth,
      2.42,
      0.246,
      0.49,
    );
    stroke(detail, 'wood', [bay.p(0.07, 3.48, 0), bay.p(2.4, 3.34, 0), bay.p(width - 0.07, 3.48, 0)], 0.17, 0.161, 7);
    for (const sign of [-1, 1]) {
      const x = sign > 0 ? 0.41 : width - 0.41;
      stroke(
        detail,
        'wood',
        [bay.p(x, 1.57, depth * 0.965), bay.p(x + sign * 0.72, 2.22, depth * 0.965)],
        0.083,
        0.071,
        6,
      );
    }
  }
  solid.flush(b, true, true);
  if (coll) return;

  // Radial profiles can return through the bore or along the inside of a
  // cracked vessel. Match each face normal to the profile's outer side.
  function turn(m: MatName, x: number, z: number, path: number[][], count: number, warp = 0, broken = false) {
    const row = (i: number) => {
      const t = (tau * i) / count,
        breakage = broken ? Math.max(0, Math.cos(2 * t + 0.8)) ** 2 : 0;
      return path.map(([r, h]) => {
        r *= 1 + warp * Math.sin(3 * t + h * 7);
        return pt(x + r * Math.cos(t), h - (h > 0 ? breakage * h * 0.53 : 0), z + r * Math.sin(t));
      });
    };
    let prev = row(0);
    for (let i = 1; i <= count; i++) {
      const next = row(i);
      for (let k = 1; k < path.length; k++) {
        const dr = path[k][0] - path[k - 1][0],
          dh = path[k][1] - path[k - 1][1];
        const t = (tau * (i - 0.5)) / count;
        const inside = prev[k - 1].clone().lerp(next[k], 0.5);
        inside.add(pt(-Math.cos(t) * dh, dr, -Math.sin(t) * dh).sub(f.o));
        detail.quad(m, prev[k - 1], prev[k], next[k], next[k - 1], inside);
      }
      prev = next;
    }
  }
  // Ash and collapsed pots under the firing floor.
  turn(
    'charcoal',
    8,
    13,
    [
      [1.82, -0.22],
      [1.59, 0.071],
      [1.27, 0.113],
      [0, 0.08],
    ],
    26,
    0.041,
  );
  for (let i = 0; i < 34; i++) {
    const x = 6.5 + random() * 1.9,
      z = 13 + j() * 0.65;
    fragment(
      i % 4 === 0 ? 'clay' : 'rock',
      x,
      z,
      j() * 3,
      0.075 + 0.11 * random(),
      0.08,
      0.035,
      0.112 + random() * 0.056,
    );
  }
  // A pair of distorted wasters, partly vitrified together at their shoulders.
  for (const [x, z, q] of [
    [6.55, 15.45, 1],
    [6.98, 15.31, 0.82],
    [12.64, 9.76, 1.25],
    [12.11, 10.01, 0.69],
  ]) {
    turn(
      'clay',
      x,
      z,
      [
        [0.12, -0.09],
        [0.16, 0.05],
        [0.26, 0.31],
        [0.25, 0.43],
        [0.16, 0.56],
        [0.18, 0.61],
        [0.21, 0.625],
        [0.21, 0.66],
        [0.154, 0.65],
        [0.12, 0.56],
        [0.214, 0.395],
        [0.19, 0.22],
        [0, 0.04],
      ].map(([r, h]) => [r * q, h * q]),
      cheap ? 10 : 24,
      0.052,
      x > 6.7,
    );
  }
  // The bead around the perforation of the fired-clay spindle whorl.
  turn(
    'clay',
    -7.19,
    15.53,
    [
      [0.014, 0.539],
      [0.065, 0.544],
      [0.097, 0.589],
      [0.086, 0.61],
      [0.045, 0.659],
      [0.012, 0.66],
      [0.014, 0.539],
    ],
    18,
  );
  turn(
    'bronze',
    -6.64,
    -4.12,
    [
      [0.022, 0.67],
      [0.023, 0.687],
      [0.02, 0.69],
      [0, 0.689],
    ],
    18,
  );
  // Clay from a second firing, in a scatter of flared rim fragments.
  for (let i = 0; i < 24; i++) {
    const x = 6.12 + random() * 3.21,
      z = 15.98 + random() * 1.91;
    const r = 0.091 + random() * 0.094;
    fragment('clay', x, z, j() * 5, r * 1.42, 0.76 * r, -0.045, r * 0.41);
  }
  // A small charcoal fire in a reused room. The kiln has long gone cold.
  for (const [x, z] of [
    [-8.5, 16.8],
    [-5.21, -3.9],
  ]) {
    turn(
      'charcoal',
      x,
      z,
      [
        [0.5, -0.12],
        [0.43, 0.044],
        [0.27, 0.112],
        [0, 0.068],
      ],
      15,
      0.1,
    );
    for (let i = 0; i < 10; i++) {
      const t = (tau * i) / 10,
        r = 0.56 + 0.07 * j();
      fragment(
        'limestone',
        x + r * Math.cos(t),
        z + r * Math.sin(t),
        t + 1.57,
        0.32 + j() * 0.12,
        0.22,
        -0.14,
        0.18 + j() * 0.14,
      );
      stroke(
        detail,
        i % 4 ? 'wood' : 'ember',
        [
          pt(x + 0.28 * Math.cos(t), 0.08, z + 0.28 * Math.sin(t)),
          pt(x + j() * 0.24, 0.16 + j() * 0.07, z + j() * 0.23),
        ],
        0.045,
        0.028,
        5,
      );
    }
    b.lamp('brazier', f.p(x, 0.15, z), false, 'brazier', 0.47);
  }
  // A fall of pale chips along the wall beds, never across the entrance.
  if (!cheap) {
    for (const [i, p] of ruins.entries())
      for (const [x, z, X, Z] of p.runs) {
        const a = Math.atan2(Z - z, X - x);
        for (let k = 0; k < 8; k++) {
          const t = random(),
            offset = (random() < 0.5 ? 1 : -1) * (0.77 + random() * 0.94);
          const u = x + t * (X - x) - offset * Math.sin(a),
            v = z + t * (Z - z) + offset * Math.cos(a);
          if (Math.abs(u) < 2 || Math.hypot(u + 6, v - 1) < 1.67) continue;
          const r = 0.09 + 0.41 * random() ** 3;
          fragment(i === 3 ? 'clay' : 'limestone', u, v, a + j() * 2.7, r * 1.4, 0.74 * r, -r * 0.4, r * 0.48);
        }
      }
  }
  // Wind around the surviving courses, using their true thickness and
  // taper. Keep off the roofed bay, the fire and the four finds.
  const green=new Acc();
  for(const [i,room] of ruins.entries())for(const [j,[x,z,X,Z,h,H]] of room.runs.entries()){
    const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),seed=71932+i*97+j;
    if(L<2.2 || i===2 && j>=3 && j<=5)continue;
    const count=Math.ceil(L/4.5);
    for(let k=0;k<count;k++){
      const t=(k+.5)/count, u=x+t*dx, v=z+t*dz;
      const rise=h+(H-h)*t-.32;
      if(rise<.62 || cellaruloFinds.some(([,a,,b])=>(a-u)**2+(b-v)**2<3.24))continue;
      const side=(seed+k)%2?1:-1;
      runners(green,seed+k*311,L/count,rise,(a,y,d)=>{
        const offset=side*((i<2?.585:.345)-y*.029+d);
        return pt(u+(a*dx-offset*dz)/L,y,v+(a*dz+offset*dx)/L);
      });
    }
  }
  green.flush(b);
  detail.flush(b, false, true);
  for (const [i, [u, v, nx, nz, h, width]] of [
    [-9.84, 1.56, 0, 1, 2.08, 1.7],
    [-8.68, -4.77, 0, 1, 3.13, 2.8],
    [-2.46, -1.13, 1, 0, 2.46, 2.2],
    [13.11, 8.71, 0, 1, 2.05, 2.5],
    [-14.92, 12.9, 1, 0, 1.23, 1.84],
  ].entries())
    overgrow(b, { ...cellarulo, w: 3, d: 3, kind: 'trace', seed: 71308 + i, ivy: [{ u, v, nx, nz, h, width }] });
}
