# The Iron Crown · La corona di ferro

[Play from the title](https://gigagiova.github.io/medieval-wonder/). Choose the language before entering. Open Map leads to the original parchment. Close it to explore freely.

Every story scene takes place in Benevento or its immediate riverside countryside. Follow a destination to travel directly, or go on foot and approach within seven metres of the meeting point. An arrow points towards the destination. Tap the destination or press R to complete the journey. Look around or Escape lets you explore during a conversation. Tap Resume or press R to return. A puzzle in progress restarts when you leave it. Dialogue choices, the bell sequence and the route determine what you learn, who arrives at court and which arguments you can make there. Three verdicts are possible. After a verdict, stay in the city to hear reactions. A reload starts a new story. The free-roam journal is separate.

## Direct entry for testing

These links go into the scene after loading. The game never displays a chapter selector or chapter numbers. Add `&lang=it` or `&lang=en` to any link. The URL override applies to the visit. A language chosen on the home screen is remembered on the device when storage is available.

| Number | Named link | Starting point |
|---|---|---|
| [1](https://gigagiova.github.io/medieval-wonder/?chapter=1) | [summons](https://gigagiova.github.io/medieval-wonder/?chapter=summons) | Curtis Ducis |
| [2](https://gigagiova.github.io/medieval-wonder/?chapter=2) | [gold](https://gigagiova.github.io/medieval-wonder/?chapter=gold) | Forum |
| [3](https://gigagiova.github.io/medieval-wonder/?chapter=3) | [gate](https://gigagiova.github.io/medieval-wonder/?chapter=gate) | Arch of Trajan |
| [4](https://gigagiova.github.io/medieval-wonder/?chapter=4) | [bishop](https://gigagiova.github.io/medieval-wonder/?chapter=bishop) | Cathedral |
| [5](https://gigagiova.github.io/medieval-wonder/?chapter=5) | [cloister](https://gigagiova.github.io/medieval-wonder/?chapter=cloister) | San Modesto |
| [6](https://gigagiova.github.io/medieval-wonder/?chapter=6) | [isis](https://gigagiova.github.io/medieval-wonder/?chapter=isis) | Iseum |
| [7](https://gigagiova.github.io/medieval-wonder/?chapter=7) | [gallery](https://gigagiova.github.io/medieval-wonder/?chapter=gallery) | Santi Quaranta |
| [8](https://gigagiova.github.io/medieval-wonder/?chapter=8) | [judgment](https://gigagiova.github.io/medieval-wonder/?chapter=judgment) | Ducal assembly |

Inspect the [Forum dispute](https://gigagiova.github.io/medieval-wonder/?chapter=roll), the [siege](https://gigagiova.github.io/medieval-wonder/?chapter=siege), [Wido at the baths](https://gigagiova.github.io/medieval-wonder/?chapter=baths), the [Dianare](https://gigagiova.github.io/medieval-wonder/?chapter=dianare) or the [river crossing](https://gigagiova.github.io/medieval-wonder/?chapter=bridge) directly. Chapter 8 starts with both forms of testimony and the rescued son so all verdicts are available. The seal is the default for the opening choice. Links starting after the Forum omit the disputed entry and its consequences. Direct entry requires a tap or keystroke before browsers will play sound.

## The disputed entry

In the Forum, Natan recognises a word that could cost his nephew his freedom. Choose whether Natan signs as kin or Paulus signs as the clerk who paid him. The bishop remembers a different conversation, Sabbatius describes his return at San Pietro and the signer comes to the duke’s hall. Each verdict settles the signer’s fate differently. Sabbatius is one of the eleven who cross on either route. The twelfth remains Aldo’s son. The correction concerns a worker’s freedom and carries no proof of the forged letter.

After the verdict, find Natan among the speakers in the Forum. His first remark reflects the signature and, if he signed, the verdict. The next conversation returns to his everyday dialogue. See [historical basis and limits](HISTORY.md#a-disputed-word-in-the-forum).

| First choice before the dialogue pass | Revised request and replies |
|---|---|
| ![Gisulf asks what you need](iron-crown/summons-before.jpg) | ![Gisulf asks how you will get the shops to open](iron-crown/summons.jpg) |

## Wido at the baths

Ask about Martin to hear Wido describe the sewing of the letter. Leo has a different account of what Martin asked for. Ask about Aldo instead and Wido will tell you how many boys were taken the previous spring. Rodelinda remembers what happened after they came home. Both conversations lead to the Iseum and keep the same three possible verdicts. The earlier ransom and its survivors are fictional.

## How to check the story

Run `npm run build`, `npx tsx tools/check-story.ts`, `npx tsx tools/check-tales.ts` and `npx tsx tools/check-votum.ts`. The story test enumerates every combination of the two branches of chance and the written choices. It checks terminal states, actor directions, the meeting points, both possible river sites and the option to miss them, both languages and the public URL keys. It counts words on the selected route, including the answers chosen. The 4,416 routes per language contain 1,972–2,235 words in English and 1,936–2,171 in Italian. At 165–200 words per minute the text takes about ten to fourteen minutes. Allow additional time for choices, movement and puzzles. Walking the full distance takes longer.

For an interaction test, flip both coins. During the siege, run in the gold band three times, or follow the crowd. Rake the light across the tablet until the numeral appears. Try a wrong bell before sounding low, high, low. For a route without the public verdict, spare Ansprand, return the tablet and show Aldo his son. For a route with that verdict, keep the signed copy or call Ansprand or catch Wido. Check that the court and the abbess remember the outcome in free exploration.

The new script has parallel authored English and Italian lines in `src/story/tale.ts`. Older town dialogue, journal and artefact translations in `town-it.json` started from an offline Argos English–Italian pass with selective manual revision. Those older translations need an Italian editorial pass. Historical books and the artefacts' original inscriptions retain their source languages. The separate research atlas is unchanged.

## Staging

Every scene takes place inside the existing Three.js world. The player can step out of the performance. The stage then releases the camera and restores the ordinary population. There are no story backdrops or portrait downloads. The figures below are review screenshots stored outside the game build.

| Early painted study | In-game performance at the same line |
|---|---|
| ![Discarded painted river scene](iron-crown/study.jpg) | ![Three women hold a moving thread in the shallows](iron-crown/shallows.jpg) |

| Duke Gisulf in the hall | The argument on the Roman stage |
|---|---|
| ![Gisulf speaks](iron-crown/duke.jpg) | ![Aldo and Wido face each other](iron-crown/theatre.jpg) |

`marks.ts` places the actors in the town. `blocking.ts` selects the cast and speaker independently of translation. `stage.ts` moves them and controls sight lines, framing and light. The same resident rig, captured speech gestures, walking, facial animation and cloth used in the streets drive the performance. Actor cues are blended before joint smoothing and cloth simulation. The bishop’s cup follows his hand, and the wool responds to the three moving hands. The camera tracks Galla’s progress through the siege challenge. Reduced motion disables the ornamental camera drift, the ash and the moving timing cue.

The staging concentrates on up to three speaking or reacting figures. Voices, light, narrative and sound suggest the larger crowd and the fighting. The dialogue, coin comparison, tablet and timing controls are overlays. Short offline-synthesised Latin fragments use Italian and German phonetics. See [voice notes](../../public/licenses/voices.txt). The dialogue does not attempt a complete reconstruction of spoken Lombard.

| First staging | Revised staging |
|---|---|
| ![Forum rehearsal](iron-crown/forum-study.jpg) | ![Paulus holds the list](iron-crown/forum.jpg) |
| ![Natan in profile](iron-crown/natan-study.jpg) | ![Revised angle during the same line](iron-crown/natan.jpg) |

[Paulus asks who will sign](iron-crown/clerk.jpg). The list is a curved mesh attached to the clerk’s hand. A stroke crosses the disputed words when a signer is chosen.

## Rendering check

In a 390 × 844 headless Chromium viewport using SwiftShader, the opening at court submitted 167,265 triangles in 62 calls. Two later samples of Gisulf speaking submitted 123,239 and 125,801 triangles in 55 calls. The actor's right hand moved about 16 cm between samples. Selecting Look around restored camera zoom to 1 and removed both performers. These are sample frames from a software renderer, with no claim about frame rate on a physical phone. The longer route check allowed the simulation to run and rendered selected frames to inspect the marks at each site.

The same mobile viewport submitted 215,514 triangles in 58 calls for both actors in the Forum, then 132,281 triangles in 49 calls for the signature choice. Leaving the conversation cleared the cast and restored the camera.
