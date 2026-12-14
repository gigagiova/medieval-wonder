// npx tsx tools/check-pons.ts
import assert from 'node:assert/strict';
import { FrontSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder } from '../src/builder';
import { PONS, ponsLeprosus } from '../src/benevento/pons';

const b = new Builder();
ponsLeprosus(b);
const bed = new MeshBVH(mergeGeometries(b.parts.get('soil')!));
const turf = new MeshBVH(mergeGeometries(b.parts.get('ground')!));
const surface = new MeshBVH(mergeGeometries([...b.parts.values()].flat()));
const floor = new MeshBVH(mergeGeometries(b.colliders));
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
let samples = 0, maxGap = 0;
// Check the bedding independently so even a seam hidden by a stone is covered.
for (let s = PONS.rampNE + .05; s < PONS.rampSW; s += .10) {
  for (let w = -2.55; w <= 2.55; w += .15) {
    const [x, z] = PONS.at(s, w);
    ray.origin.set(x, PONS.deckY(s) + 1, z);
    const hit = (tree: MeshBVH) => tree.raycastFirst(ray, FrontSide, 0, 1.1);
    const base = hit(bed), paving = hit(surface), walk = hit(floor);
    assert(base && paving && walk, 'Missing bridge surface at ' + [s, w]);
    assert(!hit(turf), 'Terrain shader on deck at ' + [s, w]);
    const gap = Math.abs(paving.point.y - walk.point.y);
    assert(gap < .05, 'Paving too far from walk surface at ' + [s, w, gap]);
    maxGap = Math.max(gap, maxGap);
    samples++;
  }
}
console.log({ samples, maxGap });
