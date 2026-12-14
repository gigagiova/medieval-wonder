// Shared by the 3D cavea and the two in-game maps. Dimensions in metres.
export const angle = Math.PI / 24;
export const tread = 0.78;
export const walk = 1.35 + 9 * tread;
export const upper = walk + 1.65;
export const rear = upper + 10 * tread;

// Consecutive sectors were stripped together. Read clockwise from the
// kiln. Zero leaves a breach at grade. The best-preserved runs retain
// both seating banks. With seven rows omitted at each of the four
// vaults, 440 of 884 row sections remain, along with 48 of 96 arches.
// prettier-ignore
export const rows = [
  10, 6, 0, 3, 0, 0, 2, 6, 13, 19, 19, 19,
  19, 19, 17, 12, 10, 6, 3, 0, 0, 6, 10, 15,
  19, 19, 19, 19, 19, 14, 8, 3, 0, 5, 8, 13,
  14, 17, 19, 19, 15, 8, 0, 0, 0, 3, 5, 8,
];
export const lowerBays = new Set([
  47, 0, 1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 34, 35, 36, 37, 38, 39, 40, 41,
]);
export const upperBays = new Set([0, 8, 9, 10, 11, 12, 13, 23, 24, 25, 26, 27, 28, 36, 37, 38]);
export const backOf = (n: number) => (n > 9 ? upper + (n - 9) * tread : 1.35 + n * tread);
