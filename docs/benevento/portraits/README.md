# Faces and wool

Each pair uses the same resident, camera, lighting and point in the motion. The earlier rendering (5b1521b) is at left or above. See the [art and simulation notes](../../REALISM.md#painted-faces-and-simulated-mantles) for sources and the [costume notes](../HISTORY.md#portraits-and-outer-clothing) for historical limitations.

## Hair, neckline and mantle

![Front of the shawl](wool.webp)

![Profile of the shawl](profile.webp)

![Rear of the shawl](reverse.webp)

[Turned head](ear.webp) • [Back of the hair](hair.webp) • [Neck opening](gold.webp) • [Water jar in conversation](linen.webp)

## Expressions and movement

![Face and beard](smith.webp)

![The older woman](elder.webp)

![Turning to speak](hood.webp)

[Walking](walk.webp) • [Reverse](back.webp) • [Side](side.webp) • [Kneeling](kneel.webp) • [Conversation pose](collar.webp)

## At the gate

![Street lighting](gate.webp)

## Animation test

The [seven-resident test](../../../tools/people/check.py) passed 1,050 simulated frames. It includes transitions, foot and cloth contact, movement bounds and both neck detail levels. The largest mean panel strain measured 10.2%. The highest particle movement on a settled idle step was 1.26 mm.

| Lineup | Earlier | Updated |
| --- | ---: | ---: |
| Draw calls | 78 | 64 |
| Near triangles | 261,857 | 247,709 |
| Far triangles | 75,658 | 69,754 |

## Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 162,339 / 97 | 160,689 / 93 |
| [Approach](gate.webp) | 327,827 / 104 | 314,616 / 95 |
| [Conversation](dialogue.webp) | 327,827 / 104 | 322,021 / 95 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
