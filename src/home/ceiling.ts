import * as T from 'three';
import { box, type Palette } from './craft';

// The underside of the solar floor. A diffuse timber shader without the
// default dielectric highlight. Texture space follows the long axis of each
// board rather than the orientation of the room.
export function ceiling(shell: T.Group, m: Palette) {
  const { sin, cos, PI } = Math;
  const plank = m.painted((c) => {
    const image = c.createImageData(512, 512);
    for (let j = 0; j < 512; j++)
      for (let i = 0; i < 512; i++) {
        const a = (i * 2 * PI) / 512,
          b = (j * 2 * PI) / 512;
        const knot = Math.hypot((i - 215) * 0.36, j - 278);
        const curl = 2.68 * sin(a + 0.57 * sin(4 * b)) + 0.84 * sin(4 * a + 6 * b) + 1.17 * sin(8 * b + sin(2 * a));
        const grain = b * 57 + curl + 13 * Math.exp(-((knot / 26) ** 2));
        const f = sin(grain) + 0.43 * sin(2 * grain + 0.67) + 0.18 * cos(6 * grain) + 0.32 * cos(3 * a + 156 * b);
        const k =
          1 +
          0.13 * f +
          0.115 * sin(14 * b + 0.46 * sin(a) + 0.19 * sin(3 * a)) +
          0.1 * cos(6 * b + sin(a)) -
          Math.exp(-((knot / 10) ** 2)) * 0.61;
        const idx = (j * 512 + i) * 4;
        image.data.set([145 * k, 105 * k, 72 * k, 255], idx);
      }
    c.putImageData(image, 0, 0);
    for (let i = 0; i < 11; i++) {
      const y = 256 + 238 * cos(i * 2.71),
        x = i * 43;
      c.strokeStyle = '#23150c78';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 42, y - 0.83);
      c.lineTo(x + 62, y - 2.4);
      c.lineTo(x + 104, y - 3.1);
      c.stroke();
    }
  });
  const sawn = new T.MeshPhysicalMaterial({
    map: plank.map,
    bumpMap: plank.map,
    bumpScale: 0.0014,
    metalness: 0,
    roughness: 1,
    specularIntensity: 0,
    clearcoat: 0,
  });
  plank.dispose();
  const joist = sawn.clone();
  joist.color.setHex(0xbca78c);
  const seam = m.material(0x201914);
  // This surface also closes the slightly irregular joints above the planks.
  box(shell, seam, 0, 3.265, 0, 10.5, 0.08, 8.5);
  function cut(
    mat: T.MeshPhysicalMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    seed: number,
  ) {
    const piece = box(shell, mat, x, y, z, w, h, d, 0.006);
    const { uv, position: p, normal } = piece.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const u = w > d ? p.getX(i) : p.getZ(i);
      const v = Math.abs(normal.getY(i)) > 0.54 ? (w > d ? p.getZ(i) : p.getX(i)) : p.getY(i);
      uv.setXY(i, u / (2.53 + 0.24 * sin(seed)) + 0.414 * seed, v / 0.883 + 0.731 * seed);
      p.setY(i, p.getY(i) + 0.003 * sin(4.51 * seed + u) + 0.002 * cos(3.8 * seed + v));
    }
  }
  let edge = -4.16;
  for (let j = 0; edge < 4.1; j++) {
    const width = 0.286 + 0.051 * sin(j * 2.272);
    cut(sawn, 0, 3.199 + 0.006 * cos(j * 1.77), edge + width / 2, 10.25, 0.063, width - 0.009, j);
    edge += width;
  }
  for (let j = -4; j <= 4; j++) cut(joist, j * 1.12, 3.075, 0, 0.163, 0.207, 8.14, j + 43);
  for (const z of [-2.4, 0.02, 2.48]) cut(joist, 0, 2.898, z, 10.16, 0.21, 0.223, z + 64);
}
