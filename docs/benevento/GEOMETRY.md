# Loose triangles and gaps in the town

Run these checks from the project root after installing the dependencies.
Each script builds the geometry from the game sources. Run them separately
for lower peak memory. The scans stay out of the game's frame loop.

## Ground, paving and planting

Run `npm run check:ground` to find overlapping ground faces. Run
`npm run fix:ground` to regenerate `src/benevento/ground-repairs.json`
and verify the result. Review changes to that file alongside the mesh
changes. Both commands run offline and can take several minutes.

The scan indexes the landmark and streamed meshes in world coordinates.
It checks near and middle detail separately, including across chunk edges.
Bare terrain chunks are regular grids with disjoint interiors. The scan builds
the terrain for every chunk reached by a candidate face, mask or opening.
It tests upward-facing stone, paving and soil within 45 degrees of horizontal
and with a vertex within 50 cm of grade. On the projected intersection,
the two surfaces must agree within 0.1 mm at every corner and share at
least 10 mm². A shared edge, an underground floor and an overhead bridge
should all stay intact.

A repair keeps the earlier surface and subtracts its footprint only from
the matching triangle, testing all nine world coordinates before clipping.
The terrain is processed last. The clipper interpolates UVs and normals
when preparing the mesh. The scan never runs on a player's device.
For large contiguous conflicts, keep the boundaries shared in the generator.
The stair paving follows the same footprint as the render and collision
cuts, and the arena bedding uses the same subdivisions on adjacent rows.
The Pacca, Triggio and cistern seam tests probe both sides of each edge
at both resolutions, including points 1 mm from the join.

### Exposed paving edges

The same command also checks straight runs around slab, bedded basalt and
packed-earth floors. It cancels shared edges, joins collinear segments
and samples the adjacent terrain 2 cm outside each run at intervals of at
most 10 cm. A straight edge at least 1.5 m long with a continuous metre
within 2.5 cm of grade fails the check. The length limit allows individual
flagstones. A raised stair, sill or platform can have an intentional riser.

Use the world-space ground material on flush landings. If a raised bed
meets the street, model a broken margin with shared vertices for the top
and its return. The automatic clipper only subtracts coincident area.
An exposed join needs a change to the surface generator, then another scan.

The street atlas separates foot traffic from stone coverage. A trodden
minor lane is usually compacted earth with occasional patches of cobbles.
The amount of surviving stone is a reconstruction choice. The check counts
metre cells inside the walls where G is at least half strength, before
shader wear. It guards against treating all minor lanes as paved again.
Use `/paving-test.html` on the Vite dev server to test the shader. It
checks material isolation and feeds perfectly straight borders along both
axes through the game's noise texture, looking for unbroken lines.

- `npx tsx tools/scan-ground.ts` builds the near and middle meshes of all
  3,225 chunks, including vertical strips at the edges. It checks finite
  attributes, area, upward winding and slopes. Where ground is cut away,
  it also looks for an isolated pair of triangles and checks adjoining
  chunks before counting a border case. Use `--cuts` for the 335 chunks
  affected by building masks, shafts and stairways.
- `npx tsx tools/check-terrain-seams.ts` compares the height profiles of
  the three resolutions along 6,450 grid edges. The largest measured
  difference was 0.768 m. The 0.8 m return covers it.
- `npx tsx tools/check-floor-joins.ts` casts downward rays 4 cm apart at
  the San Modesto foundation and the Pacca and Triggio stair mouths.
  The first run saw through the pavement at 297 points at San Modesto
  and two at Pacca. Extending the footings below the visible stone
  closed all 299. Triggio passed both times.
- `npx tsx tools/scan-loose-faces.ts` checks the folds of each grass blade
  and samples the middle of its root against the actual ground triangles.
  Across 482 plots, all 30,956 blades reach the terrain. The tolerance is
  2 mm. The 89 rows of winter vines have closed, tapered trunks and
  spurs. The edge check covers 277,532 triangles at both resolutions.

The first ground pass covered 19,191,492 faces. Of 25 possible islands,
one joined the next chunk. The other 24 resulted from skipping too much
ground under adjacent buildings. Check the complete footprint around a
sample and extend the sheet under the wall where needed. Keep stairways
and wells open. The repeat pass covered all 1,737,552 faces in the affected
chunks. There were no islands, folded or collapsed triangles, or invalid
attributes. One unusually narrow triangle follows the rim of a well near
(167.15, -133.95). Removing it would leave a gap.

## Wall seams

Run `npx tsx tools/check-wall-seams.ts --town` to check the world-space
triangles of the landmarks and the populated town chunks at both detail
levels. Omit `--town` for the landmark pass alone. The test reports the
material pair and position of any shared edge traversed in the same
direction by both faces. It checks within each landmark or chunk. It
cannot detect missing geometry or an entire wall facing the wrong way.

The architecture kit follows [libigl's orientation traversal](https://libigl.github.io/tutorial/#facet-orientation)
across shared edges, including material boundaries. The larger area of
each connected surface decides which side to keep. Boundary edges,
multiway joints and contradictory components are left alone. No triangles
are added. The render pass corrects winding before normal calculation
and keeps collision vertices in their original order.

`npx tsx tools/check-hilarius.ts` also casts 34,138 rays across the marble
course in the apse, horizontally and from standing height. The original
lining missed 1,989 of these rays. A hit beyond the lining fails the
test even if a second wall hides the sky.

## Masonry and objects

See [the theatre and ducal court](theatre-court/README.md) for missing
masonry faces, access beneath the seats and the Duke’s floor height.

- `npx tsx tools/check-face-cleanup.ts` exercises 256 combinations of
  valid and bad faces and verifies vertex order, normals and UVs.
  A second pass must leave the result unchanged.
- `npx tsx tools/check-landmark-faces.ts` checks the procedural landmark
  and bridge geometry in 24 batches. It compares positions across material
  and UV seams in millimetre bins. Of the triangles built here, 434 collapsed
  to zero area. The remaining 1,482,590 passed the finite area and shared
  corner checks.
- `npx tsx tools/check-town-faces.ts` repeats the shared corner check for
  the houses, outbuildings, wall sections, gates and plot furnishings
  built by the streaming worker at near and middle detail. The raw scan
  of all 359 populated chunks counted 17,878,797 faces, 11,662 of them
  collapsed, with no isolated single triangles. This was before the
  worker cleanup and the final vine pass. Subsequent runs also report
  the number removed. The vine meshes were checked separately after
  that pass.
- `npx tsx tools/check-hilarius.ts` checks the vault from inside, including
  oblique views across the spring of the arch. `npx tsx tools/check-sacramenti.ts`
  tests 1,443 sightlines through the passage and walks the descent.
- `python tools/seal-spolia.py` checks the separately loaded sculpture
  scans at both resolutions. See also [the sculpture notes](HISTORY.md).

The automatic cleanup drops triangles with zero or nonfinite area after
placement in world coordinates. A small face with real area survives.
The shared corner check flags individual triangles with three unique
vertices. Connected fragments, doubled surfaces, moving figures, texture
artifacts and view-dependent clipping can evade that test. For a visible
gap, add rays from the actual viewing angle and inspect the corresponding
[paired images](life/README.md).

## Render checks

In paired 680 × 425 Chromium captures the vineyard changed from 109k
triangles and 38 draw calls to 110k and 38. The view uphill towards
Sacramenti used 341k and 123. The cathedral aisle used 212k and 156,
over the draw-call target in this view. The winter woodland at a 390 × 844
viewport used 268k and 30. These are individual views from the repair
passes. Frame rate on a physical phone remains unmeasured.
