import * as THREE from 'three';
import type { Builder } from './builder';
import { Acc, Frame } from './arch/kit';
import { watchFire } from './arch/hearth';
import { suspendedOil } from './arch/oil-lamp';
import { field, fastTerrain, toWorldXZ } from './displace';

// Period light sources (Lombard Italy, 6th-8th c.): pitch torches, iron
// braziers, hanging bronze lamps, clay lucernae, bronze polykandela with
// glass oil cups, beeswax candles. No street lighting existed.
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A brighter oil sconce at the larger gate and watch posts. */
export function torch(b: Builder, x: number, y: number, z: number, ry: number, under = false) {
  suspendedOil(b,x,y,z,ry,true,under,true);
}

/** A rigid iron fire bowl: its charcoal and rim must share one placement. */
export function brazier(b: Builder, x: number, z: number, y = 0) {
  // The masonry field used to bend iron at full strength and embers at 20%.
  // Place this small assembled object once; never deform its parts separately.
  const offset = field(x, y, z, 'stone', new THREE.Vector3());
  const anchor = v(x, y, z).add(offset);
  const world = toWorldXZ(anchor.x, anchor.z, [0, 0]);
  const previousHeight = b.absY;
  b.absY = previousHeight ?? fastTerrain(world[0], world[1]);
  try {
    // Collision stays on simple supports and a closed bowl. No snagging on
    // the lifting loops, fasteners or the hoop between the feet.
    if (b.mode !== 'render') {
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        const foot = v(Math.sin(a) * .31, .025, Math.cos(a) * .31);
        const top = v(Math.sin(a) * .19, 1, Math.cos(a) * .19);
        const g = new THREE.BoxGeometry(.045, foot.distanceTo(top), .045);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0,1,0), top.clone().sub(foot).normalize()));
        b.collide(g.translate(...foot.add(top).multiplyScalar(.5).add(anchor).toArray()));
      }
      b.collide(new THREE.CylinderGeometry(.44,.24,.34,12).translate(anchor.x,anchor.y+1.09,anchor.z));
    }
    if (b.mode === 'collide') return;
    if (!b.bakedCells) {
      const parts = new Acc();
      watchFire(parts, Frame.facade(anchor.x, anchor.z, 1, 0, 0, 1, anchor.y));
      parts.flush(b, false, true);
    }
    // Reuse lamp/fire configuration, then align its independently sampled
    // position to this one rigid base. Preserve the lamp's configured lift.
    const lampStart = b.lamps.length, flameStart = b.flames.length;
    b.lamp('brazier', v(x, y + 1.2, z));
    if (b.flames.length > flameStart) {
      const target = v(world[0], b.absY + anchor.y + 1.2, world[1]);
      const correction = target.clone().sub(b.flames[flameStart].pos);
      b.flames[flameStart].pos.copy(target);
      if (b.lamps.length > lampStart) {
        b.lamps[lampStart].pos.add(correction);
        // A nearby bowl must stay dark iron, not clip to porcelain white.
        b.lamps[lampStart].intensity *= 0.35;
      }
    }
  } finally { b.absY = previousHeight; }
}

/** Ceiling-hung bronze lucerna. */
export function hangingLamp(b:Builder, x:number, y:number, z:number, under=false) {
  suspendedOil(b,x,y,z,0,false,under);
}

/** Hook set into the wall with the nozzle pointing out into the room. */
export function bracketLantern(b:Builder, x:number, y:number, z:number, ry:number) {
  suspendedOil(b,x,y,z,ry,true);
}

/** Clay oil lamp (lucerna): a flattened body with a nozzle and a little flame. */
export function lucerna(b: Builder, x: number, y: number, z: number, ry: number, under = false, light = true) {
  const g = new THREE.SphereGeometry(0.055, 10, 6);
  g.scale(1, 0.38, 1);
  b.geo('clay', g, x, y + 0.02, z, ry, false);
  const nx = Math.sin(ry) * 0.07, nz = Math.cos(ry) * 0.07;
  b.geo('clay', new THREE.CylinderGeometry(0.017, 0.022, 0.06, 6), x + nx * 0.7, y + 0.022, z + nz * 0.7, ry, false, Math.PI / 2);
  const fp = v(x + nx, y + 0.035, z + nz);
  if (light) b.lamp('oil', fp, under); else b.flame('oil', fp);
}

// A pierced hanging ring for Sancta Maria. The three stays carry the outer
// hoop between cups, so none of the tension goes through the glass.
export function ironCrown(b: Builder, x: number, y: number, z: number, top: number) {
  if (b.mode === 'collide') return;
  const old = b.absY;
  const [wx, wz] = toWorldXZ(x, z, [0, 0]);
  const base = (b.absY = old ?? fastTerrain(wx, wz));
  const add = (g: THREE.BufferGeometry, m: 'iron' | 'bronze' | 'horn') => {
    b.add(g.translate(x, y, z), m, undefined, false, true, true);
    g.dispose();
  };
  const hoop = (r: number, h: number, metal: 'iron' | 'bronze', gauge: number) =>
    add(new THREE.TorusGeometry(r, gauge, 5, 32).rotateX(Math.PI / 2).translate(0, h, 0), metal);
  const rod = (a: THREE.Vector3, c: THREE.Vector3, r: number, metal: 'iron' | 'bronze') => {
    const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), c.clone().sub(a).normalize());
    const mid = a.clone().lerp(c, 0.5);
    add(
      new THREE.CylinderGeometry(r, r, a.distanceTo(c), 6).applyQuaternion(q).translate(mid.x, mid.y, mid.z),
      metal,
    );
  };
  try {
    hoop(0.37, 0, 'iron', 0.017);
    hoop(0.244, 0, 'iron', 0.011);
    hoop(0.078, 0, 'bronze', 0.012);
    const rise = 0.64;
    const eye = v(0, rise, 0);
    rod(eye, v(0, top - y, 0), 0.009, 'iron');
    add(new THREE.TorusGeometry(0.036, 0.011, 5, 12).translate(0, rise, 0), 'bronze');
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.16;
      const at = (r: number, h = 0, turn = 0) => v(Math.sin(a + turn) * r, h, Math.cos(a + turn) * r);
      const p = at(0.306);
      const foot = at(0.37, 0, Math.PI / 6);
      rod(at(0.078, 0, Math.PI / 6), foot, 0.009, 'bronze');
      rod(at(0.156, 0, 0.32), at(0.156, 0, 0.73), 0.009, 'bronze');
      if (i % 2 === 0) {
        rod(foot, eye, 0.0075, 'iron');
        for (const t of [0.07, 0.5, 0.93]) {
          const knot = foot.clone().lerp(eye, t);
          add(new THREE.SphereGeometry(0.018, 6, 4).translate(knot.x, knot.y, knot.z), 'bronze');
        }
      }
      add(new THREE.TorusGeometry(0.059, 0.009, 5, 14).rotateX(Math.PI / 2).translate(p.x, 0, p.z), 'bronze');
      const bowl = [
        [0, -0.103],
        [0.019, -0.096],
        [0.028, -0.063],
        [0.051, 0],
        [0.058, 0.038],
        [0.061, 0.047],
        [0, 0.047],
      ];
      add(
        new THREE.LatheGeometry(
          bowl.map(([r, h]) => new THREE.Vector2(r, h)),
          10,
        ).translate(p.x, 0, p.z),
        'horn',
      );
      add(
        new THREE.TorusGeometry(0.059, 0.006, 4, 12).rotateX(Math.PI / 2).translate(p.x, 0.043, p.z),
        'bronze',
      );
      // Flames share one light, and the same rigid datum as the ring.
      const [u, w] = toWorldXZ(x + p.x, z + p.z, [0, 0]);
      b.flames.push({ kind: 'oil', pos: v(u, base + y + 0.05, w), scale: 0.71, under: false });
    }
    b.lamp('poly', v(x, y + 0.09, z));
    const lamp = b.lamps[b.lamps.length - 1];
    lamp.pos.set(wx, base + y + 0.09, wz);
    lamp.intensity *= 0.54;
  } finally {
    b.absY = old;
  }
}

/** Polykandelon: a pierced bronze disc on three chains, holding glass oil-lamp cups. */
export function polykandelon(b: Builder, x: number, y: number, z: number, top: number, cups = 10) {
  // Keep the cups, suspension and oil flames in the same displacement field.
  b.fitting(() => {
    const r = 0.55;
    b.geo('bronze', new THREE.TorusGeometry(r, 0.02, 5, 28), x, y, z, 0, false, Math.PI / 2);
    b.geo('bronze', new THREE.TorusGeometry(r * 0.45, 0.015, 5, 18), x, y, z, 0, false, Math.PI / 2);
    for (let i = 0; i < 6; i++) b.box('bronze', 0.02, 0.012, r, x + Math.sin(i * Math.PI / 3) * r / 2, y - 0.006, z + Math.cos(i * Math.PI / 3) * r / 2, i * Math.PI / 3, false);
    const hang = v(x, y + 1.2, z);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const p = v(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
      const mid = p.clone().add(hang).multiplyScalar(0.5);
      const len = p.distanceTo(hang);
      const g = new THREE.BoxGeometry(0.012, len, 0.012);
      const m = new THREE.Matrix4().lookAt(p, hang, new THREE.Vector3(0, 0, 1));
      const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
      b.add(g, 'iron', new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), false);
    }
    b.box('iron', 0.015, top - hang.y, 0.015, x, hang.y, z, 0, false);
    for (let i = 0; i < cups; i++) {
      const a = (i / cups) * Math.PI * 2;
      const cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
      b.geo('horn', new THREE.CylinderGeometry(0.045, 0.012, 0.09, 8), cx, y - 0.02, cz, 0, false);
      b.flame('oil', v(cx, y + 0.03, cz), 0.9);
    }
    b.lamp('poly', v(x, y + 0.1, z));
  });
}

export function candle(b: Builder, x: number, y: number, z: number, h = 0.35, under = false, lit = true, support: 'stone' | 'marble' = 'stone') {
  if (b.mode === 'collide') return;
  // Sample the support once. The stand, wax and wick are one rigid object.
  const base = v(x, y, z).add(field(x, y, z, support, v(0, 0, 0)));
  const [wx, wz] = toWorldXZ(base.x, base.z, [0, 0]);
  const previous = b.absY;
  b.absY = previous ?? fastTerrain(wx, wz);
  try {
    if (!b.bakedCells) {
      const add = (material: 'bronze' | 'bone' | 'charcoal', g: THREE.BufferGeometry, height: number) =>
        b.add(g.translate(base.x, base.y + height, base.z), material, undefined, false, true, true);
      add('bronze', new THREE.CylinderGeometry(.06, .09, .05, 10), .025);
      add('bronze', new THREE.CylinderGeometry(.015, .02, h * .6, 6), .05 + h * .3);
      add('bone', new THREE.CylinderGeometry(.022, .025, h * .4, 8), .05 + h * .8);
      const bowl = [[.012,0],[.045,.01],[.056,.024],[.055,.03],[.03,.022],[.012,.022]];
      add('bronze', new THREE.LatheGeometry(bowl.map(([r, y]) => new THREE.Vector2(r, y)), 10), .035 + h * .6);
      add('charcoal', new THREE.CylinderGeometry(.003, .005, .019, 5), .054 + h);
    }
    const wick = v(wx, b.absY + base.y + .061 + h, wz);
    if (lit) {
      b.lamp('candle', v(x, y + .061 + h, z), under);
      const flame = b.flames.at(-1)!;
      b.lamps.at(-1)!.pos.add(wick.clone().sub(flame.pos));
      flame.pos.copy(wick);
    } else {
      b.flames.push({ kind: 'candle', pos: wick, scale: 1, under: under || y < -2.5 });
    }
  } finally {
    b.absY = previous;
  }
}
