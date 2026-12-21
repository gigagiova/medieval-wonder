// npx tsx tools/player-motion.ts
// Exercise the production controller against a real BVH, without a renderer.
import { strict as assert } from 'node:assert';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const target = { addEventListener() {} };
const stub = { ...target, style: {}, classList: { remove() {} } };
Object.assign(globalThis, {
  ...target,
  location: { search: '' },
  matchMedia: () => ({ matches: false }),
  document: { ...target, getElementById: () => stub },
});
if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {} });
const { Player } = await import('../src/player');
function walker(geo: T.BufferGeometry, x = 0, y = 1.95) {
  const p = new Player(
    new T.Mesh(geo),
    new T.Vector3(x, y, 0),
    new T.PerspectiveCamera(),
    stub as unknown as HTMLElement,
  );
  for (let i = 0; i < 45; i++) p.update(1 / 60);
  assert.ok(p.onGround, 'spawn settles');
  return p;
}

for (const fps of [20, 60, 120]) {
  for (const degrees of [-48, -38, -14, 0, 14, 38, 48]) {
    const angle = (degrees * Math.PI) / 180;
    const ramp = new T.PlaneGeometry(100, 12, 80, 8).rotateX(-Math.PI / 2).rotateZ(angle);
    const p = walker(ramp);
    const home = p.pos.clone();
    for (let i = 0; i < 3 * fps; i++) p.update(1 / fps);
    assert.ok(p.pos.distanceTo(home) < 0.0001, 'no idle drift');
    p.keys.add('KeyD');
    for (let i = 0; i < fps * 2; i++) {
      p.update(1 / fps);
      assert.ok(p.onGround, 'feet stay on ramp');
    }
    const walked = p.pos.distanceTo(home);
    assert.ok(walked > 8.17 && walked < 8.7, `${walked} m walked on ${degrees}° at ${fps} Hz`);
    const stop = p.pos.clone();
    p.keys.clear();
    for (let i = 0; i < fps; i++) p.update(1 / fps);
    assert.ok(p.pos.distanceTo(stop) < 0.18 && p.vel.length() === 0, 'short braking distance');
    const rest = p.pos.clone();
    for (let i = 0; i < fps; i++) p.update(1 / fps);
    assert.ok(p.pos.distanceTo(rest) < 0.0001, 'no downhill creep');
  }
}

const box = (width: number, height: number, x: number, top: number) =>
  new T.BoxGeometry(width, height, 6).translate(x, top - height / 2, 0);
const stairs = walker(
  mergeGeometries([box(10, 1, 0, 0), box(0.45, 0.2, 1, 0.2), box(0.45, 0.4, 1.45, 0.4), box(1.2, 0.6, 2.275, 0.6)]),
);
for (const key of ['KeyD', 'KeyA']) {
  stairs.keys.add(key);
  for (let i = 0; i < 34; i++) {
    stairs.update(1 / 60);
    assert.ok(stairs.onGround, 'continuous stair support');
  }
  stairs.keys.clear();
  assert.ok(Math.abs(stairs.pos.y - (key === 'KeyD' ? 2.25 : 1.65)) < 0.001, 'stairs traversed');
}
const wall = walker(mergeGeometries([box(50, 1, 0, 0), box(0.2, 3, 2, 3)]));
wall.keys.add('KeyD');
for (let i = 0; i < 180; i++) wall.update(1 / 60);
assert.ok(Math.abs(wall.pos.x - 1.55) < 0.001 && wall.onGround, 'no wall climbing');
wall.keys.clear();
wall.keys.add('Space');
wall.update(1 / 60);
wall.keys.clear();
assert.ok(!wall.onGround && wall.vel.y > 0, 'jump detaches from ground');
for (let i = 0; i < 60; i++) wall.update(1 / 60);
assert.ok(wall.onGround && Math.abs(wall.pos.y - 1.65) < 0.001, 'jump lands');
const lintel = walker(mergeGeometries([box(12, 1, 0, 0), box(4, 0.2, 3, 0.2), box(4, 0.2, 3, 2.08)]));
lintel.keys.add('KeyD');
for (let i = 0; i < 45; i++) lintel.update(1 / 60);
assert.ok(lintel.pos.x < 1 && lintel.onGround, 'no stepping up through a low lintel');
lintel.keys.clear();
lintel.keys.add('KeyA');
for (let i = 0; i < 30; i++) lintel.update(1 / 60);
assert.ok(lintel.pos.x < 0, 'can back away from lintel');

const drop = walker(mergeGeometries([box(2, 1, 0, 0), box(20, 1, 0, -1.5)]));
drop.keys.add('KeyD');
let airborne = 0;
for (let i = 0; i < 90; i++) {
  drop.update(1 / 60);
  if (!drop.onGround) airborne++;
}
assert.ok(airborne > 15 && drop.onGround && Math.abs(drop.pos.y - 0.15) < 0.001, 'large drops are not steps');

const crossSlope = walker(new T.PlaneGeometry(40, 40, 60, 60).rotateX(-Math.PI / 2).rotateZ(0.55));
crossSlope.keys.add('KeyW');
crossSlope.keys.add('ShiftLeft');
for (let i = 0; i < 60; i++) crossSlope.update(1 / 60);
assert.ok(Math.abs(crossSlope.pos.x) < 0.0001 && crossSlope.pos.z < -5.5, 'no drift running across slope');
console.log('Player motion passed for 21 ramp/frame-rate combinations, stairs, walls and jumps.');

const { HouseWalker } = await import('../src/home/walker');
const { Thumbstick } = await import('../src/joystick');
const { EYE, WALK_FOV } = await import('../src/first-person');
const stick = new Thumbstick(stub as unknown as HTMLElement, stub as unknown as HTMLElement);
function room(solids: number[][] = []) {
  const camera = new T.PerspectiveCamera(WALK_FOV);
  camera.position.y = EYE;
  return new HouseWalker(camera, stick, solids);
}

for (const fps of [20, 60, 120]) {
  for (const keys of [['KeyW'], ['ArrowLeft', 'KeyW'], ['ShiftRight', 'KeyW']]) {
    const street = walker(new T.PlaneGeometry(30, 30).rotateX(-Math.PI / 2));
    const house = room();
    const steps: boolean[][] = [[], []];
    for (const [index, p] of [street, house].entries()) {
      p.onStep = run => steps[index].push(run);
      keys.forEach(key => p.keys.add(key));
    }
    for (let i = 0; i < fps; i++) {
      for (const p of [street, house]) {
        if (i === fps / 4) p.look(78, -21, true);
        if (i === fps * 0.45) p.keys.clear();
        p.update(1 / fps);
      }
      assert.ok(street.pos.distanceTo(house.pos) < 1e-6, 'same stride and braking distance');
      assert.ok(Math.abs(street.bob - house.bob) < 1e-6, 'same head movement');
      assert.equal(house.yaw, street.yaw);
      assert.equal(house.pitch, street.pitch);
    }
    assert.deepEqual(steps[0], steps[1]);
    assert.ok(steps[1].length && house.vel.lengthSq() === 0);
  }
}
const table = room([[-2, -2, 2, -1]]);
stick.y = 1;
stick.run = true;
for (let i = 0; i < 20; i++) table.update(0.05);
assert.ok(table.pos.z >= -1 && table.pos.z < -0.93 && table.vel.z === 0, 'run stops at furniture');
table.resetInput();
assert.equal(stick.y, 0);
assert.equal(table.bob, 0);
console.log('House and street agree on turns, walking, running, braking and steps at 20, 60 and 120 Hz.');

for (const fps of [20, 60, 120]) {
  const diagonal = walker(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2));
  diagonal.keys.add('KeyW');
  diagonal.keys.add('KeyD');
  diagonal.pitch = .17;
  for (let i = 0; i < fps * 2; i++) {
    const yaw = diagonal.yaw;
    diagonal.update(1 / fps);
    assert.ok(Math.abs(diagonal.yaw - yaw) <= 2.46/fps, 'bounded pan speed');
    assert.ok(Math.abs(diagonal.pos.x + diagonal.pos.z) < 1e-6, 'held diagonal never curves');
  }
  assert.ok(Math.abs(diagonal.yaw + Math.PI/4) < .02, 'looks along diagonal');
  assert.equal(diagonal.pitch,.17);
  diagonal.resetInput();
  diagonal.keys.add('KeyS');
  const stop = diagonal.yaw;
  for (let i=0; i<fps; i++) diagonal.update(1/fps);
  assert.equal(diagonal.yaw,stop,'backpedal preserves the view');

  const analog = room();
  analog.yaw = Math.PI - .04;
  stick.x = -.52;
  for (let i=0; i<fps; i++) analog.update(1/fps);
  assert.ok(Math.abs(analog.yaw - (1.5*Math.PI - .04)) < .12,'turn takes the short way past pi');
  analog.look(94,8,true);
  const manual = analog.yaw;
  for (let i=0; i<fps/2; i++) analog.update(1/fps);
  assert.equal(analog.yaw,manual,'manual look has priority');
  analog.resetInput();
  for (let i=0; i<fps; i++) analog.update(1/fps);
  assert.equal(analog.yaw,manual,'no pending pan when stopping');

  const blocked = room([[.01,-2,2,2]]);
  stick.x = 1;
  for (let i=0; i<fps; i++) blocked.update(1/fps);
  assert.equal(blocked.yaw,0,'no turn into a wall while blocked');
  blocked.resetInput();
}
console.log('Camera follow, held heading, manual override and backpedalling passed.');
