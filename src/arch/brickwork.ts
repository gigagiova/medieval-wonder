import type { Vector3 } from 'three';
import { sweep } from './carve';
import { type Acc, type Frame, R } from './kit';

const { sin, cos, PI } = Math;

// The wall section travels from the buried foot, around the opening and
// down the other jamb. The arch is part of the wall, including the soffit.
// Retain the continuous wall as the collider below the fired brickwork.
export function brickOpening(
  wall: Acc,
  detail: Acc,
  f: Frame,
  half: number,
  r: number,
  rise: number,
  depth: number,
  top: (x: number) => number,
  base = -0.45,
) {
  const d = depth / 2;
  function section(x: number, y: number, X: number, Y: number) {
    const p = (t: number, z: number) => f.p(x + (X - x) * t, y + (Y - y) * t, z);
    const lip = 0.074 / Math.hypot(X - x, Y - y);
    return [
      p(0, -d + 0.105),
      p(lip, -d),
      p(0.5, -d),
      p(1 - lip, -d),
      p(1, -d + 0.11),
      p(1, d - 0.11),
      p(1 - lip, d),
      p(0.5, d),
      p(lip, d),
      p(0, d - 0.105),
    ];
  }
  const rings: Vector3[][] = [];
  const jamb = (sign: number, i: number) => {
    const y = base + ((rise - base) * i) / 4;
    return section(sign * (r - 0.08 * (1 - i / 4) ** 2), y, sign * half, y);
  };
  for (let i = 0; i <= 4; i++) rings.push(jamb(-1, i));
  for (let i = 1; i < 24; i++) {
    const a = (PI * i) / 24,
      x = -cos(a),
      y = sin(a);
    // Run the outside of the arch to the sides, then along the wall head.
    const u = half * Math.max(-1, Math.min(1, (i - 12) / 7));
    const h = rise + (top(u) - rise) * Math.min(1, i / 5, (24 - i) / 5);
    rings.push(section(x * r, rise + y * r, u, h));
  }
  for (let i = 4; i >= 0; i--) rings.push(jamb(1, i));
  sweep(wall, 'brick', rings);

  // The bed joints run radially down the face, round the worn arris and
  // all the way underneath. Adjacent wedges share the recessed joint itself.
  // Keep the original two random draws per brick for the surrounding ruins.
  const n = Math.ceil((PI * r) / 0.117);
  const mirrored = f.x.clone().cross(f.y).dot(f.z) < 0;
  let previous: Vector3[] | undefined;
  function course(t: number, outer: number, proud: number, inset: number) {
    const a = (PI * t) / n;
    const point = (radius: number, z: number) => f.p(-cos(a) * radius, rise + sin(a) * radius, z);
    const inner = r - inset;
    const front = d + proud;
    const back = d + proud * 0.86 + 0.006 * cos(a * 16);
    const wear = 0.025 + 0.034 * sin(a * 13 + r) ** 6 + 0.006 * cos(a * 23);
    const bed = 0.028 * sin(5 * a + r);
    const profile = [
      point(outer, front - 0.029),
      point(outer - 0.023, front),
      point(inner + wear, front),
      point(inner, front - wear),
      point(inner, bed + 0.019),
      point(inner + 0.014, bed),
      point(inner, bed - 0.019),
      point(inner, -back + 0.034),
      point(inner + 0.031, -back),
      point(outer - 0.036, -back),
      point(outer, -back + 0.031),
    ];
    // Wind by traversal, including steep sides of the grooves. Both
    // mirrored and ordinary frames occur in this court.
    if (mirrored) profile.reverse();
    const cap = t === 0 || t === n ? point(r + 0.12, 0) : undefined;
    for (let j = 0; j < profile.length; j++) {
      const k = (j + 1) % profile.length;
      if (previous) detail.quad('weatheredBrick', previous[j], previous[k], profile[k], profile[j]);
      if (cap) {
        if (t === 0) detail.tri('weatheredBrick', cap, profile[k], profile[j]);
        else detail.tri('weatheredBrick', cap, profile[j], profile[k]);
      }
    }
    previous = profile;
  }
  for (let i = 0; i < n; i++) {
    const outer = r + R(0.245, 0.312);
    const proud = R(0.027, 0.049);
    const inset = 0.045 + 0.006 * sin(i * 5 + r);
    const joint = i + 0.094 * sin(7 * i);
    course(joint, r + 0.224, 0.019, 0.029);
    course(joint + 0.12, outer, proud, inset);
    course(i + 0.88 + 0.094 * sin(7 * (i + 1)), outer + 0.008 * cos(i * 3), proud - 0.004, inset + 0.004 * cos(i));
  }
  course(n, r + 0.224, 0.019, 0.029);
}

// Low, robbed returns. Varying crest and shoulder positions share the
// same section on both faces, including the rounded beds at the breaks.
export function brickRemnant(
  wall: Acc,
  f: Frame,
  length: number,
  heights: number[],
  width = 0.74,
  base: number | ((x: number) => number) = -0.36,
  exposedCore = false,
) {
  const rings = heights.map((h, i) => {
    const x = (i * length) / (heights.length - 1),
      w = width / 2 + R(-0.045, 0.04);
    const p = (y: number, z: number) => f.p(x, y, z);
    const foot = typeof base === 'number' ? base : base(x);
    return [
      p(foot, -w),
      p(h - 0.17, -w),
      p(h - 0.046, -w + 0.07),
      p(h, 0.04),
      p(h - 0.065, w - 0.09),
      p(h - 0.2, w),
      p(foot, w),
    ];
  });
  sweep(wall, 'brick', rings, true, exposedCore ? (i) => (i >= 1 && i <= 4 ? 'rubble' : 'brick') : undefined);
}
