# Dramatic realism on a phone: techniques adopted

Research notes behind the lighting / shading / atmosphere / post work, with
what each technique fixes, what it costs on a phone, and where a published
implementation exists. "Adopted" items are in the code (file named); the rest
are candidates.

## Why surfaces read as plastic or clay (diagnosis)

Plastic is rarely specular in this game (world specular is already ~0):

- **Flat, shadowless, ambient-dominated light.** Under even IBL, normal maps
  and scanned relief barely change the shading, so a stone wall reads as a
  smooth moulded skin. Real overcast dusk still has a direction (the bright
  part of the sky) and strong *occlusion* (alley floors, joints, eaves).
- **Albedo too uniform, roughness too uniform.** Polycount critiques of
  "plastic" materials repeatedly point at missing large/medium-scale tone and
  roughness variation and wear that ignores the surface (dirt where water and
  dust collect, clean where exposed) — e.g.
  [polycount 1](https://polycount.com/discussion/comment/2297215),
  [polycount 2](https://polycount.com/discussion/comment/2650004).
- **AO applied like a tint, not like occlusion.** Multiplying albedo by AO
  darkens direct and indirect light equally and flattens contrast. Engines
  separate: full AO (with multi-bounce) on indirect diffuse, *specular
  occlusion* on reflections, and *micro-shadowing* on direct light.

## Lighting

| Technique | Fixes | Phone cost | Implementation | Status |
|---|---|---|---|---|
| Sky occlusion and heightfield sun shadows from static streets and landmarks | alley floors stay dark while upper walls catch the sun, independent of the street detail currently loaded | 2 fetches/pixel, one 1024² half-float field, usually 4 new 256² tiles per 44 m | `tools/compile-light.ts`, `src/light-tiles.ts` and `src/lightfield.ts` | adopted |
| Low key light from the bright west of the overcast (directional, ~19°) | gives normal maps and relief something to respond to | free (one light) | three.js DirectionalLight | adopted |
| Micro-shadowing from the AO map on *direct* light, `saturate(abs(NoL) + 2·ao² − 1)` | relief shadows itself under the key light; no flat "painted" AO | ~4 ALU | Naughty Dog, [Technical Art of Uncharted 4](https://advances.realtimerendering.com/other/2016/naughty_dog/index.html); Unity HDRP [Micro Shadows](https://docs.unity3d.com/Packages/hdrp/manual/Override-Micro-Shadows.html) | adopted |
| Multi-bounce AO (GTAO polynomial per albedo) on indirect diffuse | dark materials' crevices go properly dark, light ones keep some bounce | ~6 ALU | Jimenez et al., [Practical Real-Time Strategies for Accurate Indirect Occlusion](https://www.activision.com/cdn/research/Practical_Real_Time_Strategies_for_Accurate_Indirect_Occlusion_NEW%20VERSION_COLOR.pdf) | adopted |
| Specular occlusion from AO, NoV and roughness | no sky sheen inside crevices and joints (one of the plastic tells) | ~5 ALU | Lagarde & de Rousiers, [Moving Frostbite to PBR](https://careers.ea.com/frostbite/news/moving-frostbite-to-pb) §4.10.2; Lygia [specularAO.glsl](https://git.gay/kaneraZh/lygia/src/branch/main/lighting/common/specularAO.glsl) | adopted |
| Screen-space AO (N8AO) at half res, depth-aware upsample | contacts, creases | existing pass | `n8ao` | kept; per-frame transparency detection and its two extra scene renders removed |

### Moving the light field

The dusk sun and the architecture stay fixed. The build rasterises the highest
opaque surface at each sample, then evaluates the same 36 shadow samples and
three sky scales across a shared height pyramid before splitting it into tiles.
This is an approximation. Roofs occlude the floors below, and tile lighting
does not include individual moving people or foliage. Shading, firelight and
mist still run in the game.

The 176 m window wraps on both axes, using the incremental update in
[Asirvatham and Hoppe, GPU Gems 2, chapter 2, section 2.3](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry).
The player keeps the existing complete field while the next edge downloads.
A missed download, Save-Data, an unsupported decoder or travel beyond coverage
can use the original local bake. Use `?procedural` to exercise that path.

## Shading

| Technique | Fixes | Phone cost | Implementation | Status |
|---|---|---|---|---|
| Height-blended layers (dirt/moss/damp settle in the low parts of the height map first) | crisp joints, dirt in crevices, wet bases of walls | 0 extra fetches (height already in the packed map) | Unreal "HeightLerp" / [Unigine blend by height](https://developer.unigine.com/ch/docs/2.16/content/materials/graph/samples/blend_by_height/) | adopted |
| Cavity darkening of albedo from the scanned height | joints and pores read deep | free | — | adopted |
| Per-stone / per-patch tone and roughness variation at several scales | uniform "painted" surfaces | 0–1 fetch (existing noise texture) | polycount advice above | adopted |
| Stronger normals for stone near the camera | relief responds to the key light | free | — | adopted |
| Wet only where water lies (gutters, puddles in low spots, film between cobbles, damp wall bases): low roughness and full specular there, matte elsewhere | the "wet street" read of A Plague Tale / TLOU2 without plastic dry stone | free (mask from existing height + town maps) | — | adopted |
| Decaying lime render over rubble (height-blended patches with a dark lip) | smooth plaster read as clay | +1 planar sample set on plaster only | — | adopted |
| Less metre-scale geometric displacement on masonry (bulge/lean kept) | smooth-normal dents read as moulded clay | free (load-time) | — | adopted |
| River ripples, depth-dependent silt and reflection of our sky | hard outlines at the waterline | 16 KiB depth texture, no extra draws | — | adopted |
| Skin: wrapped diffuse with a red-shifted terminator (cheap pre-integrated SSS) | waxy/plastic faces | a few ALU | NVIDIA [GPU Gems ch.16](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering); Penner, [Pre-Integrated Skin Shading](https://www.slideshare.net/slideshow/penner-preintegrated-skin-rendering-siggraph-2011-advances-in-realtime-rendering-course/13966747) | already in `src/npc/scan.ts`; tuned |
| Cloth: rough dielectric base, energy-compensated Charlie sheen, subtle weave normals | bright artificial rims and exaggerated faceting | physical sheen ALU; no extra draw pass | [Three.js physical lighting](https://github.com/mrdoob/three.js/blob/dev/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js); [Filament cloth model](https://github.com/google/filament/blob/main/shaders/src/surface_shading_model_cloth.fs) | implemented in `src/npc/fabric.ts`; the controlled comparison (`docs/npc-audit/README.md`) was lost: it was never committed and the workspace that held it failed (see [docs/npc/WARDROBE.md](npc/WARDROBE.md#lost-work)) |

### Worn earth

Run `node tools/bake-worn-earth.cjs` to regenerate the 320 × 320 linear
PNG. It tiles every 7.04 metres. Red and green hold the slopes, blue
carries the pigment and limestone flecks, and alpha holds cavity shading.
The ground uses this in place of the sward normal map. The grass colour
map still supplies individual fibres. Warped mud and grass samples use
[explicit derivatives](https://registry.khronos.org/OpenGL-Refpages/es3.0/html/textureGrad.xhtml)
to select mip levels across branches. Fine grain recedes between 4 and
11 metres. Unpaved ground exits before the stone texture lookups. A
height-weighted transition keeps the same earth along paving edges.
There is no new ground mesh or draw pass.

### Waterlines

The Sabato and Calore extend under dry land. Their visible shores follow the
intersection with the terrain. Rasterise the same river triangles that face
upwards in the renderer. Subtract the ground height
on the fixed terrain grid and keep the top sheet at overlaps. Both materials
sample the resulting signed depth. The bank loses grass in damp pockets and
the shallows reveal the lit bed through the first 24 cm of water. Ripples and
reflections build up farther out. See Mark Finch, [Effective Water Simulation
from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models),
GPU Gems, chapter 1, for depth-dependent water shading.

The 128 × 128 R8 window moves after 8 m of travel along either axis. Its
influence fades between 20 and 30 m. Ground reads depth in the vertex shader.
The river adds two fragment texture reads for depth and mottling. There is
no scene-colour copy. The baths, well and cistern use local distances to
their masonry instead. Keep the steps and fallen shaft in `src/waterline.ts`
aligned with `src/baths.ts` when changing those shapes.

## Atmosphere

| Technique | Fixes | Phone cost | Status |
|---|---|---|---|
| Analytic height fog (closed-form integral) | gentle depth cue at every distance | arithmetic only | adopted (`applyAtmos`) |
| Shadowed scattering and drifting banks integrated along the same ray | mist in hollows, clear faces and sheltered rooms | 12 pairs of field and noise reads at ¼ of the pixels | adopted (`src/shafts.ts`) |
| Analytic lamp halos (1/(h²+t²) integrated in closed form) | warm pools in the cold mist | per lamp ALU, skipped for dark lamps | kept |
| Mist dimmed by sky visibility | interiors not filled with outdoor haze | 1 fetch | adopted |

### Distant riverbanks

The horizon belongs to the same depth-aware pass as the moving banks.
At a low angle the background is moonlit mist. Higher up, it blends into
the sky dome's own cloud and moon shader. The compositing pass fades distant
surfaces toward that background after contact shadows and before adding
the bank illumination. The light integral stops at the same distance on a
sky ray and on a fully faded surface, so removing the surface cannot change
the length of the illuminated path. The outdoor culler keeps a metre of
margin beyond the full fade at 90 m.

The local river level comes from the nearest surveyed reach. An extra
layer of mist follows that height, using the existing wind and noise
samples. It starts 27 m from the eye and thins to zero 3.6 m above the
water. Its strength falls off with distance from the channel. This is an
approximation of moisture in the valley and adds no render targets or
draw calls. The sky calculation costs extra shading on distant elevated
surfaces. The integration and reconstruction references below also apply
to this layer.

### Winter streets

The even haze uses a closed-form integral in `applyAtmosFrom`. The extra winter mist moves
through the world with the flurries. Previously the noise at the far end of
each ray controlled all the air in front of it. A change of background
could change the whole foreground.

Now the light shaft pass samples moving banks along each ray. Each interval
uses exponential transmittance. The light field supplies the local ground
height and shelter under roofs. The extra mist builds up from two to nine
metres away, thins over the roofs and fades underground. The pass stores
opacity, integrated illumination and distance in unused channels. Four
depth-weighted samples reconstruct the result around doorways and faces.
The changes reuse the existing render targets and remove two material
texture lookups. Their actual frame cost depends on overdraw and the GPU.

References include Sébastien Hillaire’s [Physically-Based Volumetric Lighting
in Frostbite](https://advances.realtimerendering.com/s2015/index.html) for
light transport through a segment and Kopf et al., [Joint Bilateral
Upsampling](https://johanneskopf.de/publications/jbu/) for using full-resolution
geometry to reconstruct a lower-resolution signal.

The WebGL2 shader probe below isolates the same pairs of occluders at
eight depths. The far plane and floor use constant base colours to expose
the atmospheric gradient. Both images use the same camera and clock.
These are diagnostic images with no game assets or final colour grade.

| Earlier | Revised |
|---|---|
| ![Surface samples](benevento/mist/before.png) | ![Integrated air](benevento/mist/after.png) |

`makeSnow` in `src/materials.ts` replaces the outdoor dust draw with a single
world-space point cloud. Each flake drifts at its own speed. The vertex shader
samples the existing top-down light field once per point and fades the flake
as it reaches a roof or the street. The game skips the draw underground.
No snow texture, new render target or per-frame particle upload is required.

The implementation draws on the [Three.js point sprite example](https://threejs.org/examples/webgl_points_sprites.html)
and the [Unity Visual Effect Graph depth buffer collision technique](https://docs.unity3d.com/Packages/com.unity.visualeffectgraph@14.0/manual/Block-CollideWithDepthBuffer.html).
Here the depth comes from above town, so roofs still shield rooms when the
player looks horizontally.

## Sky

- Domain-warped cloud deck from the shared noise texture (3 fetches), with
  dense dark bellies against a paler deck and a grey (not warm) glow in the
  west; swept side by side for value structure (bright sky vs dark streets).

## Tone and grade

- **AgX** instead of ACES: no hue skew in lamps, greyer highlights, better for
  grading ([three.js tone mapping overview](https://discourse.threejs.org/t/tone-mapping-overview/75204)).
  Khronos PBR Neutral keeps colours "true" but deep shadows darker and light
  colours saturated — not wanted for a desaturated dusk.
- No film grain or chromatic fringe (they read as an old filter); a dither
  below one 8-bit step only.
- FXAA in the grade pass (the scene target is single-sampled).
- Film-still grade: S-curve, split toning (cold shadows, faint warm
  highlights), colour muted except warm firelight, vignette; bloom only
  above 0.95 (lamps, fire).

## Character reconstruction

The earlier NPC audit (`docs/npc-audit/README.md`) and cloak research
(`docs/npc-audit/CLOAKS.md`) are lost: they were never committed and the workspace that held them failed (see [docs/npc/WARDROBE.md](npc/WARDROBE.md#lost-work)).
What replaced them, with sources: [docs/npc/WARDROBE.md](npc/WARDROBE.md)
(belts, necklines, cloth/body clearance, wrists) and
[tools/npc3/wardrobe.json](../tools/npc3/wardrobe.json).

| Technique | Fixes | Phone cost | Implementation | Status |
|---|---|---|---|---|
| Belt cinch by position-based cloth projection, edge lengths kept (Müller et al., [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf), 2007; Macklin et al., [XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf), 2016) | a belt that floats on a loose tunic, or a belted tunic whose panels were reshaped | none (offline, `tools/npc3/wardrobe_build.py`) | home-made numpy solver | adopted |
| Garment vertices pushed out of limb capsules after skinning (the capsule colliders of game cloth: [NVIDIA NvCloth](https://github.com/NVIDIAGameWorks/NvCloth), [Unity Cloth](https://docs.unity3d.com/Manual/class-Cloth.html)) | legs, feet, hands and arms through skirts, sleeves and cloaks | a few ALU per garment vertex; 12 capsule ends per person per frame on the CPU | `src/npc2/push.ts` | adopted |
| Straight wrists: the hand on the forearm's line, grips solved for the elbow (twist/swing split as in [Unity Animation Rigging](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.3/manual/constraints/TwistCorrection.html)) | bent and broken wrists | a 48x13 search per gripping hand within 30 m | `src/npc.ts` (`grasp`, `straightWrists`) | adopted |

## December rendering pass

- Material projections in `src/shaders.ts` blend the two dominant axes with normalized weights, following Iñigo Quilez, [Biplanar Mapping](https://iquilezles.org/articles/biplanar/). The shader takes derivatives of the warped world position before choosing the two projection axes. Projecting both gradients along with the texture coordinates keeps the mip level stable as a curved edge turns from one axis to another. The local height offset uses the bounded treatment in Terry Welsh, *Parallax Mapping with Offset Limiting* (2004). It fades away with distance. It cannot change silhouettes.
- The directional dusk field in `src/atmosphere.ts` supplies the sky and water reflections. The real-time pass uses [N8AO](https://github.com/N8python/n8ao) for screen-space contact shade, then shafts, light spread, output and colour grading. `src/glare.ts` uses lower-resolution HDR filtering inspired by Jorge Jimenez, *Next Generation Post Processing in Call of Duty: Advanced Warfare* (SIGGRAPH 2014). This small filter approximates light spread around bright surfaces, with no lens dirt or grain layer.
- Grass in `src/vegetation/verge.ts` uses anchored roots and moving tips. See Kurt Pelzer, [Rendering Countless Blades of Waving Grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass), *GPU Gems*, ch. 7. Here only a local patch is populated, from the same mask that paints the soil.
- Flames from static and streaming sources share a view-filtered batch. Seven local lights are selected for surface shading. Distant geometry fades into the atmospheric field and can be dropped beyond it. The [comparison captures](benevento/dusk/README.md) record draw counts. Every count depends on view, time, streamed data and the positions of townsfolk.

## Residents at conversation distance

The default rig in `src/people` supersedes the earlier garment experiments above.

- **Walking.** The stance foot moves back at the speed of the character. The root compensates for reach and the legs solve for a target ankle using the law of cosines. See Ryan Juckett, [Analytic Two-Bone IK in 2D](https://www.ryanjuckett.com/analytic-two-bone-ik-in-2d/). For the contact problem see Kovar, Schreiner and Gleicher, [Footskate cleanup for motion capture editing](https://graphics.cs.wisc.edu/Papers/2002/KSG02/). The game generates steps procedurally. It measures planted motion in world space in the test harness.
- **Hands.** A single [Loop subdivision](https://www.pbr-book.org/3ed-2018/Shapes/Subdivision_Surfaces) pass rounds the original knuckles offline. Geometry neighbours are shared across UV seams. Relaxed, handle and paper grips get their own smooth normals. For a letter, the thumb and index oppose across the sheet. The tilt is baked into the finger pose so the forearm can turn beneath the sleeve while the wrist stays nearly straight. Past seven metres the renderer switches to the coarse hand with the same grip. See the [glTF morph target specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#morph-targets).
- **Faces.** Portraits keep their own texture coordinates, surface normals and original eyes. A local shader animates the lids at measured eye positions on each scan. The jaw has a small speech morph. These movements are procedural and do not track phonemes.
- **Cloth.** Each resident wears one skinned outfit. The same cutting grid and triangle diagonals drive the apron and skirt. Loose panels now use the simulation described below.

## Baked drapery

The costume study uses broad pools of shadow, restrained dyes, coarse wool in low light and a lighter, thinner veil framing the face. The [matched poses and street views](benevento/baked/README.md) compare this with the preceding live simulation.

### Rebuilding the shapes

Run `python tools/people/drapery.py` from the repository root on Linux with NumPy, SciPy, Pillow with WebP support and a C++17 compiler named `c++`. The script compiles the local solver into a temporary directory. Commit the two outputs together. Ordinary builds and the browser need neither the compiler nor Python.

1. The script constructs three periodic cloth panels on dress forms for the body, hem and sleeves. The [new mantle](#painted-faces-and-simulated-mantles) has a separate Blender bake. Extra length at the elbow, excess width under the belt and tension along the bias vary by panel. A fixed seed gives small imperfections to an initially symmetric cut.
2. `settle.cpp` uses damped Verlet integration, distance projections along the warp, weft and diagonals, a discrete curvature penalty, pins and one-sided constraints against the dress form. The method draws on Müller et al., [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf), and Macklin et al., [Small Steps in Physics Simulation](https://matthias-research.github.io/pages/publications/smallsteps.pdf). Each panel settles for 620 steps of 1/615 s. These parameters are tuned for appearance. They are not measurements of historical fabric.
3. The larger displacements are filtered and quantised at half-millimetre resolution in `src/people/cuts.json`. The two components of the remaining normal in the tangent frame and a local occlusion estimate share the 256 × 512 lossless `public/models/people/folds.webp` atlas. The occlusion estimate samples the horizon in eight directions on the dense cloth, adapted from [Image-Space Horizon-Based Ambient Occlusion](https://developer.download.nvidia.com/presentations/2008/SIGGRAPH/HBAO_SIG08b.pdf). The texture contains no baked lamp direction. The lighting can change as a resident walks through the town.
4. `pattern.ts` samples the displacement and atlas with the same rotation and handedness. `tailor.ts` fits these shapes to each wearer, including the apron and the turned hem. `pigment.ts` reconstructs a tangent frame from derivatives in the animated pose. See Christian Schüler, [Normal mapping without precomputed tangents](https://www.thetenthplanet.de/archives/1180). The live solver sees a smoother envelope at the skirt. Its offsets are added after skinning. Distance meshes retain the turned edges and use fewer interior rows.

### Portraits

At conversation distance `subdivide.ts` evaluates the midpoint of each cubic boundary from [Curved PN Triangles](https://alex.vlachos.com/graphics/CurvedPNTriangles.pdf), using one shared tangent plane per position across UV seams. It keeps the scans' texture coordinates, beard masks and speech morphs. The five results are cached on demand. The original mesh takes over beyond 3.6 m, with refinement restored inside 3.1 m. `portrait.ts` softens the effect of photographed shadows on the eyes, darkens the forehead beneath a head covering and grades sky bounce separately from local lights.

## Simulated garments

[XPBD, Macklin, Müller and Chentanez (2016)](https://matthias-research.github.io/pages/publications/XPBD.pdf) gives the distance constraint update in `src/people/drape.ts`. We accumulate a multiplier for each edge during a step and scale compliance by the inverse square of the fixed time step. [NVIDIA’s PhysX cloth guide](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/Cloth.html) describes local-space inertia, motion limits and collision capsules. This is a small TypeScript implementation with no physics runtime download.

- The skirt has 26 particles around its circumference and the new mantle has 40. The belt and upper shoulder stay attached to the animated skeleton. Gravity, damped velocity and changes in the resident’s velocity and turn rate move the free particles. Four solver iterations per 60 Hz step enforce length, diagonal shear and two-edge bending constraints. The moving leg and arm capsules, one-sided contacts over the shoes, local floor and limits relative to the skin guide keep the cloth close to the body. The bending term is an approximation using distances.
- At a kneel the front hem falls over the knees and the back spreads over the heels. The proxy edge spans blend toward the folded pattern as the hips lower. The high resolution mesh keeps its sewn edges, turned hem and smaller creases. The vertex shader interpolates the simulated position and normal corrections after skinning. The fabric maps use their original bind coordinates.
- The town runs the solver for at most three visible residents within nine metres. At greater distances it fades the offsets to zero. Returning to view, large jumps and time gaps over 100 ms seed the simulation from the current pose. The sleeves stay skinned. Props, other people and the cloth itself have no collision surfaces. Small intersections are possible.
- [Matched views and measurements](benevento/drape/README.md) include the town and isolated poses. Run `python tools/people/check.py` against the development server to check contacts, anchors, settling, fixed steps, distant detail and planted feet.

The sleeve and mantle share a shoulder guide. It follows the clavicle with only part of the upper arm rotation. At the free edge the arm has more influence. Capsule corrections taper towards the pinned shoulder rows, including after the last collision projection. Run `npx tsx tools/check-shoulders.ts` to sample 48 sleeve joins per pose and the upper mantle's vertical displacement from its skinned guide. This measures solver displacement, not anatomical clearance.

The cuffs turn back into the sleeve over a plain lining. Only the recessed rows follow the hand joint. The lip follows the forearm and the braid stays outside. The hand bake blends the heel of the palm into a wider elliptical wrist and applies the same offsets to the fist. Rebuild both meshes with `python -c 'from tools.people.bake import hand; hand()'`.

For a modern proportion check, the [2012 ANSUR II public data](https://github.com/hkair/anthropometric-stats/tree/HEAD/data/ansur) give median wrist circumferences of 176 mm and 154 mm in the male and female samples. They describe a modern military population. The detailed mesh measures about 176 mm around the joint before the resident's hand and stature scales, estimated from the convex hull of a plane section. Individual variation and the shape inside the sleeve are artistic estimates.

## Painted clothing

The [previous study](benevento/garments/README.md) used a brush texture and a spring at each ankle. Those effects have been removed. The current shader in `src/people/pigment.ts` keeps narrower embroidery and running stitches on the pattern. Scanned fibre maps, textile sheen and the scene lights supply the surface detail and highlights.

The [Filament cloth model](https://google.github.io/filament/Filament.md.html#materialsystem/clothmodel) describes the diffuse body of cloth and the separate response of surface fibres. We use Three’s Charlie sheen tinted by the local dye because one white base material carries every garment colour. The weave, bump, mottling and thread occlusion are subdued together, leaving the scale of the yarn, the simulated folds and the embroidery intact. These are art settings for dusk lighting.

## Acting and light

### Captured stride

Run `node tools/people/motion.mjs` to regenerate `src/people/gait.json`. This uses the repository's [CMU Graphics Lab walk, 07_01](../public/models/npc/CMU-WALK-CREDITS.md). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The tool measures the shoulder line, pelvis and arm vectors in a travelling frame. It starts the loop at the right contact, removes mean posture and smooths the two halves with a partial mirrored blend. The game reads 32 samples of 16 channels using periodic cubic interpolation. One phase drives both the captured torso and the procedural foot targets. The leg solver retains ground contact on uneven streets. Capture units and the original skeleton stay out of the game bundle.

### Performance

In 66d82b0, the speaking motions were authored. [Street performance](#street-performance) replaces those arm gestures. A shift of weight and shoulder lift precede the open palm. The wrist and fingers settle later. The resident's seed chooses timing, stance and lead hand. The free hand can turn in, open out, or join a two-handed shrug. A raised elbow lifts the mantle's guide and the cloth simulation works from that moving shape. The jaw, brow and head share the pauses in the gesture. There is no audio alignment.

Baskets, buckets and lanterns pivot about the grip. The small-angle pendulum takes changes in local grip velocity as impulses on two axes. See Daniel Holden's [derivation of the underdamped spring](https://theorangeduck.com/page/spring-roll-call). The swing is bounded to allow for the body beside the load. This approximation omits item collisions and the acceleration of the entire character.

### Painted planes

The face shader changes the brow, cheek, nose and jaw in the scan's local coordinates. Eye masks keep their original locations. The lighting treatment groups indirect light by surface orientation. The current residents use diffuse skin with a soft overhead fill and small pigment variations anchored to the undeformed face and hands. Eye reflections and painted hair highlights stay on their own surfaces. The cloth receives the scene lights directly. The brush marks use filtered noise in the original shape's coordinates. For the principle of surface-attached marks at multiple viewing scales see Praun et al., [Real-Time Hatching](https://www.cs.princeton.edu/gfx/pubs/Praun_2001_RH/index.php). Here the marks modulate a continuous light response. No extra texture, outline pass or full-screen filter is required.

[Same-view comparisons and measurements](benevento/acting/README.md)

## Street performance

### Contact and follow-through

The [footplant constraints discussed by Kovar, Schreiner and Gleicher](https://graphics.cs.wisc.edu/Papers/2002/KSG02/) motivate the distinction between a foot in support and a foot in transit. In `footprints.ts`, each shoe records a world position and heading during support. The solver converts these to the current local frame before the leg solve. Contact fades through toe-off. The solver bounds leg reach and ankle rotation on tight corners and drops the anchors on a teleport. After a stop the actor has time to finish the recovering step. The stationary test stage retains a virtual treadmill for the straight-line checks.

The new [conversation extracts](../public/models/npc/CMU-WALK-CREDITS.md#speaking-and-listening) replace the shared two-beat arm gesture. The exporter samples the BVH hierarchy at 20 Hz, expresses each arm in the chest frame and resolves elbow twist about the upper arm. Each row stores 16 milliradian values. The first eight describe the torso, pelvis and head. Each arm then uses pitch, spread, flexion and twist. The listener overlaps the end of a longer take with the start. Speakers cycle between three excerpts. A blessing retains its separate authored action. Fingers, gaze, lids and jaw are procedural.

Each arm blends toward the performance according to the load it carries. Movement passes through a [critically damped spring](https://theorangeduck.com/page/spring-roll-call), with a longer response time at the wrist than at the shoulder. This gives the hand time to finish a movement as the actor changes state.

### Art direction

The tapered locks and separate beards in the previous study have been retired. See [the current approach](#painted-faces-and-simulated-mantles). The portrait overlay moves the irises towards a nearby speaker before the head catches up. See [Suggestive Contours for Conveying Shape](https://www.cs.princeton.edu/gfx/pubs/DeCarlo_2003_SCF/index.php) for the role of contours in reading a surface. The game uses a simpler grazing-angle treatment, darkening the broken edge away from the key light. Short strokes follow the original cutting pattern. The existing grade separates cool stone from warm firelight and keeps the deep shadows readable.

See [the matched views and measurements](benevento/street/README.md) for the before and after comparison.

## Painted faces and simulated mantles

### Painted surfaces

The [credits](../public/models/people/CREDITS.md) list the sources of the five 3D scans. Twelve original illustrated faces share one 1024 × 768 sRGB texture. Eleven remain in use. A permanent squint in study 9 interfered with the live eyelids. Those residents now use study 1. In `portrait.ts` each scan and each painting has its own pupil, mouth and chin landmarks. The material samples the painting in the undeformed coordinates of the head. It falls back to the scan toward the temples, hair, ears and underside of the chin. The two eyes have separate source coordinates. Gaze offsets the colour within each eye socket. A resident-specific lead brow, mouth corner and eyelid timing introduce a little asymmetry. A shared jaw morph still drives speech. There is no phoneme alignment. The beards have a painted colour layer over the face and the existing fine stubble shading.

### Neck and jaw

A rigid portrait initially followed the skull. The old vertex shader tried to unwind head rotation near the collar. This left the neck base moving with the neck joint while the garment moved with the spine. Its texture coordinates also sampled the source scan's cut edge and the lower neck had radial normals.

The new approach uses [Three.js SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html) and the joint weights described in the [glTF skinning tutorial](https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_020_Skins.html).

1. `tools/people/bake.py` keeps the original face, then registers a [MakeHuman hm08](../public/models/people/CREDITS.md#neck-and-shoulders) neck and clavicle region below its jaw. The two loops have different vertex counts. The exporter walks the two boundaries and triangulates between them, preserving both contours. Claudia's cut at the hair tie creates a second small opening which the exporter closes separately.
2. The exporter welds positions across UV islands before local [Laplacian smoothing](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/vertex/laplacian_smooth.html), recalculates normals on the join and rejects inward-facing seam triangles. The scalar `_NAPE` follows the surface from jaw to collar. `subdivide.ts` preserves the scalar on the fine mesh.
3. `resident.ts` maps that scalar to Head, Neck and Spine2 weights at each detail level. The portrait shares the tunic skeleton. Its bind matrix includes the resident's scale and placement. A higher pivot behind the jaw and a soft pitch limit share a deep nod with the upper body.
4. `portrait.ts` uses median cheek colours measured on the twelve studies to bring their midtones closer to the scan. The neck gets its own skin shading. The projected eyes and lips are still an approximation, particularly in profile.
5. The mantle opening now slopes down to the front of the tunic in the Blender simulation. The felt cap has a turned edge and a compressed crown.

[Matched views, animation checks and street costs](benevento/neck/README.md)

### Wool on the shoulders

The previous shoulder surface followed a prescribed outline. The new version starts with a flat sewing pattern. The offline simulation uses the [Blender cloth solver](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/cloth.cc) and [cloth collisions](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/collision.cc). To reproduce it, install the game dependencies and run the following in the repository root with Blender 4.3.2.

```sh
blender -b -t 4 --python-exit-code 1 -P tools/people/mantle.py
```

1. `tools/people/form.mjs` exports the actual tunic and sleeve positions in the bind pose. A convex hull provides a closed collision surface. It simplifies the recess under each arm.
2. The rest shape is a flat annular sector. Sewing springs join its radial edges at the back. The opening stays pinned as the clothed form rises into the cloth. Gravity, bending, shear, friction and self-contact determine the hanging shape. The run settles for 65 frames at 30 Hz. The stiffness and mass are visual tuning parameters.
3. The bake filters fine wrinkles, joins the seam and exports 80 columns × 29 rows in tenths of a millimetre. The game fits the result to shoulder width and tracks the nearby arm and torso joints. A 40 × 10 grid receives live corrections from the existing [XPBD solver](#simulated-garments). Runtime collision is approximate. Self-contact runs only during the bake.
4. The new trim uses the cloth grid. The tunic binding is shaded on the same surface as the shirt. The game no longer builds the separate collar, cowl or veil.

[Matched views and test measurements](benevento/portraits/README.md)

## Ansprand and paper

The illustrative treatment applies to the existing 3D scene. The [studio and street comparisons](benevento/ansprand/README.md) show its effects at the same camera positions.

### Pigment

Curtis, Anderson, Seims, Fleischer and Salesin, [Computer-Generated Watercolor](https://grail.cs.washington.edu/projects/watercolor/), describe the relationship between the paper surface and pigment. This shader approximates granulation, dry brush and edge darkening. It omits the fluid simulation. A seeded 256 × 256 tile stores short curved fibres, their diagonal change in height and a lower-frequency estimate of absorbency. The shader samples two scales. Mipmaps suppress detail as the surface recedes. The tile costs about 341 KiB with mipmaps and adds no draw call.

Residents use the coordinates of the unposed garment or skin, so the marks follow the moving surface. Town materials use a lighter wash in world space. Its strength decreases on wet stone. The pass precedes atmospheric fog and leaves the sky and UI alone.

### Continuous hair and moving faces

Only the second post of `aureaGuard` uses [this character](../public/models/anso/CREDITS.md). The other residents retain their own faces. The three-view painting is an art reference. Projecting it onto the moving face left a second set of lid contours and seams at the cheeks, temples and neck. See [matched views and tests](benevento/ansprand/README.md).

The [MakeHuman](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) eyelids and jaw keep their original topology. The socket deformation falls off gradually. Jaw narrowing fades to zero on the centreline to prevent the two halves from crossing. The curved brows and moustache follow the weighted displacement of the nearest six skin vertices. The beard samples eight skin vertices per root. The exporter bakes both position and normal differences for all six expressions into [glTF morph targets](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#morph-targets). This keeps the lighting on a moving lid in step with the blink.

Local shading follows [Pharr and Green, GPU Gems, chapter 17](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-17-ambient-occlusion). Blender traces 48 cosine-weighted rays per vertex out to 42 mm in the rest pose. Short contact shadows are fixed to the surface, so they approximate the moving expression. The runtime shader combines those values with warm and cool light, skin colour variations and fine strokes along the hair. Eye colour, gaze and highlights are confined to the eyeballs.

In [the current cast](benevento/sculpt/README.md), the hairline follows the head surface. Each curve and the scalp shell supply temporary shaping guides. The exporter fills their union on a grid in millimetres. A Gaussian filter softens the intersections before [Flying Edges](https://vtk.org/doc/nightly/html/classvtkFlyingEdges3D.html) extracts a closed surface. The filter width ranges from 1.05 mm on the brows to 3.45 mm on the hair. [Quadric decimation](https://vtk.org/doc/nightly/html/classvtkQuadricDecimation.html) sets the triangle budget. A weighted neighbourhood transfers expression deltas and strand directions to that surface. The brows move individually, and the moustache and beard have independent visibility. Excluding optional facial hair from the skin occlusion bake keeps shaved faces clean.

See the [grooming comparisons](benevento/grooming/README.md) for the current hairlines. The sculpt uses the regions described in [Beard and Moustache Reconstruction](https://pmc.ncbi.nlm.nih.gov/articles/PMC8719972/), including the area under the jaw. A grid of rays at varying heights samples the actual skin from cheek to cheek. Angular profiles define the upper edge around the mouth, the sideburn and the return under the chin. For the goatee, the same method covers a smaller arc. Individual hairlines interpolate from the forehead through the temporal recess and around the ear. The slight off-centre growth follows the observation of varying direction in [Natural Asymmetry in Hair Growth Direction](https://pmc.ncbi.nlm.nih.gov/articles/PMC12502931/). These references concern anatomy. The hairstyles and grooming choices are artistic interpretations.

The exporter computes normals and expression deltas on the joined surface. [xatlas](https://github.com/jpcy/xatlas) creates texture coordinates afterwards. The strand map uses a local approximation to [Cabral and Leedom, Imaging Vector Fields Using Line Integral Convolution](https://doi.org/10.1145/166117.166151). Smooth neighbouring guide tangents over six passes on the joined surface, projecting them back into the tangent plane each time. At each texel, sample two scales of 3D noise along a short line tangent to the hair. The sampling position and direction come from the surface in its rest pose. The line is symmetric so reversing a guide preserves the result. Padding reduces leakage across UV charts. The blue channel stores the distance to skin over the first 7 mm. The 512² texture stays fixed during movement. On skin, negative UV.y stores scalp contact between −1 and 0 or optional beard contact between −3 and −2. The vertex shader suppresses the latter for shaved faces before interpolation. Positive values still drive the eyelid edge.

Each head takes one draw per view. `_BRUSH` carries shadow or oral cavity, neck influence and a surface index. UVs hold skin occlusion and lid margin, eye coordinates or hair atlas coordinates. Beyond 4.15 m the game switches to a simpler mesh with the same binding and no strand sampling. Inside 3.65 m it restores the expressions.

The Blender 4.3.2 Python environment needs NumPy, SciPy, Pillow, vtk and xatlas (0.0.11). Run the following from the repository root. Append e.g. `-- m_mid` to the Blender command to rebuild one profile. The topology check uses NumPy and SciPy. The browser checks require Playwright, Chromium and a running Vite dev server.

```sh
blender -b -t 3 --python-exit-code 1 -P tools/anso/portrait.py
python tools/anso/check.py
npm run build
npm run dev
```

```sh
python tools/people/check.py --url http://localhost:5173 --guard
python tools/people/eyelids.py --url http://localhost:5173
```

## Carved forms and evening light

The village and close-up images from [MediEvil for PS4](https://www.playstation.com/en-us/games/medievil/)
informed the contrast between warm fire and cool shadows, the grouped locks of hair,
the upward turn of a roof and the silhouette of a bare bough. No art or models from that game
are included. The earlier paper study above describes the preceding iteration.

Ansprand now has swept, tapering locks built along curves in Blender, reworked lids,
cheekbones, nose and jaw, with a separate shader for the sculpted head. The other residents keep their
scanned mesh families. They use twelve new portrait studies with individual eye, mouth
and chin registration. The expressions and adult body proportions remain on the resident rig.
The stylisation of the facial planes, tree growth and roof settlement is an artistic choice.

Torches and low western light pick out warm planes in the street. Cooler skylight catches
turning edges. The shader preserves reflected light on wet stones and uses less paper tooth.
The branch and leaf shaders twist both parts of a tree together and reduce the bend before
distant baked images take over. The three pollards at the gate use tapering branch meshes.
The parchment map uses the same generated wall segments and openings as the yard planner.

## Carved joints, borrowed stone and animal coats

The façade trim uses the same sectional construction as a swept profile
([three.js TubeGeometry](https://threejs.org/docs/#api/en/geometries/TubeGeometry)).
The cross section changes along the jamb and over the arch. The visible lip
rolls into the wall and out again at a joint. A single band has no hidden
partition at a change of course. This saves geometry even after draw calls
have already been batched. The figures in tools/check-lanes.ts compare a
27-stone ring and an eight-course jamb to the previous 52 triangles per
fully chamfered block. The two examples use 1,050 triangles together,
down from 1,820. Freestanding supports still need backs and ends.

Worn corners respond to the change of the geometric normal along a surface.
See Evan Wallace’s [screen space curvature shader](https://madebyevan.com/shaders/curvature/).
Here the normal derivative is projected onto the world position derivative,
with distance attenuation. Concavities retain a dark wash, convex edges take
a restrained cool or amber highlight. The material normal stays separate.
The stone and wood grain uses the existing world-space noise texture.

The [upper order sources and terms](../public/models/trajan/CREDITS.md) cover
the curved relief above the passage. The 1024 × 512 texture serves both sides.
Its two halves have separate photo registration. Geometry carries the broader
undercuts and the texture supplies fine carved detail. A far version uses
one quarter of the triangles. Each draw selects the exposed elevation.

The lane animals are continuous implicit surfaces baked in tools/animals.py.
See VTK [Flying Edges](https://vtk.org/doc/nightly/html/classvtkFlyingEdges3D.html)
and [quadric decimation](https://vtk.org/doc/nightly/html/classvtkQuadricDecimation.html).
Eyelids and muzzle lines follow intersections with the reduced surface.
The coat shader uses undeformed coordinates. The walk uses distance travelled
to drive four phase offsets, with wrist and hock bends during the swing.
Local steering follows the principle of [Reynolds’ wander](https://www.red3d.com/cwr/steer/Wander.html)
with short ground probes and a home radius. Three animals at most are active.
The six coat variants share two materials. See the [street comparisons](benevento/lanes/README.md).

## Animal portraits and occupied ruins

The lane animals use the same hair, iris and final light functions as the
residents in `src/people/portrait-light.ts`. Fur uses a lower amplitude
than long combed hair. The blue channel of the two 512 px WebP maps carries
pigment, with the first two channels reserved for short and long fibres.
See [xatlas](https://github.com/jpcy/xatlas) for the UV parametrisation.
The painter in `tools/anso/groom.py` works on the continuous surface in
object space before the charts split the final vertices.

Run `python tools/animals.py` with NumPy, SciPy, VTK, xatlas and Pillow.
The models are original sculpts. Cupped and folded ears share a distance
field with the head. [Flying Edges](https://vtk.org/doc/nightly/html/classvtkFlyingEdges3D.html)
extracts the surface and [quadric decimation](https://vtk.org/doc/nightly/html/classvtkQuadricDecimation.html)
produces both meshes before the lid and nose details are fitted. The eyes
have mirrored coordinates and opposite winding. `npx tsx tools/check-lanes.ts`
checks for forward-facing iris vertices on each side and exercises both
meshes. The near meshes have 13,788 and 13,356 triangles. Each distance
mesh has 2,876. No surface extraction or coat baking runs in the game.

The building rules follow the subdivision principle in the
[CityEngine shape grammar reference](https://doc.arcgis.com/en/cityengine/latest/cga/cityengine-cga-introduction.htm).
One footprint sets the ridge, eaves and adjoining walls. Sampling the wall
cross-section along that footprint produces a closed top and broken ends
without constructing courses of disconnected solid blocks. An actual gap
across the footing, with two collision pieces, marks each door. The map
draws the same line break. Roof fragments get a tile surface, timber
underside and exposed rafters. The collision representation simplifies the
battered faces to their footprints. The loose chips and high rafters are
decorative. The distant silhouette omits small corner remnants.

See the [street comparisons](benevento/courts/README.md) for checks.

### Occupied rooms, winter crops and footing

The ruined ranges use the parcel's long axis, sweep a two-dimensional
footprint over the clearance raster and admit a whole plan at a time.
This uses the same configuration-space idea as expanding obstacles for a
walker, with a rectangular footprint for each range. See
[LaValle, *Planning Algorithms*, chapter 4](https://lavalle.pl/planning/ch4.pdf).
Neighbouring bays share one wall. Fractured stone caps and sheared plaster
use the same section. Broken pitches meet at a ridge. The city no longer
raises an arbitrary wall along drawn property lines. The gateway bevels
roll into the reveals, keeping the clear span and the arch spring aligned.

Vegetable leaves follow spiral phyllotaxis as described in Prusinkiewicz
and Lindenmayer, [*The Algorithmic Beauty of Plants*, chapter 4](https://algorithmicbotany.org/papers/abop/abop-ch4.pdf).
Separate normals across the fold preserve the leaf shape. Dirt reuses the
mud maps, with the sky reflection restricted to small portions of paving.
The current soil and leaf treatments use existing material batches and maps.

The pedestrian controller borrows ground snapping and autostep from the
[Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/).
Ground contact corrects height, with a separate horizontal wall response.
Walker routes use [A* search](https://www.redblobgames.com/pathfinding/a-star/introduction.html)
on a street cost field and check obstacles with short capsule probes.

## Masonry facing

The projection in `src/arch/masonry.ts` follows Ryan Geiss,
[GPU Gems 3, chapter 1, section 1.5](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu).
Weight projections by the geometric normal, sample only significant axes
and combine slopes in world space. The arched gallery carries its own
coordinates so its alternating brickwork can stay in register. See
[the masonry study](benevento/MASONRY.md) for model scale and sources.

On brick within six metres, use the packed height channel for a single
view-dependent [parallax offset](https://learnopengl.com/Advanced-Lighting/Parallax-Mapping).
Limit the offset at grazing incidence and fade it out between two and six
metres. The larger stone faces, door jambs and curved soffits have actual
depth in the mesh. Their silhouettes remain visible from the side.

## Underdresses, girdles and shoe contact

The cloth follows the same baked folds, skinned guide and position constraints described above. Turned hems and sleeves are consecutive sections of a single surface. The visible shift ends where the outer fabric turns over it. The free end of the girdle uses the same interpolation as the apron, shifted to the correct three skirt columns. Beads use equal distance samples along a [Catmull–Rom curve](https://threejs.org/docs/#CatmullRomCurve3) fitted to the neckline. Small ties and beads drop out at distance without a second material pass.

The footwear is lofted through sections of a left or right last, with a raised inner arch and a broader ball than heel. The basis for the proportions is the distinction between heel width, forefoot width and instep height in [Jurca, Žabkar and Džeroski, 2019](https://doi.org/10.1038/s41598-019-55432-z). These are modern comparisons. See [historical limits](benevento/HISTORY.md#womens-garments-and-leather-shoes-in-the-resident-cast) for the period evidence. The heel and forefoot share the foot transform while the quarters blend towards the shin. The kneeling constraint uses the height needed to clear the front of the rolling sole. As in the footplant method discussed above, the joint lengths stay fixed. Ground height still comes from the ankle sample, so abrupt changes in terrain under a single foot can cause local clipping.

Run `npx tsx tools/check-shoes.ts` to check winding, closed soles at both detail distances, medial toe placement, width and flat-ground contact. `python tools/people/check.py --url http://localhost:5173` also checks cloth clearances during a stride. The default street and story renderer shares these clothes. Explicit old comparison kits keep their original geometry.

### The crown of lamps

The iron ring hangs in the cathedral throughout free exploration and story play. The bowed glass cups, stays and small bronze crosses share one rigid terrain datum with their wicks. The nave mesh batches the existing materials, with one shared light for six oil flames. The metalwork sits above walking height and adds no collision surface. Compare the same approach with `?chapter=bishop&lang=en`. On a 390 × 844 mobile viewport in Chromium, the bishop's first spoken line drew 227,710 triangles in 71 calls after the change, compared with 224,762 triangles in 71 calls before. These are frame counters from a software-rendered test, independent of phone frame rate.

### Automatic masonry contact

The game shades visible joints between steep masonry and upward-facing stone,
pavement or earth. No per-building data or bake is needed. Surface materials
use the geometric normal to mark beds (2) and uprights (3) in the alpha channel
of the opaque half-float buffer. The current [N8AO](https://github.com/N8python/n8ao)
composite preserves that channel. Keep it floating point until the atmospheric
composite restores opaque alpha. Viewers without the composite leave the tags off.

In `src/masonry-contact.ts` the atmospheric pass checks eight nearby pixels on
eligible surfaces. For an opposite tag it reconstructs the neighbour from depth
and rejects distant geometry in metres. See [Bavoil and Sainz, SIGGRAPH 2008](https://developer.download.nvidia.com/presentations/2008/SIGGRAPH/HBAO_SIG08b.pdf)
for the underlying depth reconstruction and bounded neighbourhood approach.
Here the closest contact response wins, with world-anchored noise varying the
dust on both faces. The original stone pattern stays intact. This costs texture
reads and arithmetic, with no extra render targets, geometry or draw calls.

Screen-space shading needs both surfaces in view and can fade at screen
edges or behind an occluder. It fades out between 7 and 12 metres. This is
a lighting effect and cannot close actual gaps in a mesh. With Vite running,
open `/contact-test.html` for the isolated WebGL test and `/paving-test.html`
for the road material check. Check a production view too after any change to
AO, alpha handling or the render target format.

In matched production builds at 390 × 844 in Chromium (software WebGL), the
seven settled frames around San Marciano held at 64–86 calls and 142,446–191,220
triangles. The first teleport drew 432,285 triangles in 107 calls in both builds,
above the steady-state triangle budget. Each frame used one fewer texture.
These counts do not measure shader cost on a physical phone. The Forum temple
bases provide a comparison outside the former nine floor sections.
