"""Offline ElevenLabs Mezza voce takes. See docs/benevento/VOICES.md."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import urllib.request

import numpy as np
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parents[1]
SPEECH = ROOT / "public/speech"
CATALOG = ROOT / "tools/voice-recordings.json"
CAST = json.loads((ROOT / "tools/voice-cast.json").read_text())
RATE = 24000
DIRECTIONS = [
    "a mezza voce, con calore",
    "sottovoce, tutto legato",
    "a mezza voce, con un sorriso",
    "sottovoce, con un accento cantilenante, tutto di seguito",
    "a mezza voce, con dolcezza",
    "borbotta piano, poi più svelto",
    "sottovoce, in confidenza",
    "a mezza voce, quasi ridendo per il sollievo",
    "borbotta con un sorriso amaro, poi più svelto",
]
GREETINGS = {
    "Χαῖρε, φίλε. Ἐκ Τάραντός εἰμι.": "Chére, fíle. Ek Tárantós imi.",
    "Θεοτόκε, βοήθει.": "Theotóke, voíthi.",
    "Χαῖρε.": "Chére.",
    "Κύριε ἐλέησον.": "Kírie eléison.",
    "Shalom — שָׁלוֹם.": "Shalóm.",
}


# Spoken Romance adaptation used for the linked Sant’Ilario audition.
# Keep the literary Latin and both subtitle tracks as the lookup source.
DEUSDEDIT_OPENING = {
    "Hodie mane venit ad me mulier. Quaesivit an maledictum revocari posset.":
        "[in confidenza, tutto di seguito] Stamane vènit ammé una mulière, me rogàvit si se pòte revocare la maledizióne.",
    "Abbatem vocare ivi. Cum redii, iam abierat. Maritus eius moritur.":
        "[tutto legato, a mezza voce] Ivi a vocar l’abbate e quando redìi, jam non erat. Maritu suo mòritur.",
    "Sub vesperum unus ex fratribus vidit eam cum duabus mulieribus in silvam ire. Vis eam quaerere?":
        "[confidenziale, senza esitare] A vespero unu de fratribus la vide ire in silva con duàs mulières. Vis tu cercarla?",
}


# The keeper of the Forty speaks to one visitor at arm's length.
# Italian spellings guide the connected reading, never the subtitles.
PORTICUS = {
    "Rectam tene. Uno flatu cinis avolat.":
        "Rècta tene, uno flàtu cìnis àvolat.",
    "Hi sunt quadraginta Sebasteni. Nudos in lacu gelato reliquerunt.":
        "I sunt quadragìnta Sebastèni. Nùdos in làcu gelàto reliquèrunt.",
    "In ripa balneum calidum erat. Satis erat Christum negare.":
        "In ripa bàlneu càlidu èrat. Sàtis erat Cristu negàre.",
    "Unus intravit. Unus ex custodibus vestes deposuit et locum eius tenuit. Iterum quadraginta.":
        "Unus intràvit. Unus ex custòdibus vèstes depòsuit et locu èius tènuit. Ìteru quadragìnta.",
    "Hanc ego feci.": "Anc ego fèci.",
    "Oportet aliquem pro illo orare.": "Opòrtet àliquem pro illo oràre.",
    "Tu umquam totam noctem in frigore egisti?": "Tu unquam tota nòtte in frìgore egìsti?",
    "Manus ad lucernam admove.": "Mànus ad lucèrna admòve.",
}


def direction(row):
    """Italian pronunciation guide for the actor only. Leave the source Latin intact."""
    text = row["la"]
    if row["role"] == "Frate Deusdedit" and text in DEUSDEDIT_OPENING:
        return {"voice_id": CAST[row["role"]], "text": DEUSDEDIT_OPENING[text]}
    if row["role"] == "Il vecchio monaco" and text in PORTICUS:
        tone = "voce anziana, bassa e un po’ roca, a mezza voce, tutto legato"
        if text in ("Hanc ego feci.", "Oportet aliquem pro illo orare."):
            tone = "voce anziana e grave, in confidenza, con tenerezza"
        return {"voice_id": CAST[row["role"]], "text": f"[{tone}] " + PORTICUS[text]}
    for a, b in GREETINGS.items():
        text = text.replace(a, b)
    h = sum(map(ord, text))
    if re.search(
        "morti|moritur|miser|orare|Deus|flevit|sepul|cadaver|sangui|occid|mortu|mori|"
        "frigere|maledict|time|matrem|crucem|sacerd|ecclesia|sepel|amput|febr|dolor",
        text, re.I,
    ):
        mood = [1, 4, 6][h % 3]
    elif "?" in text:
        mood = [0, 3, 6][h % 3]
    else:
        mood = [0, 1, 2, 3, 4, 5, 6, 8][h % 8]
    for a, b in [
        ("Wido", "Guido"), ("mihi", "mi"), ("nihil", "nil"), ("ae", "e"),
        ("—", ","), ("…", ","), (" ,", ","), (";", ","),
    ]:
        text = text.replace(a, b)
    text = re.sub(r"\b([a-zA-Z]+)m (?=[aeiou])", r"\1 ", text)
    text = re.sub(r"\bubi est\b", "ubièst", text)
    text = re.sub(r"\b([Vv])enit\b", r"\1ènit", text)
    for a, b in [
        (" et ", " e "), ("quomodo", "quòmodo"), ("quoniam", "quòniam"),
        ("dominus", "dòminus"), ("domino", "dòmino"),
    ]:
        text = text.replace(a, b)
    delivery = DIRECTIONS[mood]
    if row["role"] in ("Il vecchio monaco", "quadraginta.0"):
        delivery = "voce anziana, bassa e un po’ roca, in confidenza, tutto legato"
    if row["role"] == "Frate Deusdedit":
        # Keep the elder's register across replies and return greetings.
        delivery = "voce anziana, bassa e grave, a mezza voce, tutto legato"
    return {"voice_id": CAST[row["role"]], "text": f"[{delivery}] " + text.rstrip(",")}


def sample(t):
    return round(t * RATE)


def split(mp3, reply, inputs):
    # Reject a missing turn, voice substitution or reordered alignment before
    # writing any assets. Never use an entire multi-speaker response as a clip.
    turns = reply["voice_segments"]
    alignment = reply["alignment"]
    transcript = "".join(alignment["characters"])
    if len(turns) != len(inputs) or transcript != "".join(i["text"] for i in inputs):
        raise ValueError("Turn count or transcript mismatch")
    audio = subprocess.check_output([
        "ffmpeg", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"
    ])
    y = np.frombuffer(audio, "<f4").astype(float)
    db = 10 * np.log10(ndimage.uniform_filter1d(y*y, sample(.016)).clip(1e-11))
    cuts = [0]
    onsets = []
    for i, (turn, entry) in enumerate(zip(turns, inputs, strict=True)):
        a, b = turn["character_start_index"], turn["character_end_index"]
        if (turn["dialogue_input_index"] != i or turn["voice_id"] != entry["voice_id"]
                or transcript[a:b] != entry["text"]):
            raise ValueError(f"Wrong speaker or alignment at turn {i}")
        first = a + entry["text"].index("]") + 2
        onsets.append(sample(alignment["character_start_times_seconds"][first]))
        if i:
            # At most 180 ms either side of the turn, never into the first word.
            centre = sample(turn["start_time_seconds"])
            region = np.arange(max(cuts[-1]+1, centre-sample(.18)),
                               min(centre+sample(.18), onsets[-1]), 24)
            cost = db[region].clip(-64) + 7*((region-centre)/sample(.15))**2
            cuts.append(int(region[cost.argmin()]))
    cuts.append(len(y))
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        if onsets[i]-a > sample(.55):
            # Some takes start with a long breath or an improvised sound.
            region = np.arange(onsets[i]-sample(.26), onsets[i]-sample(.035), 24)
            quiet = region[db[region].argmin()]
            if db[quiet] < -48:
                a = quiet
        active = np.where(db[a:b] > -49)[0]
        if not len(active):
            raise ValueError(f"Empty turn {i}")
        start = max(a, a + active[0] - sample(.055))
        stop = min(b, a + active[-1] + sample(.095))
        yield y[start:stop].copy(), max(db[a], db[b-1])


def encode(x):
    # Dynamic de-essing from the audition. Keep room, music and effects out of
    # the mono take so the game's distance and pan act on the speaker alone.
    top = signal.sosfiltfilt(signal.butter(2, 3950, "high", fs=RATE, output="sos"), x)
    env = np.sqrt(ndimage.uniform_filter1d(top*top, sample(.011)).clip(1e-10))
    soften = ndimage.uniform_filter1d(np.clip((env-.011)/.049, 0, 1), sample(.013))
    x -= top * (.055 + .27 * soften)
    x = signal.sosfilt(signal.butter(2, [75, 9900], "bandpass", fs=RATE, output="sos"), x)
    x[:120] *= np.linspace(0, 1, 120)
    x[-240:] *= np.linspace(1, 0, 240)
    x *= 10**(-21.3/20) / np.sqrt((x*x).mean())
    x = .82 * np.tanh(x/.82)
    return subprocess.check_output([
        "ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-",
        "-metadata", "artist=Beneventum · AI voices by ElevenLabs", "-c:a", "libmp3lame",
        "-b:a", "64k", "-f", "mp3", "-"
    ], input=x.astype("<f4").tobytes())


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def record(row, target):
    # New or revised captions are inexpensive to retake individually.
    entry = direction(row)
    payload = dict(inputs=[entry], model_id="eleven_v4", language_code="it", settings={"stability": .36})
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps",
        headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
        data=json.dumps(payload, ensure_ascii=False).encode(),
    )
    with urllib.request.build_opener(NoRedirect).open(req, timeout=120) as response:
        reply = json.load(response)
    target.write_bytes(base64.b64decode(reply.pop("audio_base64")))
    target.with_suffix(".json").write_text(json.dumps(reply))
    [(x, _)] = split(target, reply, [entry])
    return encode(x)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--record", type=Path, help="Synthesize missing lines into a private review folder")
    parser.add_argument("--approve", type=Path, help="Install reviewed clips from that folder")
    args = parser.parse_args()
    cmd = ["node", "--import", "tsx", "tools/voice-lines.ts"]
    rows = json.loads(subprocess.check_output(cmd, cwd=ROOT))
    bank = json.loads(CATALOG.read_text())
    missing = rows.keys() - bank.keys()
    print(len(missing), "unrecorded captions")
    for key in sorted(missing):
        print(key, rows[key]["en"])
        if args.record:
            args.record.mkdir(exist_ok=True, parents=True)
            take = args.record / (key + ".mp3")
            if not take.exists():
                take.write_bytes(record(rows[key], args.record / (key + ".raw.mp3")))
    if args.approve:
        for key in missing:
            mp3 = (args.approve / (key+".mp3")).read_bytes()
            clip = hashlib.sha256(mp3).hexdigest()[:16]
            (SPEECH / (clip+".mp3")).write_bytes(mp3)
            bank[key] = clip
        CATALOG.write_text(json.dumps({key:bank[key] for key in rows}, indent=2, sort_keys=True)+"\n")
        # Leave removal of retired files to review. The indexer will flag them.
        subprocess.run(cmd + ["--index"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
