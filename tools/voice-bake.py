"""Generate the Latin voice bank offline. See public/licenses/voices.txt."""

import argparse
import concurrent.futures
import hashlib
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
from piper_tts.config import PiperConfig

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "speech"
VOICES = {
    "m": "de/de_DE/thorsten/medium/de_DE-thorsten-medium",
    "f": "it/it_IT/paola/medium/it_IT-paola-medium",
    "s": "it/it_IT/serena/medium/it_IT-serena-medium",
    "d": "es/es_ES/davefx/medium/es_ES-davefx-medium",
    "b": "pt/pt_BR/faber/medium/pt_BR-faber-medium",
}
# Cast by recurring role. Some children use the brighter of the two altos.
FEMALE = set(
    "woman langobarda rustica mulier anus puella puer lavandaria textrix sanctimonialis graeca".split()
)
FEMALE |= set(
    "triggioPot.0 tresceneWell.0 tresceneLoom.0 textrinum.0 textrinum.1 vidua.0 nux.0 petrusGuest.0 petrusAbbess.0 petrusWell.0 petrusVigil.0".split()
)
CAST = {
    "A mother": "f",
    "Aldo’s son": "b",
    "Duke Gisulf": "m",
    "Gisulf": "m",
    "gisulf.0": "m",
    "Paulus · ducal clerk": "d",
    "Wido": "b",
    "Aldo": "m",
    "Ansprand": "d",
    "aureaGuard.1": "d",
    "Brother Maurus": "b",
    "modestoScribe.0": "b",
    "Leo": "f",
    "Natan": "b",
    "forumTalk.0": "b",
    "Sabbatius": "d",
    "Menas": "d",
    "aureaPilgrims.2": "d",
    "The bishop": "m",
    "Marcellus": "d",
    "hilariusPriest.0": "d",
    "Galla": "s",
    "Galla · Benevento, 663": "s",
    "Ermena": "s",
    "nux.0": "s",
    "Soror Rodelinda": "f",
    "Abbess Rodelinda": "f",
    "petrusAbbess.0": "f",
    "Sesuald": "d",
    "The goldsmith": "b",
    "puella": "s",
    "puer": "f",
}


def actor(name):
    pool = "fs" if name in FEMALE else "mdb"
    return CAST.get(name, pool[sum(map(ord, name)) % len(pool)])


# Keep the town's short Greek and Hebrew greetings in place.
GREETINGS = {
    "Χαῖρε, φίλε. Ἐκ Τάραντός εἰμι.": "Chére, fíle. Ek Tárantós imi.",
    "Θεοτόκε, βοήθει.": "Theotóke, voíthi.",
    "Χαῖρε.": "Chére.",
    "Κύριε ἐλέησον.": "Kírie eléison.",
    "Shalom — שָׁלוֹם.": "Shalóm.",
}
VOWELS = "aeiou"
LONG = (
    "are",
    "ere",
    "ire",
    "ari",
    "iri",
    "ebat",
    "ebant",
    "orum",
    "arum",
    "ores",
    "atis",
    "atur",
    "etur",
    "atum",
    "atus",
    "ata",
    "inus",
    "inum",
    "ino",
    "amus",
    "emus",
    "itis",
    "entur",
    "antur",
    "avit",
    "avi",
    "ivi",
    "ivit",
    "abit",
    "ebit",
    "ibis",
    "eritque",
    "erunt",
    "abam",
    "ebam",
    "ibam",
    "aret",
    "iret",
    "irent",
    "erent",
    "ator",
    "orem",
    "oris",
    "ones",
    "onem",
    "alem",
    "atem",
    "atis",
    "itate",
    "tatem",
    "anum",
    "anus",
    "ensis",
    "entem",
    "idesque",
    "eretis",
    "istis",
    "isti",
    "buntur",
)
WEAK = set(
    "a et ad in de ab ex sed per non si ut nam cum ne te me se qui quid pro iam aut nec quod quem quam tu at id hic de".split()
)
TONIC = set(
    "ecclesia ecclesiae gratias gloria hodie tertia tertiam filius filium filio filii filia filiam domnus dominus domine dominum domini homines dicere facere legere scribere vendere tenebrae tenebris tollere ducere introitu tradere tabula imperium episcopus episcopi episcopum episcopo duodecim animam anima animae camera mulier mulieres tacitus subito".split()
)

# Lexical corrections for the cast and the script. A vowel's quantity
# can determine stress even where its length is no longer distinctive.
TONIC.update(
    """aliquid nomina lumina digito mittere aliquem ultimus sabatum
    perdidimus arbores cinere subscribere agere ultima capite reddere quaerere
    voluerunt facere ducere dicere vendere scribere credere currere sumere perdere
    ponere reddere vivere premere prendere frangere rogito""".split()
)
PENULT = set(
    """latine aldonis theuderada garganum bibliotheca romani maritus
    corona mercede benedicat mulieres theatro mariae colorem theatrum locutus
    mercedem dimisit officinam peregrine inimica introitum moneta calore
    mulierem uxorem gargano barbato secreto succidit alzeco radices caloris
    amphitheatrum traianam absciderunt aionem numerabam uxori promisi orabo
    audiebam radicem radici sororis videbis synagogam sorore nepote custodes
    captivos tribuno aldoni transibit martini grece spectare
    romanos dicemus nummorum nepotem ducatum operamur fortunas
    custodis rediturum christiani romanam lupinum mercatores amalfi""".split()
)


def word(w):
    # Broad performance pronunciation. AE/OE > e, v, palatal c/g before
    # front vowels, affricated ti + vowel, loss of h. Retain case endings.
    accented = re.search("[áéíóú]", w)
    a = w.translate(str.maketrans("áéíóúàèìòù", "aeiouaeiou"))
    a = (
        a.replace("ae", "e")
        .replace("oe", "e")
        .replace("ph", "f")
        .replace("th", "t")
        .replace("ch", "k")
        .replace("sh", "ʃ")
        .replace("h", "")
    )
    a = a.replace("qu", "kw").replace("x", "ks").replace("y", "i").replace("gn", "ɲ")
    a = re.sub("^i(?=[aeou])", "j", a)
    a = re.sub("(?<![st])ti(?=[aeou])", "tsj", a)
    a = re.sub("c(?=[ei])", "tʃ", a).replace("c", "k")
    a = re.sub("g(?=[ei])", "dʒ", a).replace("g", "ɡ")
    a = re.sub("n(?=[kɡ])", "ŋ", a).replace("r", "ɾ").replace("au", "aʊ")
    places = [i for i, c in enumerate(a) if c in VOWELS]
    if places and w not in WEAK:
        if accented:
            stress = min(places, key=lambda i: abs(i - accented.start()))
        elif len(places) < 3:
            stress = places[0]
        else:
            cluster = a[places[-2] + 1 : places[-1]]
            heavy = len(cluster) >= 2 and cluster not in (
                "tʃ",
                "dʒ",
                "tɾ",
                "pɾ",
                "kɾ",
                "bɾ",
                "dɾ",
            )
            stress = places[
                -2
                if (heavy or w in PENULT or w.endswith(LONG)) and w not in TONIC
                else -3
            ]
        a = a[:stress] + "ˈ" + a[stress:]
    return a


def phrases(text, speaker):
    for a, b in GREETINGS.items():
        text = text.replace(a, b)
    text = (
        text.lower()
        .replace("…", ", ")
        .replace("—", ", ")
        .replace(";", ",")
        .replace(":", ",")
    )
    for s in re.findall(r"[^.!?]+[.!?]?", text):
        lex = re.findall(r"[a-záéíóúàèìòù]+|[,.?!]", s)
        if not any(w.isalpha() for w in lex):
            continue
        phrase = " ".join(word(w) if w.isalpha() else w for w in lex)
        phrase = re.sub(" +([,.?!])", r"\1", phrase)
        if phrase[-1] not in ".!?":
            phrase += "."
        # The neural renderers' phoneme inventories differ.
        if speaker == "m":
            phrase = phrase.replace("ɾ", "r").replace("ɲ", "nj").replace("w", "v")
        if speaker == "d":
            phrase = phrase.replace("v", "β").replace("dʒ", "ʝ")
        if speaker == "b":
            phrase = phrase.replace("ŋ", "n")
        yield phrase


models = {}


def render(job):
    file, sp, text, tempo, folder, refresh = job
    if file.exists() and not refresh:
        return "cached"
    if sp not in models:
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = opts.inter_op_num_threads = 1
        models[sp] = PiperVoice(
            ort.InferenceSession(str(folder / (sp + ".onnx")), sess_options=opts),
            PiperConfig.from_dict(
                json.loads((folder / (sp + ".onnx.json")).read_text())
            ),
        )
    voice = models[sp]
    waves = []
    for phrase in phrases(text, sp):
        assert set(phrase).issubset(voice.config.phoneme_id_map), phrase
        ids = voice.phonemes_to_ids(list(phrase))
        waveform = voice.phoneme_ids_to_audio(
            ids,
            SynthesisConfig(length_scale=tempo, noise_scale=0.47, noise_w_scale=0.32),
        )
        if waves:
            waves.append(np.zeros(2600, dtype=np.float32))
        waves.append(waveform)
    pcm = np.concatenate(waves)
    assert np.isfinite(pcm).all() and np.max(abs(pcm)) > 0.01, text
    pcm *= 0.9 / np.max(abs(pcm))
    temporary = file.with_suffix(".part.mp3")
    subprocess.run(
        [
            "ffmpeg",
            "-threads",
            "1",
            "-filter_threads",
            "1",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            "22050",
            "-ac",
            "1",
            "-i",
            "-",
            "-af",
            "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.032,highpass=f=78,lowpass=f=8350,acompressor=threshold=0.18:ratio=2.2:attack=8:release=105:makeup=1.5",
            "-ar",
            "22050",
            "-b:a",
            "56k",
            str(temporary),
        ],
        input=pcm.tobytes(),
        check=True,
    )
    assert temporary.stat().st_size > 1000, text
    temporary.replace(file)
    return sp


def main():
    p = argparse.ArgumentParser()
    p.add_argument("models", type=Path)
    p.add_argument("--town", action="store_true")
    p.add_argument("--jobs", type=int, default=3)
    p.add_argument("--refresh", action="store_true")
    args = p.parse_args()
    OUT.mkdir(exist_ok=True)
    src = json.loads(
        subprocess.check_output(
            ["node_modules/.bin/tsx", "tools/voice-lines.ts"], cwd=ROOT
        )
    )
    translations = (
        json.loads((ROOT / "tools/voice-latin.json").read_text())
        if not args.town
        else {}
    )
    jobs = {}
    manifest = {}

    def add(name, text, *captions):
        sp = actor(name)
        tempo = {"m": 0.98, "s": 0.97, "f": 0.97, "d": 1.0, "b": 1.0}.get(sp, 1.0)
        digest = hashlib.sha256(f"{sp}/{tempo}/{text}".encode()).hexdigest()[:12]
        file = OUT / (digest + ".mp3")
        jobs[digest] = (file, sp, text, tempo, args.models, args.refresh)
        for key in captions:
            # Hash UTF-16 as in JS string.charCodeAt.
            n = 17
            encoded = key.encode("utf-16-le")
            for i in range(0, len(encoded), 2):
                n = (n * 31 + encoded[i] + 256 * encoded[i + 1]) & 0xFFFFFFFF
            assert n not in manifest or manifest[n] == digest, (key, name)
            manifest[n] = digest

    for la, key in {la: key for key, la, en in src["town"]}.items():
        add(key, la, la)
    if not args.town:
        for key, who, en, it in src["story"]:
            add(who, translations[en], en, it)
    print("jobs", len(jobs), "captions", len(manifest), flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=args.jobs) as workers:
        for i, result in enumerate(workers.map(render, jobs.values())):
            if i % 25 == 0:
                print(i, result, flush=True)
    if not args.town:
        (ROOT / "src/story/voice-index.json").write_text(
            json.dumps(
                {"actors": src["actors"], "clips": manifest}, sort_keys=True, indent=2
            )
            + "\n"
        )


if __name__ == "__main__":
    main()
