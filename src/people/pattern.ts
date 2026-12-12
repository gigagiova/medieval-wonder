import * as T from 'three';
import cuts from './cuts.json';

// The large folds are the settled simulation sampled every second particle.
// The remaining detail lives in one shared normal and occlusion atlas.
type Cut = keyof typeof cuts;
const panels = Object.fromEntries(
  Object.entries(cuts).map(([name, p]) => [
    name,
    {
      ...p,
      offset: new Int8Array(Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0)).buffer),
    },
  ]),
) as Record<string, { start: number; cols: number; rows: number; offset: Int8Array }>;

export const folds =
  typeof document === 'undefined' ? new T.Texture() : new T.TextureLoader().load('./models/people/folds.webp');
folds.flipY = false;
folds.wrapS = T.RepeatWrapping;
folds.anisotropy = 4;
export type Sample = { x: number; y: number; z: number; uv: [number, number, number] };
export function sample(name: Cut, a: number, height: number, rotation: number): Sample {
  const p = panels[name];
  const mirrored = rotation < 0 && name !== 'skirt';
  if (mirrored) a = -a;
  const u = (a + rotation) / (Math.PI * 2);
  const x = (u - Math.floor(u)) * p.cols;
  const y = T.MathUtils.clamp(height, 0, 1) * (p.rows - 1);
  const j = Math.floor(x),
    i = Math.min(p.rows - 2, Math.floor(y));
  const left = 3 * (p.cols * i + j),
    right = 3 * (p.cols * i + ((j + 1) % p.cols));
  const read = (k: number) => {
    const line = (d: number) => T.MathUtils.lerp(p.offset[left + k + d], p.offset[right + k + d], x - j);
    return T.MathUtils.lerp(line(0), line(3 * p.cols), y - i) * 0.0005;
  };
  const dx = read(0),
    dz = read(2),
    s = Math.sin(rotation),
    c = Math.cos(rotation);
  return {
    x: (mirrored ? -1 : 1) * (c * dx - s * dz),
    y: read(1),
    z: s * dx + c * dz,
    uv: [Math.sin(a + rotation), Math.cos(a + rotation), (p.start + 2 * y + 0.5) / 512],
  };
}
