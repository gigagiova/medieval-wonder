# Ansprand at Porta Aurea

The earlier release is on the left in each comparison. Both sides use the same camera and pose in the Three.js test scene.

![Front](view-0.webp)

[Three-quarter view](view-1.webp) · [Profile](view-2.webp) · [Mid-blink](view-5.webp) · [Closed eyes](view-6.webp) · [Speech stress pose](view-9.webp)

The speech comparison uses a jaw weight of 0.265 on both models. The new game caps speech at 0.225. The [rendering notes](../../REALISM.md#the-guard) cover the sculpt, the facial hair attachments and the change from projected images to surface shading.

## Blink regression

Run the following commands against a development server with Chromium and Python Playwright installed.

```sh
python tools/people/eyelids.py --url http://localhost:5173
python tools/people/check.py --url http://localhost:5173 --guard
```

The first test draws the two eye surfaces in separate colour channels behind the moving eyelids. Each eye must start visible and end fully covered. Neither may gain visible pixels during closure. The front camera measured the following areas in a 512 × 512 render. Both oblique views also passed.

| Blink weight | First eye in pixels | Second eye in pixels |
| ---: | ---: | ---: |
| 0 | 948 | 947 |
| 0.25 | 562 | 577 |
| 0.5 | 186 | 205 |
| 0.75 | 0 | 0 |
| 1 | 0 | 0 |

The seven-resident test runs through 1,050 animation frames. It checks expression positions, normals, surface groups, skinning and distance switching. The head uses 24,868 triangles up close and 2,785 at a distance.

## Street view

![Talking at the gate](conversation.webp)

The touch viewport is 390 × 844 in headless Chromium. The previous conversation used 334,220 triangles and 93 calls. The new one used 342,620 triangles and 93 calls. The close approach used 335,215 triangles and 93 calls. The street capture preceded the final correction to the colour inside the mouth. These counts do not measure frame rate on an iPhone.

## Earlier paper study

<details>
<summary>Archived comparisons</summary>

The left image shows c5e670e. The right shows the new painted guard and paper treatment. The [model and shader notes](../../REALISM.md#ansprand-and-paper) describe how the painted views follow the head.

### Studio

The development scene uses an uncovered soldier with the same outfit, camera, lighting and idle time in both versions. In the actual game this change applies to the second guard at Porta Aurea. That resident previously wore a helmet, which would cover the new hair.

![Front](front.webp)

![Turning](turn.webp)

[Profile](profile.webp) · [Side and ear](hair.webp) · [Nape](nape.webp) · [Opposite side](side.webp)

### Motion

The [motion test](../../../tools/people/check.py) with `--guard` put the new model on the final resident of the seven-person lineup. During 1,050 frames it sampled jaw clearance every fifth frame, checked clothing and hand movement, and exercised both distance meshes. The minimum sampled separation was 9.36 mm over the whole lineup. The largest downward movement of the guard’s jaw key varied by 9.92 mm during speech. This is a sampled check with a 9 mm horizontal tolerance on each axis. It cannot rule out all possible intersections.

| Lineup | Earlier | Updated |
| --- | ---: | ---: |
| Draw calls | 64 | 64 |
| Near triangles | 258,573 | 263,297 |
| Far triangles | 72,854 | 72,598 |

### Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 161,995 / 93 | 158,218 / 88 |
| [Approach](gate.webp) | 317,655 / 95 | 316,797 / 90 |
| [Conversation](dialogue.webp) | 326,115 / 95 | 326,719 / 90 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |

</details>
