import { Box3, DoubleSide, Line3, Ray, Vector3 } from 'three';
import type { MeshBVH } from 'three-mesh-bvh';

export interface Place {
  x: number;
  z: number;
}
type Probe = (x: number, z: number) => boolean;
type Cost = (x: number, z: number) => number;

export interface WalkMap {
  stops: Place[];
  cost: Cost; // zero is impassable
  occupied: Probe; // work props streamed separately from the static world
}

// The collision mesh contains tall walls that a vertical ray from below the
// eaves would miss. Use the player's capsule test with a little step clearance.
export function walkerClearance(bvh: MeshBVH, ground: (x: number, z: number) => number): Probe {
  const box = new Box3(),
    spine = new Line3(),
    a = new Vector3(),
    b = new Vector3();
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
  const probe: Parameters<MeshBVH['shapecast']>[0] = {
    intersectsBounds: (bounds) => bounds.intersectsBox(box),
    intersectsTriangle: (tri) => tri.closestPointToSegment(spine, a, b) < 0.36,
  };
  return (x, z) => {
    const y = ground(x, z);
    ray.origin.set(x, y + 0.32, z);
    if (!bvh.raycastFirst(ray, DoubleSide, 0, 0.69)) return false;
    spine.start.set(x, y + 0.59, z);
    spine.end.set(x, y + 1.39, z);
    box.makeEmpty().expandByPoint(spine.start).expandByPoint(spine.end).expandByScalar(0.36);
    return !bvh.shapecast(probe);
  };
}

// Half-metre lanes. Reserve a little space around discovered obstacles,
// including on subsequent searches. Player and crowd positions are transient.
const side = 257,
  mid = 128,
  centre = mid * side + mid;
const offsets = [1, -1, side, -side, side + 1, side - 1, 1 - side, -side - 1];
const key = (x: number, z: number) => Math.floor(2 * x) * 65536 + Math.floor(2 * z);
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);

export interface Journey {
  route: Place[];
  target?: Place;
  previous?: Place;
  waiting: number;
  stalls: number;
  progress: number;
  lookAhead: number;
  last: Place;
}
export const depart = (start: Place): Journey => ({
  route: [],
  lookAhead: 0,
  waiting: 0,
  stalls: 0,
  progress: 0,
  last: { x: start.x, z: start.z },
});

export class Navigation {
  // A bounded weighted A* search. Reuse one work area for the entire
  // population. The heap may contain obsolete entries after a shorter path.
  private costs = new Uint16Array(side * side);
  private terrain = new Uint8Array(side * side);
  private parent = new Int8Array(side * side);
  private heap: number[] = [];
  private blocked = new Set<number>();
  private cache = new Map<number, boolean>();
  private searches = 0;

  constructor(
    private map: WalkMap,
    private free: Probe,
  ) {}

  // Stagger planning across frames. A blocked actor waits for a slot rather
  // than falling back to steering through the obstacle.
  beginFrame() {
    this.searches = 0;
  }

  clear(x: number, z: number) {
    if (!this.map.cost(x, z) || this.map.occupied(x, z)) return false;
    // Cache the immutable body clearance on a 10 cm grid.
    const ix = Math.round(x * 10),
      iz = Math.round(z * 10),
      k = ix * 65536 + iz;
    let ok = this.cache.get(k);
    if (ok === undefined) {
      ok = this.free(ix / 10, iz / 10);
      if (this.cache.size >= 48000) this.cache.clear();
      this.cache.set(k, ok);
      if (!ok) {
        if (this.blocked.size >= 16000) this.blocked.clear();
        this.blocked.add(key(x, z));
      }
    }
    return ok;
  }

  private push(id: number, priority: number) {
    const h = this.heap;
    let i = h.length;
    const entry = priority * side * side + id;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (h[p] <= entry) break;
      h[i] = h[p];
      i = p;
    }
    h[i] = entry;
  }
  private pop() {
    const h = this.heap,
      id = h[0] % (side * side),
      tail = h.pop()!;
    if (h.length) {
      let i = 0;
      while (2 * i + 1 < h.length) {
        let c = 2 * i + 1;
        if (c + 1 < h.length && h[c + 1] < h[c]) c++;
        if (h[c] >= tail) break;
        h[i] = h[c];
        i = c;
      }
      h[i] = tail;
    }
    return id;
  }

  plan(from: Place, to: Place, others: readonly Place[] = [], detour = false) {
    const x0 = Math.floor(from.x * 2) * 0.5 + 0.25 - mid * 0.5,
      z0 = Math.floor(from.z * 2) * 0.5 + 0.25 - mid * 0.5;
    const col = Math.floor(to.x * 2) - Math.floor(from.x * 2) + mid,
      row = Math.floor(to.z * 2) - Math.floor(from.z * 2) + mid;
    const { costs, terrain, parent } = this;
    costs.fill(65535);
    terrain.fill(0);
    this.heap.length = 0;
    const estimate = (i: number) => {
      const dx = Math.abs((i % side) - col),
        dz = Math.abs(Math.floor(i / side) - row);
      return 10 * Math.max(dx, dz) + 4 * Math.min(dx, dz);
    };
    const tile = (i: number) => {
      if (terrain[i]) return terrain[i];
      const u = i % side,
        v = Math.floor(i / side);
      if (!u || !v || u === side - 1 || v === side - 1) return 255;
      const x = x0 + u * 0.5,
        z = z0 + v * 0.5,
        cost = this.map.cost(x, z);
      return (terrain[i] =
        !cost ||
        this.blocked.has(key(x, z)) ||
        this.map.occupied(x, z) ||
        (detour && Math.abs(u - mid) < 7 && Math.abs(v - mid) < 7 && !this.clear(x, z))
          ? 255
          : cost);
    };
    for (const q of others) {
      if (q === from || dist(q, from) > 7) continue;
      const k =
        centre + Math.floor(q.x * 2) - Math.floor(from.x * 2) + (Math.floor(q.z * 2) - Math.floor(from.z * 2)) * side;
      // Keep a soft outer margin, with a hard core. A walker queued in
      // a narrow passage must be able to try again once it clears.
      terrain[k] = 255;
      for (const d of offsets) if (tile(k + d) < 255) terrain[k + d] = 5;
    }
    costs[centre] = 0;
    this.push(centre, 0);
    let best = centre;
    for (let pops = 0; this.heap.length && pops < 2500; pops++) {
      const i = this.pop();
      if (terrain[i] === 254) continue;
      if (estimate(i) < estimate(best)) best = i;
      if (estimate(i) <= 10) break;
      terrain[i] = 254;
      for (let j = 0; j < 8; j++) {
        const off = offsets[j],
          n = i + off,
          cost = tile(n);
        if (cost >= 254) continue;
        const g = costs[i] + cost * (j < 4 ? 10 : 14);
        if (costs[n] <= g) continue;
        if (j >= 4 && (tile(i + Math.sign(off) * side) === 255 || tile(i + off - Math.sign(off) * side) === 255))
          continue;
        costs[n] = g;
        parent[n] = j;
        this.push(n, g + Math.round(1.28 * estimate(n)));
      }
    }
    const path: Place[] = [];
    for (let k = best; k !== centre; k -= offsets[parent[k]])
      path.push({ x: x0 + (k % side) * 0.5, z: z0 + Math.floor(k / side) * 0.5 });
    return path;
  }

  private destination(pos: Place, yaw: number, trip: Journey, player: Place, rnd: () => number) {
    let best: Place | undefined,
      score = -Infinity;
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw),
      playerDistance = dist(pos, player);
    for (const stop of this.map.stops) {
      const d = dist(stop, pos);
      if (d < 10 || d > 57) continue;
      const forward = ((stop.x - pos.x) * dx + (stop.z - pos.z) * dz) / d;
      const back = trip.previous && dist(trip.previous, stop) < 19;
      // Pedestrians entering the simulated area tend towards inhabited
      // streets. Once nearby their next trips can take them in any direction.
      const weight =
        rnd() +
        forward * 0.38 +
        d * 0.005 -
        (back ? 0.94 : 0) -
        (d < 26 ? 3 : 0) -
        (playerDistance > 28 ? dist(stop, player) * 0.021 : 0);
      if (weight > score) {
        score = weight;
        best = stop;
      }
    }
    return best;
  }

  // Choose a visible waypoint, testing the *actual* segment from the feet,
  // so cutting a diagonal across a corner cannot push a person into a wall.
  aim(trip: Journey, pos: Place, yaw: number, dt: number, others: readonly Place[], player: Place, rnd: () => number) {
    trip.waiting -= dt;
    if (trip.waiting > 0) return;
    trip.progress += dt;
    if (dist(trip.last, pos) > 1.7) {
      trip.progress = 0;
      trip.stalls = 0;
      trip.last = { x: pos.x, z: pos.z };
    }
    if (trip.progress > 4.5) {
      trip.route.length = 0;
      trip.progress = 0;
      if (++trip.stalls >= 2) trip.target = undefined;
    }
    const path = trip.route;
    trip.lookAhead -= dt;
    if (path.length && trip.lookAhead > 0 && dist(path[path.length - 1], pos) > 0.48) return path[path.length - 1];
    while (path.length && dist(path[path.length - 1], pos) < 0.22) path.pop();
    if (!path.length) {
      if (this.searches++ >= 1) return;
      if (!trip.target || dist(pos, trip.target) < 1.25) {
        trip.target = this.destination(pos, yaw, trip, player, rnd);
        trip.previous = { x: pos.x, z: pos.z };
      }
      if (!trip.target) {
        // An isolated road with no suitable destinations must not consume
        // every search slot and prevent the rest of the town departing.
        trip.waiting = 1 + rnd();
        return;
      }
      const next = this.plan(pos, trip.target, others, trip.stalls > 0);
      if (next.length < 3) {
        trip.target = undefined;
        trip.waiting = 0.28 + 0.48 * rnd();
        return;
      }
      trip.route = next;
      if (dist(next[0], trip.target) > 2) trip.target = next[0];
    }
    const route = trip.route;
    for (let j = Math.max(0, route.length - 4); j < route.length; j++) {
      const q = route[j],
        len = dist(q, pos);
      if (len > 1.7 && j !== route.length - 1) continue;
      if (j < route.length - 1 && len < 0.45) continue;
      const samples = Math.ceil(len / 0.09);
      let ok = true;
      for (let i = 1; i <= samples; i++) {
        const x = pos.x + ((q.x - pos.x) * i) / samples,
          z = pos.z + ((q.z - pos.z) * i) / samples;
        if (!this.clear(x, z)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        route.length = j + 1;
        trip.lookAhead = 0.26;
        return q;
      }
    }
    // The raster did not know about a prop. A fresh search will use the
    // blocked cells discovered by clear(), preserving the distant destination.
    route.length = 0;
    if (++trip.stalls >= 5) {
      trip.target = undefined;
      trip.waiting = 0.35;
      trip.stalls = 0;
    }
  }
}

interface LaneGrid {
  idx(x: number, z: number): number;
  grid: Uint8Array;
  trod: Uint8Array;
}

// The plan already distinguishes the cart tracks from the grassy margins
// of a street. Only the roads beyond the wall need separate rasterisation.
export function laneCosts(raster: LaneGrid, street: number, roads: { pts: [number, number][]; w: number }[]): Cost {
  const rural = new Set<number>();
  for (const road of roads)
    for (let i = 1; i < road.pts.length; i++) {
      const [x, z] = road.pts[i - 1],
        [tx, tz] = road.pts[i];
      const n = Math.ceil(Math.hypot(tx - x, tz - z) * 2);
      for (let j = 0; j <= n; j++)
        for (let v = -road.w * 0.5; v <= road.w * 0.5; v += 0.5)
          for (let u = -road.w * 0.5; u <= road.w * 0.5; u += 0.5)
            rural.add(key(x + u + ((tx - x) * j) / n, z + v + ((tz - z) * j) / n));
    }
  return (x, z) => {
    const k = raster.idx(x, z);
    if (raster.grid[k] === street) return raster.trod[k] ? 1 : 2;
    return rural.has(key(x, z)) ? 1 : 0;
  };
}

type Pedestrian = { pos: Place; yaw: number; speed: number; rnd: () => number };

// The same admission test applies while slowing to talk and during a
// normal stride. Separation is measured against actual positions, including
// people behind the camera. Allow overlapping agents to move apart.
export function advance(nav: Navigation, p: Pedestrian, x: number, z: number, others: readonly Place[]) {
  if (!nav.clear(x, z)) return false;
  for (const q of others)
    if (q !== p.pos) {
      const d2 = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (d2 < 0.67 ** 2 && d2 < (q.x - p.pos.x) ** 2 + (q.z - p.pos.z) ** 2) return false;
    }
  p.pos.x = x;
  p.pos.z = z;
  return true;
}

export function stride(
  nav: Navigation,
  trip: Journey,
  p: Pedestrian,
  vel: { x: number; y: number },
  pace: number,
  dt: number,
  others: readonly Place[],
  player: Place,
) {
  const { x, z } = p.pos;
  const goal = nav.aim(trip, p.pos, p.yaw, dt, others, player, p.rnd);
  if (!goal) {
    vel.x = vel.y = p.speed = 0;
    return;
  }
  const len = dist(goal, p.pos) || 1;
  const vx = (goal.x - x) / len,
    vz = (goal.z - z) / len;
  let lateral = 0;
  for (const q of others)
    if (q !== p.pos) {
      const dx = q.x - x,
        dz = q.z - z,
        ahead = dx * vx + dz * vz,
        side = dx * vz - dz * vx;
      if (ahead < 0 || ahead > 2 || Math.abs(side) > 0.92) continue;
      // For head-on meetings both bear to their own right.
      lateral += (side > 0.08 ? -1 : 1) * (2 - ahead) * (0.92 - Math.abs(side)) * 1.3;
    }
  lateral = Math.min(1.5, Math.max(-1.5, lateral));
  let gx = vx + vz * lateral,
    gz = vz - vx * lateral;
  if (lateral && !nav.clear(x + 0.43 * gx, z + 0.43 * gz)) {
    gx = vx;
    gz = vz;
  }
  const angle = Math.atan2(gx, gz) - p.yaw;
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
  p.yaw += Math.max(-2.85, Math.min(2.85, delta * 6.4)) * dt;
  const speed = (pace * Math.max(0, Math.min(1, 1.4 * Math.cos(delta)))) / Math.hypot(gx, gz);
  const blend = 1 - Math.exp(-8 * dt);
  vel.x += (gx * speed - vel.x) * blend;
  vel.y += (gz * speed - vel.y) * blend;
  if (!advance(nav, p, x + vel.x * dt, z + vel.y * dt, others)) {
    if (!advance(nav, p, x + vx * dt * speed, z + vz * dt * speed, others)) {
      // The grid route can graze a corner at the start of a step. Slide
      // along one clear axis, favouring whichever brings us closer.
      const step = dt * speed;
      const alongX = () => vx !== 0 && advance(nav, p, x + vx * step, z, others);
      const alongZ = () => vz !== 0 && advance(nav, p, x, z + vz * step, others);
      const moved = Math.abs(vx) > Math.abs(vz) ? alongX() || alongZ() : alongZ() || alongX();
      vel.x = vel.y = 0;
      if (!moved) {
        if (++trip.stalls >= 4) trip.target = undefined;
        trip.route.length = 0;
        trip.waiting = 0.16 + p.rnd() * 0.23;
      }
    }
  }
  p.speed += (Math.hypot(p.pos.x - x, p.pos.z - z) / Math.max(0.0001, dt) - p.speed) * Math.min(1, dt * 12);
}
