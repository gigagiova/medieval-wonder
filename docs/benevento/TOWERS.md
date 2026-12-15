# Mapping the wall towers

The owner's plan has small perimeter projections which must be reviewed as
possible towers. The previous world placed towers at random40–55m intervals;
the parchment independently invented symbols every45m. Neither is a source
inventory. The parchment now reads the actual world tower positions/shapes.

## Current implementation and limits

**Only Torre del Santo Panaro has completed source registration in this change.**
It replaces nearby procedural placeholders, is named on the map and can be
visited through the map travel list. Its center(675.410,-148.630) and circular
plan follow OSM way248001579, which matches the reference's northeast corner.
The4.5m radius approximates the mapped footprint; height13m, masonry treatment
and upper termination are AD700 reconstruction choices, not surveyed claims.
Its body overlaps the curtain rather than standing detached beside it.

Other procedural towers remain placeholders. Do not describe the entire tower
system as historically traced or complete. Replacing them is coupled to the
outstanding perimeter tracing: several known/source-plan towers currently lie
15–25m away from the automated curtain. Silently snapping them to that curtain
would repeat the Porta Aurea error. The review catalog deliberately retains
those discrepancies rather than inventing connector walls.

## First-pass inventory

The public OSM map API returned14 defensive-tower ways in the queried historic
center bounds. Bell towers were excluded. This is a survey of mapped surviving
features, **not a claim that Benevento had exactly14 towers in700**, nor that
all surviving upper structures date to700.

- `towers/osm-inventory.json`: coordinates, mapped footprints, corresponding
  source-plan pixels, and distances to the current raw curtain.
- [OSM locations over the supplied plan](towers/osm-on-plan.png): numbered
  footprints; registration uses the stored TPS and inherits its uncertainties.
- `towers/plan-projections.json` and
  [projection review](towers/projection-review.png): twelve manually selected
  perimeter features, including unresolved wall buildings and gate features.
  These are candidates, not twelve newly asserted towers. Small/obscured
  projections still need review; this is not a finished exhaustive trace.

| OSM way | Identification | Treatment |
|---|---|---|
|248001579|Torre del Santo Panaro|Registered and implemented|
|1015674808|Torre della Biffa|Northwest registration/wall discrepancy needs resolution|
|1016982302|Unnamed northern defensive tower|North curtain was clipped at source image row150; retrace first|
|480303640|Unnamed northeast defensive tower|Compare mapped footprint with source wall/building junction|
|1015674809|Unnamed eastern defensive tower|Source plan and modern position need reconciliation|
|423814415|Torre tardoantica|Review surviving fragment beside Sacramento; avoid duplicating the gate|
|249341737|Torre della Catena|Already a separate landmark; do not duplicate as circuit tower|
|272307489|Torre Pagana|Civitas Nova/southern perimeter inventory; not added to700 circuit|
|1015674810,1015674811,1016982304,1016982305|Southern defensive towers|Civitas Nova sector; excluded from the requested city circuit|
|1562485446,1562485447|Rocca-area defensive towers|Later fortress/extent; record separately from early curtain interpretation|

The source-plan footprint and connection to the curtain take priority when
reconstructing missing towers. Use modern coordinates/footprints to identify
survivals and check the registration, not as a reason to deform the historical
plan. Heights, reconstructed tops and material details remain separate from
position/footprint evidence. No uncertainty labels are added to gameplay.

## Sources and reproduction

[OpenStreetMap map API](https://www.openstreetmap.org/api/0.6/map?bbox=14.766,41.128,14.787,41.138),
retrieved28October2026. Individual feature URLs use
`https://www.openstreetmap.org/way/<id>`. © OpenStreetMap contributors,
[ODbL](https://www.openstreetmap.org/copyright).
The source drawing is `urban-plan-reference.webp`, with registration stored in
`tools/benevento/registration.json`. The [basket bearer](https://it.wikipedia.org/wiki/Mura_di_Benevento)
on the outer drum follows the written description of the motif. The pose,
dress, stone and setting in AD 700 are inferred. See [HISTORY.md](HISTORY.md#the-panaro-stone-reported-motif-conjectural-setting).
`tools/check-panaro-relief.ts` tests both detail levels for exposed boundary
edges, buried carving and collapsed faces.

`tools/check-panaro.ts` checks curtain contact, duplicate suppression, house
clearance and the travel destination. `check-gate-connections.ts` retains the
Aurea/Lorenzo passage checks; its old tower-stability comparison explicitly
excludes the independently registered18m Panaro replacement area.
Matched real-geometry screenshots are in `towers/rendered/`; they use neutral
materials and identical cameras to show the changed corner connection.

Final production view:135,173 triangles and54 calls at390×844, with no browser
errors. The travel point is on the clear northeast exterior side at(695,-174),
not the initial city-side point which faced a nearby wall. The corrected
[screenshot](towers/world/torre-del-santo-panaro.png) and
[parchment](towers/world/map.png) were inspected. These draw counts are not
measured phone FPS. This release intentionally does not claim the remaining
procedural positions have been replaced with a complete historical inventory.

## Traced circuit (28 October 2026)

The curtain is now retraced from the drawing (PLAN-TRACE.md) and the registration uses
four of the surviving towers above as control points, so the "15-25 m errors" listed here
no longer apply: Biffa 0.6 m, OSM 1016982302 0.2 m, OSM 480303640 0.8 m, OSM 1015674809
0.0 m and Panaro 3.6 m from the traced curtain line (centres; the bodies straddle it).
The procedural 40-55 m towers are removed. The world builds only the eight towers traced
from projections on the plan's outer line (table in PLAN-TRACE.md): Biffa, N02, N04, N05,
N06, N07, Panaro, E01. N03 is a building on the wall (traced as a footprint), S01 a
building corner. The late-antique tower beside Sacramento is part of the gate model.
Its flank walls return into the curtain. A covered gallery opens onto
the east walk at the level of the pier, as described in [HISTORY.md](HISTORY.md). Torre della Catena stays a separate landmark; the Civitas Nova and Rocca towers are
not part of the circuit of 700.

## Walking the curtain

The parapet follows the circuit in [PLAN-TRACE.md](PLAN-TRACE.md).
The inventory of towers and the wall line come from that registration. The
walk, stairs, raised gate crossings, watch rooms and their openings are
reconstructions. We do not have a survey of the individual stair flights or
of the height or state of repair of every parapet around AD 700. The game
assumes the garrison could circulate along the surviving walls. The
connection to the waterworks is discussed in [HISTORY.md](HISTORY.md).

The walk follows a graded bed about eight metres above local ground, with
a higher breastwork on the outside and a low curb toward town. It levels
out where the watch enters a tower and over gateways. The walk crosses Porta Aurea. At Sacramento the two walks terminate
against the brick piers at different heights. At the south and west returns where the plan doubles back within
one masonry thickness the paving expands over a rounded buttress.

The guard rooms open toward the approach of each adjoining length of wall.
The passage across Santo Panaro follows the inner side of its curved
drum. Flights climb against the inside face of the curtain. Their
approaches are reserved when the open ground is furnished. The stone
treads have worn nosings, with a sloped support surface for the player
so the eye moves smoothly uphill.

Run `npx tsx tools/check-wall-walk.ts --city` to walk both ways on each
stair, enter the guard rooms and walk between the two Sacramento piers around the rest of the perimeter with the
nearby buildings, gardens and street surfaces present. Without `--city`
the check loads the defences, gateway arches and adjacent Forum. Run
`npx tsx tools/check-panaro-relief.ts` to check the mounting of the
carving on the rebuilt drum.
