# Residents of Beneventum

The default characters use a shared anatomical rig with clothing cut in bind space, a face mounted on a head joint and a hand on each wrist. See [rendering notes](../../REALISM.md#residents-at-conversation-distance) and [source credits](../../../public/models/people/CREDITS.md).

## Matched cameras

The earlier captures are from 8c7a06b. Both runs use the same seven roles, seeds, simulated times and cameras. The casting and motion changed, so the pose and person selected for a role can differ. The grey studio background makes it easier to see holes in cloth.

| View | Earlier kit | New rig |
| --- | --- | --- |
| At rest | [Before](idle-before.webp) | [After](idle-after.webp) |
| Walking | [Before](walk-before.webp) | [After](walk-after.webp) |
| Walking away | [Before](rear-before.webp) | [After](rear-after.webp) |
| Speaking | [Before](talk-before.webp) | [After](talk-after.webp) |
| Water carrier | [Before](face3-before.webp) | [After](face3-after.webp) |

[One example from each of 35 population groups](groups.webp) in walking poses. The five rows were captured separately from the population test scene. The workshop aprons share their folds with the garment underneath.

The seven-person close test went from 98 calls and 103,926 triangles to 71 calls and 140,626 triangles. Detailed hands account for 25,536 triangles of the total at close range beyond the cost of the coarse hand meshes. The far hand costs 608 triangles and the near hand 2,432. The game switches at seven metres. Distant garments keep their hem and cuff rows, using fewer points around each ring. Crossing nine metres switches to the smaller index range. Coming within eight metres restores the full mesh. A test of the same seven people went from 140,626 triangles up close to 65,332 at twelve metres and back to 140,626.

The world renderer also sorts each cell into a 7 × 7 grid. Finer bounds keep more offscreen street geometry out of the narrow view during conversations. Run `npx tsx tools/check-clusters.ts` to exercise each visibility bit and its corresponding draw range.

## Reproducing the checks

Start Vite with `npm run dev`. With Python Playwright and Chromium installed, run

```sh
python tools/people/check.py --out /tmp/people
python tools/people/check.py --before --out /tmp/previous
```

The motion test checks skin indices and weights, joint transforms for 1,050 frames at 60 Hz and the motion of the planted foot on level ground. The run after the gallery capture recorded 768 stance samples, with maximum drift below 0.002 mm per frame. This measures the middle of a straight stance at constant speed. Turns, slopes, starts and stops are outside that drift measurement. The test cannot detect every visual intersection.

The portraits and hands are committed as small glTF files. To regenerate them from the existing scans, run `python tools/people/bake.py` with NumPy and SciPy installed. The development pages use the default rig unless a legacy kit is requested. The earlier importer test remains separate.

## Street views

The phone-sized runs used the production build in Chromium with software WebGL, touch input, a 390 × 844 viewport and device scale 1. The table records the debug renderer counters for each view. The HUD was hidden for the images. The street population changes with simulation time and visibility. These measurements describe the sampled views, and do not establish sustained performance on a physical phone.

| View | Earlier triangles / calls | Final triangles / calls |
| --- | ---: | ---: |
| Porta Aurea | [195,407 / 121](gate-before.webp) | [159,163 / 95](gate-after.webp) |
| Curtis Ducis | [271,395 / 105](court-before.webp) | [251,531 / 106](court-after.webp) |
| Forum | [235,880 / 47](forum-before.webp) | [203,105 / 47](forum-after.webp) |
| Gate conversation | [415,173 / 101](speech-before.webp) | [304,578 / 101](speech-after.webp) |

The first three comparisons use 8c7a06b as the baseline. The gate conversation compares two passes of the **new** rig, before and after distant garment simplification and finer scenery culling. Tap Talk to open the dialogue and Goodbye to close it. Both taps were checked in the phone-sized run.

The detailed hands and portraits use earlier licensed source meshes. There are five base faces across the population, so faces repeat. The procedural outfits and motion can still intersect at extreme poses. The renderer uses the same quality settings on phones and desktops.
