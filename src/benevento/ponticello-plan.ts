import type { P2 } from './geo';

// The published point falls on the east haunch in the 5 m DTM. Fit the
// crossing to the midpoint between wet banks on both sides of the barrel.
export const PONTICELLO = {x:897.19, z:-432.12, rot:.65};

/** Metres along Via Traiana and upstream on the San Nicola respectively. */
export function atPonticello(u: number, v: number): P2 {
  const {x,z,rot}=PONTICELLO, c=Math.cos(rot), s=Math.sin(rot);
  return [x+u*c+v*s,z-u*s+v*c];
}
