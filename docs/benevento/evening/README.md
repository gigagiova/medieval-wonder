# Evening on the Via Traiana

The [reference and rendering notes](../../REALISM.md#carved-forms-and-evening-light)
describe the approach. See [the archaeology notes](../HISTORY.md#working-yards-and-the-via-traiana)
for the distinction between evidence and interpretation. Each comparison puts the earlier version
first, above or on the left. These are game renders.

![Entry from the Via Traiana](road.webp)

[Map](map.webp) · [Approach from inside the gate](entry.webp) · [Ducal court](court.webp) · [Forum](forum.webp)

## The guard

![Ansprand turning](turn.webp)

[Front](front.webp) · [Profile](profile.webp) · [Other side](side.webp) · [Side and hair](hair.webp) · [Nape](nape.webp)

The cast retains its body proportions. Ansprand has the new Blender sculpture and hair.
The other five mesh families have the new portrait texture, cheek and nose shaping
and hair shading. In the seven-person guard test, 1,050 frames passed with
a minimum sampled jaw clearance of 9.36 mm. The test samples every fifth frame.
The finest surface details can still show joins around the temples and eyes.

## Yard plans

The same planner feeds the worker, collision builder and map.
Counts from `npx tsx tools/count-yards.ts` cover 236 plots.
Each ruin count represents one stretch of wall. Several can belong to one room.
The custom gate scene is separate.

| Feature | Previous | Updated |
| --- | ---: | ---: |
| Surviving wall sections | 28 | 532 |
| Salvage groups | 16 | 236 |
| Firewood stacks | 116 | 288 |
| Small props and plants | 307 | 921 |
| Huts and sheds | 66 | 66 |
| Planted trees in plots | 415 | 353 |
| Graves | 84 | 84 |

All 30 access checks passed in `tools/check-plan-access.ts`. This tests connectivity
in the street raster. It does not simulate walking around every loose stone.

## Phone-sized views

The table gives triangles and draw calls at 390 × 844 with touch controls.
The street comparison uses the previous paper build and the new town during
the character review, before the last adjustments to the guard's eyes and hair.
The studio, approach and map show the final treatment. The approach at 800 × 500
went from 251,395 triangles and 88 calls to 281,432 triangles and 99 calls.
Chromium used software WebGL, so these checks do not establish phone frame rates.

| View | Previous | Updated |
| --- | ---: | ---: |
| [Gate](entry.webp) | 158,218 / 88 | 170,580 / 95 |
| [Guard](gate.webp) | 316,797 / 90 | 325,502 / 93 |
| [Dialogue](dialogue.webp) | 326,719 / 90 | 334,220 / 93 |
| [Court](court.webp) | 251,531 / 106 | 251,816 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 208,054 / 47 |
