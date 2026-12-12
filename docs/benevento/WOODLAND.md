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
