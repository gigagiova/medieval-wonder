# The theatre and the ducal court

The pairs below use the same positions, lantern and camera settings in the production game. The earlier build is `ed2eeba`.

| Before | After |
|---|---|
| ![Duke above the dais](duke-before.webp) | ![Duke standing on the inlay](duke-after.webp) |
| ![Obstructed landing](landing-before.webp) | ![Stone steps crossing the parapet](landing-after.webp) |
| ![Lower flight with exposed bedding](stairs-before.webp) | ![Lower flight with continuous treads](stairs-after.webp) |
| ![View into the end of the retaining wall](end-before.webp) | ![Closed end of the retaining wall](end-after.webp) |

## Theatre

`node --import tsx tools/check-theatre.ts --all` prints local coordinates for every detected failure. It checks displaced masonry before batching, pairing edges across material boundaries and checking winding and enclosed volume. The 25 applied reliefs on capitals and household walls are intentionally open against their backing. The audit also compares collision with and without prebuilt surfaces.

| Check | Before | After |
|---|---:|---:|
| Unpaired structural edges | 3,976 | 0 |
| Edges shared by more than two faces | 9,390 | 0 |
| Sightlines through the end walls | 355 | 0 |
| Treads obscured by the bedding | 81 | 0 |
| Individual stair stones | 304 | 350 |
| Masonry triangles in the whole theatre | 145,780 | 150,182 |

The 247,223 sample rays cover the seats, steps and end walls. The edge check catches smaller cracks between ray samples where the mesh itself is open. Separate closed blocks can still have gaps between them, so use both checks.

Run `node --import tsx tools/check-theatre-access.ts` for movement at 20 and 60 Hz. It tries entering the seating core from 25 bays, approaches the coping at 96 points and walks the 11 radial routes in both directions. Two routes turn back at the existing collapses. Run `node --import tsx tools/check-lucia.ts` for the story approach and the three inhabited rooms beneath the seats. These are the intended exceptions to the retaining wall.

## Duke Gisulf

The old station used the elevation at the centre of the court. The marble inlay follows the measured ground at the far end of the hall, 1.166 m lower at the Duke's position. The resident and story now share a station and floor sampler. Run `node --import tsx tools/check-court.ts` to compare the sampler, rendered surface and collider at the solo and paired audience positions, including both boots.

## Whole-world checks

The old landmark scan reported 180 isolated triangles in both builds. These were the short rushes scattered across three packed-earth floors. `node --import tsx tools/check-landmark-faces.ts` now requires a floor within 25 mm below the centre of each small straw triangle and verifies the expected number of rushes. The scan found no other isolated triangles across 2,462,549 faces.

The collision snapshots for the tower and Porticus in `tools/check-masonry.ts` were stale. Both were verified against an independent checkout of `ed2eeba`. Only the theatre collision changed in this pass. The compressed surfaces and collision files grew by 45,291 bytes combined. The audits run offline.

## Phone viewport

Chromium at 390 × 844, touch input, production assets. Counts show triangles / draw calls submitted by the renderer with GPU draws suppressed. They measure scene complexity only. Resident timing may vary.

| View | Before | After |
|---|---:|---:|
| Court | 145,071 / 66 | 145,071 / 66 |
| Landing | 124,123 / 69 | 127,181 / 71 |
| Lower stair | 139,598 / 75 | 142,047 / 75 |
| Side wall | 110,866 / 77 | 111,757 / 76 |
| Arcade | 145,918 / 78 | 146,966 / 75 |
| End of the ring | 107,542 / 67 | 98,650 / 60 |
| House entrance | 152,550 / 81 | 151,011 / 72 |
