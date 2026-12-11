import type * as THREE from 'three';

// Conservative lower bound for the two layers plus the distant fade in
// applyAtmos. Use the highest point on any ray for the entire integral.
const HIDDEN = 4.2;
export const FOG = { haze: .010, dens: .016, b: .105, driftMin: .45 };
export function minFogDepth(box: THREE.Box3, eye: THREE.Vector3, fogBase: number) {
  const L = box.distanceToPoint(eye);
  const t = Math.min(1, Math.max(0, (L-68)/48));
  const h = Math.max(eye.y, box.max.y) - fogBase;
  return L*(FOG.haze + FOG.dens*FOG.driftMin*Math.exp(-FOG.b*h))+4.6*t*t*(3-2*t);
}
export function fogHides(box: THREE.Box3, eye: THREE.Vector3, fogBase: number, under: number) {
  if (under > 0.001) return false;
  return minFogDepth(box, eye, fogBase) > HIDDEN;
}
