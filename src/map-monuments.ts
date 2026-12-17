import { SITES, siteToWorld } from './benevento/sites';
import { angle, backOf, lowerBays, rows } from './benevento/amphitheatrum-plan';

// Survey coordinates, in metres. Travel points are often at an entrance
// and can be a full minimap diameter from the far end of the building.
export function drawMonuments(c: CanvasRenderingContext2D, near: (x: number, z: number, r: number) => boolean = () => true, Path = Path2D) {
  function site(id: string, radius: number, paint: () => void) {
    const s = SITES[id];
    // Cull around the registered landmark. Its drawing origin may be
    // far away, especially when using survey coordinates directly.
    if (!near(s.x, s.z, radius)) return;
    const [x, z] = siteToWorld(s, 0, 0);
    c.save();
    c.translate(x, z);
    c.rotate(-s.rot);
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = '#50331f';
    c.lineWidth = 1.05;
    c.fillStyle = '#bd8157';
    paint();
    c.restore();
  }
  site('amphitheatrum', 54, () => {
    const arc = (d: number, a: number, b: number, reverse = false) => c.ellipse(0, 0, 27 + d, 17 + d, 0, a, b, reverse);
    c.beginPath();
    arc(23, 0, 2 * Math.PI);
    c.strokeStyle = '#e8c78e';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = '#543422';
    c.lineWidth = 0.8;
    for (const [i, count] of rows.entries()) {
      const a = (i - 0.5) * angle,
        b = a + angle;
      if (count) {
        const gate = i % 12 === 0,
          end = backOf(count);
        c.beginPath();
        arc(end, a, b);
        arc(gate ? backOf(7) : 0, b, a, true);
        c.closePath();
        c.fillStyle = '#c89264';
        c.fill();
        c.stroke();
        c.beginPath();
        for (let row = gate ? 9 : 3; row < count; row += 3) {
          const d = backOf(row);
          c.moveTo((27 + d) * Math.cos(a), (17 + d) * Math.sin(a));
          arc(d, a, b);
        }
        c.save();
        c.strokeStyle = '#f8d99d';
        c.lineWidth = 0.6;
        c.stroke();
        c.restore();
      }
      if (lowerBays.has(i)) {
        c.beginPath();
        arc(20.5, a, a + angle * 0.2);
        c.moveTo(47.5 * Math.cos(b - angle * 0.2), 37.5 * Math.sin(b - angle * 0.2));
        arc(20.5, b - angle * 0.2, b);
        c.save();
        c.strokeStyle = '#763820';
        c.lineWidth = 1.55;
        c.stroke();
        c.restore();
      }
    }
  });
  site('quadraginta', 48, () => {
    // The Appia end and both transverse rooms of the Santi Quaranta.
    const gallery = new Path('M-30 0H41 M8 0V-18.6 M26 0V-13.7');
    c.lineCap = 'butt';
    c.lineWidth = 5.46;
    c.stroke(gallery);
    c.strokeStyle = '#e8c489';
    c.lineWidth = 3.25;
    c.stroke(gallery);
  });
  site('theatrum', 46, () => {
    const half = Math.PI / 2;
    c.beginPath();
    c.arc(0, 0, 44, -half, half);
    c.arc(0, 0, 11, half, -half, true);
    c.closePath();
    c.fill();
    c.stroke();
    for (let r = 15; r <= 39; r += 4) {
      c.beginPath();
      c.arc(0, 0, r, -half, half);
      c.stroke();
    }
    c.strokeRect(-13, -32, 5, 64);
  });
  site('iseum', 36, () => {
    // Preserve the missing central bay in the edge of the podium.
    const base = new Path('M-24.8 -23.5H-13.2V-8.92H-17.26V-11.08H-20.74V-8.92H-24.8Z');
    c.fill(base);
    c.stroke(base);
  });
  site('bagni', 49, () => {
    c.save();
    c.translate(-160.5,-290.9);
    c.rotate(.76);
    c.stroke(new Path('M-9.8 -2.6V-5.8H9.4L9.5 5.34H6.65V-5.8 M-6.64 -5.8V5.86H-5.27 M-1.36 5.86H1.36 M5.27 5.86H6.65 M0 -5.9V-1.53 M0 1.53V5.86'));
    c.fillRect(-10.4,-.8,3.8,6.4);
    c.restore();
    c.stroke(new Path('M-175.7 -281.4L-172.4 -287.1L-164 -279.5 M-164 -277.4L-167 -274L-170.2 -275 M-151.4 -284.7L-148.8 -284.8L-148.55 -280.4 M-168 -254L-168.1 -262L-165.7 -265 M-163.1 -268.6L-161 -271.2L-158 -271 M-154.8 -270.9L-151.82 -270.8L-147 -265 L-147.31 -262.48 M-147.69 -259.38L-148 -256.85L-155 -255.6 M-159.1 -254.87L-162.9 -254.36 M-147 -265L-144.08 -263.24L-138 -262.3L-129 -262L-129 -256 M-148 -256.85L-145.16 -257.12 M-142.86 -257.42L-138.3 -256.3L-138 -262.3'));
    c.beginPath();
    c.ellipse(-154,-263,3.48,2.56,.12,0,Math.PI*2);
    c.stroke();
    c.fill(new Path('M-138 -262.3L-129 -262V-256L-138.3 -256.3Z'));
    c.fillStyle='#50331f';
    for(let i=0;i<4;i++) c.fillRect(-159.6-.7*i,-268.6+4.05*i,1.2,1.2);
    for (let row=0; row<3; row++) for (let i=0; i<4-row; i++)
      c.fillRect(-139.66-row*1.22-i*.08,-262.02+i*1.17-row*.08,.68,.68);
  });
  site('casaCampi', 21, () => {
    c.stroke(new Path('M-17.6 -1V-5.45H-8 M-5.76 -5.45H-1.9 M.94 -5.45H3.5V1.25H-15.8 M-3.71 -5.45V-3.75 M-3.71 -.65V1.25 M-9.45 -5.45V-3'));
    c.lineWidth=.68;
    c.stroke(new Path('M-15.8 -3.76l1.5 1.17 M-12.8 -4.19l1.12 .72 M-15.2 -.8l1.5 1.41 M-12.26 -.75l1.35 1.07 M-9.65 -.5l1.7 1.04'));
  });
  site('thermae', 62, () => {
    // Leave a break at the east entrance, opposite the surviving vault.
    c.stroke(new Path('M-18 27V12H-48V36H-18V32 M-36 12V36 M-26 12V36 M-36 24H-18'));
    c.beginPath();
    c.arc(-22, 17.2, 3.5, 0, 2 * Math.PI);
    c.stroke();
    c.fillStyle = '#526e6a';
    c.fillRect(-47, 15, 9, 18);
    c.strokeRect(-47, 15, 9, 18);
  });
}
