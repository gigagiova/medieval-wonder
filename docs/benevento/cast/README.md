# The illustrated cast

![Six faces in the same studio](six.webp)

The studio lineup shows Lupo, Orsa, Leone, Pietro, Alba and Livia. These names identify the models. Citizens in town can share a model and have different names, dialogue, clothing and colouring.

Each pair below shows the earlier game (8b938c4) on the left and the illustrated version on the right. The speaker, action, elapsed time, light and camera relative to the head joint match. The street views use the production builds. See [the Blender and shading notes](../../REALISM.md#illustrated-residents).

## Faces in motion

![Ursus speaking](front.webp)

![Adalberga speaking](woman.webp)

[Under a felt cap](felt.webp) · [Water carrier](jar.webp) · [Guard](guard.webp)

## Profile and hair

![The monk in profile](profile.webp)

![A side view of the temple and ear](jaw.webp)

[Nape](nape.webp) · [Chignon](hair.webp) · [Throat and binding](throat.webp)

## Animation checks

The [test](../../../tools/people/check.py) advanced 7 residents through 1,050 frames of walking, idling, speaking, blessing, kneeling and transitions. Every fifth frame it measured the skinned base of the neck relative to the chest and the skinned jaw relative to the moving shirt or mantle. The largest displacement at the base was below 0.01 mm. The smallest sampled vertical gap was 13.47 mm. This test compares vertices within 9 mm in each horizontal axis. It does not establish continuous collision detection for every pose or character. The test checks joint indices and weights at both detail levels, checks six expression targets up close and switches the lineup from near to far and back. The smallest sampled range of downward jaw travel during speech was 7.10 mm.

| Lineup | Earlier | Updated |
| --- | ---: | ---: |
| Draw calls | 64 | 64 |
| Near triangles | 258,573 | 275,253 |
| Far triangles | 72,854 | 71,226 |

## Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 161,995 / 93 | 160,999 / 93 |
| [Approach](gate.webp) | 317,655 / 95 | 317,687 / 95 |
| [Conversation](dialogue.webp) | 326,115 / 95 | 326,150 / 95 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
