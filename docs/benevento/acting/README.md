# Movement and light

The earlier version (de00d2e) appears on the left or above. Both studio captures use the same residents, camera, animation command and elapsed time. Different poses at a given time show the new timing. In the town, streaming can change which frame appears first.

## Carrying a light through town

![Matched frames of a monk with a lantern and a worker with a bucket](carry.webp)

The previous walk fixed the loaded arm in one pose. Now the weight passes from hip to hip. The shoulder turns against it, the elbow flexes and the hanging load swings around the grip. The [recording and animation notes](../../REALISM.md#acting-and-light) describe the source, retargeting and contact solver.

![A step across the full lineup](walk.webp)

[Reverse view](back.webp) • [Profile](side.webp) • [Kneeling](kneel.webp) • [All 35 population groups](occupations.webp)

## Conversation

Portrait phones place [the dialogue](dialogue.webp) below the map and lantern, above the speaker. A long line scrolls inside the parchment. Each new line starts at the top.

![A speaker at Porta Aurea](gate.webp)

![The hand draws in towards the chest](hood.webp)

![An open palm framed by the veil](linen.webp)

![A gesture with one hand occupied](collar.webp)

## Checks

The [test](../../../tools/people/check.py) ran 1,050 frames across seven residents, including walking, stopping, speaking, blessing, kneeling, standing and starting again. At 60 simulated steps per second it recorded the following.

- The smallest elbow excursion in a walk was 24.7°. The smallest shoulder excursion on an arm carrying a hanging load was 9.1°.
- Each speaker raised at least one wrist through 13.1 cm or more. Sampled hand vertices passing across the central chest stayed at least 19.0 cm forward of the spine in the test poses.
- The largest planted-foot displacement in 738 steady walking samples on level ground was 0.002 mm per step. The greatest grip attachment error was under 0.01 mm.
- The smallest proxy clearance over a boot was 18.4 mm. The largest idle movement of a cloth particle in the last eleven steps was 0.90 mm. These are sample checks. Fine folds, hands and layered garments can still intersect between tested points.

## Street measurements

Production build with touch input at 390 × 844 in Chromium using software WebGL. The labels link to matched captures. Counts come from the debug HUD, hidden for the screenshots. They cannot establish frame rate, memory pressure or thermal behaviour on an iPhone.

| View | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 160,883 / 95 | 160,883 / 95 |
| [Approach to the speaker](gate.webp) | 314,795 / 101 | 315,853 / 101 |
| [Conversation](dialogue.webp) | 323,255 / 101 | 323,255 / 101 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
