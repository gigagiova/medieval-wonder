import type { Species } from './paint';

// Shoulder and poll (z, y) for small nods, turns and carriage.
const rigs = {
  horse: [139, 435, 335, 685],
  sheep: [119, 350, 325, 530],
  pig: [145, 329, 326, 332],
  boar: [145, 329, 326, 332],
  dog: [146, 398, 370, 588],
  cat: [155, 385, 405, 542],
};
const steps = 128;
export function neck(kind: Species) {
  const [z0, y0, z1, y1] = rigs[kind];
  const dz = z1 - z0,
    dy = y1 - y0,
    length = Math.hypot(dz, dy);
  const nz = dz / length,
    ny = dy / length;
  // A smooth arc out of the shoulders followed by a shorter reverse
  // curve at the poll. Transport the frame along the centreline without
  // scaling its cross sections. Share the table across both detail levels.
  const start = -0.45,
    end = 0.45;

  const neckSlope = kind === 'horse' ? 0.51 : kind === 'sheep' ? 0.54 : ny / nz;
  const project = (z: number, y: number) => (z - z0 + neckSlope * (y - y0)) / (dz + neckSlope * dy);
  const skull = new Float32Array(4);
  const smooth = (a: number) => {
    const t = Math.max(0, Math.min(1, a));
    return t * t * (3 - 2 * t);
  };
  const frames = new Float32Array((steps + 1) * 6);
  const clearance = (z: number, y: number) =>
    kind === 'horse'
      ? smooth((y - 302 + Math.max(0, z - 220) * 0.63) / 162)
      : smooth((y - 151 + Math.max(0, z - 220) * 1.24) / 166);
  const weight = (z: number, y: number) =>
    steps * Math.min(1, Math.max(0, (project(z, y) - start) / (end - start))) * clearance(z, y);
  const head = (z: number, y: number) => smooth((project(z, y) - 0.52) / 0.38) * clearance(z, y);
  function update(nod: number, turn: number, flex = 0) {
    let tz = 0,
      ty = 0,
      c = 1,
      s = 0;
    for (let j = 0; j <= steps; j++) {
      const f = j / steps,
        u = start + (end - start) * f;
      const a = nod * f;
      const yaw = turn * f;
      const pivotZ = z0 + dz * u,
        pivotY = y0 + dy * u;
      const ca = Math.cos(a),
        sa = Math.sin(a);
      tz += (c - ca) * pivotZ + (s - sa) * pivotY;
      ty += (c - ca) * pivotY - (s - sa) * pivotZ;
      c = ca;
      s = sa;
      const k = j * 6;
      frames[k] = c;
      frames[k + 1] = s;
      frames[k + 2] = tz;
      frames[k + 3] = ty;
      frames[k + 4] = Math.cos(yaw);
      frames[k + 5] = Math.sin(yaw);
    }
    // Counter-rotate the whole muzzle about the moving skull base.
    const angle = flex;
    skull[0] = Math.cos(angle) - 1;
    skull[1] = Math.sin(angle);
    skull[2] = z1;
    skull[3] = y1;
  }
  return { frames, weight, head, skull, update, z0 };
}
