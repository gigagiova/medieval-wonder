import { upperFrame, storeFrame } from '../arch/lombard';
import { Acc, Frame, box } from '../arch/kit';
import { stroke, jar } from '../arch/workshop';
import { suspendedOil } from '../arch/oil-lamp';
import { type Builder, DETAIL, rng } from '../builder';
import type { Shell } from './remains';
import type { MatName } from '../materials';

// Two possible air rights over existing public lanes. The measured gaps
// are between walls, not between the centrelines of street polylines.
// Coordinates and clearance are checked against the lots in check-trescene.
export const passages = [
  { x: 413.897, z: -98.326, ex: 0.570385, ez: -0.821378, span: 5.04, depth: 3.23, seed: 1917398 },
  { x: 600.024, z: -138.762, ex: 0.994174, ez: 0.107787, span: 6.43, depth: 2.84, seed: 990875 },
];
export const supports = new Set([1917398, 1743180, 990875]);
export const byCourt = (x: number, z: number) => x > 383 && x < 655 && z < 0.31 * (x - 508) - 45 && z > -241;

// Folded wool over a sill or a wooden rail. The two hems are part of
// the same surface as the hanging skin. The outer edge curls back.
function wool(a: Acc, f: Frame, x: number, y: number, z: number, width: number, drop: number, phase: number) {
  const cols = DETAIL.mid ? 6 : 16,
    rows = DETAIL.mid ? [0, 0.45, 1] : [0, 0.08, 0.29, 0.61, 0.83, 0.855, 0.91, 0.96, 1];
  const at = (i: number, t: number) => {
    const s = i / cols,
      bend = Math.sin(s * Math.PI),
      wave = phase + s * 16 + 0.5 * t;
    return f.p(
      x + width * (s - 0.5) * (0.96 + t * 0.1) + 0.048 * Math.sin(4 * t + phase),
      y - t * drop - (0.019 + 0.061 * t) * bend + 0.046 * t * Math.cos(wave * 0.56),
      z + 0.04 * t * bend + (0.009 + 0.055 * t) * Math.sin(wave) + 0.011 * t * Math.sin(2 * wave + t) + 0.045 * t * t,
    );
  };
  for (let i = 1; i <= cols; i++)
    for (let j = 1; j < rows.length; j++) {
      const lo = rows[j - 1],
        hi = rows[j];
      // This is a thin folded sheet. A single reference point behind
      // the cloth can flip the winding of individual folds.
      const m = j === 5 || j === 7 ? 'straw' : 'cloth';
      const p = at(i - 1, lo),
        q = at(i - 1, hi),
        r = at(i, hi),
        s = at(i, lo);
      a.quad(m, p, q, r, s);
      a.quad(m, p, s, r, q);
      if (j === 1) {
        const l = p.clone().addScaledVector(f.z, -0.17),
          h = s.clone().addScaledVector(f.z, -0.17);
        a.quad(m, p, s, h, l);
        a.quad(m, p, l, h, s);
      }
    }
}

// A continuous brick vault seated in both house walls. No piers or
// decoration in the right of way. Springers run into the supporting
// masonry on either side, including where the lane flares out.
export function pontile(b: Builder, p: (typeof passages)[number]) {
  if (b.mode === 'collide') return;
  const a = new Acc(),
    near = !DETAIL.mid,
    east = p.span > 6;
  const f = Frame.facade(p.x, p.z, p.ex, p.ez, -p.ez, p.ex);
  const r = p.span / 2 + 0.31,
    D = p.depth / 2,
    rise = east ? 1.67 : 1.89;
  const spring = east ? 3.14 : 2.71,
    floor = spring + rise + 0.39,
    eave = floor + 1.88;
  const sag = (u: number) => 0.11 * ((u * u) / (r * r) - 1) + 0.034 * Math.sin(u * 1.91);
  const crest = (u: number) => eave + sag(u);
  const n = near ? 28 : 14,
    slices = near ? 5 : 2;
  const arch = (i: number, t: number) => {
    const angle = (Math.PI * i) / n,
      u = -r * Math.cos(angle);
    const h = spring + rise * Math.sin(angle) + 0.052 * Math.sin(3 * angle + 0.46 * t);
    return f.p(u, h, D * t + 0.04 * Math.sin(u * 1.61));
  };
  const inside = f.p(0, eave - 0.2, 0);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= slices; j++) {
      const t = (2 * j) / slices - 1,
        l = t - 2 / slices;
      const above = arch(i, t);
      above.y += 1;
      a.quad('brick', arch(i - 1, l), arch(i, l), arch(i, t), arch(i - 1, t), above);
    }
  }
  for (const side of [-1, 1]) {
    const edge = (u: number) => side * D + 0.04 * Math.sin(u * 1.61);
    const base = (u: number) => f.p(u, floor + sag(u) * 0.5 + 0.085, edge(u) - side * 0.016);
    for (let i = 1; i <= n; i++) {
      const u = -r * Math.cos(((i - 1) * Math.PI) / n),
        v = -r * Math.cos((i * Math.PI) / n);
      a.quad('brick', arch(i - 1, side), arch(i, side), base(v), base(u), inside);
    }
    // Small unglazed lights with deep reveals and inset plank shutters.
    const lights = east ? [-1.26, 0.88] : [0.22 * side],
      hw = east ? 0.286 : 0.373;
    const cuts = [-r, ...lights.flatMap((x) => [x - hw, x + hw]), r];
    const face: MatName = 'plaster';
    // A projecting, bowed wall plate closes both changes of coursing.
    const beam = Array.from({ length: 13 }, (_, i) => {
      const u = r * (i / 6 - 1);
      return f.p(u, floor + sag(u) * 0.5, edge(u) - side * 0.01);
    });
    stroke(a, 'wood', beam, 0.155, 0.161, 8);
    const pt = (u: number, row: number, inset = 0) =>
      f.p(
        u,
        [floor + sag(u) * 0.5 - 0.08, floor + 0.51 + sag(u), floor + 1.36 + sag(u), crest(u)][row],
        edge(u) - inset * side,
      );
    for (let i = 1; i < cuts.length; i++) {
      const lo = cuts[i - 1],
        hi = cuts[i],
        hole = i % 2 === 0;
      const steps = hole ? 1 : Math.ceil((hi - lo) / (near ? 0.51 : 1.25));
      for (let j = 1; j <= steps; j++) {
        const u = lo + ((j - 1) * (hi - lo)) / steps,
          v = lo + (j * (hi - lo)) / steps;
        for (let k = 0; k < 3; k++)
          if (!hole || k !== 1) a.quad(face, pt(u, k), pt(v, k), pt(v, k + 1), pt(u, k + 1), inside);
      }
      if (!hole) continue;
      const x = (lo + hi) / 2,
        y = floor + sag(x);
      for (const k of [1, 2])
        a.quad('limestone', pt(lo, k), pt(hi, k), pt(hi, k, 0.3), pt(lo, k, 0.3), pt(x, k === 1 ? 0 : 3, 0.17));
      for (const u of [lo, hi])
        a.quad(face, pt(u, 1), pt(u, 2), pt(u, 2, 0.3), pt(u, 1, 0.3), pt(u + Math.sign(u - x) * 0.23, 2, 0.1));
      const lit = x < 0.5;
      a.quad(lit ? 'window' : 'wood', pt(lo, 1, 0.29), pt(lo, 2, 0.29), pt(hi, 2, 0.29), pt(hi, 1, 0.29), inside);
      box(a, 'wood', f, x, y + 1.43, edge(x), hw + 0.19, 0.089, 0.108, 0.014);
      box(a, 'marble', f, x, y + 0.47, edge(x), hw + 0.118, 0.058, 0.14, 0.008);
      if (lit) b.lamp('window', pt(x, 1, -0.17));
      if (near) {
        const u = x + hw * 0.61;
        box(a, 'wood', f, u, y + 0.93, edge(x) - 0.14 * side, hw * 0.43, 0.44, 0.065, 0.01);
        for (const h of [0.65, 1.21]) box(a, 'iron', f, u, y + h, edge(x) - 0.06 * side, hw * 0.39, 0.022, 0.022);
        if (lit && side === 1) wool(a, f, x, y + 0.56, edge(x) + 0.18, hw * 2.17, 0.87, x);
      }
    }
    const wall = new Frame(f.p(-r,0,side*D), f.x, f.y, f.z.clone().multiplyScalar(side));
    upperFrame(a,wall,2*r,floor-.05,eave-.068,0,
      lights.map(x=>({u0:r+x-hw,u1:r+x+hw,v0:floor+.4,v1:floor+1.36})),p.seed,true);
    // Pitched roof. The bed and soffit share the bent eaves.
    const roof = (u: number, t: number, dy = 0) => f.p(u, crest(u) + 0.62 * (1 - t) + dy, (D + 0.37) * t * side);
    const count = near ? Math.ceil((r * 2) / 0.29) : 7;
    for (let i = 1; i <= count; i++) {
      const u = r * ((2 * (i - 1)) / count - 1),
        v = r * ((2 * i) / count - 1);
      const mid = roof((u + v) / 2, 0.48, -0.016);
      for (const dy of [-0.11, 0.084])
        a.quad(dy < 0 ? 'wood' : 'roof', roof(u, 0, dy), roof(v, 0, dy), roof(v, 1, dy), roof(u, 1, dy), mid);
      a.quad('wood', roof(u, 1, -0.11), roof(u, 1, 0.084), roof(v, 1, 0.084), roof(v, 1, -0.11), mid);
      for (const end of [u,v]) if(Math.abs(Math.abs(end)-r)<1e-6)
        a.quad('wood',roof(end,0,-.11),roof(end,0,.084),roof(end,1,.084),roof(end,1,-.11),mid);
      if (near) stroke(a, 'roof', [roof(u, 0, 0.089), roof(u, 0.54, 0.078), roof(u, 1.025, 0.075)], 0.083, 0.061, 6);
    }
  }
  a.flush(b);
  suspendedOil(b, p.x, spring + rise - 0.66, p.z, Math.atan2(-p.ez, p.ex), false, false, true);
}

// The old shaft, water and curb stay in their cut in the ground. Each
// pair of forked uprights is bedded in the coping, within its collision.
export function windlass(b: Builder, x: number, z: number, seed: number) {
  const a = new Acc(),
    r = rng(seed * 17),
    near = !DETAIL.mid;
  const yaw = -0.375 + r() * 0.51 + (r() < 0.26 ? 1.37 : 0);
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    f = Frame.facade(x, z, c, -s, s, c);
  const h = 1.93 + 0.37 * r(),
    axle = 0.12;
  const pt = (u: number, y: number, v = 0) => f.p(u, y, v);
  const turn = (u: number, angle: number, rad: number) => pt(u, h + Math.sin(angle) * rad, Math.cos(angle) * rad);
  for (const sign of [-1, 1]) {
    const u = 0.742 * sign,
      lean = (r() - 0.5) * 0.13;
    stroke(
      a,
      'wood',
      [pt(u, 0.68), pt(u + lean, 1.28, -0.045), pt(u, h - 0.17), pt(u, h + 0.16, -0.165)],
      0.126,
      0.068,
      7,
      'straw',
    );
    stroke(
      a,
      'wood',
      [pt(u, h - 0.42, -0.03), pt(u, h - 0.11, 0.067), pt(u + lean * 0.4, h + 0.141, 0.17)],
      0.095,
      0.062,
      6,
      'straw',
    );
    if (near)
      for (const y of [1, 1.054, h - 0.26]) {
        const t = y < 1.2 ? (y - 0.68) / 0.6 : 0;
        stroke(
          a,
          y < 1.2 ? 'iron' : 'straw',
          Array.from({ length: 12 }, (_, i) => {
            const angle = (i * Math.PI * 2) / 11;
            return pt(
              u + t * lean + 0.116 * Math.sin(angle),
              y + 0.012 * Math.sin(angle),
              0.133 * Math.cos(angle) - 0.045 * t,
            );
          }),
          0.026,
          0.026,
          4,
        );
      }
  }
  stroke(a, 'wood', [pt(-0.991, h), pt(0, h - 0.018), pt(1.04, h)], axle, 0.115, near ? 12 : 7, 'straw');
  const ang = r() * 6;
  stroke(a, 'wood', [turn(0.949, ang, -0.38), turn(0.949, ang, 0.367)], 0.046, 0.04, 6, 'straw');
  stroke(
    a,
    'wood',
    [turn(0.97, ang + Math.PI * 0.5, -0.354), turn(0.97, ang + Math.PI * 0.5, 0.33)],
    0.044,
    0.041,
    6,
    'straw',
  );
  if (near) {
    const rope = Array.from({ length: 91 }, (_, i) => turn(-0.21 + 0.004 * i, (i * Math.PI) / 5, 0.139));
    stroke(a, 'straw', rope, 0.022, 0.021, 5);
  }
  const y = 0.54 + 0.31 * r();
  stroke(a, 'straw', [pt(0.15, h, 0.134), pt(0.14, y + 0.47, 0.14)], 0.018, 0.02);
  if (near) {
    // Iron bail, splayed staves, dark hollow and hoops.
    const n = 12;
    const rim = (i: number, t: number, extra = 0) => {
      const angle = (2 * Math.PI * i) / n,
        R = 0.144 + 0.036 * t + extra;
      return pt(0.14 + R * Math.cos(angle), y + 0.29 * t, 0.14 + R * Math.sin(angle));
    };
    for (let i = 0; i < n; i++) {
      const lo = rim(i, 0),
        hi = rim(i, 1);
      a.quad('wood', lo, rim(i + 1, 0), rim(i + 1, 1), hi, pt(0.14, y + 0.16, 0.14));
      a.quad('wood', hi, rim(i + 1, 1), rim(i + 1, 1, -0.021), rim(i, 1, -0.021), lo);
      a.quad('wood', rim(i, 1, -0.021), rim(i + 1, 1, -0.021), rim(i + 1, 0, -0.022), rim(i, 0, -0.022), hi);
      a.tri('iron', pt(0.14, y + 0.036, 0.14), rim(i, 0), rim(i + 1, 0), pt(0.14, y - 0.4, 0.14));
      for (const t of [0.16, 0.78])
        a.quad(
          'iron',
          rim(i, t, 0.006),
          rim(i + 1, t, 0.006),
          rim(i + 1, t + 0.104, 0.006),
          rim(i, t + 0.104, 0.006),
          pt(0.14, y, 0.14),
        );
    }
    stroke(
      a,
      'iron',
      Array.from({ length: 11 }, (_, i) =>
        pt(0.14 + 0.182 * Math.cos((i * Math.PI) / 10), y + 0.255 + 0.231 * Math.sin((i * Math.PI) / 10), 0.14),
      ),
      0.012,
    );
  }
  a.flush(b, false, true);
}

// An upright loom leaning against the wall. Half-woven web, warp in
// separate bundles, fired-clay weights hung below the heddle rod.
function loom(a: Acc, f: Frame, u: number, z: number, seed: number) {
  const at = (v: number, y: number, w = 0) => f.p(u + v, y, z - y * 0.116 + w);
  for (const i of [-1, 1]) {
    stroke(a, 'wood', [at(i * 0.72, -0.17), at(i * 0.71, 1.31), at(i * 0.73, 2.12)], 0.059, 0.049, 6);
    stroke(a, 'wood', [at(i * 0.71, 0.99), at(i * 0.71, 1.16, 0.16)], 0.026);
  }
  stroke(a, 'wood', [at(-0.88, 2), at(0.84, 2)], 0.072, 0.076, 7);
  stroke(a, 'wood', [at(-0.82, 1.16, 0.13), at(0.85, 1.16, 0.13)], 0.031);
  const r = rng(seed);
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.12,
      y = 0.27 + r() * 0.092;
    const m = i === 1 || i === 8 ? 'straw' : 'cloth';
    a.quad(
      m,
      at(x - 0.06, 2, 0.038),
      at(x + 0.06, 2, 0.038),
      at(x + 0.06, 1.29, 0.062),
      at(x - 0.06, 1.29, 0.062),
      at(0, 1, 0),
    );
    for (const t of [-0.045, 0, 0.045])
      stroke(a, 'straw', [at(x + t, 1.32, 0.062), at(x + t, 1.15, 0.149), at(x, y, 0.085)], 0.007, 0.011, 3);
    stroke(a, 'clay', [at(x, y + 0.014, 0.085), at(x, y - 0.071, 0.085), at(x, y - 0.125, 0.085)], 0.025, 0.054, 6);
  }
}

export function cellarium(b: Builder, a: Acc, home: Shell) {
  const { x, z, w, d, ry, h, use } = home;
  const s = Math.sin(ry),
    c = Math.cos(ry),
    W = w / 2,
    D = d / 2,
    near = !DETAIL.mid;
  const f = Frame.facade(x, z, c, -s, s, c);
  const seed = Math.floor(x * 317 + z * 937),
    r = rng(seed),
    hand = r() < 0.5 ? -1 : 1;
  // A shared party line between tiles. A single plane of fall drains
  // over the threshold into the yard, with a sag between the rafters.
  const roof = (u: number, t: number, dy = 0) =>
    f.p(u, h - 0.31 * (t + D) + dy - 0.079 * Math.cos((u * Math.PI) / w) * Math.sin(((t + D) * Math.PI) / d), t);
  const left = -W - (home.outerLeft ? 0.385 : 0),
    right = W + (home.outerRight ? 0.385 : 0),
    n = near ? Math.ceil(w / 0.325) : 4;
  const back = -D - 0.47,
    fore = D + 0.72;
  for (let i = 1; i <= n; i++) {
    const u = left + ((right - left) * (i - 1)) / n,
      v = left + ((right - left) * i) / n;
    const t0 = back,
      t1 = fore;
    const inside = roof((u + v) / 2, 0);
    for (const [l, t] of [
      [t0, 0],
      [0, t1],
    ]) {
      for (const dy of [0.104, -0.132])
        a.quad(dy > 0 ? 'roof' : 'wood', roof(u, l, dy), roof(v, l, dy), roof(v, t, dy), roof(u, t, dy), inside);
      if ((home.outerLeft && i === 1) || (home.outerRight && i === n))
        for (const q of i === 1 ? [u] : [v])
          a.quad('wood', roof(q, l, 0.104), roof(q, t, 0.104), roof(q, t, -0.132), roof(q, l, -0.132), inside);
    }
    for (const t of [t0, t1])
      a.quad('wood', roof(u, t, -0.132), roof(v, t, -0.132), roof(v, t, 0.104), roof(u, t, 0.104), inside);
    if (near) {
      stroke(a, 'roof', [roof(u, t0, 0.111), roof(u, 0, 0.086), roof(u, t1 + 0.046, 0.097)], 0.088, 0.062, 6);
      if (i % 3 === 1) stroke(a, 'wood', [roof(u, t0, -0.17), roof(u, 0, -0.186), roof(u, t1, -0.179)], 0.099, 0.079, 6);
    }
  }
  const lip = h - 0.31 * d;
  stroke(
    a,
    'wood',
    [f.p(-W, lip - 0.23, D + 0.29), f.p(0.08, lip - 0.266, D + 0.32), f.p(W, lip - 0.21, D + 0.28)],
    0.133,
    0.118,
    7,
  );
  for (const i of [-1, 1]) {
    const u = (W - 0.31) * i;
    stroke(a, 'wood', [f.p(u, lip - 0.8, D + 0.11), f.p(u, lip - 0.24, D + 0.54)], 0.071, 0.081, 6);
  }
  storeFrame(a,f,W,D,lip);
  // Distinct street goods. Keep the centre of each doorway clear.
  if (use === 'wool') {
    const u = hand * (W - 0.67);
    stroke(a, 'wood', [f.p(u - 0.53, lip - 0.285, D + 0.42), f.p(u + 0.53, lip - 0.265, D + 0.42)], 0.058, 0.047);
    wool(a, f, u, lip - 0.25, D + 0.48, 0.87, 1.32 + 0.35 * r(), seed);
  }
  if (!near) return;
  // Small finds are confined to the inner wall and the full-width
  // approach to each opening stays clear.
  const rear = -D + 0.72;
  if (use === 'wool') loom(a, f, 0.29 * hand, rear, seed);
  if (use === 'household') {
    // A low split-timber table and a family setting under the back light.
    const end = hand * (W - .65);
    for (const u of [-.68,.68]) for (const v of [-.21,.21])
      stroke(a,'wood',[f.p(u*1.13,-.1,rear+v*1.18), f.p(u,.63,rear+v)],.057,.068);
    for(const v of [-.15,.15])
      stroke(a,'wood',[f.p(-.91,.63,rear+v),f.p(.03,.62,rear+v),f.p(.91,.637,rear+v)],.166,.153,7);
    jar(a,f,.45*hand,rear,.35,.113,r,.768);
    jar(a,f,-.28*hand,rear,.13,.143,r,.755);
    jar(a,f,end,rear+.3,.51,.224,r,-.035);
  }
  if (use === 'stores') {
    const dx = (w - 1.66) / 4;
    for (let i = -2; i <= 2; i++) jar(a, f, i * dx, rear, 0.66 + r() * 0.63, Math.min(dx * 0.45, 0.285), r, -0.085);
  }
  if (use === 'tack') {
    stroke(
      a,
      'wood',
      [f.p(-W + 0.12, 1.63, rear - 0.36), f.p(0, 1.57, rear - 0.34), f.p(W - 0.12, 1.66, rear - 0.36)],
      0.073,
      0.082,
      6,
    );
    for (const x of [-0.64, 0.29, 0.91]) {
      const h = 0.43 + 0.24 * r();
      stroke(
        a,
        'cloth',
        Array.from({ length: 19 }, (_, i) => {
          const t = (i * Math.PI) / 9;
          return f.p(x + 0.156 * Math.sin(t), 1.68 + h * (Math.cos(t) - 1), rear - 0.33 + 0.14 * Math.sin(t));
        }),
        0.031,
        0.035,
        5,
      );
      stroke(
        a,
        'bronze',
        Array.from({ length: 11 }, (_, i) =>
          f.p(x + 0.084 * Math.sin((i * Math.PI) / 5), 1.6 - 2 * h + 0.084 * Math.cos((i * Math.PI) / 5), rear - 0.33),
        ),
        0.014,
      );
    }
    wool(a, f, -1.23, 1.61, rear - 0.226, 0.7, 1.02, seed);
  }
  if (use !== 'stores') jar(a, f, hand * (W - 0.66), 0.17, 0.73, 0.213, r, -0.07);
  // Three suspension chains share a hook in a crossbeam.
  const hook = f.p(-hand * 0.71, h - 0.31 * D - 0.89, 0);
  stroke(a, 'wood', [roof(-W, 0, -0.26), roof(0, 0, -0.29), roof(W, 0, -0.26)], 0.116, 0.134, 8);
  // These yards are above ground. The underground flag suppresses their light.
  if (seed % 3 !== 0 || use === 'wool') suspendedOil(b, hook.x, hook.y - 0.15, hook.z, ry, false, false, true);
}
