// node --import tsx tools/check-cartography.ts
import assert from 'node:assert/strict';
import { fitSheet, mapRivers, sheet } from '../src/cartography';
import { dragSheet, mapGestures } from '../src/map-gestures';
import { distPolyline, RIVERS } from '../src/benevento/geo';
import { ROADS, SITES } from '../src/benevento/sites';
import { westSites } from '../src/benevento/west';
import { rng } from '../src/builder';
import { cellarulo, pottersWay } from '../src/benevento/cellarulo-plan';
import { cellaruloBeds } from '../src/benevento/cellarulo-streets';
import { footingLayout, fringeInk } from '../src/benevento/fringe-plan';
import { romanAxes } from './benevento/roman-axes';

// The solid direction overlay must never repaint an abandoned street.
// Keep the working route visible when it shares a junction with both.
const directions = romanAxes([
  { type: 'lane', id: 'platea', title: 'Appia', pts: [[0, 0], [100, 0]] },
  { type: 'track', id: 'pottersWay', title: 'Gate route', kind: 'gate-route', pts: pottersWay },
  { type: 'track', id: 'long', title: 'Old street', kind: 'old-axis', pts: [pottersWay[2], [-765, -306]] },
  { type: 'track', id: 'cross', title: 'Old crossing', kind: 'old-cross', pts: [pottersWay[2], [-733, -220]] },
]);
assert.deepEqual(directions.parallel.filter(([a]) => a[0] < -470), pottersWay.slice(1).map((b,i) => [pottersWay[i], b]));
assert.equal(directions.transverse.length, 0);

let views = 0;
for (const [w, h] of [
  [390, 844],
  [844, 390],
  [1536, 942],
  [3440, 1440],
  [5120, 2880],
]) {
  for (const max of [5, 32])
    for (const x of [-1e5, 0, 1e5])
      for (const z of [-1e5, 0, 1e5])
        for (const zoom of [0, 0.01, 0.5529, 1.2, 100]) {
          const v = fitSheet(x, z, zoom, w, h, max);
          assert(v.x - w / (2 * v.k) >= sheet.x0 && v.x + w / (2 * v.k) <= sheet.x1);
          assert(v.z - h / (2 * v.k) >= sheet.z0 && v.z + h / (2 * v.k) <= sheet.z1);
          assert.deepEqual(fitSheet(v.x, v.z, v.k, w, h, max), v);
          // One and two fingers moving in parallel must preserve scale.
          for (const span of [0, 100]) {
            const start = { view: v, contact: { x: 110, y: 200, span } };
            for (const d of [-10, 10]) {
              const pan = dragSheet(start, { x: 110+d, y: 200-d, span }, w, h, max);
              const expected = fitSheet(v.x-d/v.k, v.z+d/v.k, v.k, w, h, max);
              assert.equal(pan.k, v.k);
              assert(Math.hypot(pan.x-expected.x, pan.z-expected.z)<1e-8);
            }
          }
          views++;
        }
}

const rivers = mapRivers(RIVERS);
for (const r of rivers) {
  for (const end of [r.pts[0], r.pts.at(-1)!]) {
    const [x, z] = end;
    const edge = Math.max(sheet.x0 - x, x - sheet.x1, sheet.z0 - z, z - sheet.z1);
    const joins = rivers.some((q) => q !== r && distPolyline(x, z, q.pts) + r.w / 2 < q.w / 2);
    assert(joins || edge > r.w * 0.6, r.name + ' ends inside sheet at ' + end);
  }
}

const road = ROADS.find((r) => r.name === 'Via Traiana')!;
const bridge = SITES.pontesNicola;
const brook = rivers.find(r=>r.name==='San Nicola')!;
assert(distPolyline(bridge.x,bridge.z,road.pts)<.01 && distPolyline(bridge.x,bridge.z,brook.pts)<.01);
let clearance = Infinity;
for (let i = 1; i < road.pts.length; i++) {
  const [x, z] = road.pts[i - 1],
    [u, v] = road.pts[i];
  const n = Math.ceil(Math.hypot(u - x, v - z));
  for (let j = 0; j <= n; j++)
    for (const r of rivers) {
      const px=x+((u-x)*j)/n, pz=z+((v-z)*j)/n;
      // Only the masonry crossing is allowed to occupy the San Nicola.
      if (r===brook && Math.hypot(px-bridge.x,pz-bridge.z)<8) continue;
      const d = distPolyline(px,pz,r.pts);
      clearance = Math.min(clearance, d - r.w * 0.6 - road.w / 2);
    }
}
assert(Number.isFinite(clearance) && clearance > 1, 'Via Traiana encroaches on the bank');
const fringe = westSites.filter((p) => p.fringe);
// The plateau must reach well beyond the track, on both sides of the
// old gate. Compare the actual surviving cross sections across the slope.
const sectors = [0, 0, 0, 0],
  inner: number[] = [],
  outer: number[] = [];
assert.equal(new Set(fringe.map((p) => p.seed)).size, fringe.length);
// The complete facade must face a single segment. Merely measuring
// distance to the nearest path would admit perpendicular or back-to-road lots.
const streets = [pottersWay, ...cellaruloBeds].flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [a, b] = line[i],
      length = Math.hypot(x - a, z - b);
    return { a, b, length, dx: (x - a) / length, dz: (z - b) / length };
  }),
);
assert(fringe.some((p) => p.kind === 'villa'));
assert(fringe.some((p) => p.lots && p.lots >= 2));
for (const p of fringe) {
  const s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  assert(
    streets.some(({ a, b, length, dx, dz }) => {
      if (Math.abs(s * dx + c * dz) > 0.0001) return false;
      const offset = (a - p.x) * s + (b - p.z) * c - p.d / 2;
      const along = (p.x - a) * dx + (p.z - b) * dz;
      return along >= p.w / 2 && along <= length - p.w / 2 && offset > 2.1 && offset < 10;
    }),
    'Misaligned parcel ' + p.seed,
  );
  assert(!p.inhabited);
  const lines = fringeInk(p);
  assert(lines.length && lines.flat(2).every(Number.isFinite));
  const radius = Math.hypot(p.w, p.d) / 2;
  const yard = Math.hypot(p.x - cellarulo.x, p.z - cellarulo.z);
  assert(yard > radius + 38 && distPolyline(p.x, p.z, pottersWay) > radius + 3);
  if (distPolyline(p.x, p.z, pottersWay) > 45)
    sectors[Number(p.x < -1000) * 2 + Number(p.z < cellarulo.z)]++;
  if (p.kind === 'trace' || p.kind === 'range' || p.kind === 'villa') {
    const { runs, rise } = footingLayout(p, rng(p.seed));
    if (p.kind === 'range') assert(runs.length >= 2);
    const dist = Math.hypot(p.x + 555, p.z + 303);
    if (dist < 245) inner.push(rise);
    if (dist > 565) outer.push(rise);
    // Collision and mid-distance passes must keep the same breaks.
    const ends = (sections: number[][][]) => sections.map((s) => [s[0], s.at(-1)]);
    for (const coll of [false, true]) {
      const reduced = footingLayout(p, rng(p.seed), coll, !coll);
      assert.deepEqual(ends(reduced.runs), ends(runs));
    }
  }
  for (const r of [...rivers, ...ROADS])
    assert(distPolyline(p.x, p.z, r.pts) > radius + r.w / 2, 'Blocked route at ' + p.seed);
}
assert(
  sectors.every((n) => n >= 15),
  'Empty quarter west of the arena: ' + sectors,
);
const mean = (a: number[]) => a.reduce((s, h) => s + h, 0) / a.length;
assert(mean(outer) < mean(inner) * 0.8, 'No outward decay in the masonry');
console.log({ sectors, innerHeight: mean(inner), outerHeight: mean(outer) });
console.log({ views, fringe: fringe.length, traianaBankClearance: clearance });

// Reproduce the split pointer events at the north-west corner without a browser.
{
  let queued: FrameRequestCallback | undefined;
  const win = new EventTarget();
  Object.assign(globalThis, {
    window: win,
    requestAnimationFrame: (cb:FrameRequestCallback) => { queued=cb; return 1; },
    cancelAnimationFrame: () => { queued=undefined; },
  });
  const canvas = {
    clientWidth: 390, clientHeight: 788, setPointerCapture() {},
    getBoundingClientRect: () => ({left:0,top:56}),
  } as unknown as HTMLCanvasElement;
  const initial = fitSheet(-1560,-1080,0,390,788,32);
  let current=initial, taps=0;
  const input=mapGestures(canvas,32,{
    view:()=>current, change:v=>{current=v}, tap:()=>{taps++},
  });
  const send=(type:'pointerdown'|'pointermove'|'pointerup'|'pointercancel'|'lostpointercapture',pointerId:number,clientX:number)=>{
    canvas[`on${type}` as const]!({ type,pointerId,clientX,clientY:270,button:0 } as PointerEvent);
  };
  send('pointerdown',1,110);
  send('pointerdown',2,210);
  send('pointermove',1,120);
  send('pointermove',2,220);
  queued!(0);
  assert.deepEqual(current,initial);
  send('pointermove',2,270);
  send('lostpointercapture',2,270);
  assert.equal(current.k,initial.k*1.5);
  send('pointermove',1,90);
  send('pointerup',1,90);
  assert.equal(current.k,initial.k*1.5);
  assert(!input.active());
  send('pointerdown',3,90);
  send('pointercancel',3,90);
  send('pointerdown',4,90);
  win.dispatchEvent(new Event('blur'));
  assert(!input.active());
  assert.equal(taps,0);
  send('pointerdown',5,90);
  send('pointerup',5,90);
  assert.equal(taps,1);
}
