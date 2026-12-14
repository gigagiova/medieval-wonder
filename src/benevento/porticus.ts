import { BoxGeometry } from 'three';
import { Acc, Frame, box, masonry, voussoirs, withStream } from '../arch/kit';
import { fragment, collapse } from '../arch/remains';
import { jar } from '../arch/workshop';
import { porticusTerrace } from './porticus-terrace';
import { PORTICUS_FLOOR } from './sites';
import { Builder, rng } from '../builder';
import { lucerna, bracketLantern } from '../lights';
import { markReadable } from './readables';
import type { Shell } from './remains';

// The axial survey and the different window sections are from Meomartini,
// pp. 309–314. See PORTICUS.md for the limits of the reconstruction.
// A common settlement field for both sides of the barrel, the branch
// junctions, arch rings and stone jambs. The crown is compressed, with
// different spring heights where the ground under the piers has given way.
// Keep the shelf and lamp on their original datum at the back of B.
function vaultFrame(...args: Parameters<typeof Frame.facade>) {
  const f = Frame.facade(...args);
  const local = f.p.bind(f);
  f.p = (u, y, v) => {
    const p = local(u, y, v),
      { x, z } = p;
    const fade = Math.min(1, Math.max(0, (z + 17) * 0.5));
    const high = Math.min(1, Math.max(0, (y - 2) / 2.65));
    const load = 0.58 * Math.sin(0.43 * x + 0.27 * z) + 0.42 * Math.cos(0.91 * x - 0.74 * z);
    const crush = 0.105 * load - 0.056 * Math.sin(x * 0.23 - z * 0.76) + 0.029 * Math.sin(2.61 * x + 1.3 * z);
    p.y += fade * ((0.45 + 0.65 * high) * crush - 0.077 * high);
    p.z += fade * (0.035 * Math.sin(1.8 * y + 0.55 * x) + 0.066 * high * Math.sin(0.51 * x + 0.76 * z));
    p.x += fade * (0.041 * Math.cos(2.23 * y - 0.42 * z) + 0.059 * high * Math.sin(0.33 * x + z));
    return p;
  };
  return f;
}
const main = vaultFrame(0, 0, 1, 0, 0, 1);
const branches = [
  [8, 18.6],
  [26, 13.7],
];
const R = 1.625,
  depth = 2.73;
type Opening = { x: number; r: number; spring: number; sill: number };
const windows: Opening[] = [
  ...Array.from({ length: 6 }, (_, i) => ({ x: -27.2 + 6.1 * i, r: 0.66, spring: 3.3, sill: 2.04 })),
  ...[11, 16.07, 21.14].map((x) => ({ x, r: 0.66, spring: 3.3, sill: 3.3 })),
  { x: 27.25, r: 0.735, spring: 4.12, sill: 3.12 },
];
const doors = branches.map(([x]) => ({ x, r: 1.49, spring: 2.14, sill: -0.3 }));

// Sweep a half section from the base to the crown. A window splits a run
// into two skins. The upper lip follows the arched head right through the
// curved soffit, with real openings for daylight and the two side vaults.
function half(
  a: Acc,
  f: Frame,
  side: number,
  start: number,
  end: number,
  spring: number,
  r: number,
  openings: Opening[],
) {
  const h = spring + r;
  const point = (x: number, y: number, z: number) => {
    // Battered lower courses spread towards the foot. The exposed
    // outside corners turn back into the wall as the facing erodes.
    const base = Math.max(0, 1 - y / 1.36);
    const battered = Math.sign(z) * Math.min(1, Math.abs(z) / r) * base * base;
    const endWear = Math.max(0, 1 - Math.min(x - start, end - x) / 0.48);
    const corner = Math.max(0, z - depth + 0.46);
    const nick = 0.64 + 0.16 * Math.sin(5.73 * y + side) + 0.13 * Math.cos(y * 3.97 + x);
    const loss = endWear * corner * nick;
    return f.p(x + loss * (x < 0 ? 1 : -1), y, side * (z + battered * (z < r + 0.2 ? -0.114 : 0.073) - 0.51 * loss));
  };
  const inner = (y: number) => Math.sqrt(Math.max(0, r * r - Math.max(0, y - spring) ** 2));
  const edge = (x: number, y: number) =>
    depth + 0.038 * Math.sin(0.64 * x + 0.24 * y) + 0.11 * (1 - Math.min(1, y / spring));
  const course = [0.72, 0.87, 1.89, 2.04, spring - 0.21, spring].sort((p, q) => p - q);
  const section = (x: number, lo: number, hi: number) => {
    // Finish on the ridge shared by the two sides, off-centre to evade
    // the mechanical cut-paper silhouette of a perfectly level parapet.
    const cap = h + 0.68;
    const nick = 0.5 + 0.5 * Math.cos(1.46 * x + side * 0.71);
    const tooth = Math.sin(3.19 * x + 1.1 * side);
    const loss = nick ** 4 * (0.36 + 0.14 * tooth);
    const sideEdge = cap + 0.15 * Math.sin(0.8 * x) + 0.085 * tooth - 0.05 - loss;
    const inside = point(x, (lo + Math.min(hi, spring)) * 0.5, r + 0.44);
    const face: number[] = [lo];
    for (const l of course) face.push(Math.min(hi, Math.max(l, lo)));
    const p = face.map((y) => point(x, y, inner(y)));
    const q = face.map((y) => point(x, y, edge(x, y)));
    if (hi === h) {
      const from = Math.asin(Math.max(0, Math.min(1, (lo - spring) / r)));
      for (let i = 1; i <= 8; i++) {
        const angle = from + ((Math.PI / 2 - from) * i) / 8;
        p.push(point(x, spring + r * Math.sin(angle), i === 8 ? -0.025 : r * Math.cos(angle)));
      }
      q.push(
        point(x, (Math.max(spring, lo) + sideEdge) * 0.5, depth),
        point(x, sideEdge - 0.19 - 0.073 * tooth, depth - loss * 0.27),
        point(x, sideEdge, depth - 0.21 - loss * 0.52 + 0.068 * tooth),
        point(x, cap, -0.025),
      );
    } else if (hi > spring) {
      p.push(point(x, hi, inner(hi)));
      q.push(point(x, hi, edge(x, hi)));
    }
    return { p, q, inside };
  };
  type Cut = ReturnType<typeof section>;
  function endFace(s: Cut, dir: number) {
    const toward = s.inside.clone().addScaledVector(f.x, 100 * dir);
    const { p, q } = s;
    for (let i = 1; i <= 6; i++) a.quad('brick', p[i - 1], q[i - 1], q[i], p[i], toward);
    // Stitch the concave arch at the end without crossing its intrados.
    // A fan from the springing cuts across the crown of the opening.
    let k = 6;
    for (const [index, limit] of [
      [6, 7],
      [7, 9],
      [8, 10],
      [9, 12],
      [10, 14],
    ]) {
      if (index > 6) a.tri('rubble', p[k], q[index - 1], q[index], toward);
      while (k < limit) {
        a.tri('rubble', p[k], p[k + 1], q[index], toward);
        k++;
      }
    }
  }
  function run(samples: number[], lo: (x: number) => number, hi: number, opening?: Opening) {
    let prev: Cut | undefined;
    for (const x of samples) {
      const s = section(x, lo(x), hi);
      if (x === start || x === end) endFace(s, x === start ? 1 : -1);
      if (prev) {
        const centre = s.inside.clone().lerp(prev.inside, 0.5);
        for (const key of ['p', 'q'] as const) {
          const l = prev[key],
            v = s[key];
          for (let j = 1; j < v.length; j++) {
            // Keep the barrel in concrete and tuff above the brick impost.
            // The outer face continues up beyond the springing, unlike
            // the interior where the vault takes over.
            const facing = j <= 6 || (key === 'q' && j <= 8);
            const m = spring < 3 ? 'brick' : facing ? 'reticulate' : 'rubble';
            const behind =
              key === 'p' && j > 6
                ? v[j]
                    .clone()
                    .lerp(l[j - 1], 0.5)
                    .lerp(point(x, spring, 0), -0.35)
                : centre;
            a.quad(m, l[j - 1], v[j - 1], v[j], l[j], behind);
          }
        }
        if (opening) {
          const sill = hi !== h,
            i = sill ? 6 : 0;
          const towards = s.p[i].clone();
          towards.y += sill ? -2 : 2;
          a.quad('brick', prev.p[i], s.p[i], s.q[i], prev.q[i], towards);
        }
      }
      prev = s;
    }
  }
  const solid = (x: number, end: number) => {
    const n = Math.ceil((end - x) / 1.06);
    run(
      Array.from({ length: n + 1 }, (_, i) => (i === n ? end : x + ((end - x) * i) / n)),
      () => -0.34,
      h,
    );
  };
  let left = start;
  for (const o of openings) {
    const { x, r: rad, spring: y, sill } = o;
    solid(left, x - rad);
    const segments = sill > 0 ? 8 : 12;
    const points = Array.from({ length: segments + 1 }, (_, i) => x - rad * Math.cos((i * Math.PI) / segments));
    if (sill > 0) run([x - rad, x, x + rad], () => -0.34, sill, o);
    run(points, (t) => Math.min(h - 0.04, y + Math.sqrt(Math.max(0, rad * rad - (x - t) ** 2))), h, o);
    for (const d of [-1, 1]) {
      const u = x + d * rad;
      // Wrap each reveal through the same courses as the wall. A single
      // vertical quad tears away from the bends in the adjoining jambs.
      let foot = sill;
      for (const top of [...course, y]) {
        if (top <= foot || top > y) continue;
        a.quad(
          'brick',
          point(u, foot, inner(foot)),
          point(u, foot, edge(u, foot)),
          point(u, top, edge(u, top)),
          point(u, top, inner(top)),
          point(u + d, top, r),
        );
        foot = top;
      }
    }
    left = x + rad;
  }
  solid(left, end);
}

// A continuous battered cheek to carry the ring. Vary both the joint
// levels and the depth of the impost. Only the outer skin is drawn.
function haunches(a: Acc, f: Frame, x: number, r: number, z: number, h: number) {
  for (const sign of [-1, 1]) {
    const rand = rng(Math.floor(325 * x + 719 * h + 23 * sign));
    const rows = [];
    let y = -0.22;
    while (y < h - 0.3) {
      const rise = Math.min(0.34 + 0.14 * rand(), h - 0.18 - y);
      rows.push({ y, h: rise, width: 0.36 + 0.108 * rand() + 0.26 * Math.max(0, 1 - y) ** 2 });
      y += rise;
    }
    rows.push({ y, h: h + 0.066 - y, width: 0.61 + 0.09 * rand() });
    masonry(a, 'brick', f, x + sign * (r - 0.053), sign, z + 0.027, rows);
  }
}

// A chipped stone spread on the soil. Use an off-axis ridge with a
// tapered end and leave out all buried surfaces.
function spall(a: Acc, f: Frame, u: number, v: number, size: number, red: boolean) {
  const k = u * 86 + v * 12;
  const shape = [
    [1, 0.08],
    [0.63, 0.78],
    [-0.43, 0.89],
    [-1, 0.23],
    [-0.83, -0.53],
    [0.44, -0.84],
  ];
  const top = f.p(u + size * 0.15, 0.035 + size * (0.56 + 0.15 * Math.sin(k)), v);
  const inside = f.p(u, -0.24, v);
  const ring = shape.map(([x, z], i) => {
    const r = size * (1.12 + 0.23 * Math.sin(k + i * 3.1));
    return f.p(u + r * x, -0.027 - 0.046 * Math.cos(1.97 * i + k), v + r * z);
  });
  for (let i = 0; i < ring.length; i++)
    a.tri(red ? 'brick' : 'rubble', ring[i], ring[(i + 1) % ring.length], top, inside);
}

// Houses surviving as suites of rooms, not freestanding arches.
// Two alignments flank the lane out to the Appia. The western pair
// continues the line of the old gallery edge.
const homes: Shell[] = [
  { x: 32.1, z: 11.4, w: 9.2, d: 6.2, h: 3.12, ry: Math.PI - 0.04, roof: 0 },
  { x: -40, z: 6.48, w: 9, d: 6.9, h: 3.95, ry: 0.029, roof: 0.42 },
  { x: -48.5, z: 6.68, w: 8.1, d: 6.86, h: 3.3, ry: 0.017, roof: 0 },
];
function houses(b: Builder, a: Acc) {
  const rand = rng(81247);
  for (const [i, home] of homes.entries()) {
    const { x, z, w, d, h, ry, roof } = home;
    const c = Math.cos(ry),
      s = Math.sin(ry);
    const f = Frame.facade(x, z, c, -s, s, c);
    const brick = i % 3 !== 0;
    fragment(b, a, {
      x: x - (s * d) / 2,
      z: z - (c * d) / 2,
      ry,
      L: w + 0.28,
      h,
      brick,
      open: 0,
      profile: 'gable',
      window: i % 3 !== 1,
    });
    for (const sign of [-1, 1]) {
      if (sign > 0 && i === 2) continue; // party wall
      fragment(b, a, {
        x: x + (sign * c * w) / 2,
        z: z - (sign * s * w) / 2,
        ry: ry - Math.PI / 2,
        L: d + 0.21,
        h,
        brick,
        open: 0,
        profile: 'return',
        end: sign === Math.sign(roof) ? h * 0.88 : 0.68 + rand() * 0.96,
      });
    }
    fragment(b, a, {
      x: x + (s * d) / 2,
      z: z + (c * d) / 2,
      ry,
      L: w + 0.22,
      h: i % 2 ? 1.7 : 3.29,
      brick,
      open: 1.76 + rand() * 0.6,
      profile: 'front',
      lintel: i % 2 === 0,
    });
    if (roof) collapse(a, home);
    for (let j = 0; j < 23; j++) {
      const u = (j % 2 ? 1 : -1) * (w / 2 - 0.6 - rand() ** 2 * 1.6);
      const size = 0.08 + rand() ** 2 * 0.34;
      spall(a, f, u, (rand() - 0.5) * d, size, j % 3 === 0);
    }
  }
}

// Scattered remnants beyond the surviving span. Work in the terrain
// frame so even the last half-buried courses follow the unmodified slope.
function brokenEnds(b:Builder) {
  withStream(9607,()=>{
    const a=new Acc(), rand=rng(9039);
    for(const sign of [-1,1]){
      const end=sign<0?-30:41;
      // Keep the junction with the Appia and the uphill stair open.
      const stations=sign<0?[7,13,19,27,34,40,47]:[15,21,26,34,42,48,53];
      for(const [i,d] of stations.entries()){
        const x=end+sign*d;
        const l=[4.6,3.68,3.22,3.1,2.42,1.47,.89][i];
        const h=[3.44,3.31,2.82,1.81,1.04,.54,.28][i];
        for(const side of [-1,1]){
          if(i>=2 && (i+sign*side)%3===0)continue;
          const z=side*2.14;
          fragment(b,a,{x,z,L:l,h:h*(i<2?1:.72+.27*rand()),ry:0,
            brick:i%2===0,open:0,profile:'return',end:h*.53},.87);
          for(let k=0;k<7;k++)
            spall(a,main,x+(rand()-.5)*(l+2.5),z+side*(rand()-.25),(.09+.2*rand())*(1-.08*i),k%2===0);
        }
        // The last full rib, then only the springings on either side.
        if(i<2){
          const f=Frame.facade(x,0,0,-1,1,0);
          for(const s of [-1,1]){
            box(a,'reticulate',f,s*2.16,1.53,0,.51,1.8,.57,0,true);
            box(a,'brick',f,s*2.15,3.25,0,.61,.113,.655,0,true);
          }
          if(i===0)voussoirs(a,'limestone',f,0,3.3,R,R+.56,-.57,.57,0,Math.PI,.28,'freestanding');
          else for(const [lo,hi] of [[0,.54],[Math.PI-.81,Math.PI]])
            voussoirs(a,'limestone',f,0,3.3,R,R+.49,-.54,.54,lo,hi,.27,'freestanding');
        }
      }
    }
    a.flush(b);
  });
}

export function quadragintaRuins(b: Builder) {
  const previous = b.absY;
  b.absY = PORTICUS_FLOOR;
  try { withStream(128341, () => {
    const a = new Acc();
    // Solid colliders from the same skins the player sees. Leave the
    // walkable terrain in place. No floor lip at either end or at a branch.
    half(a, main, 1, -30, 30, 3.3, R, windows);
    half(a, main, -1, -30, 30, 3.3, R, doors);
    for (const [x, reach] of branches) {
      const f = vaultFrame(x, 0, 0, -1, 1, 0);
      for (const sign of [-1, 1]) half(a, f, sign, 2.55, reach, 2.16, 1.53, []);
      box(a, 'brick', f, reach, 1.95, 0, 0.42, 2.25, depth, 0.034, true);
    }
    // Same axis up to the break at the Appia. Beyond it the road
    // continues on the exposed natural grade.
    for (const side of [-1,1])
      half(a,main,side,29.94,41,3.3,R,side<0?[]:[34,38].map(x=>({x,r:.66,spring:3.3,sill:2.04})));
    bracketLantern(b,32,1.8,-1.68,0);
    a.flush(b,true);
    const rand = rng(1260);
    for (const o of windows)
      voussoirs(a, 'brick', main, o.x, o.spring, o.r - 0.017, o.r + 0.25, depth - 0.17, depth + 0.057, 0, Math.PI, 0.3);
    for (const side of [-1, 1]) {
      const f = vaultFrame(30 * side, 0, 0, -side, side, 0);
      haunches(a, f, 0, R, 0, 3.3);
      voussoirs(a, 'brick', f, 0, 3.3, R - 0.03, R + 0.38, -0.15, 0.12, 0, Math.PI, 0.28);
    }
    for (const { x, r, spring } of doors) {
      haunches(a, main, x, r, -R, spring);
      voussoirs(a, 'brick', main, x, spring, r - 0.07, r + 0.27, -R - 0.18, -R + 0.13, 0, Math.PI, 0.32);
    }
    // Two blind arch bays on each wall of the shorter transverse.
    for (const side of [-1, 1]) {
      const f = vaultFrame(26 + side * 1.53, 0, 0, side, -side, 0);
      for (const u of [-5.3, -10.54]) voussoirs(a, 'brick', f, side * u, 1.16, 1.65, 1.92, -0.2, 0.22, 0, Math.PI, 0.4);
      for (const u of [-2.74, -7.92, -13.1]) box(a, 'brick', f, u * side, 0.52, 0.01, 0.98, 0.73, 0.23, 0.04);
    }
    porticusTerrace(b);
    // Vessels on the reported 30 cm return. Broader floor jars at its foot.
    b.collide(new BoxGeometry(0.36, 1.48, 3.9).translate(9.4, 0.55, -16.2));
    b.collide(new BoxGeometry(2.64, 1.48, 0.36).translate(8.12, 0.55, -18.02));
    b.collide(new BoxGeometry(0.5, 0.68, 0.5).translate(8.94, 0.34, -17.28));
    b.collide(new BoxGeometry(0.4, 0.62, 0.4).translate(7.04, 0.31, -17));
    box(a, 'brick', main, 9.4, 0.55, -16.2, 0.18, 0.75, 1.95, 0.017);
    box(a, 'brick', main, 8.12, 0.55, -18.02, 1.32, 0.75, 0.18, 0.017);
    jar(a, main, 8.22, -17.99, 0.46, 0.135, rand, 1.3);
    jar(a, main, 8.94, -17.28, 0.77, 0.271, rand);
    jar(a, main, 7.04, -17, 0.66, 0.211, rand);
    lucerna(b, 7.54, 1.3, -17.96, -0.22);
    if (b.mode !== 'collide') markReadable('porticusOil', 7.63, 1.35, -17.85, PORTICUS_FLOOR);
    for (const x of [28, 13.1, .25, -11.8, -27.9]) bracketLantern(b, x, 1.79, -1.68, 0);
    bracketLantern(b, 27.59, 1.6, -8.75, -Math.PI / 2);
    bracketLantern(b, 6.41, 1.61, -6, Math.PI / 2);
    a.flush(b);
    // The street-side rooms stand downhill of the raised gallery floor.
    b.absY=null;
    // Small ruined rooms lean directly against the gallery face. The
    // returns meet the piers between the lights. Reuse its outer wall as
    // the back of each room instead of building a second parallel skin.
    for (const [left, right, d, h, threshold] of [
      [-18.08, -11.98, 4.85, 2.58, 1.74],
      [0.25, 6.68, 5.64, 3.34, 2.96],
      [18.59, 24.22, 4.01, 2.31, 1.33],
    ]) {
      const x = (left + right) / 2;
      for (const u of [left, right]) {
        const front = threshold * (u === left ? 0.98 : 0.64);
        fragment(
          b,
          a,
          {
            x: u,
            z: 2.54 + d / 2,
            L: d + 0.49,
            h,
            ry: -Math.PI / 2,
            brick: u === left,
            open: 0,
            profile: 'return',
            end: front,
          },
          0.68,
        );
      }
      fragment(
        b,
        a,
        {
          x,
          z: 2.54 + d,
          L: right - left + 0.36,
          h: threshold,
          ry: 0,
          brick: false,
          open: 1.87,
          profile: 'front',
          lintel: threshold > 2.7,
        },
        0.66,
      );
      for (let j = 0; j < 22; j++) {
        const u = j % 2 ? left + 0.61 + rand() : right - 0.61 - rand();
        spall(a, main, u, 3 + rand() * (d - 0.5), 0.08 + rand() ** 2 * 0.35, j % 3 === 0);
      }
    }
    // Robbed masonry. Low chips form tapered runs at the feet of the
    // walls, including the floor below the windows. No large solid lies
    // in a doorway or across the route.
    for (const [x, z, l, w] of [
      [-22, 3.1, 12, 1.3],
      [1, 3.14, 15, 1.4],
      [22, 3.14, 11, 0.9],
      [26, 1.48, 5, 0.29],
      [12, 1.48, 4, 0.3],
      [-12, -1.46, 8, 0.29],

    ]) {
      if(z<2 && b.absY===null){
        a.flush(b);
        b.absY=PORTICUS_FLOOR;
      }
      for (let j = 0; j < l * 4; j++) {
        const t = rand() - 0.5,
          v = rand() ** 2;
        const size = (0.06 + rand() * 0.23) * (1.25 - v * 0.6) * Math.min(1, Math.sqrt(w));
        spall(a, main, x + t * l, z + Math.sign(z) * v * w, size, j % 3 === 0);
      }
    }
    // The brick belts of the original barrel at the end and at B.
    for (const x of [-29.59, 7.65]) {
      const f = vaultFrame(x, 0, 0, -1, 1, 0);
      voussoirs(a, 'brick', f, 0, 3.3, R - 0.08, R + 0.17, -0.2, 0.2, 0, Math.PI, 0.34);
    }
    a.flush(b);
  }); } finally { b.absY = previous; }
  brokenEnds(b);
  // The detached shops still stand on their own ground.
  withStream(81247, () => {
    const a = new Acc();
    houses(b,a);
    a.flush(b);
  });
}
