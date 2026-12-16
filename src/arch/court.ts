import * as T from 'three';
import { type Builder, rng } from '../builder';
import { shared, type MatName } from '../materials';
import { atmosGLSL, noiseGLSL } from '../shaders';
import { field } from '../displace';
import { markReadable } from '../benevento/readables';
import { COURT_INLAY } from '../benevento/sites';
import { Acc, Frame, box, withStream } from './kit';
import { stroke } from './workshop';

// Conjectural furnishings of the old curtis. The ivory-faced timber chair
// takes its curved outline from the 6th-century cathedra at Ravenna. The
// paired birds, vine scroll and pearl borders are late antique motifs.
// The ducal hall itself has left us no furniture to copy.
const f = Frame.facade(45.5, -32.91, 0, 1, -1, 0);
const p = (u: number, h: number, w: number) => f.p(u, h, w);
const tau = Math.PI * 2;

// Draw once into a single small sampler. No font, image or SVG fetches.
// Mirror the weaving draft, then abrade the whole width independently.
function weave() {
  if (typeof document === 'undefined') return new T.Texture();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const c = canvas.getContext('2d')!;
  const madder = '#8a2023',
    gold = '#d59741',
    ochre = '#a95229',
    flax = '#f1d798',
    ink = '#231931',
    woad = '#1e4350',
    teal = '#477972';
  const band = (x: number, y: number, w: number, h: number, dye: string) => {
    c.fillStyle = dye;
    c.fillRect(x, y, w, h);
  };
  const path = (d: string, dye: string, line = 0) => {
    const a = new Path2D(d);
    if (line) {
      c.strokeStyle = dye;
      c.lineWidth = line;
      c.stroke(a);
    } else {
      c.fillStyle = dye;
      c.fill(a);
    }
  };
  const oval = (x: number, y: number, r: number, dye: string, ry = r, angle = 0) => {
    c.beginPath();
    c.ellipse(x, y, r, ry, angle, 0, tau);
    c.fillStyle = dye;
    c.fill();
  };
  const flower = (x: number, y: number, r: number) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      oval(x + r * 0.67 * Math.cos(a), y + r * 0.67 * Math.sin(a), r * 0.36, flax, r * 0.14, a);
    }
    oval(x, y, r * 0.27, gold);
  };
  band(0, 0, 768, 768, madder);
  for (let k = 0; k < 4; k++) {
    c.save();
    c.translate(384, 384);
    c.rotate((k * tau) / 4);
    c.translate(-384, -384);
    for (const [i, j, dye] of [
      [0, 72, ink],
      [3, 62, gold],
      [7, 54, woad],
      [14, 40, ochre],
      [17, 34, ink],
      [70, 4, gold],
    ] as const)
      band(i, i, 768 - 2 * i, j, dye);
    for (let j = 0; j < 16; j++) {
      const x = 84 + j * 40;
      path('M' + x + ' 16l20 18-20 18-20-18Z', gold);
      path('M' + x + ' 22l12 12-12 12-12-12Z', madder);
      oval(x, 34, 4, flax);
      oval(x + 20, 34, 4, flax);
    }
    c.restore();
  }
  for (const [r, dye] of [
    [236, gold],
    [231, ink],
    [207, gold],
    [203, madder],
    [195, ink],
  ] as const)
    oval(384, 326, r, dye);
  for (let j = 0; j < 64; j++) {
    const a = (j * tau) / 64;
    oval(384 + 219 * Math.cos(a), 326 + 219 * Math.sin(a), 7, j % 2 === 0 ? flax : gold);
  }
  for (const s of [-1, 1]) {
    c.save();
    c.translate(384, 326);
    c.scale(s, 1);
    // Winged pair at a footed vessel. Eye spots of the long train.
    for (let j = 0; j < 3; j++) {
      const x = 90 - 11 * j,
        y = 110 + 16 * j;
      const d = 'M134 0 Q201 57 ' + x + ' ' + y;
      path(d, gold, 17);
      path(d, teal, 12);
      oval(x, y, 12, gold, 23, 0.73);
      oval(x, y, 8, woad, 16, 0.73);
      oval(x - 3, y + 5, 5, flax, 7, 0.73);
    }
    path('M75 28L57 87L38 94H68M97 28L89 91L71 99H99', gold, 5);
    path('M31 -44Q55 -81 72 -47C100 -8 138 -51 154 26C91 69 64 42 58 -2Q56 -41 31 -44', gold);
    path('M48 -42Q63 -65 72 -38C96 5 126 -41 144 23C90 56 70 39 66 -7Q62 -40 48 -42', teal);
    path('M83 4Q116 -18 135 23Q104 49 83 4', flax);
    for (let i = 0; i < 4; i++) path('M' + (94 + 8 * i) + ' 4l9 18', ochre, 4);
    path('M49 -45L17 -33L37 -55', flax);
    for (let i = 0; i < 3; i++) {
      path('M48 -53L' + (39 + i * 17) + ' ' + (-84 + i * 3), gold, 3);
      oval(39 + i * 17, -84 + i * 3, 6, flax);
    }
    oval(50, -53, 15, flax);
    oval(46, -53, 7, ink);
    oval(45, -56, 2, flax);
    path('M0 -9H44Q41 19 9 27V65L31 76V82H0', gold);
    path('M0 0H33Q28 14 0 18', madder);
    path('M0 -39Q4 -96 35 -110Q32 -62 0 -39', teal);
    path('M0 -46Q-3 -86 4 -127Q18 -94 0 -46', flax);
    path('M3 -42Q9 -70 26 -90', flax, 3);
    flower(113, -84, 25);
    flower(42, -136, 15);
    for (let j = 0; j < 2; j++) {
      c.save();
      c.translate(0, 208 * j);
      path('M288 10C264 -49 326 -177 247 -206C194 -229 183 -167 207 -156C231 -145 239 -179 218 -174', gold, 8);
      path('M281 -63Q224 -96 242 -133Q276 -129 281 -63', flax);
      path('M287 -21Q236 -23 240 -66Q270 -61 287 -21', teal);
      flower(245, -183, 13);
      c.restore();
    }
    flower(246, -208, 23);
    c.restore();
  }
  for (let k = -4; k <= 4; k++) flower(384 + k * 59, 621, 20);
  const r = rng(227);
  for (let i = 0; i < 768; i++) {
    c.globalAlpha = r() * 0.15;
    band(0, i, 768, 1, ink);
    band(i, 0, 1, 768, flax);
  }
  for (let i = 0; i < 4900; i++) {
    c.globalAlpha = 0.035 + r() * 0.23;
    band(r() * 768, r() * 768, 1 + r() * 5, 0.6 + r() * 2, i % 2 ? flax : ink);
  }
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let sampler: T.MeshStandardMaterial | undefined;
function curtain(scene: T.Scene, a: Acc) {
  if (!sampler) {
    sampler = new T.MeshStandardMaterial({ map: weave(), roughness: 0.97, side: T.DoubleSide });
    sampler.customProgramCacheKey = () => 'court-weave';
    sampler.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${noiseGLSL}\n${atmosGLSL}`)
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= .55 + .45*fbm(vWPos*4.);')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = applyAtmos(gl_FragColor.rgb, vWPos);');
    };
  }
  // A wide central panel suspended from sewn loops. The two deep outside
  // pleats gather towards the foot and hang low where the top is unsupported.
  const shape = (x: number, t: number) => {
    const edge = Math.pow(Math.abs(x), 3);
    const phase = (x * 9 + Math.sin(3 * x + t * 4) * 0.25) * Math.PI;
    const sag = 0.094 * (1 - x * x) + 0.026 * Math.sin(10 * Math.PI * x) ** 2;
    return p(
      x * (1.864 - 0.12 * t) + 0.03 * Math.sin(t * 6),
      4.56 - 3.62 * t - sag + 0.061 * t * Math.sin(6 * x),
      -0.445 + (0.025 + 0.075 * edge) * Math.sin(phase) + 0.022 * Math.cos(phase * 2) + t * 0.078,
    );
  };
  const g = new T.PlaneGeometry(1, 1, 72, 14),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const v = shape(uv.getX(i) * 2 - 1, 1 - uv.getY(i));
    g.attributes.position.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  scene.add(new T.Mesh(g, sampler));
  stroke(a, 'wood', [p(-2.02, 4.64, -0.446), p(0, 4.56, -0.446), p(2.02, 4.64, -0.446)], 0.047, 0.049, 9);
  for (const s of [-1, 1]) {
    stroke(a, 'gilt', [p(1.97 * s, 4.64, -0.446), p(2.08 * s, 4.64, -0.446)], 0.08, 0.045, 8);
    stroke(a, 'bronze', [p(1.78 * s, 4.45, -0.96), p(1.78 * s, 4.56, -0.394)], 0.046);
  }
  for (let i = -10; i <= 10; i++) {
    const v = shape(i / 10, 0);
    stroke(a, 'gilt', [p(v.z - f.o.z, 4.633 + Math.abs(i) * 0.007, -0.44), v], 0.026, 0.022);
  }
  for (let i = -21; i <= 21; i++) {
    const v = shape(i / 21, 1);
    stroke(
      a,
      i % 2 ? 'gilt' : 'cloth',
      [v, v.clone().add(new T.Vector3(0.013, -0.11 - 0.04 * Math.cos(i * 0.61), 0.012))],
      0.019,
      0.031,
    );
  }
}

// Turned post or vessel with a single continuous outline. Each profile
// point names the finish of the band coming into it.
function turn(a: Acc, u: number, w: number, profile: [number, number, MatName?][], n = 10) {
  const ring = (y: number, r: number) =>
    Array.from({ length: n }, (_, i) => p(u + r * Math.cos((i * tau) / n), y, w + r * Math.sin((i * tau) / n)));
  let prev = ring(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) {
    const [y, r, m = 'wood'] = profile[i],
      next = ring(y, r);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      a.quad(m, prev[k], next[k], next[j], prev[j]);
    }
    prev = next;
  }
}

function chair(a: Acc) {
  const wood: MatName = 'wood',
    inlay: MatName = 'bone';
  box(a, wood, f, 0, 0.687, 0.098, 0.445, 0.07, 0.384, 0.006);
  box(a, 'gilt', f, 0, 0.686, 0.483, 0.435, 0.035, 0.005);
  // A continuous bowed back with a rounded, ivory-edged crest.
  const edge = (u: number) => 1.51 + 0.49 * Math.sqrt(Math.max(0, 1 - (u / 0.461) ** 2));
  const bow = (u: number) => -0.257 + 0.65 * u * u;
  const crest = [];
  const inlayLine = [];
  for (let j = 0; j <= 16; j++) {
    const u = 0.46 * Math.sin((j / 16 - 0.5) * Math.PI);
    const v = 0.46 * Math.sin(((j + 1) / 16 - 0.5) * Math.PI);
    crest.push(p(u, edge(u), bow(u)));
    inlayLine.push(p(u, edge(u) - 0.08, bow(u) + 0.048));
    if (j === 16) break;
    const q = (x: number, y: number, d: number) => p(x, y, bow(x) + d);
    const back = (y: number, h: boolean) => [
      q(u, h ? edge(u) : y, -0.038),
      q(v, h ? edge(v) : y, -0.038),
      q(v, h ? edge(v) : y, 0.04),
      q(u, h ? edge(u) : y, 0.04),
    ];
    a.hexa(wood, [...back(0.69, false), ...back(0, true)]);
    if (j % 2 === 0) stroke(a, 'gilt', [q(u, 0.79, 0.04), q(u, 1.35, 0.04)], 0.012);
  }
  stroke(a, 'gilt', crest, 0.047, 0.046, 8);
  stroke(a, inlay, inlayLine, 0.021, 0.021, 6);
  for (const s of [-1, 1]) {
    const x = 0.428 * s;
    for (const w of [-0.135, 0.403]) {
      turn(a, x, w, [
        [0.222, 0.068],
        [0.29, 0.079, 'gilt'],
        [0.335, 0.069, 'gilt'],
        [0.401, 0.045],
        [0.49, 0.059, inlay],
        [0.587, 0.041, inlay],
        [0.621, 0.07, 'gilt'],
        [0.758, 0.063],
        [0.807, 0.046, 'gilt'],
        [0.909, 0.041, inlay],
        [0.982, 0.065],
        [1.03, 0.065, 'gilt'],
      ]);
    }
    stroke(
      a,
      wood,
      [p(x, 0.995, -0.17), p(x, 1.029, 0.078), p(x, 1.056, 0.367), p(x, 1.043, 0.479)],
      0.05,
      0.066,
      8,
      'gilt',
    );
    stroke(a, 'gilt', [p(x, 1.01, -0.137), p(x, 1.526, -0.137)], 0.044, 0.043, 7);
    turn(a, x, -0.137, [
      [1.49, 0.048],
      [1.556, 0.065, inlay],
      [1.595, 0.061, inlay],
      [1.661, 0, 'gilt'],
    ]);
    // Spiralling volutes flanking the cross.
    const line = [];
    for (let j = 0; j <= 15; j++) {
      const t = j / 15,
        theta = -1.45 + t * 7.16,
        r = 0.126 - 0.106 * t,
        x = s * (0.21 + r * Math.cos(theta));
      line.push(p(x, 1.56 + r * Math.sin(theta), bow(x) + 0.064));
    }
    stroke(a, 'gilt', line, 0.021, 0.012);
  }
  box(a, inlay, f, 0, 1.57, -0.175, 0.031, 0.198, 0.02);
  box(a, inlay, f, 0, 1.613, -0.169, 0.144, 0.029, 0.02);
  for (let i = -4; i <= 4; i++) stroke(a, inlay, [p(i * 0.089, 0.682, 0.486), p(i * 0.089, 0.682, 0.501)], 0.021, 0.02);
  // A soft piped cushion, puffed in the centre and pinched by the seam.
  const piping = [];
  for (let j = 0; j <= 24; j++) {
    const pt = (i: number, s: number, h: number) => {
      const t = (i * tau) / 24,
        k = (x: number) => Math.sign(x) * Math.abs(x) ** 0.44;
      return p(0.395 * s * k(Math.cos(t)), h + 0.007 * Math.sin(t * 5), 0.13 + 0.334 * s * k(Math.sin(t)));
    };
    piping.push(pt(j, 1, 0.782));
    if (j === 24) break;
    for (const [r, y, q, h] of [
      [0.97, 0.738, 1, 0.782],
      [1, 0.782, 0.89, 0.824],
      [0.89, 0.824, 0.44, 0.861],
      [0.44, 0.861, 0, 0.87],
    ])
      a.quad('cloth', pt(j, r, y), pt(j, q, h), pt(j + 1, q, h), pt(j + 1, r, y), p(0, 0.747, 0.13));
  }
  stroke(a, 'gilt', piping, 0.009, 0.009, 4);
}

// Invert the displacement used for fire sources, so the wicks meet the
// rigid metalwork exactly even when a terrace is shifted.
function wick(b: Builder, tip: T.Vector3, lit: boolean) {
  const q = tip.clone(),
    d = new T.Vector3();
  for (let i = 0; i < 4; i++) {
    field(q.x, q.y, q.z, 'stone', d);
    q.copy(tip).sub(d);
  }
  if (lit) b.lamp('candle', q);
  else b.flame('candle', q);
}

function wax(b: Builder, a: Acc, u: number, w: number, y: number, h: number, lit: boolean) {
  turn(
    a,
    u,
    w,
    [
      [y, 0.053],
      [y + 0.022, 0.064, 'gilt'],
      [y + 0.042, 0.07, 'gilt'],
      [y + 0.032, 0.033, 'bronze'],
      [y + h - 0.007, 0.028, 'bone'],
      [y + h, 0.024, 'bone'],
      [y + h - 0.008, 0.003, 'bone'],
      [y + h + 0.011, 0, 'iron'],
    ],
    8,
  );
  wick(b, p(u, y + h + 0.008, w), lit);
}

function stands(b: Builder, a: Acc) {
  for (const s of [-1, 1]) {
    const x = s * 1.074,
      d = 0.53;
    turn(
      a,
      x,
      d,
      [
        [0.224, 0.179],
        [0.261, 0.171, 'bronze'],
        [0.308, 0.114, 'gilt'],
        [0.39, 0.08, 'bronze'],
        [0.43, 0.088, 'gilt'],
        [0.58, 0.036, 'bronze'],
        [1.14, 0.027, 'gilt'],
        [1.24, 0.071, 'bronze'],
        [1.295, 0.059, 'gilt'],
        [1.322, 0.148, 'bronze'],
        [1.376, 0.218, 'gilt'],
        [1.379, 0.196, 'gilt'],
        [1.352, 0.135, 'bronze'],
        [1.352, 0, 'bronze'],
      ],
      12,
    );
    for (const i of [-1, 0, 1])
      wax(b, a, x + i * 0.122, d + 0.034 * i, 1.35, i === 0 ? 0.389 : 0.24 + i * s * 0.043, i === 0);
  }
}

// A small writing table with an open wax diptych, a stylus and two rolls.
function scribe(b: Builder, a: Acc) {
  const u = 2.02,
    d = 0.665;
  for (const s of [-1, 1]) {
    for (const side of [-1, 1])
      stroke(
        a,
        'wood',
        [
          p(u + 0.42 * s, 0.214, d + 0.266 * side),
          p(u + 0.392 * s, 0.361, d + 0.248 * side),
          p(u + 0.368 * s, 0.653, d + 0.229 * side),
          p(u + 0.37 * s, 0.97, d + 0.237 * side),
        ],
        0.056,
        0.046,
        7,
      );
    stroke(a, 'wood', [p(u + 0.4 * s, 0.4, d - 0.24), p(u + 0.4 * s, 0.4, d + 0.24)], 0.044);
  }
  // The adzed boards have an undulating live edge, with the middle planed
  // level where the tablets sit. Cut the corners back into shallow facets.
  for (let i = -1; i <= 1; i++) {
    const z = d + i * 0.222;
    const inside = p(u, 0.994, z);
    const rim = [
      [-0.53, -0.111],
      [0.46, -0.11],
      [0.54, -0.1],
      [0.571, -0.069],
      [0.575, 0.065],
      [0.553, 0.097],
      [0.49, 0.11],
      [0.236, 0.11],
      [0.07, 0.104],
      [-0.11, 0.118],
      [-0.43, 0.109],
      [-0.534, 0.092],
      [-0.572, 0.051],
      [-0.57, -0.077],
    ];
    let last: T.Vector3[] = [];
    for (const [y, k] of [
      [0.945, 0.94],
      [0.963, 1],
      [1.027, 1],
      [1.044, 0.96],
    ]) {
      const ring = rim.map(([x, w], j) => p(u + x * k + 0.011 * Math.sin(i * 4.2 + j), y, z + w * k));
      ring.forEach((v, j) => {
        const n = (j + 1) % ring.length;
        if (last.length) a.quad('wood', last[j], last[n], ring[n], v, inside);
        if (!last.length || y === 1.044) a.tri('wood', v, ring[n], p(u, y, z), inside);
      });
      last = ring;
    }
  }
  stroke(
    a,
    'wood',
    [
      p(u - 0.481, 0.87, d + 0.22),
      p(u - 0.307, 0.912, d + 0.213),
      p(u, 0.93, d + 0.23),
      p(u + 0.287, 0.91, d + 0.215),
      p(u + 0.47, 0.887, d + 0.231),
    ],
    0.065,
    0.074,
    7,
  );
  // Both tied rolls carry the same account. Aim at the gap between their bands.
  const rolls = p(u + 0.089, 1.086, d - 0.115);
  // Keep conversation available when looking toward the duke beside the desk.
  markReadable('curtisRolls', rolls.x, rolls.y, rolls.z, null, 0.9);
  for (const s of [-1, 1]) {
    box(a, 'bone', f, u + s * 0.093, 1.06, d + 0.105, 0.087, 0.014, 0.134, 0.001);
    box(a, 'iron', f, u + s * 0.093, 1.074, d + 0.105, 0.072, 0.002, 0.12);
    for (let i = 0; i < (s === 1 ? 4 : 7); i++) {
      const z = d + 0.03 + i * 0.024;
      stroke(
        a,
        'wood',
        [p(u + s * 0.093 - 0.055, 1.077, z), p(u + s * 0.093 + 0.03 + 0.022 * Math.sin(i * 13), 1.077, z)],
        0.002,
      );
    }
    const z = d - 0.142 + 0.043 * s;
    stroke(a, 'bone', [p(u - 0.17, 1.086, z), p(u + 0.233, 1.086, z + 0.046)], 0.042, 0.038, 9);
    stroke(a, 'bronze', [p(u + 0.077, 1.086, z + 0.026), p(u + 0.101, 1.086, z + 0.029)], 0.044, 0.044, 8);
  }
  stroke(a, 'gilt', [p(u - 0.154, 1.091, d + 0.221), p(u + 0.155, 1.091, d + 0.035)], 0.008, 0.003);
  wax(b, a, u - 0.42, d - 0.157, 1.042, 0.33, true);
  wax(b, a, u - 0.366, d + 0.017, 1.042, 0.211, false);
  turn(a, u + 0.415, d + 0.13, [
    [1.042, 0.047],
    [1.058, 0.074, 'gilt'],
    [1.147, 0.061, 'bronze'],
    [1.163, 0.069, 'gilt'],
    [1.16, 0.044, 'gilt'],
    [1.15, 0, 'iron'],
  ]);
}

function floor(a: Acc) {
  // A surviving panel of opus sectile before the low stone step.
  box(a, 'slab', f, 0.36, -0.088, 1.89, 2.43, 0.135, 0.95, 0, true);
  const o = p(0.53, COURT_INLAY, 1.89);
  for (let i = 0; i < 24; i++) {
    const q = (j: number, r: number) =>
      o.clone().add(new T.Vector3(Math.sin((j * tau) / 24) * r, 0, Math.cos((j * tau) / 24) * r));
    const below = o.clone().add(new T.Vector3(0, -0.3, 0));
    a.tri('marble', o, q(i, 0.29), q(i + 1, 0.29), below);
    a.tri('clay', q(i, 0.29), q(i + 1, 0.29), q(i + 0.5, 0.75), below);
    a.tri('marble', q(i, 0.29), q(i - 0.5, 0.75), q(i + 0.5, 0.75), below);
    a.quad(i % 2 ? 'limestone' : 'marble', q(i - 0.5, 0.75), q(i + 0.5, 0.75), q(i + 0.5, 0.849), q(i - 0.5, 0.849), below);
  }
  // The projecting marble lip has worn in front of the seat. The bed and
  // coping run as a single skin, with recessed joints at unequal intervals.
  let last: T.Vector3[] = [];
  const joins = [-2.07, -1.11, -0.31, 0.88, 1.95, 2.79];
  for (let k = 0; k < joins.length - 1; k++) {
    const lo = joins[k],
      hi = joins[k + 1];
    for (const t of [0, 0.034, 0.18, 0.42, 0.65, 0.91, 0.972]) {
      const u = lo + (hi - lo) * t;
      const joint = t === 0 ? 0.021 : 0;
      const w = 1.016 + 0.028 * Math.sin(u * 4) + 0.011 * Math.cos(u * 22) - 0.056 * Math.exp(-4 * u * u) - joint;
      const crest = 0.23 - 0.013 * Math.cos(u * 4) + 0.006 * Math.sin(24 * u) - joint * 0.51;
      const row = [
        p(u, -0.092, -0.731),
        p(u, -0.092, w - 0.033),
        p(u, 0.152, w - 0.044),
        p(u, 0.176, w - 0.008),
        p(u, crest - 0.025, w + 0.004),
        p(u, crest, w - 0.038),
        p(u, 0.238, 0.805),
        p(u, 0.238, -0.738),
      ];
      if (last.length) {
        const inside = p(u, 0.057, 0.347);
        for (let j = 0; j < row.length; j++) {
          const n = (j + 1) % row.length;
          a.quad(j >= 2 && j < 7 ? 'marble' : 'limestone', last[j], last[n], row[n], row[j], inside);
        }
      }
      if (!last.length || (k === joins.length - 2 && t === 0.972)) {
        const inside = p(u + (last.length ? -0.13 : 0.13), 0.063, 0.18);
        for (let j = 1; j < row.length - 1; j++) a.tri('limestone', row[0], row[j], row[j + 1], inside);
      }
      last = row;
    }
  }
}

export function ducalCourt(b: Builder, scene: T.Scene) {
  const collider = (u: number, y: number, w: number, width: number, h: number, depth: number) => {
    const q = p(u, y, w);
    b.collide(new T.BoxGeometry(depth, h, width).translate(q.x, q.y, q.z));
  };
  collider(0.36, 0.042, 0.143, 4.87, 0.378, 1.73);
  collider(0.36, -0.052, 1.89, 4.86, 0.206, 1.9);
  collider(0, 0.93, 0.111, 0.91, 1.42, 0.762);
  collider(2.02, 0.628, 0.665, 1.14, 0.832, 0.669);
  for (const s of [-1, 1]) collider(s * 1.074, 0.821, 0.53, 0.309, 1.197, 0.309);
  if (b.mode === 'collide') return;
  withStream(867321, () => {
    const a = new Acc();
    floor(a);
    curtain(scene, a);
    chair(a);
    stands(b, a);
    scribe(b, a);
    a.flush(b, false, true);
  });
}
