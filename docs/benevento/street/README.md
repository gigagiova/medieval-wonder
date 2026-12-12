# Street performance

The upper row or left image shows 66d82b0. The lower row or right image shows the new performance. The studio camera, character, path, lighting and timing are matched.

![Approach, stop and conversation under a moving gaze](exchange.webp)

[A recorded explanation](../../REALISM.md#street-performance) drives the speaker's shoulders, arms and head. Three excerpts alternate. The hands retain their own timing and the eyes can turn towards the other person before the head does. The grounded walk also uses the distance and orientation of each planted sole during turns.

![A resident at the gate](gate.webp)

![Wool and a pointed cowl](hood.webp)

![A veil and the gesture of the hands](linen.webp)

![A single free hand](collar.webp)

[Walking](walk.webp) • [Reverse](back.webp) • [Profile](side.webp) • [Kneeling](kneel.webp) • [All 35 groups](occupations.webp)

## Turning on a slope

Run `npx tsx tools/people/path.mjs`. The harness walks a curved route up a small slope, turns while stopping, waits for the feet to settle and restarts. The table gives the highest mean horizontal ankle speed among ten starting phases during the sampled support window. A planted foot has a target speed of zero. Lower values indicate less sliding. The earlier numbers use the same harness on 66d82b0 without the new assertions.

| Simulation rate | Earlier m/s | Updated m/s |
| --- | ---: | ---: |
| 24 Hz | 0.1457 | 0.0131 |
| 30 Hz | 0.1403 | 0.0136 |
| 60 Hz | 0.1356 | 0.0189 |
| 120 Hz | 0.1311 | 0.0190 |

At 60 Hz this is a reduction of 86% in that test. Some slip remains when the requested foot position would take the leg past its reach or across the other leg.

## Conversation and clothing

The [seven-resident check](../../../tools/people/check.py) runs 1,050 simulated frames. The smallest vertical range of the more active wrist in the speech test changed from 13.1 cm to 32.9 cm. The highest measured mean edge strain of a cloth panel was 11.3%. Contacts use simplified body shapes, so small overlaps can still occur between samples.

## Streets at 390 × 844

Touch controls and dialogue were tested in Chromium with software WebGL. These counts come from the production debug HUD. Streaming can vary between runs. Device frame rate and thermals remain unmeasured.

| Location | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 160,883 / 95 | 162,339 / 97 |
| [Approach](gate.webp) | 315,853 / 101 | 327,827 / 104 |
| [Conversation](dialogue.webp) | 323,255 / 101 | 327,827 / 104 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |
