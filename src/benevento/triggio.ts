import type { P2 } from './geo';

// Modern alignments used as a hypothesis for inherited ways, never a
// surveyed AD 700 street map. © OpenStreetMap contributors, ODbL 1.0.
// Way numbers, omissions and where the reconstruction diverges are in
// docs/benevento/TRIGGIO.md. World x,z in metres. Keep the two gates
// of the later enlargement out of the circuit.
export const descent: P2[] = [
  [-82.87,-47.36],[-94.25,-33.8],[-110.91,-15.64],[-123.45,-2.91],[-138.92,12.8],
  [-148.5,25.7],[-149.01,27.27],[-158.96,40.85],[-166.61,53.58],[-172.85,67.33],
];
export const lowerLane: P2[] = [
  [-256.46,43.43],[-208.25,63.39],[-202.92,65.63],[-190.4,68.74],[-181.91,68.58],
  [-172.85,67.33],[-167.04,66.81],[-125.58,65.91],[-116.46,65.82],[-106.35,65.34],
  [-103.8,65.36],[-82.5,65.56],[-51.06,66.12],[-7.23,63.22],[27.03,57.58],[37.78,55],
];
export const triggioPaths: P2[][] = [
  descent, lowerLane,
  // First alley into the worn path around the seating.
  [[-148.5,25.7],[-184.89,-1.87]],
  // Calata Olivella and the way round the foot of the slope.
  [[-44.3,-21.9],[-58.69,-13.01],[-67.67,-4.91],[-77.67,15.36],[-84.17,33.12],[-86.73,42.08]],
  [[-82.5,65.56],[-77.87,43.65],[-86.73,42.08],[-119.64,32.02],[-127.41,42.23],
    [-128.44,47.92],[-127.19,52.06],[-125.25,56.17],[-125.58,65.91]],
  [[-149.01,27.27],[-127.41,42.23]],
  // A way around the gardens below the inhabited pockets.
  [[-167.04,66.81],[-128.97,102.24],[-114.85,99.28],[-112,100.99],[-108.49,103.95],[-104.47,103.84],[-106.35,65.34]],
  // The outer arcades constrain this link. Turn past the surviving
  // rooms rather than cutting straight through their foundations.
  [[-168,-30],[-179,-18],[-184.89,-1.87],[-186,25],[-191.45,45.33],[-208.25,63.39]],
  [[-256.46,43.43],[-257.03,37.86],[-261.94,32.53],[-285.53,18.52],[-295,12.14],[-297,1],[-300,-30],[-296,-66]],
];
