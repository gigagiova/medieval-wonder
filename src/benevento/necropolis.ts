import * as THREE from 'three';
import { Acc, Frame, R, withStream } from '../arch/kit';
import { rng, type Builder } from '../builder';
import type { MatName } from '../materials';
import { markReadable } from './readables';

type Ring = THREE.Vector3[];
const tau = Math.PI * 2;
function ring(n: number, point: (angle: number, i: number) => THREE.Vector3) {
  return Array.from({ length: n }, (_, i) => point(tau * i / n, i));
}

// Horizontal sections, in order from the buried foot to the crown. A ring
// collapsed to one point closes a surface (Acc drops zero-area triangles).
function skin(a: Acc, mat: MatName, rings: Ring[]) {
  for (let k = 1; k < rings.length; k++) {
    const lo = rings[k - 1], hi = rings[k];
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      a.quad(mat, lo[i], hi[i], hi[j], lo[j]);
    }
  }
}

function frame(x: number, z: number, yaw: number, y = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return Frame.facade(x, z, c, -s, s, c, y);
}

export function mound(a: Acc, f: Frame, length: number, width: number, height: number, old: boolean) {
  const bend = R(-.11, .11), drift = R(-.19, .1), power = R(.6, .91);
  const edge = (u: number) => Math.sign(u) * Math.abs(u) ** power;
  // More earth at the head. Rain has washed one shoulder further down
  // the slope and the high point no longer runs down the centre.
  const rim = [[1.14, -.11], [1, .021], [.77, height * .56], [.44, height * .9], [0, height]];
  skin(a, old ? 'ground' : 'soil', rim.map(([r, y]) => ring(14, angle => {
    const u = edge(Math.cos(angle)) * r, w = edge(Math.sin(angle)) * r;
    return f.p(length * (u * R(.92, 1.08) + drift * (1 - r)),
      y * (1 - .18 * u) + r * R(-.03, .03),
      width * w * R(.87, 1.13) * (1 - .14 * u) + bend * (1 - u * u));
  })));
}

// Broken local stone with a sloping bed and a weather-rounded top. The
// same perimeter carries up the sides, leaving the fracture visible.
function stone(a: Acc, f: Frame, x: number, z: number, rx: number, rz: number, h: number, upright = false) {
  const lean = R(-.19, .19), tilt = R(-.24, .24), n = upright ? 9 : 7;
  const fracture = Array.from({ length: n }, () => R(.73, 1.18));
  const steps = upright ? [[1, -.26], [1, .4], [.83, .85], [.52, .96], [0, 1]]
                        : [[1, -.68], [.94, .58], [.58, .91], [0, 1]];
  skin(a, 'rock', steps.map(([r, t]) => ring(n, (angle, i) => {
    const dx = Math.cos(angle) * r * fracture[i], dz = Math.sin(angle) * r * fracture[i];
    return f.p(x + rx * dx + h * lean * t, h * (t + tilt * dz), z + rz * dz);
  })));
}

// Clumps growing up between the fieldstones, with the tips folding back.
function grass(a: Acc, x: number, z: number) {
  const size = R(.13, .29);
  for (let i = 0; i < 6; i++) {
    const f = frame(x, z, i * 2.4);
    const r = R(.6, 1.3) * size, h = R(.7, 1.4) * size;
    const left = f.p(r * .4, h, -.027), right = f.p(r * .4, h, .026);
    a.quad('leaf', f.p(.01, -.08, -.01), left, right, f.p(.015, -.08, .016));
    a.tri('leaf', left, f.p(r, h * .74, .038), right);
  }
}

// An earthenware lucerna. The vessel, its setting stone and flame all
// follow the same displacement field, even on the sloping meadow.
export function light(b: Builder, a: Acc, f: Frame, x: number, z: number) {
  const seat = f.p(x, 0, z), g = frame(seat.x, seat.z, R(-1, 1), .236);
  skin(a, 'rock', [[.24, -.39], [.29, -.093], [.21, 0], [0, 0]].map(([r, y]) =>
    ring(9, t => g.p(Math.cos(t) * r * R(.87, 1.14), y, Math.sin(t) * r * .77))));
  skin(a, 'clay', [[.042, -.006], [.081, .032], [.074, .053], [.042, .062],
    [.029, .056], [.023, .064], [.015, .061], [.013, .043]].map(([r, y]) =>
    ring(10, t => g.p(r * Math.cos(t), y, r * Math.sin(t)))));
  skin(a, 'clay', [[.012, .012], [.028, .038], [.021, .056], [0, .056]].map(([r, y]) =>
    ring(8, t => g.p(r * Math.cos(t), y, .063 + y * .52 + 1.42 * r * Math.sin(t)))));
  skin(a, 'iron', [[.014, .045], [0, .045]].map(([r, y]) =>
    ring(10, t => g.p(r * Math.cos(t), y, r * Math.sin(t)))));
  skin(a, 'iron', [[.009, .053], [.005, .071], [0, .072]].map(([r, y]) =>
    ring(6, t => g.p(r * Math.cos(t), y, .098 + r * Math.sin(t)))));
  b.lamp('oil', g.p(0, .07, .098));
}

// Paul the Deacon, HL V.34 (Pavia). The tilt of the neck and the spread
// of the tail vary between carvers. Work along the grain from tail to bill.
function dove(a: Acc, f: Frame) {
  const lift = R(-.036, .043), fan = R(.067, .105);
  // Sections perpendicular to the bird's axis. The local Z and Y axes
  // replace X and Z so the winding stays the same as on the pole.
  const carve = (mat: MatName, profile: number[][], sides = 8) =>
    skin(a, mat, profile.map(([x, y, w, h, z = 0]) =>
      ring(sides, t => f.p(x, y + h * Math.sin(t), z + w * Math.cos(t)))));
  carve('wood', [
    [-.408, .059, 0, 0], [-.397, .06, fan, .014], [-.354, .069, fan * 1.1, .024],
    [-.19, .09, .07, .042], [-.105, .107, .107, .079], [0, .124, .121, .119],
    [.081, .14, .113, .127], [.149, .183 + lift * .5, .087, .118],
    [.192, .231 + lift, .066, .084], [.224, .266 + lift, .061, .064],
    [.259, .268 + lift, .046, .049], [.277, .264 + lift, 0, 0],
  ], 9);
  carve('straw', [[.25, .266 + lift, .033, .021], [.301, .259 + lift, .021, .015],
    [.339, .248 + lift, 0, 0]], 5);
  for (const side of [-1, 1]) {
    const eye = .06 * side;
    carve('iron', [[.221, .28 + lift, 0, 0, eye], [.233, .28 + lift, .009, .012, eye],
      [.245, .28 + lift, 0, 0, eye]], 5);
    carve('straw', [[-.281, .107, 0, 0, .058 * side], [-.218, .125, .017, .03, .073 * side],
      [-.084, .152, .029, .067, .104 * side], [.006, .158, .035, .08, .102 * side],
      [.074, .162, .019, .058, .094 * side], [.108, .156, 0, 0, .081 * side]]);
  }
}

function pole(b: Builder, a: Acc, f: Frame, h: number, lean: number, bow: number, twist: number) {
  const p = (y: number) => f.p(y * lean, y, y * bow);
  const shaft = (r: number, y: number) => ring(8, t =>
    f.p(y * lean + Math.cos(t + twist) * r, y, y * bow + Math.sin(t + twist) * r));
  skin(a, 'wood', [[.129, -.34], [.109, .29], [.091, h * .35], [.078, h * .68],
    [.063, h - .23], [.069, h - .089], [.085, h - .046], [.073, h + .027], [0, h + .027]]
    .map(([r, y]) => shaft(r, y)));
  for (let k = 0; k < 3; k++) {
    const y = h - .14 - k * .028;
    skin(a, 'straw', [shaft(.064, y - .016), shaft(.079, y), shaft(.064, y + .016)]);
  }
  dove(a, new Frame(p(h), f.x, f.y, f.z));
  // A low collision proxy leaves the carved details out of the BVH.
  b.collideShape(new THREE.CylinderGeometry(.093, .117, 2.6, 7, 3)
    .translate(...p(1).toArray()), 'wood');
}

export function necropolis(b: Builder) {
  // Preserve the original seven rows and independent memorial poles.
  // Detail runs on a separate stream so it cannot move another grave.
  const rand = rng(568);
  const pick = (lo: number, hi: number) => lo + (hi - lo) * rand();
  const earth = new Acc(), markers = new Acc(), detail = new Acc();
  withStream(700568, () => {
    for (let row = 0; row < 7; row++) for (let col = 0; col < 9; col++) {
      if (rand() < .3) continue;
      const x = -18 + col * 4.2 + pick(-.6, .6), z = -14 + row * 4.4 + pick(-.6, .6);
      const f = frame(x, z, pick(-.15, .15)), kind = rand();
      const cant = kind < .45 ? 0 : pick(-.1, .1);
      const lit = [3, 21, 25, 44, 54, 56].includes(row * 10 + col);
      const l = R(1.05, 1.32), w = R(.48, .67);
      mound(earth, f, l, w, lit ? .39 : R(.15, .38), !lit && kind > .41);
      if (kind >= .75) {
        // Split oak, dark under the bark and pale at the worn end.
        const h = R(.58, 1.03), s = R(.087, .13);
        const cut = (y: number, r: number) => ring(7, t =>
          f.p(-l * .86 + cant * y + r * Math.cos(t) * .62, y + .19 * r * Math.sin(t), r * Math.sin(t)));
        skin(markers, 'wood', [cut(-.21, s), cut(.28, s), cut(h - .044, s * .92), cut(h, s * .8)]);
        skin(markers, 'straw', [cut(h, s * .8), cut(h, 0)]);
      } else if (kind >= .45 || lit) {
        stone(markers, f, -l * .82, cant, R(.13, .22), R(.23, .37), R(.45, .84), true);
      }
      if ((kind >= .45 && kind < .75) || lit) {
        for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) {
          if (R(0, 1) < .35) continue;
          stone(detail, f, k * l * .285, side * w * (.91 - .037 * k * k),
            R(.16, .245), R(.1, .2), R(.09, .23));
        }
      }
      if (lit) light(b, detail, f, -.51, w + .106);
      for (let j = 0; j < (lit ? 5 : 2); j++) {
        const p = f.p(R(-l, l), 0, (j % 2 ? 1 : -1) * w);
        grass(detail, p.x, p.z);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = pick(-20, 20), z = pick(-18, 16), h = pick(4, 6.5) - .6, face = pick(0, 6.28);
      const twist = pick(0, 3);
      pole(b, detail, frame(x, z, face), h, pick(-.04, .04), pick(-.04, .04), twist);
      if (i === 3) markReadable('perticae', x + .3, 1.4, z);
    }
  });
  earth.flush(b, true);
  markers.flush(b, true);
  detail.flush(b);
}
