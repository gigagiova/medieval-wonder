import assert from 'node:assert/strict';
import { ResolutionController } from '../src/resolution';
import { PIXELS, SIDE, decodeTile, slot } from '../src/light-grid';

function sequence(count: number, seconds: number, cpu: number, stall = false) {
  const scale = new ResolutionController();
  let ratio = 1;
  for (let i = 0; i < count; i++) ratio = scale.sample(ratio, 1.5, stall && i === 10 ? 0.5 : seconds, cpu);
  return ratio;
}
assert.equal(sequence(20, 1 / 60, 0.005, true), 1);
assert.equal(sequence(20, 1 / 30, 0.029), 1);
assert.equal(sequence(20, 1 / 30, 0.005), 0.88);
assert.equal(sequence(20, 0.054, 0.006), 0.75);
assert.equal(sequence(60, 1 / 60, 0.004), 1.1);

// Isolated hitches, CPU-bound frames and time in a menu must not trigger
// the sustained-overload response. At 10 fps the second reduction should
// land in 1.6 seconds instead of waiting eight seconds.
assert.equal(sequence(7, .1, .005), 1);
assert.equal(sequence(8, .1, .005), .75);
assert.equal(sequence(16, .1, .005), .5625);
assert.equal(sequence(120, .1, .08), 1);
const interrupted = new ResolutionController();
for (let i=0; i<7; i++) interrupted.sample(1,1.5,.1,.005);
interrupted.reset();
assert.equal(interrupted.sample(1,1.5,.1,.005),1);
let scale = 1.5;
for (let i=0; i<60; i++) scale=interrupted.sample(scale,1.5,.1,.005);
assert.equal(scale,.55);
for (let i=0; i<1200; i++) scale=interrupted.sample(scale,1.5,1/60,.005);
assert.equal(scale,1.5);

const n = PIXELS * PIXELS;
assert.throws(() => decodeTile(new Uint8Array(n)));
const raw = new Uint8Array(8 * n);
for (let c = 0; c < 4; c++) {
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const v = (i * (101 + c)) & 65535,
      off = c * 2 * n + i;
    raw[off] = v - prev;
    raw[off + n] = (v - prev) >> 8;
    prev = v;
  }
}
const out = decodeTile(raw);
for (let i = 0; i < n; i++) {
  const src = (PIXELS - 1 - Math.floor(i / PIXELS)) * PIXELS + (i % PIXELS);
  for (let c = 0; c < 4; c++) assert.equal(out[i * 4 + c], (src * (101 + c)) & 65535);
}
for (let origin = -37; origin <= 37; origin++) {
  const slots = new Set<number>();
  for (let i = 0; i < SIDE; i++) {
    slots.add(slot(i + origin));
    assert.equal(slot(i + slot(origin)), slot(i + origin));
    assert.equal(slot(SIDE - i - 1 + slot(-origin)), slot(-origin - i - 1));
  }
  assert.equal(slots.size, SIDE);
}
console.log('Tile decoding, wrapped coordinates and resolution pacing passed.');
