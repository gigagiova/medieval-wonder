# Animals of Beneventum

Run `python tools/animals.py` for the cat and dog and `python tools/stock.py`
for the horse, sheep, pig and boar. To rebuild just the horse use
`python tools/stock.py horse`. Both scripts use NumPy, SciPy, VTK, xatlas and
Pillow. Commit each model together with its matching coat map. Vite includes
these files in the same versioned recovery download as the townspeople.

## Silhouette and lighting

The sculpt, eyes, nostrils and mane share one indexed draw per animal.
The mane uses the NPC portrait groom in `tools/anso/groom.py`. Curved
locks grow along the measured crest, overlap, then merge into one volume.
Nearby guide curves define a flow field on the welded surface. Hair and
hide share the UV atlas. The sixth material region holds the mane, with
the root distance in the third ink component. The shader uses that distance to tint
the roots and blends in strands along the groom.

The coats use the warm ground and cool sky fill of the residents in
`ansprand.ts`. The Lambert material in `animals/paint.ts` keeps the
skin, mane and muzzle matte. The short coat and the fleece have different
amounts of surface relief. Only the cornea catches a highlight.
Both meshes use fixed upper and lower lid folds in region 1.
The second region is a convex cap with a pupil boundary, iris and
analytic normals. The nose, nostril recess and lip rolls use regions 3,
4 and 7. Short tapered guard hairs in region 8 use the colour and normal
of the coat at the root and share the body’s draw call.
Both detail levels use the same material and texture set.

## Motion

A shared 64³ noise texture adds fine relief on top of the coat pattern.
The large coat markings stay attached to the skin. See Morten S. Mikkelsen,
[Bump Mapping Unparametrized Surfaces on the GPU](https://mmikkelsen3d.blogspot.com/2011/07/derivative-maps.html)
for surface gradients.

Horses make a short forward shift in `lanes.ts`. A single rotation of
up to eight degrees carries the withers, neck and skull together. The
motion fades through the ribs and upper legs, leaving the staggered
hooves planted. The horse never uses the full grazing curves in
`grazing.ts`. Those profiles apply to the other five species.
The horse tests check neck length, skin winding and hoof contact at both
mesh resolutions, including the court posture and turns to either side.

The walk in `animals/gait.ts` uses four chains per animal. The carpus
and hock swing above the contact point. The elbow and stifle use the two
solutions of [analytic two-bone inverse kinematics](https://www.ryanjuckett.com/analytic-two-bone-ik-in-2d/).
The offsets, stride lengths and swing curves are hand-tuned to these
sculpts. Both detail levels use the same control points. The shoulder
blade slides over the ribs and the hip rolls with the rear pair.
The chest and pelvis settle separately after each footfall. Each species
has its own wrist, elbow, hock and stifle positions. A delayed swing
lets the toe trail before it uncurls. The reach limit eases extension
to prevent a knee snapping straight. The proportions, timing and
weight shifts are artistic approximations. The tests sample the chest
and pelvis through a stride to catch a rigid trunk or a jump at the seam.

The world advances the cycle by distance travelled, including steps
around a pivot. During the planted part of a steady stride the contact point
moves backwards by the same distance in local space. The root follows
the local terrain pitch and cross-slope. This fits a plane under the
animal, so individual feet may miss small irregularities on uneven ground.

## Distribution

The street plan anchors cats and dogs around the Forum, Porta Aurea
and nearby homes. The farms have particular animals. The orchard of Casa
Ursi has pigs, Casa Petri has a horse, and Casa Felicis, Casa Leonis
and Casa Martini have folds. In town the two meadow folds use ground
left free after placing sheds, trees and work areas. Each fold shares
a polygon between the wattle builder, the map and the animal simulation.
The first edge has an opening. The fenced kitchen gardens are excluded.
Pigs root among fruit trees in seven town orchards. Four open town meadows
and nine roadside clearings hold loose groups of sheep. Grazing ranges
are deliberately small inside the walls to keep lanes open.

Heights are measured to the withers in a neutral stance, excluding the
mane. The farm horse is about 1.44 m, the dealers’ horses 1.47–1.50 m
and the ducal mounts 1.55–1.58 m. These are artistic choices for
distinguishing the households, not a documented local height distribution.
The court pose adds about 5 cm above the hoof and below the barrel.
The court horses hold their heads higher throughout the forward shift. Each site sets the scale again when
a horse reuses a coat from another site.

The Sepino party has three horses outside Porta Aurea, including the grey
by Martin. Their positions and coats are tied to the site independently of
dialogue progress. Two mounts stand outside the Curtis Ducis with a third
by the west stable. Two more horses stand in grass by the Via Traiana.
The wild boar range in loose groups on
wooded margins. These placements are interpretations. See
[HISTORY.md](HISTORY.md) for the historical basis and its limits.

Homes record potential placements. The game checks dry ground, clear
footing and visibility locally. It animates up to eight nearby animals and
uses the high-detail sculpt for at most two at a time. Each horse takes short steps along a lead at its site.
At either end a horse pauses and turns before walking forward again.
The signed lead gives the location of the far end in the original yard frame.
The farm horse has the longest lead, 2.45 m. Wild boar take longer
walks with short pauses and turn back within nine metres of their
woodland home. These ranges are staging choices.

## Checks

Run `npx tsc --noEmit -p .` and `npx tsx tools/check-lanes.ts`. The
checks cover both detail levels, eye geometry, foot contact, the distance between
the eyes through a bend, the mane, tail clearance, planted-foot slip during a straight walk, containment
in all the planned folds, forward travel, horse turns and distance culling. Run
`npx tsx tools/check-farmsteads.ts` for the farm approaches and
`npx tsx tools/check-walks.ts` for the dealer's route.

For the party at the gate use `?debug&shot=405,-,-243.15,-.21,-.14`.
The west side of the ducal gate is visible from
`?debug&shot=492.51,-,-122.1,-.328,-.18`.
