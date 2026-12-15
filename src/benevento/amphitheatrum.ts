import * as THREE from 'three';
import { angle, backOf, lowerBays, rear, rows, tread, upper, upperBays, walk } from './amphitheatrum-plan';
import { Acc } from '../arch/kit';
import { slump } from '../arch/fall';
import { rng, type Builder } from '../builder';
import { fastTerrain, toWorldXZ } from '../displace';
import type { MatName } from '../materials';

// The survey falls almost four metres across the oval. Set the courses
// level, bury the piers and let the arena and passages retain their slope.
const datum = 18.25,
  footing = -3.1;
const podium = 1.92, rise = 0.4, crest = podium + 19 * rise;
// Interpolate along the chords from the 54 × 34 m arena to the 96 × 76 m facade.
function point(i: number, d: number, u: number, y: number) {
  const t = i * angle,
    c = Math.cos(angle / 2),
    s = Math.sin(angle / 2) * u;
  return new THREE.Vector3((27 + d) * (c * Math.cos(t) - s * Math.sin(t)), y, (17 + d) * (c * Math.sin(t) + s * Math.cos(t)));
}

type Point = (d: number, u: number, y: number) => THREE.Vector3;
// Sweep a worn quarter-circle around each corner of a masonry section.
// The same tangent points are shared by walls, arch shoulders and reveals.
// Dimensions are in metres, including across the tapered ends of a bay.
type V = THREE.Vector3;
function fillet(width: number, height: number, radius: number, at: (x: number, y: number) => V, segments = 2) {
  const r = Math.min(radius, width * 0.45, height * 0.45);
  const ring: V[] = [];
  for (let c = 0; c < 4; c++) {
    const x = c === 0 || c === 3 ? r : width - r;
    const y = c < 2 ? r : height - r;
    for (let j = 0; j <= segments; j++) {
      const t = Math.PI + ((c + j / segments) * Math.PI) / 2;
      ring.push(at(x + r * Math.cos(t), y + r * Math.sin(t)));
    }
  }
  return ring;
}

function centreOf(ring: V[]) {
  return ring.reduce((v, q) => v.add(q), new THREE.Vector3()).multiplyScalar(1 / ring.length);
}
function join(a: Acc, m: MatName, left: V[], right: V[]) {
  const middle = centreOf(left).lerp(centreOf(right), 0.5);
  for (let j = 0; j < left.length; j++) {
    const n = (j + 1) % left.length;
    a.quad(m, left[j], left[n], right[n], right[j], middle);
  }
}
function lid(a: Acc, m: MatName, ring: V[], inside: V) {
  const mid = centreOf(ring);
  for (let j = 0; j < ring.length; j++) a.tri(m, mid, ring[j], ring[(j + 1) % ring.length], inside);
}

function wedge(a: Acc, p: Point, m: MatName, d: number, end: number, left: number, right: number, low: number, high: number) {
  // An inward-facing cornice runs back towards the arena.
  if (end < d) [d, end] = [end, d];
  const depth = end - d;
  const width = p(d, left, 0).distanceTo(p(d, right, 0));
  const r = Math.min(0.21, width * 0.36, depth * 0.36);
  const edge = Math.min(r * 0.78, (high - low) * 0.38);
  const ring = (y: number, inset: number) =>
    fillet(
      depth - 2 * inset,
      width - 2 * inset,
      r - inset,
      (x, z) => p(d + x + inset, left + ((right - left) * (z + inset)) / width, y),
      2,
    );
  let prev = ring(low, edge);
  const mid = p((d + end) / 2, (left + right) / 2, (low + high) / 2);
  lid(a, m, prev, mid);
  for (const next of [
    ring(low + edge * 0.293, edge * 0.293),
    ring(low + edge, 0),
    ring(high - edge, 0),
    ring(high - edge * 0.293, edge * 0.293),
    ring(high, edge),
  ]) {
    join(a, m, prev, next);
    prev = next;
  }
  lid(a, m, prev, mid);
}

// A continuous vault, including the inside lip seen when walking through.
// Each profile wraps over the parapet, down the face and under the soffit.
// Sweeping the same round section along the projecting archivolt avoids
// exposed ends between individual arch stones.
function barrel(
  a: Acc,
  trim: Acc,
  p: Point,
  start: number,
  end: number,
  base: number,
  spring: number,
  top: number,
  opening: number,
  inward = false,
) {
  const face = inward ? start : end,
    sign = inward ? -1 : 1;
  const radius = p(face, 0, 0).distanceTo(p(face, opening, 0));
  for (const side of [-1, 1]) {
    // Both storeys of the outer arcade are brick-faced down to a short
    // stone footing. The longer passages under the cavea retain stone piers.
    const exterior = start >= 20;
    wedge(a, p, exterior ? 'brick' : 'bigstone', start, end, side * opening, side * 1.026, base, spring + 0.075);
    if (exterior && base === footing) {
      const at = p(end, side, 0);
      const [x, z] = toWorldXZ(at.x, at.z, []);
      const ground = fastTerrain(x, z) - datum;
      wedge(trim, p, 'bigstone', start - 0.045, end + 0.055, side * (opening - 0.018), side * 1.024, base, ground + 0.56);
    }
    wedge(a, p, 'brick', start, end, side * (opening - 0.08), side * 1.026, spring - 0.045, top);
    wedge(
      trim,
      p,
      'block',
      face - sign * 0.16,
      face + sign * 0.145,
      side * (opening - 0.046),
      side * 1.024,
      spring - 0.2,
      spring + 0.11,
    );
  }
  let previous: V[] | undefined, border: V[] | undefined;
  const slices = 18;
  for (let j = 0; j <= slices; j++) {
    const t = (Math.PI * j) / slices,
      c = Math.cos(t),
      s = Math.sin(t);
    const u = opening * c,
      sill = spring + radius * s;
    const depth = end - start;
    const y0 = Math.max(sill + 0.16, p(start, u, top).y),
      y1 = Math.max(sill + 0.16, p(end, u, top).y);
    const height = (y0 + y1) * 0.5 - sill;
    const section = fillet(depth, height, 0.155 + 0.025 * Math.sin(5 * t + radius), (x, y) => {
      const h = sill + (y / height) * (y0 + ((y1 - y0) * x) / depth - sill);
      return p(start + x, u, 0).setY(h);
    });
    const easing = 0.08 + 0.012 * Math.sin(7 * t);
    const band = fillet(
      0.24,
      0.31,
      easing,
      (x, y) => {
        const extra = y - 0.026;
        // Parapet damage must never pull the arch ring out of round.
        return p(face + sign * (x - 0.105), u * (1 + extra / radius), 0).setY(spring + (radius + extra) * s);
      },
      1,
    );
    if (previous && border) {
      join(a, 'brick', previous, section);
      join(trim, 'block', border, band);
      if (j === slices) {
        lid(a, 'brick', section, centreOf(previous));
        lid(trim, 'block', band, centreOf(border));
      }
    } else {
      lid(a, 'brick', section, p(face, 0.92 * opening, spring + 0.5));
      lid(trim, 'block', band, p(face, opening, spring + 0.26));
    }
    previous = section;
    border = band;
  }
}

// At a breach the next vault has lost its crown. Follow its surviving
// spring out from the last pier, peeling off courses at different lengths.
// The exposed core narrows in depth as well as height. No alpha cutout.
function brokenSpring(a: Acc, p: Point, i: number, side: number, high: boolean) {
  const seed = 17 * i + side * 4 + (high ? 29 : 0);
  const opening = high ? 0.59 : 0.64;
  const spring = high ? crest + 2.14 : 4.65;
  const radius = p(20.5, 0, 0).distanceTo(p(20.5, opening, 0));
  const reach = 0.19 + 0.47 * (0.5 + 0.5 * Math.sin(seed));
  const tear = (t: number) => Math.sin(17 * t + seed) * 0.13 + Math.sin(36 * t - 3 * seed) * 0.063;
  let prev: V[] | undefined;
  for (let j = 0; j <= 13; j++) {
    const t = j / 13;
    const u = 1.09 - t * (1.09 - opening * (1 - reach));
    const arch = radius * Math.sqrt(Math.max(0, 1 - (u / opening) ** 2));
    const bottom = spring + arch - 0.15 - 0.34 * THREE.MathUtils.smoothstep(u, opening, 1);
    const crestHeight = high ? crest + 3.23 : crest - 0.86;
    const tip = THREE.MathUtils.smoothstep(t, 0.73, 1);
    const thickness = 1.02 - 0.23 * t - 0.42 * tip;
    const height = Math.max(0.42, crestHeight - bottom - t * (high ? 0.7 : 1.81) + tear(t)) * (1 - 0.45 * tip);
    const section = fillet(thickness, height, 0.16, (x, y) => {
      const z = x / thickness - 0.5;
      return p(
        20.5 + x - thickness / 2 + 0.065 * Math.sin(9 * t + seed),
        side * (u + t * (0.046 * z + 0.032 * Math.sin(8 * y + seed))),
        bottom + y + z * tear(1 - t) * (y / height),
      );
    });
    if (prev) {
      join(a, 'brick', prev, section);
      if (j === 13) lid(a, 'brick', section, centreOf(prev));
    } else lid(a, 'brick', section, p(20.5, side * 0.9, spring + 0.4));
    prev = section;
  }
}

// Individual flags on the podium, cross aisle and gallery. At grade the
// earth between the stones follows the survey, including inside the vaults.
// As on Pons Leprosus, bevels dip below the bedding and the tops share a
// plain stone grain, avoiding a second set of joints painted over the first.
function pavement(
  a: Acc,
  p: Point,
  from: number,
  to: number,
  y: number | null,
  seed: number,
  loss: number,
  bay?: number,
  kerb = false,
) {
  const rand = rng(seed),
    atGrade = y === null,
    bed = y ?? 0.018;
  // Keep shared corners in register while letting the outer paving settle
  // unevenly. The phase is continuous across the 48 bay boundaries and
  // across the join between flags and kerb. Keep the arch footings fixed.
  const corner = (t: number, u: number, h: number) => {
    if (bay === undefined) return p(t, u, h);
    const phase = (bay + u * 0.5) * angle;
    const edge = Math.min(1, Math.max(0, (t - 21) / 0.78));
    const wander =
      0.105 * Math.sin(33 * phase + 1.3 * t) +
      0.07 * Math.sin(14 * phase - 0.63 * t) +
      0.055 * Math.sin(73 * phase + 1.7 * t);
    return p(t + edge * wander, u, h);
  };
  const courses = Math.round((to - from) / 0.76);
  for (let row = 0; row < courses; row++) {
    const d = from + ((to - from) * row) / courses,
      end = from + ((to - from) * (row + 1)) / courses;
    const count = Math.max(2, Math.round(p(d, -1, 0).distanceTo(p(d, 1, 0)) / 1.03));
    // The flag joints stagger. Their bedding must instead share the exact
    // same vertices on both sides of every curved course, including the kerb.
    if (atGrade) {
      const edge = (t: number, j: number) => corner(t, j / 3 - 1, bed);
      for (let j = 0; j < 6; j++)
        a.quad('soil', edge(d, j), edge(d, j+1), edge(end, j+1), edge(end, j), p(d, 0, bed-1));
    }
    const offset = row % 2 ? 0.14 : -0.14;
    const joint = (j: number) => (j === 0 ? -1 : j === count ? 1 : -1 + (2 * (j + offset + rand() * 0.38 - 0.19)) / count);
    let l = -1;
    for (let j = 1; j <= count; j++) {
      const r = joint(j);
      const slab = (h: number, inset: number) => {
        const chip = () => inset * (0.55 + rand() ** 2 * 1.8);
        const v = (t: number, u: number, sign: number, side: number) =>
          corner(t + sign * chip(), u + side * chip() * (r - l), h + (inset ? rand() * 0.023 : 0));
        return [v(d, l, 1, 1), v(d, r, 1, -1), v(end, r, -1, -1), v(end, l, -1, 1)];
      };
      const mid = p((d + end) / 2, (l + r) / 2, bed - 0.12);
      // Preserve the eight draws previously consumed by the bedding quad.
      if (atGrade) for (let k = 0; k < 8; k++) rand();
      if (rand() >= loss) {
        // Submerge the skirt. A convex crown rolls softly into the joint.
        const foot = slab(bed - 0.009, 0.003);
        const top = slab(bed + 0.025 + rand() * 0.013, 0.05);
        const material = kerb ? 'limestone' : 'block';
        const rounded = (corners: THREE.Vector3[], inset: number) => {
          const loop: THREE.Vector3[] = [];
          corners.forEach((v, j) => {
            const cut = inset * (0.73 + 0.22 * Math.sin(j * 4 + seed + d * 3));
            loop.push(v.clone().lerp(corners[(j + 3) % 4], cut), v.clone().lerp(corners[(j + 1) % 4], cut));
          });
          return loop;
        };
        const outside = rounded(foot, 0.088),
          face = rounded(top, 0.15);
        const centre = top.reduce((v, q) => v.add(q), new THREE.Vector3()).multiplyScalar(0.25);
        centre.y += 0.009;
        for (let k = 0; k < face.length; k++) {
          const n = (k + 1) % face.length;
          a.tri(material, centre, face[k], face[n], mid);
          a.quad(material, outside[k], outside[n], face[n], face[k], mid);
        }
      }
      l = r;
    }
  }
}

// Profiles run through the seats and the narrower steps between them.
// Each sample is [depth, seat height, aisle height]. Closely spaced
// samples roll from the riser onto the nose and ease back into the tread.
type Sample = [number, number, number];
const course: Sample[] = [
  [0, 0, 0],
  [0.043, 0.015, 0.014],
  [0.079, 0.061, 0.063],
  [0.118, 0.19, 0.139],
  [0.16, 0.312, 0.176],
  [0.225, 0.365, 0.192],
  [0.33, 0.385, 0.197],
  [0.39, 0.389, 0.2],
  [0.433, 0.391, 0.214],
  [0.469, 0.392, 0.263],
  [0.508, 0.393, 0.339],
  [0.55, 0.395, 0.376],
  [0.615, 0.397, 0.392],
  [0.69, 0.399, 0.398],
];

// Sweep a single skin from the buried foot of a flight, across the podium,
// through the cross aisle and onto the last surviving row. Adjacent faces
// share vertices and normals. The block shader samples world coordinates,
// so its stone grain follows the whole sweep, including the risers.
function cavea(a: Acc, solid: Acc, p: Point, i: number, first: number, count: number, stair: boolean) {
  const gate = first !== 0;
  const base = gate ? podium + first * rise : footing;
  const width = (d: number) => p(d, -1, 0).distanceTo(p(d, 1, 0));
  const sideOpen = (side: number, k: number) => {
    const near = (i + side + 48) % 48;
    return rows[near] <= k || (near % 12 === 0 && k < 7);
  };
  const strip = (left: THREE.Vector3[], right: THREE.Vector3[]) => {
    for (let j = 1; j < left.length; j++) a.quad('block', left[j - 1], left[j], right[j], right[j - 1]);
  };
  const skirt = (v: THREE.Vector3, ground: number) => v.clone().setY(ground);
  // The exposed edge curls down over a shoulder before reaching the wall.
  function roll(v: THREE.Vector3, out: THREE.Vector3, depth: number) {
    return [
      v,
      v
        .clone()
        .addScaledVector(out, 0.6)
        .setY(v.y - 0.18 * depth),
      v
        .clone()
        .addScaledVector(out, 0.94)
        .setY(v.y - 0.57 * depth),
      v
        .clone()
        .add(out)
        .setY(v.y - depth),
    ];
  }
  function sideWall(v: THREE.Vector3, w: THREE.Vector3, side: number, d: number, low: number) {
    const dir = p(d, side, 0)
      .sub(p(d, 0, 0))
      .normalize()
      .multiplyScalar(0.105);
    const lip = (pt: THREE.Vector3) => {
      const edge = roll(pt, dir, 0.13);
      edge.push(skirt(edge[3], low));
      return edge;
    };
    if (side === 1) strip(lip(v), lip(w));
    else strip(lip(w), lip(v));
  }
  // Keep the player channel continuous across changes in width. Outside
  // the stairs, the midpoint lets the old stone sag in patches.
  let last: THREE.Vector3[] = [];
  const ring = (d: number, h: number, step: number, k: number, back = 0) => {
    const span = width(d);
    const stations = stair
      ? [-1, -1.55 / span, -1.28 / span, -1.09 / span, -0.77 / span, 0, 0.77 / span, 1.09 / span, 1.28 / span, 1.55 / span, 1]
      : count < 19
        ? [-1, -0.68, -0.34, 0, 0.34, 0.68, 1]
        : [-1, 0, 1];
    const next = stations.map((u, j) => {
      const dist = Math.abs(u) * span * 0.5;
      const path = stair ? 1 - THREE.MathUtils.smoothstep(dist, 0.49, 0.77) : 0;
      const t = (i + u * 0.5) * angle;
      const worn = 0.5 + 0.5 * Math.sin(23 * t + 1.65 * d + 0.4 * Math.sin(79 * t));
      const wear = path * (0.046 + 0.014 * Math.sin(7 * d + i)) * (1 - Math.min(1, (dist / 0.72) ** 2));
      const rim = (j === 0 || j === stations.length - 1) && sideOpen(Math.sign(u), k);
      const shift = 0.046 * Math.sin(18 * t + d * 0.77) + 0.024 * Math.sin(63 * t - 2.7 * d) + 0.053 * path * worn;
      const bedding = k === 9 && d < upper && d > walk && !stair ? 0.085 * (1 - u * u) : 0;
      const height = h + (step - h) * path - wear - 0.044 * worn + 0.014 * Math.sin(t * 47 + d * 2.05) - bedding;
      // A fracture crosses several rows diagonally. Vary the length of
      // the exposed ends but preserve the shared seams and walking line.
      const fade = count < 19 ? THREE.MathUtils.smoothstep(d, backOf(count) - 2.75, backOf(count)) : 0;
      const exposed = sideOpen(Math.sign(u) || 1, k);
      const chip = 0.5 + 0.28 * Math.sin(i * 5 + d * 2 + u * 4) + 0.22 * Math.sin(i + 7 * u - 3 * d);
      const breakage = fade * (1 - path) * (exposed ? 1 : 1 - u * u);
      const retreat = exposed && !gate ? (0.05 + chip * 0.26) * u ** 4 * (0.4 + 0.6 * fade) : 0;
      const x = d + shift - back - breakage * (0.05 + 0.33 * chip);
      return p(x, u * (1 - ((rim ? 0.2 : 0) + retreat) / span), height - breakage * (0.045 + 0.15 * chip));
    });
    if (last.length) {
      strip(last, next);
      for (const side of [-1, 1])
        if (sideOpen(side, k)) {
          const j = side === 1 ? last.length - 1 : 0;
          sideWall(last[j], next[j], side, d, base);
        }
    }
    last = next;
  };
  if (stair) {
    // A single worn approach, with its sides carried down into the soil.
    const half = 1.65 / width(0);
    let prev: THREE.Vector3[] = [];
    const approach = (d: number, h: number) => {
      const across = [-1, -0.68, -0.32, 0, 0.32, 0.68, 1].map((u) => {
        const wear = (1 - u * u) * (0.5 + 0.5 * Math.cos(1.6 * d + i + 0.8 * u));
        return p(d + 0.058 * wear + 0.022 * Math.sin(3 * u + d * 2.6 + i), u * half, h - 0.035 * wear - 0.013 * u * u);
      });
      if (prev.length) {
        strip(prev, across);
        sideWall(prev[0], across[0], -1, d, footing);
        sideWall(prev[6], across[6], 1, d, footing);
      }
      prev = across;
    };
    for (let n = 26; n > 0; n--) {
      const d = -n * 0.36,
        h = podium - n * 0.19;
      const v = p(d, 0, 0),
        w = toWorldXZ(v.x, v.z, []);
      if (h < fastTerrain(w[0], w[1]) - datum - 0.6) continue;
      for (const [x, , s] of course.slice(0, 7)) approach(d + (x * 0.36) / 0.39, h + s * 0.95);
    }
    approach(0, podium);
    // Stitch the narrower stair to the podium across its entire width.
    ring(0.14, podium + 0.05, podium + 0.045, 0);
    const edge = last.slice(2, 9);
    strip(prev, edge);
    for (const side of [-1, 1]) {
      const v = prev[side < 0 ? 0 : 6],
        j = side < 0 ? 2 : 8;
      for (let n = 0; n < 2; n++) a.tri('block', v, last[j + (n + 1) * side], last[j + n * side], v.clone().setY(footing));
    }
    ring(0.65, podium + 0.056, podium + 0.046, 0);
  } else if (!gate) {
    // Return the first riser into the stone beneath the podium flags.
    ring(1.02, podium - 0.05, podium - 0.05, 0);
  }
  for (let k = first; k < count; k++) {
    const d = k === 9 ? upper : backOf(k),
      y = podium + k * rise;
    if (k === 9) {
      // The two banks terminate on the same worn middle landing.
      ring(walk, y, y, 8);
      // Carry the skin under the flags, including their rounded edges.
      for (const offset of [0.31, 0.87, 1.33]) ring(walk + offset, y + 0.055, y + 0.043, 9);
    }
    // Keep the same stations along adjoining sectors. Omitting the shorter
    // tread samples on a seat leaves slivers of sky beside a worn aisle.
    for (const [x, h, s] of course) ring(d + x, y + h, y + s, k);
  }
  const end = backOf(count),
    high = podium + count * rise;
  ring(end, high, high, count - 1, count === 19 ? 0 : 0.1);
  if (count === 19) {
    // The ramp collider has a back face. Close the visible bank against
    // the same plane, stopping at the vault crown over the passages.
    // Use the tread's own vertices at the lip, including the worn aisle.
    const shoulder = last.map((v, j) => {
      const u = j === 0 ? -1 : j === last.length - 1 ? 1 : undefined;
      return u === undefined ? v.clone().setY(crest - 0.32) : p(end, u, crest - 0.32);
    });
    for (let j = 1; j < last.length; j++) {
      const l = shoulder[j - 1], r = shoulder[j];
      a.quad('rubble', last[j - 1], last[j], r, l);
      a.quad('rubble', l, r, skirt(r, base - 0.08), skirt(l, base - 0.08));
    }
    // The gallery slab is rounded along its inner edge. Bridge the
    // recessed joint under the flags, including where a flag is missing.
    const returnDepth = p(end + 0.38, 0, 0).sub(p(end, 0, 0));
    strip(last, last.map((v) => v.clone().add(returnDepth).setY(crest - 0.06)));
    return;
  }
  const dir = p(end, 0, 0)
    .sub(p(end - 1, 0, 0))
    .multiplyScalar(0.12);
  const edge = last.map((v) => roll(v, dir, 0.16));
  for (let j = 1; j < edge.length; j++) strip(edge[j], edge[j - 1]);
  const lip = edge.map((v) => v[3]);
  // Torn bedding and the exposed core run out beyond the last full seat.
  // Length and width vary separately. Carry the erosion back round the
  // sides to avoid another straight cut at the sector boundaries.
  let previous = lip;
  const run = Math.min(4.6 + 0.86 * Math.sin(7 * i), 19.65 - end);
  const tangent = p(end, 1, 0)
    .sub(p(end, -1, 0))
    .normalize();
  for (const [extension, drop] of [
    [0.1, 0.018],
    [0.18, 0.067],
    [0.23, 0.15],
    [0.44, 0.19],
    [0.53, 0.32],
    [0.57, 0.46],
    [0.81, 0.55],
    [0.92, 0.79],
    [1, 1],
  ]) {
    const next = lip.map((v, j) => {
      const u = (2 * j) / (lip.length - 1) - 1;
      const tongue = 0.6 + 0.26 * Math.sin(5 * u + i) + 0.14 * Math.sin(12 * u - 2 * i);
      const travel = run * (0.23 + 0.77 * tongue) * extension;
      const spread = gate ? 0 : (0.47 + 0.25 * Math.cos(u * 5 + 9 * drop + i)) * u * Math.sqrt(drop);
      const y = THREE.MathUtils.lerp(v.y, base, drop + 0.45 * drop * (1 - drop) * Math.sin(7 * u + i + 5 * drop));
      return v
        .clone()
        .addScaledVector(dir, travel / 0.12)
        .addScaledVector(tangent, spread)
        .setY(y);
    });
    for (let j = 1; j < lip.length; j++) solid.quad('rubble', previous[j - 1], previous[j], next[j], next[j - 1]);
    for (const j of [0, lip.length - 1]) {
      const inside = next[Math.floor(lip.length / 2)];
      const shoulder = (v: V) => lip[j].clone().addScaledVector(dir, -0.5).setY(v.y);
      solid.quad('rubble', previous[j], next[j], shoulder(next[j]), shoulder(previous[j]), inside);
    }
    previous = next;
  }
}

// Broken masonry tapers into individual courses instead of ending on a
// clean horizontal cut. Its silhouette also defines the collision shape.
function remnant(
  a: Acc,
  p: Point,
  from: number,
  to: number,
  l: number,
  r: number,
  base: number,
  h: number,
  noise: () => number,
  supported = false,
) {
  const stone = from >= 20 ? 'brick' : 'rubble';
  const center = p((from + to) / 2, (l + r) / 2, base);
  // A narrow, unsupported radial stub wears down sooner than the wide
  // piers along the perimeter. Measure exposed height from the sloping soil.
  if (stone === 'rubble' && !supported) {
    const [x, z] = toWorldXZ(center.x, center.z, []);
    const width = p(from, l, 0).distanceTo(p(from, r, 0));
    h = Math.min(h, fastTerrain(x, z) - datum + 2.1 * width);
  }
  // Broad shoulders below, a rounded eroded crown above. Each column of
  // vertices follows the same irregular outline up the face of the pier.
  const outline = Array.from({ length: 12 }, (_, j) => {
    const t = (j * Math.PI) / 6;
    const bend = (x: number) => Math.sign(x) * Math.abs(x) ** 0.53;
    const d = (from + to) / 2 + (to - from) * 0.5 * bend(Math.cos(t));
    const u = (l + r) / 2 + (r - l) * 0.5 * bend(Math.sin(t));
    return {
      v: p(d, u, base),
      wear: noise(),
      height: h - (0.1 + 0.25 * noise() + 0.12 * Math.sin(2 * t + h)) * Math.min(1, (h - base) * 0.65),
    };
  });
  const depth = Math.min(0.53, (h - base) * 0.5);
  const ring = (height: number, shrink: number) => {
    return outline.map(({ v, wear, height: top }) => {
      const pt = v.clone().lerp(center, shrink + 0.075 * wear);
      pt.y = height < 0 ? base : top - depth * (1 - height);
      return pt;
    });
  };
  let prev = ring(-1, 0);
  for (const next of [ring(0.04, 0.02), ring(0.61, 0.087), ring(0.9, 0.26), ring(1, 0.61)]) {
    for (let j = 0; j < prev.length; j++) {
      const n = (j + 1) % prev.length;
      a.quad(stone, prev[j], prev[n], next[n], next[j], center.clone().setY((prev[j].y + next[j].y) * 0.5));
    }
    prev = next;
  }
  const crown = center.clone().setY(h - 0.084 * Math.min(1, h - base));
  for (let j = 0; j < prev.length; j++) a.tri(stone, prev[j], prev[(j + 1) % prev.length], crown, center);
}

export function buildArena(b: Builder) {
  const solid = new Acc(),
    skin = new Acc(),
    seating = new Acc(),
    paths = new Acc(),
    rand = rng(773);
  const draw = b.mode !== 'collide' && !b.bakedCells;
  const ramps: number[] = [];
  for (let i = 0; i < 48; i++) {
    const p: Point = (d, u, y) => point(i, d, u, y);
    const gate = i % 12 === 0,
      stair = i % 6 === 3;
    const count = rows[i],
      full = count === 19,
      lower = lowerBays.has(i);
    const damage = rng(903 + i);
    if (draw) {
      // Worn interior paths feed into an unbroken exterior walk. Even
      // where the facade has fallen, five courses and a limestone kerb
      // follow the entire footprint, meeting at the same bay boundaries.
      pavement(paths, p, -2.25, 0, null, 410 + i, gate ? 0.04 : count ? 0.1 : 0.55);
      if (gate) pavement(paths, p, 0, rear, null, 510 + i, 0.045);
      pavement(paths, p, rear, 21, null, 610 + i, gate ? 0 : lower ? 0.07 : count ? 0.28 : 0.76);
      pavement(paths, p, 21, 25, null, 1010 + i, 0, i);
      pavement(paths, p, 25, 25.44, null, 1110 + i, 0, i, true);
      if (!gate && count && !stair) pavement(skin, p, 0, 1.35, podium, 710 + i, full ? 0.07 : 0.22);
      if (count > 9 && !stair) pavement(skin, p, walk, upper, podium + 9 * rise, 810 + i, full ? 0.06 : 0.23);
      if (full) pavement(skin, p, rear, 20, crest, 910 + i, 0.17);
    }
    const first = gate ? 7 : 0;
    const width = (d: number) => p(d, 1, 0).distanceTo(p(d, -1, 0));
    if (count && (draw || !full)) cavea(draw ? seating : new Acc(), solid, p, i, first, count, stair);
    // A smooth collision surface through the treads, closed at the ends
    // of each surviving wedge. No wall between neighbouring rows.
    const ramp = (d: number, end: number, y: number, h: number, half = 1) => {
      const l = p(d, -half, y),
        r = p(d, half, y),
        L = p(end, -half, h),
        R = p(end, half, h);
      for (const v of [l, r, R, l, R, L]) ramps.push(v.x, v.y, v.z);
    };
    if (!gate && count) {
      wedge(solid, p, 'bigstone', 0, 1.35, -1, 1, footing, stair ? podium - 0.13 : podium);
      if (draw) {
        if (!stair) wedge(skin, p, 'brick', -0.055, 0.1, -1, 1, 0.42, 0.61);
        if (!stair) wedge(skin, p, 'block', -0.12, 0.25, -1, 1, podium - 0.24, podium + 0.018);
      }
      if (stair) {
        // Sink the last step below the surveyed ground. The visible run
        // varies with the amount of silt banked against the podium.
        const half = 1.65 / width(0);
        const steps = 26,
          start = -steps * 0.36,
          bottom = podium - steps * 0.19;
        ramp(start, 0, bottom, podium, half);
        ramp(0, 1.35, podium, podium);
        for (const side of [-1, 1]) {
          const edge = side * half;
          const foot = p(start, edge, bottom),
            head = p(0, edge, podium),
            heel = p(0, edge, bottom);
          for (const v of [foot, head, heel]) ramps.push(v.x, v.y, v.z);
        }
      }
    } else if (gate) {
      barrel(solid, skin, p, 1.35 + first * tread, rear, footing, 2.65, podium + first * rise, 0.72, true);
    }

    for (let k = first; k < count; k++) {
      const d = k === 9 ? upper : backOf(k);
      const y = podium + k * rise;
      const base = gate ? podium + first * rise : footing;
      if (k === 9) {
        wedge(solid, p, 'block', walk, upper, -1, 1, base, stair ? y - 0.14 : y);
        if (stair) ramp(walk, upper, y, y);
        if (draw && !stair) wedge(skin, p, 'brick', walk - 0.05, walk + 0.1, -1, 1, y - 0.23, y - 0.045);
      }
      ramp(d, d + tread, y, y + rise);
      // Close the sides facing the open stretch in front of each vault.
      for (const side of [-1, 1]) {
        const other = (i + side + 48) % 48;
        if (k >= rows[other] || (other % 12 === 0 && k < 7)) {
          const a = p(d, side, base),
            c = p(d + tread, side, base);
          for (const v of [a, c, p(d + tread, side, y + rise), a, p(d + tread, side, y + rise), p(d, side, y)])
            ramps.push(v.x, v.y, v.z);
        }
      }
      if (k === count - 1) ramp(d + tread, d + tread, y + rise, base);
    }

    // The gallery needs a seat bank and an outer arcade to bear it.
    if (full && lower) wedge(solid, p, 'rubble', rear, 20.12, -1, 1, crest - 0.56, crest);
    if (lower) {
      // Cornices survive under the upper storey. Where it has fallen
      // the crest descends over the span, especially beside a breach.
      const intact = upperBays.has(i) || full;
      const fracture: Point = (d, u, y) => {
        if (intact || y <= 7.1) return p(d, u, y);
        const neighbor = (i + (u < 0 ? 47 : 1)) % 48;
        const loss = lowerBays.has(neighbor) ? 0.7 : 2.28;
        const noise = 0.26 * Math.sin(7 * u + i * 4) + 0.14 * Math.sin(13 * u - i + d);
        const drop = THREE.MathUtils.clamp(0.56 + 0.43 * Math.sin(i * 3.7) + loss * u * u + noise, 0.08, 2.25);
        return p(d, u, y - drop * THREE.MathUtils.smoothstep(y, 7.1, crest));
      };
      barrel(solid, skin, fracture, 20, 21, footing, 4.65, crest, 0.64);
      if (draw && intact) {
        wedge(skin, p, 'block', 20, 21.16, -1, 1, 7.23, 7.49);
        wedge(skin, p, 'block', 19.91, 21.18, -1, 1, crest - 0.32, crest + 0.03);
      }
      if (upperBays.has(i)) {
        // A broken parapet dips towards the torn ends. Keep the curve of
        // the vault intact below the fractured brickwork.
        const top = crest + 4.8;
        const parapet: Point = (d, u, y) => {
          if (y <= crest + 2.14) return p(d, u, y);
          const end = !upperBays.has((i + (u < 0 ? 47 : 1)) % 48);
          const jag = 0.102 * Math.sin(8 * u + i) + 0.068 * Math.cos(i * 7 + u * 12 + d);
          const drop = 0.17 + 0.15 * Math.sin(i * 2.4) + jag + (end ? 1.67 : 0.37) * u * u;
          return p(d, u, y - Math.max(0, drop) * THREE.MathUtils.smoothstep(y, crest + 2.14, top));
        };
        barrel(solid, skin, parapet, 20, 21, crest, crest + 2.14, top, 0.59, true);
      } else {
        for (const side of [-1, 1]) {
          const next = upperBays.has((i + side + 48) % 48);
          if (next || damage() < 0.58) {
            const foot = fracture(20.5, side * 0.8, crest).y - 0.64;
            remnant(solid, p, 20, 21, side * 0.6, side, foot, next ? crest + 2.46 : foot + 0.86 + damage() * 1.7, damage);
            if (next) brokenSpring(solid, p, i, side, true);
          }
        }
      }
    } else {
      for (const side of [-1, 1]) {
        const next = lowerBays.has((i + side + 48) % 48);
        if (next || damage() < 0.73)
          remnant(solid, p, 20, 21, side * 0.64, side, footing, next ? 5.05 + damage() * 1.45 : damage() * 3.7, damage);
        if (next) brokenSpring(solid, p, i, side, false);
      }
    }
    // Radial supports project beyond the sheared backs of the seats.
    // Leave the centre of each breach open, including its approach.
    if (!gate && !full) {
      const begin = count ? backOf(count) : 1.35 + damage() * 6;
      const end = Math.min(rear, begin + 2 + damage() * 8);
      const h = count ? podium + count * rise : 0.6 + 2.4 * damage();
      // Chunks of the next courses still cling to the bank. They share
      // its buried footing and overlap the sloping section at the back.
      const shelf = rng(483 + i);
      if (count) {
        for (const side of [-1, 1]) {
          const reach = Math.min(19.55 - begin, 0.74 + 2.55 * shelf());
          const width = 0.23 + 0.48 * shelf();
          const height = h - 0.24 - shelf() * 0.31 * h;
          remnant(solid, p, begin - 0.44, begin + reach, side * (1 - width), side * 1.04, footing, height, shelf, true);
          if (rows[(i + 48 + side) % 48] < count - 2) {
            const d = begin - 1.48;
            remnant(solid, p, d - 0.6, d + 0.96, side * 0.84, side * 1.34, footing, h - 1.18 - shelf() * 0.65, shelf, true);
          }
        }
      }
      const span = Math.ceil((end - begin) / 1.55);
      for (let j = 0; j < span; j++) {
        const d = begin + ((end - begin) * j) / span;
        remnant(
          solid,
          p,
          d,
          begin + ((end - begin) * (j + 1)) / span,
          0.53,
          1,
          footing,
          h * (1 - (j + 0.3) / span) + damage() * 0.62,
          damage,
        );
      }
    }
  }
  const previous = b.absY;
  b.absY = datum;
  solid.flush(b, true);
  if (draw) {
    skin.flush(b);
    seating.flush(b);
  }
  if (b.mode !== 'render') {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ramps, 3));
    b.collideShape(g, 'stone');
  }
  b.absY = previous;
  if (draw) {
    paths.flush(b, false, true);
    for (const m of ['block', 'limestone'] as const)
      b.parts.get(m)!.at(-1)!.name = 'arena-paving';
  }
  // Rounded fallen stones. Make the same low-cost collision proxies in
  // both modes. Erosion and the small scree on each mound are visual only.
  const rock = new THREE.SphereGeometry(1, 7, 4);
  const pos = rock.getAttribute('position');
  const curve = (q: number) => Math.sign(q) * Math.abs(q) ** 0.65;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const r = 0.94 + 0.085 * Math.sin(3 * x + 2 * y - 4 * z);
    pos.setXYZ(i, r * curve(x), r * curve(y), r * curve(z));
  }
  rock.computeVertexNormals();
  const debris = (
    m: MatName,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rot: number,
    solid = true,
    rx = 0,
    rz = 0,
  ) => {
    const g = rock.clone().scale(w / 2, h / 2, d / 2);
    b.geo(m, g, x, y + h * 0.5, z, rot, solid, rx, rz, true);
  };
  const fall = (x: number, z: number, r: number, h: number, t: number) => {
    b.geo('rubble', slump(r, h), x, 0, z, -t, true, 0, 0, true);
    if (!draw) return;
    const grit = rng(Math.floor(11507 * r));
    for (let j = 0; j < 13; j++) {
      const a = grit() * Math.PI * 2,
        k = 0.24 + grit() * 0.71;
      const size = 0.17 + grit() * 0.58;
      const v = Math.sin(a) * k;
      debris(
        j % 3 ? 'block' : 'rubble',
        size,
        0.81 * size,
        size * 1.2,
        x + r * Math.cos(a) * k,
        h * (1 - k * k) * 0.57 - size * 0.4,
        z + 0.71 * r * v,
        grit() * 3,
        false,
        0.35 * grit(),
        grit() * 0.7,
      );
    }
  };
  // Fans of fallen brick and mortar spread inwards from the failed
  // springs. Keep the central opening and the exterior walk passable.
  for (let i = 0; i < 48; i++) {
    if (lowerBays.has(i)) continue;
    const scatter = rng(4421 + i);
    for (const side of [-1, 1]) {
      if (!lowerBays.has((i + side + 48) % 48)) continue;
      const heel = point(i, 19.14, side * 0.86, 0);
      fall(heel.x, heel.z, 1.02 + scatter() * 0.54, 0.68 + scatter() * 0.74, angle * i);
      for (let j = 0; j < 23; j++) {
        const f = scatter();
        const piece = point(i, 20.35 - f * 3.45, side * (0.38 + scatter() * 0.86), 0);
        const size = 0.19 + (1 - f) * scatter() * 0.85;
        debris(
          j % 4 ? 'brick' : 'rubble',
          size,
          0.81 * size,
          size * 1.45,
          piece.x,
          -0.11,
          piece.z,
          scatter() * 3.14,
          size > 0.56,
          scatter() * 1.26,
          scatter() * 1.03,
        );
      }
    }
  }
  // Debris below the cut backs, with smaller falls along the podium.
  for (const [i, count] of rows.entries()) {
    if (i % 12 === 0 || count >= 16) continue;
    const d = count ? backOf(count) : 1.35;
    const v = point(i, d + 0.85, i % 12 === 1 ? 0.33 : -0.12, 0);
    fall(v.x, v.z, 1.75 + rand() * 0.95, 0.54 + rand() * 0.85, angle * i);
    for (let j = 0; j < 5; j++) {
      const pos = point(i, d + 2.1 + rand() * 2.65, rand() * 1.26 - 0.71, 0);
      debris(
        j % 3 ? 'rubble' : 'block',
        0.25 + rand() * 0.92,
        0.22 + rand() * 0.46,
        0.42 + rand() * 0.38,
        pos.x,
        -0.14,
        pos.z,
        rand() * 3,
        true,
        rand() * 0.54,
        rand() * 0.38,
      );
    }
  }
  for (const i of [1, 2, 6, 16, 19, 29, 34, 41, 46]) {
    const a = angle * i,
      d = -3.6 - rand();
    const { x, z } = point(i, d, 0, 0);
    fall(x, z, 1.1 + rand() * 0.45, 0.42 + rand() * 0.33, a);
    for (let j = 0; j < 5; j++) {
      const v = point(i, d - 1 - rand() * 1.75, rand() * 1.55 - 0.78, 0);
      debris(
        j === 1 ? 'marble' : 'block',
        0.54 + rand() * 0.56,
        0.22 + rand() * 0.4,
        0.48 + rand() * 0.3,
        v.x,
        -0.15,
        v.z,
        rand() * 3,
      );
    }
  }
}
