// npx tsx tools/check-roofs.ts
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, DETAIL } from '../src/builder';
import { Acc, coppo, reseedKit } from '../src/arch/kit';
import { tiledGable, tiledLeanTo } from '../src/arch/roof';
import { polyRoof, reseedTown } from '../src/town';
import { FARMS } from '../src/benevento/farmsteads';
import { layoutTown } from '../src/benevento/layout';
import { bake, buildChunk, makeChunks } from '../src/benevento/fabric';
import { field } from '../src/displace';
import { byCourt } from '../src/benevento/trescene';

const visible = new T.MeshBasicMaterial({ side: T.FrontSide });
const up = new T.Vector3(0, 1, 0);
function render(build: (a: Acc, b: Builder) => void, rigid = false) {
  const b = new Builder(),
    a = new Acc();
  b.mode = 'render';
  build(a, b);
  a.flush(b, false, rigid);
  return b;
}
function meshes(b: Builder, m: 'roof' | 'wood' | 'thatch') {
  return (b.parts.get(m) ?? []).map((g) => new T.Mesh(g, visible));
}
let probes = 0,
  tiles = 0,
  hips = 0;
const ray = new T.Raycaster();
function under(parts: T.Mesh[], x: number, z: number, name: string) {
  ray.set(new T.Vector3(x, -100, z), up);
  assert(ray.intersectObjects(parts, false).length, name + ' open at ' + [x, z]);
  probes++;
}

// Each edge must have exactly two owners with opposing winding. Check
// the mouths, skirt and chord as actually uploaded, after displacement.
for (const seg of [2, 3, 4, 5])
  for (const slope of [-1.3, -0.4, 0, 0.75])
    for (const sign of [-1, 1]) {
      const p = new T.Vector3(553, 4, -142),
        end = p.clone().add(new T.Vector3(0, slope * 0.5, 0.5));
      const b = render((a) =>
        coppo(
          a,
          'roof',
          p,
          end,
          new T.Vector3(0, 1, -slope).normalize(),
          new T.Vector3(sign, 0, 0),
          0.108,
          0.069,
          seg,
        ),
      );
      const tile = meshes(b, 'roof');
      const g = tile[0].geometry;
      const pos = g.getAttribute('position');
      const v = (i: number) => new T.Vector3().fromBufferAttribute(pos, g.index?.getX(i) ?? i);
      const edges = new Set<string>();
      const n = g.index?.count ?? pos.count;
      assert.equal(n / 3, 4 * seg);
      const center = new T.Vector3();
      for (let i = 0; i < n; i++) center.add(v(i));
      center.divideScalar(n);
      for (let i = 0; i < n; i += 3) {
        const tri = new T.Triangle(v(i), v(i + 1), v(i + 2));
        assert(tri.getPlane(new T.Plane()).distanceToPoint(center) < 0, 'inward or degenerate tile');
        for (let j = 0; j < 3; j++) {
          const edge = [v(i + j).toArray(), v(i + ((j + 1) % 3)).toArray()].join('|');
          assert(!edges.has(edge), 'duplicate edge');
          edges.add(edge);
        }
      }
      for (const e of edges) assert(edges.has(e.split('|').reverse().join('|')), 'unsealed ' + e);
      under(tile, center.x, center.z, 'coppo');
      tiles++;
    }

const layout = layoutTown();
const chunks = [...makeChunks(layout, []).values()];
const lots = chunks.flatMap((c) => c.lots);
for (const mid of [false, true]) {
  DETAIL.mid = mid;
  // The streamed renderer sorts positions and UVs together. Measure
  // the chart after sorting, on real pitched and displaced farm roofs.
  const farms = chunks.filter((c) => c.plots.some((p) => p.farm));
  assert.equal(farms.length, FARMS.length);
  for (const c of farms) {
    const b = new Builder();
    b.mode = 'render';
    buildChunk(b, c);
    const coat = bake(b, c).find((part) => part.m === 'thatch');
    assert(coat?.uv);
    assert.equal(coat.uv.length, (coat.pos.length / 3) * 2);
    let worst = 1;
    for (let i = 0; i < coat.pos.length / 3; i++) {
      const j = i % 3 === 2 ? i - 2 : i + 1;
      const p = new T.Vector3().fromArray(coat.pos, 3 * i);
      const length = p.distanceTo(new T.Vector3().fromArray(coat.pos, 3 * j));
      const u = new T.Vector2().fromArray(coat.uv, 2 * i);
      const chart = u.distanceTo(new T.Vector2().fromArray(coat.uv, 2 * j));
      worst = Math.max(worst, chart / length, length / chart);
    }
    console.log(c.plots.find((p) => p.farm)?.farm, mid ? 'mid' : 'near', 'maximum stretch', worst.toFixed(2));
    assert(worst < 1.4);
  }
  for (const style of ['lean', 'gable', 'shingles', 'thatch']) {
    reseedKit(12);
    const b = render((a, b) => {
      if (style === 'lean') tiledLeanTo(a, 8, 5, 6, 3, 0, 0, 0);
      else
        tiledGable(b, a, 7.55, 4.25, 1.74, 0, 4, 0, 0, 0.5, {
          thatch: style === 'thatch',
          shingle: style === 'shingles',
          smoke: style === 'gable',
          gableMat: null,
          sag: 0.17,
        });
    });
    // At a rolled eave the straw returns under the edge of the boards.
    const parts = [...meshes(b, 'wood'), ...meshes(b, 'thatch')];
    for (let i = -25; i <= 25; i++)
      for (let j = -15; j <= 15; j++) under(parts, i * 0.15 + 0.004, j * 0.15 + 0.01, style);
  }

  // A silhouette from across the ridge must have no sky slit between
  // the highest visible point and the body of the roof, including LOD.
  for (const thatch of [true, false]) {
    reseedKit(1234);
    const b = render(
      (a, b) =>
        tiledGable(b, a, 6, 4.6, 2.06, 0, 2.34, 0, 0, 0.44, {
          thatch,
          shingle: !thatch,
          gableMat: null,
          sag: 0.17,
        }),
      true,
    );
    const parts = [...b.parts.values()].flat().map((g) => new T.Mesh(g, visible));
    if (thatch) assert(b.parts.has('thatch') && !b.parts.has('roof'));
    for (let i = -6; i <= 6; i++) {
      let sky = false;
      for (let y = 3.96; y < 5.35; y += 0.025) {
        ray.set(new T.Vector3(0.4 * i + 0.017, y, 6), new T.Vector3(0, 0, -1));
        const hits = ray.intersectObjects(parts, false);
        if (!hits.length) sky = true;
        else assert(!sky, 'Detached crest ' + [thatch, mid, i, y]);
        probes++;
      }
    }
  }

  // Trace just inside each real roof edge at player-facing eaves.
  for (const l of lots) {
    if (
      l.form === 'ruin' ||
      l.explore ||
      l.c.length === 4 ||
      !byCourt((l.c[0][0] + l.c[1][0]) / 2, (l.c[0][1] + l.c[1][1]) / 2)
    )
      continue;
    const c = l.c.map((p) => new T.Vector2(...p));
    reseedKit(l.seed + 1);
    reseedTown(l.seed);
    const b = render((a, b) => polyRoof(b, c, l.h, 0.565, 0.42, a, 0.37, 3, !!l.front));
    const parts = meshes(b, 'wood');
    const sign = Math.sign(T.ShapeUtils.area(c));
    for (let i = 0; i < c.length; i++) {
      const p = c[i],
        q = c[(i + 1) % c.length],
        d = q.clone().sub(p);
      if (d.length() < 1) continue;
      const normal = new T.Vector2(d.y, -d.x).normalize().multiplyScalar(sign);
      for (const t of [0.25, 0.5, 0.75]) {
        const v = p.clone().lerp(q, t).addScaledVector(normal, 0.18);
        // Probe in the displaced frame. A house can lean farther than
        // its entire overhang by the time we reach the top storey.
        const delta = field(v.x, l.h - 0.23, v.y, 'stone', new T.Vector3());
        under(parts, v.x + delta.x, v.y + delta.z, 'hip ' + l.seed);
      }
    }
    hips++;
  }
}
assert(hips > 0);
console.log({ tiles, hips, probes });
