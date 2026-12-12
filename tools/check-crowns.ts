// npx tsx tools/check-crowns.ts
// Check topology after batching and deformation, including both sides of
// doorways, the rolled arris, and material boundaries in the same wall.
import assert from 'node:assert/strict';
import { Vector3, type BufferGeometry } from 'three';
import { groundBump } from '../src/displace';
import { Builder, DETAIL, rng } from '../src/builder';
import { Acc } from '../src/arch/kit';
import { fragment } from '../src/arch/remains';
import { houseRow, traianaRooms, type Remnant } from '../src/benevento/remains';
import { ruinGeo } from '../src/shapes';

let walls = 0, triangles = 0;
function verify(parts: BufferGeometry[], buried = false, door = 0) {
  const edges = new Map<string, number>();
  for (const g of parts) {
    const { position: p, normal: n } = g.attributes;
    assert(n.array.every(Number.isFinite));
    const count = g.index?.count ?? p.count;
    const point = (i: number) => new Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i) : i);
    for (let i = 0; i < count; i += 3) {
      const v = [point(i), point(i + 1), point(i + 2)];
      const face = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
      assert(face.lengthSq() > 1e-16);
      const keys = v.map(q => q.toArray().join(','));
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        if (buried && [v[k], v[j]].every(q => q.y < groundBump(q.x, q.z) - 0.02)) continue;
        const key = keys[k] + '/' + keys[j];
        assert(!edges.has(key), 'double face or incorrect winding at ' + key);
        edges.set(key, 1);
      }
      // Synthetic front walls below are centred at x=0. Nothing should
      // bridge the opening, except the lintel above eye height.
      if (door) assert(v.every(q => q.y > 1.75) ||
        v.every(q => q.x > door / 2 - .27) || v.every(q => q.x < .27 - door / 2));
      triangles++;
    }
  }
  for (const k of edges.keys()) assert(edges.has(k.split('/').reverse().join('/')), 'crack at ' + k);
  walls++;
}

const plan = traianaRooms();
const rand = rng(4065);
for (let i = 0; i < 12; i++) houseRow(plan, i * 10, 2, Math.PI * rand(), 3.1 + 3 * rand(), 3 + 4 * rand(), 2, rand);
function test(w: Remnant, checkDoor = false) {
  const b = new Builder(), a = new Acc();
  b.mode = 'render';
  b.absY = 0;
  fragment(b, a, w);
  a.flush(b);
  b.parts.delete('wood');
  verify(Array.from(b.parts.values()).flat(), true, checkDoor ? w.open : 0);
}
for (const mid of [false, true]) {
  DETAIL.mid = mid;
  for (const w of plan.ruins) test(w);
  for (const lintel of [false, true]) {
    test({ x: 0, z: 0, ry: 0, L: 4.65, h: 2.8, open: 1.45, brick: true, profile: 'front', lintel }, true);
  }
  test({ x: 0, z: 0, ry: 0, L: 5.4, h: 1.1, open: 0, brick: true, profile: 'boundary' });
}
DETAIL.mid = false;
for (const L of [1.4, 4.6, 9.2]) for (const h of [.4, 1.6, 7.2]) {
  for (const jag of [.1, .55, .9]) verify([ruinGeo(L, h, .6, jag)]);
}
console.log('Checked', walls, 'wall meshes and', triangles, 'triangles');
