// node tools/bake-trajan-order.mjs city.jpg country.jpg
// Control points on the two photographs in public/models/trajan/CREDITS.md.
// Rectify each band separately. In the lower band the V coordinate runs
// from the architrave to the curved lip of the vault, not to a straight line.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const W = 1024,
  H = 256,
  output = 'public/models/trajan/';
const atlas = Buffer.alloc(W * H * 2);
const heights = [];
const mix = (x, y, t) => x + t * (y - x);
function sample(keys, x) {
  for (let i = 2; i < keys.length; i += 2)
    if (x <= keys[i]) return mix(keys[i - 1], keys[i + 1], (x - keys[i - 2]) / (keys[i] - keys[i - 2]));
  return keys.at(-1);
}
for (const [index, src] of process.argv.slice(2, 4).entries()) {
  const country = index === 1;
  const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < W; i++) {
    const u = (2 * i) / (W - 1) - 1;
    const x = country
      ? sample([-1, 68, -0.534, 316, 0, 610, 0.53, 888, 1, 1066], u)
      : sample([-1, 83, -0.55, 327, 0, 644, 0.55, 961, 1, 1211], u);
    const north = u < 0 ? u * 1.04 : u * 0.98;
    const base = country ? 119 + 40 * north + 2 * u * u : 68 + 3 * u * u;
    const unit = country ? 1 - 0.042 * u : 1;
    const a = Math.min(0.976, Math.abs(u) * 2.36);
    const edge = country ? 158 + 154 * (1 - Math.sqrt(1 - a * a)) : 162 + 168 * (1 - Math.sqrt(1 - a * a));
    const steps = [0, -24, 0.11, 0, 0.34, 44, 0.475, 75, 0.73, 142, 1, 149];
    for (let j = 0; j < H; j++) {
      const t = j / (H - 1);
      let dy = sample(steps, t);
      if (Math.abs(u) < 0.425 && t > 0.475) dy = mix(75, edge, (t - 0.475) / 0.525);
      const y = base + dy * unit;
      const sx = country ? x : 4 * x,
        sy = country ? 290 + y : 1940 + y * 4;
      const r = country ? 0 : 1;
      let value = 0;
      for (let l = -r; l <= r; l++)
        for (let k = -r; k <= r; k++) value += data[(Math.round(sy) + l) * info.width + Math.round(sx) + k];
      atlas[(index * H + j) * W + i] = Math.max(
        0,
        Math.min(255, (value / (2 * r + 1) ** 2) * (country ? 1.49 : 0.92) + (country ? 1 : 0)),
      );
    }
  }
  const img = sharp(atlas.subarray(index * W * H, (index + 1) * W * H), { raw: { width: W, height: H, channels: 1 } });
  const low = await img.clone().blur(14).greyscale().raw().toBuffer();
  // Suppress photographic lighting. The compressed low-pass field is an
  // artistic approximation of relief for raking light, not measured depth.
  const h = await img.clone().blur(3).resize(113, 27, { fit: 'fill' }).greyscale().raw().toBuffer();
  heights.push(Array.from(h));
  for (let k = 0; k < W * H; k++) {
    const n = index * W * H + k;
    atlas[n] = Math.min(247, Math.max(67, 165 + 0.65 * (atlas[n] - low[k]) + 0.26 * (low[k] - 138)));
  }
}
await sharp(atlas, { raw: { width: W, height: H * 2, channels: 1 } })
  .webp({ quality: 93 })
  .toFile(output + 'order.webp');
await writeFile(output + 'order.json', JSON.stringify(heights) + '\n');
