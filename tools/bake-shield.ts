// node --import tsx tools/bake-shield.ts
// A stylised, worn version of the six-fold painted border in home/possessions.
// One linear sample for the shield shader. No fixed light direction.
import sharp from 'sharp';
import { MathUtils } from 'three';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';

const size = 384, pixels = new Uint8ClampedArray(size * size * 4);
const heights = new Float32Array(size * size);
const { smoothstep } = MathUtils;
const noise = new ImprovedNoise();
const ring = (r: number, radius: number, width: number) =>
  1 - smoothstep(Math.abs(r - radius), width - .004, width + .004);

for (let i = 0; i < heights.length; i++) {
  const x = ((i % size + .5) / size - .5) * 2;
  const y = (.5 - (Math.floor(i / size) + .5) / size) * 2;
  const r = Math.hypot(x, y);
  if (r > 1.02) continue;
  const grain = (f: number) => noise.noise(x * f, y * f, f * .37);
  const bloom = grain(3), fold = grain(11), tooth = grain(47), pore = grain(123);
  const stroke = r + .013 * bloom + .006 * fold + .004 * tooth;
  const band = ring(stroke, .29, .012) + ring(stroke, .841, .009) + ring(stroke, .899, .022);

  // Brushed leaves with a fine reserve of bare ground down the spine.
  const t = MathUtils.clamp((stroke - .35) / .435, 0, 1);
  const turn = Math.atan2(y, x) - .52 * t * t + .035 * fold + .012 * tooth;
  const d = Math.acos(Math.cos(6 * turn)) / 6;
  const width = .27 * Math.sin(Math.PI * t) ** .8;
  const leaf = smoothstep(width - d, 0, .018) * smoothstep(d, .012, .03);
  const wear = smoothstep(.56 + .58 * fold + .42 * tooth + .42 * pore, .08, .84);
  pixels[i * 4 + 2] = 255 * (band + .66 * leaf) * (.22 + .78 * wear);

  // Taut hide rolls over the binding and gathers at the centre.
  const edge = smoothstep(r, .91, .984), centre = 1 - smoothstep(r, .215, .286);
  const crease = ring(stroke, .865, .011) + ring(stroke, .26, .008);
  const tone = .69 + .22 * bloom + .13 * fold + .085 * tooth + .075 * pore;
  pixels[i * 4 + 3] = 255 * tone * (1 - .56 * edge - .62 * centre - .23 * crease);
  heights[i] = 1.9 * bloom + .68 * fold + .15 * tooth + .073 * pore
    + .31 * band - .28 * crease - 1.6 * edge - 1.2 * centre;
}
// RG are tangent-space slopes, B is ochre coverage, A is the hide tone.
for (let i = size; i < heights.length - size; i++) {
  pixels[i * 4] = 128 + 64 * (heights[i - 1] - heights[i + 1]);
  pixels[i * 4 + 1] = 128 + 64 * (heights[i + size] - heights[i - size]);
}
await sharp(Buffer.from(pixels), { raw: { width: size, height: size, channels: 4 } })
  .webp({ lossless: true }).toFile('public/textures/shield.webp');
