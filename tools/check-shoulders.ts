// npx tsx tools/check-shoulders.ts
// Sample the actual skinned sleeve seams and the mantle solver's free rows.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Movement, neutral, Rig } from '../src/people/rig';
import { tailor } from '../src/people/tailor';

let poses = 0, maxGap = 0, maxLift = 0;
const origin = new Vector3();
for (const female of [false, true]) {
  for (const seed of [0.04, 0.5, 0.96]) {
    const rig = new Rig(female, 0.942 + 0.115 * seed);
    const monk = !female && seed !== 0.96;
    const motion = new Movement(rig, seed, monk && seed < 0.5 ? 'lamp' : 'none', false, female || monk);
    const { mesh, drape } = tailor(rig, {
      seed, monk, long: female || monk, mantle: true, kind: 'tabby',
      finish: 'plain', beltStyle: 'cord', tunic: 0, over: 0, belt: 0, trim: 0,
    });
    const a = mesh.geometry.attributes;
    const seams: [number, number][] = [];
    const shoulder: number[] = [];
    const torso = new Map<string, number>();
    const read = (i: number) => new Vector3().fromBufferAttribute(a.position, i);
    for (let i = 0; i < a.position.count; i++) {
      const panel = a.tailor.getW(i);
      const y = a.position.getY(i);
      if (panel === 3 && y >= 1.34) shoulder.push(i);
      if (panel === 1) torso.set(read(i).toArray().join(','), i);
      if (panel === 2) {
        const j = torso.get(read(i).toArray().join(','));
        if (j !== undefined) seams.push([i, j]);
      }
    }
    assert.equal(seams.length, 48);
    assert(shoulder.length);
    for (const action of ['idle', 'talk', 'bless', 'walk', 'kneel'] as const) {
      const want = { ...neutral(), idle: 0, [action]: 1 };
      for (let frame = 0; frame < 60; frame++) {
        motion.tick(1 / 30, want, want.walk * 1.15, 1, origin, 0, 0, null);
        rig.root.updateMatrixWorld(true);
        drape.tick(1 / 30, origin, 0, 1, true, false);
        for (const [i, j] of seams) {
          const p = mesh.applyBoneTransform(i, read(i));
          maxGap = Math.max(maxGap, p.distanceTo(mesh.applyBoneTransform(j, read(j))));
        }
        for (const i of shoulder) maxLift = Math.max(maxLift, a.drape.getY(i));
        poses++;
      }
    }
  }
}
console.log({ poses, maxGap, maxLift });
assert(maxGap < 1e-6, 'sleeve pulled away from the tunic');
assert(maxLift < 0.01, 'arm contact pushed the upper mantle above its support');
