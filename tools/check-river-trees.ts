// npx tsx tools/check-river-trees.ts
// Test the finished forest against the renderer, independently of the
// placement filter. Include the separate forest around Ponte Fratto.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import * as T from 'three';
import { loadForest } from '../src/forest';
import { loadProps } from '../src/props';
import { buildWorld } from '../src/world';
import { fastTerrain } from '../src/displace';
import { riverAt } from '../src/benevento/geo';

globalThis.Worker = class {} as typeof Worker;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 }) as ImageBitmap;
T.TextureLoader.prototype.loadAsync = async () => new T.Texture();
await Promise.all([loadForest(), loadProps()]);
const scene = new T.Scene();
await buildWorld(scene, undefined, { compile: () => {} });
const rivers = scene.children.filter(m => m.userData.river);
const forests = scene.children.filter(m => m.name === 'forest');
assert(forests.length >= 2 && rivers.length > 0, 'Missing forest or river geometry');

const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
function submerged(x: number, z: number) {
  ray.ray.origin.set(x, 100, z);
  const hit = ray.intersectObjects(rivers, false)[0];
  return hit && hit.point.y >= fastTerrain(x,z) - .001;
}

let checked = 0, onBank = 0;
for (const group of forests) {
  const field = group.userData.trees;
  for (let i = 0; i < field.kind.length; i++) {
    const k = field.kind[i], kind = field.kinds[k];
    if (kind.cover) continue;
    checked++;
    const x = field.pos[i*3], z = field.pos[i*3+2];
    const reach = riverAt(x,z,100);
    if (!reach) continue;
    const tree = field.treeDef(k);
    const radius = tree.trunk * field.scale[i] * (kind.breadth ?? 1);
    const label = tree.id + ' at ' + x + ', ' + z;
    assert(reach.d > reach.w/2 + radius, 'In the mapped channel: ' + label);
    assert(!submerged(x,z), 'Submerged trunk: ' + label);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      assert(!submerged(x + radius*Math.cos(a), z + radius*Math.sin(a)), 'Wet trunk edge: ' + label);
    }
    if (reach.d < reach.w/2 + 20) onBank++;
  }
}
assert(onBank > 0, 'No surviving trees on dry banks');
console.log(checked, 'trees checked against', rivers.length, 'water meshes,', onBank, 'near-bank trees retained');
