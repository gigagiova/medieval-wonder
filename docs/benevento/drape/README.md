# How the clothing moves

This page records the first live solver in b735ef5. See the [newer study](../baked/README.md) for the addition of baked garment shapes.

The earlier build (3b5d3c0) appears above the new build in wide shots and to its left in portrait shots. Camera, cast, pose and timing match in the studio. Street views share the same starting positions and cameras. Streaming can change the frame at which a resident moves.

![A stride with the previous ankle controls and the simulated cloth](walk.webp)

![A working tunic and hood](hood.webp)

![Linen and a wool dress](linen.webp)

![Tunic and embroidered collar](collar.webp)

## Motion checks

- [Reverse view](back.webp), [profile](side.webp) and [kneeling](kneel.webp)
- [All 35 population groups](occupations.webp)

The [animation test](../../../tools/people/check.py) ran 1,050 frames with seven residents. The walk, stop, conversation, blessing, kneel and return to standing exercise both short and ankle-length garments. It checks pinned points, leg, shoe and arm contacts, near and far detail, the reset after a teleport and the result of holding the same pose at 30, 60 and 120 Hz. The greatest motion of a cloth particle over a single 60 Hz step in the final eleven frames of each idle segment was 0.43 mm. In 2,868 samples over the toe boxes during walking, the smallest clearance above the estimated boot profile was 19.7 mm. The test covers the proxy particles. Smaller folds between them can still overlap adjacent surfaces.

[How the solver works](../../REALISM.md#simulated-garments) • [Earlier garment studies](../garments/README.md) • [Historical context](../HISTORY.md#painted-garment-details)

## Renderer measurements

Production build with touch input at 390 × 844 in Chromium using software WebGL. Values are taken from `?debug` with the HUD hidden for captures. The figures measure scene complexity. They cannot establish frame rate or thermal behaviour on an iPhone.

| View | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 161,101 / 95 | 160,968 / 95 |
| [Approach to the speaker](gate.webp) | 303,844 / 101 | 302,382 / 101 |
| [Conversation](dialogue.webp) | 312,304 / 101 | 312,304 / 101 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
