import * as T from 'three';
import { withAtmos } from '../npc/rig';

// Sweep tapered sections along the flow of the hair. The painted groove
// on each section follows its tangent, including on the underside of a curl.
type Point = [number, number, number];
export function locks(
  id: string,
  seed: number,
  amount: number,
  hair: T.Color,
  covered: boolean,
  veil: boolean,
  young: boolean,
) {
  const uv: number[] = [],
    positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    coarse: number[] = [];
  const { sin, cos, PI } = Math;
  let count = 0;
  function lock(a: Point, b: Point, c: Point, d: Point, width: number, depth: number, light: number) {
    const curve = new T.CubicBezierCurve3(...[a, b, c, d].map((q) => new T.Vector3(...q)));
    const first = positions.length / 3;
    const tint = 1.17 * light * (0.99 + 0.37 * sin(++count * 23.143));
    for (let j = 0; j <= 7; j++) {
      const t = j / 7;
      const center = curve.getPoint(t);
      const axis = curve.getTangent(t);
      const across = new T.Vector3(0, 0, 1).cross(axis).normalize();
      const normal = axis.clone().cross(across);
      const radius = (0.05 + 0.95 * Math.max(0, sin(PI * (0.17 + 0.83 * t))) ** 0.68) * (1 - 0.35 * t);
      for (let k = 0; k < 7; k++) {
        const theta = (2 * PI * k) / 7;
        const v = center
          .clone()
          .addScaledVector(across, width * radius * sin(theta))
          .addScaledVector(normal, depth * radius * cos(theta));
        uv.push(k / 7 + count * 0.33, t);
        positions.push(v.x * 0.001, v.y * 0.001, v.z * 0.001);
        const dye = tint * [1.3, 1.07, 0.62, 0.38, 0.31, 0.68, 0.92][k] * (0.65 + 0.66 * sin(PI * t));
        colors.push(hair.r * dye, hair.g * dye, hair.b * dye);
        if (j) {
          const u = first + (j - 1) * 7 + k,
            r = first + (j - 1) * 7 + ((k + 1) % 7);
          indices.push(u, u + 7, r, r, u + 7, r + 7);
        }
      }
    }
    // A smaller set of sections keeps the jawline at street distance.
    for (const j of [0, 3, 5]) {
      const step = j === 0 ? 21 : 14;
      for (const k of [0, 2, 4, 6]) {
        const u = first + 7 * j + k,
          r = first + 7 * j + (k === 6 ? 0 : k + 2);
        coarse.push(u, u + step, r, r, u + step, r + step);
      }
    }
  }
  const z = id === 'nathan' ? 6 : id === 'sophia' ? -6 : 0;
  const length = amount * (0.72 + 0.54 * seed);
  const taper = id === 'nathan' ? 1 : 0.73;
  const whisker = amount > 0.75 || id === 'nathan';
  for (const s of [-1, 1]) {
    const side = s * (seed - 0.48);
    const low = veil ? 24 : covered ? 32 : -14;
    // The temple locks emerge beneath the hood on either side of the brow.
    lock([s * 50, 119, 42], [s * 80, 99, 59], [s * 67, 55, 59], [s * 63, low + side * 22, 43], 9, 7, 1.05);
    if (!covered && !veil && !young) {
      lock([s * 9 + 6, 152, 59], [s * 49, 155, 118], [s * 70, 110, 79], [s * 69, 62, 45], 23, 19, 1.53);
      lock([s * 4 + 6, 133, 77], [s * 27, 104, 113], [s * 48, 134, 94], [s * 68, 67, 61], 13, 10, 1.75);
      lock([s * 54, 114, 37], [s * 101, 86, 18], [s * 66, 4, -16], [s * 91, -31, -23], 19, 22, 1.12);
      lock([s * 61, 95, 21], [s * 92, 66, 29], [s * 70, -9, 11], [s * 82, -33, 8], 13, 14, 1.35);
    }
    if (veil) {
      lock([s * 3 + 5, 148, 71], [s * 32, 132 + side * 10, 107], [s * 66, 104, 83], [s * 69, 57, 51], 17, 14, 1.28);
      lock([s * 4 + 7, 147, 79], [s * 35, 137, 119], [s * 53, 86 + side * 16, 91], [s * 75, 42, 53], 8, 9, 1.84);
      lock([s * 42, 117, 76], [s * 79, 86, 85], [s * 63, 27, 61], [s * 74, 7, 42], 15, 12, 1.24);
    }
    if (length < 0.26) continue;
    // Two broken ridges above the corners of the mouth, clear of its centre.
    if (whisker)
      lock(
        [s * 1, 14, 94 + z],
        [s * 12, 18, 111 + z],
        [s * 38, 2, 100 + z],
        [s * 38, -10 - 12 * length, 86 + z],
        6.4,
        8.4,
        1.4,
      );
    if (whisker)
      lock(
        [s * 3, 10, 94 + z],
        [s * 21, 13, 110 + z],
        [s * 30, 0, 100 + z],
        [s * 33, -22 - 10 * length, 93 + z],
        4.7,
        7,
        1.76,
      );
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const x = s * (4 + t * 54),
        depth = 96 + z - 45 * t * t;
      const y = -19 + (whisker ? 56 : 42) * t * t + 5 * sin(i * 7 + side * 3);
      const delta = (1 - t * 0.61) * (22 + taper * length * (38 + 14 * cos(i * 4 + seed * 19))) + 4 * side;
      lock(
        [x, y, depth - 8],
        [x * 1.17, y - 14, depth + 12],
        [x * 1.02 + s * 5, y - delta * 0.8, depth + 8 + length * 8],
        [x * 0.69 + s * 4 + sin(i * 4 + side) * 7, y - delta, depth + length * 13 - 9 * t],
        10.6,
        10,
        1.18,
      );
      if (i % 2 === 0)
        lock(
          [x, y - 2, depth - 6],
          [x * 1.14 + s * 5, y - 14, depth + 15],
          [x * 1.04 + s * 9, y - delta * 0.74, depth + 15 + length * 8],
          [x * 0.8 + s * 5, y - delta * 1.15, depth + length * 9 - 7 * t],
          5,
          6,
          1.57,
        );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.setIndex(indices.concat(coarse));
  g.setDrawRange(0, indices.length);
  const update = (near: boolean) => g.setDrawRange(near ? 0 : indices.length, near ? indices.length : coarse.length);
  const m = withAtmos(new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }));
  const draw = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'brushed-hair';
  m.onBeforeCompile = (sh, renderer) => {
    draw.call(m, sh, renderer);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLock;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLock=uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLock;').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
        vec2 grain=vec2(vLock.x+.014*sin(vLock.y*9.+vLock.x*7.),vLock.y);
        vec3 hairs=texture2D(uNoise,grain*vec2(4.,.16)).rgb;
        float comb=texture2D(uNoise,grain*vec2(1.64,.25)+.37).g;
        diffuseColor.rgb*=.38+1.34*hairs.b*hairs.b+1.12*comb*comb;
        diffuseColor.rgb+=(vec3(.067,.047,.029)+diffuseColor.rgb*.38)*smoothstep(.56,.9,hairs.g)*smoothstep(.29,.7,comb);
        diffuseColor.rgb*=.45+.7*smoothstep(.02,.53,grain.y);
      `,
    );
  };
  return { mesh: new T.Mesh(g, m), update };
}
