// Kept independent of the mesh builder so the atlas stays lightweight.
// Salvage reaches further across the open terrace. Keep some taller
// corners even here, with neighbouring rooms reduced to one return.
// Independent of the sampling rate so the same wall stays gone in
// both renders, the collision proxy and both maps.
export function attrition(x: number, z: number) {
  return Math.max(0, Math.min(1, (Math.hypot(x + 555, z + 303) - 130) / 535));
}
