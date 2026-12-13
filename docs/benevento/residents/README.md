# Residents of Beneventum

The default characters use a shared anatomical rig with clothing cut in bind space, a face mounted on a head joint and a hand on each wrist. See [rendering notes](../../REALISM.md#residents-at-conversation-distance) and [source credits](../../../public/models/people/CREDITS.md).

## Men's hairlines

The [earlier](hairline-earlier.webp) and [revised](hairline-revised.webp) views show Natan, Gisulf, Paulus and Ansprand at the same angles and lighting. The earlier heads are from a40c91f. The temple now comes farther forward, the hair curves over the upper rim of the ear and the locks descend close behind it. Natan's fringe sits closer to his forehead. The young, middle-aged, elder and monastic cuts share the ear fitting. Ansprand retains his own cut.

The bake uses distance to skin to soften hair roots. A triangle in a fold behind the ear could mark an exposed lock as buried and give it a patch of skin colour. The updated bake checks whether an outward ray actually meets skin. This also corrected a patch on the older women's texture. The game uses the existing texture channel with no additional shader work. The exported asset tests check both ear contours and sample the contact mask on the outer locks of all six fitted heads.

[Frater Ursinus, the cellarer at San Modesto](tonsure.webp), wears the circular tonsure shared by the monks. In the earlier render a sweep of hair from the back crossed the shaved crown. The revised hair follows the shape of the scalp around the entire opening. Its size and the length of the remaining hair are artistic choices.

## Head position and throat shape

The [earlier](posture-earlier.webp) and [revised](posture-revised.webp) profiles show the spinner, the lamp bearer, Natan and Ansprand in the same lighting. The earlier image uses the neck fit from 4e30a5e with a preliminary shading pass on the women's hair. Both sets hold the head and spine in their resting orientations to isolate the silhouette.

The head pivot moved back 15 mm on the women's rig and 10 mm on the men's rig. The earlier neck fitting pulled the nape forward and narrowed the sides below the jaw. The women's neck now retains its sculpted width and gains support at the back. The men's necks broaden through the middle and the throat tapers into the sternum. The last part of the turn now eases into the stationary collar. Both detail levels share the fitting. The women's swept hair also uses area-weighted normals at narrow folds to soften a triangular lighting artifact above the ear.

The portrait test in `tools/people/check.py` now intersects the actual skin triangles with three horizontal planes between the collar and jaw. These are regression checks for this rig. On the spinner the front-to-back depth at those levels now measures 98, 94 and 93 mm before character scaling. Natan measures 104, 107 and 104 mm. The fitting uses the existing mesh and skeleton.

## Hair around the ears

The [earlier close-ups](temple-earlier.webp) at aa5e527 and [revised close-ups](temple-revised.webp) show the spinner and lamp bearer in both profiles and at an oblique angle. On both female heads the ear sits forward of the centre of the skull. The previous hairline assumed the opening for the ear was centred much farther back. A lock crossed the ear and a large patch of scalp showed behind it.

The new hairline follows the temple, turns over the upper rim and descends directly behind the ear. The swept lock and the roots form a single surface. The generator checks for coincident points at the precision used in the game before accepting a hair mesh. The exported model test checks the roots on both sides. The same seven-person close-up now draws 297,891 triangles in 64 calls, four more triangles in total. The facial sculpt, expressions and costume are unchanged from the study below.

## Facial proportions and speech

Each row shows one character at rest, facing forward, at three quarters and in profile. The camera, lighting, pose and costume match the earlier build at 6990325.

| Characters, top to bottom | Earlier | Revised |
| --- | --- | --- |
| Spinner, lamp bearer, mother, abbess | [Profiles](anatomy-women-earlier.webp) | [Profiles](anatomy-women-revised.webp) |
| Natan, Gisulf, Paulus, Ansprand | [Profiles](anatomy-men-earlier.webp) | [Profiles](anatomy-men-revised.webp) |

The spinner's nose used to turn up while the jaw widened beneath the cheeks. Her lips sat too far ahead of her chin in profile. The Blender sculpt now shapes the nasal bridge separately from the tip, rounds the transition into the mouth and carries the jaw forward under the lower lip. The same coordinate changes apply to the expression shapes. Both women's heads, three men's heads and the monk were rebuilt at both detail levels. Ansprand keeps his own sculpt. All share the softer shading and reduced lip-corner lift as the jaw opens.

These are artistic choices. The profile checks in `tools/anso/check.py` use the fixed vertex order of the six rebuilt heads and check the nose, lips and chin against these designs before the game applies individual variations. The measurements describe this cast only. A separate rendering check sampled the teeth at three angles on seven characters. They were occluded at rest and visible with the jaw open in all 21 views.

At 390 × 844 in software Chromium, the Dianare group drew 170,466 triangles in 46 calls and the speaking lamp bearer drew 154,689 in 40 calls. The test used the production build with rendering limited to selected frames and checked the transition back to exploration. These counts do not measure frame rate on a physical phone. The close seven-person studio view stayed at 297,887 triangles in 64 calls.

## Neck movement and collars

The paired renders use the same cast, light, camera offset, speech clock and gaze targets. The earlier build is dd27259. The close-ups show the spinner, the mother, Natan and Gisulf from the front, side and rear. The turn study replaces Gisulf with Ansprand and moves the listener high to the speaker’s right, low to the left and back to the right.

| Study | Earlier | Revised |
| --- | --- | --- |
| Jaw, collar and nape | [Four speakers](neck-close-earlier.webp) | [Four speakers](neck-close-revised.webp) |
| Diagonal turns | [Three targets](neck-stress-earlier.webp) | [Three targets](neck-stress-revised.webp) |

The head and upper spine share the turn over a wider patch of skin. The rig limits the combined nod, tilt and turn before dividing them between the joints. It solves the remaining skull rotation in the local neck frame using [Three.js quaternions](https://threejs.org/docs/#Quaternion). The base of the throat stays with the chest. At bind time, adjacent skin normals are averaged locally, fading out towards the jaw. This keeps the narrow triangles below the chin from producing alternating streaks. A shorter haircut also fades the old hair contact shadow. The top eight rows of the mantle now curve out from the rolled binding to the settled cloth. These adjustments reuse the same triangles, materials and textures.

The 1,050-frame check in `tools/people/check.py` is followed by a 140-frame moving gaze test per resident at 30 Hz. It compares the CPU-skinned throat triangles with their resting areas and normals in chest space. In the default seven-person lineup the smallest area ratio was 0.506, the largest 1.960 and the maximum fore-and-aft displacement of the head joint was 6.4 mm. No sampled triangle reversed its normal. These are regression checks for these poses, not anatomical limits. They exclude the mouth cavity, very small triangles and final shader displacements.

With a 390 × 844 touch viewport in software Chromium, the production Dianare scene drew 170,470 triangles in 46 calls for the group and 154,708 in 40 calls for the lamp bearer. The test rendered selected frames and checked the return to free exploration. This measures draw cost for those frames only. The seven-character studio remained at 297,887 triangles and 64 calls up close.

## Portraits and reactions

The spinner, Rodelinda, the lamp bearer and the mother each perform the same exercise. Read each row from left to right. The first frame is at rest. The remaining frames are 0.4, 1.07, 1.5 and 2.37 seconds into a reply. The camera follows the head joint, with the clothes hidden to isolate the facial motion. The lighting, casting, poses and clock match across the three runs.

### Earlier performance · cbd51a1

![Earlier four reactions](portraits-women-before.webp)

### Intermediate performance · 60fd4ad

![Before fitting teeth and reducing the upper face motion](portraits-women-interim.webp)

### Revised performance

![Four reactions from listening to speaking](portraits-women-after.webp)

The inner brow moves with the skin below it. The cheeks and lip corners follow a separate curve that lags the eyes. A question can interrupt a smile. Tension in the gallery, the siege or the river scene changes the expression during pauses. The abridged street mesh still drops facial animation beyond conversational distance. These are invented performances, with no phoneme alignment.

### Cast study

The first row shows Ansprand, the spinner, the lamp bearer and Rodelinda. The second shows Natan, Gisulf, Maurus and the bishop. The third shows the smith, the mother, Wido and Paulus.

![Earlier cast, at rest](portraits-earlier.webp)
![Updated cast, at rest](portraits-listening.webp)
![Before grooming and teeth, in speech at three quarters](portraits-speaking-interim.webp)
![Updated cast, in speech at three quarters](portraits-speaking.webp)

Ansprand retains his original facial sculpt. The remaining 24 story parts and 20 other fixed roles have individual designs in [portraits.ts](../../../src/people/portraits.ts). Seven recurring characters use the same design at their station and on stage. Street residents draw a repeatable combination without consuming the random numbers used for clothing and movement. Silhouette changes use both detail levels of the existing seven base heads. See [the historical limits of the hair study](../HISTORY.md#hair-and-speech-in-the-portrait-studies).

![Front, three-quarter, profile and rear views of the hair](portraits-hair.webp)

The upper and lower arches share the portrait draw. The visible enamel is a curved strip of incisors and canines. The lower teeth follow the jaw displacement at the inner lip. Both arches stay rigid during mouth rounding and smiles. [The fitting code](../../../src/people/dentition.ts) uses the MPFB vertex order from the portrait exporter. Recheck the two mouth landmarks if that order changes. Each near head adds 150 vertices and 192 triangles. The distant mesh stays unchanged. The seven-person test submits 297,887 triangles in 64 calls up close and 65,042 at a distance.

## Shoulders, faces and grips

Each pair shows the earlier version (ec06889) on the left and the revision on the right. These are the game's 3D characters in studio light. The comparison keeps the cast, camera and animation times fixed. Hand close-ups follow the wrist. The side view isolates the neck adjustment, and the facial sequence samples five moments from listening through speech.

![Spinner, abbess and guard walking](motion-walk.webp)
![Spinner and Natan raising their arms](motion-sleeve.webp)
![Turning in profile](motion-side.webp)
![Five frames of the spinner, abbess, Natan and Ansprand](motion-expression.webp)
![Lamp bearer and spinners at the river](motion-water.webp)

| Prop | Earlier and revised |
| --- | --- |
| Lamp | ![Lamp loop](motion-lamp.webp) |
| Basket | ![Bent wicker](motion-basket.webp) |
| Bishop’s cup | ![Stem between the fingers](motion-cup.webp) |
| Paulus’s list | ![Pinched edge](motion-roll.webp) |

The cuts vary the distance between the shoulders, width of the ribcage, waist, hips and sleeve circumference independently. The average dressed shoulder span across sampled adult roles is about 40 cm for women and 49 cm for men in plain tunics, 42 cm and 52 cm with mantles. These are artistic choices. Children retain their own proportions. The hips, legs and skirt now use the same joint spacing as the walking solver.

A rounded armhole joins the sleeve to the tunic. Both loops share skin weights and normals at the seam. Coarser garments retain matching stitches. Refit the mantle in Blender after changing the cut, following [the handover](../../HANDOVER.md). The two detail levels share the new neck profile. The jaw pivots lower and a little further forward, with the garment end of the neck pinned in place. Eye targets account for kneeling and individual height. Story listeners retain expression shapes in close shots. The upper lids, brows and lips respond to gaze, speech and the outcome at the bridge. The small changes in fixation follow the principle in Lee et al., [Eyes Alive](https://doi.org/10.1145/566570.566629) (2002). Speech is procedural, without audio alignment.

The hand exporter curls each finger around a common channel. The grip anchor is scaled in wrist space, with separate contact points for supporting a handle and pinching wool or parchment. The cup has room for the fist along its stem. The sheet bends at the margin and can overlap the finger pads by a few millimetres. The handles use authored contact geometry, so the hands do not solve arbitrary object shapes at run time.

Run `python tools/people/check.py --url http://localhost:5173` against Vite. Across 1,050 test frames on seven residents, paired sleeve vertices stayed together, the sampled minimum jaw clearance was 13.4 mm and the largest handle anchor displacement was below 0.01 mm. The jaw measurement uses the skin surface, excluding hanging beard tips. The studio lineup submitted 296,543 triangles in 64 calls up close and 65,042 triangles at street detail. Run `npx tsx tools/people/path.mjs` for the two hip widths at 24, 30, 60 and 120 Hz.

In a 390 × 844 Chromium viewport, the Dianare group shot submitted 179,415 triangles in 50 calls and the lamp bearer’s close-up submitted 165,244 in 44. The test ran the production simulation with selected WebGL frames rendered in SwiftShader. These are geometry counts, not hardware frame rates. Leaving the conversation restored the camera and removed all three actors.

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
