// Match the exposed perimeter of paving meshes against the actual terrain
// triangles, including joins split across cell boundaries or many small faces.
import type { P2 } from '../src/benevento/geo';

type End = [x: number, z: number, y: number];
type Edge = { a: End; b: End; label: string };
type Probe = { p: End; flush: boolean };
const key = (x: number, z: number) => Math.floor(x / 2) * 65536 + Math.floor(z / 2);
const pavingBeds = new Set(['slab', 'beddedBasalt', 'packedEarth']);
export class PavementEdges {
  private edges = new Map<string, Edge>();
  private bins = new Map<number, Probe[]>();
  private runs: { label: string; step: number; probes: Probe[] }[] = [];

  add(mat: string, label: string, pts: P2[], height: (p: P2) => number) {
    if (!pavingBeds.has(mat)) return;
    const corners: End[] = pts.map((p) => [...p, Math.fround(height(p))]);
    for (let i = 0; i < 3; i++) {
      const a = corners[i],
        b = corners[(i + 1) % 3];
      // Upward faces wind clockwise in plan. Cancel internal edges.
      if (!this.edges.delete(mat + ':' + b + ':' + a)) this.edges.set(mat + ':' + a + ':' + b, { a, b, label });
    }
  }

  snapshot() {
    const fixed = new Map(this.edges);
    return () => {
      this.edges = new Map(fixed);
    };
  }

  prepare(visit: (x: number, z: number) => void) {
    this.bins.clear();
    this.runs = [];
    const start = new Map<string, Edge>();
    const end = new Map<string, Edge>();
    for (const e of this.edges.values()) {
      start.set(e.label + e.a, e);
      end.set(e.label + e.b, e);
    }
    function straight(a: Edge, b: Edge) {
      const dx = a.b[0] - a.a[0],
        dz = a.b[1] - a.a[1];
      const u = b.b[0] - b.a[0],
        v = b.b[1] - b.a[1];
      return dx * u + dz * v > 0 && Math.abs(dx * v - dz * u) < 0.001 * (dx * u + dz * v);
    }
    for (const e of this.edges.values()) {
      const { a, label } = e;
      const prev = end.get(label + a);
      if (prev && straight(prev, e)) continue;
      let b = e.b,
        next = start.get(label + b);
      while (next && straight(e, next)) {
        b = next.b;
        next = start.get(label + b);
      }
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      // An isolated, individually modelled flag can be over a metre long.
      // A change of paving bed extends beyond a single stone.
      if (len < 1.5) continue;
      const n = Math.ceil(len * 10),
        probes: Probe[] = [];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        // 2 cm outside the paving. A step with a visible riser is intentional.
        const p: End = [a[0] + dx * t - (0.02 * dz) / len, a[1] + dz * t + (0.02 * dx) / len, a[2] + (b[2] - a[2]) * t];
        visit(p[0], p[1]);
        const k = key(p[0], p[1]),
          probe = { p, flush: false };
        if (!this.bins.has(k)) this.bins.set(k, []);
        this.bins.get(k)!.push(probe);
        probes.push(probe);
      }
      this.runs.push({ label, step: len / n, probes });
    }
  }

  terrain(bin: number, contains: (p: End) => boolean) {
    const probes = this.bins.get(bin);
    if (probes) for (const probe of probes) if (contains(probe.p)) probe.flush = true;
  }

  report(log: (...args: unknown[]) => void = console.log) {
    let straight = 0;
    for (const { label, step, probes } of this.runs) {
      let distance = 0;
      for (const probe of probes) {
        distance = probe.flush ? distance + step : 0;
        if (distance >= 1 - 1e-6) {
          log('Straight paving join', label, probe.p);
          straight++;
          break;
        }
      }
    }
    log({ perimeters: this.runs.length, straight });
    return straight;
  }
}
