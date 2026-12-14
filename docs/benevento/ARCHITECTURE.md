# Houses of Benevento, c. 700: evidence and how the game builds them

This note backs the town's ordinary buildings (`src/town.ts`, `src/arch/*`):
what the archaeology says early-medieval houses in a southern Italian town
looked like, what game artists do to make procedural or modular towns read
as lived-in, and what was built from both. Monuments, walls and interiors
have their own notes (HISTORY.md, REALISM.md).

Certainty flags as in HISTORY.md: **attested** (a source or excavation says
so), **inferred** (from comparable towns of the period), **hypothesis** (a
plausible reading, flagged in the game as such).

## 1. What the houses were like

### Materials: reuse first

- Early-medieval Italian towns were built **out of the Roman town**: rubble
  walls of broken stone, tuff and **reused Roman brick and tile**, set in
  earth or poor lime mortar; dressed blocks, column drums and inscribed slabs
  taken from ruins went into corners, door jambs and thresholds (spolia).
  In Rome the 9th-century houses excavated in the Forum of Nerva were built
  of blocks and material salvaged from the imperial fora (**attested**:
  R. Meneghini, R. Santangeli Valenzani, *Roma nell'altomedioevo*, 2004; the
  Forum of Nerva excavations of 1995-2000; the Wikipedia summary of the
  forum's history notes "houses built on the site, with materials salvaged
  from the ruins"). Benevento's own Lombard buildings (Santa Sofia, 760s;
  the walls of the *civitas nova*) are full of Roman spolia, so the same is
  **inferred** for its houses.
- **Timber and perishable materials** were the norm for much of the early
  middle ages in Italy; masonry for load-bearing walls spreads unevenly and
  is general in civil building only later (**attested** as a broad trend:
  P. Galetti, *Abitare nel Medioevo. Forme e vicende dell'insediamento
  rurale nell'Italia altomedievale*, 1997; *Uomini e case nel Medioevo tra
  Occidente e Oriente*, 2001; G. Bianchi, "La manera de construir, habitar
  y percibir las casas particulares de la alta Edad Media en Italia",
  *Arqueología de la Arquitectura* 9, 2012, 195-212). In a former Roman
  city of the south with plenty of ruins to quarry, mixed buildings are the
  likeliest picture: a stone (rubble and brick) ground floor, a timber or
  timber-framed upper floor, outbuildings of wood (**inferred**).
- Wall faces: in Rome and Campania, rubble faced with courses of reused
  brick ("lacing courses") and patched with whatever came to hand; render
  of lime survives in patches (**inferred** from standing early-medieval
  fabric, e.g. the Lombard phases of Santa Sofia and the walls).

### Form: the *casa solarata* and the *casa terrinea*

- Early-medieval charters of Rome and central-southern Italy distinguish
  the **domus terrinea** (one storey, ground floor only) from the **domus
  solarata** (with an upper floor, *solarium*), the living floor upstairs
  reached by an **outside stair** of stone or timber, the ground floor for
  storage, animals or a workshop (**attested** for Rome from the 9th-10th
  centuries: R. Santangeli Valenzani, "Residential building in early
  medieval Rome", in J. M. H. Smith (ed.), *Early Medieval Rome and the
  Christian West*, 2000; for Naples and the Campanian duchy, the *domus*
  with *solarium* and *scala* of the 10th-century charters, discussed in
  P. Arthur, *Naples, from Roman town to city-state*, 2002). Benevento's
  houses c. 700 are **inferred** to be the same kind.
- The Forum of Nerva houses: **two storeys**, built along the line of the
  old Argiletum street, one of them with a **portico on the street**
  (**attested**, Meneghini & Santangeli Valenzani; FastiOnline AIAC_95;
  Turismo Roma: "ground floor with portico and first floor").
- Roofs: in the Lombard kingdom the *Memoratorium de mercedibus magistri
  commacinorum* (laws of Liutprand's time, early 8th century, MGH Leges IV)
  prices building work by the piece, including roofs of **tiles** and of
  **shingles** (*scandulae*) (**attested**; quoted from the standard
  edition, not re-checked online in this session). Low-pitched roofs of
  curved tiles (*coppi*, Roman *imbrices* over *tegulae*, later coppi over
  coppi) are the Roman and later Italian norm. The game also uses
  steep straw roofs for small cottages on narrower streets, some timber
  huts, sunken huts and the farms. The division is **inferred** from size
  and setting. No survey gives roofing materials by household in 700.
  [Tugurium](VOTUM.md) uses the same folded thatch with a rounded eave.
  The thatch scan is a modern material reference. Its coordinates follow
  the arc of the roof at both levels of detail.
- **Tower houses** (*case-torri*) of the urban elite are attested in
  Italian towns mostly from the 10th-11th centuries on; for Benevento c. 700
  they are a **hypothesis**, kept rare and only near the duke's curtis and
  the main street.
- Towns of the period were full of **ruins**: houses abandoned and fallen
  in, gardens on their sites (the *città ad isole* debate: G. P. Brogiolo,
  S. Gelichi, *La città nell'alto medioevo italiano*, 1998; HISTORY.md §6).
- Ground-floor **workshops** opening on the street, with counters and
  shutters, are well known from Roman Ostia and Pompeii (*tabernae*) and
  from the later medieval *botteghe*; for c. 700 their continuity in a
  ducal capital is **inferred**.

## 2. How games and artists make towns read as real

- **Modular kits with variation built in**: walls, openings, roofs and
  trims as pieces, with many variants per piece; the big studios dress them
  with **trim sheets** and **decals** and **vertex-painted grime and wear**
  to hide repetition (general practice; e.g. Quaternius' CC0 Medieval
  Village MegaKit, Fab "Medieval Modular Building Kit" trim-sheet kits,
  artist write-ups on ArtStation and Polycount).
- **Silhouette first**: under fog and dusk light, outline and depth read
  before texture. Jetties, galleries, stairs, eaves with rafters, chimneys
  and smoke holes, uneven ridges and roofs at different heights break the
  skyline; flat walls with painted-on detail read as cardboard.
- **Irregularity at the junctions**: Oskar Stålberg (Townscaper, Bad North)
  says the craft of procedural building is in "what happens when things
  change": where two materials meet, where a wall bends at a corner
  (Game Developer, "How Townscaper works"; IndieCade Europe 2019 talk
  "Organic Towns from Square Tiles").
- **Clutter tells the story**: woodpiles, carts, jars, benches, washing,
  hanging baskets, a shop counter, a stair with its rail: the things people
  leave about make a street lived-in (Kingdom Come: Deliverance, A Plague
  Tale, The Witcher 3 villages are all dressed this way; their own
  breakdowns were not found online in this session, so this is the general
  practice, not their pipelines).
- **Merge per material, cull by cell**: modular pieces merged to cut draw
  calls (the game already merges every chunk per material).

## 3. What the game builds (near detail, within ~48 m)

All of it is merged into the chunk's existing per-material meshes (no new
draw calls, no new textures). Big pieces (stairs, counters, shutters,
shingles' underlay, ruins, towers) are built at the middle detail too, the
same shapes; small decoration is full detail only and drawn from its own
random stream (`withStream` in `src/arch/kit.ts`), so the middle detail
still matches the full one piece for piece.

- **Outside stairs** (`planFront` / `buildFront`, `src/arch/dress.ts`): on
  about a fifth of two-storey fronts on lanes of 2.7 m and more, a stone
  flight on a sloping rubble wall up to a landing with a pole rail and the
  upper door; the ground floor's height follows the landing. Planned from
  the lot's seed by a pure function, so the collision pass builds the same
  ramp (walkable).
- **Things in the street**: woodpiles of split logs under a board, timber
  benches on keyed trestles, storage jars, a two-wheeled cart,
  a ladder of rough poles against the wall, now and then a front under
  repair with a scaffold of poles, putlogs and boards; also planned purely
  and given simple collision (boxes; poles only for the scaffold; none for
  ladders and jars). The cart is a scanned model (see §3a), placed by
  `townProps` (`src/world.ts`) from the same plan; the town's other
  scanned props skip fronts that already have something planned.
- **Timber seating** (`src/arch/bench.ts`). The shared bench is a
  reconstruction choice. Each caller supplies its seat height, length and
  depth. San Pietro uses the stone floor as its datum. Street benches follow
  the terrain, and pegs on domestic benches move with the planks as the
  earthen floor deforms. The distant model keeps the bowed seat and trestles
  and drops the keys and pegs. Run `node --import tsx tools/check-benches.ts`
  to check both levels, surface coordinates and the fit of the household pegs.
- **Side and back walls on lanes** (`sideFace`): the plan puts many side
  and back walls on lanes, and they were blank rubble. `makeChunks` finds
  them from the layout raster (`LotData.side`: the wall and the lane's
  width there); each gets small high windows on the ground floor and larger
  ones above (shutters shut, folded open or a wooden grille; some firelit),
  now and then a side door (flush planked leaf with battens and straps,
  frame, lintel, threshold) under a board pentice on brackets, putlog
  holes, the wall dressing, washing over narrow lanes, and the same planned
  street things as fronts (with collision; no carts or stairs).
- **Busier fronts**: more upper windows, pentices over doors (40%),
  galleries (28%), workshop fronts (40%), washing; upper floors jut over
  the lane far more often (timber on joists, masonry on beams), up to 0.8 m
  on lanes wider than 2.6 m, so the sky narrows to a strip; the scanned
  barrels, jars and baskets at every second front instead of every fourth.
- **Workshop fronts**: a wide arch with a masonry counter and slab, the
  dark (now and then firelit) shop behind, the shutter propped out over the
  street on two poles, wares on the counter.
- **Wall dressing**: lacing courses of reused brick in rubble walls
  (broken into lengths, cut by the openings), ragged patches of lime render
  left on rubble and brick. The city curtain has no projecting timbers.
  Only a working balcony, awning or overhanging storey carries brackets.
- **Timber upper storeys**: on plastered upper floors a frame of posts,
  sole and head plates, a mid rail and braces (wattle and daub between); on
  boarded ones, battens over the board joints. Both keep clear of windows.
- **Washing** on a pole out of an upper window or on a line across a
  narrow lane.
- **Roofs**: the hipped roofs over the plan's irregular footprints (529 of
  ~6,000 houses, many on the streets) now carry real coppi rows in lapped
  courses up to the hips, hip and ridge tiles, boards under the overhang
  and rafter ends (before: a flat tile-textured surface). Shingled roofs
  (*scandulae*) on sheds and poorer back houses; older roofs sag more along
  the ridge.
- **Ruins**: about 3% of back buildings are roofless shells with broken
  walls, a doorway and rubble heaps (collision and far
  stand-ins follow: lower prism, no roof).
  Surviving masonry above doorways and windows shares the jambs. Where
  part of a roof remains, the boards follow its broken tile edge.
  Run `npx tsx tools/check-wall-timber.ts` to check the circuit and ruins.
- **Tower houses**: rare, near the curtis and on the main street; one mass
  of stone, 12.5-17 m, low hipped roof (**hypothesis**).
- **Yards**: about two in five gardens and pens get a bread oven (a rubble
  dome on a square base, a soot-black mouth, a slab before it) and a
  woodpile beside it, against one side of the yard (collision: the base).

### 3a. Assets

- `medieval_cart` (`public/models/props/`): "Medieval wooden cart" by
  rakutin on Sketchfab, CC BY 4.0, 11.4k → 2.4k triangles, three 1024 px
  webp maps (~0.73 MB on disk with the JSON). Packed as JSON glTF + webp
  like the Poly Haven props (the static host serves no .glb/.bin), drawn by
  the instanced prop system (one draw call per part while any is in range,
  40 m).
- Poly Haven was searched for doors, shutters, ladders, carts and tools:
  what it has is modern (step ladders, a push broom, painted furniture), so
  doors, shutters, ladders and the rest stay procedural, built to each
  opening's size.

### 3b. Cost

Measured with `chunkstat` (45 full chunks round five quarters, built in
Node with the worker's settings) and in the built game (phone portrait,
390×844, street level, `__stats()`):

| | before | after |
|---|---|---|
| full chunk, average triangles | 63.6k | 67.0k (63.3k before the side walls and busier fronts) |
| middle chunk, average triangles | 13.7k | 15.1k |
| materials per chunk | 19 | 19 (no new ones) |

To pay for the new detail without raising the budget, detail nobody sees
was cut: back buildings' walls are bent on a 1.6 m grid instead of 0.8 m
(they are seen across yards and over roofs, never at arm's length); back
roofs and the slope of a front roof that faces away from the street get
2-facet coppi in longer courses; rafter ends only along the street eave;
shingles and woodpiles are drawn as the faces that show. Washing, jars and
the ovens use materials every chunk already draws (linen in the pale
stone and render materials, jars in the coppi's terracotta), so no view
gains a draw call from them; the cart adds one while in range.

## 4. Not done / next

- Vertex-colour grime and drip stains need a vertex-colour path in the
  surface shader (not changed here).
- Hanging herbs, strings of garlic, baskets on hooks by the doors.
- Streamed chunks build in workers and merge per material; scanned props
  can only be placed on the main thread (as the cart is), so more scanned
  dressing means planning it purely, as `planFront` does.
