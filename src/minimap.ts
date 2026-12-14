import { illustrate, landmark } from './map-landmarks';
import type { getMapData } from './world';
import { PONS } from './benevento/pons';

type Point = { x: number; z: number };
type Plan = ReturnType<typeof getMapData>;

// Keep one local patch of the survey. Turning only rotates this small bitmap.
// The full parchment, including its labels and hit targets, stays lazy.
export function minimap(canvas: HTMLCanvasElement, plan: Plan) {
  const ink = document.createElement('canvas');
  ink.width = ink.height = 320;
  const paper = ink.getContext('2d')!;
  const c = canvas.getContext('2d')!;
  canvas.width = canvas.height = 224;
  let cx = Infinity, cz = Infinity;
  function redraw(x: number, z: number) {
    cx = x;
    cz = z;
    paper.setTransform(2, 0, 0, 2, 160 - x * 2, 160 - z * 2);
    paper.fillStyle = '#948055';
    paper.fillRect(x - 80, z - 80, 160, 160);
    paper.lineJoin = paper.lineCap = 'round';
    function line(points: number[][], width: number, color: string, closed = false) {
      paper.beginPath();
      for (const [u, v] of points) paper.lineTo(u, v);
      if (closed) paper.closePath();
      paper.strokeStyle = color;
      paper.lineWidth = width;
      paper.stroke();
    }
    for (const r of plan.rivers) line(r.pts, r.w, '#415d60');
    for (const r of plan.roads) line(r.pts, r.w, '#ddbf89');
    for (const path of plan.westPaths) line(path, 2, '#ceb37f');
    for (const s of plan.streets) {
      paper.beginPath();
      for (const p of s.pts) paper.lineTo(p.x, p.y);
      paper.lineWidth = s.w;
      paper.strokeStyle = s.main ? '#efd49d' : '#d7b77e';
      paper.stroke();
    }
    line([PONS.ne, PONS.sw], 6, '#efd49d');
    paper.fillStyle = '#62452e';
    for (const house of plan.houses) {
      const [u, v] = house[0];
      if (Math.abs(u - x) > 115 || Math.abs(v - z) > 115) continue;
      line(house, .65, '#392719', true);
      paper.fill();
    }
    line(plan.wall, 4, '#3c3025', true);
    for (const g of plan.gates) {
      paper.fillStyle = '#e6c38b';
      paper.beginPath();
      paper.arc(g.at[0], g.at[1], 3.5, 0, Math.PI * 2);
      paper.fill();
    }
  }
  let px = Infinity, pz = Infinity, angle = Infinity;
  let gx: number | undefined, gz: number | undefined, site: string | undefined;
  return (pos: Point, heading: number, goal?: Point & {name:string}) => {
    const { x, z } = pos;
    if (Math.hypot(x - px, z - pz) < .12 && Math.abs(heading - angle) < .005 &&
        gx === goal?.x && gz === goal?.z && site === goal?.name) return;
    px = x; pz = z; angle = heading;
    gx = goal?.x; gz = goal?.z; site = goal?.name;
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > 24) redraw(x, z);
    c.setTransform(2, 0, 0, 2, 112, 112);
    c.save();
    c.rotate(-heading);
    const scale = 1.8; // About 31 m to the rim. Keep short approaches legible.
    c.scale(scale, scale);
    c.drawImage(ink, (cx - x) - 80, (cz - z) - 80, 160, 160);
    c.restore();
    c.lineJoin = 'round';
    c.lineWidth = 1.8;
    c.strokeStyle = '#211812';
    c.fillStyle = '#fff6de';
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(6, 6);
    c.lineTo(0, 3);
    c.lineTo(-6, 6);
    c.closePath();
    c.fill();
    c.stroke();
    if (!goal) return;
    // One upright drawing for the tracked destination. A red nib points
    // further along the bearing while the building is outside the disc.
    const dx = goal.x - x, dz = goal.z - z;
    const distance = Math.hypot(dx, dz) * scale;
    const bearing = Math.atan2(dx, -dz) - heading;
    const offset = Math.min(33, Math.max(23, distance));
    c.save();
    c.rotate(bearing);
    if(distance > 43) {
      c.beginPath();
      c.moveTo(0,-52); c.lineTo(7,-42); c.lineTo(0,-45); c.lineTo(-7,-42);
      c.closePath();
      c.fillStyle='#942c18'; c.strokeStyle='#ffe6a5'; c.lineWidth=1.4;
      c.fill();c.stroke();
    }
    c.translate(0,-offset);
    c.rotate(-bearing);
    const id=landmark(goal.name);
    illustrate(c,id,0,0,id.endsWith('theatrum') ? .54 : .7);
    c.restore();
  };
}
