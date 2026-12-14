# The winter woods of the Calore and Sabato

The river and slopes guide the planting. The present-day evidence below
supports habitat choices. The position, number, age and management of trees
around the town in AD 700 are conjectural. Flooding, the river channels and
land use have changed. The isolated forest test is a dense woodland sample,
not a census of the Benevento plain.

## Local evidence and what it changes

- [LIPU, Zone Umide Beneventane](https://www.lipu.it/oasi-riserve/oasi-zone-umide-beneventane)
  locates the reserve along the Calore, including Cellarulo. [The Benevento
  section's 2014 walk](https://lipubenevento.wordpress.com/2014/06/21/riprendono-le-passeggiate-nelloasi-con-la-lipu/)
  identifies **white willow** on the bank of the Ienga near its confluence
  with the Calore. A [2023 white poplar observation](https://www.gbif.org/occurrence/5109879167)
  also places *Populus alba* in the area. The game uses low, bare, many-stemmed
  willow stools on the lowest banks, with taller poplar crowns above them.
  The 11 and 24 metre bands are design choices. Extending this mix to
  the Sabato is an inference from similar habitat.
- [LIPU's April 2013 report](https://lipubenevento.wordpress.com/2013/04/24/liberazione-di-un-riccio-nelloasi-delle-zone-umide-beneventane/)
  describes an oak wood interspersed with glades on a hill in the reserve.
  Younger trees with narrow boles predominate on the slopes. A few larger
  trees retain dry leaves. The generic *Quercus* models do not distinguish
  oak species. Orchard trees remain proxies for the crops in OPEN-GROUND.md.
- [LIPU's January 2015 route](https://lipubenevento.wordpress.com/2015/01/16/escursione-nelloasi-del-fiume-calore-per-i-30-anni-della-sezione-lipu-di-benevento/)
  records *pungitopo* on Monte S. Angelo above the Calore. Butcher's broom
  (*Ruscus aculeatus*) supplies the low evergreen layer on sheltered ground.
  Nearby [single-seeded hawthorn](https://www.gbif.org/occurrence/4952285944)
  informs the fruiting thorn thickets. Arching brambles fill gaps, especially
  on damp margins. These are simplified winter growth forms.
- [Common ivy recorded near Benevento in 2020](https://www.gbif.org/occurrence/2647199156)
  informs the evergreen climber. A colony has 8–18 shoots that trace each trunk
  at intervals of about 8 cm. The basal lobes, radiating veins and pointed
  central lobe are based on the climbing juvenile form of *Hedera helix*.
  See the [NC State plant profile and reference photographs](https://plants.ces.ncsu.edu/plants/hedera-helix/).
  The simulation uses different widths, depths of lobing and leaf angles
  even along a single shoot. Ivy is confined to a subset of larger trees. The proportion is
  an artistic estimate. GBIF observations here were selected within
  41.05–41.22° N, 14.65–14.89° E.

The derived oaks and poplars use the credited meshes in
[the tree pack](../../public/models/trees/CREDITS.md), with corresponding
width adjustments for collision and distant silhouettes. The willow,
climbers and shrubs are generated in `src/vegetation/understory.ts` and
share the existing foliage batch.

## Checking tree placement

The original oak source had detail levels laid out in rows 40 metres apart.
The old pack kept those offsets. This could put branches across the road and
leave the trunk collider at an empty spot. The loader removes the row
offsets for the existing pack. The importer centres future levels on each
trunk. Run `npx tsx tools/trees/check-woodland.ts` to test bounds and trunk
registration for all 131 meshes, including three distance levels for each of ten
bark-specific ivy forms. The test also checks a walk away and back,
with a strip of road and a mock city excluded from planting.

The understorey uses 6 m plots. The nearest clumps share the foliage
batch with the canopy. At a distance, fewer blades and coarser curves
represent the same rooted plants. The proportions of dry grasses, fern
fronds and thorn cover are artistic estimates. The riverbank, roads and
farm clearings have separate exclusions.

## Reclaiming the western ruins

The density of regrowth is an artistic hypothesis. The location of each
plant is repeatable. A second pass fits young oaks around existing trees.
Cellarulo and the low, roofless western ranges use their surviving masonry
lines for ground cover. Trees retain the wider clearance. The central walk,
shelter, kiln and finds have separate clearances. The outer curtain carries
patches of ivy on its solid spans. Growth follows the wall profile and
adds no collision geometry.

Trees keep one silhouette through at least the first 10 m. A leading zero
in the distance table skips that model, including its GPU allocation.
The middle ivy mesh includes every bud in the distant mesh. The four
persistent grass shoots use identical geometry in both draws and the
extra five shrink away before the switch at 8 m.

The ground cover uses two depth-writing instanced draws. Within 8 m each
spray costs 28 triangles. Outside that range four of its shoots continue
as eight triangles and fade between 19 and 24 m. The two buffers have room
for 384 and 2,688 roots and take 60 KiB together. Fine foliage within 5 m
uses up to 10,500 additional triangles in the existing leaf draw. The cap
for these three contributions is 42,756 triangles per visible forest.
This excludes the canopy, tree ivy, wall growth and the separate verge.
See the [Three.js instancing API](https://threejs.org/docs/#InstancedBufferGeometry)
and [GPU Gems chapter 7](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass).

Run the woodland check above for both phone orientations and Cellarulo.
Use `npx tsx tools/check-west.ts` for building budgets and
`npx tsx tools/check-river-trees.ts` for river clearance. In the debug
console, inspect each forest with
`__scene.children.filter(m => m.name === "forest").map(m => m.userData.stats())`.
The `sprays` field counts submitted roots and `groundTris` counts the
three ground-cover contributions.
