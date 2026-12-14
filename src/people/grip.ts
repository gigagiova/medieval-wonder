import * as T from 'three';
import type { Resident } from './resident';
import { sideName } from './rig';

type Side = -1 | 1;
const up = new T.Vector3(0, 1, 0);
export const localGripAxis = new T.Vector3(0, -0.24, 1).normalize();
const inverse = new T.Matrix4();
const aim = new T.Vector3();
const correction = new T.Quaternion();

// Cross-sections of the full curl in tools/people/bake.py. From little
// finger to index the knuckles descend 0.24 mm per mm along local Z.
// Mirror X only, just as for the hand mesh. Scene scale comes from the bone.
export function localGrip(size: number, side: Side, out: T.Vector3, kind: 'handle' | 'pinch' = 'handle') {
  if (kind === 'pinch') out.set(-side * 0.063, -0.0947, 0.017);
  else out.set(-side * 0.029, -0.079, 0.0007);
  return out.multiplyScalar(size);
}

export function gripPoint(person: Resident, side: Side, out: T.Vector3, kind: 'handle' | 'pinch' = 'handle') {
  return person.rig.bones[sideName(side) + 'Hand'].localToWorld(localGrip(person.handSize, side, out, kind));
}

export function gripAxis(person: Resident, side: Side, out: T.Vector3) {
  const hand = person.rig.bones[sideName(side) + 'Hand'];
  hand.updateWorldMatrix(true, false);
  return out.copy(localGripAxis).transformDirection(hand.matrixWorld);
}

// Apply the shortest correction in wrist space, preserving the forearm's
// twist. Measure the contact point *after* this turn about the wrist.
export function levelGrip(person: Resident, side: Side, direction = up) {
  const hand = person.rig.bones[sideName(side) + 'Hand'];
  hand.updateWorldMatrix(true, false);
  aim.copy(direction).transformDirection(inverse.copy(hand.matrixWorld).invert());
  hand.quaternion.multiply(correction.setFromUnitVectors(localGripAxis, aim));
}
