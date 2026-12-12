# Hairlines and facial hair

The left column shows release 895af46 and the right column shows the current build. Both use the same pose, camera relative to the head joint and lighting. The studio camera shows one person at a time.

## Beard and goatee

The full beard follows the cheeks, connects beside the lip and turns under the lower jaw. A narrower patch fits Ansprand's tuft to the chin. Each root carries the local displacement of the moving face.

![Full beard from three views](beard.webp)
![Ansprand from three views](guard.webp)

## Hairline, temples and nape

The front edge follows a separate profile on each head. The two gathered styles turn behind the ear and close around the coil at the back.

![Younger, elder and tonsured heads](temples.webp)
![Gathered hair and temple roots](parting.webp)
![Hair flow from above](crown.webp)
![Napes and coil](nape.webp)

## Grooming options

The three rows below show each face shaved, with a moustache and with a full beard. To compare on a development server, open the following path and change the three beard values to 0, 0.5 or 1.

`/npc-test.html?view=lineup&t=1&cast=peasant:0::0,peasant:1::1,soldier:0::2&beards=1,1,1`

![Three faces in each of the three grooming states](variants.webp)

## Verification

The [build notes and sources](../../REALISM.md#continuous-hair-and-moving-faces) describe the method. The exported mesh checks cover continuity at chart boundaries, edge incidence, contact masks and the presence of beard geometry on both cheeks, at each sideburn, below the lip and under the jaw. These tests detect missing regions. They cannot establish anatomical accuracy alone.

The seven-person studio test ran for 1,050 frames with 7.8 mm minimum sampled clearance under the jaw. All seven head profiles closed both eyes at each of three view angles. Near geometry rose from 305,429 to 308,917 triangles in the studio lineup. Both builds used 66,284 at a distance. The seven head files and their WebP maps went from 10,572,872 to 10,235,603 bytes before HTTP compression.

The production build was checked in a 390 × 844 touch viewport using Chromium and software WebGL. The gate scene remained within the project budget. Streaming can change which cells are visible between captures. These measurements do not establish a device frame rate.

| Porta Aurea view | Previous triangles | New triangles | Previous calls | New calls |
| --- | ---: | ---: | ---: | ---: |
| Arrival | 176,006 | 176,006 | 97 | 97 |
| Approach | 324,210 | 322,746 | 92 | 92 |
| Dialogue | 332,925 | 332,925 | 92 | 92 |

![Ansprand during dialogue](gate.webp)
