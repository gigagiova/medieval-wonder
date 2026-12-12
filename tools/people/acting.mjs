// CMU Graphics Lab. See docs/REALISM.md and public/models/npc/CMU-WALK-CREDITS.md
import { readFileSync, writeFileSync } from 'node:fs';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
import * as T from 'three';
const { sin, cos, atan2, acos, asin } = Math;
const { clamp, lerp, smoothstep } = T.MathUtils;
const V = T.Vector3;
const up = new V(0, 1, 0);
const angle = (x) => atan2(sin(x), cos(x));
const minus = (a, b) => a.clone().sub(b);
const middle = (a, b) => a.clone().lerp(b, 0.5);
const hz = 20;
if (!process.argv[2]) throw Error('Supply a folder containing 18_08.bvh and 19_08.bvh');

function capture(take) {
  const { skeleton, clip } = new BVHLoader().parse(readFileSync(process.argv[2] + '/' + take + '.bvh', 'utf8'));
  const root = skeleton.bones[0];
  const mixer = new T.AnimationMixer(root);
  mixer.clipAction(clip).play();
  const joints = Object.fromEntries(skeleton.bones.map((b) => [b.name, b]));
  const point = (k) => joints[k].getWorldPosition(new V());
  const frames = [];
  for (let i = 1; i < hz * clip.duration; i++) {
    mixer.setTime(i / hz);
    root.updateMatrixWorld(true);
    const left = point('LeftArm'),
      right = point('RightArm'),
      lHip = point('LeftUpLeg'),
      rHip = point('RightUpLeg');
    const chest = minus(left, right).normalize(),
      hips = minus(lHip, rHip);
    const origin = middle(lHip, rHip),
      trunk = minus(middle(left, right), origin);
    const twist = atan2(-chest.z, chest.x);
    const tilt = asin(chest.y);
    const spine = trunk.clone().applyAxisAngle(up, -twist);
    const lean = atan2(spine.z, spine.y);
    const trunkInverse = new T.Quaternion().setFromEuler(new T.Euler(lean, twist, tilt, 'YXZ')).invert();
    const skull = joints.Head.getWorldQuaternion(new T.Quaternion());
    const head = new T.Euler().setFromQuaternion(skull, 'YXZ');
    const arm = (side, sign) => {
      const shoulder = point(side + 'Arm'),
        elbow = point(side + 'ForeArm'),
        hand = point(side + 'Hand');
      const upper = minus(elbow, shoulder).normalize().applyQuaternion(trunkInverse);
      const pitch = -asin(upper.z);
      const spread = atan2(upper.x, -upper.y);
      const unrotate = new T.Quaternion().setFromEuler(new T.Euler(pitch, 0, spread, 'ZXY')).invert();
      const lower = minus(hand, elbow).normalize().applyQuaternion(trunkInverse).applyQuaternion(unrotate);
      const flex = acos(clamp(-lower.y, -1, 1));
      const spin = atan2(lower.x, lower.z);
      return [pitch, sign * spread, flex, -sign * spin];
    };
    frames.push([
      twist,
      tilt,
      lean,
      atan2(-spine.x, spine.y),
      atan2(-hips.z, hips.x),
      head.x,
      angle(head.y - twist),
      head.z,
      ...arm('Right', -1),
      ...arm('Left', 1),
    ]);
  }
  return frames;
}
// Retarget the measured bend planes to the narrower clothed rig. Forward
// vectors are well-conditioned near a flexed elbow. Near extension the
// bend plane becomes ambiguous, so fade the axial rotation to rest.
function extract(sequence, start, seconds) {
  const f = sequence.slice(Math.round(start * hz) - 1, Math.round((start + seconds) * hz)).map((row) => row.slice());
  for (const row of f) {
    for (const j of [0, 4]) row[j] = angle(row[j] - sequence[0][j]);
    for (const j of [8, 12]) {
      const bend = row[j + 2];
      row[j] = clamp(row[j], -0.8, 0.33);
      row[j + 1] = clamp(row[j + 1], 0.025, 1.1);
      row[j + 2] = clamp(bend, 0.12, 2.13);
      row[j + 3] = lerp(0.12, clamp(row[j + 3], -0.76, 0.91), smoothstep(bend, 0.15, 0.63));
    }
  }
  // Remove fixed torso/neck alignment differences and blend over 5 samples.
  const mean = f[0].map((_, k) => (k >= 8 ? 0 : f.reduce((v, r) => v + r[k], 0) / f.length));
  return f.map((_, i) =>
    mean.map((bias, k) => {
      let sum = 0;
      for (let j = -2; j <= 2; j++) sum += ([1, 4, 6, 4, 1][j + 2] / 16) * f[clamp(i + j, 0, f.length - 1)][k];
      return Math.round((sum - bias) * 1000);
    }),
  );
}
const a = capture('18_08'),
  b = capture('19_08');
const clips = [extract(a, 0.6, 7.6), extract(b, 0.15, 3.25), extract(a, 9.23, 3.25), extract(b, 10, 3.25)];
writeFileSync('src/people/conversation.json', JSON.stringify(clips).replaceAll('],[', '],\n[') + '\n');
