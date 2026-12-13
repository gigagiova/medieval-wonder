import trace from './appia.json';
import type { P2 } from './geo';

// Palomba, Medievalista 33 (2023), fig. 1. Interpret the thick blue
// stroke as a corridor. Its bends are much finer than the evidence
// for property lines. Keep the raw centreline on the atlas only.
export const appiaTrace: P2[] = trace.routePixels.map(([u, v]) => [
  (u - trace.pixelOrigin[0]) / trace.pixelsPerMeter[0],
  (v - trace.pixelOrigin[1]) / trace.pixelsPerMeter[1],
]);
