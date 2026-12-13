import { LORE } from './lore';
import * as T from 'three';
import { type Builder, rng } from '../builder';
import { Acc, Frame, withStream } from '../arch/kit';
import { fragment, collapse } from '../arch/remains';
import { jar, stroke } from '../arch/workshop';
import { fastTerrain, toWorldXZ } from '../displace';
import { hangingLamp } from '../lights';
import { markReadable } from './readables';

// CIL VIII 17938 = ILS 8626f. Keep the distinctive spelling OCC and the
// six letters per group, each a place to set a playing piece.


// Letter strokes follow a six-by-eight setting-out grid. Width and
// alignment vary within a word as the cutter changes his angle.
// prettier-ignore
const capitals: Record<string, number[][]> = {
  A: [[0,8, 3,0, 6,8], [1,5, 5,5]],
  C: [[6,1, 4,0, 2,0, .5,1.5, 0,4, .5,6.5, 2,8, 4,8, 6,7]],
  D: [[0,8, 0,0, 3,0, 5,1, 6,3, 6,5, 5,7, 3,8, 0,8]],
  E: [[6,0, 0,0, 0,8, 6,8], [0,4, 4.7,4]],
  I: [[1,0, 5,0], [3,0, 3,8], [1,8, 5,8]],
  L: [[0,0, 0,8, 6,8]],
  N: [[0,8, 0,0, 6,8, 6,0]],
  O: [[2,0, 4,0, 5.5,1.5, 6,4, 5.5,6.5, 4,8, 2,8, .5,6.5, 0,4, .5,1.5, 2,0]],
  R: [[0,8, 0,0, 4,0, 5.5,1, 5.5,3, 4,4, 0,4], [2.4,4, 6,8]],
  S: [[6,1, 4,0, 2,0, .5,1, .5,2.5, 2,3.5, 4.5,4.5, 6,5.5, 6,7, 4,8, 2,8, 0,7]],
  T: [[0,0, 6,0], [3,0, 3,8]],
  V: [[0,0, 3,8, 6,0]],
};
const level = 0.89;
const f = Frame.facade(10.55, 3.39, 0, 1, -1, 0);

function mensa(a: Acc, r: () => number) {
  // A chipped slab of former paving. All the arrises share a continuous bevel.
  const inner = f.p(0, level - 0.12, 0);
  // prettier-ignore
  const outline = [
    [-.82,-.35],[-.75,-.43],[-.42,-.46],[.16,-.44],[.63,-.46],
    [.73,-.425],[.815,-.34],[.83,-.12],[.815,.09],[.79,.35],
    [.72,.38],[.68,.43],[.19,.45],[-.27,.44],[-.51,.43],
    [-.62,.41],[-.68,.35],[-.755,.34],[-.82,.27],[-.83,-.05],
  ];
  let last: T.Vector3[] = [];
  for (const [height, scale] of [
    [-0.207, 0.96],
    [-0.175, 1.02],
    [-0.043, 1.015],
    [0, 0.976],
  ]) {
    const ring = outline.map(([u, w]) => f.p(u * scale, level + height * (1 + r() * 0.077), w * scale));
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length;
      if (last.length) a.quad('marble', last[i], last[j], ring[j], p, inner);
      if (!last.length || height === 0) a.tri('marble', p, ring[j], f.p(0, level + height, 0), inner);
    });
    last = ring;
  }

  // Narrow sloped strips read as dark and light shoulders of a cut,
  // with no new texture, font request or transparent material.
  const cut = (x: number, z: number, u: number, w: number, width: number) => {
    const d = Math.hypot(u - x, w - z);
    const dx = ((w - z) / d) * width,
      dz = ((x - u) / d) * width;
    const h = level + 0.003;
    const below = f.p((x + u) * 0.5, level - 0.1, (z + w) * 0.5);
    const p = f.p(x - dx * 0.16, h, z - dz * 0.16),
      q = f.p(u - dx * 0.16, h, w - dz * 0.16);
    a.quad('iron', p, q, f.p(u + dx, h + 0.002, w + dz), f.p(x + dx, h + 0.002, z + dz), below);
    a.quad('bronze', p, q, f.p(u - dx, h + 0.001, w - dz), f.p(x - dx, h + 0.001, z - dz), below);
  };
  const rows = LORE.forumTabula.latin.replaceAll(' ', '').split('\n');
  rows.forEach((line, row) => {
    const y = (row - 1) * 0.219;
    for (let i = 0; i < 6; i++) {
      const petal = ((i + row * 0.17) * Math.PI) / 3;
      cut(
        0.013 * Math.cos(petal),
        y + 0.013 * Math.sin(petal),
        0.046 * Math.cos(petal),
        y + 0.046 * Math.sin(petal),
        0.007,
      );
    }
    line.split('·').forEach((word, k) => {
      [...word].forEach((letter, i) => {
        const x = (i - 2.5) * 0.106 + (k - 0.5) * 0.764 + (r() - 0.5) * 0.008;
        const z = y + (r() - 0.5) * 0.012;
        for (const path of capitals[letter]) {
          for (let j = 0; j < path.length - 2; j += 2) {
            const u = x + (path[j] - 3) * 0.011,
              v = z + (path[j + 1] - 4) * 0.015;
            const s = x + (path[j + 2] - 3) * 0.011,
              t = z + (path[j + 3] - 4) * 0.015;
            cut(u, v, s, t, 0.005 + 0.003 * r());
          }
        }
      });
    });
  });

  for (const [i, j] of [
    [0, -0.335],
    [1, -0.338],
    [-1, 0.334],
    [0.86, 0.337],
    [2, 0.325],
    [1.37, -0.34],
    [-2.04, -0.34],
  ]) {
    const x = i * 0.309;
    stroke(
      a,
      x < 0 ? 'iron' : 'bone',
      [f.p(x, level, j), f.p(x, level + 0.014, j), f.p(x, level + 0.021, j)],
      0.039,
      0.031,
      10,
    );
  }
}

// The shop faces the centre of the market. Both returns run away from
// the trodden way, leaving an open back.
export function forumFind(b: Builder) {
  const fabric = new Acc();
  fragment(b, fabric, {
    x: 11.46,
    z: 3.39,
    L: 4.79,
    h: 3.14,
    ry: -Math.PI / 2,
    window: true,
    brick: true,
    profile: 'gable',
    open: 0,
  });
  for (const sign of [-1, 1]) {
    fragment(b, fabric, {
      x: 12.98,
      z: 3.39 + sign * 2.23,
      L: 3.17,
      h: 3.14,
      ry: 0,
      profile: 'return',
      end: sign > 0 ? 2.37 : 0.57,
      brick: sign < 0,
      open: 0,
    });
  }
  collapse(fabric, { x: 12.98, z: 3.39, w: 4.46, d: 3.04, ry: Math.PI / 2, h: 3.14, roof: -0.86 });
  fabric.flush(b);
  const [wx, wz] = toWorldXZ(f.o.x, f.o.z, [0, 0]);
  const old = b.absY;
  b.absY = fastTerrain(wx, wz);
  try {
    b.collide(new T.BoxGeometry(0.94, 1.16, 1.61).translate(f.o.x, 0.308, f.o.z));
    if (b.mode === 'collide') return;
    const a = new Acc(),
      r = rng(9212);
    withStream(811, () => {
      for (const u of [-0.49, 0.49]) {
        stroke(
          a,
          'block',
          [f.p(u, -0.23, 0), f.p(u, 0.06, 0), f.p(u + 0.03, 0.52, 0), f.p(u, 0.712, 0)],
          0.328,
          0.254,
          9,
        );
      }
      mensa(a, r);
      const anchor = f.p(-0.73, 2.24, 0.09);
      stroke(a, 'wood', [f.p(-0.76, 2.28, -1.04), f.p(-0.76, 2.28, -0.51), anchor], 0.061, 0.045, 5);
      hangingLamp(b, anchor.x, 1.465, anchor.z);
      for (const u of [-1.23, 1.36]) jar(a, f, u, -0.15, 0.49 + r() * 0.17, 0.194, r);
    });
    a.flush(b, false, true);
    markReadable('forumTabula', f.o.x, level, f.o.z, b.absY);
  } finally {
    b.absY = old;
  }
}
