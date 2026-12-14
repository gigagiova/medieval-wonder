# Latin speech in Beneventum

Every spoken turn has one dry, mono recording shared by both subtitle languages. ElevenLabs generated these performances offline. The game fetches a single static file when its caption is shown. It sends no data to a speech provider.

## Historical choices

The characters speak an imagined, fairly intelligible Latin of southern Italy around 700. The chancery, clerics and ordinary residents share a comprehensible register. The dialogue uses constructions such as *dicit quod*, *de* and *ad* with nouns, and the vocabulary of *brevis*, *curtis* and *domnus*. Inflections, especially final consonants, are deliberately clearer than some speakers' everyday speech would have been. A scribe's written Latin is only indirect evidence for what people said. See the sources for the town dialogue in [People](PEOPLE.md).

The Mezza voce direction uses ElevenLabs dialogue v4 in Italian at stability 0.36. The aim is a quiet conversation with an audible melodic contour, connected words and gently reduced unstressed endings. The original bridge audition is split into three separate turns. Its phonetic Latin and the son's looser Romance phrasing are performance choices. Other lines use a respelling guide. Neither the pronunciation nor the modern synthetic voices are historical evidence. For background see József Herman, *Vulgar Latin*, translated by Roger Wright (2000), and Martin Maiden, *A Linguistic History of Italian* (1995).

Deusdedit’s three opening lines at Sant’Ilario use the approved Romance adaptation. The guide in `tools/voice-bake.py` preserves those spoken variants alongside the literary Latin used to identify each turn. The performance is an artistic interpretation of conversational speech.

At Santi Quaranta, the chapel keeper and gallery monk use the older Bill voice. The keeper speaks quietly to the visitor, especially at the admission about the cross. The eight Italian pronunciation guides in `tools/voice-bake.py` include the return visit. The four gallery replies use the same low register with the general Latin reading rules.

## In-world playback

Story characters, encounters and residents share the same Web Audio path. The voice moves with its speaker. Turning away and stepping back soften the upper frequencies. The player’s surroundings control a short reflection and the same interior filter used for ambient sound. Only the current line feeds the reflection. During conversation the church choir keeps 56% of its usual level and can begin while someone is speaking. The native media fallback bypasses these effects if Web Audio cannot play a take.

Tap the speaker’s name or press R during a spoken caption to replay that line. This leaves choices and progress alone. Test the same line at 1, 3 and 6 metres in an open area and in a nave. Check the final stereo output, then interrupt a line to verify that both paths stop.

## One take per caption

- `tools/voice-lines.ts` visits the campaign graph, end states, street questions including nested replies, encounters, neighbours and return visits in both languages. Street lines and encounters carry their own Latin. The other adaptations live in `tools/voice-latin.json` and `tools/greeting-latin.json`.
- A fingerprint of the speaker, Latin, localized captions and playback keys identifies a reviewed turn. `tools/voice-recordings.json` maps it to the first 16 hex digits of the MP3's SHA-256. `src/story/voice-index.json` holds the small browser lookup. Any missing translation, changed fingerprint, key collision, missing file, changed bytes or unused recording fails `npm run check:voices`.
- The production takes were made in batches. Check alignment, input order, speaker IDs and quiet boundaries before separating a dialogue. Use solo retakes where boundaries are uncertain. Keep only the individual takes in `public/speech/`. The browser positions the audio at the actor, drives jaw movement from the signal and caches at most six decoded clips. A failed, stalled or silent decode gets one fresh download of the same clip while its caption still owns playback. If Web Audio fails, a native media element can play the same take with ordinary conversational animation. Test at the edge of speaking range and interrupt the line before the device has finished resuming.
- Only the visible caption may play. The player can interrupt a take or wait as long as they like. A missing recording means silence. The theatre crowd has timed sound descriptions and a manual continuation, separate from the actor's dialogue.

## Updating a performance

Run `node --import tsx tools/voice-lines.ts` for the full inventory. Add any new role to `tools/voice-cast.json`. Use Python 3.10+, NumPy, SciPy and FFmpeg. The following command only lists outstanding takes.

```sh
python tools/voice-bake.py
```

For authorized paid synthesis set `ELEVENLABS_API_KEY` privately in the shell. Use a review folder outside the repository. The offline tool generates each missing turn separately, preserving the provider alignment in that folder. Check the beginning and end of each recording, voice, delivery and meaning against both captions. The hash checks cannot assess the actor's pronunciation or translation quality.

```sh
python tools/voice-bake.py --record /path/to/review
# After listening and approving the new takes
python tools/voice-bake.py --approve /path/to/review
# Retire only files the indexer flags as unused, then regenerate
node --import tsx tools/voice-lines.ts --index
npm run check:voices
```

Commit the reviewed MP3s and both indexes together. Never ship the key, raw sessions, directions or a full dialogue mix as a playable turn.
