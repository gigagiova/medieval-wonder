import { readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
globalThis.ProgressEvent ??= class {};
async function clip(file, name) {
  const source = readFileSync('public/models/npc/' + file + '.json', 'utf8');
  const { scene, animations } = await new GLTFLoader().parseAsync(source, '');
  const sequence = animations.find((a) => a.name === name);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(sequence).play();
  return {
    sample(phase) {
      mixer.setTime(sequence.duration * phase);
      scene.updateMatrixWorld(true);
      const points = {};
      scene.traverse((o) => {
        points[o.name] = o.getWorldPosition(new T.Vector3());
      });
      return points;
    },
  };
}
// CMU 07_01 via public/models/npc/walk-cmu.json. Use joint landmarks, not
// source joint axes, so the curves survive the change of proportions.
const take = await clip('walk-cmu', 'Walk_Loop');
const { atan2 } = Math;
const delta = (a, b) => a.clone().sub(b);
const mid = (a, b) => a.clone().lerp(b, 0.5);
function measure(p) {
  const hips = mid(p.thigh_l, p.thigh_r),
    shoulders = mid(p.upperarm_l, p.upperarm_r);
  const pelvis = delta(p.thigh_l, p.thigh_r),
    chest = delta(p.upperarm_l, p.upperarm_r);
  const spine = delta(shoulders, hips);
  const yaw = atan2(-chest.z, chest.x);
  const axis = new T.Vector3(0, 1, 0);
  const arm = (side) => {
    const upper = delta(p['lowerarm_' + side], p['upperarm_' + side]).applyAxisAngle(axis, -yaw);
    const lower = delta(p['hand_' + side], p['lowerarm_' + side]).applyAxisAngle(axis, -yaw);
    return [atan2(-upper.z, -upper.y), atan2(upper.x, -upper.y), upper.angleTo(lower), atan2(lower.x, -lower.y)];
  };
  return [
    hips.x,
    hips.y,
    atan2(-pelvis.z, pelvis.x),
    atan2(pelvis.y, pelvis.x),
    yaw,
    atan2(chest.y, chest.x),
    atan2(spine.z, spine.y),
    atan2(-spine.x, spine.y),
    ...arm('r'),
    ...arm('l'),
  ];
}
const frames = Array.from({ length: 32 }, (_, i) => measure(take.sample((0.56 + i / 32) % 1)));
const mean = frames[0].map((_, i) => frames.reduce((a, f) => a + f[i], 0) / frames.length);
// Remove the camera-facing bias and reduce left/right capture asymmetry
// without mirroring it away. Protect the wrist from noisy twist measurements.
// Scale the source leg (hip to ankle in capture units) to the new rig.
const scale = 0.836 / 13.45;
const fields = [
  'sway',
  'rise',
  'hipYaw',
  'hipRoll',
  'chestYaw',
  'chestRoll',
  'lean',
  'bank',
  'rightPitch',
  'rightOut',
  'rightBend',
  'rightIn',
  'leftPitch',
  'leftOut',
  'leftBend',
  'leftIn',
];
const curves = {};
for (const [i, key] of fields.entries()) {
  const raw = frames.map((f, j) => {
    const v = f[i] - mean[i],
      pair = frames[(j + 16) % 32];
    const sign = i === 1 || i === 6 || (i >= 8 && i % 2 === 0) ? 1 : -1;
    const mirror = i < 8 ? i : i < 12 ? i + 4 : i - 4;
    const blend = i === 1 ? 0.5 : i === 0 ? 0.24 : 0.29;
    const n = v * (1 - blend) + sign * (pair[mirror] - mean[mirror]) * blend;
    return Math.round(10000 * n * (i < 2 ? scale : 1));
  });
  curves[key] = raw.map((_, j) => Math.round([1, 4, 6, 4, 1].reduce((a, w, k) => a + w * raw[(j + k + 30) % 32], 0) / 16));
}
writeFileSync('src/people/gait.json', JSON.stringify(curves, null, 0).replaceAll(',"', ',\n"') + '\n');
