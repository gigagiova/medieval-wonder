// node --import tsx tools/check-house-roofs.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Box2, Vector2 as V, ShapeUtils, Vector3 } from 'three';
import { layoutTown } from '../src/benevento/layout';
import { makeChunks, toLot, lodChunk } from '../src/benevento/fabric';
import { inPoly, distPolyline, type P2 } from '../src/benevento/geo';
import lines from '../src/benevento/roof-lines.json';
import { Builder, DETAIL } from '../src/builder';
import { Acc, reseedKit } from '../src/arch/kit';
import { roofKey } from '../src/arch/hips';
import { buildHouse, houseRoof, reseedTown } from '../src/town';
import { reseedShapes } from '../src/shapes';
import { setTessScale, field, fastTerrain } from '../src/displace';

const chunks = [...makeChunks(layoutTown(), []).values()];
const lots = chunks.flatMap((c) => c.lots);
const boxes = lots.map((l) => new Box2().setFromPoints(toLot(l).c));
const key = (c: V[]) => roofKey(ShapeUtils.area(c) < 0 ? [...c].reverse() : c);

// Test the generated covering before displacement, separately from balconies
// and door canopies. The shared displacement and post-upload winding checks
// in check-roofs.ts exercise the rendered meshes.
function topAt(p: number[], v: V) {
  let top = -Infinity;
  for (let k = 0; k < p.length; k += 9) {
    const x = p[k],
      z = p[k + 2],
      ax = p[k + 3] - x,
      az = p[k + 5] - z,
      bx = p[k + 6] - x,
      bz = p[k + 8] - z;
    const det = ax * bz - az * bx;
    if (Math.abs(det) < 1e-8) continue;
    const u = ((v.x - x) * bz - (v.y - z) * bx) / det,
      w = ((v.y - z) * ax - (v.x - x) * az) / det;
    if (u < -1e-6 || w < -1e-6 || u + w > 1.000001) continue;
    top = Math.max(top, p[k + 1] * (1 - u - w) + p[k + 4] * u + p[k + 7] * w);
  }
  return top;
}

const b = new Builder();
b.mode = 'collide';
b.bakedCells = [];
let coat: number[] = [];
b.add = (g, m) => {
  if (m === 'thatch') coat = Array.from(g.toNonIndexed().attributes.position.array);
};
for (const mid of [true, false]) {
  DETAIL.mid = mid;
  setTessScale(mid ? 5 : 1.9);
  const forms = { hip: 0, lean: 0, thatch: 0, shingle: 0, gable: 0 };
  let probes = 0,
    partyHouses = 0,
    inside = 0,
    bentMin = Infinity,
    tris = 0,
    missing = 0,
    worst = Infinity,
    penetrations = 0;
  for (const [index, l] of lots.entries()) {
    if (l.explore || l.form === 'ruin') continue;
    const lot = toLot(l),
      id = (l.seed - 1000) / 7919;
    const bounds = boxes[index].clone().expandByScalar(1.5);
    const neighbours = lots.filter((q, j) => q !== l && q.h >= l.h - 0.5 && bounds.intersectsBox(boxes[j]));
    reseedTown(l.seed);
    reseedKit(l.seed + 1);
    reseedShapes(l.seed + 2);
    buildHouse(b, lot, (_, __, c, lot, upper, lombard, hip, party) => {
      if (hip && (!(key(c) in lines) || !(key(lot.c) in lines))) {
        missing++;
        return;
      }
      const a = new Acc(),
        h = lot.h;
      coat = [];
      const kind = houseRoof(b, a, c, lot, upper, lombard, hip, party);
      forms[kind]++;
      tris += a.tris;
      if (party?.some(Boolean)) partyHouses++;
      const p = kind === 'thatch' ? coat : a['parts'].get(kind === 'shingle' ? 'wood' : 'roof')!;
      assert(p?.length && p.every(Number.isFinite), 'bad covering ' + id);
      const ring = c.map((p) => p.toArray() as P2);
      // The layout intentionally overlaps party walls. Count additional
      // intrusion outside the upper-storey ring, beyond a tile half-width.
      for (const q of neighbours) {
        let max = 0;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i],
            y = p[i + 1],
            z = p[i + 2];
          if (y > h + 0.15 || !inPoly(x, z, q.c) || inPoly(x, z, ring) || distPolyline(x, z, ring, true) < 0.11)
            continue;
          max = Math.max(max, distPolyline(x, z, q.c, true));
        }
        if (max > 0.12) {
          console.log('overlap', id, (q.seed - 1000) / 7919, max.toFixed(3));
          penetrations++;
        }
      }
      const inner: V[] = [];
      for (let i = 0; i < c.length; i++) {
        const a = c[i],
          d = c[(i + 1) % c.length].clone().sub(a);
        const count = Math.max(1, Math.ceil(d.length() / 0.4));
        const inward = new V(-d.y, d.x).normalize().multiplyScalar(Math.sign(ShapeUtils.area(c)));
        for (let j = 0; j < count; j++) {
          const v = a
            .clone()
            .addScaledVector(d, (j + 0.5) / count)
            .addScaledVector(inward, 0.015);
          const top = topAt(p, v);
          if (top < h + 0.05) console.log('low', id, i, j, top - h);
          worst = Math.min(worst, top - h);
          probes++;
          // A second line through the wall thickness. Around acute
          // corners the offset can leave the polygon or cross a return.
          v.addScaledVector(inward, 0.235);
          if (inPoly(v.x, v.y, ring) && distPolyline(v.x, v.y, ring, true) > 0.15) inner.push(v);
        }
      }
      // Sample the game's stone displacement and terrain on the actual
      // triangles. No ideal planar interpolation is assumed after bending.
      const delta = new Vector3();
      for (let j = 0; j < p.length; j += 3) {
        field(p[j], p[j + 1], p[j + 2], 'stone', delta);
        p[j] += delta.x;
        p[j + 2] += delta.z;
        p[j + 1] += delta.y + fastTerrain(p[j], p[j + 2]);
      }
      for (const v of inner) {
        field(v.x, h, v.y, 'stone', delta);
        v.x += delta.x;
        v.y += delta.z;
        const room = topAt(p, v) - h - delta.y - fastTerrain(v.x, v.y);
        if (!(room > 0)) console.log('below after bending', id, room);
        bentMin = Math.min(bentMin, room);
        inside++;
      }
    });
    if (mid) {
      // Orthogonal projection of the far mesh must cover exactly the
      // traced footprint. The previous centroid fan folded on itself.
      const { roofs: p } = lodChunk({
        i: 0,
        j: 0,
        key: 0,
        lots: [l],
        walls: [],
        plots: [],
        towers: [],
        gates: [],
        wells: [],
        holes: [],
        bridges: [],
      });
      let area = 0;
      for (let j = 0; j < p.length; j += 9) {
        const x = p[j],
          z = p[j + 2];
        area += Math.abs((p[j + 3] - x) * (p[j + 8] - z) - (p[j + 6] - x) * (p[j + 5] - z)) * 0.5;
      }
      assert(Math.abs(area - Math.abs(ShapeUtils.area(lot.c))) < 0.01, 'folded distant roof ' + id);
    }
  }
  console.log({ mid, forms, tris, partyHouses, probes, inside, bentMin, missing, penetrations, worst });
  assert.equal(missing, 0, 'bake the new upper-storey outlines');
  assert(Object.values(forms).every((n) => n > 0) && partyHouses > 0);
  assert(bentMin > 0 && inside > 0, 'covering below wall after bending');
  assert(worst > 0.05, 'covering below wall plate');
  assert.equal(penetrations, 0, 'eave intruding into a neighbouring house');
}
