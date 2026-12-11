# Garments of Beneventum

This page records the painted study in 3b5d3c0. See [the newer cloth simulation study](../drape/README.md) for the current build.

The earlier frame from 4a21ed5 is on the left, the painted version on the right. Wide shots place the earlier frame above the new one. The camera and roles match in each pair. The studio shots use identical pose times, while street animation timing varies slightly with loading.

![At the gate by firelight](gate.webp)

![The folds of a linen veil](linen.webp)

![Work clothes and cowl](hood.webp)

![The embroidered tunic and facing](collar.webp)

## Movement

- [Walking](walk.webp) and [the same group from behind](back.webp)
- [Side view of the sleeve and robe](side.webp)
- [Kneeling](kneel.webp)
- [One example from all 35 population groups](occupations.webp)

The outfits distinguish plain hems, patched work clothes, woven braid and more elaborate decorative bands. The brooch sits on a point sampled from the shoulder wrap. See [the technique](../../REALISM.md#painted-clothing) and [historical limits](../HISTORY.md#painted-garment-details).

## Measured cost

Production build at 390 × 844 with touch input in Chromium and software WebGL. Counts come from the debug renderer with the HUD hidden for the captures.

| View | Earlier triangles / draws | Updated triangles / draws |
| --- | ---: | ---: |
| [Porta Aurea](entry.webp) | 159,163 / 95 | 161,101 / 95 |
| [Approach to the speaker](gate.webp) | 297,173 / 101 | 303,844 / 101 |
| [Conversation](dialogue.webp) | 304,578 / 101 | 312,304 / 101 |
| [Curtis Ducis](court.webp) | 251,531 / 106 | 251,531 / 106 |
| [Forum](forum.webp) | 203,105 / 47 | 203,105 / 47 |

The seven-person studio view rose from 140,626 to 164,330 triangles at close range and from 65,332 to 72,770 at a simulated distance of 12 metres. The close view still takes 71 draws. The shader adds a shared 256² texture. Actual frame rate and heat on a phone remain unmeasured.

Run `python tools/people/check.py` against the Vite development server. The 1,050-frame test checks joint transforms, weight totals, seam coordinates, foot placement, the return to full detail and whether both hems settle after walking and kneeling. It passed with the largest resting error under 0.01 mm. Cloth uses controlled motion and can still intersect in unusual poses. The street test opened and closed the bilingual dialogue by touch.
