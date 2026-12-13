// npx tsx tools/check-shoes.ts
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Rig, Movement, neutral } from '../src/people/rig';
import { tailor } from '../src/people/tailor';

let pairs = 0,
  lowest = Infinity;
for (const female of [false, true]) {
  for (const seed of [0.02, 0.5, 0.98]) {
    const rig = new Rig(female, 0.942 + 0.115 * seed);
    const { mesh, updateDetail } = tailor(rig, {
      seed,
      monk: false,
      long: female,
      mantle: false,
      kind: 'tabby',
      finish: 'court',
      beltStyle: 'sash',
      tunic: 0,
      over: 0,
      belt: 0,
      trim: 0,
    });
    const g = mesh.geometry;
    const { position, tailor: panel } = g.attributes;
    const point = (i: number) => new Vector3().fromBufferAttribute(position, i);
    for (const distance of [1, 15]) {
      updateDetail(distance);
      const { start, count } = g.drawRange;
      const edges = new Set<string>();
      const shoes = [new Set<number>(), new Set<number>()];
      for (let t = start; t < start + count; t += 3) {
        const tri = [0, 1, 2].map((k) => g.index!.getX(t + k));
        if (panel.getW(tri[0]) !== 7) continue;
        const [a, b, c] = tri.map(point);
        assert(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16, 'degenerate face');
        for (const [k, i] of tri.entries()) {
          const j = tri[(k + 1) % 3];
          shoes[Number(position.getX(i) > 0)].add(i);
          assert(!edges.has(i + '/' + j), 'duplicate or reversed face');
          if (!edges.delete(j + '/' + i)) edges.add(i + '/' + j);
        }
      }
      // Only the inside of the throat can have a boundary. A hole in
      // the sole is particularly visible when kneeling.
      for (const edge of edges) {
        for (const i of edge.split('/').map(Number)) assert(position.getY(i) > 0.098, 'open shoe below ankle');
      }
      for (const [index, vertices] of shoes.entries()) {
        const side = index === 0 ? -1 : 1;
        const sole = Array.from(vertices)
          .filter((i) => panel.getZ(i) === 0)
          .map(point);
        const tip = sole.reduce((a, b) => (a.z > b.z ? a : b));
        assert(side * tip.x < rig.hipOffset - 0.01, 'toe box turned outward');
        if (distance === 1) {
          const span = (z: number) => {
            const x = sole.filter((p) => Math.abs(p.z - z) < 0.005).map((p) => p.x);
            return Math.max(...x) - Math.min(...x);
          };
          assert(span(0.13) > 1.35 * span(0), 'heel too wide');
          assert(span(0.13) > 1.4 * span(0.041), 'missing arch');
        }
      }
      if (distance === 1) {
        const rim = shoes.flatMap((ids) => Array.from(ids).filter((i) => panel.getZ(i) <= 2));
        const motion = new Movement(rig, seed, 'none', false, female);
        const origin = new Vector3();
        for (const action of ['walk', 'idle', 'kneel', 'idle'] as const) {
          const pose = { ...neutral(), idle: 0, [action]: 1 };
          for (let f = 0; f < 90; f++) {
            motion.tick(1 / 60, pose, pose.walk * 1.15, 1, origin, 0, 0, null);
            rig.root.updateMatrixWorld(true);
            for (const i of rim) lowest = Math.min(lowest, mesh.applyBoneTransform(i, point(i)).y);
          }
        }
      }
      pairs++;
    }
  }
}
console.log({ pairs, lowest });
assert(lowest >= -0.002, 'sole went below the floor');
