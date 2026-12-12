# Benevento • Animals, courts and adjoining houses

Matched views from 5d63d47 and the revised game. The first three studies
use a fixed background, the same camera positions and studio lighting.
The street views use the game's dusk. The camera for the shared wall is
at 578.322, 77.220 looking along yaw 0.9884. In the street study the
camera is at 378, 39.65, −217 looking along yaw 2.21.

## What changed

The cat and dog have different ear surfaces, skulls, muzzles, paws and
coats. Their faces now use the same iris and hair shader functions as
the human portraits. The [technical notes](../../REALISM.md#animal-portraits-and-occupied-ruins)
cover the bake, draw costs and eye test.

The 473 procedural plots contain 285 abandoned rooms with fronts,
568 shorter foundation groups, 195 partial roofs, 66 timber huts or sheds
and 19 pens. The gate also has five locally authored structures. The
count of plot archways fell from 424 to 14. The surviving plot arches
belong to larger enclosures in salvage yards and existing ruin plots.
The [historical note](../HISTORY.md#roofless-houses-in-the-working-yards)
distinguishes evidence from these reconstruction choices.

The footprint test covers all 666 traced houses. Of 659 originally
exposed nearest pairs below 70 cm, 653 now overlap, two meet an intervening
house and four have a passage at least 1.25 m across. The last four pairs
follow named plan coordinates in `party-walls.ts`. The 70 cm threshold
is the player's diameter. This test checks the traced house outlines,
not the spacing of every movable object or irregular stone in a yard.

## Checks

- `npm run build` includes TypeScript and the Vite production build.
- `npx tsx tools/count-yards.ts` reports room and plot counts.
- `npx tsx tools/check-house-gaps.ts` checks simple footprints, narrow
  junctions, the four mapped passages and street raster occupancy.
- `npx tsx tools/check-plan-access.ts` checks 30 routes.
- `npx tsx tools/check-lanes.ts` checks returns at both ends of each
  room front, 237 clear verge sites, the iris normals at both detail
  levels, planted feet, finite positions, movement and distance culling.

## Renderer counts

The debug HUD in Chromium used the production build with an emulated
touch viewport. These are scene counts. Software WebGL does not measure
iPhone FPS, battery use or device memory pressure.

| 390 × 844 | Earlier triangles | Revised triangles | Earlier draws | Revised draws |
| --- | ---: | ---: | ---: | ---: |
| Gate | 193,971 | 186,645 | 100 | 106 |
| Gatekeeper | 312,954 | 292,220 | 96 | 94 |
| Shared wall, rounded HUD figures | 76,000 | 79,000 | 38 | 40 |

The shared-wall close-up tests the footprint change in isolation. The
gatekeeper view includes the gate yard and the full population. The two
512 px animal maps together add about 2.7 MiB of decoded RGBA with mipmaps.
The loader can recover all four files from the versioned resident archive.
A browser check with blocked animal and hand requests needed one archive read.

## Same cameras

| Study | Earlier | Current |
| --- | --- | --- |
| The lane cat | ![Earlier The lane cat](cat-old.webp) | ![Current The lane cat](cat.webp) |
| The hound | ![Earlier The hound](dog-old.webp) | ![Current The hound](dog.webp) |
| Coat studies | ![Earlier Coat studies](coats-old.webp) | ![Current Coat studies](coats.webp) |
| Between the houses | ![Earlier Between the houses](court-old.webp) | ![Current Between the houses](court.webp) |
| Inside Porta Aurea | ![Earlier Inside Porta Aurea](yard-old.webp) | ![Current Inside Porta Aurea](yard.webp) |
| Outside the city | ![Earlier Outside the city](approach-old.webp) | ![Current Outside the city](approach.webp) |
| The market | ![Earlier The market](Forum-old.webp) | ![Current The market](Forum.webp) |
| The survey | ![Earlier The survey](parchment-old.webp) | ![Current The survey](parchment.webp) |
| A shared wall | ![Earlier A shared wall](seam-old.webp) | ![Current A shared wall](seam.webp) |
| The gatekeeper | ![Earlier The gatekeeper](gate-old.webp) | ![Current The gatekeeper](gate.webp) |
