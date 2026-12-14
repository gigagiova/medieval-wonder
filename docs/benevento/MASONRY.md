# Benevento in section

The reconstruction separates surviving construction techniques from the state of a particular wall in AD 700. Much of the visible fabric has been repaired repeatedly. A modern survey or a nineteenth-century drawing cannot date a given repair to the Lombard period.

## Which surfaces belong where?

* **Santi Quaranta, recorded.** Almerico Meomartini, [p. 314](https://it.wikisource.org/wiki/Pagina:Meomartini_-_I_monumenti_e_le_opere_d%27arte_della_citt%C3%A0_di_Benevento.djvu/344), describes a brick corner through the thickness of the wall and courses of three and six bricks alternating with pseudo-reticulate facing. The [site description](https://it.wikipedia.org/wiki/Santi_Quaranta_(Benevento)) distinguishes the brick-bordered openings, cast core and barrel vault of tuff and mortar from the brick-faced transverse galleries. **Inferred.** Keep the looser diamond-set pattern on both long walls, continuing over the outside of the vault. The brick returns step alternately into the field. The eastern addition has thicker belts at a different level. The division at local x ≈ 24 m, 66 mm brick courses including joints, roughly 11 cm diamond sides, pigment and losses are visual approximations. Only exposed courses above the modelled ground are represented. See [Porticus](PORTICUS.md).
* **Theatre, recorded.** [Teatro romano di Benevento](https://it.wikipedia.org/wiki/Teatro_romano_di_Benevento) describes concrete faced with limestone blocks and brick. **Inferred.** Leave limestone at the foot of the lower piers. Use thin fired brick in the reveals, spandrels and upper openings. The pattern of loss and domestic reuse is conjectural. **Hypothesis.** The same kiln palette occurs in older bath fabric and ruined houses. A seeded two-thirds chance of brick per eligible residential ruin is an artistic distribution, not an archaeological count.
* **Defences, recorded.** The [description of the walls](https://it.wikipedia.org/wiki/Mura_di_Benevento) distinguishes large limestone and tuff foundation blocks from mortared river stone, occasional tiles and squared Roman material above. It also describes whole sections of much later brick work. **Inferred.** Set three staggered courses of recut stone into the battered foot of the curtain. Model each broad face from a single mineral surface and wear the narrow edges. The marble scan stands in for pale, locally reused stone. The upper rubble has occasional short tile repairs. Retain inscriptions and identifiable reused fragments where the game had placed them. Their exact positions and the frequency of reuse remain uncertain.
* **Torre della Catena, recorded.** The [tower account](https://it.wikipedia.org/wiki/Mura_di_Benevento#La_Torre_della_Catena) describes a narrowing polygon, recut Roman limestone angles, bricks especially at the top and five reused rounded lifting bosses, around 1.4 m apart on two sides facing the mill channel. **Hypothesis.** Preserve the playable room, chamfer and taper the shell and distribute the five bosses along the southern return. The room, roof, lookout apertures, entrance treatment, heights and existence in this form in 700 are illustrative. The tower stays at the separately registered site outside the early circuit. The late-antique tower near the Arch of the Sacrament is a different ruin.
* **Lighting, comparative evidence.** The Cleveland Museum of Art describes cast bronze lamps on stands and [lamps suspended on hooks by chains](https://www.clevelandart.org/art/1970.45) in homes and churches. The [late Roman comparative example](https://www.clevelandart.org/art/1954.597.a) also illustrates a loop handle and a projecting nozzle. **Hypothesis.** A simple bronze reservoir with three suspension wires, a turned lip and a charred wick replaces the cylindrical glowing wall lantern. The bracket, size and placement in Benevento are interpretations. The extra lamps by doors and watch posts aid navigation. They do not imply a public lighting system.

## Rendering and checks

The three original periodic data maps come from `python tools/benevento/masonry.py` with NumPy, SciPy and Pillow. Their channels hold two tangent slopes, a pigment index and relief. Two 512 × 512 maps and one 512 × 256 map cost about 3.33 MiB in RGBA8 including mipmaps. These replace loading the former three-map brick set. Face colour, mineral bloom, joint wear and patches vary in world space. Brick beds use world height, with no wave or parallax offset. The gallery retains local window positions and measures all its brick bands from a single horizontal plane after terrain placement. The facing follows the curve directly at brick openings, without trim. This continuous bond is an art direction choice. Foundation courses share bed joints. A split edge at each staggered joint lets the next block follow the same surface on a turn. Only the exposed surface is built. The lamp uses cached near and distant castings and a common transform for the hook, reservoir and flame.

At a bend, the visible wall follows a weighted average of positions up to 1.84 m away on both sides of each station. Limit the shift to 29 cm, leave the walking strip fixed and blend back to the registered surface around doors and landings. Adjacent sections share this curve. The collision proxies still follow the measured trace. This leaves a small difference between visible and physical surfaces at the turns.

Run `npx tsx tools/check-oil-lamps.ts` for the wick, mounting and light positions at both detail levels. Run `npx tsx tools/check-masonry.ts` to compare displaced collider triangles against 202429b for the theatre, Santi Quaranta and Torre della Catena, check the gallery coordinates and probe the tower door. Run `npx tsx tools/check-porticus.ts`, `npx tsx tools/check-wall-walk.ts --city`, `npx tsx tools/check-sacramenti.ts` and `npx tsx tools/check-modesto-route.ts` for the connected routes. The latter two include deliberate changes to playable architecture. See [San Modesto](MODESTUS.md) and [map registration](REGISTRATION.md).

## Player-height comparison

At 390 × 844, Chromium with SwiftShader rendered these views with the production shaders. The capture harness skipped eager compilation and rendered on demand after streaming the neighbourhood. Each pair starts at the same coordinates with the same view angles and lets the player settle onto the floor. The debug HUD rounds triangles to thousands. Each frame includes whatever residents and adjacent chunks were active. A dash marks a view sampled only in the new build. These are frame contents. The test does not measure sustained frame rate or temperature on an iPhone.

| View | 202429b calls | Triangles | New calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| San Modesto, downhill arcade | 49 | 143k | 43 | 154k |
| Cloister stair | 43 | 130k | 41 | 152k |
| Lower colonnade | — | — | 50 | 122k |
| Hypocaust | — | — | 69 | 135k |
| Santi Quaranta, facing | 32 | 31k | 35 | 32k |
| Suspended lamp | — | — | 44 | 51k |
| Torre della Catena, doorway | 34 | 57k | 51 | 63k |
| Upper tower | 44 | 66k | 61 | 88k |
| Theatre | 53 | 86k | 53 | 78k |
| Sacramento, from below | 75 | 194k | 70 | 155k |
| Sacramento, from inside | — | — | 57 | 60k |
| Curtain wall | 37 | 45k | 38 | 43k |
| Masonry at ground level | 37 | 36k | 38 | 34k |
| Channel side of tower | 35 | 55k | 37 | 48k |

For a fresh run, serve the production build and use Python Playwright with Chromium. This version lets the renderer run normally through the settling frames. Use `--baseline` when pointing at 202429b to skip the underground rooms.

```sh
python tools/capture-masonry.py http://127.0.0.1:4173 /tmp/masonry-views
```

## Worn stone and single blocks

A modelled stone supplies its own joints. Use `limestone` on individual pale jambs, sills, stairs, coping, pedestals and the faces of recut blocks. The material samples the existing [dry boulder scan](https://polyhaven.com/a/rock_boulder_dry) in world space. Its packed height gives the grain some contrast under a nearby flame. Milder normals, high roughness and the same damp and wear treatment as the surrounding masonry keep the stone matte. This adds a material variant without adding a texture set. The scan is an artistic stand-in. The choice of pale limestone for particular pieces is inferred, especially in the speculative remains at Cellarulo.

Use `block` for darker individual pieces, including basalt pavers. Reserve `slab` for whole paved expanses. The `stone`, `bigstone` and `rubble` scans already contain several pieces and mortar. Use those on masonry masses. Keep continuous brickwork on the Roman facings and the exposed undersides of brick arches. Small fired clay fragments and the kiln channels use `clay`.

* Openings in the Roman courts turn in toward the broken edge. Front and back surfaces share the end profile. The walled-up arch in a domestic façade has a continuous recessed filling.
* Gate arches, gallery corners and parapet tops have varying radii. Triangular bridge cutwaters retain their plan, with worn shoulders above the water. The circuit and bridge passage checks still use the original movement surfaces.
* The large blocks at Cellarulo have separate foot, face and crown profiles. The nearer mesh spends more triangles on the silhouette. Small bevels elsewhere use fewer arc segments, with shared normals at the corners. Distant models simplify or omit bevels.

The material and shape changes leave the terrain grid, road traces and building footprints in place. Run `node --import tsx tools/check-masonry.ts` to check the three limestone texture bindings, tower doorway visibility and reference collision hashes. The landmark and town face checks look for collapsed or isolated triangles. They cannot detect every overlapping or wrongly shaded face.

### Worn stone comparison against 1b1d664

The two face checks scanned 1,578,428 landmark triangles and 22,538,512 triangles from both detail levels across 363 streamed town sections. Neither reported isolated, invalid or collapsed triangles after cleanup. The route checks covered 3,066.6 m of wall walk, 701 thresholds on the street routes and 304 courtyard doors.

The table samples 35 matched eye positions, with the same camera direction at 390 × 844. The median changed from 44 to 42 calls and from 83k to 83k triangles. The largest new counts across matched views were 84 calls and 248k triangles. These are single frames with the production shaders, rendered on demand after streaming in Chromium with SwiftShader. Phones still need timing and heat tests. To revisit the views with regular rendering, run `python tools/capture-masonry.py http://127.0.0.1:4173 /tmp/stone-views --limestone`.

| View | Calls before | Calls after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Cellarulo fireside | 48 | 45 | 121k | 123k |
| Cellarulo gate | 47 | 45 | 87k | 90k |
| Kiln | 46 | 43 | 97k | 101k |
| Torre della Catena | 38 | 39 | 50k | 50k |
| Wall stair | 32 | 33 | 50k | 50k |
| Castellum Aquae | 64 | 66 | 135k | 135k |
| Cistern | 52 | 49 | 79k | 74k |
| Porta Summa | 38 | 39 | 133k | 126k |
| Iseum | 68 | 69 | 154k | 151k |
| San Modesto | 85 | 84 | 169k | 169k |
| Ponte Fratto | 47 | 49 | 148k | 144k |
| Ponte Leproso | 51 | 51 | 59k | 59k |
| Curtain footing | 37 | 36 | 31k | 31k |
| Western workshops | 35 | 36 | 38k | 38k |

## Basolato

The street shader and whole paved floors share a 2.88 m repeat of 48 unequal stones. The average area is about 0.17 m². The artwork uses a weighted version of [cellular noise](https://thebookofshaders.com/12/) with periodic distances. Each block has a tilt, chips and wear. The bake derives normals and occlusion from the same relief. Smoother crowns pick up highlights while the recessed earth scatters the light. A single height sample offsets the close view. World-space warping and weather vary the paving without superimposing two sets of joints.

Regenerate from the repository root with the optional encoder described in `tools/encode-ktx2.mjs` installed. Use `npm ci` afterwards to restore the locked dependencies.

```sh
node --import tsx tools/bake-textures.ts basoli
node --import tsx tools/preview-textures.ts basoli
node tools/encode-ktx2.mjs basoli
```
