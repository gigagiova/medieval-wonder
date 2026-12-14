import type * as THREE from 'three';

export const FOG = { haze: .009, dens: .015, b: .155, sky: 34, far: 90 };

// The outdoor composite has fully replaced the surface with the sky by
// FOG.far, even above the mist. Allow for depth-buffer rounding at grazing
// angles. Atmospheric extinction alone does not hide a cut against the sky.
export function fogHides(box: THREE.Box3, eye: THREE.Vector3, under: number) {
  return under === 0 && box.distanceToPoint(eye) > FOG.far + 1;
}
