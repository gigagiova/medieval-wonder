# The townspeople of Benevento

The first comparison shows an intermediate build with individual locks on the left and the finished, joined hair on the right. Look at the light on the crest of the curls, the underside of the beard and the crown above the coil. The same camera, pose and lights are used in both columns.

![Three views of the difference between separate locks and blended hair](blend.webp)

## Six people you can meet

From left to right, the upper row shows Radoald, Paula and Menas. Below them are Lucia, Natan and Sergius. Their [stories](../PEOPLE.md#six-fictional-encounters) are fictional. To see them together in the development scene, open the following path on the Vite server.

`/population-test.html?groups=textrix,textrix,faber,iudaeus,negotiator,peregrinus&stories=textrinum.0,textrinum.1,fabrica.0,forumTalk.0,aureaPilgrims.2,hospitium.1`

![The six fictional townspeople and visitors in the studio](people.webp)

## Earlier release and current build

The left column below uses the prior release, 0d1b84c. The right column uses the new heads, hair and garments. The studio views use the NPC test page with idle animation at 1.9 seconds and the camera relative to the head joint.

`/npc-test.html?view=lineup&t=1&cast=soldier:0::0,peasant:0::0,peasant:1::1,soldier:0::2,woman:1::0,woman:0::1,monk:0::2,peasant:0:cap:1,woman:0:jar:0,soldier:0:helmet:1&study=0`

![Faces](faces.webp)
![Collar and cloak edge](neckline.webp)
![Nape and gathered hair](rear.webp)
![Cap, jar pad and helmet](headwear.webp)

## At Porta Aurea

The 390 × 844 Chromium touch viewport used the production build, a fixed evening time and the debug counters. The player approached the gatekeeper and tapped the talk button. Streamed cells vary slightly across runs. The counts measure scene complexity. A physical phone is still needed to measure frame rate and thermal behaviour.

| View | Earlier triangles | Current triangles | Earlier calls | Current calls |
| --- | ---: | ---: | ---: | ---: |
| Arrival | 177,891 | 176,006 | 97 | 97 |
| Approach | 335,215 | 324,210 | 93 | 92 |
| Dialogue | 342,620 | 332,925 | 93 | 92 |

![Dialogue at the gate](gate.webp)

## Geometry and motion

See the [build and test commands](../../REALISM.md#continuous-hair-and-moving-faces). The topology test groups coincident texture vertices and checks the base normals and all six expression deltas. Each of the seven close meshes has one closed scalp hairstyle and two independently moving brows. Where present, the beard and moustache each have one component. Every hair edge has two incident triangles.

The blink check measured each eye at five closure weights from three angles per head. All 42 eyes in these views reached zero visible pixels. The motion test covered 1,050 frames on seven figures. Its smallest sampled jaw clearance was 22.6 mm and the smallest speech excursion was 6.8 mm. The isolated lineup used 305,429 triangles near and 66,284 far.

In the production loading test, blocking all 34 primary and retried resident requests caused a single backup request. The guard appeared and his dialogue opened without a page error.
