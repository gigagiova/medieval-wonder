import * as T from 'three';
import { bead, group, line, loop, surface, tau, type V, type Palette } from './craft';

const { sin, cos, pow } = Math;
export function calydon(g: T.Group, m: Palette) {
  // Growth lines follow the arc all the way to the point. The inner face
  // wears faster, leaving an asymmetric section and a narrow polished lip.
  const ivory = m.painted((c) => {
    const aged = c.createLinearGradient(0, 0, 512, 0);
    for (const [stop, colour] of [
      [0, '#69422e'],
      [0.17, '#b78852'],
      [0.245, '#e6c486'],
      [0.37, '#ffe8b1'],
      [0.77, '#f6deb0'],
      [1, '#b48b58'],
    ] as const)
      aged.addColorStop(stop, colour);
    c.fillStyle = aged;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 320; i++) {
      const v = 256 + 255 * sin(31 * i);
      c.beginPath();
      c.moveTo(0, v);
      c.bezierCurveTo(95, v + 8 * sin(i), 371, v - 4, 512, v + 7);
      c.strokeStyle = i % 3 ? '#6f340e18' : '#fff9cf61';
      c.lineWidth = 0.6 + 0.34 * sin(i);
      c.stroke();
    }
    for (let i = 0; i < 29; i++) {
      const x = i * 6.56;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + 15, 150, x - 8, 380, x + 1, 512);
      c.strokeStyle = '#63311b12';
      c.stroke();
    }
  });
  ivory.roughness = 0.39;
  const garnet = m.material(0x922215, undefined, 0.24, 0.22);
  const niello = m.material(0x33272a, undefined, 0.39, 0.38);
  for (const sign of [-1, 1]) {
    const a = group(g);
    a.scale.x = sign;
    function shape(u: number, v: number, extra = 0): V {
      const t = u * (1.735 + 0.044 * sign) - 0.084;
      const angle = tau * v,
        rad = 0.162 * pow(Math.max(0, 1 - Math.max(0, u) ** 1.56), 1.13) + extra;
      const r = 0.638 + rad * (cos(angle) + 0.076 * cos(2 * angle + 0.85));
      return [
        0.058 + 0.638 * sin(0.084) + r * sin(t),
        0.379 - r * cos(t),
        rad * 0.855 * sin(angle) + 0.041 * sin(2.67 * u + sign * 0.7),
      ];
    }
    surface(a, ivory, 54, 36, shape);
    const ring = (u: number, w: number, h: number) =>
      surface(a, m.gold, 6, 36, (s, v) => shape(u + w * cos(s * tau), v, h + w * sin(s * tau)));
    // Fitted gold collars, dark inlay and two interlacing wires.
    surface(a, m.gold, 8, 36, (s, v) => shape(0.16 * s, v, 0.006));
    surface(a, niello, 6, 36, (s, v) => shape(0.026 + 0.107 * s, v, 0.008));
    for (const u of [0.006, 0.026, 0.137, 0.157]) ring(u, 0.008, 0.009);
    for (const k of [-1, 1]) {
      surface(a, m.gold, 5, 120, (s, v) => {
        const phase = 8 * tau * v + k * 0.35;
        return shape(
          0.081 + 0.035 * k * sin(phase) + 0.006 * cos(tau * s),
          v,
          0.015 + 0.004 * k * cos(phase) + 0.005 * sin(tau * s),
        );
      });
    }
    for (let j = 0; j < 16; j++) {
      const p = shape(0.081, (j + 0.5) / 16, 0.012);
      bead(a, j % 2 ? m.gold : garnet, ...p, 0.009);
    }
    const root = shape(0, 0, -0.162);
    surface(a, m.gold, 7, 36, (u, v) => {
      const edge = shape(0, v, 0.005);
      return [
        root[0] + u * (edge[0] - root[0]) - 0.02 * (1 - u * u),
        root[1] + u * (edge[1] - root[1]),
        root[2] + u * (edge[2] - root[2]),
      ];
    });
    const [x, y, z] = shape(0.085, 0.5, 0.009);
    loop(a, m.gold, x, y + 0.034, z, 0.041, 0.01);
    for (const twist of [-1, 1]) {
      const strand: V[] = [];
      for (let i = 0; i <= 18; i++) {
        const p = i / 18;
        strand.push([
          x * (1 - p) + 0.022 * sin(p * 3.14) + twist * 0.005 * sin(43 * p),
          y + 0.072 + p * (0.446 - y - 0.072),
          z * (1 - p) + twist * 0.005 * cos(p * 43),
        ]);
      }
      line(a, m.hide, 0.008, ...strand);
    }
  }
  line(g, m.iron, 0.021, [0, 0.446, 0.012], [0, 0.446, -0.247]);
  bead(g, m.gold, 0, 0.446, 0, 0.061, 0.061, 0.031);
  bead(g, garnet, 0, 0.446, 0.022, 0.045, 0.045, 0.024);
  for (let i = 0; i < 14; i++)
    bead(g, m.gold, 0.053 * sin((i * tau) / 14), 0.446 + 0.053 * cos((i * tau) / 14), 0.022, 0.006);
}
