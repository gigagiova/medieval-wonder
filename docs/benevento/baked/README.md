# Drapery and portraits

The earlier build (b735ef5) appears above the new build in wide shots and to its left in portrait shots. Camera, cast, pose and timing match in the studio. Street views share the same starting positions and cameras. Streaming can change the frame at which a resident moves.

![The same stride before and after the garment bake](walk.webp)

![A working tunic and hood](hood.webp)

![Linen and a wool dress](linen.webp)

![Tunic and embroidered collar](collar.webp)

![A tunic in candlelight at the gate](gate.webp)

![A wool hood and the shaped mantle](hood.webp)

![The linen opening and folds over the shoulders](linen.webp)

![The tunic and neck opening](collar.webp)

The five panels settle offline on dress forms. Their shapes and a shared normal and occlusion texture travel with the animated body. The skirt and mantle respond to contact in real time on nearby residents. The upper body, sleeves and head covering use baked folds and skeletal movement. Light on the faces and cloth comes from the scene.

## Motion checks

- [Reverse view](back.webp), [profile](side.webp) and [kneeling](kneel.webp)
- [All 35 population groups](occupations.webp)

The [animation test](../../../tools/people/check.py) ran 1,050 frames with seven residents. The walk, stop, conversation, blessing, kneel and return to standing exercise both short and ankle-length garments. It checks pinned points, leg, shoe and arm contacts, near and far detail, the reset after a teleport and the result of holding the same pose at 30, 60 and 120 Hz. The greatest motion of a cloth particle over a single 60 Hz step in the final eleven frames of each idle segment was 1.45 mm. In 3,012 samples over the toe boxes during walking, the smallest clearance above the estimated boot profile was 24.5 mm. The test covers the proxy particles. Smaller folds between them can still overlap adjacent surfaces.

[Rebuilding the bake](../../REALISM.md#baked-drapery) • [Earlier simulation](../drape/README.md) • [Historical context](../HISTORY.md#baked-garments-and-portrait-lighting)

## Renderer measurements

Production build with touch input at 390 × 844 in Chromium using software WebGL. Values are taken from `?debug` with the HUD hidden for captures. The figures measure scene complexity. They cannot establish frame rate or thermal behaviour on an iPhone.

| View | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 160,968 / 95 | 160,883 / 95 |
| [Approach to the speaker](gate.webp) | 302,382 / 101 | 314,795 / 101 |
| [Conversation](dialogue.webp) | 312,304 / 101 | 323,255 / 101 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
