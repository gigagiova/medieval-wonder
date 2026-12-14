# Beneventum • AD 700

Walk through Lombard Benevento at dusk. The city is built at 1:1 scale around a registered plan. Follow the streets from Trajan’s arch to the ducal court, visit houses and workshops, or enter *The Iron Crown* to investigate the death of a ducal courier.

## Run locally

Use a current Node.js release and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build` and then `npm run preview`. The complete `dist/` directory can also be served over HTTP or HTTPS from a static host at a relative path. Keep file names intact, including the KTX2 assets with a .wasm suffix. Opening the HTML directly from disk blocks module and worker loading.

## Exploring

| Action | Computer | Phone |
| --- | --- | --- |
| Move | W A S D or arrow keys, Shift to run, Space to jump | Right thumbstick, push to the rim to run |
| Look | Move the pointer or swipe the trackpad after entering | Drag outside the stick |
| Speak, examine or read | E | Tap the current action |
| Lantern | F | Lantern icon |
| Map | M | Folded map icon |
| Leave a page | Escape | Close icon |

Escape releases the mouse. Click the scene to capture it again. On the parchment, select a label or diamond to reveal the travel controls. Drag the sheet to pan. Pinch, scroll or use the zoom buttons for a closer view. **Guide me** shows a bearing and distance. Follow streets and find entrances along the way. **Travel** goes straight to the selected place. The round target centres the map on you.

The **Journal** keeps discovered texts and offers the next site in a five-part trail. Inspect the object there to record the clue. You can discover them in any order. Discoveries stay in this browser on this site when local storage is available.

## Reconstruction

The [historical record](docs/benevento/HISTORY.md) distinguishes documented structures, inferences and invented details. The [guide to the texts](docs/benevento/SECRETS.md) contains spoilers. The title painting is an interpretation. The interactive paper map is drawn from the game’s plan.

[Rendering notes](docs/REALISM.md) • [Comparison captures and draw counts](docs/benevento/dusk/README.md) • [Development notes](docs/HANDOVER.md)

## Townsfolk

[Street and character comparisons](docs/benevento/evening/README.md) · [Visit Ansprand](https://gigagiova.github.io/medieval-wonder/?at=Ansprand) at Porta Aurea for a close view of the [painted character and paper shader](docs/benevento/ansprand/README.md).

The [neck and jaw study](docs/benevento/neck/README.md) compares the current residents and measured phone-view costs with the [earlier portraits](docs/benevento/portraits/README.md). See the [street performance study](docs/benevento/street/README.md) for gesture timing. The [garment and portrait study](docs/benevento/baked/README.md) shows the settled fabric, character lighting and movement in town. The game uses precomputed folds for the silhouette and finer shading. Loose clothing on nearby residents also responds to live movement and contact. See [the people of Beneventum](docs/benevento/PEOPLE.md) for the social groups, clothing and sources.

### The Iron Crown

At court you can take Gisulf’s seal or leave it behind. The vigil ends while the watch is questioned. You can reach the church in time to hear a witness or start in the Forum. Some decisions let you intervene at the theatre. Walking away pauses a conversation, and the travel control takes you to the next encounter.

Choose English or Italian on the title screen. Both use the same [Latin voice performances](docs/benevento/VOICES.md). Voices load a line at a time. Players advance each caption themselves. Test individual encounters with `?chapter=sara&lang=en`, `?chapter=gold&lang=it`, `?chapter=theatre` or `?chapter=horses`. Run `npm run check:voices` to check bilingual audio coverage and interruptions.

## Checks

- Run `npx tsx tools/check-story.ts` to verify story routes, roles, locations and spoken captions in both languages. Run `npx tsx tools/check-tales.ts` to check town dialogue.
- Run `npx tsx tools/people/path.mjs` to check feet on a curved path through turns, stops and restarts.
- With the development server running, use `python tools/people/check.py` to check character animation in Chromium. It uses Python Playwright.
- Run `npx tsc --noEmit -p .` and `npx vite build`.
- Use `?debug` to inspect the renderer, `?at=Curtis` to start at a landmark, or `?shot=x,y,z,yaw,pitch` for fixed views.
- Run `npx tsx tools/check-travel-points.ts`, `npx tsx tools/check-plan-access.ts` and `npx tsx tools/check-aurea-curtain.ts` to check the plan.
- With the preview running on port 4173, use `python tools/check-journey.py` for a touch and keyboard smoke test. This requires Python Playwright and Chromium. Set `--base`, `--chromium` and `--out` to override the defaults.

## Credits

[Portraits and hands](public/models/people/CREDITS.md) • [Textures](public/textures/CREDITS.md) • [Props](public/models/props/CREDITS.md) • [Fonts, artwork and licences](public/licenses/)

Terrain data: TINITALY 1.1, INGV (Tarquini et al., 2023),
[doi:10.13127/tinitaly/1.1](https://doi.org/10.13127/tinitaly/1.1), CC BY 4.0.
See [terrain attribution and adaptations](public/licenses/tinitaly.txt).
