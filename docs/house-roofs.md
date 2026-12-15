# House roofs and shared walls

Some tiled slopes dipped below the wall head. Others crossed an adjoining house when a rectangular roof extended beyond a skew plot or a hip spanned the recess in a concave outline. A projecting upper floor can add two more turns to the eave line.

The house builder now passes the actual upper-storey outline to the roof. The sloping faces follow a [straight skeleton](https://doc.cgal.org/latest/Straight_skeleton_2/index.html), with one face per wall and a common inset distance at every hip and valley. Boarding and tile courses use the same planes. A tile row can stop at a valley and resume on the other side. Exposed eaves project beyond the wall, tapering to the shared corners. The neighbourhood check runs before chunking because a shared wall can lie on a streaming boundary.

The five farmhouses retain their thatch. Independent rectangular spans still take gables, shingles and single pitches. The sag of a gable diminishes at the wall plate. Single pitches rise from the low supporting wall, with short panels following the slope at each end. The building plan, ground elevations and collision outlines are unchanged. These are construction and rendering choices for the existing [architectural reconstruction](benevento/ARCHITECTURE.md). The individual roof lines are conjectural.

The standard enterable houses trim their gables at shared walls. Door and balcony pentices fall away from the facade and are omitted where they would cut into a projecting upper storey or the eaves. Where a tile canopy fits, a second cloth awning is excluded. Lamp hooks are mounted on clear wall beyond the covering. The open plot sheds keep their original collision boxes while the ends and front posts meet the underside of the sloping boards.

## Reproducing the geometry

The small table in `src/benevento/roof-lines.json` contains nodes and face indices for 756 wall outlines, including the unprojected forms used in the distant mesh. Each node stores horizontal position and inset in millimetres. The game computes pitch and eaves when it builds the house. The [CGAL wrapper](https://github.com/StrandedKitty/straight-skeleton) runs only during the offline bake. To regenerate the table after editing footprints or projecting floors, from the repository root after `npm ci` run

```sh
npm install --prefix /tmp/benevento-roofs --ignore-scripts --no-audit straight-skeleton@3.0.0
NODE_PATH=/tmp/benevento-roofs/node_modules node --import tsx tools/bake-roof-lines.ts
node --import tsx tools/check-house-roofs.ts
node --import tsx tools/check-roofs.ts
node --import tsx tools/check-pentices.ts
```

An unfamiliar outline gets a temporary triangulated covering. The first check reports missing entries so the full tile work can be rebuilt. It checks all 819 standing, non-enterable houses, including towers and the five farms. The separate hand-built interiors and plot shelters use other builders. The second check covers displaced tile geometry, undersides, the thatch texture and ridge silhouettes. The third checks the pitch, wall inset and height of canopies as well as lamp clearance on 160 rotated facades at each detail level.

## Measurements

The baseline replays the roof builders from `9bb9b52` with the same lot seeds and facade decisions. Probes spaced at most 40 cm apart sample the upper surface 15 mm inside the wall before displacement. The returns of projecting floors account for the change in sample count.

| Detail | Earlier probes below the wall | Earlier houses affected | Revised probes below the wall |
| --- | ---: | ---: | ---: |
| Near | 2,361 of 82,809 | 103 | 0 of 82,963 |
| Middle | 3,279 of 82,809 | 104 | 0 of 82,963 |

The lowest sample changed from 13.0 cm below the wall to 9.8 cm above it. Lot 229 had the deepest crossing on its third edge. The single pitch at lot 20397 cut through its front by 6.2 cm. Both levels now have 641 hipped, 122 tiled gabled, 33 single-pitched, 16 thatched and 7 shingled roofs.

The audit also samples 25 cm inside the wall with the stone displacement field and terrain applied. It omits points that would leave the footprint or pass within 15 cm of another return at an acute corner. Of the 82,333 remaining samples per level, the minimum clearance is 13.8 cm near and 4.8 cm at middle distance. The far check compares the summed projected triangle area with each mapped footprint to catch slopes folding over one another.

A separate test counts low eave vertices at least 11 cm outside their upper wall and over 12 cm into a neighbouring footprint where the neighbour rises to within 50 cm of that wall height or higher. The eave band ends 15 cm above the nominal wall. This leaves room for the tile radius and the intentional overlap of [party walls](../src/benevento/party-walls.ts). Both detail levels pass. The checks are samples and do not certify every contact between individual stones and tiles.
