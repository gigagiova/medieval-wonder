// The texture is a 4×4 moving window over a fixed lattice. One tile is 44 m.
// Row zero is north in the files, flipped on upload to match the legacy map.
export const TILE = 44,
  PIXELS = 256,
  SIDE = 4,
  RES = PIXELS * SIDE;
export const STEP = TILE / PIXELS;
export const keyFor = (x: number, z: number) => x + '_' + z;
export const slot = (n: number) => ((n % SIDE) + SIDE) % SIDE;
export const SUN = [-0.86, 0.33, 0.36] as const;

// Each channel is a scan of signed differences, low bytes followed by high
// bytes. Store half-float bit patterns so the phone can upload them directly.
export function decodeTile(data: Uint8Array, out = new Uint16Array(PIXELS * PIXELS * 4)) {
  const n = PIXELS * PIXELS;
  if (data.length !== 8 * n) throw new Error('Invalid lighting tile');
  if (out.length !== 4 * n) throw new Error('Invalid lighting destination');
  for (let c = 0; c < 4; c++) {
    const off = c * n * 2;
    let v = 0;
    for (let i = 0; i < n; i++) {
      v = (v + data[off + i] + (data[off + n + i] << 8)) & 65535;
      // PIXELS is a power of two. Flip the row bits only.
      out[(i ^ (n - PIXELS)) * 4 + c] = v;
    }
  }
  return out;
}
