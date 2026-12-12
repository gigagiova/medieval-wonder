# Ansprand at Porta Aurea

The left image shows c5e670e. The right shows the new painted guard and paper treatment. The [model and shader notes](../../REALISM.md#ansprand-and-paper) describe how the painted views follow the head.

## Studio

The development scene uses an uncovered soldier with the same outfit, camera, lighting and idle time in both versions. In the actual game this change applies to the second guard at Porta Aurea. That resident previously wore a helmet, which would cover the new hair.

![Front](front.webp)

![Turning](turn.webp)

[Profile](profile.webp) · [Side and ear](hair.webp) · [Nape](nape.webp) · [Opposite side](side.webp)

## Motion

The [motion test](../../../tools/people/check.py) with `--guard` put the new model on the final resident of the seven-person lineup. During 1,050 frames it sampled jaw clearance every fifth frame, checked clothing and hand movement, and exercised both distance meshes. The minimum sampled separation was 9.36 mm over the whole lineup. The largest downward movement of the guard’s jaw key varied by 9.92 mm during speech. This is a sampled check with a 9 mm horizontal tolerance on each axis. It cannot rule out all possible intersections.

| Lineup | Earlier | Updated |
| --- | ---: | ---: |
| Draw calls | 64 | 64 |
| Near triangles | 258,573 | 263,297 |
| Far triangles | 72,854 | 72,598 |

## Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 161,995 / 93 | 158,218 / 88 |
| [Approach](gate.webp) | 317,655 / 95 | 316,797 / 90 |
| [Conversation](dialogue.webp) | 326,115 / 95 | 326,719 / 90 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
