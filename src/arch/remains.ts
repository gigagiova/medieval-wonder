import * as T from 'three';
import { DETAIL, rng, type Builder } from '../builder';
import type { Remnant, Shell } from '../benevento/remains';
import { Acc, Frame } from './kit';
import { stroke } from './workshop';

function frame(w: { x: number; z: number; ry: number }) {
  const c = Math.cos(w.ry),
    s = Math.sin(w.ry);
  return Frame.facade(w.x, w.z, c, -s, s, c);
}

const seedOf = (x: number, z: number) => Math.floor(13107 * x + 992 * z);
const bell = (x: number) => Math.exp(-x * x);

// An eroded section swept along a footing. Adjacent courses use the same
// vertices. Only the two broken ends need caps. Door and window reveals
// and their masonry headers are cut into the same continuous section.
export function fragment(b: Builder, a: Acc, w: Remnant, thick = 0.56) {
  const { x, z, L, ry, h, profile, open } = w;
  const m = w.brick ? 'brick' : 'rubble';
  const width = L * 0.5;
  if (b.mode !== 'render') {
    const block = (offset: number, len: number, height: number) => {
      b.collide(
        new T.BoxGeometry(len, height + 0.24, thick)
          .rotateY(ry)
          .translate(x + Math.cos(ry) * offset, (height - 0.24) / 2, z - Math.sin(ry) * offset),
      );
    };
    if (!open) block(0, L, h);
    else for (const sign of [-1, 1]) block((sign * (L + open)) / 4, (L - open) / 2, h);
    if (b.mode === 'collide') return;
  }
  const f = frame(w),
    r = rng(seedOf(x, z));
  const phase = r() * 6.28,
    centre = 0.25 + 0.5 * r(),
    slump = 0.28 + 0.43 * r(),
    wave = r() * 0.2 + 0.16;
  const window = w.window && h > 2.85;
  const hole = window ? 0.29 + 0.18 * r() : open / 2;
  const bearing = window ? Math.min(2.39, h * 0.69) : 2.06;
  const lean = (r() - 0.5) * 0.19;
  const curve = (u: number) => {
    const t = u / L + 0.5;
    const breakage = bell((t - centre) / wave);
    if (w.rebuilt) return profile==='return' ? h+(w.end!-h)*t : h;
    if (profile === 'gable') return h + 0.42 * (width - Math.hypot(u, 0.18)) - 0.155 * breakage;
    if (profile === 'return') return h + (w.end! - h) * t - slump * breakage * h * 0.47;
    if (profile === 'front') return w.lintel ? h - 0.21 * breakage : h * (1 - 0.64 * breakage);
    if (profile === 'boundary')
      return (
        h * (0.97 - 0.5 * slump * breakage + 0.14 * Math.sin(u * 1.6 + phase)) +
        Math.min(0.41, L * 0.07) * bell((t - (phase < 3 ? 0.15 : 0.85)) / 0.23)
      );
    return h * (0.86 - slump * 0.79 * breakage + 0.13 * Math.sin(t * 7 + phase));
  };
  // A single sweep through the entire building, including the reveals.
  // The two sides of a window used to be independent random sections,
  // leaving cracks where sill and lintel should have keyed into the wall.
  // Pairs run from the outside of the masonry to the inside.
  type Pair = [T.Vector3, T.Vector3];
  const header = window || (open > 0 && w.lintel);
  const toe = !DETAIL.mid;
  const jambStart = window ? (toe ? 2 : 1) : 0;
  const jambEnd = header ? (toe ? 1 : 0) + (window ? 2 : 1) : Infinity;
  const limewashed = header && r() < 0.49;
  // Use the first and last half-step for a worn return. The full-step
  // samples still match the distant mesh. Keep short spans and jambs intact.
  const endWear = width - hole > 1.07 || (!hole && L > 1.07) ? Math.min(.064, thick * .1) : 0;
  const slices = (u: number) => {
    const t = u / L + 0.5;
    // Collapse follows the unsupported spans. Erosion acts over several
    // stones at a time. No independent pyramids along the broken course.
    const wave = Math.sin(2.8 * u + phase);
    const wear = 0.062 * wave + 0.033 * Math.sin(5.7 * u - phase);
    const crest = Math.max(header ? bearing + 0.39 : 0.42, curve(u) + wear);
    const inset = Math.abs(u) >= width - 1e-6 ? endWear : 0;
    const depth = thick * (0.494 + 0.029 * Math.sin(2.5 * u - phase) + wear * 0.23) - inset;
    const drift = 0.053 * Math.sin(1.48 * u + phase) + 0.023 * Math.sin(3.07 * u + phase);
    const edgeWear = (bell((u + width) / 0.52) - bell((u - width) / 0.52)) * Math.min(0.13, width * 0.08);
    const dx = 0.044 * Math.sin(3.24 * u + phase) * Math.sin(t * Math.PI) + edgeWear;
    const course = (y: number, edge: number, tilt = 0, round = 0): Pair => {
      const k = Math.max(0, y / crest);
      const mid = drift * (0.65 + 0.35 * k) + lean * k;
      const along = u + dx * k + edgeWear * round;
      return [f.p(along, y + tilt, mid + edge), f.p(along, y - tilt, mid - edge)];
    };
    const p = [course(-0.31, depth + 0.085)];
    if (toe) {
      // Earth banked against the foot, interrupted by the threshold.
      p.push(course(0.092 + 0.049 * Math.sin(2 * u + phase) + 0.025 * wave, depth + 0.026, wear * 0.23));
    }
    if (window) p.push(course(1.21 + 0.019 * wave, depth + 0.018));
    if (header) {
      // A shallow rise above the opening. The crown and soffit share the
      // wall's lean, erosion and thickness all the way back to both jambs.
      const rise = 0.12 * Math.max(0, 1 - (u / hole) ** 2);
      p.push(course(bearing + rise + 0.023 * wave, depth + 0.007));
    }
    const radius = Math.min(0.158 + 0.033 * wave, 0.33 * crest, depth * 0.6);
    p.push(course(crest - radius, depth - 0.012, 0.026 * wave));
    p.push(course(crest, depth - radius * 0.91, 0.025 * Math.sin(3 * u + phase), 0.69));
    return p;
  };

  type Section = ReturnType<typeof slices>;
  function cap(p: Section, left: boolean, from = 0, to = Infinity) {
    for (let j = from; j < Math.min(to, p.length - 1); j++) {
      const [lo, hi] = left ? [1, 0] : [0, 1];
      a.quad(j === 0 && toe ? 'soil' : m, p[j][lo], p[j][hi], p[j+1][hi], p[j+1][lo]);
    }
  }
  function span(lo: number, hi: number, start: Section, opening = false) {
    // Both LODs include the exact same section every second sample.
    const n = Math.max(opening ? 2 : 1, Math.ceil((hi - lo) / 1.07)) * (DETAIL.mid ? 1 : 2);
    let prev = start;
    for (let i = 1; i <= n; i++) {
      let u = lo + (hi - lo) * i / n;
      if (!DETAIL.mid && endWear && !opening) {
        if (lo === -width && i === 1) u = lo + endWear;
        if (hi === width && i === n - 1) u = hi - endWear;
      }
      const p = slices(u);
      const last = p.length - 1;
      for (let j = 0; j < last; j++) {
        if (opening && j >= jambStart && j < jambEnd) continue;
        const plaster = limewashed && j < last - 1;
        const course = j === 0 && toe ? 'soil' : plaster ? 'plaster' : m;
        a.quad(course, prev[j][0], p[j][0], p[j+1][0], prev[j+1][0]);
        a.quad(course, p[j][1], prev[j][1], prev[j+1][1], p[j+1][1]);
      }
      if (!opening || header) a.quad(m, prev[last][0], p[last][0], p[last][1], prev[last][1]);
      if (opening && window) a.quad(m, prev[jambStart][0], p[jambStart][0], p[jambStart][1], prev[jambStart][1]);
      if (opening && header) a.quad(m, prev[jambEnd][1], p[jambEnd][1], p[jambEnd][0], prev[jambEnd][0]);
      prev = p;
    }
    return prev;
  }

  const start = slices(-width);
  cap(start, true);
  if (!hole) cap(span(-width, width, start), false);
  else {
    const left = span(-width, -hole, start);
    cap(left, false, jambStart, jambEnd);
    const right = header ? span(-hole, hole, left, true) : slices(hole);
    cap(right, true, jambStart, jambEnd);
    cap(span(hole, width, right), false);
  }
}

// A partial roof: a boarded soffit, a sinking ridge and a strip of tile
// still hanging on the rear gable. Short courses sometimes survive across the ridge.
export function collapse(a: Acc, home: Shell) {
  const { x, z, w, d, h, roof } = home;
  const f = frame(home),
    r = rng(seedOf(x, z)),
    side = Math.sign(roof) || 1;
  const back = -d / 2;
  const ridge = h + 0.21 * w;
  if (roof) {
    // The front truss is gone. Only short tails bedded in the gable survive.
    // Bound the unsupported length independently of the original room depth.
    const length = Math.min(Math.abs(roof) * d * .76, .83 + .66 * Math.abs(roof));
    const at = (t: number, v: number, dy = 0) =>
      f.p(
        side * t * (w / 2 + 0.21),
        ridge - .085 - Math.abs(t) * (w * .21 + .092) - v * (.12 + .11 * Math.abs(t)) - v * v * .14 + dy,
        back - 0.26 + v * length,
      );
    const n = DETAIL.mid ? 4 : Math.ceil(w / 0.62);
    // A continuous ridge, with the opposite slope breaking off at an
    // irregular diagonal. Both halves use the same sag at the ridge.
    const opposite = Math.sin(12*x + 4*z) > -.08;
    const pitch = (breadth:number) => {
      let a0 = at(0, 0),
        a1 = at(0, 1);
      for (let i = 1; i <= n; i++) {
        const t = breadth * i / n;
        const loss = Math.sin(2.73 * x + z + t * 7.2) * 0.114 + Math.sin(12 * t - z) * 0.057;
        const jag = 1 - (0.15 + loss) * Math.min(1, 4 * Math.abs(t)) - (breadth < 0 ? 0.5 * i / n : 0);
        const b0 = at(t, -0.026 * Math.sin(7 * t + x)),
          b1 = at(t, jag);
        const below = at(t, 0.32, -2);
        a.quad('roof', a0, b0, b1, a1, below);
        const drop = new T.Vector3(0, -0.106, 0);
        const lip = a1.clone().add(drop),
          edge = b1.clone().add(drop);
        // Return the cut tile edges down to the boards. Only close the
        // ridge when the opposite slope is gone.
        const rearA=a0.clone().add(drop), rearB=b0.clone().add(drop);
        const inside=at(t - breadth*.5/n, jag*.5, -.053);
        a.quad('roof', a1, b1, edge, lip, inside);
        a.quad('roof', a0, b0, rearB, rearA, inside);
        if (i === n) a.quad('roof', b0, b1, edge, rearB, inside);
        if (i === 1 && !opposite) a.quad('roof', a0, a1, lip, rearA, inside);
        a.quad('wood', rearA, rearB, edge, lip, at(t, 0.32, 2));
        // Split timber ends under the boarding. Follow its actual underside
        // at both ends so the shortest torn courses still meet the timber.
        if (i % 2 && Math.abs(t) < .95) {
          const section = (p: T.Vector3, depth: number) => {
            const corner = (du: number, dy: number) =>
              p.clone().addScaledVector(f.x, du).addScaledVector(f.y, dy);
            return [corner(-.074, .035), corner(.074, .035),
              corner(.074, -depth), corner(-.074, -depth)];
          };
          a.hexa('wood', [...section(rearB, .23), ...section(edge, .135)], true, true);
        }
        if (!DETAIL.mid && i % 2) stroke(a, 'roof', [at(t, -0.02, 0.03), at(t, jag, 0.025)], 0.068, 0.047, 5);
        a0 = b0;
        a1 = b1;
      }
    };
    pitch(1);
    if (opposite) pitch(-.4 - .6*r());
  }
  if (DETAIL.mid) return;
  const u = side * (w / 2 - 0.33);
  // A spill from the missing corner, kept away from the passage.
  for (let i = 0; i < Math.min(11, w * 2.4); i++) {
    const v = back + d * (0.16 + r() * 0.53),
      cx = u * (0.64 + r() * 0.4),
      size = 0.085 + r() * 0.23;
    const rise = size * (0.55 + r() * 0.36);
    const p = Array.from({ length: 5 }, (_, j) =>
      f.p(cx + Math.cos(j * 1.257) * size, -0.19 + r() * 0.061, v + Math.sin(j * 1.257) * size * 1.17),
    );
    const stone = i % 3 ? 'rubble' : 'brick';
    const cap = p.map((pt,j) => pt.clone().lerp(f.p(cx, rise * 1.8 + .14, v), 0.47 + 0.07 * Math.sin(j + i)));
    for (let j = 0; j < 5; j++) a.quad(stone, p[j], cap[j], cap[(j+1)%5], p[(j+1)%5]);
    for (let j = 1; j < 4; j++) a.tri(stone, cap[0], cap[j+1], cap[j]);
  }
}
