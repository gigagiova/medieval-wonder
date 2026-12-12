# Neck, jaw and collar

The earlier game (aaa78e7) is on the left, the new one on the right. The studio views use the same speaker, pose time, light and camera relative to the neck joint. The street views use the production build. See [how the head and tunic share a skeleton](../../REALISM.md#neck-and-jaw).

## Profile and nape

![The monk in profile](profile.webp)

![From behind the ear to the tunic](nape.webp)

![Facing and under the jaw](throat.webp)

[Turn to camera](front.webp) · [Felt cap](felt.webp) · [Water carrier](jar.webp) · [Guard](guard.webp)

## Hair and colour

![Colour on the cheek and neck](jaw.webp)

[Front view](woman.webp) · [Back of the hair](hair.webp)

## Animation checks

The [test](../../../tools/people/check.py) advanced 7 residents through 1,050 frames of walking, idling, speaking, blessing, kneeling and transitions. Every fifth frame it measured the skinned base of the neck relative to the chest and the skinned jaw relative to the moving shirt or mantle. The largest displacement at the base was below 0.01 mm. The smallest sampled vertical gap was 3.61 mm. This test compares vertices within 9 mm in each horizontal axis. It does not establish continuous collision detection for every pose or character. The test checks joint indices and weights at both detail levels.

| Lineup | Earlier | Updated |
| --- | ---: | ---: |
| Draw calls | 64 | 64 |
| Near triangles | 247,709 | 258,573 |
| Far triangles | 69,754 | 72,854 |

## Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 160,689 / 93 | 161,995 / 93 |
| [Approach](gate.webp) | 314,616 / 95 | 317,655 / 95 |
| [Conversation](dialogue.webp) | 322,021 / 95 | 326,115 / 95 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
