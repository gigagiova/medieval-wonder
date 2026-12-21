import lines from '../benevento/roof-lines.json';
import { Vector2 as V, Vector3, ShapeUtils } from 'three';
import { Acc, coppo, R, chance } from './kit';
import { DETAIL } from '../builder';

// The farmstead walls taper a handspan over the depth of the house.
// Permit it within the gable wall thickness, never a full cheek of sky.
export function fitsGable(c: V[]) {
  if (c.length !== 4) return false;
  const e = c[1].clone().sub(c[0]).normalize();
  const left = c[3].clone().sub(c[0]),
    right = c[2].clone().sub(c[1]);
  return (
    Math.max(Math.abs(left.dot(e)), Math.abs(right.dot(e)), Math.abs(e.cross(left) - e.cross(right))) < 0.15
  );
}

// Keyed by the wall line, including any projecting upper floor.
export function roofKey(c: V[]) {
  let key = c.length;
  for (const p of c) for (const a of [p.x, p.y]) key = Math.imul(16777619, key ^ Math.round(a * 1000));
  return (key >>> 0).toString(36);
}

export function hippedRoof(
  acc: Acc,
  c: V[],
  h: number,
  pitch: number,
  over: number,
  street: boolean,
  party?: boolean[],
) {
  const n = c.length,
    reverse = ShapeUtils.area(c) < 0;
  const original = (i: number) => (reverse ? (n - 2 - i + n) % n : i);
  if (reverse) c = [...c].reverse();
  const tangent = c.map((p, i) => c[(i + 1) % n].clone().sub(p).normalize());
  const normal = tangent.map((e) => new V(e.y, -e.x));
  // Cut back the mitre at a narrow notch. Corners shared with another
  // house stop on the wall and the open eave tapers into them.
  const extension = c.map((p, i) => {
    const j = (i + n - 1) % n,
      q = c[(i + 1) % n];
    const dir = normal[i].clone().add(normal[j]).normalize();
    const cos = dir.dot(normal[i]);
    let length = Math.min(
      over / Math.max(0.01, cos),
      over * 2,
      0.4 * p.distanceTo(c[j]),
      0.4 * p.distanceTo(q),
    );
    if (party?.[original(i)] || party?.[original(j)]) length = 0;
    return xyz(p.clone().addScaledVector(dir, length), length * cos);
  });
  const y = h + 0.14;
  const rim = extension.map((p) => p.clone().setY(y - p.y * pitch));
  const outline = (i: number, slope: number) => {
    const j = (i + 1) % n,
      e = tangent[i],
      out = normal[i],
      L = c[i].distanceTo(c[j]);
    const a = rim[i],
      b = rim[j];
    a.y = y - extension[i].y * slope;
    b.y = y - extension[j].y * slope;
    const edge = [a];
    if (!party?.[original(i)] && L > 3.2 * over) {
      // A long open side between two party walls keeps its eave.
      const taper = Math.min(over * 2.5, L * 0.45);
      for (const u of [taper, L - taper]) {
        if (extension[u < L * 0.5 ? i : j].y < over * 0.95) {
          edge.push(xyz(c[i].clone().addScaledVector(e, u).addScaledVector(out, over), y - slope * over));
        }
      }
    }
    edge.push(b);
    return edge;
  };
  slopes(
    c,
    y,
    pitch,
    (p, q, r) => panel(acc, p, q, r),
    (i, face, slope) => {
      const k = original(i),
        e = tangent[i],
        out = normal[i],
        p = c[i];
      const edge = outline(i, slope);
      const strip = [face[0], ...edge, face[1]];
      for (let j = 1; j < strip.length - 1; j++) panel(acc, strip[0], strip[j + 1], strip[j]);
      for (let j = 1; j < edge.length; j++) {
        const a = edge[j - 1],
          b = edge[j],
          d = underside(a),
          f = underside(b);
        panel(acc, a, b, d, true);
        panel(acc, b, f, d, true);
      }
      if (DETAIL.mid) return;
      const seen = street && (k === 0 || k === 1 || k === n - 1);
      courses(acc, [...strip, ...face.slice(2)], p, e, out, y, slope, seen);
      // Each internal edge belongs to two faces. Cap it exactly once.
      for (let j = 1; j < face.length; j++) {
        const a = face[j],
          b = face[(j + 1) % face.length];
        if ((a.x < b.x || (a.x === b.x && a.z < b.z)) && a.distanceTo(b) > 0.08) cover(acc, a, b);
      }
      if (edge[0].distanceTo(face[0]) > 0.08) cover(acc, edge[0], face[0]);
      if (!street || k !== 0 || party?.[k]) return;
      const L = c[i].distanceTo(c[(i + 1) % n]);
      for (let u = 0.25; u < L - 0.15; u += R(0.48, 0.62)) {
        const len = Math.min(over - 0.055, u * 0.6, (L - u) * 0.6);
        const pt = (x: number, z: number, v: number) =>
          xyz(
            p
              .clone()
              .addScaledVector(e, u + x)
              .addScaledVector(out, z),
            y - z * slope - 0.16 + v,
          );
        const plank = (dy: number) => [
          pt(-0.045, -0.08, dy),
          pt(0.045, -0.08, dy),
          pt(0.045, len, dy),
          pt(-0.045, len, dy),
        ];
        acc.hexa('wood', [...plank(-0.115), ...plank(0)]);
      }
    },
  );
}

// A straight skeleton is the path of the corners as every eave retreats
// at the same rate. Each boundary edge has one planar face, even around
// a re-entrant court. Nodes store x, z and inset (all in millimetres).
const plans: Record<string, number[][][]> = lines;

const xyz = (p: V, y: number) => new Vector3(p.x, y, p.y);
const deck = 0.2;
const underside = (p: Vector3) => p.clone().setY(p.y - deck);

// Longest-edge bisection gives both faces the same samples on their
// common hip. Keep both skins and the fascia on exactly the same bend.
function panel(acc: Acc, p: Vector3, q: Vector3, r: Vector3, rim = false) {
  const pq = p.distanceToSquared(q),
    qr = q.distanceToSquared(r),
    rp = r.distanceToSquared(p);
  if (pq === 0 || qr === 0 || rp === 0) return;
  const longest = Math.max(pq, qr, rp);
  if (longest > (DETAIL.mid ? 16 : 3.24)) {
    if (longest === qr) [p, q, r] = [q, r, p];
    else if (longest === rp) [p, q, r] = [r, p, q];
    const m = p.clone().lerp(q, 0.5);
    panel(acc, p, m, r, rim);
    panel(acc, m, q, r, rim);
    return;
  }
  acc.tri('roof', p, q, r);
  if (!rim) acc.tri('wood', underside(p), underside(r), underside(q));
}

function cover(acc: Acc, p: Vector3, q: Vector3) {
  const n = Math.max(1, Math.round(p.distanceTo(q) / 0.48));
  const side = new Vector3(p.z - q.z, 0, q.x - p.x).normalize();
  for (let i = 0; i < n; i++) {
    const a = p.clone().lerp(q, i / n),
      b = p.clone().lerp(q, (i + 1) / n);
    a.y += 0.022;
    b.y += 0.012;
    coppo(acc, 'roof', a, b, new Vector3(0, 1, 0), side, 0.108, 0.096, 3);
  }
}

function courses(
  acc: Acc,
  face: Vector3[],
  origin: V,
  e: V,
  out: V,
  y: number,
  pitch: number,
  street: boolean,
) {
  // Intersect each row with the whole face. Valleys can give a row
  // several separate runs. A single ray to the ridge crosses the court.
  const along = face.map((p) => (p.x - origin.x) * e.x + (p.z - origin.y) * e.y);
  const up = new Vector3(out.x * pitch, 1, out.y * pitch).normalize();
  const side = xyz(e, 0);
  const max = Math.max(...along);
  for (let u = Math.min(...along) + R(0.1, 0.2); u < max - 0.09; u += (street ? 0.39 : 0.56) + R(-0.02, 0.02)) {
    const hits: number[] = [];
    for (let i = 0, j = face.length - 1; i < face.length; j = i++) {
      if (along[i] > u === along[j] > u) continue;
      const t = (u - along[i]) / (along[j] - along[i]);
      hits.push((face[i].y + t * (face[j].y - face[i].y) - y) / pitch);
    }
    hits.sort((a, b) => a - b);
    const row = origin.clone().addScaledVector(e, u);
    const at = (s: number, dy: number) => xyz(row.clone().addScaledVector(out, -s), y + s * pitch + dy);
    for (let k = 1; k < hits.length; k += 2) {
      const start = hits[k - 1] + 0.055,
        run = hits[k] - 0.07 - start;
      if (run < 0.16) continue;
      const n = Math.max(1, Math.round(Math.hypot(run, run * pitch) / (street ? 0.56 : 1)));
      for (let j = 0; j < n; j++) {
        if (chance(0.02)) continue;
        const a = at(start + (run * j) / n - (j ? 0.03 : 0), 0.022),
          b = at(start + (run * (j + 1)) / n, 0.005);
        coppo(acc, 'roof', a, b, up, side, 0.085, 0.07, street ? 3 : 2);
      }
    }
  }
}

// If the plan changes before the next bake, keep a closed roof on its
// new perimeter. Each ear has an internal peak and shares its wall edges.
function provisional(c: V[], y: number, pitch: number, draw: (a: Vector3, b: Vector3, c: Vector3) => void) {
  for (const tri of ShapeUtils.triangulateShape(c, [])) {
    const [a, b, d] = tri.map((i) => c[i]);
    const mid = a
      .clone()
      .add(b)
      .add(d)
      .multiplyScalar(1 / 3);
    const peak = xyz(mid, y + Math.min(mid.distanceTo(a), mid.distanceTo(b), mid.distanceTo(d)) * pitch);
    for (let k = 0; k < 3; k++) draw(xyz(c[tri[k]], y), peak, xyz(c[tri[(k + 1) % 3]], y));
  }
}

function slopes(
  c: V[],
  y: number,
  pitch: number,
  draw: (a: Vector3, b: Vector3, c: Vector3) => void,
  dress?: (edge: number, face: Vector3[], slope: number) => void,
) {
  const plan = plans[roofKey(c)];
  if (!plan) {
    provisional(c, y, pitch, draw);
    return;
  }
  const [nodes, faces] = plan;
  pitch = Math.min(pitch, 3200 / Math.max(...nodes.map((v) => v[2])));
  const pts = c.map((p) => xyz(p, y));
  for (const [x, z, t] of nodes) pts.push(new Vector3(x / 1000, y + (pitch * t) / 1000, z / 1000));
  faces.forEach((indices, i) => {
    const face = [i, (i + 1) % c.length, ...indices].map((j) => pts[j]);
    const ring = face.map((p) => new V(p.x, p.z));
    for (const [a, b, d] of ShapeUtils.triangulateShape(ring, [])) draw(face[a], face[d], face[b]);
    dress?.(i, face, pitch);
  });
}

export function distantHip(
  c: V[],
  h: number,
  pitch: number,
  draw: (a: Vector3, b: Vector3, c: Vector3) => void,
) {
  if (ShapeUtils.area(c) < 0) c.reverse();
  slopes(c, h, pitch, draw);
}
