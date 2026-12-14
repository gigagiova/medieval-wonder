// Measure every ruined roof against its own plot's walls, after displacement.
// Report the distance from the last contact to the broken edge along the ridge.
import { Builder, DETAIL } from '../src/builder';
import { initLayout } from '../src/world';
import { makeChunks } from '../src/benevento/fabric';
import { setTessScale } from '../src/displace';
import * as T from 'three';
import { PLANNED, planPlot } from '../src/benevento/plotfill';
import { fragment, collapse } from '../src/arch/remains';
import { Acc } from '../src/arch/kit';
import { MeshBVH } from 'three-mesh-bvh';
import assert from 'node:assert/strict';
const { lay, holes } = initLayout();
const chunks = makeChunks(lay, holes).values();
DETAIL.mid = process.argv.includes('--mid');
setTessScale(DETAIL.mid ? 5 : 1.9);
function build(fn: (b: Builder, a: Acc) => void) {
  let b = new Builder(),
    a = new Acc();
  b.mode = 'render';
  fn(b, a);
  a.flush(b);
  return b;
}
let results = [];
for (let it of chunks)
  for (let p of it.plots) {
    if (!PLANNED.has(p.kind)) continue;
    let plan = planPlot(p);
    let roofs = plan.shells.filter((q) => q.roof && !q.use);
    if (!roofs.length) continue;
    let walls = build((b, a) => {
      for (let w of plan.ruins) fragment(b, a, w);
    });
    let mesh = new T.BufferGeometry();
    mesh.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [...walls.parts.values()].flat().flatMap((g) => Array.from(g.attributes.position.array)),
        3,
      ),
    );
    let tree = new MeshBVH(mesh);
    for (let r of roofs) {
      let roof = build((b, a) => collapse(a, r));
      let end = -Infinity,
        contact = -Infinity,
        tip: number[] = [];
      const hit = { point: new T.Vector3(), distance: 0, faceIndex: 0 };

      let dir = new T.Vector3(Math.sin(r.ry), 0, Math.cos(r.ry)),
        origin = new T.Vector3(r.x, 0, r.z),
        v = new T.Vector3();
      for (let m of ['roof', 'wood'])
        for (let g of roof.parts.get(m) || []) {
          const pos = g.attributes.position;
          for (let i = 0; i < pos.count; i += 3) {
            let [A, B, C] = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(pos, i + j)),
              N = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / 0.075));
            for (let j = 0; j <= N; j++)
              for (let k = 0; k <= N - j; k++) {
                v.copy(A)
                  .multiplyScalar(1 - (j + k) / N)
                  .addScaledVector(B, j / N)
                  .addScaledVector(C, k / N);
                let t = dir.dot(v) - dir.dot(origin) + r.d / 2;
                if (t > end) {
                  end = t;
                  tip = v.toArray();
                }

                if (t > contact && tree.closestPointToPoint(v, hit, 0, 0.05) && hit.distance <= 0.05) contact = t;
              }
          }
        }
      assert(Number.isFinite(end));
      results.push({ seed: p.seed, tip, projection: end - contact });
    }
  }
results.sort((a, b) => b.projection - a.projection);
console.log(
  'roofs',
  results.length,
  'above 2m',
  results.filter((r) => r.projection >= 2).length,
  'above 1.5m',
  results.filter((r) => r.projection >= 1.5).length,
);
console.table(results.slice(0, 6));
assert(results.length > 0);
if (!process.argv.includes('--report'))
  assert(results[0].projection < 1.5, 'Roof extends too far from the last wall contact');
