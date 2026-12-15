// See docs/house-roofs.md. straight-skeleton is only used offline.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ShapeUtils, Vector2 } from 'three';
import { layoutTown } from '../src/benevento/layout';
import { makeChunks, toLot } from '../src/benevento/fabric';
import { buildHouse, reseedTown } from '../src/town';
import { Builder, DETAIL } from '../src/builder';
import { roofKey, fitsGable } from '../src/arch/hips';
import { reseedKit } from '../src/arch/kit';
import { reseedShapes } from '../src/shapes';

const chunks = [...makeChunks(layoutTown(), []).values()];
// The CGAL wrapper expects a web global during its initialisation.
Object.assign(globalThis, { window: {}, self: globalThis });
const { SkeletonBuilder } = createRequire(import.meta.url)('straight-skeleton');
await SkeletonBuilder.init();
const plans: Record<string, number[][][]> = {};
function bake(ring: Vector2[]) {
  const c = ShapeUtils.area(ring) < 0 ? [...ring].reverse() : ring;
  const n = c.length;
  const outline = c.concat(c[0]).map((p) => p.toArray());
  const skeleton = SkeletonBuilder.buildFromPolygon([outline]);
  assert(skeleton, JSON.stringify(outline));
  const { vertices, polygons }: { vertices: number[][]; polygons: number[][] } = skeleton;
  const nodes = vertices.slice(n).map((node) => node.map((v) => Math.round(v * 1000)));
  // CGAL lists the ending vertex first, then the nodes, then the start.
  polygons.sort((a, b) => a.at(-1)! - b.at(-1)!);
  assert(polygons.length === n && polygons.every((f, i) => f.at(-1) === i && f[0] === (i + 1) % n));
  const faces = polygons.map((f) => f.slice(1, -1));
  plans[roofKey(c)] = [nodes, faces];
}

const b = new Builder();
b.mode = 'collide';
b.bakedCells = [];
b.add = () => {};
DETAIL.mid = true;
for (const l of chunks.flatMap((c) => c.lots)) {
  if (l.explore || l.form === 'ruin') continue;
  const lot = toLot(l);
  if (fitsGable(lot.c) && !l.form && !l.party) continue;
  // The far mesh omits projecting upper floors.
  bake(lot.c);
  reseedTown(l.seed);
  reseedKit(l.seed + 1);
  reseedShapes(l.seed + 2);
  buildHouse(b, lot, (_b, _a, ring) => {
    if (ring !== lot.c) bake(ring);
  });
}
console.log(Object.keys(plans).length, 'hipped roof plans');
writeFileSync('src/benevento/roof-lines.json', JSON.stringify(plans).replaceAll(']],"', ']],\n"') + '\n');
