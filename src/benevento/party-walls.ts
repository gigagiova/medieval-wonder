import { Box2, Vector2 } from 'three';
import type { Street, TownLot } from './layout';
import type { P2 } from './geo';

// The player capsule has a 35 cm radius. Leave a little overlap for the rounded
// masonry corners and their deformation; limit the total change at a junction.
const WIDTH = 0.70, LAP = 0.09;

// Four exceptions where the plan actually carries a lane through a pinch.
// Ease the corners back to leave ≥1.2 m. Key by traced point, not generated
// house number (explorable rooms and rear annexes can change those numbers).
const setbacks: [number, number, number, number][] = [
  // x, z, dx, dz
  [272.997, -215.880, .65, -.15], [272.658, -215.972, -.21, .41],
  [-353.2, -298.12, .08, -.61], [-352.9, -297.76, -.04, .31],
  [449.46, -4.44, -.34, -.78], [448.31, -3.96, -.35, -.75], [447.56, -3.74, .21, .45],
  [293.52, 3.06, .11, -.32], [293.11, 3.61, -.08, .23],
];

/** The two outlines of a shared wall were traced and simplified separately.
 * Fit the existing house corners to each other, once, before making chunks,
 * so walls, roofs, collision, distant meshes and map all get the same join.
 * Enterable houses keep their exact interior frames. */
export function fitPartyWalls(lots: TownLot[], streets: Street[]) {
  const bounds = lots.map(l => new Box2().setFromPoints(l.c));
  const pairs: [TownLot, TownLot][] = [];
  const guards = new Map<TownLot, Vector2[]>();
  const segments = streets.filter(s => s.kind === 'lane').flatMap(s => s.pts.slice(1).map((b, i) => {
    const a = s.pts[i];
    return { box: new Box2().setFromPoints([a, b]), a, b };
  }));
  bounds.forEach((box, i) => {
    const near = box.clone().expandByScalar(WIDTH);
    for (let j = i + 1; j < lots.length; j++) if (near.intersectsBox(bounds[j])) pairs.push([lots[i], lots[j]]);
    // Preserve a clear strip along the surveyed centre lines, including gate
    // approaches. A 44 cm guard at 25 cm spacing covers the capsule between samples.
    near.expandByScalar(LAP + .44);
    const samples: Vector2[] = [], p = new Vector2();
    for (const s of segments) if (near.intersectsBox(s.box)) {
      const n = Math.max(1, Math.ceil(s.a.distanceTo(s.b) * 4));
      for (let k = 0; k <= n; k++) if (near.containsPoint(p.lerpVectors(s.a, s.b, k / n))) samples.push(p.clone());
    }
    guards.set(lots[i], samples);
  });

  const changed = new Set<TownLot>(), originals = new Map<Vector2, Vector2>();
  const edge = new Vector2(), delta = new Vector2(), step = new Vector2(), move = new Vector2();
  function blocks(l: TownLot, a: Vector2, b: Vector2) {
    edge.subVectors(b, a);
    const len2 = edge.lengthSq();
    for (const p of guards.get(l)!) {
      delta.subVectors(p, a);
      const t = Math.max(0, Math.min(1, edge.dot(delta) / len2));
      if (delta.addScaledVector(edge, -t).lengthSq() < .44 * .44) return true;
    }
    return false;
  }

  function fit(l: TownLot, other: TownLot, share: number) {
    if (l.explore) return;
    const c = other.c, n = l.c.length;
    for (let i = 0; i < n; i++) {
      const p = l.c[i], prev = l.c[(i + n - 1) % n], next = l.c[(i + 1) % n];
      // Nearest point on the neighbouring ring, including T junctions.
      let d2 = WIDTH * WIDTH, inside = false;
      for (let k = 0; k < c.length; k++) {
        const a = c[k], b = c[(k + 1) % c.length];
        edge.subVectors(b, a);
        delta.subVectors(p, a);
        if ((a.y > p.y) !== (b.y > p.y) && delta.x < delta.y * edge.x / edge.y) inside = !inside;
        const t = Math.max(0, Math.min(1, edge.dot(delta) / (edge.lengthSq() || 1)));
        step.copy(edge).multiplyScalar(t).sub(delta);
        const dist = step.lengthSq();
        if (dist < d2) { d2 = dist; move.copy(step); }
      }
      if (inside || d2 >= WIDTH * WIDTH || d2 < 1e-7) continue;

      // Rings run clockwise. Slide along an incident wall if moving directly
      // to the neighbour would pull that wall inward and open another seam.
      step.copy(move).normalize();
      edge.subVectors(p, prev).normalize();
      if (edge.cross(move) < 0) move.copy(edge.multiplyScalar(edge.dot(move)));
      edge.subVectors(next, p).normalize();
      if (edge.cross(move) < 0) move.copy(edge.multiplyScalar(edge.dot(move)));
      if (edge.subVectors(p, prev).cross(move) < -1e-6 || step.dot(move) < .001) continue;
      move.multiplyScalar((share * Math.sqrt(d2) + LAP) / step.dot(move));
      if (!originals.has(p)) originals.set(p, p.clone());
      move.clampLength(0, Math.max(0, WIDTH + LAP - p.distanceTo(originals.get(p)!)));
      const dest = step.copy(p).add(move);
      if (dest.distanceTo(prev) < .35 || dest.distanceTo(next) < .35) continue;
      if (blocks(l, dest, prev) || blocks(l, dest, next)) continue;
      p.copy(dest);
      changed.add(l);
    }
  }
  // Share the change first. Finish against immovable walls on the second pass.
  for (const share of [.62, 1]) for (const [a, b] of pairs) { fit(a, b, share); fit(b, a, share); }

  const vacated: { parcel: number; pts: P2[] }[] = [];
  for (const l of lots) if (!l.explore) {
    let eased = false;
    for (const p of l.c) {
      const q = originals.get(p) ?? p;
      const trim = setbacks.find(([x, z]) => Math.hypot(x-q.x,z-q.y) < .005);
      if (!trim) continue;
      if (!eased) vacated.push({ parcel: l.parcel, pts: l.c.map(v => [v.x, v.y]) });
      eased = true;
      p.set(trim[0] + trim[2], trim[1] + trim[3]);
      changed.add(l);
    }
  }
  for (const { front, c } of changed) if (front) {
    front.a.copy(c[0]); front.b.copy(c[1]);
    front.out.set(c[0].y - c[1].y, c[1].x - c[0].x).normalize();
  }
  return { changed, vacated };
}
