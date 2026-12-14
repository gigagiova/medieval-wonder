import { Movement, Rig, neutral, vec } from '../../src/people/rig.ts';
// Walk a curved, sloped street, stop, turn, settle, then walk again.
// Measurements are in metres per second, including the foot in swing.
function route(hz, seed, female) {
  const scale = female ? 0.91 : 1,
    rig = new Rig(female, 1),
    move = new Movement(rig, seed, 'none', false, female);
  const pos = vec(),
    up = vec(0, 1, 0),
    dt = 1 / hz;
  const last = {};
  let slips = [],
    speeds = [],
    drifts = [];
  const ground = (x, z) => 0.027 * z + 0.03 * Math.sin(1.7 * x);
  for (let k = 0; k < 8 * hz; k++) {
    const t = (k + 0.5) / hz;
    const speed = t < 3 ? 1.1 * Math.min(1, t * 2, (3 - t) * 2.15) : t < 6 ? 0 : Math.min(1.14, (t - 6) * 2);
    const yaw = 0.61 * Math.sin(1.75 * Math.min(t, 3)) + Math.min(1.53, Math.max(0, (t - 3) * 1.53));
    pos.x += Math.sin(yaw) * speed * dt;
    pos.z += Math.cos(yaw) * speed * dt;
    pos.y = ground(pos.x, pos.z);
    const target = neutral();
    target.walk = Math.min(1, Math.max(speed / 0.39, t > 3 && t < 4 ? 0.5 : 0));
    target.idle = 1 - target.walk;
    move.tick(dt, target, speed, scale, pos, yaw, 0, null, ground);
    rig.root.updateMatrixWorld(true);
    for (const [i, key] of ['RightFoot', 'LeftFoot'].entries()) {
      const point = rig.bones[key].getWorldPosition(vec()).multiplyScalar(scale).applyAxisAngle(up, yaw).add(pos);
      const phase = (move.phase + i * 0.5) % 1;
      if (last[key]) {
        const d = point.clone().sub(last[key]);
        const v = Math.hypot(d.x, d.z) * hz;
        speeds.push(v);
        if (phase > 0.09 && phase < 0.36 && t > 0.5 && t < 4 && (speed > 0.2 || t > 3)) slips.push(v);
        if (t > 5.3 && t < 6) drifts.push(v);
      }
      last[key] = point;
    }
  }
  const mean = (a) => a.reduce((v, x) => v + x, 0) / a.length;
  return [mean(slips), Math.max(...slips), Math.max(...speeds), Math.max(...drifts)];
}
for (const hz of [24, 30, 60, 120]) {
  // Both hip spacings must solve to the same planted foot targets.
  const paths = [false, true].flatMap((female) =>
    Array.from({ length: 10 }, (_, i) => route(hz, i * 0.1, female)),
  );
  const [stanceMean, stancePeak, topSpeed, rest] = paths[0].map((_, i) => Math.max(...paths.map((r) => r[i])));
  console.log({ hz, stanceMean, stancePeak, topSpeed, rest });
  if (!(stanceMean < 0.025 && stancePeak < 0.3 && topSpeed < 4.6 && rest < 0.001))
    throw Error('Contact regression at ' + hz + ' Hz');
}

// A swinging leg used to hit full extension just before contact and force
// the pelvis down. Check a steady walk at both street and guide speeds.
for (const hz of [24, 30, 60, 120]) {
  for (const [female, scale] of [[false, 0.99], [true, 0.93]]) {
    for (const speed of [1.15, 1.52]) {
      const rig = new Rig(female, 1);
      const move = new Movement(rig, 0.32, 'none', false, true);
      const pos = vec(), pose = { ...neutral(), idle: 0, walk: 1 };
      let low = Infinity, high = -Infinity, peak = 0;
      for (let i = 0; i < 4 * hz; i++) {
        const before = rig.bones.Hips.position.y;
        pos.z += speed / hz;
        move.tick(1 / hz, pose, speed, scale, pos, 0, 0, null, () => 0);
        if (i < hz) continue; // Allow the transition from idle to settle.
        const y = rig.bones.Hips.position.y;
        low = Math.min(low, y);
        high = Math.max(high, y);
        peak = Math.max(peak, Math.abs(y - before) * hz);
      }
      const rise = high - low;
      if (!(rise > 0.015 && rise < 0.038 && peak < 0.35))
        throw Error('Walking hip motion ' + JSON.stringify({ hz, scale, speed, rise, peak }));
    }
  }
}
