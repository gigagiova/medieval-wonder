// Ground-floor door on the western face of lot 59, from facade's seeded reveal.
// Stay on the street side of the original collision prism.
export const home = { name: 'Domus mea', x: 430.851, z: -199.714, nx: -0.974884, nz: -0.222713 };
export function atHome(x: number, z: number) {
  const dx = x - home.x,
    dz = z - home.z;
  return dx * home.nx + dz * home.nz > 0 && dx * dx + dz * dz < 3.32 ** 2;
}
