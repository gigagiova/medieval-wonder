# Beneventum • 12 December 2026

See [the geometry checks](benevento/GEOMETRY.md) for terrain, stair mouths,
foliage and isolated faces in the streamed town and landmarks.

The outward axis of Arcus Sacramenti is local +z. Keep the way through
the arch, the shoulder of the hill and the fork towards San Modesto
together. Run `npx tsx tools/check-sacramenti.ts` after changes to
layout or elevation. See [the elevation profile and sources](benevento/HISTORY.md).
The Iseum shares this hillside. Run `check-iseum.ts` and `check-precinct.ts`
when working on the slope. Keep solid ground under the cathedral paving.

Other checks under `tools/` include `check-wall-timber.ts`, `check-calore.ts`,
`check-hilarius.ts`, `check-pacca-burials.ts` and `check-triggio-burials.ts`.
After processing the sculpture scans, run `python tools/seal-spolia.py`
with NumPy and SciPy. It verifies the boundary edges and samples the
fallen king's base at both viewing distances. Changing the source UVs or
the primitive order changes the indices in the generated repair data.

See [the latest visual comparisons and tests](benevento/life/README.md),
[the regional woodland notes](benevento/WOODLAND.md) and
[the viewport checks](benevento/viewport/README.md). Ground vegetation
is generated on demand in src/vegetation/thickets.ts. A trunk and its
climber share scale, origin, bend and yaw. Keep near leaves, their two
distance meshes and the packed blade coordinates in the shader in sync.
Ordinary walkers stay inside the walls. The farmers at the three outlying
houses and the visitors at rural landmarks have assigned stations.
Question trees live under src/npc/tales. Preserve their clue IDs for
existing journals.

See [the winter walk](benevento/winter/README.md) and [the Santi Quaranta
gallery survey](benevento/PORTICUS.md). The single parchment view replaces
the places list. Travel starts by selecting a label or marker. For an
arrival inside the court, face the dais inside the hall.
The ruler and presbyter use local floor heights and take precedence in
the character loading queue. Do not add masonry to parcel boundaries.
Plot solids, visible ranges, roof silhouettes and collision all use
`planPlot`. Run `npx tsx tools/check-rooms.ts`, `check-households.ts`,
`player-motion.ts`, `check-walkers.ts` and `check-porticus.ts` in addition
to the route checks below.

See [animal portraits, courts and street junctions](benevento/courts/README.md).
Use `npx tsx tools/check-house-gaps.ts` to check the party walls and the four
mapped passages. `src/benevento/remains.ts` owns the room plans, including
the gate yard. `src/arch/remains.ts` builds their masonry. Rebuild both
animal models with `python tools/animals.py`. The matching geometry and
coat maps ship with the resident backup.

See [street, arch, hair and animal comparisons](benevento/lanes/README.md). Run `npx tsx tools/check-lanes.ts` for masonry, lane clearance and animal movement checks.

See the [street and character comparisons](benevento/evening/README.md) and
[art direction notes](REALISM.md#carved-forms-and-evening-light).
Run `npx tsx tools/count-yards.ts` to count the generated remains in yard plans
and `npx tsx tools/check-plan-access.ts` to check traced road connections.
The gate verge in `src/benevento/traiana-yard.ts` is a separate authored scene.

See the [current overview](../README.md) and [same-view captures](benevento/dusk/README.md).
Keep the registered footprints in geo.json and layout.ts. The new paper plan in
src/map.ts caches the penwork and washes on one sheet, then redraws labels and
hit areas in screen space. src/session.ts owns input priority and pausing.
src/benevento/craft.ts and furnishings.ts handle close-up architecture, market,
mill and interior assemblies. src/arch/patina.ts adds repairs and weathering.
src/atmosphere.ts, glare.ts, fire.ts and vegetation/verge.ts cover the new
dusk lighting, optical diffusion, shared flames and local moving grass.
For resident loading regressions run `python tools/people/loading.py --case blocked`
against `npm run preview` after building. The other cases are `normal`, `transient`
and `offline`. The last one interrupts both the original downloads and the
first backup request, then taps Try again. Vite generates a hashed backup from
the resident files and their referenced images at build time. Keep it with
the build under assets/. Only a repeated failure requests this file.
The resident loader reads the embedded buffer directly and assumes one
buffer per glTF as exported by tools/people/bake.py and tools/anso/portrait.py.

See [the grooming study](benevento/grooming/README.md) for the revised hairlines,
fitted beards, visual checks and performance counts. Run `python tools/anso/check.py`
on rebuilt models to verify the exported topology, moving seams and beard coverage.
Each head and its WebP map must be deployed with the matching shader.

All current residents use the sculpted head rig in src/people. See the
[matched views and checks](benevento/sculpt/README.md) and the
[Blender build notes](REALISM.md#continuous-hair-and-moving-faces).
Use `?at=Ansprand` to start at the inner post at Porta Aurea.
Keep the Head, Neck and Spine2 indices in the same order on every rig.
All faces drop the expression keys at street distance. The collar and
the rolled edge of the mantle belong to their respective cloth panels.
The current portraits live in public/models/anso, including the hair maps.
The old painted heads under models/people are retained for archival comparisons.
The current hands still come from tools/people/bake.py.
The paper shader in src/people/paper.ts is shared by residents and town surfaces.
Six [named residents](benevento/PEOPLE.md#six-fictional-encounters)
have personal dialogue and expressions in src/npc/stories.ts.

After changing the shape of
a sleeve or tunic, use `blender -b -t 4 --python-exit-code 1 -P tools/people/mantle.py`
to fit the wool to it. Keep the checked-in bake available for the offline exporter.
Rebuild the walk with `node tools/people/motion.mjs`. The [acting notes](REALISM.md#acting-and-light)
describe the walk and material treatment. Rebuild the conversation clips with
`node tools/people/acting.mjs /path/to/captures`. See the [street performance notes](REALISM.md#street-performance)
for sources and the contact solver. Use `npx tsx tools/people/path.mjs` to check turns and stops.
Rebuild the tunic, skirt, sleeves and their companion texture together with
`python tools/people/drapery.py`. The [bake notes](REALISM.md#baked-drapery)
describe the dependencies and the interface to the live solver.
The tailor builds the panel grids used by src/people/drape.ts. The town
selects the three closest visible residents and the solver fades out at 9 m. Monitor the
near and distant triangle counts when changing the ring resolution. The town director, named
groups and conversations remain in src/npc.ts and src/npc/population.ts.
[Resident checks and same-view captures](benevento/residents/README.md) cover
the default and the earlier Track B kit, still available with ?npc=b.
The anim-test page targets the legacy clip importer. Use npc-test and
population-test to inspect the residents.

The notes below record earlier builds. Some experiments and defaults have since changed.

# Handover: state of the game (26 October 2026)

This is the state of `main` (fast-forwarded from `claude/medieval-town`) at handover. Read `AGENTS.md` for the rules and the build commands.


## Experiment: townsfolk baked into one surface (`?npc=b`, 2 November 2026)

Track B of the townsfolk rework. Every body × outfit is baked offline into its
visible outer surface, with one skin-weight field, and drawn plainly skinned and
single-sided: no springs, pushes or hide masks at run time. Method, limits and
rebuild: [tools/npcb/README.md](../tools/npcb/README.md). Assets are in
`public/models/npcb/`. The default townsfolk are unchanged.

## The open ground filled (29 October 2026)

The plan's open cells are no longer bare: kitchen gardens with edged beds of greens, vine
rows on stakes, orchards, groups of timber and sunken-floored huts, pens with sheds and hay,
roofless Roman walls reused as enclosures, a lime-burners' yard by the forum and one by the
Castellum Aquae, a small burial ground beside each church inside the walls, threshing floors
and meadows on the unwalled ground the lanes run through. Research with sources and
certainty flags: HISTORY.md, "The open ground inside the walls"; rules, counts, cost and
evidence: [OPEN-GROUND.md](benevento/OPEN-GROUND.md). Code: `src/benevento/plotfill.ts`
(plans), `plotbuild.ts` (geometry), `layout.ts` §8b-8c (kinds, free ground, the three
`PLAN_HALLS` cells read as buildings). New untextured material `leaf` (MAT 23, in the misc
draw). Checks: `tools/check-travel-points.ts` (no teleport, spawn or capture camera inside a
building; `world.ts` `openSpot` moves any that land in one), `tools/check-aurea-curtain.ts`.
The black `east_street` capture was a camera inside a traced house (PLAN-TRACE.md follow-up).

## The plan traced cell by cell (28 October 2026)

The town now copies the owner's plan directly: every drawn building outline is a house
on that footprint (~650 standing), the large undivided cells are walled gardens and
meadows, the lane spaces are the drawn lanes at their drawn widths, and the curtain is
the drawn outer line less Civitas Nova (3.05 km, including the east end and Rocca that
were cut before). The 6,019 procedural lots and the street-encroachment pass are gone.
Registration v2 puts Porta Aurea back at its mapped position on the curtain; the
procedural towers are replaced by the eight towers traced from the plan. Pipeline,
rules, uncertainties and evidence: [PLAN-TRACE.md](benevento/PLAN-TRACE.md). Checks:
`tools/check-plan-access.ts` (gates, doors and stairs reach the main lanes),
`check-pacca-burials.ts`, `check-triggio-burials.ts`, `check-missing-churches.ts`,
`check-panaro.ts`. The older notes below (tower increment, Porta Aurea correction,
"all 6,019 footprints unchanged") describe the previous layout.

## Wall tower registration — first increment (28 October 2026)

The owner explicitly wants every tower/projection traced from the plan, with
Civitas Nova excluded. This task is NOT complete: only Panaro has finished
registration; other world towers are still procedural placeholders. The first
inventory has14 mapped defensive features and12 plan-feature review candidates.
See [TOWERS.md](benevento/TOWERS.md). Several tower positions expose15–25m
errors in the current curtain, so retrace those sections before replacing all
remaining placeholders. Do not silently snap source positions to the bad trace.
Panaro is now a registered9m-diameter reconstructed tower at the mapped NE
corner; it shares coordinates across collision, visual geometry and map.
The parchment now uses the actual world tower list rather than inventing a
separate random set. Next work: complete the source-feature review and curtain
registration, replace remaining procedural positions, and recheck gate routes.

## Real terrain upgrade (28 October 2026)

The main terrain grid now comes from INGV TINITALY1.1 bare-ground10m data,
reprojected from EPSG:32632 onto the existing geographic frame. The former
EU-DEM25m terrain remains only in the boundary blend and regional extension.
River levels/channel constraints and runtime landmark terraces are retained.
See [TERRAIN.md](benevento/TERRAIN.md) for attribution, reproducible source crop,
before/after elevation maps and validation. Layout density is frozen separately
so new heights cannot reroll the horizontal town. Exact source-plan footprint
tracing and the remaining map-registration discrepancies are still outstanding.

## Porta Aurea perimeter correction (28 October 2026)

The old22.6m return-wall solution is superseded. Porta Aurea now lies on a
continuous curtain, with annotation-contaminated wall samples52–54 straightened
between their neighboring samples. Its plan-relative anchor is(389,-256.218),
not the old marker-centroid(389,-224). This prioritizes the owner's original
plan over an exact modern geographic anchor; see
[benevento/AUREA-ALIGNMENT.md](benevento/AUREA-ALIGNMENT.md) for the explicit
registration tradeoff. The raw outline is used only for deterministic layout
sampling. The current map, curtain and containment share the repaired outline.
All6,019 house footprints remain unchanged; the new gate approach joins an
existing lane and Via Traiana follows the relocated passage.

## Missing churches and Pacca burials (28 October 2026)

San Modesto is reconstructed at the old Via Episcopio/Triggio cloister parcel,
not the modern Rione Libertà church. Its small standalone chapel is outside
the retained AD700 circuit and within a registered built parcel. The649
tradition conflicts with the parish's758–774 date; the early chapel is a
reconstruction, not a secure chronological assertion. San Pietro uses existing
lot873 near the former delle Monache site in Piazza Cardinal Pacca; the
user's ad Forum identification remains unverified. Four closed cist graves
in a compact reused underground room are accessible beside its west frontage.
The reported2023 discovery is real, but this700 plan/date/access is inferred.

All6019 existing lot footprints remain unchanged. The new church assignment
is applied after procedural layout so it cannot shift later lots/randomness.
Teleports: Sanctus Modestus, Sanctus Petrus ad Forum, Ad Sepulcra Sancti Petri,
Sepulcra Sancti Petri. The original Triggio burials remain separate. Source
notes: docs/benevento/MISSING-CHURCHES.md and PIAZZA-PACCA.md. Pacca's real-player
descent/interior/return check passes; church entry and parcel containment checks
are recorded with the capture tools. Full-world review: missing-sites-world/.

## Current worktree correction: underground sites

The live Santi Quaranta landmark now represents Roman vaulted passages. Its
unsupported catacomb network, ossuary, martyr shrine, two underground entrances
and funerary teleports have been removed; NPC directions were updated. The site
anchor and town plan are unchanged. Passage dimensions and survival in 700 remain
reconstruction hypotheses. See `docs/benevento/UNDERGROUND-RESEARCH.md` and the
latest HISTORY sections. The older isolated `catacomb-test.html` is a development
scene, not part of the historical map. Modern Triggio/Sabariani/cathedral visitor
routes have not been transplanted into the AD 700 city.

## Current worktree additions: synagogue and urban burials

The owner authorized plausible AD 700 reconstruction where direct evidence is
incomplete. A small synagogue uses existing lot 795 near the later Jewish quarter:
plain scroll cupboard, reading table, benches and lamps. A compact burial chamber
with six slab graves sits beneath existing lot 965 in Triggio, reached by a stair
beside the building. Its inspiration is the Benevento Longobarda Living Museum's
burial layers, not a copy of its modern visitor route. The chosen entrance is about
100 m northeast of the modern museum pin to respect the registered urban plan.
See `JEWISH-PRESENCE.md`, `UNDERGROUND-RESEARCH.md`, `INTERIOR-ANALOGUES.md` and
`HISTORY.md` in `docs/benevento/` for evidence and explicit reconstruction choices.

Teleports: `Synagoga`, `Ad Sepulcra` (stair entrance), and
`Sepulcra Langobardorum` (underground room). Readable objects retain their source
and certainty metadata in code/developer notes; the in-game cards show the object
text and translation without research-status badges. Hebrew uses RTL layout.

Validation: production build passes; the actual capsule controller can descend,
cross the burial room and return to the street. Whole-city captures and both
reading-card checks pass. See `docs/benevento/triggio-validation/`,
`synagogue-validation/`, and `world-interiors-validation/`. The underground
full-world view is dark and offers the existing lantern prompt; no iPhone frame
time measurement was made in the software-rendered capture environment.

## Current worktree correction: Porta Aurea

The Arch of Trajan is rebuilt with broad carved piers, Corinthian pilasters,
relief registers, attic dedication and coffered vault. Its centre is unchanged;
its axis now follows Via Traiana, and local curtain returns connect the piers
to the registered wall circuit. The generated gate approach uses the same
orientation. See `docs/benevento/TRAJAN-ARCH.md` for references, explicit
photo-based dimension estimates and architectural validation. Gate connection
checks are recorded in [gate-validation](benevento/gate-validation/README.md),
and production screenshots in [gate-world-validation](benevento/gate-world-validation/README.md).
The production build passes; passage/barrier checks pass and all 6,019 generated
lot footprints, IDs and explorable selections remain unchanged.
The main narrative decorations now use 14 distinct licensed photographs of the
actual monument on shallow relief geometry, replacing the primitive figures.
One compressed atlas and distance LOD keep the combined release gate view at
136,009 triangles / 81 draws. Capitals and minor motifs remain simplified.
See `docs/benevento/TRAJAN-RELIEF-CANDIDATE.md` and the source credits for limits.
San Lorenzo is connected in the current geometry and all three inspected
full-world approach views; the reported separate gap was not reproduced.

## What exists

- **The city.** Benevento inside its walls at 1:1 scale, from the owner's urban plan:
  - walls, gates and the Calore and Sabato rivers;
  - about 81% of the plan's blocks are built, with the streets narrowed by encroachment as the sources describe (shops, walled yards, gardens);
  - landmarks:
    - the ducal curtis;
    - S. Maria (episcopium) and its library;
    - the Iseum in the centre, near today's Duomo;
    - the forum and cryptoporticus;
    - the reused theatre and the abandoned amphitheatre and baths;
    - the castellum aquae, the Rocca dei Rettori area and the S. Sofia site;
    - Ponte Leproso at its surveyed size (Meomartini 1889) and Ponte Fratto;
    - Ad Caballum: the broken equestrian statue and S. Petrus ad Caballum;
    - about 122 scanned Roman spolia and statues, some set into the walls;
    - monasteries, underground burial chambers and cisterns.
- **Explorables and secrets.** Interiors with readable texts and easter eggs are listed in `docs/benevento/SECRETS.md`. Lore is in `src/benevento/lore.ts`, `readables.ts` and `secrets.ts`.
- **People.** Townsfolk with period roles (`src/npc/population.ts`, documented in `docs/benevento/PEOPLE.md`) and spoken lines (`src/npc/lines*.ts`). The default bodies are v2: MakeHuman bodies with scanned faces, wearing modelled garments that swing on spring "cloth bones".
- **Rendering:**
  - **Light field** (`src/lightfield.ts`): a top-down height map gives the key-light shadow, sky occlusion and the roof test.
  - **Shafts and grading:** light shafts (`src/shafts.ts`), N8AO ambient occlusion, AgX tone mapping, and FXAA in the grade pass.
  - **Fog culling** (`src/fogcull.ts`).
- **Performance:**
  - **Occlusion:** a software depth-buffer occlusion test (`src/occlusion.ts`).
  - **Town streaming:** the town streams in chunks built in a worker (`src/benevento/fabric.ts`, `fabric.worker.ts`), with a middle level of detail out to 80–96 m.
  - **Clusters:** each mesh is split into house-sized clusters (`src/clusters.ts`).
  - **One draw call per material** for the whole town (`src/benevento/pool.ts`), using WebGL2 buffer copies and `GLBufferAttribute`.
  - **Props:** instanced, with a simplified far version made at load by meshoptimizer.

## Map of the code

| Area | Files |
|---|---|
| Entry and frame loop | `src/main.ts`, `src/world.ts` (assembles the world, teleports, landmarks), `src/player.ts` |
| City layout from the plan | `src/benevento/geo.json`, `geo.ts`, `layout.ts` (blocks, lots, encroachment §7b), `sites.ts` (landmark sites, terraces, floor masks) |
| Town buildings | `src/benevento/fabric.ts` and its worker, `src/arch/*` (facades, roofs, dressing), `src/town.ts` |
| Landmarks | `src/benevento/monuments.ts`, `theatrum.ts`, `pons.ts` (Leproso), `pontefratto.ts`, `spolia.ts`, `cellarulo.ts`, `interiors.ts`, `src/palace.ts`, `src/library.ts`, `src/baths.ts`, `src/catacombs.ts` |
| Terrain, water and vegetation | `src/displace.ts`, `src/benevento/rivers.ts`, `src/vegetation/*`, `src/forest.ts` |
| Materials and shading | `src/shaders.ts`, `src/materials.ts`, `src/ktx2.ts`, `src/lights.ts`, `src/fire.ts` |
| People, v1 | `src/npc.ts` (switches between v1 and v2, spawns and updates), `src/npc/*` (scan bodies, procedural garments, population, lines) |
| People, v2 | `src/npc2/kit.ts` (loading), `dress.ts` (outfits), `springs.ts` (cloth-bone solver with 15 m distance LOD), `arms.ts` (smaller backward arm swing under cloaks), `audit.ts` |
| v2 asset pipeline (offline) | `tools/npc2/*`: headless Blender 4.2 with MPFB2. Read `tools/npc2/README.md` before touching it |
| Other offline tools | `tools/fetch-*.ts` (download scans, textures and models; the Sketchfab ones need `SKETCHFAB_TOKEN`), `tools/encode-ktx2.mjs`, `tools/bake-*.ts` |
| Research notes | `docs/benevento/HISTORY.md`, `ARCHITECTURE.md`, `PEOPLE.md`, `SECRETS.md`, `docs/REALISM.md` |

## Owner feedback that drove the recent work

- The townsfolk read as "broken puppets":
  - long necks, faces detached from bodies, floating hands;
  - rigid, synthetic-looking clothes;
  - crumpled faces, broken cloak appendages.

  This led to the v2 pipeline and its rounds of fixes.
- The town inside the walls was too empty. The streets were narrowed, following Arthur, Santangeli Valenzani, Brogiolo and Gelichi, and Bertelli and Rotili on Benevento.
- Ponte Leproso looked too big. Its dimensions were already right; the terrain buried the arches. The 700 riverbed is now restored with a "cut" terrace.
- Earlier rendering bugs, all fixed:
  - impossibly dark shadow bands on facades;
  - cracks in facades;
  - water not rendering, caused by triangle winding;
  - a grainy fog overlay;
  - an iPhone crash from texture memory.

## Open defects and next steps

The continuation record `npc-audit/CONTINUATION.md` and the NPC experiments it
described were never committed and are lost; see [RECOVERY.md](RECOVERY.md).
What the townsfolk work now stands on, and which of those experiments were not
resumed, is in [npc/WARDROBE.md](npc/WARDROBE.md). Open NPC defect: cloaks (and the
mantles over robes) still cross the belted tunic or robe beneath them in the
walk; numbers in [npc/evidence/README.md](npc/evidence/README.md).


1. **Real-phone check.** No change since the latest performance pass has been checked on an iPhone. That pass measured, headless at 390×844:

   | View | Triangles | Draw calls |
   |---|---|---|
   | Curtis Ducis | 334k | 116 |
   | Episcopium | 326k | 102 |
   | Other street views | 157–266k | 46–91 |

   Risks: the WebGL2 buffer-copy path in `pool.ts`, index re-uploads while turning, and spring cost (about 0.6 ms on the headless CPU with 15 m LOD).
2. **Cloaks.** While walking, thin slivers of tunic and belt show at the cloak's side edges. The cloak's edge also looks ragged near the collar from the front.

   The hide mask (`tools/npc2/hide.py`) can't reach these, because the cloak does not hang behind them in the rest pose. Options:
   - wrap the cloak further round the sides;
   - also limit how far the arms swing out to the side.
3. **Hoods.** The face-opening lining is now dark and matte. A tiny skin patch still shows at the shoulder edge in the talk pose from behind.
4. **Ad Caballum church.** S. Petrus ad Caballum should have two domes on square drums, like S. Ilario. From the street it reads as a plain box. Showing it as standing in 700 is itself a hypothesis.
5. **Landmarks are the next performance lever.** They draw 139–152k triangles at Curtis Ducis and Episcopium. Coarser wall subdivision on landmarks would save 12–18%.
6. **Loading.** The v1 bodies still load as a fallback in v2 mode, which adds load time.
7. **README.** Bring the intro up to date with the Benevento setting.

## Hosting

The game is published at https://gigagiova.github.io/medieval-wonder/ through
the GitHub Pages workflow on pushes to main. On phones, drag the view to look
and use the on-screen stick to move. Device-orientation controls and their
permission prompt/button have been removed.

## Townsfolk: baked single-surface outfits (2 November 2026)

The default townsfolk are now track B: each outfit is baked offline (`tools/npcb/bake.py`)
into one surface on the MakeHuman bodies with the scanned faces kept exactly. The bake
deletes covered skin and inner layers, moves cloth clear of what lies beneath it, thickens
open edges and gives the cloth the body's skin weights. Nothing is simulated, pushed or
hidden at run time. `?npc=v2` shows the older layered garments, `?npc=c` the auto-rigged
single-surface models of track C (`tools/npcc`), and branch `claude/npc-track-a` holds the
stylised CC0 track A. Evidence: `docs/npc/evidence/trackb/` and `round2/`. Cloaks are off
in every track: none of the attempts could keep them clean.
