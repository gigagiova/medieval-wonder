"""Render the optional 30-second title soundtrack from the game's sound and speech assets.

From the project root, run python tools/film-sound.py /tmp/menu.m4a
with numpy, scipy and ffmpeg installed. The menu loads public/landing/music.m4a
only after the player selects the sound button.
"""
import subprocess
import sys

import numpy as np
from scipy import signal

RATE = 32000
LENGTH = 30 * RATE
rng = np.random.default_rng(72)
mix = np.zeros((2, LENGTH))


def seconds(duration):
    return np.arange(round(duration * RATE)) / RATE


def fade(t, begin, end):
    return np.sin(np.clip((t - begin) / (end - begin), 0, 1) * np.pi / 2) ** 2


def band(x, limits):
    return signal.sosfilt(signal.butter(2, limits, "bandpass", fs=RATE, output="sos"), x)


def unit(x):
    return x / max(1e-8, np.sqrt(np.mean(x * x)))


def put(start, x, pan, room=0.0, length=1.6):
    # Wrap long notes and their room tails over the loop point.
    k = round(start * RATE) % LENGTH
    for channel, gain in enumerate((1 - pan, 1 + pan)):
        y = x * np.sqrt(gain)
        if room:
            t = seconds(length)
            ir = band(rng.normal(size=t.size), [95, 3100]) * np.exp(-6 * t / length) * (t > .029)
            wet = signal.fftconvolve(x, ir / np.linalg.norm(ir))
            y = np.pad(y, (0, wet.size - y.size)) + room * wet
        n = min(LENGTH - k, y.size)
        mix[channel, k:k+n] += y[:n]
        mix[channel, :y.size-n] += y[n:]


def clip(path, start, level, pan, room, cutoff, duration=10, speed=1., release=.12):
    pcm = subprocess.check_output([
        "ffmpeg", "-loglevel", "error", "-i", f"public/{path}.mp3",
        "-ar", str(round(RATE / speed)), "-ac", "1", "-f", "f32le", "-",
    ])
    x = np.frombuffer(pcm, dtype="<f4")[:round(duration * RATE)]
    t = np.arange(x.size) / RATE
    env = fade(t, 0, .024) * fade(t, t[-1], t[-1] - release)
    put(start, unit(band(x, [84, cutoff])) * level * env, pan, room, 2.)


def bowed(start, duration, pitch, level, pan):
    # Loose, independent swells. Restrict the upper partials to keep the
    # score behind the street voices, including on a small speaker.
    t = seconds(duration)
    drift = np.interp(t, np.arange(0, duration+1, .67), rng.uniform(-1, 1, len(np.arange(0, duration+1, .67))))
    phase = np.cumsum(2 * np.pi * pitch / RATE * (1 + .002 * drift))
    tone = sum(g * np.sin(m * phase + rng.uniform(0, 6.28))
               for m, g in enumerate((1., .56, .34, .15, .07, .045), 1))
    grain = unit(band(rng.normal(size=t.size), [120, 830]))
    shape = fade(t, 0, duration * .42) * fade(t, duration, duration * .48)
    put(start, (unit(tone) + .095 * grain) * shape * level, pan, .32, 2.5)


# Low open fifths over the roofs, thinning to a single line near the nave.
for note in [
    (-3.8, 10.5, 110., .014, -.3), (-1.4, 11.3, 73.42, .018, .19),
    (3.1, 8.2, 146.83, .009, -.07), (6., 9.6, 98., .014, -.29),
    (10.3, 8.2, 130.81, .009, .18), (12.1, 9.7, 87.31, .014, -.18),
    (16.2, 7.2, 110., .009, .22), (20.8, 9.1, 73.42, .011, .07),
]:
    bowed(*note)

# Continuous night air, with shelter in the courtyard and church.
t = seconds(30)
air = 1 - .75 * fade(t, 15.5, 20.8) * fade(t, 28.7, 26.3)
for pan in (-.76, .76):
    for start in (-5, 5, 15):
        s = seconds(20)
        wind = unit(band(rng.normal(size=s.size), [130, 620]))
        wind += .12 * unit(band(rng.normal(size=s.size), [530, 1700]))
        put(start, wind * .007 * np.sin(np.pi*s/20) * air[(start*RATE + np.arange(s.size)) % LENGTH], pan)

clip("sound/audience", .28, .0055, -.29, .55, 990, 6.96, .92, 1.3)
clip("sound/tack", 7.68, .006, .38, .32, 1900, 2.5)
clip("sound/audience", 10.7, .008, .28, .38, 1950, 8., 1., .95)
clip("sound/audience", 13.86, .006, -.36, .46, 1420, 6.3, .82, 1.1)
clip("sound/vespers", 19.75, .006, -.18, .48, 520, 3.9, 1., 1.25)

# Small, irregular sounds of embers and leaves instead of the bright wick cue.
for start, duration, pan in [(8., 3., .65), (22.9, 4.1, -.36)]:
    s = seconds(duration)
    env = fade(s, 0, .48) * fade(s, duration, duration-.8)
    x = unit(band(rng.normal(size=s.size), [220, 1450]))
    put(start, x * .003 * env, pan)
    for at in rng.uniform(.12, duration-.2, 9):
        s = seconds(.14)
        crackle = unit(band(rng.normal(size=s.size), [570, 2800]))
        put(start+at, crackle * fade(s, 0, .006) * np.exp(-48*s) * rng.uniform(.003, .009), pan, .15)

# Light scuffs on the lane. No resonant kick on the heel strikes.
for i, at in enumerate([11.24, 11.74, 12.62, 13.16, 14.22, 14.7, 15.63, 16.1, 16.68]):
    s = seconds(.27)
    x = unit(band(rng.normal(size=s.size), [125, 1150]))
    env = fade(s, 0, .028) * np.exp(-15*s)
    put(at, x * env * rng.uniform(.009, .022), (-1)**i * .18, .23)

for line, start, level, pan in [
    ("d9d889f472bdc35b", 8.7, .021, -.36), ("0c64c4e1cd1b33dc", 14.27, .019, .45),
    ("427f11b52b92f339", 17.56, .024, -.33), ("ff45287e6088384a", 22.68, .023, .10),
]:
    clip("speech/" + line, start, level, pan, .44, 3000 if start < 22 else 2450)

# Gentle peak control with headroom for AAC.
pcm = .70 * np.tanh(mix.T * 1.9 / .70)
subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE),
    "-ac", "2", "-i", "-", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", sys.argv[1],
], input=pcm.astype("<f4").tobytes(), check=True)
