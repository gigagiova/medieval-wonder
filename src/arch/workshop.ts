import * as T from 'three';
import { bough, cornice } from './carve';
import { Acc, Frame, box } from './kit';
import { DETAIL } from '../builder';
import type { MatName } from '../materials';

type V = T.Vector3;
const tau = 2 * Math.PI;

// Closed tapered strokes around a centreline. Keep the ring frame from twisting
// through bends in handles, bindings and bowed lengths of pole.
export function stroke(a: Acc, m: MatName, pts: V[], rad: number, end = rad, n = 5, cut: MatName = m) {
  let along = pts[1].clone().sub(pts[0]).normalize();
  let up = Math.abs(along.y) > 0.89 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
  let last: V[] = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k],
      finish = k === pts.length - 1;
    along = pts[finish ? k : k + 1]
      .clone()
      .sub(pts[k ? k - 1 : 0])
      .normalize();
    const side = along.clone().cross(up).normalize();
    up.crossVectors(side, along).normalize();
    const r = rad + ((end - rad) * k) / (pts.length - 1);
    const ring = Array.from({ length: n }, (_, i) =>
      p
        .clone()
        .addScaledVector(up, r * Math.cos((tau * i) / n))
        .addScaledVector(side, r * Math.sin((tau * i) / n)),
    );
    for (let j = 0; j < n; j++) {
      const l = (j + 1) % n;
      if (k) a.quad(m, last[j], last[l], ring[l], ring[j], p.clone().lerp(pts[k - 1], 0.5));
      if ((!k || finish) && j > 0 && l) a.tri(cut, ring[0], ring[j], ring[l], pts[k ? k - 1 : 1]);
    }
    last = ring;
  }
}

// Wheel-thrown storage vessel. Walk the profile over the rolled rim then down
// the inner wall. Winding follows the profile even under the lip.
export function jar(a: Acc, f: Frame, u: number, w: number, h: number, r: number, rand: () => number, y = 0) {
  const lean = (rand() - 0.5) * 0.095,
    neck = rand() > 0.52 ? 0.44 : 0.63;
  const n = DETAIL.mid ? 7 : 12;
  const profile = DETAIL.mid
    ? [
        [0, 0.52],
        [0.47, 1],
        [0.74, 0.86],
        [0.9, neck],
        [1, neck + 0.1],
        [1, 0],
      ]
    : [
        [0, 0.5],
        [0.07, 0.58],
        [0.28, 0.89],
        [0.49, 1],
        [0.65, 0.98],
        [0.76, 0.86],
        [0.87, neck],
        [0.938, neck],
        [0.95, neck + 0.12],
        [1, neck + 0.12],
        [1, neck - 0.08],
        [0.85, neck - 0.1],
        [0.7, 0.55],
        [0.67, 0],
      ];
  const p = (t: number, x: number, z: number) => f.p(u + r * (x + t * lean), y + t * h, w + z * r);
  const rings = profile.map(([t, k]) =>
    Array.from({ length: n }, (_, i) => {
      const b = (tau * i) / n,
        l = k * (1 + 0.027 * Math.sin(b * 3 + 0.7) + 0.012 * Math.cos(b * 5 + t * 3));
      return p(t, l * Math.cos(b), l * Math.sin(b));
    }),
  );
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const l = (i + 1) % n;
      const v = [rings[j - 1][i], rings[j - 1][l], rings[j][l], rings[j][i]];
      const [t0, r0] = profile[j - 1],
        [t1, r1] = profile[j];
      const b = (tau * (i + 0.5)) / n;
      const inside = v[0]
        .clone()
        .addScaledVector(f.y, (r1 - r0) * r)
        .addScaledVector(f.x, (t0 - t1) * h * Math.cos(b))
        .addScaledVector(f.z, (t0 - t1) * h * Math.sin(b));
      a.quad('clay', v[0], v[1], v[2], v[3], inside);
    }
  if (DETAIL.mid || h < 0.37) return;
  for (const s of [-1, 1]) {
    if (s < 0 && neck > 0.5) continue;
    stroke(
      a,
      'clay',
      [
        [0.89, neck - 0.06],
        [0.93, 0.88],
        [0.87, 1.08],
        [0.77, 1.08],
        [0.65, 0.92],
      ].map(([t, x]) => p(t, x * s, 0)),
      r * 0.106,
      r * 0.126,
    );
  }
}

// Rough billets piled in diminishing courses under a pair of cleft stakes.
export function fuel(
  a: Acc,
  f: Frame,
  u: number,
  w: number,
  width: number,
  depth: number,
  h: number,
  rand: () => number,
) {
  const n = Math.max(3, Math.round(width / 0.196)),
    d = width / n;
  const rows = Math.max(2, Math.round(h / (d * 0.83)));
  for (const side of [-1, 1]) {
    const x = u + side * width * 0.48;
    stroke(a, 'wood', [f.p(x, -0.13, w), f.p(x + side * 0.06, h + 0.12, w)], 0.048, 0.035);
  }
  for (let j = 0; j < rows; j++) {
    const count = n - (j % 2) - (j === rows - 1 ? 2 : 0);
    for (let i = 0; i < count; i++) {
      const x = u + (i - (count - 1) * 0.5) * d,
        y = d * (0.38 + 0.82 * j);
      const r = d * (0.44 + 0.083 * rand());
      stroke(
        a,
        'wood',
        [f.p(x, y, w - depth * 0.46), f.p(x + 0.026 * rand(), y + 0.03 * rand(), w + depth * (0.39 + 0.15 * rand()))],
        r,
        r * 0.91,
        5,
        'straw',
      );
    }
  }
}

// Tension along two rails, bias folds falling towards a wind-frayed hem.
// Both faces use exactly the same points. The sunken centre clears the doorway.
export function shelter(a: Acc, f: Frame, u: number, y: number, width: number, depth: number, phase: number) {
  const W = width / 2;
  for (const s of [-1, 1]) {
    const x = u + s * (W - 0.13);
    stroke(a, 'wood', [f.p(x, y, 0), f.p(x + s * 0.04, y - 0.29, depth + 0.1)], 0.063, 0.046);
    bough(
      a,
      f,
      [
        [x, y - 0.78, 0, 0.092],
        [x, y - 0.49, depth * 0.14, 0.064],
        [x + s * 0.03, y - 0.29, depth * 0.42, 0.043],
        [x + s * 0.04, y - 0.24, depth * 0.73, 0.036],
      ],
      5,
    );
  }
  bough(a, f, [
    [u - W - 0.09, y - 0.22, depth, 0.044],
    [u - W * 0.8, y - 0.285, depth, 0.067],
    [u, y - 0.4, depth, 0.048],
    [u + W * 0.8, y - 0.28, depth, 0.058],
    [u + W + 0.1, y - 0.2, depth, 0.033],
  ]);
  const cols = DETAIL.mid ? 8 : 22;
  const rows = [0, 0.27, 0.69, 1, 1.08];
  const at = (i: number, j: number) => {
    const t = i / cols,
      q = rows[j],
      x = width * (t - 0.5);
    const drape = Math.sin(t * Math.PI);
    const wave = Math.sin(phase + t * 31 + q) * 0.05 + 0.025 * Math.cos(53 * t - 2 * q);
    const hem = j === 4;
    const drop = hem ? 0.21 + 0.128 * Math.sin(t * 16) + wave : 0;
    return f.p(
      u + x + 0.018 * q,
      y + 0.072 - 0.29 * q - drape * (0.13 + 0.29 * Math.sin(q * Math.PI)) + (hem ? 0 : wave) - drop,
      depth * q + (hem ? wave : 0),
    );
  };
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < 4; j++) {
      const p = at(i, j),
        q = at(i + 1, j),
        r = at(i + 1, j + 1),
        s = at(i, j + 1);
      a.quad('cloth', p, q, r, s);
      a.quad('cloth', s, r, q, p);
    }
}

// A long work table still in use. Splayed legs, a diagonal brace, staggered
// boards and a slatted front keep the feet and the shadow visible beneath it.
export function trestle(a: Acc, f: Frame, rand: () => number) {
  for (const s of [-1, 1]) {
    for (const d of [-1, 1])
      stroke(a, 'wood', [f.p(s * 1.12, -0.16, d * 0.38), f.p(s, d * 0.015 + 0.81, d * 0.22)], 0.074, 0.066);
    box(a, 'wood', f, s, 0.73, 0, 0.078, 0.075, 0.43, 0.013);
    bough(a, f, [
      [s, 0.17, 0.36, 0.086],
      [s * 0.91, 0.49, 0.35, 0.058],
      [s * 0.74, 0.684, 0.35, 0.072],
      [s * 0.41, 0.76, 0.33, 0.063],
    ]);
  }
  cornice(a, f, 'wood', 0.63, 0.38, 1.29, 0.113, 0.078, 134);
  for (let i = -2; i < 3; i++)
    box(a, 'wood', f, 0.03 * rand(), 0.842, i * 0.193, 1.35 + rand() * 0.06, 0.041, 0.095, 0.008);
  for (const [x, z, h] of [
    [-0.85, 0.13, 0.57],
    [-0.49, -0.19, 0.33],
    [-0.29, 0.18, 0.38],
    [0.46, 0.14, 0.6],
    [0.91, -0.15, 0.41],
  ])
    jar(a, f, x, z, h, h * 0.36, rand, 0.884);
  jar(a, f, -0.69, -0.02, 0.78, 0.26, rand);
  jar(a, f, 0.38, 0.04, 0.58, 0.21, rand);
  jar(a, f, 0.84, 0.11, 0.41, 0.17, rand);
}
