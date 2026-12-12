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
// are cut into the section, with a separate bearing for the timber.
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
    if (profile === 'gable') return h + 0.42 * (width - Math.abs(u)) - 0.27 * breakage;
    if (profile === 'return') return h + (w.end! - h) * t - slump * breakage * h * 0.47;
    if (profile === 'front') return w.lintel ? h - 0.21 * breakage : h * (1 - 0.64 * breakage);
    if (profile === 'boundary')
      return (
        h * (0.97 - 0.5 * slump * breakage + 0.14 * Math.sin(u * 1.6 + phase)) +
        Math.min(0.41, L * 0.07) * bell((t - (phase < 3 ? 0.15 : 0.85)) / 0.23)
      );
    return h * (0.86 - slump * 0.79 * breakage + 0.13 * Math.sin(t * 7 + phase));
  };
  const rubble = rng(seedOf(x, z) + 23475);
  const section = (lo: number, hi: number, bottom = -0.31, sill = false) => {
    const count = Math.max(2, Math.ceil((hi - lo) / (DETAIL.mid ? 0.78 : 0.425)));
    let prev: T.Vector3[] = [];
    const patch = r() * 0.42 + 0.31;
    for (let i = 0; i <= count; i++) {
      const t = (i + (i && i < count ? (r() - 0.5) * 0.56 : 0)) / count;
      const u = lo + (hi - lo) * t;
      const v = u / L + 0.5;
      const min = window || w.lintel ? bearing + 0.22 : 0.39;
      const missing = profile === 'boundary' || (!w.lintel && profile === 'front') || profile === 'return';
      const chip = missing && rubble() < 0.31 ? 0.1 + rubble() * 0.29 : 0;
      const crest = sill
        ? 1.17 + 0.055 * r()
        : Math.max(min, curve(u) - chip + (r() - 0.56) * Math.min(0.48, h * 0.37));
      const crown = Math.max(bottom + 0.12, crest - 0.12 - r() * 0.09);
      const d = (0.44 + 0.12 * r()) * thick;
      const drift = 0.055 * Math.sin(1.48 * u + phase) + 0.04 * Math.sin(3.07 * u + phase);
      const split = bottom + (crown - bottom) * (0.4 + 0.28 * Math.sin(2.2 * v + phase) + 0.18 * r());
      const dx = Math.min(0.154, ((hi - lo) / count) * 0.32) * (r() - 0.5) * 2;
      const point = (side: number) => {
        const base = f.p(u, bottom, drift * 0.65 + side * (d + 0.044));
        const belly = f.p(u + dx * 0.45, split, drift + lean * 0.43 + side * (d + 0.022));
        const rim = f.p(u + dx, crown, drift + lean + side * d);
        const top = f.p(u + dx * 0.92, crest + r() * 0.085, drift + lean + side * d * (0.48 + 0.3 * r()));
        return DETAIL.mid ? [base, rim, top] : [base, belly, rim, top];
      };
      const p = [...point(1), ...point(-1).reverse()];
      const n = p.length;
      const inward = f.p(u + (i === 0 ? 0.25 : -0.25), (crest + bottom) * 0.5, drift);
      if (i === 0 || i === count)
        for (let j = 0; j < n / 2 - 1; j++) a.quad(m, p[j], p[j + 1], p[n - 2 - j], p[n - 1 - j], inward);
      if (i) {
        const fractured = !DETAIL.mid && !sill && missing && rubble() < 0.54;
        // Frame is right-handed. Run along +u, then up the outside face.
        for (let j = 0; j < n - 1; j++) {
          if (fractured && j === n / 2 - 1) continue;
          const lip = Math.abs(j + 1 - n / 2) <= 1;
          const plaster = !DETAIL.mid && !sill && h > 2.1 && (j === 1 || j === n - 3) && Math.abs(t - patch) < 0.23;
          const material = lip && r() < 0.66 ? 'rubble' : plaster ? 'plaster' : m;
          a.quad(material, prev[j], p[j], p[j + 1], prev[j + 1]);
        }
        if (fractured) {
          // Cracked binding course. Reuse the four cap vertices and split
          // along a diagonal. No hidden underside or internal stone faces.
          const mid = n / 2;
          const foot = [prev[mid - 1], p[mid - 1], p[mid], prev[mid]];
          const core = foot.reduce((v, q) => v.addScaledVector(q, 0.25), new T.Vector3());
          const tip = core.clone().addScaledVector(f.x, (rubble() - 0.5) * 0.17);
          tip.y += 0.067 + 0.19 * rubble();
          const material = rubble() < 0.29 ? 'brick' : 'rubble';
          for (let j = 0; j < 4; j++) {
            const q = foot[j],
              next = foot[(j + 1) % 4];
            const towards = core.clone();
            towards.y -= 0.37;
            a.tri(material, q, next, tip, towards);
          }
        }
        if (bottom > 0) a.quad(m, prev[n - 1], p[n - 1], p[0], prev[0]);
      }
      prev = p;
    }
  };
  if (!hole) section(-width, width);
  else {
    section(-width, -hole);
    section(hole, width);
    if (window) section(-hole, hole, -0.31, true);
    if (window || w.lintel) {
      section(-hole, hole, bearing + 0.095);
      const ext = hole + 0.27;
      for (const side of [-1, 1]) {
        stroke(
          a,
          'wood',
          [
            f.p(-ext, bearing + 0.03, 0.165 * side),
            f.p(0.02, bearing - 0.012, 0.18 * side),
            f.p(ext, bearing + 0.046, 0.16 * side),
          ],
          0.202,
          0.17,
          4,
        );
      }
      if (window && !DETAIL.mid) {
        stroke(a, 'wood', [f.p(-hole - 0.11, 1.23, 0.26), f.p(hole + 0.16, 1.245, 0.24)], 0.088, 0.069, 4);
        if (r() < 0.63) stroke(a, 'wood', [f.p(-hole + 0.064, 1.21, 0.19), f.p(0.18, bearing, 0.19)], 0.072, 0.048, 4);
      }
    }
  }
}

// A partial roof: exposed rafters, a sinking ridge and a strip of tile
// still hanging on the rear gable. Short courses sometimes survive across the ridge.
export function collapse(a: Acc, home: Shell) {
  const { x, z, w, d, h, roof } = home;
  const f = frame(home),
    r = rng(seedOf(x, z)),
    side = Math.sign(roof) || 1;
  const back = -d / 2;
  const ridge = h + 0.21 * w;
  if (roof) {
    const length = Math.abs(roof) * d * 0.76;
    const at = (t: number, v: number, dy = 0) =>
      f.p(
        side * t * (w / 2 + 0.21),
        ridge - Math.abs(t) * (w * 0.21 + 0.092) - v * (0.34 + 0.24 * Math.abs(t)) - v * v * 0.29 + dy,
        back - 0.26 + v * length,
      );
    const n = DETAIL.mid ? 4 : Math.ceil(w / 0.62);
    // A continuous ridge, with the opposite slope breaking off at an
    // irregular diagonal. Both halves use the same sag at the ridge.
    const pitch = (breadth:number) => {
      let a0 = at(0, 0),
        a1 = at(0, 1);
      for (let i = 1; i <= n; i++) {
        const t = breadth * i / n;
        const jag = (0.52 + r() * 0.53) * (breadth < 0 ? 1.0 - 0.61 * i / n : 1);
        const b0 = at(t, -0.04 * r()),
          b1 = at(t, jag);
        const below = at(t, 0.32, -2);
        a.quad('roof', a0, b0, b1, a1, below);
        const drop = new T.Vector3(0, -0.106, 0);
        const lip = a1.clone().add(drop),
          edge = b1.clone().add(drop);
        a.quad('roof', a1, b1, edge, lip, at(t, 0.1, -0.1));
        a.quad('wood', a0.clone().add(drop), b0.clone().add(drop), edge, lip, at(t, 0.32, 2));
        if (!DETAIL.mid && i % 2) stroke(a, 'roof', [at(t, -0.02, 0.03), at(t, jag, 0.025)], 0.068, 0.047, 5);
        a0 = b0;
        a1 = b1;
      }
    };
    pitch(1);
    if (roof && Math.sin(12*x + 4*z) > -.08) {
      const broken = -.4 - .6*r();
      pitch(broken);
      stroke(a,'wood',[at(0,.46,-.14),at(broken,.38,-.12)],.098,.071,4);
    }
    stroke(a, 'wood', [at(0, -0.11, -0.09), at(0, 0.71, -0.08), at(0, 1.32, -0.14)], 0.133, 0.078, 5);
    for (const v of [0.12, 0.56, 1.09]) stroke(a, 'wood', [at(-0.07, v, -0.14), at(1.07, v, -0.12)], 0.101, 0.076, 4);
  }
  if (DETAIL.mid) return;
  const u = side * (w / 2 - 0.33);
  if (h > 3 && w > 3) {
    // A broken floor beam and two short joist ends set into the exposed gable.
    const lip = h * 0.81;
    const span = 0.28 * w;
    stroke(
      a,
      'wood',
      [f.p(-span, lip, back - 0.34), f.p(0.11, lip - 0.07, back - 0.37), f.p(span * 0.83, lip - 0.032, back - 0.35)],
      0.092,
      0.072,
      4,
    );
    for (const sign of [-1, 1]) {
      const x = sign * span * 0.8;
      stroke(
        a,
        'wood',
        [f.p(x, lip - 0.16, back + 0.14), f.p(x + 0.03, lip - 0.19, back - 0.51 - r() * 0.38)],
        0.11,
        0.084,
        4,
      );
    }
  }
  if (w > 2.3 && r() < .63) {
    stroke(
      a,
      'wood',
      [f.p(u, h * 0.52, back + 0.21), f.p(0.58 * u, h * 0.23, back + d * 0.47), f.p(0.37 * u, 0.08, d * 0.26)],
      0.099,
      0.063,
      5,
    );
  }
  // A spill from the missing corner, kept away from the passage.
  for (let i = 0; i < Math.min(11, w * 2.4); i++) {
    const v = back + d * (0.16 + r() * 0.53),
      cx = u * (0.64 + r() * 0.4),
      size = 0.085 + r() * 0.23;
    const peak = f.p(cx, size * (0.74 + r()), v);
    const p = Array.from({ length: 5 }, (_, j) =>
      f.p(cx + Math.cos(j * 1.257) * size, -0.05 + r() * 0.11, v + Math.sin(j * 1.257) * size * 1.17),
    );
    for (let j = 0; j < 5; j++) a.tri(i % 3 ? 'rubble' : 'brick', p[j], p[(j + 1) % 5], peak, f.p(cx, -0.26, v));
  }
}
