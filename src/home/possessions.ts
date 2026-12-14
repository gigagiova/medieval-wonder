import * as T from 'three';
import { calydon } from './ivory';
import { model } from '../story/objects';
import { add, bead, box, group, line, loop, pi, tau, turned, batch, surface, type Palette } from './craft';
import type { Item } from './collection';

// Each little assembly faces +Z. Use one geometry in the room and the close-up.
export function possession(id: Exclude<Item, 'statuette'>, m: Palette) {
  const g = new T.Group(),
    { sin, cos } = Math;
  const { gold, silver, iron, red, blue, bone, wood, oak, hide, black } = m;
  const disk = (r: number, h: number, z: number, mat = gold) => {
    const d = add(g, mat, new T.CylinderGeometry(r, r, h, 52), 0, 0, z);
    d.rotation.x = pi / 2;
  };
  const gem = (x: number, y: number, z: number, r: number) => {
    bead(g, gold, x, y, z, r, r, 0.5 * r);
    bead(g, red, x, y, z + 0.31 * r, r * 0.79, r * 0.79, r * 0.42);
  };
  switch (id) {
    case 'tusks':
      calydon(g, m);
      break;
    case 'sword':
      box(g, hide, 0, -0.175, 0, 0.158, 1.6, 0.073, 0.032);
      for (const k of [-1, 1]) box(g, oak, 0.057 * k, -0.18, 0.037, 0.008, 1.51, 0.008);
      box(g, gold, 0, -0.945, 0, 0.169, 0.096, 0.081, 0.025);
      box(g, iron, 0, 0.61, 0, 0.32, 0.063, 0.12, 0.02);
      box(g, oak, 0, 0.78, 0, 0.094, 0.31, 0.084, 0.024);
      for (let i = 0; i < 9; i++) loop(g, hide, 0, 0.675 + 0.025 * i, 0, 0.057, 0.012).rotation.x = pi / 2;
      bead(g, gold, 0, 0.953, 0, 0.109, 0.061, 0.06);
      for (const y of [0.38, 0.47, 0.58, 0.64, 0.91, -0.88]) box(g, gold, 0, y, 0, 0.183, 0.02, 0.092, 0.009);
      gem(0, 0.61, 0.063, 0.035);
      gem(0, -0.948, 0.045, 0.023);
      break;
    case 'shield': {
      disk(0.96, 0.078, 0, oak);
      loop(g, hide, 0, 0, 0, 0.96, 0.052);
      const face = m.painted((c) => {
        c.fillStyle = '#75291b';
        c.fillRect(0, 0, 512, 512);
        c.translate(256, 256);
        c.strokeStyle = '#dfac5f';
        c.lineWidth = 5;
        c.fillStyle = '#eaca83';
        for (const r of [87, 94, 223, 232]) {
          c.beginPath();
          c.arc(0, 0, r, 0, tau);
          c.stroke();
        }
        for (let i = 0; i < 6; i++) {
          c.rotate(tau / 6);
          c.fill(
            new Path2D(
              'M -63 -118 Q 12 -139 20 -176 Q 30 -201 50 -184 L 69 -179 L 49 -174 Q 38 -171 36 -147 Q 28 -106 -32 -114 L -53 -104 Z',
            ),
          );
          c.fillStyle = '#422620';
          c.beginPath();
          c.arc(38, -181, 4, 0, tau);
          c.fill();
          c.fillStyle = '#eaca83';
          c.stroke(new Path2D('M -39 -141 Q -54 -175 -17 -202 Q 8 -193 -8 -176 Q -20 -186 -11 -189'));
        }
        for (let i = -220; i < 240; i += 48) {
          c.fillStyle = '#17080044';
          c.fillRect(i, -256, 2, 512);
        }
      });
      add(g, face, new T.CircleGeometry(0.955, 60), 0, 0, 0.041);
      bead(g, iron, 0, 0, 0.051, 0.301, 0.301, 0.2);
      loop(g, gold, 0, 0, 0.058, 0.3, 0.026);
      for (let i = 0; i < 24; i++)
        bead(g, gold, 0.918 * sin((i * tau) / 24), 0.918 * cos((i * tau) / 24), 0.053, 0.021);
      break;
    }
    case 'belt':
      box(g, hide, 0, 0, 0, 1.75, 0.27, 0.07, 0.03);
      for (let i = 0; i < 5; i++) {
        const x = -0.46 + i * 0.24;
        box(g, gold, x, 0, 0.04, 0.205, 0.239, 0.045, 0.02);
        box(g, iron, x, 0, 0.067, 0.166, 0.19, 0.02, 0.018);
        loop(g, silver, x, 0, 0.078, 0.068, 0.012);
        gem(x, 0, 0.08, 0.033);
        for (const s of [-1, 1]) bead(g, gold, x + 0.066 * s, 0.085 * s, 0.08, 0.014);
      }
      loop(g, gold, -0.93, 0, 0, 0.17, 0.035).scale.x = 0.68;
      for (let i = 0; i < 4; i++) bead(g, black, 0.615 + i * 0.063, 0, 0.033, 0.018);
      break;
    case 'brooch':
      disk(0.88, 0.142, 0);
      disk(0.81, 0.03, 0.08, iron);
      for (const r of [0.31, 0.73, 0.845]) loop(g, gold, 0, 0, 0.105, r, 0.026);
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        if (i % 3 === 0) gem(0.52 * sin(a), 0.52 * cos(a), 0.13, 0.164);
        else loop(g, gold, 0.522 * sin(a), 0.522 * cos(a), 0.128, 0.105, 0.021);
        for (let j = 0; j < 4; j++)
          bead(g, bone, 0.79 * sin(a + (j * tau) / 48), 0.79 * cos(a + (j * tau) / 48), 0.127, 0.035);
      }
      gem(0, 0, 0.11, 0.267);
      line(g, iron, 0.033, [-0.57, 0, -0.07], [0, 0, -0.19], [0.57, 0, -0.07]);
      break;
    case 'ring':
      loop(g, gold, 0, -0.15, 0, 0.7, 0.119).rotation.y = pi / 2;
      disk(0.44, 0.176, 0.1);
      disk(0.364, 0.012, 0.195, oak);
      bead(g, gold, 0.015, 0.027, 0.192, 0.126, 0.18, 0.029);
      bead(g, gold, -0.093, 0.015, 0.192, 0.078, 0.036, 0.028);
      bead(g, gold, 0, -0.154, 0.19, 0.21, 0.078, 0.035);
      for (let i = 0; i < 24; i++) bead(g, gold, 0.314 * sin((i * pi) / 12), 0.314 * cos((i * pi) / 12), 0.202, 0.022);
      // Suspend the bezel on the band.
      for (const obj of g.children.slice(1)) obj.position.y += 0.47;
      break;
    case 'accounts':
      for (const x of [-0.055, 0.055]) for (const z of [-0.0665, 0.0665]) {
        line(g, bone, 0.058, [x, 0, z - 0.221], [x, 0, z + 0.221]);
        loop(g, hide, x, 0, z + 0.008, 0.059, 0.009);
      }
      break;
    case 'wax':
    case 'book': {
      const wax = id === 'wax';
      for (const sign of [-1, 1]) {
        const x = 0.49 * sign;
        box(g, wax ? oak : hide, x, 0, 0, 0.962, 1.31, 0.108, 0.027);
        const page = m.painted((c) => {
          c.fillStyle = wax ? '#493424' : '#e1c490';
          c.fillRect(0, 0, 512, 512);
          c.font = (wax ? 'italic 48px' : 'bold 45px') + ' Georgia';
          const words = wax
            ? sign < 0
              ? ['GRANVM', 'IIII  IIII', 'IIII  II', 'OLEVM', 'III  I']
              : ['VINVM', 'IIII  III', 'IIII  I', 'SAL   II', 'FABA  III']
            : sign < 0
              ? ['BEATVS', 'VIR QVI', 'NON ABIIT', 'IN CONSILIO', 'IMPIORVM']
              : ['ET IN VIA', 'PECCATORVM', 'NON STETIT', 'ET IN', 'CATHEDRA'];
          for (const [i, text] of words.entries()) {
            c.fillStyle = wax ? '#caab72' : i === 0 ? '#982f1a' : '#412215';
            c.fillText(text, 33, 90 + i * 88, 445);
            c.fillRect(25, 101 + i * 88, 460, 1);
          }
        });
        if (!wax) box(g, bone, x, 0, 0.061, 0.929, 1.27, 0.05);
        add(g, page, new T.PlaneGeometry(0.839, 1.16), x, 0, 0.095);
      }
      for (const y of [-0.4, 0.4]) loop(g, hide, 0, y, 0, 0.116, 0.021).rotation.x = pi / 2;
      if (wax) line(g, silver, 0.017, [0.86, -0.61, 0.117], [0.917, 0.523, 0.117]);
      break;
    }
    case 'jar':
    case 'jug':
    case 'pot': {
      const pot = id === 'pot',
        jug = id === 'jug',
        mat = pot ? black : jug ? m.clay : m.stone;
      const top = pot ? 0.47 : jug ? 0.287 : 0.327;
      turned(g, mat, [
        [0, -0.8],
        [0.37, -0.8],
        [0.42, -0.705],
        [0.58, -0.4],
        [0.65, -0.1],
        [0.637, 0.18],
        [0.554, 0.36],
        [top, 0.52],
        [top, 0.64],
        [top + 0.06, 0.706],
        [top + 0.05, 0.772],
        [top - 0.042, 0.765],
        [top - 0.057, 0.56],
        [0.51, 0.2],
        [0.57, -0.1],
        [0.33, -0.707],
        [0, -0.708],
      ]);
      for (const s of jug ? [1] : [-1, 1])
        line(g, mat, 0.069, [s * top, 0.622, 0], [s * 0.675, 0.646, 0], [s * 0.737, 0.33, 0], [s * 0.58, 0.243, 0]);
      for (const [y, r] of [
        [-0.325, 0.599],
        [-0.232, 0.624],
        [0.237, 0.609],
        [0.29, 0.587],
        [0.61, top],
      ])
        loop(g, pot ? iron : jug ? red : bone, 0, y, 0, r, 0.022).rotation.x = pi / 2;
      if (jug) {
        // Painted wave between the bands follows the swelling belly.
        for (const sign of [-1, 1])
          surface(g, red, 200, 3, (u, v) => {
            const y = 0.127 * sign * sin(u * tau * 8) + 0.023 * (v - 0.5);
            const r = 0.651 - 0.045 * y - 0.35 * y * y;
            return [r * sin(tau * u), y, r * cos(tau * u)];
          });
      }
      break;
    }
    case 'glass': {
      const glass = m.material(0x7cbdac, undefined, 0.22, 0.22);
      glass.transparent = true;
      glass.opacity = 0.72;
      glass.side = T.DoubleSide;
      turned(g, glass, [
        [0, -0.9],
        [0.47, -0.9],
        [0.48, -0.84],
        [0.21, -0.815],
        [0.092, -0.74],
        [0.095, -0.32],
        [0.24, -0.23],
        [0.46, -0.07],
        [0.57, 0.25],
        [0.62, 0.75],
        [0.586, 0.75],
        [0.51, 0.24],
        [0.42, -0.05],
        [0.21, -0.17],
        [0, -0.23],
      ]);
      for (const y of [0.773, 0.69, 0.61]) loop(g, blue, 0, y, 0, 0.62, 0.019).rotation.x = pi / 2;
      bead(g, glass, 0, -0.5, 0, 0.167, 0.104, 0.167);
      break;
    }
    case 'bread':
      const crust = m.painted((c) => {
        c.fillStyle = '#c27a38';
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 1700; i++) {
          c.fillStyle = i % 2 ? '#ffdb977a' : '#6c260663';
          c.beginPath();
          c.ellipse(256 + 255 * sin(i * 49.3), 256 + 255 * cos(i * 2.27), 0.9, 2.2, i, 0, tau);
          c.fill();
        }
      });
      surface(g, crust, 128, 40, (u, v) => {
        const a = tau * u,
          b = pi * (v - 0.5);
        const r = cos(b) * (1 + 0.023 * sin(a * 8) + 0.008 * cos(17 * a));
        return [
          r * sin(a),
          sin(b) < 0 ? Math.max(-0.24, 0.378 * sin(b)) : (0.378 - 0.053 * Math.exp(-((sin(4 * a) * 7) ** 2))) * sin(b),
          r * 0.958 * cos(a),
        ];
      });
      for (const a of [0, pi / 2, pi / 4, -pi / 4]) {
        const b = group(g, 0, 0, 0, a);
        line(b, oak, 0.009, [-0.97, 0.086, 0], [-0.52, 0.281, 0], [0, 0.325, 0], [0.52, 0.281, 0], [0.968, 0.086, 0]);
      }
      break;
    case 'spoon':
      surface(g, silver, 56, 22, (u, v) => {
        const x = cos(u * tau),
          y = sin(u * tau);
        return [-0.565 + 0.419 * v * x, 0.254 * v * y * (1 - 0.207 * x), 0.119 * (v * v - 1)];
      });
      for (const k of [-1, 1])
        line(
          g,
          gold,
          0.011,
          [-0.228, 0, -0.011],
          [-0.145, 0.034 * k, 0],
          [-0.046, 0.035 * k, 0.011],
          [0.013, 0, 0.016],
        );
      line(g, silver, 0.037, [-0.25, 0, 0], [0.891, 0.02, 0.032]);
      bead(g, gold, 0.892, 0.02, 0.032, 0.072);
      break;
    case 'key':
      loop(g, iron, -0.618, 0, 0, 0.321, 0.072);
      line(g, iron, 0.077, [-0.32, 0, 0], [0.943, 0, 0]);
      for (const x of [-0.312, -0.213, 0.561]) loop(g, gold, x, 0, 0, 0.081, 0.021).rotation.y = pi / 2;
      box(g, iron, 0.782, -0.121, 0, 0.323, 0.232, 0.134);
      for (const x of [0.67, 0.893]) box(g, iron, x, -0.29, 0, 0.088, 0.188, 0.13);
      break;
    case 'mortar':
      turned(g, m.stone, [
        [0, -0.6],
        [0.47, -0.6],
        [0.5, -0.48],
        [0.77, 0.17],
        [0.81, 0.32],
        [0.62, 0.32],
        [0.48, -0.2],
        [0.32, -0.35],
        [0, -0.38],
      ]);
      line(g, m.lime, 0.14, [-0.21, -0.115, 0], [0.857, 0.861, 0]);
      bead(g, m.lime, 0.857, 0.861, 0, 0.145);
      break;
    case 'spindle':
      line(g, wood, 0.042, [0, -1, 0], [0, 1, 0]);
      bead(g, m.clay, 0, -0.65, 0, 0.257, 0.141, 0.257);
      for (let i = 0; i < 29; i++)
        loop(g, m.linen, 0, -0.49 + 0.038 * i, 0, 0.063 + 0.133 * sin((pi * i) / 29), 0.027).rotation.x =
          pi / 2 + 0.1 * sin(i);
      line(g, m.linen, 0.011, [0, 0.522, 0], [0.236, 0.22, 0], [0.412, -0.587, 0]);
      break;
    case 'weight':
      loop(g, m.clay, 0, 0, 0, 0.496, 0.289);
      bead(g, oak, 0.069, -0.512, 0.271, 0.138, 0.098, 0.021);
      line(g, hide, 0.047, [0, 0.22, 0.01], [0.028, 0.56, 0.35], [0, 1, 0.057], [0, 0.56, -0.34], [0, 0.22, 0.01]);
      break;
    case 'silk':
      surface(g, m.silk, 64, 38, (u, v) => [
        (u - 0.5) * 1.63,
        v - 0.5 + 0.035 * sin(17 * u) * v,
        0.074 * sin(15 * u + v * 2) + 0.017 * cos(27 * v + 2 * u),
      ]);
      for (let i = 0; i < 42; i++)
        line(
          g,
          gold,
          0.009,
          [-0.809 + i * 0.039, -0.49, 0.074 * sin((15 * i) / 41) + 0.017 * cos((2 * i) / 41)],
          [-0.78 + i * 0.039, -0.611 + 0.03 * sin(i), 0.074 * sin((15 * i) / 41)],
        );
      break;
    case 'beads':
      for (let i = 0; i < 32; i++) {
        const a = (tau * i) / 32;
        bead(
          g,
          [blue, blue, gold, red, bone][i % 5],
          0.731 * sin(a),
          0.83 * cos(a),
          0.04 * sin(4 * a),
          0.08 + 0.016 * cos(a),
        );
      }
      break;
    case 'cross':
      box(g, gold, 0, 0, 0, 0.246, 1.53, 0.109, 0.028);
      box(g, gold, 0, 0.159, 0, 1.235, 0.24, 0.11, 0.026);
      for (const [x, y] of [
        [0, 0.159],
        [0.501, 0.159],
        [-0.501, 0.159],
        [0, 0.633],
        [0, -0.635],
      ])
        gem(x, y, 0.063, 0.103);
      loop(g, gold, 0, 0.846, 0, 0.117, 0.033);
      break;
    case 'bones':
      for (let i = 0; i < 4; i++) {
        const b = group(g, (i % 2) - 0.5, Math.floor(i / 2) - 0.5, 0, i);
        b.rotation.z = sin(i * 2);
        box(b, bone, 0, 0, 0, 0.291, 0.58, 0.229, 0.109);
        for (const k of [-1, 1]) for (const j of [-1, 1]) bead(b, bone, k * 0.099, 0.232 * j, 0, 0.145, 0.169, 0.18);
      }
      break;
    case 'comb':
    case 'coin':
      g.add(model(id));
      return g;
  }
  return batch(g);
}
