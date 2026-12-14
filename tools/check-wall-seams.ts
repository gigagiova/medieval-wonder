// npx tsx tools/check-wall-seams.ts [--town]
// Check the actual world-space buffers independently of the kit's winding
// repair. Count only edges shared by two faces. A doorway, a free edge or
// a junction of multiple shells does not tell us which side faces out.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, DETAIL } from '../src/builder';
import { setTessScale } from '../src/displace';
import { buildLandmarks, initLayout } from '../src/world';
import { makeChunks, buildChunk } from '../src/benevento/fabric';
import { removeCollapsedFaces } from '../src/benevento/face-cleanup';
import type { MatName } from '../src/materials';
import { flipCorners, masonryFlips } from '../src/arch/winding';
import { Acc } from '../src/arch/kit';

// A small reversed lip should turn, the adjoining broad course should
// stay put, and a second pass must not make any more changes.
const base = [0,0,0, 1,0,0, 0,1,0];
const lip = [0,0,0, 1,0,0, 0,-0.1,0];
const joint = new Map<MatName, number[]>([['brick', base.slice()], ['marble', lip.slice()]]);
const flips = masonryFlips(joint);
assert.deepEqual(flips, new Map([['marble', [0]]]));
const uv = new Float32Array([0, 1, 2, 3, 4, 5]);
flipCorners(uv, 2, flips!.get('marble')!);
assert.deepEqual([...uv], [0, 1, 4, 5, 2, 3]);
const triangle = new Float32Array(lip);
flipCorners(triangle, 3, flips!.get('marble')!);
joint.set('marble', [...triangle]);
assert.deepEqual(joint.get('brick'), base);
assert.deepEqual(triangle, new Float32Array([0,0,0, 0,-0.1,0, 1,0,0]));
assert.equal(masonryFlips(joint), undefined);
assert.equal(masonryFlips(new Map([['brick', base]])), undefined);
assert.equal(masonryFlips(new Map([['brick', [...base, ...lip, 1,0,0, 0,0,0, 0,0,1]]])), undefined);

// The collision pack must have identical coordinates and order whether
// the renderer loads precompiled surfaces or builds them from scratch.
function sample(baked: boolean) {
  const b = new Builder(), acc = new Acc();
  if (baked) b.bakedCells = [];
  const a = new T.Vector3(), c = new T.Vector3(1,0,0);
  acc.tri('brick', a, c, new T.Vector3(0,1,0));
  acc.tri('marble', a, c, new T.Vector3(0,-0.1,0));
  acc.flush(b, true, true);
  return b;
}
const live = sample(false), baked = sample(true);
assert.equal(live.colliders.length, 2);
assert.deepEqual(live.colliders.map(g => g.attributes.position.array), baked.colliders.map(g => g.attributes.position.array));
assert.notDeepEqual(live.parts.get('marble')![0].attributes.position.array, live.colliders[1].attributes.position.array);

const walls = new Set<MatName>([
  'stone', 'bigstone', 'block', 'brick', 'rubble', 'plaster', 'marble', 'carvedMarble',
  'limestone', 'granite', 'reticulate', 'curtain', 'slab', 'votive',
]);
let faces = 0, conflicts = 0;
function inspect(b: Builder, label: string) {
  removeCollapsedFaces(b);
  const vertices = new Map<string, number>();
  const edges = new Map<number, number>();
  const wrong = new Map<number, { name: string; from: T.Vector3; to: T.Vector3 }>();
  const materials: MatName[] = [];
  function vertex(x: number, y: number, z: number) {
    const key = x + ',' + y + ',' + z;
    const id = vertices.get(key);
    if (id !== undefined) return id;
    vertices.set(key, vertices.size);
    return vertices.size - 1;
  }
  function edge(a: number, c: number, face: number, p: ArrayLike<number>, i: number) {
    const key = Math.min(a, c) * 2**26 + Math.max(a, c);
    const prev = edges.get(key);
    if (prev === undefined) {
      edges.set(key, a < c ? face : -face);
      return;
    }
    // Zero marks a second use. A third use invalidates the pair.
    edges.set(key, 0);
    if (!prev) { wrong.delete(key); return; }
    const m = materials[Math.abs(prev)-1], n = materials[face-1];
    // Include joins to clay and gilded bands, exclude standalone pottery.
    if ((prev > 0) === (a < c) && (walls.has(m) || walls.has(n))) {
      const j = i % 9 === 6 ? i - 6 : i + 3;
      wrong.set(key, { name: m + '/' + n, from: new T.Vector3().fromArray(p, i), to: new T.Vector3().fromArray(p, j) });
    }
  }
  for (const [m, geos] of b.parts) {
    if (!walls.has(m) && m !== 'clay' && m !== 'gilt') continue;
    for (const g of geos) {
      const p = g.attributes.position.array;
      assert(!g.index && p.length % 9 === 0);
      for (let i = 0; i < p.length; i += 9) {
        const x = vertex(p[i], p[i+1], p[i+2]);
        const y = vertex(p[i+3], p[i+4], p[i+5]);
        const z = vertex(p[i+6], p[i+7], p[i+8]);
        const f = materials.push(m);
        edge(x, y, f, p, i);
        edge(y, z, f, p, i+3);
        edge(z, x, f, p, i+6);
      }
    }
  }
  assert(vertices.size < 2**26);
  // Independently extruded gables can meet the top of a wall to within
  // one float32 rounding step. A third, opposing edge makes this a
  // junction, not a reversed pair. This tolerance never moves a vertex.
  if (wrong.size) {
    const from = new T.Vector3(), to = new T.Vector3();
    for (const [m, geos] of b.parts) if (walls.has(m)) for (const g of geos) {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length && wrong.size; i += 3) {
        from.fromArray(p, i);
        to.fromArray(p, i % 9 === 6 ? i - 6 : i + 3);
        for (const [key, pair] of wrong) {
          if (from.distanceToSquared(pair.to) < 1e-8 && to.distanceToSquared(pair.from) < 1e-8)
            wrong.delete(key);
        }
      }
    }
  }
  faces += materials.length;
  conflicts += wrong.size;
  if (wrong.size) console.log(label, wrong.size, [...wrong.values()].slice(0, 3));
  b.parts.clear();
}

const { lay, holes } = initLayout();
const b = new Builder();
b.mode = 'render';
let label = 'initial';
await buildLandmarks(new T.Scene(), b, async (next) => {
  inspect(b, label);
  label = next;
}, { reliefs: false });
inspect(b, label);
console.log('Landmarks', { faces, conflicts });
if (process.argv.includes('--town')) {
  let chunks = 0;
  for (const it of makeChunks(lay, holes).values()) {
    if (!(it.lots.length || it.bridges.length || it.plots.length || it.wells.length ||
      it.walls.length || it.towers.length || it.gates.length || it.west?.length ||
      it.crossings?.length || it.cellarulo)) continue;
    for (const mid of [false, true]) {
      DETAIL.mid = mid;
      setTessScale(mid ? 5 : 1.9);
      const chunk = new Builder();
      chunk.mode = 'render';
      buildChunk(chunk, it);
      inspect(chunk, [it.i, it.j, mid ? 'mid' : 'near'].join(','));
    }
    if (++chunks % 100 === 0) console.log({ chunks, faces, conflicts });
  }
  console.log('Total', { chunks, faces, conflicts });
}
assert.equal(conflicts, 0, 'inconsistent wall winding');
