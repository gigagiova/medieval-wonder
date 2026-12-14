// node --import tsx tools/check-domus.ts
import assert from 'node:assert/strict';
import { collection } from '../src/home/collection';
import { atHome, home } from '../src/home/site';
import { layoutTown } from '../src/benevento/layout';
import { planFront } from '../src/arch/dress';
import { reseedKit, R } from '../src/arch/kit';

const entries = Object.values(collection).flat();
assert.equal(entries.length, 25);
assert.equal(new Set(entries.map((e) => e[0])).size, entries.length);
for (const [id, ...copy] of entries) {
  assert(
    copy.every((text) => text.trim().length > 0),
    id,
  );
  assert.notEqual(copy[2], copy[3], id);
}
const lot = layoutTown().lots.find((l) => l.id === 59)!;
assert(lot.front && !lot.explore);
const { a, b, out } = lot.front;
const seed = 1000 + lot.id * 7919;
assert(!planFront(lot.front, lot.street ?? 2, lot.h, seed).stair);
assert(Math.abs(out.x - home.nx) < 0.001 && Math.abs(out.y - home.nz) < 0.001);
// Follow arch/facade.ts through the ground-floor opening for this front.
reseedKit(seed + 1);
R(0.5, 0.72);
const width = R(0.92, 1.22);
const u = R(0.55, a.distanceTo(b) - 0.55 - width) + width / 2;
const door = a.clone().addScaledVector(b.clone().sub(a).normalize(), u);
assert(Math.hypot(door.x - home.x, door.y - home.z) < 0.01);
assert(atHome(door.x + 2.5 * out.x, door.y + 2.5 * out.y));
assert(!atHome(door.x - out.x, door.y - out.y));
assert(!atHome(door.x + 4 * out.x, door.y + 4 * out.y));
console.log('25 bilingual memories and the threshold on lot 59 checked.');
